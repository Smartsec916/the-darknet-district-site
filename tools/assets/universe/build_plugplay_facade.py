import random
import sys

import bpy


bpy.ops.wm.read_factory_settings(use_empty=True)
random.seed(14)

def material(name, dark, light=None, metal=0, rough=.6, glow=0):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*dark, 1)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    shader = nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = (*dark, 1)
    shader.inputs['Metallic'].default_value = metal
    shader.inputs['Roughness'].default_value = rough
    shader.inputs['Emission Color'].default_value = (*dark, 1)
    shader.inputs['Emission Strength'].default_value = glow
    if light:
        noise = nodes.new('ShaderNodeTexNoise')
        noise.inputs['Scale'].default_value = 7
        links.new(nodes.new('ShaderNodeTexCoord').outputs['Object'], noise.inputs['Vector'])
        ramp = nodes.new('ShaderNodeValToRGB')
        ramp.color_ramp.elements[0].color = (*dark, 1)
        ramp.color_ramp.elements[1].color = (*light, 1)
        bump = nodes.new('ShaderNodeBump')
        bump.inputs['Strength'].default_value = .22
        bump.inputs['Distance'].default_value = .07
        links.new(noise.outputs['Fac'], ramp.inputs[0])
        links.new(ramp.outputs['Color'], shader.inputs['Base Color'])
        links.new(noise.outputs['Fac'], bump.inputs['Height'])
        links.new(bump.outputs['Normal'], shader.inputs['Normal'])
    return mat

concrete = material('Salt-stained quay concrete', (.016,.022,.030), (.085,.101,.122))
steel = material('Weathered structural steel', (.023,.028,.033), (.085,.097,.11), .65, .4)
glass = material('Smoked glazing', (.015,.043,.055), metal=.35, rough=.19)
warm = material('Amber practicals', (1,.37,.11), glow=4)
rose = material('Rose entrance sign', (.9,.064,.29), glow=3)
paving = material('Wet pavement', (.016,.021,.028), (.063,.078,.083), .25, .32)

def box(name, loc, size, mat, bevel=.035):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    obj = bpy.context.object
    obj.name = name
    obj.dimensions = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.data.materials.append(mat)
    if bevel:
        edge = obj.modifiers.new('Rounded edges', 'BEVEL')
        edge.width = bevel
        edge.segments = 2
        obj.modifiers.new('Face normals', 'WEIGHTED_NORMAL')
    return obj

# Plug & Play block from game coordinates, centered at x=35, z=371.
# Blender X = game X, Blender Y = -game Z, Blender Z = height above terrace.
box('Upper tower core', (.25,0,24.5), (16.5,24.8,39), concrete)
box('Ground-floor transfer beam', (0,0,5.25), (18,26,.50), steel)
box('Roof cap', (0,0,43.7), (18,26,.6), steel)
for x in [-8.65,8.65]:
    for y in [-12.5,-8,-4,4,8,12.5]:
        box('Steel pilaster', (x,y,24.6), (.6,.44,38.2), steel)
    for floor in range(10):
        z = 7.1 + floor * 3.72
        box('Floor spandrel', (x,0,z-1.17), (.66,25.6,.42), steel)
        for y in [-10,-6,-2,2,6,10]:
            mat = warm if random.random() < .11 else glass
            box('Recessed glazing bay', (x*.965,y,z), (.15,3.3,1.5), mat)
            box('Glazing mullion', (x*.979,y,z), (.14,.07,1.5), steel)
for y in [-12.65,12.65]:
    for floor in range(10):
        z = 7.1 + floor * 3.72
        box('End-wall spandrel', (0,y,z-1.17), (17.4,.4,.42), steel)
        for x in [-5.4,-1.8,1.8,5.4]:
            box('End-wall glazing', (x,y,z), (2.9,.11,1.5), glass)
for y in [-10,-7,-4,4,7,10]:
    box('Ground-floor cladding panel', (-8.98,y,2.3), (.12,2.7,3.7), steel)
    for z in [1.07,1.22,1.37,1.52]:
        box('Louver', (-9.05,y,z), (.1,1.85,.055), concrete, .01)
box('Entry canopy', (-9.48,0,3.56), (1.9,4.2,.30), steel)
box('Canopy downlight', (-9.54,0,3.39), (.20,2.55,.06), warm, .01)
bpy.ops.object.text_add(location=(-10.45,0,3.60))
sign = bpy.context.object
sign.name = 'Plug & Play canopy lettering'
sign.rotation_euler = (1.570796,0,-1.570796)
sign.data.body = 'PLUG & PLAY'
sign.data.align_x = 'CENTER'
sign.data.align_y = 'CENTER'
sign.data.size = .40
sign.data.extrude = .008
sign.data.materials.append(rose)


# Export only the exterior dress meshes. The game owns the shell, portal and interior.

exterior = ('Upper tower core', 'Ground-floor transfer beam', 'Roof cap',
            'Steel pilaster', 'Floor spandrel', 'Recessed glazing bay',
            'Glazing mullion', 'End-wall spandrel', 'End-wall glazing',
            'Ground-floor cladding panel', 'Louver', 'Entry canopy',
            'Canopy downlight', 'Plug & Play canopy lettering')
cyan = material('Cyan service indicator', (.04,.65,1), glow=4)
for y in [-11.85,11.85]:
    for offset in [0,.24,.48]:
        box('Facade conduit', (-8.98,y+offset,23.7), (.13,.12,36.5), steel)
    for height in [7.5,17,26.5,36]:
        box('Conduit junction', (-9.02,y+.22,height), (.33,.87,.56), steel)
        box('Junction status light', (-9.20,y+.22,height), (.04,.3,.038), cyan, .008)
box('Canopy rose light', (-10.24,0,3.445), (.11,3.95,.06), rose, .012)
exterior += ('Facade conduit', 'Conduit junction', 'Junction status light', 'Canopy rose light')

# Procedural nodes are Blender-only. Retain their tonal midpoint as a portable PBR factor.
for mat, color in [(concrete, (.044,.055,.069)), (steel, (.044,.052,.061))]:
    shader = mat.node_tree.nodes.get('Principled BSDF')
    for key in ('Base Color', 'Normal'):
        for link in list(shader.inputs[key].links):
            mat.node_tree.links.remove(link)
    shader.inputs['Base Color'].default_value = (*color, 1)

groups = {}
for obj in list(bpy.context.scene.objects):
    if obj.name.startswith(exterior):
        bpy.ops.object.select_all(action='DESELECT')
        obj.select_set(True)
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.convert(target='MESH')
        mesh = bpy.context.object
        groups.setdefault(mesh.data.materials[0].name, []).append(mesh)
merged = []
for name, meshes in groups.items():
    bpy.ops.object.select_all(action='DESELECT')
    for mesh in meshes:
        mesh.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    bpy.ops.object.join()
    meshes[0].name = 'Plug & Play - ' + name
    merged.append(meshes[0])
bpy.ops.object.select_all(action='DESELECT')
for mesh in merged:
    mesh.select_set(True)
bpy.ops.export_scene.gltf(filepath=sys.argv[-1], use_selection=True, export_yup=True)
