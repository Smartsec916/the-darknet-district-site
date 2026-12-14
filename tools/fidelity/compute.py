"""Corporate data centre, 18 chassis. Keep the animated faces and row signs in Babylon."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path.cwd() / 'tools' / 'fidelity'))
from modules import panel, shaft, cable, publish, report


def plate(x,z,y,w,d,h,m='graphite',r=0):
    panel(-x,-z,y,w,d,h,m,r)


def rod(x,z,y,r,l,m='steel',axis='z',n=8):
    shaft(-x,-z,y,r,l,m,axis,n)


def loom(points,r=.011,m='rubber'):
    cable([(-x,-z,y) for x,z,y in points],r,m)


def cabinet(x,z,s,index):
    # Frame stop at the dynamic face, open centre reveals original display & indicators.
    plate(x,z,.059,1.074,.575,.118,'rubber',.018)
    plate(x,z,1.055,1.097,.583,1.99,'tar',.016)
    plate(x,z,2.064,1.093,.588,.045,'slate',.014)
    for side in [-1,1]:
        for end in [-1,1]:
            plate(x+end*.543,z+side*.284,1.047,.062,.029,2.024,'slate')
            plate(x+end*.574,z+side*.291,1.047,.006,.009,2.009,'steel')
        for h in [.174,1.87]:
            plate(x+s*.579,z+side*.284,h,.019,.027,.088,'steel')
    for h in [.047,2.046]:
        plate(x+s*.555,z,h,.064,.539,.037,'graphite')
    # Folding handle on one side and wireway on the reverse
    for h in [.92,1.139]:
        plate(x+s*.596,z-.265,h,.086,.031,.031,'steel')
    rod(x+s*.63,z-.265,1.03,.014,.226,'rubber')
    for h in [.13,.62,1.1,1.58]:
        plate(x-s*.572,z+.253,h,.072,.043,.045,'graphite')
    loom([(x-s*.58,z+.24,.14),(x-s*.63,z+.19,.41),
          (x-s*.59,z+.24,.65),(x-s*.58,z+.24,1.6),
          (x-s*.59,z+.237,2.137),(x-s*.492,z+.211,2.246),
          (x-s*.109,z+.15,2.41)],.018,['rubber','petrol','oxide'][index%3])


for i,(x,sign) in enumerate([(-2.55,1),(.55,-1),(2.65,-1)]):
    for j in range(6):
        cabinet(x,.1+.6*j,sign,i+j)
    for z,k in [(-.2,-1),(3.4,1)]:
        # Recessed removable end panels. The row letter stays flush at 1.8 m.
        plate(x,z,1.048,1.094,.028,2.096,'slate')
        plate(x,z+k*.019,1,.972,.018,1.388,'graphite')
        for s in [-1,1]:
            plate(x+s*.521,z+k*.035,1.05,.04,.079,2.064,'steel')
            plate(x+s*.465,z+k*.034,1.812,.013,.014,.312,['ochre','ice','poly'][i])
            for h in [.18,1.12,1.97]:
                plate(x+s*.504,z+k*.069,h,.072,.058,.11,'tar')
        for j in range(6):
            plate(x,z+k*.043,.432+j*.056,.772,.048,.025,'tar')
        plate(x,z+k*.026,.191,.973,.024,.09,['ochre','petrol','cement'][i])
        for j in range(4):
            plate(x-.334+j*.18,z+k*.039,1.497,.156,.005,.081,'slate')
        plate(x+.334,z+k*.041,1.476,.132,.009,.143,'poly')

for x in [-3.5,-2.7]:
    plate(x,-3.505,.075,.754,.743,.15,'rubber')
    plate(x,-3.526,1.006,.776,.74,1.77,'cement',.035)
    for s in [-1,1]:
        plate(x+s*.354,-3.136,1.036,.044,.074,1.692,'steel')
    plate(x,-3.132,.845,.647,.068,1.348,'rubber')
    for j in range(18):
        panel(-x,3.102,.226+.072*j,.631,.078,.025,'slate',tilt=.46)
    plate(x,-3.129,1.68,.518,.062,.204,'graphite')
    for s in [-1,1]:
        rod(x+s*.205,-3.09,1.668,.023,.031,'steel','y')
    plate(x,-3.595,2.434,.612,.488,1.131,'slate',.05)
    for h in [1.9,2.42,2.958]:
        plate(x,-3.595,h,.673,.559,.069,'steel',.046)
    for i in range(2):
        u=x+.06+.071*i
        loom([(u,-3.211,1.879),(u,-3.211,2.107),(u,-3.247,2.18),
              (u,-3.368,2.188)],.025,'oxide')
# Workstation top and stand. Babylon supplies the running displays and chair.
plate(2.1,-3.6,.741,1.8,.599,.038,'slate',.031)
plate(2.1,-3.59,.704,1.72,.534,.032,'tar')
plate(2.1,-3.328,.719,1.63,.038,.028,'steel')
plate(2.1,-3.861,.345,1.625,.05,.481,'graphite')
for s in [-1,1]:
    x=2.1+.788*s
    plate(x,-3.599,.036,.108,.534,.072,'tar',.023)
    plate(x,-3.71,.38,.09,.138,.625,'slate',.018)
    plate(x,-3.577,.651,.1,.471,.076,'steel',.017)
    plate(x,-3.633,.351,.058,.022,.4,'graphite')
    x=2.1+.35*s
    plate(x,-3.742,.773,.273,.208,.023,'graphite',.035)
    rod(x,-3.799,.931,.034,.302,'steel')
    rod(x,-3.799,.881,.043,.19,'tar')
    plate(x,-3.746,1.12,.613,.029,.361,'rubber',.008)
    plate(x,-3.727,.948,.602,.012,.017,'slate')
    plate(x,-3.719,.949,.037,.005,.008,'poly')
    loom([(x+.102,-3.773,1.039),(x+.088,-3.846,.863),(x,-3.873,.842),(x-.107,-3.865,.847),(x-.186,-3.847,.748)])
plate(2.1,-3.489,.771,.466,.161,.022,'graphite',.011)
for j in range(5):
    for i in range(16):
        if j==0 and 4<=i<12:
            if i==4:
                plate(2.1,-3.431,.787,.201,.022,.012,'slate')
            continue
        plate(1.905+.026*i,-3.431-.028*j,.788,.023,.022,.014,
              'ochre' if i==15 and j==1 else ('slate' if i%4 else 'tar'))
plate(2.469,-3.505,.764,.212,.24,.007,'tar',.021)
plate(2.469,-3.512,.782,.069,.108,.03,'graphite',.018)
plate(2.469,-3.531,.798,.01,.026,.009,'steel')
publish('compute',18000)
print(report)
