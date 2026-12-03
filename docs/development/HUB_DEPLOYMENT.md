# District hub: deployment instructions, security notes and rollback

Written 2026-11-05. **Nothing here has been done.** No Render service exists for the hub, nothing was deployed, no Firebase or Firestore setting, rule or data was touched, no paid service is involved. This document is the checklist for when the owner decides to run a real two-person online test.

## 1. What is ready

| Piece | Where | State |
|---|---|---|
| Token verification with Google's public keys (no secret) | `tools/district-hub/google-auth.cjs` | Built and tested: signature (RS256 only), audience, issuer, expiry, issue time, key rotation, outage. Port of the Iris service's `firebaseAuth.ts`. |
| Character and handle from the **existing** game API, using the player's own token | `tools/district-hub/api-providers.cjs` | Built and tested with an in-process fake of the API. The hub holds no Firebase credential and no database access. |
| Account allow-list and deny-list | `config.cjs`, `hub-server.cjs` | Built. An empty allow-list makes the production hub **refuse to start**. |
| Name tags from registered handles, guest fallback | `protocol.cjs`, `void-runner/remote-players.js` | Built and tested; handle accounts show the handle, everyone else `Guest-xxxx` or `Pilot-xxxx`. |
| Limits: message size, movement, flood, per-address and total connections, room cap, origin check | `protocol.cjs`, `limits.cjs`, `hub-server.cjs` | Built and tested. |
| Reconnect, duplicate-session, drop and restart handling | hub and client | Built and tested at Low and High (restart: clients told 1012, back in about 5 s locally). |
| Render Blueprint draft | `tools/district-hub/render.yaml` | `plan: free`, `autoDeploy: false`, no secrets. Not applied anywhere. |
| Client switch | `void-runner/remote-players.js` | Off for everyone, and **no option is even shown** on the live site while `LIVE_HUB` in that file is empty (it is). Once the owner approves a test, one reviewed line sets `LIVE_HUB`; testers then press **Settings > Multiplayer test > JOIN** (no browser tools). |

## 2. What still requires configuration (all need the owner)

