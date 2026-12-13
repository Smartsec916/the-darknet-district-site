"""District service terminal. The runtime reuses the aisle trim material. Uses the District's PBR swatches."""
import sys, math
from pathlib import Path
import bpy
from mathutils import Vector

root = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(root/'tools/fidelity'))
from modules import scene, panel, shaft, finish, report
out = root/'work/fidelity'
out.mkdir(exist_ok=True)

# Anchor and raised maintenance panels. Preserve the scanner terminal's service envelope.
panel(0, 0, .026, .58, .54, .052, 'rubber', .021)
panel(0, 0, .064, .55, .505, .034, 'steel', .014)
panel(0, 0, .109, .49, .459, .056, 'graphite', .024)
panel(0, .004, .58, .445, .395, .91, 'slate', .039)
for x in [-.204,.204]:
    panel(x,-.194,.531,.045,.048,.805,'graphite',.015)
    panel(x,-.218,.699,.019,.006,.292,'steel',.003)
    panel(x,-.219,.315,.02,.007,.154,'ochre',.003)
    for y in [-.211,.211]:
        shaft(x,y,.087,.022,.014,'steel','z',6)
panel(0,-.197,.364,.344,.042,.393,'graphite',.018)
panel(0,-.22,.38,.292,.014,.184,'rubber',.006)
for j in range(7):
    panel(0,-.23,.304+j*.025,.27,.022,.011,'slate',tilt=.3)
for x in [-.143,.143]:
    for z in [.21,.525,.617,.841]:
        shaft(x,-.223,z,.008,.015,'steel','y',6)
for s in [-1,1]:
    panel(.225*s,.002,.556,.016,.282,.683,'graphite',.007)
    panel(.235*s,.004,.418,.009,.196,.28,'slate')
    panel(.232*s,0,.758,.01,.21,.114,'rubber')
    for j in range(4):
        panel(.238*s,0,.718+.024*j,.012,.196,.009,'graphite')
# Contactless reader and receipt port
panel(0,-.196,.715,.34,.05,.268,'petrol',.017)
panel(0,-.234,.73,.169,.032,.19,'rubber',.012)
panel(.114,-.224,.744,.028,.01,.064,'graphite',.004)
panel(.114,-.231,.758,.017,.006,.021,'ice',.002)
panel(-.118,-.222,.717,.042,.007,.135,'steel')
for j in range(8):
    panel(-.118,-.227,.675+.012*j,.038 if j%3 else .02,.003,.004,'tar')
panel(0,-.205,.914,.35,.067,.092,'graphite',.016)
panel(0,-.24,.916,.264,.009,.035,'rubber',.004)
panel(0,-.254,.897,.277,.04,.008,'steel',tilt=.15)
# Pitch the bezel along the analytic display plane.
angle=math.atan(.45)
def bezel(x,y,z,w,d,h,m,r=.0):
    panel(x,-.07+y*math.cos(angle)-z*math.sin(angle),1.168+y*math.sin(angle)+z*math.cos(angle),w,d,h,m,r,tilt=angle)
bezel(0,0,-.075,.566,.53,.125,'graphite',.024)
bezel(0,0,-.031,.565,.524,.009,'steel',.004)
bezel(0,0,-.009,.545,.502,.015,'rubber',.007)
for x in [-.25,.25]:
    bezel(x,0,.012,.032,.491,.045,'slate',.011)
    bezel(x,-.165,.035,.012,.113,.004,'ochre')
for y in [-.222,.222]:
    bezel(0,y,.002,.468,.026,.018,'graphite',.006)
for x in [-.174,-.127,-.08]:
    bezel(x,-.222,.012,.024,.006,.004,'ice' if x<-.15 else 'steel')
# Hinged optical head. All lenses are recessed.
panel(.182,.163,1.216,.061,.058,.41,'graphite',.014)
panel(.182,.163,1.36,.07,.066,.04,'steel',.011)
shaft(.182,.157,1.435,.046,.141,'steel','x',10)
panel(.182,.105,1.434,.156,.142,.121,'petrol',.019)
panel(.182,.032,1.43,.131,.023,.082,'rubber',.009)
for y,r,m in [(.015,.031,'steel'),(.008,.022,'glass')]:
    shaft(.167,y,1.43,r,.009,m,'y',12)
shaft(.222,.018,1.43,.009,.009,'amber','y',8)
finish('service-terminal')
assert report['service-terminal']['triangles'] <= 2300
print(report)
bpy.ops.export_scene.gltf(filepath=str(out/'terminal-source.glb'),export_format='GLB',export_yup=True,
    export_animations=False,export_cameras=False,export_lights=False,export_vertex_color='ACTIVE',
    export_all_vertex_colors=False,export_materials='NONE',export_texcoords=True)
for loc,energy,color in [((-1.2,-1.7,2.5),72,(.92,.83,.74)),((1.2,.52,1.8),55,(.36,.76,1.)),((.4,-2.2,.4),24,(.63,.72,1.))]:
    bpy.ops.object.light_add(type='AREA',location=loc)
    o=bpy.context.object
    o.data.energy=energy
    o.data.size=1.4
    o.data.color=color
    o.rotation_euler=(Vector((0,0,.75))-o.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(1.7,-2.55,1.94))
scene.camera=bpy.context.object
scene.camera.rotation_euler=(Vector((0,0,.775))-scene.camera.location).to_track_quat('-Z','Y').to_euler()
scene.render.engine='CYCLES'
scene.cycles.samples=5
scene.cycles.use_denoising=True
scene.render.resolution_x=630
scene.render.resolution_y=800
scene.render.resolution_percentage=100
scene.render.filepath=str(out/'terminal.png')
bpy.ops.render.render(write_still=True)
