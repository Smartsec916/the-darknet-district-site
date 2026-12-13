"""Pressed steel facing for the two pairs of sliding leaves. UVs share the game's existing live identity art."""
from pathlib import Path
import sys
import bpy
from mathutils import Vector

sys.path.insert(0, str(Path.cwd()/'tools'/'fidelity'))
from modules import scene, panel, section, shaft, finish, report, OUT, objects

# Coordinate origin at panel centre. Positive local Y faces a visitor at -Z.
# Model the chamfer across multiple depths so the light can rake over the edges.
def outline(x,z,w,h,cut,d):
    a,b=x-w/2,x+w/2
    l,t=z-h/2,z+h/2
    return [(u,d,v) for u,v in [(a+cut,l),(b-cut,l),(b,l+cut),(b,t-cut),
                                 (b-cut,t),(a+cut,t),(a,t-cut),(a,l+cut)]]

def press(x,z,profiles,m):
    verts=[]
    faces=[]
    for i,(w,h,c,d) in enumerate(profiles):
        verts+=outline(x,z,w,h,c,d)
        if i:
            a=8*(i-1)
            for j in range(8):
                k=(j+1)%8
                faces.append([a+j,a+j+8,a+k+8,a+k])
    faces.append(list(reversed(range(len(verts)-8,len(verts)))))
    section((0,0,0),verts,faces,m)

press(0,0,[(2.818,3.098,.021,0),(2.818,3.098,.021,.009),(2.782,3.062,.019,.023)],'graphite')
# Turned rim, compression seal and top skin. No geometry crosses the mating edge.
press(0,0,[(2.716,2.992,.19,.021),(2.687,2.962,.178,.042),
    (2.619,2.894,.163,.042),(2.587,2.862,.156,.025)],'steel')
press(0,0,[(2.558,2.833,.158,.023),(2.516,2.791,.149,.048),
    (2.392,2.667,.134,.048),(2.343,2.618,.129,.032)],'graphite')
press(0,0,[(2.307,2.582,.142,.03),(2.268,2.543,.134,.048),
    (2.237,2.512,.127,.052)],'slate')
for sign in (-1,1):
    for k in range(3):
        z=sign*(1.03+.046*k)
        panel(0,.056,z,1.433,.014,.019,'graphite',.004)
    for y in (-.69,.71):
        panel(sign*1.185,.053,y,.104,.03,.288,'graphite',.009)
        for dz in (-.094,.094):
            shaft(sign*1.185,.073,y+dz,.021,.016,'steel','y',8)
    for x in (-.943,.943):
        shaft(x,.054,sign*1.177,.027,.017,'rubber','y',10)
        shaft(x,.066,sign*1.177,.015,.013,'steel','y',6)
# Recessed hardware at both ends takes the live grab rail on either hand.
for sign in (-1,1):
    panel(sign*1.18,.056,-.1,.14,.024,.547,'rubber',.011)
    for dz in (-.198,.198):
        panel(sign*1.18,.083,-.1+dz,.102,.042,.056,'steel',.01)

finish('leaf',project_pod_floor=False)
mesh=objects['leaf'].data
# Export the canvas projection. Restore the trim UVs for the material study.
uv=mesh.uv_layers.active.data
study=[loop.uv.copy() for loop in uv]
for loop in mesh.loops:
    p=mesh.vertices[loop.vertex_index].co
    uv[loop.index].uv=(.5-p.x/2.82,.5-p.z/3.10)
print(report)
assert report['leaf']['triangles'] < 1450
bpy.ops.export_scene.gltf(filepath=str(OUT/'leaf-source.glb'),export_format='GLB',export_yup=True,
    export_animations=False,export_cameras=False,export_lights=False,export_vertex_color='ACTIVE',
    export_all_vertex_colors=False,export_materials='NONE',export_texcoords=True)
for loop,coord in zip(uv,study):
    loop.uv=coord
for pos, power, hue in [((-2.2,1.9,3.5),130,(.95,.79,.6)),((.3,2.8,3.4),164,(.48,.74,1)),((-2,.8,1.5),45,(.6,.8,1))]:
    bpy.ops.object.light_add(type='AREA',location=pos)
    ob=bpy.context.object
    ob.data.energy=power
    ob.data.size=1.45
    ob.data.color=hue
    ob.rotation_euler=(Vector((0,0,.15))-ob.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(3.7,6.2,1.39))
scene.camera=bpy.context.object
scene.camera.rotation_euler=(Vector((0,0,0))-scene.camera.location).to_track_quat('-Z','Y').to_euler()
scene.render.engine='CYCLES'
scene.cycles.samples=5
scene.cycles.use_denoising=True
scene.render.resolution_x=540
scene.render.resolution_y=730
scene.render.resolution_percentage=100
scene.render.filepath=str(OUT/'leaf.png')
bpy.ops.render.render(write_still=True)
