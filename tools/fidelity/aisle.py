"""Sleeping room fittings. Blender X, Y, Z map to District -X, -Z, Y."""
import sys
from pathlib import Path
from math import atan, hypot
import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from modules import OUT, scene, panel, shaft, finish, objects, report

# Walk-up prompt is at the bottom. Keep both stringers inside the old rails.
rise, run = .20, .225
angle = -atan(rise/run)
for i in range(16):
    x, z = -(i+.5)*run, (i+1)*rise
    panel(x, 0, z-.042, .24, 2.24, .084, 'graphite', .009)
    panel(x+.105, 0, z-.024, .039, 2.20, .051, 'ochre' if i in (0,15) else 'steel')
    panel(x-.01, 0, z+.001, .15, 2.02, .005, 'rubber')
    for s in (-1,1):
        panel(x+.12, s*.986, z-.03, .012, .165, .023, 'amber' if i%3==0 else 'poly')
        shaft(x, s*1.17, z-.089, .023, .045, 'steel','y',6)
for s in (-1,1):
    y=s*1.14
    for up,thick,m in [(0,.23,'slate'),(.14,.033,'ochre'),(.62,.04,'graphite'),(1,.068,'ochre')]:
        panel(-1.8, y, 1.60+up, hypot(3.6,3.2), .095, thick, m, .009, roll=angle)
    for i in [0,4,8,12,15]:
        x=-(i+.5)*run
        h=(i+.5)*rise
        shaft(x,y,h+.5,.032,1.02,'steel')
        for offset in (.14,.96):
            shaft(x,y,h+offset,.052,.084,'graphite')
    for i in (4,10,15):
        x=-(i+.5)*run
        panel(x,y,(i+.5)*rise/2,.112,.118,(i+.5)*rise,'graphite',.012)
        panel(x,y,.067,.24,.205,.08,'oxide',.008)
    panel(-.11,y,.13,.23,.17,.19,'oxide',.012)
    panel(-.11,y,.265,.18,.18,.14,'graphite',.012)
    panel(-.015,y,.268,.02,.106,.062,'amber')
    panel(-3.65,y,3.5,.22,.2,1.08,'graphite',.014)
finish('terrace-flight')

# Track and brackets tie the narrow service ladder to the end of the pod bank.
for s in (-1,1):
    x=s*.264
    panel(x,0,1.69,.069,.103,3.29,'steel',.015)
    panel(x,.05,1.7,.045,.012,3.16,'ochre')
    panel(x,0,.093,.144,.175,.122,'rubber',.014)
    for z in (.22,1.67,3.17):
        panel(x,-.076,z,.093,.205,.119,'graphite',.008)
        shaft(x,.047,z,.026,.048,'steel','y',6)
    panel(x,0,3.28,.092,.125,.11,'graphite',.01)
    panel(x,.07,3.28,.034,.02,.058,'ice')
for i in range(10):
    h=.291+i*.303
    shaft(0,0,h,.032,.54,'steel','x')
    shaft(0,0,h,.036,.35,'rubber','x')
    for s in (-1,1):
        shaft(.193*s,0,h,.036,.032,'ochre','x')
for h in (.22,1.67,3.17):
    panel(.02,-.15,h,.789,.067,.104,'graphite',.012)
finish('service-ladder')

# Camera faces local -Y. Recess the existing interactive surface inside the frame.
panel(0,.084,1.5,1.68,.144,2.41,'graphite',.03)
for s in (-1,1):
    x=.765*s
    panel(x,-.032,1.5,.123,.144,2.2,'steel',.022)
    panel(x,-.106,1.5,.087,.02,2.07,'rubber',.008)
    for i in range(3):
        panel(x,-.12,.92+.52*i,.024,.012,.46,'ice')
    for h in (.48,.68,2.32,2.52):
        shaft(x,-.12,h,.017,.013,'steel','y',6)
    for i in range(7):
        panel(.5*s,-.12,2.574+.014*i,.314,.016,.007,'rubber')
for h in (.376,2.624):
    panel(0,-.013,h,1.68,.205,.135,'slate',.018)
    panel(0,-.118,h,.52,.027,.079,'graphite',.01)
    panel(0,-.135,h,.35,.008,.021,'amber')
for i in range(3):
    x=.494+.05*i
    shaft(x,.032,.163,.021,.321,'rubber')
    shaft(x,.032,.06,.024,.085,'steel')
finish('wardrobe-case')
import briefing
briefing.build()
print(report)
bpy.ops.export_scene.gltf(filepath=str(OUT/'aisle-source.glb'),export_format='GLB',export_yup=True,
    export_animations=False,export_cameras=False,export_lights=False,
    export_vertex_color='ACTIVE',export_all_vertex_colors=False,
    export_image_format='JPEG',export_jpeg_quality=89)

for name,obj in objects.items():
    obj.hide_render = name.startswith('briefing-')

# Review assembly, with the three pieces placed side by side for inspection.
objects['service-ladder'].location.x=1.1
objects['wardrobe-case'].location.x=2.6
scene.world=bpy.data.worlds.new('Studio')
scene.world.color=(.08,.08,.12)
for p,rgb in [((-1,-4,6),(1,.76,.54)),((4,2,4),(.52,.74,1))]:
    bpy.ops.object.light_add(type='AREA',location=p)
    o=bpy.context.object
    o.data.energy=540
    o.data.color=rgb
    o.data.size=3
    o.rotation_euler=(Vector((0,0,1))-o.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(2,-12,4.6))
scene.camera=bpy.context.object
scene.camera.rotation_euler=(Vector((0,0,1.9))-scene.camera.location).to_track_quat('-Z','Y').to_euler()
scene.render.engine='CYCLES'
scene.cycles.samples=4
scene.cycles.use_denoising=True
scene.render.resolution_x=960
scene.render.resolution_y=600
scene.render.resolution_percentage=100
scene.render.filepath=str(OUT/'aisle.png')
bpy.ops.render.render(write_still=True)

for name,obj in objects.items():
    obj.hide_render = not name.startswith('briefing-') or name=='briefing-jamb'
objects['briefing-wall'].location.x=-5.66
scene.camera.location=(5.7,-4.6,2.75)
scene.camera.rotation_euler=(Vector((-.65,0,1.25))-scene.camera.location).to_track_quat('-Z','Y').to_euler()
scene.camera.data.lens=35
scene.render.filepath=str(OUT/'briefing.png')
bpy.ops.render.render(write_still=True)
