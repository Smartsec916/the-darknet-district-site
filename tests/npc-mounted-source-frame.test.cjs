'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const source=require('node:fs').readFileSync(require.resolve('../void-runner/npc-made.js'),'utf8');
const start=source.indexOf('  let mountedGateStepping=false;'),end=source.indexOf('  function step(p,dt,cam)',start);
assert.ok(start>=0&&end>start);
const body=source.slice(start,end);
function fixture({optIn=true,realCoordinator=false,lateGeneration,earlyGeneration=null}={}){
 let grant=lateGeneration;
 const scene={},self={},session={},user={uid:'pilot'},token={},g={quarter:'oldtown'};
 let scope=true,pin=true,enabled=true,dead=false,hook=()=>{},leaseHook=()=>{},groundHook=()=>{},calls=0,cancels=0,leaseCalls=0;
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
 const deps={sourceOwnership,sourceGeneration:earlyGeneration,readCompletedMountGeneration:lateGeneration===undefined?null:()=>grant,root,self,scene,retirementScopeCurrent:()=>scope,sourceSuppressed:()=>false,people,items,where:{quarter:'oldtown'},mountedSession:session,mountedUser:user,gatePinned:()=>pin,cfg:{speed:1},yAt:()=>{groundHook();return 2;}};
 const advance=new Function(...Object.keys(deps),body+'return advanceMountedGateSource;')(...Object.values(deps));
 return {n,p,item,root,people,user,reclaim,setGrant:v=>grant=v,setPending:v=>pending=v,leaseCalls:()=>leaseCalls,advance:()=>advance(p,.08),calls:()=>calls,cancels:()=>cancels,hook:f=>hook=f,leaseHook:f=>leaseHook=f,groundHook:f=>groundHook=f,scope:v=>scope=v,pin:v=>pin=v,enabled:v=>enabled=v,dead:v=>dead=v,proposal:v=>proposal=v};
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


test('source ground callback revocation cannot commit a physical checkpoint step',()=>{
 for(const change of [f=>f.scope(false),f=>f.user.uid='other',f=>f.pin(false),f=>f.people.set('iris',{node:{}})]){
  const f=fixture();f.groundHook(()=>change(f));assert.equal(f.advance(),false);
  assert.equal(f.calls(),1);assert.equal(f.cancels(),1);assert.equal(f.n.position.x,4);
  assert.equal(f.n.position.y,1);assert.equal(f.n.rotation.y,0);assert.equal(f.item.position[0],4);
 }
});
test('source ground callback must not overwrite a competing physical position',()=>{
 const f=fixture();f.groundHook(()=>{f.n.position.x=4.02;});
 assert.equal(f.advance(),false);assert.equal(f.cancels(),1);assert.equal(f.n.position.x,4.02);
 assert.equal(f.n.position.y,1);assert.equal(f.n.rotation.y,0);assert.equal(f.item.position[0],4);
});
test('source ground revocation preserves a settlement that refuses cancellation',()=>{
 const f=fixture({realCoordinator:true});f.groundHook(()=>{f.setPending(true);f.pin(false);});
 assert.equal(f.advance(),false);assert.equal(f.calls(),1);assert.equal(f.cancels(),0);
 assert.equal(f.n.position.x,4);assert.equal(f.reclaim(),null);
});


function stagedDestinationFixture(sourceText,{registry=true,evidence=true,generation=1,lateGeneration=null}={}){
 const a=sourceText.indexOf('  let stagingGateDestination=false,'),b=sourceText.indexOf('  const self={tick,claimGateDeparture',a);
 assert.ok(a>=0&&b>a);
 let outstanding=false,retained=null;
 const ownedDriver={hasOutstandingSourceWork:()=>outstanding},self={},session={},user={uid:'pilot'},engine={},B={},A={},looks={},destinationRegistry=registry?{retainedOwner:()=>retained}:null;
 let actualSession=session,actualUser=user,active=true,controllerCalls=0,transferCalls=0,stops=0,controllerHook=()=>{},transferHook=()=>{};
 const owner={account:'pilot',actor:'monk',session};let row=owner;
 const sourceLedger={read:(account,actor)=>account==='pilot'&&actor==='monk'?row:null};
 let controllerOptions,transferOptions,phase='waiting',advanceHook=()=>phase;
 const frames=[];
 const controller={},transfer={requestStop(){stops++;},status:()=>phase,retainedOwner:()=>phase==='retained'?owner:null,advance(dt,time){frames.push([dt,time]);return advanceHook();}};
 const api={createReservedDestinationController(o){controllerCalls++;controllerOptions=o;controllerHook();return controllerCalls===1?controller:{};},
  createReservedDestinationTransfer(o){transferCalls++;transferOptions=o;transferHook();return transferCalls===1?transfer:{requestStop(){stops++;},status:()=> 'waiting',advance(dt,time){frames.push([dt,time]);return 'waiting';}};}};
 const root={VoidNpcDestination:api},scene={getEngine:()=>engine};
 const rendererSceneEvidence=evidence?Object.freeze({register:()=>true,confirm:()=>true}):null;
 const dependencies={ownedDriver,sourceLedger,destinationRegistry,rendererSceneEvidence,root,gateSourcePolicy:()=>active?ownedDriver:null,scene,NPL:()=>looks,
  sessionNow:()=>actualSession,userNow:()=>actualUser,mountedSession:session,mountedUser:user,mountedAccount:'pilot',B,A,quality:'medium',self,sourceGeneration:generation,readCompletedMountGeneration:()=>lateGeneration,disposed:false};
 const {stage,ready,frame,setGeneration}=new Function(...Object.keys(dependencies),sourceText.slice(a,b)+'return {stage:stageGateDestinationTransfer,ready:stagedGateMayAcquire,frame:advanceStagedGateDestination,setGeneration:v=>sourceGeneration=v};')(...Object.values(dependencies));
 return {stage,ready,frame,setGeneration,setLateGrant:v=>lateGeneration=v,frames,phase:v=>phase=v,advanceHook:f=>advanceHook=f,ownedDriver,self,sourceLedger,destinationRegistry,rendererSceneEvidence,controller,transfer,engine,B,A,looks,owner,root,user,
  controllerOptions:()=>controllerOptions,transferOptions:()=>transferOptions,counts:()=>[controllerCalls,transferCalls,stops],
  controllerHook:f=>controllerHook=f,transferHook:f=>transferHook=f,active:v=>active=v,session:v=>actualSession=v,userNow:v=>actualUser=v,
  retained:v=>retained=v,row:v=>row=v,outstanding:v=>outstanding=v};
}
test('mounted destination staging binds the actual source actor, driver, registry and scene assets',()=>{
 const f=stagedDestinationFixture(source),fake={},Q={},buildGate=()=>{};
 assert.equal(f.stage({Q,buildGate,sourceDriver:fake,sourceActors:fake,registry:fake,ownerScopeCurrent:()=>true,assets:fake}),f.transfer);
 const c=f.controllerOptions(),t=f.transferOptions();
 assert.equal(c.sourceDriver,f.ownedDriver);assert.equal(c.ledger,f.sourceLedger);
 assert.equal(c.Q,Q);assert.equal(c.buildGate,buildGate);assert.equal(c.engine,f.engine);assert.equal(c.B,f.B);
 assert.equal(c.assets,f.A);assert.equal(c.looks,f.looks);assert.equal(c.rendererSceneEvidence,f.rendererSceneEvidence);
 assert.equal(t.sourceDriver,f.ownedDriver);assert.equal(t.controller,f.controller);assert.equal(t.registry,f.destinationRegistry);assert.equal(t.sourceActors,f.self);
 assert.equal(c.ownerScopeCurrent(f.owner),true);assert.equal(c.ownerScopeCurrent({...f.owner}),false);
 assert.deepEqual(f.counts(),[1,1,0]);assert.equal(f.stage({}),null);assert.deepEqual(f.counts(),[1,1,0]);
});
test('destination staging does not accept absent renderer registry or stale mounted source',()=>{
 const a=stagedDestinationFixture(source,{registry:false});assert.equal(a.stage({}),null);assert.deepEqual(a.counts(),[0,0,0]);
 const b=stagedDestinationFixture(source);b.active(false);assert.equal(b.stage({}),null);assert.deepEqual(b.counts(),[0,0,0]);
 const c=stagedDestinationFixture(source);c.root.VoidNpcDestination=null;assert.equal(c.stage({}),null);assert.deepEqual(c.counts(),[0,0,0]);
});
test('destination staging requires mounted evidence and rejects caller substitution',()=>{
 const foreign={register:()=>true,confirm:()=>true};
 const missing=stagedDestinationFixture(source,{evidence:false});
 assert.equal(missing.stage({rendererSceneEvidence:foreign}),null);assert.deepEqual(missing.counts(),[0,0,0]);
 const mounted=stagedDestinationFixture(source);
 assert.equal(mounted.stage({rendererSceneEvidence:foreign}),mounted.transfer);
 assert.equal(mounted.controllerOptions().rendererSceneEvidence,mounted.rendererSceneEvidence);
 assert.notEqual(mounted.controllerOptions().rendererSceneEvidence,foreign);
});
test('destination staging rejects reentrancy and scope changes during factory callbacks',()=>{
 const a=stagedDestinationFixture(source);a.controllerHook(()=>assert.equal(a.stage({}),null));
 assert.equal(a.stage({}),a.transfer);assert.deepEqual(a.counts(),[1,1,0]);
 const b=stagedDestinationFixture(source);b.controllerHook(()=>b.active(false));assert.equal(b.stage({}),null);assert.deepEqual(b.counts(),[1,0,0]);
 const c=stagedDestinationFixture(source);c.transferHook(()=>c.active(false));assert.equal(c.stage({}),null);assert.deepEqual(c.counts(),[1,1,1]);
});
test('retained destination owner scope survives source street replacement but not account or campaign replacement',()=>{
 const a=stagedDestinationFixture(source);assert.equal(a.stage({}),a.transfer);const current=a.controllerOptions().ownerScopeCurrent;
 a.active(false);assert.equal(current(a.owner),true);a.session({});assert.equal(current(a.owner),false);
 const b=stagedDestinationFixture(source);b.stage({});b.user.uid='other';assert.equal(b.controllerOptions().ownerScopeCurrent(b.owner),false);
 const c=stagedDestinationFixture(source);c.stage({});c.userNow({uid:'pilot'});assert.equal(c.controllerOptions().ownerScopeCurrent(c.owner),false);
});
test('actual made actor mount accepts the renderer registry and exposes staging without activating it',()=>{
 assert.match(source,/function start\(\{[^\n]*destinationRegistry=null/);
 assert.match(source,/const self=\{tick,claimGateDeparture,registerGateSource,cleanupGateSources,reconcileDisposedGateSources,stageGateDestinationTransfer,/);
 assert.equal((source.match(/stageGateDestinationTransfer\(/g)||[]).length,1);
});

test('automatic mounted destination frames require explicit staging and positive generation',()=>{
 const missing=stagedDestinationFixture(source);
 assert.equal(missing.ready(),false);assert.equal(missing.frame(.08,1),false);
 for(const generation of [null,0,-1,1.5,'1',Infinity]){
  const f=stagedDestinationFixture(source,{generation});assert.ok(f.stage({}));
  assert.equal(f.ready(),false);assert.equal(f.frame(.08,1),false);assert.deepEqual(f.frames,[]);
 }
});
test('staged destination frame bounds time step, serializes preparation, and refuses terminal admission',async()=>{
 const f=stagedDestinationFixture(source);assert.ok(f.stage({}));assert.equal(f.ready(),true);
 let resolve;f.advanceHook(()=>new Promise(r=>resolve=r));
 assert.equal(f.frame(.5,3),true);assert.deepEqual(f.frames,[[.08,3]]);
 assert.equal(f.ready(),false);assert.equal(f.frame(.08,4),false);
 f.phase('crossing');resolve('crossing');await Promise.resolve();
 assert.equal(f.ready(),false);f.advanceHook(()=>{f.phase('retained');return 'retained';});
 assert.equal(f.frame(.04,5),true);await Promise.resolve();
 assert.deepEqual(f.frames,[[.08,3],[.04,5]]);
 assert.equal(f.frame(.08,6),false);assert.equal(f.ready(),false);
 assert.deepEqual(f.counts(),[1,1,0]);
});
test('staged destination rejects invalid frames and stops once on lost source scope',async()=>{
 const f=stagedDestinationFixture(source);f.stage({});
 for(const [dt,time] of [[0,1],[-1,1],[NaN,1],[.08,Infinity]])assert.equal(f.frame(dt,time),false);
 assert.deepEqual(f.frames,[]);let resolve;f.advanceHook(()=>new Promise(r=>resolve=r));
 assert.equal(f.frame(.08,1),true);f.active(false);resolve('waiting');await Promise.resolve();
 assert.deepEqual(f.counts(),[1,1,1]);f.active(true);
 assert.equal(f.ready(),false);assert.equal(f.frame(.08,2),false);assert.deepEqual(f.counts(),[1,1,1]);
});
test('staged destination module replacement refuses frames before the pump runs',()=>{
 const f=stagedDestinationFixture(source);f.stage({});f.root.VoidNpcDestination={};
 assert.equal(f.ready(),false);assert.equal(f.frame(.08,1),false);
 assert.deepEqual(f.frames,[]);assert.deepEqual(f.counts(),[1,1,1]);
});
test('staged destination frame prevents reentry and stops on rejected work',async()=>{
 const f=stagedDestinationFixture(source);f.stage({});
 f.advanceHook(()=>{assert.equal(f.frame(.08,2),false);return Promise.reject(Error('simulated failure'));});
 assert.equal(f.frame(.08,1),true);await Promise.resolve();
 assert.deepEqual(f.frames,[[.08,1]]);assert.deepEqual(f.counts(),[1,1,1]);assert.equal(f.ready(),false);
});
test('mounted scheduler polls admission only with a waiting staged pump and drives it after actor frames',()=>{
 const a=source.indexOf('  function tick(dt){if(disposed)return;'),b=source.indexOf('  const ownedDriver=',a);
 const tick=source.slice(a,b);
 assert.ok(tick.includes('discardVisibleArrivals(true);sync();cleanupGateSources();const pump=stagedGateDestination;if(stagedGateMayAcquire(pump))tryAcquireGateDeparture(()=>stagedGateMayAcquire(pump));'));
 assert.ok(tick.indexOf('step(p,dt,cam)')<tick.indexOf('advanceStagedGateDestination(dt,clock)'));
});

test('completed mounted transfer can be explicitly rearmed with exact retained ownership after its frame settles',async()=>{
 const f=stagedDestinationFixture(source);assert.equal(f.stage({}),f.transfer);
 let resolve;f.advanceHook(()=>new Promise(r=>resolve=r));
 assert.equal(f.frame(.08,1),true);f.phase('retained');f.retained(f.owner);
 assert.equal(f.stage({}),null);assert.deepEqual(f.counts(),[1,1,0]);
 resolve('retained');await Promise.resolve();
 assert.equal(f.ready(),false);
 const next=f.stage({});assert.ok(next);assert.notEqual(next,f.transfer);assert.equal(f.ready(),true);
 assert.deepEqual(f.counts(),[2,2,0]);assert.equal(f.frame(.08,2),true);await Promise.resolve();
 assert.deepEqual(f.frames,[[.08,1],[.08,2]]);
});
test('mounted transfer cannot rearm a nonterminal or blocked pump or an uncertain retained owner',()=>{
 for(const phase of ['waiting','crossing','settling','blocked']){
  const f=stagedDestinationFixture(source);f.stage({});f.phase(phase);f.retained(f.owner);
  assert.equal(f.stage({}),null);assert.deepEqual(f.counts(),[1,1,0]);
 }
 for(const reject of [f=>f.retained(null),f=>f.retained({...f.owner}),f=>f.row({...f.owner}),f=>f.outstanding(true),f=>f.active(false),f=>f.root.VoidNpcDestination={}]){
  const f=stagedDestinationFixture(source);f.stage({});f.phase('retained');f.retained(f.owner);reject(f);
  assert.equal(f.stage({}),null);assert.deepEqual(f.counts(),[1,1,0]);
 }
 const ordinary=stagedDestinationFixture(source,{generation:null});ordinary.stage({});ordinary.phase('retained');ordinary.retained(ordinary.owner);
 assert.equal(ordinary.stage({}),null);assert.deepEqual(ordinary.counts(),[1,1,0]);
});
test('rearming revalidates retained ownership across factories and preserves the old terminal pump on refusal',()=>{
 const f=stagedDestinationFixture(source);f.stage({});f.phase('retained');f.retained(f.owner);
 f.controllerHook(()=>{assert.equal(f.stage({}),null);f.row({...f.owner});});
 assert.equal(f.stage({}),null);assert.deepEqual(f.counts(),[2,1,0]);assert.equal(f.ready(),false);
 f.row(f.owner);f.controllerHook(()=>{});
 f.transferHook(()=>f.outstanding(true));
 assert.equal(f.stage({}),null);assert.deepEqual(f.counts(),[3,2,1]);assert.equal(f.ready(),false);
 f.outstanding(false);f.transferHook(()=>{});
 assert.ok(f.stage({}));assert.deepEqual(f.counts(),[4,3,1]);assert.equal(f.ready(),true);
});


test('staged movement authority is exact-pump scoped and ignores caller substitution',()=>{
 const f=stagedDestinationFixture(source);let duringFactory;
 f.transferHook(()=>{duringFactory=f.transferOptions().movementCurrent?.();});
 assert.equal(f.stage({movementCurrent:()=>true}),f.transfer);
 assert.equal(duringFactory,false);
 const current=f.transferOptions().movementCurrent;
 assert.equal(current(),true);
 f.active(false);assert.equal(current(),false);
 f.active(true);f.user.uid='foreign';assert.equal(current(),false);
 f.user.uid='pilot';f.session({});assert.equal(current(),false);
});
test('staged movement authority refuses an unstaged generation and replaced module',()=>{
 const a=stagedDestinationFixture(source,{generation:null});a.stage({});
 assert.equal(a.transferOptions().movementCurrent(),false);
 const b=stagedDestinationFixture(source);b.stage({});const current=b.transferOptions().movementCurrent;
 b.root.VoidNpcDestination={};assert.equal(current(),false);
});
test('retired transfer cannot borrow its replacement movement authority',()=>{
 const f=stagedDestinationFixture(source);f.stage({});const old=f.transferOptions().movementCurrent;
 f.phase('retained');f.retained(f.owner);assert.ok(f.stage({}));
 assert.equal(old(),false);assert.equal(f.transferOptions().movementCurrent(),true);
});
test('failed staged frame revokes movement before any further pump work',async()=>{
 const f=stagedDestinationFixture(source);f.stage({});const current=f.transferOptions().movementCurrent;
 f.advanceHook(()=>Promise.reject(Error('test stop')));
 assert.equal(f.frame(.08,1),true);await Promise.resolve();
 assert.equal(current(),false);assert.equal(f.frame(.08,2),false);
});


test('revoked movement grant does not strand the exact staged settlement',async()=>{
 const f=stagedDestinationFixture(source);f.stage({});
 f.advanceHook(()=>{f.phase('settling');return 'settling';});
 assert.equal(f.frame(.08,1),true);await Promise.resolve();
 f.setGeneration(null);assert.equal(f.ready(),false);
 assert.equal(f.transferOptions().movementCurrent(),false);
 f.advanceHook(()=>{f.phase('retained');return 'retained';});
 assert.equal(f.frame(.08,2),true);await Promise.resolve();
 assert.deepEqual(f.frames,[[.08,1],[.08,2]]);
 assert.deepEqual(f.counts(),[1,1,0]);assert.equal(f.frame(.08,3),false);
});
test('revoked crossing stops without advancing another movement frame',async()=>{
 const f=stagedDestinationFixture(source);f.stage({});
 f.advanceHook(()=>{f.phase('crossing');return 'crossing';});
 assert.equal(f.frame(.08,1),true);await Promise.resolve();
 f.setGeneration(null);assert.equal(f.transferOptions().movementCurrent(),false);
 assert.equal(f.frame(.08,2),false);assert.deepEqual(f.frames,[[.08,1]]);
 assert.deepEqual(f.counts(),[1,1,1]);f.setGeneration(1);
 assert.equal(f.frame(.08,3),false);assert.deepEqual(f.counts(),[1,1,1]);
});
test('revoked settlement authority cannot override loss of the exact mounted scope',async()=>{
 const f=stagedDestinationFixture(source);f.stage({});
 f.advanceHook(()=>{f.phase('settling');return 'settling';});
 assert.equal(f.frame(.08,1),true);await Promise.resolve();
 f.setGeneration(null);f.active(false);
 assert.equal(f.frame(.08,2),false);assert.deepEqual(f.frames,[[.08,1]]);
 assert.deepEqual(f.counts(),[1,1,1]);
});


test('late completed mount grant authorizes the exact staged transfer',async()=>{
 const f=stagedDestinationFixture(source,{generation:null,lateGeneration:7});
 assert.ok(f.stage({}));assert.equal(f.ready(),true);assert.equal(f.transferOptions().movementCurrent(),true);
 assert.equal(f.frame(.08,1),true);await Promise.resolve();
 assert.deepEqual(f.frames,[[.08,1]]);
});
test('inert staged transfer cannot borrow a future mount grant',()=>{
 const f=stagedDestinationFixture(source,{generation:null});
 assert.ok(f.stage({}));f.setLateGrant(7);
 assert.equal(f.ready(),false);assert.equal(f.transferOptions().movementCurrent(),false);
 assert.equal(f.frame(.08,1),false);assert.deepEqual(f.frames,[]);
});
test('replacement mount grant during either destination factory rejects staging',()=>{
 for(const boundary of ['controllerHook','transferHook']){
  const f=stagedDestinationFixture(source,{generation:null,lateGeneration:7});
  f[boundary](()=>f.setLateGrant(8));assert.equal(f.stage({}),null);
  assert.deepEqual(f.counts(),boundary==='controllerHook'?[1,0,0]:[1,1,1]);
 }
});
test('revoked or substituted late grant cannot reactivate the old destination pump',()=>{
 for(const next of [null,8]){
  const f=stagedDestinationFixture(source,{generation:null,lateGeneration:7});
  assert.ok(f.stage({}));assert.equal(f.ready(),true);f.setLateGrant(next);
  assert.equal(f.ready(),false);f.setLateGrant(7);
  assert.equal(f.ready(),false);assert.equal(f.transferOptions().movementCurrent(),false);
  assert.equal(f.frame(.08,1),false);assert.deepEqual(f.frames,[]);
 }
});
test('late grant revocation preserves mandatory exact settlement',async()=>{
 const f=stagedDestinationFixture(source,{generation:null,lateGeneration:7});assert.ok(f.stage({}));
 f.advanceHook(()=>{f.phase('settling');return 'settling';});
 assert.equal(f.frame(.08,1),true);await Promise.resolve();f.setLateGrant(null);
 assert.equal(f.transferOptions().movementCurrent(),false);
 f.advanceHook(()=>{f.phase('retained');return 'retained';});
 assert.equal(f.frame(.08,2),true);await Promise.resolve();
 assert.deepEqual(f.frames,[[.08,1],[.08,2]]);assert.deepEqual(f.counts(),[1,1,0]);
});
test('late grant revocation while crossing work is pending prevents more movement',async()=>{
 const f=stagedDestinationFixture(source,{generation:null,lateGeneration:7});assert.ok(f.stage({}));
 let resolve;f.advanceHook(()=>new Promise(r=>resolve=r));
 assert.equal(f.frame(.08,1),true);f.phase('crossing');f.setLateGrant(8);
 assert.equal(f.transferOptions().movementCurrent(),false);
 resolve('crossing');await Promise.resolve();f.setLateGrant(7);
 assert.equal(f.frame(.08,2),false);assert.deepEqual(f.frames,[[.08,1]]);assert.deepEqual(f.counts(),[1,1,1]);
});

function mountedDisposalFixture(sourceText,{pump=true,stopResult=true,throwOnStop=false}={}){
 const marker='get people(){return people;},gateDepartureCandidate,retireSource,restoreSource,gateSourcePolicy,';
 const start=sourceText.indexOf('dispose(){',sourceText.indexOf(marker)),end=sourceText.indexOf('};',start);
 assert.ok(start>=0&&end>start);
 const method=sourceText.slice(start,end),events=[],people=new Map([['monk',{}]]),liveFn=()=>{};
 const root={VoidMadeNPCs:{live:liveFn}};
 const discardStart=sourceText.indexOf('  function discardVisibleArrivals(rejectedOnly=false){'),discardEnd=sourceText.indexOf('  function stageVisibleArrival(',discardStart);
 assert.ok(discardStart>=0&&discardEnd>discardStart);
 const discard=sourceText.slice(discardStart,discardEnd);
 const factory=new Function('people','root','liveFn','events','pump','stopResult','throwOnStop',
  'let disposed=false;const stagedGateDestination=pump?{requestStop(){events.push(["stop",disposed,people.has("monk")]);if(throwOnStop)throw Error("stop failed");return stopResult;}}:null;'+
  'const clearRetiredSources=()=>events.push("clear-retired"),leave=id=>{events.push(["leave",id]);people.delete(id);},reconcileDisposedGateSources=()=>events.push("reconcile");'+
  'const stagedVisibleArrivals=new Map();'+discard+'return {dispose:({'+method+'}).dispose,isDisposed:()=>disposed};');
 const fixture=factory(people,root,liveFn,events,pump,stopResult,throwOnStop);
 return {...fixture,people,root,events};
}
test('source teardown revokes staged destination before removing mounted actors',()=>{
 const f=mountedDisposalFixture(source);
 f.dispose();
 assert.equal(f.isDisposed(),true);
 assert.deepEqual(f.events,[['stop',true,true],'clear-retired',['leave','monk'],'reconcile']);
 assert.equal(f.people.size,0);assert.equal(f.root.VoidMadeNPCs.live,null);
 f.dispose();
 assert.equal(f.events.filter(e=>Array.isArray(e)&&e[0]==='stop').length,1);
});
test('source teardown still reconciles when destination stop refuses or throws',()=>{
 for(const options of [{stopResult:false},{throwOnStop:true}]){
  const f=mountedDisposalFixture(source,options);f.dispose();
  assert.deepEqual(f.events,[['stop',true,true],'clear-retired',['leave','monk'],'reconcile']);
  assert.equal(f.people.size,0);assert.equal(f.root.VoidMadeNPCs.live,null);
 }
});
test('ordinary unbound mounted source disposal keeps its existing cleanup',()=>{
 const f=mountedDisposalFixture(source,{pump:false});f.dispose();
 assert.deepEqual(f.events,['clear-retired',['leave','monk'],'reconcile']);
 assert.equal(f.isDisposed(),true);assert.equal(f.root.VoidMadeNPCs.live,null);
});

test('late source frame requires a grant before lease lookup',()=>{
 const a=fixture({lateGeneration:null});assert.equal(a.advance(),false);assert.equal(a.leaseCalls(),0);
 const b=fixture({lateGeneration:7});assert.equal(b.advance(),true);assert.equal(b.n.position.x,4.08);
 const c=fixture({lateGeneration:null,earlyGeneration:7});assert.equal(c.advance(),true);
});
test('late grant revocation or substitution during controller or ground prevents physical write',()=>{
 for(const change of [f=>f.setGrant(null),f=>f.setGrant(8)]){
  for(const boundary of ['hook','groundHook']){
   const f=fixture({lateGeneration:7});f[boundary](()=>change(f));assert.equal(f.advance(),false);
   assert.equal(f.calls(),1);assert.equal(f.cancels(),1);assert.equal(f.n.position.x,4);assert.equal(f.n.position.y,1);assert.equal(f.item.position[0],4);
  }
 }
 const f=fixture({lateGeneration:7});f.leaseHook(()=>f.setGrant(null));assert.equal(f.advance(),false);assert.equal(f.calls(),0);
});
test('late grant revocation during ground preserves a pending exact settlement',()=>{
 const f=fixture({lateGeneration:7,realCoordinator:true});f.groundHook(()=>{f.setPending(true);f.setGrant(null);});
 assert.equal(f.advance(),false);assert.equal(f.calls(),1);assert.equal(f.cancels(),0);assert.equal(f.n.position.x,4);assert.equal(f.reclaim(),null);
});

test('stale waiting-pump admission cannot use a replacement pump after explicit rearm',()=>{
 const f=stagedDestinationFixture(source);assert.ok(f.stage({}));const original=f.transfer;
 assert.equal(f.ready(original),true);f.phase('retained');f.retained(f.owner);
 const next=f.stage({});assert.ok(next);assert.notEqual(next,original);
 assert.equal(f.ready(original),false);assert.equal(f.ready(next),true);
});

test('mounted staging forwards exact optional private geometry dependencies without granting movement',()=>{
 const f=stagedDestinationFixture(source,{generation:null});
 const builder=()=>{throw Error('must not build at staging');},selector=()=>{throw Error('must not select at staging');};
 assert.equal(f.stage({buildDestinationGeometry:builder,selectDestinationGeometry:selector}),f.transfer);
 const c=f.controllerOptions();assert.equal(c.buildDestinationGeometry,builder);assert.equal(c.selectDestinationGeometry,selector);
 assert.equal(c.rendererSceneEvidence,f.rendererSceneEvidence);assert.equal(f.ready(),false);
 assert.equal(f.frame(.08,1),false);assert.deepEqual(f.counts(),[1,1,0]);
});
test('mounted staging preserves optional geometry defaults and refuses missing mounted evidence',()=>{
 const f=stagedDestinationFixture(source);assert.equal(f.stage({}),f.transfer);
 assert.equal(f.controllerOptions().buildDestinationGeometry,undefined);assert.equal(f.controllerOptions().selectDestinationGeometry,undefined);
 const missing=stagedDestinationFixture(source,{evidence:false});
 assert.equal(missing.stage({buildDestinationGeometry:()=>{},selectDestinationGeometry:()=>true}),null);
 assert.deepEqual(missing.counts(),[0,0,0]);
});

test('mounted staging forwards the exact canonical approach provider without invoking it or granting movement',()=>{
 const f=stagedDestinationFixture(source,{generation:null});
 const approach=()=>{throw Error('canonical preflight must not run during staging');};
 assert.equal(f.stage({prepareCanonicalApproach:approach}),f.transfer);
 assert.equal(f.controllerOptions().prepareCanonicalApproach,approach);
 assert.equal(f.ready(),false);assert.equal(f.frame(.08,1),false);
 assert.deepEqual(f.counts(),[1,1,0]);
 const granted=stagedDestinationFixture(source);
 assert.equal(granted.stage({prepareCanonicalApproach:approach}),granted.transfer);
 assert.equal(granted.controllerOptions().prepareCanonicalApproach,approach);
});
test('mounted staging preserves legacy omission but refuses malformed canonical approach providers',()=>{
 const f=stagedDestinationFixture(source);
 assert.equal(f.stage({}),f.transfer);
 assert.equal(f.controllerOptions().prepareCanonicalApproach,undefined);
 for(const value of [null,false,{},'legacy']){
  const invalid=stagedDestinationFixture(source);
  assert.equal(invalid.stage({prepareCanonicalApproach:value}),null);
  assert.deepEqual(invalid.counts(),[0,0,0]);
 }
 const missing=stagedDestinationFixture(source,{evidence:false});
 assert.equal(missing.stage({prepareCanonicalApproach:()=>null}),null);
 assert.deepEqual(missing.counts(),[0,0,0]);
});
