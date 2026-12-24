# The Darknet District — Active AI Roadmap

## 24 Dec 2026 · Movie Studio overlay removed

The owner requested removal of the temporary clothing and face visors from both actors. The original cast uses the walking, turning, camera and staging changes from PR #903. The private models and recordings are unchanged.

## 22 Dec 2026 · Futuristic Bedroom American recast · release branch codex/chamber-dusk

The owner requested new voices and new dialogue for both bedroom characters. This supersedes the British casting in the Alpha 1.912 entry below. LUMA uses Chloe (1RgOAZT1cscKjTFOVVW6), a warm contemporary American delivery. Cleo uses Jenna (qFjcP4hHD9WIdODvuJOJ), a more casual, dry American voice. Both are ElevenLabs V3. The existing Nyx character and shared NPC voice registry remain untouched.

All 305 cues have new wording and recordings. Speaker assignments, triggers, shuffle groups, 21 exchanges and four overlay exchanges retain their IDs and order. The recast uses the existing R2 path with fresh content hashes. Release the script, recordings, manifest and cache version together. For rollback, the original files are in commit 1bf24069bc0ffaa834f137d3ed71ed55f97b5865. This branch also includes the Medieval Bedroom changes below.

## 22 Dec 2026 · Medieval Bedroom at dusk · codex/chamber-dusk

The previous Futuristic Bedroom release #900 went live as Alpha 1.912. Both character packs and all 305 voice hashes were verified. The owner authorized both bedroom updates for the next deployment.

The Medieval Bedroom now defaults to Dusk by the Hearth, a quiet 40-second instrumental loop. Off and Siege March remain available. The existing music bus lowers the score under dialogue. The recorded mono-positioned fly pass starts after 20–46 seconds and repeats at randomized 48–112 second intervals. Passes last 1.6–2.28 seconds. Speech or a hidden tab suppresses them. A quiet synthesized fallback covers unavailable audio. The two windows share separate halves of a single original 1448 × 1086 view of a bleak, smoke-filled town in assets/vr/scenery/chamber-dusk.jpg. The south-wall plank door between the desk and bookcase calls the existing Exit VR action. The exterior remains scenery. Other locations keep their music.

Chrome tests checked HRTF direction with reversed yaw, voice ducking and recovery, stopping music, cleanup, both views and Agnes's interactions. Physical headset listening remains open.

## 22 Dec 2026 · Futuristic Bedroom · release branch codex/luma-nyx

Direct visits start with LUMA at floor level. Both meshes measure 1.700 m from sole to crown at rest. Keep both at native scale without a platform or vertical hover. Explicit party selections still use the suite picker. Ask LUMA to invite a friend and interact again to accept or decline, or wait for an offer. Cleo is a new adult guest. The existing Nyx bartender keeps her name, voice and content. The visit is local to the player and resets on exit.

Medieval Bedroom release #899 is live on Alpha 1.910. Production verification matched all eight chamber scripts, both sealed packs and all 97 voice hashes. The owner authorized a separate Futuristic Bedroom release. Preflight passed 106 game tests and 66 API and save tests. The live catalog responded with HTTP 200 for the production origin.

- Implemented direct visits, invitation and departure, separate performances, 305 new voiced lines, independent idle behavior and the optional synchronized projection. Explicit companion visits and other bedrooms retain their existing casts.
- Follow up on dialogue timing, the annex entrance, facial masks, projection edges at close range, spatial mix and frame pacing on a desktop GPU and in a physical headset. Check both sealed packs and all 305 recordings after publication.

## 22 Dec 2026 · Agnes of Southwark · release branch codex/agnes-southwark

Implemented direct chamber visits with Agnes of Southwark, optional original parties, ten player choices, 97 recorded cues, room ambience and the optional medieval instrumental. Local Babylon and simulated controller checks passed. The static Londoner Female source uses procedural motion. See the matching handoff entry for the private pack and test setup.

Follow-up — verify tracked headset input, spatial voice and room mix on hardware, review garment movement through intermediate poses, retain the owner's RigModels permission record and verify sealed pack delivery with the private asset branch. Owner authorized production release.

## 23 Dec 2026 · Movie Studio animation alignment · local

- The newly supplied `AnimationsMF(3).zip` matches the private archive already packed for the studio. No new GLBs.
- All 20 compatible pairs are directed scenes. Watch and the M role are available for each one.
- Bed performances now centre on the mattress. Seated idle now uses the rehearsal stools. The single success and fail lines can play. See AI_HANDOFF.md.

