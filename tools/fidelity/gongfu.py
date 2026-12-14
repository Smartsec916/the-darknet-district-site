"""A drainage tray with a clay teapot and paired bowls for the tea room."""
import sys
from pathlib import Path
from math import sin, cos, pi
sys.path.insert(0, str(Path.cwd()/'tools'/'fidelity'))
from modules import panel, section, cable, shaft, publish, report

def turn(x, y, rings, finishes, n=18):
    for i, ((r,z),(s,h)) in enumerate(zip(rings,rings[1:])):
        vs=[(rad*cos(2*pi*j/n),rad*sin(2*pi*j/n),height)
            for rad,height in ((r,z),(s,h)) for j in range(n)]
        section((x,y,0),vs,[(j,(j+1)%n,n+(j+1)%n,n+j) for j in range(n)], finishes[i])

# Mortised rails over the drip pan. Chamfered rim and a draining grate.
panel(0,0,.008,.536,.308,.016,'rubber',.005)
for s in [-1,1]:
    panel(s*.266,0,.022,.014,.321,.035,'oxide',.004)
    panel(0,s*.154,.022,.518,.013,.035,'oxide',.003)
    for t in [-1,1]:
        panel(s*.22,t*.154,.038,.012,.014,.003,'ochre')
for j in range(20):
    panel((j-9.5)*.0256,0,.025,.022,.292,.014,'oxide' if j%5 else 'tar',.002)

# Wheel-thrown body, terracotta foot, flared shoulder and removable lid.
turn(0,0,[(.043,.032),(.043,.041),(.056,.042),(.083,.066),(.084,.092),
          (.07,.114),(.051,.122),(.049,.131),(.039,.132),(.039,.128)],
     ['oxide','rubber','vermilion','vermilion','vermilion','vermilion','oxide','ochre','oxide'],24)
turn(0,0,[(.045,.132),(.047,.136),(.038,.142),(.012,.148),(.009,.155),(.014,.162),(.009,.17),(.001,.171)],
     ['vermilion','oxide','vermilion','oxide','vermilion','vermilion','oxide'])
# Hand-pulled loop and a hollow, rising spout. Both join below the rim.
cable([(-.062,0,.108),(-.096,0,.126),(-.121,0,.127),(-.141,0,.113),
       (-.147,0,.092),(-.132,0,.069),(-.108,0,.062),(-.069,0,.074)],.0095,'vermilion')
rings=[(.068,.081,.022),(.091,.085,.019),(.107,.105,.015),
       (.117,.124,.012),(.137,.132,.012),(.139,.134,.008),(.119,.12,.007)]
for i,((x,z,r),(a,b,s)) in enumerate(zip(rings,rings[1:])):
    vs=[(x0-.64*rad*sin(j*pi/6),rad*cos(j*pi/6),z0+.77*rad*sin(j*pi/6))
        for x0,z0,rad in [(x,z,r),(a,b,s)] for j in range(12)]
    section((0,0,0),vs,[(j,(j+1)%12,12+(j+1)%12,12+j) for j in range(12)],
            'rubber' if i==5 else 'oxide' if i==4 else 'vermilion')

# Pale slip inside celadon bowls and a recessed pool of tea in each.
for x,y in [(-.193,.061),(.197,-.044)]:
    turn(x,y,[(.024,.032),(.025,.04),(.036,.045),(.048,.074),(.049,.085),
              (.045,.086),(.042,.067),(.041,.066),(.001,.066)],
         ['petrol','moss','moss','petrol','poly','poly','oxide','ochre'])
    section((x,y,0),[(.002*cos(j*pi/4),.002*sin(j*pi/4),.066) for j in range(8)],[list(range(8))],'ochre')
publish('gongfu',3500)
# Footed, drawbored frame. The independent, metrically sized tea service
# above stays round regardless of the table footprint.
for sx in [-1,1]:
    for sy in [-1,1]:
        x,y=sx*.427,sy*.427
        rings=[(.0,.036,.022),(.017,.038,.022),(.031,.033,.019),
               (.234,.038,0),(.29,.047,0),(.355,.047,0)]
        verts=[(x+sx*d+i*r,y+sy*d+j*r,z) for z,r,d in rings
               for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]]
        faces=[(3,2,1,0),(20,21,22,23)]
        for k in range(len(rings)-1):
            faces.extend([(k*4+j,k*4+(j+1)%4,k*4+(j+1)%4+4,k*4+j+4) for j in range(4)])
        section((0,0,0),verts,faces,'oxide')
        panel(x+sx*.022,y+sy*.022,.016,.081,.081,.018,'tar',.003)
        panel(x,y,.325,.104,.105,.019,'rubber',.004)
        for i in range(2):
            shaft(x+sx*.048,y,.257+i*.027,.007,.004,'amber','x',8)
            shaft(x,y+sy*.048,.257+i*.027,.007,.004,'amber','y',8)
for s in [-1,1]:
    for z,width,d,m in [(.304,.082,.042,'oxide'),(.261,.008,.044,'ochre'),
                        (.25,.016,.047,'tar'),(.324,.018,.047,'rubber')]:
        panel(0,s*.421,z,.776,d,width,m,.003)
        panel(s*.421,0,z,d,.776,width,m,.003)
# Floating centre boards, framed with a shallow eased lip.
panel(0,0,.351,.968,.968,.032,'rubber',.006)
for s in [-1,1]:
    panel(s*.461,0,.376,.078,1,.048,'oxide',.006)
    panel(0,s*.458,.376,.845,.084,.048,'oxide',.006)
    panel(s*.413,0,.39,.005,.83,.014,'ochre')
    panel(0,s*.413,.39,.83,.005,.014,'ochre')
for j in range(-3,4):
    panel(j*.117,0,.38,.115,.814,.04,'oxide',.002)
publish('teatable', 2500)
print(report)
