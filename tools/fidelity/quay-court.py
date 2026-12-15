"""Blender background export. Run once per -- buns, socket, mess, pier."""
import sys
from math import cos, sin, pi
from pathlib import Path
sys.path.insert(0, str(Path.cwd()/'tools'/'fidelity'))
import modules as geo
from modules import panel as box, shaft as tube, section, cable, publish, report

name = sys.argv[sys.argv.index('--') + 1]
assert name in ('buns','socket','mess','pier')
west = name == 'buns'
# Swatches are vertex baked. Keep ambient occlusion neutral.
def pigment(key, rgb):
    import surfaces
    surfaces.swatches[key]=(rgb,*surfaces.swatches[key][1:])

pigment('petrol',(34,72,110) if west else (129,43,76))
pigment('oxide',(90,130,150) if west else (207,114,111))
pigment('moss',(115,168,62))
pigment('poly',(234,215,180))
pigment('vermilion',(198,54,32))
# Reuse two otherwise idle swatches for seared edges and softer centres.
pigment('cement',(113,56,32))
pigment('ice',(161,87,49))

def turned(x,y,z,profile,m,n=12):
    v=[(r*cos(k*2*pi/n),r*sin(k*2*pi/n),h) for h,r in profile for k in range(n)]
    f=[]
    for j in range(len(profile)-1):
        for k in range(n):
            a=j*n+k
            b=j*n+(k+1)%n
            f.append((a,b,b+n,a+n))
    f.extend([list(reversed(range(n))),list(range(len(v)-n,len(v)))])
    section((x,y,z),v,f,m)

def loaf(x,z,r,w,half,paint,seed,n=8):
    # Plump centre, drawn-in shoulders, small closures. Crust has less spring
    # on the bottom where it rests on the grill.
    rings=[(-1,.14),(-.93,.68),(-.75,.95),(-.28,1),(.37,1),(.77,.96),(.95,.61),(1,.11)]
    vertices=[]
    for j,(v,k) in enumerate(rings):
        for i in range(n):
            angle=i*2*pi/n
            t=k*(1+.035*sin(i*4+j*7+seed))
            vertices.append((r*t*cos(angle)+.003*sin(seed+j),v*half,max(-.89,-t*sin(angle))*w+.004*(1-v*v)))
    quads=[(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i)
           for j in range(len(rings)-1) for i in range(n)]
    quads.extend([list(reversed(range(n))),list(range(len(vertices)-n,len(vertices)))])
    section((x,.29,z),vertices,quads,paint)


def lunch(a,seed):
    if west:
        for side in (-1,1):
            loaf(a+side*.055,1.187,.055,.063,.202,'hazard',seed+side)
        loaf(a,1.23,.043,.044,.228,'vermilion',seed)
        # A squeezed mustard ribbon follows the top of the link.
        cable([(a+.018*cos(j*pi)+.004*sin(j+seed),.117+j*.035,1.273-.009*abs(j/5-1)**4) for j in range(11)],.007,'amber')
        return
    # Fold a thin continuous shell around the filling. A rolled, irregular lip
    # catches the stall light. Both sides have real faces, no coincident sheets.
    vertices=[]
    for j in range(12):
        t=(j+.14)*pi/11.28
        h=.151*sin(t)**.75
        spread=.047+.031*sin(t)
        for side,r,lift in [(-1,1,1),(-1,.9,.99),(-1,.36,.08),(0,0,0),
                            (1,.36,.08),(1,.9,.99),(1,1,1),(1,.44,.03),(0,0,-.05),(-1,.44,.03)]:
            ripple=.006*sin(j*2.5+side+seed)
            vertices.append((side*r*(spread+ripple),.161*cos(t),lift*(h+ripple)))
    shell=[(10*j+i,10*j+(i+1)%10,10*j+10+(i+1)%10,10*j+10+i)
           for j in range(11) for i in range(10)]
    shell.extend([list(reversed(range(10))),list(range(110,120))])
    section((a,.29,1.138),vertices,[q[::-1] for q in shell],'hazard')
    # Build up two uneven rows of browned pieces inside the fold. Lower
    # the end pieces where the lip drops towards the griddle.
    for side in (-1,1):
        for j in range(8):
            t=sin((j+.5)*pi/8)
            twist=sin(5*j+seed*7+side*11)
            box(a+side*(.015+.005*t)+.004*twist,.169+j*.035+side*.004,
                1.165+.053*t+.006*twist,.041,.043,.041+.052*t,
                'cement' if twist<0 else 'ice',tilt=twist*.32,roll=twist*.46)
    # Uneven frilled leaf edges and diced garnish instead of a block stack.
    for side in [-1,1]:
        leaf=[]
        for j in range(11):
            t=j*pi/10
            height=1.205+.118*sin(t)+.014*sin(seed+side+j*4)
            y=.158+j*.026
            leaf.extend([(.009*side,y,height-.042),(.046*side,y,height),
                         ((.063+.009*sin(4*j))*side,y,height-.014)])
        strips=[(j*3+k,j*3+k+1,j*3+k+4,j*3+k+3) for j in range(10) for k in range(2)]
        section((a,0,0),leaf,strips+[q[::-1] for q in strips],'moss')
    for j in range(6):
        box(a+.019*sin(j*4+seed),.176+j*.046,1.21+.086*sin(pi*j/5),
            .035,.043,.032,'vermilion' if j%3 else 'poly',roll=j*.8)


