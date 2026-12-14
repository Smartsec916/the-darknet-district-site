"""M010. Recessed Blackrock altar, shaped textile, flanking service piers and drain.
Coordinates in the room's X, Z, height convention. Keep the open floor and owl clear.
"""
from math import cos, sin, pi
from pathlib import Path
import sys
sys.path.insert(0, str(Path.cwd() / 'tools' / 'fidelity'))
from modules import panel, shaft, section, publish, report


def slab(x, z, h, w, d, thick, mat, bevel=0):
    panel(-x, -z, h, w, d, thick, mat, bevel)


def pin(x, z, h, radius, length, mat, axis='z', n=12):
    shaft(-x, -z, h, radius, length, mat, axis, n)


Z = 5.55
# Honed granite base, recessed reveal and stepped cap. Top is exactly at 1.02.
for h,w,d,t,m,b in [
    (.045,2.9,1.30,.09,'tar',.025),(.101,2.84,1.24,.024,'oxide',.006),
    (.135,2.81,1.21,.046,'graphite',.012),(.201,2.64,1.04,.09,'tar',.018),
    (.53,2.47,.82,.58,'rubber',.014),(.824,2.57,.95,.06,'tar',.014),
    (.874,2.61,.96,.04,'graphite',.01),(.901,2.63,.99,.014,'ochre',.004),
    (.964,2.68,1.08,.112,'tar',.02)]:
    slab(0,Z,h,w,d,t,m,b)
for s in (-1,1):
    for end in (-1,1):
        x,z=s*1.194,Z+end*.398
        slab(x,z,.53,.19,.208,.542,'graphite',.036)
        for h in (.265,.775):
            slab(x,z,h,.211,.223,.069,'slate',.012)
            slab(x,z,h+.009,.215,.229,.012,'oxide')
    for j in range(9):
        x=s*(.405+.079*j)
        for end in (-1,1):
            slab(x,Z+end*.439,.515,.048,.076,.54,'tar',.01)
    for j in range(8):
        slab(s*1.243,Z-.266+.076*j,.521,.059,.04,.51,'graphite',.009)
    # Broad wax catch trays, rolled rims outside the ten candle bases.
    slab(s*.95,Z,1.023,.59,.655,.006,'graphite')
    for e in (-1,1):
        slab(s*.95+e*.289,Z,1.036,.012,.644,.027,'oxide')
        slab(s*.95,Z+e*.319,1.036,.579,.012,.027,'oxide')

# A heavy woven runner, flat beneath the box, folding over the lip into hanging flutes.
path=[(6.045,1.022,0),(5.31,1.022,0),(5.122,1.022,.04),(5.044,1.021,.095),
      (5.012,1.014,.12),(4.99,.997,.19),(4.983,.965,.31),(4.981,.848,.64),
      (4.976,.674,.84),(4.969,.477,1),(4.969,.455,1),(4.968,.435,1)]
width=40
verts=[]
for z,h,q in path:
    for i in range(width+1):
        x=.7*(i/width-.5)
        fold=q*(.022*sin(43*x+.8*q)+.011*cos(66*x-.2))
        verts.append((-x,-z+fold,h+q*(.009*sin(22*x)+.024*x)))
for i in range(width):
    for j in range(len(path)-1):
        k=j*(width+1)+i
        mat='oxide' if i in (1,width-2) or j==9 else 'rubber'
        section((0,0,0),[verts[p] for p in (k,k+width+1,k+width+2,k+1)],[[0,1,2,3]],mat)

# Steel and concrete mullions framing the existing art. Open service channels between ribs.
for s in (-1,1):
    x=4.74*s
    slab(x,6.81,3.22,.69,.37,6.44,'cement',.05)
    slab(x,6.61,3.2,.49,.06,6.29,'tar')
    for dx in (-.211,0,.211):
        pin(x+dx,6.52,3.19,.055,6.27,'steel' if dx else 'oxide')
    for j in range(6):
        h=.32+1.148*j
        slab(x,6.517,h,.62,.221,.086,'graphite',.012)
        for dx in (-.245,.245):
            pin(x+dx,6.399,h,.03,.023,'steel','y',8)
    slab(x,6.58,.284,.805,.62,.568,'slate',.04)
    slab(x,6.56,6.128,.936,.716,.383,'graphite',.03)
    for i in range(4):
        slab(s*5.95,6.927,.861+i*1.497,1.464,.1,1.461,'slate',.025)
    for i in range(5):
        slab(s*5.95,6.852,.114+i*1.497,1.46,.093,.047,'steel')
    for j in range(6):
        h=1.19+.073*j
        slab(s*5.95,6.845,h,1.05,.123,.044,'graphite',.009)

# Recessed centre drain with a radial grate and a serviceable bolted rim.
pin(0,1.45,.003,.299,.006,'graphite','z',32)
pin(0,1.45,.007,.241,.004,'rubber','z',32)
for i in range(16):
    a=i*pi/8
    pin(.268*sin(a),1.45+.268*cos(a),.009,.011,.006,'steel','z',6)
for i in range(-5,6):
    length=2*(.235**2-(i*.041)**2)**.5
    slab(i*.041,1.45,.012,.018,length,.007,'slate')
pin(0,1.45,.016,.061,.005,'graphite')
publish('dais',12000)
print(report)
