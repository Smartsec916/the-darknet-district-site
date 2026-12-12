'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const Q=require('../void-runner/ncz-quarters.js'),T=require('../void-runner/ncz-gate-transit.js');
const L=Q.lane('north:foot-w'),G=Q.gate(L.gate),from='oldtown',to='avenue',end=Q.endOf(G,from),door=L.doors[end];
function fixture({missing=false,mounted=false,retirement=false,coordinated=false,retiredPolicy=false,trustedRetired=false}={}){
 const sign=end==='lo'?-1:1,position={x:door.x+(G.axis==='x'?sign:0),z:door.z+(G.axis==='z'?sign:0),quarter:from};
 const node={position},me={x:125,z:-75},session={},scope={account:'pilot',session,generation:1,leg:0,link:'gate:north'},log=[],seen=[];
 let time=0,allow=true,scanAllowed=true,hook=()=>{},scanToken=null,identity=node,mission=false,mountedCandidate=null,enabled=true,coordinator=null,retiredAllowed=true,retiredCalls=0;
 const ledger=retirement?require('../void-runner/ncz-npc-ownership.js').createOwnershipLedger():null;
 const list=['lo','hi'].map(e=>({id:L.doors[e].id,can:Q.openable(L,e,from),open:0}));
 const solids=list.map(x=>({id:x.id,open:false})),scanner={on:false},sensor=list.find(x=>x.id===door.id),solid=solids.find(x=>x.id===door.id);
 const setOpen=v=>{sensor.open=v;solid.open=v>=.8;};
 const doors={list,secured:false,closed:()=>list.every(x=>x.open<=.02),secure(v){this.secured=v;log.push(['secure',v]);},release(id){assert.equal(id,door.id);log.push(['release',id]);return true;}};
 const g={quarter:from,doors,scanners:new Map([[L.key,scanner]]),actorPosition:id=>id==='iris'&&enabled?{...node.position,identity}:null,
  actorLaneOccupied:()=>enabled&&!!Q.laneAt(node.position,from),
  actorOwnsLane:(id,n,l)=>id==='iris'&&n===identity&&l===L.key&&Q.atCentre(L,node.position),
  beginActorScan(l){assert.equal(l,L.key);assert.equal(doors.secured,true);assert.equal(doors.closed(),true);scanner.on=true;scanToken={};log.push(['scan',true]);return scanToken;},
  ownsActorScan:(l,t)=>l===L.key&&t===scanToken&&scanner.on,
  endActorScan(l,t){if(l!==L.key||t!==scanToken)return false;scanner.on=false;scanToken=null;log.push(['scan',false]);return true;}};
 const ctl=T.create({Q,now:()=>time,location:()=>({id:'neochinatown',area:'street',quarter:from,solids}),walker:()=>me,mode:()=>'walking',gates:()=>g,
  actorBlocked:()=>false,actorHandoffContext:q=>coordinated?coordinator.actorHandoffContext(q):scope,actorEntryAllowed:missing?undefined:q=>{assert.equal(q.identity,node);assert.equal(q.sourceController,g);assert.equal(q.sourceScope.session,session);hook();return allow&&(!coordinated||coordinator.actorEntryAllowed(q))&&(!mounted||mountedCandidate?.entryPolicyCurrent(q)===true);},
  actorScanAllowed:q=>(!coordinated||coordinator.actorScanAllowed(q))&&scanAllowed&&(enabled?(!mounted||mountedCandidate?.scanPolicyCurrent()===true):retirement&&!mission&&ledger.read(scope.account,'iris')?.quarter===to),onActorSourceScanComplete:e=>{seen.push(e);if(coordinated)assert.equal(coordinator.onActorSourceScanComplete(e),true);},actorSettlementVerified:a=>ledger?.settlementCurrent(a)===true,
  actorRetiredSettlementAllowed:trustedRetired?a=>{retiredCalls++;return coordinator.actorRetiredSettlementAllowed(a);}:retiredPolicy?a=>{retiredCalls++;return retiredAllowed&&!enabled&&!mission&&a.proof===seen[0]&&a.result.owner.session===scope.session&&a.result.owner.generation===scope.generation&&ledger.settlementCurrent(a)===true;}:undefined,
  enterWalking:()=>log.push(['exchange']),save:()=>log.push(['save'])});
 if(mounted){
  const fs=require('node:fs'),path=require('node:path');
  const read=f=>fs.readFileSync(path.join(__dirname,'..','void-runner',f),'utf8');
  const part=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i);assert.ok(i>=0&&j>i);return s.slice(i,j);};
  const mountedSource=part(read('npc-made.js'),'  function gateDepartureCandidate(id){','  function step(p,dt,cam)');
  const policySource=part(read('live-content.js'),' function scheduledTravelPlan(id){',' function saySocial(id,pool){');
  const id='iris',scene={},self={},user={},c={model:'npc-model'},wait={x:position.x,z:position.z};
  Object.assign(node,{getScene:()=>scene,isDisposed:()=>false,isEnabled:()=>enabled});
  session.story={};
  const loc={id:'neochinatown',area:'street',quarter:from},authored={tier:2,schedule:[{}]};
  const P={why:'schedule',tier:2,key:'schedule',crossings:{[from]:{depart:wait,via:scope.link,next:to}}};
  const projected={...P,area:from,key:'schedule:'+from},p={id,c,node,s:{mode:'plan-go'},plan:projected,key:projected.key};
  const env={npcPlans:{[id]:authored},givers:[]},root={VoidGateTransit:ctl,VoidBabylon:{district:{gates:g,streetPair:{made:self}}}};
  const X={MOVABLE:{[id]:{made:true}},planNow:()=>P,scheduledScenePlan:()=>projected,
   scheduledGateCandidate:(actor,plan,pos,policy)=>actor===id&&plan===P&&pos.identity===node&&pos.area===from&&
    Math.hypot(pos.x-wait.x,pos.z-wait.z)<=.25&&policy.allowGate(actor,scope.link,from,to)?
    {actor:id,key:P.key,via:scope.link,lane:L.key,from,to,area:from,next:to,wait}:null};
  root.VoidNPCPaths=X;
  const MC={treeWants:()=>mission,waitingAt:()=>({}),escortNow:()=>({}),insideNow:()=>({})};
  root.VoidLiveContent={scheduledTravelPlan:new Function('root','env','state','social','socialPoses','beginnerWants','treesOn','MC','GC',policySource+'return scheduledTravelPlan;')(root,env,session,new Map(),new Map(),()=>false,()=>true,MC,{now:()=>({minuteOfDay:120})})};
  const deps={people:new Map([[id,p]]),wl:()=>loc,root,NPX:()=>X,retirementScopeCurrent:()=>true,mountedSession:session,mountedUser:user,
   sourceSuppressed:()=>false,convo:()=>false,chars:()=>({[id]:c}),present:()=>true,atHome:()=>false,where:{quarter:from},self,scene,HERE:new Set([from])};
  mountedCandidate=new Function(...Object.keys(deps),mountedSource+'return gateDepartureCandidate;')(...Object.values(deps))(id);
  assert.ok(mountedCandidate);assert.equal(mountedCandidate.identity,node);
 }
 const owner=Object.freeze({...scope,actor:'iris',quarter:from,identity:node,controller:g});
 const candidate=mounted&&coordinated?mountedCandidate:Object.freeze({actor:'iris',identity:node,from,to,lane:L.key,via:scope.link,
  position:Object.freeze({...position,identity:node}),entryPolicyCurrent:()=>allow&&!mission,scanPolicyCurrent:()=>scanAllowed&&!mission});
 if(coordinated)coordinator=require('../void-runner/ncz-npc-ownership.js').createSourceLeaseCoordinator({
  getTransit:()=>ctl,isCurrent:(o,c)=>o===owner&&c===candidate&&identity===node&&enabled&&scope.generation===owner.generation,
  isRetiredCurrent:trustedRetired?(o,c,n)=>retiredAllowed&&!enabled&&!mission&&o===owner&&c===candidate&&scope.generation===owner.generation&&ledger.read(scope.account,'iris')===n:undefined,
  settlementCurrent:trustedRetired?a=>ledger.settlementCurrent(a):undefined});
 const frame={actor:'iris',identity:node,controller:g,quarter:from,session,user:scope.account};
 const claim=()=>coordinated?coordinator.claim(owner,candidate):ctl.claimActorGate({actor:'iris',lane:L.key,from,to,position:node.position}),token=claim();assert.ok(token);
 const step=()=>ctl.advanceActorSource(token,.08,2);
 const move=r=>{if(r.movement?.clip==='walk'){assert.ok(Math.hypot(r.movement.x-node.position.x,r.movement.z-node.position.z)<=.120001);node.position={x:r.movement.x,z:r.movement.z,quarter:from};}time+=80;};
 const walk=()=>{for(let i=0;i<90;i++){const r=step();assert.ok(r);assert.equal(r.identity,node);if(r.phase==='sealing')return r;assert.equal(r.phase,'entry');move(r);}throw Error('No bounded entry');};
 return {ctl,token,node,me,scope,log,seen,scanner,setOpen,step,move,walk,claim,coordinator,frame,mission:v=>mission=v,allow:v=>allow=v,scanAllowed:v=>scanAllowed=v,hook:f=>hook=f,replace:()=>identity={},advance:ms=>time+=ms,ledger,g,retire:()=>enabled=false,restore:()=>enabled=true,setRetiredAllowed:v=>retiredAllowed=v,retiredCalls:()=>retiredCalls};
}
test('scoped driver waits for a physical door, walks, seals, scans and yields source evidence only',()=>{
 const f=fixture(),start=f.step();assert.equal(start.phase,'entry');assert.equal(start.movement.clip,'idle');assert.ok(Object.isFrozen(start.movement));
 f.setOpen(.9);f.walk();assert.equal(f.ctl.actorSourceSealState,'SEALING');assert.equal(f.step().phase,'sealing');assert.equal(f.scanner.on,false);
 f.setOpen(0);f.ctl.tick();assert.equal(f.step().phase,'scanning');assert.equal(f.scanner.on,true);
 f.advance(T.SCAN_MS-1);f.ctl.tick();assert.equal(f.seen.length,0);
 f.advance(1);f.ctl.tick();assert.equal(f.scanner.on,false);assert.equal(f.seen.length,1);assert.equal(f.step().phase,'handoff-pending');
 assert.equal(f.ctl.peekActorSourceEvidence(f.token),f.seen[0]);assert.equal(f.log.some(x=>['exchange','save'].includes(x[0])),false);
});
test('driver cannot use an unready controller or a foreign lease',()=>{
 const f=fixture({missing:true});assert.equal(f.step(),null);assert.deepEqual(f.log,[]);
 const g=fixture();assert.equal(g.ctl.advanceActorSource({},.08,2),null);assert.deepEqual(g.log,[]);
 assert.equal(g.ctl.advanceActorSource(g.token,0,2),null);assert.deepEqual(g.log,[]);
});
test('entry policy loss inside the lane cancels movement but preserves physical recovery',()=>{
 const f=fixture();f.step();f.setOpen(.9);
 for(let i=0;i<30&&!Q.laneAt(f.node.position,from);i++){const r=f.step();assert.ok(r);f.move(r);}
 assert.equal(Q.laneAt(f.node.position,from)?.key,L.key);
 f.allow(false);assert.equal(f.step(),null);assert.equal(f.scanner.on,false);
 assert.equal(f.ctl.actorGatePinned('iris',f.node),true);
});
test('scope or physical identity invalidation during policy observation rejects entry',()=>{
 for(const change of [f=>f.scope.generation++,f=>f.replace(),f=>{f.me.x=L.mid[0];f.me.z=L.mid[1];}]){
  const f=fixture();f.hook(()=>change(f));assert.equal(f.step(),null);assert.deepEqual(f.log,[]);
 }
});
test('scanner-stage mission denial aborts without source evidence or player exchange',()=>{
 const f=fixture();f.step();f.setOpen(.9);f.walk();f.setOpen(0);f.ctl.tick();f.scanAllowed(false);
 assert.equal(f.step(),null);assert.equal(f.scanner.on,false);assert.equal(f.seen.length,0);assert.equal(f.log.some(x=>['exchange','save'].includes(x[0])),false);
});
test('unacknowledged jump to scanner centre cannot start sealing',()=>{
 const f=fixture();f.step();f.setOpen(.9);f.step();
 f.node.position={x:L.mid[0],z:L.mid[1],quarter:from};
 assert.equal(f.step(),null);assert.equal(f.scanner.on,false);assert.equal(f.log.some(x=>x[0]==='secure'),false);
});

