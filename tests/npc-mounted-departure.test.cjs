'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..','void-runner',f),'utf8');
function part(s,a,b){const i=s.indexOf(a),j=s.indexOf(b,i);assert.ok(i>=0&&j>i);return s.slice(i,j);}
const policySource=part(read('live-content.js'),' function scheduledTravelPlan(id){',' function saySocial(id,pool){');
const mountedSource=part(read('npc-made.js'),'  function gateDepartureCandidate(id){','  function step(p,dt,cam)');
function fixture(){
 const id='walker',session={story:{}},user={uid:'pilot'},scene={},self={},c={model:'npc-model'};
 const authored={tier:2,schedule:[{}]},P={why:'schedule',tier:2,key:'schedule',crossings:{avenue:{depart:{x:4,z:5},via:'gate:north',next:'port'},port:{entry:{x:7,z:5}}}};
 const projected={...P,area:'avenue',key:'schedule:avenue'};
 const env={npcPlans:{[id]:authored},givers:[{id,targets:[{action:'offer'}]}]};
 const state={session,user,mission:false,waiting:false,escort:false,inside:false,beginner:false,service:false,conversation:false,suppressed:false,disposed:false,shown:true,stale:false,player:false,scan:false,foreign:false,fail:false,centre:false,owns:true,x:4,z:5};
 const social=new Map(),socialPoses=new Map(),node={getScene:()=>scene,isDisposed:()=>state.disposed,isEnabled:()=>state.shown},p={id,c,node,s:{mode:'plan-go'},plan:projected,key:projected.key},people=new Map([[id,p]]);
 const L={id:'neochinatown',area:'street',quarter:'avenue'},where={scene:'street',quarter:'avenue'},HERE=new Set(['avenue']);
 const root={VoidNPCServices:{get active(){return state.service?{npc:id}:null;}}};
 const X={MOVABLE:{[id]:{made:true}},planNow:()=>{if(state.fail)throw Error('plan failed');return P;},scheduledScenePlan:()=>projected,scheduledGateCandidate:(actor,plan,pos,policy)=>{
  assert.equal(actor,id);assert.equal(plan,P);assert.equal(pos.identity,node);assert.equal(pos.area,'avenue');if(Math.hypot(pos.x-4,pos.z-5)>.25)return null;
  if(!policy.allowGate(actor,'gate:north','avenue','port'))return null;
  return {actor:id,key:P.key,via:'gate:north',lane:'north',from:'avenue',to:'port',area:'avenue',next:'port',wait:{x:4,z:5}};
 }};
 root.VoidNPCPaths=X;
 const MC={treeWants:()=>state.mission,waitingAt:()=>state.waiting?{[id]:{}}:{},escortNow:()=>state.escort?{[id]:{}}:{},insideNow:()=>state.inside?{[id]:{}}:{}};
 const getPolicy=new Function('root','env','state','social','socialPoses','beginnerWants','treesOn','MC','GC',policySource+'return scheduledTravelPlan;');
 root.VoidLiveContent={scheduledTravelPlan:getPolicy(root,env,session,social,socialPoses,()=>state.beginner,()=>true,MC,{now:()=>({minuteOfDay:120})})};
 let observationHook=()=>{},gateReads=0;
 const gate={quarter:'avenue',actorPosition(){gateReads++;return {identity:state.foreign?{}:node,quarter:'avenue',x:state.x,z:state.z};},actorOwnsLane:(actor,identity,lane)=>state.owns&&actor===id&&identity===node&&lane==='north'};
 root.VoidBabylon={district:{gates:gate,streetPair:{made:self}}};
 root.VoidGateTransit={observeActorGate(q){assert.equal(q.position.identity,node);observationHook();return {atSource:!state.centre,atCentre:state.centre,playerBusy:state.player,scannerActive:state.scan,lane:'north',quarter:'avenue'};}};
 const retired=new Map();
 const deps={people,retired,wl:()=>L,root,NPX:()=>X,retirementScopeCurrent:()=>state.session===session&&state.user===user,mountedSession:session,mountedUser:user,sourceSuppressed:()=>state.suppressed,convo:()=>state.conversation,chars:()=>({[id]:c}),present:()=>true,atHome:()=>false,where,self,scene,HERE};
 const candidate=new Function(...Object.keys(deps),mountedSource+'return gateDepartureCandidate;')(...Object.values(deps));
 return {id,state,env,authored,P,projected,p,node,people,root,X,social,socialPoses,retired,session,user,policy:()=>root.VoidLiveContent.scheduledTravelPlan(id),candidate:()=>candidate(id),hook:f=>{observationHook=f;},reads:()=>gateReads};
}
test('fresh schedule eligibility and exact mounted physical departure are connected',()=>{
 const f=fixture();assert.equal(f.policy(),f.P);const q=f.candidate();assert.ok(q);assert.equal(q.identity,f.node);assert.equal(q.position.identity,f.node);assert.equal(q.lane,'north');assert.ok(Object.isFrozen(q));assert.ok(Object.isFrozen(q.position));assert.equal(f.reads(),2);
 assert.ok(read('npc-made.js').includes('get people(){return people;},gateDepartureCandidate,retireSource'));assert.ok(read('live-content.js').includes('speakerSource,giverDistance,scheduledTravelPlan,socialTravelPolicy'));
});
test('fresh mission priority wins even while mounted cached projection still says schedule',()=>{
 for(const key of ['mission','waiting','escort','inside','beginner']){const f=fixture();f.state[key]=true;assert.equal(f.policy(),null,key);assert.equal(f.candidate(),null,key);}
});
test('tier one, cat, placement-only and missing authored schedule fail closed',()=>{
 for(const change of [f=>f.authored.tier=1,f=>f.X.MOVABLE[f.id].cat=true,f=>f.X.MOVABLE[f.id].placementOnly=true,f=>delete f.authored.schedule]){const f=fixture();change(f);assert.equal(f.policy(),null);assert.equal(f.candidate(),null);}
});
test('social offers, services, current poses and conversation do not yield a departure',()=>{
 for(const change of [f=>f.social.set(f.id,{}),f=>f.state.service=true,f=>f.socialPoses.set(f.id,{until:Date.now()+10000}),f=>f.state.conversation=true]){const f=fixture();change(f);assert.equal(f.candidate(),null);}
});
test('stale projection, actor, scene and gate sensors fail closed',()=>{
 for(const change of [f=>f.p.key='old',f=>f.state.foreign=true,f=>f.state.shown=false,f=>f.state.disposed=true,f=>f.p.going=true,f=>f.p.hold=true,f=>f.state.suppressed=true,f=>f.root.VoidBabylon.district.streetPair.made={},f=>f.state.player=true,f=>f.state.scan=true,f=>f.state.fail=true]){const f=fixture();change(f);assert.equal(f.candidate(),null);}
});
test('mission or account or actor invalidation during physical observation invalidates the candidate',()=>{
 for(const change of [f=>f.state.mission=true,f=>f.state.session={},f=>f.state.user={},f=>f.people.set(f.id,{...f.p,node:{}}),f=>f.state.foreign=true]){const f=fixture();f.hook(()=>change(f));assert.equal(f.candidate(),null);}
});

