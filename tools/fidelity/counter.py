"""Export just the District checkout without replacing other interior pieces."""
from pathlib import Path
import sys

import bpy

root = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(root/'tools/assets/kit'))
import build_kit as kit

out = root/'work/fidelity'
out.mkdir(exist_ok=True, parents=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
kit.BARE = True
piece = kit.Piece('district_shop_counter_8m')
kit.shop_counter(piece)
obj, tris, size, children = kit.realise(piece, kit.materials())
assert tris <= kit.TRI_BUDGET.get(piece.name, 3000)
assert round(size.x, 3) == 8 and round(size.y, 3) == 1.1
assert piece.snap['top'] == 1.1 and 'screen_0' in children
kit.export(obj, str(out/'counter-source.glb'))
print('Checkout', tris, 'triangles', tuple(round(v, 3) for v in size))
