"""Rear Tea Room cot. Dimensions follow modules.js COT_LAYOUT, in metres."""
import sys
from pathlib import Path
from math import pi, sin, cos

sys.path.insert(0, str(Path(__file__).parent))
from modules import panel, shaft, section, publish


def cushion(x, y, base, w, d, height, cloth, quilt=False):
    # Compressed bound edge, lofted cells, shallow diagonal pressure creases.
    nx, ny = (32, 32) if quilt else (18, 12)
    points, faces = [], []
    for j in range(ny + 1):
        for i in range(nx + 1):
            u, v = i/nx, j/ny
            envelope = (sin(pi*u)*sin(pi*v))**.42
            ribs = sin(8*pi*u+.16*sin(11*v))**2 * sin(8*pi*v)**2
            crease = .04*sin(51*u+28*v)*sin(16*v)
            loft = (.58+.32*ribs if quilt else .93) + crease
            points.append((w*(u-.5)*(1-.033*(2*v-1)**10),
                           d*(v-.5)*(1-.041*(2*u-1)**10),
                           height*(.23+.77*envelope*loft)))
            if i and j:
                k = len(points)-1
                faces.append([k-nx-2, k-nx-1, k, k-1])
    perimeter = (list(range(nx)) + [j*(nx+1)+nx for j in range(ny)] +
                 [ny*(nx+1)+i for i in range(nx, 0, -1)] +
                 [j*(nx+1) for j in range(ny, 0, -1)])
    start = len(points)
    for i, p in enumerate(perimeter):
        a, b, _ = points[p]
        points.append((a*.99, b*.99, 0))
        t = (i+1) % len(perimeter)
        faces.append([p, start+i, start+t, perimeter[t]])
    faces.append(list(reversed(range(start, len(points)))))
    section((x, y, base), points, faces, cloth)


for s in [-1, 1]:
    for end in [-1, 1]:
        x, y = s*.477, end*.984
        shaft(x, y, .18, .024, .338, 'steel', n=10)
        shaft(x, y, .018, .042, .036, 'rubber')
        shaft(x, y, .31, .033, .079, 'graphite')
        panel(x, y, .349, .096, .11, .036, 'steel', .006)
    panel(s*.50, 0, .371, .069, 2.14, .065, 'graphite', .009)
    panel(s*.532, 0, .377, .009, 2.08, .021, 'steel', .003)
    panel(0, s*1.025, .37, .98, .064, .06, 'graphite', .009)
    for y in [-.93, -.75, .75, .93]:
        shaft(s*.538, y, .378, .011, .004, 'rubber', 'x', 8)
for n in range(12):
    panel(0, (n-5.5)*.17, .38, .99, .115, .025, 'tar', .004)
panel(0, 0, .467, 1.065, 2.154, .141, 'poly', .045)
for z in [.429, .506]:
    panel(0, 0, z, 1.075, 2.16, .013, 'slate', .004)
cushion(0, .30, .535, 1.071, 1.56, .06, 'petrol', True)
cushion(.012, -.811, .535, .77, .404, .121, 'poly')
for s in [-1, 1]:
    panel(s*.536, .30, .517, .008, 1.49, .052, 'petrol', .003)
    panel(s*.539, .30, .504, .003, 1.465, .005, 'moss')
    for n in range(21):
        panel(s*.541, -.387+n*.069, .527, .002, .031, .003, 'slate')
publish('quilt', 5600)
