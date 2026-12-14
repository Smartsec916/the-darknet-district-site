"""Fabricated fight-pit interior. Run from the repository root with Blender."""
import sys
from math import sin, cos, pi, atan2
from pathlib import Path
sys.path.insert(0, str(Path.cwd() / 'tools' / 'fidelity'))
from modules import panel, shaft, cable, section, publish, report


# Use the authored floor coordinates in metres. The glTF root flips X in Babylon.
def plate(x, z, y, w, d, h, paint, edge=0, lean=0, roll=0):
    panel(-x, -z, y, w, d, h, paint, edge, tilt=lean, roll=roll)


def pipe(x, z, y, r, length, paint, axis='z', n=8):
    shaft(-x, -z, y, r, length, paint, axis, n)


def line(points, r=.011, paint='rubber'):
    cable([(-x, -z, y) for x, z, y in points], r, paint)


# Ground supports, replaceable toe boards and sleeves. The south gate stays open.
rails = [(1.9, -1.9, 1.9, 'x'), (-1.9, -1.9, -.6, 'x'),
         (-1.9, .6, 1.9, 'x'), (-1.9, -1.9, 1.9, 'y'), (1.9, -1.9, 1.9, 'y')]
for wall, start, end, axis in rails:
    mid, length = (start+end)/2, end-start
    x, z = (mid, wall) if axis == 'x' else (wall, mid)
    for y, radius, finish in [(.224, .027, 'oxide'), (2.09, .035, 'steel')]:
        pipe(x, z, y, radius, length, finish, axis)
    w, d = (length, .064) if axis == 'x' else (.064, length)
    plate(x, z, .127, w, d, .088, 'graphite')
    for a in range(round(length/.24)):
        t = start+.13+a*.24
        cx, cz = (t, wall) if axis == 'x' else (wall, t)
        pipe(cx, cz, 2.09, .04, .029, 'rubber' if a % 3 else 'oxide', axis, 6)

for i, (x, z) in enumerate([(x,z) for x in (-1.9,0,1.9) for z in (-1.9,0,1.9)
                            if (x or z) and (x or z>0)]+[(-.678,-1.9),(.678,-1.9)]):
    plate(x, z, .164, .148, .148, .032, 'steel', .008)
    pipe(x, z, 1.15, .036, 2, 'steel', n=10)
    for y in [.235, .51, 1.68, 2.095]:
        pipe(x, z, y, .046, .079, 'oxide' if i % 2 else 'graphite')
        pipe(x, z-.046, y, .011, .028, 'steel', 'y', 6)
    pipe(x, z, 2.15, .042, .028, 'rubber')
    if abs(x)==abs(z):
        # Padded stitched corner bolsters, ratchet webbing and rolled piping.
        cx, cz = x*.956, z*.956
        plate(cx, cz, 1.1, .16, .16, 1.35, 'vermilion' if x<0 else 'petrol', .039)
        for y in [.56, 1.08, 1.64]:
            plate(cx, cz, y, .173, .173, .063, 'rubber', .019)
            plate(cx, cz-.088, y, .066, .012, .042, 'slate')
        pipe(cx-.048, cz-.077, 1.1, .006, 1.24, 'ochre', n=5)

# Twin Warren trusses suspended above the existing lamps. No extra light meshes.
for z in [-1,1]:
    for y in [2.86, 3.16]:
        plate(0,z,y,5.7,.082,.052,'graphite')
        plate(0,z,y+.028,5.72,.094,.013,'slate')
    for i in range(14):
        plate(-2.6+i*.4,z,3.01,.043,.05,.47,'oxide' if i%4==1 else 'slate',
              roll=(-1)**i*atan2(.4,.29))
    for x in [-2.72,-1,1,2.72]:
        pipe(x,z,3.24,.018,.28,'steel')
        plate(x,z,3.35,.18,.18,.05,'graphite')
    line([(-2.7,z+.09,3.07),(-1.8,z+.12,2.84),(-1,z+.07,2.88),
          (0,z+.13,2.75),(1,z+.09,2.89),(1.8,z+.13,2.87),(2.7,z+.07,3.04)])
    for x in [-1,1]:
        # Rolled reflector rim, cooling ribs and the protective cage.
        pipe(x,z,2.72,.074,.23,'graphite',n=12)
        for j in range(4):
            pipe(x,z,2.628+j*.036,.112,.014,'slate',n=12)
        pipe(x,z,2.395,.216,.027,'oxide',n=18)
        for j in range(-2,3):
            off=j*.066
            pipe(x+off,z,2.368,.005,2*(.211**2-off**2)**.5,'graphite','y',5)

# Concrete terraces are below these split anti-slip treads and steel nosings.
for row in range(2):
    x, y = -3.3-row*.4, .45+row*.45
    for i in range(5):
        z=.545+i*.673
        plate(x,z,y+.022,.37,.656,.044,'slate' if i!=2 else 'tar',.012)
        for j in range(4):
            plate(x-.13+j*.074,z,y+.046,.014,.58,.006,'graphite')
        plate(x+.18,z,y-.01,.035,.66,.068,'ochre' if i%2 else 'rubber')
    plate(x+.187,1.9,y-.08,.025,3.36,.033,'graphite')
for z in [.32,1.9,3.47]:
    plate(-3.86,z,1.46,.066,.071,1.16,'oxide')
    plate(-3.86,z,1.013,.11,.14,.22,'graphite')
