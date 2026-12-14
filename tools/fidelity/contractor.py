"""No. 166. Two independent kits sharing Blender's vertex AO pipeline."""
import sys
from pathlib import Path
from math import pi, sin, cos
sys.path.insert(0, str(Path.cwd() / 'tools' / 'fidelity'))
from modules import panel, shaft, cable, publish, report


def plate(x,z,y,w,d,h,m='graphite',r=0):
    panel(-x,-z,y,w,d,h,m,r)


def rod(x,z,y,r,l,m='steel',axis='z',n=10):
    shaft(-x,-z,y,r,l,m,axis,n)


def loom(points,r=.011,m='rubber'):
    cable([(-x,-z,y) for x,z,y in points],r,m)


def rack(x,z,length,cross,index):
    # The stock room shelves open into the aisle on two different axes.
    def box(u,v,y,w,d,h,m='graphite',r=0):
        if cross:
            plate(x+v,z+u,y,d,w,h,m,r)
        else:
            plate(x+u,z-v,y,w,d,h,m,r)
    for s in [-1,1]:
        a=s*(length/2-.028)
        for t in [-1,1]:
            box(a,t*.186,1,.039,.046,2,'petrol')
            box(a,t*.186,.03,.055,.07,.06,'tar')
        for i in range(12):
            box(a,.211,.18+.153*i,.019,.004,.031,'rubber')
        for y in [.25,.985,1.832]:
            box(a,0,y,.031,.37,.04,'slate')
    for j,y in enumerate([.122,.607,1.092,1.577,1.982]):
        box(0,0,y,length-.071,.403,.029,'slate')
        box(0,.201,y-.009,length-.068,.022,.048,'oxide')
        box(0,-.2,y+.03,length-.067,.018,.081,'graphite')
        box(-length*.33,.215,y-.009,.165,.008,.027,'poly')
        if j==4:
            continue
        slots=4 if index==0 else 3
        span=(length-.084)/slots
        for k in range(slots):
            u=(k-(slots-1)/2)*span
            variant=(index*11+j*5+k)%7
            w=span-.036
            if variant==0:
                continue
            if variant in (1,4):
                # Returns trays with face handles and end stops.
                box(u,-.017,y+.128,w,.333,.227,'petrol' if j%2 else 'moss',.014)
                box(u,-.017,y+.244,w+.013,.351,.027,'slate')
                box(u,.152,y+.142,w*.52,.016,.065,'rubber')
                box(u,.171,y+.154,w*.36,.022,.024,'steel')
            elif variant in (2,5):
                for b in range(2+(j%2)):
                    h=y+.069+b*.116
                    box(u,0,h,w,.371,.108,'graphite')
                    box(u,.188,h,w-.017,.014,.077,'steel')
                    box(u,.197,h,w*.67,.01,.053,'tar')
                    for g in range(5):
                        box(u+(g-2)*.027,.204,h,.011,.006,.041,'rubber')
                    box(u+w*.39,.198,h,.023,.011,.033,'ochre')
            else:
                h=.275+.028*((index+j+k)%4)
                box(u,-.016,y+.015+h/2,w,.34,h,'oxide' if k==2 else 'cement')
                box(u,-.016,y+.017+h,.044,.341,.008,'poly')
                box(u,.155,y+h-.024,.044,.005,.081,'poly')
                box(u-.042,.157,y+.104,.136,.006,.073,'poly')
                box(u-.049,.161,y+.111,.101,.004,.012,'slate')


rack(-1.9,2.675,2,False,0)
rack(-2.675,1.675,1.55,True,1)
rack(-2.675,-1.55,1.3,True,2)
# Slatted pallet and four shock cases. Keep lifting slots clear.
for i in range(3):
    plate(1.13+i*.57,1.9,.069,.153,1.39,.092,'oxide')
for i in range(8):
    plate(1.7,1.302+i*.171,.121,1.394,.145,.038,'cement')
