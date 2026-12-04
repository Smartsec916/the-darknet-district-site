'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {createDestinationMount}=require('../void-runner/ncz-npc-destination.js');
function fixture({axis='z',end='hi',start=null,collision=true,consume=true}={}){
 const sourceScene={},sourceIdentity={},sourceController={},sourceLease={},scene={},parent={getScene:()=>scene},session={};
 const sign=end==='hi'?1:-1,exit={id:'exit',x:axis==='x'?sign*2:0,z:axis==='z'?sign*2:0};
 const lane={kind:'foot',gate:'north',mid:[0,0],doors:{[end]:exit}};
 const scope={account:'pilot',session,actor:'iris',generation:1,leg:0,link:'north-link',lane:'north:foot-w',from:'oldtown',to:'avenue',sourceScene,sourceIdentity,sourceController,sourceLease};
 const proof={actor:scope.actor,lane:scope.lane,from:scope.from,to:scope.to,sourceIdentity,sourceController,sourceLease,scanStartedAt:0,completedAt:1500,sourceScope:{account:scope.account,session,generation:scope.generation,leg:scope.leg,link:scope.link}};
 const Q={valid:q=>['oldtown','avenue'].includes(q),lane:()=>lane,gate:()=>({axis}),endOf:(g,q)=>q==='avenue'?end:end==='hi'?'lo':'hi',beyond:()=>({quarter:'avenue'}),solids:()=>[{id:'exit',position:[exit.x,1,exit.z],size:[1,2,1],open:false}]};
 let active=true,opts,obstructed=false,disposed=0,hook=null,takes=0,consumeHook=null,releaseCalls=0,observationHook=null,currentHook=null,ticks=0;
 const doors={secured:true,list:[{id:'exit',can:true,open:0}],closed(){return this.list.every(d=>d.open===0);},secure(v){this.secured=v;},release(id){releaseCalls++;return id==='exit';}};
 const mount=createDestinationMount({Q,isCurrent:()=>{currentHook?.();return active;},consumeSourceEvidence:(s,p)=>{takes++;consumeHook?.();return consume&&p===proof&&s.session===session?proof:null;},makeScene:()=>({scene,parent,dispose(){disposed++;}}),buildGate:o=>{opts=o;return {quarter:o.quarter,doors,tick(){ticks++;},dispose(){},actorOwnsLane(id,node){return o.actorPeople().get(id)?.node===node;},actorPosition(id){const node=o.actorPeople().get(id)?.node;const observed=node?{...node.position,quarter:o.quarter,identity:node}:null;observationHook?.();return observed;}};},blocked:collision?(x,z,loc)=>{assert.equal(loc.quarter,'avenue');assert.equal(loc.solids,opts.doorContext.solids());hook?.();return obstructed;}:undefined});
 const handle=mount.open(scope),actor={getScene:()=>scene,isEnabled:()=>true,isDisposed:()=>false,position:start||{x:0,z:0}};
 assert.ok(handle.attach(actor));
 const rawOpen=()=>{doors.secured=false;doors.list[0].open=1;opts.doorContext.solids()[0].open=true;};
 return {handle,actor,doors,exit,sign,axis,proof,scope,mount,rawOpen,solids:()=>opts.doorContext.solids(),open(){const ok=handle.authorizeExit(proof);rawOpen();return ok;},block:v=>obstructed=v,invalidate:()=>active=false,hook:v=>hook=v,consumeHook:v=>consumeHook=v,observationHook:v=>observationHook=v,takes:()=>takes,releases:()=>releaseCalls,disposed:()=>disposed,currentHook:v=>currentHook=v,ticks:()=>ticks};
}
for(const axis of ['x','z'])for(const end of ['lo','hi'])test('continuous bounded motion to exact destination '+axis+' '+end,()=>{
 const f=fixture({axis,end}),m=f.handle;assert.equal(m.observeArrival(),null);assert.equal(m.stepExit(1,99),null);f.open();let n=0;
 while(!m.observeArrival()&&n++<100){const old={...f.actor.position};assert.ok(m.stepExit(1,99));assert.ok(Math.hypot(f.actor.position.x-old.x,f.actor.position.z-old.z)<=.120000001);}
 const a=m.observeArrival();assert.ok(a);assert.equal(a.identity,f.actor);assert.ok(Math.abs(a[axis]-f.sign*3.1)<.0001);assert.equal(m.stepExit(1,1),null);
 f.actor.position[axis]+=.2;assert.equal(m.observeArrival(),null);f.actor.position[axis]-=.2;assert.equal(m.observeArrival(),null);
});
test('door sensors and local solid must agree, including ambiguity and seal',()=>{const f=fixture(),m=f.handle;f.open();f.solids()[0].open=false;assert.equal(m.stepExit(1,1),null);f.solids()[0].open=true;f.doors.list[0].open=.79;assert.equal(m.stepExit(1,1),null);f.doors.list[0].open=1;f.doors.list.push({...f.doors.list[0]});assert.equal(m.stepExit(1,1),null);f.doors.list.pop();f.doors.secured=true;assert.equal(m.stepExit(1,1),null);f.doors.secured=false;assert.ok(m.stepExit(1,1));});
test('blocked, invalid timestep or absent collision helper cannot move actor',()=>{const f=fixture(),m=f.handle;f.open();f.block(true);assert.equal(m.stepExit(1,1),null);f.block(false);assert.equal(m.stepExit(NaN,1),null);assert.deepEqual(f.actor.position,{x:0,z:0});const g=fixture({collision:false});g.open();assert.equal(g.handle.stepExit(1,1),null);});
test('arbitrary starting position and later displacement cannot establish arrival',()=>{const f=fixture({start:{x:0,z:3.1}});f.open();assert.equal(f.handle.stepExit(1,1),null);assert.equal(f.handle.observeArrival(),null);const g=fixture();g.open();assert.ok(g.handle.stepExit(1,1));const z=g.actor.position.z;g.actor.position.z=3.1;assert.equal(g.handle.stepExit(1,1),null);g.actor.position.z=z;assert.equal(g.handle.stepExit(1,1),null);});
test('session invalidation during collision check closes mount without moving',()=>{const f=fixture();f.open();f.hook(f.invalidate);assert.equal(f.handle.stepExit(1,1),null);assert.equal(f.disposed(),1);assert.deepEqual(f.actor.position,{x:0,z:0});assert.equal(f.handle.observeArrival(),null);});
test('door reclosure during collision check prevents step',()=>{const f=fixture();f.open();f.hook(()=>f.doors.secured=true);assert.equal(f.handle.stepExit(1,1),null);assert.deepEqual(f.actor.position,{x:0,z:0});});
test('reentrant collision callback cannot create a second motion step',()=>{const f=fixture();f.open();f.hook(()=>assert.equal(f.handle.stepExit(1,1),null));assert.ok(f.handle.stepExit(1,1));assert.ok(Math.abs(f.actor.position.z-.08)<.0001);});