test('actual mounted entry and scanner callbacks complete the scoped source driver without a scene exchange',()=>{
 const f=fixture({mounted:true});assert.equal(f.step().movement.clip,'idle');f.setOpen(.9);f.walk();
 f.setOpen(0);f.ctl.tick();assert.equal(f.step().phase,'scanning');
 f.advance(T.SCAN_MS);f.ctl.tick();assert.equal(f.seen.length,1);assert.equal(f.step().phase,'handoff-pending');
 assert.equal(f.log.some(x=>['exchange','save'].includes(x[0])),false);
});
test('live mission preemption interrupts the mounted source driver during entry and scan',()=>{
 const f=fixture({mounted:true});f.step();f.setOpen(.9);
 for(let i=0;i<30&&!Q.laneAt(f.node.position,from);i++){const r=f.step();assert.ok(r);f.move(r);}
 assert.equal(Q.laneAt(f.node.position,from)?.key,L.key);f.mission(true);assert.equal(f.step(),null);
 assert.equal(f.ctl.actorGatePinned('iris',f.node),true);assert.equal(f.seen.length,0);
 const g=fixture({mounted:true});g.step();g.setOpen(.9);g.walk();g.setOpen(0);g.ctl.tick();assert.equal(g.step().phase,'scanning');
 g.mission(true);g.advance(T.SCAN_MS);g.ctl.tick();assert.equal(g.seen.length,0);assert.equal(g.scanner.on,false);
});

 // Compose the production source, isolated destination and ownership modules
 // using controlled physical scene adapters. The scheduler is not activated.
 function handoffFixture({coordinated=false,retiredPolicy=false,guarded=false,trustedRetired=false,playerDuringRetirement=false}={}){
  const f=fixture({mounted:true,retirement:true,coordinated,retiredPolicy,trustedRetired}),{ctl,token,node,scope,ledger,g}=f;
  const owner=ledger.register({...scope,actor:'iris',quarter:from,identity:node,controller:g});
  assert.ok(owner);
  f.step();f.setOpen(.9);f.walk();f.setOpen(0);ctl.tick();assert.equal(f.step().phase,'scanning');
  f.advance(T.SCAN_MS);ctl.tick();const proof=f.seen[0];assert.ok(proof);
  const scene={},parent={getScene:()=>scene},exit=L.doors[Q.endOf(G,to)];
  const destination={getScene:()=>scene,isEnabled:()=>true,isDisposed:()=>false,position:{x:L.mid[0],z:L.mid[1]}};
  const doorSensor={id:exit.id,can:true,open:0};
  const doors={secured:true,list:[doorSensor],closed:()=>doorSensor.open===0,secure(v){this.secured=v;},release:id=>id===exit.id};
  let reserved=coordinated,disposed=0,opts,created=0;
  const createMount=require('../void-runner/ncz-npc-destination.js').createDestinationMount;
  const factoryOptions={
   Q,makeScene:()=>{created++;return {scene,parent,dispose(){disposed++;}};},
   reserveDestination:guarded?ledger.reserveDestination:undefined,
   isCurrent:s=>s.session===scope.session&&(reserved?ctl.actorSourceReservationCurrent(token,proof):ctl.peekActorSourceEvidence(token)===proof),
   isOwnerCurrent:o=>ledger.read(o.account,o.actor)===o,
   consumeSourceEvidence:(s,p)=>{const accepted=coordinated?f.coordinator.reservedEvidence():ctl.reserveActorSourceEvidence(token,p);reserved=accepted===proof;return accepted;},
   blocked:()=>false,buildGate:o=>{opts=o;return {quarter:to,doors,tick(){},dispose(){},
    actorOwnsLane:(id,n,l)=>o.actorPeople().get(id)?.node===n&&l===L.key&&Q.atCentre(L,n.position),
    actorPosition:id=>{const n=o.actorPeople().get(id)?.node;return n?{...n.position,quarter:to,identity:n}:null;}};}
  };
  const factory=createMount(factoryOptions),request={...scope,actor:'iris',lane:L.key,from,to,sourceScene:node.getScene(),sourceIdentity:node,sourceController:g,sourceLease:token};
  const mount=factory.open(request);
  if(guarded){assert.equal(createMount(factoryOptions).open(request),null);assert.equal(created,1);}
  assert.ok(mount);assert.ok(mount.attach(destination));assert.equal(mount.authorizeExit(proof),true);
  doorSensor.open=1;const solid=opts.doorContext.solids().find(s=>s.id===exit.id);assert.ok(solid);solid.open=true;
  for(let i=0;i<100&&!mount.observeArrival();i++){assert.ok(mount.stepExit(.08,2));f.advance(80);}
  assert.ok(mount.observeArrival());const receipt=mount.issueArrivalReceipt();assert.ok(receipt);
  const people=new Map([['iris',{node}]]);
  const sourceActors={people,retireSource(id,n,next){assert.equal(id,'iris');assert.equal(n,node);assert.equal(ledger.read(scope.account,id),next);f.retire();people.delete(id);if(playerDuringRetirement){const sign=end==='lo'?-1:1;f.me.x=door.x+(G.axis==='x'?sign*1.8:0);f.me.z=door.z+(G.axis==='z'?sign*1.8:0);assert.equal(Q.laneAt(f.me,from)?.key,undefined);}return {};},
   restoreSource(){f.restore();people.set('iris',{node});return true;}};
  const commit=()=>ledger.beginRetirementSettlement(owner,{source:ctl,proof,receipt,mount,destinationIdentity:destination,sourceActors});
  return {...f,owner,proof,receipt,mount,destination,people,commit,disposed:()=>disposed,created:()=>created};
 }
 test('actual source reservation, destination receipt and ledger settle one physical crossing',()=>{
  const f=handoffFixture();assert.equal(f.ledger.read('pilot','iris'),f.owner);assert.equal(f.node.isEnabled(),true);
  const h=f.commit();assert.ok(h);assert.equal(h.status,'settled');assert.equal(h.result.owner.leg,1);
  assert.equal(f.ledger.read('pilot','iris'),h.result.owner);assert.equal(f.people.has('iris'),false);assert.equal(f.node.isEnabled(),false);
  assert.equal(f.ctl.actorGatePinned('iris',f.node),false);assert.equal(f.mount.observe().identity,f.destination);
  assert.equal(h.continuationCurrent(o=>o===f.ledger.read('pilot','iris')),true);
  assert.equal(f.commit(),null);assert.equal(f.log.some(x=>['exchange','save'].includes(x[0])),false);
 });
 test('mission preemption after physical arrival prevents retirement and itinerary advancement',()=>{
  const f=handoffFixture();f.mission(true);assert.equal(f.commit(),null);
  assert.equal(f.ledger.read('pilot','iris'),f.owner);assert.equal(f.node.isEnabled(),true);assert.equal(f.people.has('iris'),true);
  assert.equal(f.mount.observe(),null);assert.equal(f.disposed(),1);
  assert.equal(f.log.some(x=>['exchange','save'].includes(x[0])),false);
 });

