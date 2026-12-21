"""Blender background build for the original jointed Castle Siege guard.
Run blender -b --factory-startup -P tools/castle-guard.py from the site root.
Measurements in metres. Design coordinates use Y up and +Z forward.
"""
import bpy, math, os, random
from math import sin,cos,pi
from mathutils import Vector
if not bpy.app.background:
    raise RuntimeError('Run in background with --factory-startup to keep open scenes intact')
bpy.ops.wm.read_factory_settings(use_empty=True)
random.seed(36)
iron=0x414652
steel=0x939ba3
rim=0xc8c8be
bronze=0xbe8640
gold=0xf6cb72
leather=0x4c2d21
ink=0x16151b
cloth=0xb32020
pale=0xf5ddac
# One vertex-coloured mesh per moving segment, with origins at anatomical joints.
def begin():
    global verts,faces,colors
    verts,faces,colors=[],[],[]
def rgb(c):
    return [((c>>k&255)/255)**2.2 for k in (16,8,0)]
def vert(x,y,z,c,s=1):
    verts.append((x,-z,y))
    colors.append([min(1,v*s) for v in rgb(c)]+[1])
def finish(name,parent=None,p=(0,0,0)):
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(verts,[],faces)
    mesh.update()
    attr=mesh.color_attributes.new(name='Color',type='BYTE_COLOR',domain='POINT')
    for i,c in enumerate(colors): attr.data[i].color=c
    for f in mesh.polygons:f.use_smooth=True
    ob=bpy.data.objects.new(name,mesh)
    bpy.context.collection.objects.link(ob)
    ob.location=(p[0],-p[2],p[1])
    ob.parent=parent
    return ob
def lathe(rows,c,x=0,z=0,n=16,pleats=0):
    base=len(verts)
    for j,row in enumerate(rows):
        y,w,d,*off=row
        for i in range(n):
            a=2*pi*i/n
            r=1+pleats*cos(8*a)
            vert(x+sin(a)*w*r,y,z+(off[0] if off else 0)+cos(a)*d*r,c,(.68 if j==0 else 1)*(.96+random.random()*.08))
            if j:
                b=base+j*n+i
                k=base+j*n+(i+1)%n
                faces.append((b-n,k-n,k,b))
    faces.append(tuple(reversed(range(base,base+n))))
    faces.append(tuple(range(len(verts)-n,len(verts))))
def band(y,w,d,h,c,x=0,z=0,n=16):
    lathe([(y-h/2,w*.98,d*.98),(y-h*.31,w,d),(y+h*.31,w,d),(y+h/2,w*.98,d*.98)],c,x,z,n)
def bead(x,y,z,r,c):
    lathe([(y-r,.001,.001),(y,r,r),(y+r,.001,.001)],c,x,z,6)
def panel(points,c,depth=.006):
    b=len(verts);n=len(points)
    for dz in (0,-depth):
        for x,y,z in points:vert(x,y,z+dz,c)
    faces.append(tuple(range(b,b+n)))
    faces.append(tuple(reversed(range(b+n,b+2*n))))
    for i in range(n):
        a=b+i;j=b+(i+1)%n
        faces.append((a,a+n,j+n,j))
def strip(x,y,z,w,h,c,depth=.006):
    panel([(x-w/2,y-h/2,z),(x+w/2,y-h/2,z),(x+w/2,y+h/2,z),(x-w/2,y+h/2,z)],c,depth)
begin()
lathe([(-.22,.236,.172),(-.12,.21,.154),(.09,.18,.132),(.19,.2,.151)],iron,n=24,pleats=.04)
for j in range(4):
    band(-.19+j*.06,.235-j*.01,.179-j*.008,.024,steel)
hips=finish('Hips',None,(0,.91,0))
begin()
lathe([(-.02,.18,.142),(.14,.17,.124),(.34,.237,.158),(.42,.239,.15),(.505,.148,.109)],iron)
lathe([(.105,.195,.15),(.2,.191,.154),(.345,.241,.152),(.41,.238,.143),(.49,.145,.117)],steel)
for j in range(3):
    band(.105+j*.043,.201+j*.004,.155+j*.004,.036,iron if j==0 else steel)
# Surcoat, split at hem, brass edging, baldric and buckle.
for s in (-1,1):
    panel([(s*.01,-.32,.215),(s*.133,-.262,.209),(s*.118,.064,.161),(0,.064,.161)],cloth)
    panel([(s*.115,-.264,.196),(s*.133,-.262,.197),(s*.118,.064,.167),(s*.101,.063,.168)],bronze)
    panel([(s*.104,.064,.167),(s*.14,.398,.17),(s*.123,.482,.11),(0,.505,.108),(0,.34,.192),(0,.06,.17)],cloth)
strip(0,.283,.2,.035,.196,pale)
strip(0,.31,.201,.134,.032,pale)
band(.049,.205,.181,.075,leather)
strip(0,.05,.188,.105,.071,gold)
strip(0,.05,.19,.078,.045,leather)
for s in (-1,1):
    for j in range(3):bead(s*(.078+.039*j),.05,.174-.02*j,.009,bronze)
    band(.432,.098,.136,.102,leather,s*.235,0,10)
