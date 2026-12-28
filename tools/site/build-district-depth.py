"""Isolated Blender build. Camera looks along +Y. All measurements in metres."""
import bpy, math, random, pathlib
from mathutils import Vector
from math import sin,cos,pi
# Build with Blender --background --factory-startup --python tools/site/build-district-depth.py
import shutil
root=pathlib.Path(__file__).resolve().parents[2]
out=root/'assets'/'district-depth'
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.unit_settings.system='METRIC'
groups={}
mats={}
def mat(name,color,metal=.55,rough=.43):
 m=bpy.data.materials.new(name); m.use_nodes=True
 bs=m.node_tree.nodes.get('Principled BSDF')
 bs.inputs['Base Color'].default_value=(*color,1)
 bs.inputs['Metallic'].default_value=metal; bs.inputs['Roughness'].default_value=rough
 mats[name]=m
for k,c in dict(iron=(.075,.12,.15),zinc=(.24,.31,.35),glass=(.012,.032,.042),basalt=(.022,.041,.054),copper=(.35,.12,.045),ceramic=(.63,.72,.75)).items():mat(k,c)
for k in 'aqua ruby warm dim panel city wall wet sign screen accent'.split():mat(k,(.2,.3,.4),.1,.35)
def face(m,vs,uv=None):
 v,f,u=groups.setdefault((section,m),([],[],[]))
 f.append(tuple(range(len(v),len(v)+len(vs))));v.extend(vs)
 u.extend(uv or [(0,0),(1,0),(1,1),(0,1)][:len(vs)])