test('mounted expected identity rejects a foreign lease before any entry or scan side effect',()=>{
 const f=fixture();assert.equal(f.ctl.advanceActorSource(f.token,.08,2,{}),null);assert.deepEqual(f.log,[]);
 const r=f.ctl.advanceActorSource(f.token,.08,2,f.node);assert.equal(r.identity,f.node);assert.equal(r.phase,'entry');
});

test('real checkpoint coordinator reserves source scan evidence synchronously and rejects replay',()=>{
 const f=fixture({coordinated:true}),c=f.coordinator;
 assert.equal(c.sourceLeaseFor(f.frame),f.token);
 assert.equal(c.sourceLeaseFor({...f.frame,identity:{}}),null);
 f.step();f.setOpen(.9);f.walk();f.setOpen(0);f.ctl.tick();assert.equal(f.step().phase,'scanning');
 f.advance(T.SCAN_MS);f.ctl.tick();
 assert.equal(f.seen.length,1);const proof=f.seen[0];
 assert.equal(c.reservedEvidence(),proof);
 assert.equal(f.ctl.actorSourceReservationCurrent(f.token,proof),true);
 assert.equal(f.ctl.peekActorSourceEvidence(f.token),null);
 assert.equal(c.onActorSourceScanComplete(proof),false);
 assert.equal(f.step().phase,'handoff-pending');
 assert.equal(c.cancel(f.token),true);assert.equal(c.reservedEvidence(),null);
 assert.equal(f.ctl.actorSourceReservationCurrent(f.token,proof),false);
 assert.equal(f.ctl.actorGatePinned('iris',f.node),true);
 assert.equal(f.log.some(x=>['exchange','save'].includes(x[0])),false);
});
test('real checkpoint coordinator rejects mission preemption and stale ownership',()=>{
 const f=fixture({coordinated:true}),c=f.coordinator;
 f.step();f.setOpen(.9);f.walk();f.setOpen(0);f.ctl.tick();assert.equal(f.step().phase,'scanning');
 f.mission(true);f.advance(T.SCAN_MS);f.ctl.tick();assert.equal(f.seen.length,0);
 assert.equal(c.reservedEvidence(),null);assert.equal(f.scanner.on,false);
 f.scope.generation++;assert.equal(c.sourceLeaseFor(f.frame),null);
 assert.equal(c.cancel(f.token),true);assert.equal(f.ctl.actorGatePinned('iris',f.node),true);
});

