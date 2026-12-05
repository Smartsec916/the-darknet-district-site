'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const Q=require('../void-runner/ncz-quarters.js'),T=require('../void-runner/ncz-gate-transit.js');
const L=Q.lane('north:foot-w'),G=Q.gate(L.gate),from='oldtown',to='avenue',end=Q.endOf(G,from),door=L.doors[end];
function fixture({missing=false,mounted=false}={}){
 const sign=end==='lo'?-1:1,position={x:door.x+(G.axis==='x'?sign:0),z:door.z+(G.axis==='z'?sign:0),quarter:from};
 const node={position},me={x:125,z:-75},session={},scope={account:'pilot',session,generation:1,leg:0,link:'gate:north'},log=[],seen=[];
 let time=0,allow=true,scanAllowed=true,hook=()=>{},scanToken=null,identity=node,mission=false,mountedCandidate=null;
 const list=['lo','hi'].map(e=>({id:L.doors[e].id,can:Q.openable(L,e,from),open:0}));
 const solids=list.map(x=>({id:x.id,open:false})),scanner={on:false},sensor=list.find(x=>x.id===door.id),solid=solids.find(x=>x.id===door.id);
 const setOpen=v=>{sensor.open=v;solid.open=v>=.8;};
 const doors={list,secured:false,closed:()=>list.every(x=>x.open<=.02),secure(v){this.secured=v;log.push(['secure',v]);},release(id){assert.equal(id,door.id);log.push(['release',id]);return true;}};
 const g={quarter:from,doors,scanners:new Map([[L.key,scanner]]),actorPosition:id=>id==='iris'?{...node.position,identity}:null,
  actorOwnsLane:(id,n,l)=>id==='iris'&&n===identity&&l===L.key&&Q.atCentre(L,node.position),
  beginActorScan(l){assert.equal(l,L.key);assert.equal(doors.secured,true);assert.equal(doors.closed(),true);scanner.on=true;scanToken={};log.push(['scan',true]);return scanToken;},
  ownsActorScan:(l,t)=>l===L.key&&t===scanToken&&scanner.on,
  endActorScan(l,t){if(l!==L.key||t!==scanToken)return false;scanner.on=false;scanToken=null;log.push(['scan',false]);return true;}};
 const ctl=T.create({Q,now:()=>time,location:()=>({id:'neochinatown',area:'street',quarter:from,solids}),walker:()=>me,mode:()=>'walking',gates:()=>g,
  actorBlocked:()=>false,actorHandoffContext:()=>scope,actorEntryAllowed:missing?undefined:q=>{assert.equal(q.identity,node);assert.equal(q.sourceController,g);assert.equal(q.sourceScope.session,session);hook();return allow&&(!mounted||mountedCandidate?.entryPolicyCurrent(q)===true);},
  actorScanAllowed:()=>scanAllowed&&(!mounted||mountedCandidate?.scanPolicyCurrent()===true),onActorSourceScanComplete:e=>seen.push(e),actorSettlementVerified:()=>false,
  enterWalking:()=>log.push(['exchange']),save:()=>log.push(['save'])});
 if(mounted){
  const fs=require('node:fs'),path=require('node:path');
  const read=f=>fs.readFileSync(path.join(__dirname,'..','void-runner',f),'utf8');
  const part=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i);assert.ok(i>=0&&j>i);return s.slice(i,j);};
  const mountedSource=part(read('npc-made.js'),'  function gateDepartureCandidate(id){','  function step(p,dt,cam)');
  const policySource=part(read('live-content.js'),' function scheduledTravelPlan(id){',' function saySocial(id,pool){');
  const id='iris',scene={},self={},user={},c={model:'npc-model'},wait={x:position.x,z:position.z};
  Object.assign(node,{getScene:()=>scene,isDisposed:()=>false,isEnabled:()=>true});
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
 const claim=()=>ctl.claimActorGate({actor:'iris',lane:L.key,from,to,position:node.position}),token=claim();assert.ok(token);
 const step=()=>ctl.advanceActorSource(token,.08,2);
 const move=r=>{if(r.movement?.clip==='walk'){assert.ok(Math.hypot(r.movement.x-node.position.x,r.movement.z-node.position.z)<=.120001);node.position={x:r.movement.x,z:r.movement.z,quarter:from};}time+=80;};
 const walk=()=>{for(let i=0;i<90;i++){const r=step();assert.ok(r);assert.equal(r.identity,node);if(r.phase==='sealing')return r;assert.equal(r.phase,'entry');move(r);}throw Error('No bounded entry');};
 return {ctl,token,node,me,scope,log,seen,scanner,setOpen,step,move,walk,claim,mission:v=>mission=v,allow:v=>allow=v,scanAllowed:v=>scanAllowed=v,hook:f=>hook=f,replace:()=>identity={},advance:ms=>time+=ms};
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
