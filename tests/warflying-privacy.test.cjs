const test=require('node:test'),assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs');
const C=require('../void-runner/campaign'),P=require('../void-runner/progression'),W=require('../void-runner/warflying');
function runtime(){
 const state=C.fresh();
 state.credits=5000;state.activeShip='starter';
 state.story.flags.deviceApps='warflying';state.story.flags.warflyingActive=true;
 state.warflying=W.fresh();
 W.observe(state.warflying,{sourceId:'station:meridian',confidence:'confirmed',place:'erebus'},100);
 assert.equal(W.queue(state.warflying).length,1);
 const ctx=vm.createContext({state,mode:'dock',VoidProgression:P,VoidWarFlying:W,
  VoidWarFlyingScan:require('../void-runner/warflying-scan'),VoidComms:require('../void-runner/comms'),
  VoidSignals:require('../void-runner/signals'),VoidUniverse:require('../void-runner/universe'),
  document:{head:{append(){}},body:{append(){}},createElement(){return {};}},
  openMissionLog(){},update(){},save(){},setHudHidden(){},announce(){}});
 vm.runInContext(fs.readFileSync(require.resolve('../void-runner/warflying-scanner'),'utf8'),ctx);
 return ctx;
}
test('privacy blocks new collection and interrupted uploads on the active ship, preserving records and app choice',()=>{
 const ctx=runtime(),s=ctx.state,x=ctx.VoidWarFlyingScanner;
 assert.ok(P.buy(s,'warflying-scrambler','admin'));
 assert.ok(x.installed);assert.ok(x.upload(true));
 const records=JSON.stringify(s.warflying.records);
 assert.ok(P.install(s,'signal','warflying-scrambler'));
 assert.ok(x.requested);assert.equal(x.installed,false);
 assert.equal(x.setActive(true),false);ctx.update(12);
 assert.equal(x.transfer,null);assert.equal(x.upload(true),false);
 assert.equal(JSON.stringify(s.warflying.records),records);
 assert.equal(W.queue(s.warflying).length,1);
 assert.ok(P.buy(s,'warflying-module'));assert.ok(P.install(s,'signal','warflying-module'));
 assert.ok(x.installed);assert.ok(x.upload(true));
 assert.ok(P.install(s,'signal','warflying-scrambler'));
 x.setActive(false);assert.equal(x.requested,false);
 assert.ok(P.install(s,'signal','warflying-module'));assert.equal(x.installed,false);
});
test('practice time and transfers leave campaign WarFlying records alone in both modes',()=>{
 for(const mode of ['skirmish','play']){
  const ctx=runtime(),x=ctx.VoidWarFlyingScanner;
  const before=JSON.stringify(ctx.state.warflying);
  ctx.mode=mode;if(mode==='play')ctx.VoidFlightSkirmish={active:{status:'active'}};
  assert.equal(x.upload(true),false);
  ctx.update(15);
  assert.equal(JSON.stringify(ctx.state.warflying),before);
 }
});
