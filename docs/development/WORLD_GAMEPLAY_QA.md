# Gameplay and city sound checks · 14 December 2026

These are local development results. Disposable Chromium sessions loaded the Alpha 1.726 client and selected working scripts. The host and city runs blocked external writes. They do not establish production, physical VR, lower-powered hardware, by-ear or end-to-end account verification.

## Cherry Byte hosted playtest

The editor enters the selected host's visit node directly. That skips the normal opening. Sugar and Spice initially stood 9.55 m and 11.36 m away, already beyond the 8 m escort hold threshold. Before the fix neither moved for the 20-second observation. The old automated driver moved the player to Sugar every frame.

The private host preview now uses the existing moving-player rendezvous before it can start the escort. It keeps the ordinary visit pauses, invitation choices, cast, home departure, probability, dialogue and recording IDs. Both Street Tacos and Between the Buns reached a maximum pair distance of 1.70 m with zero player movement. Cherry's approach started for each pair. This checks the start of her invitation, not acceptance or later room actions.

Run `node tests/cherry-host-approach-browser.cjs` with CHROME set. Pass the path to the read-only published encounter JSON as the first argument to check server edits. The recorded run used work/first/encounters-public.json. The guest session shim substitutes a local test world. It does not authenticate or write to a developer account. See work/first/host-before.log and host-after.log.

## Ad screens

Open [the interactive atlas](AD_SOUND_MAP.html) locally. A Medium Babylon survey recorded each live handle's spots, facing, height, type, feed and nearby collision boxes. Each quarter has its own map. The last Old Town, Avenue and Far South survey replaced positions after the second placement pass. Compare with Alpha 1.726 or isolate a board to see its old position. The controls use synthetic tones and permit 65 m on-axis probes, including positions outside walkable lanes. The heat map shows the combined relative gain assuming full-volume recorded slides. Live rotations, voice settings and interruptions can lower it. The Alpha walking overlay is an estimate. It omits the time hysteresis and dialogue state.

The shipped mixer kept a 0.06 floor on the leading voice before its 1.5 multiplier. The development branch removed the floor. This batch further steepens distance and rear attenuation, considers the Low Quay deck elevation, weights overlapping voices, skips muted feeds and retires fading taps by audio time. Certain inactive Web Audio nodes retain stale AudioParam values. Reuse no longer waits indefinitely on that value. The radio's Relay programming is independent of street distance.

| Scene | Speakers | Probe near / far in m | Original test feed at far sample |
| --- | ---: | ---: | --- |
| Low Quay | 10 | 6.65 / 83.27 | Released |
| High Quay | 10 | 6.95 / 84.48 | Released |
| Old Town | 7 | 4.73 / 64.09 | Released |
| The Avenue | 11 | 4.73 / 65.84 | Released |
| Port | 1 | 3.80 / 25.49 | Released, all channels quiet |
| Far South | 9 | 4.73 / 64.09 | Released |
| Outskirts | 0 | Quiet control | All three channels empty |

These samples used staged walker positions with the running Web Audio context before remounting. Low Quay also had six samples along the boulevard. See work/first/city-gains.json and walk-final.json. No microphone, monitoring of a headset or calibrated loudness measurement was involved.

After the audio sweep, the actual mounted displays moved with their sound origins. The original Old Town 03/07 gap was 1.98 m. A rejected alternative put the lower board behind a taxi sign. The revised 7 m separation clears that post. Far South 03/07 went from one ground position to a 12.02 m separation. The Avenue had three mounts moved, with 07 now using the local Avenue programme in its new position. The minimum surveyed separation across all seven maps is 7 m. Check future variants after moving signs, entrances or kiosks.

Rebuild with `node tools/fidelity/sound-map.cjs` to reuse the embedded geometry or pass the fresh and original survey JSON paths, in that order. Run `node tests/ad-sound-map-browser.cjs`. It checks all tabs, movement, test-tone gain, old and new positions and the walk to silence. Local screenshots and captures under work/first stay outside publication.

## Jobs, social life and parity

- The V1 Opportunities page uses the existing Mission Log. A Chrome guest with a staged M014 save opened the page at dispatch, pickup, loaded delivery and after payment. The test called the freight rules directly for travel. Real driving, account settlement and server enforcement remain open. Missing identifiers no longer authorize an unloaded 850 CR receipt. A thrown synchronous save also restores the load and balance.
- The privacy item actually found is Admin's WarFlying Scrambler in the ship Utility slot. The free V1 app replaced the original scanner hardware requirement. No separate canonical privacy app was found. Fitting the scrambler now suspends scanning and uploads and leaves observations queued. A player can switch the app off while suspended. Chrome checked disabled controls and reactivation. A regression covers practice isolation, interrupted upload and preserved app choice.
- Real scene choice rehearsals used forced local starts for Evie, Marn and Mika. Three, four and four terminal paths returned successfully in work/first/outskirts-run.log. The first story depends on Fin's garden result. This bypassed normal scheduling. Test authenticated eligibility and cross-session history before promoting. The production graph, paid performances and permanent financial rewards were not changed.
- The campaign and practice flight launches produced matching ship and cover snapshots for each existing threat group, including a changed shared enemy shield value. This is a narrow parity check. See tests/shared-flight-battle.test.cjs. Ground configuration already reads VoidZones and the live balance. Verify actual progression, isolation and matched outcomes before changing scenarios.
- See [cash-flow assumptions](ECONOMY_MATRIX.md) and [remaining work](WORLD_MASTER_CHECKLIST.md).
