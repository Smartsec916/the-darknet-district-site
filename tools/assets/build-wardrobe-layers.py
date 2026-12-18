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

# y runs from waistband to neck. Each layer has a separate hem, spine and front closure.
for name in ['wear-rider','wear-aegis']:
    armor = name=='wear-aegis'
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

# The origin for both hairstyles is the crown. Each lock has its own tapered profile.
for j in range(26):
    a=2*pi*j/26
    sweep('locks-knot','hair' if j%4 else 'shine',
      [(.76*sin(a),-.45,.74*cos(a)-.18),(.68*sin(a),-.08,.67*cos(a)-.25),
       (.3*sin(a),.22,.28*cos(a)-.35),(.5*sin(a),.43,.45*cos(a)-.42),
       (.42*sin(a+.7),.72,.36*cos(a+.7)-.4),(.12*sin(a+1),.77,.12*cos(a+1)-.39)],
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
out=Path(__file__).resolve().parents[2]/'void-runner'/'wardrobe-layers.js'
out.write_text('// Generated in Blender by tools/assets/build-wardrobe-layers.py\nglobalThis.VoidWardrobeLayers='+json.dumps(pieces,separators=(',',':'))+';\n')
print('Wardrobe surfaces',len(bpy.data.objects),out.stat().st_size)
