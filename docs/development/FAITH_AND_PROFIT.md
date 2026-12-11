# Faith and Profit: main-story chapter after Mission 014

The owner's brief (11 Dec 2026): continue the main story from Mission 014 with High Quay as the player's base, Missions 015 to 025, new Stale System locations and new free-roam mechanics. This file is the persistent plan, audit summary and development queue. Update the queue as work lands; newest status first in each phase.

Branch: `claude/laughing-goodall-vx2pw7`. Nothing here is merged or deployed until the owner says so.

## Resources (owner, 11 Dec)

- **Meshy:** out of credit. No new Meshy generations. Reuse existing character models; list anything that truly needs a new one under "Waiting on models".
- **ElevenLabs:** the owner authorised using the credits needed for this chapter's lines. Returning characters keep their voices (Syn-7, Venn, Ivo, Nia, Admin, Iris, Fish, Rook). A new character's voice is a first pick, recorded in the cast table for him to hear and change.
- **Blender:** connected through the Higgsfield bridge (confirmed 11 Dec). Use it for buildings and props. No paid Higgsfield generation without asking.

## Audit summary (11 Dec 2026)

### What already exists and is reused

| Need | Reuse |
|---|---|
| Missions, steps, calls, evidence, cast | `main-story.js` trees, `mission-content.js` engine, `mission-mechanics.js` (`collect`, `report`, `observe`, `overhear`, `tail`, `hack`, `ask`) |
| Truck freight and manifests | `quay-freight-jobs.js`, `quay-story-freight.js`, `quay-freight-road.js` |
| Legal / illicit cargo, stop order, fine, warrant | District freight lane in `campaign.js` (`districtFreight`), `police-patrol.js` (built, unused) |
| Ship hold | `progression.cargo` (3 stacks, validated by the server) |
| Detection and emissions | `sensors.js` (signature, GO DARK), `warflying-scan.js` hearing rules |
| Scrambler, UTILITY slot, relay outage | `progression.js` modules, `comms.js setRegion`, Relay T-07 models |
| Salvage and escort rules | `factions.js salvage/recover` (never called), `escort.js` (unused), legacy flight-recorder pickup in `cockpit.js` |
| Faction standing | `progression.reputation` (saved and validated; almost nothing reads it) |
| Vendors with stock and restock | `void_runner_items.py` (server decides) |
| Player stat modifiers | `consumable-spec.js` modifiers (stamina, perception, accuracy and others) |
| Landing pad pattern | Low Quay berths and terminals (`low-quay.js`), `planet-landing.js`, `landBoarding` |
| Station interiors | `station-layouts.js` generic station, `station-kit.js` |
| Relay and patrol station models | `relay-t07-*.glb`, the unplaced Function patrol station (`PATROL_STATION_ASSETS.md`) |
| Farm settlement look | the Natural Order homeworld layout in `planets.js`, `quay-north-farms.js` |
| Sanctuary, clinic, offices | `temple-build.js` (data altars, server pillars), `modules.js` `clinic`, `implant-shop`, office types |
| Communion and Natural Order people | `communion-worker`, `communion-tech`, `cyborg-01`, `order-farmhand`, `order-grower`, `order-militia`, the Meshy street and cyber figures |

### What needs expansion

- **Evidence store:** one flag of 200 characters, 134 used. Needs more room before this chapter adds evidence.
- **Story flags:** the server rejects a save with more than 256. Every call step leaves two flags for good. Budget calls per mission and raise or compact before Mission 020.
- **Cargo steps:** physical cargo and the truck only work for the ids m013 and m014. Missions here need a general cargo step.
- **Choices:** only ACCEPT / DENY exists. Missions 023 and 024 need several options with remembered results.
- **Reputation:** make standing matter (prices, access, lines) without forcing a side.
- **Scrambler:** cannot be bought in a District save today (its seller scene hangs on an archived mission). Mission 022 needs it obtainable.
- **Published trees:** a published copy of a tree replaces the shipped one. A new tree avoids that; never depend on appending to `shattered-convictions`.

### Entirely new

