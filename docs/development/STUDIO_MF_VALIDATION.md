# Studio M/F validation

23 December 2026 · local branch cursor/studio-mf-alignment-173a

`AnimationsMF(3).zip` matches the private archive byte for byte. Placement hashes and durations are unchanged. All 20 pairs are directed scenes with Watch and M-role playback. Bed takes now centre at `z=3.42` on the mattress rather than the sheet mark at `z=3.2`. Seated idle now walks to the stools at `z=1.72`. Chrome checked shared parents, zero local offsets, hip spacing against the placement guide, and skinned mesh centres on the set. The 22 December contact table below was measured on the earlier sheet mark and is retained as the previous contact record.

22 December 2026 · local branch codex/studio-motion-review

The Chrome and NullEngine notes below were recorded while a temporary clothing and face overlay was still attached. That overlay was later removed; the original cast packs are unchanged.

## Scope

All 40 source hashes match the JSON and measurements CSV. All 43 diagram PNGs decoded. The 600 printed coordinates on pages 34–53 agree with the quarter-point CSV to the guide’s 0.1-unit precision. The pasted JSON and the scratch file parse identically. The drawings supply no placement inputs.

Babylon 8.26.0 loaded all source clips. The audit evaluated each translation and quaternion track at its own frame rate and compared root.x world positions to (−x, y, z). Largest JSON position error was below 0.001 file units, rotation error below 0.000017 radians and duration error below 0.000034 seconds. The quarterly CSV reaches 0.011 file units of position error. The full translation key spans differ from measurements.csv by up to 0.029 units. See the [full extrema](STUDIO_MF_TRAVEL.csv) and [source checks](STUDIO_MF_SOURCE.csv). The latter records paired distance and the larger of the two 3D position errors. Rows with a percent sign use CSV clocks. Other rows use JSON clocks.

## Placement and timing

The pack has no skinned characters, furniture metadata, real-world unit declaration or evidence of intended looping. Source root.x rest Y reads about 133.4344. The JSON reference denominator is 133.44. The Set_Root rest heights after floor alignment are 0.83375 and 0.86875 m. Their mean 0.85125 gives one travel factor of 0.00637927158 m per file unit. The two character scales remain 0.667 and 0.695. Actor one follows M and actor two follows F. Participation still moves the first actress to her spectator mark.

The previous studio importer normalized both durations to one phase and scaled by arm span and an extra fit multiplier. It also searched for a matching start pose and eased back to the first frame. None of these operations are used for hash-matched packs. The raw parser reflects X once, keeps both authored paths, and uses the rig parent inverse and the bind-length IK chains. Babylon’s loader root stays intact. Adding the reference coordinates, reflecting imported keys again, or subtracting separate first poses would misplace the pair. The crowd phase randomizer and single-figure hip rebasing are bypassed.

Use Paired takes after confirming adult access. All twenty require manual selection. An installed archive depends on the existing private build step. Local import accepts the original ZIP. The timing controls are per take in memory. Equal duration does not prove a clean loop. Fourteen equal pairs initially cycle. De holds at its end. Peepshow, Ride, Rodeo, Roughbj and Therapy default to holding the shorter clip and stopping at the long end. The comparison table enables shorter repetition for those five because the reference samples assume it. Both modes passed the shared-clock check. Repeating the whole set is independently selectable.

## Contact and appearance

The room plan generated 166 boxes. The metal floor ends at Y = 0, stool tops at 0.51 and the couch at 0.58. Mattress linen ends at 0.775, with the folded drape centered at 0.795 and the nominal bed support at 0.81. The stools are for seated idle. No pair was inferred to require a stool or couch from its name.

### Rendered follow-up

The isolated Chrome WebGL test built the actual Movie Studio via VoidVRSuiteEnvironments.build, including the tripod, softbox, ring light, flight case, room batches, operator, original Set_ packs and existing cover. It used low quality with a test camera, local asset routing and a simulated update clock. It imported the original ZIP through the file chooser. Each take advanced through its full duration with alternating views at 0, 25, 50, 75 and just before 100 percent. The default hold policy was used for mismatches. The separate acceptance table below tests the reference repeat policy.

The player centers the combined joint travel envelope and turns the shared anchor. Bodyguard faces the production camera. Atten uses the floor with one standing ankle solve. Both have zero measured floor error to four decimal places at the five samples. The other eighteen use the bed. The player samples the actual batched linen and drape triangles on a 1 cm grid. It uses sparse skinning and rigid overlay checks to solve one shared lift, followed by limited hand and foot IK. Read and Slide retain wrist and foot angles while reaching. Their longer reach band is a runtime staging choice, not a reference measurement.

