"""Prepare the owner's Tripo robot guard (cyberpunk_robot_guard_3d_model.glb, Mixamo skeleton preset, 10 Dec 2026) for build_imported_character.py.

python3 prepare_robot_guard.py TRIPO.glb PREPARED.glb [HEIGHT_M=2.0]
python3 build_imported_character.py -- characters/npc-robot-guard.json BUILT.glb --source PREPARED.glb --crowd CROWD --rest CROWD/fixer-01.glb   (pip install bpy)
python3 prepare_robot_guard.py --finish BUILT.glb npc-robot-guard.glb
python3 make_floor_poses.py npc-robot-guard.glb   (the floor poses every public figure carries)

CROWD is a folder with plain copies (tools/animation-pipeline/unmeshopt.cjs) of fixer-01.glb, district-resident.glb and vr-player-a.glb from
void-runner/assets/models/crowd, and void-runner/assets/animations/humanoid-run.glb. --finish renames Blender's "walk.001" style clip names back to "walk" and sets the material for the game's night scenes (metal 0.6, lights at double strength).
The finished file is published with `npm run asset:publish` (it is over 1 MB, so it lives on the asset host, not in the repository).

Plain Python with Pillow and numpy (no Blender). The source file is not changed. What it does:
- height: the figure is 0.98 m as delivered; the armature node gets one uniform scale so it stands HEIGHT_M tall (build_imported_character.py applies it to the mesh and the skeleton);
- maps: colour stays 2048, normal and roughness/metal go to 1024 (as the street figures), all JPEG;
- lights: Tripo bakes the visor and chest lights into the colour map and gives no emissive map, so they would be dark at night. The saturated teal and orange
  pixels of the colour map become a 1024 emissive map (everything else black), so only the lights glow;
- back faces are culled (the mesh is closed).
"""
import io
import json
import struct
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

if sys.argv[1] == '--finish':
    import re
    raw = Path(sys.argv[2]).read_bytes()
    n = struct.unpack('<I', raw[12:16])[0]
    built = json.loads(raw[20:20 + n])
    for a in built['animations']:
        a['name'] = re.sub(r'\.\d{3}$', '', a['name'])
    clip_names = [a['name'] for a in built['animations']]
    # The look in the game's night scenes (checked in the Corporate District, 10 Dec 2026): Tripo's map is metal nearly everywhere, and a pure metal only shows what it reflects,
    # so in a dark street the robot was a black shape. 0.6 keeps the gunmetal and lets the lamps light the armour; the lights are twice as bright so they read at a distance.
    for m in built['materials']:
        m['pbrMetallicRoughness']['metallicFactor'] = 0.6
        m.setdefault('extensions', {})['KHR_materials_emissive_strength'] = {'emissiveStrength': 2.0}
    built['extensionsUsed'] = sorted(set(built.get('extensionsUsed', [])) | {'KHR_materials_emissive_strength'})
    assert len(set(clip_names)) == len(clip_names), clip_names
    head = json.dumps(built, separators=(',', ':')).encode()
    head += b' ' * ((-len(head)) % 4)
    Path(sys.argv[3]).write_bytes(b'glTF' + struct.pack('<II', 2, 20 + len(head) + len(raw) - 20 - n) + struct.pack('<II', len(head), 0x4E4F534A) + head + raw[20 + n:])
    print('FINISHED', sys.argv[3], clip_names)
    sys.exit(0)
src, out = Path(sys.argv[1]), Path(sys.argv[2])
height = float(sys.argv[3]) if len(sys.argv) > 3 else 2.0
data = src.read_bytes()
assert data[:4] == b'glTF'
json_len = struct.unpack('<I', data[12:16])[0]
doc = json.loads(data[20:20 + json_len])
binary = data[20 + json_len + 8:]
views = [bytes(binary[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']]) for v in doc['bufferViews']]


def jpeg(image, quality):
    buf = io.BytesIO()
    image.save(buf, 'JPEG', quality=quality, optimize=True)
    return buf.getvalue()


mat = doc['materials'][0]
tex = lambda i: doc['textures'][i]['source']
colour_i, normal_i, rm_i = tex(mat['pbrMetallicRoughness']['baseColorTexture']['index']), tex(mat['normalTexture']['index']), tex(mat['pbrMetallicRoughness']['metallicRoughnessTexture']['index'])
load = lambda i: Image.open(io.BytesIO(views[doc['images'][i]['bufferView']])).convert('RGB')
colour = load(colour_i)
views[doc['images'][normal_i]['bufferView']] = jpeg(load(normal_i).resize((1024, 1024), Image.LANCZOS), 92)
views[doc['images'][rm_i]['bufferView']] = jpeg(load(rm_i).resize((1024, 1024), Image.LANCZOS), 86)
views[doc['images'][colour_i]['bufferView']] = jpeg(colour, 88)

# The lights: saturated teal (chest emblem, small indicators) and orange (visor) pixels of the colour map.
hsv = np.asarray(colour.convert('HSV')).astype(np.float32)
hue, sat, val = hsv[..., 0] * 360 / 255, hsv[..., 1] / 255, hsv[..., 2] / 255
lit = (((hue >= 140) & (hue <= 200)) | ((hue >= 10) & (hue <= 50))) & (sat > .5) & (val > .45)
mask = Image.fromarray((lit * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(2))
glow = Image.composite(colour, Image.new('RGB', colour.size), mask).resize((1024, 1024), Image.LANCZOS)
views.append(jpeg(glow, 88))
doc['bufferViews'].append({'buffer': 0, 'byteLength': 0})
doc['images'].append({'name': 'robot_guard_emissive', 'mimeType': 'image/jpeg', 'bufferView': len(views) - 1})
doc['textures'].append({'sampler': 0, 'source': len(doc['images']) - 1})
mat['emissiveTexture'] = {'index': len(doc['textures']) - 1}
mat['emissiveFactor'] = [1, 1, 1]
mat['doubleSided'] = False
mat['name'] = 'robot_guard'

# Height: one uniform scale on the armature node.
pos = next(doc['accessors'][p['attributes']['POSITION']] for m in doc['meshes'] for p in m['primitives'])
k = height / (pos['max'][1] - pos['min'][1])
root = next(n for n in doc['nodes'] if n.get('name') == 'Armature')
root['scale'] = [k, k, k]

chunks, offset = [], 0
for v, b in zip(doc['bufferViews'], views):
    pad = (-offset) % 4
    chunks.append(b'\0' * pad)
    offset += pad
    v['byteOffset'], v['byteLength'] = offset, len(b)
    chunks.append(b)
    offset += len(b)
blob = b''.join(chunks)
blob += b'\0' * ((-len(blob)) % 4)
doc['buffers'] = [{'byteLength': len(blob)}]
text = json.dumps(doc, separators=(',', ':')).encode()
text += b' ' * ((-len(text)) % 4)
out.parent.mkdir(parents=True, exist_ok=True)
out.write_bytes(b'glTF' + struct.pack('<II', 2, 28 + len(text) + len(blob)) + struct.pack('<II', len(text), 0x4E4F534A) + text + struct.pack('<II', len(blob), 0x004E4942) + blob)
print('PREPARED', out, out.stat().st_size, 'bytes; scale', round(k, 4), 'lit pixels', int(lit.sum()))