test('retired settlement policy preserves exact coordinator scope without requiring a mounted source',()=>{
 const f=handoffFixture({coordinated:true,retiredPolicy:true});assert.equal(f.coordinator.reservedEvidence(),f.proof);
 const h=f.commit();assert.ok(h);assert.equal(h.status,'settled');assert.ok(f.retiredCalls()>0);
 assert.equal(f.coordinator.sourceLeaseFor(f.frame),null);assert.equal(f.coordinator.reservedEvidence(),null);
 assert.equal(f.node.isEnabled(),false);assert.equal(f.ctl.actorGatePinned('iris',f.node),false);
 assert.equal(h.continuationCurrent(o=>o===f.ledger.read('pilot','iris')),true);
 assert.equal(f.coordinator.cancel(f.token),true);assert.equal(f.log.some(x=>['exchange','save'].includes(x[0])),false);
});
test('retired settlement policy denial never authorizes continuation or source recovery clearance',()=>{
 const f=handoffFixture({coordinated:true,retiredPolicy:true});f.setRetiredAllowed(false);
 const h=f.commit();assert.ok(h);assert.equal(h.status,'recovery-required');assert.ok(f.retiredCalls()>0);
 assert.equal(h.continuationCurrent(()=>true),false);assert.equal(f.ctl.actorGatePinned('iris',f.node),true);
 assert.equal(f.log.some(x=>['exchange','save'].includes(x[0])),false);
});

 test('guarded coordinated mounted source settles once and releases admission only on destination cleanup',()=>{
  const f=handoffFixture({coordinated:true,retiredPolicy:true,guarded:true});
  assert.equal(f.created(),1);assert.equal(f.coordinator.reservedEvidence(),f.proof);
  const h=f.commit();assert.ok(h);assert.equal(h.status,'settled');assert.equal(f.node.isEnabled(),false);
  assert.equal(f.mount.observe().identity,f.destination);assert.equal(h.continuationCurrent(()=>true),true);
  assert.equal(f.ledger.invalidate(h.result.owner),true);
  assert.equal(f.ledger.register({...h.result.owner,identity:{},controller:{}}),null);
  assert.equal(f.mount.close(),true);assert.equal(f.disposed(),1);
  assert.ok(f.ledger.register({...h.result.owner,identity:{},controller:{}}));
  assert.equal(h.continuationCurrent(()=>true),false);assert.equal(f.log.some(x=>['exchange','save'].includes(x[0])),false);
 });
 test('guarded mounted handoff releases destination reservation on preemption before retirement',()=>{
  const f=handoffFixture({coordinated:true,retiredPolicy:true,guarded:true});
  f.mission(true);assert.equal(f.commit(),null);assert.equal(f.node.isEnabled(),true);
  assert.equal(f.ledger.read('pilot','iris'),f.owner);assert.equal(f.mount.observe(),null);assert.equal(f.disposed(),1);
  assert.equal(f.ledger.invalidate(f.owner),true);assert.ok(f.ledger.register({...f.owner,identity:{},controller:{}}));
  assert.equal(f.log.some(x=>['exchange','save'].includes(x[0])),false);
 });

