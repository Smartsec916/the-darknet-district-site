"""Private meeting room. Sound baffles, brushed metal kick plates, server surrounds and raised floor."""
from pathlib import Path
import sys
sys.path.insert(0, str(Path.cwd() / 'tools' / 'fidelity'))
from modules import panel, publish, report


def block(x,z,h,w,d,t,m,r=0):
    panel(-x,-z,h,w,d,t,m,r)


# Floating 1 m service tiles, seams reveal the existing dark underfloor.
for i in range(12):
    for j in range(13):
        x=3.55+.978*i
        z=56.66+.972*j
        block(x,z,.025,.973,.967,.014,'tar' if i<3 or i>8 or j<4 or j>8 else 'graphite')
for s in [-1,1]:
    for i in range(11):
        x=3.68+1.004*i
        z=62.5+6.287*s
        block(x,z,2,.994,.11,3.91,'tar',.017)
        for h in [.212,3.7]:
            block(x,z-s*.067,h,.993,.043,.312,'graphite')
        block(x,z-s*.079,.425,.998,.049,.037,'steel')
        # Deep vertical fins on the panels between the two server stacks.
        if 6.6<x<11.6:
            for j in range(7):
                block(x-.425+.141*j,z-s*.117,1.937,.068,.141,2.796,'slate' if j%3==0 else 'graphite')
        if i in (1,2,8,9):
            for e in (-1,1):
                block(x+.47*e,62.5+s*5.91,1.243,.052,.949,2.43,'slate')
            block(x,62.5+s*5.93,2.455,.998,.877,.096,'graphite')
        if i in (3,7):
            block(x,62.5+s*5.965,3.41,1.1,.683,.166,'graphite',.03)
            for k in range(8):
                block(x-.472+k*.135,62.5+s*5.965,3.319,.023,.6,.038,'steel')
    for j in range(3):
        z=62.5+s*(3.28+1.14*j)
        block(14.795,z,2,.09,1.124,3.91,'slate',.012)
        for k in range(8):
            block(14.689,z+.14*k-.471,2,.125,.048,3.787,'graphite')
    for x in [3.52,14.22]:
        block(x,62.5+s*5.803,3.827,.349,.815,.348,'graphite')
    block(9,62.5+s*4.44,3.91,11.383,.19,.242,'tar')
    block(9,62.5+s*4.44,3.797,11.393,.193,.027,'slate')
publish('brief-liner',8500)
print(report)
