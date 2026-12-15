const test=require('node:test'),assert=require('node:assert/strict');
const jobs=require('../void-runner/quay-freight-jobs.js'),road=require('../void-runner/quay-freight-road.js');
test('a missing truck identifier is never a receipt and an unknown site cannot dispatch',()=>{
 const s={credits:100,story:{flags:{quayManifest:'lowHigh'}}};
 assert.deepEqual(jobs.offers('unknown',0),[]);
 for(const key of [undefined,null,'','  ',4]){
  const save=()=>true;
  assert.equal(jobs.change(s,'high','deliver',null,{key},save),false);
  assert.equal(jobs.change(s,'low','load',null,{key},save),false);
 }
 assert.deepEqual(s,{credits:100,story:{flags:{quayManifest:'lowHigh'}}});
});
test('a thrown save rolls back each transition and permits a single retry',()=>{
 const s={credits:100,story:{flags:{other:true}}},rig={key:'A',park:'bay'};
 for(const [site,action] of [['low','accept'],['low','load'],['high','deliver']]){
  const before=structuredClone(s);
  assert.equal(jobs.change(s,site,action,'lowHigh',rig,()=>{throw Error('quota');}),false);
  assert.deepEqual(s,before);
  assert.ok(jobs.change(s,site,action,'lowHigh',rig,()=>true));
 }
 assert.equal(jobs.change(s,'high','deliver',null,rig,()=>true),false);
 assert.deepEqual(s,{credits:950,story:{flags:{other:true,quayLoadsPaid:1}}});
});

for(const [key,job] of Object.entries(jobs.routes).filter(([key])=>['lowHigh','highLow','farmLow','farmHigh'].includes(key)))test(key+' requires pickup, the same rig and one signed receipt',()=>{
 const site=key==='highLow'?'high':'low',count=key==='farmLow'?4:1;
 let state={credits:60,story:{flags:{quayLoadsPaid:count}}};
 const rig={key:'carrier-1',park:'test'},save=()=>true;
 const act=(place,action,r=rig,s=save)=>jobs.change(state,place,action,key,r,s);
 assert.ok(act(site,'accept'));
 assert.equal(act(job.to,'deliver'),false);
 assert.equal(act(job.to,'load'),false);
 assert.equal(act(job.from,'load',null),false);
 assert.ok(act(job.from,'load'));
 state=JSON.parse(JSON.stringify(state));
 assert.equal(act(job.to,'deliver',{...rig,key:'carrier-2'}),false);
 assert.equal(act(job.from,'deliver'),false);
 assert.equal(act(job.to,'deliver',rig,()=>false),false);
 assert.equal(state.credits,60);
 assert.ok(act(job.to,'deliver'));assert.equal(act(job.to,'deliver'),false);
 assert.equal(state.credits,60+job.pay);
 assert.deepEqual(state.story.flags,{quayLoadsPaid:count+1});
});
test('receiver dispatch unlocks after 014 and covers all six freight legs repeatedly',()=>{
 const directions=new Set(),rig={key:'warehouse-01-freight',park:'parked'},save=()=>true;
 for(const [who,contact] of Object.entries(jobs.contacts)){
  let state={credits:0,universe:{missions:{'m014-two-deliveries':{acquired:true,completed:false}}},story:{flags:{}}};
  const offers=()=>jobs.offers(contact.site,0,who,state);
  assert.deepEqual(offers(),[]);
  assert.equal(jobs.change(state,contact.site,'accept',contact.loads[0],null,save,who),false);
  state.universe.missions['m014-two-deliveries'].completed=true;
  assert.deepEqual(jobs.offers('low',0,who,state),[]);
  for(const key of offers()){
   const route=jobs.routes[key];directions.add(route.from+'/'+route.to);
   for(let trip=0;trip<2;trip++){
    const before=state.credits;
    assert(jobs.change(state,contact.site,'accept',key,null,save,who));
    assert(!jobs.change(state,contact.site,'accept',key,null,save,who));
    assert(!jobs.change(state,route.to,'load',key,rig,save));
    assert(jobs.change(state,route.from,'load',key,rig,save));
    state=JSON.parse(JSON.stringify(state));
    assert(!jobs.change(state,route.to,'deliver',key,{...rig,key:'other'},save));
    assert(!jobs.change(state,route.to,'deliver',key,rig,()=>false));assert.equal(state.credits,before);
    assert(jobs.change(state,route.to,'deliver',key,rig,save));
    assert(!jobs.change(state,route.to,'deliver',key,rig,save));assert.equal(state.credits,before+route.pay);
   }
  }
 }
 assert.deepEqual([...directions].sort(),['farm/high','farm/low','high/farm','high/low','low/farm','low/high']);
});

test('all dispatch points are walkable and all marked bays are drivable',()=>{
 for(const [scene,d] of Object.entries(road.docks)){
  const layout=road.layout(scene);
  for(const item of layout.interactions.filter(i=>i.action==='quay-manifest')){
   const [x,,z]=item.position;
   assert.ok(layout.walkable(x,z,.4),item.id);
   assert.ok(!layout.solids.some(s=>Math.abs(x-s.position[0])<s.size[0]/2+.4&&Math.abs(z-s.position[2])<s.size[2]/2+.4),item.id);
  }
  for(const delta of [-8,8])assert.ok(road.deck(scene,d.bay.x,d.bay.z+delta,1.5),scene);
 }
 assert.deepEqual(jobs.offers('low',0),['lowHigh']);assert.deepEqual(jobs.offers('farm',1),[]);
});
