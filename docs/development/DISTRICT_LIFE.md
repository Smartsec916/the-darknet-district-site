# District life: what the residents do (15 Nov 2026)

The owner: "Many the NPCs in The Darknet District aren't doing anything, just standing there. Make them go over to the Arcade Games, play the Games with no games in them for a while, walk into the Store to look around, go to the bar and order a drink or oxygen. Give about half of the NPCs at the Bar oxygen masks while they're there."

## What happens

The seven people the District already stands in the hallway, by the VR glass and at the bar (`crew-hall-talk1/2/3`, `crew-hall-watch1`, `crew-vr-watch`, `crew-bar1`, `crew-bar2`; several are named residents with their own models) now each run an eight-minute round: a minute or two at their own spot, a walk to one place, a stay there, a walk to a second place, a stay, and the walk home.

- Places: in front of each of the five arcade cabinets (playable or not), four spots in the store, four spots at the bar counter.
- In one round no two residents are sent to the same first place or the same second place.
- It runs on the clock, like Dax, so every player sees the same person in the same place. Residents are offset from each other so they do not all leave together.
- At the bar about half of the visitors wear a clear oxygen mask with a tube (decided per visit); of the two people whose own spot is the bar, one (`crew-bar1`) wears one there.
- While a resident is at their own spot the game animates them exactly as before (talking, looking, the small variety clips).

## Code

- `void-runner/district-life.js`: pure rules (`HOMES`, `PLACES`, `round`, `at`) and the browser part that moves the figures and builds the mask. Test: `tests/district-life.test.cjs`.
- `void-runner/crowd.js`: `VoidCrowd.controller(node)` gives the animation controller of a figure the scene placed. Also fixed here: a clip Blender exported as `walk.001` is now found as `walk` (this is why Dax glided instead of walking).
- `void-runner/babylon-renderer.js`: an ambient figure with `metadata.life` set is left alone by the scene's own idle variety.
- Walks go out to the hallway's centre line, along it, and in. Every place and path was checked against the District's collision boxes in a browser (none blocked).

## Limits

- Residents walk through each other and through the player; there is no avoidance.
- The mask is placed on the standing figure's face and tied to the head bone; it was checked on the District looks at medium quality (see the handoff for the pictures taken).
- The terrace smokers, the staff (Admin, Iris, Nyx), the VR players and Dax are not part of this.
- No lines are spoken at the bar; "ordering" is standing at the counter with a drink or talk clip.

## Hanging out in the hallway, and walking round corners (3 Dec 2026)

The owner: "NPCs frequently remain motionless … occasionally approach nearby NPCs and socialize … sit … should not appear synchronized", and "NPCs frequently make abrupt 90-degree turns … resemble how a real person walks around a corner".

**Hanging out.** Between rounds a resident no longer only stands at their own spot.

- The clock is cut into 90-second windows. In each window one of four places in the hallway is "where people are": the east bench, the west bench, and a spot against the east and the west wall. Every resident who is at their own spot for that whole window decides for themselves (a little over an even chance) whether to walk over.
- So sometimes nobody is out, sometimes one person sits or stands alone and looks about, sometimes two or three are together. Together they face each other; one talks while the others listen, and the turn passes on every few seconds. A listener sometimes laughs or shrugs. On a bench they sit (the first two to arrive; a third stands facing them).
- Stays differ in length because each person's walk there and back is different; they leave and return one by one, not as a block.
- The places are against the walls, at least a metre from every doorway, and nobody stands nearer the middle of the hallway than 1.1 m, so the way through stays free.
- Nobody is taken out of the arcade, the store or the bar for this, and it runs on the clock, so every player sees the same people in the same place.
- Device checks are the existing ones (`npc-device.js`), unchanged.
- Fixed on the way: two residents whose stays at the same place overlapped stood inside each other. The later one now stands 0.8 m to the side for that stay.

**Corners.** `void-runner/npc-corner.js` (`VoidNPCCorner.round`) turns each sharp corner of a route into a short curve through the inside of the turn. It is applied inside the shared pathfinder (`VoidNPCEscort.gridRoute`), so escorts, schedules, visitors and everything else that uses it get it, and in the residents' own hallway routes. It never moves the first or last point of a route (doors, chairs, counters are reached exactly as before), tests every curve against the same obstacles as the route, and leaves a corner sharp when no clear curve exists. The body turns toward its heading over about a third of a second instead of at once. The mission arrow (`guide-route.js`) keeps the plain route. The pathfinding itself is unchanged.

Code: `district-life.js` (`NOOKS`, `gathering`, `hang`, `hallWay`), `npc-corner.js`, `npc-escort.js`. Tests: `tests/district-life.test.cjs` (5 new), `tests/npc-corner.test.cjs` (7).

Limits: the figures have no lean clip, so "leaning" is standing with the back to the wall; sitting down and standing up are not animated for residents (they are seated when they arrive); walking residents still pass through each other.