for y in [1.52,1.81]:
    pipe(-3.86,1.9,y,.039,3.22,'steel','y')

# Betting booth. The ledger, odds board and its interaction stay in the game.
for z in [1.455,2.12,2.65,3.23,3.81]:
    plate(2.964,z,1.11,.127,.071,2.22,'graphite')
    plate(2.904,z,.49,.022,.098,.97,'oxide')
for j in range(4):
    z=1.783+j*.59
    plate(2.993,z,.53,.134,.545,.94,'petrol' if j!=2 else 'slate',.024)
    for i in range(5):
        plate(2.921,z,.23+i*.054,.025,.395,.027,'graphite',lean=.32)
plate(2.98,2.64,1.038,.43,2.48,.10,'graphite',.018)
plate(2.961,2.64,1.094,.39,2.48,.024,'steel',.007)
plate(3.38,2.655,2.212,1.05,2.426,.088,'graphite',.017)
plate(2.88,2.655,2.162,.13,2.405,.093,'oxide')
for z in [1.48+i*.083 for i in range(29)]:
    if 2.14<z<2.65:
        pipe(2.913,z,1.817,.012,.66,'steel',n=6)
    else:
        pipe(2.913,z,1.621,.012,1.04,'steel',n=6)
for y in [1.468,1.896]:
    pipe(2.907,2.646,y,.018,2.31,'slate','y')
plate(2.913,2.378,1.443,.084,.48,.062,'rubber')
plate(2.94,2.38,1.13,.303,.415,.04,'tar',.012)
for i in range(4):
    pipe(2.819+i*.033,2.31+i*.027,1.158,.023,.012,'ochre' if i<3 else 'vermilion')
line([(3.081,2.99,1.126),(3.01,3.066,1.157),(2.78,3.15,1.16),
      (2.745,3.18,.98),(2.759,3.23,.92),(2.843,3.23,1.012)],.008,'steel')

# Corner columns and knee brackets leave sockets free in editor variants.
for x in [-3.75,3.75]:
    for z in [-3.76,3.76]:
        plate(x,z,1.66,.12,.131,3.32,'oxide')
        for dx in [-.069,.069]:
            plate(x+dx,z,1.66,.022,.194,3.32,'graphite')
        plate(x,z,.086,.235,.235,.172,'slate')
        plate(x*.917,z,3.023,.113,.103,.887,'graphite',roll=-.79 if x<0 else .79)
    plate(x,0,3.286,.17,7.55,.16,'slate')
    for i in range(9):
        plate(x,-3.45+i*.85,3.29,.204,.061,.194,'oxide')
# Corner service kit. Rolled rim, recessed interior, bail and cotton towel.
for side in [-1,1]:
    x, z = 1.55*side, 1.55
    n = 18
    profile = [(.105,.163), (.111,.178), (.144,.434), (.151,.438),
               (.151,.455), (.132,.455), (.131,.438), (.099,.20)]
    rings = [(r*cos(2*pi*i/n),r*sin(2*pi*i/n),y) for r,y in profile for i in range(n)]
    faces = []
    for j in range(len(profile)-1):
        for i in range(n):
            k = n*j + i
            q = n*j + (i+1)%n
            faces.append([k,q,q+n,k+n])
    section((-x,-z,0), rings,faces, 'ochre' if side<0 else 'petrol')
    pipe(x,z,.211,.10,.024,'rubber',n=18)
    pipe(x,z,.18,.117,.014,'slate',n=18)
    for y,r in [(.37,.141),(.394,.142)]:
        line([(x+r*cos(a*pi/12),z+r*sin(a*pi/12),y) for a in range(25)],.006,'slate')
    # Free edge following the tapered wall, with a hand grip.
    line([(x+.146*cos(pi*i/12),z-.162*sin(pi*i/12),.366-.116*sin(pi*i/12))
          for i in range(13)], .006, 'steel')
    pipe(x,z-.16,.25,.014,.11,'graphite','x')
    for i in [-1,1]:
        pipe(x+.144*i,z,.366,.016,.018,'steel','x')
    vs,fs = [],[]
    for j in range(9):
        for i in range(17):
            u,v = i/16,j/8
            h = .193+.012*sin(19*u+v*3)+.009*cos(7*v+2*u)+.003*sin(23*v)
            vs.append((.39*(u-.5),.162*(v-.5)+.013*sin(8*u),h))
            if i and j:
                k = len(vs)-1
                fs.append([k-18,k-17,k,k-1])
    plate(x,1.223,.174,.379,.15,.026,'slate',.01)
    section((-x,-1.223,0),vs,fs,'poly')

# Conduit, meter cabinet and a glazed service light inside the betting booth.
plate(3.804,2.688,1.646,.13,.825,.74,'graphite',.018)
plate(3.722,2.688,1.647,.054,.742,.651,'slate',.009)
for i in range(9):
    plate(3.683,2.64,1.395+i*.036,.038,.467,.023,'tar',lean=.2)
for j in range(4):
    plate(3.68,2.431+j*.139,1.822,.032,.118,.081,'rubber')
    plate(3.663,2.421+j*.139,1.822,.027,.073,.042,'ochre' if j==2 else 'moss')
for z in [2.535,2.711,2.872]:
    line([(3.809,z,1.38),(3.799,z,1.183),(3.735,z,1.058),(3.735,z,.056)],.021,'rubber')
plate(3.219,2.561,2.123,.227,1.411,.072,'steel',.014)

publish('arena', 18500)
print(report)
