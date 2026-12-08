# Low Quay coastal expansion audit

Route distances below follow the road centreline. The same inspection canopy appears in both adjoining scenes so a truck can cross in either direction. The Low Quay–solar portion has five vehicle checkpoints and two pedestrian vestibules. The High Quay extension adds a sixth vehicle checkpoint, a rail inspection hall, and two guarded pedestrian entrances into the city.

| Area | Bounds and transitions | Contents |
| --- | --- | --- |
| West warehouse / freight apron | The warehouse pedestrian gate at city coordinates (−137, 360) leads to the yard. The receiving office turns off at 760 m. The first vehicle inspection is at 1,232 m. | Three parked tractor-trailers, a freight apron, a receiving forecourt and the first elevated road segment. |
| Receiving hub | Pedestrian vestibule off the receiving apron, with a return to the same forecourt. | One walkable receiving hall with a manifest desk, pallet bank, utility mains and inspection glazing. |
| West causeway junction | 768 m from the first vehicle inspection to the fork at 2,000 m. Separate vehicle inspections 640 m down the straight arm and 560 m down Route 01. | Three connections, signed fork, highway lamps and distance markers. |
| Straight outbound | From the straight-arm inspection, a further 2,000 m to the highlands inspection. | Winding elevated road over open water. |
| Solar highlands | Between 2,000 m and 5,440 m from the straight-arm inspection. The last vehicle inspection is at the seaward end. | 24 photovoltaic arrays, three maintenance workers, three service buildings, seven diagonal truck bays and one rail entrance. The signed pedestrian trail leaves the field, loops around a lake with a five-rod rack and continues to the beach. |
| Outer sea causeway | Beyond the 5,440 m inspection. | 1,920 m of winding approach to High Quay freight customs. Stars fade across the final approach. |
| Route 01 greenhouse coast | The farm begins 2,000 m past the northern inspection. The road continues 320 m beyond the start of the farm. | Five glazed growing halls, three support buildings, hydroponic beds for lettuce, tomatoes and peppers, and one rail entrance. |
| High Quay freight terminal | Beyond the inspection at 7,360 m from the straight-arm inspection. | Truck apron, bonded cargo stacks, three loading bays and a six-robot pedestrian vestibule into the east side of High Quay. |
| Low Quay Return Causeway | 10.54 km from the south side of the High Quay truck apron to Low Quay’s west freight yard. | A pickup rig at High Quay, departure customs, midspan inspection, Low Quay arrivals and distance signs in both directions. |
| High Quay streets | Enter through freight customs in the east or Central Station in the south. | 36 city blocks with tower setbacks, covered entrances, skywalks, Central Avenue, Freight Exchange and Civic Square. |
| Coastal rail | Low Quay Space Port ↔ Low Quay ↔ Greenhouse ↔ Solar Panel Area ↔ High Quay Central. | Both directions on the High Quay leg use the rail inspection hall. The terminal has a boarding ramp, track underpass and a six-robot pedestrian vestibule at the concourse. |

## Findings and changes

A consecutive-scene browser check found that a truck trailer could remain attached to the vehicle fleet after the apron disposed its materials. Babylon then waited for the obsolete trailer mesh while preparing the next sector. The apron now retires its trailer geometry and merged material on exit.

The highway used the same grain texture as the concrete and the sea was a stationary slab. The roadway now uses tiled asphalt color, normal and roughness maps. The deck hardware, receiving hall and service buildings use concrete and steel texture sets. Ocean and lake surfaces have animated wave normals, angle-dependent sky reflections and directional glints. The beach has breaking water following the local tide contour.

The highlands previously changed tint in a single step at 20 m elevation. Continuous elevation and shoreline gradients now blend mineral soil, upper slopes and sand. New alder groves, varied pine stands, shoreline sedges and worn stone follow the terrain. The forest path, lake and beach share a continuous height field. Trucks retain their road and apron boundaries.

The walking route measures approximately 121 m from field to bank, 354 m around the lake and 178 m from the opposite bank to the beach. At the rack, use the interaction key to cast. Reel when the float dips and the bite prompt appears. Catching releases the fish. Leaving the scene clears the cast.

Greenhouse framing, gutters and roof equipment, solar cell laminates and supports, streamlined remote train noses, station ventilation, passenger seating and glazing add detail at walking distance. The changes use the existing material library and procedural meshes, with repeated vegetation and hardware drawn as instances.

## High-speed rail carriage (7 Dec 2026)

The owner: "The high-speed rail in Stale. Can you make it so the player can walk around on it, unless it's a loading screen. Also add seats and passengers."

