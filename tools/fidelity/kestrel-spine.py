"""Kestrel / 01. Reusable heat shields and maintenance spine, in the original glTF frame.
Blender Z is up. Positive Y runs aft. Engine centres match the ship sockets.
No ship mesh, licensed texture, or animation data in these exports.
"""
import sys
from pathlib import Path
from math import pi, sin, cos

sys.path.insert(0, str(Path.cwd() / 'tools' / 'fidelity'))
from modules import panel, section, shaft, cable, publish, report

# Hollow, stepped lathe sections. Each pair is distance along the axis and radius.
# Ring segments have capped ends so they can be seen from the aft quarter.
def shell(origin, profile, paint, start=0, stop=2*pi, resolution=32):
    full = stop-start >= 2*pi-.00001
    band = len(profile)
    vertices = []
    faces = []
    for i in range(resolution+int(not full)):
        a = start+(stop-start)*i/resolution
        for y,r in profile:
            vertices.append((r*cos(a),y,r*sin(a)))
    for i in range(resolution):
        a,b = i*band,((i+1)%resolution if full else i+1)*band
        for j in range(band):
            k = (j+1)%band
            faces.append([a+j,a+k,b+k,b+j])
    if not full:
        faces.extend([list(range(band-1,-1,-1)),list(range(resolution*band,(resolution+1)*band))])
    section(origin,vertices,faces,paint)


def collar(cx,y,h):
    socket = (cx,y,h)
    # Recessed throat, clamping flange, titanium liner and the dark expansion slot.
    shell(socket,[(-.12,.213),(-.082,.238),(.035,.239),(.088,.205),(.086,.145),(.049,.137),(-.12,.137)],'rubber')
    shell(socket,[(-.14,.236),(-.133,.249),(-.099,.249),(-.09,.233),(-.09,.218),(-.14,.218)],'slate')
    shell(socket,[(0,.15),(.080,.157),(.115,.164),(.117,.152),(.088,.139),(0,.131)],'steel')
    shell(socket,[(.029,.214),(.049,.227),(.064,.219),(.063,.204),(.042,.202)],'oxide')
    for i in range(16):
        a = 2*pi*i/16
        # Overlapping ceramic petals, streaks of heat discolouration and recessed fasteners.
        shell(socket,[(-.112,.235),(-.074,.258),(-.023,.247),(.035,.231),(.038,.219),(-.11,.217)],
              ['slate','steel','graphite','slate'][i%4],a+.014,a+.38,3)
        shell(socket,[(.055,.201),(.07,.217),(.103,.192),(.103,.172),(.084,.17),(.056,.187)],
              'steel' if i%4 else 'oxide',a+.022,a+.37,2)
        shaft(cx+.193*cos(a+.2),y+.102,h+.193*sin(a+.2),.006,.009,'graphite','y',6)
    # Upper engine-service door and replaceable cooling louvres.
    panel(cx,y-.41,h+.276,.256,.466,.087,'graphite',.026)
    panel(cx,y-.418,h+.313,.191,.342,.025,'rubber',.007)
    for i in range(8):
        panel(cx,y-.551+i*.039,h+.333,.171,.022,.020,'steel' if i%4 else 'slate',0,.42)
    for sign in [-1,1]:
        panel(cx+sign*.115,y-.421,h+.316,.024,.411,.029,'slate',.006)
        for dy in [-.579,-.273]:
            shaft(cx+sign*.115,y+dy,h+.33,.006,.008,'rubber',n=6)


for side,cx,y,h in [(1,.632,2.225,-.202),(-1,-.629,2.216,-.201)]:
    collar(cx,y,h)
    # Pressure lines bend toward the centre casing, routed below the top of each fin.
    for j,paint in enumerate(['steel','oxide']):
        x=side*(.466-j*.041)
        cable([(x,1.56,.036),(x,1.61,.117),(x,1.65,.145),(x,1.76,.145),
               (side*.299,1.84+j*.032,.13),(side*.208,1.84+j*.032,.128)],.012,paint)
    # Reinforced longitudinal joint and removable split fairings.
    panel(side*.205,1.318,.171,.062,1.530,.121,'graphite',.016)
    for i in range(5):
        panel(side*.208,.74+.287*i,.213,.086,.273,.062,'slate' if i%2 else 'steel',.012)
        panel(side*.224,.812+.287*i,.246,.022,.055,.006,'rubber')
    panel(side*.198,1.331,.25,.018,.216,.012,'ochre')
    for y in [.06,.283]:
        panel(side*.341,y,.157,.183,.204,.062,'slate',.014,0,-side*.17)

# Raised dorsal service spine. Stagger the covers so individual joints catch a grazing light.
panel(0,1.35,.208,.371,1.401,.068,'rubber',.019)
for y,d,h in [(.826,.341,.269),(1.115,.213,.256),(1.421,.374,.252),(1.829,.408,.25)]:
    panel(0,y,h-.031,.342,d,.062,'slate',.015)
    if d>.35:
        panel(0,y,h,.222,d-.078,.016,'rubber',.006)
        for k in range(7):
            panel(0,y+(k-3)*.037,h+.011,.206,.017,.015,'graphite' if k%3 else 'steel',0,.37)
    else:
        panel(0,y,h,.239,d-.064,.017,'graphite',.006)
        for side in [-1,1]:
            for end in [-1,1]:
                shaft(.143*side,y+end*(d*.5-.045),h,.009,.007,'steel',n=8)
# Cockpit coaming and a flush access latch aft of the glass.
panel(0,-.543,.258,.316,.162,.083,'graphite',.019)
panel(0,-.542,.296,.262,.113,.022,'slate',.009)
panel(0,-.542,.31,.094,.041,.013,'rubber',.005)
panel(0,-.542,.317,.065,.018,.009,'ochre')
publish('kestrel-spine',9000)
print(report)