test('actual retired coordinator and ledger settle a guarded physical checkpoint handoff',()=>{
 const f=handoffFixture({coordinated:true,trustedRetired:true,guarded:true});
 assert.equal(f.coordinator.reservedEvidence(),f.proof);
 const h=f.commit();assert.ok(h);assert.equal(h.status,'settled');assert.ok(f.retiredCalls()>0);
 assert.equal(f.ledger.read('pilot','iris'),h.result.owner);
 assert.equal(f.node.isEnabled(),false);assert.equal(f.ctl.actorGatePinned('iris',f.node),false);
 assert.equal(f.coordinator.sourceLeaseFor(f.frame),null);
 assert.equal(f.mount.observe().identity,f.destination);
 assert.equal(h.continuationCurrent(o=>f.ledger.read('pilot','iris')===o),true);
 assert.equal(f.log.some(x=>['exchange','save'].includes(x[0])),false);
});
test('actual retired coordinator rejects revoked policy and blocks itinerary continuation',()=>{
 const f=handoffFixture({coordinated:true,trustedRetired:true,guarded:true});
 f.setRetiredAllowed(false);const h=f.commit();assert.ok(h);assert.equal(h.status,'recovery-required');
 assert.ok(f.retiredCalls()>0);assert.equal(h.continuationCurrent(()=>true),false);
 assert.equal(f.ctl.actorGatePinned('iris',f.node),true);
 assert.equal(f.log.some(x=>['exchange','save'].includes(x[0])),false);
});

