'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const O=require('../void-runner/ncz-npc-ownership.js'),D=require('../void-runner/ncz-npc-destination.js');
const source=fs.readFileSync(path.join(__dirname,'../void-runner/babylon-renderer.js'),'utf8');
const a=source.indexOf('  let streetOwnership=null,lastStreetSweep=0;'),b=source.indexOf('  async function prepareRoom(def, task)',a);
assert.ok(a>=0&&b>a);
function fixture(){
 const state={},user={uid:'pilot'},engine={},scene={isDisposed:false,getEngine:()=>engine,meshes:[]};
 const floor={getScene:()=>scene,isDisposed:()=>false,isEnabled:()=>true};scene.meshes.push(floor);
 let optionsSeen;
 const babylon={Vector3:class{constructor(x,y,z){Object.assign(this,{x,y,z});}},Ray:class{constructor(origin){this.origin=origin;}intersectsMesh(mesh){return mesh.hit(this.origin);}}};
 engine.scenes=[scene];
 const root={VoidAccount:{user},VoidNpcOwnership:O,VoidStreetPair:{start(options){
  optionsSeen=options;
  let disposed=false,hook=null;
  const made={isGateSourceDisposed(){hook?.();return disposed;},disposedGateSourcesPending:()=>false,reconcileDisposedGateSources(){}};
  return {made,dispose(){disposed=true;},setHook(fn){hook=fn;}};
 }}};
 const builder={build(options){
  const pair=options.startStreetPair?.({scene,where:{scene:'street',quarter:'avenue'}});
  return {pair,streetPair:pair,quarter:'avenue',streetFloors:Object.freeze([floor]),dispose(){pair?.dispose();}};
 }};
 const api=new Function('root','state','VoidNeoChinatown','performance','engine','scene','B',
  'let districtHandle=null,room=null,roomRoot=null,walkingLocation=null;'+source.slice(a,b)+
  'return {open(def,parent){room=def;roomRoot=parent;districtHandle=buildDistrictWithStreetOwnership(def,{state,parent});return districtHandle;},captureStreetPreparation,commitStreetPreparation,probeCommittedStreetArrivalGround,probeCommittedStreetArrivalCollision:typeof probeCommittedStreetArrivalCollision==="function"?probeCommittedStreetArrivalCollision:null,probeCommittedStreetSegmentCollision:typeof probeCommittedStreetSegmentCollision==="function"?probeCommittedStreetSegmentCollision:null,setWalking:value=>{walkingLocation=value;},revokeStreetAdmission,replaceScene:value=>{scene=value;},replaceRoot:value=>{roomRoot=value;},replaceCampaign:value=>{state=value;},replaceEngine:value=>{engine=value;}};'
 )(root,state,builder,{now:()=>0},engine,scene,()=>babylon);
 const def={id:'avenue',area:'street',quarter:'avenue',bounds:[50,50],solids:[{id:'remote',position:[20,1,20],size:[1,2,1]}]},parent={isDisposed:()=>false,getScene:()=>scene},task={signal:{aborted:false}};
 const handle=api.open(def,parent);
 return {...api,root,user,state,def,parent,scene,engine,floor,task,handle,options:()=>optionsSeen};
}
test('renderer street preparation receipt is exact, single-use and grants no generation',()=>{
 const f=fixture(),receipt=f.captureStreetPreparation(f.handle,f.def,f.task);
 assert.ok(receipt);assert.ok(Object.isFrozen(receipt));
 assert.equal(f.captureStreetPreparation(f.handle,f.def,f.task),null);
 assert.equal(f.commitStreetPreparation(f.def,{}),false);
 assert.equal(f.commitStreetPreparation(f.def,receipt),true);
 assert.equal(f.commitStreetPreparation(f.def,receipt),false);
 assert.equal(f.options().sourceGeneration,null);
 assert.equal(f.options().readCompletedMountGeneration(),null);
});
test('renderer street preparation rejects aborted, disposed and wrong-root evidence',()=>{
 for(const invalidate of [f=>{f.task.signal.aborted=true;},f=>{f.scene.isDisposed=true;},f=>f.replaceRoot({})]){
  const f=fixture();invalidate(f);
  assert.equal(f.captureStreetPreparation(f.handle,f.def,f.task),null);
 }
});
test('renderer street commit revalidates account, quarter, task and scene after preparation',()=>{
 for(const invalidate of [f=>{f.root.VoidAccount.user={uid:'pilot'};},f=>{f.def.quarter='other';},f=>{f.task.signal.aborted=true;},f=>f.replaceScene({}),f=>f.replaceRoot({})]){
  const f=fixture(),receipt=f.captureStreetPreparation(f.handle,f.def,f.task);assert.ok(receipt);
  invalidate(f);assert.equal(f.commitStreetPreparation(f.def,receipt),false);
 }
});
test('renderer street commit consumes receipt before reentrant callback and refuses revoked mount',()=>{
 const f=fixture(),receipt=f.captureStreetPreparation(f.handle,f.def,f.task);assert.ok(receipt);
 let nested;
 f.handle.pair.setHook(()=>{nested=f.commitStreetPreparation(f.def,receipt);f.revokeStreetAdmission(f.handle);});
 assert.equal(f.commitStreetPreparation(f.def,receipt),false);
 assert.equal(nested,false);
 assert.equal(f.commitStreetPreparation(f.def,receipt),false);
});
test('renderer stale receipt and retired handle cannot consume successor receipt',()=>{
 const f=fixture(),old=f.captureStreetPreparation(f.handle,f.def,f.task);assert.ok(old);
 f.handle.dispose();
 const next=f.open(f.def,f.parent),receipt=f.captureStreetPreparation(next,f.def,f.task);assert.ok(receipt);
 f.revokeStreetAdmission(f.handle);
 assert.equal(f.commitStreetPreparation(f.def,old),false);
 assert.equal(f.commitStreetPreparation(f.def,receipt),true);
});

