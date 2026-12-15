# City visits and local news · 14 December 2026

## M009 facility patrol and countdown

15 December 2026 · Ghost in the Network · development build

- Original issue reproduced with a four-metre lobby patrol, a metal plate behind the window and a scrolling diagnostic display without remaining time. Local comparison captures are work/m9-before-door.jpg and work/m9-before-timer.jpg.
- The west records office and east storeroom extend the patrol. The four lobby doors have clear panes, a closer opening distance for the player and a shorter cross-traffic trigger on the north and south sides. The existing security room connects to storage. Other interiors retain their original ranges and timing.
- A first route caught a door frame. The revised turns passed repeated collision checks at simulated 10, 24, 30, 60 and 120 Hz. These checks use proximity and open solids. The browser additionally exercises the moving leaves. A separate close camera setup placed the guest in the patrol's path and lost the run. The final room captures moved the camera alone.
- Chrome guest sessions used the Alpha 1.726 shell, local code and styles, with account and multiplayer traffic blocked. Earlier travel, location and exterior access were staged. On High and Low the guest entered through the maintenance door, watched the robot, walked to the servers using W during the storage visit, started the timer with E, backed away to cancel, restarted and finished. The test positioned the guest at individual interactions and invoked the rack, terminal and exit handlers. BR-04, remote access and M009 completion in the Corporate District were confirmed. A further High run walked back through both doors using W while the patrol visited records.
- The timer uses active mission time. Hidden tabs pause it. A canceled attempt starts fresh. The objective specifies proximity to the panel. Reviewed notification spacing with an Iris call at 1024×600, 1280×720 and 1366×768. Local captures include work/m9-final-window.jpg, work/m9-low-records.jpg, work/m9-low-stores.jpg, work/m9-low-panel.jpg and work/m9-low-small.jpg.
- Full regression run via node --test tests/*.test.cjs passed 2,723 with zero failures. Three private model checks skipped. The sliding door tests now cover the observation trigger exception alongside the unchanged defaults.
- This is targeted desktop automation. Full campaign play from a normal save, release gates, multiplayer and physical VR remain unverified.

## Residency and player state

Use tests/emulator-browser-account.cjs with --rendered --residency and --residency-city=high, low or neo. Run only with Auth and Firestore on loopback and the demo project. These Chrome runs used the installed executable and the project's isolated local Flask bridge. Both character profiles are disposable. The test advances the visit to High Quay after clearing the real pod gate, then samples movement and uses the desk. It does not fly the entire campaign.

- High Quay passed map selection, card issue, reload, Continue, flat, hall and street with the earlier harness. The newer first-frame dock assertion ran for the other cities.
- Low Quay passed the same route with the chart check (city-low.log).
- NeoChinatown initially returned to the Quays with Awakening still active. This is intentional. The new test checks this, then prepares a second idle save by marking acquired missions complete in the test profile. It initially caught a real fault. After entering walking mode, the ship was still at Low Quay until the end of the door fade. 7c439750d commits the dock in the existing entered callback. The repeat verified both returns and the street exit (city-neo.log). The internal chart key for Tessaly remains sol.
- Seven focused JS tests include the first-frame regression and rollback on failed entry. Repeat on slower devices and under disconnect. Confirm unauthorized access with a second player at these same addresses and re-enter by key before production.

## Audit of the existing encounter catalog

Use node tools/audio/audit-encounter-assignments.cjs with the path to an unmodified GET /chance-encounters response. Without a path it examines only seeds. The public read and the row-level metadata report are in work/first/encounters-public.json and assignment-review.json. Do not replace server snapshots with seeds.

| Graph | Dialogue | Spectator lines | Voice evidence |
| --- | ---: | ---: | --- |
| Street Tacos | 99 | 24 | 12 linked takes, 111 matching library files |
| Street Meat (Between the Buns) | 49 | 32 | 81 matching library files |
| No Strings | 131 | 0 | 131 matching library files |
| Cherry Byte | 16 | 0 | 16 linked walk lines |

All 351 entries have cast IDs. None of the shared seed IDs changed speaker or text. Matching a file or reference does not validate its sound, interpretation, tags, lip timing or pose.

Street Tacos has fifteen additions in the live graph. Six are child actions. Looking only at top-level playlists misses all six. Following their parent links yields seven actions for Sugar in each position. Spice has zero dedicated actions at index 0 and one at index 1. The latter names Bottom, but the role described may be the actor's rather than the player's. Verify both viewpoints in the pose preview before moving it. That row and two child actions lack attachments but match the locked voices' local library files. No blind label reversal, live editor write, asset rename or regeneration was made.

The editor displays actor and player clip IDs separately and flags missing, changed and cross-speaker takes. A warning to check the library is advisory. The installed Chrome editor test passed draft playback, selection, drag/drop, random returns, cancellation and reload. The cached phoneme runtime used the same installer revision as CI. The table and its props and collision were removed from these four visit layouts. Twenty combinations of housing style and encounter were checked for preserved interactions and all other collision solids. Direct visual clearance, pathing, animation, expression and voice checks across every branch remain open. Check the guest invitation and both of Cherry's supporting routes separately.

## Relay and ambient speech

The existing Relay separates factual events from reports. Its general audience previously omitted Stale. The radio still uses the existing location policy. The District remains sealed. Ordinary reports now reach the Quays and Function coverage includes Stale. Regional stations retain their own territory.

The local Chrome probe used a prepared Quays save, overrode the scheduler to play the existing station-door report, and fixed the reaction probability and selection to exercise a rare path. The recording completed after 15.76 seconds. The harness observed Venn then Sola via their own diner nodes. See hear-live.log and relay-evidence.png. This is one deterministic rendered case. It does not prove natural frequency, heard stereo quality, facial motion, propagation through walls or network synchronization. The unit suite covers interruption, mute, missed opening, departure, expiry, cooldown and a second story.

Four alternative Nexus scripts live in tools/audio/quay-relay-drafts.json. The runtime catalog includes only the original recorded scripts. The automated clip check caught eight absent takes during development. Do not spend against the residency approval for this work. Prepare approved presenter takes, align replies and verify timing before promotion. The court's additional diner exchanges use the existing speech fallback. Expansion hooks, routes and narrative stay out of this branch.

## Flight audit starting points

| System | Observed in source | Still to verify or build |
| --- | --- | --- |
| Comms | comms.js has regional flags and a separate WarFlying upload policy | Authoritative infrastructure records, physical models, restoration, local outages and UI |
| Travel | universe.js classifies 14 s local and 28 s interstellar. warp.js integrates policy time. | Equipment effects, regulated and remote route choices, in-flight clocks, passage through gates |
| Patrol | police-patrol.js and police-patrols.js retain logic and drawing code. The configured mission is null. | Check all other callers, patrol bases, jurisdiction, operational inspections and recovery |
| Traffic and cargo | Existing flight, cargo and story scripts need a cross-check against save validation | Playability of piracy, illicit cargo, enforcement, alternate routes, reputation and shared defense jobs |

Treat this as an initial source inventory. No flight addition, rendered satellite, encounter-wide approval or private world release is implied.
