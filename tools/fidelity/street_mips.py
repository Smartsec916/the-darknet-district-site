"""Create synchronous starter mip levels for the street. Run with Blender -b -P tools/fidelity/street_mips.py."""
from pathlib import Path
import base64
import json

import bpy

ROOT = Path(__file__).resolve().parents[2] / "void-runner"
SIZE = 64


def encode(name):
    # Blender's pixel array starts at the bottom, as on our inverted JPEG uploads.
    image = bpy.data.images.load(str(ROOT / "assets/textures/ncz" / (name + "-color.jpg")))
    try:
        # The source files are already encoded sRGB. Keep their stored values
        # for Babylon. Do not apply an additional gamma curve on export.
        image.colorspace_settings.name = "Non-Color"
        image.scale(SIZE, SIZE)
        data = list(image.pixels)
        rgb = [tuple(round(255 * min(1., max(0., n))) for n in data[i:i+3])
               for i in range(0, len(data), 4)]
        # Quantile palette retains the original local colour casts and value range.
        order = sorted(range(len(rgb)), key=lambda i: sum(rgb[i]))
        palette = bytearray()
        indices = bytearray(SIZE * SIZE // 2)
        step = len(rgb) // 16
        for group in range(16):
            block = order[group*step:(group+1)*step]
            for c in range(3):
                palette.append(round(sum(rgb[i][c] for i in block) / len(block)))
            for i in block:
                indices[i//2] |= group << (4 * (i % 2))
        return base64.b64encode(palette + indices).decode("ascii")
    finally:
        bpy.data.images.remove(image)


maps = {k: encode(k) for k in ("road", "road-cracked", "sidewalk", "concrete-old", "brick")}
source = ROOT / "neochinatown.js"
text = source.read_text(encoding="utf8")
a = text.index(" const streetMips=") + len(" const streetMips=")
b = text.index(";\n", a)
source.write_text(text[:a] + json.dumps(maps, indent=2) + text[b:], encoding="utf8", newline="\n")