test('renderer receipt rejects substituted completed handle or floor membership before capture',()=>{
 for(const invalidate of [
  f=>{f.handle.streetPair={...f.handle.pair};},
  f=>{f.handle.quarter='other';},
  f=>{f.handle.streetFloors=Object.freeze([f.floor]);},
  f=>{f.scene.meshes=[];},
  f=>{f.floor.isDisposed=()=>true;},
  f=>{f.floor.isEnabled=()=>false;},
  f=>{f.floor.getScene=()=>({});}
 ]){
  const f=fixture();invalidate(f);
  assert.equal(f.captureStreetPreparation(f.handle,f.def,f.task),null);
  assert.equal(f.options().readCompletedMountGeneration(),null);
 }
});
test('renderer receipt rechecks exact completed handle and live floors at commit',()=>{
 for(const invalidate of [
  f=>{f.handle.streetPair={...f.handle.pair};},
  f=>{f.handle.quarter='other';},
  f=>{f.handle.streetFloors=Object.freeze([f.floor]);},
  f=>{f.scene.meshes=[];},
  f=>{f.floor.isDisposed=()=>true;},
  f=>{f.floor.isEnabled=()=>false;},
  f=>{f.floor.getScene=()=>({});}
 ]){
  const f=fixture(),receipt=f.captureStreetPreparation(f.handle,f.def,f.task);
  assert.ok(receipt);invalidate(f);
  assert.equal(f.commitStreetPreparation(f.def,receipt),false);
  assert.equal(f.options().readCompletedMountGeneration(),null);
 }
});
test('renderer receipt rechecks live floor membership after scheduler callback',()=>{
 const f=fixture(),receipt=f.captureStreetPreparation(f.handle,f.def,f.task);
 assert.ok(receipt);f.handle.pair.setHook(()=>{f.scene.meshes=[];});
 assert.equal(f.commitStreetPreparation(f.def,receipt),false);
 f.scene.meshes.push(f.floor);
 assert.equal(f.commitStreetPreparation(f.def,receipt),false);
 assert.equal(f.options().readCompletedMountGeneration(),null);
});


