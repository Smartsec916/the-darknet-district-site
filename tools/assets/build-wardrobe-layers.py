"""blender --background --factory-startup --python tools/assets/build-wardrobe-layers.py
Original swept locks and ring-cut garments in normalized fitting coordinates.
Only the new surfaces are exported. No characters or textures are copied.
"""
import bpy, json, math, random
from mathutils import Vector
from pathlib import Path
from math import pi, sin, cos
random.seed(71)
bpy.ops.wm.read_factory_settings(use_empty=True)
pieces = {}

def surface(slot, tone, rings, closed=True, caps=False):
    n = len(rings[0])
    faces = []
    for k in range(len(rings)-1):
        for j in range(n if closed else n-1):
            a, b = n*k+j, n*k+(j+1)%n
            faces.append((a,b,b+n,a+n))
    if caps:
        faces.extend([tuple(reversed(range(n))),tuple(range(n*(len(rings)-1),n*len(rings)))])
    mesh = bpy.data.meshes.new(slot)
    mesh.from_pydata([v for row in rings for v in row], [], faces)
    mesh.update()
    obj = bpy.data.objects.new(slot, mesh)
    bpy.context.collection.objects.link(obj)
    mesh.calc_loop_triangles()
    target = pieces.setdefault(slot,{}).setdefault(tone,[[],[]])
    start = len(target[0])//3
    for v in mesh.vertices:
        target[0].extend(round(c*1000) for c in v.co)
    for t in mesh.loop_triangles:
        target[1].extend(start+i for i in t.vertices)

def sweep(slot,tone,points,radii,n=6):
    rows=[]
    pts=list(map(Vector,points))
    ref=Vector((1,0,0))
    for i,p in enumerate(pts):
        axis=(pts[min(i+1,len(pts)-1)]-pts[max(i-1,0)]).normalized()
        cross=axis.cross(ref).normalized()
        ref=cross.cross(axis).normalized()
        rows.append([p+radii[i]*(ref*cos(2*pi*j/n)+cross*sin(2*pi*j/n)) for j in range(n)])
    surface(slot,tone,rows,caps=True)

# Chest coordinates run from hip joint to neck. Limb coordinates follow the
# two joint spans of a leg or arm. Radii are metres for a 1.8 m bind pose.
def tube(part,tone,rings,start=-pi,end=pi,n=20,fold=0,cap=False):
    rows=[]
    for i,row in enumerate(rings):
        t,w,d=row[:3]
        z=row[3] if len(row)>3 else 0
        ring=[]
        for j in range(n+1):
            a=start+(end-start)*j/n
            ripple=fold*(.5*sin(7*a+1.2*i)+.25*cos(9*a-.8*i)+.25*sin(5*a+i*.6))
            ring.append((w*sin(a)*(1+ripple),t,z+d*cos(a)*(1+ripple)))
        rows.append(ring)
    surface(name,part+':'+tone,rows,False,caps=cap)

