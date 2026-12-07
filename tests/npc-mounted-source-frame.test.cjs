'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const source=require('node:fs').readFileSync(require.resolve('../void-runner/npc-made.js'),'utf8');
const start=source.indexOf('  let mountedGateStepping=false;'),end=source.indexOf('  function step(p,dt,cam)',start);
assert.ok(start>=0&&end>start);
const body=source.slice(start,end);
function fixture({optIn=true,realCoordinator=false}={}){
 const scene={},self={},session={},user={uid:'pilot'},token={},g={quarter:'oldtown'};
 let scope=true,pin=true,enabled=true,dead=false,hook=()=>{},leaseHook=()=>{},calls=0,cancels=0,leaseCalls=0;
 const n={getScene:()=>scene,isEnabled:()=>enabled,isDisposed:()=>dead,position:{x:4,y:1,z:5,set(x,y,z){Object.assign(this,{x,y,z});}},rotation:{y:0}};
 const p={id:'iris',node:n,c:{},s:{itineraryRoute:'keep'},y:1,clip:'idle',anim:{setActive(){},play(){}}},people=new Map([['iris',p]]),item={position:[4,1,5]},items=new Map([['iris',item]]);
 let proposal={phase:'entry',identity:n,movement:{clip:'walk',x:4.08,z:5,yaw:1}};
 const T={advanceActorSource(t,dt,speed,identity){calls++;assert.equal(t,token);assert.equal(dt,.08);assert.equal(speed,1);assert.equal(identity,n);hook();return proposal;},releaseActorGateClaim(t){assert.equal(t,token);cancels++;}};
 const root={VoidGateTransit:T,VoidBabylon:{district:{gates:g,streetPair:{made:self}}}};
 let coordinator=null,reclaim=()=>null,pending=false;
 if(realCoordinator){
  const owner=Object.freeze({account:'pilot',actor:p.id,identity:n,controller:g,quarter:'oldtown',session,generation:1,leg:0});
  const candidate=Object.freeze({actor:p.id,identity:n,from:'oldtown',to:'avenue',lane:'north',via:'gate:north',position:Object.freeze({identity:n,quarter:'oldtown',x:4,z:5}),entryPolicyCurrent:()=>true,scanPolicyCurrent:()=>true});
  T.claimActorGate=()=>coordinator.actorHandoffContext({actor:p.id,identity:n,sourceController:g,sourceLease:token,lane:'north',from:'oldtown',to:'avenue'})?token:null;
  coordinator=require('../void-runner/ncz-npc-ownership.js').createSourceLeaseCoordinator({getTransit:()=>T,isCurrent:(o,c)=>scope&&o===owner&&c===candidate});
  assert.equal(coordinator.claim(owner,candidate),token);
  T.actorSourceSettlementPending=t=>t===token&&pending;
  reclaim=()=>coordinator.claim(owner,candidate);
 }
 const sourceOwnership=optIn?{sourceLeaseFor(q){leaseCalls++;assert.equal(q.identity,n);assert.equal(q.controller,g);assert.equal(q.session,session);leaseHook();if(realCoordinator)return coordinator.sourceLeaseFor(q);assert.equal(q.user,'pilot');return token;}}:null;
 if(realCoordinator&&sourceOwnership)sourceOwnership.cancel=t=>coordinator.cancel(t);
 const deps={sourceOwnership,root,self,scene,retirementScopeCurrent:()=>scope,sourceSuppressed:()=>false,people,items,where:{quarter:'oldtown'},mountedSession:session,mountedUser:user,gatePinned:()=>pin,cfg:{speed:1},yAt:()=>2};
 const advance=new Function(...Object.keys(deps),body+'return advanceMountedGateSource;')(...Object.values(deps));
 return {n,p,item,root,people,user,reclaim,setPending:v=>pending=v,leaseCalls:()=>leaseCalls,advance:()=>advance(p,.08),calls:()=>calls,cancels:()=>cancels,hook:f=>hook=f,leaseHook:f=>leaseHook=f,scope:v=>scope=v,pin:v=>pin=v,enabled:v=>enabled=v,dead:v=>dead=v,proposal:v=>proposal=v};
}
test('opt-in mounted frame applies the controller proposal and preserves itinerary',()=>{
 const f=fixture();assert.equal(f.advance(),true);assert.equal(f.n.position.x,4.08);assert.equal(f.n.position.y,2);assert.equal(f.n.rotation.y,1);assert.equal(f.p.s.x,4.08);assert.equal(f.p.s.itineraryRoute,'keep');assert.equal(f.item.position[0],4.08);assert.equal(f.p.clip,'walk');assert.equal(f.calls(),1);
});
test('ordinary mount and unpinned or stale actor cannot drive a checkpoint',()=>{
 for(const f of [fixture({optIn:false}),fixture(),fixture(),fixture(),fixture()]){
  if(f.calls()!==0)throw Error('bad fixture');
 }
 for(const setup of [f=>f.scope(false),f=>f.pin(false),f=>f.enabled(false),f=>f.dead(true),f=>f.people.delete('iris'),f=>f.root.VoidBabylon.district.streetPair.made={}]){const f=fixture();setup(f);assert.equal(f.advance(),false);assert.equal(f.calls(),0);assert.equal(f.n.position.x,4);}
 const f=fixture({optIn:false});assert.equal(f.advance(),false);assert.equal(f.calls(),0);
});
test('scope change before controller invocation cannot advance lease',()=>{
 const f=fixture();f.leaseHook(()=>f.scope(false));assert.equal(f.advance(),false);assert.equal(f.calls(),0);assert.equal(f.n.position.x,4);
});
test('scope change or replacement during controller callback cannot move actor',()=>{
 for(const change of [f=>f.scope(false),f=>f.people.set('iris',{node:{}}),f=>f.root.VoidGateTransit={},f=>f.enabled(false)]){const f=fixture();f.hook(()=>change(f));assert.equal(f.advance(),false);assert.equal(f.n.position.x,4);assert.equal(f.cancels(),1);}
});
test('foreign, idle and malformed results never move mounted actor',()=>{
 for(const m of [null,{phase:'entry',identity:{},movement:{clip:'walk',x:4.08,z:5,yaw:1}},{phase:'scanning',movement:null}]){
  const f=fixture();f.proposal(m);assert.equal(f.advance(),false);assert.equal(f.n.position.x,4);
 }
 for(const m of [{clip:'idle',x:4,z:5},{clip:'idle',x:4.01,z:5},{clip:'walk',x:4.12,z:5,yaw:0},{clip:'walk',x:4.08,z:5,yaw:NaN}]){const f=fixture();f.proposal({phase:'entry',identity:f.n,movement:m});assert.equal(f.advance(),false);assert.equal(f.n.position.x,4);}
});
test('actual mounted step calls the opt-in frame binding only after retreat precedence',()=>{
 const step=source.slice(end,source.indexOf('  function sync(){',end));
 assert.ok(step.indexOf('if(retreat)')>=0);assert.ok(step.indexOf('if(retreat)')<step.indexOf('if(advanceMountedGateSource(p,dt))return;'));
 assert.ok(step.includes('if(pinned){\n    if(advanceMountedGateSource(p,dt))return;'));
});