test('issued departure revalidates authored wait while the exact actor is physically at scan centre',()=>{
 const f=fixture(),q=f.candidate();assert.ok(q);assert.equal(q.scanPolicyCurrent(),false);
 f.state.centre=true;f.state.x=8;assert.equal(f.candidate(),null);
 assert.equal(q.scanPolicyCurrent(),true);f.state.scan=true;assert.equal(q.scanPolicyCurrent(),true);
});
test('scan policy denies lost lane ownership, player traffic, stale actor and mission priority',()=>{
 for(const change of [f=>f.state.owns=false,f=>f.state.player=true,f=>f.state.foreign=true,f=>f.state.mission=true,f=>f.state.conversation=true,f=>f.state.user={},f=>f.state.session={},f=>f.p.key='old',f=>f.root.VoidBabylon.district.streetPair.made={}]){
  const f=fixture(),q=f.candidate();f.state.centre=true;f.state.x=8;change(f);assert.equal(q.scanPolicyCurrent(),false);
 }
});
test('scan policy rechecks route and physical identity after each sensor observation',()=>{
 for(const observation of [1,2])for(const change of [f=>f.state.mission=true,f=>f.state.x=9,f=>f.state.foreign=true]){
  const f=fixture(),q=f.candidate();f.state.centre=true;f.state.x=8;let reads=0;
  f.hook(()=>{if(++reads===observation)change(f);});assert.equal(q.scanPolicyCurrent(),false);
 }
});
test('scan policy rejects a new authored route despite a still-mounted character',()=>{
 const f=fixture(),q=f.candidate();f.state.centre=true;f.state.x=8;
 f.P.crossings.avenue.via='gate:other';assert.equal(q.scanPolicyCurrent(),false);
});