test('renderer preparation rejects parent or scene invalidated during scheduler readiness',()=>{
 for(const invalidate of [
  f=>{f.parent.isDisposed=()=>true;},
  f=>{f.parent.getScene=()=>({});},
  f=>{f.scene.isDisposed=true;},
  f=>{f.scene.getEngine=()=>({});}
 ]){
  const f=fixture();f.handle.pair.setHook(()=>invalidate(f));
  assert.equal(f.captureStreetPreparation(f.handle,f.def,f.task),null);
  assert.equal(f.options().readCompletedMountGeneration(),null);
 }
});
test('renderer commit rejects parent or scene invalidated during scheduler readiness',()=>{
 for(const invalidate of [
  f=>{f.parent.isDisposed=()=>true;},
  f=>{f.parent.getScene=()=>({});},
  f=>{f.scene.isDisposed=true;},
  f=>{f.scene.getEngine=()=>({});}
 ]){
  const f=fixture(),receipt=f.captureStreetPreparation(f.handle,f.def,f.task);
  assert.ok(receipt);f.handle.pair.setHook(()=>invalidate(f));
  assert.equal(f.commitStreetPreparation(f.def,receipt),false);
  assert.equal(f.commitStreetPreparation(f.def,receipt),false);
  assert.equal(f.options().readCompletedMountGeneration(),null);
 }
});

function groundFixture(){
 const f=fixture();f.root.VoidExplorer=require('../void-runner/exploration-controller.js');const scope=Object.freeze({from:'oldtown',to:'avenue',lane:'test:foot',link:'gate:test:foot'});
 const point={x:2,z:3},entry={...point,yaw:0},lane={key:scope.lane,kind:'foot',gate:'test'},gate={shut:false};
 f.root.VoidNpcDestination={createDestinationStreetArrivalGround:D.createDestinationStreetArrivalGround};
 f.root.VoidQuarters={valid:q=>['oldtown','avenue'].includes(q),lane:id=>id===scope.lane?lane:null,gate:id=>id==='test'?gate:null,endOf:()=>true,beyond:()=>({quarter:'avenue'})};
 f.root.VoidNPCAreas={get:()=>({quarter:'avenue'}),check:()=>({ok:true}),areaOf:()=> 'area',groundY:()=>.18};
 f.root.VoidNPCEscort={areaOfQuarter:()=> 'area',linkById:id=>id===scope.link?{kind:'gate',ends:{area:{ahead:entry}}}:null};
 f.floor.computeWorldMatrix=()=>{};
 f.floor.hit=origin=>({hit:origin.x===point.x&&origin.z===point.z,pickedMesh:f.floor,pickedPoint:{y:.18}});
 return {...f,scope,point,commit(){const receipt=f.captureStreetPreparation(f.handle,f.def,f.task);assert.ok(receipt);f.setWalking(f.def);assert.equal(f.commitStreetPreparation(f.def,receipt),true);}};
}
test('committed street arrival ground uses actual canonical probe only after location commit',()=>{
 const f=groundFixture();
 assert.equal(f.probeCommittedStreetArrivalGround(f.scope,f.point),null);
 f.commit();
 assert.equal(f.probeCommittedStreetArrivalGround(f.scope,f.point),.18);
 assert.equal(f.probeCommittedStreetArrivalGround(f.scope,{x:2,z:4}),null);
 assert.equal(f.probeCommittedStreetArrivalGround({...f.scope},f.point),null);
 assert.equal(f.options().readCompletedMountGeneration(),null);
});
test('committed street arrival ground rejects missing physical hit, wrong height and decoy mesh',()=>{
 const f=groundFixture();f.commit();
 for(const hit of [
  ()=>({hit:false}),
  ()=>({hit:true,pickedMesh:f.floor,pickedPoint:{y:.4}}),
  ()=>({hit:true,pickedMesh:{},pickedPoint:{y:.18}})
 ]){
  f.floor.hit=hit;assert.equal(f.probeCommittedStreetArrivalGround(f.scope,f.point),null);
 }
 assert.equal(f.options().readCompletedMountGeneration(),null);
});
test('committed street arrival ground fails closed when ownership or scene disappears during the ray',()=>{
 for(const invalidate of [f=>f.revokeStreetAdmission(f.handle),f=>{f.engine.scenes=[];},f=>{f.scene.meshes=[];}]){
  const f=groundFixture();f.commit();
  f.floor.hit=()=>{invalidate(f);return {hit:true,pickedMesh:f.floor,pickedPoint:{y:.18}};};
  assert.equal(f.probeCommittedStreetArrivalGround(f.scope,f.point),null);
  assert.equal(f.options().readCompletedMountGeneration(),null);
 }
});

