"""VR selection console with a tilted display and a split, cable-fed trunnion stand."""
from pathlib import Path
import sys
import bpy
from math import cos, sin
from mathutils import Vector

sys.path.insert(0, str(Path.cwd()/'tools'/'fidelity'))
from modules import scene, panel, section, shaft, finish, report, OUT

# Horizontal measurements face +X in District space. Pivot around the
# original menu. The first 102 mm in front of it must stay free of metal.
def body(x,y,z,w,h,d,m,r=0):
    panel(-x,-z,y,w,d,h,m,r)

def head(x,y,z,w,h,d,m,r=0):
    a=.26
    panel(-.03-x*cos(a)+y*sin(a),-z,1.42+x*sin(a)+y*cos(a),w,d,h,m,r,roll=-a)

# Recessed plinth with rubber skirt and levelling feet.
body(0,.038,0,.654,.072,1.038,'rubber',.032)
body(0,.092,0,.71,.076,1.119,'graphite',.034)
body(-.048,.149,0,.504,.046,.927,'petrol',.017)
for side in (-1,1):
    for x in (-.268,.269):
        shaft(-x,side*.48,.045,.043,.09,'rubber','z',10)
        shaft(-x,side*.48,.132,.018,.008,'steel','z',6)

# Cut-out casting plates curve under the screen. Route the cable between them.
def upright(z,t,p,m):
    n=len(p)
    pts=[(-x,b,y) for b in [-z-t/2,-z+t/2] for x,y in p]
    sides=[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
    section((0,0,0),pts,[list(reversed(range(n))),list(range(n,2*n)),*sides],m)

for side in (-1,1):
    upright(side*.346,.093,[(-.27,.157),(.18,.157),(.18,.216),(.014,.481),
        (-.05,.77),(.062,1.04),(-.14,1.22),(-.24,1.03),(-.21,.664)],'petrol')
    upright(side*.396,.013,[(-.233,.207),(.124,.207),(-.039,.462),(-.109,.777),
        (-.045,1.016),(-.145,1.102),(-.197,1.012),(-.166,.667)],'graphite')
    for x,y in [(-.177,.248),(.045,.248),(-.133,.965)]:
        shaft(-x,-side*.411,y,.017,.022,'steel','y',6)
    shaft(.159,-side*.137,.684,.025,1.043,'rubber','z',10)
    for y in (.341,.787):
        shaft(.159,-side*.137,y,.031,.022,'steel','z',10)
body(-.158,.301,0,.135,.243,.594,'graphite',.033)
body(-.087,.61,0,.125,.298,.371,'slate',.024)
for i in range(6):
    body(-.018,.548+i*.026,0,.023,.013,.298,'rubber')
shaft(.099,0,1.11,.077,.865,'graphite','y',16)
for side in (-1,1):
    shaft(.099,side*.434,1.11,.046,.02,'steel','y',12)

# Spun back, seals, glass support, extruded lips. Keep the illuminated
# strips independent of the trim atlas so the two room colors survive.
head(-.089,-.024,0,.174,.667,.914,'graphite',.068)
head(.021,0,0,.141,.875,1.14,'slate',.036)
head(.089,.017,0,.022,.778,1.02,'rubber',.009)
for side in (-1,1):
    head(.099,.012,side*.531,.041,.851,.054,'petrol',.012)
    head(.089,.012,side*.565,.104,.85,.017,'steel',.007)
    head(.09,side*.419+.005,0,.062,.043,1.034,'graphite',.012)
    for dy in (-.367,.386):
        head(.121,dy,side*.53,.008,.014,.014,'steel',.003)
    for i in range(9):
        head(-.172,.212-i*.043,side*.36,.028,.019,.117,'rubber')
head(.119,-.389,.31,.007,.028,.122,'ochre')

finish('concourse',project_pod_floor=False)
print(report)
assert report['concourse']['triangles'] < 4300
bpy.ops.export_scene.gltf(filepath=str(OUT/'concourse-source.glb'),export_format='GLB',export_yup=True,
    export_animations=False,export_cameras=False,export_lights=False,export_vertex_color='ACTIVE',
    export_all_vertex_colors=False,export_materials='NONE',export_texcoords=True)
for pos, power, hue in [((-2.2,-1.9,3.5),130,(.95,.79,.6)),((.3,2.8,3.4),164,(.48,.74,1)),((-2,.8,1.5),45,(.6,.8,1))]:
    bpy.ops.object.light_add(type='AREA',location=pos)
    ob=bpy.context.object
    ob.data.energy=power
    ob.data.size=1.45
    ob.data.color=hue
    ob.rotation_euler=(Vector((0,0,1.25))-ob.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(-3.6,2.35,1.87))
scene.camera=bpy.context.object
scene.camera.rotation_euler=(Vector((0,0,.972))-scene.camera.location).to_track_quat('-Z','Y').to_euler()
scene.render.engine='CYCLES'
scene.cycles.samples=5
scene.cycles.use_denoising=True
scene.render.resolution_x=540
scene.render.resolution_y=730
scene.render.resolution_percentage=100
scene.render.filepath=str(OUT/'concourse.png')
bpy.ops.render.render(write_still=True)
