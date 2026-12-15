# Standing NPCs and conversation focus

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