test('committed arrival ground cannot outlive a canonical gate route changed during the ray',()=>{
 for(const invalidate of [
  f=>{const g=f.root.VoidQuarters.gate('test');g.shut=true;return ()=>{g.shut=false;};},
  f=>{const l=f.root.VoidQuarters.lane(f.scope.lane);l.kind='vehicle';return ()=>{l.kind='foot';};},
  f=>{const q=f.root.VoidQuarters,prior=q.beyond;q.beyond=()=>({quarter:'other'});return ()=>{q.beyond=prior;};}
 ]){
  const f=groundFixture();f.commit();const original=f.floor.hit;let restore;
  f.floor.hit=origin=>{restore=invalidate(f);return original(origin);};
  assert.equal(f.probeCommittedStreetArrivalGround(f.scope,f.point),null);
  restore();f.floor.hit=original;
  assert.equal(f.probeCommittedStreetArrivalGround(f.scope,f.point),.18);
  assert.equal(f.options().readCompletedMountGeneration(),null);
 }
});

test('committed arrival collision needs the exact walking layout and canonical physical point',()=>{
 const f=groundFixture();
 assert.equal(f.probeCommittedStreetArrivalCollision(f.scope,f.point),false);
 f.commit();
 assert.equal(f.probeCommittedStreetArrivalCollision(f.scope,f.point),true);
 assert.equal(f.probeCommittedStreetArrivalCollision(f.scope,{x:3,z:3}),false);
 f.setWalking({...f.def});
 assert.equal(f.probeCommittedStreetArrivalCollision(f.scope,f.point),false);
 f.setWalking(f.def);
 assert.equal(f.probeCommittedStreetArrivalCollision(f.scope,f.point),true);
 assert.equal(f.options().readCompletedMountGeneration(),null);
});
test('committed arrival collision uses current door and obstruction state without ignoring solids',()=>{
 const f=groundFixture();f.commit();
 const door={id:'door',position:[2,1,3],size:[.5,2,.5],open:false};
 f.def.solids.push(door);
 assert.equal(f.probeCommittedStreetArrivalCollision(f.scope,f.point),false);
 door.open=true;
 assert.equal(f.probeCommittedStreetArrivalCollision(f.scope,f.point),true);
 f.def.solids.push({id:'crate',position:[2,1,3],size:[1,1,1]});
 assert.equal(f.probeCommittedStreetArrivalCollision(f.scope,f.point),false);
 assert.equal(f.options().readCompletedMountGeneration(),null);
});
test('committed arrival collision fails closed for missing or malformed live collision data',()=>{
 const f=groundFixture();f.commit();const solids=f.def.solids;
 f.def.solids=[{id:'bad',position:[NaN,0,0],size:[1,1,1]}];
 assert.equal(f.probeCommittedStreetArrivalCollision(f.scope,f.point),false);
 f.def.solids=[];
 assert.equal(f.probeCommittedStreetArrivalCollision(f.scope,f.point),false);
 f.def.solids=solids;f.def.bounds=[0,50];
 assert.equal(f.probeCommittedStreetArrivalCollision(f.scope,f.point),false);
 f.def.bounds=[50,50];f.root.VoidExplorer=null;
 assert.equal(f.probeCommittedStreetArrivalCollision(f.scope,f.point),false);
});
test('committed arrival collision rejects a walking location replaced during collision evaluation',()=>{
 const f=groundFixture();f.commit();
 const original=f.root.VoidExplorer;
 f.root.VoidExplorer={blocked(x,z,def){assert.equal(def,f.def);f.setWalking({...def});return original.blocked(x,z,def);}};
 assert.equal(f.probeCommittedStreetArrivalCollision(f.scope,f.point),false);
 f.root.VoidExplorer=original;f.setWalking(f.def);
 assert.equal(f.probeCommittedStreetArrivalCollision(f.scope,f.point),true);
 assert.equal(f.options().readCompletedMountGeneration(),null);
});
test('committed arrival collision rejects live door changes during the collision callback',()=>{
 const f=groundFixture();f.commit();const original=f.root.VoidExplorer;
 const door={id:'door',position:[2,1,3],size:[.5,2,.5],open:true};f.def.solids.push(door);
 f.root.VoidExplorer={blocked(x,z,def){const blocked=original.blocked(x,z,def);door.open=false;return blocked;}};
 assert.equal(f.probeCommittedStreetArrivalCollision(f.scope,f.point),false);
 f.root.VoidExplorer=original;door.open=true;
 assert.equal(f.probeCommittedStreetArrivalCollision(f.scope,f.point),true);
 assert.equal(f.options().readCompletedMountGeneration(),null);
});

