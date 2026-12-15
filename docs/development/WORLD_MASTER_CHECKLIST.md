# Void Runner development checklist

Verified public baseline on 14 December 2026 is Alpha 1.726, main bff67549c (#863). Track one implementation per requirement. A tick means a specific delivered milestone has recorded evidence. Open items include earlier work needing a repeat or a broader pass. The [mission and asset ledger](VISUAL_FIDELITY_ROADMAP.md), [art standards](../VOID_RUNNER_ART_DIRECTION.md), [roadmap](AI_ROADMAP.md) and [handoff](AI_HANDOFF.md) are part of this checklist. Record the exact commit, tests, visuals, measured limits and next task after each stage.

The [visual coverage index](WORLD_FIDELITY_COVERAGE.md) maps 648 source entries from four distinct attachments to 568 checks. Use it alongside sections 02 and 03. Later specific instructions and the release boundary in this checklist govern conflicts.

## 01 · Audit and release boundaries

- [x] Reconcile branch history, District-first direction, lore, missions, editor inventory, property and encounter systems and voice ownership before adding parallel features. The two progressive-overhaul pastes are identical.
- [ ] Reconcile any later queued briefs with this list before shipping their dependencies. Two older Development Queue summaries refer to separate NPC work. Check its actual integration and tests before reusing it. Never treat an assistant update as a new owner instruction.
- [ ] Keep full prompt coverage across the initial lab, progressive overhaul, continuous graphics, Low Quay brief, gameplay, residency, visual follow-ups, balancing and media. Record any unavailable specification as blocked rather than inferring story facts.
- [ ] Preserve accounts, permissions, saves, campaign, skirmishes, scripted routes, NPC identities, lore, inventory, missions, cinematics, controllers, desktop and VR. Keep the pod introduction and music player intact. Leave merchandise and real payments alone. Licensed assets stay sealed. Paid generation requires authorization.
- [ ] For each release, check exact diff and generated projections, local and CI regressions, walkable prompts, graphics presets, creator, pod, account/save and production API compatibility. Stage API before clients where relevant. Verify preview, merge only verified content, verify live version, actual assets and rollback path. Do not ship a working branch wholesale or include private content.

## 02 · Permanent fidelity pipeline and regression pass

- [ ] Recheck the isolated lab launcher by double-clicking Play lab.cmd. Temporary test character, no creator, actual Old Town readiness, visible F8 indicator, repeated toggles, full mouse and locomotion, useful retry after initialization error, manual close only. Save paired close, full and player-height views. Keep the lab isolated from production game startup.
- [ ] Audit Babylon loading, GPU/CPU and memory, resources, draw calls, shadow quality, LODs, culling, streaming, compression, collisions, missing files, material binding and loading recovery across all quality levels. Check slow-network voice playback, delayed prompts, invisible surfaces, transient gray pavement and the two earlier optional 404s. Check equivalent sites outside NeoChinatown.
- [ ] Match the alley darkness limit except in spaceflight. Test four Low views and behind Milked. Verify with lights off. Neutral base color, physically based worn concrete, steel, painted metal, cloth, skin and glass, surface detail, restrained wet reflections, localized real emitters, contact shadows, distance falloff, selective steam, haze and shafts. No glowing walls, baked colored illumination, blanket neon or indiscriminate gloss.
- [ ] Maintain original Blender Python source, shared materials, reusable modular geometry, realistic dimensions, texel density, UVs, level budgets, atlases, validation and export tools. Replace weak silhouettes and construction, preserve rigs and compatibility, avoid duplicates or paid regeneration.
- [ ] Check all alley variants for hand-made strokes, overspray, interrupted stencils, subtle drips, weathering, chipped paint, layered anonymous signatures and illustration. Preserve masonry response, no floating rectangles or clipping. Mix resistance, anti-surveillance, black-market and anti-corporate work, local adult humor and the requested WarFlying slogan. Keep blank walls and avoid new canonical factions.
- [ ] Keep comparison cameras, reproducible builds, before and after screenshots in real gameplay, draw and triangle totals, transfer size, loading, GPU memory where available, sustained average, p99 and 1% lows. Repeat noisy results and record clock/load differences. Retest on lower-powered hardware and headset.

## 03 · Progression and coverage

For every destination, inventory the approach, exits, quest branches, side missions, Chance Encounters, local NPCs and robots, speech and expressions, props, vendors and products, furniture, vehicles, screens, effects, animation transitions, cinematics, interaction reach, collision and optional exploration. A first visual pass never closes the destination permanently.

- [ ] Recheck startup and wake, Iris and Admin, shop counter and meeting area, service kiosks, vending products, Nyx, bar, arcade, VR rooms, companions, sleeping pod surroundings, vestibules, scanners, doors and first exit.
- [ ] Revisit NeoChinatown, M002, NULL, Milked, Tea Room, apartment 105 and M006. Check side streets, entrances, lighting, graffiti, pavement and first-load stutter. See #833–838.
- [x] Nomi and Se7en first refinement shipped in #841, Alpha 1.668. See the ledger for sealed rigs, comparison cameras, seating, gaze and recorded dialogue checks.
- [ ] Revisit facial geometry, skin microdetail, natural eyes, lashes, hair, lips, cloth, accessories, fingers, breathing, human warmth vs controlled synthetic motion, subtle cybernetics, approach, sitting and hand and foot contact. Preserve all voices, morphs and choices. Recheck rear-room surfaces, soft face light, contact shadows, full-body, close-ups and branches.
- [x] M007 Underground and M008 No. 166 first batches shipped in #842 and #843. Maintain arena layout, spectator areas, structural detail, wear, combat readability, actor motion and effects.
- [x] M009–M011 shipped through #846, including the camera-specific performance follow-up. Preserve mission transition checks.
- [ ] Recheck M012 Kestrel, hull plates, seams, engines, gear, glass, cockpit controls and animation. Meridian exterior, docking, interior windows, corridors, cargo, stores, bars, people and inhabited views. Continue Rook freight and all M013/M014 handoffs and optional stops.
- [ ] Low Quay façades, balconies, service infrastructure, storefronts, food court, kitchens, packaging, condiments, seating, extraction, trash, nightlife, apartments, hotel, warehouse, freight apron, train and remaining interiors. Recheck exact Taco Socket and Between the Buns menu, prices, promos, rotating specials and combinations against the Low Quay brief. Use the existing imagery and local supplier identity. Retest both club performances, kitchen visibility and contact. Repeat the 1,300-frame apron comparison through lighting changes before release.
- [x] Coastal rail and express visual passes reached production in #853 and #860. Retain free boarding, car alignment, doors, seating, announcements, station lighting, Quest and desktop travel tests.
- [ ] Continue Solar, High Quay, every remaining city, corporate, temple, underground, businesses and homes, stations, vehicles and mechanical interiors, ship classes and cockpits, planets, atmosphere, stars, distance, asteroids, flight, trails and quantum travel, combat presentation, equipment, consumables, NPCs and world effects. Backport successful techniques and repeat weakest-first after full coverage.

## 04 · Encounter scheduling before new stories

- [x] All 50 city endings persisted and released the slot with the configured delay using controlled rolls and clocks on the Firestore emulator. Keep actor and player-choice rehearsals separate.

- [x] aa64ce8f3 tested 21 graph round-trips in Firestore, simultaneous authenticated starts, foreign release rejection, lease renewal and cooldown after release. Test logs in work/first/emulator.log and hub-rendered.log.

- [x] b2745e7c3 implements per-account scheduling, expiry, release, configurable quiet periods, stale response handling and editor controls. Preserve intentional Cherry Byte supporting roles and Tea Room ownership.
- [ ] Test concurrent authenticated devices, dropped renewals, declines, cancellation, invitation returns, long pauses and reconnects. Verify no queue at entrances and no interference with scripted movement, conversations, device calls, cinematics, busy scenes or missions. Test editor previews without account writes.
- [x] 53357b938 and 8b8027144 provide 16 editable city graphs, distributed locations, outcome-dependent follow-up and exact walk bindings. The local guest browser harness completed one branch for each of seven NeoChinatown, four Low Quay and five High Quay encounters, including Joss exposing the discrepancy. Forced triggers bypass the scheduler. See streets-replay.log, joss-replay.log and civic-replay.log in work/first. The emulator exercised 50 outcomes with controlled rolls.
- [ ] Rehearse each branch and consequence in the game and editor. NeoChinatown in Tessaly needs independent trade, unusual tech, brokers, contractors, hustlers, religion, residents, personal dilemmas and dark humor. Low Quay in Stale needs entertainers' earnings, investigation, negotiation, assistance, disclosure and refusal, rivalry, visitors, work and relationships. High Quay needs covert Communion and Natural Order competition, neutrality, corporate contracts, agriculture, tech disputes, quiet interference, politics and exchanged information. Preserve nonviolent alternatives and avoid turning every story into crime, sex or combat.
- [ ] Ensure named interactions, side quests, optional exploration, saved outcomes, access rules and any future inventory consequences agree with economy and lore. Rehearse all existing encounters and legacy clients.

## 05 · Social life and advertising

- [x] Local kitchen print cycle, rebuilt grills and queue tests. See c80d0c99c and the contended streaming notes. Both preview menus changed on a game-day boundary. The actual order panels retained the same two catalog IDs and prices. See [comparison and limitations](QUAY_DISPLAY_QA.md).

- [x] Club identities shipped in #862 and six illustrated campaigns with the screen casing repair in #863. Verified both aspect ratios, live HUD, casing and scripts. See work/first/ad-live-proof.png and QUAY_DISPLAY_QA.md.

- [x] 4bd7466e8 added silent Cherry gestures and Kiko acknowledgment blends over the existing rig. Keep the original encounter intact. Verify randomized eye contact, cooldowns, handoff, seating, rail ride and multiplayer proximity. Kiko has no facial morphs or eye/jaw controls in this rig. Facial expressions remain blocked pending compatible licensed source.
- [ ] Check food court, walk, Hardwired and Plug & Play turn-taking and interruption with real players, including dated stories, jokes, club gossip and work. Preserve identity, verified ElevenLabs recordings, lip sync and ambient priority. Unrecorded lines currently follow browser voice availability. Further paid voice work needs separate authorization.
- [x] edd96b08a uses the same original suggestive harness and lips/socket artwork for entrance, interior and promotion. Check the final opaque caption band at all sizes.
- [ ] Upgrade remaining ads with product-specific imagery, typography and motion, believable depth and localized glow. Keep the approved lines and advertisements distinct across independent NeoChinatown, nightlife Low Quay and corporate High Quay.
- [ ] Audit all sound buses, including vehicles, music, VOIP, conversations, indoor bleed and effects. Check stereo placement, directional attenuation, occlusion, independent simultaneous feeds, peaks, transition behavior and speech ducking. Three simultaneous Low Quay channels measured in Chromium. Confirm audibility by ear and on headset.
- [ ] Solar cd67040e8 restores UV tiling and adds trail geometry, benches, vegetation, breeze and directional calls. Keep highway quiet and preserve the protected commercial exclusion, driver parking, rail, forest hiking, fishing and beach. Verify shadow and wind quality, rest, wildlife, long walks, driving, both approaches and Low preset. No new mission hub.

## 06 · Permanent homes

- [x] Signed-in Chrome with local Auth, Firestore and Flask passed map selection, key receipt, Continue after reload, apartment wake, hall and street return. See tests/emulator-browser-account.cjs --rendered --residency. The test uses a prepared Quays visit after completing pod exit. Safe cross-system navigation and rollback have unit coverage.

- [x] 55995898e and aa64ce8f3. Local visit verification preserves the manual backup. Auth emulator and real Firestore transactions in the emulator yielded one key after competing claims from two accounts and fresh logins.

- [x] b81a3c786 and d17e06370 connect the owner-approved Admin recording, V1 inbox, High Quay walk thresholds, Ellis, account registry, keycards, eligibility policy, city maps and building and apartment filters. 130eaddd8 puts the prompt in front of the counter. Simulated loss of 104, refresh to 107, wake, hall and street passed in isolated Chrome. Keep the first pod mandatory.
- [ ] Verify signed-in progression, cloud save timing, duplicate claims, transactional exclusivity, nontransferable access, existing accounts, disconnect and retries, mission and NPC reservations, simultaneous editor writes, revocation and unauthorized attempts. Test the actual menu login, keycard re-entry, every city and system, ship and cargo continuity, active jobs, private room visibility, invalid units, offline fallback, desktop and VR input. No production promotion before these checks.

## 07 · Private content, integration, balancing and media


- [ ] Complete shared campaign/skirmish rules audit after features converge. Compare movement, damage, enemy behavior, progression locks, equipment, rewards, respawn and difficulty under matched scenarios. Review gameplay pacing, income and spending, shop and mission prices, freight, scarcity, optional paths, repeat rewards, late-game balance and softlocks. Record proposed balance deltas separately and expose appropriate controls through existing studios.
- [ ] Run final complete visual, cinematic, accessibility, audio, network, multiplayer, save migration, performance and regression audits. Repair, rerun, release verified public changes incrementally and verify production. Leave hardware limitations explicit.
- [ ] Produce the cinematic gameplay trailer and promotional videos last, from verified final public gameplay with accurate branding and sound. No private story or routes in footage. Resume the next weakest-visual cycle.