for x in [1.372,2.029]:
    for z in [1.56,2.238]:
        upper=(x<1.5)==(z>2)
        for j in range(2 if upper else 1):
            y=.141+j*.461
            plate(x,z,y+.204,.608,.63,.408,'petrol' if j else 'graphite',.034)
            plate(x,z,y+.428,.614,.636,.049,'slate',.015)
            for s in [-1,1]:
                plate(x+s*.18,z,y+.23,.05,.64,.46,'tar')
                for t in [-1,1]:
                    plate(x+s*.18,z+t*.326,y+.349,.078,.018,.099,'steel')
                    plate(x+s*.18,z+t*.337,y+.361,.044,.009,.058,'graphite')
                plate(x+s*.305,z,y+.212,.018,.23,.097,'rubber')
                plate(x+s*.317,z,y+.227,.018,.194,.036,'slate')
            plate(x,z-.319,y+.17,.195,.012,.11,'poly')
            plate(x,z-.327,y+.191,.168,.005,.022,'oxide')
            for i in range(8):
                plate(x-.07+i*.02,z-.327,y+.153,.005+.004*(i%3),.004,.033,'graphite')
# Bench. Retain the exact screen plane and original software display in Babylon.
for x in [1.065,2.535]:
    for z in [-2.84,-2.36]:
        plate(x,z,.367,.072,.072,.726,'graphite')
        plate(x,z,.024,.082,.082,.048,'rubber')
    plate(x,-2.6,.657,.085,.587,.097,'oxide')
plate(1.8,-2.83,.29,1.475,.095,.238,'slate')
plate(1.8,-2.6,.733,1.6,.60,.054,'graphite',.014)
plate(1.8,-2.303,.739,1.566,.012,.019,'steel')
plate(1.8,-2.66,.773,.236,.16,.025,'graphite',.01)
plate(1.8,-2.835,.914,.059,.048,.274,'steel')
plate(1.8,-2.783,1.12,.563,.036,.355,'rubber',.01)
plate(1.8,-2.823,1.12,.39,.063,.212,'graphite',.018)
plate(1.8,-2.43,.772,.458,.167,.024,'rubber',.008)
for j in range(4):
    for i in range(13):
        plate(1.606+i*.032,-2.486+j*.036,.788,.026,.028,.009,'slate' if i<12 else 'oxide')
for j in range(4):
    plate(2.31,-2.63,.177+j*.145,.306,.442,.131,'slate',.009)
    plate(2.31,-2.399,.198+j*.145,.164,.028,.037,'rubber')
loom([(1.8,-2.845,1.032),(1.953,-2.86,.924),(2.144,-2.835,.855),(2.264,-2.824,.787)])
for x in [1.26,1.365]:
    plate(x,-2.648,.897,.093,.351,.263,'tar',.011)
    for i in range(4):
        plate(x,-2.466,.832+.031*i,.064,.013,.014,'steel')
    plate(x,-2.466,.986,.025,.009,.025,'ochre')
# Folding dolly. A narrow toe plate, kicked handle, axle and two rubber wheels.
plate(2.446,-.70,.052,.301,.407,.036,'oxide',.012)
rod(2.577,-.70,.125,.024,.427,'graphite','y')
for s in [-1,1]:
    rod(2.577,-.70+s*.18,.125,.117,.059,'rubber','y',16)
    rod(2.577,-.70+s*.18,.125,.063,.066,'steel','y',12)
    plate(2.543,-.70+s*.135,.603,.047,.041,1.05,'vermilion')
for y in [.298,.66,.948]:
    plate(2.532,-.70,y,.041,.281,.058,'oxide')
rod(2.543,-.70,1.131,.031,.317,'rubber','y')
# Painted steel storage chest at the marked safe, inside its 55 cm footprint.
plate(2.628,-1.925,.382,.518,.528,.624,'slate',.022)
plate(2.628,-1.925,.067,.495,.49,.133,'tar',.018)
plate(2.625,-1.925,.703,.545,.547,.028,'steel',.008)
plate(2.368,-1.925,.38,.034,.477,.535,'graphite',.012)
plate(2.46,-1.657,.51,.124,.009,.085,'poly')
plate(2.471,-1.65,.526,.087,.003,.016,'tar')
for y in [.204,.543]:
    rod(2.364,-2.143,y,.014,.105,'steel')
