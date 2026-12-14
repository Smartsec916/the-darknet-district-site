"""Low Quay stage engineering. Use Blender background mode with -- petal, wire, velour or rivet."""
import sys
from math import sin, cos, pi
from pathlib import Path
sys.path.insert(0, str(Path.cwd()/'tools'/'fidelity'))
import modules as geo
from modules import panel, shaft, section, publish, report, cable
import surfaces

name=sys.argv[sys.argv.index('--')+1]
assert name in ('petal','wire','velour','rivet')
wire=name in ('wire','rivet')
surfaces.swatches['petrol']=((38,66,87) if wire else (121,52,84),.53,.23)
surfaces.swatches['oxide']=((183,103,43) if wire else (193,127,107),.43,.68)

# The rear opening at +X and both stair runs stay clear. Export into
# the same local coordinate system as the mirrored city frames.
def radial(a,fn,*args,**kwargs):
    start=len(geo.vertices)
    fn(*args,**kwargs)
    for i in range(start,len(geo.vertices)):
        x,y,z=geo.vertices[i]
        geo.vertices[i]=(x*cos(a)-y*sin(a),x*sin(a)+y*cos(a),z)

def ring(r0,r1,z,h,n,m,phase=0):
    v=[]
    for j in range(n):
        a=2*pi*j/n+phase
        for r,t in ((r0,z),(r1,z),(r1,z+h),(r0,z+h)):
            v.append((r*cos(a),r*sin(a),t))
    f=[]
    for j in range(n):
        u=j*4
        w=((j+1)%n)*4
        for k in range(4):
            q=(k+1)%4
            f.append((u+k,w+k,w+q,u+q))
    section((0,0,0),v,f,m)

def banquette():
    # Eleven articulated cushions on a tubular cradle. The seat arc and hip
    # height follow the existing six diner pairs. Opening is at local +X.
    count=11
    for i in range(count):
        a=(80+i*20)*pi/180
        radial(a,panel,1.022,0,.168,.564,.38,.236,'graphite',.023)
        radial(a,panel,1.02,0,.298,.629,.384,.055,'steel',.014)
        radial(a,panel,1.022,0,.37,.625,.344,.119,'petrol',.045)
        radial(a,panel,1.344,0,.682,.159,.473,.717,'rubber',.033,roll=.094)
        radial(a,panel,1.261,0,.735,.146,.421,.574,'petrol',.043,roll=.116)
        if wire:
            for t in (.518,.719,.92):
                radial(a,panel,1.18+(t-.72)*.116,0,t,.028,.364,.046,'slate',roll=.116)
        else:
            radial(a,panel,1.183,0,.75,.036,.076,.473,'oxide',.012,roll=.12)
        radial(a,shaft,1.349,0,1.044,.035,.475,'oxide','y',8)
        if i%2==0:
            radial(a,shaft,.946,0,.042,.098,.076,'steel',n=8)
    # Shallow rolled-edge serving tray, coasters, napkin and two drink glasses.
    for z,r,d,m in [(.035,.306,.056,'graphite'),(.103,.124,.116,'steel'),(.357,.061,.477,'graphite'),
                    (.621,.096,.12,'steel'),(.678,.452,.038,'rubber'),(.709,.498,.036,'oxide'),
                    (.733,.478,.017,'slate' if wire else 'rubber')]:
        shaft(0,0,z,r,d,m,n=24)
    for s in (-1,1):
        shaft(-.138,s*.228,.749,.099,.012,'petrol')
        shaft(-.138,s*.228,.829,.063,.15,'glass')
        shaft(-.138,s*.228,.913,.063,.012,'steel')
        shaft(-.138,s*.228,.92,.051,.005,'oxide')
    panel(.2,-.21,.751,.153,.114,.014,'poly',.004)
    shaft(.12,.05,.769,.083,.051,'graphite')
    shaft(.12,.05,.835,.071,.09,'glass')

if name in ('velour','rivet'):
    banquette()
    geo.vertices[:]=[(-x,-y,z) for x,y,z in geo.vertices]
    publish(name,8000)
    print(report)
else:
    # Segmented dance surface with an inset record-groove pattern or a riveted
    # grating. Flush steel collar instead of an unsupported pole end.
    R=3.2/cos(pi/8)
    ring(.168,3.08,.601,.019,48,'petrol' if wire else 'slate')
    ring(3.08,R-.01,.6,.019,8,'graphite',pi/8)
    for r in ([1.5,2.99] if wire else [.62,1.19,1.31,2.88,2.95]):
        ring(r,r+.032,.62,.004,32 if not wire else 8,'steel' if wire else 'oxide',pi/8)
    for h,r,d,m in [(.615,.224,.062,'graphite'),(.655,.179,.026,'steel'),(.681,.086,.044,'oxide'),
                    (4.168,.176,.043,'steel'),(4.137,.116,.052,'graphite')]:
        shaft(0,0,h,r,d,m,n=24)
    for i in range(8):
        a=i*pi/4
        radial(a,shaft,.13,0,.671,.013,.018,'rubber',n=6)
        if i not in (0,4):
            radial(a,panel,3.21,0,.313,.085,2.62,.47,'graphite',.025)
            radial(a,panel,3.261,0,.322,.026,2.45,.352,'petrol',.009)
            if wire:
                for k in range(-5,6):
                    radial(a,panel,3.284,k*.204,.31,.036,.084,.274,'slate',tilt=.32)
            else:
                radial(a,panel,3.288,0,.285,.035,2.32,.056,'oxide',.012)
        # Glass hold-downs, post covers and the overhead load ring.
        b=a+pi/8
        for h in (.72,4.03):
            radial(b,panel,R,0,h,.277,.28,.266,'steel',.034)
            radial(b,panel,R+.143,0,h,.048,.205,.16,'graphite',.014)
        radial(b,panel,R+.087,0,2.38,.06,.15,3.06,'oxide' if not wire else 'slate',.014)
        radial(a,panel,3.255,0,4.33,.35,2.68,.255,'graphite',.029)
        radial(a,panel,3.446,0,4.306,.071,2.56,.142,'steel',.019)
        # Angled lighting pods and fine stops on the lens assembly.
        radial(a,panel,2.49,0,4.053,.65,.46,.162,'graphite',.03)
        for h,r,d,m in [(3.929,.167,.21,'petrol'),(3.836,.181,.046,'steel'),(3.798,.135,.044,'glass')]:
            radial(a,shaft,2.49,0,h,r,d,m,n=12)
        if wire:
            for side in (-1,1):
                radial(a,panel,3.49,.62*side,4.6,.068,1.32,.085,'oxide',tilt=side*.228)
                radial(a,panel,3.5,1.26*side,4.61,.099,.092,.379,'slate')
            radial(a,panel,3.47,0,4.744,.26,2.82,.1,'steel')
            for k in range(-3,4):
                radial(a,panel,2.456,k*.239,.623,.51,.053,.005,'rubber')
        else:
            # Curved overlapping petals stamped from two sheets.
            for up in (0,1):
                path=[(3.42+.28*sin(pi*j/12),-1.33+j*2.66/12,4.445+.173*sin(pi*j/12)+up*.132) for j in range(13)]
                radial(a,cable,path,.045,'oxide' if up else 'steel')
            radial(b,shaft,R+.04,0,4.58,.063,.44,'graphite',n=8)
    geo.vertices[:]=[(-x,-y,z) for x,y,z in geo.vertices]
    publish(name,17000)
    print(report)
