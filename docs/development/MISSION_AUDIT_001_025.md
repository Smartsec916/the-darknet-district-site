# Mission audit: Missions 001 to 025

**12 Dec 2026. Branch `claude/laughing-goodall-vx2pw7`. Nothing here is merged or deployed.**

Asked for after the Mission 006 fault (the lobby vanished after the elevator ride down). The question was: is there anything else like it, and is there any step in Missions 001 to 025 that cannot be finished or has no guidance?

**Short answer.**

- **No second fault of the Mission 006 kind was found.** Every mission was started and played in a real browser. Across every change of place, with the mission's people and robots loaded, there were no frame errors and the game never went to its recovery state.
- **Ten other faults were found and fixed.** One is in a shipped mission (Mission 011's arrow led to the wrong place). One is on this branch only and would have blocked High Quay (the SIT prompt). Three were in the Developer Tools test session, which is where you test missions. The other five were missing or wrong guidance, mostly in Missions 017 to 024.
- **All 25 missions were played to their end.** How each was played is in the table. What was not checked is listed at the bottom.

## How the missions were played

Headless Chromium with software rendering, against the local game, through Developer Tools → Test & Jump To → the mission's own test session. One browser per run. A counter watched for the `[VOID frame]` error and for the recovery state the whole time.

Three ways of driving the game were used. The table says which:

- **Arrow** means the yellow guide was followed: the player was put on the yellow waypoint, the thing standing on it was used, and the yellow-marked buttons were clicked. A step played this way proves the guidance leads to something usable.
- **Placed** means the player was put where the step happens (a room, a person, a quarter) without following the arrow, and the game's own interaction then ran. The mission engine did the work; the walk there was not tested.
- **Flown** means a script steered the ship with the game's own flight controls (mouse steering, the warp key). Approaches to scan contacts used Dev Tools' own "put the ship near this contact".

No step was ticked by setting a flag. Two things were helped by hand before the fixes, and repeated without help after them: Mission 011's evidence and its two-hour wait.

## The missions

| No. | Title | How it starts | How far the browser run got | Floors and armed people | Faults | Guidance gaps left |
|---|---|---|---|---|---|---|
| 001 | Awakening | Leaving the Sleeping Pod | **To the end** in a fresh test session: wake card, E leaves the pod, the KeyMap opens, K closes it, Admin's call, arrow to Admin, the marked choice, done. | None | Test session did not open in the pod, so the mission could not start (**fixed**). The choice "Receive Admin's introduction" had no yellow mark (**fixed**). | None. Admin's introduction is still your line to write; the game hides the placeholder. |
| 002 | Eyes on the Street | Talk to Admin | **To the end** (placed). The real V1 camera took the photo; Messages was driven by the yellow marks (conversation, ATTACH, photo, SEND). | None | None | A photo with only one of the two people saves but does not count; the step says "Photograph the target". |
| 003 | Corporate Connections | Talk to Admin | **To the end** (placed). Milked's front doors and vestibule were walked in and out. | None | None | None |
| 004 | A Promising Investment | Fish's call, 120 in-game minutes of play after leaving Milked | **To the end** (placed). Tunnel stairs, tea room, stand near, overhear, REPORT TO FISH. The wait was skipped by hand in this run. | Two mission people in the tea room; stairs up and down with them loaded: clean. | Could never start in a test session (**fixed**, see the clock). | None |
| 005 | Behind Closed Doors | Iris's call, 20 in-game minutes after 004 | **To the end**. Inside the building by arrow: street door, hallway, access panel (6 s), flat, computer, COPY TO V1, two doors out, REPORT TO ADMIN. | None | Same start fault as 004 (**fixed**). | None |
| 006 | Hostile Takeover | Notification | **To the end**, with all three calls. | **Elevator up and down twice at the early step and twice at the leave step**, robot and rifle loaded each time. Seen by the robot at the leave step: alarm, shot down, GET UP, lobby rebuilt. All clean. | None (the fix of 11 Dec holds). | None |
| 007 | The House Always Wins | Iris's call | **To the end** (placed). Overhear, real camera photo, the tail walked his whole route, entrance photo, REPORT TO IRIS. | Five mission people in the fight pit; stairs up and down twice with them loaded: clean. | None | None |
| 008 | Private Network | Notification | **To the end**. Inside by arrow: both computers, the junction panel, two COPY TO V1, the exit. | None | None | None |
| 009 | Ghost in the Network | Notification | **To the end** (placed to the server room). Walked through the Function Gate, keypad hack, 20-second hack, terminal, core, exit. | **Two guards. In and out of the facility three times at the early step** with the Corporate District's eight robots loaded. Seen by a guard: put back outside. Left by the gate and by taxi. All clean. | None | None |
| 010 | The Price of Admission | 60 in-game minutes after 009 | **To the end** in a test session, with no help: it started by itself, OPEN REMOTE FEED, the whole ceremony, recording saved, Admin's call. | None | Could never start in a test session (**fixed**). | None |
| 011 | Leverage | Notification | **To the end** in a fresh test session, with no help: meeting room, HAND OVER TO ADMIN, the two-hour wait ran out by itself, Admin's call, Admin. | None | **Shipped fault:** the arrow for the hand-over led to Admin's counter, where the hand-over is refused (**fixed**). Test session: three documents missing and the wait never ended (**both fixed**). | None |
| 012 | First Cargo Delivery | Iris's call | **To the end**, **flown**: loadout by mark, boarded with the on-screen prompt, cockpit calls, Map marks, Erebus, Meridian, docked, Rook. The script first took a wrong turn and docked at the Belt Anchorage; the mission carried on from there. | None | None | While the step says "open Ship Loadout", the walking caption reads "YOUR SHIP / HANGAR". The hint line is right. |
| 013 | West Quay Delivery | Rook's message | **To the end**, **flown**: Meridian to Low Quay through one attack (ship lost once, RESPAWN AT CHECKPOINT worked; second time the attack was outrun). Ivo. | None | None | In flight the guide is the yellow marker in space; the V1 Map has no mark for this kind of step. |
| 014 | Two Sides of Faith | Talk to Ivo | **To the end**. Nia, Ivo, the freight rig through eight road scenes (placed at each gate, the gate's own crossing used), Venn, Syn-7. | None | None | None |
| 015 | Unaccounted For | Syn-7's message | **To the end by arrow only**: a dozen changes of place, the cargo terminal's marked rows, Bram, Ivo, Syn-7. | Robots at the terminal and in town loaded: clean. | None | None |
| 016 | Echoes of the Nexus (held back) | Talk to Lumen-4 | **To the end by arrow**: the sitting, four people, the clinic, Syn-7. | Same | **The SIT prompt covered all of High Quay** (**fixed**). | None |
| 017 | Silent Freight (held back) | Syn-7's message | **To the end, both flights flown** (the first time either leg has been flown): the lane, real sweeps, the recorder, the second hull, back through an attack, the desk, Syn-7. | None | The way home pointed at the lane the player was already in (**fixed**). The desk step pointed back at the ship (**fixed**). DECLARE had no yellow mark (**fixed**). | Scan steps are guided by the scanner's own markers. |
| 018 | The Human Element (held back) | Talk to Venn | **To the end by arrow**, except the two notice steps. | Three Natural Order people loaded; in and out twice: clean. | None | The price board and the meeting house have an instruction and no arrow (as designed). |
| 019 | Neutral Ground (held back) | Syn-7's message | **To the end, both flights flown.** | Crosspoint visited and left: clean. | "Fly to Crosspoint" and "Return" had no arrow, no marker and no Map mark (**fixed**). | None after the fix. |
| 020 | Manufactured Scarcity (held back) | Syn-7's message | **To the end on the fixed game, both flights flown, by arrow** except the two price boards. | Same | The walk to Haven's Reach had no arrow from High Quay (**fixed**). Same flight faults as 019 (**fixed**). | The two price boards: instruction, no arrow. From the town there is no arrow to the Skyport for the first one. |
| 021 | Unholy Profits (held back) | Syn-7's message | **To the end, both flights flown** (Stale to Tessaly and back). Fish and Admin placed. | None | Same flight fault on the way home (**fixed**). | None |
| 022 | Eyes in the Void (held back) | Admin's message and call | **To the end, both flights flown.** Running dark, listening, the tap, both recoveries, REPORT TO ADMIN. | None | None that stops it. See open question 1. | "Wait for Iris's note" cannot finish in space. |
| 023 | No Innocent Cargo (held back) | Talk to Oren Slate | **To the end.** Terminal by arrow, the case, the DECISION button, NOT YET, a choice, Oren. | None | None | The case: instruction, no arrow. |
| 024 | Divided Loyalties (held back) | Syn-7's message | **To the end by arrow**, eight doors to Haven's Reach and back, the decision. | None | The walk had no arrow before the fix (**fixed**). | None |
| 025 | Beyond Neutrality (held back) | Syn-7's message | **To the end by arrow.** | None | None | None |

Decisions made in the throwaway runs: "Return the cores to Syn-7" (023) and "both" (024). The other options were not played in the browser; the unit tests play all of them.

## Other things that hold copies of shared models

This is the Mission 006 kind of fault: something keeps a copy of a shared model on screen while the place changes. Each of these was loaded first and then taken through a change of place, at least twice. None failed.

| What | Where | Result |
|---|---|---|
| Mission people (five in the fight pit, two in the tea room, the man who is followed) | Up and down the tunnel stairs | Clean |
| The street's security robots | Into the apartment hallway and the office building | Clean |
| The Corporate District's eight robots and their rifles | Into the facility and out, the gate, the taxi | Clean |
| The freight rig | Eight road scenes in a row | Clean |
| The taxi van | Avenue to the Corporate District through the checkpoint, and back | Clean. At the end of a ride the player steps out with E. |
| High Quay's residents, the sanctuary sitters, the Skyport crew, 28 terminal robots | Terminal, town, Skyport, twice round | Clean |
| The three Natural Order people | Haven's Reach to the road and back, twice | Clean |
| Mission 006's robot when the player is shot down | GET UP, back to the lobby | Clean |

## Fixes made

| # | What you would have seen | Cause | File | Test |
|---|---|---|---|---|
| 1 | In High Quay the prompt read "[E] SIT" everywhere. Doors, desks and notices could not be used, and E sat you in the sanctuary from across town. **This branch only; it is not in the live game.** | The benches were added with a position the prompt code cannot read. | `sanctuary-ceremony.js` | 1 |
| 2 | Mission 011: the arrow led out of the meeting room to Admin's counter, where the V1 says "Hand it over in person: The meeting room." **Shipped mission.** | A hand-over with a place still pointed at where the person usually stands. | `mission-content.js` | 5 |
| 3 | Missions 017, 019 to 022: "fly to…" and "return to…" steps had no arrow to the ship and no marker in space, or pointed at the place you were already in. | Only one kind of flight step carried its destination. | `mission-content.js` | 2, 4 |
| 4 | Mission 017: after landing, the arrow pointed back at the ship instead of leaving you to the cargo desk. | The desk step fell back to the mission's first flight. | `mission-content.js` | 3 |
| 5 | In flight, the V1 Map did not mark the way home. | Only "jump" steps were marked. | `mission-guide.js` | 7 |
| 6 | Missions 020, 024, 025: no arrow from High Quay to Haven's Reach. | The search through the Quay doors stopped one door short. | `mission-guide.js` | 6 |
| 7 | "Receive Admin's introduction" (001) and "DECLARE YOUR HOLD" (017) had no yellow mark. | The menus did not say which choice the mission wanted. | `live-content.js`, `faith-places.js` | 11 |
| 8 | Test sessions: in-game time stood still. Missions 004, 005 and 010 never started and Mission 011's wait never ended. | The clock asked the test session for permission that was never given. | `dev-test.js` | 8 |
| 9 | Test sessions: Mission 011 could not be handed over ("Needed first: …"). | Earlier missions were ticked off without the documents they copy. | `mission-editor.js`, `mission-mechanics.js` | 9 |
| 10 | Test sessions: Awakening put you beside the pod with no way to leave it. | The pod's wake card was not shown. | `dev-test.js` | 10 |

All tests are in `tests/mission-audit.test.cjs` (11 tests). All ten were then checked again in the browser on the fixed game. `npm test`: 2,651 tests, 2,648 pass, 0 fail, 3 skipped (the same 3 as before).

A test session now also says when a mission starts by itself: "It starts by itself after about 10 min of play here (in-game time)."

**Restrictions added, widened or removed: none.** Nothing was changed in dialogue, story, rewards, voices or mission order. The Sleeping Pod room and the music player were not touched; the test session only shows the pod's existing wake card.

## Questions for you

1. **Mission 022, "Wait for Iris's note".** The note only arrives once you are on foot. A player who waits in space at Relay 09, as the step says, waits for nothing. It arrives as soon as they dock at High Quay, and the mission then goes on. Would you rather swap the two steps (return first, then the note), or have the note arrive in flight as a V1 call?
2. **Test sessions now run on real in-game time.** Mission 004 takes about ten minutes of play to start in a test, as it does for a player. If you would like a "skip the wait" button in the test banner, say so.
3. **Mission 002's photo.** A photo with only Juno or only Halden in it is saved but does not count, and the step only says "Photograph the target". Is that the difficulty you want, or should the step say both people must be in the frame?
4. **Arrows for desks and notices.** Price boards, the meeting house and the held case still have an instruction and no arrow. That was the chapter's design; your Mission Editor guide asks for every required click to be highlighted. It is a small job to give each one an arrow if you want it.
5. **Mission 012.** While the step is "open Ship Loadout", the line at the bottom of the screen reads "YOUR SHIP / HANGAR". Harmless, but it can be made to read the step.

## Not verified

- **Walking by hand.** No route was walked step by step on the ground. "Arrow" runs jumped the player from waypoint to waypoint; "placed" runs skipped the walk. Whether a wall or a locked door stands between two waypoints was not tested here (the route tests in `MISSION_NAVIGATION_AUDIT.md` cover Missions 001 to 012).
- **The [E] prompt.** Most interactions were run directly. The on-screen prompt was used for: boarding every ship, the taxi, the sanctuary bench, the freight rig (seen, not clicked). A cheap check that there is free floor within reach of each interaction found none out of reach.
- **Flying by hand.** Flights were steered by a script. Attacks on the way were outrun, not fought: the test ship has no gun fitted. Scan contacts were approached with the Dev Tools placement, not flown to.
- **Missions 004 and 005 starting by themselves in a test session.** The same clock started Mission 010 and ended Mission 011's wait unaided, so this is expected to work; it was not waited for.
- **Mission 006's "seen at the early step".** It ran with no error and the mission carried on, but the printout of that run was lost.
- **Missions 023 and 024: the other choices**, and Mission 025's other endings, in the browser.
- **A real graphics card, real frame rates, a second player, a headset.** None are possible here. Everything looks darker and runs slower under software rendering (the Mission 010 ceremony took eight minutes instead of three).
- **The rail station and escorts.** No mission from 001 to 025 uses a train, or a person who follows the player through a door, so neither was exercised.
- **Recorded voices** were not listened to.

## For Claude and Codex

- The walk used `VoidDevTest`'s mission session, `VoidInteractions.handlers`, `trackedWalkWaypoint` (the yellow goal), `.mission-click` (the yellow marks), `VoidMissions.guidance(state, tracked, inside)` and, in flight, steering through `flight.mouseX / mouseY` and `VoidInput.held` on the warp key (as `tests/babylon-piloted-browser.cjs` does). An attack on the way is outrun by aiming back along `flight.route.vector` and holding warp.
- A dock step with a place now carries `destination` on its own objective (`mission-content.js`, the objectives map). A `collect` step after a flight inherits that flight's place. Nothing else inherits.
- `MM.earned(mission, upto)` lists the evidence a mission's finished steps hand over. Use it wherever a state is built with steps already done.
- Interactions must be `position: [x, y, z]` with a `range`. `exploration-controller.js` `select` does not check, and an object position passes every distance test.
- Running several headless browsers at once restarted the cloud machine twice. One at a time is safe; two were fine.