test('trusted retired settlement waits for nearby player traffic before allowing continuation',()=>{
 const f=handoffFixture({coordinated:true,trustedRetired:true,guarded:true,playerDuringRetirement:true});
 const h=f.commit();assert.ok(h);assert.equal(h.status,'pending');
 assert.equal(h.continuationCurrent(()=>true),false);
 assert.equal(f.ctl.actorGatePinned('iris',f.node),true);
 assert.equal(f.ledger.read('pilot','iris'),h.result.owner);
 assert.equal(f.node.isEnabled(),false);assert.equal(f.mount.observe().identity,f.destination);
 f.ctl.tick();assert.equal(h.step(),'pending');
 f.me.x=125;f.me.z=-75;f.ctl.tick();
 assert.equal(h.step(),'settled');assert.equal(f.ctl.actorGatePinned('iris',f.node),false);
 assert.equal(h.continuationCurrent(o=>f.ledger.read('pilot','iris')===o),true);
 assert.equal(f.coordinator.cancel(f.token),true);
 assert.equal(f.log.some(x=>['exchange','save'].includes(x[0])),false);
});
test('trusted pending settlement expires without granting a new itinerary leg',()=>{
 const f=handoffFixture({coordinated:true,trustedRetired:true,guarded:true,playerDuringRetirement:true});
 const h=f.commit();assert.ok(h);assert.equal(h.status,'pending');
 f.advance(15000);f.me.x=125;f.me.z=-75;f.ctl.tick();
 assert.equal(h.step(),'recovery-required');assert.equal(h.continuationCurrent(()=>true),false);
 assert.equal(f.ctl.actorGatePinned('iris',f.node),true);
 assert.equal(f.ledger.read('pilot','iris'),h.result.owner);
 assert.equal(f.mount.observe().identity,f.destination);
 assert.equal(f.node.isEnabled(),false);
 assert.equal(f.log.some(x=>['exchange','save'].includes(x[0])),false);
});

