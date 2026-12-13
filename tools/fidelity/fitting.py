"""District wardrobe scanner. Local +Y faces the player camera. All dimensions in metres."""
import sys
from pathlib import Path
from math import sin, cos, pi
import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).parent))
from modules import OUT, scene, panel, shaft, cable, rivets, finish, section

# Recessed rear shell, removable liners, vent slots and a low kick plate.
panel(0,-1.06,1.15,2.44,.16,2.3,'rubber',.05)
panel(0,-.96,1.27,1.64,.07,1.76,'petrol',.025)
for s in [-1,1]:
    panel(s*.398,-.92,1.26,.787,.05,1.67,'slate',.018)
    rivets([s*.74],-.89,[.48,2.04])
    panel(s*.4,-.925,.166,.79,.16,.31,'graphite',.021)
    panel(s*.4,-.835,.183,.65,.025,.172,'rubber',.01)
    for j in range(5):
        panel(s*.4,-.81,.12+.031*j,.628,.022,.012,'steel',tilt=-.36)
    # Grounded uprights, rails, split inspection lamps and travelling collars.
    x=s*.963
    panel(x,-.87,1.16,.294,.29,2.32,'graphite',.04)
    panel(x,-.726,1.19,.205,.058,2.05,'rubber',.018)
    shaft(s*1.161,-.832,1.14,.045,2.25,'steel')
    for z in [.18,1.79,2.13]:
        panel(s*1.103,-.82,z,.252,.16,.092,'graphite',.024)
    for z,h in [(.59,.55),(1.55,1.164)]:
        panel(x,-.685,z,.108,.048,h+.034,'steel',.012)
        panel(x,-.654,z,.052,.019,h,'ice' if s==1 else 'amber',.006)
    for z in [.147,.92,2.202]:
        panel(x,-.728,z,.313,.226,.137,'petrol',.018)
        rivets([x-.109,x+.109],-.61,[z])
        panel(x,-.608,z,.135,.022,.036,'ochre',.006)
    panel(s*.808,-.87,1.985,.106,.105,.486,'graphite',.014,roll=s*.67)
    panel(s*.905,-.575,.095,.475,.642,.19,'graphite',.037)
    panel(s*.905,-.272,.111,.34,.063,.078,'hazard',.01)
    for i in range(2):
        u=s*(1.202+i*.051)
        cable([(s*1.1,-.89,.153),(u,-.89,.35),(u+s*.041,-.89,.58),
               (u,-.89,1.18),(u,-.89,1.61),(s*1.08,-.89,1.81)],.018,'rubber' if i else 'oxide')

panel(0,-.843,2.248,2.071,.35,.201,'graphite',.036)
panel(0,-.648,2.246,.891,.077,.118,'rubber',.018)
for i in range(-3,4):
    panel(i*.114,-.602,2.248,.091,.025,.028,'poly' if i else 'ice',.006)
# Index scale and local status reader, deliberately asymmetric.
for i in range(33):
    panel(.656,-.89,.55+.042*i,.069 if i%4==0 else .033,.014,.009,'poly')
panel(-.99,-.582,1.246,.254,.111,.384,'graphite',.027)
panel(-.99,-.518,1.286,.182,.028,.21,'glass',.01)
for i in range(5):
    panel(-.99,-.5,1.216+.03*i,.061+.017*i,.01,.012,'ice' if i<3 else 'slate')
for i in range(3):
    shaft(-1.045+.055*i,-.512,1.11,.018,.037,'amber' if i==0 else 'steel','y')

# Turntable. The central mat stays flush with the avatar sole plane.
for radius,z,mat in [(.79,.009,'rubber'),(.758,.012,'steel'),(.738,.015,'graphite'),
                     (.615,.018,'steel'),(.606,.019,'rubber')]:
    shaft(0,0,z-.004,radius,.008,mat,n=64)
# Dished rubber insert with a soft contact shadow under the occupant.
rings=[.22,.37,.604]
points=[(0,0,.021)]+[(r*cos(i*pi/32),r*sin(i*pi/32),.021) for r in rings for i in range(64)]
faces=[]
for i in range(64):
    a,b=i+1,1+(i+1)%64
    faces.append([0,a,b])
    for j in range(2):
        faces.append([a,a+64,b+64,b])
        a,b=a+64,b+64
section((0,0,0),points,faces,'rubber')
for i in range(48):
    t=2*pi*i/48
    shaft(.679*cos(t),.679*sin(t),.017,.015 if i%6 else .024,.008,
          'steel' if i%6 else 'ochre',n=8)
finish('fitting-bay', mat_shadow=True)
bpy.ops.export_scene.gltf(filepath=str(OUT/'kit.glb'),export_format='GLB',export_yup=True,
    export_animations=False,export_cameras=False,export_lights=False,
    export_vertex_color='ACTIVE',export_all_vertex_colors=False,
    export_image_format='JPEG',export_jpeg_quality=89)

# Studio render after export. Never include the review lights or camera in the kit.
scene.world=bpy.data.worlds.new('Studio')
scene.world.color=(.065,.08,.12)
for p,rgb,power in [((-2,2,3),(1,.68,.44),210),((2,2,3),(.43,.72,1),240)]:
    bpy.ops.object.light_add(type='AREA',location=p)
    o=bpy.context.object
    o.data.energy=power
    o.data.color=rgb
    o.data.size=2
    o.rotation_euler=(Vector((0,0,1))-o.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(1.83,4.6,2.64))
scene.camera=bpy.context.object
scene.camera.rotation_euler=(Vector((0,-.33,1.12))-scene.camera.location).to_track_quat('-Z','Y').to_euler()
scene.render.engine='CYCLES'
scene.cycles.samples=5
scene.cycles.use_denoising=True
scene.render.resolution_x=760
scene.render.resolution_y=640
scene.render.resolution_percentage=100
scene.render.filepath=str(OUT/'fitting.png')
bpy.ops.render.render(write_still=True)
