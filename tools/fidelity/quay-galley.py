"""Shared Low Quay club galley. Dimensions follow KITCHEN in low-quay-club.js."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path.cwd()/'tools'/'fidelity'))
import modules as geo
from modules import panel, shaft, cable, publish, report

# Use template X and street Z directly. Transform once before export.
# The edges of the worktops match the collision boxes in both mirrored rooms.
def line(a,b,lo,hi,count,front=-1,sink=False):
    w,d,x,z=b-a,hi-lo,(a+b)/2,(lo+hi)/2
    f=z+front*(d/2-.055)
    if sink:
        # The rolled top and plinth return around a real 19 cm basin.
        for l,r in ((a,34.09),(34.71,b)):
            panel((l+r)/2,z,.49,r-l-.025,d-.154,.736,'rubber',.022)
            panel((l+r)/2,z,.888,r-l,d,.063,'steel',.012)
        for ze in (lo+.055,hi-.055):
            panel(34.4,ze,.888,.62,.11,.063,'steel',.01)
        for xe in (34.095,34.705):
            panel(xe,z,.82,.013,.434,.195,'slate')
        for ze in (z-.21,z+.21):
            panel(34.4,ze,.82,.615,.014,.195,'slate')
        panel(34.4,z,.726,.619,.43,.019,'slate')
        shaft(34.4,z,.741,.065,.012,'graphite')
        shaft(34.4,z,.748,.043,.008,'steel')
    else:
        panel(x,z,.49,w-.12,d-.154,.736,'rubber',.03)
        panel(x,z,.859,w-.012,d-.017,.046,'graphite',.012)
        panel(x,z,.899,w,d,.041,'steel',.012)
    for i in range(count):
        mid=a+.06+(w-.12)*(i+.5)/count
        span=(w-.12)/count
        for s in (-1,1):
            shaft(mid,z+s*(d/2-.13),.096,.047,.143,'graphite',n=8)
        if span<.65:
            for j in range(4):
                panel(mid,f,.222+j*.17,span-.013,.039,.158,'slate')
                panel(mid,f+front*.024,.268+j*.17,span*.57,.022,.021,'steel')
        else:
            panel(mid,f,.495,span-.019,.043,.668,'slate',.014)
            panel(mid,f+front*.023,.47,span-.082,.012,.515,'graphite')
            panel(mid,f+front*.038,.757,span*.56,.034,.03,'steel',.007)
            for j in range(4):
                panel(mid,f+front*.033,.26+j*.058,span*.69,.023,.019,'rubber',tilt=.3)

line(33.3,38.9,382.75,383.4,7,sink=True)
line(35.3,37.1,379.9,380.9,3)
line(35.8,37.8,378.2,378.6,3,1)
# Hob and ovens, front facing -X, with a rolled perimeter and covered stockpots.
panel(38.55,380.4,.474,.573,2.49,.792,'graphite',.017)
panel(38.55,380.4,.891,.7,2.6,.056,'steel',.015)
for z in (379.7,380.4,381.1):
    panel(38.245,z,.451,.092,.652,.496,'slate',.021)
    panel(38.19,z,.439,.022,.54,.335,'glass',.009)
    panel(38.18,z,.655,.041,.52,.035,'steel',.009)
    for j in (-1,0,1):
        shaft(38.23,z+j*.177,.786,.056,.102,'steel','x')
        shaft(38.168,z+j*.177,.786,.039,.049,'rubber','x')
        panel(38.14,z+j*.177,.801,.007,.008,.022,'poly')
    shaft(38.55,z,.932,.19,.019,'rubber',n=20)
    shaft(38.55,z,1.031,.146,.171,'slate',n=20)
    shaft(38.55,z,1.123,.153,.018,'steel',n=20)
    shaft(38.55,z,1.15,.049,.039,'graphite')
    for s in (-1,1):
        panel(38.55,z+s*.171,1.078,.079,.084,.032,'rubber',.007)

# Two sloped filter banks over the range. Leave the overhead track clear at Z=382.1.
panel(38.45,380.4,2.268,1.0,2.8,.127,'graphite',.036)
panel(38.652,380.4,2.581,.492,2.798,.547,'steel',.012)
panel(38.176,380.4,2.576,.61,2.786,.092,'slate',.013,roll=.94)
panel(38.703,380.4,3.195,.368,1.42,.713,'graphite',.027)
for z in (379.69,381.11):
    panel(38.132,z,2.588,.48,1.287,.055,'rubber',roll=.94)
    for k in range(-6,7):
        panel(38.104,z+k*.092,2.597,.49,.034,.045,'steel',roll=.94)
for y in (2.91,3.24,3.48):
    panel(38.703,380.4,y,.39,1.44,.036,'steel')

# Split cold store with insulated door seals, hinges and compressor grille.
panel(33.606,380.65,1.211,.602,2.471,2.356,'graphite',.028)
for z in (380.03,381.27):
    panel(33.923,z,1.091,.145,1.183,1.931,'slate',.033)
    panel(33.997,z,1.216,.018,1.025,1.32,'steel',.006)
    panel(34.013,z,1.253,.018,.916,1.15,'glass',.007)
    panel(34.024,z,1.243,.016,.807,1.037,'petrol',.006)
    side=1 if z<380.65 else -1
    for y in (.34,1.02,1.86):
        panel(34.004,z-side*.538,y,.05,.102,.114,'steel',.012)
    for y in (.766,1.493):
        panel(34.026,z+side*.512,y,.108,.047,.044,'graphite',.008)
    shaft(34.071,z+side*.512,1.126,.024,.762,'steel')
    for i in range(7):
        panel(34.009,z,.207+i*.036,.023,.82,.018,'graphite',roll=.34)
    for i in range(14):
        panel(33.926,z-.481+i*.074,2.226,.062,.037,.197,'steel',tilt=.2)

# Existing gantry, three moving robots and lights remain independent.
for x,z in ((37.7,383.05),(37,380.4),(37.4,378.4)):
    shaft(x,z,.93,.192,.028,'rubber',n=16)
    shaft(x,z,.95,.165,.018,'oxide',n=16)
for x in (33.76,35.59,37.16,38.61):
    panel(x,383.353,2.216,.043,.062,1.385,'graphite')
    for h in (1.669,2.169,2.669):
        panel(x,383.225,h,.059,.327,.031,'steel')
# Drainer and swan-neck faucet. Keep basin away from the robot's elbow.
# Removable board and five shallow ingredient pans on the island.
panel(35.69,380.405,.938,.55,.65,.038,'poly',.012)
for i in range(5):
    z=380.067+i*.165
    panel(36.286,z,.948,.423,.156,.053,'steel')
    panel(36.286,z,.977,.382,.126,.01,'rubber')
    panel(36.286,z,.988,.364,.11,.017,('moss','ochre','slate','vermilion','poly')[i])
for i in range(7):
    panel(34.86+i*.055,383.08,.926,.024,.396,.015,'slate')
cable([(34.09,383.25,.922),(34.09,383.25,1.237),(34.144,383.22,1.331),
       (34.21,383.154,1.356),(34.35,383.084,1.329),(34.39,383.07,1.218)],.024,'steel')

# The drink rail is inside the existing hatch, above the counter.
for j in range(5):
    x=36.162+.174*j
    shaft(x,378.297,1.099,.055,.148,'petrol' if j%2 else 'oxide')
    shaft(x,378.297,1.18,.057,.017,'steel')
    shaft(x,378.297,1.227,.024,.083,'glass')
    shaft(x,378.297,1.275,.029,.02,'poly')
    shaft(x,378.297,1.103,.056,.054,'poly')
# Mirrored frames also receive the glTF loader's handedness conversion.
geo.vertices[:]=[(36.1-x,380.8-z,h) for x,z,h in geo.vertices]
publish('galley',10000)
print(report)