def booth():
    # Segmented butcher block and stainless cap, recessed apron, recessed toe space.
    for x in (-3.18,0,3.18):
        box(x,.35,.108,3.14,.61,.192,'rubber',.025)
        box(x,.33,.57,3.16,.76,.82,'petrol',.04)
        box(x,.34,.991,3.18,.82,.067,'steel',.02)
        box(x,-.692,1.36,3.16,.10,2.67,'graphite',.025)
        for k in (-1,0,1):
            xx=x+k*1.02
            box(xx,.72,.54,.99,.05,.67,'graphite',.015)
            box(xx,.75,.54,.92,.03,.61,'petrol' if x else 'rubber',.01)
            if x:
                for i in range(5):
                    box(xx,.771,.35+i*.06,.73,.021,.033,'slate',tilt=-.26)
                box(xx,.78,.752,.32,.032,.03,'steel')
    for s in (-1,1):
        xx=3.16*s
        for off in (-1.5,1.5):
            box(xx+off,.53,1.84,.10,.16,1.67,'steel',.02)
            box(xx+off,.53,1.17,.14,.20,.24,'rubber',.015)
        # Gasketed, serviceable menu lightbox over the flanking cold cases.
        box(xx,.22,1.97,2.84,.30,1.33,'petrol',.05)
        box(xx,.395,1.97,2.77,.075,1.26,'steel',.021)
        box(xx,.44,1.97,2.71,.05,1.20,'rubber',.015)
        # Condenser cassette at each end, two capped refrigerant lines.
        for k in (-1,1):
            tube(xx+k*.98,-.44,2.92,.069,.56,'steel')
            tube(xx+k*.98,-.44,3.19,.091,.071,'rubber')
        box(xx,-.08,2.82,3.19,1.37,.32,'graphite',.044)
        box(xx,.594,2.82,3.10,.05,.234,'petrol')
        for j in range(13):
            box(xx-.96+j*.16,.63,2.82,.063,.086,.173,'oxide',roll=s*.31)
        # Cold case, inset rails, crates of foil cartons with banded sleeves.
        box(xx,-.17,1.173,2.74,.52,.28,'glass',.023)
        for j in range(3):
            a=xx-.94+.94*j
            box(a,.105,1.178,.888,.049,.243,'steel',.015)
            box(a,.134,1.178,.805,.018,.183,'glass')
            box(a,.166,1.228,.34,.05,.023,'poly')
            for k in (-1,0,1):
                b=a+k*.224
                box(b,.466,1.079,.20,.24,.113,'poly')
                box(b,.466,1.139,.216,.25,.022,'poly')
                box(b,.466,1.109,.077,.255,.086,'petrol')
                box(b,.466,1.158,.077,.255,.017,'oxide')
        # Integrated waste return under the ends, within the stall solid.
        bx=4.19*s
        box(bx,.756,.515,.82,.068,.67,'steel',.034)
        box(bx,.797,.67,.68,.014,.23,'rubber')
        box(bx,.802,.684,.6,.022,.16,'slate',tilt=.18)
        box(bx,.803,.315,.66,.025,.24,'graphite')
    # Griddle liners and steam pans leave the chef's waist and reach clear.
    x=-.68 if west else .57
    box(x,.282,1.062,1.47,.60,.10,'graphite',.023)
    for k in (-1,1):
        box(x+k*.719,.28,1.14,.028,.62,.14,'steel')
        tube(x+k*.51,.614,1.07,.047,.05,'rubber','y')
    for i in range(14):
        tube(x-.641+i*.099,.297,1.119,.012,.482,'steel','y',6)
    # Rolled bread, filling, relish or folded tortilla shells.
    for i in (-1,0,1):
        lunch(x+i*.397,i)
    # Condiments, ingredient wells, squeeze tips and a nested stack of cups.
    sx=-1 if west else 1
    for k,m in enumerate(('moss','vermilion','ochre')):
        a=-sx*(.29+.36*k)
        box(a,.182,1.079,.33,.38,.11,'steel',.02)
        box(a,.182,1.136,.285,.325,.04,m,.015)
        bx=a-.06*sx
        turned(bx,.552,1.027,[(0,.055),(.208,.055),(.24,.037),(.263,.034),(.269,.011),(.324,.005)],m,9)
        tube(bx,.552,1.135,.056,.075,'poly',n=9)
        tube(bx,.552,1.29,.037,.027,'rubber',n=8)
    # Keep only the exposed taper and the nested rims.
    turned(-sx*1.37,.53,1.025,[(0,.052),(.14,.076),(.274,.076)],'petrol',10)
    for i in range(3):
        tube(-sx*1.37,.53,1.198+i*.048,.08,.014,'poly',n=10)
    # Stainless extractor throat, baffles, duct and recirculation collars.
    box(0,-.07,2.51,3.19,1.44,.14,'steel',.022)
    box(0,.01,2.432,2.87,1.06,.04,'rubber')
    for i in range(20):
        box(-1.31+.138*i,0,2.41,.057,.87,.052,'slate',roll=.45)
    for i in (-1,1):
        x=i*1.15
        turned(x,-.17,2.57,[(0,.25),(.31,.25),(.45,.151),(.79,.151)],'graphite',16)
        for h in (2.76,3.24,3.35):
            tube(x,-.17,h,.272 if h<3 else .184,.055,'steel','z',16)
        tube(x,-.17,3.4,.238,.072,'rubber')
    box(0,.414,2.956,3.14,.43,.786,'petrol',.05)
    box(0,.638,2.956,3.054,.045,.719,'rubber',.018)
    if west:
        # Pinned steel rainshields and folded diamond ribs.
        for s in (-1,1):
            for i in range(8):
                box(s*(1.81+i*.39),-.03,3.054,.28,1.51,.09,'slate',tilt=-.11)
            for y in (.04,.54):
                box(s*4.59,y,1.84,.06,.16,1.8,'petrol',roll=s*.18)
    else:
        # Scalloped fabric valance with curved swept hem.
        for j in range(20):
            x=-4.56+.48*j
            z=3.18+.23*cos(x*.64)
            box(x,-.04,z,.483,1.55,.063,'petrol' if j%2 else 'oxide',tilt=-.13,roll=-.145*sin(x*.64))
            if abs(x)>1.58:
                tube(x,.705,z-.107,.232,.055,'petrol' if j%2 else 'oxide','y',18)

