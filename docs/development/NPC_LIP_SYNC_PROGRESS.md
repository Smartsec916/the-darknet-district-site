# NPC lip sync progress

## Coverage

This inventory scans the shipped mission trees, mission log, VR companion registry, packaged encounters and supplied public content snapshots. Counts are distinct recorded audio hashes under the speaker ID. A zero requires verifying recording availability and aliases. The same model can serve multiple roles.

| Character | Registration | Model | Facial preparation | Recorded tracks | Validation |
|---|---|---|---|---:|---|
| admin | Story | npc-admin | Eight speech shapes | 55 | Babylon eight-shape load passed; close-up pending |
| associate-street | Story | npc-fixer | Eight speech shapes | 0 | Babylon eight-shape load passed; close-up pending |
| ava | VR companion | vr-companion-ava | Existing facial controls | 55 | In-game close-up pending |
| base-f | VR companion | vr-companion-bf | Existing facial controls | 55 | In-game close-up pending |
| base-m | VR companion | vr-companion-bm | Existing facial controls | 55 | In-game close-up pending |
| blackrock-associate | Story | npc-fixer | Eight speech shapes | 2 | Babylon eight-shape load passed; close-up pending |
| daniel-mercer | Mission registry | Needs actor mapping | Requires rig review | 0 | In-game close-up pending |
| dash | Packaged encounter, Published encounter | npc-dash | Private build recipe | 40 | In-game close-up pending |
| dr-adrian-kess | Mission registry | Needs actor mapping | Requires rig review | 0 | In-game close-up pending |
| dr-elara-voss | Mission registry | Needs actor mapping | Requires rig review | 0 | In-game close-up pending |
| elias | Story dialogue | Needs actor mapping | Requires rig review | 1 | In-game close-up pending |
| eva | VR companion | vr-companion-pg | Requires rig review | 55 | In-game close-up pending |
| initiate | Story | npc-blackrock-robe | Mouth concealed | 4 | In-game close-up pending |
| iris | Story, Mission registry | npc-iris | Eight speech shapes | 120 | Babylon eight-shape load passed; close-up pending |
| juno-vex | Story | npc-cyber-exec | Eight speech shapes | 3 | Babylon eight-shape load passed; close-up pending |
| kade-mercer | Published character | npc-hacker | Eight speech shapes | 0 | Babylon eight-shape load passed; close-up pending |
| kai | VR companion | npc-kai | Eight speech shapes | 54 | Babylon eight-shape load passed; close-up pending |
| lace | Packaged encounter | npc-lib-eb1d6cc8 | Private build recipe | 0 | In-game close-up pending |
| luna | VR companion | npc-luna | Eight speech shapes | 0 | Babylon eight-shape load passed; close-up pending |
| mara | Mission registry, Story dialogue | Needs actor mapping | Requires rig review | 13 | In-game close-up pending |
| marcus-vale | Mission registry | Needs actor mapping | Requires rig review | 0 | In-game close-up pending |
| milked-eva | Story | npc-milked-eva | Requires rig review | 5 | In-game close-up pending |
| milked-fish | Story | npc-fish | Eight speech shapes | 11 | Mandarin, English overlay, skip and rest passed |
| nadia | VR companion | vr-companion-fc1 | Existing facial controls | 55 | In-game close-up pending |
| nomi | Packaged encounter, Tea Room encounter | npc-nomi | Private build recipe | 125 | Eight shapes; greeting, listener isolation and return to cot passed |
| patch | Published character | npc-patch | Private build recipe | 161 | In-game close-up pending |
| riva-lux | Packaged encounter, Published encounter | npc-riva-lux | Eight speech shapes | 0 | Babylon eight-shape load passed; close-up pending |
| robed-all | Story | npc-blackrock-robe | Mouth concealed | 8 | In-game close-up pending |
| rook | Story, Mission registry, Campaign contract | Needs actor mapping | Requires rig review | 10 | In-game close-up pending |
| se7en | Packaged encounter, Tea Room encounter | npc-se7en | Private build recipe | 125 | Eight shapes; greeting, listener isolation and return to cot passed |
| six | Story | npc-blackrock-robe | Mouth concealed | 0 | In-game close-up pending |
| spectator-1 | Story | npc-club-m | Eight speech shapes | 0 | Babylon eight-shape load passed; close-up pending |
| spectator-2 | Story | npc-merc | Eight speech shapes | 0 | Babylon eight-shape load passed; close-up pending |
| spectator-3 | Story | npc-casual-f | Eight speech shapes | 0 | Babylon eight-shape load passed; close-up pending |
| spice | Packaged encounter, Published encounter | npc-upload-e8cb7dd3557be035cc730336fedb22c4 | Private build recipe | 54 | In-game close-up pending |
| sterling | Packaged encounter, Published encounter | npc-sterling | Private build recipe | 41 | In-game close-up pending |
| sugar | Packaged encounter, Published encounter | npc-upload-de5b081bd1b27ba3a6b88bd99d44d0aa | Private build recipe | 64 | In-game close-up pending |
| tacta | Published character | npc-tacta | Private build recipe | 71 | In-game close-up pending |
| tea-associate-1 | Story | npc-office-m | Eight speech shapes | 3 | Babylon eight-shape load passed; close-up pending |
| tea-associate-2 | Story | npc-executive | Eight speech shapes | 3 | Babylon eight-shape load passed; close-up pending |
| tea-host | Published interaction | Needs actor mapping | Requires rig review | 9 | In-game close-up pending |
| una | VR companion | vr-companion-una | Requires rig review | 55 | In-game close-up pending |
| warehouse-receiver | Story | npc-upload-362b715d3dd4e0a4bfc454fe9bee3b64 | Private build recipe | 0 | In-game close-up pending |
| zane | VR companion | npc-zane | Eight speech shapes | 54 | Babylon eight-shape load passed; close-up pending |

## Recording coverage

The bake produced 1994 speaker/hash entries across 50 banks. Fish has 11 Mandarin masters. New recordings receive versioned phonetic timing in the editor worker. Publishing repairs older audio in place by its original byte hash.

## Outstanding validation

Physical ROG Ally and headset measurements, two-client facial timing, private per-actor playback, and visual review of each upgraded model remain open. The companion publisher checks the detected rig. The NPC Importer also checks saved mission and encounter assignments. The mission and encounter editors check newly assigned models through the game loader before publishing. Unmapped characters need actor identification before model surgery. Masked faces require an art decision if a visible mouth is desired.

## Test evidence

Fish reached full authored influence during the Mandarin master and returned to neutral on natural completion and cancellation. The release candidate also passed character creation, Sleeping Pod wake and exit, local save, and public API compatibility checks. Kai completed the desktop VR companion conversation test. The multiplayer hub connected and drew the peer, but the menu test timed out waiting for its name tag.

VR companion Eva uses a separate head primitive, lashes and authored teeth. The single-surface repair needs adaptation and a close-up inspection before use on this model. The packaged character registry uses a different model for Milked Eva.
