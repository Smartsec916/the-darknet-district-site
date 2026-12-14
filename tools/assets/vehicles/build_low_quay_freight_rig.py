"""Build the West Quay heavy freight rig GLB using the shared vehicle asset helpers."""
import math
import os
from pathlib import Path
import sys

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from build_utility_vehicle import Part, build_object, empty, make_materials, REPO

RADIUS = .55
TRACK = 2.25
AXLE = 2.55


def chassis():
    p = Part()
    p.box((-1.13, .53, -4.71), (1.13, .92, 4.17), 'chassis')
    p.prism([(1.1, .87), (4.11, .87), (4.24, 1.60), (3.6, 3.08),
             (3.03, 3.29), (1.26, 3.29)], -1.22, 1.22, 'paint')
    p.box((-1.25, 1.20, -4.66), (1.25, 3.62, 1.04), 'bedliner')
    p.box((-1.27, 3.60, -4.70), (1.27, 3.72, 1.09), 'steel')
    for x in (-1.258, 1.258):
        side = math.copysign(1, x)
        p.quad([(x, 2.02, 1.44), (x, 2.02, 3.83), (x, 2.99, 3.56), (x, 3.13, 1.45)],
               'glass', (side, 0, 0))
        p.box((x-.055, .47, 1.65), (x+.055, .65, 3.22), 'steel')
        for index in range(10):
            z = -4.39 + index * .51
            p.box((x-.038, 1.32, z), (x+.038, 3.51, z+.079), 'chassis')
        p.box((x-.032, 2.14, -3.83), (x+.032, 2.22, -.05), 'steel')
    p.quad([(-1.1, 1.71, 4.221), (1.1, 1.71, 4.221), (1.05, 2.99, 3.66), (-1.05, 2.99, 3.66)],
           'glass', (0, .35, 1))
    p.box((-1.27, .78, 4.10), (1.27, 1.21, 4.35), 'chassis')
    p.box((-1.20, .81, -4.82), (1.20, 1.12, -4.62), 'chassis')
    p.box((-.73, 1.29, 4.214), (.73, 1.47, 4.247), 'steel')
    for side in (-1, 1):
        x = side*.95
        p.box((x-.22, 1.18, 4.30), (x+.22, 1.30, 4.39), 'lamp_warm')
        p.box((x-.15, 1.25, -4.75), (x+.15, 1.45, -4.66), 'lamp_red')
        p.box((x-.105, 3.25, 3.04), (x+.105, 3.36, 3.20), 'lamp_amber')
        p.box((x-.026, 1.25, -4.71), (x+.027, 3.54, -4.67), 'steel')
    # Recessed service intake, divided windscreen with pressure seals,
    # anti-glare visor, and parked wipers. Keep the forward camera clear.
    p.box((-.72, .81, 4.35), (.72, 1.16, 4.377), 'bedliner')
    for y in (.86,.955,1.05,1.145):
        p.box((-.69, y, 4.376), (.69, y+.028, 4.405), 'steel')
    p.box((-1.205, 3.02, 3.6), (1.205, 3.11, 3.94), 'chassis')
    p.box((-.99, 3.112, 3.61), (.99, 3.155, 3.85), 'paint')
    p.beam((0,1.704,4.24),(0,3.015,3.675),.06,.055,'chassis')
    p.box((-1.14,1.645,4.222),(1.14,1.727,4.256),'chassis')
    for side in (-1,1):
        p.beam((side*1.116,1.674,4.242),(side*1.069,3.029,3.651),.082,.074,'chassis')
        p.beam((side*.97,1.714,4.281),(side*.52,1.876,4.192),.029,.032,'steel')
        p.beam((side*.18,1.86,4.19),(side*.89,1.923,4.176),.027,.045,'chassis')
        # Cab doors, wing mirrors with two stays, air reservoirs and steps.
        x=side*1.263
        p.beam((x,1.04,1.42),(x,3.128,1.42),.046,.105,'chassis')
        p.beam((x,2.018,1.42),(x,2.018,3.844),.066,.045,'steel')
        p.beam((x,1.99,3.395),(x,3.017,3.267),.055,.046,'chassis')
        p.beam((x,1.702,1.61),(x,1.702,1.968),.075,.101,'steel')
        for h in (2.18,2.826):
            p.beam((x,h,3.44),(side*1.486,h,3.586),.06,.047,'steel')
        x=side*1.48
        p.box((x-.107,2.111,3.503),(x+.107,2.883,3.682),'chassis')
        p.box((x-.088,2.184,3.49),(x+.088,2.827,3.508),'glass')
        x=side*1.242
        p.cyl((side*1.08,.698,-1.62),(side*1.08,.698,.822),.248,'steel',16)
        for z in (-1.42,.56):
            p.cyl((side*1.08,.698,z),(side*1.08,.698,z+.12),.267,'chassis',16)
        for h,w in ((.499,.16),(.792,.14)):
            p.box((x-w/2,h,.99),(x+w/2,h+.068,1.88),'steel')
        # Flared mudguards wrap each axle group. No change to wheel pivots.
        for rear,front in ((-3.67,-2.55),(2.55,2.55)):
            edge=[(rear-.695,.735),(rear-.417,1.113),(rear-.23,1.166),
                  (front+.23,1.166),(front+.417,1.113),(front+.695,.735)]
            for (z,h),(zz,hh) in zip(edge,edge[1:]):
                p.beam((x,h,z),(x,hh,zz),.342,.063,'chassis')
        # Rails, corner locks and load compartment door hardware.
        p.box((x-.089,1.21,-4.698),(x+.089,1.301,1.047),'steel')
        for z in (-4.585,-1.88,.923):
            p.box((x-.079,3.429,z-.087),(x+.079,3.661,z+.087),'steel')
            p.box((x-.08,1.213,z-.087),(x+.08,1.456,z+.087),'chassis')
        for h in (1.568,2.324,3.204):
            p.box((x-.1,h-.06,-4.699),(x+.104,h+.06,-4.45),'steel')
        for z in (-3.26,-.65):
            p.box((x-.097,1.83,z-.083),(x+.096,2.199,z+.083),'chassis')
            p.box((x-.108,1.954,z-.038),(x+.115,2.136,z+.038),'steel')
    return p


