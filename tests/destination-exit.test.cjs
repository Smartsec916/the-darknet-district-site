'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {createDestinationMount}=require('../void-runner/ncz-npc-destination.js');
const {createOwnershipLedger}=require('../void-runner/ncz-npc-ownership.js');
function fixture({axis='z',end='hi',start=null,collision=true,consume=true,ownerLedger=null,account='pilot',confirmRetirement,fromOwner=null,reserveDestination,beforeOpen}={}){
 const sourceScene=fromOwner?.identity?.getScene?.()||{},sourceIdentity=fromOwner?.identity||{},sourceController=fromOwner?.controller||{},sourceLease={},scene={},parent={getScene:()=>scene},session=fromOwner?.session||{};
 const sign=end==='hi'?1:-1,exit={id:'exit',x:axis==='x'?sign*2:0,z:axis==='z'?sign*2:0};
 const lane={kind:'foot',gate:'north',mid:[0,0],doors:{[end]:exit}};
 const from=fromOwner?.quarter||'oldtown',to=from==='oldtown'?'avenue':'oldtown';
 const scope={account,session,actor:'iris',generation:fromOwner?.generation||1,leg:fromOwner?.leg||0,link:'north-link',lane:'north:foot-w',from,to,sourceScene,sourceIdentity,sourceController,sourceLease};
 const proof={actor:scope.actor,lane:scope.lane,from:scope.from,to:scope.to,sourceIdentity,sourceController,sourceLease,scanStartedAt:0,completedAt:1500,sourceScope:{account:scope.account,session,generation:scope.generation,leg:scope.leg,link:scope.link}};
 const Q={valid:q=>['oldtown','avenue'].includes(q),lane:()=>lane,gate:()=>({axis}),endOf:(g,q)=>q===to?end:end==='hi'?'lo':'hi',beyond:()=>({quarter:to}),solids:()=>[{id:'exit',position:[exit.x,1,exit.z],size:[1,2,1],open:false}]};
 let active=true,opts,obstructed=false,disposed=0,hook=null,takes=0,consumeHook=null,releaseCalls=0,observationHook=null,currentHook=null,ticks=0,ownerActive=true,ownerHook=null;
 const doors={secured:true,list:[{id:'exit',can:true,open:0}],closed(){return this.list.every(d=>d.open===0);},secure(v){this.secured=v;},release(id){releaseCalls++;return id==='exit';}};
 const mount=createDestinationMount({Q,confirmRetirement,reserveDestination,isOwnerCurrent:ownerLedger?(owner)=>{ownerHook?.(owner);return ownerActive&&ownerLedger.read(owner.account,owner.actor)===owner;}:undefined,isCurrent:()=>{currentHook?.();return active;},consumeSourceEvidence:(s,p)=>{takes++;consumeHook?.();return consume&&p===proof&&s.session===session?proof:null;},makeScene:()=>({scene,parent,dispose(){disposed++;}}),buildGate:o=>{opts=o;return {quarter:o.quarter,doors,tick(){ticks++;},dispose(){},actorOwnsLane(id,node){return o.actorPeople().get(id)?.node===node;},actorPosition(id){const node=o.actorPeople().get(id)?.node;const observed=node?{...node.position,quarter:o.quarter,identity:node}:null;observationHook?.();return observed;}};},blocked:collision?(x,z,loc)=>{assert.equal(loc.quarter,to);assert.equal(loc.solids,opts.doorContext.solids());hook?.();return obstructed;}:undefined});
 beforeOpen?.(scope);
 const handle=mount.open(scope),actor={getScene:()=>scene,isEnabled:()=>true,isDisposed:()=>false,position:start||{x:0,z:0}};
 assert.ok(handle.attach(actor));
 const rawOpen=()=>{doors.secured=false;doors.list[0].open=1;opts.doorContext.solids()[0].open=true;};
 return {handle,actor,doors,exit,sign,axis,proof,scope,mount,rawOpen,solids:()=>opts.doorContext.solids(),open(){const ok=handle.authorizeExit(proof);rawOpen();return ok;},block:v=>obstructed=v,invalidate:()=>active=false,hook:v=>hook=v,consumeHook:v=>consumeHook=v,observationHook:v=>observationHook=v,takes:()=>takes,releases:()=>releaseCalls,disposed:()=>disposed,currentHook:v=>currentHook=v,ticks:()=>ticks,ownerHook:v=>ownerHook=v,denyOwner:()=>ownerActive=false,sourceCurrent:()=>active};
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

function promotionFixture(ledger=createOwnershipLedger(),account='pilot',confirmRetirement){
 const f=fixture({ownerLedger:ledger,account,confirmRetirement}),s=f.scope;
 const original=ledger.register({account:s.account,session:s.session,actor:s.actor,generation:s.generation,leg:s.leg,quarter:s.from,identity:s.sourceIdentity,controller:s.sourceController});
 reachArrival(f);
 const receipt=f.handle.issueArrivalReceipt(),args={proof:f.proof,receipt,source:{actorSourceReservationCurrent:(lease,p)=>f.sourceCurrent()&&lease===s.sourceLease&&p===f.proof},mount:f.handle,destinationIdentity:f.actor};
 return {f,ledger,original,args,commit:()=>ledger.transferAndPromote(original,args)};
}
test('promoted destination survives source release, observes movement, then closes on owner loss',()=>{
 const {f,ledger,original,commit}=promotionFixture(),next=commit();assert.ok(next);
 assert.equal(ledger.read(original.account,original.actor),next);
 f.invalidate();assert.equal(f.handle.tick(.08,2),true);assert.equal(f.handle.observe().identity,f.actor);
 f.actor.position.z+=1;assert.equal(f.handle.observe().z,f.actor.position.z);
 assert.equal(f.handle.observeArrival(),null);assert.equal(f.handle.issueArrivalReceipt(),null);
 assert.equal(f.handle.promoteOwner(next),false);assert.equal(f.disposed(),0);
 assert.equal(ledger.invalidate(next),true);assert.equal(f.handle.tick(.08,3),false);assert.equal(f.disposed(),1);
});
test('promotion refuses foreign, uncommitted or pre-consumption owner records',()=>{
 const {f,original,commit}=promotionFixture();
 const fake=Object.freeze({...original,quarter:f.scope.to,leg:1,identity:f.actor,controller:f.handle,x:f.actor.position.x,z:f.actor.position.z});
 assert.equal(f.handle.promoteOwner(fake),false);
 assert.equal(f.handle.promoteOwner(fake),false);
 assert.ok(commit());
});
test('owner refusal rolls back exact ledger row and disposes the rejected destination',()=>{
 const {f,ledger,original,commit}=promotionFixture();f.denyOwner();
 assert.equal(commit(),null);assert.equal(ledger.read(original.account,original.actor),original);
 assert.equal(f.disposed(),1);assert.equal(commit(),null);assert.equal(f.sourceCurrent(),true);
});
test('owner callback closing mount cannot publish a dead destination',()=>{
 const {f,ledger,original,commit}=promotionFixture();f.ownerHook(()=>f.handle.close());
 assert.equal(commit(),null);assert.equal(ledger.read(original.account,original.actor),original);
 assert.equal(f.disposed(),1);assert.equal(f.sourceCurrent(),true);
});
test('promotion callbacks cannot reenter transfer or retire the locked owner',()=>{
 const {f,ledger,original,commit}=promotionFixture();
 f.ownerHook(next=>{assert.equal(commit(),null);assert.equal(ledger.invalidate(next),false);assert.equal(f.handle.promoteOwner(next),false);});
 const next=commit();assert.ok(next);f.ownerHook(null);f.invalidate();assert.ok(f.handle.observe());
});
test('promoted mount closes if actor is disposed despite current logical owner',()=>{
 const {f,commit}=promotionFixture();assert.ok(commit());f.invalidate();f.actor.isDisposed=()=>true;
 assert.equal(f.handle.tick(.08,1),false);assert.equal(f.disposed(),1);
});

test('two independently mounted sessions for one account and NPC cannot both acquire logical ownership',()=>{
 const ledger=createOwnershipLedger(),a=promotionFixture(ledger),b=promotionFixture(ledger);
 assert.ok(a.original);assert.equal(b.original,null);
 assert.notEqual(a.f.scope.session,b.f.scope.session);
 assert.notEqual(a.f.actor,b.f.actor);
 assert.equal(ledger.transferAndPromote(a.original,b.args),null);
 assert.equal(ledger.read('pilot','iris'),a.original);
 assert.equal(b.f.handle.close(),true);
 const next=a.commit();assert.ok(next);
 assert.equal(ledger.read('pilot','iris'),next);
 assert.equal(ledger.transferAndPromote(a.original,b.args),null);
 assert.equal(a.f.handle.observe().identity,a.f.actor);
 assert.equal(b.f.handle.observe(),null);
 assert.equal(a.f.handle.close(),true);
 assert.equal(ledger.invalidate(next),true);
});
test('independent accounts can own the same authored NPC without revoking each other',()=>{
 const ledger=createOwnershipLedger(),a=promotionFixture(ledger,'pilot-a'),b=promotionFixture(ledger,'pilot-b');
 assert.ok(a.original);assert.ok(b.original);
 const first=a.commit(),second=b.commit();assert.ok(first);assert.ok(second);
 a.f.invalidate();b.f.invalidate();
 assert.equal(a.f.handle.observe().identity,a.f.actor);
 assert.equal(b.f.handle.observe().identity,b.f.actor);
 assert.equal(ledger.invalidate(first),true);
 assert.equal(a.f.handle.tick(.08,2),false);assert.equal(a.f.disposed(),1);
 assert.equal(ledger.read('pilot-b','iris'),second);
 assert.equal(b.f.handle.tick(.08,2),true);
 assert.equal(b.f.handle.observe().identity,b.f.actor);
 assert.equal(b.f.handle.close(),true);assert.equal(ledger.invalidate(second),true);
});

function actualRetirementFixture({lose=false,confirm=()=>true}={}){
 let settlement,allow=false;
 const p=promotionFixture(createOwnershipLedger(),'pilot',ctx=>allow&&confirm(ctx)&&settlement?.status==='settled'&&settlement.result.owner===ctx.next&&settlement.result.retirement===ctx.ticket);
 const {f,ledger}=p;const owner=p.commit();assert.ok(owner);
 let enabled=true;
 f.actor.setEnabled=v=>{enabled=v;};f.actor.isEnabled=()=>enabled;
 const adapter=f.handle.prepareRetirement(owner);assert.ok(adapter);
 const destinationIdentity={},receipt={},arrival={identity:destinationIdentity,quarter:'oldtown',x:4,z:5};
 const proof={sourceScope:{account:owner.account,session:owner.session,generation:owner.generation,leg:owner.leg,link:'return'},actor:owner.actor,from:owner.quarter,to:'oldtown',sourceIdentity:owner.identity,sourceController:owner.controller,sourceLease:{}};
 let closed=false,ready=false;
 const mount={consumeArrivalReceipt:r=>r===receipt?arrival:null,observeArrival:()=>arrival,promoteOwner:o=>ledger.read(owner.account,owner.actor)===o,
  observe:()=>closed||lose?null:arrival,close:()=>{closed=true;return true;}};
 const source={actorSourceReservationCurrent:()=>true,beginActorSourceSettlement:()=>true,settleActorSourceRecovery:()=>ready};
 const args={proof,receipt,destinationIdentity,mount,source,sourceActors:adapter};
 return {f,ledger,owner,adapter,commit(){settlement=ledger.beginRetirementSettlement(owner,args);return settlement;},ready(){ready=true;allow=true;},closed:()=>closed};
}
test('promoted physical mount is retained until trusted onward settlement',()=>{
 const p=actualRetirementFixture(),{f,adapter}=p;
 assert.equal(f.handle.observe(),null);assert.equal(f.handle.tick(.08,2),false);assert.equal(f.handle.close(),false);
 assert.equal(f.disposed(),0);
 const h=p.commit();assert.ok(h);assert.equal(h.status,'pending');assert.equal(f.actor.isEnabled(),false);
 assert.equal(adapter.people.has('iris'),false);assert.equal(f.handle.close(),false);
 assert.equal(adapter.finalize(h.result.retirement),false);assert.equal(f.disposed(),0);
 p.ready();assert.equal(h.step(),'settled');assert.equal(adapter.finalize({}),false);
 assert.equal(adapter.finalize(h.result.retirement),true);assert.equal(f.disposed(),1);assert.equal(adapter.finalize(h.result.retirement),false);
});
test('onward loss rolls back the actual promoted mount without disposing it',()=>{
 const p=actualRetirementFixture({lose:true}),{f,adapter,owner,ledger}=p;
 assert.equal(p.commit(),null);assert.equal(p.closed(),true);
 assert.equal(ledger.read(owner.account,owner.actor),owner);assert.equal(adapter.people.get('iris').node,f.actor);
 assert.equal(f.actor.isEnabled(),true);assert.equal(f.handle.observe().identity,f.actor);assert.equal(f.disposed(),0);
 assert.equal(adapter.cancel(),false);assert.equal(f.handle.close(),true);
});
test('unstarted source retirement can cancel but cannot dispose the mount',()=>{
 const p=actualRetirementFixture(),{f,adapter,owner}=p;
 assert.equal(f.handle.prepareRetirement(owner),null);assert.equal(adapter.finalize({}),false);
 assert.equal(f.handle.close(),false);assert.equal(adapter.cancel(),true);assert.equal(adapter.cancel(),false);
 assert.equal(f.handle.observe().identity,f.actor);assert.equal(f.handle.close(),true);
});
test('retired mount remains pinned when trusted cleanup verification refuses',()=>{
 const p=actualRetirementFixture({confirm:()=>false}),{f,adapter}=p;
 const h=p.commit();p.ready();assert.equal(h.step(),'settled');assert.equal(adapter.finalize(h.result.retirement),false);
 assert.equal(f.handle.close(),false);assert.equal(f.disposed(),0);assert.equal(f.actor.isEnabled(),false);
});

test('throwing retirement verifier leaves resources pinned and a later verified retry cleans once',()=>{
 let calls=0,p,h;
 p=actualRetirementFixture({confirm:ctx=>{
  calls++;
  if(calls===1)throw new Error('temporary verification failure');
  assert.equal(p.adapter.finalize(ctx.ticket),false);
  assert.equal(p.adapter.cancel(),false);
  assert.equal(p.f.handle.close(),false);
  return true;
 }});
 h=p.commit();p.ready();assert.equal(h.step(),'settled');
 assert.equal(p.adapter.finalize(h.result.retirement),false);
 assert.equal(p.f.disposed(),0);assert.equal(p.f.actor.isEnabled(),false);
 assert.equal(p.adapter.finalize(h.result.retirement),true);
 assert.equal(p.f.disposed(),1);assert.equal(calls,2);
 assert.equal(p.adapter.finalize(h.result.retirement),false);
});
test('failed physical disable rolls back the exact promoted actor after destination closes',()=>{
 const p=actualRetirementFixture(),{f,adapter,owner,ledger}=p;
 f.actor.setEnabled=v=>{if(!v)throw new Error('disable failed');};
 assert.equal(p.commit(),null);
 assert.equal(p.closed(),true);assert.equal(ledger.read(owner.account,owner.actor),owner);
 assert.equal(adapter.people.get('iris').node,f.actor);assert.equal(f.actor.isEnabled(),true);
 assert.equal(f.handle.observe().identity,f.actor);assert.equal(f.disposed(),0);
 assert.equal(f.handle.close(),true);
});
test('owner invalidation during retirement verification cannot dispose the pinned source',()=>{
 let p;
 p=actualRetirementFixture({confirm:ctx=>p.ledger.invalidate(ctx.next)});
 const h=p.commit();p.ready();assert.equal(h.step(),'settled');
 assert.equal(p.adapter.finalize(h.result.retirement),false);
 assert.equal(p.ledger.read(p.owner.account,p.owner.actor),null);
 assert.equal(p.f.actor.isEnabled(),false);assert.equal(p.f.disposed(),0);
 assert.equal(p.f.handle.close(),false);
});
test('failed source restoration after destination loss reports recovery instead of successful rollback',()=>{
 const p=actualRetirementFixture({lose:true}),{f,adapter,owner,ledger}=p;
 let enabled=true;f.actor.isEnabled=()=>enabled;
 f.actor.setEnabled=v=>{if(v)throw new Error('restore failed');enabled=false;};
 const h=p.commit();assert.ok(h);assert.equal(h.status,'recovery-required');
 assert.equal(h.step(),'recovery-required');assert.equal(h.continuationCurrent(()=>true),false);
 assert.equal(p.closed(),true);assert.equal(ledger.read(owner.account,owner.actor),owner);
 assert.equal(adapter.people.has('iris'),false);assert.equal(f.actor.isEnabled(),false);
 assert.equal(f.handle.close(),false);assert.equal(f.disposed(),0);
});

function physicalRoundTrip({finishSecond=true}={}){
 const ledger=createOwnershipLedger();
 let initial,firstSettlement,secondSettlement,firstEnabled=true;
 const a=fixture({ownerLedger:ledger,reserveDestination:s=>ledger.reserveDestination(s),beforeOpen:s=>{
  s.sourceIdentity.isEnabled=()=>firstEnabled;s.sourceIdentity.isDisposed=()=>false;
  initial=ledger.register({account:s.account,session:s.session,actor:s.actor,generation:s.generation,leg:s.leg,quarter:s.from,identity:s.sourceIdentity,controller:s.sourceController});
  assert.ok(initial);
 },confirmRetirement:ctx=>secondSettlement?.status==='settled'&&secondSettlement.result.owner===ctx.next&&secondSettlement.result.retirement===ctx.ticket});
 const initialPeople=new Map([['iris',{node:initial.identity}]]);
 const sourceActors={people:initialPeople,retireSource:()=>{firstEnabled=false;initialPeople.delete('iris');return {};},restoreSource:()=>{firstEnabled=true;initialPeople.set('iris',{node:initial.identity});return true;}};
 function settle(f,owner,actors,ready){
  reachArrival(f);const receipt=f.handle.issueArrivalReceipt();
  const args={proof:f.proof,receipt,source:{actorSourceReservationCurrent:(l,p)=>f.sourceCurrent()&&l===f.scope.sourceLease&&p===f.proof,
   beginActorSourceSettlement:(l,p,r,result)=>l===f.scope.sourceLease&&ledger.settlementCurrent({proof:p,receipt:r,result}),
   settleActorSourceRecovery:(l,p,r,result)=>ready()&&ledger.settlementCurrent({proof:p,receipt:r,result})},mount:f.handle,destinationIdentity:f.actor,sourceActors:actors};
  return ledger.beginRetirementSettlement(owner,args);
 }
 firstSettlement=settle(a,initial,sourceActors,()=>true);
 assert.ok(firstSettlement);assert.equal(firstSettlement.status,'settled');
 const first=firstSettlement.result.owner;let enabled=true;
 a.actor.isEnabled=()=>enabled;a.actor.setEnabled=v=>{enabled=v;};
 const b=fixture({ownerLedger:ledger,fromOwner:first,end:'lo',reserveDestination:s=>firstSettlement.reserveOnwardDestination(s,()=>true)});
 assert.equal(firstSettlement.continuationCurrent(()=>true),true);
 const adapter=a.handle.prepareRetirement(first);assert.ok(adapter);
 let ready=finishSecond;
 secondSettlement=settle(b,first,adapter,()=>ready);
 assert.ok(secondSettlement);
 return {ledger,a,b,adapter,first,firstSettlement,secondSettlement,ready(){ready=true;}};
}
test('two actual destination mounts retain separate reservations through verified onward settlement',()=>{
 const p=physicalRoundTrip({finishSecond:false}),{a,b,adapter,secondSettlement:h,ledger}=p;
 assert.equal(h.status,'pending');assert.equal(a.actor.isEnabled(),false);assert.equal(a.disposed(),0);
 assert.equal(adapter.finalize(h.result.retirement),false);assert.equal(b.handle.observe().identity,b.actor);
 assert.equal(ledger.read('pilot','iris'),h.result.owner);
 p.ready();assert.equal(h.step(),'settled');
 const next={...b.scope,leg:2,from:b.scope.to,to:b.scope.from,sourceIdentity:b.actor,sourceController:b.handle,sourceLease:{}};
 assert.equal(h.reserveOnwardDestination(next,()=>true),null);
 assert.equal(adapter.finalize(h.result.retirement),true);assert.equal(a.disposed(),1);assert.equal(b.disposed(),0);
 const release=h.reserveOnwardDestination(next,()=>true);assert.equal(typeof release,'function');assert.equal(release(),true);
 assert.equal(b.handle.close(),true);assert.equal(ledger.invalidate(h.result.owner),true);
 assert.ok(ledger.register({...h.result.owner}));
});
test('an obsolete promoted mount cannot release the live successor reservation',()=>{
 const {a,b,adapter,secondSettlement:h,ledger}=physicalRoundTrip();
 assert.equal(h.status,'settled');assert.equal(adapter.finalize(h.result.retirement),true);
 assert.equal(adapter.finalize(h.result.retirement),false);
 assert.equal(a.handle.close(),true);assert.equal(ledger.invalidate(h.result.owner),true);
 assert.equal(ledger.register({...h.result.owner}),null);
 assert.equal(b.handle.close(),true);assert.ok(ledger.register({...h.result.owner}));
});