test('committed collision rechecks canonical route after the collision callback',()=>{
 for(const invalidate of [
  f=>{const g=f.root.VoidQuarters.gate('test');g.shut=true;return ()=>{g.shut=false;};},
  f=>{const l=f.root.VoidQuarters.lane(f.scope.lane);l.kind='vehicle';return ()=>{l.kind='foot';};},
  f=>{const q=f.root.VoidQuarters,prior=q.beyond;q.beyond=()=>({quarter:'other'});return ()=>{q.beyond=prior;};}
 ]){
  const f=groundFixture();f.commit();const original=f.root.VoidExplorer;let restore;
  f.root.VoidExplorer={blocked(x,z,def){const result=original.blocked(x,z,def);restore=invalidate(f);return result;}};
  assert.equal(f.probeCommittedStreetArrivalCollision(f.scope,f.point),false);
  restore();f.root.VoidExplorer=original;
  assert.equal(f.probeCommittedStreetArrivalCollision(f.scope,f.point),true);
  assert.equal(f.options().readCompletedMountGeneration(),null);
 }
});
test('committed collision rejects lost or changed ground during collision evaluation',()=>{
 for(const hit of [f=>()=>({hit:false}),f=>()=>({hit:true,pickedMesh:f.floor,pickedPoint:{y:.19}})]){
  const f=groundFixture();f.commit();const original=f.root.VoidExplorer,ray=f.floor.hit;
  f.root.VoidExplorer={blocked(x,z,def){const result=original.blocked(x,z,def);f.floor.hit=hit(f);return result;}};
  assert.equal(f.probeCommittedStreetArrivalCollision(f.scope,f.point),false);
  f.root.VoidExplorer=original;f.floor.hit=ray;
  assert.equal(f.probeCommittedStreetArrivalCollision(f.scope,f.point),true);
  assert.equal(f.options().readCompletedMountGeneration(),null);
 }
});

