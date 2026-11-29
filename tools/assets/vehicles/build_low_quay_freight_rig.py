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
    return p


def tire():
    p = Part()
    p.cyl((-.20, 0, 0), (.20, 0, 0), RADIUS, 'rubber', 20)
    p.cyl((-.205, 0, 0), (.205, 0, 0), .30, 'rim', 16)
    for index in range(6):
        theta = index * math.tau / 6
        y, z = .19 * math.sin(theta), .19 * math.cos(theta)
        p.cyl((-.22, y, z), (.22, y, z), .027, 'steel', 6)
    return p


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    materials = make_materials()
    root = empty('quay_freight_rig', (0, 0, 0))
    build_object('body', chassis(), materials, (0, 0, 0), root, bevel=.017)
    for side, suffix in [(-1, 'L'), (1, 'R')]:
        x = side * TRACK / 2
        front = empty('steer_F' + suffix, (x, RADIUS, AXLE), root)
        build_object('wheel_F' + suffix, tire(), materials, (x, RADIUS, AXLE), front, relative=True)
        for offset, axle in [(0, 'R'), (-1.12, 'R2')]:
            build_object('wheel_' + axle + suffix, tire(), materials, (x, RADIUS, -AXLE + offset), root, relative=True)
    out = os.path.join(REPO, 'void-runner', 'assets', 'models', 'vehicles', 'low-quay-freight-rig.glb')
    bpy.ops.export_scene.gltf(filepath=out, export_yup=True, export_apply=True, export_animations=False,
                              export_image_format='JPEG', export_jpeg_quality=86)


if __name__ == '__main__':
    main()
