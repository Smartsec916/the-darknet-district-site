// The warp graphic (the owner, 8 Dec 2026: "warping should have a warp graphic, planets and asteroid should go past").
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const W=require('../void-runner/warp-visuals.js');
test('the drive builds up, holds and fades with the deceleration',()=>{
 assert.equal(W.strength(0,20),0);assert.equal(W.strength(.5,20),1);assert.ok(W.strength(.99,20,3)<.1);assert.ok(W.strength(.03,20)<1&&W.strength(.03,20)>0);
});
test('several planets go past during every warp, one after another, from far ahead to behind the ship',()=>{
 assert.ok(W.PLANETS.length>=3);
 for(const p of W.PLANETS){
  const start=W.planetPass(p,p.at+.001),end=W.planetPass(p,p.at+p.span-.001);
  assert.ok(start.z>2500&&end.z<0,'comes from far ahead and ends behind');
  assert.ok(Math.hypot(p.x,p.y)>330*p.size/2+60,'never through the ship');
  assert.equal(W.planetPass(p,p.at-.01),null);
 }
 for(let pr=.1;pr<.9;pr+=.05)assert.ok(W.PLANETS.some(p=>W.planetPass(p,pr)),'a planet in view at '+pr.toFixed(2));
});
test('streaks rush past and start again ahead',()=>{
 const a=W.streakDepth(3,0),b=W.streakDepth(3,10);assert.ok(b<a,'they come towards the ship');
 for(let d=0;d<500;d+=7)assert.ok(W.streakDepth(5,d)<=W.TUNNEL.ahead+200&&W.streakDepth(5,d)>=-60);
});
test('the renderer builds the warp graphic and sends asteroids past close to the canopy; the game page loads it',()=>{
 const r=fs.readFileSync(require.resolve('../void-runner/babylon-renderer.js'),'utf8');
 assert.ok(r.includes('VoidWarpVisuals.create(')&&r.includes('warpFx?.update('));
 assert.ok(/offset=9\+\(i%7\)\*6/.test(r),'asteroids pass 9 to 45 m from the line of flight');
 for(const f of ['void-runner.html','static/void-runner.html'])assert.ok(fs.readFileSync(f,'utf8').includes('src="void-runner/warp-visuals.js"'),f);
});

test('the tunnel is dark at both cuts and seeks by distance on every preset',()=>{
 for(const k of [W.strength(0,20),W.strength(1,20)]){
  const {tube,halo,trail}=W.tunnelPose(750,k,false);
  assert.deepEqual([tube,halo,trail],[0,0,0]);
 }
 const pose=W.tunnelPose(752,1,false);
 assert.ok(pose.trail>0&&pose.tube>0&&pose.halo>0);
 for(let i=0;i<60;i++)W.tunnelPose(i*752/60,1,false);
 assert.deepEqual(W.tunnelPose(752,1,false),pose);
 const still=W.tunnelPose(1,1,true);
 assert.equal(still.trail,0);assert.ok(still.tube<pose.tube);
 assert.deepEqual(still,W.tunnelPose(990,1,true));
});
