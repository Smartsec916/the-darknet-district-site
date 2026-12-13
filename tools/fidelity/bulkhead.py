"""Guarded linear service lamp. Blender -b -P tools/fidelity/bulkhead.py."""
import sys
from pathlib import Path
import bpy
from math import cos, sin, pi

sys.path.insert(0, str(Path.cwd()/'tools'/'fidelity'))
from modules import panel, shaft, cable, finish, report, OUT, objects
from surfaces import swatches

# Mounting plate and two cast eyes. Blender +Y points away from the wall.
panel(0,.034,.048,.48,.072,.21,'graphite',.021)
panel(0,.077,.056,.36,.026,.135,'petrol',.012)
for side in (-1,1):
    x=side*.189
    for z in (-.007,.112):
        shaft(x,.075,z,.017,.023,'steel','y',6)
    panel(side*.128,.186,.105,.045,.247,.056,'slate',.009)
    cable([(side*.128,.066,-.024),(side*.128,.09,-.024),
           (side*.128,.24,.091),(side*.128,.284,.091)],.013,'steel')
    shaft(side*.213,.18,.053,.024,.086,'rubber','x',8)

# Folded overhanging rain shield with a rolled drip lip, ribbed end seals
# and reflector. Babylon supplies the lens so colour can vary by site.
panel(0,.249,.08,.661,.344,.048,'graphite',.018)
panel(0,.407,.048,.654,.026,.063,'ochre',.006)
panel(0,.242,.051,.585,.263,.016,'poly',.006)
for x in (-.302,.302):
    panel(x,.257,-.012,.057,.24,.157,'graphite',.018)
    shaft(x,.26,-.013,.065,.083,'slate','x',12)
    shaft(x*1.15,.26,-.013,.03,.024,'rubber','x',10)
    shaft(x*1.19,.26,-.013,.014,.018,'steel','x',6)
for z,y in ((.026,.366),(-.107,.26),(.026,.154)):
    shaft(0,y,z,.007,.598,'steel','x',8)
for i in range(-3,4):
    wire=[(i*.082,.26+.105*cos(a*pi/8),.014-.121*sin(a*pi/8)) for a in range(9)]
    cable(wire,.005,'slate')
finish('bulkhead',project_pod_floor=False)
print(report)
assert report['bulkhead']['triangles'] < 3800

mesh=objects['bulkhead'].data
ao=mesh.color_attributes.active_color.data
saved=[tuple(x.color) for x in ao]
palette=list(swatches.values())
for i,loop in enumerate(mesh.loops):
    u,v=mesh.uv_layers.active.data[i].uv
    color=palette[int(u*4)+4*int(v*4)][0]
    ao[i].color=tuple(saved[i][c]*(color[c]/255)**2.2 for c in range(3))+(1,)
bpy.ops.export_scene.gltf(filepath=str(OUT/'bulkhead-source.glb'),export_format='GLB',export_yup=True,
    export_animations=False,export_cameras=False,export_lights=False,export_vertex_color='ACTIVE',
    export_all_vertex_colors=False,export_materials='NONE',export_texcoords=True)