## 22 Dec 2026 · Temporary studio actress cover removed · local

- The temporary clothing and face-covering overlay is removed. Studio idle, dialogue, voices and private packs are unchanged. See AI_HANDOFF.md.

## 22 Dec 2026 · Studio actress idle realism · local

- Actress 1 and Actress 2 now idle independently: separate timers, rates, gesture preferences, look targets and delayed conversational reactions. Between filming they may walk, sit, lean or return to their marks. Scripted takes still pause that idle and resume it afterward. Idle arms hang at the sides, and standing posture uses a relaxed weight shift instead of awkward crossed-arm or hand-to-face IK. See AI_HANDOFF.md. Headset and two-client playback remain unverified.

## 22 Dec 2026 · Studio pair alignment and seated idle · local

- Paired takes use one shared stage transform. Idle actors sit on the studio stools and look at the camera. See AI_HANDOFF.md. Private rig contact and a physical headset remain unverified here.

## 22 Dec 2026 · Studio M/F performances · local

- Directed takes offer watch, M role, a different scene, a repeat of the previous performance, and finish filming before every new take. The male actor steps aside when the player takes the M role. Idle watch performances can start without a new visit.
- Four reviewed pairs remain in the automatic rotation. Sixteen pairs stay excluded. 184 new scene lines are captioned and still need ElevenLabs audio. See [the motion review](STUDIO_ANIMATION_AUDIT.md). Physical headset and two-client playback are still unverified.

## 21 Dec 2026 · Castle Siege expanded grounds · local

The battlefield spans 96 by 110 meters. Attacker spawn and respawn moved from z=-27 to -43 along with the rack, ram and NPC starts. A new ridge shelters the camp. Towers and catapults keep their existing positions. The hub and field share the longer NPC approach. Verified spawn, sword pickup, movement and respawn in Chrome with local scripts.

## 21 Dec 2026 · Castle Siege catapult ammunition · local

Three stones per machine per round. Slots 0 and 1 remain the original attacker and defender catapults. Slot 2 is the west attacker catapult at (-22, -15.4). The hub infers the launcher from team and position, shares ammo and tracks separate reloads. Deploy the hub before the client. Chrome guest tests exercised all three launchers and their empty prompts. Shared tests cover concurrent launches, misses, range and empty machines.

## 21 Dec 2026 · Castle Siege exterior cover · local

The thirteen additional boulders now cluster at the original outcrop and across the attacker camp, leaving the gate approach open. Keep the rock arrays and NPC archery cover checks in the field and hub identical. Chrome guest tests confirmed arrows from the rampart stop at both camp groups. Route checks cover the tower tracks, central lane and equipment.

## 21 Dec 2026 · Castle Siege archery · local

Arrows deal 25 HP. The roster shows health separately from lives. Quick shots start at 26 m/s and full draws still reach 50 m/s. Tower collision uses local part dimensions, including the hinged bridge, since rendered child transforms may be stale. Guest Chrome checks with local field code verified four hits remove a life on both sides and arrows pass through gaps while planks block them.

## 21 Dec 2026 · Castle Siege tower defense · local

Solo and hub defenders treat the first tower displacement as a sighting. They take the stairs and cover the bridge, splitting when both towers advance. A lone defender prioritizes the most recent player push. Guest Chrome checks with the local field script verified a swordsman at both landings before arrival and a 35 HP hit on an unguarded player. Shared behavior was tested locally through the hub tests.

## 21 Dec 2026 · Castle Siege treasure objective · local

Castle Siege lives, NPC tower routes, defender archery and chest objective implemented locally. Solo Chrome and local hub tests cover objective completion, bow handoff and elimination. Requires both the game client and the multiplayer hub on release.

## 21 Dec 2026 · Studio cast and entrance · local

Studio entrance, independent idle motion, shared staging and dialogue mix tested locally in desktop Chrome. Review physical headset controls and close-up hand placement on different rig proportions before making claims about exact contact.

## 21 Dec 2026 · Classroom dialogue clarity · local

Classroom audio revision tested locally against Alpha 1.853. Keep classroom dialogue independent of furniture occlusion and retain the original student recording on Replay. Pending release.

## 2026-12-21 · Video Production Studio

- Local work adds four reviewed directed scenes to the existing studio, randomized casting offers, spectator and M viewpoints, camera controls, retakes, breaks, recovery and 336 recordings. The six original films retain all nine role options.
- [Motion audit and verification](STUDIO_ANIMATION_AUDIT.md) covers all 20 filename pairs. Remaining checks include a physical headset and simultaneous signed-in sessions. Keep the archive in the private licensed checkout and the original cast and voice assignments intact.

