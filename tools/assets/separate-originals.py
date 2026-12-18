"""Blender --background --factory-startup --python separate-originals.py -- PRIVATE_BIND_DIR
Input per original: {name,height,p,f,data} with Babylon bind positions, triangle
indices and joint positions in metres. Keep bind files outside the site tree.
Only output run lengths of polygon selections. Never export a model or atlas.
"""
import bpy, json, sys, base64, re
from pathlib import Path
from mathutils import Vector
from itertools import groupby
bpy.ops.wm.read_factory_settings(use_empty=True)
out={}
for path in sorted(Path(sys.argv[sys.argv.index('--')+1]).glob('*.json')):
    d=json.loads(path.read_text())
    key=d['name']
    def has(pattern):
        return re.search(pattern,key) is not None
    p,f=d['p'],d['f']
    v=list(zip(*[iter(p)]*3))
    faces=list(zip(*[iter(f)]*3))
    joints={k:Vector(x) for k,x in d['data'].items()}
    head,neck=joints['Head'],joints['Neck']
    h=d['height']
    scale=h/1.8
    central=sorted(z for x,y,z in v if .3<(y-head.y)/(h-head.y)<.62 and abs(x-head.x)<.041)
    cz=central[int(.986*len(central))]-.116*scale
    cy=h-.123*scale
    arms=[]
    for side in ('Left','Right'):
        w=joints[side+'Hand']
        arms.append((w,(w-joints[side+'ForeArm']).normalized()))
    long=has('casual-f|merc|cyber-pvc|noor|cyber-exec|respirator')
    jaw=long or has('tamsin|freya')
    lift=.033 if has('malik|rafael|bouncer') else .016 if has('dev-arin|solene|samurai|respirator|kenji|casual-m|office-m') else .018 if has('office-f|cyber-exec|courier|merc|casual-f|cyber-pvc') else 0
    fringe=has('ivo|tamsin|noor|freya|hacker|respirator')
    chin=-.112 if has('malik|kenji') else -.133
    limit=-.028 if has('malik|courier|samurai') else -.054
    def classify(q):
        x,y,z=abs(q.x-head.x)/scale,(q.y-cy)/scale,(q.z-cz)/scale
        if any((q-w).length_squared<.053 and abs(q.x-w.x)<.16 and (q-w).dot(u)>-.016 for w,u in arms):
            return 0
        if q.y>head.y-.008*scale and x<.165:
            if chin<y<(.012 if fringe else .035)+lift and z>-.018 and x<(.067 if jaw else .077) and (y>-.10 or z>.024) and (not fringe or y<-.021 or z<.112-3*x*x):
                return 0
            if (y>limit and x*x+z*z<.02 or x*x+z*z<.009 and y>-.089 or (jaw or has('dev-arin')) and z<.08 and x<.154):
                return 2
        if long and neck.y-.09*scale<q.y<head.y and .065<x<.145 and -.14<z<.033:
            return 2
        if q.y>neck.y-(.035 if long else .006)*scale and x<.131:
            return 3
        return 1
    mesh=bpy.data.meshes.new(key)
    mesh.from_pydata(v,[],faces)
    labels=[classify(poly.center) for poly in mesh.polygons]
    # Separate into independent Blender meshes with original polygon IDs.
    # Recover their membership in source order for the sealed game assets.
    codes=[-1]*len(faces)
    for slot,title in enumerate(('identity','clothes','hair','seam')):
        ids=[i for i,s in enumerate(labels) if s==slot]
        part=bpy.data.meshes.new(key+'-'+title)
        used=sorted({idx for i in ids for idx in faces[i]})
        mapping={n:i for i,n in enumerate(used)}
        part.from_pydata([v[i] for i in used],[],[tuple(mapping[j] for j in faces[i]) for i in ids])
        attr=part.attributes.new('source_face','INT','FACE')
        attr.data.foreach_set('value',ids)
        bpy.context.collection.objects.link(bpy.data.objects.new(part.name,part))
        for item in attr.data:
            codes[item.value]=slot
    assert -1 not in codes and all(codes.count(i)>50 for i in range(3)),key
    runs=bytearray()
    for slot,g in groupby(codes):
        count=sum(1 for _ in g)
        while count:
            n=min(count,64)
            runs.append((n-1)*4+slot)
            count-=n
    out[key]=[len(v),len(faces),base64.b64encode(runs).decode()]
    bpy.data.meshes.remove(mesh)
    print(key,codes.count(1),codes.count(2))
assert len(out)==22
Path(__file__).with_name('wardrobe-cuts.json').write_text(json.dumps(out,indent=1)+'\n',newline='\n')
