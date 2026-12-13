"""Oxygen lounge. Channel-backed seating and twin pedestal table."""
from pathlib import Path
import sys
import bpy
from math import pi, cos, sin
from mathutils import Vector

sys.path.insert(0, str(Path.cwd()/'tools'/'fidelity'))
from modules import scene, panel, section, shaft, finish, report, OUT

# District frame centred on 14.5, seat Z. The table is on the +Z side.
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

# Cast bench pedestals, folded plinth, an upholstered channel-back and a
# recessed kick. Contact surfaces stay at .48 m (seat) and .80 m (table).
part(0,.186,-.034,3.39,.325,.78,'rubber',.032)
part(0,.185,.351,3.274,.204,.044,'petrol',.018)
for x in (-1.687,1.687):
    part(x,.197,-.036,.107,.347,.808,'graphite',.029)
    part(x,.777,-.398,.085,.97,.151,'petrol',.022)
part(0,.356,-.018,3.464,.042,.887,'steel',.012)
part(0,.829,-.418,3.455,.92,.084,'graphite',.019)
part(0,1.24,-.394,3.472,.064,.154,'steel',.021)
for j in range(8):
    x=(j-3.5)*.408
    sweep(x,.403,[(.263,.492),(.352,.492),(.391,1.193),(.375,1.224),
                  (.303,1.218),(.273,1.19),(.221,.632),(.227,.529)],'oxide')
    part(x,.42,.052,.403,.119,.765,'oxide',.035)
    part(x,.422,.434,.39,.007,.008,'ochre')
    part(x,.928,-.236,.031,.031,.02,'rubber',.006)
for x in (-.8,.8):
    shaft(-x,-1,.036,.205,.026,'rubber','z',14)
    shaft(-x,-1,.057,.194,.021,'steel','z',14)
    shaft(-x,-1,.089,.085,.054,'graphite','z',12)
    shaft(-x,-1,.402,.05,.608,'steel','z',12)
    shaft(-x,-1,.67,.067,.098,'petrol','z',12)
    part(x,.718,1,.38,.048,.442,'graphite',.017)
    for dx in (-.127,.127):
        shaft(-x+dx,-1,.072,.014,.012,'graphite','z',6)
part(0,.753,1,2.62,.055,.876,'steel',.021)
part(0,.789,1,2.584,.022,.844,'petrol',.01)
for x in (-.58,.58):
    part(x,.8,1,.696,.002,.378,'rubber')
finish('booth')
print(report)
assert report['booth']['triangles'] < 3200
bpy.ops.export_scene.gltf(filepath=str(OUT/'booth-source.glb'),export_format='GLB',export_yup=True,
    export_animations=False,export_cameras=False,export_lights=False,export_vertex_color='ACTIVE',
    export_all_vertex_colors=False,export_materials='NONE',export_texcoords=True)
for pos, power, hue in [((-2.2,-1.9,3.5),130,(.95,.79,.6)),((.3,2.8,3.4),164,(.48,.74,1)),((-2,.8,1.5),45,(.6,.8,1))]:
    bpy.ops.object.light_add(type='AREA',location=pos)
    ob=bpy.context.object
    ob.data.energy=power
    ob.data.size=1.45
    ob.data.color=hue
    ob.rotation_euler=(Vector((0,0,1.25))-ob.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(2.75,-4.1,2.55))
scene.camera=bpy.context.object
scene.camera.rotation_euler=(Vector((0,-.42,0.66))-scene.camera.location).to_track_quat('-Z','Y').to_euler()
scene.render.engine='CYCLES'
scene.cycles.samples=5
scene.cycles.use_denoising=True
scene.render.resolution_x=850
scene.render.resolution_y=500
scene.render.resolution_percentage=100
scene.render.filepath=str(OUT/'booth.png')
bpy.ops.render.render(write_still=True)
