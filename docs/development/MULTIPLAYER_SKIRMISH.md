# Multiplayer skirmish

Players can fight together, or each other, on Cinderwash Crossing. The owner approved multiplayer skirmish lobbies in `NPC_ADVANCED_INTERACTIONS_HANDOFF.md` ("Multiplayer skirmish lobbies and achievements") and asked for playable matches on 3 Dec 2026, after the live-site audit showed that Skirmish was single-player only.

**Status: LIVE since 3 Dec 2026** (the owner: "Yes multiplayer live"). Game: PR #717, Alpha 1.69, build `2026-12-03-skirmish-net-1`. Hub: deploy branch `claude/character-creator` at `51c1cf1f`, Render deploy `dep-dc8n3r7lk1mc73eb3j6g`. Checked on the live site with two registered accounts: a private lobby by invite code, lobby chat both ways, a team battle with a takedown, the score and the respawn.

## What a player sees

**SKIRMISH › MULTIPLAYER MATCHES** (main menu, the pause menu, or the terminal in the Outskirts range) opens the multiplayer screen:

- the open public lobbies (host, mode, head count) with **JOIN**;
- a field for an **invite code**;
- **CREATE A LOBBY**: mode, players per team, the mode's target, time limit, and **PUBLIC** or **PRIVATE**.

In a lobby: both teams' rosters, **SWITCH TEAM**, **READY**, a small chat (the lobby's players only), and for the host the match settings and **START MATCH**. The button says why it cannot be pressed yet ("Waiting for everyone to press READY", "Each team needs at least one player"). A private lobby shows its code for the host to pass on.

| Mode | What happens | Ends when |
|---|---|---|
| **Team battle** | West against East, 1 v 1 to 4 v 4. A takedown is a point. Down for 4 seconds, then back at your base. | A team reaches the target (5 to 30), or time runs out (higher score wins, equal is a draw). |
| **Capture the flag** | Take the other team's flag at its base (F), carry it to your own base. A carrier who goes down loses the flag (it returns to its base). | A team reaches the flag target (1, 3 or 5), or time runs out. |
| **Co-op · Hold the Crossing** | 1 to 4 players as one squad against the East team's AI (two, plus two for each player). Down for 8 seconds. | Every hostile is down (the squad wins), or the whole squad is down at once (it loses). |

In the match the HUD shows your team, health and ammunition, the score and clock, and a line for what just happened ("Ann took you down."). Other players carry a small light in their team's colour (blue west, pink east: the flags' colours). Until a player's own figure has downloaded, a plain shape in their team's colour stands in, so nobody is invisible and still a target. ESC opens a menu with **LEAVE MATCH**; the match keeps running.

After the match: the result, each player's takedowns, **RETURN TO LOBBY** or **LEAVE**. After 25 seconds everyone is returned to the lobby for the next match.

**Nothing is granted or taken**: no credits, no items, no achievements, no campaign progress, no save. Ammunition and health are the match's own.

## Who decides what

| | Decides |
|---|---|
| **The hub** (`tools/district-hub/skirmish.cjs`) | Lobbies; who is host; teams and readiness; when a match starts and ends; **every hit, health, takedown, respawn, flag, score and the winner**. |
| **A player's game** (`void-runner/skirmish.js`, the NET part) | Its own movement and aim. It **reports** "I fired, and it was on this player / this AI". It shows what the hub decided. |
| **The host's game**, in co-op only | Where the AI walks and when it shoots (the hub has no pathfinding). The AI's health and every hit by or on an AI are still decided by the hub. |
| **The host**, in the lobby | Mode, team size, targets, time limit, difficulty, and START. Nothing in the match. |

For each reported shot the hub checks: the shooter is up and the match is running; the trigger was not pulled faster than the gun cycles, nor more often than a magazine and a reload allow; the target is up, on the other team and not just respawned (2.5 s of protection); the two are within the gun's range **by the hub's own record of where they stand**; and no wall of the arena is between them (the hub carries its own copy of the arena: `skirmish-rules.json`). An AI's hit on a player is checked the same way (that AI is up, its own rate of fire, range, a clear line). A message that claims a health, a score, a damage or a result does not parse at all.

Known limits of this check: the hub trusts a player's reported position inside the existing speed limit (as everywhere in the District), and it cannot tell an aimed shot from a hip shot (aimed damage is about a quarter higher). Both are bounded, and neither can produce a takedown through a wall or across the map.

## Lobby rules (enforced by the hub)