## 2026-12-20 · University classroom (local)

- Implemented the four seated personalities, hand selection, response branches, peer and ambient dialogue, lip and gaze motion, local settings, hub relay and 490 recorded lines. See AI_HANDOFF.md.
- Remaining work includes a full-body standing rig, additional seated gestures, a mixed-gender cohort if more actors are cast, and native headset and multi-client QA. Check the Japanese phrases and scene timing with a fluent reviewer in the private records. The 45,000-credit approval applies only to this classroom batch.

## 2026-12-20 · Interactive movie studio (local)

- Six comedies and nine roles, assistant director controls, spectator runs, 40 ambient exchanges, 20 interruptions, 21 paired reactions, and 15 success and 15 outtake verdicts. Three studio voices use spatial playback and facial timing. The separate lens feeds the set monitor.
- Studio rig pass completed locally. Three 20-joint skeletons use arm and leg IK, wrist and finger controls, head turns and speech targets. Added seated transitions on stools and paired celebration blocking. Original packages passed the in-game control matrix and numerical fit checks with the actors’ body surfaces hidden. Before release, review full visual fit, run headset and two-client checks and coordinate the licensed package release. Shared directing and recording export remain open.

## 2026-11-28 owner direction — District careers and jurisdiction

- **District home base.** Admin offers exclusive equipment and upgrades and more local side jobs. The District is a place to meet other players and find crew. Side jobs tell local stories and add a modest income. The Main Mission shows what is happening across the universe and stays optional once the player can leave Servo.
- **Civilian careers.** Players and NPCs take the same civilian work, including legal freight, smuggling, relay service and independent bounty hunting. Neither can take employment with The Function. Offer legal freight along the trip to the next Main Mission stop so players can earn a living while travelling or ignore the story and pursue their profession. Keep an illicit cargo option available. Legal freight pays less and is generally safer.
- **Jurisdiction.** The Function makes money through control. Its initial interdiction is a stop order or escort for station searches and questioning. Fees, fines and impounds are economic tools. Pirates mostly demand cargo. Escalating offenses lead to warrants, Function pursuit and independent bounty hunters. Outlying systems can be lawless or impose their controlling faction's rules.
- **WarFlying.** Players and NPCs collect sightings during flight and send them to the closest working relay. Relays broadcast recent sightings that can lead to NPCs and players. Pilots can support, ignore, oppose, repair or destroy infrastructure. An outage weakens future coverage while previous sightings age out. Later, allow players to choose sides in the two warring factions while preserving a neutral career.
- **First route.** Prototype one playable lane from the District on Servo to Tessaly Belt Anchorage using the existing Kestrel and warp flow. Offer legal and illicit freight, NPC civilian couriers taking both jobs, a Function stop with a station inspection option, and a repairable and destructible WarFlying relay. Keep the existing first Rook flight safe. Extend next to jurisdiction-aware ports and legal freight along story itineraries, then shared NPC/player tracking, bounty work and faction commitments. Keep tuning and unapproved details reversible.

## Status as of 2026-11-15 (supersedes the order below where it differs)

Done and live: ten pods, V1 (Phases 1-2), vestibule, NULL, arcade, character creator and gear, beginner campaign, Developer Studio foundation, Milked. **Next, in order:** Corporate District, then Zen Zephyr Temple (`THREE_LOCATION_EXPANSION.md`). **Blocked:** Blender via Higgsfield (`BLENDER_HIGGSFIELD.md`). The graphics direction is now the permanent AAA dark-cyberpunk, PC-only standard in `../VOID_RUNNER_ART_DIRECTION.md`. Details: "CURRENT DEVELOPMENT STATE — RESUME HERE" in `AI_HANDOFF.md`.

## Order of work as of 2026-11-12

Current state is the Start here section of [`AI_HANDOFF.md`](AI_HANDOFF.md). This file is only the sequence. Do not reopen finished November 11 items (ten pods, V1 device, vestibule checkpoint): they are on `main`.

