"""Weather housings above four Low Quay tide pump inspection hatches."""
import sys
from math import sin, cos, pi
from pathlib import Path
sys.path.insert(0, str(Path.cwd()/'tools'/'fidelity'))
import modules as geo
from modules import panel, shaft, section, cable, publish, report

# Local coordinates are across the hatch, out from the masonry and up.
# Keep all rigid hardware in the wall reveal below head height.
for s in (-1,1):
    panel(1.491*s,.082,1.525,.112,.173,3.04,'graphite',.016)
    panel(1.5*s,.159,1.313,.075,.042,2.38,'steel',.013)
    for z in (.24,.615,2.19,2.58):
        panel(s*1.49,.177,z,.129,.032,.089,'oxide',.006)
        shaft(s*1.49,.198,z,.023,.019,'steel','y',6)
    panel(1.484*s,.4,2.954,.09,.904,.064,'steel',.012)
    panel(1.484*s,.341,2.72,.068,.758,.052,'graphite',.01,tilt=.641)
    for z in (3.21,4.56):
        shaft(s*1.38,.215,z,.109,.158,'steel',n=12)
    shaft(1.38*s,.215,3.896,.082,1.762,'oxide',n=16)
    cable([(1.38*s,.215,4.74),(1.38*s,.215,4.84),(1.24*s,.215,4.94),(.73*s,.215,4.94),(.62*s,.215,4.83),(.62*s,.215,4.52)],.071,'steel')
    for x in (.3175,.95):
        panel(s*x,.306,3.632,.62,.522,1.15,'petrol',.045)
        for j in range(8):
            panel(s*x,.59,3.217+j*.116,.595,.131,.027,'slate',tilt=-.37)
    # Couplings and isolating brackets on the pump return.
    for j in range(3):
        shaft(s*1.38,.215,3.66+.082*j,.129,.038,'graphite','z',16)
    shaft(s*1.38,.358,3.748,.083,.243,'steel','y',12)
    shaft(s*1.38,.488,3.748,.116,.035,'ochre','y',16)
    shaft(s*1.38,.513,3.748,.082,.019,'rubber','y',16)

panel(0,.427,3.056,3.384,.965,.156,'graphite',.029)
panel(0,.901,3.056,3.416,.079,.16,'oxide',.012)
panel(0,.628,2.947,2.181,.318,.093,'steel',.012)
for i in range(-5,6):
    panel(i*.194,.63,2.893,.016,.24,.036,'graphite')
# A weather lip and two ribbed roller housings shelter the exposed filters.
panel(0,.314,4.33,2.69,.778,.142,'slate',.024,tilt=-.07)
for x in (-.8,.8):
    shaft(x,.256,4.532,.206,.88,'petrol','x',16)
    for dx in (-.435,-.374,.374,.435):
        shaft(x+dx,.256,4.532,.221,.037,'steel','x',16)

# The glTF loader reflects the first axis and maps Blender Y to -Z.
geo.vertices[:]=[(-x,y,z) for x,y,z in geo.vertices]
geo.faces[:]=[f[::-1] for f in geo.faces]
publish('sluice',6500)
print(report)
