"""Pad 01. Walkway with stringers, tread trays, hinged feet, guard rails and anti-slip inserts.
Coordinates in the Kestrel's ship frame. The gameplay boarding position is unchanged.
"""
from pathlib import Path
import sys
from math import hypot, atan2
sys.path.insert(0,str(Path.cwd()/'tools'/'fidelity'))
from modules import panel, shaft, section, publish, report

foot=(.12-1.9)/2.2
top=-.12
run=1.28
dx=run/6
rise=top-foot
slope=-atan2(rise,run)
h=.5*(top+foot)
length=hypot(rise,run)
z=-1.05
for sign in [-1,1]:
    d=z+sign*.25
    panel(1.26,d,h+.029,length-.075,.04,.074,'graphite',.007,roll=slope)
    panel(1.26,d+.022*sign,h+.026,length-.083,.008,.024,'slate',.001,roll=slope)
    panel(1.26,d,h+.324,length+.035,.034,.034,'steel',.011,roll=slope)
    panel(1.26,d,h+.159,length,.016,.021,'graphite',.004,roll=slope)
    for f in [0, .5, 1]:
        x=.62+f*run
        b=top-f*rise+(.036 if f==1 else 0)
        panel(x,d,b+.167,.029,.029,.337,'slate',.008)
        shaft(x,d,b,.034,.066,'steel','y',10)
        shaft(x,d,b,.016,.078,'tar','y',6)
        panel(x,d,b+.302,.036,.038,.044,'ochre',.005)
    panel(1.852,d,foot+.017,.227,.099,.031,'rubber',.009)
    panel(1.855,d,foot+.042,.157,.064,.032,'steel',.005)
    # Diagonal braces under the stairs join a low spreading base.
    panel(1.34,d,foot+.038,1.087,.041,.055,'graphite',.006)
    panel(.832,d,foot+.286,.053,.053,.561,'slate',.008)
    panel(.832,d,foot+.031,.174,.083,.054,'rubber',.006)
    panel(1.144,d,foot+.168,.698,.027,.028,'steel',.004,roll=.386)
    for f in [.15,.33,.68,.86]:
        panel(.62+f*run,d,top-f*rise+.325,.137,.039,.039,'rubber',.008,roll=slope)
for i in range(6):
    x=.62+dx*(i+.5)
    y=top-rise*i/6
    panel(x,z,y-.031,dx+.01,.484,.058,'graphite',.007)
    panel(x,z,y-.007,dx+.016,.491,.015,'slate',.003)
    panel(x+.096,z,y+.003,.023,.474,.008,'ochre',.001)
    for j in range(6):
        panel(x-.087+.028*j,z,y+.002,.015,.414,.008,'rubber')
    for s in [-1,1]:
        shaft(x,z+.222*s,y,.008,.01,'steel',n=6)
# Threshold, flush with the boarding side of the hull
panel(.49,z,top-.027,.291,.519,.053,'graphite',.008)
for j in range(5):
    panel(.437+j*.039,z,top,.024,.483,.006,'slate')
# Low-profile inspection plates stop below the existing apron stripes.
# Ship transform at Pad 01 is (22,1.9,-96), scale 2.2, facing back down the lane.
def plate(x,y,w,d,paint,h=.127,roll=0):
    panel((x-22)/2.2,y/2.2,(h-1.902)/2.2,w/2.2,d/2.2,.004/2.2,paint,roll=roll)


for row in range(8):
    y=-7+row*2
    for col in range(8):
        x=16.3+col*2.2
        plate(x,y,2.178,1.978,['tar','graphite','graphite','slate','tar','graphite','tar'][(col*7+row*5+col*row)%7])
        plate(x-.97,y-.72,.061,.32,'rubber',.133)
        plate(x+.97,y+.72,.061,.32,'rubber',.133)
        if col in (1,5) and row in (1,6):
            plate(x,y,1.41,1.18,'rubber',.132)
            for k in range(12):
                plate(x-.6+.109*k,y,.058,1.08,'steel',.138)
        if row in (2,5) and col in (2,4):
            plate(x,y,.98,.59,'slate',.131)
            plate(x,y,.82,.42,'graphite',.136)
            plate(x-.31,y,.052,.24,'ochre',.141)
for side in [-1,1]:
    x=22+side*4.91
    for k in range(14):
        y=-6.5+k
        plate(x,y,.204,.975,'rubber',.132)
        plate(x,y,.092,.586,'ochre' if k%3 else 'poly',.139)
publish('boarding-truss',8000)
print(report)
