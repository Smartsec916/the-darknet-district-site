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
