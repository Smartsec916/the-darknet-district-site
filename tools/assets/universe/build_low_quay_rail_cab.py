"""Build the streamlined Low Quay train cab with Blender in background mode."""
from math import cos, pi, sin
from pathlib import Path

import bmesh
import bpy

ROOT = Path(__file__).resolve().parents[3]
OUT = ROOT / "void-runner/assets/models/low-quay/high-speed-rail-cab.glb"
bpy.ops.wm.read_factory_settings(use_empty=True)


def material(name, color, metal, rough, emission=0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (*color, 1)
    shader.inputs["Metallic"].default_value = metal
    shader.inputs["Roughness"].default_value = rough
    shader.inputs["Emission Color"].default_value = (*color, 1)
    shader.inputs["Emission Strength"].default_value = emission
    return mat


body = material("Brushed titanium rail car", (.19, .24, .3), .42, .33, .12)
visor = material("Smoked wraparound cockpit glazing", (.018, .047, .076), .43, .17, .18)
frame = material("Graphite lower sill", (.029, .035, .051), .3, .43)
marker = material("Blue running lights", (.055, .38, 1), .08, .32, 3.4)

# Cross-sections outside the rigid car end. Blender -Y becomes game +Z.
# Each row defines longitudinal offset, half-width, floor and roof elevation.
sections = [
    (0.00, 1.65, .33, 3.54),
    (.32, 1.64, .36, 3.49),
    (1.15, 1.57, .39, 3.32),
    (2.10, 1.43, .44, 2.85),
    (3.15, 1.17, .51, 2.17),
    (4.15, .76, .65, 1.58),
    (4.82, .34, .82, 1.29),
    (5.08, .05, .96, 1.15),
]
segments = 24
points = []
for z, width, floor, roof in sections:
    middle, radius = (floor + roof) / 2, (roof - floor) / 2
    for index in range(segments):
        angle = 2 * pi * index / segments
        x, y = cos(angle), sin(angle)
        points.append((width * (abs(x) ** .67) * (1 if x >= 0 else -1),
                       -z, middle + radius * (abs(y) ** .72) * (1 if y >= 0 else -1)))

faces = [tuple(reversed(range(segments)))]
finishes = [0]
for row in range(len(sections) - 1):
    base = row * segments
    for i in range(segments):
        j = (i + 1) % segments
        faces.append((base + i, base + j, base + segments + j, base + segments + i))
        if row in (2, 3) and 2 <= i <= 9:
            finishes.append(1)
        elif row >= 4 and i in (0, 11):
            finishes.append(3)
        elif 13 <= i <= 22:
            finishes.append(2)
        else:
            finishes.append(0)
faces.append(tuple(range((len(sections) - 1) * segments, len(sections) * segments)))
finishes.append(2)

mesh = bpy.data.meshes.new("High-speed rail cab")
mesh.from_pydata(points, [], faces)
for mat in (body, visor, frame, marker):
    mesh.materials.append(mat)
for face, finish in zip(mesh.polygons, finishes):
    face.material_index = finish
    face.use_smooth = face.loop_total == 4
bm = bmesh.new()
bm.from_mesh(mesh)
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
bm.to_mesh(mesh)
bm.free()
bpy.context.collection.objects.link(bpy.data.objects.new(mesh.name, mesh))

OUT.parent.mkdir(parents=True, exist_ok=True)
bpy.ops.export_scene.gltf(filepath=str(OUT), export_yup=True)