test('swept collision denies a corner clipped between free bounded endpoints',()=>{
 const E=require('../void-runner/exploration-controller.js');
 const def={bounds:[10,10],solids:[{id:'corner',position:[0,1,0],size:[.2,2,.2]}]};
 const a={x:.43,z:.49},b={x:.49,z:.43};
 assert.equal(E.blocked(a.x,a.z,def),false);assert.equal(E.blocked(b.x,b.z,def),false);
 assert.equal(E.blockedSegment(a,b,def),true);assert.equal(E.blockedSegment(b,a,def),true);
 def.solids[0].open=true;assert.equal(E.blockedSegment(a,b,def),false);
});
test('swept collision rejects malformed, duplicate, out-of-bounds and oversized steps',()=>{
 const E=require('../void-runner/exploration-controller.js');
 const a={x:1,z:1},b={x:1.05,z:1.02},solid={id:'far',position:[5,1,5],size:[1,2,1]};
 const def={bounds:[10,10],solids:[solid]};
 assert.equal(E.blockedSegment(a,b,def),false);
 assert.equal(E.blockedSegment(a,{x:1.2,z:1},def),true);
 assert.equal(E.blockedSegment(a,{x:NaN,z:1},def),true);
 assert.equal(E.blockedSegment(a,b,{...def,solids:[solid,solid]}),true);
 assert.equal(E.blockedSegment(a,b,{...def,solids:[]}),true);
 assert.equal(E.blockedSegment(a,b,{...def,solids:[{...solid,open:'yes'}]}),true);
 assert.equal(E.blockedSegment({x:10,z:0},{x:10.05,z:0},{...def,walkable:()=>true}),true);
});
test('committed renderer sweep requires the exact current mount and refuses a clipped corner',()=>{
 const f=groundFixture(),a=Object.freeze({x:.43,z:.49}),b=Object.freeze({x:.49,z:.43});
 assert.equal(f.probeCommittedStreetSegmentCollision(f.scope,a,b),false);
 f.commit();assert.equal(f.probeCommittedStreetSegmentCollision(f.scope,a,b),true);
 const door={id:'corner',position:[0,1,0],size:[.2,2,.2],open:false};f.def.solids.push(door);
 assert.equal(f.probeCommittedStreetSegmentCollision(f.scope,a,b),false);
 door.open=true;assert.equal(f.probeCommittedStreetSegmentCollision(f.scope,a,b),true);
 f.setWalking({...f.def});assert.equal(f.probeCommittedStreetSegmentCollision(f.scope,a,b),false);
 assert.equal(f.options().readCompletedMountGeneration(),null);
});
test('committed renderer sweep rejects route, door and mount changes during evaluation',()=>{
 const a=Object.freeze({x:.43,z:.49}),b=Object.freeze({x:.49,z:.43});
 for(const change of [f=>f.root.VoidQuarters.gate('test').shut=true,
                      f=>f.def.solids[0].open=false,
                      f=>f.revokeStreetAdmission(f.handle),
                      f=>f.setWalking({...f.def})]){
  const f=groundFixture();f.commit();const original=f.root.VoidExplorer;
  f.def.solids[0].open=true;
  f.root.VoidExplorer={...original,blockedSegment(from,to,def){const result=original.blockedSegment(from,to,def);change(f);return result;}};
  assert.equal(f.probeCommittedStreetSegmentCollision(f.scope,a,b),false);
  assert.equal(f.options().readCompletedMountGeneration(),null);
 }
});

// Compose the real cursor and retained renderer sweep. The height provider
// here is deliberately synthetic; this does not certify physical ground,
// traffic reservation, actor publication or ordinary travel authorization.
for(const reverse of [false,true]){
 test('bounded cursor waits for a reopened clipped corner '+(reverse?'reverse geometry':'forward geometry'),()=>{
  const f=groundFixture(),E=f.root.VoidExplorer;
  const a=reverse?{x:.49,z:.43}:{x:.43,z:.49},b=reverse?{x:.43,z:.49}:{x:.49,z:.43};
  const entry={...b,yaw:0},area=Object.freeze({quarter:'avenue'});
  const lane={key:f.scope.lane,kind:'foot',gate:'test',mid:[a.x,a.z],rect:[-1,1,-1,1],doors:{hi:{id:'exit',x:5,z:5}}};
  const gate={axis:'x',shut:false},Q={valid:q=>['oldtown','avenue'].includes(q),
   lane:id=>id===lane.key?lane:null,gate:id=>id==='test'?gate:null,
   endOf:(g,q)=>q==='oldtown'?'lo':'hi',beyond:()=>({quarter:'avenue'})};
  const areas={get:()=>area,check:()=>({ok:true,area:'street'}),areaOf:()=> 'street',groundY:()=>.035};
  const escort={areaOfQuarter:()=> 'street',linkById:id=>id===f.scope.link?{kind:'gate',ends:{street:{ahead:entry}}}:null};
  f.root.VoidQuarters=Q;f.root.VoidNPCAreas=areas;f.root.VoidNPCEscort=escort;
  const corner={id:'corner',position:[0,1,0],size:[.2,2,.2],open:true};
  f.def.solids.push({id:'exit',position:[5,1,5],size:[.3,2,1],open:true},corner);
  f.commit();
  const plan=D.createDestinationApproach({Q,areas,escort,blocked:(x,z)=>E.blocked(x,z,f.def),groundAt:()=>.035})(f.scope,f.def.solids);
  assert.ok(plan);assert.equal(plan.samples.length,2);
  const actor={};let position={...a,y:.035},writes=0;
  const cursor=D.createDestinationApproachCursor({scope:f.scope,plan,actor,
   observe:()=>({identity:actor,...position}),isCurrent:(s,p)=>s===f.scope&&p===actor,
   validateStep:r=>f.probeCommittedStreetSegmentCollision(r.scope,r.from,r.point) ? .035 : null,
   move:r=>{position={...r.target};writes++;return true;}
  });
  assert.ok(cursor);
  assert.ok(cursor.advance(.004,2));assert.equal(writes,1);
  const held=position;
  corner.open=false;
  assert.equal(E.blocked(held.x,held.z,f.def),false);
  assert.equal(E.blocked(b.x,b.z,f.def),false);
  // Both endpoints remain free. Closing the solid between them must stop the
  // cursor without writing, invalidating its ownership, or consuming a sample.
  for(let i=0;i<3;i++){
   assert.equal(cursor.advance(.08,2),null);
   assert.equal(writes,1);assert.equal(position,held);
   assert.equal(cursor.status(),'moving');assert.equal(cursor.arrived(),false);
  }
  corner.open=true;
  assert.ok(cursor.advance(.08,2));assert.equal(writes,2);
  assert.equal(position.x,b.x);assert.equal(position.z,b.z);
  assert.equal(cursor.arrived(),true);
  assert.equal(f.options().readCompletedMountGeneration(),null);
 });
}