def box(m,x,y,z,w,d,h,a=0):
 p=[(x+i*w*cos(a)/2-j*d*sin(a)/2,y+j*d*cos(a)/2+i*w*sin(a)/2,z+k*h/2) for k in (-1,1) for i,j in ((-1,-1),(1,-1),(1,1),(-1,1))]
 for ids in [(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]:face(m,[p[i] for i in ids])
def rod(m,p,q,r,n=8):
 p,q=Vector(p),Vector(q); axis=(q-p).normalized();i=axis.orthogonal().normalized()*r;j=axis.cross(i)
 ring=[i*cos(t*2*pi/n)+j*sin(t*2*pi/n) for t in range(n)]
 for a,b in zip(ring,ring[1:]+ring[:1]):
  face(m,[p+a,p+b,q+b,q+a]);face(m,[p,p+b,p+a]);face(m,[q,q+a,q+b])
def cable(p,q,sag,r=.025):
 prev=Vector(p)
 for i in range(1,21):
  t=i/20;v=Vector(p).lerp(Vector(q),t)-Vector((0,0,4*sag*t*(1-t)))
  rod('basalt',prev,v,r,5);prev=v
def ring(m,x,y,z,r,b):
 for i in range(36):
  a=i*pi/18;t=a+pi/18
  rod(m,(x+r*cos(a),y,z+r*sin(a)),(x+r*cos(t),y,z+r*sin(t)),b,6)
def export(name):
 for (part,key),(v,f,u) in groups.items():
  mesh=bpy.data.meshes.new(part+'_'+key);mesh.from_pydata(v,[],f);mesh.materials.append(mats[key])
  uv=mesh.uv_layers.new();uv.data.foreach_set('uv',[j for p in u for j in p])
  ob=bpy.data.objects.new(mesh.name,mesh);scene.collection.objects.link(ob)
 print('EXPORT',name,len(scene.objects),sum(len(o.data.polygons) for o in scene.objects),flush=True)
 bpy.ops.export_scene.gltf(filepath=str(out/(name+'.glb')),export_format='GLB',export_yup=True,export_cameras=False,export_animations=False)
 groups.clear()
 for o in list(scene.objects):bpy.data.objects.remove(o,do_unlink=True)
block=box
# Calibrated to the original 900 x 504 reference. Distances in metres.
random.seed(33)
def point(x,y,d):
 return ((x-450)*d/450,d,(252-y)*d/450)
def quad(m,x,y,x1,y1,d,clip=None):
 a,b,c,e=clip or (x,y,x1,y1)
 face(m,[point(x,y1,d),point(x1,y1,d),point(x1,y,d),point(x,y,d)],[(a/900,1-e/504),(c/900,1-e/504),(c/900,1-b/504),(a/900,1-b/504)])
def volume(m,x,y,w,h,d,depth,clip=None):
 cx,_,cz=point(x+w/2,y+h/2,d)
 box(m,cx,d+depth/2,cz,w*d/450,depth,h*d/450)
 quad('photo',x,y,x+w,y+h,d-.002,clip)
def line(m,x,y,x1,y1,d,r):
 rod(m,point(x,y,d),point(x1,y1,d),r,8)
mat('photo',(.5,.5,.5))
mat('relief',(.45,.45,.45))
section='Sky'
quad('photo',-155,-120,1055,610,130,(0,0,900,355))
section='Neon towers'
for x,w,y,d in [(0,131,30,63),(131,66,-11,52),(198,64,33,51),(262,99,98,61),(362,147,-60,37),(510,76,-20,45),(590,94,40,55),(684,98,48,42),(783,117,-15,47)]:
 volume('city',x,y,w,340-y,d,8,(x,max(y,0),x+w,255))
 # Recessed servicing ledges and illuminated roof markers.
 for j in range(3):
  X,Y,Z=point(x+w*(.14+.32*j),y,d)
  rod('iron',(X,Y,Z),(X,Y,Z+1+j),.055)
  box('ruby',X,Y,Z+1+j,.085,.085,.12)
 for k in range(2):
  line('zinc',x+2+k*2,y,x+2+k*2,270,d-.08,.035)
for x,y,w,h,d in [(365,0,38,29,36),(365,42,42,44,36),(365,100,42,35,36),(447,0,42,36,36),(448,54,42,39,36),(231,40,19,82,50),(709,71,45,44,41),(837,25,37,55,46)]:
 volume('iron',x,y,w,h,d,.98)
 line('zinc',x,y+h,x+w,y+h,d-.03,.053)
section='Lower city'
for j in range(29):
 x=j*38-89;z=random.randrange(190,273)
 box('city',*point(x,z+65,27),2.5,2,8.1)
 for k in range(7):
  box(random.choice(['warm','dim','aqua']),*point(x+random.randint(-14,14),z+k*9,25.94),.16,.04,.045)
section='Rail and wire'
for i in range(19):
 x=i*54-34
 line('basalt',x,169,x,312,18,.044)
 for y in (169,173,241):
  line('iron',x,y,x+54,y,18,.045)
 if i%3==0:
  cable(point(x,154,17.93),point(x+162,154,17.93),.59,.019)
  line('iron',x,146,x,177,18,.064)
for i in range(3):cable(point(607,115+i*6,15),point(984,42,15),1.24+i*.1,.025)
section='Freight'
def container(x,y,w,h,d,uv=None):
 volume('iron',x,y,w,h,d,2.4,uv)
 for a in (y+1,y+h-1):line('basalt',x,a,x+w,a,d-.035,.024)
 for a in (x+1,x+w-1):line('zinc',a,y,a,y+h,d-.037,.026)
 for n in range(2,30):
  a=x+w*n/31
  line('iron',a,y+2,a,y+h-2,d-.01,.008)
 for i in (x+3,x+w-3):
  for j in (y+3,y+h-3):box('zinc',*point(i,j,d-.036),.066,.051,.059)
for x,w,y,d in [(216,114,249,17),(329,134,216,17),(557,135,226,16),(690,154,216,16),(842,152,180,16)]:
 for k in range(4):container(x,y+43*k,w,43,d-k*.15,(381,290,479,342))
for x,w,y,d in [(-60,246,82,9),(-75,281,126,8.6),(-80,321,171,8.25),(-40,284,218,8.14),(-54,297,265,8),(-66,300,312,7.9),(448,112,176,13),(446,116,223,12.8),(372,77,210,14),(371,78,257,13),(365,140,303,11.7),(495,110,298,12.3),(628,154,215,14),(628,155,262,13.8),(780,145,217,14.2),(781,152,264,14),(863,152,200,12.9)]:
 container(x,y,w,47,d)
for x,y,d in [(213,131,8),(249,286,16),(559,251,12),(846,205,13)]:
 for j in range(3):line('zinc',x+j*3,y,x+j*3,y+78,d,.018)
 cable(point(x,y+3,d),point(x+112,y+30,d+.25),.74,.018)
section='Roof tops'
for x,y,w,d in [(-80,360,415,6.6),(224,359,189,10.2),(355,351,245,10),(580,318,194,11),(687,302,354,9),(-70,395,332,5.9),(230,394,250,6.8),(461,371,167,8.5),(620,379,343,7.5),(374,458,607,5.95)]:
 volume('basalt',x,y,w,180,d,2.8)
 a=point(x,y,d);b=point(x+w,y,d)
 # Separate corrugated roof, flashing, and exposed rain gutter
 face('wet',[(a[0],d,a[2]+.013),(b[0],d,a[2]+.013),(b[0],d+2.8,a[2]+.013),(a[0],d+2.8,a[2]+.013)])
 rod('zinc',a,b,.025)
 for k in range(40):
  t=k/40
  xx=a[0]+(b[0]-a[0])*t
  rod('iron',(xx,d,a[2]),(xx,d+2.85,a[2]),.016,6)
 for j in range(3):
  X,D,Z=point(x+3+j*4,y+3,d)
  rod('zinc',(X,D-.015,Z),(X,D-.015,Z-.6),.012)
for x,y,d in [(241,333,8),(701,260,13),(440,188,13),(340,303,12),(569,373,9)]:
 box('iron',*point(x,y-2,d-.15),.36,.17,.08)
 box('warm',*point(x,y,d-.25),.27,.025,.026)
export('harbor')
# A shallow sculptural projection of the existing archive portrait.
section='Archive'
def oval(x,y,cx,cy,rx,ry):
 return max(0,1-((x-cx)/rx)**2-((y-cy)/ry)**2)**.6
def sample(u,v):
 x,y=u*819,(1-v)*819
 depth=12-2.7*oval(x,y,406,156,79,137)-1.9*oval(x,y,409,530,319,342)-.36*oval(x,y,402,174,17,39)-.32*oval(x,y,518,583,104,111)
 return ((u-.5)*2*depth,depth,(v-.5)*2*depth)
for i in range(108):
 for j in range(108):
  uv=[(a/108,b/108) for a,b in [(i,j),(i+1,j),(i+1,j+1),(i,j+1)]]
  face('relief',[sample(*p) for p in uv],uv)
export('archive')


for name in ('archive.glb','harbor.glb'):
 shutil.copyfile(out/name,root/'static'/'assets'/'district-depth'/name)