def mess():
    # Match the six existing seated hip targets and exact table top height.
    box(0,0,.731,.997,3.195,.071,'steel',.024)
    for i in range(5):
        box(0,-1.268+i*.634,.768,.959,.623,.024,'tar',.008)
    for s in (-1,1):
        box(0,1.24*s,.393,.74,.11,.632,'graphite',.032)
        box(0,1.24*s,.068,.87,.34,.12,'rubber',.03)
        for y in (-1.1,0,1.1):
            x=s*.85
            turned(x,y,0,[(.01,.2),(.063,.2),(.096,.096),(.31,.07),(.397,.15),(.43,.239)],'graphite')
            tube(x,y,.218,.08,.062,'steel')
            turned(x,y,.42,[(0,.267),(.057,.285),(.103,.25)],'oxide',16)
            tube(x,y,.447,.29,.024,'rubber','z',16)
    box(0,0,.22,.11,2.46,.13,'steel')
    box(0,0,.852,.21,.30,.145,'poly',.019)
    box(0,0,.931,.06,.169,.013,'rubber')

def pier():
    # 4 m service vault just behind the existing walkway rail. Back faces
    # disappear into the solid plinth. No projections at pedestrian height.
    for x in (-.97,.97):
        box(x,.019,2.22,1.909,.065,4.16,'slate',.019)
        box(x,.054,.935,1.78,.038,1.45,'graphite',.018)
        for i in range(8):
            box(x,.083,.39+.15*i,1.62,.046,.081,'slate',tilt=-.41)
        for s in (-1,1):
            box(x+s*.785,.072,2.59,.033,.044,1.36,'steel')
        box(x,.069,2.61,1.46,.047,1.35,'rubber',.021)
        box(x,.097,2.61,1.33,.032,1.25,'slate',.029)
        box(x+.49,.121,2.51,.052,.048,.31,'oxide')
        box(x-.32,.12,2.98,.39,.031,.132,'poly')
    for x in (-1.87,1.87):
        box(x,.08,2.21,.18,.155,4.32,'graphite',.024)
        for h in (.38,3.91):
            box(x,.122,h,.26,.19,.467,'steel',.018)
            box(x,.192,h,.20,.065,.128,'oxide')
    for z,r in ((3.64,.087),(3.86,.064)):
        tube(0,.144,z,r,3.995,'steel','x')
        for x in (-1.61,0,1.61):
            tube(x,.144,z,r+.024,.113,'rubber','x')
    box(0,.11,4.27,3.994,.244,.243,'graphite',.019)
    for x in (-1.62,1.62):
        box(x,.188,3.33,.16,.17,.69,'petrol',roll=.46 if x>0 else -.46)

if name=='pier':
    pier()
elif name=='mess':
    mess()
else:
    booth()
# Blender Y points away from the customer. The Babylon glTF root reverses X.
geo.vertices[:]=[(-x,-y,z) for x,y,z in geo.vertices]
publish(name,17000)
print(report)