1. Dolphins are on `main` ([#240](https://github.com/Smartsec916/the-darknet-district-site/pull/240)). Do not add crabs or a second dolphin pass.
2. **Let the four visual wins finish on their own branch.** [bc-8ae0a04a-9e48-58cf-9465-9f4d838cd39f](https://cursor.com/agents/bc-8ae0a04a-9e48-58cf-9465-9f4d838cd39f). Do not merge until the owner says so. Do not start reflections, shadows, new buildings, or WebXR in that branch. Leave the Sleeping Pod room and the music player alone.
3. **Wait for the owner's answers** in AI_HANDOFF.md "Open questions" before companion top-10 fixes, a noodle stand, a paid voice re-record, or the player part-assembler.
4. Later phases of the 10 Nov 2026 master specification, one at a time, each proposed before it is built. Phase 1 (vestibule) is done (`VESTIBULE_CHECKPOINT.md`).

**Updated:** 12 November 2026. October-era campaign milestones in `VOID_RUNNER_HANDOFF.md` are historical. Owner: GitHub `Smartsec916`.

## Milestone 0 — District-first entry (shipped)

PR **#212 merged on 11 Nov 2026** and later pull requests carried the runtime, pods, device, vestibule, arcade, and NULL. The checklist below is the original acceptance list. Items still unchecked are manual checks, not a reason to reopen #212.

- [x] Stage gated desktop/phone entry and coherent District integration in a draft branch.
- [x] Stage hairstyle asset GLBs with matching character fit metadata and browser catalog.
- [x] Sync root/static game entrypoints; restore guest/share security scripts.
- [x] Remove retired Void Runner Arcade listing without reverting current homepage.
- [x] Reconcile tests after November new-campaign mission reset and regenerate admin registry projection.
- [x] Pass latest GitHub CI Node, Python and Babylon stabilization smoke.
- [ ] Manually verify creator renders, available appearance controls apply, save/restoration works, and character picker precedes pod exit.
- [ ] Verify **every login/reconnect** returns to the player's own pod; pod reentry, private music, doors/vestibule, and street/interior loads.
- [ ] Test mobile gate (no game asset download), desktop and ROG Ally.
- [ ] Test guest login, account identity and saved progress against appropriate nonproduction services; verify Firebase/Render permissions.
- [ ] Audit SW cache BUILD, licensed assets and production dependencies; review diff against latest main.
- [x] PR #212 merged 11 Nov 2026. Later slices (runtime, pods, V1 device, vestibule, arcade, NULL) shipped on their own pull requests. Do not hold #212.
- [ ] Manual checks above are still open. New merges still need the owner's "push" / "pull it" and a look at the live site afterwards.

## Milestone 1 — District editor, interactions and world polish

- User-friendly editor panels for Locations, NPCs, Dialog, Missions; location-to-character selection, previews, published state, outfit compatibility, color options, animations/emotes, editable waypoint map/doors and movement/interaction presets.
- District interior: pods, VR Play room, store with Admin/Iris, meeting area. NULL nightclub is open (#238). Pod vending is flavour only. Street: NeoChinatown night haze, neon/rain, buildings and taxi.
- Vestibule checkpoint is in (#230). The V1 device is on L (#220); Camera, Gallery, messages, and friends are still placeholders. Editor panels are not built.
- Import supplied 3D assets safely and one at a time when required; maintain licensing/provenance and test performance.

## Milestone 2 — Multiplayer and social service (not automatically authorized for production)

- Automatic instance/server joining; Firebase-authenticated accounts and restricted guest behavior.
- Remote player model sync, handles/uniqueness, text chat, optional external voice, emotes, trading and basic moderation/security.
- Only enable after testing server authorization, cross-account isolation, no public share privilege and acceptable Render costs.
- Embedded device: Mission Log, social conversations/messages, news/feed, camera and future app marketplace with upgrade path. No fabricated live services.

## Milestone 3 — Missions and progression

- First missions entirely local to NeoChinatown/District; preserve NPCs but **do not reinstate legacy Mara/Vesper starting tutorial**.
- Ships become attainable by a **later approved mission**; scanner/scrambler, factions, bounty, radio and expanded planets remain later story features needing the owner's creative signoff.
- Keep story definitions distinct from active missions; zero new-campaign missions until approved.

## Cross-cutting safety / business

- User allows clearing **unfinished in-game shop inventory** when needed for a working early release. Preserve real storefront apps/merchandise, customer purchases/entitlements, Shopify integrations and music licensing.
- Keep `VOID_RUNNER_HANDOFF.md` for historical canon and `CLAUDE.md` / `AGENTS.md` for operational rules.
- No blanket merge of divergent old branches or outdated PRs. Always update `AI_HANDOFF.md`, run tests, bump game SW BUILD when relevant, and inspect deployment status rather than assuming success.