function entryRequest(f,q){return {actor:f.id,identity:f.node,sourceController:f.root.VoidBabylon.district.gates,sourceLease:{},lane:q.lane,from:q.from,to:q.to,position:{x:f.state.x,z:f.state.z,quarter:q.from}};}
test('entry policy allows the original actor after moving away from the registered wait point',()=>{
 const f=fixture(),q=f.candidate();assert.ok(q);assert.equal(q.entryPolicyCurrent(entryRequest(f,q)),true);
 f.state.x=6;assert.equal(f.candidate(),null);assert.equal(q.entryPolicyCurrent(entryRequest(f,q)),true);
 f.state.centre=true;f.state.x=8;assert.equal(q.entryPolicyCurrent(entryRequest(f,q)),true);
});
test('entry policy rejects foreign identity/controller, stale physical position and wrong route',()=>{
 for(const change of [r=>r.identity={},r=>r.sourceController={},r=>r.sourceLease=null,r=>r.position.x++,r=>r.lane='other',r=>r.to='other']){const f=fixture(),q=f.candidate(),r=entryRequest(f,q);change(r);assert.equal(q.entryPolicyCurrent(r),false);}
});
test('entry policy rechecks mission, route and physical state during observations',()=>{
 for(const change of [f=>f.state.mission=true,f=>f.state.player=true,f=>f.state.scan=true,f=>f.state.foreign=true,f=>f.state.x++,f=>f.P.crossings.avenue.via='gate:other']){
  const f=fixture(),q=f.candidate(),r=entryRequest(f,q);f.hook(()=>change(f));assert.equal(q.entryPolicyCurrent(r),false);
 }
});

function retiredFixture(){
 const f=fixture(),q=f.candidate();assert.ok(q);
 const owner=Object.freeze({account:'pilot',session:f.session,actor:f.id,generation:1,leg:0,quarter:q.from,identity:f.node,controller:f.root.VoidBabylon.district.gates});
 const successor=Object.freeze({...owner,leg:1,quarter:q.to,identity:{},controller:{}});
 const record={person:f.p,scope:Object.freeze({actor:f.id,identity:f.node,quarter:q.from,session:f.session,user:f.user,destinationOwner:successor})};
 f.state.shown=false;f.people.delete(f.id);f.retired.set(f.id,record);
 return {f,q,owner,successor,record};
}
test('retired mounted candidate authorizes only exact retained source and successor, not movement',()=>{
 const {f,q,owner,successor}=retiredFixture();
 assert.equal(q.retiredPolicyCurrent(owner,successor),true);
 assert.equal(q.scanPolicyCurrent(),false);assert.equal(q.entryPolicyCurrent(entryRequest(f,q)),false);
 assert.equal(q.retiredPolicyCurrent(owner,{...successor}),false);
 assert.equal(q.retiredPolicyCurrent({...owner,identity:{}},successor),false);
 assert.equal(q.retiredPolicyCurrent({...owner,session:{}},successor),false);
});
test('retired policy rechecks session, mission, authored route and exact physical retention',()=>{
 for(const change of [f=>f.state.session={},f=>f.state.user={},f=>f.state.mission=true,f=>f.state.waiting=true,f=>f.state.service=true,
  f=>f.state.conversation=true,f=>f.state.disposed=true,f=>f.state.shown=true,f=>f.people.set(f.id,f.p),
  f=>f.retired.delete(f.id),f=>f.P.crossings.avenue.via='gate:other',f=>f.root.VoidBabylon.district.streetPair.made={} ]){
  const {f,q,owner,successor}=retiredFixture();change(f);
  assert.equal(q.retiredPolicyCurrent(owner,successor),false);
 }
});
test('retired policy fails closed when scope changes during fresh route projection',()=>{
 const {f,q,owner,successor}=retiredFixture(),plan=f.X.planNow;
 f.X.planNow=()=>{f.state.user={};return plan();};
 assert.equal(q.retiredPolicyCurrent(owner,successor),false);
});

