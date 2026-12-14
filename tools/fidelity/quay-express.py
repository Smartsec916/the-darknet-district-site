"""A six-place side of a Low Quay shuttle half-car, in metres.
Run Blender --background --factory-startup -P tools/fidelity/quay-express.py
then node tools/fidelity/pack.cjs --express. The origin is on the car axis,
halfway between the open boarding zone and the end of the saloon.
"""
from pathlib import Path
from math import pi
import sys
sys.path.insert(0,str(Path(__file__).parent))
from modules import panel, shaft, cable, section, publish, report, vertices, faces

# Formed trim and cushions. Sweep a closed X/height profile along the train.
# Smaller end rings turn the upholstery under the side seams.
def sweep(profile, mid, length, paint, radius=0):
    n=len(profile)
    cx=sum(x for x,h in profile)/n
    ch=sum(h for x,h in profile)/n
    end=length/2
    rings=[(-end,1),(end,1)]
    if radius:
        rings=[(-end,.85),(-end+radius,1),(end-radius,1),(end,.85)]
    vs=[(cx+(x-cx)*k,mid+d,ch+(h-ch)*k) for d,k in rings for x,h in profile]
    fs=[list(range(n)),list(range(len(vs)-1,len(vs)-n-1,-1))]
    for j in range(len(rings)-1):
        for i in range(n):
            a,b=j*n+i,j*n+(i+1)%n
            fs.append([a,a+n,b+n,b])
    section((0,0,0),vs,fs,paint)

# The rounded seat edge, recessed toe kick and sloping back meet at a
# ventilated service spine. Leave the doorway and central aisle clear.
sweep([(1.08,.49),(1.49,.49),(1.49,.824),(.992,.824),(.992,.728),(1.08,.678)],0,6.88,'graphite')
panel(1.043,0,.702,.054,6.78,.041,'steel',.009)
panel(1.465,0,1.048,.063,6.84,.645,'slate',.012,roll=-.09)
for side in (-1,1):
    panel(1.225,side*3.426,.853,.52,.047,.709,'petrol',.02)
    panel(1.226,side*3.426,1.208,.522,.059,.045,'steel',.015)
    for x in (1.045,1.403):
        shaft(x,side*3.455,.865,.024,.014,'steel','y',8)
for i in range(6):
    t=(i-2.5)*1.092
    # Recessed pan, stitched perimeter band, separate seat and lumbar pad.
    sweep([(.954,.791),(1.449,.77),(1.449,.885),(1.021,.922),(.954,.893)],t,1.074,'rubber',.036)
    sweep([(.955,.819),(1.42,.804),(1.42,.88),(1.34,.916),(1.16,.935),(.99,.945),(.934,.916),(.927,.86)],t,1.053,'petrol',.048)
    sweep([(1.379,.914),(1.472,.908),(1.504,1.438),(1.475,1.48),(1.403,1.46),(1.361,1.245),(1.336,1.06)],t,1.05,'petrol',.045)
    sweep([(1.382,1.261),(1.418,1.285),(1.461,1.475),(1.405,1.474),(1.374,1.426)],t,.943,'slate',.033)
    shaft(.938,t,.898,.009,.958,'moss','y',6)
    for z in (t-.374,t+.374):
        panel(1.37,z,1.194,.019,.012,.263,'graphite',roll=-.16)
    for h in (.561,.604,.647):
        panel(1.076,t,h,.012,.742,.021,'rubber')
    if i%2==0:
        panel(1.064,t+.424,.606,.034,.064,.102,'ochre',.006)

# Slotted overhead parcel shelf, double retaining lip, diagonal load braces.
for x in (.995,1.11,1.231,1.352,1.47):
    panel(x,0,2.76+(x-1)*.15,.081,7.104,.051,'slate',.008)
for h in (2.766,2.868):
    shaft(.961,0,h,.026,7.141,'steel','y')
for t in (-3.497,-1.75,0,1.75,3.497):
    panel(1.213,t,2.747,.573,.047,.055,'graphite',roll=.15)
    panel(1.223,t,2.956,.739,.06,.049,'steel',roll=.523)
    panel(1.49,t,3.016,.076,.146,.343,'graphite',.012)
    panel(.959,t,2.816,.045,.038,.135,'ochre',.006)
    shaft(1.441,t,3.076,.025,.028,'steel','x',8)
# Hanging loops and rounded stanchion shoes at each bay division.
shaft(.854,0,2.649,.021,7.155,'steel','y')
for i in range(6):
    t=(i-2.5)*1.12
    shaft(.854,t,2.649,.037,.086,'ochre','y',8)
    for d in (-1,1):
        panel(.854,t+.041*d,2.522,.021,.031,.234,'rubber',tilt=d*.295)
    shaft(.854,t,2.407,.024,.171,'hazard','y',8)
for t in (-3.46,0,3.46):
    panel(.907,t,2.707,.152,.046,.036,'steel',roll=.6)
    shaft(.854,t,2.65,.034,.045,'graphite','y',8)
# Curved shoulder duct with a recessed intake and inspection latches.
sweep([(.746,3.277),(.774,3.164),(.934,3.019),(1.29,2.963),(1.535,2.961),(1.535,3.347),(.756,3.347)],0,7.25,'graphite')
for j in range(3):
    panel(1.02+j*.081,0,2.992-.012*j,.036,7.12,.026,'rubber',roll=-.145)
for t in (-3.58,-1.8,0,1.8,3.58):
    panel(.845,t,3.099,.239,.041,.029,'steel',roll=-.735)
    panel(1.134,t,2.974,.456,.041,.026,'slate',roll=-.15)

# Convert the game-space lateral and longitudinal axes for glTF.
vertices[:]=[(-x,-y,z) for x,y,z in vertices]
publish('express',5600)
print(report)