for name in ['wear-rider','wear-aegis']:
    armor = name=='wear-aegis'
    # Flexible underarm gussets and a continuous fitted waist under the plates.
    tube('core','cloth',[(-.265,.48,.55),(-.212,.88,.84),(-.14,1,.98),(.02,.98,.97),(.15,.91,.87),(.28,.88,.85),(.48,.92,.95),(.7,1,1),(.835,1.07,.89),(.9,.91,.81),(1,.53,.52)],n=32,fold=.022,cap=True)
    tube('core','trim',[(-.09,1,.99),(-.08,1.04,1.02),(-.008,1.04,1.02),(.002,1,1)],n=32)
    tube('core','metal',[(-.093,1.05,1.04),(-.085,1.08,1.06),(-.018,1.08,1.06),(-.008,1.05,1.04)],-.21,.21,6)
    for a in [-2.36,-1.65,-.96,-.51,.51,.96,1.65,2.36]:
        tube('core','plate',[(-.12,1,1),(-.11,1.105,1.09),(.015,1.105,1.09),(.025,1,1)],a-.135,a+.135,4)
    for part in ['arm','leg']:
        if part=='arm':
            cut=[(-.20,.04),(-.13,.073),(-.02,.086),(.12,.089),(.26,.079),(.39,.069),(.45,.071),(.47,.067),(.63,.064),(.77,.058),(.85,.061),(.94,.05),(1,.052),(1.11,.058),(1.25,.059),(1.37,.054),(1.58,.046),(1.75,.041),(1.92,.038),(2.04,.038)]
            trim=[(.32,.085),(.51,.074),(1.43,.059),(1.82,.05),(1.94,.047)]
        else:
            cut=[(-.15,.074),(.01,.097),(.105,.101),(.16,.098),(.27,.094),(.43,.087),(.45,.089),(.51,.08),(.68,.074),(.77,.073),(.88,.068),(.96,.062),(1.03,.062),(1.14,.066),(1.27,.07),(1.36,.067),(1.6,.055),(1.73,.054),(1.9,.048),(2,.046)]
            trim=[(.25,.101),(.56,.088),(.85,.078),(1.12,.076),(1.53,.069)]
        tube(part,'cloth' if part=='arm' else 'denim',[(t,r,r*(1.02 if part=='arm' else 1.12)) for t,r in cut],fold=.055,cap=True)
        for i,(t,r) in enumerate(trim):
            tube(part,'trim',[(t-.035,r*.91,r),(t-.024,r,r*1.1),(t+.017,r,r*1.1),(t+.025,r*.92,r)],n=16)
            if i in [0,3]:
                tube(part,'edge',[(t-.011,r+.001,r*1.1+.001),(t+.001,r+.001,r*1.1+.001)],-.8,.8,7)
        for t,r,span in ([(.08,.098,.23),(1.35,.064,.31)] if part=='arm' else [(.38,.102,.17),(.99,.084,.145),(1.39,.077,.19)]):
            for j in range(3 if armor else 1):
                mid=t+(j-1)*span*.61 if armor else t
                half=span*(.31 if armor else .96)
                tube(part,'plate' if armor else 'trim',[(mid-half,r*.78,r*.9),(mid-half*.67,r,r*1.13),(mid+half*.74,r*.97,r*1.16),(mid+half,r*.81,r*.95)],-1.18,1.18,15)
    # Ankle gaiter and a shaped sole with a separate toe protector.
    tube('leg','trim',[(1.54,.061,.068),(1.58,.07,.071),(1.85,.06,.065),(2,.056,.064)],fold=.02)
    tube('boot','trim',[(0,.061,.144,.068),(.22,.064,.145,.068),(.46,.061,.136,.062),(.59,.056,.112,.042),(.83,.052,.077,.012),(1.18,.055,.061)],cap=True)
    tube('boot','denim',[(0,.062,.145,.068),(.11,.066,.147,.068),(.21,.066,.147,.068),(.24,.062,.145,.068)])
    tube('boot','plate',[(.24,.066,.148,.067),(.47,.062,.142,.063),(.58,.053,.118,.048)],-.97,.97,12)
    for y in [.61,.72,.84,.96]:
        tube('boot','metal',[(y,.06,.12-(y-.6)*.14,.034-(y-.6)*.08),(y+.032,.06,.12-(y-.6)*.14,.034-(y-.6)*.08)],-.48,.48,7)
    tube('neck','trim',[(0,.097,.091),(.26,.083,.081),(.66,.078,.078),(1,.077,.076),(1.66,.076,.069),(1.79,.064,.056)],cap=True)
    def panel(tone,profile,a=-pi,b=pi,steps=32):
        rows=[]
        for y,r in profile:
            rows.append([(sin(t)*r,y,cos(t)*r) for t in [a+(b-a)*i/steps for i in range(steps+1)]])
        surface(name,tone,rows,False)
    lo=.24 if armor else .015
    panel('cloth',[(lo,1),(lo+.025,1.04),(.42,1.02),(.65,1.035),(.85,1.025),(.91,.96),(1,.54),(1.075,.56),(1.086,.49)])
    panel('trim',[(lo,1.01),(lo+.022,1.055),(lo+.06,1.055)])
    panel('edge',[(1.052,.57),(1.07,.57)])
    for side in [-1,1]:
        for i in range(3 if armor else 5):
            h=(.185 if armor else .135)
            y=lo+.075+i*h
            panel('plate' if armor else 'cloth',[(y,1.04),(y+.02,1.12 if armor else 1.07),(y+h-.025,1.10 if armor else 1.06),(y+h-.008,1.04)],side*.085,side*(1.13 if armor else 2.98),14)
        panel('trim',[(lo,1.055),(.52,1.10),(.85,1.095),(.91,1.01),(1,.56)],side*.008,side*.076,2)
        panel('edge',[(.738,1.125),(.758,1.125)],side*.2,side*(.8 if armor else .57),7)
        if armor:
            panel('trim',[(.4,1.12),(.65,1.15),(.87,1.11),(.97,.78)],side*.83,side*1.03,4)
    panel('metal',[(.49,1.15),(.54,1.15)],-.13,.13,4)

