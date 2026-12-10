# IronEye Drones: one model, one place to change it

On 10 Dec 2026 the owner supplied a robot guard model, named it **IronEye Drones Tier 1** ("This is going to be robot tier 1", "IronEye Drones Tier 1"; IronEye Drones are The Function's units in his Origins story, `static/origins/index.html`), and asked for it to replace every generic security robot in the game, and to be the default for robots made from now on. This page says where the model is used, how it is wired in, how to change it, and what was left alone on purpose.

![Corporate District checkpoint](robots/corporate-checkpoint.jpg)
![High Quay freight customs](robots/high-quay-customs.jpg)
![North Gate](robots/north-gate.jpg)

## Where the robots are

Every humanoid security robot in the game is made by one function, `VoidCorporateActors.buildRobot` (`void-runner/corporate-actors.js`). All of them now wear the model. The same day the owner added two places that had human guards ("The office mission", "The north gate", "Replace them too"): they are the last two rows.

| Place | Robots | Built by |
|---|---|---|
| Corporate District (HQ door, checkpoint, service entrance, plaza and alley patrols) | 3 / 4 / 5 / 6 on Low / Medium / High / Ultra | `corporate-build.js` |
| Function Gate, west end of the Avenue | 2 (1 on Low) | `ncz-gates.js` |
| High Quay City, freight customs | 6 | `high-quay.js` |
| High Quay warehouse area (inspection gate, warehouse door, return customs) | 14 | `high-quay.js`, `quay-freight-art.js` |
| Freight sea span, inspection gate | 4 | `high-quay.js` |
| Return causeway, west end customs | 4 | `quay-freight-art.js` |
| North Gate (Old Town side and Avenue side) | 4 (2 on Low) | `ncz-quarters.js` (`guard:'robot'`), `ncz-gates.js` |
| The office mission (Mission 006, Veyra's office): the two armed patrols | 2 | `main-story.js` (`figure:'robot'`), `zones.js`, `zone-integration.js` |

That is 41 robots on High (37 to 42 across the quality presets). The rail-station robot posts stay switched off (the owner, 7 Dec 2026: `ROBOTS.rail` in `high-quay.js`); if they are switched back on they wear the model with no further work.

## How it is wired

- **The registry.** `VoidCrowd.robots` in `void-runner/crowd.js`: `standard` names the default robot (`npc-robot-guard`), `models` lists every robot model with a name and height. `VoidCrowd.robotModel(look)` returns the asset to load: the look asked for, or the standard one. No other script names the model file (`tests/robot-guard.test.cjs` checks this).
- **The builder.** `buildRobot({…, look})` still builds the old box robot first (it shows while the model downloads, or if the download fails), then puts the model on, plays its clips through the same crowd controller every other figure uses, and hides the box robot. `look` is optional: leave it out and the robot is the standard one.
- **Behaviour is unchanged.** Posts, patrol routes, the "State your business." challenge, detection, collision boxes and what each robot looks at are the same code as before. The model only reads them: it walks while its robot is being moved, idles otherwise, and turns its head toward whatever the old robot's head tracked.
- **Cost.** One copy of the geometry, material and textures is shared by every robot; each robot has its own skeleton, so they animate independently. A robot further than 70 m from the camera stops animating; between 28 m and 70 m it animates every third frame (the crowd's existing distance control). The model loads in the background and is fetched once per session.
- **Armed robots in missions.** `zones.js` `FIGURES` has a fourth figure, `robot` ("IronEye Drone"), beside the security guard, mercenary and enforcer; the Mission Editor's figure list offers it. It fights by the same rules (sight, shots, health, patrol routes). Its old built body stays as the invisible hit boxes; the model walks on patrol, raises its aim when alerted and stops when it is down. The server's copy of the figure list is `void_runner_live_content.py` `ZONE_DEFAULT`: the Mission Editor can save a robot figure only once the backend has that change.
- **Robot gates.** A gate with `guard:'robot'` (`ncz-quarters.js`) is guarded by robots; `guard:'function'` is the Function's gate and builds the same robot; `guard:'private'` is the human security contractor.
- **Robot tiers.** `robots.models[id]` records the owner's name, line and tier (this model: IronEye Drone Tier 1, line IronEye Drones, tier 1). The name is his; no story about IronEye was written or changed here, and the on-screen "SECURITY ROBOT: State your business." line is unchanged. The flying patrol drones are a different thing and keep their shape. It is a label for the robot line-up, separate from the NPC awareness tiers 1/2/3 in the NPC Editor. Later tiers are added as further entries.
- **NPC Editor.** The model picker has a **Robots** group and a **Use the standard robot** button (`npc-made.js` `standardRobot()`, `npc-editor.js`). A robot made there is an ordinary made NPC: routes, schedules, dialogue and animation steps work as for any figure.

## The rifle

The owner, 10 Dec 2026: "Give the robots a rifle". Every robot built by `buildRobot` carries the game's own rifle model (the one on the District gun shop's wall, `assets/models/district-interior/district_shop_gun_rifle.glb`, tinted dark gunmetal) in its right hand. It is one more entry in the registry: `VoidCrowd.robots.models[id].held` gives the model, the hand joint, where it sits in the hand, and where the barrel ends while aiming. One copy of the rifle's geometry is shared by all robots.

- Standing or walking, the robot carries it low at its side, muzzle down. Aiming (the office mission's armed robots when alerted), it is level in both hands and points where the robot faces; the muzzle flash is at the barrel's end.
- The placement numbers were solved against the aim clip so the rifle is level in that pose. A different robot model or rifle needs its own numbers.
- A robot model with no `held` entry is unarmed, and `r.unarmed=true` on a built robot leaves its hand empty: the rifle is a default, not a rule.

![Armed robots in the office: carrying and aiming](robots/office-armed-robot.jpg)

## The model

- File: `void-runner/assets/models/crowd/npc-robot-guard.glb`, 3.2 MB, kept on the Cloudflare asset store (listed in `void-runner/asset-manifest.json`, not in git). `npm test` downloads it.
- Source: the owner's Tripo model on the Mixamo skeleton (65 joints, the same skeleton the crowd uses, so no joint renaming at runtime). Licence note: `docs/VOID_RUNNER_ASSET_LICENSES.md`.
- 2.0 m tall (the file arrived 0.98 m), feet on the ground, facing the same way as the crowd figures. 20,479 triangles, one material, 2048 px colour map, 1024 px normal, roughness/metal and glow maps. The glow map (visor, chest and joint lights) was made from the colour map: the file arrived without one. Metal is set to 0.6: fully metal, it was nearly black in the game's dark streets.
- 26 clips: idle, talk, walk, run, look, watch, interact, aim (level, up, down), shoot, hit, duck, and the crowd's floor poses.

### Rebuilding it

```
cd tools/animation-pipeline
python3 prepare_robot_guard.py TRIPO.glb PREPARED.glb 2.0
python3 build_imported_character.py -- characters/npc-robot-guard.json BUILT.glb --source PREPARED.glb --crowd CROWD --rest CROWD/fixer-01.glb
python3 prepare_robot_guard.py --finish BUILT.glb npc-robot-guard.glb
python3 make_floor_poses.py npc-robot-guard.glb
```

Then put the file in `void-runner/assets/models/crowd/`, publish it with `npm run asset:publish`, and run `node tools/npc-clip-index.cjs` and `node tools/admin-inventory.cjs`. `build_imported_character.py` needs Blender's Python (`pip install bpy`). What `CROWD` must hold is in the header of `prepare_robot_guard.py`.

Two additions to the shared pipeline came out of this: clips taken from `fixer-01.glb` (`fx-*` in `clips.json`), and `restFromSource` for a clip whose source file is bound in an A-pose (the run).

## Changing the robot later

- **A different standard robot:** add the model to `robots.models` and its clip list to `clips` in `crowd.js`, then change `robots.standard`. Every place above follows.
- **A different robot in one place:** pass `look:'<model id>'` to `buildRobot` there.
- **A robot NPC with a name, route or dialogue:** make it in the NPC Editor.

The standard robot is a default, not a rule: nothing rejects another model.

## Left alone on purpose

| What | Why |
|---|---|
| The pale, switched-off service robots on the Nexus homeworld (`planets.js`) | A story-specific look, part of that world's set. |
| Kitchen robot arms in PLUG & PLAY (`low-quay-club.js`) | Machinery, not a humanoid guard. |
| Patrol drones and security cameras | Not humanoid; they keep their own shapes. |
| Human guards at the other private gates (Port Customs, East, South, Far South) and the Mission Editor's human figures (security guard, mercenary, enforcer) | People, not robots. The owner named the North Gate and the office mission for replacement; the others were not named. |
| Iris, companions and every named character | Not generic robots. |

## Known limits

- The Tripo model itself has no weapon; the rifle is a separate model hung on its hand (see "The rifle" above). A robot made in the NPC Editor from this model is an ordinary NPC and is not given the rifle.
- If the owner has published his own copy of the Awakening tree from the Mission Editor, that copy decides Mission 006's guards; there the figure is changed with the editor's figure list (IronEye Drone).
- It has no mouth, so the NPC Editor's lip-sync panel reports it as incompatible; a robot's lines show as text and can play as audio.
- The box robot is still in the code as the fallback while the model loads. On a failed download a robot keeps the old look instead of vanishing.
- Not measured on the ROG Ally or any real graphics card from the development sandbox (software rendering only), and not checked in a two-player session: robots are run by each player's own game from the same rules, and no multiplayer code changed.

## Tests

- `tests/robot-guard.test.cjs` (part of `npm test`): the registry, that only the registry names the model, who calls the builder, the model file itself (height, joints, clips, maps, size, manifest), the editor group and button, and the exclusions above.
- `tests/robot-guard-browser.cjs [low|medium|high]`: in the running game, every Corporate robot wears the model, stands 2 m on the ground in its idle stance, shares geometry and material, idles and walks, freezes at distance, still challenges the player, is released on leaving, and the Function Gate guards wear it.