- **Walkable ride:** every leg is a real walking scene (`quay-coastal-rail-car`), not a loading screen. The ride takes 40 s: the departure call at 4 s, the approach call at 32 s, arrival at 40 s (`RIDE` in `quay-coastal-rail.js`; it was 10.5 s, too short to walk the car). Loading only happens on arrival, when the next platform's scene is built.
- **Carriage:** 25 m inside (`CAR`), with 24 benches (12 a side, `BENCHES`). The player walks the full aisle (`bounds` 1.7 × 12.15).
- **Passengers:** ordinary street figures (`PASSENGERS.looks`) on randomly chosen benches, facing the aisle; now and then one talks (`sit-talk`). Two more stand by the doors, with collision. The set is chosen afresh for each journey (`riders(seed, quality)`).
  - The count follows graphics quality: 6 seated on low, 10 + 2 standing on medium, 13 + 2 standing on high.
  - Models load on demand like the food court's diners. Seat placement is `SIT` (on the 0.81 m cushion).
- Two lamps light the longer car.
- Tests: `tests/quay-rail-carriage.test.cjs`.

## Warehouses and the freight causeway (7 Dec 2026, the owner's requests)

- **Pallets in the warehouses:** `low-quay.js` `warehouseStock(w)` puts rows of steel pallet racks (orange beams, three levels) across each warehouse, loaded with pallets of cartons, shrink-wrapped loads, crates and drums. The aisle between the freight door and the walkers' door stays 8.6 m wide, so Ivo Rusk's spot stays clear, with 3.2 m between racks. The racks are solid. The same layout appears on every visit.
- **Truck headlights:** `vehicle-lights.js`. Each lamp gets a lens and a forward-facing flare, plus a faint beam and a soft pool on the road. There are no real lights, so a busy yard costs nothing extra. They are on every freight rig (vehicle.js) and on the NeoChinatown yard's parked rigs (ncz-industrial.js).
- **Faster rigs:** top speed 12.5 m/s (was 10.5) and boost 16 (was 12.5), with a little more pull.
- **The road past the inspection gates:** drawn 240 m past each gate (`VIEW` in `quay-freight-art.js`; it was 32 m and then black). This is drawing only; where you can drive and the crossing are unchanged.
- **Traffic:** `quay-highway-life.js`. Freight rigs run both ways on the road drawn in each outdoor causeway scene (2 on Low quality, up to 5 on Ultra). They keep to the right-hand lane, slow and stop behind the player or another rig, and turn round out of sight at the end of the drawn road. They are scenery: no collision and nothing saved.
- **Ships in the sky:** once the star dome shows, a far ship (700–1500 m away, 150–420 m up) crosses every 14–40 s, at most two at a time. It is a dark hull with blue engine glow and blinking lights, and fades with the sky.
- **Sign:** the West Causeway's "01 →" now reads "GREENHOUSE →".
- Restrictions: none added.

## Greenhouse stairs, parking and turnaround; Solar trail; High Quay light (7 Dec 2026, the owner's requests)

