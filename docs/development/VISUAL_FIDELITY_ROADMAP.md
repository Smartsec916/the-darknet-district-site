# Void Runner visual fidelity roadmap

15 Dec 2026 · [Conversation focus](NPC_CONVERSATION_FOCUS.md) covers standing, station and visitor animation changes with local renderer evidence. Keep Zen unchanged. Check bespoke interactions and headset framing in play.

**15 Dec 2026 · M009.** IronEye now patrols the network facility through two furnished rooms. Sliding door leaves frame real glazing at eye level. The waypoint sits below the view and the timer replaces the scrolling panel. See [M009 facility checks](WORLD_INTEGRATION_QA.md#m009-facility-patrol-and-countdown).

**15 Dec 2026 · Robot rendering.** [Nexus and IronEye checks](ROBOTS.md) cover five service units, shared guard geometry during loading, Veyra’s office and recovery after a delayed failure. Development preview only. Preserve separate service, aerial and kitchen roles. Check the freight route in ordinary play and on a headset before release.

**15 Dec 2026 · NPC idle and conversation focus.** Shared standing rigs vary their gestures and soften large imported idle turns. Dialogue gaze passes to the next speaker immediately and holds through player replies. See [measurements, coverage and remaining gates](NPC_CONVERSATION_FOCUS.md). Keep authored walks, gestures, and encounter staging in control. Private review edits remain outside the repository.

**14 Dec · Cinematic and sound development.** See [the audit and remaining playtests](CINEMATIC_AUDIO_REVIEW.md). Studio focus and zoom, flight presentation and ambient mixes have local evidence. The full Node run passed 2,714 with 3 skipped. Owner review exports are private and separate. Next, check an uninterrupted mixed freight and rail trip with dialogue in the yard, followed by blind listening and matched campaign and skirmish tests. Preserve the release gates above all local evidence.

**14 Dec 2026 · Development branch only.** [City sound map](AD_SOUND_MAP.html) compares all 48 mounts across seven areas. Old Town 03 and 07 now sit 7 m apart. See [gameplay checks](WORLD_GAMEPLAY_QA.md) for stationary Cherry hosts, Web Audio falloff, the remount survey, Outskirts decisions, freight receipts, scanner privacy and practice isolation. The [economy model](ECONOMY_MATRIX.md) estimates purchasing power without changing accounts. The local Node run passed 2,710 tests with three skips and no failures. Next, check the remounted speakers by ear on signed-in walking routes and follow the hosted invitation into the room. Verify creator, pod, account saves, API and hardware compatibility before promoting an isolated release. Track remaining stages in [the master checklist](WORLD_MASTER_CHECKLIST.md).

**14 Dec / Integration checkpoint on codex/world-immersion.** Public remains Alpha 1.726 (#863). Local 7c439750d fixes first-frame dock consistency after a home transfer. bcbf2b8f7 traces nested position dialogue and clears social apartment entries. 0e924254e links recorded Relay reports with nearby replies. Read [integration evidence](WORLD_INTEGRATION_QA.md) and [master checklist sections 08–10](WORLD_MASTER_CHECKLIST.md) before resuming. Node 2,700 passed, three skipped, zero failed in work/first/media-cleared.tap. Windows POSIX permission assertion and physical headset/low-end verification remain open. Next force each Street Tacos host and position using the published graph in the editor, verify the line perspective and playback against the paired clips, then test door-to-bed clearance and idle returns before changing assignments or adding variants. No automatic overwrite of published graphs. Keep unrecorded scripts at the authoring stage and continue the flight inventory.

**14 Dec / Verified public Alpha 1.726, #863 bff67549c.** All seven merge checks and deployment passed. Both scripts matched, the public creator reached pod wake, and all four station and street samples kept 35 cm of trim. Public API read checks passed. See [display evidence](QUAY_DISPLAY_QA.md). Integrated 7ecadb207 into codex/world-immersion locally. New kitchens c80d0c99c and model request ordering fa59deffd are still local. Recheck natural arrivals by road and rail, crowded mission loading, order handoffs, failed downloads, Low and headset. Never publish this whole branch as one batch. All sixteen new encounter actors have a forced local choice rehearsal. Test the live scheduler with dropped renewals and legacy accounts before server-first staging. See [master checklist](WORLD_MASTER_CHECKLIST.md).

**14 Dec / Street display candidate from Alpha 1.723.** Low Quay screen frames were frozen at station height while the city dropped 8.6 m on the upper walk. Casings now merge in local coordinates and follow the same parent as the image. Measured the same 0.35 m trim on two actual station and city round trips. Added product artwork to six existing ads, leaving owner text, speech, schedules and Studio edits intact. No new asset requests. Run node tests/product-screens-browser.cjs to check 12 layouts and 12 Babylon elevation samples. The earlier club release #862 passed deployment and live checks at Alpha 1.722 and both script hashes were confirmed again after the Iris update.

**14 Dec 2026 · Alpha 1.722 verified live.** PR #862 merged as f127b464f. Production workflows Tests #2722 and Deploy site #2510 passed. In Chrome the public HUD showed Alpha 1.722, both signed venue entrances and two promotional canvases rendered, and saving a character reached pod wake. Both script SHA-256 hashes matched 119bebeae. See work/first/clubs-live.png and live-gate.log. The earlier Edge account fixture used simulated identity. The integrated candidate passed 2,689 Node checks with 3 skips, plus 11 local Auth and Firestore emulator tests and the rendered two-player Chrome test including NPC return, doorway reload and disconnect isolation. These local results do not release the remaining work. No headset measurements.

**14 Dec / Club identity candidate on Alpha 1.716.** The original copper harness and lips with a plug and heart socket use common vector paths in ad-screens.js for both club entrances, indoor signs and promotional spots. No new media downloads or changes to gameplay, club layouts, audio, APIs or saves. In isolated Chrome, inspect work/first/brand-proof-* and brand-gate-creator.png. Character confirmation reached pod-waking. Simulated Edge account save/restore passed. Production read-only catalog and balance were 200 JSON, signed-out account 401. Local focused Node 30 passed and API unit tests 27 passed. Verify public hashes and actual HUD after merge.

**14 Dec 2026 · Current checkpoint.** Alpha 1.716 verified live at 6c2685b16 (#860). The high-speed Landing to Low Quay city shuttle is deployed. Work in work/district-fidelity on codex/quay-express-review. Next profile the last five seconds into the city and the return frame-time delta using the production comparison below. Keep the visible door, aisle, truss and side-window checks. Then continue the apron study and performer contacts near 105/106. Port the apron changes selectively onto this revision, preserving the new shuttle code. The separate coastal route shipped with #853.

Owner direction approved 12 Dec 2026. Follow [permanent art direction](../VOID_RUNNER_ART_DIRECTION.md). Ship reversible visual changes in journey order. Keep the approved street experiment isolated until its turn. Never import the launcher, guest profile, forced encounters, view switch or comparison controls into gameplay.

## Resume point

**[Milked and streaming · #833](https://github.com/Smartsec916/the-darknet-district-site/pull/833) · Merged cdbea97e65b8183195930ae9aaff4b11e8bad5eb.** Candidate 940a9dec passed Tests 2648 and Pages 2436. See the Alpha 1.650 verification below. The first screenshots caught a Low-specific defect. Babylon collected the hook during the base constructor. Low now adds light in linear space. Rear median 23 versus 23 in the reference on Low, 13 versus 6 on Medium. Registered-hook tests and 46 focused checks passed. Blocked all road, sidewalk and connector colour/normal responses in Chrome and crossed Far South, Avenue and Old Town. Floors stayed textured and ready. The live map path is unchanged when the full images arrive.

**Comparison.** In work/first/far-service.html compare the cold view and ten settled views at three settings. Median High FPS over three passes in west/rear/front order went from 88.2/78.8/71.9 to 87.6/79.8/70.7. Corresponding median 1% lows went from 60.6/61.3/49.3 to 57.2/63.6/51.6. The last pass reversed the order, with the host 17–20% busy. GPU frequency varied even at idle. Avoid attributing small differences to the artwork. No system power changes. Medium rear 99.7/61.8 to 102.8/61.6 and Low repeat 164.3/88.1 to 164.1/86.9. Keep servicePrior, serviceNow, idlePriorFull, idleNowFull, quietPrior and quietNow raw samples for the next comparison. The first Low run used a rejected shader. Use quietNowLow and finalNowLow for accepted Low images.

**M002 and NULL · Visual checks.** See work/first/stage-experience.html and work/first/m002-offer. New meshes in tools/fidelity/club.py replace the entrance skin, six speaker stacks and the two-deck DJ console. Use pack.cjs with --marquee, --stack and --stage individually. Interior equipment only loads in the resident variant. Acoustic panels, shared animated monitors, revised light falloff, a practical bar light and merged static furniture. Medium entrance/mixer/pair draw calls 632/393/496 to 519/353/435 and 1% low FPS 54.7/65.1/69.2 to 69.9/87.1/83.3. The comparison includes moving crowds and the changing show. Leave licensed assets and the lab switch separate.

**Progression.** In local Chrome, declined and accepted Eyes on the Street, checked the call, marker and V1 camera. Admin rejected the wrong photo and Juno alone, accepted both subjects together, paid 100 credits once and offered Corporate Connections. Checked all eight DJ request positions and cancelled the picker each time. Preserve the door and VIP route, Juno’s sit/device beat, Halden’s gestures, bar work, dancers, DJ animation and emitters. Riva Lux uses the entrance and floor for No Strings outside M002. The taxi event uses ot-mid. Street Tacos, Street Meat and Cherry Byte share a quarter label but their scene is Low Quay. Revisit the VIP sofa, shelves, bottles, seating, dance tiles and truss geometry after the current pass.

**[Alpha 1.650 · #833](https://github.com/Smartsec916/the-darknet-district-site/pull/833) · Deployed.** Main cdbea97e65b8183195930ae9aaff4b11e8bad5eb. Tests 2650 and Pages 2438 green after a Pages timeout and a cancelled retry. Verified the public HUD and all 30 sampled hashes in work/first/release833.log. In the live guest run district-live, a new character left the pod, completed M001, crossed Old Town, visited the Corporate District through Function Gate and returned to the Avenue. No HTTP 404s and no requests for the two phantom assets. The script blocks remote writes, auth and API calls. Keep backend and account checks separate.

**[M002 · NULL #834](https://github.com/Smartsec916/the-darknet-district-site/pull/834).** Revision b1dc3596 passed Tests 2653. Earlier build 2440 stalled while uploading its PR artifact and queued 2441 behind it. The changes shipped through #835. The 30 matched views in work/first/stage-experience.html include the final Low lighting. In entrance, decks and pair order, High 1080p was slower in the first 1,550-frame samples. Reversing order for 2,000 frames gave 78.5/53.9 to 86.3/64.7, 109.9/85.5 to 113/88.6 and 86.3/66.4 to 91.7/70 average/1% low FPS. Do not claim a consistent High speedup. Keep reverse-null.md alongside the earlier measurements. Low 720p draw calls at those positions went from 286/185/221 to 227/165/190.

**M003 · Corporate Connections.** A guest campaign on Alpha 1.650 with local NULL and Milked previews passed M001 through M003 and reached the M004 incoming call. Use work/public-journey.cjs, work/first/story-light.log and its screenshot folder. The guide can show a clearance point after Eva unlocks the staff door. Assert the destination, the unlocked door and the physical walk. Eva appeared, turned to the door and admitted the player. Fish’s Mandarin and V1 translation overlapped as intended. Verified her contact, Social follow and the single M004 call after the simulated 120 active game minutes. Preserve the studio observation windows and performer requests, reception security feeds, camera controls, dressing room, staff restroom and both airlocks. The interaction positions, staff flag, dialogue, models and licensed animation files are unchanged.

**Milked interiors · Alpha 1.655.** Blender 5.3.1 reproduced all five packed assets byte for byte with the shared vertex-colour export. Run tools/fidelity/desks.py, then tools/fidelity/pack.cjs with --milked-reception and --milked-control separately. The fitted counter and broadcast desk use 2,632 and 3,184 triangles. Keep the loading shells until valid geometry attaches, including on Low. Automated Babylon tests cover an empty asset, a late response after disposal, the Far South transform, shadow receipt and the absence of emission on opaque structural finishes.

**Performance.** work/first/officeA.log records the live street-to-reception-to-rear walk and the 64px to 1024/512px albedo transition. There were no HTTP 404s. Do not use officeB as the final benchmark. Correcting local vs world bounds alone made the floor mirror render small objects and character rigs. The optimized Medium comparison in work/first/milk-inside.html uses both actors and 1,300 frames per view. Reception / control / studio corridor average FPS 119.5 / 128.8 / 128.6 to 118.1 / 128.7 / 129.2. The reception run includes the arrival probe and streamed cast. Its 1% lows were 18.0 and 17.4. See the warmed sample below. Wall, concrete, floor, rust and desk emission read black without emissive textures. Studio corridor median 6 matches the alley.

**[NULL and Milked · #835](https://github.com/Smartsec916/the-darknet-district-site/pull/835).** Merged fa51cff1c0ec4c62bf65bbadfe5b1582e661e4e8 including #834. Tests 2654 and Pages 2442 passed. Main Tests 2655 and Pages 2443 both passed. Medium reception after a 43 second warmup and 2,200 frames ran 129.4/106 to 129.2/100.8 average/1% low FPS. Worst frame went from 10.3 to 11 ms. GPU frequency and CPU load varied. See work/first/milk-sustained.md.

**M004 · A Promising Investment.** tools/fidelity/gongfu.py and pack.cjs with --teatable and --gongfu generate the low tables and tea service separately so trays, cups and pots retain their proportions on both table sizes. Five settings share 2,256 and 2,676 triangle meshes totalling 234,116 bytes. Fourteen stitched floor pads, profiled paper shades, brass collars and the original lamp switches. Keep the working collider, seat and interaction coordinates, Tea House host, rear screen route, eavesdropping and side room. No new dialogue or changes to voice assets. See work/first/tea-m004.html and visual-tour.html. The lowest median among eight Medium views was 7 against 6 in the alley.

**Playback check.** The test save starts after M003. Advanced the game clock and visited both seated associates. Checked their floor animation, conversation and the V1 report to Fish. Six lines played in order on Low, Medium and High runs. On separate cold runs only five or two played despite all six HTTP 200 responses. One Ogg took 20 seconds. Playback cancels superseded requests. Treat slow connections as unresolved. Investigate preparing the approved recorded lines as the cast loads without changing voice identity, timing, mission rules or imported takes. Retain tea-fitted.log and tea-quiet.log.

**Performance.** The first Medium run overlapped the inventory build and had a 29.3 FPS witness 1% low. The quiet 1,800-frame repeat in work/first/tea-m004.md gave witness / parlour / table means of 128.8 / 128.7 / 128.7 versus 128.5 / 129 / 128.8. Respective 1% lows were 109.1 / 102.8 / 106.8 versus 107.2 / 104.9 / 106.1. Additional draws 4 / 8 / 2. No power settings changed.

**[Alpha 1.655 · #835](https://github.com/Smartsec916/the-darknet-district-site/pull/835) · Deployed.** Main fa51cff1c0ec4c62bf65bbadfe5b1582e661e4e8. Pages 2443 succeeded. Verified public HUD and 35 exact script or asset hashes in work/first/release835.log. The all-public guest campaign in work/first/public-003.log passed at 1366×768, including the wrong and paired V1 photos, single payout, Eva, the staff route, Fish and exactly one M004 follow-up after 120 game minutes. Auth and API were offline by design. Keep public account checks separate.

**M005 · Behind Closed Doors.** No. 31 on the Avenue uses the shared luxury apartment and hallway renderer. The 15-camera survey (work/first/reyes-m005.html) caught 13 views darker than the alley, including the 105 panel and the entrance. Corrected double tint on the wood and marble, retained a four-by-four tile normal with honed stone and kept the ambient light strength fixed. The switched task light, warm pendants and bathroom light have separate ranges. The luxury presets allow two hallway or three apartment point lights. Check nearby No. 31 variants and other property styles separately.

**Workstation.** Blender tools/fidelity/workstation.py then node tools/fidelity/pack.cjs --workstation exports 3,300 triangles, one shared vertex-colour finish and 167,532 bytes. The articulated lamp, tray and input devices fit the existing 1.60 m by 0.70 m desk. Keep the V1 screen, collider, chair, fixture, lamp switch, access point, residence access and save data separate. Babylon tests cover replacement, empty geometry, late release, lost model, non-emission, switch and scene cleanup on three quality levels.

**M005 gameplay and performance.** work/first/reyes-high.log contains the real E interaction at the entry panel (6.015 seconds), lamp off and on, computer, proposal copy, street exit and the report to Admin. Temporary local save and fixed camera placements. The other runs simulated panel completion. No edits to progression. Medium and High settled medians 8–19 versus the alley at 6, previously 2–7. In work/first/reyes-m005.md Medium hall, entry and desk averaged 129.1 / 128.9 / 129 to 129.5 / 129.1 / 129.5 FPS. 1% lows 108.1 / 85.4 / 110.9 to 110 / 106.8 / 109.2. The entry baseline had a 42 ms frame. Do not infer a speedup. The apartment adds four draws. Recheck Low after the final stone adjustment. Keep the access panel, light switch, closet, seat, safe, vending machine, storage, drawer, bathroom door and optional residence scenes usable. Only the mission computer, switch and doors were exercised in this focused run.

**[Tea house · #836](https://github.com/Smartsec916/the-darknet-district-site/pull/836).** Merged e8bf177748268a81e1d4ed5f8ee0bca3ee8f0747 after Tests 2656 and Pages 2444. The local full suite had 2,621 passes, three skips. Track main Tests 2657 and Pages 2445.

**[Alpha 1.657 · #836](https://github.com/Smartsec916/the-darknet-district-site/pull/836).** Main e8bf177748268a81e1d4ed5f8ee0bca3ee8f0747. Pages 2445 succeeded on retry after the runner’s Ubuntu package source returned HTTP 403. Tests 2657 passed. Verified public HUD and 38 exact hashes in work/first/release836.log. The live mission check in work/first/tea-live.log loaded five complete tea settings, played all six lines in order and completed the V1 report to Fish. Continue to track intermittent latency on slower connections.

**[Apartment 105 · #837](https://github.com/Smartsec916/the-darknet-district-site/pull/837).** Merged 32f12dc95e048ae08be6dafab5dec04352ef32f7 after Tests 2658 and Pages 2446. Local suite 2,624 passed and three skipped. Check production deployment separately.

**M006 · Hostile Takeover.** Replaced the manager’s desk, table and copier body in the office-floor module. Blender tools/fidelity/office.py then tools/fidelity/pack.cjs --office. One mesh of 4,440 triangles, 219,872 bytes after compression. Its local origin and clearances are part of the room plan. tests/office-kit.test.cjs decodes the packed geometry and checks the footprint of every vertex against modules.js. Keep the live monitor, paper, meeting display, lights, screen switches and collision data independent. The first printer had drawer pulls outside its clearance. The revised one passes. Local suite 2,625 passed and three skipped.

**Rendering.** work/first/veyra-m006.html uses 14 paired Medium game cameras, including three aisle views with the player on the landing. Old veyra-prior-aisle and veyra-aisle images caught a scene transition and must be discarded from analysis. Veyra's unlit office and side office retain their authored states. For the 1,800-frame comparisons the manager / meeting room / floor ran 128.7 / 129.2 / 128.9 to 129.2 / 129.1 / 128.9 FPS. 1% lows 110.2 / 108.7 / 107.7 to 109.6 / 109.4 / 107. GPU clocks 1005–1125 MHz, 17–23% CPU load. Added 2 / 2 / 0 draws. A shorter paired sample also stayed within 0.4 FPS on average. No power controls changed.

**Interactions.** work/first/veyra-actions.log is the High run. Used local mission state, fixed positions, in-game handlers for the screen, lights, copier, cubicle PC, safe and manager’s computer. Copied both documents to V1, returned to the Avenue and saw the follow-ups start. The Low veyra-fallback run deliberately failed both attempts for office.glb. Document and leave objectives still succeeded. On Low with the model loaded, work/first/veyra-chain.log reached completion with all three call flags set. These were instrumented browser runs. Keep the lobby, lift, store, side office, desk bank, posters, moving NPC and meeting chairs on the next art pass.

**M007 reconnaissance.** On Alpha 1.657 with the office preview, work/first/pit-angle.log continues from M006 into the arena. The five-person cast appeared, all five recorded lines played and B then left click advanced the photograph objective. Use pit-angle-focus-pair and pit-angle-photo to review the abrupt simultaneous removal of both speakers. Cast lifetime is mission-controlled. Preserve objective timing, photo registration, model locks, voice identity and the Far South handoff. The route used placed test positions, not a completed follow. Stairs and service lane medians were both 6, the minimum. The door view from x48 faces a wall. Recapture the actual entrance from the route. The passage camera in pit-first also needs repositioning. Keep the public guest saves separate.

**[Alpha 1.659 · #837](https://github.com/Smartsec916/the-darknet-district-site/pull/837).** Pages 2447 and Tests 2659 passed. Verified the public HUD, 40 exact hashes and a clean public M005 run in work/first/reyes-live.log, including the 6.018 second panel, switch, fitted desk, both doors, V1 copy and report.

**[M006 · #838](https://github.com/Smartsec916/the-darknet-district-site/pull/838).** Merged 5108213054000d3682b96ce76aa8b9d6d226f867 after Tests 2660 and Pages 2448. Check main Tests 2661 and Pages 2449. See work/first/veyra-m006.html.

**M007 to M008.** work/first/main-front.log continues the Veyra fixture review on the live streets. Used B, V1 and left click, then moved the local test player to the west yard. Held W through the actual follow, following the NPC through the turn and onto Main. Reached the commercial door, framed the correct entrance, photographed it and reported to Iris. M007 completed and the first objective in M008 Private Network registered. The first attempt looked along the pavement. See main-front-front and main-front-entrance for the correct facade. Discard pit-angle-door. The scripts used camera placements, the in-game mission system and a temporary save. No real account writes.

**West route.** The walking run measured three medians of 5 against the reference alley’s 6. A camera beside the rail measured 2. The original wall receiver check only covered Milked. Fit the west approach to the existing yard, bay and alley footprints. Keep a separate material cache for painted walls receiving light. The existing stair head and three caged bulbs now contribute to the local map without new textures, point lights, emission or per-frame loops. The accepted Medium previews in work/first/west-m007.html came out at 13 / 21 / 11 / 6 for stairs, service lane, turn and railing. Low route medians ranged from 13 to 48. The first provisional lighting was too uniform. Use west-final for visual comparisons. First-run measurements overlap streaming, including a frame above 300 ms on both versions. Keep west-sustained.md separate from the cold run.

**[Alpha 1.661 · #838](https://github.com/Smartsec916/the-darknet-district-site/pull/838) and [Alpha 1.663 · #839](https://github.com/Smartsec916/the-darknet-district-site/pull/839) · Deployed.** Production main b66ac16e5afe43c23e45e0e4e2ff21f115d86571. Veyra passed main Tests 2661 and Pages 2449. West lane passed PR Tests 2662 and Pages 2450, then main Tests 2663 and Pages 2451. Verified both public HUDs and 41 file hashes on each release. The local review lives in work/district-fidelity/work/first under the parent workspace. See alpha-1663.md, visual-tour.html (19 groups, 204 pairs including prior work), release838.log and release839.log. The comparison gallery and raw captures stay local. The 1.661 public run in front-live.log completed M006 and M007 through the first M008 objective at No. 166, including the street follow and two V1 photos. Isolated local saves, placed transitions and keyboard actions in Chrome. No live account writes.

**Lighting checks.** All ten public Medium views on 1.663 matched the preview medians, including stairs 13, service lane 21, turn 11 and yard 6. See west-live.log and lighting-review.png. No 404s or page errors. Four Low preview views still need review against the Low alley reference of 23. Look at yard 13, door 14, pass 17 and west 22 in west-low.json. Use work/west.cjs and the recorded poses. Keep the spaceflight exception.

**West performance.** 1280 × 720 Medium. With normal crowds, three passes pooled across the lane, stairs and turn (18,450 frames per version) were 86.5 → 85.9 FPS and 27.3 → 34.1 for the slowest 1%. Streaming spikes exceeded 300 ms in both builds. The warmed 7,200-frame pass was 85.9 → 82.3 FPS and 51.3 → 49.4, with an extra 114k triangles in the lane. Two opposite-order controls hiding road and crowd meshes in the harness only (11,100 frames per version) measured 10.02 → 10.25 ms and 69.2 → 69.4 FPS for the slowest 1%. Clocks varied. Revisit the warmed lane with stable crowd placement. See west-resident.md, west-fixed.md and west-repeatFixed.md. No gameplay or system power settings changed.

**Public route on 1.663.** In route-live.log three crowd GLBs and the street score experienced connection resets. During the switch to Far South the game fell back to dock and the test read a null walkingLocation. The harness now checks for the recovery panel before reading it. On the second run (route-recheck.log, final-review.png), all four files returned HTTP 200, the street score also returned a valid 206 range, and M006, M007 and M008 locate passed without page errors or 404s. The retry panel did not recur. Test recovery under controlled packet loss, plus the M004 and M007 voice playback on cold entry. Inspect the crowd bunching near No. 166 in route-recheck-front. Preserve cast, dialogue and navigation rules.

**Low and cold entry · codex/underground-arrival.** Rechecked Alpha 1.663 against origin/main b66ac16e. The four Low views reproduced exactly. Sample the return from the stair and loading dock lamps plus the light reaching the facade from Main Street lanterns. The yard, door, passage and west wall now measure 23, 26, 23 and 26 against 23. No new material, light slot or render pass. See work/first/low-arrival.html (1280 × 720 viewport, 853 × 480 internal). At 1,100 frames per measured camera, stairs / turn / lane average FPS 130.4 / 128.1 / 106.5 → 127 / 129 / 128.8. The worst cold frame moved from a 505 ms stall in the lane to 45 ms at the stairs. Streaming and crowd density varied. Stair 1% low fell from 101 to 35. Recheck warmed runs separately.

**Audio and streaming.** Cast preparation warms up to eight approved overheard recordings. Share in-flight decoding, retry failed warmups and let only the current recording hold its own subtitle. The hold is bounded at 24 seconds waiting for audio plus the actual clip time. No voice, script, mission or account changes. slow-tea.log verified all six M004 lines with a 20 s first line delay plus five 6.5 s delays and one request per line. run840-patch.log verified five M007 lines with 8 s latency on each. The old harness walked ahead if the target was absent. Use work/route-840.cjs which now waits for him. On ordinary quarter entry keep the full-scene check for 2.5 s and require all nearby opaque meshes to be ready even if distant downloads stall. Retain all existing checkpoint, cancellation and error handling. yard-fault.log reached walking in 2.53 seconds from the readiness check with a held Babylon pending item and blocked optional crowd models. The complete local suite passed 2,629 tests with three skips.

**Alpha 1.666 · [#840](https://github.com/Smartsec916/the-darknet-district-site/pull/840)** merged 8b6603464842fc0fba3b0e7bb3c453c2cc1f5f6d. Production Tests 2666 and Deploy site 2454 passed. HUD and 47 public file hashes verified. Local proof is in work/first/release840.log, low-arrival.html, slow-tea.log, yard-fault.log and arrival-route.log.

**Rear Tea Room · codex/tea-room-portraits.** Owner priority before the ring. Keep npc-nomi and npc-se7en sealed, the existing 28 joints, 26 clips, eight visemes per speech surface and all 250 recorded lines. The missing seated mouths reproduced on both actors. Babylon was culling the speech meshes against standing bounds. Keep those pieces active with their actor. Curved eyes, mobile lids and lashes, hair, cuffs, neckline and pleats share the existing rigs. Nomi retains her twin tails and plaid, Se7en her bob and synthetic joints. Keep the seated hands above the mattress. Movement of individual fingers is limited by the original hand bones. Joint contacts approximate soft shadows, with no dynamic shadow atlas. Source and measurement conventions are in tea-duo.js and docs/VOID_RUNNER_ART_DIRECTION.md. Regenerate the shared 227,016-byte cot using Blender on tools/fidelity/quilt.py then node tools/fidelity/pack.cjs --quilt. Keep each fallback until the model attaches. No Sleeping Pod assets changed.

**Character QA.** In work/first compare duo-old and duo-final at 15 fixed cameras in the running guest game. The full scene uses the original sealed packs and fixtures. For stable stills suppress random quiet episodes, mission pointer and spontaneous dialogue. Separately, tea-play.log and tea-play-gaze.log use the live graph and recordings in isolated Babylon. Both approached and returned, each mouth peaked at 1 with zero listener leakage, sit together and stand passed, and left, right, up and down gaze did not move the root. The editor check saves only to a memory stub. No production save or edit. Use tests/tea-portraits.test.cjs for attachment and disposal checks. Repeat on real headsets and with two clients for human sign-off. Measure warmed frame times separately from first arrival. Both builds exhibited intermittent half-second pauses.

**Alpha 1.668 · [#841](https://github.com/Smartsec916/the-darknet-district-site/pull/841)** merged e7ba121e609d7cf689454f82e0cb2bd4deefe8f1. Production Tests 2668 and Deploy site 2456 passed. Verified the HUD and 49 public hashes in work/first/release841.log. The live guest game rendered both intact faces and new cots in 15 views (tea-released.html). Repeated approach, lip movement, seating, stand, departure and gaze checks against the deployed build (hosts-live logs). All 52 embedded clips sampled at seven times each with valid transforms and visible meshes (all-hosts.log). This does not cover every dialogue branch or certify every pose against clipping.

**Timing.** Compare 30 fixed Low and Medium views in tea-portraits.html and three 1,450-frame warmed aisle runs per build in tea-aisle.html. Medium RTX 4050 Laptop 1280×720, 7.7 → 7.8 ms median, 8.7 ms p95 and 9.5 ms p99 both sides, 1,498 → 1,501 MiB device total. Each side recorded seven long frames around 500 ms. Individual 1% lows fluctuate from 5.7 to 105.9 FPS. Follow up with a foreground trace on a second machine before attributing those pauses to game code. Do not globally change the tuned Medium/High sharpen pass to match Low.

**M007 · codex/arena-finishing.** Rebuild with Blender on tools/fidelity/arena.py then node tools/fidelity/pack.cjs --arena. Single 656,548-byte mesh with 14,708 triangles and no downloaded textures. The trusses, corner padding, corded work lamps, handrails, spectator treads, betting grille, counter, meter box, pails and folded towels share a material. Dynamic canvas and original graffiti stay separate. Preserve the 1.2 m south gate, the original solids, interactions, photo target, cast visibility rules and one-way story progression. No combat or character behavior changes. tests/arena-kit.test.cjs checks gate clearance, bounds, mesh count and centre. Full suite 2,634 passed, three skipped.

**Route proof.** In work/first/pit-checked.log the signed-out fixture entered from M006, played all five M007 lines with 8 s delays, framed the associate, took both photos, followed the street segment, reported to Iris, completed the M008 street interaction and entered the contractor shop. Used real controls and handlers with test placement and a direct quarter transition. Compare 14 matching Medium cameras in m007-arena.html. Across the ring, terrace and counter draws changed by 0, −2 and +4. Half-second frame stalls appeared on both sides of repeat tests so compare the frame traces as well as averages. See arena-qaLow and pit-fallback for the reduced preset and failed kit load.

**Alpha 1.671 · [#842](https://github.com/Smartsec916/the-darknet-district-site/pull/842)** merged 7c9f380a4b59ae74a1dbbf333a406bb7d6e88b8f. Tests 2670 and preview 2458 passed before merge. Deploy site 2459 passed, HUD and 50 public files matched, including the arena mesh (work/first/release842.log).

**M008 · codex/contractor-workshop.** The shop and maintenance corridor each load one original vertex-coloured model. Run Blender on tools/fidelity/contractor.py then node tools/fidelity/pack.cjs --contractor and --service-bay separately. Stockroom 478,260 bytes / 11,320 triangles. Service bay 233,232 bytes / 5,384 triangles. Replace shelving, cases, hand truck, workbench, chest, manifold and equipment enclosure within the old footprints. The screen and indicators stay live. Keep solid furniture until the corresponding model succeeds. On floors containing shop-back select the nearest available fixtures from the existing light pool to avoid exhausting all light slots before reaching the maintenance corridor. Re-test the lighting and panel in M009 since maint-corridor is shared.

**Validation.** Compare 11 matched cameras in work/first/no166.html. shop-afterLow and shop-backup cover the reduced preset and both blocked model requests. In shop-final, enter a guest fixture at the unlocked No. 166 door. Use the real computer, panel, both COPY TO V1 choices and return handler. Check destination, records, leave and acquisition of Ghost in the Network. The upstream street and door sequence is in pit-checked. Automated placement supplements gameplay controls. These are offline fixtures with external writes blocked.

**Alpha 1.673 · [#843](https://github.com/Smartsec916/the-darknet-district-site/pull/843)** merged 3a31e2dffe49e3df9ea5de415ebac41adbee0e55. PR Tests 2672 and preview 2460 passed, then main Tests 2673 and deployment 2461 passed. Local M008 suite 2,636 passed, three skipped. Verified the public HUD and 52 file hashes including both stockroom and maintenance models against this merge (work/first/release843.log). Repeated the 11 shop cameras in shop-live and used the computer and junction panel, both COPY TO V1 buttons and exit on production in isolated guest state. Iris completed M008 and opened M009. Captured all 15 Tea Room comparisons again on Alpha 1.673 in work/first/tea-public.html. The 14 arena-public views also loaded the arena model on the same release.

**Tea Room follow-up.** In work/tea-branches.cjs replay a single invitation from the published graph per rehearsal, without editing it on the server. The recorded guest rehearsal logs in work/first are inviteDance.log, comeHere.log, inviteRecline.log and joinSofa.log. The first three accepted and selected slow-dance on both, reach-hand for Nomi, and idle-f2 on both, respectively. Declining a shared seat started no activity. Both actors returned to their home seats in all four, both speech weights reached 1, listener leakage remained zero and residual speech weights fell below .01. This covers the invitation routes in addition to the earlier shared-seat acceptance. Use tea-released.html for the 15 production comparisons from Alpha 1.668. Inspect individual fingers, hand contact, cloth and the VR view in motion with the owner before claiming full animation polish.

**M009 initial prototype · codex/facility-survey at fda38400. Published later via #844.** In work/district-fidelity, regenerate the original 18 cabinets, coolers and workstation with Blender on tools/fidelity/compute.py and node tools/fidelity/pack.cjs --compute. One vertex-coloured mesh of 13,804 triangles, 636,608 bytes. Keep the moving light pool for server floors so the lobby and service corridor cannot consume every slot. Preserve the live faces, labels, monitors, controls and solid fallbacks. work/server-fit.cjs places a guest and matching camera inside Corporate via the existing facility entrance. Use work/first/m009-review.html and m009-low.html for ten matched views per preset. Median central luminance across the darkest indoor view reached 10 on Medium (reference 6), 25 on Low (reference 23). The server-backup run blocked both service and compute loads and kept the workstation, cooler and cabinet shells. The preview suite passed 2,637 with 3 skips in compute-preview.tap. The camera fixtures do not prove free movement or mission completion.

**Timing investigation.** Both versions exhibit sporadic half-second pauses in headless Chrome on the laptop. In work/first/server-control.log the 1,400-frame runs counted 10 gaps over 100 ms in game, 9 with the Babylon render loop stopped, 0 clearing an empty WebGL surface. With the prototype in server-repeat.log the same counts were 5, 0 and 0. Browser long animation frame entries put most of the gap before rendering with no long script attributed. In server-timed.json the pauses also hit requestAnimationFrame. One earlier prototype run improved the core but lost console average and low FPS, with very different GPU frequencies. Do a matched foreground browser trace with GPU scheduling and frame presentation data, randomize control order and repeat warm benchmarks. No attribution to the game, browser or driver yet. No power or clock changes.

**M009 release candidate.** On Low, extend the kerb lighting across the taxi arrival lane and soften direct highlights on the equipment. The corporate view rose from 16 to 26. Updated aisle panel median 56 from 87 in the first preview. All ten interior Low comparisons in work/first/facility-compare.html now meet 23, minimum 25. In work/m009.cjs the guest arrived with M008 complete and the first three objectives of M009 set. Verified W movement in maintenance, matched camera and walker at each marker, tested switching the lights off and back on, used the real interaction handlers and waited for the timed game sequence. Terminal, return to core and exit completed Ghost in the Network, returning to Corporate at x −40 and z −89.25. No account writes. This did not exercise a full manual walk or physical VR.

**M009 · [#844](https://github.com/Smartsec916/the-darknet-district-site/pull/844)** merged 244fbd3a1309842209e2137f3df6942c5e43a31c after Tests 2674 and preview 2462. Local 2,637 passed, three skipped. High and Medium switch off/on, W movement and core all passed. In facility-medium.html the two aisle views held about 130 FPS, but a few 500 ms pauses reduced the console average to 100 and slowest 1% to 4.2. The same symptom predates this kit. Do not infer a speedup or attribute it to the asset. See timing investigation above.

**M010 · Blackrock camera.** Original folded runner, honed altar, service piers, trays and drain. Blender tools/fidelity/dais.py then node tools/fidelity/pack.cjs --dais. One 388,592-byte mesh, 7,804 triangles. Stand-ins remain on failure or late arrival. A lit grille helps separate dark robes, the central light falls off gradually and the owner's stencil is lit by the wall wash. Per-actor contact shadows. Opening the old solid box moved its lid INTO the card. The hollow box now opens above the hinge and retains the card until the original right hand cue. No timeline, recordings, dialogue, saved data or reward changes.

**QA.** In the isolated guest game, work/ritual-path.cjs stages M009 exit, advances game time, and invokes M010's feed handler. Watch, record, save, card transfer, exit to walking and 960 × 540 Gallery playback passed. This uses accelerated playback and does not cover Admin's subsequent call or a headset run. work/first/blackrock.html compares nine V1 angles. About 6,070 frames per pass on Medium, 128.9 FPS both, slowest 1% 56.2 to 55.1. One half-second gap in each run. ritual-dropped on Low saved a WebM with the optional model blocked. ritual-high played the recording. Two new tests for geometry limits, a non-emissive owl and the opening lid. Full suite 2,639 passed, three skipped.

**M009 production.** Main Tests 2675 and Deploy site 2463 succeeded. Verified Alpha 1.675 and 52 distinct public files against the merge, including the compute kit. work/first/m009-on-live.html compares eleven Low cameras. The live guest completed the staged switch, core, terminal, return and exit route in m009-public.log.

**M010 production · [#845](https://github.com/Smartsec916/the-darknet-district-site/pull/845).** Merged a0feb36cd71052190f561cde1f135ee9e966e07b after Tests 2676 and preview 2464. Main Tests 2677 and Deploy site 2465 passed. Verified Alpha 1.677 and 54 distinct public files by hash, including the dais, Corporate equipment and Tea Room changes. work/first/blackrock-public.html compares nine cameras. In ritual-public.log the guest observed the feed, recorded 7,497,975 bytes and played it from the Gallery at 960 × 540. All five objectives through save were true. Fast timeline and guest fixtures, no real account writes. The follow-up call and return were staged separately in the M011 checks.

**M011 Leverage · codex/leverage-briefing preview only.** On 1.677, M010 call and District place events grant the M011 invitation but no game code sets meetingOpen. Walking into the closed door stops at world x 124.43 outside x 123.9. Direct placement inside registers meet (work/first/leverage-base.log). Do not edit saves to bypass it. The preview handles invitations received after District construction, lifts the leaf and removes the matching stop on approach. It uses the existing Admin and Iris actors, prompts, idle clips and the original evidence UI. They change rooms behind the partition, without a walking animation. The scanner comment uses their existing line in place during a meeting. No mission definitions, speech, timers or reward values changed.

Blender tools/fidelity/brief-liner.py and node tools/fidelity/pack.cjs --brief-liner generate a single 278,772-byte vertex-colour mesh, 6,256 triangles, with acoustic ribs, ventilation grilles, panels, flooring and beams. Loaded on invitation only. Local lights for the table, map, kit and hosts, including Low. Before the sliding door change, leverage-set, leverage-late, leverage-hand and leverage-missing covered entry, no invitation, a late invitation, delivery via the V1 report button with all six evidence IDs staged and a blocked GLB. In work/brief-walk.cjs, leverage-cast walked the hall on Low with a simulated Tacta visit, toggled the in-game scanner flag and checked both staff positions, then walked back to the counter. Iris resumed at the visit, the door closed and collision returned. Check speech audibly and confirm the transitions from both oblique angles.

**M011 checks after the sliding door change.** Full suite brief-lift.tap passed 2,642 with three skips. The High leverage-present run was blocked before the invitation, entered with W after a late invitation and registered delivery. Low brief-dialogue repeated the handover without the model and observed active Admin and Iris lines through the closing request to wait. Older dialogue queued by the synthetic save overlapped the first captions (M010 in the High run, Milked in the Low run). This staged route cannot validate uninterrupted playback. Retest from a clean, normally advanced save.

**M011 frame budget.** work/first/leverage-review.html compares Medium cameras. With a separate Chrome check overlapping the end of brief-preview the reverse angle recorded nine 487–528 ms gaps and 74 FPS. Repeat brief-alone on its own had zero such gaps. At 1280 × 720 the entrance averaged 125.9 FPS (31.7 slowest 1%), hosts 129.2 (104.0), reverse 106.8 (74.0). The reverse control in brief-none averaged 124.8 (95.9). Reverse draws 520 to 522, triangles 917k to 1.32M, device-wide memory 1,754 to 1,896 MiB, 1,140 to 1,005 MHz. Different active crowds and two full-detail hosts prevent attributing this solely to the 6k lining. Reproduce with identical residents and clocks and alternate order. Never run another Chrome check during timing.

**14 Dec · M011 release checks.** In work/district-fidelity on codex/leverage-briefing, the reverse camera was submitting vendors, residents and the shop through the meeting room walls. Scope the visibility test to a normal camera inside the solid walls. Use the actual four-metre door aperture plus margins, world boxes and padding for moving actors. Disable for rig cameras, near clipping risks, transformed rooms, wireframe and custom clip planes. No changes to picking or simulation. Run node --test tests/briefing-room.test.cjs tests/awakening-tree.test.cjs tests/ship-progression.test.cjs.

**A/B in the same visit.** work/first/baffle1.json and portal-proof.json alternate the visibility check in both orders. Middle camera 516 → 262 draws, north 490 → 210, south 663 → 214, edge 336 → 218, front 170 → 124, hallway unchanged at 238. Six immediate frame comparisons on Medium showed zero changed samples in the red-channel check above four levels. Two warm pairs without >100 ms interruptions averaged 117.1 → 129.3 FPS (1% low 93.9 → 96.6), and 115.5 → 129.0 (88.2 → 103.9). All four samples combined, 3,760 frames per condition, averaged 99.5 → 119.0 FPS and 7.8 → 13.4 for the slowest 1%. The 95th percentile improved from 10.4 to 8.7 ms. Gaps over 100 ms fell from nine to five. Other passes had intermittent ~500 ms gaps on both versions. Check the original timings, GPU clocks and number of long frames. Do not infer those pauses have been eliminated.

**First flight.** M011 grants the cargo in mf_kestrelCargo. The old transit code read only kestrelCargo. Exercising 100 transit counters at Erebus arrival produced 34 non-peaceful routes with the actual flag. Prefer the mission value, preserve legacy saves and the first-departure condition, and let delivered override a stale aboard. The same 100 counters passed, plus the natural mission event chain, reload, payment and delivery tests. No change to existing credit amounts, voice registry, mission data or save format.

**14 Dec · M011 in production · [#846](https://github.com/Smartsec916/the-darknet-district-site/pull/846).** 9d0857b0b6ea6522481d4ed2f58ff7b5174b61ab. PR Tests 2679 and preview 2467 passed. Deploy 2469 served Alpha 1.681. Verified 56 distinct public game resources by SHA-256. Natural guest run from an isolated M010 evidence save in Corporate, handover at the private table, clock 427 to 547 without skipping the sale, both calls answered, return to counter, 200 → 5,200 CR, one Kestrel grant, cargo aboard, M012 Ship Loadout checked. The live repeat accelerated the sale clock only. Use work/first/m11complete.log and leverage-public.log. These runs use keyboard, UI and staged starts, with network writes blocked. They do not test a real customer's save. Nomi and Se7en shipped in #841 on 1.668. Keep the cloth and hand contact checks open.

**14 Dec · Kestrel / 01 candidate · codex/kestrel-apron.** In work/district-fidelity, rebuild from the repo root with Blender in background mode and tools/fidelity/kestrel-spine.py and boarding-truss.py. Run node tools/fidelity/pack.cjs separately with --kestrel-spine and --boarding-truss and copy work/fidelity outputs into void-runner/assets/models/ships. New geometry only, shared vertex colour with AO, two optional downloads (436,108 and 326,784 bytes, 8,948 and 7,408 triangles). Heat shields, segmented exhaust collars, cooling lines and panels stay in the ship frame. The second mesh replaces the simple stairs and dresses the deck on Pad 01 only. Four flood sources are limited to the pad meshes and the paint on this copy no longer lights itself. Include the gear node's own mesh when measuring feet. Wheel lows on the 0.12 m surface measured 0.120, 0.120 and 0.108 m. Low still boarded and launched when both downloads failed. No new gameplay prerequisite, input, save changes or editable access gate. 2,645 local tests passed with three skipped.

**Frame checks.** work/first/kestrel-final.html has eight matched 1280×720 Medium views. Draws 211/271/205 → 197/257/189 at approach, stern and overhead, device memory +1–4 MiB overall. Speed varied with clocks, host load and ~500 ms pauses. Overhead repeats, three 1,000-frame passes per version, same median 7.7 ms and p95 8.6 ms. Mean 104.9 → 103.3 FPS, slowest 1% 5.2 → 4.8 FPS, eleven vs twelve stalls. Chrome long animation frame entries showed most of the pause before renderStart. No claim of faster FPS or a resolved hitch. Keep investigating with browser traces. See pad-repeat0/1.json.

**First cargo route.** From the successful M011 guest save, staged the Port approach, used E, climb-out and cockpit guidance, selected Erebus arrival and Meridian via V1 and used J with scripted heading alignment. Dock guidance brought the ship to Meridian. Sampled 14 station views with staged observer positions. E at Rook in the Dead Channel, finished the exchange, cargo delivered, 5,200 → 5,700 CR and West Quay Delivery offered. See run-dock.log, pier-old.log and meridian-survey.png. No headset or second player in these checks.

**14 Dec · Meridian observation and M012.** #846 main Tests 2681 passed. Kestrel #847 (0501672bc) passed Tests 2682 and preview 2470, merged at 54d8acf7f0137b6a7e407282afd0b1629e03d294. Deploy 2471 served Alpha 1.683. Verified 59 distinct public resources including both new GLBs and the HUD version. The public guest test pad-public used the live M011 save, saw the new wheel fit and four pad lights, boarded with E and reached climb-out. Track main Tests 2683. On codex/meridian-observation, Blender supplies two optional replacements in station-lounge.glb with rolled bolsters, support pans and a table with flanged lamp socket, tray inserts and drink retainers. Kept seat top at 0.46 m, the owner's shared purple, all existing collision and activity coordinates. Run Blender in background mode with -P tools/assets/station-kit/build_station_kit.py -- --lounge. The previous 65-piece kit stays intact as fallback. Extra pieces download concurrently, with no wait or in-place changes to active rooms. A late arrival applies at the next room build. Atlas coordinates no longer require Pillow to export meshes. Centre a pane on window-hall-1, keep the living door label upright on both faces and light that panel locally. Force alpha blending for light pools. The amber mat at full alpha previously wrote a solid black rectangle. Share one pressure-cell cloud map between the Meridian menu and world. Generate with tools/fidelity/meridian-weather.py in Blender, copy the JPEG from work/fidelity to assets/textures/station. A ready procedural texture survives failure. Reuse its canvas after the new map arrives. A thin banded annulus replaces the flattened torus. Preview 2472 flagged the 2.3 MB full re-export. The split export adds 122,116 optional bytes for two pieces and 201,379 optional bytes of weather.

**Checks.** 2,648 local passes, three skipped. 25 focused passes. pier-split repeated the guest Rook run and confirmed the separate furniture export visually. In work/first/meridian-final.html compare 13 matched Medium cameras. Dead Channel 118.8 → 119.9 FPS, slowest 1% 52.7 → 54.3, device memory +12 MiB. Crew and crowd vary. Half-second stalls moved from the original booth view to the revised door, where an earlier lighting pass measured 130.1 FPS and 109.2 at the slowest 1%. Rerun under equivalent loads. In pier-drop the Low station still rendered at 853×480 with weather blocked and the 512×256 fallback present. E opened the living area, Rook took the sealed cargo and offered West Quay. Camera placements are staged. Recheck a seated actor in every bench orientation and both VR eyes.

**M013 scouting.** From pier-orbit, collected the pump seals via E, boarded and jumped to Stale. First Low Quay visits always have an encounter (campaign.flight overrides routeThreat). The pilot failed there twice. Recovery Crew appeared. Do not remove that rule. For visual review only, return-flight-guest.json sets visitedLocations and localTransitCount 21. Wait for departure to end before aligning, then use V1 and J. stale-return reached landing preparation and quay-first re-entered from the resulting save. With staged camera positions, used E on the rail platform, rode to z 275, delivered to Ivo inside Warehouse 01, completed M013 and credited 5,700 → 6,200. No claim of a continuous first-visit completion. See work/first/quay-route.png. Investigate dark Low Quay pad, train, work areas and Ivo plus over 1,500 draws on the platform.

**14 Dec · Alpha 1.686 · [#848](https://github.com/Smartsec916/the-darknet-district-site/pull/848).** Merged 0497eef448b9f17e43148ba6c7f63db612ed8947 after Tests 2685 and preview 2473. Main Tests 2686 and deployment 2474 passed. Compared 64 public resources to git by SHA-256. On the public guest run pier-live the planet map upgraded to 1536×768, rolled cushions and trays appeared, quarters opened and Rook accepted the cargo, paid 500 CR and gave the pump seals. See work/first/meridian-production.png. M012 is verified from staged mission checkpoints. Recheck actor approach to the nearest booth. Kestrel main Tests 2683 also passed.

**14 Dec · Low Quay receiving candidate.** In work/district-fidelity on codex/quay-receiving. Run Blender -b --factory-startup -P tools/fidelity/dispatch.py then node tools/fidelity/pack.cjs --dispatch. Copy work/fidelity/dispatch.glb to void-runner/assets/models/low-quay. The four warehouses share 334,828 bytes of optional overhead crane, tracks, drums, shutter guides and sill geometry. 7,132 triangles, no embedded textures, door and crane clearances covered by tests. Crew keys on Ivo and Nia illuminate only the actors. Low has three zone lights. Use neutral paving and local light to avoid baking a warm cast into concrete. No change to the rail ride, inventory, route rules, truck or NPC identities. Quay-focused tests passed 119/119 and the full suite passed 2,649 with three skipped.

The first broad cut on the pad produced small differences in the skyline and was discarded. The final filter applies to named interior details and vehicles wholly past z 220 from a normal camera south of z −110. Exclude rig cameras and clip planes. work/first/quay-limited.log shows 16 paired GPU readbacks, zero stable channels changing by over four levels, 1,398 → 1,072 draws at the pad in that direct comparison. Follow the targeted benchmark below. Keep investigating intermittent ~500 ms pauses, particularly 1% lows.

**M014.** In the controlled returning guest run from stale-return, used the rail, E at Ivo for M013 and then M014, spoke with Nia and returned to Ivo. Both nia and collect were checked. Confirmed truck entry and exit, electronics plus six KEEP ALIVE canisters on Low with dispatch deliberately blocked. The truck and its cargo need refinement. See quay-truck.log and quay-low.log. Some positions were staged. First-visit interdiction and a continuous unassisted run are still open.

**Low Quay timings.** Local work/first/low-quay-final.html has 14 fixed views. freight-ab0/1 and freight-ba1/0, 2 × 675 frames per build per camera, Medium RTX 4050 laptop 1280×720. Mean / worst 1% FPS incl. pauses, median / p95 ms and draws. Pad 55.7 / 46.8 → 64.2 / 5.2, 17.9 / 19.6 → 13.7 / 15.4, 1742 → 1072. Rail 56.9 / 10.8 → 74.1 / 11.7, 16.7 / 18.5 → 12.7 / 14.2, 1619 → 946. West 39.9 / 2.7 → 37.2 / 2.0, 21 / 24.3 → 21.2 / 24.4, 1452 → 1458. Ivo 91.8 / 6.1 → 87.0 / 5.0, 9.1 / 10.8 → 9.4 / 11.1, 258 → 260. Variable GPU clocks 570–900 MHz (higher for new pad, lower for new Ivo). Pauses over 100 ms rose from 16 to 27 across 5400 frames per build, often at ~730 ms intervals across both builds. Do not generalize these results to a universal speedup.

**14 Dec · Alpha 1.688 · [#849](https://github.com/Smartsec916/the-darknet-district-site/pull/849).** Tests 2687 and preview 2475 passed. Merged 3abe702b9639a11bf0095a246d616f435a6aa03a. Main deployment 2476 succeeded. Compared 67 distinct public game resources against git by SHA-256. See work/first/low-quay-final.html for the fixed-camera comparisons. On public Chrome with an isolated returning guest at stale-return, rode from the pad to the west bank, reached Ivo, handed over the pump seals for 500 CR (5700 → 6200), accepted M014, talked to Nia at Plug & Play, collected from Ivo and entered and exited the rig. See quay-live.log and quay-public-verify.png. Interaction positions were staged. A first visit with the Stale encounter is separate.

**14 Dec · M014 Two Sides of Faith.** In work/district-fidelity on codex/quay-freight. Repaired relative wheel export in tools/assets/vehicles/build_low_quay_freight_rig.py. Shared utility builder still defaults to ochre, freight requests teal. Preserved all six pivots, lamp materials, wheel diameter and hood alignment. Added divided windscreen, seated wipers, visor, intake blades, steps, reservoirs, paired mirror stays, mudguards, locking rails and hinges. Body 1734 → 6130 triangles. Whole GLB 240756 → 543756 bytes. Existing model is shared across districts, no second truck download.

Run Blender from the repo root with -b --factory-startup --python-exit-code 1 -P tools/fidelity/quay-cargo.py, then with -- --loam appended. Pack separately with node tools/fidelity/pack.cjs --quay-wafer and --quay-loam. Copy work/fidelity/quay-{wafer,loam}.glb into void-runner/assets/models/low-quay. Two optional models, 266956 and 354416 bytes, 5880 and 7800 triangles. Each uses a single vertex-coloured mesh. Fallback holds until instance creation. Keep each half under the mission pivot so late arrivals never reverse a delivery. Align cargo to the deck, allow for rear locking bars, keep the label upright on the inside and outside rows. The four trailer hubs reuse existing wheel geometry and spin with the rig.

**Lighting.** Bright road point lights overexposed StandardMaterial freight. Use rough PBR for the deck, lettering, fallback and streamed loads, keep the three practical lights and supply positions from the apron lamps. Low uses a distinct exposure and lamp intensities. Only the PBR components on the story rig get the two additional fixed yard keys. The empty offline WebGL control work/clock-control.cjs reproduced 19 stalls around half a second in 46 seconds with no game scripts or assets, often separated by 730 ms. The second 46 s control with 17 ms of artificial work per frame showed none. The host or browser contributes. The exact cause is open. Repeat on an independent system.

**Verification.** Focused 149/149, full Node suite 2652 passed, three skipped. Exercised entry, W driving, braking and dismount in rig-tires.log. Sampled four wheel transforms before and after. In the isolated guest, staged the saved truck at each marked bay, used E for Venn and then Syn-7. Loam disappeared, electronics remained until High Quay, then both cleared, credits rose 6200 → 7050 and the mission completed. farm-lowfinal.log blocked both optional loads on Low and still completed Venn's step. This does not cover uninterrupted highway driving, multiplayer or live headsets.

**M014 performance.** RTX 4050 Laptop, Medium 1280×720, two 520-frame runs per build and view in reverse order. Local work/first/{rig,farm,high}-{ab0,ab1,ba1,ba0}.json. Reduced the lamps for the second run at both depots. No power or driver override. Clocks varied from 390 to 1590 MHz. The first farm delivery had a CPU spike. In the repeat with 16–18% CPU the cargo side view went from 129.5 / 79.4 to 129.8 / 81.4 FPS (mean / worst 1%), 116 → 90 draws. At High Quay the same repeat went 101 / 57.2 → 103.9 / 55.3, 572 → 554 draws. One ~498 ms pause depressed the empty deck low to 10.6. Device memory within 1 MiB for the depot repeats. See venn-final.html and syn-final.html. Screens taken before the last underframe change.

In the yard, median / p95 improved from 38.8 / 58.1 to 38.4 / 57.6 ms wide, 27 / 39.5 to 26 / 39.5 at the trailer, and 28.5 / 42.8 to 27.5 / 42.4 at the labels. Full mean / low 25.2 / 10.9 → 23.9 / 4.1, 35.8 / 18.1 → 36.5 / 14.8, 32.6 / 7.2 → 34.5 / 17.8. Wide shots had two → eight frames over 100 ms. Around 1.1 million active actor triangles alone in the wide yard view. Keep this a priority for performance work.

**Final wide repeat.** Alpha 1.688 main Tests 2688 also passed. See truck-final.html, yard-last0 and yard-last1. After matching trailer tire radius to the driven wheels and narrowing the frame, the same 900-frame camera averaged 23.7 / 5.2 → 24.9 / 5.5 FPS (mean / 1% low), 39.6 / 58.8 → 37.6 / 57.0 ms median / p95, 1748 → 1715 draws. Peaks 541 and 535 ms. Device usage 2220 → 2226 MiB, clocks 1110 → 810 MHz. Similar or better sustained performance, still slow in this view.

**14 Dec · [#850](https://github.com/Smartsec916/the-darknet-district-site/pull/850).** Tests 2689 and preview 2477 passed. Merged f9e4dc2c2 as 056611c12a79ffd3aaa88ca110643e62c04fdada. Optional pump-parts job checked using the candidate post-M014 state. At Syn-7 used the menu for highFarm, loaded three repeat cases, reloaded that same story rig at Venn's marked bay, signed for 1250 CR (7050 → 8300). Both flag values cleared and Venn offered fresh produce back to either city. See extra-high and extra-venn logs. No road or story bypass in production code. Deployment 2478 succeeded. Verified 73 unique public game resources from Alpha 1.690 by SHA-256 against the merge, including the complete truck and both optional loads. Browser proof in work/first/cargo-public*. The local gallery work/first/journey.html has 70 comparison pairs across eight scenes.

**14 Dec · Low Quay yard camera.** In work/district-fidelity on codex/quay-yard-visibility. The dominant cost facing town from the trailer was the clubs behind the warehouse walls. Test only distant club guests and visitors, including a motion margin of 3 m per side, 1 m below and 2 m above. Use the existing Low Quay occlusion switch, opaque full-height faces from warehouseParts, actual world transform and ordinary camera. Never use whole-building boxes over working doors. Draw normally for unsupported cameras, if the wall is absent or transparent, or if any of the expanded bounds falls outside a single face. No disabling actors, tick changes, distance cutoffs on the street or changes to the NPC rigs.

**Yard evidence.** Two consecutive renders on either side of a test render, read back from WebGL. 16 actual West Quay views in work/first/yard-wall3.log, zero stable channels changing more than four levels. Exclude yard-wall.log because a camera reached the west exit and caused a location change. Camera positions in the accepted run assert planet-low-quay. The separate slab intersection test checks all eight expanded corners and the aligned doorways.

Two timed tests with both orders, 310 frames per block, 1240 per camera per variant at 1280×720 Medium on RTX 4050 laptop. See work/summary-yard.cjs, warehouse-afternoon-pairs.json and warehouse-b-pairs.json in work/first. Pooled 3720 frames each. 1920 → 1857 draws, 2.80 → 1.70 million triangles, median / p95 / p99 40.5 / 60 / 72.8 → 39.5 / 58.6 / 70 ms. Mean and worst 1% FPS 23.31 / 5.67 → 23.87 / 5.79, wide 24.50 / 5.50 → 25.37 / 6.37, roll-up 24.97 / 7.52 → 25.52 / 7.62, north 20.91 / 5.00 → 21.25 / 4.61. Northern p95 fell 65.9 → 63.2 ms with seven >100 ms frames both ways. Varying clocks and occasional ~0.5 s host/browser pauses remain. Continue profiling CPU time and draw count. Do not claim the yard runs smoothly. Local 151 focused tests passed, full suite 2654 passed with three skipped.

**Public Alpha 1.690 · follow-up.** In work/first/cargo-public*.log and cargo-verified.png tested the live M014 build, drove the rig, parked and dismounted. In the same guest state, staged the two distant parking positions. Venn took only the loam. Syn-7 took the remaining electronics and paid 850 (6200 → 7050). Crossed through pedestrian customs, walked in High Quay, spoke with Oren Slate. His line worked while he was invisible. Confirmed 404s for Oren, Mara Argent and Iona Vale. Reproduced separately in hq-before, which logged no actor roots.

**High Quay residents.** The original High Quay model commits had been left on a local private branch, missing from the private main used by Pages. Each archived model was identical to its crowd.js SHA-256, byte length, 24 bones and four clips. Loaded the original packs in a local review (hq-test). Only those three original packs were restored in [private assets #24](https://github.com/Smartsec916/void-runner-licensed-assets/pull/24), merged 554e247c11ccd5ecc0fb942d413bfe0f23e4bba8. Keep the models private. No new Meshy generation, rig, dialogue or voice changes.

**14 Dec · [#851](https://github.com/Smartsec916/the-darknet-district-site/pull/851) · Alpha 1.693.** Tests 2692 and preview 2480 passed. Merged 089ac318d as 8b77de9b777d78a2446fac93609f7aa6debbc75c. Deployment 2481 passed, 73 distinct public game resources verified by SHA-256. All three restored sealed files returned 200, VRPE and the expected length. On the public game (guest profile, account writes disabled), entered via customs, confirmed all three residents and their armatures and used E to hear from Oren. See work/first/hq-live.log, residents-public.png, and the nine chapters in work/first/journey.html with 74 matched comparisons. Repeated the visibility switch in the public West Quay yard. Off/on twice gave 36/13 submitted guest meshes and 2,286,195/1,377,048 triangles both times. Exited the truck back into walking mode. See yard-public.log.

**High Quay street survey.** All four vendor prompts reached the guest sign-in screen on the previous build with the three original packs supplied locally. No transactions. On Alpha 1.693, the E prompt for Crown Terrace is visible at (84.85,6.23) but a second lobby sits in front of the slab and access point. At (0,-175.4) E entered High Quay Station at (0,7.68,-21), still walking with 7,050 credits. The platform approach is very dark. See gate-live.log and gate-proof.png. Recheck the view after walking through the security portal.

**14 Dec · Release checks.** Main Tests 2690 for #850 and 2693 for #851 both passed.

**14 Dec · High Quay street candidate.** At the Crown Terrace entrance the generic glazed lobby hid the entire front and even the property name. Reserve occupied south faces for the homes and stores. The door kit deferred GPU uploads for all thin instances. Only animated parts got flushed in the slider tick. In High Quay upload static and moving groups after assembly, hide unused source meshes, use physical falloff with the freight fixtures, and retain all existing access rules. Check other quarters before expanding this fix. Rebuilt three entrance surrounds with layered smoke glazing, projecting bronze fins and downlights. Added suspended crossing lamps by the eight residents. Both ends land in towers. Uses the existing pool of three point lights, static batching, no new remote files. A future street edit that moves a resident must review their associated crossing.

**Evidence.** 13 pairs of Medium 1280×720 cameras in work/first/crossing-review.html (cross0 and cross3), including 201, 202, 203 shut and opening, the three restored residents, Night Optics and a street view. See final-entries.png and terminals.png. The latter shows the progression from the original to replacing the lobby alone to also uploading the static geometry. The interrupted lantern run caught a material declaration ordering error fixed before review. Discard performance data from the simultaneous lantern2 and lantern-base runs. Four warmed views in the first sequential comparison saved four to six draws and added 3480–3600 triangles. One 112 ms outlier approaching Night Optics warrants a reversed run.

**High Quay follow-up.** The entrance, hallway and return to (84,6) passed using E on Low. Reduced crossing lamp intensity on Low for direct tone mapping. See work/first/low-review.png, soft-low.log and low-hall.png (initial Low). On Medium exclude crossA timings because the Low visit overlapped. Local suite before Low adjustment 2,657 passed and 3 skipped. Entrance tests including the two distinct preset levels passed after the change.

**Coastal line.** Public Alpha 1.693, work/first/solar-live.log. Staged at High Quay Central, E into station, walked W down stairs, A to boarding ramp, E to inspection, W through it and E for Solar Panel Area. Let the train run normally, got out at Solar, walked upstairs and used the exit to quay-west-solar-highlands. Still 7,050 CR and M014 complete. See coastal-check.png and solar-check.png. Inspect the mirrored Solar Panel Area sign in the inspection corridor. The shared station shader is too dark for the approved standard on Medium. The main point light sits over (0,0) at height 4.1 m while the arrival landing is 6 m above the track and High Quay alone has a second lamp near the upper gate. Profile light slot priorities before extending the platform lighting. Preserve the walkable ramps, trains, seat and passenger layout, dwell, stories and fare rules. Review the island approach and platform underpass.

**14 Dec · [#852](https://github.com/Smartsec916/the-darknet-district-site/pull/852) · High Quay.** Head 49bd76be107cd529ea85a8a910ecb28ca9cc6cf7, Tests 2695, preview 2483 and merge 95cb8d3fc9014572af3910673be99bb073049d96. Final local suite 2,657 passed, three skipped. Checked Low via E through Crown Terrace and back after the Low lamp change. No API writes. The High Quay comparisons combine the prior public model recovery and the later geometry and lighting comparison in separate chapters.

**Timing.** Run node work/hq-metrics.cjs in work/district-fidelity. Use cross3 → cross0, then crossB → crossC, excluding the overlapping crossA. 4,920 frames per version across Oren Slate, Crown Terrace, the boulevard and Night Optics. 720p Medium. Median 7.7 → 7.6 ms, p95 11.0 → 11.2 ms. Mean FPS 121.46 → 129.06, slowest 1% 16.09 → 64.57. Above 100 ms, five versus one frame. The 112 ms outlier at Night Optics did not recur on the candidate. The baseline did have ~500 ms gaps. At Crown Terrace itself mean 129.16 → 129.15, 1% 83.60 → 77.38. Boulevard 129.44 → 129.60, 1% 74.71 → 70.04. Varying clocks and host load. Treat sustained rates as roughly level.

**Production verification.** Deployment 2484 and post-merge Tests 2696 both passed. Alpha 1.696, 75 distinct public game resources verified by SHA-256 against the merge. In work/first/public-crown.log and crown-proof.png, entered from freight customs, checked all three resident rigs, read the access prompt, used E at Crown Terrace to enter its hall and E to exit. Returned to High Quay (84,6) with 7,050 CR and completed M014. Staged viewpoints and guest state, no production account writes. The 87 release comparisons and 11 explicitly labeled rail prototype comparisons in work/first/journey.html total 98 matched pairs. Verified chapter navigation and slider in Chrome.

**14 Dec · Production and contact study.** Alpha 1.709 at 7e9aa3f14, Pages 2497. Public HTML and all 90 checked game paths matched. In the guest run M013 was complete and M014 active, walking in 20.8 s. All 18 kitchen, exit and tower cameras in work/first/galley-deployed.html were captured on the deployed game. One Blender galley in each venue. Both sets of three robot arms and both gantries moved. Window routines went from zero playing behind the opaque wall to 13 outside at each exit. The imported Plug & Play glazing and steel left the active meshes behind the wall and returned overhead. Hardwired uses a separate tower, visible in the west street capture. These read-only checks block account and API traffic and use a temporary local guest save.

**14 Dec · Express deployed.** GitHub #860 merged at 6c2685b16945f9b9892ad6aa4980c27ca357bd05. Tests 2715 and 2716 and Pages 2503 and 2504 passed. Local Node 2,676 passed with three asset-dependent skips. Admin inventory refreshed and asset check passed. Public Alpha 1.716 matched the merge for 92 game files including both models and both edited scripts. Chrome public guest run work/first/hsr-public.log used E both ways. The doors opened on both platforms and sealed during both rides, with 16 detailed assemblies and 15 trusses present. The return visitor stood at x 6.41 and relative z −2.26, clear of the camera. High and Low also passed with local assets. Browser verification used staged guest positions with external writes disabled. No physical headset run. Open work/first/express-live.html locally for the 19 camera pairs, all 38 images decoded.

**Rail performance follow-up.** In work/first/express-live.md see x-stock through x-stock3 on 1.713 and x-public through x-public3 on 1.716. Chrome RTX 4050 Laptop, Medium 1280 × 720. Median of three mean FPS values toward city 31.0 → 34.9, median 1% low 3.9 → 8.8, p95 frame time 70.0 → 64.3 ms. Return 50.1 → 48.3, 1% low 27.8 → 26.1, p95 29.6 → 30.7 ms. GPU boost and host load varied. Median triangle submissions fell from 1.80M to 529k city-bound and 500k to 191k on return. City-bound still has 3–6 frames above 100 ms per run. Check mesh activation near the hall and instrument CPU, GPU and shader time separately before changing any culling bounds. Keep every sample. The loading fallback test and earlier candidate notes follow.

**14 Dec · Express review.** The adjacent coastal service shipped with #853. This pass covers the two-car shuttle between the space port and the city and both boarding areas. Rebuild each shared module with Blender in background factory-startup mode using tools/fidelity/quay-express.py and quay-rib.py. Pack separately with node tools/fidelity/pack.cjs --express and --express-rib. Each bay keeps a six-place bench with turned upholstery seams, seat rails, overhead shelf and duct in one vertex-colour primitive. Keep the clear centre aisle and door setback in tests/low-quay-express.test.cjs. One 190,148-byte bay and one 105,284-byte girder serve both trains and both stations. The ordinary bench and rack stay visible until a car has a full set. Platform lights stay local. The platform-side plug doors on both cars follow the existing departure clock. Ten city visitors step clear of the threshold and both ride cameras. The moving cab's opaque end walls reject only fully covered, padded bounds during standard single-camera rides. Leave the existing station, voice, Kiko and mission contracts intact.

**Local verification.** In work/district-fidelity see work/first/express-review.html for 19 paired Chrome views. The camera is train-relative while in motion. Guest staged at the Low Quay freight mission, keyboard E at both prompts, timed ride in each direction, camera rotations, arrival and return. With both new GLBs blocked on Low, hsr-drop confirmed ten fallback meshes, both door cycles and both arrivals. Normal Medium showed 16 seating assemblies and 15 platform trusses and a rider clear of the return camera. Keep the route timings in work/first/x-*-ride.json including stalls. Use node work/run-rate.cjs x-stock x-stock2 x-stock3 x-pier x-pier2. The last two include the bridge support and ship checks. City-bound rose from 27.6–31.5 to 34.7–34.9 FPS. Returns dropped from 48.5–50.3 to 44.7–47.0 FPS with a 462 ms outlier on one return. Whole trips were similar. Recheck return frame times on public builds. Compare the full 16.85 seconds per leg. These guest tools and images stay local.

**14 Dec · Apron resume.** Local gallery work/first/Low Quay Review.html now has 119 matched views across ten groups. Chrome decoded 238 PNGs. Freight visibility is public. Freight lighting is a local preview. Neither the gallery nor temporary guest profiles ship. In work/district-fidelity use work/berth.js as the candidate low-quay.js (supersedes work/deck.js), work/grit-city.js as low-quay-city.js, work/apron-mast.py for Blender, and work/mast-pack.cjs --apron-mast. Rebuild in the checkout root with Blender 5.3 in background factory-startup mode. Work/validate-berth.cjs checks geometry and a light sweep in 10 cm increments. The initial Low setup had 178 positions lacking both warehouse lights. Alternating bays now share two blue canopy slots and the third stays on the gate. No abrupt light jumps or gaps in that sweep on either tested preset. Chrome run work/berth-check.cjs with PROFILE=quay-truck, USE_LIVE_SITE=1, FILTER=1, QUALITY=low gave the eight berth-low-ramp views, at most 2% of the central region below luma 7, and passed the drive and dismount. The Medium code matches the tested grit-new setup. Do not substitute the older clamp or coarse-grain experiments.

**Exact next task.** Recheck the whole apron candidate on High and in motion through the receiving, yard and city lighting boundaries. Measure repeated 1,300-frame camera passes matched for crowd complexity, including the court and 105/106. Separate any recurring ~500 ms pauses from median GPU work and inspect loading during the actual approach. Check the west edge of the apron and the nearly black side passages. Move validated sources into the standard game, Blender and pack paths, retain shape and lighting coverage tests, refresh inventory, run regressions and release independently of the outstanding stage contact study. Keep the former branch’s 1.713 visibility change. No production encounter changes or private model files.

**14 Dec · Freight apron study, local only.** The two load lamps were translating independently from the city. Measured at world y 11.82 and 13.18 beside fixtures at 3.22 and 4.58. Parenting the lamps to the terrace corrected the 8.6 m displacement. All nine outdoor slab meshes also used clamped textures with tiled UVs. Repeat both axes on outdoor paving and the new neutral aggregate and wetness maps. Keep printed signage clamped. Do not alter studio-level ambient light. Local tests reused the existing fixture budget and scoped the existing contrast adjustment to the apron. A 1,736 triangle, 84,360 byte Blender mast fits around the original amber lamp eight times, with all points below 2.4 m within 29 cm of each axis. Original posts stay usable during streaming and a blocked asset test on Low passed. Avoid waiting a fixed time to evaluate kits. One capture missed the streamed models. The next waited for all eight (6.065 s on Medium and 0.454 s on Low).

**14 Dec · Apron comparison.** Local work/first/apron-prototype.html has 16 matched Medium views. Use work/quay-grit.cjs and the quay-truck profile. The source files used in that gallery are work/deck.js, work/grit-city.js, work/apron-mast.py and work/fidelity/apron-mast.glb. Ground textures all reported repeat/repeat in the candidate. The initial cross-session 480-frame runs were inconsistent. Freight 23.5/3.8 to 22.6/3.1, west 106 30.6/3.7 to 35.0/21.4, food court 47.2/19.0 to 37.6/12.8 average/low FPS. Visible crowd and geometry varied by over 400,000 triangles in the court. In the same running scene alternating material, wrap and post visibility only, 600 frames per setting at each camera gave 23.9/11.8 to 25.0/12.9 in freight and 31.9/3.6 to 38.9/22.7 in the court. See work/first/apron-isolate-blocks.json. Different crowd poses, lighting retained and a 499 ms baseline gap make this insufficient evidence to declare performance solved.

**14 Dec · Public repeat.** Main Tests 2713 passed for #859. The 1,300-frame west kitchen repeat compared in rig-confirm.html gave 43.2/18.0 to 46.8/8.0 average/low FPS. Draws 712 to 530. Mean triangles 248,226 to 104,785. Two frames took 507 and 499 ms on the public replay. The earlier blank-canvas reproduction is relevant, but capture compositor and GPU timing before attributing the pauses. Keep both live traces and compare on another host. A second drive and dismount passed, with zero truck or load meshes on returning to the kitchen.

**14 Dec · [#859](https://github.com/Smartsec916/the-darknet-district-site/pull/859) live.** Head 00bfbe64e passed Tests 2711 and Pages preview 2499. Merged 71997fa883adcb2c42c3ff03f0439598ffba7cfe, Pages 2501. Alpha 1.713 HTML and 90 public game paths verified. Work/first/rig-live.html compares seven fixed public views. A fresh local guest on the live site with API writes disabled reached walking mode in 13.48 s. Zero heavy truck or load meshes behind the west kitchen wall and on return. Six on the apron. M014 rig moved from x −102 to −103.933, wheels turned, braked to zero and E exited. Starting position and camera jumps are staged. No changes to accounts or mission rewards. At the west island the 850-frame public pass went from 708 draws and 222,416 triangles to 523 and 73,131. Average FPS 42.5 to 45.0, 1% low 19.4 to 6.1 with a 513.7 ms hitch.

**14 Dec · Freight verification.** Node suite 2,671 passed, three private-asset skips. Candidate code matched work/rig-filter.js by SHA-256. In the isolated guest M014 Chrome run, staged at the driver door, E entered, W moved the loaded truck from x −102, Space braked at −105.415 with wheel rotation, E dismounted, then the staged kitchen view again excluded the rig. Recheck production with work/rig-drive.cjs, PROFILE=quay-truck, USE_LIVE_SITE=1 and no FILTER. These tests do not constitute a full mission replay. The apron is too dark in the dismount camera and needs a practical light pass. Check the return toward 105/106 at the same time.

**14 Dec · Hardwired kitchen visibility.** #858 main Tests 2709 passed. The west island was drawing three trucks, two cargo meshes and warehouse stock through the kitchen wall. Vehicles have independent roots. Limit the existing closed-room primary camera filter to the named vehicle parts on those roots and warehouse racks and pallets. Preserve normal frustum tests through the doorway, around the trucks, in the yard and on secondary and headset views. See work/first/rig-pass.html for eight matched 720p Medium cameras, including the driver position, and rig-repeat.html for a reverse comparison. All four runs showed the same heavy freight mesh counts on street, yard, trailer, loam and driver views (5, 6, 6, 5, 4). Both candidate runs dropped these from five to zero inside and again on returning. No changes to mission state or physics.

At 850 frames, 42.5/19.4 to 48.8/19.3 FPS, mean triangles 222,416 to 73,135. Reverse order at 1,300 frames, 43.2/18.0 to 47.5/19.4 FPS, 248,226 to 97,914 triangles. RTX 4050, 615–630 MHz then 645–780 MHz. Host busy 15–16% then 25–27% with inventory work overlapping the repeat. Different animated poses. Treat the triangle and draw reductions as stronger evidence than these FPS deltas. Keep investigating frame pauses and the dim truck-side walkways. Next check a real M014 drive and the warehouse approach, then return to performer contact, the dark approach to apartments 105/106, encounter participants and their interiors, and the remaining Low Quay queue.

**14 Dec · Stage contact follow-up, local only.** Local work/contact-full.cjs and contact-fit.cjs measure the lowest deformed mesh point relative to the 0.62 m deck. Keep full CPU readbacks strictly diagnostic. Run node work/measure-stage.cjs to compare feet-before, feet-probe, feet-probe2, feet-probe3. Bind-pose grids still missed the boots. The third experiment in work/test-club.js samples the silhouette in 26 directions per foot or toe joint and weight band, eases a bounded parent lift during the dance only, and leaves the clips, holder, walk path and character files alone. Across 180/204/186/213 samples for Ike/Rook/Lil Pinky/Peony the deepest penetration changed from 36/129/108/95 mm to 4/13/14/4 mm. The median for Ike stayed 14 mm above the deck and the others came within 4 mm. A few poses still lifted by 82/46/33 mm for the latter three. At Rook frame 2031 compare the uncorrected position, palette update and interpolation after a long frame. Recheck slow and full-speed transitions, walking feet, outfits and grip before promotion. Do not use a constant lift or ship any sampled licensed geometry.

**14 Dec · Returning cast on public 1.709.** Two more 73 s observations in Chrome. Both pairs walked off and on and resumed dancing. During the sampled incoming routines, Peony and Rook returned to x 27.9 and −41.9, z 375. Median distance from the nearer hand joint to the pole axis measured 7.6 cm and 7.3 cm respectively. This does not measure palm contact. See work/first/pole-deployed.html, pole-live-*-pose.json. Regenerated work/first/Low Quay Review.html with the public kitchen and performer captures. Chrome decoded all 192 image files and exercised the gallery controls.

**14 Dec · Live handoff and frame timing.** #858 head 75f2ef35e passed Tests 2708 and preview 2496. Merged at 7e9aa3f14. Local Node suite 2,670 passed, three private-asset skips. Alpha 1.707 started in 16.49 s, instanced all four pump housings and passed both street walks. Work/first/Low Quay Review.html indexes 96 matched pairs across eight groups, including production comparisons and local encounter rehearsals. Local review, logs, captures, guest fixtures and forced encounter data stay outside the shipped game.

**14 Dec · Frame distributions.** Without discarding any frames, 1,500 samples per run gave Plug & Play p50/p95/p99 frame times in ms of 19.2/29.1/31.4 before and 19.4/27.5/31.3 after, Hardwired 23.1/33.9/37.2 before and 22.8/34.8/39.8 after. Frames over 100 ms went from 3 to 3 and from 3 to 4. Reported device-wide VRAM 2,884 to 2,876 MiB and 3,119 to 3,117 MiB. Host busy 19–20%, clock samples 450–750 MHz. Hardwired still needs investigation. In the longer run mean submitted triangles rose from 239,688 to 256,525 there while falling from 200,072 to 123,929 at Plug & Play. Compare animation-matched frames and test dynamic crowd visibility at the west pass before adding geometry. Keep visible actors and reflections intact.

**14 Dec · Repeatable timing evidence.** At 660 frames per kitchen the candidate caught multiple ~500 ms stalls that the comparison missed. Repeated the two kitchen views at 1,500 frames per camera and build on Medium 1280×720. Public #857 script baseline vs #858 candidate averages and 1% lows were 47.1/7.3 to 47.6/7.0 FPS at Plug & Play, 40.5/9.2 to 40.2/6.9 at Hardwired. Retain the raw distributions in traced-kitchens.html, trace-stock.json and trace-new.json. Chrome frame callbacks stopped at 01.1 and 01.8 seconds past consecutive minutes with the worker clock still running. A separate blank WebGL canvas with no game code or game resources reproduced 495 and 508 ms gaps at 17:47:01.115 and 17:47:01.843 UTC (blank.json). Revisit on a second device or with compositor tracing before assigning a cause. This does not rule out other game-side streaming costs. Walking startup fluctuated between 11.81 and 21.68 s across these checks. No universal speed or memory gains claimed.

**14 Dec · Kitchen and performer handoffs.** Blender tools/fidelity/quay-galley.py then node tools/fidelity/pack.cjs --galley. One shared model (9,496 triangles, 442,256 bytes) streams when the player approaches either club. Preserve robot roots, upper shelves, movement joints, task lights, solid bounds and usable counter fallback. The first Plug & Play benchmark regressed. Skip the exterior tower only behind an opaque wall with no visible doorway. Stop the outside booth clocks while occluded and keep the actors drawable on a turn. Chrome measured 0 visible-side routines playing inside and 13 playing again outside each venue. Compare work/first/galley-review.html. In the 510 frame island comparison Plug & Play dropped from 162,840 to 89,734 submitted triangles. Average/low FPS 49.7/20.5 to 50.0/18.7 there and 40.8/20.7 to 41.7/16.1 at Hardwired. One 139 ms outlier at Hardwired. Use the longer reverse-order repeat for a second reading. See kitchen-low.png for original geometry during asset failure and Low with task lighting. All three counter robots and the gantry moved on both sides.

The public handoffs revealed a 0.70 m displacement for Peony and Rook. The pole routine starts at the pole itself. Keep the walkable marker separate. In two 73 s pairs of live and local rehearsals, median nearer-hand joint distance from the pole during the incoming routines fell from 61.2 to 7.3 cm and 61.1 to 7.1 cm. Compare pole-marks.html and pole-survey/fixed-*-pose.json. Frames are at identical camera positions with different timing. Check the soles of Ike’s boots and individual grip, shoulder and costume contacts next. Rig joint positions alone cannot establish exact mesh contact. No voice, clip, cast or licensed file changes.

**14 Dec · Pump passages released on Alpha 1.707.** #857 head 1516ec40b passed Tests 2706 and preview 2494. Merged bbb4a3950 with Pages 2495. Public HTML and all 89 checked game paths matched. Local full suite 2667 passed with 3 private-asset skips. A repeat after a 44 s warm-up (work/first/tide-calm.html, 420 frames at 720p Medium) gave 42.5/26.2 to 45.1/25.7 average/low FPS at the northeast pump, 48.4/24.1 to 49.0/30.6 crossing from the west, no stalls over 100 ms. The short baseline included 14 stalls over 100 ms, so use the repeats for comparison. Real public progress remains separate from the local test profiles.

**14 Dec · Clubs live at 99aacfd24.** #856 passed Tests 2704 and preview 2492. Pages 2493 deployed Alpha 1.705. Public HTML and 88 game paths matched. The guest repeated the keyboard walk at both stages on production with external writes blocked (work/first/venue-public.png, venue-live-*.png). Both approaches stopped on the solid steps, the glass remained in place and the window actors animated outside. Entry to walking took 14.05 s. This release covers stage hardware, glass finish, booth seating, local lighting, visibility and acoustic panels. The remaining dancer appearance, movement, back rooms and exterior construction are still open.

**14 Dec · Flood pump passages.** The two northern club exits looked straight into almost black, blank walls. Rechecked the southern walls as well. One original 3,476-triangle, 163,212-byte pump housing (Blender tools/fidelity/quay-sluice.py then node tools/fidelity/pack.cjs --sluice) serves four locations. Four hand-drawn hatch paintings share a procedural opaque door atlas with corrosion and flaked paint. Surface lighting comes from the existing nearest-reader light under the work lamp. No new light, collision, mission or interaction. Local work/first/tide-release.html covers ten matched angles against #856. Median central luma in north views 4 to 49 and 53 on Medium. Both walks passed on Medium and again on Low with the housing blocked. All 60 focused Low Quay tests passed. Check the wider connecting walls again. The return toward apartment 105/106 remains particularly dark beyond the hatch pool. Keep other locations, venue improvements and the full game-wide follow-up in scope.

**14 Dec · Venue validation on #856 (2181237c6).** See work/first/venue-release.html for 18 matched Chrome views at 1280×720 Medium including entry cameras in the side passages. After reversing venue order and waiting for both performers, 400 frame samples on #855 then #856 gave mean/1% low FPS of 36.7/19.6 to 39.8/19.6 at Hardwired’s stage, 32.4/3.5 to 38.0/18.9 on its floor, 43.2/27.3 to 41.8/26.1 at Plug & Play’s stage and 33.4/3.3 to 34.6/3.3 on its floor. Variable RTX 4050 clocks (975 vs 525 MHz at Plug & Play) and cast. Walking startup 14.45 and 13.01 s. Repeat at Plug & Play gave 47.8/31.0 and 42.2/25.2 at the stage and 39.6/21.4 on the floor (tide-base). Do not claim a universal speedup. A continuous 69 s Lil Pinky to Peony handoff without captures logged 3,105 frames at 45.0/10.1 FPS. Two ~505 ms pauses mid-dance occurred before render start without a matching browser long task. Long frames also present in stock. Keep investigating browser scheduling and GPU stalls with a native trace. See work/first/uninterrupted-diag.json. No evidence these pauses require dancer animation edits. Do not change casting, routes or schedules to conceal them.

**14 Dec · Low Quay stage and booth candidate.** In work/district-fidelity, rebuild with Blender 5.3 background mode tools/fidelity/quay-venue.py -- NAME then node tools/fidelity/pack.cjs --NAME for petal, wire, velour and rivet. Two stages, two seat kits, 1,343,256 bytes across four single primitives. The room stays furnished on failure. Preserve the existing glass collisions, rear gaps, dancers, Nia, ad playback and service routes. Canopy shares the point-light pool with the stage on approach. Conservative opaque wall rejection applies only to standard cameras facing away from the door. Full suite 2666 passed, 3 private-asset skips. Keyboard entry, approach to both barriers and alley exit passed in Chrome with advancing Ike and Lil Pinky animations and visible returning street performers (venue-walk3). First 350-frame Medium run showed stalls at Hardwired. Recheck on 1.703 after both performers have arrived before releasing. Both side passages end at an underlit blank facade at z392, center x16 and x−30. Prioritize those corners with the remaining venue frontage, robotic kitchen and dancer work. Keep active Low Quay queue below.

**14 Dec · Low Quay encounters and apartments live on Alpha 1.703.** Tests 2702 and preview 2490 passed before #855 merged at 119310b69. Pages 2491 succeeded. Public HTML and 83 game paths matched the merge. In the deployed build, checked the 18 entrance frames and walked the two window passages with a local M014 guest. Both window performers animated. See work/first/public-doors.html and doors-public-stroll-e/w.png. These are street views only. Inspect the interior furniture and remaining branches of the three published encounters separately. Keep test overrides out of production.

**14 Dec · Night kitchens deployed.** Tests 2700 and Pages preview 2488 passed, merged #854 at 2296ce700. Pages 2489 and public SHA-256 checks passed on Alpha 1.701 (82 paths under void-runner, plus HTML). Both food counters opened the right catalog gate with E in an isolated guest session. No purchase or save writes. Use work/first/public-court.html for 14 actual matched public views on 1.698 and 1.701. Entry to walking took 16.38 s in the public check. Do not use its overlapping timing samples as a speedup claim. The separate warm run and repeat are in warm-court.html and quiet-review.html.

**14 Dec · Low Quay encounter fronts and performance.** The 18 addresses receive static frame and reader transforms before the first slider tick. Keep lamps clear of 105/106. One shielded light is restricted to frontage meshes and fades instead of reordering lights. Compare work/first/door-views.html. Locally rehearsed the published Street Tacos and Street Meat openings through four speaker cues per pair and Cherry Byte joining both on the street. See sugar-spice.html, meat-new-*, cherry-new-guest and cherry-buns-guest. Sterling and Dash had been pushed to within 0.8 m of the ordering player. Their greeting now uses the clear aisle, about 1.9 m away. Speech targets and standing gaze stay on the existing rig. No authoring data, voices or odds changed. Follow up on the Street Meat journal showing Taco Socket in its authored objective. Apartment interiors, full branching playback and facial mesh upgrades remain open. At 720p Medium the entrance measured 40.0/20.6 FPS stock, 38.1/14.1 kitchens, 41.5/19.5 after pausing booth animation behind solid walls. Dining 47.5/22.5, 45.7/20.4, 48.5/17.2 respectively with one 101 ms frame in the last run. These are 450-frame averages and 1% lows, with varying NPCs and GPU clocks. Keep investigating the dining tail. Keyboard traversal confirmed visible animation at both windows on return. No new licensed content.

**14 Dec · Low Quay night kitchens.** tools/fidelity/quay-court.py exports buns, socket, mess and pier. Pack each via tools/fidelity/pack.cjs --NAME. Four shared, single-primitive meshes total 1,118,512 bytes. The approach streams them after z=195. Keep shell, service signs and catalog interactions available on load failure. The two food stalls retain their single 12 CR item each. Off-shift specials and combos are advertising only. The 0.72 desktop colour correction fades on the approach, resets on exit and defers to simulations and stations. Explicitly repeat procedural paver textures on both channels. Keep Low separate. Fourteen matched Medium views in work/first/food-final.html. Verify comparable warmed runs separately because the first baseline overlapped the end of the rail check. Test accounts never purchased anything. Published Street Tacos and Street Meat started in local guest rehearsals with four speech callbacks each. Next verify actor-facing shots, Cherry on both routes and apartment readers, including the 18 Low Quay street frames. Do not publish playtest state or alter the encounter graphs.

**14 Dec · Coastal rail deployed.** PR #853 merged at ed112ec5d. Pages 2486 succeeded. On Alpha 1.698 all 76 files checked against the merge matched, including quay-coastal-rail.js. A clean public guest session used movement and E from High Quay through the platform, security and train to Solar, exited to quay-west-solar-highlands and retained 7,050 credits and M013 completion. See work/first/rail853-* and coast-release.png. The open ground outside the destination is too dark. Carry this into the island pass after the owner’s Low Quay priority.

**14 Dec · Low Quay priority queue.** Owner request follows #852. First complete the coastal rail review and verify a stable deployment. Then rebuild both food businesses and the shared court, including original Blender counters, grills, storage, food, table sets, waste, extraction, seating, packaging, fixtures and professionally illustrated menus. West stays blue Between the Buns, east stays pink Taco Socket. Respect the single 12 CR dish in each catalog. Mark printed specials separately and keep encounter code, positions, economy and probability unchanged.

Review all published Low Quay encounters including Street Tacos, Street Meat, Sugar and Spice, the opposite stand and Cherry Byte. Use isolated guest fixtures only. Check contacts, faces, rigs, approach, speech and apartments. Reserve the surrounding streets, businesses, walkways, waterfront, housing, port and freight facilities for the neutral night port pass. Plug & Play and Hardwired need separate geometry and materials while preserving stage glass, venue layout, advertisements, performers and Nia’s mission. Keep the faction reference and permanent art direction authoritative. Run matched camera, navigation, loading, interaction, animation, save, API and performance checks with every batch. Keep shipping stable changes separately, update both documents at each release, then return to the wider journey.

**Next · Coastal rail prototype only.** Continue in work/district-fidelity on codex/coastal-rail-review. The prototype is a local commit after the docs checkpoint, outside public main. See work/first/transit-validation.html for the four exact Medium camera pairs on Alpha 1.693 with the local candidate scripts, plus coastal-proto.png. In work/rail-review.cjs use the cargo-public-high guest and SITE=high, USE_LIVE_SITE=1, TRANSIT=1 to preview the three work/transit-*.js scripts. Omit TRANSIT for public baseline. No account writes. Repeat with the pinned walking camera positions and dock check added after coast-base and coast-new. Walking snapshots on those first runs can vary by up to 3 cm. The four compared positions have identical transforms. Preserve the actual journey and train timetable.

The platform stair was open above the lower roof and the lighting was concentrated at track level. A second dark tint on scanned materials further reduced contrast. The prototype closes the opening, adds suspended lighting channels, handrails, bracing, a destination board, light pools and sign direction fixes and restores surface detail. Central median brightness rose from 4 to 36 for the upper landing, 5 to 21 in inspection and 12 to 26 on the train. In a single 330-frame run per view, average 130.1 → 129.6 station, 130.0 → 130.5 inspection, 129.4 → 129.6 train and 130.8 → 129.8 Solar. Corresponding 1% lows 94.3 → 93.0, 102.3 → 101.0, 83.9 → 80.0 and 94.3 → 91.7. Profile the extra draws per platform and review the ceiling gap, fixtures and supports from both directions. Check underpass light priorities, Greenhouse station, solar exterior, passage both ways and all four presets before integration. Use Blender for the next structural kit. Follow with the High Quay vendors, unassisted Stale encounter and full drive, Venn’s greenhouses, Kestrel cockpit, Meridian station interiors and Tea Room contacts. Continue beyond M014 through all remaining content and revisit the weakest visuals.

**Retest.** The Low visit initially missed a scheduled train. The review harness now waits for the public service phase with time to board. Both coast-low2 and coast-low3 took the scheduled route to the island on Low. The second reduced bright specular highlights on Low only. See low-spec.png. The reverse comparison in transit-reverse.html uses 11 exactly matched cameras and 480 timed frames per measured view. The deployment rolled between the two runs (second-new with local scripts over Alpha 1.693, second-base on public 1.696), so keep it separate. The standing platform still showed 1% low 94.3 → 89.3 at the same mean within 0.3 FPS. Check angled handrails against the steps and camera, light slot saturation near the underpass and thin-instance merging before the next release. The solar landing exterior needs its own pass. Test with the actual remaining presets. 75 local focused tests passed, then the full local suite passed 2,657 with three skipped (work/first/transit-wip.tap). No pricing, train logic, gameplay or licensed assets were changed.

[PR #820](https://github.com/Smartsec916/the-darknet-district-site/pull/820) · Deployed · 44e3f2ed75bb54897bab72b004b69ec233cd6d09 · Pages 2406 · **Alpha 1.618**. Tests run 2618 and Pages passed. Verified public HUD, five scripts and two GLBs against the merge. In isolated public guest Chrome, saved locally, checked seven non-emitting materials, Reading 3.6, Rest 2.4, vending, upper berth, wardrobe cancel and both stair directions. A second run injected one HTTP 503 per script for menu and creator, then a one-frame renderer fault within the browser only. Both retries succeeded. Retry Preview retained the walker and saved into pod-waking with a valid WebGL context. A single simulated menu.js 503 reproduced a missing New Game and downstream failures. Classic startup dependencies now get one ordered retry. Title readiness precedes the started signal and optional cache warming runs separately. A failed creator frame now pauses the preview with Retry and Cancel while retaining the room, walker and selected look. The original public frame stack is unknown. Test with RECOVERY=1 in tests/fitting-bay-browser.cjs. See work/first/restore-recovery.png and boot-live / boot-drop logs. Local Node tests 2,596 passed, three skipped.

**M001 counter, Iris, Admin and meeting area · Deployed.** [PR #821](https://github.com/Smartsec916/the-darknet-district-site/pull/821) · 302f74b4563ad05ebb4b4592093ff07f5e9b92af · Tests 2621 and Pages 2409 passed. Verified **Alpha 1.621**. Public HUD and five scripts plus the two GLBs checked against the merge. Two isolated public guest runs, local saves only, no login or external writes. Started a character, woke, changed lighting, tried vending, exited the pod, closed the key map, answered the V1 call, walked to Iris and Admin and received the introduction. All four Awakening objectives completed. Checked seven aisle meshes, three room lights and the new register. See work/first/shop-live.log, shop-repeat.log and district.html. The second run confirmed 15 kiosk, vending, store, bar, VR and arcade prompts at interaction distance. Wait for VoidKeyMapUI.open before pressing K. Pressing it immediately after E can miss the opening overlay and delay the call. The private room was surveyed using local camera marks. M011 story access, later payment and staff visits remain to be replayed.

| Journey checkpoint | Review, dependencies and work outstanding | Status |
| --- | --- | --- |
| First creator and pod wardrobe | Preview setting only. Black jacket and face were lost against a luminous grid. Physical scanner, local lights and scoped grade now frame the unchanged actor. See release ledger. | Deployed |
| M001 wake and ten pod interiors | Bed, linen, panels and fixtures checked. See release ledger. | Deployed |
| M001 hatch, glass and ID display | Ten positions and interior lighting tested. See ledger. | Deployed |
| M001 room fittings | district-wardrobe, district-stairs, district-stairs-down and the service ladder | Deployed |
| M001 aisle and exit | Check terminal, stair head, wall and floor lighting, vending access and transition to hall | Audited |
| M001 meeting hall and services | Walked the main route, took the call and completed the introduction. Review bar, residents, arcade, terrace, visitor activities, seating, services and inventory close-ups. | Audited |
| M001 shop, district-iris and admin | Register, staff lighting, introduction and private fixtures. See the 13 Dec ledger. | Deployed |
| M001 optional kiosks | Three configurable service bays. See 13 Dec kiosk ledger. | Deployed |
| M001 optional vending | Three vending bays and product stock. See 13 Dec vending ledger. | Deployed |
| District bar | Nyx and the oxygen lounge. See 13 Dec oxygen ledger. | Deployed |
| District arcade | Five active games. See 13 Dec arcade ledger. | Deployed |
| District VR rooms and companions | Viewing strip and attention. See 13 Dec VR ledger. | Deployed |
| Optional simulation scenery | Forest, tropical pier and suite entries checked. Continue inside each world. | Further refinement needed |
| District vestibule | Shared portal and badge reader. See 13 Dec passage ledger. | Deployed |
| Old Town masonry | First exit to the street and painted brick. See 13 Dec alley ledger. | Deployed |
| NeoChinatown alleys | Original paint in three quarters. See 13 Dec side street ledger. | Deployed |
| District ground visibility | Arcade through return. See 13 Dec ground lighting ledger. | Deployed |
| NeoChinatown surfaces | Pavement and crossings. See 13 Dec street light ledger. | Deployed |
| Milked rear lane | Door, bins and both approaches. See the Far South audit. | Further refinement needed |
| Corporate dark areas | Plazas and service lanes. See 13 Dec Corporate ledger. | Deployed |
| Old Town street fittings | Check the approved kit, LOD, instancing, pavement, entrance, traffic, schedules and navigation. | Audited |
| M002–004 | NULL, Juno and camera objectives, The Function and optional Old Town walk, Milked front and staff route, Eva and Fish, Tea Room and associates. Include market, vendors, services, clubs, apartments and local encounter seeds. | M002 candidate tested, M003 accepted. Verify live and continue |
| M005–009 | Avenue, Reyes 105 and Veyra office floors, lift and return, underground arena and tail, Blackrock entrance, contractor network and facility. Review interiors and terminals at objective distance. | Not reviewed |
| M010–012 | District feed, meeting handoff, Kestrel loadout, port, boarding, flight and warp, Meridian dock and Rook. Include Outskirts and rail connections on first access. | Not reviewed |
| M013–014 onward | Rook to West Quay, warehouse receiver and Nia, farms, High Quay. Trace local travel, nightlife, housing, freight, stations and systems from reachable jobs. Check shared destination types once plus local variants. | Not reviewed |

## Continuous review · cycle 1

Start from the resume point. Refresh the index after new content and check published choices against each source key. The ledger gives the tested camera, evidence, performance limits, release state and next tasks. The scene scores below are subjective triage at player distance. Each column runs from 1 for missing or severely disruptive, through 4 for obvious placeholders and 6 for coherent but exposed compromises, to 8 for convincing close inspection and 10 for the strongest current PC reference. Overall is a judgment about the scene in motion. The three priorities are P1 for current progression or a distracting defect, P2 for the next associated visit and P3 for a later polish pass. A dash means that aspect is unobserved or inapplicable. Never infer a score for an individual actor, object or interaction from its surroundings.

Keep previous scores by cycle and scene. Rescore on matched cameras after meaningful changes, record the reason and link the release evidence. Once the reachable mission path, optional branches and remaining accessible registry entries have all been reviewed, start another cycle with the improvements that most affect player visibility and interaction. Revisit older upgrades when new methods pay off. Flag inaccessible and dormant content separately.

| Scene and ledger entry | Geometry | Materials | Textures | Lighting | Shadows | Atmosphere | Animation | Environmental realism | Artistic consistency | Overall | Priority and next review |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Creator fitting bay #816–820 | 6 | 6 | 6 | 7 | 4 | 6 | 5 | 6 | 7 | 6 | P2 Check skin, hair and outfit previews against the saved actor |
| Pod, hatch and upper aisle #817–820 | 7 | 6 | 6 | 7 | 4 | 6 | 6 | 6 | 7 | 6 | P2 Check stair contact, reflections and terrace joins |
| Iris, Admin and counter #821 | 6 | 6 | 6 | 6 | 4 | 6 | 5 | 6 | 6 | 6 | P2 Staff sightlines and private meeting return |
| Service kiosks #822 | 7 | 6 | 6 | 6 | 4 | 6 | — | 6 | 7 | 6 | P3 Label readability under alternate configurations |
| Vending cases #823 | 7 | 6 | 6 | 7 | 4 | 6 | — | 6 | 7 | 6 | P2 Packaging in hand and inventory |
| Nyx and bar #824 | 7 | 6 | 6 | 7 | 4 | 7 | 5 | 6 | 7 | 6 | P2 Counter contact, returning customers and seated poses |
| Arcade #825 | 7 | 6 | 6 | 7 | 4 | 7 | 6 | 6 | 7 | 6 | P3 Check wear variation and reflections |
| VR strip #826 | 6 | 6 | 6 | 6 | 4 | 6 | 6 | 6 | 7 | 6 | P2 Seating, optional worlds and simultaneous visits |
| Vestibule #827 | 7 | 6 | 6 | 6 | 4 | 6 | 7 | 6 | 7 | 6 | P1 Return-view frame spikes and exterior integration |
| First alley, original #827 | 3 | 3 | 4 | 3 | 3 | 4 | — | 3 | 4 | 3 | P1 Glowing photograph and floating paint |
| First alley, masonry pass | 3 | 6 | 7 | 6 | 3 | 6 | — | 5 | 7 | 5 | P1 Flat frontage, pavement and occlusion. Check the taxi post and passage to NULL |
| Other alleys, original | 4 | 3 | 3 | 2 | 3 | 3 | — | 3 | 3 | 3 | P1 Dark walls and repeated type |
| Other alleys, new paint | 4 | 6 | 7 | 6 | 3 | 6 | — | 5 | 7 | 5 | P1 Navigation at the ends of light pools |
| Arcade, scanner and first exit lighting | 5 | 6 | 7 | 7 | 4 | 7 | 6 | 6 | 7 | 6 | P1 Wet kerb, contact and continuation to NULL |
| Street routes and crossing | 4 | 6 | 6 | 6 | 3 | 6 | — | 5 | 6 | 5 | P1 Verify wet curb contact, lit faces, exterior delivery entrance |
| Milked rear lane | 4 | 4 | 4 | 3 | 2 | 4 | — | 4 | 4 | 4 | P1 Streaming floor and caged lamp |
| Corporate streets | 4 | 4 | 3 | 6 | 3 | 5 | — | 4 | 5 | 4 | P2 Vary concrete, improve contact shadows and inspect the taxi stop |

### Rendering and production work

| Priority | Scope | Review method and remaining work | Status |
| --- | --- | --- | --- |
| P1 | Street architecture and ground | Test shared trim, instances, distance transitions, full-wall occlusion, disposal and loading in Old Town. Preserve the existing NULL warm-up during the scan. | In development |
| P1 | Frames and streaming | Compare sustained mean, 1% lows, longest frames, draws, triangles, transfer size, memory, CPU load, GPU activity, temperature and clocks. Repeat outliers. Check scene entry and teardown separately. | Audited |
| P2 | Actors and cutscenes | Separate scores per actor at dialogue and walking distance. Inspect face, eyes, skin, cloth, attachments, contact, gait, gestures, speech and camera cuts. Respect locked art and voices. | Further refinement needed |
| P2 | Lighting, shadows and reflection | Compare scoped contact shading, shadow coverage, occlusion, reflection probes, screen-space reflections and indirect light against the current cost. Keep exposure and bloom appropriate to each setting. | Further refinement needed |
| P2 | Effects and camera | Weather, local steam, fog, fire, particles, atmospheric scatter, depth, motion, filtering and aliasing across presets. | Not reviewed |
| P2 | Babylon renderer | Compare compilation stalls, memory after repeat visits, LOD, culling, batching, KTX2 and meshopt. Compare alternative rendering backends only when supported. | Further refinement needed |
| P2 | Travel and space | At each unlock inspect streets, road vehicles, rail, stations, landing gear, flight surfaces, cockpits, hulls, propulsion, sky, terrain, moons, distant scenery, transitions and combat presentation. | Not reviewed |
| P3 | Remaining visual library | Review each registered item and material variant, previews, rewards, rooms, scenery, machinery, vegetation, robots, interior/exterior joins and reused destinations. Cross-check licensed runtime assets without committing them. | Not reviewed |

Earlier audit context includes [graphics](../VOID_RUNNER_GRAPHICS_AUDIT.md), [characters](CHARACTER_MODEL_AUDIT.md), [smoothness](SMOOTHNESS_AUDIT.md) and [source assets](TESANA_ASSET_AUDIT.md). Confirm findings with current captures before applying older proposals.

## Release ledger

### Creator fitting bay · baseline 86888176 (#815)

- [PR #816](https://github.com/Smartsec916/the-darknet-district-site/pull/816) merged as bdd828c704427a13635ded1004d0eae8deec2637. Verified Alpha 1.606 on Pages (run 2394). Both JavaScript hashes and the GLB matched the tested files. A disposable browser loaded public game assets, saved locally, woke in Pod 01 and walked out with no preview bay or creator lights left. Sign-in and API requests were blocked for that check.
- One optional 475,544-byte Meshopt GLB, one material, three existing light slots. Worn trim atlas, shared construction helpers, stage source and packing checks in `tools/fidelity`. Only diffusers emit. No collision, navigation, account schema, actor, mission or voice changes.
- Test evidence in the producing checkout under `work/first`. Compare baseline and improved first, outfit, turn, wake and exit PNGs. Chrome ANGLE D3D11 on RTX 4050 Laptop, local isolated API and cached public assets. Sealed Pixel, Neon, Dax, vending and three NULL tracks unavailable locally. No physical Ally or VR test.
- Creator frame samples below cover 900 consecutive frames per condition after settling. Low used a 720p viewport and 853×480 internal resolution. Low FPS is the inverse mean of the slowest 1% of intervals. MiB is a whole GPU snapshot. Entry includes initial navigation. Transfer is cumulative browser response body bytes through the first view.

| Build | FPS / 1% low | Mean / max ms | Draws / triangles | MiB | Entry ms | Bytes |
| --- | --- | --- | --- | --- | --- | --- |
| 720p original | 113.30 / 8.33 | 8.83 / 509.2 | 276 / 407264 | 883 | 6064 | 29711961 |
| 720p bay | 129.72 / 96.46 | 7.71 / 16.5 | 274 / 420724 | 897 | 7388 | 30186016 |
| 1080p original | 82.48 / 2.24 | 12.12 / 514.9 | 276 / 407264 | 1083 | 5611 | 29711961 |
| 1080p bay | 129.01 / 103.33 | 7.75 / 10.1 | 274 / 420724 | 1102 | 5460 | 30186016 |
| Low original | 100.48 / 4.32 | 9.95 / 517.1 | 123 / 203554 | 742 | 5091 | 29376945 |
| Low bay | 129.17 / 103.93 | 7.74 / 13.4 | 122 / 210284 | 758 | 5410 | 29851000 |

The table cannot establish a speedup. In a separate 600-frame pair the stalls landed on the new build (one at 720p and two at 1080p), yielding 116.8 and 106.8 FPS versus 129.4 and 129.1. In the longer run they also occurred on unchanged code, sometimes with no script activity. Ordinary 100-frame intervals clustered near 129 on both. Keep monitoring these intermittent ~500 ms stalls, shader warm-up and entry variance on the next pass. Initial shorter full-journey samples reached creation in 6054 → 5540 ms and 6225 → 6376 ms at 720p and 1080p. Largest frame gaps from saving through walking were 178 → 157 ms and 169 → 151 ms respectively. Save to wake took 365 → 297 ms and 353 → 297 ms.

### M001 berth surfaces and fittings · follows #816

- The original cover had only 1 cm clearance and up to 5.2 cm of displacement. The mattress cut through it. Replaced the floating ellipsoids and intersecting cover with stitched, padded surfaces that terminate at the mattress. One shared woven map and the existing fabric normals serve all ten pods. Replaced large luminous rectangles with clipped strips, removed self-light from the fabric, frame, panels and ribs, and kept the existing hatch, music player, sign, light switches and purchases intact.
- A single short-range light follows the selected berth, uses the existing Rest, Reading and Music Sync presets, and includes only capsule surfaces. Low keeps the visible strips, omits the extra light and reduces mesh density. No extra downloaded models or texture files. Test with `PODS=1` and `tests/fitting-bay-browser.cjs`. Local runs checked Q, V, Back, glass exit, K, walking, clothing and save reload at 720p, 1080p and Low. Confirmed all seven non-light materials have zero emission. The local test called the normal entry routine for 02–10, checked light position on both rows and left with E.
- Before lamp priority tuning, compared the same Night Shift Navy appearance, hatch camera and room in Chrome on the RTX 4050. Test names prior/current and priorFull/currentFull in work/first. 480 wake frames and 320 frames looking down. Transfer delta at wake about 2.6 KB. Whole-device memory snapshots at wake 964 → 982 MiB and 1242 → 1210 MiB. Save to wake 264 → 365 ms and 230 → 437 ms. The longest intervals across saving, turning and getting out were 505 → 510 ms and 148 → 509 ms.

| Wake | FPS / 1% low | Mean / median ms | Draws / triangles |
| --- | --- | --- | --- |
| 720p original | 65.4 / 2.0 | 15.3 / 9.0 | 982 / 465730 |
| 720p revised | 93.1 / 4.8 | 10.7 / 8.6 | 980 / 474834 |
| 1080p original | 114.4 / 88.0 | 8.7 / 8.6 | 982 / 465730 |
| 1080p revised | 78.4 / 2.5 | 12.8 / 8.4 | 980 / 474834 |

The same intermittent pauses affect both captures. At 720p the older wake sample stalled six times and the new one twice. At 1080p the counts were zero and four. Keep raw results separate from diagnostic runs.

**Final lamp tuning.** Excluding hallway lights individually delayed the first wake. Prioritizing the scoped lamp instead keeps the room's normal light budget. Diagnostic repeat with Chromium background throttling and frame limiting disabled, same camera and appearance, 640 wake frames and 450 bedding frames. Logs priorCompH/sortedH and priorComp/sorted. Do not mix this run with the game defaults above.

| Wake | FPS / 1% low | Mean / median ms | Entry / save to wake / worst gap ms | Whole GPU MiB | Bytes |
| --- | --- | --- | --- | --- | --- |
| 720p original | 78.7 / 2.5 | 12.7 / 8.4 | 6168 / 358 / 465 | 976 | 37214284 |
| 720p priority | 118.5 / 95.8 | 8.4 / 8.5 | 7049 / 397 / 433 | 977 | 37216839 |
| 1080p original | 118.1 / 94.3 | 8.5 / 8.4 | 6675 / 378 / 157 | 1177 | 37214286 |
| 1080p priority | 121.7 / 91.7 | 8.2 / 8.1 | 5267 / 405 / 186 | 1208 | 37216841 |

Draws and triangles unchanged from the preceding table. Save to wake increased by 39 and 27 ms in this pair. The 720p diagnostic still has sporadic pauses on both builds (wake in the baseline, bedding in the revision). They require broader scene profiling. The 1080p bedding view went from 272.8 to 280.4 FPS, with 218 draws in each. Keep investigating the roughly 1,000 draws at wake and 1,700 in the upper-row view before adding more decorative meshes.

- Local Node regressions passed with 2593 passing and three skips. Chrome journey including all ten entries and exits passed at 720p, 1080p and Low. The test account and API were simulated. Music Sync playback and physical handheld/VR hardware were not tested.
- [PR #817](https://github.com/Smartsec916/the-darknet-district-site/pull/817) merged as 002f163b5b1d16d0bdd9b2f8cf7729f7b5b93b02. Verified **Alpha 1.608** on Pages run 2396. Both releases passed PR checks and post-merge suites. The public game matched the tested creator, core, NeoChinatown and GLB hashes. A fresh isolated Chrome guest saved locally, clicked Reading and Rest (lamp intensity 3.6 and 2.4), opened and closed vending and exited 01 and 10 into walking mode. Seven non-light materials had zero emission. Sign-in and server writes were blocked in that browser.

### M001 hatch surrounds and number plates · baseline 002f163b (#817)

[PR #818](https://github.com/Smartsec916/the-darknet-district-site/pull/818) merged as da720bfe1fff83bcf40fc5c51effd9719600169d. Verified **Alpha 1.613** on Pages run 2401. All three JS hashes and the creator GLB matched. Live guest with server writes and login blocked, local save, Reading and Rest, vending, lower and upper exit and walking passed. Eight non-emitting materials checked. All ten IDs share one noninteractive batch. Public views in work/first/live3-*.png. Bank 240 draws, Pod 01 wake 982 and settled Pod 10 wake 970.

The fascia buried the old numbers, and the heavy faceted ring dominated the wake view. Retained the Blender shell and the exact interaction planes. The rolled gasket uses a dark, non-emitting PBR finish. The inset strips reuse the amber and pink lamps. One 512 × 512 canvas and a single static batch serve ten backlit IDs, with a deeper mount against the curved shell. Low uses 48 profile steps instead of 80 and skips the fasteners. No added model or texture requests. Source in void-runner/neochinatown.js adds 3,102 uncompressed bytes.

Matched cameras under work/first/doors.html in the producing checkout. doorsA and doorsB, Full and Low, are before and after. Checked both angles on the mounts, shared atlas, dark materials, first wake, clickable exit, V and Q, light presets, walking, re-entry and E exit at all ten positions, outfit change, cancellation, missing preview model and save/reload. Local test identity and API. No real account, handheld or headset test. No changes to the music player or dialogue.

GPU Chrome, RTX 4050 Laptop. 600 consecutive frames per row. Low uses 853 × 480 in a 720p viewport. 1% low is the inverse of the mean of the slowest six intervals. Memory covers the whole GPU. Screen refresh capped several views near 165 FPS.

| Mode | View | Build | FPS / 1% low | Mean / worst ms | Draws / triangles | MiB |
| --- | --- | --- | --- | --- | --- | --- |
| 720p | bank | Original | 165.0 / 133.3 | 6.1 / 8.0 | 256 / 355592 | 1336 |
| 720p | bank | Revised | 165.0 / 128.2 | 6.1 / 8.2 | 240 / 380112 | 1320 |
| 720p | wake | Original | 118.3 / 78.5 | 8.5 / 16.6 | 980 / 474834 | 964 |
| 720p | wake | Revised | 114.2 / 68.1 | 8.8 / 17.0 | 982 / 498622 | 951 |
| 720p | upper | Original | 73.2 / 27.8 | 13.7 / 67.5 | 1634 / 845186 | 1097 |
| 720p | upper | Revised | 71.0 / 47.9 | 14.1 / 22.4 | 1718 / 870230 | 1084 |
| 720p | berths | Original | 165.0 / 141.8 | 6.1 / 7.2 | 146 / 330656 | 1224 |
| 720p | berths | Revised | 165.0 / 139.2 | 6.1 / 7.7 | 144 / 354436 | 1208 |
| 1080p | bank | Original | 165.0 / 119.3 | 6.1 / 10.9 | 256 / 355592 | 1588 |
| 1080p | bank | Revised | 164.5 / 95.5 | 6.1 / 14.6 | 240 / 380112 | 1574 |
| 1080p | wake | Original | 111.4 / 70.7 | 9.0 / 17.2 | 980 / 474834 | 1170 |
| 1080p | wake | Revised | 115.8 / 63.1 | 8.6 / 18.3 | 982 / 498622 | 1156 |
| 1080p | upper | Original | 89.0 / 27.2 | 11.2 / 75.9 | 1082 / 836642 | 1288 |
| 1080p | upper | Revised | 64.2 / 46.8 | 15.6 / 24.6 | 1718 / 870236 | 1275 |
| 1080p | berths | Original | 165.1 / 143.5 | 6.1 / 7.3 | 146 / 330656 | 1477 |
| 1080p | berths | Revised | 165.0 / 138.2 | 6.1 / 8.0 | 144 / 354436 | 1462 |
| Low | bank | Original | 164.7 / 105.4 | 6.1 / 14.9 | 116 / 168510 | 1154 |
| Low | bank | Revised | 155.5 / 99.3 | 6.4 / 12.0 | 108 / 165730 | 1139 |
| Low | wake | Original | 164.8 / 107.1 | 6.1 / 13.9 | 378 / 222940 | 863 |
| Low | wake | Revised | 164.8 / 98.5 | 6.1 / 14.3 | 379 / 219794 | 850 |
| Low | upper | Original | 164.8 / 104.9 | 6.1 / 17.3 | 359 / 362558 | 1015 |
| Low | upper | Revised | 94.1 / 42.9 | 10.6 / 31.1 | 732 / 365048 | 921 |
| Low | berths | Original | 164.8 / 119.8 | 6.1 / 12.7 | 67 / 155724 | 1056 |
| Low | berths | Revised | 164.7 / 119.0 | 6.1 / 9.0 | 66 / 152574 | 1042 |

| Mode | Boot ms | Creator ready ms | Confirm to wake ms | Max gap through exit ms | Response bytes at wake |
| --- | --- | --- | --- | --- | --- |
| 720p | 2154 → 2276 | 5446 → 5716 | 263 → 273 | 159 → 168 | 42871769 → 48529801 |
| 1080p | 1927 → 2038 | 5886 → 5449 | 343 → 265 | 183 → 160 | 48526699 → 48529801 |
| Low | 1904 → 1870 | 4918 → 4871 | 320 → 335 | 247 → 254 | 42536753 → 48194785 |

**Upper row diagnostic.** The local runs were sensitive to when Dax and vending finished loading. One additional 5,654,980-byte response had arrived at wake in the revised 720p and Low traces. The local model fallback increased 1080p Pod 10 draws from 948 to 1716 during the original sample. The revised sample already had 1718 throughout. Use the following settled comparison for that view. Public Alpha 1.608 guest with API and sign-in blocked, changing only the JS response in the preview browser. Vending returned HTTP 200. Same cameras, 600 frames after settling. 480p denotes Low.

| Height | Build | FPS / 1% low | Mean / worst ms | Draws |
| --- | --- | --- | --- | --- |
| 1080p | Original | 97.5 / 71.9 | 10.26 / 14.6 | 968 |
| 720p | Original | 100.3 / 75.1 | 9.97 / 14.4 | 968 |
| 1080p | Revised | 93.8 / 75.5 | 10.66 / 13.9 | 974 |
| 720p | Revised | 95.3 / 83.1 | 10.49 / 12.4 | 974 |
| 480p | Original | 164.7 / 125.0 | 6.07 / 8.6 | 371 |
| 480p | Revised | 165.0 / 133.9 | 6.06 / 8.0 | 372 |

Continue profiling load-time stalls separately. Check savings from culling the hallway behind walls before increasing the room's draw budget.

### M001 wardrobe, ladder and terrace stairs · baseline da720bfe (#818)

[PR #819](https://github.com/Smartsec916/the-darknet-district-site/pull/819) merged as 2a860829ec6d9d31882dce53cf347e47ed491efc. Post-merge Tests 2615 and Pages 2403 passed. Verified **Alpha 1.615** at thedarknetdistrict.com. The public NeoChinatown, creator and core scripts and both GLBs matched the merged hashes. One initial creator script fetch returned HTTP 503, then matched on retry.

Public guest Chrome at 720p with login and server writes blocked, local save only. Two complete passes, work/first/live5 and live7. Saved the character, woke, used lighting and vending, exited the upper pod, opened and cancelled the wardrobe and used E up and down the terrace stairs. Confirmed three non-pickable meshes, three scoped lights, seven non-emitting materials and the return to walking. Live7 waited for actual lamp intensity (Reading 3.6 and Rest 2.4) after a fixed 350 ms delay proved unreliable in live5. Draws in live7 were 982 at wake, 972 at settled upper, 242 for the bank, 976 at the wardrobe and 56 at the stairs. The surrounding wall and landing are still very dark. The account warning is expected in this test.

Historical symptoms before #820. Public live4 timed out waiting for New Game after startup. Live6 entered recovery with Retry Preview displayed and no ready character. The original exception was not captured. Live7 completed the full route and three additional cold starts (live8–10) each saved and reached pod-waking with a valid WebGL context. Live8 spent over 28 seconds initializing. No causal link to the 503 or to the graphics changes has been established. Reproduce first with node work/fixture-boot.cjs "Alpha 1.615" and a fresh label argument (update version to current HUD). Log outstanding requests, the VOID frame error stack, context loss and boot stage. Compare normal loading and the isolated account-blocked browser. Full check in work/fixture-retry.cjs. Logs and captures in work/first. Check for overlapping asset or startup changes before editing.

Previous fixtures were an almost black slab, a floating flight with horizontal glowing rails and a flat wardrobe diagram. Blender source in tools/fidelity/aisle.py. Three separately culled meshes, one shared PBR atlas, 8,272 triangles, a 566,344-byte Meshopt GLB with a decoded round trip check. Retain the wall display and redraw its graphic. Local light receivers are the fittings only. Low omits the three local lights. Support geometry is visual only. The stair prompt and return replace traversal as before. The ladder is decorative.

Review district-wardrobe, district-stairs and district-stairs-down in work/first/aisle.html. See also work/fidelity/aisle.png. Verified the existing E prompts, cancel, return coordinates, ten berths, outfit persistence and reload on simulated identity. Blocked GLB test reached the same prompts and returned with fallback meshes. Node suite 2,593 pass and three skips. No voice or music changes. No test on physical Ally or headset.

**Default Chrome measurements.** RTX 4050 Laptop. 600 frames at each camera, inverse mean slowest 1% and whole GPU memory snapshots. 720p and 1080p Medium and 853 × 480 Low. Local fallback vending, missing sealed crowd and NULL tracks. oldRoom, oldRoomFull, beforeRoomLow compared with newRoom variants. Wall clock includes pauses. Gaps count intervals above 100 ms. Compare the separate diagnostic below before drawing conclusions.

| Mode | Camera | FPS / 1% low | Mean / median ms | Gaps | Draws / triangles | MiB |
| --- | --- | --- | --- | --- | --- | --- |
| 720p | wardrobe | 67.3 / 54.5 → 34.1 / 1.9 | 14.9 / 14.8 → 29.4 / 15.4 | 0 → 17 | 1712 / 801968 → 1718 / 806404 | 1140 → 1150 |
| 720p | steps | 165.0 / 148.9 → 84.6 / 2.3 | 6.1 / 6.1 → 11.8 / 7.6 | 0 → 5 | 54 / 233656 → 56 / 243048 | 1422 → 1404 |
| 720p | ladder | 165.0 / 138.9 → 66.1 / 1.9 | 6.1 / 6.1 → 15.1 / 7.6 | 0 → 9 | 100 / 348340 → 104 / 362908 | 1167 → 1150 |
| 720p | wake | 111.6 / 69.9 → 50.4 / 1.9 | 9.0 / 8.8 → 19.9 / 8.9 | 0 → 13 | 982 / 498622 → 982 / 500958 | 951 → 959 |
| 1080p | wardrobe | 35.7 / 2.0 → 31.1 / 1.9 | 28.0 / 14.2 → 32.2 / 14.1 | 17 → 22 | 1712 / 801968 → 1712 / 804304 | 1385 → 1398 |
| 1080p | steps | 59.4 / 1.9 → 84.2 / 2.3 | 16.8 / 7.6 → 11.9 / 7.7 | 11 → 5 | 54 / 233656 → 56 / 243048 | 1384 → 1653 |
| 1080p | ladder | 62.6 / 1.9 → 59.5 / 1.9 | 16.0 / 7.7 → 16.8 / 7.6 | 10 → 11 | 100 / 348340 → 104 / 362908 | 1386 → 1400 |
| 1080p | wake | 50.9 / 1.9 → 58.0 / 2.0 | 19.6 / 8.7 → 17.2 / 8.8 | 13 → 10 | 982 / 498622 → 982 / 500958 | 1150 → 1163 |
| Low | wardrobe | 93.6 / 3.9 → 51.7 / 1.9 | 10.7 / 8.0 → 19.3 / 8.5 | 3 → 13 | 727 / 327180 → 727 / 328348 | 968 → 982 |
| Low | steps | 69.8 / 2.0 → 84.3 / 2.3 | 14.3 / 7.7 → 11.9 / 7.6 | 8 → 5 | 21 / 111464 → 22 / 116160 | 1162 → 1176 |
| Low | ladder | 59.6 / 2.0 → 62.8 / 1.9 | 16.8 / 7.7 → 15.9 / 7.6 | 11 → 10 | 44 / 149526 → 46 / 156810 | 970 → 981 |
| Low | wake | 70.2 / 2.0 → 69.9 / 2.0 | 14.3 / 7.7 → 14.3 / 7.6 | 8 → 8 | 379 / 219794 → 379 / 220962 | 822 → 823 |

| Mode | Navigation to creator ms | Save to wake ms | Worst transition gap ms | Bytes at wake |
| --- | --- | --- | --- | --- |
| 720p | 5441 → 7734 | 258 → 712 | 146 → 523 | 37219951 → 37788808 |
| 1080p | 6851 → 8425 | 563 → 505 | 525 → 516 | 37219945 → 37788808 |
| Low | 7116 → 7703 | 353 → 793 | 510 → 521 | 36884925 → 37453792 |

**Frame pacing investigation.** Pauses of about 500 ms appeared in both versions, including a repeat without background throttling. GPU power and thermal limit flags appeared intermittently. Their involvement is uncertain. A blank 1080p WebGL clear in the same headless Chrome produced 14 gaps over 100 ms in 780 frames. Timer gaps stayed under 28 ms. Without rendering, requestAnimationFrame showed no such gaps. Switching ANGLE to OpenGL still showed pauses. A Direct3D 11 diagnostic disabling DirectComposition in the test process eliminated the half-second pauses in the matched game sample. This does not prove a general driver diagnosis or a fix for players. No production flags or machine settings changed.

**Diagnostic pair.** composeA and composeB, same GPU, 300 frames per camera with --disable-direct-composition and background throttling disabled. No changes to the game loop or graphics quality. Local input and GPU timing only. The wardrobe view includes local vending fallback.

| Mode | Camera | FPS / 1% low | Mean / median ms | Gaps |
| --- | --- | --- | --- | --- |
| 720p | wardrobe | 64.7 / 37.8 → 71.0 / 62.8 | 15.5 / 15.0 → 14.1 / 14.0 | 0 → 0 |
| 720p | steps | 165.1 / 127.1 → 165.0 / 129.3 | 6.1 / 6.1 → 6.1 / 6.1 | 0 → 0 |
| 720p | ladder | 165.0 / 124.5 → 165.0 / 127.7 | 6.1 / 6.2 → 6.1 / 6.1 | 0 → 0 |
| 720p | wake | 113.9 / 98.4 → 120.5 / 106.0 | 8.8 / 8.7 → 8.3 / 8.3 | 0 → 0 |
| 1080p | wardrobe | 69.2 / 54.0 → 70.2 / 56.7 | 14.4 / 14.3 → 14.2 / 14.1 | 0 → 0 |
| 1080p | steps | 165.1 / 132.2 → 165.0 / 125.5 | 6.1 / 6.1 → 6.1 / 6.1 | 0 → 0 |
| 1080p | ladder | 165.1 / 123.0 → 165.1 / 126.1 | 6.1 / 6.0 → 6.1 / 6.1 | 0 → 0 |
| 1080p | wake | 117.1 / 97.1 → 120.0 / 101.7 | 8.5 / 8.5 → 8.3 / 8.3 | 0 → 0 |
| Low | wardrobe | 134.2 / 94.3 → 133.8 / 94.6 | 7.5 / 7.4 → 7.5 / 7.4 | 0 → 0 |
| Low | steps | 164.9 / 127.1 → 165.0 / 126.6 | 6.1 / 6.1 → 6.1 / 6.1 | 0 → 0 |
| Low | ladder | 165.1 / 120.0 → 165.0 / 130.4 | 6.1 / 6.1 → 6.1 / 6.1 | 0 → 0 |
| Low | wake | 165.0 / 119.0 → 165.2 / 123.5 | 6.1 / 6.0 → 6.1 / 6.0 | 0 → 0 |

### M001 · earlier shop sightline study · Superseded

Baseline 2a860829. No shop or actor changes deployed. Walked Awakening in fresh local campaigns with simulated identity and saves. Skipped the intro cinematic with K. Used W with scripted headings, L on the V1 home screen, the incoming call bar and hangup, E at Iris, Escape, E at Admin and Receive Admin’s introduction. All four objectives (exit-pod, message, speak, introduction) and mission completion passed. The local test adjusted position to repeat camera marks after walking each leg. Older tests/mission-001-browser.cjs expects the call to open immediately and close on hangup. The current UI retains an ended call. Keep current game behavior when updating the test.

- district-iris and admin · 49,777 and 47,122 body vertices respectively in the inspected scene. Existing actors and speech surfaces retained. Original 1.70 m register completely obscures Iris at the E prompt. A tilted 1.322 m display clears her face. Its first prototype lacked support at the back. Revised Blender mesh seats a tapered plinth on the steel cap, removes hidden merchandise and the redundant reader, and aligns to the existing 1.10 m case height. Existing 8 × 1.1 m footprint and interaction anchors retained. Local only. The original actor lighting still needs review during speech and idle movement.
- Follow work/first/iris.html for matched views, work/braced/brace.png for the Blender inspection and work/first/braceBFull-{tray,oblique,iris-talk,intro,received}.png for nearby views. Local assets live in the district-fidelity checkout's ignored work directory. work/first/counter-braced.patch contains the generator, GLB, manifest and scene changes against #819. Validated with git apply --check. Ignore the superseded counter-study.patch and counter.html. Rebuild with node work/brace.cjs, Blender 5.3 in background with work/brace.py, then node work/pack-braced.cjs. Packed GLB 43,396 → 30,324 bytes, 996 → 568 triangles, round trip checked.
- Real game in isolated Chrome on the RTX 4050 Laptop, diagnostic composition switch as above. 300 frames per sample. First prototype completed six runs at 720p, 1080p and Low with and without the override. See work/first/counter-metrics.md. Initial 1080p Iris average changed from 138.7 to 107.1 with about 93k more triangles. Reverse order retest logged active meshes including Bishop and Mags entering and leaving view. The geometry workload changed even between samples on the same build. Performance attribution is unresolved. No release decision from these samples.
- Revised preview at 1080p Medium, work/first/repeatAFull.json against braceBFull.json. Entry 5,611 → 5,409 ms, wake transition 161 → 159 ms. Some local packaged crowd, vending and music resources unavailable. Actor counts differed between sessions. These numbers are observations with device-wide memory, not a measured speedup or a regression verdict.

| View | Average / 1% low FPS | Mean / worst ms | Draws / triangles | Device MiB |
| --- | --- | --- | --- | --- |
| Iris first sample | 131.0 / 92.3 → 133.1 / 102.7 | 7.6 / 12.7 → 7.5 / 10.6 | 532 / 643790 → 532.8 / 587010 | 1815 → 1902 |
| Register first sample | 106.8 / 79.4 → 135.0 / 98.0 | 9.4 / 13.3 → 7.4 / 10.5 | 528 / 742452 → 520 / 649038 | 1815 → 1902 |
| Admin | 107.6 / 89.8 → 101.8 / 83.8 | 9.3 / 11.2 → 9.8 / 12.0 | 566 / 927994 → 568 / 928334 | 1824 → 1910 |

Before releasing, repeat with matching resident visibility, public-equivalent assets, 720p, 1080p, Low and normal browser composition. Review shop fallback, contact from both sides, access to cases, lighting and the visit schedule. Test the mission and shop services. Check expression, gaze, hands, feet, lip sync and contact during transitions without changing identities or dialogue. Meeting room and adjacent arcade, vending, bar, terminal, wall, floor and stair landing are still open.

### M001 · counter and meeting area · 13 Dec 2026

- In Blender, tools/fidelity/counter.py uses the shared interior kit. Replaced the 1.70 m sightline obstruction with an angled 1.322 m screen, tapered brace and lower housing. Removed duplicate merchandise and reader from the kit while retaining the existing room props. Counter footprint and 1.10 m top unchanged. The Meshopt file shrank from 43,396 to 30,324 bytes and from 996 to 568 triangles.
- tools/fidelity/briefing.py adds four batches to the aisle atlas. The vent panels, planted table base, recessed service strip, six swivel chairs, cup and tablet, suspended fixture and door surround share the existing PBR material. The aisle file grew from 566,344 to 1,036,636 bytes and 8,272 to 17,960 triangles. Combined increase 457,220 bytes. The first candidate exceeded the Pages media threshold. Packing the atlas coordinates as normalized 16-bit values saved 80,256 bytes. Inspect work/braced/brace.png and work/fidelity/briefing.png. A first pass submitted about 19k extra triangles at wake. Now the closed door hides the private fittings from outside. No new room or staff point lights on Low.
- Kept Iris and Admin's own models, clothes, hair, poses and voices. Two short-range lights per actor at the ceiling tubes. Verified both in the first eight Babylon light slots for each body and both speech meshes after load. Inspected feet at floor height, 24 bones per rig, eight speech targets per mouth surface and head close-ups (work/first/aim1-irisNear.png and aim1-adminNear.png). Admin's existing idle can lean and turn to the side. Leave rig changes to the ongoing character work. Audio sync and later story visits still need a listening and animation pass.
- Simulated local campaign. Creator, pod, V1 incoming call via the home bar, hang up, approach with W, E at Iris, Escape, E at Admin, receive introduction. All four Awakening objectives completed. Local fixed-camera survey inside the restricted room, with closed and open visibility checks. M011 Leverage, later payment and staff visits still require story playthrough. Existing meetingOpen, adminOccupied, service gates, saving, visits and prompt distances unchanged. No new progression limits.
- RTX 4050 Laptop in Chrome with D3D11. Medium at 1280×720 and 1920×1080, Low at 853×480 internal. Local diagnostic Chrome disabled direct composition. Independent resident paths change visible geometry. Isolated shots hide passing residents after the normal Iris sample. Local Dax, vending and some media could fall back. Live guest runs block sign-in and server writes. No physical Ally or headset test.

The following measurements used the pre-pack candidate with float UVs. The 33 camera pairs below use 300 frames per view. Raw files in work/first/prePair* and afterPair*. Before → revised. Device memory covers the whole GPU. Time to creator ready / longest observed creator-to-walk gap (ms) at 720p was 15327 / 335 → 5396 / 183, 1080p 19474 / 575 → 5300 / 175, Low 10651 / 714 → 17905 / 582. Cold load and frame tails varied on both builds. The shared asset increase applies at pod entry. No startup speedup inferred.

Performance investigation. An earlier finalHall run fell to 45.7 FPS at Admin at 465 MHz. At comparable clocks the 720p result was 111.9 → 107.8 and the repeat was 111.8 → 107.0. In the extended 1080p walk, the GPU reported 1800 → 765 MHz at Admin and 2610 → 1575 MHz at Iris. See the full slower run below. Low showed the opposite swing. Do not compare those samples as if GPU speed and visible residents were constant.

In a separate 1080p in-scene test (lightsFull), toggled just the staff lights for six intervals of 300 frames per character. Median at Iris at 2625 MHz was 120.6 off and 118.1 on. At Admin, 89.6 off at 1680 MHz vs 91.3 on at 1650 MHz. In the independent staff-only route (preStaffFull → afterStaffFull), Admin held 109.5 → 110.9 with 558 → 560 draws. Iris fell 105.3 → 98.8 and 110.4 → 94.2 in that pair, with 530 → 534 draws. Two additional samples follow.
Reversed-order 1080p check (preConfirmFull → afterConfirmFull). Iris 132.3 → 131.0 and 133.7 → 132.2 at 2625–2640 MHz. Admin 131.5 → 128.3 at 2460 → 2355 MHz, then 130.0 → 108.0 as clocks fell from 2445 to 2055 MHz and draws increased by nine. Pod wake 119.6 → 117.5. The large drop did not persist at comparable clocks. Keep monitoring sustained play and frame tails. Confirmation creator load / longest gap 5235 / 163 → 5511 / 158 ms. In the full routes, save-to-pod wait (ms) at 720p was 671 → 281, 1080p 813 → 285 and Low 876 → 769.

| Setting | Camera | FPS mean / slowest 1% | Mean / longest frame ms | Draws / submitted triangles | Device MiB | Frames over 100 ms |
| --- | --- | --- | --- | --- | --- | --- |
| 720p | Iris | 130.8 / 97.7 → 126.6 / 90.9 | 7.6 / 10.6 → 7.9 / 11.6 | 532 / 643944 → 538 / 738034 | 1669 → 1664 | 0 → 0 |
| 720p | Counter | 134.6 / 105.3 → 130.5 / 104.9 | 7.4 / 9.8 → 7.7 / 9.8 | 518 / 649422 → 522 / 650522 | 1669 → 1664 | 0 → 0 |
| 720p | Admin | 111.9 / 83.6 → 107.8 / 87.0 | 8.9 / 12.6 → 9.3 / 11.6 | 558 / 557208 → 560 / 558300 | 1671 → 1667 | 0 → 0 |
| 720p | Entrance | 165.4 / 112.8 → 163.5 / 104.2 | 6.0 / 9.1 → 6.1 / 10.0 | 248 / 402312 → 252 / 477406 | 1565 → 1560 | 0 → 0 |
| 720p | Hall | 113.2 / 84.3 → 106.5 / 77.3 | 8.8 / 12.4 → 9.4 / 13.8 | 652 / 1172984 → 664 / 1276641 | 1565 → 1560 | 0 → 0 |
| 720p | Table | 165.3 / 124.0 → 165.0 / 128.2 | 6.0 / 8.2 → 6.1 / 7.9 | 150 / 296172 → 164 / 315064 | 1565 → 1560 | 0 → 0 |
| 720p | Seating | 164.8 / 126.6 → 165.0 / 121.0 | 6.1 / 8.1 → 6.1 / 8.5 | 96 / 275840 → 104 / 293036 | 1597 → 1592 | 0 → 0 |
| 720p | Secure link | 164.8 / 124.5 → 165.0 / 127.7 | 6.1 / 8.6 → 6.1 / 8.0 | 90 / 323524 → 94 / 339440 | 1631 → 1627 | 0 → 0 |
| 720p | Return | 61.1 / 42.1 → 65.4 / 53.9 | 16.4 / 24.4 → 15.3 / 18.6 | 1650 / 1171248 → 1656 / 1194281 | 1631 → 1627 | 0 → 0 |
| 720p | Pod | 52.8 / 13.1 → 106.1 / 75.8 | 19.0 / 88.8 → 9.4 / 14.6 | 982 / 500958 → 986 / 502058 | 1015 → 1007 | 0 → 0 |
| 720p | Iris (isolated) | 133.6 / 104.2 → 125.2 / 70.3 | 7.5 / 9.8 → 8.0 / 15.5 | 530 / 551054 → 534 / 552154 | 1669 → 1664 | 0 → 0 |
| 1080p | Iris | 112.6 / 52.4 → 73.7 / 49.5 | 8.9 / 20.9 → 13.6 / 20.5 | 530 / 551054 → 539 / 799269 | 1811 → 1892 | 0 → 0 |
| 1080p | Counter | 121.6 / 81.7 → 66.3 / 39.8 | 8.2 / 12.8 → 15.1 / 26.5 | 518 / 649422 → 522 / 650522 | 1811 → 1892 | 0 → 0 |
| 1080p | Admin | 91.4 / 63.7 → 48.9 / 25.0 | 10.9 / 15.8 → 20.4 / 41.8 | 558 / 557208 → 565 / 558396 | 1820 → 1900 | 0 → 0 |
| 1080p | Entrance | 104.5 / 58.6 → 164.7 / 121.5 | 9.6 / 18.6 → 6.1 / 8.5 | 248 / 402312 → 252 / 496294 | 1703 → 1784 | 0 → 0 |
| 1080p | Hall | 109.4 / 83.8 → 114.1 / 84.5 | 9.1 / 13.0 → 8.8 / 12.3 | 646 / 1171432 → 652 / 1264448 | 1703 → 1784 | 0 → 0 |
| 1080p | Table | 165.0 / 126.6 → 165.0 / 126.1 | 6.1 / 8.1 → 6.1 / 8.2 | 150 / 296172 → 164 / 315064 | 1703 → 1785 | 0 → 0 |
| 1080p | Seating | 165.2 / 120.0 → 165.1 / 119.0 | 6.1 / 8.6 → 6.1 / 8.7 | 96 / 275840 → 104 / 293036 | 1735 → 1817 | 0 → 0 |
| 1080p | Secure link | 165.0 / 121.0 → 165.0 / 128.2 | 6.1 / 8.5 → 6.1 / 8.4 | 90 / 323524 → 94 / 339440 | 1770 → 1852 | 0 → 0 |
| 1080p | Return | 56.7 / 39.0 → 59.5 / 37.5 | 17.6 / 25.8 → 16.8 / 31.3 | 1646 / 1169276 → 1659 / 1281566 | 1770 → 1855 | 0 → 0 |
| 1080p | Pod | 32.7 / 9.7 → 112.9 / 76.3 | 30.6 / 108.7 → 8.9 / 13.6 | 982 / 500958 → 986 / 502058 | 1190 → 1443 | 2 → 0 |
| 1080p | Iris (isolated) | 125.0 / 77.3 → 89.1 / 60.9 | 8.0 / 15.5 → 11.2 / 16.7 | 530 / 551054 → 534 / 552154 | 1811 → 1892 | 0 → 0 |
| Low | Iris | 111.7 / 55.0 → 164.4 / 122.0 | 9.0 / 20.6 → 6.1 / 8.4 | 211 / 242191 → 212 / 242739 | 1436 → 1509 | 0 → 0 |
| Low | Counter | 117.2 / 56.0 → 146.6 / 75.9 | 8.5 / 22.0 → 6.8 / 16.5 | 208 / 287986 → 209 / 288534 | 1436 → 1515 | 0 → 0 |
| Low | Admin | 74.7 / 38.2 → 136.3 / 104.5 | 13.4 / 30.1 → 7.3 / 9.9 | 226 / 241236 → 226 / 241780 | 1439 → 1509 | 0 → 0 |
| Low | Entrance | 165.1 / 118.6 → 165.0 / 131.6 | 6.1 / 9.0 → 6.1 / 7.8 | 96 / 193488 → 97 / 240477 | 1457 → 1335 | 0 → 0 |
| Low | Hall | 116.1 / 88.5 → 140.4 / 90.6 | 8.6 / 11.5 → 7.1 / 12.1 | 224 / 482850 → 228 / 532018 | 1457 → 1335 | 0 → 0 |
| Low | Table | 165.1 / 121.0 → 164.2 / 114.1 | 6.1 / 8.4 → 6.1 / 9.0 | 58 / 140036 → 64 / 149480 | 1467 → 1335 | 0 → 0 |
| Low | Seating | 165.1 / 117.6 → 164.9 / 127.1 | 6.1 / 9.2 → 6.1 / 8.0 | 36 / 132734 → 39 / 141330 | 1499 → 1367 | 0 → 0 |
| Low | Secure link | 152.0 / 85.7 → 162.8 / 106.4 | 6.6 / 13.8 → 6.1 / 10.6 | 33 / 156576 → 34 / 164532 | 1465 → 1402 | 0 → 0 |
| Low | Return | 59.2 / 27.0 → 69.1 / 36.8 | 16.9 / 41.9 → 14.5 / 28.8 | 709 / 542426 → 718 / 553207 | 1469 → 1490 | 0 → 0 |
| Low | Pod | 87.3 / 49.3 → 100.1 / 33.0 | 11.5 / 21.7 → 10.0 / 32.3 | 379 / 220962 → 380 / 221510 | 916 → 839 | 0 → 0 |
| Low | Iris (isolated) | 120.1 / 70.8 → 163.9 / 117.6 | 8.3 / 14.3 → 6.1 / 9.0 | 211 / 242191 → 212 / 242739 | 1436 → 1508 | 0 → 0 |

### Final packed release and service survey · 13 Dec 2026

- Pages initially rejected the 1,116,892-byte model. Standard normalized 16-bit UVs brought it to 1,036,636 bytes with unchanged triangles and textures. Meshopt round-trip, policy check and packed-fixtures browser run passed. The two revised models add 457,220 bytes together.
- A local mock account completed M001 at all three settings with the final pack. The 33 matched camera pairs in work/first/district.html are prePair* → packedHall*. The table held 165 FPS at both Medium resolutions. Time to creator ready / maximum observed creator-to-exit gap in milliseconds was 15327 / 335 → 5676 / 151 at 720p, 19474 / 575 → 5379 / 167 at 1080p and 10651 / 714 → 6959 / 332 at Low. System load, clocks and crowd differ between cold runs. Do not infer faster startup.
- One extended 1080p run fell to 44.4 FPS at Iris and 40.7 at Admin, both at 840 MHz. Repeated 300-frame samples in both orders with passing residents hidden, 4,200 frames per actor per build. The original also stalled with total host CPU at 87–99%. The aggregate below includes these stalls. At a sampled 2625 MHz Iris averaged 126.1 / 88.3 → 132.4 / 99.7 (2100 vs 1800 frames). The slowdown did not consistently follow the graphics change. Continue checking slow frames on extended playthroughs. No physical Ally or headset validation.

| 1080p | FPS mean / slowest 1% | Mean / longest frame ms | Draws / triangles | Device MiB | Sampled GPU MHz | Host busy % |
| --- | --- | --- | --- | --- | --- | --- |
| iris | 52.7 / 8.6 → 117.4 / 64.7 | 19.0 / 257.9 → 8.5 / 41.2 | 530 / 551054 → 534 / 552154 | 1841 → 1851 | 1895 → 2471 | 62 → 26 |
| admin | 103.6 / 54.3 → 105.3 / 51.5 | 9.7 / 23.4 → 9.5 / 25.0 | 559 / 557231 → 560 / 558306 | 1837 → 1763 | 2007 → 1981 | 34 → 34 |

| Setting | Camera | FPS mean / slowest 1% | Mean / longest frame ms | Draws / submitted triangles | Device MiB | Frames over 100 ms |
| --- | --- | --- | --- | --- | --- | --- |
| 720p | Iris | 130.8 / 97.7 → 124.9 / 81.5 | 7.6 / 10.6 → 8.0 / 14.5 | 532 / 643944 → 538 / 726878 | 1669 → 1665 | 0 → 0 |
| 720p | Counter | 134.6 / 105.3 → 136.0 / 102.7 | 7.4 / 9.8 → 7.4 / 10.3 | 518 / 649422 → 522 / 650522 | 1669 → 1665 | 0 → 0 |
| 720p | Admin | 111.9 / 83.6 → 111.5 / 85.7 | 8.9 / 12.6 → 9.0 / 12.5 | 558 / 557208 → 560 / 558300 | 1671 → 1667 | 0 → 0 |
| 720p | Entrance | 165.4 / 112.8 → 164.0 / 114.5 | 6.0 / 9.1 → 6.1 / 9.3 | 248 / 402312 → 252 / 496294 | 1565 → 1560 | 0 → 0 |
| 720p | Hall | 113.2 / 84.3 → 108.5 / 81.3 | 8.8 / 12.4 → 9.2 / 12.7 | 652 / 1172984 → 664 / 1268920 | 1565 → 1560 | 0 → 0 |
| 720p | Table | 165.3 / 124.0 → 165.0 / 123.5 | 6.0 / 8.2 → 6.1 / 8.6 | 150 / 296172 → 164 / 315064 | 1565 → 1561 | 0 → 0 |
| 720p | Seating | 164.8 / 126.6 → 165.2 / 122.4 | 6.1 / 8.1 → 6.1 / 8.4 | 96 / 275840 → 104 / 293036 | 1597 → 1593 | 0 → 0 |
| 720p | Secure link | 164.8 / 124.5 → 164.8 / 125.0 | 6.1 / 8.6 → 6.1 / 8.2 | 90 / 323524 → 94 / 339440 | 1631 → 1627 | 0 → 0 |
| 720p | Return | 61.1 / 42.1 → 64.6 / 53.6 | 16.4 / 24.4 → 15.5 / 19.4 | 1650 / 1171248 → 1664 / 1376054 | 1631 → 1630 | 0 → 0 |
| 720p | Pod | 52.8 / 13.1 → 116.7 / 77.9 | 19.0 / 88.8 → 8.6 / 13.5 | 982 / 500958 → 986 / 502058 | 1015 → 1007 | 0 → 0 |
| 720p | Iris (isolated) | 133.6 / 104.2 → 130.1 / 98.7 | 7.5 / 9.8 → 7.7 / 10.6 | 530 / 551054 → 534 / 552154 | 1669 → 1665 | 0 → 0 |
| 1080p | Iris | 112.6 / 52.4 → 44.4 / 25.4 | 8.9 / 20.9 → 22.5 / 40.1 | 530 / 551054 → 543 / 830555 | 1811 → 1901 | 0 → 0 |
| 1080p | Counter | 121.6 / 81.7 → 40.6 / 13.5 | 8.2 / 12.8 → 24.6 / 92.3 | 518 / 649422 → 522 / 650522 | 1811 → 1901 | 0 → 0 |
| 1080p | Admin | 91.4 / 63.7 → 40.7 / 22.1 | 10.9 / 15.8 → 24.6 / 52.5 | 558 / 557208 → 560 / 558300 | 1820 → 1705 | 0 → 0 |
| 1080p | Entrance | 104.5 / 58.6 → 165.1 / 115.8 | 9.6 / 18.6 → 6.1 / 9.7 | 248 / 402312 → 250 / 403404 | 1703 → 1795 | 0 → 0 |
| 1080p | Hall | 109.4 / 83.8 → 88.0 / 55.2 | 9.1 / 13.0 → 11.4 / 18.5 | 646 / 1171432 → 656 / 1079682 | 1703 → 1795 | 0 → 0 |
| 1080p | Table | 165.0 / 126.6 → 165.0 / 120.0 | 6.1 / 8.1 → 6.1 / 8.4 | 150 / 296172 → 164 / 315064 | 1703 → 1796 | 0 → 0 |
| 1080p | Seating | 165.2 / 120.0 → 160.2 / 107.5 | 6.1 / 8.6 → 6.2 / 10.6 | 96 / 275840 → 104 / 293036 | 1735 → 1828 | 0 → 0 |
| 1080p | Secure link | 165.0 / 121.0 → 154.3 / 84.0 | 6.1 / 8.5 → 6.5 / 12.3 | 90 / 323524 → 94 / 339440 | 1770 → 1862 | 0 → 0 |
| 1080p | Return | 56.7 / 39.0 → 39.6 / 23.4 | 17.6 / 25.8 → 25.2 / 46.2 | 1646 / 1169276 → 1660 / 1373724 | 1770 → 1866 | 0 → 0 |
| 1080p | Pod | 32.7 / 9.7 → 118.2 / 88.5 | 30.6 / 108.7 → 8.5 / 14.0 | 982 / 500958 → 986 / 502058 | 1190 → 1443 | 2 → 0 |
| 1080p | Iris (isolated) | 125.0 / 77.3 → 41.2 / 15.4 | 8.0 / 15.5 → 24.3 / 73.8 | 530 / 551054 → 539 / 552236 | 1811 → 1901 | 0 → 0 |
| Low | Iris | 111.7 / 55.0 → 134.0 / 58.5 | 9.0 / 20.6 → 7.5 / 23.2 | 211 / 242191 → 213 / 289234 | 1436 → 1437 | 0 → 0 |
| Low | Counter | 117.2 / 56.0 → 109.6 / 50.0 | 8.5 / 22.0 → 9.1 / 24.8 | 208 / 287986 → 209 / 288534 | 1436 → 1434 | 0 → 0 |
| Low | Admin | 74.7 / 38.2 → 80.1 / 33.6 | 13.4 / 30.1 → 12.5 / 34.0 | 226 / 241236 → 226 / 241780 | 1439 → 1441 | 0 → 0 |
| Low | Entrance | 165.1 / 118.6 → 165.0 / 119.0 | 6.1 / 9.0 → 6.1 / 9.2 | 96 / 193488 → 96 / 194032 | 1457 → 1251 | 0 → 0 |
| Low | Hall | 116.1 / 88.5 → 165.1 / 128.8 | 8.6 / 11.5 → 6.1 / 8.0 | 224 / 482850 → 220 / 437010 | 1457 → 1251 | 0 → 0 |
| Low | Table | 165.1 / 121.0 → 165.0 / 124.5 | 6.1 / 8.4 → 6.1 / 8.1 | 58 / 140036 → 64 / 149480 | 1467 → 1252 | 0 → 0 |
| Low | Seating | 165.1 / 117.6 → 164.9 / 123.0 | 6.1 / 9.2 → 6.1 / 8.7 | 36 / 132734 → 39 / 141330 | 1499 → 1284 | 0 → 0 |
| Low | Secure link | 152.0 / 85.7 → 162.9 / 98.7 | 6.6 / 13.8 → 6.1 / 11.4 | 33 / 156576 → 34 / 164532 | 1465 → 1412 | 0 → 0 |
| Low | Return | 59.2 / 27.0 → 81.1 / 51.7 | 16.9 / 41.9 → 12.3 / 20.3 | 709 / 542426 → 716 / 459343 | 1469 → 1406 | 0 → 0 |
| Low | Pod | 87.3 / 49.3 → 165.3 / 123.5 | 11.5 / 21.7 → 6.0 / 8.2 | 379 / 220962 → 380 / 221510 | 916 → 1039 | 0 → 0 |
| Low | Iris (isolated) | 120.1 / 70.8 → 120.9 / 70.8 | 8.3 / 14.3 → 8.3 / 15.3 | 211 / 242191 → 212 / 242739 | 1436 → 1439 | 0 → 0 |

### Optional services · Original study, superseded by the kiosk ledger

- work/first/services.html and services.log. After M001 in a local simulated campaign, moved to interaction marks. Checked all three kiosk catalogs, both district-shop and district-shop-here prompts, district-bar, district-vr and all five arcade game prompts. No server purchase, score or real account. Check Nyx and her counter, cabinet transitions, player equipment and inventory close-ups during the next visits. The six default encounter seeds in the index are outside the District. Check live overrides separately.
- The vending bank's overview prompt at x −4.72, z 49.5 is expected. At x −5.43 the individual dispensary prompt wins and E opens Vendor catalog. Drinks and Neurohackers also opened catalogs. The public verification confirmed both licensed outer machines at 20,160 vertices each and all three vending prompts. Never commit them.
- The current **local** cabinet candidate is work/vendor.py, 2,164 triangles. Inspect work/vendor/terminal.png and the 15 paired views in work/first/services.html. Rebuild with Blender in background using --factory-startup --python-exit-code 1 --python work/vendor.py. Then node work/vendor-pack.cjs (113,928 bytes including normalized UVs, using the existing aisle material), node work/vendor-build.cjs, and node work/vendor-check.cjs. The temporary build derives a packer and overlay by text replacement, so review the diff against the latest base. Turn these into supported options and a targeted shop module before shipping. Do not copy the generated scene over newer gameplay.
- The current local overlay is work/vendor-overlay.js. work/kiosk-part.txt supplies the display atlas. work/vendor-build.cjs adds the case, lamp registration and distinct asset. The first prototype created lamps before the light list existed, causing preparation to fail. The revised local assembly creates the list first. In production keep the order explicit. Only substitute the new cabinet for scanner-equipped shop bays. Preserve the vestibule and alternate cabinet. Check shared material ownership, instance disposal and fallback when only the aisle or only the terminal is missing.
- Run the local browser with PODS=1, PILOT=1, OUT=work/first, fresh LABEL and local Chrome. Omit PILOT for the baseline. See pilotCabinet, pilotCabinetFull and pilotCabinetLow. CUSTOM=1 tests an alternate cabinet, new bay, name and accent. NOKIT=1 blocks scanner and cabinet. The mock catalog fixture needs a content object containing vendors. The custom and missing-kit checks opened all three catalogs plus the dispensary. No purchases. Check long vendor names and low-contrast custom accents, add regression coverage and measure the release candidate again.
- work/first/service-metrics.md records the 15 matched kiosk views, including the initial 1080p entrance drop from 134.4 / 100.3 to 124.6 / 53.4 FPS (mean / slowest 1%). Reversing the 1080p order gave 88.6 / 26.5 → 125.3 / 49.5 at 1920 → 2460 MHz. Retest frame tails after isolating activation and resident spawns. The gallery uses isolated 720p and Low repeats to avoid a second Chrome instance during the original 720p prototype run. The kiosk study is excluded from the production commit.

### District kiosks · 13 Dec 2026

**District service kiosks · Deployed.** [PR #822](https://github.com/Smartsec916/the-darknet-district-site/pull/822) · 905dbd5a3cbce16f9ab8f8fa13ec3173f7d2642b · Pages 2411 deployed. Tests 2623. Verified **Alpha 1.623** against public HUD, script and model hashes. Public guest run with server writes blocked. Three hardware meshes, two lamps, one display batch and all 15 service prompts. All four M001 objectives completed. See work/first/release822.log and term-live.log.

- kiosk-entrance, kiosk-far-1 and kiosk-far-2 on the optional M001 shop route. These are stationary self-service devices. No actor, cutscene, encounter, quest flag, transaction or new restriction attached to the visual change. Iris and Admin prompts rechecked. Leave actual purchases, equipped inventory views, later story revisits and external encounter overrides for their separate checks.
- tools/fidelity/terminal.py and pack.cjs --terminal replace the work/vendor prototype. One geometry primitive with 2,164 triangles, 4,476 vertices and normalized UVs. 113,636 bytes. The cabinet fits the old solid. Only the console glass and contact reader use the display atlas. The scanner source remains available to the vestibule. Production name, slot, hardware, color, prompt and vendor selection remain configurable.
- Run tests/fitting-bay-browser.cjs with PODS, AISLE, RECOVERY, BRIEFING and TERMINALS set to 1. Check work/first/verifyTerm.log, noTerminal.log, noAisleLow.log and customTerm.log. Local suite 2,596 passed with three skips, plus the new district-terminal.test.cjs geometry check. Browser uses disposable saves, offline API failures and local asset roots. No account or entitlement writes.
- Fixed cameras, hidden roaming crowd, desktop Chrome. Low renders at 853 × 480. First set 900 frames per view, repeats 1,200 each. Device memory covers the entire GPU. Clocks sampled, no power limit or frequency changes. No concurrent builds or suites in repeats. Reversed order by resolution. CPU load reached 93% and the entrance result changed sign. Retain these noisy runs as diagnostic data. No handheld or headset inference.
- Third series at 720p still showed slower entrance and Supply frames at 16–18% lower sampled clocks. Equipment was within 0.08 ms at closely matched frequency. At 1080p with both Supply clocks at 2625 MHz, average frame time moved from 9.03 to 7.48 ms and 1% low from 81.8 to 103.0. Equipment cost 0.18 ms, with a 2.1 FPS higher low. No consistent 1080p regression. Recheck 720p with sustained fixed clocks on target hardware.

Ready / pod / longest gap (ms) 720p 9653 / 487 / 242 → 8321 / 447 / 266, 1080p 5405 / 273 / 167 → 7606 / 376 / 214, Low 6020 / 535 / 430 → 6927 / 462 / 366.

| Profile | View | Mean / 1% low FPS | Mean / worst ms | Draws / triangles | Device MiB | GPU MHz / CPU % |
| --- | --- | --- | --- | --- | --- | --- |
| 720p | entrance | 111.3 / 85.2 → 109.1 / 84.5 | 8.99 / 13.0 → 9.17 / 13.0 | 478 / 590610 → 462 / 589062 | 1608 → 1616 | 975 / 23 → 1020 / 21 |
| 720p | Supply | 105.2 / 64.3 → 115.5 / 43.8 | 9.51 / 17.0 → 8.66 / 55.1 | 490 / 593721 → 478 / 596533 | 1647 → 1655 | 1050 / 42 → 1185 / 24 |
| 720p | Equipment | 136.7 / 92.7 → 122.9 / 81.4 | 7.31 / 12.3 → 8.13 / 13.3 | 454 / 561560 → 454 / 566574 | 1648 → 1655 | 1290 / 22 → 1170 / 25 |
| 1080p | entrance | 123.0 / 65.1 → 98.8 / 63.9 | 8.13 / 19.4 → 10.13 / 16.3 | 464 / 588370 → 478 / 593341 | 1854 → 1870 | 2445 / 43 → 2295 / 31 |
| 1080p | Supply | 110.7 / 55.3 → 118.2 / 80.1 | 9.04 / 20.8 → 8.46 / 13.7 | 478 / 591512 → 484 / 598632 | 1924 → 1931 | 2625 / 51 → 2625 / 28 |
| 1080p | Equipment | 99.5 / 67.8 → 120.8 / 52.7 | 10.05 / 16.5 → 8.28 / 22.4 | 448 / 559454 → 460 / 568674 | 1928 → 1781 | 2595 / 48 → 2625 / 33 |
| Low | entrance | 143.6 / 83.4 → 164.4 / 117.3 | 6.97 / 13.5 → 6.08 / 8.9 | 165 / 196674 → 160 / 196950 | 1341 → 1340 | 420 / 37 → 465 / 26 |
| Low | Supply | 159.9 / 111.0 → 163.3 / 87.6 | 6.25 / 9.7 → 6.12 / 27.4 | 169 / 196141 → 170 / 198968 | 1389 → 1389 | 480 / 24 → 510 / 20 |
| Low | Equipment | 164.8 / 111.7 → 164.8 / 119.5 | 6.07 / 10.3 → 6.07 / 9.5 | 160 / 188212 → 160 / 190722 | 1390 → 1391 | 495 / 28 → 510 / 15 |

Ready / pod / longest gap (ms) 720p 8652 / 410 / 208 → 14269 / 708 / 418, 1080p 5560 / 313 / 199 → 15172 / 616 / 291.

| Profile | View | Mean / 1% low FPS | Mean / worst ms | Draws / triangles | Device MiB | GPU MHz / CPU % |
| --- | --- | --- | --- | --- | --- | --- |
| 720p | entrance | 127.6 / 90.1 → 67.6 / 28.6 | 7.83 / 13.0 → 14.80 / 43.8 | 458 / 586270 → 463 / 589078 | 1611 → 1619 | 1110 / 23 → 990 / 61 |
| 720p | Supply | 125.2 / 54.8 → 99.6 / 54.2 | 7.99 / 37.2 → 10.04 / 20.0 | 472 / 589416 → 484 / 596641 | 1643 → 1651 | 1275 / 27 → 1200 / 26 |
| 720p | Equipment | 123.0 / 89.4 → 120.9 / 79.4 | 8.13 / 11.8 → 8.27 / 14.5 | 453 / 559534 → 454 / 566574 | 1643 → 1651 | 1335 / 21 → 1215 / 26 |
| 1080p | entrance | 109.8 / 60.5 → 132.5 / 90.0 | 9.10 / 31.4 → 7.55 / 12.2 | 467 / 588425 → 463 / 589180 | 1867 → 1801 | 2565 / 50 → 2625 / 23 |
| 1080p | Supply | 84.6 / 39.9 → 88.4 / 36.4 | 11.82 / 33.4 → 11.32 / 65.1 | 482 / 591587 → 489 / 598725 | 1909 → 1912 | 2190 / 69 → 2220 / 43 |
| 1080p | Equipment | 62.5 / 21.0 → 92.4 / 53.9 | 16.01 / 69.1 → 10.83 / 22.5 | 456 / 561584 → 460 / 568674 | 1910 → 1915 | 1185 / 93 → 1965 / 50 |

Ready / pod / longest gap (ms) 720p 5630 / 273 / 166 → 5418 / 265 / 165, 1080p 5520 / 281 / 171 → 5368 / 282 / 174.

| Profile | View | Mean / 1% low FPS | Mean / worst ms | Draws / triangles | Device MiB | GPU MHz / CPU % |
| --- | --- | --- | --- | --- | --- | --- |
| 720p | entrance | 143.0 / 107.9 → 114.7 / 75.7 | 6.99 / 10.3 → 8.72 / 27.0 | 458 / 586270 → 471 / 589812 | 1606 → 1611 | 1200 / 17 → 1005 / 17 |
| 720p | Supply | 140.3 / 101.8 → 115.6 / 85.7 | 7.13 / 10.9 → 8.65 / 12.6 | 472 / 589412 → 490 / 598743 | 1638 → 1643 | 1365 / 20 → 1125 / 20 |
| 720p | Equipment | 145.4 / 96.8 → 143.6 / 110.5 | 6.88 / 11.6 → 6.96 / 10.3 | 448 / 559454 → 454 / 566574 | 1638 → 1643 | 1410 / 21 → 1395 / 18 |
| 1080p | entrance | 101.0 / 56.1 → 111.9 / 71.5 | 9.90 / 35.8 → 8.94 / 28.0 | 476 / 590581 → 474 / 591268 | 1867 → 1872 | 1845 / 26 → 2625 / 20 |
| 1080p | Supply | 110.7 / 81.8 → 133.7 / 103.0 | 9.03 / 14.9 → 7.48 / 10.8 | 488 / 593678 → 484 / 598632 | 1786 → 1914 | 2625 / 17 → 2625 / 20 |
| 1080p | Equipment | 119.7 / 86.3 → 117.3 / 88.4 | 8.35 / 12.9 → 8.53 / 15.9 | 454 / 561554 → 457 / 566616 | 1800 → 1928 | 2625 / 18 → 2535 / 17 |

### Vending and products · 13 Dec 2026

**Vending · Deployed.** [PR #823](https://github.com/Smartsec916/the-darknet-district-site/pull/823) · 5767ee47ec527c55d3739d16b661f9e15e3f8374 · Pages 2413 deployed. Tests 2625. Verified **Alpha 1.625** against public HUD, script and model hashes. Public guest run with server writes blocked. Two licensed outer cabinets, one new central cabinet. Center stock has a non-emissive material with the case lamp first. Checked all three vending prompts and all four M001 objectives. See work/first/release823.log and vend-live.log.

- M001 optional hallway stop. Approach district-vending then vend-drinks, vend-dispensary and vend-neurohackers. Checked the bank sightline, individual selection and opening and closing each vendor catalog. No actor or animation assigned to these static fixtures. No new story step, encounter, payment, effect, gate or stock overrides. Keep pod vending separate. Revisit carried goods when testing inventory and quest deliveries. No live purchases or real accounts.
- tools/fidelity/dispenser.py and pack.cjs --dispenser. 4,216 triangles, 8,712 vertices, 215,896 bytes without additional image downloads. Glass, hardware, reader, four price rails and 20 two-deep lanes stay aligned with the new shell. district-rooms.js uses the available shelf listing or the original 25-item list. Mesh profiles and print sheets share a non-emissive PBR material per room. Stock lighting checked at slot zero. All private models stay out of source control.
- tests/fitting-bay-browser.cjs with PODS=1 AISLE=1 TERMINALS=1 VENDING=1 RECOVERY=1 QUALITY=low BLOCK_OUTER=1 BLOCK_DISPENSER=1. Missing shells still show all three stocked cabinets and permit all three interactions. See work/first/disp-missing.log. Local suite 2,598 passed and three skipped in dispenser.tap.
- Matched desktop Chrome local fallback views, hidden roaming crowd, 900 frames each. Separate runs without other builds, sampled clocks and host load. No persistent GPU settings changes. The two licensed outside machines require a separate public check. The 1080p bank moved from 918 to 238 draws, 9.67 to 6.05 ms mean, and 81.7 to 118.6 FPS for the 1% low. Low had a large host load spike in the first series. Reversing order restored near-cap throughput at all six views. Bank and shelf lows were still weaker on the busier host. Recheck the first pod transition and these lows on target hardware. No handheld or physical VR measurement.

Ready / pod / longest gap (ms) 720p 5613 / 276 / 173 → 5625 / 517 / 293, 1080p 5470 / 270 / 170 → 5461 / 276 / 158, Low 8016 / 549 / 429 → 8564 / 1106 / 904.

| Profile | View | Mean / 1% low FPS | Mean / worst ms | Draws / triangles | Device MiB | GPU MHz / CPU % |
| --- | --- | --- | --- | --- | --- | --- |
| 720p | vend bank | 110.8 / 85.1 → 162.0 / 112.1 | 9.03 / 12.9 → 6.17 / 11.1 | 918 / 299116 → 238 / 329100 | 1612 → 1608 | 1095 / 20 → 1485 / 20 |
| 720p | vend drinks | 143.4 / 111.1 → 165.1 / 119.8 | 6.97 / 10.0 → 6.06 / 8.9 | 542 / 294584 → 188 / 322696 | 1612 → 1608 | 1470 / 18 → 1530 / 18 |
| 720p | vend shelf | 159.8 / 111.8 → 164.0 / 110.2 | 6.26 / 10.5 → 6.10 / 10.8 | 340 / 289364 → 190 / 327656 | 1613 → 1615 | 1725 / 18 → 1620 / 20 |
| 720p | vend dispensary | 164.6 / 111.5 → 165.0 / 116.0 | 6.07 / 10.4 → 6.06 / 9.7 | 220 / 287952 → 150 / 315928 | 1613 → 1615 | 1845 / 19 → 1800 / 19 |
| 720p | vend neurohackers | 148.6 / 109.9 → 164.9 / 109.8 | 6.73 / 9.8 → 6.07 / 10.3 | 480 / 292520 → 182 / 316992 | 1614 → 1616 | 1515 / 19 → 1545 / 22 |
| 720p | vend side | 126.9 / 66.1 → 146.5 / 103.2 | 7.88 / 33.8 → 6.83 / 11.9 | 666 / 294120 → 338 / 319944 | 1614 → 1616 | 1230 / 18 → 1425 / 20 |
| 1080p | vend bank | 103.4 / 81.7 → 165.2 / 118.6 | 9.67 / 13.2 → 6.05 / 10.2 | 918 / 299116 → 238 / 329100 | 1744 → 1869 | 2475 / 19 → 2610 / 16 |
| 1080p | vend drinks | 136.2 / 101.7 → 165.2 / 120.6 | 7.34 / 11.3 → 6.05 / 8.9 | 542 / 294584 → 188 / 322696 | 1758 → 1878 | 2595 / 19 → 2535 / 19 |
| 1080p | vend shelf | 157.9 / 117.5 → 164.8 / 114.8 | 6.33 / 9.4 → 6.07 / 10.4 | 340 / 289364 → 190 / 327656 | 1813 → 1740 | 2475 / 19 → 2490 / 16 |
| 1080p | vend dispensary | 164.5 / 110.6 → 165.0 / 119.0 | 6.08 / 9.6 → 6.06 / 9.3 | 220 / 287952 → 150 / 315928 | 1813 → 1753 | 2265 / 17 → 2385 / 15 |
| 1080p | vend neurohackers | 129.5 / 97.6 → 165.1 / 119.2 | 7.72 / 11.2 → 6.06 / 9.5 | 480 / 292520 → 182 / 316992 | 1813 → 1810 | 2595 / 18 → 2550 / 17 |
| 1080p | vend side | 106.3 / 82.3 → 164.7 / 114.2 | 9.41 / 13.7 → 6.07 / 10.0 | 666 / 294120 → 338 / 319944 | 1813 → 1810 | 2235 / 17 → 2535 / 20 |
| Low | vend bank | 156.5 / 116.6 → 135.9 / 84.3 | 6.39 / 9.3 → 7.36 / 12.9 | 428 / 137460 → 93 / 146924 | 1345 → 1322 | 405 / 18 → 450 / 73 |
| Low | vend drinks | 165.3 / 117.2 → 111.4 / 46.6 | 6.05 / 9.8 → 8.98 / 25.9 | 245 / 135280 → 69 / 144472 | 1349 → 1328 | 465 / 15 → 1050 / 83 |
| Low | vend shelf | 165.4 / 114.8 → 144.6 / 63.8 | 6.05 / 10.0 → 6.92 / 22.6 | 143 / 132832 → 70 / 146290 | 1360 → 1342 | 495 / 14 → 555 / 37 |
| Low | vend dispensary | 165.0 / 119.8 → 149.3 / 90.0 | 6.06 / 9.3 → 6.70 / 12.8 | 86 / 132132 → 52 / 142704 | 1360 → 1342 | 585 / 14 → 585 / 35 |
| Low | vend neurohackers | 164.8 / 112.5 → 157.9 / 90.7 | 6.07 / 10.6 → 6.33 / 12.0 | 215 / 134374 → 67 / 143490 | 1361 → 1343 | 495 / 15 → 495 / 19 |
| Low | vend side | 163.1 / 84.4 → 147.4 / 82.8 | 6.13 / 28.5 → 6.78 / 15.2 | 300 / 138854 → 137 / 148332 | 1361 → 1344 | 420 / 16 → 495 / 18 |

Low repeat, new first

Ready / pod / longest gap (ms) Low 5001 / 422 / 317 → 8718 / 602 / 457.

| Profile | View | Mean / 1% low FPS | Mean / worst ms | Draws / triangles | Device MiB | GPU MHz / CPU % |
| --- | --- | --- | --- | --- | --- | --- |
| Low | vend bank | 165.0 / 125.0 → 164.8 / 111.5 | 6.06 / 8.1 → 6.07 / 14.7 | 428 / 137460 → 93 / 146924 | 1349 → 1383 | 435 / 17 → 465 / 30 |
| Low | vend drinks | 165.0 / 120.2 → 164.8 / 118.0 | 6.06 / 8.8 → 6.07 / 9.2 | 245 / 135280 → 69 / 144472 | 1353 → 1383 | 465 / 14 → 465 / 17 |
| Low | vend shelf | 165.0 / 123.0 → 164.7 / 101.1 | 6.06 / 8.5 → 6.07 / 16.0 | 143 / 132832 → 70 / 146290 | 1364 → 1390 | 495 / 14 → 510 / 22 |
| Low | vend dispensary | 165.0 / 119.8 → 165.0 / 125.5 | 6.06 / 9.2 → 6.06 / 8.8 | 86 / 132132 → 52 / 142704 | 1364 → 1390 | 585 / 13 → 555 / 11 |
| Low | vend neurohackers | 165.0 / 122.4 → 165.0 / 122.0 | 6.06 / 9.1 → 6.06 / 9.0 | 215 / 134374 → 67 / 143490 | 1365 → 1391 | 480 / 15 → 465 / 13 |
| Low | vend side | 165.0 / 118.6 → 165.0 / 122.6 | 6.06 / 8.7 → 6.06 / 9.0 | 300 / 138852 → 137 / 148332 | 1365 → 1391 | 420 / 16 → 510 / 13 |

### Nyx and the oxygen lounge · 13 Dec 2026

**Nyx and the oxygen lounge · Deployed.** [PR #824](https://github.com/Smartsec916/the-darknet-district-site/pull/824) · 30d1d6628ba33dc8c3e9b9c209633a76ba56363e · Pages 2415 deployed. Tests 2627. Verified **Alpha 1.627** against public HUD, script and model hashes. Public guest run with server writes blocked. Rechecked the counter, Nyx’s lights, the bartender prompt and M001. See work/first/release824.log and nyx-live.log.

- The district-bar prompt in M001 is an optional conversation. The authored speaker key is Bartender, tied to nyx-district. The existing scene has a line and automatic dismissal. Do not turn decorative menus or masks into transactions. District Errand also lists visit-bar and visit-shop with a return to Iris in beginner.js. The visit/report chain, custom mission-giver offers and external encounter overrides still need independent quest playthroughs. No default local Chance Encounter seed was moved or added.
- Inspected the original actor at the approach, counter and conversation. Check the enabled model because the procedural fallback uses the same node name. Observed idle, wipe, talk and automatic idle return. Her alternate look-around is conditional. Preserve speech, timing, model, scale, gestures and voice. Revisit subtle hand contact and inherited crowd animation under real activity. No new access rules.
- tools/fidelity/oxygen.py (4,634 triangles, 222,008 bytes) and booth.py (2,172 triangles, 111,356 bytes, reused twice). Both bind the existing trim sheet. Seat and table heights, four mask posts, counter, tanks, menus, stools, attendants and walkable areas retain existing placements. Use per-tile UVs on the slip-resistant floor. The pod projection is confined to its original callers. The first wide capture showed hazard paint across the floor and was discarded after fixing that projection. Use the roomUV images for review.
- The visibility optimization applies inside the lounge on Medium and higher with its opaque rear liner ready. Live bounding boxes must project fully inside it. No gameplay visibility flags or interaction changes. Compared seven positions in work/first/finalWall.log with the test switch in work/study-wall.js. At the bartender 570 active meshes fell to 374. All four 720p reference captures of that sightline had identical hashes. Small differences at other angles were consistent with motion. Recheck if the wall, view family or entrances change. No headset or handheld test.
- Local browser flags PODS=1 AISLE=1 LOUNGE=1. Verify fallback with BLOCK_LOUNGE=1. Also repeat with QUALITY=low. See work/first/roomUV*.log and lounge-missing.log. Full suite 2,600 passed and three skipped in oxygen-end.tap. Timings below use 900 frames per mark, identical cameras, hidden roaming crowd and sampled GPU clocks without concurrent builds. Entrances were repeated for 1,800 frames due to clock variance and occasional long frames.

Ready / pod / longest gap (ms) 720p 5497 / 278 / 168 → 5600 / 437 / 268, 1080p 5454 / 273 / 173 → 5685 / 470 / 269, Low 5216 / 443 / 359 → 5271 / 479 / 392.

| Profile | View | Mean / 1% low FPS | Mean / worst ms | Draws / triangles | Device MiB | GPU MHz / CPU % |
| --- | --- | --- | --- | --- | --- | --- |
| 720p | bar room | 135.0 / 79.7 → 139.8 / 113.1 | 7.41 / 15.3 → 7.15 / 9.4 | 439 / 854092 → 444 / 892888 | 1611 → 1618 | 945 / 19 → 1110 / 17 |
| 720p | bar nyx | 96.3 / 77.2 → 131.6 / 102.7 | 10.38 / 13.5 → 7.60 / 10.3 | 878 / 926239 → 490 / 807172 | 1611 → 1618 | 1035 / 18 → 1260 / 18 |
| 720p | bar counter | 105.0 / 77.1 → 140.8 / 108.3 | 9.52 / 15.3 → 7.10 / 10.5 | 826 / 869000 → 442 / 749954 | 1611 → 1618 | 1110 / 18 → 1455 / 18 |
| 720p | bar seating | 165.0 / 121.0 → 160.8 / 126.2 | 6.06 / 9.1 → 6.22 / 8.3 | 148 / 295736 → 162 / 310620 | 1611 → 1618 | 930 / 20 → 960 / 17 |
| 1080p | bar room | 148.0 / 105.0 → 131.2 / 76.9 | 6.76 / 10.4 → 7.62 / 25.2 | 436 / 854044 → 440 / 890820 | 1873 → 1874 | 2475 / 25 → 2070 / 20 |
| 1080p | bar nyx | 97.7 / 55.9 → 130.2 / 84.3 | 10.24 / 30.9 → 7.68 / 12.8 | 879 / 926259 → 490 / 807172 | 1881 → 1882 | 1965 / 18 → 2625 / 21 |
| 1080p | bar counter | 98.2 / 80.4 → 140.2 / 109.6 | 10.18 / 13.5 → 7.13 / 9.9 | 827 / 869015 → 442 / 749954 | 1881 → 1882 | 2550 / 17 → 2625 / 18 |
| 1080p | bar seating | 165.0 / 121.6 → 161.0 / 120.2 | 6.06 / 8.7 → 6.21 / 8.9 | 148 / 295736 → 167 / 310715 | 1881 → 1883 | 2100 / 15 → 2205 / 20 |
| Low | bar room | 165.0 / 125.9 → 164.1 / 97.4 | 6.06 / 8.1 → 6.09 / 23.5 | 146 / 297373 → 145 / 302535 | 1350 → 1349 | 375 / 14 → 420 / 15 |
| Low | bar nyx | 132.1 / 102.5 → 164.3 / 126.2 | 7.57 / 11.1 → 6.09 / 8.5 | 349 / 350917 → 344 / 352441 | 1354 → 1353 | 345 / 17 → 465 / 20 |
| Low | bar counter | 139.6 / 111.9 → 164.8 / 124.7 | 7.16 / 9.8 → 6.07 / 8.4 | 329 / 346357 → 328 / 347951 | 1354 → 1353 | 375 / 16 → 525 / 18 |
| Low | bar seating | 165.0 / 123.1 → 165.0 / 127.8 | 6.06 / 9.4 → 6.06 / 8.6 | 48 / 133496 → 52 / 140186 | 1354 → 1353 | 1005 / 11 → 300 / 12 |

At 1080p Nyx improved from 10.24 to 7.68 ms and the counter from 10.18 to 7.13 ms. The first entrance view was slower at lower GPU clocks. Reversed 1080p measurements matched at 8.36 ms. Low cost 0.17 ms on the repeat. Clock variance limits attribution.

Entrance repeat

Ready / pod / longest gap (ms) 1080p 5515 / 271 / 176 → 5667 / 398 / 262, Low 5168 / 428 / 350 → 5277 / 455 / 374.

| Profile | View | Mean / 1% low FPS | Mean / worst ms | Draws / triangles | Device MiB | GPU MHz / CPU % |
| --- | --- | --- | --- | --- | --- | --- |
| 1080p | bar room | 119.6 / 76.8 → 119.6 / 81.2 | 8.36 / 26.4 → 8.36 / 14.5 | 440 / 853420 → 445 / 891741 | 1863 → 1907 | 1845 / 18 → 2325 / 20 |
| Low | bar room | 165.0 / 124.1 → 160.4 / 122.5 | 6.06 / 8.5 → 6.23 / 9.2 | 144 / 296329 → 149 / 302686 | 1350 → 1345 | 375 / 15 → 405 / 17 |

### District arcade · 13 Dec 2026

**District arcade · Deployed.** [PR #825](https://github.com/Smartsec916/the-darknet-district-site/pull/825) · 167862de25b30e8515d9a91574aa95aa36238bed · Pages 2417 deployed. Tests 2629. Verified **Alpha 1.629** against public HUD, script and model hashes. Public guest run with server writes blocked. Five fitted cabinets, lit hardware and five active screens. Verified all five prompts and M001. See work/first/release825.log and arc-live.log.

- Optional stop before the first exit. Use the live district-arcade.js registry over early placeholder plans. Check district-arcade-metashift, hotel, blackout, zombies and overdrive individually. Each has its own display, poster, controls and launch route. Inspected the entry, change machine, carpet, sign lighting and back wall. Preserve specialty controls and original art. No dedicated speaker, required objective or default local Chance Encounter was identified for this bank. Keep the separate arcade-seat activity clear of a standing player. Custom missions, full play sessions, multiplayer, scores and random visitor occupancy need separate checks.
- The earlier shells covered part of each attract animation. Fit the new open-front hardware around the moving screens and retain fallback controls. tools/fidelity/cabinet.py, one 98,312-byte packed mesh at 1,920 triangles reused five times, no extra texture downloads. Only light sources and displays glow. Keep the overhead spill local to the bank. Inspect the five screens at the door and from E range.
- Local browser used E, checked each embedded page and Exit Game back to the same prompt. See work/first/cabOrder.log, cabSupported.log and cabBlocked.log. Timings below use 900 frames per view with hidden roaming crowd, separated from local builds. All three profiles reached the display limit. Clocks varied most on Low. No general speedup inferred. Check the higher peak transition gaps separately from steady frames.

Ready / pod / longest gap (ms) 720p 5782 / 457 / 254 → 5737 / 488 / 293, 1080p 5773 / 458 / 234 → 5703 / 402 / 296, Low 5100 / 469 / 362 → 5513 / 510 / 404.

| Profile | View | Mean / 1% low FPS | Mean / worst ms | Draws / triangles | Device MiB | GPU MHz / CPU % |
| --- | --- | --- | --- | --- | --- | --- |
| 720p | arcade metashift | 165.1 / 120.6 → 165.0 / 124.8 | 6.06 / 8.8 → 6.06 / 8.8 | 124 / 236068 → 116 / 244492 | 1578 → 1583 | 990 / 17 → 990 / 14 |
| 720p | arcade hotel | 165.0 / 119.8 → 165.0 / 120.3 | 6.06 / 9.0 → 6.06 / 8.9 | 134 / 236212 → 128 / 249028 | 1578 → 1583 | 1005 / 15 → 1005 / 14 |
| 720p | arcade blackout | 164.9 / 123.1 → 165.1 / 120.6 | 6.06 / 8.4 → 6.06 / 8.6 | 134 / 236212 → 126 / 248452 | 1578 → 1583 | 1020 / 16 → 1005 / 14 |
| 720p | arcade zombies | 165.0 / 119.7 → 165.0 / 118.9 | 6.06 / 9.5 → 6.06 / 10.9 | 140 / 235156 → 140 / 247780 | 1578 → 1583 | 1035 / 14 → 1005 / 14 |
| 720p | arcade overdrive | 165.0 / 121.1 → 165.0 / 119.7 | 6.06 / 8.7 → 6.06 / 8.8 | 108 / 234756 → 100 / 243180 | 1578 → 1583 | 1035 / 16 → 1005 / 15 |
| 1080p | arcade metashift | 165.0 / 123.0 → 165.0 / 122.0 | 6.06 / 8.7 → 6.06 / 8.6 | 124 / 236068 → 116 / 244492 | 1840 → 1837 | 2025 / 15 → 2025 / 17 |
| 1080p | arcade hotel | 164.9 / 120.6 → 165.0 / 123.6 | 6.06 / 9.1 → 6.06 / 8.7 | 134 / 236212 → 128 / 249028 | 1849 → 1861 | 2100 / 15 → 2070 / 14 |
| 1080p | arcade blackout | 165.1 / 121.3 → 165.0 / 124.3 | 6.06 / 8.6 → 6.06 / 8.4 | 135 / 236218 → 126 / 248452 | 1849 → 1861 | 2085 / 16 → 2070 / 17 |
| 1080p | arcade zombies | 165.0 / 120.8 → 165.0 / 120.3 | 6.06 / 8.8 → 6.06 / 9.3 | 140 / 235156 → 140 / 247780 | 1849 → 1861 | 2145 / 14 → 2070 / 14 |
| 1080p | arcade overdrive | 165.0 / 125.7 → 165.0 / 120.8 | 6.06 / 8.2 → 6.06 / 9.2 | 108 / 234756 → 100 / 243180 | 1849 → 1862 | 2145 / 16 → 2130 / 20 |
| Low | arcade metashift | 165.0 / 122.3 → 165.1 / 129.3 | 6.06 / 8.5 → 6.06 / 8.1 | 47 / 113944 → 43 / 118156 | 1305 → 1323 | 1005 / 12 → 330 / 12 |
| Low | arcade hotel | 165.0 / 125.7 → 165.0 / 125.7 | 6.06 / 8.4 → 6.06 / 8.3 | 50 / 114008 → 47 / 120416 | 1309 → 1327 | 1020 / 12 → 330 / 12 |
| Low | arcade blackout | 164.9 / 130.2 → 165.0 / 126.1 | 6.06 / 8.1 → 6.06 / 8.4 | 49 / 114004 → 45 / 120124 | 1309 → 1327 | 690 / 12 → 330 / 11 |
| Low | arcade zombies | 165.0 / 126.6 → 165.0 / 122.1 | 6.06 / 8.2 → 6.06 / 8.6 | 53 / 113480 → 53 / 119792 | 1309 → 1327 | 930 / 12 → 330 / 12 |
| Low | arcade overdrive | 165.0 / 125.0 → 165.0 / 126.4 | 6.06 / 8.5 → 6.06 / 8.4 | 39 / 113128 → 35 / 117340 | 1309 → 1327 | 300 / 13 → 315 / 15 |

### VR viewing strip · 13 Dec 2026

**VR viewing strip · Deployed.** [PR #826](https://github.com/Smartsec916/the-darknet-district-site/pull/826) · 47c93331ff5a410097aeb9a3b53a9c7ca8e154ef · Pages 2419 deployed. Tests 2631. Verified **Alpha 1.631** against public HUD, script and model hashes. Public guest run with server writes blocked. New dock and terminal, four local light lists and non-emissive mat checked. Opened and closed the experience selector and checked M001. See work/first/release826.log and studio-live.log.

- Optional stop reached from the hall during M001. No new objectives, NPCs, access logic or local Chance Encounter seeds. Separate sessions from the campaign. Sable Quon watches, Cade Moreno and Lumi Ashby take the north and south stations. Respect the existing Pixel visit override. Review occasional off-seat poses in the viewing strip during future crowd work. The test used local simulated account data. No shared hub, paid content, persistent achievement or headset device test.
- The existing three listed experiences are Relax in a Forest, Tropical Escape and Play in a Bedroom. Keep the unlisted simulator out of the picker. Checked the forest departure, both walk clips, routes past the end gaps and return to the rig. In Tropical Escape used the menu, rack, cast, reel and rod return. The fishing regression simulates progress before the final catch. In the suite checked attention, conversation, gestures, camera distance and mesh continuity. Remaining optional work includes the forest paths, seating and water, beach materials, suite furnishings, extended interactions and shared visits. Keep all original identities, definitions and voice slots.
- Generated concourse.py (1,920 triangles, 97,652 bytes) and cradle.py (3,332 triangles, 173,700 bytes) for the District. One primitive each with the existing PBR atlas. Preserve streamed headsets, controller rings, prompt and collision. Replace the stretched menu with a 512 × 384 live surface and keep booth spill off the hallway. Test the bare non-emissive pads and painted line separately from active perimeter strips. Verified substituted and blocked assets in work/first/studioLive.log and studioFallback.log. The menu returned the same three choices in each.
- tests/vr-viewing-strip.cjs leaves via the current hatch and waits for the actual prompt before selecting a session. Run the booth exit, fishing and close-up tests against a local host with the verified asset cache. See work/first/final-booth-exit.log, coast-retest.log and roll-room.log. After the correction 151 samples of Nadia, Kai, Zane and Luna peaked at about four degrees with no missing mesh parts or bind poses. The group test starts at the actual terminal. Its old street spawn and fixed 800 ms delay could start the next simulation before the District was ready. Wait for walking mode in the District. Nadia and Kai reached 8.22 and 8.88 degrees of added roll on separate close-ups. The repeating gestures differ across runs. Correct excess inclination about the final gaze axis while preserving the animation and keep the original 8-degree regression limit.
- Desktop Chrome, 900 frames per fixed mark, roaming crowd hidden. Repeated the two 1080p central views at 1,800 frames due to different 1% lows. Local clocks sampled with no simultaneous builds during measurements. Compare clock and CPU samples before interpreting performance. At 2,625 MHz the last pair held 6.06–6.08 ms means with six fewer calls per view but 1% lows fell 119.4 to 113.5 and 117.7 to 112.5. Other runs changed direction, including one slower baseline menu at 2,490 MHz. Do not claim a speedup. Recheck long transition frames and the cost of the larger 5 Hz screen uncapped. These figures measure the District viewing strip with a capped display. Simulation worlds and actor tests were separate.

Ready / pod / longest gap (ms) 720p 5813 / 519 / 306 → 5722 / 436 / 359, 1080p 5547 / 441 / 309 → 5652 / 438 / 329, Low 5404 / 559 / 447 → 5432 / 544 / 442.

| Profile | View | Mean / 1% low FPS | Mean / worst ms | Draws / triangles | Device MiB | GPU MHz / CPU % |
| --- | --- | --- | --- | --- | --- | --- |
| 720p | vr rack | 165.0 / 122.0 → 165.0 / 121.8 | 6.06 / 9.3 → 6.06 / 8.6 | 236 / 287248 → 236 / 293236 | 1610 → 1618 | 1260 / 18 → 1290 / 17 |
| 720p | vr hall | 165.0 / 118.9 → 164.8 / 120.6 | 6.06 / 9.3 → 6.07 / 9.6 | 132 / 263016 → 126 / 266088 | 1610 → 1618 | 1125 / 16 → 1140 / 15 |
| 720p | vr menu | 165.0 / 124.7 → 165.0 / 121.3 | 6.06 / 8.6 → 6.06 / 8.9 | 130 / 262996 → 124 / 266068 | 1610 → 1618 | 1245 / 18 → 1200 / 15 |
| 720p | vr north | 165.0 / 122.0 → 165.0 / 124.0 | 6.06 / 8.9 → 6.06 / 8.3 | 98 / 262460 → 98 / 261788 | 1610 → 1618 | 1380 / 14 → 1380 / 16 |
| 720p | vr south | 165.0 / 123.3 → 165.0 / 122.0 | 6.06 / 9.0 → 6.06 / 8.9 | 106 / 262740 → 106 / 262068 | 1610 → 1618 | 1410 / 15 → 1380 / 18 |
| 1080p | vr rack | 165.0 / 118.3 → 165.0 / 124.5 | 6.06 / 10.7 → 6.06 / 8.5 | 236 / 287248 → 236 / 293236 | 1873 → 1883 | 2625 / 18 → 2625 / 18 |
| 1080p | vr hall | 165.0 / 128.4 → 164.8 / 120.5 | 6.06 / 8.0 → 6.07 / 8.8 | 132 / 263016 → 126 / 266088 | 1881 → 1892 | 2625 / 14 → 2625 / 16 |
| 1080p | vr menu | 164.9 / 122.8 → 165.0 / 126.1 | 6.06 / 8.5 → 6.06 / 8.6 | 130 / 262996 → 124 / 266068 | 1881 → 1892 | 2625 / 13 → 2625 / 14 |
| 1080p | vr north | 164.6 / 117.0 → 165.0 / 125.7 | 6.08 / 10.5 → 6.06 / 8.6 | 98 / 262460 → 98 / 261788 | 1881 → 1892 | 2625 / 21 → 2625 / 18 |
| 1080p | vr south | 165.0 / 122.6 → 165.0 / 123.8 | 6.06 / 8.7 → 6.06 / 8.4 | 106 / 262740 → 106 / 262068 | 1881 → 1892 | 2625 / 17 → 2625 / 17 |
| Low | vr rack | 165.0 / 124.7 → 165.0 / 125.7 | 6.06 / 8.5 → 6.06 / 8.4 | 99 / 121282 → 99 / 124254 | 1325 → 1351 | 390 / 16 → 420 / 15 |
| Low | vr hall | 165.0 / 122.6 → 165.0 / 124.0 | 6.06 / 8.4 → 6.06 / 8.3 | 52 / 114802 → 49 / 116338 | 1329 → 1355 | 345 / 13 → 345 / 11 |
| Low | vr menu | 165.0 / 126.9 → 165.0 / 125.3 | 6.06 / 8.2 → 6.06 / 8.8 | 51 / 114792 → 48 / 116328 | 1330 → 1355 | 375 / 16 → 390 / 11 |
| Low | vr north | 165.0 / 122.1 → 165.0 / 120.5 | 6.06 / 9.0 → 6.06 / 8.8 | 37 / 114534 → 37 / 114198 | 1330 → 1355 | 405 / 15 → 405 / 10 |
| Low | vr south | 165.0 / 118.9 → 165.0 / 125.7 | 6.06 / 9.5 → 6.06 / 8.3 | 40 / 114666 → 40 / 114330 | 1330 → 1355 | 405 / 14 → 405 / 16 |

1080p repeats

Ready / pod / longest gap (ms) 1080p 5765 / 471 / 308 → 5838 / 571 / 351.

| Profile | View | Mean / 1% low FPS | Mean / worst ms | Draws / triangles | Device MiB | GPU MHz / CPU % |
| --- | --- | --- | --- | --- | --- | --- |
| 1080p | vr hall | 161.8 / 99.9 → 165.2 / 118.2 | 6.18 / 13.0 → 6.05 / 10.0 | 132 / 263016 → 126 / 266088 | 1875 → 1869 | 2625 / 21 → 2625 / 26 |
| 1080p | vr menu | 136.8 / 82.4 → 164.9 / 119.7 | 7.31 / 14.4 → 6.07 / 9.3 | 130 / 262996 → 124 / 266068 | 1743 → 1878 | 2490 / 20 → 2625 / 29 |

Ready / pod / longest gap (ms) 1080p 9045 / 432 / 302 → 5722 / 499 / 389.

| Profile | View | Mean / 1% low FPS | Mean / worst ms | Draws / triangles | Device MiB | GPU MHz / CPU % |
| --- | --- | --- | --- | --- | --- | --- |
| 1080p | vr hall | 165.1 / 119.4 → 164.9 / 113.5 | 6.06 / 10.8 → 6.06 / 10.5 | 132 / 263016 → 126 / 266088 | 1873 → 1883 | 2625 / 18 → 2625 / 17 |
| 1080p | vr menu | 165.0 / 117.7 → 164.4 / 112.5 | 6.06 / 9.3 → 6.08 / 9.5 | 130 / 262996 → 124 / 266068 | 1881 → 1743 | 2625 / 16 → 2625 / 15 |

### District vestibule · 13 Dec 2026

**District vestibule · Deployed.** [PR #827](https://github.com/Smartsec916/the-darknet-district-site/pull/827) · 055d64e6f2ceb4081d2d56d29bfd67f9d61a75f5 · Pages 2422 deployed. Tests 2634. Verified **Alpha 1.634** against public HUD, script and model hashes. Public guest run with server writes blocked. Checked eight leaves and one reader in each scene. Completed M001, crossed on foot, scanned and returned to the hall. See work/first/release827.log and gate-live.log.

- Follow the M001 introduction into the optional offer of M002 Eyes on the Street. The tracked route to NULL leads through the two doors. The scan is automatic. The reader has no new action, dialogue, collision or access rule. Keep the first inbound Iris visitor-badge line separate from a District resident's return. Preserve the original door sensors, backing out, transition cover and history. Refer to VESTIBULE_CHECKPOINT.md and district-transition.js.
- No dedicated side mission, Chance Encounter or resident was identified in the chamber. Check later returns for jobs, visitors and private meeting access. Keep the No Strings mission exclusion, Cherry Byte, street food and Tea Room visits on the exterior review list. Check the existing camera subjects together within 15 m at NULL. No change to quest logic, voice, animation clips or account data.
- Previous berth and room upgrades retained across the ten sleeping pods. Recheck included preview recovery, lights, hatch, glass, upper berth, wardrobe, stairs, vending and the hall. See work/first/entrySupported.log and entryFallback.log. Keep remaining terrace, off-seat crowd poses, second visits, optional simulations and later M011 access open.
- Replaced flat lit door faces with profiled Blender shells using the existing hinge-free sliding transforms. leaf.py contributes 1,336 triangles and 62,260 bytes per shared asset. reader.py contributes 1,616 triangles and 79,588 bytes. One primitive per asset, no embedded images. Split the logo and worn finish from the lamp mask. Preserve separate paint for the meeting door. Three local light lists only affect the portal. Non-emissive concrete, tile and metal in both scenes. On missing models keep procedural panels and the previous kiosk.
- Timed the interior and exterior with local guest saves, fixed camera marks and actual W input at each threshold. No quest or badge changes were injected at the crossing. 900 frames per view per version. Matching host and resolution, stock GPU power management, no forced clock lock. Offline substitutes and hidden passers-by prevent treating these as live server or headset measurements. Ready and pod gap timings are single runs, not steady frame times.

Ready / pod / longest gap (ms) 720p 5747 / 476 / 360 → 6317 / 879 / 671, 1080p 5556 / 596 / 402 → 8203 / 666 / 525, Low 8611 / 997 / 893 → 7586 / 970 / 676.

| Profile | View | Mean / 1% low FPS | Mean / worst ms | Draws / triangles | Device MiB | GPU MHz / CPU % |
| --- | --- | --- | --- | --- | --- | --- |
| 720p | exit approach | 165.1 / 122.8 → 128.1 / 65.3 | 6.06 / 8.9 → 7.81 / 17.1 | 244 / 246064 → 242 / 283396 | 1614 → 1620 | 1395 / 21 → 1845 / 18 |
| 720p | exit leaves | 126.9 / 55.7 → 165.0 / 123.0 | 7.88 / 42.1 → 6.06 / 8.9 | 216 / 235640 → 214 / 272972 | 1614 → 1620 | 1275 / 23 → 1395 / 20 |
| 720p | exit chamber | 165.0 / 117.5 → 142.5 / 77.7 | 6.06 / 9.0 → 7.02 / 13.8 | 186 / 234676 → 188 / 258628 | 1614 → 1620 | 1155 / 23 → 1080 / 19 |
| 720p | exit reader | 165.0 / 123.8 → 159.4 / 112.6 | 6.06 / 9.2 → 6.27 / 9.9 | 232 / 341812 → 229 / 349899 | 1615 → 1621 | 1230 / 16 → 1305 / 23 |
| 720p | street first | 130.8 / 81.9 → 125.5 / 72.6 | 7.64 / 19.3 → 7.97 / 20.6 | 386 / 991700 → 386 / 1002397 | 2095 → 1946 | 1185 / 17 → 1425 / 19 |
| 720p | street out | 145.4 / 114.9 → 142.3 / 108.8 | 6.88 / 9.4 → 7.03 / 9.9 | 246 / 974665 → 246 / 974689 | 2099 → 1952 | 1005 / 18 → 1005 / 19 |
| 720p | street return | 110.3 / 74.4 → 58.3 / 32.2 | 9.06 / 18.0 → 17.15 / 41.2 | 505 / 1011417 → 502 / 1036934 | 2100 → 1954 | 945 / 22 → 630 / 24 |
| 720p | street scanner | 118.2 / 61.1 → 89.5 / 41.1 | 8.46 / 23.1 → 11.18 / 27.5 | 433 / 1010373 → 429 / 1023777 | 2100 → 1954 | 1095 / 20 → 1275 / 22 |
| 720p | exit return | 70.3 / 52.2 → 75.1 / 49.9 | 14.23 / 20.9 → 13.32 / 23.1 | 1166 / 1218352 → 1159 / 1232323 | 1839 → 1969 | 780 / 21 → 915 / 24 |
| 1080p | exit approach | 165.0 / 119.7 → 134.2 / 70.8 | 6.06 / 9.2 → 7.45 / 15.0 | 244 / 246064 → 242 / 283396 | 1873 → 1891 | 2490 / 19 → 2595 / 23 |
| 1080p | exit leaves | 137.2 / 72.8 → 163.1 / 81.7 | 7.29 / 14.4 → 6.13 / 18.4 | 216 / 235640 → 214 / 272972 | 1881 → 1899 | 2625 / 23 → 2490 / 20 |
| 1080p | exit chamber | 145.5 / 77.1 → 165.0 / 122.3 | 6.88 / 14.2 → 6.06 / 8.7 | 186 / 234676 → 188 / 258628 | 1881 → 1899 | 2625 / 20 → 2580 / 22 |
| 1080p | exit reader | 163.9 / 94.3 → 105.7 / 64.1 | 6.10 / 14.6 → 9.46 / 16.8 | 232 / 341812 → 228 / 349880 | 1882 → 1900 | 2625 / 24 → 2040 / 24 |
| 1080p | street first | 98.7 / 46.4 → 130.6 / 68.6 | 10.13 / 23.1 → 7.66 / 18.6 | 386 / 991702 → 386 / 1002394 | 2356 → 2372 | 2625 / 21 → 2520 / 21 |
| 1080p | street out | 86.8 / 50.6 → 123.3 / 91.0 | 11.52 / 21.1 → 8.11 / 11.4 | 246 / 974665 → 248 / 974693 | 2356 → 2380 | 1995 / 19 → 2040 / 25 |
| 1080p | street return | 107.7 / 48.3 → 90.5 / 63.6 | 9.28 / 25.9 → 11.05 / 19.9 | 505 / 1011417 → 501 / 1035493 | 2359 → 2382 | 1965 / 24 → 2100 / 24 |
| 1080p | street scanner | 112.6 / 73.8 → 102.2 / 70.8 | 8.88 / 14.4 → 9.78 / 20.0 | 433 / 1010373 → 429 / 1023777 | 2359 → 2382 | 2130 / 21 → 2445 / 21 |
| 1080p | exit return | 65.4 / 39.7 → 65.7 / 51.0 | 15.29 / 30.2 → 15.22 / 21.9 | 1161 / 1218280 → 1158 / 1231685 | 2074 → 2177 | 1305 / 25 → 1650 / 20 |
| Low | exit approach | 164.5 / 114.4 → 165.0 / 127.5 | 6.08 / 10.5 → 6.06 / 8.1 | 104 / 118964 → 103 / 135070 | 1338 → 1365 | 465 / 27 → 630 / 14 |
| Low | exit leaves | 162.8 / 88.0 → 165.0 / 121.1 | 6.14 / 23.2 → 6.06 / 9.3 | 90 / 113752 → 89 / 129858 | 1341 → 1369 | 435 / 20 → 495 / 15 |
| Low | exit chamber | 165.0 / 114.1 → 164.7 / 96.1 | 6.06 / 10.0 → 6.07 / 21.4 | 76 / 113232 → 77 / 122648 | 1341 → 1369 | 360 / 24 → 450 / 16 |
| Low | exit reader | 165.0 / 121.8 → 165.0 / 123.5 | 6.06 / 9.0 → 6.06 / 8.9 | 82 / 146784 → 84 / 150888 | 1341 → 1369 | 360 / 19 → 495 / 20 |
| Low | street first | 131.5 / 68.2 → 164.9 / 112.6 | 7.61 / 21.0 → 6.06 / 15.3 | 165 / 162306 → 165 / 167652 | 1666 → 1748 | 510 / 22 → 675 / 20 |
| Low | street out | 164.0 / 101.5 → 165.0 / 120.6 | 6.10 / 12.4 → 6.06 / 8.7 | 101 / 153428 → 100 / 153438 | 1670 → 1748 | 405 / 18 → 405 / 17 |
| Low | street return | 120.7 / 47.0 → 162.1 / 113.4 | 8.28 / 33.6 → 6.17 / 10.8 | 231 / 172523 → 228 / 182308 | 1672 → 1749 | 585 / 24 → 555 / 17 |
| Low | street scanner | 139.6 / 41.9 → 165.0 / 124.3 | 7.16 / 45.9 → 6.06 / 8.9 | 190 / 169350 → 188 / 176052 | 1672 → 1749 | 585 / 19 → 630 / 20 |
| Low | exit return | 102.7 / 38.7 → 130.5 / 98.7 | 9.74 / 27.8 → 7.66 / 10.4 | 462 / 398168 → 459 / 405851 | 1698 → 1701 | 390 / 22 → 555 / 19 |

1080p repeats at 1,800 frames per view

Ready / pod / longest gap (ms) 1080p 5813 / 458 / 370 → 7556 / 772 / 579.

| Profile | View | Mean / 1% low FPS | Mean / worst ms | Draws / triangles | Device MiB | GPU MHz / CPU % |
| --- | --- | --- | --- | --- | --- | --- |
| 1080p | exit approach | 165.0 / 122.0 → 164.3 / 109.7 | 6.06 / 10.4 → 6.09 / 12.0 | 244 / 246064 → 242 / 283396 | 1873 → 1874 | 2610 / 17 → 2340 / 20 |
| 1080p | exit leaves | 165.0 / 123.0 → 165.0 / 121.4 | 6.06 / 8.6 → 6.06 / 8.8 | 216 / 235640 → 214 / 272972 | 1743 → 1882 | 2610 / 18 → 2445 / 17 |
| 1080p | exit chamber | 165.0 / 122.6 → 164.4 / 112.4 | 6.06 / 9.4 → 6.08 / 11.5 | 186 / 234676 → 188 / 258628 | 1755 → 1882 | 2625 / 16 → 2550 / 19 |
| 1080p | exit reader | 162.4 / 95.4 → 149.4 / 89.9 | 6.16 / 26.4 → 6.70 / 14.9 | 233 / 341825 → 228 / 349880 | 1756 → 1883 | 2625 / 18 → 2625 / 30 |
| 1080p | street out | 137.3 / 87.5 → 101.1 / 45.9 | 7.28 / 16.2 → 9.89 / 29.3 | 246 / 974665 → 246 / 974689 | 2343 → 2358 | 2415 / 19 → 1785 / 24 |
| 1080p | street return | 85.3 / 38.7 → 91.3 / 49.5 | 11.72 / 38.0 → 10.95 / 25.8 | 506 / 1013294 → 502 / 1038513 | 2345 → 2210 | 1455 / 23 → 2235 / 23 |
| 1080p | street scanner | 101.0 / 66.6 → 108.8 / 80.0 | 9.90 / 22.3 → 9.19 / 18.2 | 432 / 1010373 → 428 / 1023805 | 2345 → 2224 | 2070 / 19 → 2625 / 19 |
| 1080p | exit return | 50.1 / 24.1 → 68.5 / 35.1 | 19.96 / 49.9 → 14.60 / 120.5 | 1178 / 1223075 → 1165 / 1233726 | 2089 → 2124 | 1260 / 21 → 1545 / 21 |

Interpret the full spread. The repeated approach and chamber average stayed within 0.03 ms of baseline, with lows down by 10 to 12 FPS. The reader sample at 2,625 MHz took 0.54 ms more with 30% vs 18% host load. The exterior facing the brick had unchanged draws and only 24 extra submitted triangles. The initial 1080p comparison improved there but the slower-clock repeat lost 36 FPS. The route back improved in the long sample, with one 120.5 ms frame and a remaining 1,165 draws. Investigate that sightline and the scan transition separately. No general performance gain inferred.

### Old Town brick and paint · 13 Dec 2026

**Old Town brick and paint · Deployed.** [PR #828](https://github.com/Smartsec916/the-darknet-district-site/pull/828) · dc0b10a67ea5339babfe01daac0f6266302b1977 · Pages 2424 deployed. Tests 2636. Verified **Alpha 1.636** against public HUD, script and model hashes. Public guest run with server writes blocked. Checked the non-emissive PBR brick, animated NPCs inside the District, new paint, sightlines and the M002 exit and return. See work/first/release828.log and paint-live.log.

- The first M002 view used a brick photograph as both diffuse and emissive, emissive floating stencils and additive wash planes. Keep the base and normal maps, with a dark dielectric PBR surface, roughness .86. The old wall lights reached through flat planes. The new material uses distance, normal and hood angles from the four lamps, tubes, drum and taxi marker. The other streets retain their lettering tools. Do not copy any lab launcher, camera, F8 or guest code to production.
- The original experimental hand paths now live in tools/fidelity/paint.cjs. Eleven pieces in one 479,072-byte transparent atlas. Local skin projection leaves brick relief and roughness intact, keyed to the normal and base luminance. Replaced 19 planes in the 65 m alley. Preserved both random sequences that feed other details. No new canon. Check the crossed eye and script, lucky cat, distressed koi, chisel marks, small symbols and faded stencils. Bare wall on missing paint. No requirement to contact a paint service at startup.
- Reviewed the M002 way out and the sightline to NULL, District taxi post, opening to the north, junction boxes, overhead pipes, lamps, fire and steam. No change to guides, traffic, interaction distances, NPCs, animation states or encounter choices. Check Juno Vex and Halden Reyes together at NULL, then send to Admin. Include the optional Old Town route, the No Strings restrictions, Cherry Byte and local vendors. Scripts and rosters remain authoritative.
- Visual review in Chromium with fixed camera views, 900 frames per profile, simulated account state, offline substitute assets and roaming crowds hidden. Compare work/first/newLane-street-watch.png with laneDark-street-watch.png for the local lights off control. The control removes only light arriving from local fixtures, retaining the night baseline. Full and blocked atlas checks in alleySupported2.log and alleyFallback2.log. Read host load and driver clocks alongside measurements.

Ready / pod / longest gap (ms) 720p 5891 / 841 / 518 → 10397 / 785 / 616, 1080p 6009 / 714 / 433 → 5863 / 549 / 425, Low 6122 / 778 / 652 → 5195 / 601 / 526.

| Profile | View | Mean / 1% low FPS | Mean / worst ms | Draws / triangles | Device MiB | GPU MHz / CPU % |
| --- | --- | --- | --- | --- | --- | --- |
| 720p | street out | 143.5 / 87.1 → 137.4 / 82.5 | 6.97 / 17.6 → 7.28 / 20.3 | 246 / 974689 → 234 / 974665 | 2026 → 1978 | 1005 / 19 → 1020 / 22 |
| 720p | street watch | 110.6 / 55.0 → 142.6 / 97.3 | 9.04 / 19.2 → 7.01 / 14.1 | 222 / 973001 → 214 / 972985 | 2030 → 1982 | 945 / 25 → 1140 / 22 |
| 720p | street west | 82.5 / 31.4 → 62.0 / 29.8 | 12.13 / 39.9 → 16.14 / 46.7 | 658 / 1067497 → 605 / 1073584 | 2032 → 1984 | 750 / 25 → 630 / 20 |
| 720p | street cat | 78.5 / 41.9 → 79.9 / 42.8 | 12.75 / 27.3 → 12.52 / 26.2 | 497 / 1043137 → 491 / 1036937 | 2033 → 1984 | 660 / 26 → 945 / 24 |
| 720p | street koi | 97.0 / 54.1 → 140.3 / 105.6 | 10.31 / 19.1 → 7.13 / 10.9 | 238 / 978821 → 232 / 978809 | 2033 → 1984 | 855 / 23 → 1065 / 21 |
| 720p | street product | 109.6 / 80.9 → 107.9 / 72.6 | 9.12 / 14.6 → 9.27 / 16.9 | 478 / 1033981 → 462 / 1016828 | 2034 → 1985 | 990 / 21 → 1005 / 21 |
| 720p | street town | 113.9 / 82.4 → 86.7 / 42.8 | 8.78 / 12.8 → 11.54 / 24.4 | 418 / 1047280 → 396 / 1033679 | 2035 → 1986 | 2130 / 23 → 510 / 23 |
| 720p | street mouth | 73.2 / 24.6 → 73.3 / 34.7 | 13.66 / 103.4 → 13.65 / 56.7 | 583 / 1060193 → 529 / 1060085 | 2035 → 1986 | 780 / 24 → 810 / 24 |
| 1080p | street out | 135.8 / 45.6 → 148.6 / 86.1 | 7.37 / 63.0 → 6.73 / 19.7 | 246 / 974689 → 234 / 974665 | 2359 → 2335 | 2625 / 24 → 2625 / 18 |
| 1080p | street watch | 127.3 / 58.7 → 153.2 / 103.4 | 7.85 / 20.6 → 6.53 / 10.5 | 222 / 973001 → 214 / 972985 | 2368 → 2344 | 2430 / 23 → 2625 / 24 |
| 1080p | street west | 52.7 / 25.0 → 97.0 / 65.4 | 18.98 / 90.4 → 10.31 / 21.9 | 656 / 1070894 → 606 / 1066337 | 2371 → 2346 | 1590 / 24 → 1920 / 22 |
| 1080p | street cat | 95.6 / 41.0 → 108.6 / 75.8 | 10.46 / 28.6 → 9.21 / 18.6 | 501 / 1052858 → 491 / 1036937 | 2372 → 2347 | 2085 / 20 → 2205 / 19 |
| 1080p | street koi | 141.2 / 101.6 → 96.5 / 51.9 | 7.08 / 11.2 → 10.36 / 21.9 | 238 / 978821 → 232 / 978809 | 2372 → 2347 | 2580 / 25 → 1515 / 21 |
| 1080p | street product | 91.0 / 42.9 → 95.3 / 40.1 | 10.99 / 24.4 → 10.49 / 27.1 | 471 / 1017267 → 467 / 1031572 | 2372 → 2347 | 2115 / 24 → 2385 / 19 |
| 1080p | street town | 71.1 / 39.5 → 105.3 / 58.8 | 14.07 / 27.1 → 9.49 / 19.2 | 412 / 1041777 → 409 / 1065847 | 2373 → 2348 | 1185 / 20 → 2625 / 26 |
| 1080p | street mouth | 58.4 / 30.0 → 90.6 / 38.3 | 17.14 / 45.4 → 11.04 / 74.5 | 587 / 1060269 → 531 / 1060123 | 2373 → 2348 | 1455 / 21 → 1545 / 23 |
| Low | street out | 164.3 / 88.4 → 156.8 / 83.6 | 6.09 / 36.6 → 6.38 / 16.1 | 100 / 153438 → 95 / 153428 | 1697 → 1662 | 390 / 18 → 420 / 48 |
| Low | street watch | 165.0 / 119.8 → 155.3 / 91.1 | 6.06 / 9.7 → 6.44 / 21.8 | 90 / 152598 → 87 / 152592 | 1701 → 1666 | 375 / 17 → 420 / 74 |
| Low | street west | 150.7 / 105.9 → 140.7 / 70.8 | 6.64 / 12.7 → 7.11 / 21.7 | 284 / 181679 → 262 / 178243 | 1703 → 1668 | 390 / 19 → 435 / 58 |
| Low | street cat | 160.1 / 114.1 → 153.7 / 41.1 | 6.24 / 10.2 → 6.50 / 55.7 | 228 / 183040 → 226 / 183036 | 1704 → 1669 | 420 / 21 → 450 / 27 |
| Low | street koi | 164.5 / 104.5 → 164.4 / 117.5 | 6.08 / 17.3 → 6.08 / 9.1 | 100 / 155864 → 98 / 155860 | 1704 → 1669 | 435 / 17 → 465 / 21 |
| Low | street product | 159.5 / 107.0 → 160.3 / 102.4 | 6.27 / 15.2 → 6.24 / 11.4 | 224 / 182977 → 220 / 183777 | 1705 → 1670 | 450 / 19 → 495 / 23 |
| Low | street town | 165.0 / 119.7 → 165.0 / 116.4 | 6.06 / 9.0 → 6.06 / 9.3 | 181 / 190108 → 170 / 179044 | 1706 → 1671 | 435 / 20 → 465 / 21 |
| Low | street mouth | 149.4 / 117.5 → 153.9 / 97.1 | 6.69 / 9.1 → 6.50 / 11.2 | 258 / 194362 → 236 / 194318 | 1706 → 1671 | 405 / 18 → 435 / 23 |

1080p repeat, 1,800 frames per view

Ready / pod / longest gap (ms) 1080p 5636 / 510 / 402 → 5844 / 534 / 420.

| Profile | View | Mean / 1% low FPS | Mean / worst ms | Draws / triangles | Device MiB | GPU MHz / CPU % |
| --- | --- | --- | --- | --- | --- | --- |
| 1080p | street out | 144.1 / 96.2 → 145.2 / 94.4 | 6.94 / 19.5 → 6.89 / 20.5 | 246 / 974689 → 234 / 974665 | 2367 → 2240 | 2625 / 18 → 2625 / 18 |
| 1080p | street west | 97.7 / 46.9 → 98.9 / 57.5 | 10.24 / 58.3 → 10.11 / 26.6 | 653 / 1063271 → 605 / 1071447 | 2379 → 2251 | 1695 / 20 → 1725 / 21 |
| 1080p | street koi | 143.7 / 100.1 → 140.2 / 100.2 | 6.96 / 13.6 → 7.13 / 12.4 | 238 / 978821 → 232 / 978809 | 2379 → 2252 | 2625 / 19 → 2625 / 23 |
| 1080p | street product | 112.5 / 87.7 → 110.8 / 84.5 | 8.89 / 14.0 → 9.03 / 13.4 | 474 / 1023365 → 467 / 1030665 | 2380 → 2253 | 2190 / 17 → 2295 / 18 |

The first test exposed a Babylon fallback checkerboard. The plugin now accepts only a valid atlas at its authored size, otherwise sampling transparent ink. Rechecked both paths in game, 2,608 Node passes and three skips. Draws fell across the measured route. At 2,625 MHz the 1,800-frame repeat was close to even facing the eye and the koi. Looking toward NULL used 48 fewer calls. This result supersedes the first koi sample at 1,515 MHz. Initial entry before the outdoor material is created varies from 5 to 10 seconds. No sustained broad speedup claimed. On the 1.634 public guest walk the optional /void-runner/assets/models/ncz/nightclub.vrpak returned 404, confirmed by HEAD. Inspect delivery separately before closing the NULL review. Keep the licensed source private.

### NeoChinatown back alleys · 13 Dec 2026

**NeoChinatown back alleys · Deployed.** [PR #829](https://github.com/Smartsec916/the-darknet-district-site/pull/829) · 2860d914875f0c43f7ada457aa22a1f13a65b4b7 · Pages 2426 deployed. Tests 2638. Verified **Alpha 1.638** against public HUD, script and model hashes. Public guest run with server writes blocked. Checked the north wall from the Old Town side lane, both PBR paint atlases, M001, M002 and the crossing in both directions. See work/first/release829.log and quarter-live.log.

- One shared transparent 2048 × 1920 WebP, 690,790 bytes. The original alley keeps its 11 works. Twenty new pieces, one use per design. See tools/fidelity/paint.cjs --lanes and paintedLanes in void-runner/neochinatown.js. Painted building batches use non-emissive PBR with their existing surface maps. Fragment coordinates account for both axes and the direction of the face. Keep separate shader variants by quarter and preset. No extra paint planes or per-frame texture generation. Local lamps use the cage positions or a new bracket where the nearest cage misses. Posters move out of the way without shifting the random sequence.
- From the District take the route toward NULL, turn right at the north connector and look left along the north wall. “Fuck WarFlying” is drawn across a struck-out wing. Old Town also has a cassette, credit heart, salvage chip, rat, winged lock, crow, capsule, moth, barcode and turbine. Avenue has a robot looking for work, contract satire, a stitched NDA, a metered eye and a blindfolded rabbit. Far South has a breathing trial, severed plugs, ghost and broken halo. Keep this anonymous. No change to mission instructions, WarFlying, items for sale or factions.
- Reviewed all three quarters and moved art clear of shutters and a gate. The loading road and utility pad use uncarved walls. Traffic, alley furniture, underground entrances, fire escapes, blocked doors, climb points, taxi and M002 paths are unchanged. Preserve the Alley Life, street-pair and Chance Encounter placements. Future review includes these in motion at busy times and the overnight roster. Off-camera NPCs were suppressed in timed runs. These are camera comparisons, not quest completion tests.
- Ground visibility audit at work/first/ground-audit.json and lit-review.json. The approved view reads 6 median and 26 upper decile on this machine. All 20 new close views cleared the screen. Manual inspection found dark cabinet faces at all five arcade stations, the scanner housing and near-black road looking east from the western mouth. Also revisit meeting door, shop displays and hallway on the next pass. The scan overlay is intentional. Track navigation separately from close-ups. There is no universal exposure override.
- Fixed-camera Chrome on RTX 4050, one run at a time, 900 measured frames on six views per profile. Driver clocks are sampled, not locked. Device memory measures total usage. Other views check placement. Local availability of licensed assets varies. Keep comparisons within each profile.

Ready / pod / longest gap (ms) 720p 5603 / 520 / 415 → 5790 / 548 / 447, 1080p 5859 / 516 / 410 → 5815 / 577 / 433, Low 5202 / 615 / 509 → 5603 / 650 / 572.

| Profile | View | Mean / 1% low FPS | Mean / worst ms | Draws / triangles | Device MiB | GPU MHz / CPU % |
| --- | --- | --- | --- | --- | --- | --- |
| 720p | street war | 126.4 / 79.9 → 125.8 / 66.5 | 7.91 / 19.3 → 7.95 / 22.4 | 311 / 1022157 → 317 / 1022567 | 1942 → 1947 | 945 / 18 → 1065 / 21 |
| 720p | street credit | 123.7 / 88.1 → 126.6 / 90.9 | 8.09 / 15.8 → 7.90 / 11.5 | 325 / 1015912 → 329 / 1016226 | 1947 → 1953 | 885 / 17 → 1065 / 23 |
| 720p | street ram | 164.1 / 104.2 → 163.7 / 109.5 | 6.09 / 17.1 → 6.11 / 13.1 | 276 / 887761 → 282 / 887931 | 1913 → 1849 | 990 / 19 → 1215 / 21 |
| 720p | street eula | 165.0 / 125.5 → 164.5 / 104.8 | 6.06 / 8.2 → 6.08 / 11.4 | 258 / 883161 → 264 / 883331 | 1919 → 1854 | 1005 / 17 → 1245 / 23 |
| 720p | street air | 164.2 / 106.6 → 161.1 / 104.9 | 6.09 / 14.3 → 6.21 / 13.9 | 257 / 928101 → 261 / 928273 | 1796 → 1964 | 975 / 22 → 1140 / 21 |
| 720p | street halo | 142.9 / 110.8 → 130.4 / 102.2 | 7.00 / 9.3 → 7.67 / 11.6 | 401 / 972066 → 397 / 945327 | 1801 → 1970 | 975 / 19 → 1005 / 19 |
| 1080p | street war | 124.6 / 77.8 → 127.3 / 73.0 | 8.03 / 20.3 → 7.86 / 20.7 | 311 / 1022157 → 317 / 1022567 | 2210 → 2276 | 1830 / 19 → 2625 / 21 |
| 1080p | street credit | 125.8 / 93.8 → 127.5 / 85.1 | 7.95 / 11.7 → 7.84 / 18.1 | 325 / 1015910 → 329 / 1016223 | 2223 → 2289 | 1815 / 21 → 2490 / 20 |
| 1080p | street ram | 163.7 / 104.9 → 162.6 / 99.4 | 6.11 / 17.5 → 6.15 / 18.9 | 276 / 887761 → 282 / 887931 | 2186 → 2177 | 2280 / 18 → 2625 / 21 |
| 1080p | street eula | 162.7 / 88.4 → 164.4 / 121.0 | 6.15 / 13.1 → 6.08 / 8.8 | 258 / 883161 → 264 / 883331 | 2199 → 2189 | 2415 / 22 → 2625 / 20 |
| 1080p | street air | 164.8 / 115.1 → 162.3 / 103.7 | 6.07 / 13.9 → 6.16 / 14.1 | 257 / 928101 → 261 / 928273 | 2210 → 2099 | 2175 / 17 → 2625 / 22 |
| 1080p | street halo | 140.0 / 102.2 → 133.7 / 98.5 | 7.14 / 10.6 → 7.48 / 10.8 | 395 / 958264 → 400 / 956943 | 2223 → 2112 | 1995 / 20 → 2325 / 19 |
| Low | street war | 165.1 / 119.5 → 165.0 / 117.8 | 6.06 / 9.4 → 6.06 / 9.6 | 134 / 175470 → 137 / 175838 | 1674 → 1684 | 405 / 16 → 510 / 23 |
| Low | street credit | 165.0 / 120.3 → 165.0 / 118.1 | 6.06 / 9.1 → 6.06 / 8.9 | 143 / 172459 → 145 / 172779 | 1679 → 1689 | 390 / 19 → 480 / 18 |
| Low | street ram | 165.1 / 117.5 → 165.0 / 121.6 | 6.06 / 9.8 → 6.06 / 8.6 | 132 / 139522 → 135 / 139636 | 1408 → 1519 | 675 / 15 → 360 / 16 |
| Low | street eula | 165.1 / 125.5 → 165.0 / 120.5 | 6.06 / 8.8 → 6.06 / 9.4 | 126 / 138156 → 129 / 138270 | 1414 → 1398 | 270 / 14 → 345 / 14 |
| Low | street air | 165.1 / 123.6 → 165.0 / 122.6 | 6.06 / 8.8 → 6.06 / 9.3 | 112 / 131926 → 115 / 132090 | 1532 → 1603 | 720 / 13 → 330 / 13 |
| Low | street halo | 165.0 / 119.4 → 165.0 / 118.6 | 6.06 / 8.8 → 6.06 / 10.4 | 176 / 138318 → 179 / 136900 | 1538 → 1609 | 1020 / 15 → 2130 / 18 |

Repeat at 1080p in reverse order with 1,800 measured frames per view

Ready / pod / longest gap (ms) 1080p 5731 / 601 / 452 → 6012 / 720 / 423.

| Profile | View | Mean / 1% low FPS | Mean / worst ms | Draws / triangles | Device MiB | GPU MHz / CPU % |
| --- | --- | --- | --- | --- | --- | --- |
| 1080p | street war | 126.3 / 79.2 → 127.4 / 86.3 | 7.92 / 26.3 → 7.85 / 20.9 | 311 / 1022157 → 317 / 1022567 | 2243 → 2268 | 1860 / 19 → 2550 / 19 |
| 1080p | street credit | 126.6 / 81.7 → 127.1 / 84.0 | 7.90 / 19.7 → 7.87 / 20.1 | 326 / 1015923 → 330 / 1016236 | 2256 → 2281 | 1890 / 19 → 2430 / 18 |
| 1080p | street ram | 164.1 / 109.2 → 163.0 / 106.0 | 6.09 / 15.7 → 6.13 / 16.0 | 276 / 887761 → 282 / 887931 | 2174 → 2274 | 2355 / 20 → 2625 / 19 |
| 1080p | street air | 164.1 / 98.3 → 164.5 / 113.1 | 6.09 / 13.7 → 6.08 / 13.1 | 257 / 928101 → 261 / 928273 | 2154 → 2237 | 2205 / 20 → 2625 / 19 |
| 1080p | street halo | 131.7 / 89.8 → 137.7 / 88.2 | 7.59 / 14.5 → 7.26 / 16.1 | 403 / 964956 → 408 / 976967 | 2166 → 2250 | 1965 / 21 → 2385 / 20 |

The first 1080p pass added 4–6 draws. Halo was slower in both Medium passes, including a 0.67 ms increase at 720p. The longer reverse pass moved from 7.59 to 7.26 ms on Halo, 89.8 to 88.2 FPS at the slowest 1%. WarFlying moved from 7.92 to 7.85 ms and 79.2 to 86.3 FPS at the slowest 1%. These differences vary with GPU clocks and street simulation. No repeatable large regression. Watch the extra batches, upload and startup on handheld hardware. All six measured Low views remained around 165 FPS. Low skips the Medium sharpen attenuation, so the lamps appear brighter. Low reference 21/73. The barcode is legible despite the dark recess in the frame. Normal and unavailable atlas runs completed through both scans (sideSupported.log and sideFallback.log). 2,610 tests passed and 3 skipped. The public street can show bare brick briefly on a cold connection while paint streams. No production login or save writes. In a separate 25-view scouting pass (outer-review.json), discard the invalid connector camera and re-enter Milked through its loading trigger before judging inside. Strongest additional problems are Corporate square, offices and two service alleys, the crossing to NULL, Avenue and East Gate, Milked access and the north connector approach. The temple entrance and path retain readable silhouettes despite muted highlights.

### District ground lighting · 13 Dec 2026

**District ground lighting · Deployed.** [PR #830](https://github.com/Smartsec916/the-darknet-district-site/pull/830) · d24a54e5612e066ab4007a18b5b90c68daf01361 · Pages 2429 deployed. Tests 2641. Verified **Alpha 1.641** against public HUD, script and model hashes. Public guest run with server writes blocked. Checked the arcade lining, five displays, both alley receiver materials and paint atlases, M001, M002 and both scans. See work/first/release830.log and dusk-live.log.

- The final sharpen stage multiplies Medium and higher by 0.3. Low does not use this pass. The creator, simulation and some location-specific exceptions have their own rules. Check actual final frames, keeping the owner-approved grade and preserving the direction for spaceflight. No global exposure, bloom, ambient, camera or sharpen changes.
- The cabinet lamp lists excluded the arcade walls. Give the existing lining its own receiver batch with rough coated panels. Keep the cabinets and carpet on those same lights. Increase gain on the five displays, headers and entry reader display only. Bring out the reader housing using the existing vestibule fixture. No changes to arcade scripts, gameplay, movement, scanner behaviour, companions or collision.
- The road had isolated additive glow patches under a few bulbs. Replace those on WebGL with the existing direct-light calculation, keeping wet reflections and the cracked normal map. The road and bin receive local light from the fixtures. Two return lamps on the south wall reach the dark sides of the bin and the taxi approach. A soft contact term darkens the pavement at the bin and kerbs. This is an approximation. Revisit the side of the opening and replace the simple prop during the Blender pass. Low has its own asphalt value and lamp intensities. Keep the legacy fallback for unsupported material plugins.
- Matched Medium reference reads 6/26 for median and 90th percentile. First exit also reads 6/26. Western opening looking back improved from 3/9 to 7/27. The five arcade views now read 10–12 in the midtones. Check work/first/the-way.png, published-lamp.json and newDuskLow-review.json. The reader still triggers the high-percentile heuristic but the screen, mounting and recess all read against the wall. Low flags some cabinet highlights and the hallway return. The illuminated controls, outlines and doorway remain distinguishable. Keep the dark space between fixtures.
- Fixed cameras at 720p, 1080p and Low with crowds limited for comparisons. Local RTX 4050, one browser at a time, 900 measured frames per listed view. The first 1080p interior pass overlaps a local asset verification, so prioritize the reverse run for the arcade and reader. Never infer handheld timings or headset comfort from these numbers.

Ready / pod / longest gap (ms) 720p 5767 / 715 / 406 → 7393 / 671 / 519, 1080p 5903 / 508 / 408 → 6053 / 632 / 483, Low 5337 / 642 / 571 → 5277 / 592 / 482.

| Profile | View | Mean / 1% low FPS | Mean / worst ms | Draws / triangles | Device MiB | GPU MHz / CPU % |
| --- | --- | --- | --- | --- | --- | --- |
| 720p | arcade door | 165.0 / 122.3 → 165.0 / 123.1 | 6.06 / 9.1 → 6.06 / 8.7 | 190 / 272828 → 192 / 272828 | 1586 → 1587 | 1035 / 19 → 1080 / 20 |
| 720p | arcade blackout | 165.0 / 127.3 → 165.0 / 121.8 | 6.06 / 8.0 → 6.06 / 8.7 | 128 / 261420 → 130 / 261420 | 1586 → 1587 | 930 / 16 → 1050 / 18 |
| 720p | arcade controls | 165.0 / 125.0 → 165.0 / 121.0 | 6.06 / 8.4 → 6.06 / 8.7 | 132 / 261436 → 134 / 261436 | 1587 → 1587 | 1065 / 14 → 1125 / 17 |
| 720p | exit reader | 164.9 / 120.2 → 164.9 / 123.6 | 6.07 / 10.1 → 6.07 / 9.7 | 228 / 349880 → 228 / 349808 | 1619 → 1620 | 1320 / 25 → 1305 / 17 |
| 720p | street out | 146.3 / 89.0 → 139.9 / 84.4 | 6.84 / 18.1 → 7.15 / 17.9 | 236 / 974811 → 234 / 974976 | 1917 → 1918 | 1125 / 24 → 1110 / 20 |
| 720p | street west | 99.3 / 55.5 → 97.2 / 68.1 | 10.07 / 45.6 → 10.28 / 17.5 | 607 / 1062472 → 596 / 1070909 | 1924 → 1925 | 945 / 24 → 945 / 20 |
| 720p | street koi | 143.8 / 88.8 → 137.5 / 75.2 | 6.95 / 12.7 → 7.27 / 17.1 | 236 / 979147 → 234 / 979307 | 1925 → 1925 | 1065 / 27 → 1050 / 21 |
| 720p | street mouth | 102.9 / 71.6 → 93.5 / 72.3 | 9.72 / 15.1 → 10.70 / 14.7 | 535 / 1060495 → 521 / 1060680 | 1926 → 1927 | 885 / 21 → 870 / 23 |
| 1080p | arcade door | 164.9 / 119.5 → 165.1 / 117.6 | 6.06 / 9.6 → 6.06 / 10.4 | 190 / 272828 → 192 / 272828 | 1885 → 1850 | 2565 / 16 → 2625 / 34 |
| 1080p | arcade blackout | 164.2 / 103.8 → 165.1 / 123.6 | 6.09 / 12.7 → 6.06 / 8.8 | 129 / 261424 → 130 / 261420 | 1726 → 1875 | 2055 / 15 → 2250 / 44 |
| 1080p | arcade controls | 165.0 / 121.0 → 165.0 / 122.1 | 6.06 / 8.8 → 6.06 / 8.7 | 132 / 261436 → 134 / 261436 | 1739 → 1875 | 2625 / 14 → 2625 / 33 |
| 1080p | exit reader | 158.1 / 103.7 → 164.8 / 126.2 | 6.33 / 14.2 → 6.07 / 8.7 | 230 / 349918 → 228 / 349808 | 1772 → 1908 | 2625 / 19 → 2625 / 35 |
| 1080p | street out | 139.8 / 81.2 → 139.3 / 80.5 | 7.15 / 18.3 → 7.18 / 20.8 | 236 / 974811 → 234 / 974971 | 2233 → 2186 | 2625 / 19 → 2625 / 18 |
| 1080p | street west | 95.6 / 76.1 → 89.8 / 49.7 | 10.46 / 14.6 → 11.13 / 26.8 | 608 / 1064761 → 601 / 1066702 | 2244 → 2197 | 1770 / 18 → 1650 / 20 |
| 1080p | street koi | 137.6 / 104.8 → 138.1 / 91.6 | 7.27 / 12.6 → 7.24 / 18.2 | 236 / 979147 → 234 / 979307 | 2244 → 2198 | 2625 / 19 → 2625 / 19 |
| 1080p | street mouth | 95.0 / 56.8 → 97.8 / 64.7 | 10.53 / 24.5 → 10.23 / 17.2 | 537 / 1060531 → 517 / 1060603 | 2245 → 2200 | 1785 / 27 → 1770 / 21 |
| Low | arcade door | 165.0 / 124.8 → 165.0 / 125.7 | 6.06 / 8.4 → 6.06 / 8.5 | 77 / 129284 → 78 / 129284 | 1308 → 1323 | 345 / 14 → 360 / 14 |
| Low | arcade blackout | 165.0 / 129.5 → 165.0 / 125.2 | 6.06 / 8.3 → 6.06 / 8.5 | 46 / 124060 → 47 / 124060 | 1314 → 1327 | 330 / 12 → 345 / 14 |
| Low | arcade controls | 165.1 / 122.6 → 165.0 / 122.6 | 6.06 / 8.5 → 6.06 / 8.6 | 48 / 124068 → 49 / 124068 | 1314 → 1327 | 390 / 14 → 405 / 14 |
| Low | exit reader | 165.0 / 125.3 → 165.0 / 125.0 | 6.06 / 8.3 → 6.06 / 8.3 | 80 / 150818 → 80 / 150785 | 1346 → 1359 | 435 / 15 → 495 / 16 |
| Low | street out | 164.1 / 83.5 → 164.6 / 111.0 | 6.09 / 34.5 → 6.08 / 12.6 | 96 / 153676 → 97 / 153760 | 1640 → 1669 | 435 / 18 → 435 / 18 |
| Low | street west | 155.0 / 104.2 → 160.7 / 116.3 | 6.45 / 10.5 → 6.22 / 9.6 | 270 / 192069 → 268 / 192147 | 1646 → 1675 | 420 / 19 → 450 / 19 |
| Low | street koi | 165.1 / 118.1 → 164.8 / 109.0 | 6.06 / 12.0 → 6.07 / 16.0 | 100 / 156156 → 100 / 156238 | 1647 → 1676 | 465 / 20 → 480 / 16 |
| Low | street mouth | 151.4 / 62.0 → 160.2 / 88.7 | 6.60 / 22.1 → 6.24 / 16.8 | 239 / 194686 → 235 / 194750 | 1648 → 1678 | 435 / 19 → 465 / 19 |

Repeat at 1080p in reverse order with 1,800 measured frames per listed view

Ready / pod / longest gap (ms) 1080p 5702 / 550 / 426 → 6122 / 556 / 427.

| Profile | View | Mean / 1% low FPS | Mean / worst ms | Draws / triangles | Device MiB | GPU MHz / CPU % |
| --- | --- | --- | --- | --- | --- | --- |
| 1080p | arcade blackout | 164.7 / 104.7 → 165.0 / 120.4 | 6.07 / 24.4 → 6.06 / 10.1 | 128 / 261420 → 130 / 261420 | 1868 → 1863 | 2070 / 18 → 2250 / 18 |
| 1080p | exit reader | 165.0 / 124.9 → 164.6 / 117.9 | 6.06 / 8.5 → 6.08 / 10.4 | 228 / 349880 → 228 / 349808 | 1901 → 1896 | 2625 / 18 → 2625 / 18 |
| 1080p | street west | 90.9 / 64.3 → 101.2 / 70.4 | 11.00 / 25.9 → 9.88 / 22.0 | 610 / 1068533 → 600 / 1080080 | 2234 → 2312 | 1545 / 19 → 1935 / 18 |
| 1080p | street koi | 130.8 / 81.0 → 144.8 / 91.1 | 7.64 / 20.2 → 6.91 / 17.8 | 236 / 979147 → 234 / 979307 | 2242 → 2312 | 2505 / 17 → 2625 / 19 |
| 1080p | street mouth | 92.2 / 72.7 → 101.2 / 79.8 | 10.84 / 16.1 → 9.89 / 15.0 | 538 / 1060555 → 519 / 1060645 | 2244 → 2314 | 1635 / 17 → 1815 / 19 |

At the westward taxi view the first 1080p pass dropped from 95.6 / 76.1 FPS to 89.8 / 49.7. The repeat went from 90.9 / 64.3 to 101.2 / 70.4 with higher clocks on the new run. At the western opening the repeat went from 538 to 519 draws. The reader repeat had the same 2625 MHz clock and 18 percent host load, 6.06 to 6.08 ms mean with 124.9 to 117.9 FPS at the slowest 1 percent. Keep investigating variation on the wide shots and handhelds. Local suite passed 2,610 with 3 skips. Launched and left every arcade game and crossed to Old Town and back in groundSupported.log. Repeated on Low with cabinet, leaf, reader and both atlases blocked in groundFallback.log. Checked non-emissive lining and road, interaction selection, controller disposal and return. No paid transactions, account or save writes.

### NeoChinatown pavement · 13 Dec 2026

**NeoChinatown pavement · Deployed.** [PR #831](https://github.com/Smartsec916/the-darknet-district-site/pull/831) · 2c54c6a27f1f4c3081b76aefd67e61a5243399a0. Build 2431 passed but deployment failed three times. Published and verified with #832. The public build has the expected 256 × 320 light map on five checked materials. The floor ray hit the Old Town connector.

- The old face indices in ncz-backalleys.js produced a negative Y in Babylon even though the supplied normals pointed up. Players saw the subfloor through the entire wet paving run. Keep the corrected winding and test both faces of every rectangle against the vertex normals. Retain all cuts at stairwells. The ground is still at 6 mm. Placement, climb logic, loading bays, traffic and collision stay unchanged. See work/first/winding.png for the diagnostic control with the light map already active, and floor-compare.png for the subsequent albedo correction.
- Each of Old Town, Avenue and Far South now has a small linear light map generated from its fixtures at load time. Existing lamps, signs, signals, awnings and Milked frontage contribute with distance falloff. Two added wall lights cover the north returns. The map is 256 × 320 RGBA8, 320 KiB per active quarter, zero downloaded bytes and no new per-frame light lists. Shared across receiving materials. It approximates diffuse light near street level and does not calculate full occlusion, vehicle reflections or moving shadows. Preserve direct lighting in the primary alley. Do not reuse the old emissive response on the shopfronts, road markings, alley bins, concrete or shutters. No changes to spaceflight or VR grades.
- Reviewed 19 walking views per profile. Camera controls in work/first/street-light.html cover the north connector both ways, the crossing to NULL, the built club and bar, Avenue and East Gate, taxi sightlines, the main approach, shop and rear entrance of Milked. These are controlled viewpoints. No implication that a side mission or interior was played through. Preserve taxi destinations, NPC schedules, crossing signals, the pedestrian yield path, club loading, service deliveries and story locks. The initial audit camera on the connector edge was blocked and replaced with a valid view at x 111.7.
- The public site returns 404 for the optional nightclub.vrpak and uses the built NULL. Check the licensed manifest privately before changing that. The public run can also show /character-grain 404 on a return. Trace the generated character finish on cloned materials separately. Do not bundle a purchased model, change voices or authorize costs.
- Local RTX 4050 with 900 measured frames on eight views. Clocks and host load sampled per run. Artwork and interactions are checked in a separate guest session. See work/first/visual-tour.html for 100 matched views across the full District route.

Ready / pod / longest gap (ms) 720p 5764 / 589 / 471 → 5644 / 607 / 446, 1080p 5681 / 540 / 426 → 5900 / 494 / 403, Low 5282 / 617 / 533 → 5180 / 680 / 552.

| Profile | View | Mean / 1% low FPS | Mean / worst ms | Draws / triangles | Device MiB | GPU MHz / CPU % |
| --- | --- | --- | --- | --- | --- | --- |
| 720p | view north | 85.3 / 63.7 → 83.2 / 67.9 | 11.73 / 18.0 → 12.02 / 15.8 | 824 / 1129877 → 824 / 1129605 | 1928 → 1945 | 780 / 18 → 795 / 17 |
| 720p | view connector | 99.3 / 65.7 → 94.0 / 71.1 | 10.07 / 17.3 → 10.64 / 18.1 | 590 / 1042657 → 599 / 1064093 | 1929 → 1945 | 870 / 19 → 870 / 17 |
| 720p | view crossing | 85.8 / 65.6 → 83.0 / 63.5 | 11.65 / 19.6 → 12.05 / 18.4 | 676 / 1090620 → 674 / 1087936 | 1929 → 1945 | 675 / 18 → 630 / 18 |
| 720p | view ave | 108.3 / 38.6 → 117.7 / 69.3 | 9.23 / 125.7 → 8.50 / 19.3 | 572 / 937327 → 568 / 935961 | 1852 → 1862 | 825 / 20 → 975 / 22 |
| 720p | view gate | 165.1 / 124.1 → 164.8 / 122.8 | 6.06 / 8.4 → 6.07 / 8.9 | 257 / 847566 → 257 / 847614 | 1858 → 1868 | 1095 / 18 → 1065 / 19 |
| 720p | view north ave | 127.7 / 70.8 → 128.1 / 56.7 | 7.83 / 17.1 → 7.81 / 29.5 | 395 / 895098 → 396 / 894939 | 1858 → 1889 | 1035 / 20 → 960 / 18 |
| 720p | view milk main | 107.3 / 76.1 → 102.8 / 70.8 | 9.32 / 18.5 → 9.73 / 19.7 | 625 / 979015 → 628 / 978981 | 1889 → 1893 | 795 / 18 → 780 / 22 |
| 720p | view milk lane | 125.3 / 93.3 → 122.7 / 97.6 | 7.98 / 12.6 → 8.15 / 10.7 | 479 / 974019 → 479 / 973935 | 1894 → 1898 | 990 / 19 → 1035 / 18 |
| 1080p | view north | 85.9 / 73.6 → 85.9 / 67.3 | 11.64 / 14.5 → 11.65 / 15.9 | 830 / 1144985 → 830 / 1146196 | 2249 → 2294 | 1440 / 18 → 1470 / 18 |
| 1080p | view connector | 96.7 / 69.1 → 97.6 / 70.6 | 10.34 / 16.7 → 10.25 / 16.0 | 601 / 1068179 → 595 / 1052733 | 2249 → 2294 | 1665 / 18 → 1905 / 18 |
| 1080p | view crossing | 83.4 / 66.8 → 86.6 / 69.1 | 11.98 / 20.6 → 11.55 / 15.2 | 678 / 1099462 → 675 / 1098326 | 2264 → 2297 | 1215 / 18 → 1320 / 17 |
| 1080p | view ave | 118.0 / 83.7 → 108.5 / 77.5 | 8.48 / 18.8 → 9.22 / 19.0 | 568 / 935109 → 576 / 938153 | 2160 → 2173 | 1875 / 18 → 1635 / 18 |
| 1080p | view gate | 164.8 / 121.3 → 165.0 / 124.0 | 6.07 / 8.6 → 6.06 / 8.2 | 257 / 847566 → 257 / 847614 | 2187 → 2186 | 2625 / 17 → 2625 / 17 |
| 1080p | view north ave | 139.8 / 39.3 → 146.0 / 91.4 | 7.15 / 87.9 → 6.85 / 18.0 | 386 / 894823 → 388 / 894799 | 2190 → 2186 | 2190 / 19 → 2340 / 18 |
| 1080p | view milk main | 110.9 / 68.2 → 110.8 / 76.3 | 9.02 / 18.1 → 9.03 / 17.3 | 625 / 979015 → 625 / 978931 | 2087 → 2064 | 1530 / 23 → 1470 / 18 |
| 1080p | view milk lane | 126.2 / 99.3 → 126.4 / 99.7 | 7.92 / 10.7 → 7.91 / 10.4 | 479 / 974019 → 479 / 973935 | 2100 → 2077 | 2295 / 18 → 2325 / 18 |
| Low | view north | 140.1 / 93.4 → 143.2 / 91.4 | 7.14 / 14.1 → 6.99 / 15.0 | 383 / 220109 → 383 / 220006 | 1665 → 1692 | 405 / 19 → 420 / 18 |
| Low | view connector | 159.0 / 101.2 → 159.3 / 108.0 | 6.29 / 14.8 → 6.28 / 10.1 | 277 / 186072 → 275 / 185690 | 1665 → 1692 | 465 / 20 → 480 / 20 |
| Low | view crossing | 133.0 / 76.5 → 127.8 / 66.5 | 7.52 / 18.1 → 7.82 / 21.2 | 319 / 208256 → 320 / 208010 | 1665 → 1692 | 480 / 17 → 375 / 18 |
| Low | view ave | 165.0 / 122.0 → 165.0 / 125.2 | 6.06 / 8.6 → 6.06 / 8.3 | 261 / 160541 → 261 / 160463 | 1380 → 1514 | 420 / 18 → 420 / 17 |
| Low | view gate | 165.0 / 124.0 → 165.1 / 123.5 | 6.06 / 8.4 → 6.06 / 8.9 | 107 / 123298 → 107 / 123322 | 1386 → 1518 | 315 / 15 → 315 / 14 |
| Low | view north ave | 165.0 / 121.8 → 165.1 / 120.0 | 6.06 / 8.5 → 6.06 / 9.1 | 177 / 142302 → 173 / 142156 | 1386 → 1518 | 375 / 17 → 360 / 15 |
| Low | view milk main | 165.1 / 123.3 → 164.3 / 106.6 | 6.06 / 8.6 → 6.09 / 13.8 | 253 / 144888 → 250 / 144775 | 1512 → 1608 | 750 / 17 → 510 / 20 |
| Low | view milk lane | 165.0 / 127.7 → 165.1 / 127.7 | 6.06 / 8.4 → 6.06 / 8.1 | 186 / 142456 → 185 / 142374 | 1517 → 1354 | 300 / 17 → 300 / 13 |

Reverse 1080p repeat with 1,800 frames per timed camera

Ready / pod / longest gap (ms) 1080p 5846 / 683 / 561 → 5826 / 569 / 441.

| Profile | View | Mean / 1% low FPS | Mean / worst ms | Draws / triangles | Device MiB | GPU MHz / CPU % |
| --- | --- | --- | --- | --- | --- | --- |
| 1080p | view north | 84.6 / 55.1 → 85.6 / 66.3 | 11.82 / 25.2 → 11.68 / 17.5 | 824 / 1129785 → 822 / 1126242 | 2300 → 2210 | 1350 / 25 → 1470 / 18 |
| 1080p | view crossing | 92.8 / 63.3 → 85.4 / 62.6 | 10.77 / 25.9 → 11.71 / 20.0 | 669 / 1089561 → 669 / 1084967 | 2136 → 2227 | 1320 / 19 → 1155 / 18 |
| 1080p | view ave | 104.8 / 46.3 → 111.1 / 70.2 | 9.55 / 118.9 → 9.00 / 19.1 | 573 / 935787 → 575 / 946165 | 2154 → 2154 | 2130 / 23 → 2130 / 20 |
| 1080p | view north ave | 142.3 / 64.4 → 143.1 / 50.0 | 7.03 / 29.8 → 6.99 / 78.2 | 386 / 894823 → 391 / 902374 | 2188 → 2188 | 2295 / 24 → 2340 / 20 |

Extra control, 2,400 frames per camera on the two most variable views

Ready / pod / longest gap (ms) 1080p 5734 / 680 / 427 → 5909 / 517 / 425.

| Profile | View | Mean / 1% low FPS | Mean / worst ms | Draws / triangles | Device MiB | GPU MHz / CPU % |
| --- | --- | --- | --- | --- | --- | --- |
| 1080p | view crossing | 86.3 / 62.7 → 92.2 / 60.2 | 11.58 / 21.5 → 10.84 / 28.3 | 680 / 1098002 → 673 / 1091370 | 2254 → 2286 | 1335 / 17 → 1380 / 18 |
| 1080p | view north ave | 134.1 / 98.4 → 134.9 / 98.4 | 7.46 / 19.4 → 7.41 / 16.7 | 391 / 908369 → 399 / 908567 | 2044 → 2288 | 2010 / 18 → 2055 / 18 |

The 1,800-frame north Avenue runs had isolated long frames. At 2,400 frames, 1080p, 18 percent host load and 2010 / 2055 MHz, that view measured 134.1 / 98.4 to 134.9 / 98.4 FPS. The NULL crossing moved from 86.3 / 62.7 to 92.2 / 60.2 at 1335 / 1380 MHz and 17 / 18 percent host load. Track the isolated hitches and crossing lows. No ROG Ally or headset measurements. The connector and street are visibly clearer. Revisit the residual dim sides of the north Avenue turn and Milked front and rear on foot. See street-screen.json. 2,612 tests passed and 3 skipped. paveSupported and paveFallback checked floor hits, lighting texture, paint and return, including unavailable paint on Low. On the Alpha 1.641 guest pass a moving actor overlapped the fixed Blackout camera. The prompt remained active. Revisit crowded cabinets on foot.

### Corporate District lighting · 13 Dec 2026

**Corporate District lighting · Deployed.** [PR #832](https://github.com/Smartsec916/the-darknet-district-site/pull/832) · 05560b5aa52a26ff9567751ba58522382896b78f · Pages 2434 and tests 2646 passed. Verified **Alpha 1.646** against the public HUD and hashes. Blocked server writes and verified M001, M002 acceptance, the two scans, both paint atlases, the north connector floor and the Corporate gate in both directions with movement and lighting disposal. Local logs in work/first/release832.log and city-live.log.

- Four approaches fell below the approved alley. The ground passed downward ray tests and had positive Y normals. The raw Babylon output was already dark. With the usual 0.3 sharpening color multiplier disabled in a local experiment, the reference rose from 6/26 to 22/83 median/p90 while the rear lane only reached 9/10. Leave global exposure, sharpening, VR, spaceflight and the approved alley alone.
- Added wall-mounted service fixtures between the conduits. Batched casings and lenses feed one 512 × 512 procedural diffuse multiplier shared by eleven non-emissive street materials. The hardware and light positions come from the same coordinates. Additional plaza spill follows existing lamps and entrances. Vertex colors reduce spill above the podium. Preserve lit windows, deep recesses and the separate Low calibration. No new transfer, animation, per-frame light search or collision objects. The projected light is static and does not cast moving shadows.
- Medium, 720p, central frame away from the HUD. Square 4/8 → 15/36, offices 2/7 → 11/25, alley A 3/7 → 19/33, back alley 3/3 → 15/31. Check the reverse rear view at 10/21 and reverse offices at 10/22 again with future geometry. Preserve contrast at the taxi kerb. Remaining weaknesses include repeated wall slabs, coarse pipework, sparse contacts below crates and planters, taxi detail and the tightly tiled road aggregate.
- Checked 48 matching views across Low, Medium and High with crowds. Walked Function Gate both ways, verified keyboard motion and checked the eleven materials and removal of the single map on return. The gate test in tests/ncz-quarters-browser.cjs now exercises those material and disposal assertions. The old sky cab test is obsolete. The lighting pass leaves the map, NPCs, story, taxi and interaction data unchanged. Inspect those separately on the full visit.
- Local review in work/first/visual-tour.html (116 pairs), corporate.html, corporate-repeat.html and city-gate.log in the district-fidelity checkout. RTX 4050 at 165 Hz, 1,600 measured frames per view. High renders at 2259 × 1271 for the 1080p viewport. GPU clocks monitored, unlocked. Thermal and OS activity can change 1% lows. The first office run hit 34% CPU. Repeated the two plaza views in reverse test order with 2,800 frames per view at a steady 2,625 MHz. No claim of a speedup.

Ready / pod / longest gap (ms) 720p 5537 / 488 / 389 → 5822 / 495 / 382, 1080p 5800 / 789 / 479 → 5880 / 725 / 502, Low 5237 / 812 / 694 → 8807 / 971 / 814.

| Profile | View | Mean / 1% low FPS | Mean / worst ms | Draws / triangles | Device MiB | GPU MHz / CPU % |
| --- | --- | --- | --- | --- | --- | --- |
| 720p | view square | 165.0 / 126.1 → 165.0 / 120.2 | 6.06 / 8.3 → 6.06 / 9.9 | 199 / 165688 → 197 / 169326 | 866 → 830 | 570 / 13 → 570 / 15 |
| 720p | view offices | 165.0 / 122.6 → 165.0 / 121.8 | 6.06 / 8.9 → 6.06 / 9.1 | 252 / 154808 → 253 / 158484 | 866 → 830 | 555 / 16 → 570 / 16 |
| 720p | view corp side | 165.0 / 125.2 → 165.1 / 127.3 | 6.06 / 8.6 → 6.06 / 8.2 | 202 / 123228 → 202 / 126910 | 867 → 830 | 540 / 12 → 555 / 13 |
| 720p | view corp back | 165.0 / 126.8 → 165.1 / 129.3 | 6.06 / 8.7 → 6.06 / 8.1 | 67 / 22794 → 69 / 26922 | 867 → 830 | 555 / 12 → 555 / 12 |
| 1080p | view square | 164.7 / 119.0 → 164.1 / 109.1 | 6.07 / 10.8 → 6.09 / 12.8 | 236 / 208918 → 235 / 212585 | 1251 → 1344 | 2625 / 20 → 2625 / 21 |
| 1080p | view offices | 164.7 / 103.4 → 160.6 / 98.3 | 6.07 / 25.3 → 6.22 / 13.2 | 270 / 197553 → 269 / 198852 | 1266 → 1345 | 2625 / 19 → 2625 / 34 |
| 1080p | view corp side | 165.0 / 116.5 → 165.0 / 123.8 | 6.06 / 9.7 → 6.06 / 9.3 | 241 / 166559 → 241 / 170236 | 1298 → 1345 | 2625 / 19 → 2625 / 15 |
| 1080p | view corp back | 165.0 / 118.8 → 165.0 / 122.0 | 6.06 / 13.8 → 6.06 / 9.5 | 67 / 22794 → 69 / 26922 | 1298 → 1345 | 2130 / 14 → 2130 / 13 |
| Low | view square | 165.0 / 126.9 → 165.0 / 127.9 | 6.06 / 8.5 → 6.06 / 8.3 | 90 / 81450 → 90 / 83294 | 694 → 714 | 615 / 11 → 765 / 12 |
| Low | view offices | 165.0 / 123.3 → 165.0 / 121.5 | 6.06 / 9.8 → 6.06 / 11.2 | 101 / 75756 → 101 / 77592 | 712 → 720 | 975 / 13 → 885 / 16 |
| Low | view corp side | 165.0 / 126.0 → 165.0 / 128.1 | 6.06 / 8.3 → 6.06 / 8.2 | 80 / 38674 → 79 / 40494 | 712 → 720 | 495 / 11 → 555 / 12 |
| Low | view corp back | 165.0 / 127.1 → 165.0 / 122.9 | 6.06 / 8.4 → 6.06 / 9.5 | 27 / 10049 → 28 / 12113 | 714 → 722 | 420 / 11 → 450 / 12 |

#### High repeat

Ready / pod / longest gap (ms) 1080p 5788 / 615 / 438 → 6487 / 539 / 447.

| Profile | View | Mean / 1% low FPS | Mean / worst ms | Draws / triangles | Device MiB | GPU MHz / CPU % |
| --- | --- | --- | --- | --- | --- | --- |
| 1080p | view square | 165.0 / 121.5 → 165.0 / 122.1 | 6.06 / 9.0 → 6.06 / 8.7 | 236 / 208920 → 236 / 212592 | 1300 → 1262 | 2625 / 15 → 2625 / 15 |
| 1080p | view offices | 164.8 / 111.1 → 164.9 / 122.4 | 6.07 / 25.8 → 6.06 / 10.7 | 270 / 192972 → 271 / 197705 | 1315 → 1309 | 2625 / 16 → 2625 / 17 |

### Far South street and Milked approach · 13 Dec 2026

**Audited on Alpha 1.641 and 1.646.** No new Milked interior work. Compared eleven matching public cameras via both real vestibules, with writes blocked. Eva appeared at the desk in the public game. The local unsealed checkout lacks her pack. Keep the licensed model private. The corridor and reception read clearly. Review the office, residents and side content during their gameplay visits. The rear street still needs a localized light pass.

- See work/first/south-guest.log, south-live.log, south-settled.log and south.md. The earlier public build served the old invisible pavement. The new build returned the pavement, with a flat gray interval on the first cold exit. Rerunning until all textures were ready and checking 12 seconds later confirmed the final darker surface. Inspect the load order and fallback of concrete-old-color.jpg and its normal map. The final scene reported no pending items. Avoid waiting on every unrelated stream to open the doors.
- Medium public rear lamp at (94.75,−193), yaw 0 and pitch −.12, measured 0/7 → 8/11 median/p90. Looking west at (90.5,−191.8) measured 1/5 → 3/11, east at (75,−191.8) 0/5 → 5/12. The crossed-eye reference is 6/26. The doorway and wall edges need light even with the floor visible. Look at milked-build.js exterior fixtures and the Far South receivers in neochinatown.js, without changing staff access, dialogue or lighting indoors.
- Rerun the north connector and street return too. On the Alpha 1.646 guest path, /void-runner/assets/models/ncz/nightclub.vrpak and /character-grain returned 404. The built NULL loaded. These are separate from the lighting work. Verify the generated cloth request and private manifest independently. Desktop RTX 4050 only. No independent player or headset validation.

## Per-stop procedure

1. Refresh the index and compare active content, routes and applicable side quests to the checked-in definitions. Trace each objective through dialogue, camera, action, effect and reward. Cross-check adjacent exploration, hidden doors, dates, service schedules, companions and each encounter cast. Use disposable local saves and local triggers for rare scenarios. Preserve probabilities and cooldowns.
2. Record current quality and camera, inspect architecture including ceilings and distant floors, damage, utilities, advertisements, surfaces and light falloff. Audit devices and purchased, held and collected props. Log new IDs encountered only at runtime. Inspect every actor in context including skin, hair, eyes, wardrobe, implants, lip sync, hands, feet, seat contact, gestures and transitions. Preserve recognizable assets and identities.
3. Record generated assets, source, remaining defects, matched views, performance, transition cost, tests, branch, release SHA and live check. Change status by ID above the marker. Use Not reviewed, Audited, In development, Testing, Deployed or Further refinement needed. Record a deferral explicitly. Do not promote unplayed candidates on the strength of an index entry.

<!-- GENERATED REVIEW INDEX -->

## Review index

Regenerate with `node tools/fidelity/index.cjs`. Add decisions, exceptions and individual status changes **above** the marker, keyed by ID. Each unlisted status defaults to **Not reviewed** with quality unknown, no benchmark, no test or release. These are source records. Editor choices, dormant content and registry entries still need reachability checks against current published content.

### Main and cargo trees in play order (14)

| Mission | Place and interior keys | Cast and speakers | Checkpoints in sequence |
| --- | --- | --- | --- |
| m001-awakening · Awakening | district | admin | exit-pod → message → speak → introduction |
| m002-eyes-on-the-street · Eyes on the Street | null | admin, juno-vex | enter-null → photograph → send-photo → return |
| m003-corporate-connections · Corporate Connections | milked | admin, milked-eva, You, milked-fish, v1-translator | travel-milked → speak-eva → meet-fish → await-fish |
| m004-a-promising-investment · A Promising Investment | under-tea-room | milked-fish, iris, tea-associate-1, tea-associate-2 | receive-call → travel → locate → blend-in → overhear → report |
| m005-behind-closed-doors · Behind Closed Doors | avenue, reyes | iris, admin | receive-call → locate-building → find-105 → hack-door → search → computer → copy → leave → send |
| m006-hostile-takeover · Hostile Takeover | avenue, veyra | iris, admin | enter → reach-floor → avoid-guard → manager-pc → download → documents → leave → admin-call → iris-call → admin-next |
| m007-the-house-always-wins · The House Always Wins | under-fight-pit | iris, juno-vex, blackrock-associate, associate-street, blackrock-entrance | receive-call → enter-arena → find-juno → observe → photograph → follow → see-entrance → photo-entrance → send-location |
| m008-private-network · Private Network | far-south, contractor | iris, blackrock-entrance | locate → hack-panel → enter → terminals → junction → destination → records → leave |
| m009-ghost-in-the-network · Ghost in the Network | corporate, facility | iris, facility-door | travel → locate → access → patrols → server-room → core → advanced-hack → find-br04 → remote-access → exit |
| m010-the-price-of-admission · The Price of Admission | district | iris, admin | notice → open-feed → observe → record → save → admin-call → return |
| m011-leverage · Leverage | district-meeting | admin, iris | meet → deliver → await-sale → admin-call → return → reward → kestrel → instructions |
| m012-first-cargo-delivery · First Cargo Delivery | port, landing-pad, meridian | iris, rook | notice → loadout → port → find-kestrel → board → cockpit-display → cockpit-controls → cockpit-weapons → cockpit-nav → set-course → jump → dock → meet-rook → deliver |
| m013-west-quay-delivery · West Quay Delivery | meridian | rook, warehouse-receiver | load → handoff |
| m014-two-deliveries · Two Sides of Faith | low-quay, quay-north-outbound, high-quay-warehouse | warehouse-receiver, nia, greenhouse-receiver, high-quay-receiver | nia → collect → loam → electronics |

### Chance Encounter seeds (6)

| Seed | Area or trigger | Cast or prop | Seed enabled |
| --- | --- | --- | --- |
| cherry-byte · Cherry Byte | oldtown | cherry-byte | true |
| no-strings · No Strings | oldtown | riva-lux | true |
| dropped-cardkey · Pleasure Breach | oldtown | dropped-cardkey | false |
| street-meat · Street Meat | oldtown | sterling, dash | true |
| street-tacos · Street Tacos | oldtown | sugar, spice | true |
| tea-duo · Nomi and Se7en · Behind the Tea Room | Nomi and Se7en · Behind the Tea Room | nomi, se7en | true |

### Other mission registries including archived and repeatable content (30)

| Registry key | Title | Start / end / destination | Giver |
| --- | --- | --- | --- |
| registry:ground-training | GROUND TRAINING | vesper | Mara |
| registry:flight-training | FLIGHT TRAINING | vesper | Mara |
| registry:meet-rook | CARGO DELIVERY / MEET ROOK | vesper, meridian | Mara |
| registry:first-station | FIRST STATION / OUTFITTING |  | Rook |
| registry:combat-qualification | COMBAT QUALIFICATION |  | Rook |
| registry:legal-run | AN HONEST LIVING | kepler | Rook |
| registry:return | BACK TO THE DEAD CHANNEL | meridian | Rook |
| registry:illegal-run | NO QUESTIONS ASKED | rusthaven | Rook |
| registry:meet-admin | MEET ADMIN | meridian, earth | Rook |
| registry:admin-sealed-cargo-01 | DON’T ASK QUESTIONS | earth, meridian | The Darknet District |
| registry:communion-delivery | COMMUNION DELIVERY | earth, vigil | The Darknet District |
| registry:order-delivery | NATURAL ORDER DELIVERY | earth, holdfast | The Darknet District |
| registry:communion-supply | COMMUNION SUPPLY CONTRACT | earth, vigil | Iris |
| registry:order-supply | NATURAL ORDER SUPPLY CONTRACT | earth, holdfast | Iris |
| registry:communion-origin-mission-01 | DELIVERY TO THE NEXUS | vigil, nexus | Dr. Elara Voss |
| registry:natural-order-origin-mission-01 | DELIVERY TO THE NATURAL ORDER HOMEWORLD | holdfast, order-homeworld | Marcus Vale |
| registry:communion-restoration-01 | HELPING HANDS | nexus | Dr. Adrian Kess |
| registry:natural-order-agriculture-01 | KEEPING THINGS RUNNING | order-homeworld | Daniel Mercer |
| campaign:belt-1 | Dead reckoning | kepler |  |
| campaign:belt-2 | Shattered lane | foundry |  |
| campaign:belt-3 | Last light | meridian |  |
| campaign:belt-4 | The iron mouth | foundry |  |
| campaign:lockdown-1 | Unlisted passengers | rusthaven |  |
| campaign:lockdown-2 | Cut the power | kepler |  |
| campaign:lockdown-3 | Evidence locker | meridian |  |
| campaign:lockdown-4 | Hostile takeover | rusthaven |  |
| campaign:gate-1 | Event horizon | rusthaven |  |
| campaign:gate-2 | Voices in the static | kepler |  |
| campaign:gate-3 | The other side | foundry |  |
| campaign:gate-4 | Void sentinel | meridian |  |

### Rook freight pool (9)

| Destination | System | Hub | Surface |
| --- | --- | --- | --- |
| kepler | erebus | meridian | false |
| rusthaven | erebus | meridian | false |
| foundry | erebus | meridian | false |
| sol-belt | sol | sol-belt | false |
| earth | sol | sol-belt | true |
| mars | sol | sol-belt | true |
| vigil | communion | vigil | false |
| holdfast | natural-order | holdfast | false |
| low-quay | stale | low-quay | true |

### Quay freight templates (6)

| Route | Stops | Cargo | Contact |
| --- | --- | --- | --- |
| lowHigh | low → high | Bonded freight | Syn-7 |
| highLow | high → low | Return freight | Syn-7 |
| lowFarm | low → farm | Living loam canisters | Venn |
| highFarm | high → farm | Irrigation pump parts | Syn-7 |
| farmLow | farm → low | Fresh produce | Venn |
| farmHigh | farm → high | Fresh produce | Venn |

### Place graph by parent, 356 nodes (70)

| Parent or root level | Places and explicit mission links |
| --- | --- |
| system | tessaly · Tessaly System / stale-system · Stale System / erebus-system · Erebus System |
| tessaly | ncz-planet · Servo |
| ncz-planet | neochinatown · NeoChinatown |
| neochinatown | port · The Port (M12) / oldtown · Old Town / avenue · The Avenue (M5, M6) / far-south · Far South (M8) / outskirts · The Outskirts / corporate · The Corporate District (M9) / temple · Zen Zephyr’s Temple / gates · Gates and checkpoints / vr · VR / industrial · NeoChinatown Freight District / industrial-rail · High-Speed Rail Station / underground · The Underground |
| port | landing-pad · Landing pad (M12) / port-passage · The passage by the landing pad |
| landing-pad | landing-terminal · Landing terminal |
| port-passage | stop-port · Taxi stop · The Port |
| oldtown | main-north · Main Street — north end / main-null · Main Street — outside NULL / main-middle · Main Street — middle / main-south · Main Street — south end / access-road · Access road / customs-approach · Passage to Port Customs / district-alley · The District alley / district · The Darknet District (M1, M10) / null · NULL (M2) / oldtown-null-alley · Old Town back alley behind NULL / oldtown-null-bay · Old Town loading bay west of NULL / oldtown-null-yard · Old Town yard south-west of NULL / oldtown-north-alley · Old Town back alley to the District alley / oldtown-north-yard · Old Town yard by the District alley / oldtown-terrace-lane · Old Town lane off the District alley / oldtown-terrace-alley · Old Town back alley north of the terrace / oldtown-terrace-east-lane · Old Town lane east of the terrace / oldtown-terrace-south-alley · Old Town back alley south of the terrace / oldtown-terrace-yard · Old Town yard north of the terrace / oldtown-terrace-bay · Old Town loading bay north of the terrace |
| main-null | stop-alley-mouth · Taxi stop · NULL / the alley / shop-24 · TEA HOUSE shopfront / shop-31 · NOODLES shopfront / shop-32 · NIGHT MARKET shopfront / shop-33 · DRAGON NOODLES shopfront |
| main-middle | stop-main · Taxi stop · Main Street / shop-22 · ELECTRONICS shopfront / shop-23 · PHARMACY 24H shopfront / shop-29 · BIO-CLINIC shopfront / shop-30 · CHAI · 茶 shopfront |
| main-south | main-road-corner · Main Street / access road corner / shop-21 · DRAGON NOODLES shopfront / shop-28 · LAUNDRY shopfront |
| district-alley | alley-district-door · Outside the District door |
| district | district-vestibule · The District security vestibule / district-hall · The District hallway / district-pods · Sleeping Pod room / district-vr · VR play area / district-vending · Vending alcove / district-arcade · The Arcade / district-store · The Store (Admin and Iris) / district-bar · The Bar / district-meeting · The meeting room (M11) / district-terrace · Smoking terrace |
| null | null-entrance · NULL entrance / null-floor · Main floor / null-bar · Bar / null-dj · DJ booth / null-vip · VIP corner |
| avenue | avenue-west · The Avenue — west end / avenue-north-gate · The Avenue — at the North Gate / avenue-middle · The Avenue — middle / avenue-east · The Avenue — east end / avenue-north-alley · Avenue north back alley / avenue-north-yard · Avenue north yard / avenue-north-bay · Avenue north loading bay / avenue-southwest-alley · Avenue south-west back alley / avenue-southwest-bay · Avenue south-west loading bay / avenue-southwest-yard · Avenue south-west yard / avenue-southeast-alley · Avenue south-east back alley / avenue-southeast-bay · Avenue south-east loading bay / avenue-southeast-yard · Avenue south-east yard |
| avenue-west | stop-function-gate · Taxi stop · Function Gate / stop-avenue · Taxi stop · The Avenue / shop-01 · DRAGON NOODLES shopfront / shop-02 · ELECTRONICS shopfront / shop-03 · PHARMACY 24H shopfront / shop-11 · DRAGON NOODLES shopfront / shop-12 · ELECTRONICS shopfront / shop-13 · PHARMACY 24H shopfront |
| avenue-east | stop-east-gate · Taxi stop · East Gate / shop-09 · BIO-CLINIC shopfront / shop-10 · CHAI · 茶 shopfront / shop-19 · BIO-CLINIC shopfront / shop-20 · CHAI · 茶 shopfront |
| far-south | fs-north · Far South Main Street — north end / fs-middle · Far South Main Street — middle / milked-corner · Milked corner / fs-south · Far South Main Street — south end / milked-lane · Milked side street / milked-alley · Milked service alley / far-south-east-alley · Far South east back alley (north) / far-south-east-alley-south · Far South east back alley (south) / far-south-east-lane · Far South east lane to Milked’s side street / far-south-east-yard · Far South east yard / far-south-east-yard-south · Far South east yard (south) / far-south-east-bay · Far South east loading bay / far-south-west-alley · Far South west back alley / far-south-west-bay · Far South west loading bay / far-south-west-yard · Far South west yard / milked · Milked (M3) |
| milked-corner | stop-milked · Taxi stop · Milked corner / shop-38 · REPAIR · 修理 shopfront / shop-46 · PHARMACY 24H shopfront / shop-47 · TEA HOUSE shopfront |
| industrial | industrial-yard · Freight apron |
| industrial-rail | industrial-concourse · Rail concourse |
| underground | under-checkpoint-avenue · Tunnel checkpoint under the Avenue / under-avenue-passage · Passage from the Avenue stairs / under-trunk-north · North trunk tunnel / under-alcove-1 · Alcove by the vending machine / under-food-stall · Underground food stall / under-alcove-2 · Alcove with the wall shrine / under-mahjong · Mahjong parlour / under-checkpoint-oldtown · Tunnel checkpoint under Old Town / under-oldtown-passage · Passage from the Old Town stairs / under-trunk-south · South trunk tunnel / under-alcove-3 · Alcove with the old TV / under-tea-room · Underground tea room (M4) / under-sleeping-room · Sleeping room behind the tea room / under-alcove-4 · Alcove by the drinks cooler / under-fight-pit-passage · Passage to the fight pit / under-fight-pit · Fight pit (M7) / under-alcove-5 · Alcove by the valve wheel / under-alcove-6 · Alcove with the lantern / under-checkpoint-farsouth · Tunnel checkpoint under Far South / under-farsouth-passage · Passage from the Far South stairs |
| milked | milked-vestibule · Security vestibule / milked-reception · Reception / milked-hallway · Studio hallway / milked-studio-1 · Studio 1 / milked-studio-2 · Studio 2 / milked-studio-3 · Studio 3 / milked-studio-4 · Studio 4 / milked-office · Fish's office / milked-staff-corridor · Staff corridor / milked-rear-lobby · Rear lobby / milked-rear-corridor · Rear corridor / milked-dressing-a · Dressing room A / milked-dressing-b · Dressing room B / milked-restroom-1 · Staff restroom 1 / milked-restroom-2 · Staff restroom 2 |
| outskirts | outskirts-north · Container yard — north / outskirts-south · Container yard — south / outskirts-west-lane · West lane / outskirts-east-lane · East lane |
| outskirts-north | kai-home · Kai Kryptos’ home |
| gates | gate-customs · Port Customs (A1) / gate-north · North Gate (A2) / gate-function · Function Gate (A3) / gate-east · East Gate (A4) / gate-south · South Gate (A5) / gate-far-south · Far South Gate (A6) / gate-freight-entry · Freight access (F1) / gate-freight-rail · Rail security (R1) |
| corporate | corp-boulevard · Main Boulevard / corp-north-plaza · North Plaza / corp-south-plaza · South Plaza / corp-cross-west · West Cross Street / corp-cross-checkpoint · Checkpoint Street / corp-cross-east · East Cross Street / corp-north-road · North Service Road / corp-alley-a · Narrow Alley A / corp-alley-b · Narrow Alley B / corp-alley-c · Narrow Alley C / corp-south-street · South Street / corp-back-alley · Back Alley |
| corp-south-plaza | corp-taxi · Taxi pad / corp-function-gate · Function Gate (walk to NeoChinatown) |
| corp-cross-checkpoint | corp-checkpoint · Security checkpoint |
| corp-north-plaza | corp-hq-entrance · Headquarters entrance |
| temple | temple-grounds · Temple grounds / temple-terrace · Arrival terrace / temple-path · Approach / temple-courtyard · Courtyard / temple-overlook · Overlook / temple-chamber · Main chamber |
| temple-terrace | temple-taxi · Taxi stop |
| temple-path | temple-gate · Courtyard gate |
| temple-chamber | temple-dais · Zen Zephyr’s dais / temple-altar-1 · Data altar 1 / temple-altar-2 · Data altar 2 / temple-altar-3 · Data altar 3 / temple-altar-4 · Data altar 4 |
| stale-system | low-quay · Low Quay (M14) / high-quay · High Quay |
| low-quay | quay-freight-apron · West Quay Freight Parking / quay-west-causeway · West Causeway Junction / quay-receiving-hub · West Quay Receiving Hub / quay-west-outbound · Westbound Freight Causeway / quay-north-outbound · Route 01 / Greenhouse (M14) / quay-west-solar-highlands · Solar Highlands / quay-west-outer-sea · Outer Sea Causeway / quay-return-west · Low Quay Return Causeway / West Span / quay-return-east · Low Quay Return Causeway / East Span / quay-greenhouse-rail · Greenhouse Rail Station / quay-solar-rail · Solar Panel Rail Station / quay-map-port-underpass · Low Quay Space Port Track Underpass / quay-map-city-underpass · Low Quay Track Underpass / quay-map-port-platform · Low Quay Space Port Platform / quay-map-city-platform · Low Quay City Platform / quay-map-city-greenhouse · Greenhouse Boarding Ramp / low-quay-plug-and-play · Plug & Play / low-quay-nightclub-west · Hardwired / low-quay-store-west · Unidentified Store / low-quay-store-east · Unidentified Store |
| high-quay | high-quay-warehouse · High Quay Freight Terminal (M14) / high-quay-city · High Quay City Streets / high-quay-rail-security · High Quay Rail Customs / high-quay-station · High Quay Central Station |
| high-quay-city | quay-map-apt-high-quay-201 · Meridian House / quay-map-apt-high-quay-202 · Argent Court / quay-map-apt-high-quay-203 · Crown Terrace / quay-map-high-quay-city-outbound-freight · ENTER FREIGHT CUSTOMS / quay-map-high-quay-city-outbound-rail · ENTER STATION SECURITY / quay-map-high-quay-city-hq-steam-ledger · ORDER AT STEAM LEDGER / quay-map-high-quay-city-hq-orchard-grill · ORDER AT ORCHARD GRILL / quay-map-high-quay-city-hq-night-optics · SHOP AT NIGHT OPTICS / quay-map-high-quay-city-hq-shift-supply · SHOP AT SHIFT SUPPLY / quay-map-high-quay-city-mara-argent · TALK TO MARA ARGENT / quay-map-high-quay-city-oren-slate · TALK TO OREN SLATE / quay-map-high-quay-city-iona-vale · TALK TO IONA VALE / quay-map-high-quay-city-vera-kade · TALK TO VERA KADE / quay-map-high-quay-city-tomas-reed · TALK TO TOMAS REED / quay-map-high-quay-city-selene-moss · TALK TO SELENE MOSS / quay-map-high-quay-city-astrid-wren · TALK TO ASTRID WREN / quay-map-high-quay-city-lucan-grey · TALK TO LUCAN GREY / quay-map-central-avenue · Central Avenue / quay-map-freight-exchange · Freight Exchange / quay-map-civic-square · Civic Square |
| quay-freight-apron | quay-map-quay-freight-apron-yard-exit · RETURN TO WEST WAREHOUSES / quay-map-quay-freight-apron-hub-entry · ENTER RECEIVING HUB / quay-map-quay-freight-apron-vehicle-inspection · PASS VEHICLE INSPECTION / quay-map-quay-freight-apron-low-return-customs · HIGH QUAY / FREIGHT CAUSEWAY / quay-map-quay-freight-apron-manifest-low · FREIGHT DISPATCH & RECEIVING |
| quay-west-causeway | quay-map-quay-west-causeway-vehicle-inspection · PASS VEHICLE INSPECTION / quay-map-quay-west-causeway-inspection-straight · PASS VEHICLE INSPECTION / quay-map-quay-west-causeway-inspection-north · PASS VEHICLE INSPECTION |
| quay-receiving-hub | quay-map-quay-receiving-hub-hub-exit · EXIT TO RECEIVING APRON |
| quay-west-outbound | quay-map-quay-west-outbound-inspection-straight · PASS VEHICLE INSPECTION / quay-map-quay-west-outbound-west-inspection-2000 · PASS VEHICLE INSPECTION |
| quay-north-outbound | quay-map-quay-north-outbound-inspection-north · PASS VEHICLE INSPECTION / quay-map-quay-north-outbound-manifest-farm · GREENHOUSE PRODUCE LOADING / quay-map-quay-north-outbound-greenhouse-receiver · SPEAK WITH VENN / quay-map-quay-north-outbound-quay-greenhouse-rail-entrance · ENTER HIGH-SPEED RAIL / quay-map-glasshouse-0 · Greenhouse 1 / lettuce / quay-map-glasshouse-1 · Greenhouse 2 / tomato / quay-map-glasshouse-2 · Greenhouse 3 / pepper / quay-map-glasshouse-3 · Greenhouse 4 / tomato / quay-map-glasshouse-4 · Greenhouse 5 / lettuce |
| quay-west-solar-highlands | quay-map-quay-west-solar-highlands-west-inspection-2000 · PASS VEHICLE INSPECTION / quay-map-quay-west-solar-highlands-west-inspection-5440 · PASS VEHICLE INSPECTION / quay-map-quay-west-solar-highlands-quay-solar-rail-entrance · ENTER HIGH-SPEED RAIL / quay-map-solar-field · Solar Panel Area / quay-map-truck-parking · Diagonal Truck Parking / quay-map-trailhead · Solar Forest Trail / quay-map-fishing-bank · Lake Fishing Rack / quay-map-forest-beach · Forest Beach |
| quay-west-outer-sea | quay-map-quay-west-outer-sea-west-inspection-5440 · PASS VEHICLE INSPECTION / quay-map-quay-west-outer-sea-west-inspection-7360 · PASS VEHICLE INSPECTION |
| quay-return-west | quay-map-quay-return-west-high-return-customs · HIGH QUAY / FREIGHT CAUSEWAY / quay-map-quay-return-west-return-span-inspection · LOW QUAY / RETURN CAUSEWAY |
| quay-return-east | quay-map-quay-return-east-return-span-inspection · HIGH QUAY / FREIGHT CAUSEWAY / quay-map-quay-return-east-low-return-customs · LOW QUAY / RETURN CAUSEWAY |
| high-quay-warehouse | quay-map-high-quay-warehouse-west-inspection-7360 · PASS VEHICLE INSPECTION / quay-map-high-quay-warehouse-high-return-customs · LOW QUAY / RETURN CAUSEWAY / quay-map-high-quay-warehouse-high-quay-freight-city-gate · PASS PEDESTRIAN SECURITY TO HIGH QUAY / quay-map-high-quay-warehouse-manifest-high · FREIGHT DISPATCH & RECEIVING / quay-map-high-quay-warehouse-high-quay-receiver · CHECK IN WITH SYN-7 / quay-map-high-quay-warehouse-vanta-rose-dispatch · SPEAK TO VANTA ROSE · FREIGHT DISPATCH / quay-map-return-truck-pickup · Low Quay Return Truck Pickup |
| high-quay-rail-security | quay-map-high-quay-rail-security-arrivals-platform · CLEAR INSPECTION TO HIGH QUAY STATION / quay-map-high-quay-rail-security-depart-for-solar · BOARD TO SOLAR PANEL AREA |
| high-quay-station | quay-map-high-quay-station-high-quay-station-gate · PASS PEDESTRIAN SECURITY TO HIGH QUAY / quay-map-high-quay-station-high-quay-platform-inspection · ENTER RAIL SECURITY FOR SOLAR PANEL AREA / quay-map-central-underpass · High Quay Central Track Underpass |
| quay-greenhouse-rail | quay-map-quay-greenhouse-rail-quay-greenhouse-rail-exit · EXIT TO GREENHOUSE / quay-map-quay-greenhouse-rail-rail-2-1 · BOARD TO LOW QUAY / quay-map-quay-greenhouse-rail-rail-2-3 · BOARD TO SOLAR PANEL AREA / quay-map-greenhouse-underpass · Greenhouse Track Underpass |
| quay-solar-rail | quay-map-quay-solar-rail-quay-solar-rail-exit · EXIT TO SOLAR PANEL AREA / quay-map-quay-solar-rail-rail-3-2 · BOARD TO GREENHOUSE / quay-map-quay-solar-rail-rail-3-4 · BOARD TO HIGH QUAY / quay-map-solar-underpass · Solar Panel Area Track Underpass |
| low-quay-plug-and-play | low-quay-plug-and-play-floor · Dining floor / low-quay-plug-and-play-stage · Stage / low-quay-plug-and-play-alcove · Alcove lounge / low-quay-plug-and-play-kitchen · Kitchen / low-quay-plug-and-play-backstage · Backstage |
| low-quay-nightclub-west | low-quay-nightclub-west-floor · Dining floor / low-quay-nightclub-west-stage · Stage / low-quay-nightclub-west-alcove · Alcove lounge / low-quay-nightclub-west-kitchen · Kitchen / low-quay-nightclub-west-backstage · Backstage |
| vr | vr-suite · Play in a Bedroom / vr-tropical · Tropical Escape / vr-forest · Relax in a Forest / vr-combat · Combat Simulator |
| erebus-system | vesper-planet · Vesper |
| vesper-planet | vesper-yard · Ward Repair yard / vesper-road · The Vesper road |
| vesper-yard | vesper-workshop · Ward Repair workshop / vesper-yard-ground · The yard |
| vesper-road | vesper-road-flats · The road across the flats / vesper-pass · The pass / vesper-road-plateau · Beyond the pass / vesper-road-valley · The long valley / vesper-road-far · The far road |
| vesper-road-valley | vesper-village · Cinderwash Crossing / vesper-mine · The mine |
| vesper-village | vesper-bar · The bar / vesper-store · The store |
| vesper-mine | vesper-mine-adit · The adit / vesper-mine-bottom · The bottom level |
| vesper-facility | vesper-guard-shack · The guard shack / vesper-warehouse · The warehouse / vesper-housing · The housing unit |
| vesper-road-far | vesper-facility · The facility |
| avenue-north-gate | shop-04 · TEA HOUSE shopfront / shop-05 · TACOS · 24H shopfront / shop-06 · RAMEN · BAR shopfront |
| avenue-middle | shop-07 · REPAIR · 修理 shopfront / shop-08 · LAUNDRY shopfront / shop-14 · TEA HOUSE shopfront / shop-15 · TACOS · 24H shopfront / shop-16 · RAMEN · BAR shopfront / shop-17 · REPAIR · 修理 shopfront / shop-18 · LAUNDRY shopfront |
| main-north | shop-25 · TACOS · 24H shopfront / shop-26 · RAMEN · BAR shopfront / shop-27 · REPAIR · 修理 shopfront / shop-34 · ELECTRONICS shopfront / shop-35 · PHARMACY 24H shopfront |
| fs-south | shop-36 · TACOS · 24H shopfront / shop-37 · RAMEN · BAR shopfront / shop-44 · DRAGON NOODLES shopfront / shop-45 · ELECTRONICS shopfront |
| fs-middle | shop-39 · LAUNDRY shopfront / shop-40 · BIO-CLINIC shopfront / shop-48 · TACOS · 24H shopfront |
| fs-north | shop-41 · CHAI · 茶 shopfront / shop-42 · NOODLES shopfront / shop-43 · NIGHT MARKET shopfront / shop-49 · RAMEN · BAR shopfront / shop-50 · REPAIR · 修理 shopfront |

### Character, resident, companion and speaker keys (94)

| ID | Name | Source or place | Explicit mission links |
| --- | --- | --- | --- |
| admin | Admin | The Darknet District store, district, character registry | M1, M2, M3, M5, M6, M10, M11 |
| iris | Iris | The Darknet District store, district, character registry | M4, M5, M6, M7, M8, M9, M10, M11, M12 |
| nyx-district | Nyx | The bar and oxygen lounge, district |  |
| rin-takeda | Rin Takeda | The bar and oxygen lounge, district |  |
| jonah-pike | Jonah Pike | The bar and oxygen lounge, district |  |
| sable-quon | Sable Quon | VR play area, district |  |
| cade-moreno | Cade Moreno | VR play area, booth one, district |  |
| lumi-ashby | Lumi Ashby | VR play area, booth two, district |  |
| kei-navarro | Kei Navarro | The hallway, district |  |
| mags-oduya | Mags Oduya | The hallway, district |  |
| tavi-rourke | Tavi Rourke | The hallway, district |  |
| bishop-hale | Bishop Hale | The hallway, district |  |
| dax | Dax | Comes and goes, district |  |
| dj-vanta | DJ Vanta | NULL nightclub, NeoChinatown, district |  |
| milked-fish | Fish | Milked, Far South, district, character registry | M3, M4 |
| attendant | Arcade attendant | district, character registry |  |
| tea-associate-1 | Associate 1 | district | M4 |
| tea-associate-2 | Associate 2 | district | M4 |
| astrid-wren | Astrid Wren | district |  |
| vr-ava | Ava | district, character registry |  |
| blackrock-associate | Blackrock associate | district | M7 |
| robed-1 | Blackrock Member 1 | district |  |
| robed-2 | Blackrock Member 2 | district |  |
| robed-3 | Blackrock Member 3 | district |  |
| robed-4 | Blackrock Member 4 | district |  |
| robed-5 | Blackrock Member 5 | district |  |
| robed-6 | Blackrock Member 6 | district |  |
| blackrock-entrance | Commercial back entrance | district | M7, M8 |
| vr-base-m | Dex | district, character registry |  |
| bartender | District bartender | district, character registry |  |
| milked-eva | Eva | district, character registry | M3 |
| vr-eva | Eva | district, character registry |  |
| halden-reyes | Halden Reyes | district |  |
| iona-vale | Iona Vale | district, highQuayHomes |  |
| juno-vex | Juno Vex | district | M2, M7 |
| vr-kai | Kai | district, character registry |  |
| landing-terminal | Landing terminal | district |  |
| lucan-grey | Lucan Grey | district |  |
| mara-argent | Mara Argent | district, highQuayHomes |  |
| vr-nadia | Nadia | district, character registry |  |
| oren-slate | Oren Slate | district, highQuayHomes |  |
| selene-moss | Selene Moss | district |  |
| vr-seren | Seren | district, character registry |  |
| street-cat | Street cat | district |  |
| tea-host | Tea Room Host | district |  |
| tomas-reed | Tomas Reed | district |  |
| vr-una | Una | district, character registry |  |
| v1-translator | V1 translation | district | M3 |
| vera-kade | Vera Kade | district |  |
| vr-base-f | Yuki | district, character registry |  |
| vr-zane | Zane | district, character registry |  |
| zen-zephyr | Zen Zephyr | district |  |
| mercer | Daniel Mercer | earlier, character registry |  |
| kess | Dr. Adrian Kess | earlier, character registry |  |
| elara | Dr. Elara Voss | earlier, character registry |  |
| sol | Dr. Sol | earlier, character registry |  |
| elias | Elias Ward | earlier, character registry |  |
| iona | Iona Vale | earlier, character registry |  |
| warehouse-receiver | Ivo Rusk | earlier | M13, M14 |
| mara | Mara | earlier, character registry |  |
| marcus | Marcus Vale | earlier, character registry |  |
| nia | Nia | earlier | M14 |
| nyx | Nyx | earlier, character registry |  |
| rook | Rook | earlier, character registry | M12, M13 |
| sable-volt | Sable Volt | earlier, character registry, residents |  |
| high-quay-receiver | Syn-7 | earlier | M14 |
| greenhouse-receiver | Venn | earlier | M14 |
| commercial-announcer | commercial-announcer | character registry |  |
| communion-spokesperson | communion-spokesperson | character registry |  |
| natural-order-spokesperson | natural-order-spokesperson | character registry |  |
| news-anchor | news-anchor | character registry |  |
| police-recruiter | police-recruiter | character registry |  |
| warflying-host | warflying-host | character registry |  |
| ad-reader-bright | ad-reader-bright | character registry |  |
| ad-reader-deep | ad-reader-deep | character registry |  |
| ad-reader-hype | ad-reader-hype | character registry |  |
| ad-reader-poised | ad-reader-poised | character registry |  |
| ad-reader-polished | ad-reader-polished | character registry |  |
| ad-reader-warm | ad-reader-warm | character registry |  |
| government-announcer | government-announcer | character registry |  |
| kai | Kai | character registry, VR catalogue |  |
| zane | Zane | character registry, VR catalogue |  |
| nadia | Nadia | character registry, VR catalogue |  |
| ava | Ava | character registry, VR catalogue |  |
| eva | Eva | character registry, VR catalogue |  |
| una | Una | character registry, VR catalogue |  |
| base-f | Yuki | character registry, VR catalogue |  |
| luna | Luna | character registry, VR catalogue |  |
| base-m | Dex | character registry, VR catalogue |  |
| pixel | Pixel | districtPair |  |
| neon | Neon | districtPair |  |
| You | You | check speaker role | M3 |
| associate-street | associate-street | check speaker role | M7 |
| facility-door | facility-door | check speaker role | M9 |

### District and Old Town static interactions (36)

| Area | ID | Prompt | Action | Vendor | World XYZ |
| --- | --- | --- | --- | --- | --- |
| district | admin | SPEAK WITH ADMIN | admin |  | 118.9, 1.7, -88.1 |
| district | district-iris | SPEAK WITH IRIS | district-iris |  | 114.4, 1.7, -88.1 |
| district | admin-ordnance | ADMIN’S COUNTER · SHIP ORDNANCE | admin-ordnance |  | 116.7, 1.7, -88.1 |
| district | district-shop | BROWSE THE SHOP | district-shop |  | 112.1, 1.7, -92.4 |
| district | kiosk-entrance | SHOP · ENTRANCE KIOSK | catalog-vendor | kiosk-entrance | 122.7, 1.2, -86.48 |
| district | kiosk-far-1 | SHOP · SUPPLY KIOSK | catalog-vendor | kiosk-far-1 | 114.5, 1.2, -86.48 |
| district | kiosk-far-2 | SHOP · EQUIPMENT KIOSK | catalog-vendor | kiosk-far-2 | 111.5, 1.2, -86.48 |
| district | vend-drinks | SHOP · DRINKS | catalog-vendor | vend-drinks | 132.6, 1.35, -89.5 |
| district | vend-dispensary | SHOP · DISPENSARY | catalog-vendor | vend-dispensary | 132.6, 1.35, -91.4 |
| district | vend-neurohackers | SHOP · NEUROHACKERS | catalog-vendor | vend-neurohackers | 132.6, 1.35, -93.3 |
| district | district-shop-here | SHOP HERE | district-shop-here |  | 120.7, 1.7, -92.4 |
| district | district-bar | TALK TO THE BARTENDER | district-bar |  | 116.9, 1.7, -79.1 |
| district | district-vr | ACCESS VR EXPERIENCES | district-vr |  | 133.1, 1.7, -77.9 |
| district | district-vending | VENDING MACHINES | district-vending |  | 131.9, 1.7, -91.4 |
| district | district-pod | ENTER SLEEPING POD 01 | district-pod |  | 132.1, 1.7, -116.2 |
| district | district-pod-02 | ENTER SLEEPING POD 02 | district-pod |  | 129.5, 1.7, -116.2 |
| district | district-pod-03 | ENTER SLEEPING POD 03 | district-pod |  | 126.9, 1.7, -116.2 |
| district | district-pod-04 | ENTER SLEEPING POD 04 | district-pod |  | 124.3, 1.7, -116.2 |
| district | district-pod-05 | ENTER SLEEPING POD 05 | district-pod |  | 121.7, 1.7, -116.2 |
| district | district-pod-06 | CLIMB INTO SLEEPING POD 06 | district-pod |  | 132.1, 1.7, -114.8 |
| district | district-pod-07 | CLIMB INTO SLEEPING POD 07 | district-pod |  | 129.5, 1.7, -114.8 |
| district | district-pod-08 | CLIMB INTO SLEEPING POD 08 | district-pod |  | 126.9, 1.7, -114.8 |
| district | district-pod-09 | CLIMB INTO SLEEPING POD 09 | district-pod |  | 124.3, 1.7, -114.8 |
| district | district-pod-10 | CLIMB INTO SLEEPING POD 10 | district-pod |  | 121.7, 1.7, -114.8 |
| district | district-arcade-blackout | PLAY BLACKOUT PROTOCOL | district-arcade |  | 135.8, 1.7, -103.9 |
| district | district-arcade-zombies | PLAY CORPORATE ZOMBIES | district-arcade |  | 135.8, 1.7, -105.6 |
| district | district-arcade-hotel | PLAY HOTEL HEADSHOTS | district-arcade |  | 135.8, 1.7, -102.2 |
| district | district-arcade-metashift | PLAY METASHIFT | district-arcade |  | 135.8, 1.7, -100.5 |
| district | district-arcade-overdrive | PLAY UNDERGROUND//OVERDRIVE | district-arcade |  | 135.8, 1.7, -107.3 |
| district | district-wardrobe | WARDROBE | district-wardrobe |  | 135.9, 1.7, -114 |
| district | district-meeting | MEETING ROOM / PRIVATE | district-meeting |  | 124.5, 1.7, -104.4 |
| district | district-stairs | CLIMB TO THE SMOKING AREA | district-stairs |  | 112.3, 1.7, -116.3 |
| terrace | district-stairs-down | GO BACK DOWNSTAIRS | district-stairs-down |  | 96.9, 1.7, -109.9 |
| street | board | BOARD YOUR SHIP | board |  | 27, 1.7, -98 |
| street | terminal | LANDING TERMINAL | terminal |  | 34.5, 1.7, -103 |
| street | milked-intercom | VISITOR CHECK-IN | milked-intercom |  | 80.2, 1.7, -175.5 |

### Vendors (19)

| Vendor | Place | Stock |
| --- | --- | --- |
| shop-here | District store | sprint-tonic, street-tint |
| kiosk-entrance | District store | sprint-tonic |
| kiosk-far-1 | District store | street-tint |
| kiosk-far-2 | District store | sprint-tonic, street-tint |
| vend-drinks | District vending alcove | sprint-tonic, grid-fuel, volt-rush, neon-fizz, dream-soda, second-wind, heartbeat |
| vend-dispensary | District vending alcove | sprint-tonic, street-tint, repair-shot, biopatch |
| vend-neurohackers | District vending alcove | street-tint, clear-signal, synapse |
| food-stand-port | NeoChinatown · Port | street-supper, sprint-tonic |
| food-stand-oldtown | NeoChinatown · Old Town | street-supper, sprint-tonic |
| food-stand-avenue | NeoChinatown · The Avenue | street-supper, sprint-tonic |
| food-stand-far-south | NeoChinatown · Far South | street-supper, sprint-tonic |
| food-stand-outskirts | NeoChinatown · Outskirts | street-supper, sprint-tonic |
| hq-steam-ledger | High Quay · Market | hq-sesame-buns |
| hq-orchard-grill | High Quay · Market | hq-pepper-skewers |
| lq-food-stand-west | Low Quay · Food Court | low-quay-footlong |
| lq-food-stand-east | Low Quay · Food Court | low-quay-loaded-taco |
| hq-night-optics | High Quay · Exchange | hq-amber-lens, street-tint |
| hq-shift-supply | High Quay · Exchange | sprint-tonic, wirewake, hardcase |
| npc-patch | Old Town · Alley south of NULL | wirewake, hardcase, street-tint, sprint-tonic, overclock, redline, infinite-circuit, ghost-focus, zero-noise, oracle, chromaflux, velvet-static, afterglow, liquid-midnight, heaven-exe, ghost-frequency, night-pulse, velvet-rush, heatwave, after-hours, endless-night, regen-x, phoenix, lazarus |

### Shared props, services and model families (19)

| Family | Review each ID |
| --- | --- |
| Arcade | metashift, hotel-headshots, blackout-protocol, corporate-zombies, underground-overdrive |
| Mission photography | admin, iris, tea-associate-1, tea-associate-2, bishop-hale, blackrock-associate, cade-moreno, blackrock-entrance, dax, dj-vanta, milked-fish, halden-reyes, jonah-pike, juno-vex, kei-navarro, lumi-ashby, mags-oduya, nyx-district, rin-takeda, sable-quon, tavi-rourke |
| Equipment | capacitor, cooling, pulse, shield, engine, ablative-laminate, warp-inducer, warflying-module, warflying-scrambler, cipher-pulse, cipher-thrusters, cipher-laminate, cipher-inducer |
| Ship classes | starter, ship2 |
| Gear | wraith, aegis, ghost, sentinel |
| Freight | 0, 1, 2, 3, 4, 5, 6, 7, 8 |
| Apartment interactions | computer, panel, safe, vending, screen, closet, lights |
| Apartment items | ward-kit, hacking-device |
| Interior modules | office-floor, office-private, server-room, elevator, elevator-lobby, hall-office, hall-commercial, shop-back, bar-back, clinic, pawn-back, noodle-kitchen, repair-shop, implant-shop, laundry-back, tea-room, card-room, tattoo, radio-booth, scooter-bay, shrine-room, fight-pit, outskirts-range, gang-vestibule, stairwell, tunnel-short, tunnel-mid, tunnel, tunnel-junction, tea-under, tunnel-lantern, tunnel-lantern-junction, mahjong, flophouse, food-stall, tunnel-chamber, storage, maint-corridor, apt-rundown, hall-rundown, apt-normal, hall-normal, apt-luxury, hall-luxury, apt-container-rundown, hall-container-rundown, apt-container-regular, hall-container-regular |
| Guard roles | security, merc, enforcer, robot |
| Mission destinations | vesper, meridian, kepler, rusthaven, foundry, sol-belt, earth, mars, vigil, holdfast, nexus, low-quay, order-homeworld, vesper-relay, servo-orbital, vantor-relay, cinder-landing, erebus-arrival, sol-arrival, communion-arrival, natural-order-arrival, stale-arrival |
| Additional place keys | meridian, vesper, kepler, rusthaven, foundry, sol-belt, mars, vigil, holdfast, nexus, order-homeworld |
| Mission models | communion-tech, communion-worker, cyborg-01, district-resident, district-smuggler, fixer-01, hacker-01, meridian-bartender, ncz-neon, npc-admin, npc-bishop, npc-buckle, npc-busker, npc-casual-f, npc-casual-m, npc-cherry-byte, npc-club-f, npc-club-m, npc-cook-f, npc-cook-old, npc-courier, npc-cyber-bouncer, npc-cyber-courier, npc-cyber-exec, npc-cyber-pvc, npc-cyber-respirator, npc-cyber-samurai, npc-dash, npc-dax, npc-dr-suture, npc-elder-f, npc-enforcer, npc-executive, npc-fish, npc-fixer, npc-hacker, npc-iona-vale, npc-iris, npc-jonah, npc-kai, npc-kei, npc-lib-0f8c22aa, npc-lib-eb1d6cc8, npc-lookout, npc-luna, npc-mags, npc-mara-argent, npc-medic, npc-merc, npc-milked-auburn, npc-milked-eva, npc-monk-elder, npc-monk-grey, npc-monk-tech, npc-nomi, npc-nyx, npc-nyx-violet, npc-office-f, npc-office-m, npc-oren-slate, npc-outskirts-f, npc-outskirts-m, npc-patch, npc-rin, npc-riva-lux, npc-robot-guard, npc-sable, npc-sable-volt, npc-se7en, npc-security, npc-serein, npc-splice, npc-sterling, npc-student, npc-switchback, npc-syn-7, npc-tacta, npc-tavi, npc-vanta-rose, npc-vendor, npc-venn, npc-veteran, npc-zane, order-farmhand, order-grower, order-militia, outlaw-01, regular-01, runner-02, studio-warrior, vesper-mechanic, vesper-pilot, vesper-trader, vr-companion-ava, vr-companion-bf, vr-companion-bm, vr-companion-f, vr-companion-fc1, vr-companion-m, vr-companion-pg, vr-companion-una, vr-player-a, vr-player-b |
| Character looks | player-ivo-kade, player-malik-oran, player-kenji-ro, player-rafael-sola, player-dev-arin, player-alba-serrat, player-tamsin-ko, player-solene-ayo, player-noor-basri, player-freya-linn, district-smuggler, hacker-01, regular-01, vesper-trader, district-resident, ncz-neon, fixer-01, outlaw-01, cyborg-01, vesper-pilot, meridian-bartender, street-casual-f, street-casual-f-classic, street-casual-f-wine, street-office-f, street-office-f-navy, street-office-f-warm, street-merc, street-merc-slate, street-merc-warm, street-casual-m, street-casual-m-classic, street-casual-m-olive, street-office-m, street-office-m-slate, street-office-m-warm, street-hacker, street-hacker-olive, street-hacker-navy, street-cyber-exec, street-cyber-exec-wine, street-cyber-exec-navy, street-cyber-pvc, street-cyber-pvc-wine, street-cyber-pvc-navy, street-cyber-courier, street-cyber-courier-navy, street-cyber-courier-wine, street-cyber-samurai, street-cyber-samurai-dusk, street-cyber-samurai-navy, street-cyber-respirator, street-cyber-respirator-olive, street-cyber-respirator-navy, street-cyber-bouncer, street-cyber-bouncer-olive, street-cyber-bouncer-dusk |
| Stock · stimulants | sprint-tonic, wirewake, hardcase, grid-fuel, volt-rush, overclock, redline, infinite-circuit, clear-signal, synapse, ghost-focus, zero-noise, oracle |
| Stock · substances | street-tint, hq-amber-lens |
| Stock · food | street-supper, hq-sesame-buns, hq-pepper-skewers, low-quay-footlong, low-quay-loaded-taco |
| Stock · beverages | neon-fizz, dream-soda, chromaflux, velvet-static, afterglow, liquid-midnight, heaven-exe, ghost-frequency, second-wind, heartbeat, night-pulse, velvet-rush, heatwave, after-hours, endless-night |
| Stock · medical | repair-shot, biopatch, regen-x, phoenix, lazarus |

### Travel and flight (63)

| Class | Key | Display name | System, hub, pad or craft |
| --- | --- | --- | --- |
| Quarter | port | The Port |  |
| Quarter | oldtown | Old Town |  |
| Quarter | avenue | The Avenue |  |
| Quarter | far-south | Far South |  |
| Quarter | outskirts | The Outskirts |  |
| Quarter | underground | The Underground |  |
| Quarter | industrial | NeoChinatown Freight District |  |
| Quarter | industrial-rail | High-Speed Rail Station |  |
| System | erebus | Erebus System | meridian |
| System | sol | Tessaly System | sol-belt |
| System | communion | Cantor System | vigil |
| System | natural-order | Garro System | holdfast |
| System | stale | Stale System | low-quay |
| World | vesper | Vesper | erebus |
| World | cinder-ring | Cinder Ring | erebus |
| World | servo | Servo | sol |
| World | vantor | Vantor | sol |
| World | nexus | The Nexus | communion |
| World | order-homeworld | Eden Prime | natural-order |
| Destination | vesper | Vesper | erebus |
| Destination | meridian |  | erebus |
| Destination | kepler |  | erebus |
| Destination | rusthaven |  | erebus |
| Destination | foundry |  | erebus |
| Destination | sol-belt | Tessaly Belt Anchorage | sol |
| Destination | earth | NeoChinatown | sol |
| Destination | mars | Vantor / Underground City | sol |
| Destination | vigil | The Vigil | communion |
| Destination | holdfast | Holdfast | natural-order |
| Destination | nexus | The Nexus | communion |
| Destination | low-quay | Low Quay | stale |
| Destination | order-homeworld | Natural Order Homeworld | natural-order |
| Destination | vesper-relay | Vesper Relay | erebus |
| Destination | servo-orbital | Servo Orbital Exchange | sol |
| Destination | vantor-relay | Vantor Relay | sol |
| Destination | cinder-landing | Survey Landing | erebus |
| Destination | erebus-arrival | Erebus System Arrival | erebus |
| Destination | sol-arrival | Tessaly System Arrival | sol |
| Destination | communion-arrival | Cantor System Arrival | communion |
| Destination | natural-order-arrival | Garro System Arrival | natural-order |
| Destination | stale-arrival | Stale System Arrival | stale |
| Ship | starter | Kestrel / 01 |  |
| Ship | ship2 | Cipher / 02 |  |
| Ship | ship3 | Spectre / 03 |  |
| Fitting | pulse1 | Pulse I | starter |
| Fitting | shield1 | Basic deflector | starter |
| Fitting | pulse2 | Pulse II | ship2 |
| Fitting | shield2 | Vector deflector | ship2 |
| Fitting | pulse3 | Pulse III | ship3 |
| Fitting | shield3 | Spectre deflector | ship3 |
| Ground vehicle | vehicle:utility | UTILITY VEHICLE | assets/models/vehicles/utility-vehicle.glb |
| Ground vehicle | vehicle:quay-freight | FREIGHT RIG | assets/models/vehicles/low-quay-freight-rig.glb |
| Traffic | courier | courier | courier |
| Traffic | transport | transport | shuttle |
| Taxi call | passage | port | passage |
| Taxi call | freight-access | oldtown | freight-access |
| Taxi call | main | oldtown | main |
| Taxi call | milked | far-south | milked |
| Taxi call | alley-mouth | oldtown | alley-mouth |
| Taxi call | avenue | avenue | avenue |
| Taxi call | function-gate | avenue | function-gate |
| Taxi call | east-gate | avenue | east-gate |
| Taxi call | district-door | oldtown |  |

### Model files by folder (24)

| Folder under assets/models | Review each visual variant and LOD |
| --- | --- |
| anchorage | anchorage-belt.glb |
| bars | low-quay.glb, null.glb |
| characters | rook-dead-channel.glb |
| crowd | communion-tech.glb, communion-worker.glb, cyborg-01.glb, district-resident.glb, district-smuggler.glb, fixer-01.glb, hacker-01.glb, meridian-bartender.glb, ncz-neon.glb, npc-admin.glb, npc-bishop.glb, npc-blackrock-robe.glb, npc-busker.glb, npc-casual-f.glb, npc-casual-m.glb, npc-club-f.glb, npc-club-m.glb, npc-cook-f.glb, npc-cook-old.glb, npc-courier.glb, npc-cyber-bouncer.glb, npc-cyber-courier.glb, npc-cyber-exec.glb, npc-cyber-pvc.glb, npc-cyber-respirator.glb, npc-cyber-samurai.glb, npc-elder-f.glb, npc-enforcer.glb, npc-executive.glb, npc-fish.glb, npc-fixer.glb, npc-hacker.glb, npc-iris.glb, npc-jonah.glb, npc-kai.glb, npc-kei.glb, npc-lookout.glb, npc-luna.glb, npc-mags.glb, npc-medic.glb, npc-merc.glb, npc-milked-auburn.glb, npc-monk-elder.glb, npc-monk-grey.glb, npc-monk-tech.glb, npc-nyx-violet.glb, npc-nyx.glb, npc-office-f.glb, npc-office-m.glb, npc-outskirts-f.glb, npc-outskirts-m.glb, npc-rin.glb, npc-riva-lux.glb, npc-robot-guard.glb, npc-sable.glb, npc-security.glb, npc-street-cat.glb, npc-student.glb, npc-tavi.glb, npc-vendor.glb, npc-veteran.glb, npc-zane.glb, npc-zen-zephyr.glb, order-farmhand.glb, order-grower.glb, order-militia.glb, outlaw-01.glb, regular-01.glb, runner-02.glb, vesper-mechanic.glb, vesper-pilot.glb, vesper-trader.glb, vr-companion-f.glb, vr-companion-fc1.vrpak, vr-companion-m.glb, vr-player-a.glb, vr-player-b.glb |
| district-interior | district_arcade_cabinet_1m.glb, district_arcade_change_1m.glb, district_arcade_stool_1m.glb, district_door_portal_6m.glb, district_hall_ceiling_4m.glb, district_hall_header_4m.glb, district_hall_header_5m.glb, district_hall_header_6m.glb, district_hall_pilaster_05m.glb, district_hall_pilaster_05m_k.glb, district_hall_services_4m.glb, district_hall_wall_1m.glb, district_hall_wall_1m_k.glb, district_hall_wall_2m_a.glb, district_hall_wall_2m_b.glb, district_hall_wall_2m_c.glb, district_hall_wall_2m_d.glb, district_hall_wall_2m_ka.glb, district_hall_wall_2m_kb.glb, district_hall_wall_2m_kc.glb, district_hall_wall_2m_kd.glb, district_hall_wall_4m_a.glb, district_pod_facade_3m.glb, district_prop_bench_2m.glb, district_prop_crates_1m.glb, district_scanner_arch_5m.glb, district_scanner_kiosk_1m.glb, district_shop_bookshelf_3m.glb, district_shop_counter_8m.glb, district_shop_gearwall_3m.glb, district_shop_gun_pistol.glb, district_shop_gun_rifle.glb, district_shop_gun_shotgun.glb, district_shop_gun_smg.glb, district_tube_light_2m.glb, district_vestibule_ceiling_6m.glb, district_vestibule_floor_6m.glb, district_vestibule_wall_6m.glb, district_vr_rack_1m.glb |
| district-props | district-bar-stool.glb, district-flashlight.glb, district-o2-station.glb, district-o2-tank.glb, district-pistol.glb, district-radio.glb, district-vr-headset.glb |
| district | aisle.glb, bin.glb, booth.glb, cabinet.glb, chair.glb, concourse.glb, couch.glb, cradle.glb, dispenser.glb, fitting-bay.glb, leaf.glb, oxygen.glb, reader.glb, service-terminal.glb |
| gear | gear_chest_line_f.glb, gear_chest_line_m.glb, gear_collar_f.glb, gear_collar_m.glb, gear_pauldron_L_f.glb, gear_pauldron_L_m.glb, gear_pauldron_R_f.glb, gear_pauldron_R_m.glb, gear_visor_f.glb, gear_visor_m.glb |
| keycards | kade-lace-key.glb |
| kit | kit_awning_canopy_4m.glb, kit_awning_fabric_4m.glb, kit_awning_fabric_6m.glb, kit_balcony_2m.glb, kit_balcony_4m.glb, kit_cable_bundle_4m.glb, kit_clutter_ac_bracket_1m.glb, kit_clutter_ac_unit_1m.glb, kit_corner_inner_1m.glb, kit_corner_inner_tall_1m.glb, kit_corner_outer_1m.glb, kit_corner_outer_tall_1m.glb, kit_cornice_2m.glb, kit_cornice_4m.glb, kit_cornice_6m.glb, kit_cornice_corner_1m.glb, kit_duct_horizontal_4m.glb, kit_fireescape_ladder_1m.glb, kit_fireescape_landing_3m.glb, kit_kerb_corner_1m.glb, kit_kerb_straight_4m.glb, kit_neon_trim_2m.glb, kit_neon_trim_4m.glb, kit_pipe_vertical_1m.glb, kit_roof_antenna_1m.glb, kit_roof_hut_3m.glb, kit_roof_parapet_2m.glb, kit_roof_parapet_4m.glb, kit_roof_parapet_corner_1m.glb, kit_roof_vent_1m.glb, kit_roof_watertank_2m.glb, kit_shopfront_door_2m.glb, kit_shopfront_service_2m.glb, kit_shopfront_shutter_4m.glb, kit_shopfront_window_4m.glb, kit_shopfront_window_6m.glb, kit_sidewalk_slab_4m.glb, kit_sign_horizontal_4m.glb, kit_sign_vertical_1m.glb, kit_wall_plain_2m.glb, kit_wall_plain_4m.glb, kit_wall_plain_6m.glb, kit_wall_windows_4m.glb, kit_wall_windows_6m.glb, kit_window_barred_1m.glb, kit_window_frame_1m.glb, kit_window_wide_2m.glb |
| low-quay | high-speed-rail-cab.glb, plugplay-facade.glb, quay-terminal.glb, robot-base.glb, robot-carriage.glb, robot-fore.glb, robot-gripper.glb, robot-ladle.glb, robot-rail.glb, robot-spatula.glb, robot-upper.glb, taco-socket-canopy.glb |
| meridian-interior | access-point.glb, ammo-case.glb, case-ribbed.glb, case.glb, chest.glb, column.glb, computer.glb, crate-tarp.glb, drum.glb, floor-plates.glb, floor-squares.glb, house-bathroom-sink.glb, house-bathroom-toilet.glb, house-bed-bunk.glb, house-stool.glb, light-floor.glb, light-wide.glb, pipes.glb, vent.glb, wall-band.glb, wall-cables.glb, wall-panel.glb |
| meridian-kit | deck.glb, light.glb, pipes.glb, rib.glb, vent.glb, wall.glb, wallBand.glb, wallCables.glb, wallDark.glb |
| milked | milked-bamboo.glb, milked-camera-tripod.glb, milked-flight-case.glb, milked-laundry-cart.glb, milked-lucky-cat.glb, milked-office-chair.glb, milked-pothos.glb, milked-ring-light.glb, milked-shark-plush.glb, milked-softbox.glb |
| parts | hair-bob01.glb, hair-bob02.glb, hair-braid01.glb, hair-long01.glb, hair-ponytail01.glb, hair-short01.glb, hair-short02.glb, hair-short03.glb, hair-short04.glb |
| patrol-stations | function-patrol-station-assembled.glb, function-patrol-station-exterior.glb |
| props | barrel1.glb, barrel2-closed.glb, crate-large.glb, crate.glb, desk-medium.glb, locker.glb, shelves-wideshort.glb, shelves-widetall.glb |
| relay | relay-t07-damaged.glb, relay-t07-functional.glb |
| ships | challenger.glb, dispatcher.glb, imperial.glb, insurgent.glb, kestrel-low.glb, kestrel.glb, omen.glb, striker.glb |
| station-kit | station-kit.glb, station-props-exterior.glb, station-props-interior.glb |
| stations | foundry-surroundings.glb, holdfast-surroundings.glb, meridian-surroundings.glb, rusthaven-surroundings.glb, vigil-surroundings.glb |
| vantor | vantor-cavern.glb, vantor-relay.glb |
| vehicles | low-quay-freight-rig.glb, taxi-van-low.glb, taxi-van.glb, utility-vehicle.glb |
| vesper | vesper-facility.glb, vesper-mine-deep.glb, vesper-mine.glb, vesper-roadkit.glb, vesper-village.glb, vesper-workshop.glb |
