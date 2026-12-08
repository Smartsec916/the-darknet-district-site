// The camera keeps up with a player that a scene moves during its tick (the Low Quay shuttle carries the player with the moving train). It used to be placed
// before the scene ticks, so during the ride it trailed the train by one frame's travel and, on a slow frame, ended up outside the car (looking back showed track).
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
test('renderRoom moves the camera with the player after the scene ticks and before drawing',()=>{
 const src=fs.readFileSync(require.resolve('../void-runner/babylon-renderer.js'),'utf8');
 const body=src.slice(src.indexOf('function renderRoom('),src.indexOf('function qualitySet('));
 const place=body.indexOf('camera.position.set(player.x, player.y, player.z)'),tick=body.indexOf('planetHandle?.tick(time)'),follow=body.indexOf('camera.position.z+=player.z-placed.z'),draw=body.indexOf('scene.render()');
 assert.ok(place>=0&&tick>place,'camera placed, then the scene ticks');
 assert.ok(follow>tick&&draw>follow,'the camera follows any move the tick made, before the frame is drawn');
});
