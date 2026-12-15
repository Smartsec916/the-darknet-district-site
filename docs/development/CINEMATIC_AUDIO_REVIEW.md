# Cinematic and audio review · December 14, 2026

## Scope and evidence

Development changes are separate from the playable Alpha 1.726 used for the guest captures. These are selective checks. A full unassisted playthrough, authenticated mission outcomes, co-op, physical VR, a low-power machine, and a controlled loudspeaker and headphone listening pass remain outstanding. Do not promote the combined development branch.

| Area | Observation and work | Remaining check |
|---|---|---|
| Pod, District and first street | Reviewed the prior wake recording. Recorded the real counter, Admin, Iris, Oxygen Bar and first-person street views. A move behind the bar intersected the shelving and was rejected. No pod, dialogue or control edits. | New-account route through creator, pod and first conversations. Check eye lines, speech starts and idle transitions in motion. |
| Social and story scenes | Reviewed Tea Room reactions, NULL, the arcade and the opening surveillance feed. Standalone Studio lenses leave the player camera alone. | Verify each encounter variation, private guest behavior, mission handoffs, listening distance and facial timing. |
| Quays, Outskirts and transit | Original waterfront wash, contact sounds from a salvage press and berth pressure changes use existing ambient bus crossfades. Captured a truck, the load, the road, rail platform and commercial areas. High Quay corridor walls in the approach take read flat. | Repeat a complete freight delivery and train journey, including interior leakage, rider perspective and quiet highway. Revisit High Quay wall relief. |
| Space and arrival | Alpha warp trails filled too much of the view. Local revision makes the cylinder single-sided, wraps the stroke gradients correctly, narrows the streaks, ties texture motion to distance, and fades to zero at both boundaries. Repeated the same late-warp checkpoint to arrival. Reduced motion keeps the faint stationary material and hides streaks. | Repeat every route and speed on Low and Ultra, check visibility through cockpit glass and profile 1% lows. Verify atmosphere and landing in an uninterrupted planetary trip. |
| Combat and skirmish | Reviewed asteroid skirmish cockpit feedback and earlier Cinderwash footage. The simulator, damage rules, shared audio and difficulty were left intact. | Match campaign and practice outcomes and impact timing on equivalent scenarios. Review spatial feedback, cover, reload timing, hull warnings and voice intelligibility in the actual mix. |
| Faction and optional content | Reviewed the freight offer and existing authored dialogue about restricted cargo routes and surveillance. | Play both faction territories and optional missions, verify radio and civilian responses against the specific broadcast. |

## Sound inventory

Run `python tools/audio/audit-soundscape.py PATH_TO_FFMPEG OUTPUT.csv` to scan the union of Sound Studio entries and audio files on disk. It records content hashes, decode status, peak and mean levels. File level alone cannot establish how loud an event is in the game. Preserve the source files and compare actual bus output before changing trims.

The initial local scan decoded 3,136 recordings without a failure, including 3,051 voice files. No exact duplicate hashes were found. Six catalogue scores absent locally returned valid Ogg headers and matching SHA-256 at the public asset manifest addresses. Direct site paths alone return 404 for these external tracks. Four peak readings rounded to 0 dBFS, including combat impact, both the base and fourth Underground cue and the Fish line ending cf3587d91577. Eighteen means fell below −40 dBFS. Inspect those in context before applying any normalization.

Three newly authored mono loops total 129,007 bytes, generated with `tools/audio/build-district-beds.py` and registered in the existing library. They enter via the ambient bus with its mute, dialogue duck and crossfade. No voice regeneration or music-player changes. A transient ambience fetch now cools down for 30 seconds before retry while requested. Very small gains can still reach zero. An active spoken conversation can lower score outside Low Quay without suppressing other music for a silent open menu. Keep the Temple exception.

Actual Web Audio guest checks found the press and shoreline in the freight yard, city sound and shoreline after walking coordinates changed, the vent and berth at Meridian, city and terminal sounds in High Quay, and the press, rain and city in the Outskirts. Prior city ad checks are separate. Verify the quieter side of walls, radio filtering and portal movement by ear. Do not confuse a playing AudioNode with an intelligible mix.

## Camera and validation

Studio camera clips accept optional endZoom and endFocus. Zero holds the existing value. Positive start focus enables depth of field. The same smooth or linear progress drives lens and travel, including lens changes on fixed mounts. The isolated Chrome test with the packaged Kestrel returned matching focal distance of 5.5 m on repeated midpoint seeks with fixed coordinates. Old projects work without either field. Existing actor tracking, gameplay-tab capture and free camera remain available. Dedicated external vehicle and ship pursuit presets, non-player path collision checks and comfort tests remain open.

Run `node tests/cinematic-lens-browser.cjs` with CHROME set. Full local Node suite passed 2,714 with 3 skipped and 0 failed. Seven Python cinematic and sound studio tests passed. Admin inventory and runtime boundary checks passed. Guest capture sampled as low as 19 browser frames/s on the Avenue and over 90 in space on the RTX 4050 laptop. These are camera capture samples, not controlled performance comparisons. No 60 fps or 4K claim.

Owner review exports, raw captures and editable materials are maintained separately. Keep all footage private. Public distribution requires owner approval and clearance for existing performances and assets. Refresh footage after the wider game audit.
