"""District chilled vending cabinet, meters. Stock, glass, lamps and controls are live."""
from pathlib import Path
import sys
import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from modules import scene, panel, shaft, finish, report, OUT

# Work in the machine's local coordinate frame with X toward the customer.
def part(x, y, z, depth, height, width, material, bevel=0, slope=0):
    panel(-x, -z, y, depth, width, height, material, bevel, roll=slope)

def stud(x,y,z,r=.009,material='steel'):
    shaft(-x,-z,y,r,.012,material,'x',6)

for z in [-.68,.68]:
    for x in [-.38,.38]:
        shaft(-x,-z,.049,.058,.098,'rubber','z',8)
part(0,.123,0,.98,.105,1.57,'graphite',.032)
part(0,.177,0,.97,.02,1.56,'steel')
part(-.466,1.16,0,.068,2.03,1.52,'slate',.022)
part(-.008,2.14,0,.978,.116,1.59,'petrol',.03)
for z in [-.765,.765]:
    part(-.02,1.155,z,.95,2.014,.068,'petrol',.023)
    part(.457,1.178,z,.08,1.988,.063,'graphite',.018)
    part(.497,1.197,z,.012,1.88,.022,'steel')
    for y in [.26,1.146,2.08]:
        stud(.509,y,z)
    side=1 if z>0 else -1
    part(-.062,1.19,side*.798,.572,1.43,.01,'slate',.004)
    part(-.057,.682,side*.805,.465,.262,.014,'graphite',.005)
    for i in range(8):
        part(-.057,.582+i*.028,side*.815,.392,.014,.019,'steel')
# Cold bay with a separate insulated control column.
part(.427,2.007,0,.108,.182,1.48,'graphite',.023)
part(.484,2.067,-.192,.015,.018,1.025,'steel')
part(.486,1.983,-.186,.012,.063,1.072,'rubber')
for i in range(17):
    part(.495,1.984,-.671+.061*i,.011,.047,.029,'slate')
part(.482,2.018,.565,.014,.095,.258,'oxide',.005)
part(-.024,1.258,.368,.856,1.347,.024,'graphite')
part(.446,1.254,.563,.09,1.343,.374,'slate',.019)
part(.493,1.478,.568,.01,.832,.335,'graphite',.004)
part(.495,.965,.576,.01,.377,.308,'petrol',.004)
for y in [.702,1.223,1.883]:
    for z in [.416,.724]:
        stud(.503,y,z)
part(.48,.725,.58,.034,.104,.252,'rubber')
for y in [.705,.73,.755]:
    part(.508,y,.58,.016,.011,.209,'steel')
part(-.415,1.264,-.18,.024,1.333,1.098,'slate')
for z in [-.708,.338]:
    part(-.345,1.259,z,.1,1.307,.028,'steel')
for z in [-.728,.365]:
    part(.478,1.257,z,.059,1.349,.041,'rubber',.012)
    part(.503,1.257,z,.023,1.335,.024,'steel',.005)
for y in [.592,1.923]:
    part(.472,y,-.18,.07,.031,1.101,'rubber')
for y in [.737,1.787]:
    shaft(-.51,.736,y,.016,.156,'graphite','z',10)
    for offset in [-.055,.055]:
        shaft(-.51,.736,y+offset,.019,.032,'steel','z',10)
# Live stock sits in twenty channels. Keep price strips clear at x=.402.
for row in range(4):
    sy=.64+(3-row)*.315
    part(-.013,sy,-.18,.8,.014,1.063,'slate',.005)
    part(.382,sy+.012,-.18,.034,.05,1.067,'graphite',.006)
    for c in range(6):
        part(-.009,sy+.037,-.7+c*.208,.722,.06,.006,'steel')
    for c in range(5):
        z=-.596+c*.208
        part(.015,sy+.011,z,.66,.006,.164,'rubber')
        part(-.317,sy+.078,z,.054,.143,.176,'graphite',.015)
# Folded lower housing, return tray, kick guard and compressor intake.
part(.43,.543,0,.134,.101,1.489,'petrol',.017)
part(.43,.22,0,.134,.075,1.476,'graphite',.013)
part(.431,.375,-.675,.13,.244,.15,'petrol')
part(.431,.375,.477,.13,.244,.516,'petrol')
part(.154,.363,-.18,.027,.251,.865,'rubber')
part(.316,.25,-.18,.34,.017,.858,'steel')
for y in [.249,.481]:
    part(.493,y,-.18,.037,.028,.881,'steel',.009)
part(.491,.371,.497,.023,.209,.38,'rubber',.009)
for j in range(6):
    part(.505,.298+.029*j,.496,.029,.015,.331,'graphite',slope=-.36)
part(-.076,2.25,.009,.586,.114,1.017,'graphite',.023)
for i in range(4):
    part(.216,2.218+i*.023,.009,.018,.012,.908,'steel',slope=-.42)
finish('dispenser')
print(report)
assert report['dispenser']['triangles']<5500
bpy.ops.export_scene.gltf(filepath=str(OUT/'dispenser-source.glb'),export_format='GLB',export_yup=True,
    export_animations=False,export_cameras=False,export_lights=False,export_vertex_color='ACTIVE',
    export_all_vertex_colors=False,export_materials='NONE',export_texcoords=True)
for pos, power, hue in [((-2.2,-1.9,3.5),130,(.95,.79,.6)),((.3,2.8,3.4),164,(.48,.74,1)),((-2,.8,1.5),45,(.6,.8,1))]:
    bpy.ops.object.light_add(type='AREA',location=pos)
    ob=bpy.context.object
    ob.data.energy=power
    ob.data.size=1.45
    ob.data.color=hue
    ob.rotation_euler=(Vector((0,0,1.25))-ob.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(-4.1,-2.06,2.03))
scene.camera=bpy.context.object
scene.camera.rotation_euler=(Vector((0,0,1.14))-scene.camera.location).to_track_quat('-Z','Y').to_euler()
scene.render.engine='CYCLES'
scene.cycles.samples=5
scene.cycles.use_denoising=True
scene.render.resolution_x=660
scene.render.resolution_y=800
scene.render.resolution_percentage=100
scene.render.filepath=str(OUT/'dispenser.png')
bpy.ops.render.render(write_still=True)
