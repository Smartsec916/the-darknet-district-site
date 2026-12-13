"""Oxygen lounge. Nine-metre bar with removable access panels and a bullnose top."""
from pathlib import Path
import sys
import bpy
from math import pi, cos, sin
from mathutils import Vector

sys.path.insert(0, str(Path.cwd()/'tools'/'fidelity'))
from modules import scene, panel, section, shaft, finish, report, OUT

# District frame centred on 10, 38.47. The customer is on the -Z side.
def part(x,y,z,w,h,d,material,bevel=0):
    panel(-x,-z,y,w,d,h,material,bevel)

def sweep(x,w,outline,m):
    # Outline pairs are distance towards customer and elevation.
    n=len(outline)
    verts=[(end,front,y) for end in [-w/2,w/2] for front,y in outline]
    faces=[list(reversed(range(n))),list(range(n,n*2))]
    for j in range(n):
        k=(j+1)%n
        faces.append([j,k,k+n,j+n])
    section((-x,0,0),verts,faces,m)

# Folded stainless worktop, ogee edge, drip channel and insulated pad.
profile=[(-.63,1.05),(.59,1.05)]
for j in range(1,9):
    theta=pi*j/8-pi/2
    profile.append((.59+.04*cos(theta),1.08+.03*sin(theta)))
profile.extend([(-.545,1.11),(-.549,1.104),(-.581,1.104),(-.585,1.11),(-.625,1.11),(-.63,1.105)])
for j in range(6):
    x=(j-2.5)*1.54
    sweep(x,1.539,profile,'steel')
    part(x,1.111,-.132,1.53,.002,.55,'graphite')
    part(x,1.105,.565,1.53,.001,.029,'rubber')
part(0,1.021,-.512,9.03,.055,.119,'rubber',.009)
part(0,1.002,-.545,9.03,.019,.079,'oxide',.006)
part(0,.066,.042,8.83,.13,.89,'rubber',.018)
part(0,.555,.056,8.934,.855,.883,'graphite',.026)
part(0,.141,.036,9.015,.068,1.015,'steel',.017)
# Outer access leaves have louvred vents. Removable centre sections are
# retained in deep vertical channels with insulated, recessed pulls.
for j in range(8):
    x=(j-3.5)*1.12
    part(x,.576,-.404,1.052,.813,.062,'rubber',.014)
    part(x,.584,-.443,1.011,.737,.054,'petrol' if j in (0,3,4,7) else 'oxide',.02)
    if j in (0,7):
        part(x,.55,-.481,.74,.385,.022,'rubber',.009)
        for k in range(9):
            panel(-x,.501,.4+.038*k,.693,.042,.017,'graphite',tilt=-.41)
    else:
        part(x,.523,-.476,.812,.428,.023,'graphite',.008)
        part(x,.522,-.49,.776,.386,.011,'slate')
        part(x,.856,-.48,.28,.079,.028,'rubber',.01)
        part(x,.875,-.504,.245,.024,.029,'steel',.008)
    for dx in (-.449,.449):
        for y in (.265,.905):
            shaft(-x-dx,.474,y,.012,.014,'steel','y',6)
for j in range(9):
    x=(j-4)*1.12
    sweep(x,.072,[(.372,.157),(.514,.157),(.49,.8),(.545,.958),(.545,1.006),(.372,1.006)],'graphite')
    part(x,.59,-.508,.025,.785,.014,'steel')
for dx in [-4.483,4.483]:
    part(dx,.568,.036,.069,.86,1.017,'petrol',.022)
# Foot tube sits on cast triangular supports, all within the existing bar.
shaft(0,.67,.24,.029,8.82,'steel','x',16)
for j in range(6):
    x=(j-2.5)*1.64
    sweep(x,.045,[(.45,.122),(.692,.222),(.692,.256),(.45,.245)],'graphite')
    shaft(-x,.67,.24,.043,.086,'oxide','x',12)
    shaft(-x,.67,.24,.035,.097,'steel','x',12)
# The old near-black hall tile stays below the bar. A slip-resistant
# service floor sits 6 mm above it. Narrow open joints reveal the old tile.
for iz in range(13):
    for ix in range(13):
        x=ix-6
        z=iz+28.95-38.47
        pts=[(-.497,-.497,0),(.497,-.497,0),(.497,.497,0),(-.497,.497,0)]
        section((-x,-z,.026),pts,[(0,1,2,3)],'tar' if iz!=7 else 'graphite')
for edge in [-6.52,6.52]:
    part(edge,.024,-3.52,.033,.009,13,'steel')
finish('oxygen', project_pod_floor=False)
print(report)
assert report['oxygen']['triangles'] < 7000
bpy.ops.export_scene.gltf(filepath=str(OUT/'oxygen-source.glb'),export_format='GLB',export_yup=True,
    export_animations=False,export_cameras=False,export_lights=False,export_vertex_color='ACTIVE',
    export_all_vertex_colors=False,export_materials='NONE',export_texcoords=True)
for pos, power, hue in [((-2.2,-1.9,3.5),130,(.95,.79,.6)),((.3,2.8,3.4),164,(.48,.74,1)),((-2,.8,1.5),45,(.6,.8,1))]:
    bpy.ops.object.light_add(type='AREA',location=pos)
    ob=bpy.context.object
    ob.data.energy=power
    ob.data.size=1.45
    ob.data.color=hue
    ob.rotation_euler=(Vector((0,0,1.25))-ob.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(3.8,9,3.75))
scene.camera=bpy.context.object
scene.camera.rotation_euler=(Vector((0,0,0.66))-scene.camera.location).to_track_quat('-Z','Y').to_euler()
scene.render.engine='CYCLES'
scene.cycles.samples=5
scene.cycles.use_denoising=True
scene.render.resolution_x=1100
scene.render.resolution_y=500
scene.render.resolution_percentage=100
scene.render.filepath=str(OUT/'oxygen.png')
bpy.ops.render.render(write_still=True)
