"""Shared eight-metre HSR platform girder. Origin on the upper chord."""
from pathlib import Path
import sys
sys.path.insert(0, str(Path(__file__).parent))
from modules import panel, shaft, cable, publish, report, vertices, faces

# Shallow Warren truss with a suspended conduit pair and cast end sockets.
panel(0,0,0,7.98,.276,.056,'graphite',.012)
panel(0,0,-.36,7.88,.21,.052,'slate',.009)
for i in range(16):
    x=(i-7.5)*.481
    panel(x,0,-.18,.59,.078,.064,'steel' if i%2 else 'petrol',roll=.616*(-1 if i%2 else 1))
for s in (-1,1):
    panel(s*3.865,0,-.251,.231,.369,.525,'graphite',.019)
    panel(s*3.85,0,-.538,.325,.413,.08,'steel',.012)
    panel(s*3.55,0,-.398,.74,.14,.12,'petrol',roll=-s*.43)
    for y in (-.19,.19):
        panel(s*3.854,y,-.225,.167,.021,.29,'ochre')
        for z in (-.119,-.324):
            shaft(s*3.854,y*1.085,z,.024,.021,'steel','y',6)
for i in range(5):
    x=(i-2)*1.65
    panel(x,0,-.247,.08,.366,.438,'graphite',.01)
    panel(x,0,-.474,.132,.413,.047,'steel',.008)
    panel(x,0,-.5,.081,.221,.018,'ochre')
for j in (-1,1):
    shaft(0,.144*j,-.416,.038,6.74,'oxide' if j==1 else 'slate','x',10)
    for i in (-1,1):
        shaft(i*3.347,.144*j,-.416,.056,.104,'steel','x',10)
    cable([(-3.355,.144*j,-.416),(-3.518,.144*j,-.416),(-3.674,.144*j,-.36),(-3.73,.144*j,-.234)],.036,'rubber')
    cable([(3.355,.144*j,-.416),(3.518,.144*j,-.416),(3.674,.144*j,-.36),(3.73,.144*j,-.234)],.036,'rubber')
for x in (-2.48,2.48):
    panel(x,0,-.355,.52,.388,.26,'petrol',.028)
    for j in (-1,1):
        panel(x,.193*j,-.35,.442,.026,.183,'slate',.006)
        for i in range(5):
            panel(x+(i-2)*.068,.213*j,-.35,.025,.026,.121,'rubber')
vertices[:]=[(-x,-y,z) for x,y,z in vertices]
publish('express-rib',2650)
print(report)
