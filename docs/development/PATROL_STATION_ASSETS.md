# Comms Relays and Patrol Stations

## Comms Relays

| Asset | Model | Use |
| --- | --- | --- |
| Comms Relay T-07, functional | `void-runner/assets/models/relay/relay-t07-functional.glb` | Online model with intact solar arrays |
| Comms Relay T-07, damaged | `void-runner/assets/models/relay/relay-t07-damaged.glb` | Offline model with the looping **Service Panel Sparks** clip |

Tessaly has T-07 through T-10. Stale has S-01 through S-04. Each is a flight destination that keeps the pilot in open space. T-07 shares its original coordinates, signal ID and damage state with the Tessaly freight encounter.

## Patrol Stations

| Asset | Model | Use |
| --- | --- | --- |
| The Function orbital inspection station, exterior | `void-runner/assets/models/patrol-stations/function-patrol-station-exterior.glb` | Armored exterior with player and patrol berth geometry |
| The Function orbital inspection station, assembled | `void-runner/assets/models/patrol-stations/function-patrol-station-assembled.glb` | Exterior and spatial blockout of processing, admin, crew, and engineering decks |

Tessaly Patrol Station and Stale Patrol Station use the exterior export in flight. H01 aligns with the player’s docking approach. The two patrol berths retain their display ships. On foot, the stations use the walkable station layout. The assembled export also contains blockouts for future inspection and crew spaces.

Tessaly’s placements appear with Rook’s navigation coordinates. Stale’s placements appear after access to Stale. The station and relay coordinates are defined in `void-runner/universe.js`. Rebuild the station exports with `tools/assets/build_function_station.py` and Blender 5.3.