Active ship scan, wrecks in flight, salvage pickup and sale, commodity market, intelligence sales, cybernetic implants, emissions equipment, escort contracts, an Evidence app, a High Quay landing location, and four Stale locations.

### Corrections found on the way

- **Spelling:** the owner's spelling is **Garro** (4 Dec). `CLAUDE.md`, both handoffs and several trackers still say "Garrow". Ids `space-garrow`, `garrow-harvest` stay as they are (saves and audio).
- **Blender bridge:** `BLENDER_HIGGSFIELD.md` says not functional; it is connected as of 11 Dec.
- **Corporate District and Temple:** deployed (`THREE_LOCATION_EXPANSION.md` status table), not pending.
- **High Quay shows no Communion presence** today (generic residents). Syn-7's line makes it their base, so Phase 2 fixes the place to match the canon.
- Bugs seen, not part of this chapter: freight desk gives the Cipher 2 hold spaces on the server and 3 in the game; `dax.js:14` reads `save.contract?.legal` on a string; the 600 CR WarFlying Module does nothing.

## Lore status

Canon and the owner's rules are in `docs/void-runner/design-source/10-faction-homeworlds.md` and `VOID_RUNNER_HANDOFF.md` §11. The chapter's own lore reference, with every item marked CANON / NEW (owner's brief, 11 Dec) / PROPOSED / UNDEFINED, is `docs/void-runner/FAITH_AND_PROFIT_LORE.md` (written in Phase 3 with the first missions).

### Needs the owner's decision (none blocks Phases 1 to 3)

1. **The Function in Stale (Mission 021).** Canon: it governs Tessaly, makes money through control, and "controls the shipping lanes" (Admin). Nothing says it has officials or authority in neutral Stale, and it has no named people, voice or look. The one open thread is "an arms dealer who works closely with The Function" (Mission 003). Options are written up before Mission 021 is built.
2. **"Haven's Reach".** The name is already the provisional settlement on the Natural Order homeworld in Garro (`universe.js` planets table). Using it for the Stale settlement means renaming one of them.
3. **"Relay 09".** The existing relay is "Relay T-07" (T for Tessaly). Codex PR #682 (open) places a patrol station and four relays in Stale. Relay 09 should be one of those, not a fifth.
4. **Chapter tree name.** Missions 013 and 014 sit in "Shattered Convictions". This chapter ships as its own tree, "Faith and Profit" (a tree holds 20 missions at most, and a new tree cannot be hidden by a published copy of an old one).
5. **All new dialogue** is written to the brief and marked for his review in the lore reference. He can change any line in the Mission Editor; a changed line needs its clip recorded again.

## Phases and queue

Status words: TODO, DOING, DONE (with build stamp), BLOCKED (with reason).

### Phase 1: High Quay landing pad and infrastructure — DONE (build `2026-12-11-high-quay-skyport`, branch `claude/laughing-goodall-vx2pw7`, not merged)
- [x] New flight location `high-quay` in Stale (same world as Low Quay, `world:'stale-quay'`): chart point, save manifest, server location map, discovery, landing visuals. A hop between Low Quay and High Quay is never intercepted (`universe.js sameWorld`).
- [x] Pad scene `planet-high-quay` (`void-runner/high-quay-port.js`): four pads (the pilot's ship on H-1), berth terminal, boarding, cargo apron, service point (the existing `services` and `maintenance` consoles; the game has no fuel mechanic, so refuelling is part of the service call unless the owner wants fuel as a system), cargo desk that reads back the hold.
- [x] Customs hall between the pads and the city: arrivals lane, departures lane, hand-freight scanner, declaration desks, customs robots. The hall is the only way through; the city's north gate (`outbound-skyport`) opens onto it.
- [x] Map app streets, Dev Tools jumps, place nodes, music, tests (`tests/high-quay-port.test.cjs`, plus the freight-road, landing and Rook registry tests).
- [x] Eight deck workers and travellers, using models already in the game. Ambient only: no lines.

Checked in the browser (Chromium, Medium): city gate to Skyport and back, arrival by ship (`dock()` at `high-quay` lands on the deck), cargo desk, boarding and take-off, signs readable from the side the pilot stands on.

Known limits, carried forward:
- **Cloud saves need the backend deployed.** `void_runner_api.py` and `save-manifest.json` now accept location `high-quay`. Until the Render backend is deployed with this change, a cloud save made while the ship is parked at High Quay is refused by the live server. Deploy the backend with the site, on the owner's word.
- The look is a first build from the shared kit: dark, readable, sparse. Blender-built buildings and props are Phase 2 work.
- Cargo inspection is scenery in this phase. The inspection and smuggling rules arrive with Mission 017 (Phase 3).
- A robot fix made on the way: customs robots whose model was still loading when the player left could land in the next scene and stop the picture. The Skyport and the High Quay city now retire their robots on leaving. `quay-freight-art.js` (rail customs posts) has the same pattern and was not changed.
- Restrictions added or removed in this phase: none. `high-quay` was added to Rook's freight destinations rather than excluded.

### Phase 2: High Quay expansion and faction people — DONE, first pass (build `2026-12-11-high-quay-quarter`, not merged)
- [x] Five places on the city's streets (`void-runner/high-quay-districts.js`): Communion Sanctuary, Cybernetics Clinic, High Quay Administration, Industrial Greenhouse 02, Nexus Arrivals Housing (west and east). Each has a readable notice.
- [x] Ten new residents at those places, using models already in the game. They are ordinary High Quay residents in code (`VoidHighQuay.residents`), so missions can use them as contacts.
- [x] Lines and notices are listed for the owner in [FAITH_AND_PROFIT_LORE.md](../void-runner/FAITH_AND_PROFIT_LORE.md). Text only: no voices recorded.
- [ ] Later, not blocking: walk-in interiors and Blender-built detail for these places; Communion look for the city's passers-by; clinic stock (Phase 5).

Checked in the browser (Chromium, Medium): all five places draw, all ten people load, notices and conversations open. Restrictions added or removed: none.

### Phase 3: Missions 015 to 018 and their mechanics — DOING (Mission 015 DONE, build `2026-12-12-mission-015-evidence`)
- [x] **Mission 015 "Unaccounted For": APPROVED WITH REVISIONS (the owner, 12 Dec 2026) and built** in his wording as tree `faith-and-profit`, mission `m015-unaccounted-for`, number 15. Script: [FAITH_AND_PROFIT_SCRIPT_015-025.md](../void-runner/FAITH_AND_PROFIT_SCRIPT_015-025.md). 14 lines recorded (Syn-7 8, Ivo Rusk 3, Bram Okoro 3) with lip-sync.
- [x] Reusable investigation mechanics (none is tied to Mission 015):
  - **Evidence store** `void-runner/evidence.js`: per player, in the save's story flags (`evidence`…`evidence6`, `evidenceAt`…`evidenceAt6`); room for about 60 items; keeps when each was acquired and whether it was read; ten categories. Older saves read as they are.
  - **Evidence app** `void-runner/evidence-app.js`: arrives on the device with the first item; lists by category; shows title, text, source, place and time acquired, mission, category, the organisation it concerns, read or unread. It links nothing for the player.
  - **Cargo manifest terminals** `void-runner/cargo-manifests.js`: a terminal list (`TERMINALS`), standing traffic (`STANDING`) and mission records. A record can carry consignment, cargo, quantity, weights, origin, destination, operator, broker, authorization, customs, inspection and history. A writer's note (`legitimate`, `incomplete`, `suspicious`, `falsified`) is never shown. First terminal: the High Quay Skyport cargo desk.
  - **Mission step fields** (`mission-mechanics.js`, mirrored in `void_runner_live_content.py`): `terminal` (a copy step done at a cargo terminal), `gives` (a conversation hands over evidence: an interview), `holds` (evidence the player must hold before a step completes). Evidence items gained `category`, `source`, `where`, `faction`, `terminal`, `record`.
  - **Mission Editor**: the copy step offers a cargo terminal; talk and deliver steps offer "This conversation gives the player"; every step offers "The player must already hold"; the Evidence panel has the category, source, place, organisation and cargo-record fields. See [MISSION_EDITOR.md](MISSION_EDITOR.md).
  - **Guidance**: the arrow leads to the terminal; on the terminal only the wanted record and SAVE TO V1 glow yellow (`talk-choice.js` `guideOnly`). Low Quay and High Quay count as one surface, so the Mission Log no longer sends the player to their ship between them.
- [~] **Mission 016 "Echoes of the Nexus": APPROVED WITH REVISIONS (the owner, December 2026); built and held back only until he picks its voices** and the lines are recorded. The script is in `main-story.js` as `PENDING_MISSIONS` (id `m016-echoes-of-the-nexus`, number 16 reserved but not in the ledger or the save manifest). `trees()` leaves it out.
  - **The sanctuary is permanently in use** (build `2026-12-14-sanctuary-life`; `high-quay-districts.js` `sanctuary()`, `sanctuary-ceremony.js`): three to eight worshippers on one shared clock, arrivals and departures on foot, an occasional silent sitting, two seats for the player. No per-player spawning.
  - **Observe steps can watch a resident where they stand** (`mission-mechanics-game.js` `posOf`).
  - **Cybernetic implants and the clinic service**: [CYBERNETICS.md](CYBERNETICS.md). APPROVED WITH REVISIONS. Opens only after Halcyon-12's Mission 016 interview.
  - **Voice candidates** (previews, not saved): ids in the script file. Waiting for the owner's picks. Do not generate another set.
- [~] **Missions 017 to 025: PROPOSED, built, held back** (14 Dec 2026). The owner asked for the whole chapter to be developed and presented together. Code: `void-runner/faith-missions.js` (missions, decisions, consequence scenes), `void-runner/faith-places.js` (Haven's Reach, Crosspoint's people and desks, the Skyport trade desk and held case, the decision button), `void-runner/trade-goods.js`, `void-runner/ship-scan.js`, `void-runner/ship-scan-game.js`. Complete script: [FAITH_AND_PROFIT_SCRIPT_015-025.md](../void-runner/FAITH_AND_PROFIT_SCRIPT_015-025.md). Review package: [FAITH_AND_PROFIT_REVIEW.md](FAITH_AND_PROFIT_REVIEW.md).
  - They are in `PENDING_MISSIONS` after Mission 016. Nothing in the public game starts them. Dev Tools > Test > "ADD MISSIONS 016 TO 025 (PENDING REVIEW) TO THE LIST" puts them in this browser's stage list until reload.
  - **World steps without new step kinds.** A step that is done in the world (a scan, a price board, a room looked into, a hold declared, a decision, a consequence scene) is an ordinary "copy to V1" step. The world completes it when the thing is done (`faith-places.js` `hook`, `ship-scan-game.js`). `mission-mechanics-game.js` asks `VoidFaithPlaces.isEvidence` and `VoidShipScan.isEvidence` so it does not offer those as a page to copy.
  - **Decisions** (`faith-missions.js` `DECISIONS`): Mission 023 (four options) and Mission 024 (five). Each is made once, stored as one short word in the save (`fp23`, `fp24`), can only add standing or credits, and never closes a place or a mission. Mission 025's middle scene reads differently for each Mission 024 choice (`BEATS`).
  - **Trade, salvage and scanning:** [TRADE_AND_SALVAGE.md](TRADE_AND_SALVAGE.md).
  - **To release a mission after approval:** move it from `PENDING_MISSIONS` into `trees()` in `main-story.js`, add its number to `NUMBERS`, add its id to `void-runner/save-manifest.json`, record its lines, bump `BUILD`. The locations it opens are already in the manifest.
- **Backend note:** the server check (`void_runner_live_content.py`) knows the new fields in this branch. Until the Render backend is deployed with it, a mission published from the Mission Editor that uses `gives`, `holds`, `terminal` or the new evidence fields would be refused by the live server. Mission 015 itself is shipped in the game files and does not depend on that.
- **Arrow between Quay scenes: built (13 Dec 2026).** When the tracked step's person or terminal is in another Quay scene, the arrow leads to the door of the current scene that starts the shortest walk there (`mission-guide.js` `quayDoor`, following each scene's own doors). Checked in the browser for Mission 015 step 1 from High Quay's streets, the Skyport and Low Quay.
- **Mission 015 follow-up checks (13 Dec 2026):** all 14 recorded clips load and decode in the browser, and Syn-7's first line plays from its clip. A save from before the chapter loads, keeps its evidence and starts Mission 015 (`tests/mission-016.test.cjs`). The save server accepts the evidence and implant data. Two players' progress, evidence, pay and implants are separate by construction (each lives in that player's own save; test in the same file). **Not done:** two real players in the same place at once (needs the multiplayer hub and two signed-in browsers), and nobody has listened to the clips by ear in the game.
- The owner's full brief is kept at [14-faith-and-profit-brief.md](../void-runner/design-source/14-faith-and-profit-brief.md).

### Phase 4: Stale locations — BUILT, held back with the missions (14 Dec 2026)
- **Crosspoint Station** (`crosspoint`): the ordinary station interior with its own colours, three people, an exchange counter and a records terminal in the commons.
- **Haven's Reach** (walking scene `havens-reach`, reached on foot from Venn's greenhouse bay; the save location stays `low-quay`): cooperative office, produce exchange, meeting house, store sheds, three people.
- **Stale Outer Lane**, **The Graveyard**, **Relay 09**: points in open space with no dock (`type:'site'`).
- Names were chosen by the coding agent and are PROPOSED. The name clash with the provisional homeworld label is recorded in the lore file.

### Phase 5: Missions 019 to 022 — BUILT, held back (14 Dec 2026)
Three price boards with a shared daily drift and a story shortage; the records terminal at Crosspoint; passive listening while dark at Relay 09. **Not built:** server-decided payouts (prices are enforced in the game only), intelligence sales, new emissions equipment. Mission 021 is written around one unknown seller of clearances because The Function's structure is undefined.

### Phase 6: Missions 023 to 025 — BUILT, held back (14 Dec 2026)
Two several-option decisions, remembered and answered in Mission 025; Marcus Vale and Dr. Elara Voss named as contacts; Holdfast and The Vigil put on the chart. No Nexus landing: the Nexus is not on the chart at all.

### Phase 7: Repeatable play, balance, voices, polish — TODO
Salvage loop, escort contracts, smuggling through customs, implants, ElevenLabs lines and lip-sync for every new line.

### Phase 8: Full test pass and release — TODO
`npm test`, Python save tests, browser walk of every mission, HUD version check after the owner says deploy.

## Rules that apply to every phase

- `void-runner.html` and `static/void-runner.html` identical; bump `BUILD` in `void-runner-sw.js`; update `save-manifest.json`; run `node tools/admin-inventory.cjs` after roster or place changes.
- New missions follow the yellow click guidance in `MISSION_EDITOR.md`.
- Rewards: a step pays once; repeatable pay goes through a server-decided path where one exists.
- Neutral stays viable. Freight carries no allegiance.
- The Function gets no voice, look or named leadership without the owner.
- Relay broadcasts are the owner's lines only.
- No restriction is added without its source. Each PR summary lists restrictions added, widened, removed or kept.

## Waiting on models (no Meshy credit)

The owner (14 Dec 2026): he is out of Meshy credit and has three Natural Order models of his own to supply. **Generate no Natural Order model in Meshy. Tell him when work reaches Natural Order characters or any place in the Garro System, and let him supply his three before any permanent appearance is assigned.** He was told on 14 Dec 2026 that Haven's Reach has three Natural Order people on stand-in bodies. The full list of characters needing permanent models is in [FAITH_AND_PROFIT_LORE.md](../void-runner/FAITH_AND_PROFIT_LORE.md#characters-that-need-permanent-models). Nothing has been built inside the Garro System. **Update 11 Dec 2026: he supplied the three; Ruth Amadi, Edda Marsh and Jonah Pell wear them. Rhett Garland still needs a second man (see the lore record's models table).**

