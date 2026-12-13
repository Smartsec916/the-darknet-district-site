"""Charging wall for the viewing strip. Three recessed bays hold the live headset assets."""
from pathlib import Path
import sys
import bpy
from mathutils import Vector

sys.path.insert(0, str(Path.cwd()/'tools'/'fidelity'))
from modules import scene, panel, section, shaft, finish, report, OUT

def part(x,y,z,w,h,d,m,r=0):
    panel(-x,-z,y,w,d,h,m,r)

# Shallow floor case. Recessed kick, intake, lockable service hatch.
part(0,.065,.112,2.05,.13,.252,'rubber',.018)
part(0,.539,.118,2.117,.848,.274,'petrol',.024)
part(0,.562,.253,2.06,.756,.032,'graphite',.013)
for x in (-1.065,1.065):
    part(x,1.259,.012,.067,2.51,.114,'graphite',.013)
    part(x,1.753,.074,.032,1.445,.02,'steel')
    for y in (.218,.84,1.125,2.365):
        shaft(-x,-.087,y,.016,.018,'rubber','y',6)

# Rolled shelf with rear gutter and folded lip. Lamp diffuser is live.
part(0,.986,.131,2.2,.058,.363,'steel',.014)
part(0,.969,.307,2.2,.056,.02,'graphite',.009)
part(0,1.758,-.032,2.109,1.492,.046,'graphite')
part(0,2.499,.079,2.199,.061,.283,'petrol',.017)
part(0,2.451,.204,2.189,.04,.022,'steel',.007)
for x in (-.339,.339):
    part(x,1.734,.035,.041,1.47,.102,'graphite',.008)

for i,x in enumerate((-.68,0,.68)):
    part(x,.561,.268,.657,.711,.029,'petrol',.013)
    for j in range(5):
        panel(-x,-.285,.319+.046*j,.536,.035,.022,'graphite',.003,tilt=-.52)
    part(x,.806,.284,.231,.067,.016,'rubber')
    part(x,.825,.299,.197,.018,.028,'steel',.007)
    # Backplate and hangers take the weight of a suspended headset.
    part(x,1.743,.001,.594,1.392,.043,'rubber',.02)
    part(x,1.763,.017,.551,1.308,.025,'slate',.009)
    part(x,2.167,.048,.216,.29,.055,'graphite',.023)
    part(x,2.039,.122,.153,.04,.194,'petrol',.012)
    part(x,2.066,.122,.11,.026,.15,'rubber')
    for side in (-1,1):
        a=x+side*.12
        part(a,1.566,.041,.103,.28,.027,'petrol')
        shaft(-a,-.085,1.621,.018,.1,'steel','y',6)
        shaft(-a,-.129,1.621,.026,.024,'rubber','y',10)
        part(a,1.555,.09,.044,.116,.048,'graphite',.016)
        part(a,1.53,.109,.025,.069,.017,'rubber')
        part(x+side*.149,1.059,.139,.024,.091,.202,'graphite')
    # Charging pads, recessed contacts and channel markings.
    part(x,1.041,.137,.28,.045,.216,'rubber',.008)
    part(x,1.068,.139,.237,.017,.166,'graphite')
    for contact in (-.04,.04):
        part(x+contact,1.079,.115,.029,.007,.058,'ochre')
    for k in range(i+1):
        part(x+(k-i*.5)*.043,1.327,.032,.022,.071,.008,'ochre')

finish('cradle',project_pod_floor=False)
print(report)
assert report['cradle']['triangles'] < 4300
bpy.ops.export_scene.gltf(filepath=str(OUT/'cradle-source.glb'),export_format='GLB',export_yup=True,
    export_animations=False,export_cameras=False,export_lights=False,export_vertex_color='ACTIVE',
    export_all_vertex_colors=False,export_materials='NONE',export_texcoords=True)
for pos, power, hue in [((-2.2,-1.9,3.5),130,(.95,.79,.6)),((.3,2.8,3.4),164,(.48,.74,1)),((-2,.8,1.5),45,(.6,.8,1))]:
    bpy.ops.object.light_add(type='AREA',location=pos)
    ob=bpy.context.object
    ob.data.energy=power
    ob.data.size=1.45
    ob.data.color=hue
    ob.rotation_euler=(Vector((0,0,1.25))-ob.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(2.33,-4.46,2.18))
scene.camera=bpy.context.object
scene.camera.rotation_euler=(Vector((0,0,1.37))-scene.camera.location).to_track_quat('-Z','Y').to_euler()
scene.render.engine='CYCLES'
scene.cycles.samples=5
scene.cycles.use_denoising=True
scene.render.resolution_x=540
scene.render.resolution_y=730
scene.render.resolution_percentage=100
scene.render.filepath=str(OUT/'cradle.png')
bpy.ops.render.render(write_still=True)
