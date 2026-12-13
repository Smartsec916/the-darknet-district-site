"""Pedestal on the viewing side of the shared entry arch. The live status glass is supplied by the game."""
from pathlib import Path
import sys
import bpy
from math import cos, sin
from mathutils import Vector

sys.path.insert(0, str(Path.cwd()/'tools'/'fidelity'))
from modules import scene, panel, section, shaft, finish, report, OUT, objects

from surfaces import swatches

# X is distance towards the pedestrian, Z is elevation in Blender.
def plate(x,y,z,w,h,d,m,r=0):
    panel(x,-z,y,w,d,h,m,r)

def top(x,y,z,w,h,d,m,r=0):
    a=.52
    panel(.052+x*cos(a)-y*sin(a),-z,1.172+x*sin(a)+y*cos(a),w,d,h,m,r,roll=a)

# Floor gasket, cast shoe, inset cable column and flared alloy shoulders.
plate(0,.022,0,.562,.044,.471,'rubber',.014)
plate(0,.069,0,.584,.076,.492,'graphite',.024)
plate(-.023,.117,0,.458,.035,.423,'steel',.013)
for a in (-.233,.233):
    for z in (-.193,.193):
        shaft(a,z,.109,.018,.015,'rubber','z',8)
plate(-.084,.581,0,.203,.926,.283,'graphite',.044)
plate(-.164,.583,0,.1,.787,.312,'rubber',.021)
plate(.036,.604,0,.184,.879,.322,'petrol',.028)
for side in (-1,1):
    # Folded side skirt with a sloped throat, inset ventilation and wear rail.
    p=[(-.232,.128),(.172,.128),(.172,.21),(.09,.39),(.09,.82),(.209,.97),
       (.15,1.071),(-.176,1.071),(-.141,.944),(-.141,.315)]
    n=len(p)
    ends=[(x,y,h) for y in (side*.174-.017,side*.174+.017) for x,h in p]
    faces=[list(range(n)),list(reversed(range(n,n*2)))]
    for j in range(n):
        k=(j+1)%n
        faces.append([j,j+n,k+n,k])
    section((0,0,0),ends,faces,'slate')
    for y in (.245,.908):
        shaft(.018,side*.193,y,.017,.01,'rubber','y',8)
    plate(-.101,.621,side*.19,.031,.644,.015,'steel',.006)
for j in range(7):
    plate(.133,.281+.032*j,0,.017,.014,.25,'rubber')
plate(.14,.732,0,.054,.237,.179,'graphite',.019)
plate(.166,.735,0,.018,.199,.148,'rubber',.008)
plate(.178,.735,0,.009,.169,.119,'glass',.004)
plate(.105,.961,0,.196,.087,.409,'rubber',.017)
# Display surround with pillowed bezel, hinged back and shadow reveal.
shaft(-.046,0,1.064,.092,.463,'graphite','y',16)
for side in (-1,1):
    shaft(-.046,side*.232,1.064,.056,.013,'steel','y',12)
    shaft(-.046,side*.24,1.064,.031,.01,'graphite','y',10)
top(-.059,0,0,.174,.411,.453,'graphite',.032)
top(.016,0,0,.052,.428,.475,'steel',.014)
top(.048,0,0,.035,.411,.46,'rubber',.012)
top(.065,0,0,.018,.355,.415,'glass',.007)
for side in (-1,1):
    top(.063,.007,side*.219,.022,.358,.016,'graphite',.006)
    for z in (-.19,.19):
        top(.068,side*.19,z,.012,.012,.012,'steel')
plate(-.202,1.189,-.17,.046,.487,.052,'graphite',.011)
plate(-.185,1.44,-.17,.179,.105,.131,'slate',.024)
shaft(-.095,.17,1.439,.038,.037,'rubber','x',12)
shaft(-.074,.17,1.439,.03,.01,'glass','x',12)

finish('reader',project_pod_floor=False)
print(report)
assert report['reader']['triangles'] < 4300
# Both halves of the checkpoint load this mesh. Carry the finish in vertex
# colours to avoid requesting the entire interior atlas from the street.
mesh=objects['reader'].data
ao=mesh.color_attributes.active_color.data
saved=[tuple(x.color) for x in ao]
palette=list(swatches.values())
for i,loop in enumerate(mesh.loops):
    u,v=mesh.uv_layers.active.data[i].uv
    color=palette[int(u*4)+4*int(v*4)][0]
    ao[i].color=tuple(saved[i][c]*(color[c]/255)**2.2 for c in range(3))+(1,)
bpy.ops.export_scene.gltf(filepath=str(OUT/'reader-source.glb'),export_format='GLB',export_yup=True,
    export_animations=False,export_cameras=False,export_lights=False,export_vertex_color='ACTIVE',
    export_all_vertex_colors=False,export_materials='NONE',export_texcoords=True)
for attr,color in zip(ao,saved):
    attr.color=color
for pos, power, hue in [((-2.2,-1.9,3.5),130,(.95,.79,.6)),((.3,2.8,3.4),164,(.48,.74,1)),((-2,.8,1.5),45,(.6,.8,1))]:
    bpy.ops.object.light_add(type='AREA',location=pos)
    ob=bpy.context.object
    ob.data.energy=power
    ob.data.size=1.45
    ob.data.color=hue
    ob.rotation_euler=(Vector((0,0,1.25))-ob.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(2.8,-1.46,1.73))
scene.camera=bpy.context.object
scene.camera.rotation_euler=(Vector((0,0,.78))-scene.camera.location).to_track_quat('-Z','Y').to_euler()
scene.render.engine='CYCLES'
scene.cycles.samples=5
scene.cycles.use_denoising=True
scene.render.resolution_x=540
scene.render.resolution_y=730
scene.render.resolution_percentage=100
scene.render.filepath=str(OUT/'reader.png')
bpy.ops.render.render(write_still=True)
