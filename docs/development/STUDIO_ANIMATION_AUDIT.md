# Video Production Studio motion review

## Source and method

The supplied AnimationsMF.zip has 40 GLBs and 20 exact, case-sensitive pairs. Each table stem expands to the original names by appending M.glb and F.glb. No files were renamed. The archive stays at the root of the private asset checkout. Pages seals a single pack. The game loads it when the player opens the library.

All files have one animation. I evaluated parent transforms and sampled joint positions at 101 normalized phases per track. The last column records the pose geometry that informed selection. The seam is the largest sampled joint displacement from the last to the first frame across the two performers, rounded to centimetres at 31 cm upper-arm scale. Zero means under half a centimetre. A small position seam does not guarantee a continuous velocity. The player blends the last 160 ms or less into the start. Track counts refer to animated channels, not bone counts.

The source uses root.x and stretch joints. The existing camera operator and actors use Set_ joints. The development animation lab has a Mara fighting idle and slow clap on VR_Humanoid_v1. Neither that rig nor the seated classroom rig is a direct binding for these pairs. The four installed scenes drive the original Set_ rigs. A shared clock samples both tracks at 30 Hz. Each rig converts the targets to its own bind space and solves the limbs while retaining bone lengths. The camera operator remains independent. User-imported files use the separate stage doubles.

## Selected for directed takes

The scene names are new interpretations of the blocking. Both performers share one coordinate transform, scale and floor offset throughout a clip. Double agents uses the floor in front of the bed. The other three use the mattress. The original channels are not edited.

| Stem | Scene | M / F seconds | Seam cm | Observed blocking |
|---|---|---:|---:|---|
| Bodyguard | Double agents | 13.33 / 13.33 | 1 | Two upright figures with bent arms, offset shoulders and small scanning movements |
| De | The last train | 4.23 / 4.23 | 18 | Reclining figures turned toward each other, larger endpoint change handled by the loop blend |
| Read | The alibi | 10 / 10 | 1 | Two low, propped poses, with one hand near the face and the other performer on their elbows |
| Slide | The argument | 10 / 10 | 1 | Opposing reclined poses, heads far apart, restaged as a silent disagreement |

## Excluded from the automatic selection

All pairs decode. These are suitability and contact limitations. No action was inferred from a filename alone. The first group uses equal track durations with 21 channels per role. The second group would require a timing or contact edit before inclusion.

| Stem | M / F seconds | Seam cm | Reason |
|---|---:|---:|---|
| Arch | 13.33 / 13.33 | 2 | Inverted supported pose, crossed limb paths |
| Atten | 4.47 / 4.47 | 1 | Kneeling head and standing pelvis in close contact |
| Bridge | 16 / 16 | 2 | Horizontal torso supported between the other performer's knees and hands |
| Cowgirl | 30 / 30 | 1 | Overlapping hip trajectories |
| Drill | 13.33 / 13.33 | 3 | Opposing horizontal bodies with close head and hip paths |
| Manpump | 8.90 / 8.90 | 5 | Inverted support with close head and hip paths |
| Oyster | 16 / 16 | 2 | Hip centres only 10 to 14 cm apart |
| Rear | 13.33 / 13.33 | 1 | Aligned low torsos with ambiguous contact and support |
| Screw | 13.33 / 13.33 | 2 | Crossed legs and overlapping lower-body motion |
| Sky | 1.97 / 1.97 | 0 | Inverted torso and balancing support need a separate contact solve |
| Victory | 13.33 / 13.33 | 3 | Raised legs and intersecting upper-body paths |
| Peepshow | 4.47 / 1.47 | 1 | Offset prone poses, unequal cycle lengths |
| Ride | 1.30 / 13.33 | 1 | Stacked figures with a tenfold speed difference |
| Rodeo | 13.33 / 20 | 1 | Overlapping hips and 21 versus 19 channels |
| Roughbj | 2.67 / 3 | 3 | Kneeling contact with different loop lengths |
| Therapy | 7.47 / 10.47 | 1 | Reclining and upright figures with incompatible support heights and cycle lengths |

All files have 21 animated channels except RodeoF.glb. The optional local ZIP picker remains available separately. Local imports have not been curated by the installed-library filter.

## 22 Dec 2026 recheck

The same 40 files were measured again. Each name is an exact stem plus `M` or `F`. All 20 pairs decode. Bodyguard, De, Read and Slide still have matching durations and 21 channels. The other sixteen stay excluded for the reasons in the table above. This pass also measured fitted hip separation: Cowgirl, Oyster and Rodeo stay near 10 cm, which is contact blocking, not a reason to add them. Peepshow, Ride, Rodeo, Roughbj and Therapy still have unequal role lengths. RodeoF still has 19 channels.

Directed casting now offers Watch both actors, Participate in the M role, Select a different performance, Repeat the previous performance and Finish filming before each new take. On the M role the male cast member stands at the left mark and the player camera follows the M track. Scene-specific captions are in `vr-studio-script.js`. They are not recorded yet.

The source pairs share one centimetre origin. Playback now keeps that pairing: one unit scale from both arms, one floor from the lowest joint, one stage anchor and yaw, then each cast rig converts the shared world targets through its own `0.667` or `0.695` scale. Idle uses the stool seats behind the marks.

## Current verification

Chrome with local scripts exercised the entrance, F prompt, four directed takes in Watch and M modes, camera feed and return to normal activities. The private archive test checks relative joint distances on every sampled frame before retargeting. The rigs have different proportions, so end contacts may vary.

## Earlier verification

Local Chrome exercised all four directed scenes in both roles with accelerated dialogue. Both performers changed joint positions in every scene. The feed was active for all four. The test checked return to normal activities, set interruption, a break, retake, a changed cast and a second visit. A separate run confirmed new director audio. The 1.45-second sampling windows measured roughly 6 ms between browser animation callbacks, which is not a headset frame-time benchmark. The suite also exercised isolated game instances, the studio controller adapter and a simulated WebXR runtime. Physical headset comfort, exhaustive visual inspection of every frame and concurrent signed-in multiplayer playback remain unverified.