# Half cloak with folds down the back
for j in range(8):
    x=(j-4)*.07
    panel([(x,-.36,-.241), (x+.07,-.35,-.241),((x+.07)*.76,.46,-.14),(x*.76,.46,-.14)],cloth if j%2 else 0x831819,.022)
band(.495,.163,.141,.051,iron)
band(.517,.151,.134,.015,bronze)
body=finish('Cuirass',hips)
begin()
lathe([(-.048,.104,.098),(.018,.128,.124),(.19,.134,.129),(.245,.113,.113),(.292,.062,.066),(.299,.015,.021)],steel,n=24)
band(.015,.133,.131,.019,bronze)
band(.162,.144,.148,.068,iron)
strip(0,.163,.153,.227,.033,ink)
strip(0,.134,.158,.028,.163,bronze)
lathe([(.018,.107,.063,.083),(.049,.126,.093,.088),(.147,.126,.086,.088)],steel)
for s in (-1,1):
    for i in range(4):strip(s*(.032+i*.019),.093,.182-i*.007,.009,.043,ink,.012)
    bead(s*.132,.153,.043,.018,gold)
band(.204,.14,.144,.018,bronze)
for i in range(12):
    a=i*pi/6
    bead(.14*sin(a),.208,.144*cos(a),.007,gold)
lathe([(.282,.024,.027),(.36,.042,.043,-.012),(.40,.046,.078,-.09),(.367,.034,.09,-.179),(.285,.017,.04,-.262),(.18,.004,.003,-.309)],cloth,n=12)
head=finish('Helm',body,(0,.529,0))
for side,s in [('L',-1),('R',1)]:
    begin()
    lathe([(-.402,.068,.072),(-.3,.088,.093),(-.06,.109,.11),(0,.094,.085)],iron)
    for i in range(3):band(-.25+i*.052,.096+i*.004,.102+i*.004,.048,steel)
    band(-.325,.091,.104,.04,leather)
    thigh=finish('Thigh'+side,hips,(s*.115,0,0))
    begin()
    lathe([(-.4,.063,.068),(-.28,.069,.08),(-.16,.083,.091),(-.05,.069,.078)],steel)
    band(-.24,.078,.091,.029,leather)
    band(-.076,.084,.096,.034,bronze)
    lathe([(-.083,.046,.041),(0,.092,.08),(.061,.06,.045)],steel,z=.052)
    lathe([(-.488,.092,.158,.054),(-.45,.094,.158,.054),(-.405,.083,.127,.04),(-.34,.07,.08)],leather)
    for i in range(3):band(-.431-i*.012,.086,.047,.024,iron,0,.095+.036*i)
    shin=finish('Shin'+side,thigh,(0,-.42,0))
    begin()
    lathe([(-.326,.074,.074),(-.21,.08,.087),(-.062,.106,.102),(.04,.085,.092)],iron)
    for j in range(3):
        y=-.151+j*.069
        lathe([(y,.128,.134),(y+.055,.126,.134),(y+.101,.086,.09)],steel)
        band(y,.128,.139,.014,bronze)
        bead(s*.12,y+.031,.045,.012,gold)
    lathe([(-.045,.134,.145),(.027,.135,.148),(.098,.091,.106),(.119,.036,.046)],steel)
    upper=finish('Upper'+side,body,(s*.275,.428,0))
    begin()
    band(0,.082,.084,.104,iron)
    lathe([(-.266,.06,.061),(-.18,.067,.068),(-.06,.081,.085)],steel)
    for y,r in [(-.237,.066),(-.09,.081)]:band(y,r,r,.023,bronze)
    band(-.299,.073,.081,.127,leather)
    for i in range(4):band(-.255-i*.026,.074,.084,.021,iron)
    fore=finish('Fore'+side,upper,(0,-.315,0))
    if s==1:
        begin()
        band(-.04,.022,.022,.28,leather)
        bead(0,-.189,0,.045,bronze)
        strip(0,.106,.023,.319,.032,bronze,.046)
        for a in (-1,1):bead(a*.158,.109,0,.027,gold)
        for a in (-1,1):
            panel([(0,.119,.018),(a*.047,.119,0),(a*.027,.868,0),(0,.969,.003)],rim if a==1 else steel,.016)
        strip(0,.435,.02,.01,.62,iron)
        finish('Blade',fore,(0,-.309,0))
    else:
        begin()
        shape=[(0,-.55),(.23,-.284),(.308,.011),(.303,.297),(0,.375),(-.303,.297),(-.308,.011),(-.23,-.284)]
        for scale,z,c in [(1,.055,iron),(.96,.064,bronze),(.91,.071,cloth)]:
            panel([(x*scale,y*scale,z) for x,y in shape],c,.052)
        for x,y in shape:bead(x*.933,y*.933,.08,.014,gold)
        for a in (-1,1):
            panel([(0,-.16,.091),(a*.24,.056,.091),(a*.24,.137,.091),(0,-.063,.091)],pale)
        bead(0,.134,.089,.049,bronze)
        finish('Kite',fore,(0,-.31,0))
out=os.path.abspath('void-runner/assets/vr/models/siege-guard.glb')
os.makedirs(os.path.dirname(out),exist_ok=True)
bpy.ops.export_scene.gltf(filepath=out,export_format='GLB',export_yup=True,export_vertex_color='ACTIVE',export_normals=True,export_materials='NONE')
print('Exported guard',os.path.getsize(out))
