# Advertisement screens and the weekly WarFlying Leadership Board

Build `2026-11-16-adscreens-1` (16 Nov 2026), branch `claude/ad-screens-1`, local commits, not pushed, no pull request.
The owner's words and direction: [`docs/void-runner/design-source/12-street-advertisements-owner.md`](../void-runner/design-source/12-street-advertisements-owner.md). Voices: [`AD_SCREENS_VOICE_AUDITION.md`](AD_SCREENS_VOICE_AUDITION.md).

## What changed for the player

- **The static posters on NeoChinatown's streets are now screens.** Each is a built object, not a flat picture: a dark metal casing with raised edges, a hood, light bars in the quarter's colour, a red power light, brackets to the wall (big wall screens) or a plinth with a downlight (street-level stands).
- **Each kind of ad has its own look**: colours, lettering, a moving emblem and its own way of arriving. Food is hot orange with a steaming bowl and bouncy lettering; dating is pink with a beating heart; corporate propaganda is cold navy with a rising chart; healthcare is a pale clinical screen with a heartbeat trace; housing is a night skyline with windows going on and off; transport is yellow-and-black hazard stripes with a cab; black-market tech is a green terminal with falling characters; cybernetics is teal with a turning iris; a government announcement is grey and red with a plain seal and a slow light passing over it; ship equipment is a navy radar; police recruitment flashes red and blue; The Darknet District's apparel ad is black with the District's cyan and magenta; pro-WarFlying is lime on black with radio waves; news is broadcast blue; the board is black and gold.
- **The words appear in step with the voice.** A brand lands, then its tagline lights up word by word as it is said. Longer ads show one line at a time, each scrolling up as the next arrives. With no recording the words arrive at reading pace.
- **Every fifth slot is news or the WarFlying Leadership Board**, turn about. News is only the owner's own reports, and only ones whose story has already happened for that player; with none, it is always the board.
- **The board shows only the top five and changes every week, the same for every player.** #1 is always one of the owner's handles. A player who gets in is shown among the five; the fifth drops off.
- **Sound comes from the screen:** louder as you walk up, to the left or right of you as you turn. Only one screen ever talks at a time (the one heard best); the nearest two hum quietly; a short chime marks a new ad. Nothing is said in a checkpoint, indoors, during a conversation, in a menu, or while the radio's Relay is talking.
- **Meridian's station screens** have the same look and housings. What they say is unchanged, and they are still silent (the radio carries the Relay's voice).
- **The device's WarFlying app and the Mission Log** show the same weekly five, under the heading WARFLYING LEADERSHIP BOARD. The app's send button now reads **SUBMIT SCANS**, as the owner's ad says.

## Where the screens are, and what each area plays

| Area | Screens | Plays |
|---|---|---|
| Old Town (Main Street) | wall screens and street stands where the old posters were | food & beverages, dating & entertainment, black-market tech, cybernetics, housing, pro-WarFlying, The Darknet District apparel |
| The Port | one big screen on its own steel legs at the pad's north edge and one stand by the passage (new: the Port had no posters) | transport, housing, healthcare, the owner's ship-equipment ads, police recruitment, pro-WarFlying |
| The Avenue, middle | where the old posters were | everything except black-market tech, plus government announcements |
| The Avenue, Function Gate end (west of x = 36) | where the old posters were | corporate propaganda, government announcements, healthcare. **No Darknet District ads.** |
| The Avenue, East Gate end (east of x = 106) | **none** | the road to the Temple stays quiet |
| In or within 3 m of any checkpoint | **none** | |
| Zen Zephyr Temple, Corporate District | **none** (nothing was added to either) | |
| The Darknet District, Milked, NULL | untouched | the District's own silent anti-WarFlying screens are as they were |

This table is **proposed, not confirmed by the owner**. It is plain data so he can change it.

Left as they were: The Function's "civic notice" poster (silent, same place, same picture), the far skyline's giant posters, the District's own posters, the VR suite's window and the device's News feed (these still use the 12 old Tessaly brand posters from `ad-art.js`; none of them is voiced).

## What speaks today and what is silent

| | Today |
|---|---|
| The owner's seven space-station ads (thrusters, shields, missile lock, personal defence, District apparel, two police ads) | **spoken**, with the existing recordings in the provisional voices |
| The owner's three news reports | **spoken** when they come round (existing recordings, provisional voice) |
| The 47 brand ads, the 7 government announcements, the 3 pro-WarFlying ads | **silent**: shown with timed captions |
| The board's "#1" callout (a handle, or "a new number one") | **silent**: shown |
| The Function | no voice, no content |