[Rendered contact results](STUDIO_MF_CONTACT.csv) record minimum skin clearance (gap), minimum skin world Y (low), minimum rigid overlay clearance (cover) per performer in metres, and average update time in milliseconds over each preceding interval (zero at start). A negative clearance indicates penetration. All 100 sampled frames had at least one contact across the pair within 1 cm of the sampled surface. The worst penetration was 5.3 mm. The independent check uses the full CPU-skinned meshes against the same height field. Median interval update cost was 3.21 ms and the largest interval mean was 4.42 ms. GPU rendering and the file load are excluded.

| Take | Surface | Closest pair contact range (mm) | Largest individual distance to surface including cover (mm) |
|---|---|---:|---:|
| Arch | Bed | 0.0 to 0.0 | 135.8 |
| Atten | Floor | 0.0 to 0.0 | 0.0 |
| Bodyguard | Floor | 0.0 to 0.0 | 0.0 |
| Bridge | Bed | -0.8 to 0.0 | 261.3 |
| Cowgirl | Bed | 0.0 to 0.0 | 3.7 |
| De | Bed | -4.9 to -0.3 | 14.4 |
| Drill | Bed | -1.8 to -0.9 | 300.7 |
| Manpump | Bed | -1.7 to -1.6 | 297.2 |
| Oyster | Bed | -1.4 to 0.0 | 14.6 |
| Peepshow | Bed | -5.3 to -2.0 | 36.0 |
| Read | Bed | 0.0 to 0.0 | 2.5 |
| Rear | Bed | 0.0 to 0.0 | 1.9 |
| Ride | Bed | 0.0 to 0.0 | 4.9 |
| Rodeo | Bed | 0.0 to 0.0 | 102.5 |
| Roughbj | Bed | 0.0 to 0.0 | 54.3 |
| Screw | Bed | -1.8 to -0.1 | 43.3 |
| Sky | Bed | -1.8 to -1.1 | 148.2 |
| Slide | Bed | 0.0 to 0.0 | 8.0 |
| Therapy | Bed | 0.0 to 0.0 | 155.5 |
| Victory | Bed | -1.7 to -1.6 | 302.0 |

The closest pair contact measures support against the environment. It does not prove both people are supported, that their limbs are anatomically correct or that their bodies never intersect. Several poses rely on the other performer or a rigid garment. Bridge, Drill, Manpump, Sky and Victory in particular remain preview quality. All sixteen extra takes remain manual, outside the four scripted choices. The source pack specifies no contact constraints. No guarantee is made about intermediate frames or loop seams.

The first render showed a floor-to-bed interpolation carrying actors through the bed. Manual changes now dip to black for 0.32 s, changing both poses at the midpoint. Rendered sequences include Atten to Bodyguard, Bodyguard to Bridge and Cowgirl to De. The idle run sampled independent gesture timing, gaze values, sitting and return from playback. It also used controlled beat times and stool destinations for repeatable inspection. Both pelvis pivots reached the stool coordinates within 3 mm. The unchanged face covers obscure eye and lip details. Gaze and blink controls were verified numerically, not visually through the masks.

Run `node tests/vr-studio-mf-browser.cjs` with the three private inputs below, Playwright and Chrome. VR_TEST_GAME_ROOT may point to a complete void-runner directory for local props and textures. Captures are private and stay under ignored work/. No images or licensed files belong in Git.

## Runtime evidence

The matching private rigged-cast export and camera operator passed the skin, material and voice tests. A separate older private checkout has different material names and fails the appearance fixture. No packs were edited. The private test checks both original parents, scales, position, yaw, material identities and facial channels. The mounted NullEngine run exercised the studio cover, menu, local ZIP import, Bodyguard → De, watch → participate → watch and disposal. A 1,800-tick sample cost about 0.056 ms per update for the studio callback on this machine, excluding rendering, asset loading, GPU skinning and headset overhead. This does not establish an FPS budget.

To rerun, set VR_STUDIO_MODELS to the directory containing the three matching private packs, VR_STUDIO_ARCHIVE to the source ZIP and VR_MF_REFERENCE to the JSON. Run `node --test tests/vr-studio*.test.cjs`. The private checks skip when inputs are absent. The browser run is an isolated room test. No physical headset, full campaign session or production account checks were performed.

## Acceptance table