1. **Create the Render service** from `tools/district-hub/render.yaml` (a new free web service named `district-hub`; a Blueprint or a manual service with the same settings).
2. **Set `HUB_ALLOWED_UIDS`** in the Render dashboard: the Firebase account ids of the people in the test (see section 3). Optional `HUB_DENY_UIDS`.
3. **Set `LIVE_HUB`** in `void-runner/remote-players.js` to the new service's address (for example `'wss://district-hub.onrender.com'`; only `wss://<name>.onrender.com` is accepted) in a small reviewed change, then **merge the client to `main`** (this publishes the site) or test from a local copy of the branch against the live hub.
4. Confirm the **game API's CORS and sign-in checks** need no change: the hub calls the API server-to-server with the player's token, and `/api/void-runner/character` and `/api/identity/me` already accept it. (No change is expected; the API's own settings are unverified, see `FIREBASE_MULTIPLAYER_AUDIT.md`.)

Not needed: any Firebase Console change, any Firestore rule or index, a new database, a service account, billing.

## 3. Minimum steps for a real two-person online test

1. Each tester signs in on `https://thedarknetdistrict.com/void-runner.html` (the unlisted route) and finds their **account id** in the account menu (COPY ACCOUNT ID, as for `IRIS_ADMIN_UIDS`). A tester who wants a name tag should have claimed a handle; a handle-only (anonymous) account works too, and a guest without a handle shows as `Guest-xxxx`.
2. Owner creates the Render service (section 2.1) and sets `HUB_ALLOWED_UIDS=<id1>,<id2>`. Deploy it by hand (Manual Deploy). Wait for the health check (`https://<service>.onrender.com/health` returns `{"ok":true,"players":0}`); the first request after sleep takes up to about a minute.
3. The client change reaches the site (section 2.3).
4. Each tester signs in (Account, in the main menu), then opens **Settings > Multiplayer test** and presses **JOIN MULTIPLAYER TEST**. The line under it says what is happening ("Waking the test server...", "Connected", "Your account is not on the test list"). LEAVE turns it off again; the choice is remembered in that browser. No console and no flags; the server's allow-list is still what decides who may join.
5. Both start or continue a campaign: they wake in Sleeping Pod 01 and walk into the District interior. When both are inside, each sees the other with a name tag. The status line `VoidRemotePlayers.status` in the console says `in`, `waking the server`, `not on the test list`, and so on.
6. Check the list in section 7, then stop the test (section 6).

## 4. Safety properties (what the design guarantees)

- **Identity is never taken from a message.** The client sends only `hello {token, room}`, `state {x, z, yaw}` and `bye`; any other field is invalid, and unit tests pin that the client code cannot send an identity, model or name. The hub verifies the token itself, takes the account id from it, and learns the character and handle from the API with that same token.
- **A crafted link cannot send a player's sign-in elsewhere.** On the live site the hub address is the `LIVE_HUB` constant in the shipped code (never an address, a link or a stored value), accepted only if it is `wss://<name>.onrender.com`; the address bar is ignored. The on/off choice is the tester's own button, and the hub accepts connections only from the site's exact origins.
- **Fail closed.** No allow-list means no start; a bad token, an unlisted or denied account, a wrong origin, an invalid message or too many connections is refused with a distinct close code. The health page reveals only a player count.
- **One session per account**; a second connection replaces the first. Silent clients are removed by a heartbeat and a stale sweep, so no ghost avatar stays.
- **Limits**: 512-byte messages (4.4 KB for the one login message), 40 messages per second per player, a speed and bounds check, one position jump per 5 s, 12 players per room, 4 connections and 20 new connections a minute per address, 60 connections overall.
- **Optional and interior-only**: the client connects only in the District interior in walking mode and disconnects everywhere else (street, VR, flight, combat). Nothing about multiplayer touches saves, NPCs, the pod, music or conversations.
- **Phones and mobile visitors**: `remote-players.js` is one of the game scripts that the device gate keeps inert, so a phone never downloads it, and the normal website is unchanged.

## 5. Known limits (security and behaviour)

- Google's public-key check cannot see a revoked account for up to an hour; use `HUB_DENY_UIDS` to remove someone at once.
- A cheating client can still choose any position that obeys the speed and bounds rules (the bounds are a coarse box, not the floor plan). Fine for presence, not for anything with consequences.
- Free Render hosting sleeps after 15 minutes without HTTP or WebSocket traffic and may restart at any time; clients reconnect on their own. Memory-only state means nothing is lost that matters.
- No chat, trading, name-tag moderation, mute or block yet; the allow-list is the only moderation for the first test.
- Tokens travel inside the WebSocket message over `wss://` (TLS provided by Render).
- The hub code and `render.yaml` sit under `tools/`, which the site build publishes as ordinary files. They contain no secret.

## 6. Rollback and stopping

| Situation | Action |
|---|---|
| Stop the test now | In the Render dashboard **Suspend** the `district-hub` service (or delete it). Clients show `offline`, retry quietly with a growing delay, and everyone keeps playing single-player. |
| Remove one person | Add their account id to `HUB_DENY_UIDS` (or remove it from `HUB_ALLOWED_UIDS`) and restart the service. |
| Hub misbehaves after a deploy | Render keeps previous deploys: use **Rollback** to the last good one. Because `autoDeploy` is off, nothing changes until the owner deploys. |
| The client change is the problem | Revert the merge commit on `main` (a new revert pull request; no force-push). Testers can also clear their two flags to turn it off for themselves at once. |
| Nothing else to undo | No Firebase setting, rule, collection, document, database or secret was created, so there is nothing to clean up. |

## 6b. Trading stays off

The hub's trading code (`TRADING_ARCHITECTURE.md`) is present but **cannot be enabled in production**: the hub refuses to start if `HUB_TRADING` is set, refuses an injected ledger, uses the disabled ledger, and reports `features.trade: false`, so players see no trade prompt. Real items and credits cannot move until a persistent server-owned ledger is approved and built.

## 7. Test checklist for the real session

- [ ] Both testers see each other with the right character and name (or `Guest-xxxx`).
- [ ] Walking and turning look right; closing a tab removes the avatar within about 12 s.
- [ ] Reloading a tab leaves exactly one avatar of that tester.
- [ ] An account not on the list sees `not on the test list` and plays single-player.
- [ ] Leaving the District interior (street, VR room, flight) disconnects; single-player still works everywhere.
- [ ] Frame rate on the real PC (Low and High) with the other player in view.
- [ ] The phone still shows the normal website.

## 15 Nov 2026: players are visible everywhere they can walk

The owner asked for multiplayer visibility throughout NeoChinatown, NULL nightclub and the other places, not only inside the District. No hosting plan was changed (he said not to).

- **Hub** (`protocol.cjs` `ROOMS`): one room per place: `district-interior` (as before), `neochinatown-street` (the street, the alley and NULL share one scene, so one room), `corporate`, `temple`, and each station or landing place by its id. A player is in one room and sees only the people in it. An unknown name is refused, as before. Chat stays per room.
- **Client** (`remote-players.js` `roomOf`): joins the room of the place it is walking in; walking into another place (the vestibule, a sky cab, a landing) leaves the old room and joins the new one by reconnecting. VR simulations work as before (entered from the District). Flying, taxi rides and loading screens are solo.
- **Known limits:** another player is drawn at YOUR floor height (the hub carries no height), so someone on stairs or a terrace can look sunk or floating; inside NULL you also see players on the street outside if they are in view; the free Render instance still sleeps when idle.
- **Deploy:** the hub must be redeployed (deploy branch `claude/character-creator` = "same hub files as main"). An older hub answers "unknown room" and the client then plays that place alone.

## 15 Nov 2026: voice (LiveKit), first stage

The owner created a LiveKit project (free Build plan) and prepared `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET` on the Render `district-hub` service. He asked for no plan to be bought or upgraded.

- **Hub** (`tools/district-hub/voice.cjs`, `protocol.cjs` `voiceToken`): a registered (not handle-only) player sends `{t:'voice-token'}` and gets a ten-minute LiveKit token for the voice room of the hub room they are in (`dd-<room>`; a VR session has its own). Microphone only; no recording grant. The secret stays in the hub process. If the three variables are missing or malformed the hub runs normally with voice off and logs which variable to check (never a value).
- **Client** (`void-runner/district-voice.js`, vendored `vendor/livekit-client-2.24.1.umd.js`, Apache-2.0, loaded only when voice is switched on): proximity voice with direction, distance fade and wall muffling; push-to-talk (default V, changeable) or open microphone; mute; microphone, speaker and volume; per-player volume and mute; a small on-screen indicator. Off until the player presses ENABLE VOICE in the **Comms** app (between Messages and Social on the V1 and V3); DISABLE disconnects from LiveKit.
- **Not built:** private calls, group calls, ringing and notification sounds, voice inside shared VR menus beyond the automatic separate room, reports that reference voice, participant-minute metering and a quota message, Admin's character voice transformation (ElevenLabs speech-to-speech), lip movement.
- **NOT TESTED END TO END.** The cloud session cannot reach LiveKit or see the secret, so no audio has been sent between two sessions. Unit tests cover token shape and signature, room naming, refusal rules and the loudness rules. The owner must try it live with two accounts: both press ENABLE VOICE in Comms, stand near each other, hold V.


## Multiplayer skirmish (3 Dec 2026)

The hub gained `skirmish.cjs` and `skirmish-rules.json` (lobbies and matches: [`MULTIPLAYER_SKIRMISH.md`](MULTIPLAYER_SKIRMISH.md)). It needs no new environment variable, database or service. It goes live with the next hub deploy the owner authorises: copy `tools/district-hub/` to the deploy branch and redeploy. An older hub does not announce the feature and the game then says so; nothing else changes.
