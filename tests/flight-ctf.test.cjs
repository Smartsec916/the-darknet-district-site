const test=require('node:test'),assert=require('node:assert/strict'),ctf=require('../void-runner/flight-ctf.js');
for(const team of [0,1])test('fly-through capture for team '+team,()=>{
 const game=ctf.create(),base=ctf.bases[team],enemy=ctf.bases[1-team],id='pilot';
 const cross=(spot)=>ctf.pass(game,id,team,{...spot,z:spot.z-40},{...spot,z:spot.z+40});
 assert.equal(cross(base),undefined);
 assert.equal(cross(enemy),'pickup');
 assert.equal(ctf.pass(game,'other',team,enemy,enemy),undefined);
 assert.equal(cross(base),'score');assert.equal(cross(base),undefined);assert.equal(game.score[team],1);
 cross(enemy);ctf.release(game,id);assert.equal(cross(base),undefined);
});
test('each jump crosses exactly one adjacent system and system changes cannot trigger pickup',()=>{
 const p={...ctf.bases[0]},g=ctf.create();
 assert.equal(ctf.jump(p,2),false);assert.equal(ctf.jump(p,-1),false);
 assert.ok(ctf.jump(p,1));assert.equal(p.system,1);
 assert.equal(ctf.pass(g,'p',0,p,ctf.bases[1]),undefined);
 assert.ok(ctf.jump(p,1));assert.equal(p.system,2);assert.equal(ctf.jump(p,1),false);
});
test('station flags can only be stolen and scored in their own bar rooms',()=>{
 const game=ctf.create(true);
 for(const team of [0,1]){
  const theirs=ctf.bases[1-team],ours=ctf.bases[team];
  assert.equal(ctf.pass(game,'pilot',team,theirs,theirs),undefined);
  const touch=(system,spot)=>ctf.pass(game,'pilot',team,null,{system,...spot},true);
  assert.equal(touch(theirs.system,ctf.hangar),undefined);
  assert.equal(touch(theirs.system,ctf.bar),'pickup');
  assert.equal(ctf.pass(game,'pilot',team,ours,ours),undefined);
  assert.equal(touch(ours.system,ctf.bar),'score');
 }
});
