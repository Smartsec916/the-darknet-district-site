"""Low Quay freight, metres about the centre of the through aisle.
The front of the pedestrian entrance is Blender -X. Wheel guides and gaskets
sit outside the existing door openings. No collision or light comes from the kit.
"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path.cwd() / 'tools' / 'fidelity'))
from modules import panel, shaft, cable, publish, report

# Recessed workers' entrance and truck roll-up with a split drive drum.
for direction, gap, h in ((-1, 1.12, 2.84), (1, 2.65, 4.5)):
    x = direction*9.5
    for side in (-1, 1):
        y = side*(gap+.16)
        panel(x,y,h/2,.38,.29,h,'graphite',.026)
        panel(x-direction*.19,y,h/2,.048,.23,h,'slate',.01)
        panel(x-direction*.22,y,h/2,.035,.105,h-.11,'rubber',.008)
        panel(x-direction*.24,y,.53,.12,.25,1.05,'ochre',.023)
        for i in range(3):
            panel(x-direction*.307,y,.24+i*.26,.022,.23,.095,'rubber')
        for z in (1.36,h-.21):
            panel(x-direction*.275,y,z,.16,.25,.19,'graphite',.02)
            shaft(x-direction*.38,y,z,.064,.082,'steel','x',8)
        panel(direction*10.09,y,h/2,.15,.22,h,'slate',.014)
        panel(direction*10.18,y,.55,.09,.245,1.1,'ochre',.014)
        for k in range(3):
            panel(direction*10.23,y,.3+k*.26,.026,.24,.11,'graphite')
    panel(x,0,h+.21,.48,2*gap+.82,.39,'graphite',.055)
    shaft(x-direction*.22,0,h+.21,.16,2*gap+.58,'steel','y',16)
    for i in range(-3,4):
        shaft(x-direction*.22,gap*i/3,h+.21,.184,.091,'rubber','y',12)
    panel(x-direction*.28,gap+.63,h+.19,.62,.49,.56,'petrol',.045)
    for i in range(6):
        panel(x-direction*.596,gap+.63,h+i*.068,.024,.34,.027,'steel')
    for i in range(4):
        panel(x,0,h+.46+i*.17,.12,2*gap+.08,.154,'slate',.019)
    cable([(x-direction*.54,gap+.56,h+.4),(x-direction*.52,gap+.84,h+.62),
           (x-direction*.2,gap+1,h+.65),(x,gap+1.16,h+.51),(x,gap+1.16,1.8)],.038,'rubber')
    # Double threshold plates and recessed serrations.
    panel(direction*9.76,0,.024,.96,2*gap,.024,'graphite')
    for i in range(6):
        panel(direction*(9.4+i*.14),0,.039,.032,2*gap-.02,.009,'steel')

# Ceiling crane runway with lateral ties, hoist, drive sheave and paired cable trunks.
for side in (-1,1):
    y=side*1.92
    for z in (6.85,7.34):
        panel(0,y,z,19.2,.43,.09,'slate')
    panel(0,y,7.09,19.2,.115,.49,'graphite')
    for k in range(-4,5):
        panel(k*2,y,7.09,.067,.38,.41,'steel')
    for h in (6.55,6.27):
        shaft(0,y+side*.36,h,.094,19.2,'petrol','x',10)
        for x in (-8,-4,0,4,8):
            shaft(x,y+side*.36,h,.113,.084,'steel','x',10)
for x in (-8,-4,0,4,8):
    panel(x,0,7.25,.25,4.5,.31,'graphite',.02)
    for y in (-1.48,1.48):
        panel(x,y,7.9,.14,.14,1.34,'steel')
        panel(x,y,6.96,.56,.41,.28,'ochre',.024)
panel(3.4,0,6.44,.73,4.31,.36,'ochre',.064)
for y in (-1.89,1.89):
    panel(3.4,y,6.72,1.16,.61,.35,'graphite',.041)
    for x in (3.11,3.69):
        shaft(x,y,6.75,.198,.68,'rubber','y')
        shaft(x,y,6.75,.094,.72,'steel','y')
panel(3.4,0,6.04,1.24,1.35,.47,'petrol',.05)
shaft(3.4,0,5.78,.26,1.26,'graphite','y',16)
for i in range(-5,6):
    shaft(3.4,i*.101,5.78,.287,.047,'steel','y',12)
# Floor safety lines mark the original aisle, with gaps for drainage.
for y in (-1.65,1.65):
    for i in range(20):
        panel(i*.9-8.55,y,.019,.78,.084,.009,'hazard')
    panel(0,y+.105,.018,18,.034,.008,'poly')
publish('dispatch',12000)
print(report)
