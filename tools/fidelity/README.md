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

## Sleeping room and private meeting room fittings

Run Blender from the repository root, then pack the seven separately culled meshes into one GLB. Both generators share the same trim maps. Pack each build before generating the next.

```sh
blender --background --factory-startup --python-exit-code 1 --python tools/fidelity/aisle.py
node tools/fidelity/pack.cjs --aisle
```

The packer validates normalized 16-bit atlas coordinates, limits displacement to under 0.008 texel at 1024 and checks the Pages media threshold. Keep UVs in the unit square. After committing, run node tools/assets/check-game-assets.cjs against the base commit.

Inspect work/fidelity/aisle.png and work/fidelity/briefing.png, then copy work/fidelity/aisle.glb to void-runner/assets/models/district/. Keep all seven node names stable. The table, pendant and map housing can be hidden outside the closed room. The jamb stays visible. The game places each part separately for culling. Existing collision and interaction coordinates remain authoritative. Set AISLE=1 for the browser journey above to exercise the actual wardrobe and terrace prompts. Repeat with BLOCK_AISLE=1 to force the original geometry fallback.

## Shop counter

The existing interior kit defines the shape and UVs. Rebuild this one piece without rewriting the rest of the District.

```sh
blender --background --factory-startup --python-exit-code 1 --python tools/fidelity/counter.py
node tools/fidelity/pack.cjs --counter
```

Review work/fidelity/district_shop_counter_8m.glb before copying to void-runner/assets/models/district-interior. Keep the adjacent manifest's pre-compression byte count in sync with counter-source.glb. The tray and reader belong to district-rooms.js. Keep the screen named screen_0 so the existing renderer can substitute the angled display. Check the display angle and clearance if the Blender slope changes.

Use PODS=1 AISLE=1 BRIEFING=1 with tests/fitting-bay-browser.cjs. Verify the private doorway, table, chairs and map, both E prompts, and each actor's actual material light list. Repeat with BLOCK_COUNTER=1 and BLOCK_AISLE=1 for fallback, and QUALITY=low for reduced lighting. RECOVERY=1 simulates one unavailable menu and creator script and a renderer exception. These flags only affect the isolated browser test.


## District shop terminals

Run from the repository root with the same local Blender and Meshopt dependencies.

```sh
blender --background --factory-startup --python-exit-code 1 --python tools/fidelity/terminal.py
node tools/fidelity/pack.cjs --terminal
```

Inspect work/fidelity/terminal.png. The screen and reader use a single dynamic atlas at runtime. The model excludes image payloads and reuses the aisle trim material, including its vertex wear and emissive mask. Keep the screen slope at 0.45 and its center 1.168 m above the floor. Check that the lens and display rails remain inside the 0.72 × 0.65 m footprint. Copy the reviewed service-terminal.glb from work/fidelity to void-runner/assets/models/district.

Set PODS=1 AISLE=1 TERMINALS=1 for tests/fitting-bay-browser.cjs. Repeat independently with BLOCK_TERMINAL=1 or BLOCK_AISLE=1. Verify all three catalogs open, the two overhead tube lights reach only the cabinets, Low adds no lamps, and the alternate change-machine cabinet still uses its own sign opening. Neither the scanner in the vestibule nor the kiosk placement rules are changed.

## District vending cases

Generate with Blender 5.3 and the same trim atlas as the aisle. Run these commands from the repository root.

```text
blender --background --factory-startup --python-exit-code 1 --python tools/fidelity/dispenser.py
node tools/fidelity/pack.cjs --dispenser
```

Review work/fidelity/dispenser.png, then copy the packed dispenser.glb into void-runner/assets/models/district. The assembly faces local +X at runtime. The shelf centres, guides and header lamp align with the runtime glass, keypad, four price rails and generated stock in district-rooms.js. Keep all five channels per shelf. Both stock sources supply the item names, colors, shape and price. The shared label sheet is albedo only. Preserve metal and paper response in shadow. The center machine uses this shell. The two outside bays still prefer their licensed models.

Set PODS=1 AISLE=1 VENDING=1 for tests/fitting-bay-browser.cjs. Repeat with BLOCK_OUTER=1 for deferred replacements, BLOCK_DISPENSER=1 for the geometry fallback and QUALITY=low for reduced detail. Check the bank and the three close views. Each built case should have one merged product mesh and one restricted light. Check all three catalogs without purchasing anything.

## Oxygen lounge

Run Blender 5.3 in background with --factory-startup --python-exit-code 1 --python tools/fidelity/oxygen.py and repeat with booth.py. Pack one model at a time with node tools/fidelity/pack.cjs --oxygen and --booth. Review the Cycles renders and copy oxygen.glb and booth.glb from work/fidelity to void-runner/assets/models/district. Both use the existing aisle finish. Keep the original seat, table and service heights and the procedural fallback. The back bar generates bottle profiles and a single non-emissive print sheet at runtime.

Use PODS=1 AISLE=1 LOUNGE=1 in tests/fitting-bay-browser.cjs with Nyx available. Repeat with QUALITY=low and BLOCK_LOUNGE=1. Check the talk and idle clips on the enabled actor. Compare from the hallway, both entry angles, the counter, the east corner and the shop after returning. The south liner is opaque on Medium and higher. Only hide meshes fully behind it with the player camera inside the lounge. Leave the open hallway and other cameras alone.

## District arcade

