"""Upright CRT housing. Game-specific art and controls stay live."""
from pathlib import Path
import sys
import bpy
from math import pi, cos, sin, atan2
from mathutils import Vector

sys.path.insert(0, str(Path.cwd()/'tools'/'fidelity'))
from modules import scene, panel, section, shaft, finish, report, OUT

# The CRT glass faces local -Z.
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

# An upright CRT cabinet. Origin at floor centre. Positive front distances
# in the milled side profiles correspond to negative District Z.
for x in (-.281,.281):
    for z in (-.253,.36):
        shaft(-x,-z,.043,.052,.086,'rubber','z',8)
part(0,.104,.043,.688,.087,.77,'graphite',.018)
part(0,.541,.049,.681,.811,.778,'petrol',.026)
part(0,.542,-.343,.648,.783,.012,'graphite',.004)
part(0,.541,-.346,.544,.676,.009,'rubber')
part(0,.542,-.351,.526,.653,.009,'slate')
part(0,.172,-.347,.64,.071,.018,'steel',.006)
# Router-cut cheek boards follow the hood, neck and control overhang.
cheek=[(-.444,.09),(.315,.09),(.341,.125),(.341,.854),(.387,.904),(.551,.906),
       (.597,.949),(.597,1.013),(.232,1.106),(.154,1.193),(.079,1.582),
       (.124,1.739),(.216,1.788),(.216,2.025),(.186,2.068),(-.342,2.068),
       (-.448,1.944)]
for sign in (-1,1):
    sweep(sign*.348,.035,cheek,'petrol')
    # Thin metal channel around the routed edge.
    for (a,b),(c,d) in zip(cheek,cheek[1:]):
        dy,df=d-b,c-a
        panel(-sign*.363,(a+c)*.5,(b+d)*.5,.012,(dy*dy+df*df)**.5,.014,'steel',tilt=atan2(dy,df))
    for y,z in [(.155,-.26),(.154,.341),(.873,.373),(1.866,.264),(1.98,-.127)]:
        shaft(-sign*.369,-z,y,.009,.009,'graphite','x',6)
# Rear ventilation and tube chassis. The screen is tilted by the live renderer.
part(0,1.456,.394,.66,1.046,.089,'graphite',.018)
part(0,1.421,.164,.671,.762,.359,'rubber',.032)
part(0,1.048,-.087,.665,.094,.334,'graphite',.008)
part(0,1.711,.072,.66,.078,.298,'graphite',.014)
for side in (-1,1):
    panel(-side*.307,.074,1.38,.055,.039,.528,'graphite',.009,tilt=.12)
for dy in (-.254,.254):
    panel(0,.074-dy*.12,1.38+dy,.595,.039,.051,'graphite',.007,tilt=.12)
# Recessed speakers, illuminated title glass and retainers.
part(0,1.778,.08,.668,.086,.49,'rubber',.015)
for side in (-1,1):
    for j in range(8):
        part(side*(.128+.021*j),1.778,-.166,.008,.041,.006,'graphite')
part(0,1.932,.063,.676,.243,.446,'graphite',.012)
for y in (1.813,2.047):
    part(0,y,-.17,.689,.022,.039,'steel',.005)
part(0,2.037,.236,.682,.05,.338,'graphite',.014)
part(0,.945,-.416,.686,.077,.352,'rubber',.013)
part(0,.961,-.59,.68,.046,.018,'steel',.009)
# Sloping console below existing joystick / game-specific controls.
panel(0,.42,1.03,.707,.36,.068,'graphite',.013,tilt=-.22)
finish('cabinet')
print(report)
assert report['cabinet']['triangles'] < 3200
bpy.ops.export_scene.gltf(filepath=str(OUT/'cabinet-source.glb'),export_format='GLB',export_yup=True,
    export_animations=False,export_cameras=False,export_lights=False,export_vertex_color='ACTIVE',
    export_all_vertex_colors=False,export_materials='NONE',export_texcoords=True)
for pos, power, hue in [((-2.2,-1.9,3.5),130,(.95,.79,.6)),((.3,2.8,3.4),164,(.48,.74,1)),((-2,.8,1.5),45,(.6,.8,1))]:
    bpy.ops.object.light_add(type='AREA',location=pos)
    ob=bpy.context.object
    ob.data.energy=power
    ob.data.size=1.45
    ob.data.color=hue
    ob.rotation_euler=(Vector((0,0,1.25))-ob.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(1.9,3.7,2.08))
scene.camera=bpy.context.object
scene.camera.rotation_euler=(Vector((0,0,1.05))-scene.camera.location).to_track_quat('-Z','Y').to_euler()
scene.render.engine='CYCLES'
scene.cycles.samples=5
scene.cycles.use_denoising=True
scene.render.resolution_x=540
scene.render.resolution_y=730
scene.render.resolution_percentage=100
scene.render.filepath=str(OUT/'cabinet.png')
bpy.ops.render.render(write_still=True)
