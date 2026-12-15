# Standing NPCs and conversation focus

## 15 December 2026 · Player dialogue pass

**Zen Zephyr is excluded by owner request.** Retain the existing seated look timing, voice lookup and pose. In a Babylon NullEngine comparison against the previous controller, head, neck and spine rotations matched across 900 frames with a moving camera, a player reply and release. The focused regression checks the rates and absence of added gestures.

For other in-person speakers, resolve the physical actor using the interaction, line binding and editor aliases. Retry late loads. Keep attention through a reply, ease out at the end and let the next speaker turn independently. Give full rigs six speaking and four listening gestures, varying timing, side and strength while avoiding the previous two choices. Head-only rigs use a smaller set. Respect authored actions, locomotion and reduced motion. Preserve remote calls and dedicated scene controllers.

- District Nyx uses occasional one-shot gestures instead of repeating her talking animation. Low Quay visitors settle after speaking. Freight contacts and High Quay residents also use the standing idle controls. Meridian staff can turn to the player. Rook's imported model needs the registry heading correction even when it arrives after the fallback. Group procedural facial details under the head so they stay attached when turning.
- The mission editor listed 33 talk entries. Removing one terminal, one cat, a second Nyx role and Zen leaves 29 distinct humanoids in scope. Inspected those actors plus Low Quay visitors Indie and Sable during development in automated Chrome guest sessions using the Alpha 1.726 renderer with local script overrides. Used recorded District exchanges and High Quay interactions, plus staged camera positions and temporary test lines for hard-to-reach speakers. Rook was checked from behind and to the side. Settled frontal facing error reached at most 0.70° for Admin and 0.44° for Iris in the sampled run. This measures rig orientation only.
- Run `node --test tests/npc-conversation-attention.test.cjs` for controller checks. The roster is a scope check. It does not prove every line, custom encounter branch, multiplayer combination or VR view. Recheck those in play, especially interruptions and seating. No recordings, mission content, save data or licensed models changed.

15 December 2026 • Development preview against Alpha 1.726

## Why people kept turning

Admin's idle and look groups both span about 484 frames. In the original idle alone a sampled pose combined roughly 52 degrees of hip yaw with 36 degrees of head yaw and 31 degrees of neck yaw. Pausing the extra idle gestures alone left this movement in place. The earlier trailer also put dialogue over a silent idle. New speaking takes use the in-game dialogue player. The old eye-contact controller waited for one speaker to turn completely away before engaging the next.

## Shared rules

- Use the existing Idle Life scheduler on ordinary standing crowd loops. Stagger the first move, vary its side and strength, return to rest and exclude the last move. The options are a glance, listening tilt, weight shift through the torso, upward look, exhale and wrist movement. No new models, animation downloads, dialogue, voices or save fields.
- Check for large turns once per idle change. Sample a coherent forward pose from the actor's own clip and leave 11.5% of the keyed rotational variation on wide scans. The additional gestures only affect upper-body joints. Never edit shared animation keys. Preserve normal loops when no suitable reference exists.
- Apply detail before gaze and face controls. Restore in reverse order. Yield to culling, distance stepping, movement, gestures, one-shot actions, lip sync, and conversation focus. Leave 1.2 seconds after attention releases. Give the next speaker focus while the previous speaker relaxes. Keep the current contact during player replies.
- Keep dedicated controllers for robots, Cherry, Sugar, Spice and the Tea Room duo. Directly animated models outside the shared crowd controller and rigs missing required joints need individual review. Do not assume equal coverage for every person or locale.

## Evidence and next tests

Isolated Chrome guest sessions used the game renderer, local scripts, existing voices and temporary camera positions. Observed six variation types across District actors including Admin, Iris, Nyx, Dax and Mags. During the final speaker handoff run the maximum gaze error at greater than 95% attention weight was 0.93 degrees or less across 84 Admin samples and 0.53 degrees or less across 31 Iris samples. No ambient variation was observed during Admin's active lines. The metric measures the rig's facing axis relative to the camera. It does not measure pupil motion. The private comparison contrasts an earlier idle with a speaking take.

Automated checks cover repeated selections, interruptions, restoration, observer cleanup, two simultaneous rigs, rapid replies and unchanged Babylon keys. Keep the development release separate from production until the account, save, creator, Sleeping Pod and production API checks pass. Still needed are broad rig and foot-contact checks, real multiplayer interaction, sustained low-end frame times and physical headset review. No promotional media is included in the release.