test('ordinary cancellation cannot discard a committed pending checkpoint settlement',()=>{
 const f=handoffFixture({coordinated:true,trustedRetired:true,guarded:true,playerDuringRetirement:true});
 const h=f.commit();assert.ok(h);assert.equal(h.status,'pending');
 assert.equal(f.coordinator.cancel(f.token),false);
 assert.equal(f.ctl.releaseActorGateClaim(f.token),false);
 assert.equal(f.ctl.actorSourceSettlementPending(f.token),true);
 assert.equal(f.ctl.actorSourceSettlementPending({}),false);
 assert.equal(h.step(),'pending');assert.equal(f.mount.observe().identity,f.destination);
 f.me.x=125;f.me.z=-75;f.ctl.tick();
 assert.equal(h.step(),'settled');assert.equal(f.ctl.actorSourceSettlementPending(f.token),false);
 assert.equal(h.continuationCurrent(o=>f.ledger.read('pilot','iris')===o),true);
 assert.equal(f.coordinator.cancel(f.token),true);
 assert.equal(f.log.some(x=>['exchange','save'].includes(x[0])),false);
});

test('passive claim tracking follows the exact token across source entry, scan and evidence',()=>{
 const f=fixture();assert.equal(f.ctl.actorSourceClaimTracked(f.token),true);assert.equal(f.ctl.actorSourceClaimTracked({}),false);
 assert.equal(f.ctl.actorSourceClaimTracked(null),null);
 f.hook(()=>assert.equal(f.ctl.actorSourceClaimTracked(f.token),null));
 f.step();f.hook(()=>{});f.setOpen(.9);f.walk();f.setOpen(0);f.ctl.tick();
 assert.equal(f.step().phase,'scanning');assert.equal(f.ctl.actorSourceClaimTracked(f.token),true);
 f.advance(T.SCAN_MS);f.ctl.tick();assert.ok(f.seen[0]);assert.equal(f.ctl.actorSourceClaimTracked(f.token),true);
 assert.equal(f.ctl.releaseActorGateClaim(f.token),true);assert.equal(f.ctl.actorSourceClaimTracked(f.token),false);
});