| Rule | Detail |
|---|---|
| Who may play | Registered accounts with a District handle and a saved character (the hub's existing rule). Guests are refused. |
| Capacity | Team modes: the team size, twice. Co-op: the squad size. At most 30 lobbies. |
| Public / private | Public lobbies are listed. A private one is never listed, cannot be joined by its id (same answer as "does not exist"), and needs its 8-character code, valid for 30 minutes. Five wrong codes pause a player for a minute. |
| Host leaves | The longest-present member becomes host. In co-op their game takes over the AI where it stood. |
| A player drops out | Their place is kept for 90 seconds; rejoining puts them back in the match with their takedowns. If the last player drops, the match waits for them for 90 seconds. |
| A team is empty | After 20 seconds the other team wins by forfeit. |
| Leaving | **LEAVE** returns the player to the room they came from (the range, or the District). The last player leaving ends the lobby. |
| Loading | The match starts when everyone has loaded, or after 35 seconds without the slow ones (they appear when they are in). Then a 5-second countdown. |
| Flooding | More than 60 skirmish messages a second from one connection are dropped. |

## Combat values

The gun and the AI use the game's **Combat Balance › On foot** values, as single-player Skirmish and the campaign do. The host's game sends its values when it creates the lobby; the hub holds each to between a quarter and four times the shipped default, uses them for that lobby's matches and tells every player's game, so all of them and the hub count the same. A change the owner publishes in Combat Balance therefore applies to new lobbies without a hub redeploy.

## Files

| File | Job |
|---|---|
| `tools/district-hub/skirmish.cjs` | The hub's rules (pure: no network, clock or storage of its own). |
| `tools/district-hub/skirmish-rules.json` | The hub's copy of the arena (bounds, bases, walls) and the default combat values. **Generated**: `node tools/build-hub-skirmish-rules.cjs` after changing `skirmish-village.js`, `vesper-sites-data.js` or the defaults in `zones.js`. A test fails when it is stale. |
| `tools/district-hub/protocol.cjs`, `hub-server.cjs` | Pass the `sk-…` messages to the rules; a 250 ms tick for respawns, countdowns and time limits. |
| `void-runner/skirmish-net.js` | The lobby screens, and the glue between the hub's messages and the match. |
| `void-runner/skirmish.js` (NET) | The match in the game. Single-player Skirmish is unchanged. |
| `void-runner/remote-players.js` | The same District connection carries the lobby (a "bridge" keeps it open from the main menu and gives the arena position during a match). No second connection. |
| `tests/district-hub-skirmish.test.cjs`, `tests/skirmish-net.test.cjs` | 15 + 9 tests. |

A lobby is a room of its own on the hub (`sk:<id>`), like a shared VR session, so chat and voice rooms are per lobby with no further code.

## Deploying a hub change

The game side ships with the site. A change to `tools/district-hub/` needs a hub deploy the owner authorises: copy `tools/district-hub/` from `main` to the hub's deploy branch (`claude/character-creator`, kept as "same hub files as main"; see `HUB_DEPLOYMENT.md`), then redeploy `district-hub` on Render. The order does not matter: an older hub does not announce the feature and the game then says so.

A browser that already had the game open (or cached) runs the previous version once after a site deploy; the next visit has the new one.

## Not built (deliberately left for a decision or a later pass)

- **Flight skirmish with other players.** The approved note names "co-op versus NPC ships" first; this pass is on foot, where the audit found the gap. The lobby, host and result rules here are mode-independent and can carry it.
- **Other maps.** Only Cinderwash Crossing; the Three-Sector Station and the derelict are built around the friendly / neutral / hostile zone rules.
- **Rewards and achievements** for matches (the approved note asks for verified results first: the hub now produces them, nothing consumes them yet).
- **Voice in the lobby screen.** The hub already gives each lobby its own voice room; the lobby screen has no talk button yet.
- **What other players see of you:** walking and standing only. Crouching, aiming and the pistol in the hand are not shown on other players' figures.
- **Voting**, and a ready check for a rematch (the host opens the lobby again).

## Tested (3 Dec 2026, two browsers against a local hub, software rendering)

Team battle to takedown and respawn; capture the flag to a win, including a carrier going down; co-op to a win with a private invite code; the AI bringing a player down; the host leaving mid-match and the other player's game taking the AI over; a dropped connection rejoining a running match; lobby chat; opening it from the Outskirts range terminal and returning to the range. Not tested: more than two players at once, real network latency, a real graphics card.