def tire(centre):
    p = Part()
    p.cyl((-.20, 0, 0), (.20, 0, 0), RADIUS, 'rubber', 20)
    p.cyl((-.205, 0, 0), (.205, 0, 0), .30, 'rim', 16)
    for index in range(6):
        theta = index * math.tau / 6
        y, z = .19 * math.sin(theta), .19 * math.cos(theta)
        p.cyl((-.22, y, z), (.22, y, z), .027, 'steel', 6)
    # The shared builder expects world coordinates and subtracts the pivot.
    p.faces = [([v + centre for v in points], mat, smooth, hint)
               for points, mat, smooth, hint in p.faces]
    return p


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    materials = make_materials(paint=(.095,.38,.39))
    root = empty('quay_freight_rig', (0, 0, 0))
    build_object('body', chassis(), materials, (0, 0, 0), root, bevel=.017)
    for side, suffix in [(-1, 'L'), (1, 'R')]:
        x = side * TRACK / 2
        front = empty('steer_F' + suffix, (x, RADIUS, AXLE), root)
        build_object('wheel_F' + suffix, tire((x, RADIUS, AXLE)), materials, (x, RADIUS, AXLE), front)
        for offset, axle in [(0, 'R'), (-1.12, 'R2')]:
            build_object('wheel_' + axle + suffix, tire((x, RADIUS, -AXLE + offset)), materials, (x, RADIUS, -AXLE + offset), root)
    out = os.path.join(REPO, 'void-runner', 'assets', 'models', 'vehicles', 'low-quay-freight-rig.glb')
    bpy.ops.export_scene.gltf(filepath=out, export_yup=True, export_apply=True, export_animations=False,
                              export_image_format='JPEG', export_jpeg_quality=86)


if __name__ == '__main__':
    main()
