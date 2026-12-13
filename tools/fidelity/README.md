# District fitting bay

Run from the repository root with Blender 5.3 and Node 22. The scripts never publish assets.

```sh
npm install --prefix work/fidelity --ignore-scripts --no-audit --no-fund meshoptimizer@1.3.0
blender --background --factory-startup --python-exit-code 1 --python tools/fidelity/fitting.py
node tools/fidelity/pack.cjs
```

Inspect `work/fidelity/fitting.png` and the decoded GLB before copying `work/fidelity/fitting-bay.glb` into `void-runner/assets/models/district/`. The packer decodes and checks every buffer view. The optional KTX2 path requires ktx2-encoder and pngjs in that work directory. The small deployed kit uses JPEG plus a lossless light mask. Never commit scratch output or third-party models.

`modules.py` assembles surfaces, projects local UVs with gutters and bakes contact occlusion into vertex colors. `surfaces.py` creates the seeded trim library. Keep the pad aligned with the origin and the housing facing +Y. The single fixed-distance preview needs neither distant copies nor collision. Use LODs and instances when reusing construction parts in navigable rooms.

Run `node tests/fitting-bay-browser.cjs` with Playwright installed. Set CHROME to a hardware-accelerated Chrome executable, HEIGHT to 720 or 1080, QUALITY to low or medium, and FRAMES to the sample length. Set R2=1 for public manifest assets or supply a semicolon-separated ASSET_ROOTS list of hydrated checkouts. Requests for local account and save data use a disposable identity. The report lists missing assets. Check renderer and internal resolution before comparing frame data. Review the wake, exit and wardrobe screenshots as well as the counters.

## Sleeping room fittings

Run Blender from the repository root, then pack the three independent meshes into one GLB. Both generators share the same trim maps. Pack each build before generating the next.

```sh
blender --background --factory-startup --python-exit-code 1 --python tools/fidelity/aisle.py
node tools/fidelity/pack.cjs --aisle
```

Inspect work/fidelity/aisle.png, then copy work/fidelity/aisle.glb to void-runner/assets/models/district/. Keep the three node names stable. The game places each part separately for culling. Existing collision and interaction coordinates remain authoritative. Set AISLE=1 for the browser journey above to exercise the actual wardrobe and terrace prompts. Repeat with BLOCK_AISLE=1 to force the original geometry fallback.