# A full hairline, temple returns and nape close the cut scalp before the
# individual locks are swept. Local vertical zero is at the crown.
for name in ['locks-knot','locks-sweep']:
    # Flexible seal closes the shared nape and collar seam.
    for tone,profile in [('trim',[(-.78,.107,.111,0),(-.29,.139,.126,0),(-.04,.128,.113,0),(.34,.113,.104,0),(.62,.084,.079,0),(.91,.077,.076,.24),(1.74,.077,.079,.74),(2,.069,.069,.72)]),('cloth',[(-1.35,.165,.171,.04),(-.86,.198,.183,.06),(-.56,.194,.176,.06),(.27,.135,.122,.08),(.6,.091,.092,.09)])]:
        surface(name,'seal:'+tone,[[(w*sin(a),t-slope*cos(a),d*cos(a)) for a in [j*pi/20 for j in range(40)]] for t,w,d,slope in profile])
    def scalp(a,t,lift=0):
        front=max(0,cos(a))
        phi=(2.87-.44*abs(sin(a))**2-1.49*front**2)*(1-t)
        r=sin(phi)*(1+lift)
        return (.87*r*sin(a),1.085*(cos(phi)-1),1.03*r*cos(a)-.02)
    surface(name,'hair',[[scalp(j*pi/24,t/15) for j in range(48)] for t in range(16)])
    for j in range(64):
        a=j*pi/32
        sweep(name,'shine' if j%7==0 else 'hair',
              [scalp(a+.19*t,t,.012) for t in [0,.12,.25,.38,.5,.63,.76,.89]],
              [.017,.043,.052,.05,.046,.04,.03,.015],5)
for j in range(26):
    a=2*pi*j/26
    sweep('locks-knot','hair' if j%4 else 'shine',
      [(.72*sin(a),-.66,.72*cos(a)-.17),(.49*sin(a),-.09,.50*cos(a)-.24),
       (.3*sin(a),.22,.28*cos(a)-.35),(.44*sin(a),.43,.42*cos(a)-.42),
       (.36*sin(a+.7),.61,.31*cos(a+.7)-.4),(.12*sin(a+1),.69,.12*cos(a+1)-.39)],
      [.055,.094,.083,.13,.125,.04])
for k in range(2):
    surface('locks-knot','metal',[[((.394+.01*k)*sin(t),.175+.08*k+y,.39*cos(t)-.35) for t in [2*pi*i/20 for i in range(20)]] for y in [0,.054]])
for j in range(35):
    x=random.uniform(-.48,.48)
    z=random.uniform(-.74,.6)
    h=.65-.5*abs(x)+random.uniform(-.08,.08)
    sweep('locks-sweep','hair' if j%5 else 'shine',
      [(x,-.4,z),(x,.01,z-.03),(x*.9,h*.6,z-.16),(x*.78,h,z-.59),(x*.57,h-.09,z-1.02)],
      [.11,.155,.14,.078,.004])
# Inner scalp under original cuts, with a temple return and a narrow sealed nape.
def lining(a,t):
    phi=(2.86-.47*sin(a)**2-1.47*max(0,cos(a))**2)*(1-t)
    return (.666*sin(phi)*sin(a),.98*(cos(phi)-1)-.155,.756*sin(phi)*cos(a)-.017)
surface('lining','hair:hair',[[lining(j*pi/24,t/14) for j in range(48)] for t in range(15)])
surface('lining','seal:trim',[[(w*sin(a),t-slope*cos(a),d*cos(a)) for a in [j*pi/20 for j in range(40)]] for t,w,d,slope in [
    (-1.16,.152,.137,.05),(-.76,.181,.154,.05),(-.58,.185,.156,.05),(-.45,.171,.15,.05),(-.32,.147,.138,.05),
    (.04,.11,.102,.05),(.22,.089,.09,.09),(.64,.071,.071,.25),
    (1.55,.069,.067,.75),(1.92,.058,.056,.76)]])
lining=pieces.pop('lining')
out=Path(__file__).resolve().parents[2]/'void-runner'/'wardrobe-layers.js'
cuts=Path(__file__).with_name('wardrobe-cuts.json').read_text()
out.write_text('// Generated in Blender by tools/assets/build-wardrobe-layers.py\nglobalThis.VoidWardrobeLayers='+json.dumps(pieces,separators=(',',':'))+';\nglobalThis.VoidWardrobeLining='+json.dumps(lining,separators=(',',':'))+';\nglobalThis.VoidWardrobeCuts='+json.dumps(json.loads(cuts),separators=(',',':'))+';\n',newline='\n')
print('Wardrobe surfaces',len(bpy.data.objects),out.stat().st_size)