Expected and actual are M–F root distances in file units, with actual divided by the common travel factor. Source error is the greater of the two source root errors. Thresholds are 0.5 for source and 2 for rig distance. Anchor checks cover common parent and zero local position and rotation in watch mode. Clock checks compare both resulting world pivots to one direct 60-second evaluation after suspension and 600 updates. Pass applies only to those numerical tests.

| Set | % | Expected | Actual | Source error | Anchor | 60 s | Result |
|---|---:|---:|---:|---:|---|---|---|
| Arch | 0 | 52.002 | 52.0024 | 0.0005 | PASS | PASS | PASS |
| Arch | 30 | 51.465 | 51.4650 | 0.0005 | PASS | PASS | PASS |
| Arch | 60 | 50.509 | 50.5097 | 0.0005 | PASS | PASS | PASS |
| Arch | 90 | 51.765 | 51.7656 | 0.0005 | PASS | PASS | PASS |
| Atten | 0 | 65.201 | 65.2013 | 0.0007 | PASS | PASS | PASS |
| Atten | 30 | 65.169 | 65.1695 | 0.0007 | PASS | PASS | PASS |
| Atten | 60 | 65.235 | 65.2350 | 0.0004 | PASS | PASS | PASS |
| Atten | 90 | 66.017 | 66.0169 | 0.0005 | PASS | PASS | PASS |
| Bodyguard | 0 | 52.732 | 52.7319 | 0.0007 | PASS | PASS | PASS |
| Bodyguard | 30 | 52.205 | 52.2054 | 0.0006 | PASS | PASS | PASS |
| Bodyguard | 60 | 51.288 | 51.2876 | 0.0005 | PASS | PASS | PASS |
| Bodyguard | 90 | 52.5 | 52.4994 | 0.0005 | PASS | PASS | PASS |
| Bridge | 0 | 52.221 | 52.2211 | 0.0006 | PASS | PASS | PASS |
| Bridge | 30 | 51.986 | 51.9859 | 0.0006 | PASS | PASS | PASS |
| Bridge | 60 | 51.626 | 51.6267 | 0.0005 | PASS | PASS | PASS |
| Bridge | 90 | 52.114 | 52.1139 | 0.0007 | PASS | PASS | PASS |
| Cowgirl | 0 | 20.779 | 20.7800 | 0.0005 | PASS | PASS | PASS |
| Cowgirl | 30 | 11.994 | 11.9939 | 0.0004 | PASS | PASS | PASS |
| Cowgirl | 60 | 23.662 | 23.6615 | 0.0006 | PASS | PASS | PASS |
| Cowgirl | 90 | 12.197 | 12.1971 | 0.0004 | PASS | PASS | PASS |
| De | 0 | 135.964 | 135.9636 | 0.0007 | PASS | PASS | PASS |
| De | 30 | 127.6 | 127.6005 | 0.0006 | PASS | PASS | PASS |
| De | 60 | 127.6 | 127.6005 | 0.0006 | PASS | PASS | PASS |
| De | 90 | 127.6 | 127.6005 | 0.0006 | PASS | PASS | PASS |
| Drill | 0 | 68.582 | 68.5824 | 0.0006 | PASS | PASS | PASS |
| Drill | 30 | 68.842 | 68.8413 | 0.0005 | PASS | PASS | PASS |
| Drill | 60 | 69.418 | 69.4184 | 0.0004 | PASS | PASS | PASS |
| Drill | 90 | 68.69 | 68.6906 | 0.0006 | PASS | PASS | PASS |
| Manpump | 0 | 77.07 | 77.0698 | 0.0004 | PASS | PASS | PASS |
| Manpump | 30 | 77.398 | 77.3982 | 0.0005 | PASS | PASS | PASS |
| Manpump | 60 | 78.495 | 78.4959 | 0.0005 | PASS | PASS | PASS |
| Manpump | 90 | 77.265 | 77.2648 | 0.0006 | PASS | PASS | PASS |
| Oyster | 0 | 15.634 | 15.6335 | 0.0005 | PASS | PASS | PASS |
| Oyster | 30 | 15.157 | 15.1574 | 0.0005 | PASS | PASS | PASS |
| Oyster | 60 | 14.428 | 14.4271 | 0.0006 | PASS | PASS | PASS |
| Oyster | 90 | 15.417 | 15.4167 | 0.0003 | PASS | PASS | PASS |
| Peepshow | 0 | 42.509 | 42.5081 | 0.0004 | PASS | PASS | PASS |
| Peepshow | 30 | 42.546 | 42.5453 | 0.0005 | PASS | PASS | PASS |
| Peepshow | 60 | 42.334 | 42.3333 | 0.0007 | PASS | PASS | PASS |
| Peepshow | 90 | 42.145 | 42.1448 | 0.0004 | PASS | PASS | PASS |
| Read | 0 | 63.993 | 63.9934 | 0.0006 | PASS | PASS | PASS |
| Read | 30 | 64.014 | 64.0149 | 0.0007 | PASS | PASS | PASS |
| Read | 60 | 64.053 | 64.0529 | 0.0006 | PASS | PASS | PASS |
| Read | 90 | 63.997 | 63.9970 | 0.0006 | PASS | PASS | PASS |
| Rear | 0 | 62.323 | 62.3237 | 0.0004 | PASS | PASS | PASS |
| Rear | 30 | 61.814 | 61.8147 | 0.0005 | PASS | PASS | PASS |
| Rear | 60 | 60.879 | 60.8789 | 0.0005 | PASS | PASS | PASS |
| Rear | 90 | 62.092 | 62.0909 | 0.0006 | PASS | PASS | PASS |
| Ride | 0 | 67.242 | 67.2421 | 0.0006 | PASS | PASS | PASS |
| Ride | 30 | 66.827 | 66.8269 | 0.0005 | PASS | PASS | PASS |
| Ride | 60 | 64.306 | 64.3063 | 0.0005 | PASS | PASS | PASS |
| Ride | 90 | 63.739 | 63.7404 | 0.0006 | PASS | PASS | PASS |
| Rodeo | 0 | 16.896 | 16.8956 | 0.0005 | PASS | PASS | PASS |
| Rodeo | 30 | 16.085 | 16.0845 | 0.0004 | PASS | PASS | PASS |
| Rodeo | 60 | 15.077 | 15.0768 | 0.0004 | PASS | PASS | PASS |
| Rodeo | 90 | 16.511 | 16.5106 | 0.0004 | PASS | PASS | PASS |
| Roughbj | 0 | 119.504 | 119.5037 | 0.0006 | PASS | PASS | PASS |
| Roughbj | 30 | 119.503 | 119.5034 | 0.0006 | PASS | PASS | PASS |
| Roughbj | 60 | 119.503 | 119.5037 | 0.0006 | PASS | PASS | PASS |
| Roughbj | 90 | 119.504 | 119.5036 | 0.0006 | PASS | PASS | PASS |
| Screw | 0 | 44.196 | 44.1956 | 0.0006 | PASS | PASS | PASS |
| Screw | 30 | 44.006 | 44.0059 | 0.0006 | PASS | PASS | PASS |
| Screw | 60 | 43.674 | 43.6736 | 0.0005 | PASS | PASS | PASS |
| Screw | 90 | 44.112 | 44.1117 | 0.0005 | PASS | PASS | PASS |
| Sky | 0 | 75.838 | 75.8382 | 0.0006 | PASS | PASS | PASS |
| Sky | 30 | 75.908 | 75.9089 | 0.0006 | PASS | PASS | PASS |
| Sky | 60 | 75.903 | 75.9025 | 0.0007 | PASS | PASS | PASS |
| Sky | 90 | 75.833 | 75.8340 | 0.0007 | PASS | PASS | PASS |
| Slide | 0 | 49.376 | 49.3761 | 0.0005 | PASS | PASS | PASS |
| Slide | 30 | 49.803 | 49.8026 | 0.0006 | PASS | PASS | PASS |
| Slide | 60 | 51.092 | 51.0921 | 0.0005 | PASS | PASS | PASS |
| Slide | 90 | 52.097 | 52.0970 | 0.0005 | PASS | PASS | PASS |
| Therapy | 0 | 65.869 | 65.8687 | 0.0005 | PASS | PASS | PASS |
| Therapy | 30 | 66.579 | 66.5785 | 0.0005 | PASS | PASS | PASS |
| Therapy | 60 | 66.721 | 66.7210 | 0.0005 | PASS | PASS | PASS |
| Therapy | 90 | 65.437 | 65.4366 | 0.0003 | PASS | PASS | PASS |
| Victory | 0 | 51.452 | 51.4523 | 0.0005 | PASS | PASS | PASS |
| Victory | 30 | 51.636 | 51.6354 | 0.0005 | PASS | PASS | PASS |
| Victory | 60 | 52.084 | 52.0846 | 0.0005 | PASS | PASS | PASS |
| Victory | 90 | 51.527 | 51.5272 | 0.0006 | PASS | PASS | PASS |