test('street preparation capture rejects a detached engine scene',()=>{
 const f=fixture();f.engine.scenes=[];
 assert.equal(f.captureStreetPreparation(f.handle,f.def,f.task),null);
 assert.equal(f.options().readCompletedMountGeneration(),null);
});
test('street preparation commit rejects engine scene detachment before or during scheduler validation',()=>{
 for(const during of [false,true]){
  const f=fixture(),receipt=f.captureStreetPreparation(f.handle,f.def,f.task);
  assert.ok(receipt);
  if(during)f.handle.pair.setHook(()=>{f.engine.scenes=[];});
  else f.engine.scenes=[];
  assert.equal(f.commitStreetPreparation(f.def,receipt),false);
  f.engine.scenes=[f.scene];
  assert.equal(f.commitStreetPreparation(f.def,receipt),false);
  assert.equal(f.options().readCompletedMountGeneration(),null);
 }
});
test('committed street sweep fails closed while the engine scene is detached',()=>{
 const f=groundFixture(),a=Object.freeze({x:.43,z:.49}),b=Object.freeze({x:.49,z:.43});
 f.commit();assert.equal(f.probeCommittedStreetSegmentCollision(f.scope,a,b),true);
 f.engine.scenes=[];assert.equal(f.probeCommittedStreetSegmentCollision(f.scope,a,b),false);
 f.engine.scenes=[f.scene];
 const original=f.root.VoidExplorer;
 f.root.VoidExplorer={...original,blockedSegment(from,to,def){const result=original.blockedSegment(from,to,def);f.engine.scenes=[];return result;}};
 assert.equal(f.probeCommittedStreetSegmentCollision(f.scope,a,b),false);
 f.root.VoidExplorer=original;f.engine.scenes=[f.scene];
 assert.equal(f.probeCommittedStreetSegmentCollision(f.scope,a,b),true);
 assert.equal(f.options().readCompletedMountGeneration(),null);
});

