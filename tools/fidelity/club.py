"""Stage kit for NULL. From the site root run Blender -b -P tools/fidelity/club.py."""
import sys
from pathlib import Path
from math import cos, sin, pi

import bpy

sys.path.insert(0, str(Path.cwd()/'tools'/'fidelity'))
from modules import panel, shaft, cable, section, finish, report, OUT, objects
from surfaces import swatches


def publish(name, budget):
    finish(name, project_pod_floor=False)
    assert report[name]['triangles'] <= budget, report
    obj = objects[name]
    mesh = obj.data
    ao = mesh.color_attributes.active_color.data
    saved = [tuple(x.color) for x in ao]
    palette = list(swatches.values())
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


# Acoustic cone profile. Radius and forward displacement in cabinet metres.
def driver(z, size):
    steps = 28
    rings = [(1,0),(.97,.04),(.91,.04),(.86,.019),(.8,.057),(.74,.019),
             (.39,-.114),(.32,-.102),(.23,-.031),(.001,.001)]
    for i, mat in enumerate(('graphite','slate','graphite','rubber','rubber','tar',
                             'rubber','graphite','slate')):
        points = [(r*cos(2*pi*j/steps), y, r*sin(2*pi*j/steps))
                  for r,y in rings[i:i+2] for j in range(steps)]
        faces = [[j,j+steps,(j+1)%steps+steps,(j+1)%steps] for j in range(steps)]
        section((0,.438,z), [tuple(a*size for a in p) for p in points], faces, mat)
    for i in range(8):
        a = pi*(i+.5)/4
        shaft(.943*size*cos(a), .459, z+.943*size*sin(a), .011, .018, 'steel', 'y', 6)


# Vented bass reflex sub, flying frame, coaxial mid and compression horn.
for bottom, height in [(.049,1.054),(1.135,1.08)]:
    mid = bottom+height/2
    panel(0,-.025,mid,1,.82,height,'graphite',.037)
    panel(0,.39,mid,.95,.036,height-.06,'rubber',.01)
    for side in (-1,1):
        for y in (-.39,.418):
            panel(.466*side,y,mid,.066,.074,height-.02,'slate',.013)
            for level in (bottom+.06,bottom+height-.06):
                panel(.451*side,y,level,.109,.094,.086,'steel',.014)
        panel(.505*side,-.04,mid,.015,.36,.196,'rubber',.007)
        shaft(.522*side,-.04,mid,.022,.29,'slate','y',8)
        for y in (-.34,.34):
            panel(.36*side,y,bottom-.026,.14,.14,.052,'rubber',.01)
    panel(0,-.437,mid,.32,.018,.38,'rubber',.008)
    for x in (-.075,.075):
        shaft(x,-.461,mid,.044,.035,'steel','y',10)
        shaft(x,-.481,mid,.036,.01,'rubber','y',10)
driver(.634,.413)
driver(1.497,.313)
for x in (-.37,-.18,0,.18,.37):
    panel(x,.421,.156,.017,.065,.118,'graphite')
for side in (-1,1):
    panel(.374*side,.431,1.52,.057,.04,.58,'petrol',.01)
    panel(.383*side,.434,1.993,.033,.06,.26,'slate')
    panel(0,.43,1.993+side*.129,.799,.055,.019,'graphite')
    panel(0,.43,1.993+side*.078,.72,.115,.014,'slate',tilt=side*.61)
panel(0,.465,1.117,.162,.016,.041,'ochre')
publish('stack', 5400)


# Road case deck with a splayed crowd-facing fascia and shock mounts.
# Blender +Y faces the crowd. The rear edge is the DJ's reach limit.
for side in (-1,1):
    x = side*1.036
    panel(x,0,.494,.162,2.47,.978,'graphite',.045)
    panel(x,.093,.45,.194,1.84,.516,'petrol',.023)
    for y in (-1.12,.99):
        panel(x,y,.497,.209,.193,.986,'slate',.014)
        panel(x,y,.062,.22,.281,.124,'rubber',.02)
        for z in (.18,.81):
            shaft(side*1.143,y,z,.023,.02,'steel','x',8)
    for i in range(8):
        panel(side*1.139,.18,.26+i*.054,.014,.975,.018,'rubber')
panel(0,0,.939,2.29,2.61,.134,'graphite',.036)
panel(0,.95,.515,2.018,.21,.826,'rubber',.03,tilt=-.21)
for x in (-.913,0,.913):
    panel(x,1.06,.501,.062,.079,.86,'steel',.012,tilt=-.21)
for x in (-.456,.456):
    panel(x,1.055,.513,.81,.076,.653,'petrol',.017,tilt=-.21)
    for i in range(5):
        panel(x,1.05+i*.015,.302+i*.071,.69,.041,.025,'graphite')
    panel(x,1.171,.774,.62,.023,.048,'ochre',.006)
