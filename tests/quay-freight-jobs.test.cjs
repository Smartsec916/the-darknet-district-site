const test=require('node:test'),assert=require('node:assert/strict');
const jobs=require('../void-runner/quay-freight-jobs.js'),road=require('../void-runner/quay-freight-road.js');
for(const [key,job] of Object.entries(jobs.routes))test(key+' requires pickup, the same rig and one signed receipt',()=>{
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
