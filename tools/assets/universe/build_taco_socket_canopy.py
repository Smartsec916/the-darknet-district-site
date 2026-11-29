"""Build Taco Socket's canopy with Blender in background mode.

blender -b --python tools/assets/universe/build_taco_socket_canopy.py
"""
from pathlib import Path
import bpy
import bmesh

ROOT = Path(__file__).resolve().parents[3]
OUTPUT = ROOT / "void-runner/assets/models/low-quay/taco-socket-canopy.glb"

bpy.ops.wm.read_factory_settings(use_empty=True)


def finish(name, color, metal, roughness, emission=0):
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    shader = material.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (*color, 1)
    shader.inputs["Metallic"].default_value = metal
    shader.inputs["Roughness"].default_value = roughness
    shader.inputs["Emission Color"].default_value = (*color, 1)
    shader.inputs["Emission Strength"].default_value = emission
    return material


def sweep(name, left, right, section, material):
    # The GLB origin is the stall centre at ground level. Blender -Y is the service face.
    ring = [(-z, height) for z, height in section]
    size = len(ring)
    vertices = [(x, y, h) for x in (left, right) for y, h in ring]
    faces = [tuple(reversed(range(size))), tuple(range(size, 2 * size))]
    for index in range(size):
        next_index = (index + 1) % size
        faces.append((index, next_index, next_index + size, index + size))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    mesh.materials.append(material)
    bevel = obj.modifiers.new("Rolled edges", "BEVEL")
    bevel.width, bevel.segments = 0.012, 2
    obj.modifiers.new("Weighted normals", "WEIGHTED_NORMAL")


enamel = finish("Brushed plum enamel", (0.15, 0.032, 0.09), 0.48, 0.34, 0.08)
chrome = finish("Satin chrome end caps", (0.47, 0.39, 0.49), 0.65, 0.3, 0.02)
depth = 0.735
profile = [(depth * i / 8, 2.72 - 0.18 * (i / 8) ** 2) for i in range(-8, 9)]
section = profile + [(z, height - 0.089) for z, height in reversed(profile)]
sweep("Continuous barrel canopy", -1.61, 1.61, section, enamel)
for left, right in [(-1.665, -1.61), (1.61, 1.665)]:
    sweep("Chrome canopy rim", left, right, section, chrome)

OUTPUT.parent.mkdir(parents=True, exist_ok=True)
bpy.ops.export_scene.gltf(filepath=str(OUTPUT), export_apply=True, export_yup=True)