test('committed sweep rejects scope or floor loss during its last route callback',()=>{
 const a=Object.freeze({x:.43,z:.49}),b=Object.freeze({x:.49,z:.43});
 for(const invalidate of [
  f=>{f.engine.scenes=[];},
  f=>{f.scene.meshes=[];},
  f=>{f.root.VoidAccount.user={uid:'pilot'};},
  f=>{f.revokeStreetAdmission(f.handle);},
  f=>{f.setWalking({...f.def});}
 ]){
  const f=groundFixture(),E=f.root.VoidExplorer,Q=f.root.VoidQuarters,beyond=Q.beyond;
  f.commit();assert.equal(f.probeCommittedStreetSegmentCollision(f.scope,a,b),true);
  let swept=false,calls=0;
  f.root.VoidExplorer={...E,blockedSegment(...args){const result=E.blockedSegment(...args);swept=true;return result;}};
  Q.beyond=(...args)=>{if(swept&&++calls===2)invalidate(f);return beyond(...args);};
  assert.equal(f.probeCommittedStreetSegmentCollision(f.scope,a,b),false);
  assert.equal(calls,2);
  assert.equal(f.options().readCompletedMountGeneration(),null);
 }
});

for(const change of ['provider','method','final ray'])test('committed arrival collision refuses '+change+' replacement during measurement',()=>{
 const f=groundFixture();f.commit();
 const original=f.root.VoidExplorer,ray=f.floor.hit;
 let rays=0;
 const provider={...original,blocked(...args){
  const result=original.blocked(...args);
  if(change==='provider')f.root.VoidExplorer={...original};
  if(change==='method')provider.blocked=(...p)=>original.blocked(...p);
  return result;
 }};
 f.root.VoidExplorer=provider;
 if(change==='final ray')f.floor.hit=origin=>{
  const hit=ray(origin);
  if(++rays===2)f.root.VoidExplorer={...original};
  return hit;
 };
 assert.equal(f.probeCommittedStreetArrivalCollision(f.scope,f.point),false);
 f.root.VoidExplorer=original;f.floor.hit=ray;
 assert.equal(f.probeCommittedStreetArrivalCollision(f.scope,f.point),true);
 assert.equal(f.options().readCompletedMountGeneration(),null);
});

test('committed renderer evidence stays revoked after observed account logout and return',()=>{
 const f=groundFixture();f.commit();
 assert.equal(f.probeCommittedStreetArrivalGround(f.scope,f.point),.18);
 f.root.VoidAccount.user=null;
 assert.equal(f.probeCommittedStreetArrivalGround(f.scope,f.point),null);
 f.root.VoidAccount.user=f.user;
 assert.equal(f.probeCommittedStreetArrivalGround(f.scope,f.point),null);
 assert.equal(f.probeCommittedStreetArrivalCollision(f.scope,f.point),false);
 const a=Object.freeze({x:.43,z:.49}),b=Object.freeze({x:.49,z:.43});
 assert.equal(f.probeCommittedStreetSegmentCollision(f.scope,a,b),false);
 assert.equal(f.options().readCompletedMountGeneration(),null);
});
test('committed renderer evidence stays revoked after observed UID or campaign change and return',()=>{
 for(const change of [
  f=>{f.user.uid='other';return ()=>{f.user.uid='pilot';};},
  f=>{f.replaceCampaign({});return ()=>f.replaceCampaign(f.state);}
 ]){
  const f=groundFixture();f.commit();
  const restore=change(f);
  assert.equal(f.probeCommittedStreetArrivalCollision(f.scope,f.point),false);
  restore();
  assert.equal(f.probeCommittedStreetArrivalGround(f.scope,f.point),null);
  assert.equal(f.probeCommittedStreetArrivalCollision(f.scope,f.point),false);
 }
});
test('committed renderer evidence stays revoked after observed scene or engine replacement and return',()=>{
 for(const change of [
  f=>{f.replaceScene({});return ()=>f.replaceScene(f.scene);},
  f=>{f.replaceEngine({});return ()=>f.replaceEngine(f.engine);}
 ]){
  const f=groundFixture();f.commit();
  const a=Object.freeze({x:.43,z:.49}),b=Object.freeze({x:.49,z:.43});
  assert.equal(f.probeCommittedStreetSegmentCollision(f.scope,a,b),true);
  const restore=change(f);
  assert.equal(f.probeCommittedStreetSegmentCollision(f.scope,a,b),false);
  restore();
  assert.equal(f.probeCommittedStreetSegmentCollision(f.scope,a,b),false);
  assert.equal(f.probeCommittedStreetArrivalGround(f.scope,f.point),null);
 }
});