Run Blender in background with --factory-startup --python-exit-code 1 --python tools/fidelity/cabinet.py, then node tools/fidelity/pack.cjs --cabinet. Review work/fidelity/cabinet.png and copy the packed cabinet.glb into void-runner/assets/models/district. Keep the central opening aligned with the runtime screen and avoid placing geometry across the control deck. The Hotel artwork and game-specific controls stay in the scene.

Use PODS=1 AISLE=1 CABINETS=1 for tests/fitting-bay-browser.cjs. Repeat with QUALITY=low BLOCK_CABINET=1. Exercise each E prompt and verify that Exit Game returns focus to the same cabinet. Use the local server for game sessions.

## VR viewing strip

Generate tools/fidelity/concourse.py and tools/fidelity/cradle.py in separate background Blender processes with --factory-startup --python-exit-code 1. Pack each with node tools/fidelity/pack.cjs --concourse or --cradle. Review the previews in work/fidelity before copying the corresponding packed GLBs to void-runner/assets/models/district. The sloped display stays at its original pivot. Check the headset straps and six controller rings from the aisle and at the dock.

Use PODS=1 AISLE=1 STUDIO=1 with tests/fitting-bay-browser.cjs. Repeat with QUALITY=low BLOCK_STUDIO=1. Run tests/vr-booth-exit-browser.cjs, tests/tropical-fishing-browser.cjs and tests/vr-companion-close-browser.cjs separately with a local asset host. Verify the listed experiences, motion at both glass ends, exit, conversation, gaze and non-emissive flooring.

## District vestibule

Build tools/fidelity/leaf.py and tools/fidelity/reader.py separately with Blender in background mode using --factory-startup --python-exit-code 1. Run node tools/fidelity/pack.cjs --leaf and --reader separately, review the proofs and copy the packed GLBs from work/fidelity to void-runner/assets/models/district. The door logo must be upright on both sides of each pair. The reader display follows the sloped housing. Neither model owns collision or the trigger.

Use PODS=1 AISLE=1 PASSAGE=1 with tests/fitting-bay-browser.cjs, then repeat with QUALITY=low BLOCK_PASSAGE=1. Inspect the light masks, open doors, covered transition, returns and fallback. Check the private room separately with BRIEFING=1.

## Old Town street paint

Run node tools/fidelity/paint.cjs from the checkout with Playwright and Chrome installed. CHROME can point at a local executable. The offline script draws the original paths in pixel coordinates, applies deterministic wear and checks transparency margins after decoding. Copy work/fidelity/paint.webp to void-runner/assets/textures/ncz/paint.webp after review. Keep atlas rectangles, placement in world metres and the painter in sync. The two wall normals require opposite horizontal projection. Only the pigment is sampled at runtime.

Run PODS=1 AISLE=1 PASSAGE=1 MASONRY=1 with tests/fitting-bay-browser.cjs. Repeat with QUALITY=low BLOCK_PAINT=1. Check for bare masonry, working crossing and no orphaned light or decal planes. Compare both sides of the lane, the north opening and the view toward NULL.

## Side streets and visibility

Run node tools/fidelity/paint.cjs --lanes for the 20 additional plates. Review work/fidelity/lanes.webp before copying it into void-runner/assets/textures/ncz. Keep the transparent gutters. Enter the map facing each wall from the open side, check both ends of the piece and verify nothing overlaps a shutter, gate, support or another work. Check the old artist marks on the bare steel. Run the MASONRY check above with SIDE_ART=1 and repeat on Low with BLOCK_SIDES=1. Check the other two quarters separately.

For the ground lighting audit install pngjs under work/fidelity with npm install --prefix work/fidelity --ignore-scripts --no-audit --no-fund pngjs. Run node tools/fidelity/dark-spots.cjs reference.png view1.png view2.png using a normal street-out frame facing the crossed eye on exiting the District. Match settings, weather and time. Inspect flagged PNGs visually, then check controls, obstacles and NPC faces in motion. Keep scan overlays, menus, intentional lights-off controls and open spaceflight out of the comparison. Treat this as a shortlist for visual review. The game does no pixel reads or automatic exposure correction.

## Ground lighting from the arcade to the street

Set PODS=1 AISLE=1 CABINETS=1 PASSAGE=1 MASONRY=1 SIDE_ART=1 and run node tests/fitting-bay-browser.cjs. Repeat on QUALITY=low with BLOCK_CABINET=1 BLOCK_PASSAGE=1 BLOCK_PAINT=1 BLOCK_SIDES=1. Inspect the controls, reader recess, first crossed-eye view, koi, taxi and western opening in both directions. Compare normal and fallback sessions separately. Keep the fixture positions in districtLamps aligned with their housings when editing the environment. Retain separate comparisons by preset because Low omits the final sharpening stage.

## Side-alley floors and street spill

Run node --test tests/back-alleys.test.cjs tests/ncz-street-glow.test.cjs tests/crosswalks.test.cjs. Use the same browser checks as for the ground lighting above. The connector camera must see the actual textured floor from above. Look along both axes, down the north side lane, across toward NULL, out to the Avenue taxi and down the street toward Milked. A ray hit alone cannot detect a culled face. Check the image and computed face normals.

The small irradiance map uses a metre per texel. Its origin and extent cover Old Town, Avenue and Far South. The source rows are world X, world Z, radius, RGB weights and power. Retain the texture separately from reusable surface colors. Rebuild it from the new positions when moving street fittings or entrances. Preserve the cuts at the open stairwells. Use the active preset's reference image for visibility.