test('retired mounted policy requires the authenticated UID to match the ledger account',()=>{
 const {f,q,owner,successor,record}=retiredFixture();
 f.user.uid='other';assert.equal(q.retiredPolicyCurrent(owner,successor),false);
 f.user.uid='pilot';const foreignOwner=Object.freeze({...owner,account:'other'}),foreignSuccessor=Object.freeze({...successor,account:'other'});
 f.retired.set(f.id,{...record,scope:Object.freeze({...record.scope,destinationOwner:foreignSuccessor})});
 assert.equal(q.retiredPolicyCurrent(foreignOwner,foreignSuccessor),false);
});

function composedRetiredFixture(){
 const f=fixture(),q=f.candidate();assert.ok(q);
 const {createSourceLeaseCoordinator}=require('../void-runner/ncz-npc-ownership.js');
 const transit=f.root.VoidGateTransit,token={};
 const owner=Object.freeze({account:'pilot',session:f.session,actor:f.id,generation:1,leg:0,quarter:q.from,identity:f.node,controller:f.root.VoidBabylon.district.gates});
 const successor=Object.freeze({...owner,leg:1,quarter:q.to,identity:{},controller:{}});
 let held=null,authorization=null,verifyHook=()=>{},verifications=0;
 const context={actor:f.id,identity:f.node,sourceController:owner.controller,sourceLease:token,lane:q.lane,from:q.from,to:q.to};
 const coordinator=createSourceLeaseCoordinator({
  getTransit:()=>f.root.VoidGateTransit,
  isCurrent:(o,c)=>o===owner&&c===q&&f.people.get(f.id)===f.p&&f.state.shown,
  isRetiredCurrent:(o,c,n)=>c.retiredPolicyCurrent(o,n),
  // Simulated ledger verification: these cases exercise the real mounted policy
  // and coordinator together, not the physical transit or ledger transaction.
  settlementCurrent:a=>{verifications++;verifyHook();return a.proof===authorization?.proof&&a.receipt===authorization?.receipt&&a.result===authorization?.result;}
 });
 transit.claimActorGate=()=>coordinator.actorHandoffContext(context)?token:null;
 transit.reserveActorSourceEvidence=(t,p)=>t===token&&!held?(held=p):null;
 transit.actorSourceReservationCurrent=(t,p)=>t===token&&held===p;
 assert.equal(coordinator.claim(owner,q),token);
 const frame={actor:f.id,identity:f.node,controller:owner.controller,quarter:q.from,session:f.session,user:'pilot'};
 assert.equal(coordinator.sourceLeaseFor(frame),token);
 const proof=Object.freeze({actor:f.id,sourceIdentity:f.node,sourceController:owner.controller,sourceLease:token,lane:q.lane,from:q.from,to:q.to,sourceScope:coordinator.actorHandoffContext(context)});
 assert.equal(coordinator.onActorSourceScanComplete(proof),true);
 assert.equal(coordinator.reservedEvidence(),proof);
 authorization=Object.freeze({proof,receipt:{},result:Object.freeze({status:'committed',retirement:{},owner:successor})});
 f.state.shown=false;f.people.delete(f.id);
 f.retired.set(f.id,{person:f.p,scope:Object.freeze({actor:f.id,identity:f.node,quarter:q.from,session:f.session,user:f.user,destinationOwner:successor})});
 return {f,coordinator,authorization,frame,context,verifications:()=>verifications,hook:fn=>verifyHook=fn};
}
test('real coordinator composes mounted retired policy without issuing another movement lease',()=>{
 const {f,coordinator:c,authorization:a,frame,context,verifications}=composedRetiredFixture();
 assert.equal(c.sourceLeaseFor(frame),null);assert.equal(c.actorEntryAllowed(context),false);assert.equal(c.actorScanAllowed(context),false);
 assert.equal(c.actorRetiredSettlementAllowed(a),true);assert.equal(verifications(),2);
 f.state.mission=true;assert.equal(c.actorRetiredSettlementAllowed(a),false);
 assert.equal(verifications(),2);
 f.state.mission=false;assert.equal(c.actorRetiredSettlementAllowed(a),true);
});
test('coordinator rechecks the actual mounted policy after ledger verification changes account or mission',()=>{
 for(const change of [f=>f.user.uid='other',f=>f.state.mission=true,f=>f.state.session={},f=>f.retired.delete(f.id)]){
  const {f,coordinator:c,authorization:a,frame,hook,verifications}=composedRetiredFixture();
  hook(()=>change(f));assert.equal(c.actorRetiredSettlementAllowed(a),false);assert.equal(verifications(),1);
  assert.equal(c.sourceLeaseFor(frame),null);
 }
});