Nothing new was recorded. See the audition plan for what the owner listens to and what is recorded after he picks.

## How to change things

All of it is in **`void-runner/ad-screens-data.js`** unless noted. After any change: bump `BUILD` in `void-runner-sw.js`, run `npm test`.

- **Add an ad** (only with the owner's words): add one line to `ADS`: `{id:'food-new-thing',cat:'food',brand:'New Thing™',line:'His tagline.'}`. An announcement has no `brand`. A longer ad is `{id, cat, title, lines:[...]}`. It appears in every area whose list contains that category. `tests/ad-screens.test.cjs` compares `ADS` with the owner's document word for word, so add the line to `docs/void-runner/design-source/12-street-advertisements-owner.md` too.
- **Change what an area plays:** edit the `cats` list of that area in `ZONES`.
- **Move the edges of the Function Gate end or the East Gate quiet stretch:** the two rectangles at the top of `AREAS` (street metres, x from west to east). `zone:null` means no screen at all.
- **Make an area silent:** `speaks:false` on its entry in `ZONES`.
- **Add a screen by hand:** one entry in `PLACES` (quarter, `wall` or `kiosk`, position, the way it faces).
- **Street-level screens (20 Nov 2026):** no longer stand at the kerb. Each hangs flat on the building wall behind its old spot (`MOUNT`: 1.2 x 1.8 m, 75% of the old stand's picture, bottom edge 2.8 m up, the awning cut round it), beside the shop sign and clear of the street doors (`mountOffset`; none where nothing fits). Of the street screens a third are thinned out where they bunch up (`KEEP_SHARE`, `thin()`, deterministic). The hand-placed `PLACES` are not thinned or moved.
- **How often news or the board comes round:** `EVERY` (5).
- **How long a silent line stays up:** `TIMING`.
- **Eras (the lore timeline):** any ad can carry `era:'name'` (or a list). It then runs only when `ERA` is that name; an ad without `era` always runs. `ERA` is `null` today and **no eras exist**: none was invented. When the owner defines them, set `ERA` from the save (one line) and tag the ads.
- **A new category:** an entry in `CATEGORIES` with a `look`, and a look of that name in `LOOKS` in `void-runner/ad-screens.js` (colours, lettering, a background and an emblem; copy the nearest one).
- **Which voice reads a category:** the `speaker` of the category (a slot in `tools/audio/npc-voice-registry.json`). Recording is off until `RECORD` is switched on (audition plan).
- **The board's handles:** `void-runner/warflying-board.js`. `HANDLES` is the owner's list, verbatim. The generator's word lists are `FIRST`, `SECOND` and `PLAIN`.

## The weekly board, exactly

- The week is the ISO week (Monday 00:00 UTC). Everything is worked out from the week's name (for example `2026-W47`), so every player gets the same five with no server, and nothing is saved.
- #1: one of the owner's 57 handles, never the same two weeks running, always clearly ahead of the other four.
- #2 to #5: mostly from the generator (two words run together, about half ending in two digits like a login handle, some plain hobbyist handles), sometimes one of the owner's.
- During the week the lower four pick up the odd point at set moments, so the owner's radio commentary ("THAT SINGLE POINT HAS MOVED {NAME} INTO {RANK} PLACE!", the comeback, the new contender) still has real changes to report. Only handles from the owner's list are ever moved that way, because only those can be recorded.
- Scores are on the player's own scale (one point per unique signal) and stay below the number of signals that exist, so a thorough player can take #1. Then the board's voice line is "a new number one" and the screen shows the player's handle (their account's, or YOU).
- **Old saves:** nothing to migrate. The old five rivals (GhostVector and the others) were never saved as such; the Relay's saved "last board seen" is just names and points, the save server accepts the new handles unchanged (a test covers it), and a board saved in another week is simply not compared.

## How it is built

| File | What it is |
|---|---|
| `void-runner/ad-screens-data.js` | PURE DATA AND RULES. The owner's ads, the categories, the location table, the every-fifth rule, eras, timings. Tested: `tests/ad-screens.test.cjs`. |
| `void-runner/warflying-board.js` | PURE RULES. The weekly five, the handle generator, the player's place. Tested: `tests/warflying-board.test.cjs`. |
| `void-runner/ad-screens.js` | The looks (one painter for tall street screens and wide station screens), the housings, the feeds, the sound. |
| `void-runner/neochinatown.js` | Puts a screen where each street poster stood (`streetAd`), keeps The Function's poster, ticks and disposes the screens. |
| `void-runner/relay-screens.js` | Meridian's screens, drawn with the same looks and housings. |
| `void-runner/warflying-scan.js`, `relay-radio.js`, `warflying-scanner.js`, `personal-device.js` | Use the weekly board. |
| `void-runner/voice-clips.js` | A playing broadcast clip now reports its length and progress, so captions keep step. |

**Performance design.** A feed is one programme, one canvas texture and one material, shared by every screen showing it; all of a feed's pictures are merged into one mesh, and every housing part merges with the others of its material (four materials for all the housings of a quarter). Low has one feed per area at 384 x 576, redrawn 6 times a second; Medium and up have two per area (one at the Function Gate end) at 512 x 768, 10 to 12 times a second. A feed is redrawn only while one of its screens is within range, facing the player and not behind the camera. Everything is disposed with the quarter.

## Measured

Same machine and method before (`main`, build `2026-11-16-quarters-1`) and after, 1280 by 720, bundled Chromium with the software renderer. **These are counts of what the game asks the graphics card to do, not frame rates**; nobody has timed this on a real graphics card. "Pictures" is every texture alive in the scene.

| Where | Draw calls, Low | Pictures, Low | Draw calls, Medium | Pictures, Medium | Screens there | Animated feeds (Low / Medium) |
|---|---|---|---|---|---|---|
| Main Street middle, looking south (Old Town) | 202 → 194 | 305 → 306 | 423 → 415 | 372 → 369 | 12 | 1 / 2 |
| The Port pad, at the street spawn | 108 → 114 | 191 → 193 | 227 → 239 | 229 → 231 | 2 (new) | 1 / 2 |
| The Avenue junction, looking west | 206 → 182 | 240 → 239 | 471 → 451 | 292 → 299 | 22 | 2 / 3 |

Plainly: the screens cost nothing extra to draw on Main Street and the Avenue (slightly less: the old posters were separate objects, the new pictures are one merged object per feed). The Port gained two screens it did not have, for about 6 to 12 draw calls. What is new is the repainting: one to three small canvases, a few times a second, only while a screen is near and in view. The painting itself was not timed on real hardware.


## Checked

- `npm test`: all pass except the known local-only "ava: preview missing" (new: `tests/ad-screens.test.cjs`, `tests/warflying-board.test.cjs`; updated: `warflying-scan`, `relay`). They cover: the owner's ads word for word against his document, the three pro-WarFlying ads, the every-fifth rule, the location table and the quiet stretches, eras, news only from the owner's non-draft reports, the board (same for everyone in a week, different next week, #1 always the owner's and never overtaken, only five shown, "a new number one"), the generator (shape, share ending in two digits, nothing from a banned-word list, no overlap with the owner's list), and that only the owner's handles are ever named by the radio.
- `python3 -m unittest tests.test_story_save tests.test_progression_save tests.test_warflying_save` (with Flask installed): pass, with a new test that the weekly board's rows survive the save server. `void_runner_api.py` needed no change.
- **In the running game** (bundled Chromium, software renderer; Low for everything, Medium for Old Town and the counts):
  - Looked at every category's template on a real street screen, the board, a news slide, wall screens and street stands in each quarter, the Port's new screens, both ends of the Avenue, and Meridian's hall and corridor screens. Sheets are listed in the hand-over report.
  - Eight frames of one ad taken 0.65 s apart: the picture moves (the canvas was repainted 11 times across them and the words arrive).
  - Location rules, counted in the built scene: no screen east of x = 106 on the Avenue; none in or within 3 m of a checkpoint; the Function Gate end's screens carry only corporate, government and healthcare; Old Town 12 screens, the Port 2, the Avenue 22; The Function's poster still stands where it stood.
  - Sound, by reading the audio graph (it cannot be heard on this machine): standing 3 m in front of a Port stand with the owner's shield ad on, a recording plays through a gain and a left/right panner into the Voice channel at full level, centred; the picture's progress is the recording's own progress; with the screen to the right the pan target is +1 and to the left -1; at 12 m the level is 0.24; across 40 samples never more than one recording was playing; the ad went on to its next lines by itself; an ad with no recording (DeathCab) played no sound and held for its 8 s; the hum was on for the nearest screen in the Port's tone; inside the Customs lane the voice level and both hums were 0.
  - No page errors in any run.
- `STABILIZATION_SMOKE=1 BROWSER_CHANNEL=chromium node tests/stabilization-browser.cjs`: **could not be run to the end on this machine.** It passed its three Meridian visits (the restyled screens are built and disposed three times with the same object, picture and material counts each time), the Old Town crowd check and the VR forest, then timed out at the step that reloads the page after an interrupted VR session (a 90-second wait). Unchanged `main` times out at exactly the same step here, so it is this machine's speed, not this change; CI is the real check.


## Not done, and questions for the owner

- **Not heard by anyone.** Levels, panning, timing and "one voice at a time" were checked by reading the audio graph. Whether the voice effect, the hum and the chimes sound good is for the owner's ears. They are easy to turn down: `ZONE_SOUND` and `CHIMES` in `ad-screens.js`.
- **No real graphics card.** Counts are before/after on a software renderer; the cost of repainting the canvases was not timed on real hardware.
- **Medium was looked at less than Low** (one Old Town pass; its first picture was taken while the scene was still fading in).
- **The location table is a proposal.** The owner has not confirmed which category plays where.
- **News on the street uses the existing provisional news voice.** The brief allowed the seven ad recordings; the three news reports' recordings are the same kind of existing clip and already play on the radio, so they play here too. One line in `ad-screens-data.js` (`slide()`: set `say` to null for news) silences them if the owner prefers.
- **Meridian's screens are still silent**, as before. The owner's note says the station ads should get voices too; the radio already speaks them. Giving the station screens the street's positional sound is a small follow-up, not done here because the brief said the stations' content and behaviour stay.
- **A second reader per category** (so ads are not always the same voice) is not built: there is no second voice until the audition.
- **The far skyline's giant posters, the District's own posters, the VR suite window and the device's News feed still show the 12 old Tessaly brands** (silent, static). Say if any of those should go.
- **The generator's taste.** Twenty samples are in the hand-over report for the owner to vet; the word lists are short and easy to edit.
- **Eras:** the tag exists; no era was invented.
- **A player's name on the board** is their account handle (or YOU). It is not filtered beyond what the account system already allows.
- **Corporate District and Temple** got nothing new. If the Corporate District should have its own propaganda screens later, the `corporate` zone's programme can be reused there.


## 6 Dec 2026: different words and voices on every board (build `2026-12-06-ad-boards-1`)

The owner: the advertisement boards "should have different scrolling text and voices".
- **Text:** each board now runs its own programme (`TIER.feeds` in `ad-screens.js`: Low 6, Medium 12, High 16 per area; before, every board in an area shared one of two). Boards start at different points. Repaints are capped by `TIER.paints` a second over the boards in view, so the cost stays flat.
- **Voices:** a category lists its `speakers` in `ad-screens-data.js`; `reader(ad)` gives each ad one of them in turn. Seven new provisional Kokoro readers (`ad-reader-*`, `government-announcer`) are in `npc-voice-registry.json`; the owner picks or changes them by ear in the audition tool.
- **Recorded:** `RECORD.ads` is now on. All 74 brand, announcement and WarFlying lines were rendered offline with Kokoro (free, under 1 MB). `speak` (see `speakText`) only changes how the engine reads a line (no trademark sign, "dot E X E"); the words shown are the owner's, unchanged. The board handles are still not recorded (`RECORD.board` false).
- `node tools/audio/extract-lines.cjs --only ad-screens-data.js` adds just these lines; a full run still drops older entries (see the audition doc).
- Restrictions added/removed: none. Not heard by ear here (software machine).

## 6 Dec 2026 (later): pro-WarFlying ads, one voice, every board
- The owner: WarFlying ads "will be shown everywhere currently in the game", voice https://elevenlabs.io/voices/DduhIyyKkOosbP8VefhP ("David - Sports Arena Announcer"). They now play in every zone including the Function Gate end (that restriction is removed; its test is updated). Quays have no screens yet.
- Speaker `warflying-ad` (not in the Kokoro registry). Clips live in `extra/manifest.json`, registered by `node tools/audio/warflying-ads-import.cjs --clips <folder>` (files `wfad-01`..`wfad-20`; `--list` prints the numbered lines). The Kokoro stand-in clips of these ads were removed. Until the 20 clips are imported these ads show timed captions only.
- All 20 lines are recorded (ElevenLabs eleven_v4, flow mmZmuLK4MXuji3Flhw1m, about 800 credits) and imported (`extra/wfad-01..20.ogg`, 324 KB). They play everywhere there is a screen.
- Sound between boards (levels, how often a second voice joins, how a leader is chosen) is parked for the owner to work through later.

## 6 Dec 2026 (sound rules): rotation, no repeats, always one voice, sometimes two
The owner: all ads "play in rotation, something randomized. But no two screens near the other will play the same one at the same time. In NeoChinatown and [Tessaly] System I always want one to be heard, sometimes two. The sound level will be lower based on how close the player is."
- **Random rotation:** each board's order is re-shuffled every round (`f.salt` in `createFeed`/`nextSlide`) and each board starts at a random place. The shuffle still spreads categories evenly.
- **No same ad twice at once:** when a board picks its next ad it steps past any ad or news report another board in the street is showing right now (`f.peers`). The leaderboard slot may repeat.
- **Voices:** two channels (`audio.voices`). The nearest board talks; (7 Dec 2026, owner) one board is always heard; within `NEAR_M` (6 m) of one and standing still, only that board; once you walk (`WALK_MPS`, for `WALK_ON` s) the next nearest joins it, and it leaves `WALK_OFF` s after you stop. A channel's loudness follows the board's distance; beyond range it stays at `VOICE_FLOOR` (.06), so one board is always faintly heard out on the street. Each ad has its reader's own voice, so the two voices differ.
- **Still quiet (unchanged, owner's earlier rule):** checkpoint lanes, indoors, conversations, menus, the radio's Relay speaking. `loudness()` only allows NeoChinatown streets and alleys today; the Quays and other Tessaly System places need this one function widened when their screens exist.
- Tuning: `VOICE_FLOOR`, `NEAR_M`, `WALK_MPS`, `WALK_ON`, `WALK_OFF` at the top of the sound section of `ad-screens.js`.

## 6 Dec 2026: food ads and news stories voiced (owner-chosen ElevenLabs voices)
- Food: all 8 ads read by one voice, Jon - Social Media & Ads (`sd63ZkbzEI8aQTTWX7VK`), speaker `food-ad`; clips via `tools/audio/food-ads-import.cjs`.
- News: the three stories use `NEWS_VOICE` in `ad-screens-data.js` (Russian, English, Mandarin); clips via `tools/audio/news-voices-import.cjs`. Boards show the English text.
- Cybernetic enhancements: all 7 ads read by Russell - Dramatic British TV (`NYC9WEgkq1u4jiqBseQ9`), speaker `cyber-ad`; clips via `tools/audio/cyber-ads-import.cjs`.
- Corporate propaganda: all 7 ads read by Jerry B. - Professional AI Assistant (`rSCy45jxNeuvjsxuOKbl`), speaker `corporate-ad`; clips via `tools/audio/corporate-ads-import.cjs`.
- Healthcare: all 6 ads read by Viktoria - Business Excellence (`tiq5i5xgbt0ucBmI9CTU`), speaker `health-ad`; clips via `tools/audio/health-ads-import.cjs`.
- Government announcements: all 7 read by Spector - Awesome bass voice for everything (`fhEKxEVaYaowRzjwfh6b`), speaker `government-ad`; clips via `tools/audio/government-ads-import.cjs`.
- Dating & entertainment: all 7 ads read by Jenna - Warm, Soft, and Sultry (`qFjcP4hHD9WIdODvuJOJ`), speaker `dating-ad`; clips via `tools/audio/dating-ads-import.cjs`.
- Technology & black-market: all 7 ads read by Henry - Deep, Professional, and Soothing (`pVnrL6sighQX7hVz89cp`), speaker `tech-ad`; clips via `tools/audio/tech-ads-import.cjs`.
- Still on stand-in voices: housing (4 ads) and transport (1 ad).

## 7 Dec 2026: the nightclub campaigns, Hardwired and Plug & Play (Low Quay and High Quay)
The owner's briefs, word for word: `docs/void-runner/design-source/13-nightclub-advertisements-owner.md`. **Permanent: Hardwired is the MALE dancer club, Plug & Play the FEMALE dancer club. Do not reverse them.**

**What plays.** 36 ads (`CLUB_LINES` in `ad-screens-data.js`): Hardwired `hw-01`..`hw-15` and `hw-long-1`..`3`, Plug & Play `pp-01`..`pp-15` and `pp-long-1`..`3`. They show **only** in Low Quay and High Quay (zones `lowquay` and `highquay`). Every other place keeps its old even rotation and its old ads.

**Weighting.** The quays use `weightedProgramme()`: Hardwired 32.5 %, Plug & Play 32.5 %, everything else 35 % (news and the board included). The draw is weighted random, never the same ad twice running, never the same group twice running where another can play, and each board runs its own seed so boards are staggered. Change the shares with `VoidAdData.setWeights('lowquay',{hardwired:.4,plugplay:.3})`; they are saved in the browser.

**Per-ad editing.** `VoidAdData.setOverride(id,{...})` (saved locally; `clearOverride(id)` undoes it) can change `title`, `venue`, `speaker` (voice slot), `lines` (script), `prompt`, `comp` (procedural fallback layout), `hold` (duration), `weight`, `places`, `gain` (volume) and `enabled`. The audio file is the `file` of the line in `assets/audio/voice/extra/manifest.json`.

**Voices (ElevenLabs, model eleven_v4; the `[tags]` were sent as performance directions and are not spoken or shown):**

| Slot | Role | ElevenLabs voice | Voice ID |
|---|---|---|---|
| `hw-m1` | Masculine announcer | Desmond - Trailer & Ad Voice | `2cW6cjkWenOhW7QrnJbJ` |
| `hw-f1` | Mischievous female announcer | Jackie - Sultry, sassy, & Soulful | `PhMfR7GeFidQPO3z2YAq` |
| `hw-m2` | Corporate parody announcer | Maxim - Premium Commercial | `hkUnTG0YYap6OZmibro1` |
| `pp-f1` | Seductive female announcer | Valerie - Sultry, Seductive, Romantic | `7kTHQRfmpeNlB1V4xfvV` |
| `pp-f2` | Energetic female announcer | Elaris - bright, high, clear | `J0KADMibqki6Kui5EyUc` |
| `pp-m1` | Corporate parody announcer | Noah - Engaging American Ads & News Pro | `eY7L7u95SA4iCJN5wCSV` |

Clips: `void-runner/assets/audio/voice/extra/club-<ad id>.ogg` (36 files, 1.2 MB, Opus 48 kb/s, loudness-normalised to -18 LUFS), registered in `extra/manifest.json` by `tools/audio/quay-clubs-ads-import.cjs --clips <folder>` (`--list` prints each ad's slot, prompt and spoken line). Generation used about 3,083 ElevenLabs credits for the clips and 91 for a transcription check. Reuse the clips; nothing needs generating again.

**Pictures (2D only).** Each short ad has one poster; each long ad has three that change as the voice reaches the cue words in `CLUB_CUES`. The posters show each club's **own** dancers (`CLUB_CAST`; Hardwired's are the west windows' dancers plus Ike and Rook, Plug & Play's the east windows' plus Lil Pinky and Peony). They were made offline: the licensed dancer models were rendered once in Babylon (headless Chromium) in poses from their own pole routines, then laid out with ordinary 2D graphic design (type, panels, warning labels, spec sheets). No AI image generation was used and no new models were made.
- Runtime images: 48 WebP files at 512×768, 1.55 MB in total (largest 49 KB), in the **private** repo `Smartsec916/void-runner-licensed-assets` at `void-runner/assets/ads/clubs/`. The Pages build copies them into the site, and the site is mirrored to R2 (`assets.thedarknetdistrict.com`) like every other asset. They are not in this public repo (`.gitignore`), because they show licensed models.
- Masters (1366×2048 WebP, 22 MB), the contact sheet, and the render/compose tools are in the private repo under `ad-masters/clubs/` (not published).
- In the game (`ad-screens.js` `posterSlide`): the poster is drawn into the board's existing canvas with a slow push-in, a venue-coloured sheen, a rare power dip (Hardwired) or glitch line (Plug & Play), and the spoken words as captions in step with the voice. Images load only when a board shows the ad; at most 10 are kept decoded (`ART_KEEP`). If an image is missing, the board falls back to the procedural Hardwired / Plug & Play look. No character model, skeleton, animation, render camera or video is loaded for a screen.

**Where the screens are** (`PLACES`, quarter `lowquay` / `highquay`; built by `VoidAdScreens.quay()` from `low-quay-city.js` and `high-quay.js`, with parts merged per material: 14 meshes for 10 screens):
- Low Quay (10, 5 m wide, bottom edge 7 m+ up): six on the inner blocks' main-walk faces (`lq-walk-*`), two on the canal faces (`lq-canal-*`), two on the food-court walls (`lq-court-*`). **None on the side passages where the dancers' windows are**, nor beside or above them (checked by `tests/quay-club-ads.test.cjs`).
- High Quay (10, 6 m wide, 16 m up): five on tower faces along the central avenue (`hq-avenue-*`) and five along the cross street (`hq-cross-*`), above every shop front, door and sign.

**Sound.** Same two-channel rules as NeoChinatown; `loudness()` now also allows Low Quay's city (`low-quay-city`) and High Quay (`high-quay-tech`). Screens fall silent in conversations (`VoidConversationUI.isOpen`), mission speech and Relay broadcasts, and drop to 35 % while voice chat is active. The quays' posters are lit 25 % brighter than NeoChinatown's because the streets are darker.

**Restrictions added (source):** club ads only in Low Quay and High Quay; no screens on dancer passages; posters only show their own club's dancers (all three are the owner's 7 Dec 2026 briefs). **Kept:** no ads near the Zen Zephyr Temple; WarFlying ads on every screen; no two nearby screens show the same ad.

## 7 Dec 2026 (later): two voices while walking, and voices carry farther
The owner: "It seems you can only hear one at a time and can you make each screens sound go a little farther."
- **Farther:** `VOICE_RANGE` is now wall 52 m, kiosk and street-level mount 27 m, panel 16 m (was 38 / 20 / 20 / 12). The fall-off curve is unchanged, so every board is louder at any given distance and is heard from further away.
- **Two at once while walking:** two things kept the second voice silent.
  - Passing within `NEAR_M` (6 m) of any board shut it off, and on a street lined with boards that is nearly all the time. Now the "only the board you are right next to" rule applies only when you stand still.
  - A board that became the second voice had to finish showing its current line silently before it could speak, often 5 to 20 seconds, by which time you had walked on. Now it starts that line again, spoken (`wake()` in `ad-screens.js`).

## 7 Dec 2026: Lil Pinky's building-sized hologram over the North Gate

The owner: "turn [Lil Pinky] into a building sized hologram, maybe using code for the graphic. Put her over the security vestibule between Old Town and the next area to the north. Seen from both areas." Later the same day: "make her slightly more transparent".

- **Where:** on the roof of the building bridged over the North Gate (A2, Old Town ↔ The Avenue), standing on a projector drum at 25.3 m. She is 28 m tall, head at about 54 m. The gate is built whole in both quarters, so she is too. The figure turns on its upright axis to face whoever looks, so she reads from Main Street in Old Town and from The Avenue. From directly under the bridge on The Avenue the building hides her.
- **The picture:** made the same way as the club posters. Her licensed model was rendered once, offline, in headless Chromium: a 9.4-second stretch of her own pole routine (from 54.6 s; chosen because it loops with the least jump and she is standing). That's 113 frames at 12 a second, with the last 10 crossfaded into the loop's start, packed into one 3920×4032 WebP (0.9 MB). No AI generation, no new model, and nothing in the game loads a model, skeleton or animation for her.
- **The hologram look is code** (`gate-hologram.js`, one shader): crossfades between frames, pink tint with cyan towards the top and on her edges, scanlines, a rising sweep, flicker with a rare dip, colour fringing, the odd glitch band (halved on Low), and additive light.
- **Settings** (`HOLOGRAMS` in `gate-hologram.js`): position, roof height, height, `opacity` (.56; was .8 before the owner asked for more transparency), tint, power, glitch, `enabled`.
- **Private art:** the sheet is a render of a licensed model, so it lives in the private asset repository (`void-runner/assets/ads/holo/lil-pinky.webp`) and is published by the Pages build, like the posters. It is ignored in this repository. The renderer and loop finder are under `ad-masters/holo/` there. If the sheet is missing, the projector still stands and nothing is drawn above it.
- **Restrictions:** none added.
