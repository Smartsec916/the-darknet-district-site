"""Avenue apartment workstation. Blender -b -P tools/fidelity/workstation.py"""
from pathlib import Path
import sys
sys.path.insert(0, str(Path.cwd() / 'tools' / 'fidelity'))
from modules import panel, shaft, cable, publish, report


# Local depth runs from the wall (0) to the leading edge (.70).
# Centre the asset over FURN.desk. Keep the interactive display separate.
def fit(depth, lateral, z, w, d, h, finish, r=0, slope=0):
    panel(.35-depth, -lateral, z, w, d, h, finish, r, roll=slope)


# Folded steel sleds. Feet and undertray sit inside the original collision.
for side in (-1, 1):
    s = side * .718
    fit(.35, s, .028, .646, .065, .036, 'graphite', .008)
    for x in (.095, .605):
        fit(x, s, .005, .086, .062, .01, 'rubber', .003)
        fit(x, s, .374, .046, .05, .678, 'slate', .009)
        fit(x, s, .078, .051, .056, .048, 'oxide', .004)
    fit(.35, s, .688, .57, .05, .04, 'graphite', .007)
    fit(.35, side*.674, .618, .515, .021, .1, 'petrol', .006)
fit(.087, 0, .564, .038, 1.393, .206, 'rubber', .008)
fit(.35, 0, .715, .668, 1.542, .034, 'graphite', .011)
fit(.35, 0, .744, .70, 1.6, .032, 'tar', .012)
fit(.696, 0, .742, .009, 1.54, .008, 'oxide', .003)
# A vented compute bay with recessed media doors, front cleats and rails.
fit(.33, -.501, .282, .462, .255, .48, 'graphite', .01)
fit(.33, -.501, .034, .425, .224, .03, 'rubber', .008)
fit(.56, -.501, .278, .017, .229, .422, 'rubber', .006)
for i in range(11):
    fit(.57, -.501, .11+.02*i, .019, .191, .01, 'slate', .002, -.38)
for i in range(3):
    fit(.571, -.501, .347+.047*i, .024, .202, .041, 'petrol', .004)
    fit(.584, -.552, .347+.047*i, .005, .064, .009, 'steel')
# A shallow hood around the live 620 x 420 mm picture, inset stand
# and a second articulated support for the switchable inspection lamp.
fit(.11, 0, 1.01, .058, .666, .47, 'graphite', .012)
fit(.14, 0, 1.01, .008, .649, .447, 'rubber', .003)
fit(.147, 0, .79, .008, .611, .012, 'steel', .003)
fit(.067, 0, 1.102, .033, .066, .674, 'slate', .004)
fit(.091, 0, .769, .161, .217, .018, 'steel', .006)
for z in (.96, 1.366):
    shaft(.279, 0, z, .029, .105, 'oxide', 'y', 10)
fit(.153, 0, 1.424, .198, .03, .02, 'slate', .004)
for s in (-1, 1):
    fit(.15, s*.337, 1.025, .061, .015, .433, 'graphite', .005)
    fit(.147, .539*s, .767, .18, .286, .015, 'petrol', .004)
fit(.144, 0, 1.247, .101, .68, .014, 'slate', .004)
# Key rows, thumb bar and a pen tablet with a stylus channel.
fit(.431, 0, .771, .193, .512, .022, 'rubber', .007)
for i in range(5):
    for j in range(14):
        if i == 4 and 3 <= j < 10:
            continue
        color = 'steel' if j in (0, 13) else 'slate'
        fit(.37+.031*i, -.21+.032*j+.005*(i%2), .79, .026, .028, .016, color)
fit(.494, -.018, .79, .026, .216, .016, 'poly', .003)
fit(.431, .427, .769, .239, .214, .018, 'graphite', .006)
fit(.43, .413, .779, .213, .17, .004, 'glass')
shaft(-.079, -.512, .784, .006, .162, 'steel', 'x', 8)
cable([(-.005,.201,.775),(.066,.234,.778),(.21,.221,.785),(.306,.156,.78),(.307,.055,.78)],.004,'rubber')

publish('workstation', 6800)
print(report)
