"""blender --background --factory-startup --python-exit-code 1 --python tools/fidelity/fitting.py"""
import bpy, bmesh, json, math, sys, struct
from pathlib import Path
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from functools import lru_cache
from math import pi, sin, cos

sys.path.insert(0,str(Path(__file__).parent))
import surfaces

OUT=Path(__file__).resolve().parents[2]/'work'/'fidelity'
OUT.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.unit_settings.system='METRIC'
material=surfaces.bake(OUT, tile=160)
material.use_backface_culling=True
report={}
objects={}
detail=True
vertices=[]
faces=[]
paints=[]


@lru_cache(maxsize=None)
def profile(w,d,h,r):
    bm=bmesh.new()
    bmesh.ops.create_cube(bm,size=1)
    for v in bm.verts:
        v.co.x*=w
        v.co.y*=d
        v.co.z*=h
    if r:
        bmesh.ops.bevel(bm,geom=list(bm.edges),offset=min(r,min(w,d,h)*.4),segments=1,affect='EDGES')
    bm.verts.index_update()
    result=[tuple(v.co) for v in bm.verts],[[v.index for v in f.verts] for f in bm.faces]
    bm.free()
    return result


def section(p,vs,fs,m,tilt=0,roll=0):
    start=len(vertices)
    for x,y,z in vs:
        y,z=y*cos(tilt)-z*sin(tilt),z*cos(tilt)+y*sin(tilt)
        x,z=x*cos(roll)-z*sin(roll),z*cos(roll)+x*sin(roll)
        vertices.append((x+p[0],y+p[1],z+p[2]))
    faces.extend([start+i for i in f] for f in fs)
    paints.extend([m]*len(fs))


def panel(x,y,z,w,d,h,m='graphite',r=0,tilt=0,roll=0):
    section((x,y,z),*profile(w,d,h,r if detail else 0),m,tilt,roll)


def shaft(x,y,z,r,l,m,axis='z',n=12):
    n=n if detail else max(5,n//2)
    vs=[(r*cos(i*2*pi/n),r*sin(i*2*pi/n),end*l/2) for end in (-1,1) for i in range(n)]
    fs=[list(reversed(range(n))),list(range(n,2*n))]
    for i in range(n):
        k=(i+1)%n
        fs.append([i,k,k+n,i+n])
    section((x,y,z),vs,fs,m,pi/2 if axis=='y' else 0,pi/2 if axis=='x' else 0)


def cable(points,r,m):
    # Parallel rings follow the tangent, including through the bends.
    pts=list(map(Vector,points))
    n=8 if detail else 5
    vs=[]
    fs=[]
    for j,p in enumerate(pts):
        t=(pts[min(len(pts)-1,j+1)]-pts[max(0,j-1)]).normalized()
        a=t.cross(Vector((0,1,0))).normalized()
        b=t.cross(a)
        for i in range(n):
            angle=2*pi*i/n
            vs.append(p+r*(cos(angle)*a+sin(angle)*b))
            k=j*n+i
            u=j*n+(i+1)%n
            if j:
                fs.append([k-n,u-n,u,k])
    section((0,0,0),vs,fs,m)


def rivets(xs,depth,zs):
    if detail:
        for x in xs:
            for z in zs:
                shaft(x,depth,z,.018,.018,'steel','y',6)


def finish(name, mat_shadow=False, *, project_pod_floor=True):
    key=name if detail else name+'-far'
    mesh=bpy.data.meshes.new(key)
    mesh.from_pydata(vertices,[],faces)
    mesh.update()
    mesh.materials.append(material)
    uv=mesh.uv_layers.new(name='UVMap')
    ao=mesh.color_attributes.new(name='COLOR_0',type='BYTE_COLOR',domain='CORNER')
    mesh.color_attributes.active_color=ao
    tree=BVHTree.FromPolygons(vertices,faces)
    for face,m in zip(mesh.polygons,paints):
        n=face.normal
        axis=max(range(3),key=lambda i:abs(n[i]))
        a,b=[(1,2),(0,2),(0,1)][axis]
        points=[mesh.vertices[i].co for i in face.vertices]
        u0,v0=min(p[a] for p in points),min(p[b] for p in points)
        scale=max(.85 if m!='tar' else 2.7,max(p[a]-u0 for p in points),max(p[b]-v0 for p in points))
        tile=list(surfaces.swatches).index(m)
        du,dv=max(p[a]-u0 for p in points),max(p[b]-v0 for p in points)
        # Vary the crop on stacked slats and flip the sample on alternate slabs.
        shift=(sin(39.71*face.center.z+face.center.x)*.5+.5)
        u0-=(scale-du)*shift
        v0-=(scale-dv)*(1-shift)
        tu=Vector((1,0,0)) if axis!=0 else Vector((0,1,0))
        tv=n.cross(tu)
        rays=[(n*.65+t).normalized() for t in [tu,-tu,tv,-tv,tu+tv,-tu-tv]]
        for i,p in zip(face.loop_indices,points):
            u,v=(p[a]-u0)/scale,(p[b]-v0)/scale
            if project_pod_floor and m=='tar' and axis==2:
                u=abs(p.x)/2.725
                v=abs(p.y)/2.42
            if not project_pod_floor:
                assert -1e-5 <= u <= 1.00001 and -1e-5 <= v <= 1.00001, (key, m, u, v)
            uv.data[i].uv=((tile%4+.024+.952*u)/4,(tile//4+.024+.952*v)/4)
            # Hemispherical near-field occlusion. Sample just inside the polygon.
            q=p.lerp(face.center,.05)+n*.003
            occ=0
            if detail and m not in ('amber','ice'):
                for ray in rays:
                    distance=tree.ray_cast(q,ray,.42)[3]
                    if distance is not None:
                        occ+=(1-distance/.42)/len(rays)
            shade=max(.19,1-occ*.95)
            if mat_shadow and m=='rubber' and abs(p.z-.021)<.0001:
                shade*=min(1,.11+max(0,math.hypot(p.x,p.y)-.2)*3)
            ao.data[i].color=(shade,shade,shade,1)
    obj=bpy.data.objects.new(key,mesh)
    scene.collection.objects.link(obj)
    objects[key]=obj
    lo=[min(p[i] for p in vertices) for i in range(3)]
    hi=[max(p[i] for p in vertices) for i in range(3)]
    report[key]=dict(bounds=[lo,hi],triangles=sum(len(f)-2 for f in faces),materials=1)
    vertices.clear()
    faces.clear()
    paints.clear()


def publish(name, budget):
    """Export one mesh with swatch colours and ambient occlusion in the vertex data."""
    finish(name, project_pod_floor=False)
    assert report[name]['triangles'] <= budget, report
    obj = objects[name]
    mesh = obj.data
    ao = mesh.color_attributes.active_color.data
    saved = [tuple(x.color) for x in ao]
    palette = list(surfaces.swatches.values())
    for i in range(len(mesh.loops)):
        u, v = mesh.uv_layers.active.data[i].uv
        color = palette[int(u*4)+4*int(v*4)][0]
        ao[i].color = tuple(saved[i][c]*(color[c]/255)**2.2 for c in range(3))+(1,)
    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    bpy.ops.export_scene.gltf(filepath=str(OUT/(name+'-source.glb')), export_format='GLB',
        export_yup=True, use_selection=True, export_animations=False, export_cameras=False,
        export_lights=False, export_vertex_color='ACTIVE', export_all_vertex_colors=False,
        export_materials='NONE', export_texcoords=True)
