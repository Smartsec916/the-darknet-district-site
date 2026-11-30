# Comms Relays and Patrol Stations

## Comms Relays

| Asset | Model | Use |
| --- | --- | --- |
| Comms Relay T-07, functional | `void-runner/assets/models/relay/relay-t07-functional.glb` | Online model with intact solar arrays |
| Comms Relay T-07, damaged | `void-runner/assets/models/relay/relay-t07-damaged.glb` | Offline model with the looping **Service Panel Sparks** clip |

The existing Tessaly freight relay keeps its current signal ID, behavior, and placement. New relays can reuse these two models with their own designations and scan records when their routes are authored.

## Patrol Stations

| Asset | Model | Use |
| --- | --- | --- |
| The Function orbital inspection station, exterior | `void-runner/assets/models/patrol-stations/function-patrol-station-exterior.glb` | Armored exterior with player and patrol berth geometry |
| The Function orbital inspection station, assembled | `void-runner/assets/models/patrol-stations/function-patrol-station-assembled.glb` | Exterior and spatial blockout of processing, admin, crew, and engineering decks |

The three bays share the existing 36 × 30 × 9 m station footprint and 20 × 7 m ship openings. Personnel clearances use 3.2 × 3.4 m openings and a 4.4 m landing corridor. The ships in the export are display models. Later integration will need gameplay collision, docking transforms, characters, patrol and inspection logic, and interaction placement. The editable station and both exports can be rebuilt using `tools/assets/build_function_station.py` with Blender 5.3.