## Cast and voices

Filled in as characters are written (Phase 2 onward): name, faction, place, model, ElevenLabs voice, status.

| Character | Place | Voice (ElevenLabs) | Status |
|---|---|---|---|
| Syn-7 | Communion warehouse desk, High Quay freight terminal | Syn-7 `4ieSVZDObboR9ghoNBGt` (existing) | Mission 015: 8 lines recorded |
| Ivo Rusk | Warehouse 01, Low Quay | Ivo Rusk `JCOfXmCwgMnecmzlcA61` (existing) | Mission 015: 3 lines recorded |
| Bram Okoro | Outside the Cybernetics Clinic, High Quay | Bram Okoro `WKt3usqZFCHEJK1KS0Zf` (new, designed from the owner's direction, 12 Dec 2026; first of three candidates, the owner may swap it) | Mission 015: 3 lines recorded |
| Venn | Greenhouse loading bay, north road | Venn `G9GdK4Mbi0vnSQqqOnF8` (existing) | Mission 018: 3 new lines, not recorded |
| Admin | Store counter, The Darknet District | Donovan `DMyrgzQFny3JI1Y1paM5` (existing) | Missions 021, 022, 024: new lines, not recorded |
| Iris (in-game) | V1 | `CvD6hF1BJzAFN428j1cO` (existing) | Missions 021, 022: new lines, not recorded |
| Fish | Milked, Far South | `ggacvEjbmpoSuEinfFWs` (existing) | Missions 021, 024: new lines, not recorded |
| Lumen-4, Sela Ioannou, Marek Osei, Ines Calder, Halcyon-12 | High Quay | Three previews each, waiting for the owner's pick | Mission 016: not recorded |
| Edda Marsh | Haven's Reach | PROVISIONAL: Breonna `4wSdtVjoBKPAQAXgUGZE` (middle-aged, calm, Southern) | Not recorded |
| Jonah Pell | Haven's Reach | PROVISIONAL: Boone `xiyHt09wl4mDxnQ0J8kE` (warm country voice) | Not recorded |
| Ruth Amadi | Haven's Reach | PROVISIONAL: Brooks Samples `PEVI35h6QQRDB9wmClBW` (warm, mature) | Not recorded |
| Dace Morrow | Crosspoint Station | PROVISIONAL: Eric `cjVigY5qzO86Huf0OWal` (smooth, measured, 40s) | Not recorded |
| Captain Ilse Brandt | Crosspoint Station | PROVISIONAL: Jessi `wfJ7pHCS3lXZdaz77rIG` (middle-aged, plain-spoken) | Not recorded |
| Tamsin Rhee | Crosspoint Station | PROVISIONAL: Founder lisa `iOI1VnXusP7XCIaXVIgU` (conversational, middle-aged) | Not recorded |
| Oren Slate | High Quay | PROVISIONAL: Chris `iP95p4xoKVk53GoZ742B` (down-to-earth) | Not recorded |
| Rhett Garland | High Quay Administration | PROVISIONAL: Brian `gPPH6SLdL8XSX6GNJ40G` (everyman) | Not recorded |
| Wynn Adaro | High Quay Administration | PROVISIONAL: Clarice `MWUpoNpAY0rOQGP294mF` (calm) | Not recorded |

**About the provisional voices.** They are stock ElevenLabs voices picked from the catalogue by description only (14 Dec 2026). None was auditioned, none is saved to the voice registry, and none is used by an existing character. They are a starting list for the owner to accept or replace. **Nothing from Missions 016 to 025 has been recorded**, to avoid paying for lines that may change in review. Missions 017 to 025 hold 147 spoken lines: Syn-7 57, Edda Marsh 19, Admin 15, Jonah Pell 7, Dace Morrow 7, Iris 7, Fish 6, Oren Slate 6, Ruth Amadi 5, Ilse Brandt 4, Rhett Garland 4, Venn 3, Tamsin Rhee 3, Wynn Adaro 3, and one line for the player.