test('opening mechanics without an owned source proof cannot authorize movement',()=>{const f=fixture();f.rawOpen();assert.equal(f.handle.stepExit(.08,2),null);assert.equal(f.handle.observeArrival(),null);assert.equal(f.handle.authorizeExit(f.proof),false);assert.equal(f.takes(),0);});
test('mismatched source proof is rejected before consumption or door release',()=>{const f=fixture();for(const proof of [{...f.proof,sourceIdentity:{}},{...f.proof,sourceController:{}},{...f.proof,sourceLease:{}},{...f.proof,lane:'other'},{...f.proof,sourceScope:{...f.proof.sourceScope,session:{}}},{...f.proof,sourceScope:{...f.proof.sourceScope,generation:2}},{...f.proof,completedAt:1499}])assert.equal(f.handle.authorizeExit(proof),false);assert.equal(f.takes(),0);assert.equal(f.releases(),0);assert.equal(f.doors.secured,true);assert.equal(f.open(),true);assert.equal(f.takes(),1);assert.equal(f.releases(),1);});
test('same proof cannot be consumed twice or replayed in a replacement destination mount',()=>{const f=fixture();assert.equal(f.handle.authorizeExit(f.proof),true);assert.equal(f.handle.authorizeExit(f.proof),false);assert.equal(f.takes(),1);f.handle.close();f.doors.secure(true);const next=f.mount.open(f.scope);assert.ok(next);assert.ok(next.attach(f.actor));assert.equal(next.authorizeExit(f.proof),false);assert.equal(f.takes(),1);assert.equal(f.releases(),1);next.close();});
test('source consumer refusal closes the destination without releasing its door',()=>{const f=fixture({consume:false});assert.equal(f.handle.authorizeExit(f.proof),false);assert.equal(f.takes(),1);assert.equal(f.releases(),0);assert.equal(f.disposed(),1);assert.equal(f.handle.observe(),null);});
test('session invalidation during source consumption closes without release',()=>{const f=fixture();f.consumeHook(f.invalidate);assert.equal(f.handle.authorizeExit(f.proof),false);assert.equal(f.releases(),0);assert.equal(f.disposed(),1);});
test('reentrant source consumption cannot issue a second release',()=>{const f=fixture();f.consumeHook(()=>assert.equal(f.handle.authorizeExit(f.proof),false));assert.equal(f.handle.authorizeExit(f.proof),true);assert.equal(f.takes(),1);assert.equal(f.releases(),1);});