- **Stairs down into the rail station** ("there should be stairs going down into the high speed rail station"): the headhouse at each remote rail entrance is now a stairwell (`STAIRS` in `quay-coastal-rail.js`): 16 steps with lit nosings, handrails, wall lamps, a landing under the back wall and a PLATFORMS sign. At the Greenhouse the tidal-plain terrain is cut away over the well (`holes` in `quay-north-farms.js`).
- **Walk in, no E** ("If they walk in that's most likely where they want to go"): stepping onto the top steps takes the player down (`walkIntoRail` in `quay-freight-road.js`, called from the freight art's tick). It re-arms only once the player has been 4 m clear of the mouth, so coming back up never sends anyone straight down again. Not while driving. E at the mouth still works.
- **Greenhouse parking and turnaround** ("a parking area and a turn around area with lines"): `farms.parking` is a paved lot across the road from the rail entrance with bays square to the road, a back line, wheel stops, a dashed aisle edge, two lamps and a PARKING sign. `farms.turnaround` is a painted circle on the road-end apron: dashed outer ring, hatched centre island, anticlockwise arrows. Paint and paving only; nothing blocks a vehicle or walker.
- **Solar Panel Area trail** ("have this trail go all the way to the high speed rail entrance and the truck parking area"): a fourth path in `quay-west-highlands.js` `trails` runs from the LAKE TRAIL head past the arrays to the rail mouth and on to the truck lot. It has a HIGH-SPEED RAIL › sign and no trail lamp in front of the mouth.
- **Station robots off for now** ("remove the robots at the stations for now"): `ROBOTS.rail=false` in `high-quay.js` removes the pairs at High Quay station, rail security and the city's station gate (figures and collision). Set it to `true` to bring them back. The customs and warehouse robots stay.
- **High Quay brighter** ("High Quay is too dark"): the dark kit concrete and asphalt textures held the streets near black under any light. The city now has its own untextured facade (`#5f6870`) and street (`#30373e`) finishes and less mirror-like steel. The night fill is 1.0 (was .68) and keeps its lighting slot ahead of the lamp pools, and exposure is ×1.15 while in the streets (restored on leaving).

Restrictions: one kept under review. The rail-station robots are switched off by the owner's instruction; this is reversible with `ROBOTS.rail`. None added or widened.

## Landing-pad line carriage interior (7 Dec 2026)

The owner asked for this ("The high speed rail interior needs graphic upgrades ... the one going from the landing pad to Low Quay"). The changes are all in `makeTrain` in `low-quay.js`:

- **Seats:** the cube seats are replaced with facing pairs of upholstered seats either side of the aisle. Each has a shell, a cushion with a rolled front, a reclined back, a headrest with a pale cover and an aisle armrest.
- **Ceiling:** a lit panel in a diffuser frame, coves, and luggage racks over the windows.
- **Fittings:** grab rails with hanging handles, a pole at each side of the doors, and door leaves with windows and a lit seam.
- **Lighting and floor:** an information screen over each door (LOW QUAY ⇄ LOW QUAY LANDING), a rubber aisle with blue edge lights, and a warm strip along the window sills.
- **Gangway and ends:** a gangway frame between the cars. Each end bulkhead has the cab door, a route map (HIGH-SPEED RAIL, LOW QUAY LANDING to LOW QUAY) and an emergency handle.

Everything is merged per material, so the car still draws in a handful of calls. The interior was built in code, not Blender. Blender was connected, but a model made there stays on the owner's PC and can't be brought into the build from this session.

## Kiko Bloom and the station benches (7 Dec 2026, the owner's request)

The owner sent a new NPC for the Low Quay high-speed rail station with walking, posing, wall-leaning and bench-sitting motions, and asked for benches people can sit on, a cute name, life-like animation with no jumps between motions, head tracking, and occasional glances at the nearest players. "Kiko Bloom" is this build's name for her; change `NAME` in `void-runner/kiko-bloom.js` to rename her.

- **Benches** (`void-runner/station-benches.js`): one three-seat design (wooden slats, steel frame, armrests, a faint warm strip underneath). Five along the west wall of the city station under the quay (they replace the four plain benches) and three against the station building on the landing-pad platform, all facing the tracks. They are walk solids. Seat positions are published for any NPC that sits.
- **Kiko** starts in the city station and spends 40 to 100 s on a bench, 25 to 60 s leaning on a pillar, or 14 to 32 s standing at the platform edge, then walks somewhere else. Every change is a weighted crossfade (`mixer()`): she speeds up and slows down with her stride, turns on the spot with small steps, sits with the recorded sit and stands with the same motion played backwards.
- **Head tracking**: `npc-look.js` turns her head and neck. Every 5 to 12 s, with even odds, she glances at the nearest player (you or another player in your instance) for 1.4 to 3.2 s, and she keeps looking at you while you stand close in front of her. Her head eases back afterwards (the new `soft` option; other users of `trackEncounter` are unchanged).
- **The shuttle**: when you take the pad-to-city shuttle from the station she is in, and she is out of your sight, she is usually (60%) already aboard, standing in the aisle a few metres ahead of you, and she gets off with you. She never appears or disappears in view.
- **Model**: the owner's Meshy model and ActorCore motions, prepared with `tools/animation-pipeline/prepare_station_npc.py` and `retarget_library.py` (new options `"anchor": "file"` and `"with_mesh": true`). The pack is private (`npc-kiko-bloom.vrpak`, licensed-assets repository). Licence notes: `docs/VOID_RUNNER_ASSET_LICENSES.md`.
- **Restrictions**: none added. She only boards out of the player's sight, which is a presentation rule (no visible popping), not a gameplay limit; `RIDE.chance` and `RIDE.unseen` set it.
- **Not done**: she has no voice or dialogue (none were supplied). The High Quay coastal line has no carriage interior, so she rides only the landing-pad shuttle.

## Coastal rail: the player stays aboard at each stop (8 Dec 2026, the owner's request)

The owner: "At each stop the player stays on the train ... If they do not [press E], after a dwell time the doors-closing / departure announcement plays and the train carries on to the next stop ... At the end of the line the player must get off."

- **How a journey runs** (`quay-freight-road.js`, the `railway.car` branch of `build()`): each leg is the same 40 s ride as before (`RIDE`). At a stop part-way along the line the train halts (the passing tunnel lights stop), the existing arrival call plays in the car ("We have arrived at <stop>", clip and on-screen line), and an **EXIT AT <STOP>** prompt (E) appears. Pressing it puts the player on that platform at the spawn point that platform's own train used. If not, after `DWELL` seconds the existing departure call ("This train will depart shortly. Stand clear of the doors.") plays, the prompt goes, and the train runs on to the next stop. The NEXT sign inside the car is redrawn for each leg.
- **Stop order** is unchanged: Low Quay, Greenhouse, Solar Panel Area, High Quay, in the direction boarded. `railway.leg(from, direction)` (`quay-coastal-rail.js`) returns the same item that platform's BOARD prompt uses, so every stop sets the player down exactly where boarding there would have.
- **Ends of the line** step the player off on arrival, as before: westbound at the Low Quay platform, eastbound in **High Quay rail security** (`high-quay-rail-security`, the security step is kept). High Quay is the end of the line going east, so nobody can stay aboard there; there is no case of riding through security.
- **Tuning:** `DWELL` (seconds at a stop, default 30; was 20 until the owner set 30 on 8 Dec 2026) sits beside `RIDE` in `quay-coastal-rail.js`; `phase()` there decides departing / moving / approaching / stopped / onward / end.
- **Prompt:** a single hidden interaction in the carriage's `interactions` list (`rail-exit-at-stop`, action `quay-coastal-exit`, registered with `VoidInteractions.register`). While the train stands at a stop it is shown and kept at the player's position, so E works anywhere in the 25 m car without facing a door.
- **Not changed:** the landing-pad shuttle (`quay-train` in `low-quay.js`), the platform clocks and departure boards, the voice clips and their text.
- **Restrictions:** none added, widened or removed. Test: `tests/quay-rail-carriage.test.cjs` (three new tests). Checked in the game (local build, software rendering, clock sped up): eastbound from Low Quay the train stopped at Greenhouse with EXIT AT GREENHOUSE (also from the far end of the car), went on after the dwell, stopped at Solar Panel Area, E put the player on the Solar platform; Solar to High Quay ended in rail security; westbound from High Quay it stopped at Solar and Greenhouse and ended on the Low Quay platform. No page errors.

## Landing-pad shuttle interior matches the coastal carriage (8 Dec 2026, the owner's request)

The owner: the shuttle between Low Quay Space Port and Low Quay "has different graphics than the rest. Can you make it the same." Only the interior in `makeTrain` (`low-quay.js`) changed; the shuttle's outside, its route, timing, announcements and Kiko's rides are untouched.

- Replaced the blue LED aisle, blue-fabric bucket seats, bright white ceiling panel and blue door seams with the coastal carriage's finishes: a dark iron deck, girder-steel wall lining and window pillars, long teal-grey upholstered benches along each wall on concrete plinths facing the aisle, angled steel luggage racks, a grab rail with drop handles each side, a slatted dark ceiling with two pale inlay lines and a dim cool lamp, sodium-amber strips under the benches, on the door seams and over the end doors.
- The door screens and the route map keep their text (LOW QUAY ⇄ LOW QUAY LANDING) in the coastal departure board's colours.
- Known, not changed (it is the same in the version before this change): during the ride, turning to look back towards the rear shows the track outside instead of the rear of the car.

## Shuttle ride: looking back showed the track outside (fixed 8 Dec 2026, the owner's request)

Cause: `renderRoom` in `babylon-renderer.js` placed the camera at the player and only then ran the scene's tick, and Low Quay's tick moves the train and sets the player from it. Each frame was drawn from where the player had been one frame earlier, so the camera trailed the train by one frame's travel (up to about 1 m per frame at 60 fps at full speed, and tens of metres on a slow frame). It could end up behind the car: looking back showed the track, and looking forward showed the car from its rear end. Now, if a tick moves the player, the camera moves the same distance before the frame is drawn. This applies to every scene and changes nothing where a tick does not move the player. Test: `tests/room-camera-follow.test.cjs`. Checked in the game: during the ride the camera sits on the player in the front car; looking back shows the gangway and the rear car, and looking forward shows the front car's end bulkhead.