for z in (.09,.908):
    panel(0,.967+z*.21,z,2.19,.111,.088,'slate',.013)
# Cable looms terminate at a recessed rear patch bay.
panel(0,-.05,.543,1.816,1.308,.757,'rubber',.019)
for i in range(6):
    x = i*.117-.294
    shaft(x,-.735,.58,.034,.12,'steel','y',8)
    cable([(x,-.779,.58),(x,-.858,.548),(x,-.938,.27),
           (x,-.871,.124),(x,-.71,.111),(x,-.599,.196)],.014,'ochre' if not i else 'tar')
# Twin jog wheels, stepped bezels, illuminated cue pads and a six-channel mixer.
for side in (-1,1):
    x = side*.72
    panel(x,-.895,1.056,.681,.732,.111,'tar',.018)
    for rad,h,mat in [(.232,1.109,'rubber'),(.215,1.128,'steel'),(.197,1.146,'graphite'),
                      (.095,1.158,'glass'),(.063,1.16,'slate')]:
        shaft(x,-.878,h,rad,.022,mat,'z',28)
    for i in range(8):
        panel(x-.235+i*.067,-1.174,1.12,.05,.049,.026,('ice','vermilion','slate')[i%3])
    for dz in (-.19,-.1,0,.1,.19):
        shaft(x+side*.278,-.86+dz,1.13,.027,.045,'rubber','z',9)
    panel(x,-.524,1.227,.476,.052,.254,'graphite',.017,tilt=-.33)
    panel(x,-.557,1.23,.429,.008,.214,'glass',tilt=-.33)
panel(0,-.887,1.061,.701,.733,.108,'slate',.012)
for channel in range(6):
    x = (channel-2.5)*.107
    panel(x,-1.057,1.121,.018,.252,.011,'rubber')
    panel(x,-1.13+.024*((channel*3)%7),1.14,.076,.039,.042,'steel',.006)
    for i in range(4):
        shaft(x,-.86+i*.084,1.14,.026,.058,'rubber' if i!=3 else 'ochre','z',9)
publish('stage', 8600)

# Acoustic entrance. Keep the middle 2.4 m and the existing step clear.
# The steel outer screen stands off the masonry on short shoes. A return
# channel behind each jamb contains the vertical neon and feed cables.
for s in (-1,1):
    panel(s*1.43,.049,1.705,.29,.138,3.41,'graphite',.028)
    panel(s*1.33,.123,1.705,.065,.052,3.4,'steel',.01)
    panel(s*1.49,.125,1.69,.095,.059,3.37,'rubber',.012)
    for z in (.23,1.44,2.96):
        panel(s*1.438,.159,z,.24,.082,.18,'slate',.014)
        for a in (-1,1):
            shaft(s*1.434+.072*a,.21,z,.019,.024,'steel','y',7)
    for u in (1.62,1.72):
        cable([(s*u,.054,.1),(s*u,.065,2.89),(s*(u+.095),.067,3.12),
               (s*(u+.25),.066,3.25),(s*2.45,.06,3.25)],.029,'oxide')
    # Broad recessed louvres alternate with folded blades that break up
    # the silhouette under the horizontal sign.
    for i in range(3):
        x=s*(2.31+i*1.165)
        panel(x,.017,2.078,1.115,.066,4.118,'petrol' if i==1 else 'graphite',.019)
        panel(x,.056,1.84,.961,.033,2.63,'rubber',.014)
        panel(x,.088,.321,1.031,.086,.411,'slate',.019)
        panel(x,.104,.107,1.109,.123,.148,'tar',.016)
        for j in range(9):
            panel(x,.098,.711+j*.276,.903,.119,.181,
                  'graphite' if j%3 else 'tar',.007,tilt=-.37)
        for a in (-1,1):
            panel(x+.501*a,.108,1.974,.063,.138,3.83,'steel',.01)
        for z in (.563,3.126):
            panel(x,.152,z,.968,.089,.06,'slate',.008)
        for j in range(4):
            panel(x+.211*(j-1.5),.119,3.641,.117,.138,.627,'graphite',.009,roll=-.121*s)
        panel(x+s*.303,.168,.328,.222,.017,.082,'ochre')
    # Raked cantilever supports for the existing canopy.
    for x in [s*1.93,s*2.202]:
        panel(x,.802,3.458,.08,1.603,.086,'slate',.012)
        panel(x,.636,3.158,.069,1.313,.078,'graphite',.011,tilt=.435)
        for y in (.174,.82,1.441):
            shaft(x,y,3.457,.026,.095,'steel','x',7)
    panel(s*1.66,.072,3.92,.137,.26,.61,'slate',.016)
panel(0,.012,4.169,10.31,.142,.21,'graphite',.012)
panel(0,.087,4.195,10.236,.021,.036,'slate')
publish('marquee', 9400)
print(report)