function reachArrival(f){
 assert.equal(f.open(),true);
 for(let i=0;i<100&&!f.handle.observeArrival();i++)assert.ok(f.handle.stepExit(.08,2));
 assert.ok(f.handle.observeArrival());
}
test('arrival receipt is unavailable before physical arrival and is exact and single-use',()=>{
 const f=fixture(),m=f.handle;assert.equal(m.issueArrivalReceipt(),null);reachArrival(f);
 const token=m.issueArrivalReceipt();assert.ok(token);assert.ok(Object.isFrozen(token));assert.equal(m.issueArrivalReceipt(),null);
 assert.equal(m.consumeArrivalReceipt({...token}),null);
 const arrival=m.consumeArrivalReceipt(token);assert.equal(arrival.identity,f.actor);assert.equal(arrival.quarter,f.scope.to);
 assert.equal(m.consumeArrivalReceipt(token),null);assert.equal(m.issueArrivalReceipt(),null);
});
test('arrival receipt is permanently spent if destination actor moved before consumption',()=>{
 const f=fixture(),m=f.handle;reachArrival(f);const token=m.issueArrivalReceipt();assert.ok(token);
 const z=f.actor.position.z;f.actor.position.z+=.2;assert.equal(m.consumeArrivalReceipt(token),null);
 f.actor.position.z=z;assert.equal(m.consumeArrivalReceipt(token),null);assert.equal(m.issueArrivalReceipt(),null);
});
test('arrival receipt cannot survive invalidated session or closed mount',()=>{
 for(const invalidate of [f=>f.invalidate(),f=>f.handle.close()]){
  const f=fixture();reachArrival(f);const token=f.handle.issueArrivalReceipt();assert.ok(token);invalidate(f);
  assert.equal(f.handle.consumeArrivalReceipt(token),null);assert.equal(f.handle.issueArrivalReceipt(),null);assert.equal(f.disposed(),1);
 }
});
test('receipt from an old mount cannot affect a replacement',()=>{
 const f=fixture();reachArrival(f);const token=f.handle.issueArrivalReceipt();assert.ok(token);f.handle.close();
 const next=f.mount.open(f.scope);assert.ok(next);assert.equal(next.consumeArrivalReceipt(token),null);assert.equal(f.handle.consumeArrivalReceipt(token),null);next.close();
});

test('arrival receipt cannot be issued when the scene closes during physical observation',()=>{
 const f=fixture();reachArrival(f);f.observationHook(()=>f.handle.close());
 assert.equal(f.handle.issueArrivalReceipt(),null);assert.equal(f.disposed(),1);
});
test('arrival receipt cannot be consumed when session invalidates during physical observation',()=>{
 const f=fixture();reachArrival(f);const token=f.handle.issueArrivalReceipt();assert.ok(token);
 f.observationHook(f.invalidate);assert.equal(f.handle.consumeArrivalReceipt(token),null);
 assert.equal(f.disposed(),1);assert.equal(f.handle.consumeArrivalReceipt(token),null);
});

test('position observation cannot reenter a movement step',()=>{
 const f=fixture(),m=f.handle;assert.equal(f.open(),true);let nested;
 f.observationHook(()=>{f.observationHook(null);nested=m.stepExit(.08,1);});
 assert.ok(m.stepExit(.08,1));assert.equal(nested,null);assert.ok(Math.abs(f.actor.position.z-.08)<.0001);
});

test('position observation cannot reenter source authorization',()=>{
 const f=fixture(),m=f.handle;let nested;
 f.observationHook(()=>{f.observationHook(null);nested=m.authorizeExit(f.proof);});
 assert.equal(m.authorizeExit(f.proof),true);assert.equal(nested,false);
 assert.equal(f.takes(),1);assert.equal(f.releases(),1);assert.equal(f.disposed(),0);
});
test('a liveness callback that closes the mount cannot tick a disposed gate',()=>{
 const f=fixture(),m=f.handle;
 f.currentHook(()=>{f.currentHook(null);m.close();});
 assert.equal(m.tick(.08,1),false);assert.equal(f.ticks(),0);assert.equal(f.disposed(),1);
});
