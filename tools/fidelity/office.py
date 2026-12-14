"""Veyra office floor. Blender -b -P tools/fidelity/office.py"""
from pathlib import Path
import sys
sys.path.insert(0, str(Path.cwd() / 'tools' / 'fidelity'))
from modules import panel, shaft, section, cable, publish, report


# One static mesh per office module. Output uses the local metres of the
# office-floor plan. The display, switch and papers belong to the game.
def fit(x, z, y, w, d, h, mat, bevel=0, lean=0):
    panel(-x, -z, y, w, d, h, mat, bevel, tilt=lean)


def slab(x, z, height, w, d, thickness, bevel, finish):
    # Mitred corners. Three cross sections cut a shallow chamfer on the top.
    a, b, r = w/2, d/2, bevel
    rim = [(-a+r, -b), (a-r, -b), (a, -b+r), (a, b-r),
           (a-r, b), (-a+r, b), (-a, b-r), (-a, -b+r)]
    vs = [(u*s, v*s, y) for y, s in
          [(0, 1), (thickness-.006, 1), (thickness, .986)] for u, v in rim]
    faces = [list(range(7, -1, -1)), list(range(16, 24))]
    for i in range(16):
        j = i+1 if i%8 != 7 else i-7
        faces.append([i, j, j+8, i+8])
    section((-x, -z, height), vs, faces, finish)


# The manager's desk is 1.4 by .75 metres. Twin cantilever legs, a privacy
# panel with inset fins, under-slung drawers, and a clamped computer arm.
for x in [3.901, 5.099]:
    fit(x,3.36,.023,.082,.68,.046,'graphite',.012)
    fit(x,3.165,.363,.068,.157,.674,'slate',.011,.124)
    fit(x,3.37,.671,.083,.623,.074,'graphite',.014)
fit(4.5,3.12,.448,1.162,.045,.412,'rubber',.009)
for i in range(15):
    fit(3.978+.0745*i,3.092,.447,.066,.022,.388,'petrol',.004)
for y in [.256,.637]:
    fit(4.5,3.076,y,1.134,.012,.009,'steel')
fit(4.93,3.45,.552,.306,.481,.292,'graphite',.011)
for y in [.482,.622]:
    fit(4.93,3.697,y,.29,.022,.128,'tar',.006)
    fit(4.93,3.712,y+.02,.157,.019,.012,'steel',.003)
slab(4.5,3.375,.696,1.362,.706,.027,.064,'rubber')
slab(4.5,3.375,.723,1.398,.748,.037,.078,'oxide')
slab(4.5,3.375,.76,1.045,.487,.009,.029,'petrol')
fit(4.5,3.553,1.12,.608,.036,.363,'graphite',.009)
fit(4.5,3.533,1.12,.589,.004,.347,'rubber')
fit(4.5,3.599,1.12,.376,.057,.188,'tar',.02)
fit(4.5,3.645,.942,.077,.044,.353,'slate',.008,.08)
fit(4.5,3.637,.77,.266,.164,.02,'steel',.008)
for i in range(9):
    fit(4.345+.038*i,3.629,1.18,.022,.004,.042,'rubber')
cable([(-4.4,-3.614,1.074),(-4.407,-3.664,.991),(-4.472,-3.663,.915),
       (-4.47,-3.646,.861),(-4.462,-3.643,.778)],.006,'rubber')
fit(4.49,3.256,.781,.441,.152,.024,'graphite',.006)
for i in range(4):
    for j in range(13):
        fit(4.301+.031*j+.007*(i%2),3.21+.031*i,.798,.026,.025,.012,
            'steel' if j == 0 else 'slate')
fit(4.827,3.251,.779,.153,.165,.019,'glass',.007)
# Meeting table with split stone top, recessed power and data channel,
# centred spine and two splayed trestles.
for x in [3.992,4.808]:
    fit(x,-3.1,.029,.148,.727,.058,'slate',.012)
    for s in [-1,1]:
        fit(x,-3.1+.169*s,.364,.109,.212,.665,'petrol',.014,-s*.209)
    fit(x,-3.1,.678,.144,.814,.042,'graphite',.009)
fit(4.4,-3.1,.601,1.206,.134,.135,'graphite',.012)
slab(4.4,-3.1,.693,1.547,.952,.031,.129,'rubber')
for s in [-1,1]:
    slab(4.4,-3.1+.268*s,.724,1.596,.46,.035,.073,'slate')
    for x in [4.016,4.785]:
        slab(x,-3.1+.265*s,.759,.435,.296,.009,.027,'tar')
fit(4.4,-3.1,.733,1.42,.068,.02,'rubber')
for x in [3.947,4.4,4.853]:
    fit(x,-3.1,.746,.247,.057,.014,'graphite',.004)
    for k in [-1,1]:
        fit(x+k*.065,-3.1,.754,.04,.021,.004,'steel')
        fit(x+k*.065,-3.1,.757,.032,.012,.004,'rubber')
# Department copier. Recess the output bay and offset the scan head.
fit(.75,-1.575,.052,.806,.56,.104,'rubber',.019)
fit(.75,-1.592,.341,.879,.59,.481,'cement',.022)
for y in [.198,.348,.498]:
    fit(.75,-1.285,y,.822,.022,.138,'poly',.008)
    fit(.729,-1.273,y+.009,.306,.014,.041,'graphite',.005)
    fit(.729,-1.262,y+.027,.268,.024,.012,'slate',.003)
fit(.75,-1.797,.683,.86,.169,.208,'graphite',.011)
fit(1.023,-1.508,.685,.303,.482,.213,'poly',.009)
fit(.357,-1.512,.684,.079,.494,.214,'cement',.009)
fit(.604,-1.362,.587,.435,.46,.021,'rubber',.006)
fit(.75,-1.6,.827,.896,.579,.091,'poly',.016)
fit(.75,-1.615,.888,.838,.551,.044,'rubber',.008)
fit(.75,-1.615,.938,.851,.543,.063,'poly',.018)
fit(.633,-1.655,1.003,.52,.381,.068,'slate',.014)
fit(.684,-1.616,1.041,.327,.221,.012,'poly',.003)
fit(.825,-1.301,.99,.328,.098,.121,'graphite',.01)
for i in range(9):
    fit(1.19,-1.664,.321+.019*i,.009,.298,.009,'graphite')

publish('office', 6600)
print(report)
