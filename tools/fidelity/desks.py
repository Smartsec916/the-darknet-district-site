"""Reception and control room at Milked. From the site root run Blender -b -P tools/fidelity/desks.py."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path.cwd()/'tools'/'fidelity'))
from modules import panel, shaft, cable, section, publish, report


# Reception. Millimetre clearance below the acrylic sign face and the
# existing live schedule. The front of the counter is local -Y.
def outline(z, height, outer, inner, lip, material):
    # Three front facets with short returns and a recessed toe kick.
    points=[(-outer,.405),(-outer,-lip+.106),(-outer+.135,-lip),
            (-inner,-lip),(-inner+.078,-lip+.032),
            (inner-.078,-lip+.032),(inner,-lip),(outer-.135,-lip),
            (outer,-lip+.106),(outer,.405)]
    n=len(points)
    verts=[(x,y,h) for h in (z,z+height) for x,y in points]
    faces=[list(reversed(range(n))), list(range(n,n*2))]
    faces.extend([i,(i+1)%n,(i+1)%n+n,i+n] for i in range(n))
    section((0,0,0),verts,faces,material)

outline(.005,.118,1.593,1.25,.352,'rubber')
outline(.123,.047,1.692,1.353,.41,'steel')
outline(.17,.81,1.681,1.354,.392,'petrol')
outline(.976,.053,1.7,1.395,.43,'slate')
outline(1.029,.027,1.731,1.395,.435,'rubber')
panel(0,-.008,1.083,3.56,.938,.054,'graphite',.019)
panel(0,-.46,1.068,3.49,.022,.013,'steel',.005)
# Floating dark insert behind the venue logo, mechanically clamped
# against a segmented shoulder frame. Endcaps house the ventilation.
panel(0,-.382,.588,2.738,.059,.724,'rubber',.022)
for z in (.201,.971):
    panel(0,-.391,z,2.821,.041,.021,'steel',.006)
for s in (-1,1):
    panel(s*1.414,-.39,.579,.058,.074,.807,'slate',.014)
    panel(s*1.527,-.399,.59,.156,.058,.711,'rubber',.012)
    for i in range(12):
        panel(s*1.53,-.43,.277+.056*i,.146,.041,.02,'graphite',tilt=.35)
    panel(s*1.621,-.37,.6,.05,.073,.693,'oxide',.007)
    for z in (.261,.544,.891):
        shaft(s*1.412,-.435,z,.014,.023,'steel','y',7)
    for y in (-.255,.255):
        panel(s*1.677,y,.572,.036,.073,.762,'slate',.009)
    panel(s*1.676,0,.566,.024,.418,.671,'graphite')
    for z in (.31,.45,.59,.73):
        panel(s*1.697,0,z,.017,.365,.05,'tar',.006)
    # Staff-side lockable drawers, not visible to a visitor head on.
    for i in range(3):
        panel(s*1.024,.402,.305+i*.26,.893,.05,.244,'graphite',.008)
        panel(s*1.024,.437,.36+i*.26,.262,.032,.03,'steel',.006)
# Rear-mounted display with articulated arm, round hinge, louvres
# and captive leads. Its active screen remains the game's screen.
panel(.6,.119,1.42,.655,.041,.413,'graphite',.012)
panel(.6,.075,1.42,.477,.06,.291,'rubber',.016)
for i in range(9):
    panel(.6+(i-4)*.04,.044,1.49,.019,.008,.101,'slate')
shaft(.6,.054,1.388,.047,.249,'steel','x',12)
panel(.6,.032,1.27,.067,.054,.298,'slate',.012,tilt=.16)
panel(.6,.061,1.13,.344,.222,.04,'rubber',.014)
for x in (.53,.68):
    cable([(x,.066,1.375),(x,.023,1.338),(x-.036,-.019,1.21),
           (x-.04,.002,1.149),(x-.017,.038,1.122)],.008,'rubber')
publish('milked-reception', 5300)

# Fish's live control desk. The operator faces east, the back of the
# desk faces local +Y. All original remote pad and monitor heights remain.
panel(0,0,.758,3.1,.899,.064,'tar',.018)
panel(0,-.428,.731,3.056,.048,.055,'steel',.009)
panel(0,.238,.624,2.864,.307,.143,'graphite',.009)
for s in (-1,1):
    x=s*1.209
    panel(x,0,.076,.53,.778,.12,'rubber',.019)
    panel(x,0,.42,.497,.695,.601,'graphite',.021)
    panel(x,-.346,.409,.434,.054,.542,'rubber',.016)
    for i in range(6):
        z=.213+i*.078
        panel(x,-.371,z,.397,.05,.061,'slate',.007)
        panel(x,-.398,z,.217,.011,.022,'tar')
        panel(x-.152,-.403,z,.057,.011,.016,'ochre' if i%3 else 'ice')
        shaft(x+.15,-.41,z,.014,.015,'steel','y',8)
    panel(x+s*.246,.01,.404,.04,.497,.484,'tar',.018)
    for i in range(7):
        panel(x+s*.27,.01,.241+.053*i,.01,.357,.019,'rubber')
    # Angled stretcher and cable tray brace.
    panel(s*.936,.06,.394,.06,.571,.067,'steel',.009,tilt=-.99)
# The two small displays clamp to a common rail.
for x in (-.7,0):
    panel(x,.243,.88,.055,.07,.182,'slate',.009)
    panel(x,.279,.799,.233,.169,.018,'graphite',.004)
    shaft(x,.22,1.053,.055,.175,'steel','x',10)
    cable([(x,.197,1.09),(x-.068,.28,1.002),(x-.049,.309,.849),
           (x-.075,.26,.79)],.013,'rubber')
panel(-.35,.186,1.1,1.237,.049,.432,'graphite',.014)
panel(-.35,.228,1.118,.762,.068,.295,'rubber',.009)
for i in range(16):
    panel(-.67+i*.044,.263,1.143,.013,.017,.191,'slate')
panel(-.15,-.16,.808,.465,.164,.034,'rubber',.01)
for i in range(13):
    for j in range(4):
        panel(-.347+i*.033,-.214+.035*j,.831,.027,.029,.012,
              'slate' if i<12 else 'vermilion')
publish('milked-control', 5700)
print(report)
