"""Blender 5.x (or the bpy module): turn a Meshy-rigged character (Mixamo bone names) into a light rig-and-mesh GLB for retarget_library.py.

python prepare_station_npc.py -- MESHY.glb OUT.glb [MAX_TRIS=36000] [TEXTURE=2048]

Keeps the skinned mesh and its armature, drops Meshy's helper sphere and its bundled clips, cuts the mesh to MAX_TRIS triangles,
scales the colour map to TEXTURE and the other maps to half of it, and writes the bind pose only. The source is never modified.
Then: python retarget_library.py -- OUT.glb LIBRARY.json CHARACTER.glb with "with_mesh": true in LIBRARY.json, which writes the character and its clips as one model.
Kiko Bloom (the owner's Low Quay rail-station NPC, 7 Dec 2026) was built this way.
"""
import bpy, sys
argv = sys.argv[sys.argv.index('--') + 1:]
src, out = argv[0], argv[1]
max_tris = int(argv[2]) if len(argv) > 2 else 36000
size = int(argv[3]) if len(argv) > 3 else 2048
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
rig = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
for o in list(bpy.data.objects):
    if o.type == 'MESH' and not any(m.type == 'ARMATURE' for m in o.modifiers):
        bpy.data.objects.remove(o, do_unlink=True)
for a in list(bpy.data.actions):
    bpy.data.actions.remove(a)
rig.animation_data_clear()
for pb in rig.pose.bones:
    pb.matrix_basis.identity()
for o in [o for o in bpy.data.objects if o.type == 'MESH']:
    tris = sum(len(p.vertices) - 2 for p in o.data.polygons)
    if tris > max_tris:
        d = o.modifiers.new('cut', 'DECIMATE'); d.ratio = max_tris / tris
        bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_move_to_index(modifier='cut', index=0); bpy.ops.object.modifier_apply(modifier='cut')
    print('MESH', o.name, tris, '->', sum(len(p.vertices) - 2 for p in o.data.polygons))
colour = set()
for m in bpy.data.materials:
    if m.use_nodes:
        for n in m.node_tree.nodes:
            if n.type == 'BSDF_PRINCIPLED':
                for l in n.inputs['Base Color'].links:
                    if l.from_node.type == 'TEX_IMAGE' and l.from_node.image: colour.add(l.from_node.image.name)
for im in bpy.data.images:
    if not im.size[0]: continue
    want = size if im.name in colour else size // 2
    if im.size[0] > want: im.scale(want, int(im.size[1] * want / im.size[0]))
    print('IMAGE', im.name, list(im.size))
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_animations=False, export_skins=True, export_yup=True, export_image_format='WEBP')
print('PREPARED', out)