for y in [.182,.216,.250,.284]:
    plate(2.66,-1.657,y,.309,.013,.016,'graphite')
rod(2.36,-1.905,.459,.047,.02,'steel','x',14)
plate(2.356,-1.912,.279,.012,.173,.038,'oxide')
publish('contractor',12000)
print(report)

# Separate corridor kit. The two authored lights and the indicator pair
# remain live. X is the width of this narrow bay, depth runs along Z.
plate(-.833,-1.90,1.2,.13,.988,1.195,'graphite',.025)
plate(-.764,-1.90,1.19,.063,.933,1.128,'petrol',.021)
for s in [-1,1]:
    plate(-.736,-1.90+s*.45,1.203,.039,.038,1.109,'steel')
    for i in range(4):
        rod(-.712,-1.9+s*.45,.746+i*.30,.011,.009,'tar','x')
for j in range(3):
    y=.792+j*.269
    plate(-.73,-1.90,y,.024,.82,.226,'rubber',.009)
    for i in range(5):
        z=-2.22+i*.16
        plate(-.713,z,y,.035,.14,.193,'slate' if i%2 else 'cement',.009)
        plate(-.689,z,y+.024,.029,.107,.073,'tar')
        plate(-.67,z,y+.025,.012,.071,.027,'oxide' if i==3 else 'graphite')
        plate(-.694,z,y-.055,.014,.114,.024,'poly')
plate(-.723,-1.90,1.621,.014,.808,.112,'rubber')
for i in range(7):
    plate(-.71,-1.854+i*.047,1.62,.017,.019,.069,'steel')
for z in [-2.2,-1.90,-1.60]:
    rod(-.803,z,1.805,.049,.114,'steel')
    rod(-.803,z,.417,.025,.435,'tar')
    for y in [.288,.562]:
        rod(-.803,z,y,.037,.047,'oxide')
# Paired valve wheels with hubs, spokes, flange bolts and return runs.
plate(.798,-2.10,.691,.196,.976,1.376,'graphite',.024)
for i,z in enumerate([-2.35,-1.85]):
    rod(.643,z,.802,.081,1.592,'oxide')
    for y in [.173,.782,1.34]:
        rod(.643,z,y,.118,.065,'steel')
        rod(.643,z,y,.121,.016,'rubber')
    rod(.537,z,1.10,.093,.297,'slate','x',16)
    rod(.47,z,1.10,.128,.057,'oxide','x',16)
    rod(.374,z,1.10,.046,.166,'steel','x')
    for j in range(8):
        a=j*pi/4
        rod(.435,z+.097*cos(a),1.1+.097*sin(a),.012,.019,'steel','x',6)
    loom([(.33,z+.139*sin(j*pi/14),1.1+.139*cos(j*pi/14)) for j in range(29)],.018,'vermilion')
    for j in range(5):
        a=j*2*pi/5+.23*i
        loom([(.33,z,1.1),(.33,z+.135*sin(a),1.1+.135*cos(a))],.011,'oxide')
    rod(.314,z,1.1,.026,.043,'ochre','x',6)
    rod(.643,z,1.632,.056,.109,'graphite')
    loom([(.643,z,1.617),(.65,z,1.734),(.69,z,1.778),(.798,z,1.825),(.802,z,2.425)],.046,'slate')
for j in range(9):
    z=-2.8+.7*j
    for s in [-1,1]:
        plate(.871*s,z,2.19,.034,.083,.416,'oxide')
        plate(.75*s,z,2.044,.283,.092,.051,'steel')
        plate(.82*s,z,.075,.133,.081,.15,'graphite')
publish('service-bay',9700)
print(report)