test('mounted Firebase user UID matches the real coordinator account lease',()=>{
 const f=fixture({realCoordinator:true});assert.equal(f.advance(),true);assert.equal(f.calls(),1);assert.equal(f.n.position.x,4.08);
 const foreign=fixture({realCoordinator:true});foreign.user.uid='other';assert.equal(foreign.advance(),false);assert.equal(foreign.calls(),0);
});
test('missing or blank mounted UID fails before requesting a lease',()=>{
 for(const uid of [undefined,null,'','  ',{}]){const f=fixture();f.user.uid=uid;assert.equal(f.advance(),false);assert.equal(f.leaseCalls(),0);assert.equal(f.calls(),0);}
});
test('UID mutation during lease lookup or movement observation cannot move the actor',()=>{
 const f=fixture();f.leaseHook(()=>{f.user.uid='other';});assert.equal(f.advance(),false);assert.equal(f.calls(),0);assert.equal(f.n.position.x,4);
 const g=fixture();g.hook(()=>{g.user.uid='other';});assert.equal(g.advance(),false);assert.equal(g.calls(),1);assert.equal(g.cancels(),1);assert.equal(g.n.position.x,4);
});

test('invalid mounted movement cancels the exact coordinator lease and permits a subsequent claim',()=>{
 const f=fixture({realCoordinator:true});
 f.proposal({phase:'entry',identity:f.n,movement:{clip:'walk',x:5,z:5,yaw:0}});
 assert.equal(f.advance(),false);assert.equal(f.n.position.x,4);assert.equal(f.cancels(),1);
 assert.ok(f.reclaim());
});
test('refused owned cancellation never falls back to raw controller release',()=>{
 const f=fixture({realCoordinator:true});f.setPending(true);
 f.proposal({phase:'entry',identity:f.n,movement:{clip:'walk',x:5,z:5,yaw:0}});
 assert.equal(f.advance(),false);assert.equal(f.n.position.x,4);assert.equal(f.cancels(),0);
 assert.equal(f.reclaim(),null);
});
