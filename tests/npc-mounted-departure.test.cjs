'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..','void-runner',f),'utf8');
function part(s,a,b){const i=s.indexOf(a),j=s.indexOf(b,i);assert.ok(i>=0&&j>i);return s.slice(i,j);}
const policySource=part(read('live-content.js'),' function scheduledTravelPlan(id){',' function saySocial(id,pool){');
const mountedSource=part(read('npc-made.js'),'  function gateDepartureCandidate(id){','  function step(p,dt,cam)');
function fixture({lateGeneration,earlyGeneration=null}={}){
 let grant=lateGeneration;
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
 const catalog={asset:c.model,clips:['idle','walk']};let assetSource='assets/models/crowd/npc-model.glb',assetHook=()=>{};
 const deps={sourceGeneration:earlyGeneration,readCompletedMountGeneration:lateGeneration===undefined?null:()=>typeof grant==='function'?grant():grant,modelOf:m=>{assetHook();return m===catalog.asset?catalog:null;},fileOf:m=>{assetHook();return assetSource;},people,retired,wl:()=>L,root,NPX:()=>X,retirementScopeCurrent:()=>state.session===session&&state.user===user,mountedSession:session,mountedUser:user,sourceSuppressed:()=>state.suppressed,convo:()=>state.conversation,chars:()=>({[id]:c}),present:()=>true,atHome:()=>false,where,self,scene,HERE};
 const candidate=new Function(...Object.keys(deps),mountedSource+'return gateDepartureCandidate;')(...Object.values(deps));
 return {id,state,env,authored,P,projected,p,node,people,root,X,social,socialPoses,retired,session,user,catalog,setGrant:v=>grant=v,setAssetSource:v=>assetSource=v,assetHook:f=>assetHook=f,policy:()=>root.VoidLiveContent.scheduledTravelPlan(id),candidate:()=>candidate(id),hook:f=>{observationHook=f;},reads:()=>gateReads};
}
test('fresh schedule eligibility and exact mounted physical departure are connected',()=>{
 const f=fixture();assert.equal(f.policy(),f.P);const q=f.candidate();assert.ok(q);assert.equal(q.identity,f.node);assert.equal(q.position.identity,f.node);assert.equal(q.lane,'north');assert.ok(Object.isFrozen(q));assert.ok(Object.isFrozen(q.position));assert.equal(f.reads(),2);
 assert.ok(read('npc-made.js').includes('get people(){return people;},pedestrianPositions,gateDepartureCandidate,retireSource'));assert.ok(read('live-content.js').includes('speakerSource,giverDistance,scheduledTravelPlan,socialTravelPolicy'));
});
test('fresh mission priority wins even while mounted cached projection still says schedule',()=>{
 for(const key of ['mission','waiting','escort','inside','beginner']){const f=fixture();f.state[key]=true;assert.equal(f.policy(),null,key);assert.equal(f.candidate(),null,key);}
});
test('compatible mounted scheduled actors can depart at every awareness tier, including the default',()=>{
 for(const tier of [undefined,1,2,3]){
  const f=fixture();if(tier===undefined||tier===1){delete f.P.tier;delete f.projected.tier;}else{f.P.tier=tier;f.projected.tier=tier;}
  if(tier===undefined)delete f.authored.tier;else f.authored.tier=tier;
  assert.equal(f.policy(),f.P);const q=f.candidate();assert.ok(q);assert.equal(q.identity,f.node);
  f.state.mission=true;assert.equal(f.policy(),null);assert.equal(f.candidate(),null);assert.equal(q.sourcePolicyCurrent(),false);
 }
});
test('missing mounted adapter, placement-only and missing authored schedule fail closed',()=>{
 for(const change of [f=>f.X.MOVABLE[f.id].made=false,f=>f.X.MOVABLE[f.id].cat=true,f=>f.X.MOVABLE[f.id].placementOnly=true,f=>delete f.authored.schedule,f=>delete f.env.npcPlans[f.id],f=>delete f.P.crossings]){const f=fixture();change(f);assert.equal(f.policy(),null);assert.equal(f.candidate(),null);}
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

function retiredFixture(options){
 const f=fixture(options),q=f.candidate();assert.ok(q);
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

test('source policy survives bounded movement but rejects changed identity or mission before a scan',()=>{
 const f=fixture(),q=f.candidate();assert.ok(q);assert.equal(q.sourcePolicyCurrent(),true);
 f.state.x=6;assert.equal(f.candidate(),null);assert.equal(q.sourcePolicyCurrent(),true);
 f.state.centre=true;f.state.x=8;assert.equal(q.sourcePolicyCurrent(),true);
 f.state.foreign=true;assert.equal(q.sourcePolicyCurrent(),false);f.state.foreign=false;
 f.state.mission=true;assert.equal(q.sourcePolicyCurrent(),false);
});
function ownedSourceFixture(){
 const f=fixture(),q=f.candidate(),{createOwnershipLedger,createMountedSourceOwnership}=require('../void-runner/ncz-npc-ownership.js');
 const ledger=createOwnershipLedger(),transit=f.root.VoidGateTransit,token={},ticket={},receipt={};
 const owner=ledger.register({account:'pilot',session:f.session,actor:f.id,generation:1,leg:0,quarter:q.from,identity:f.node,controller:f.root.VoidBabylon.district.gates});
 let scope=true,held=null,pending=false,closed=false,promoted=null,breakArrival=false,tracked=true,settlementBlocked=true,settlementDenied=false,settlementCalls=0,settlementHook=()=>{};
 const driver=createMountedSourceOwnership({ledger,getTransit:()=>transit,scopeCurrent:()=>scope&&f.user.uid==='pilot'&&f.state.session===f.session});
 const request={actor:f.id,identity:f.node,sourceController:owner.controller,sourceLease:token,lane:q.lane,from:q.from,to:q.to};
 transit.claimActorGate=()=>driver.actorHandoffContext(request)?token:null;
 transit.reserveActorSourceEvidence=(t,p)=>t===token&&!held?(held=p):null;
 transit.actorSourceReservationCurrent=(t,p)=>t===token&&held===p;
 transit.actorSourceSettlementPending=t=>t===token&&pending;
 transit.actorSourceClaimTracked=t=>t===token?tracked:false;
 transit.releaseActorGateClaim=t=>{if(t!==token)return false;held=null;return true;};
 transit.beginActorSourceSettlement=(t,p,rc,result)=>{
  settlementCalls++;settlementHook();
  if(settlementDenied||t!==token||p!==held||rc!==receipt||!driver.actorRetiredSettlementAllowed({proof:p,receipt:rc,result}))return false;
  pending=true;return true;
 };
 transit.settleActorSourceRecovery=(t,p,rc,result)=>{
  if(settlementBlocked||t!==token||p!==held||!driver.actorRetiredSettlementAllowed({proof:p,receipt:rc,result}))return false;
  pending=false;held=null;tracked=false;return true;
 };
 const proof=()=>Object.freeze({actor:f.id,sourceIdentity:f.node,sourceController:owner.controller,sourceLease:token,lane:q.lane,from:q.from,to:q.to,sourceScope:driver.actorHandoffContext(request)});
 const frame={actor:f.id,identity:f.node,controller:owner.controller,quarter:q.from,session:f.session,user:'pilot'};
 const identity={},arrival={identity,quarter:q.to,x:7,z:5};
 const mount={consumeArrivalReceipt:t=>t===receipt?arrival:null,observeArrival:()=>arrival,promoteOwner:o=>{promoted=o;return true;},observe:()=>closed||breakArrival?null:arrival,close:()=>{closed=true;return true;}};
 const retireScope=next=>({actor:f.id,identity:f.node,quarter:q.from,session:f.session,user:f.user,destinationOwner:next});
 const actors={people:f.people,retireSource(id,n,next){
  const s=retireScope(next);assert.equal(id,f.id);assert.equal(n,f.node);assert.equal(driver.canRetire(s),true);
  f.state.shown=false;assert.equal(driver.canRetire(s),true);f.people.delete(id);
  f.retired.set(id,{person:f.p,scope:Object.freeze(s)});return ticket;
 },restoreSource(t,o){
  assert.equal(t,ticket);assert.equal(closed,true);assert.equal(driver.canRestore({...retireScope(promoted),sourceOwner:o}),true);
  f.state.shown=true;f.people.set(f.id,f.p);f.retired.delete(f.id);return true;
 }};
 return {f,q,driver,ledger,owner,token,receipt,proof,frame,request,mount,identity,actors,retireScope,setScope:v=>scope=v,setPending:v=>pending=v,setTracked:v=>tracked=v,breakArrival:()=>breakArrival=true,
  settlementArgs:{receipt,mount,destinationIdentity:identity,sourceActors:actors},settlementCalls:()=>settlementCalls,setSettlementBlocked:v=>settlementBlocked=v,setSettlementDenied:v=>settlementDenied=v,setSettlementHook:v=>settlementHook=v,
  transfer:p=>ledger.transferAndRetire(owner,{proof:p,receipt,source:transit,mount,destinationIdentity:identity,sourceActors:actors})};
}
test('mounted ownership driver requires exact ledger ownership and keeps a complete dynamic gate policy',()=>{
 const x=ownedSourceFixture(),d=x.driver;
 for(const key of ['actorHandoffContext','actorEntryAllowed','actorScanAllowed','onActorSourceScanComplete','actorSettlementVerified','actorRetiredSettlementAllowed','canRetire','canRestore'])assert.equal(typeof d[key],'function');
 assert.equal(d.claim(Object.freeze({...x.owner}),x.q),null);
 x.setScope(false);assert.equal(d.claim(x.owner,x.q),null);x.setScope(true);
 x.f.state.mission=true;assert.equal(d.claim(x.owner,x.q),null);x.f.state.mission=false;
 assert.equal(d.claim(x.owner,x.q),x.token);assert.equal(d.sourceLeaseFor(x.frame),x.token);
 x.f.state.x=6;assert.equal(d.sourceLeaseFor(x.frame),x.token);
 x.f.state.mission=true;assert.equal(d.sourceLeaseFor(x.frame),null);
 x.f.state.mission=false;assert.equal(d.cancel(x.token),true);
});
test('mounted driver composes the real ledger and coordinator for exact retirement and evidence-only settlement',()=>{
 const x=ownedSourceFixture(),d=x.driver;assert.equal(d.claim(x.owner,x.q),x.token);
 const p=x.proof();assert.equal(d.onActorSourceScanComplete(p),true);
 assert.equal(d.canRetire(x.retireScope(Object.freeze({...x.owner,leg:1,quarter:x.q.to,identity:x.identity,controller:x.mount}))),false);
 const result=x.transfer(p);assert.equal(result?.status,'committed');
 const a={proof:p,receipt:x.receipt,result};
 assert.equal(d.sourceLeaseFor(x.frame),null);assert.equal(d.actorSettlementVerified(a),true);
 assert.equal(d.actorRetiredSettlementAllowed(a),true);
 assert.equal(d.actorSettlementVerified({...a,receipt:{}}),false);
 assert.equal(d.actorRetiredSettlementAllowed({...a,result:{...result}}),false);
 x.f.state.mission=true;assert.equal(d.actorRetiredSettlementAllowed(a),false);x.f.state.mission=false;
 x.setScope(false);assert.equal(d.actorSettlementVerified(a),false);x.setScope(true);
 x.setPending(true);assert.equal(d.cancel(x.token),false);assert.equal(d.actorRetiredSettlementAllowed(a),true);
 x.setPending(false);assert.equal(d.cancel(x.token),true);assert.equal(d.actorSettlementVerified(a),false);
});
test('failed physical transfer restores the exact original ledger owner only after destination close',()=>{
 const x=ownedSourceFixture(),d=x.driver;assert.equal(d.claim(x.owner,x.q),x.token);
 const p=x.proof();assert.equal(d.onActorSourceScanComplete(p),true);x.breakArrival();
 assert.equal(x.transfer(p),null);assert.equal(x.ledger.read('pilot',x.f.id),x.owner);assert.equal(x.f.people.get(x.f.id),x.f.p);assert.equal(x.f.state.shown,true);
 assert.equal(d.canRestore({...x.retireScope({}),sourceOwner:x.owner}),false);
 assert.equal(d.cancel(x.token),true);
});
test('actual mounted start constructs the owned driver only with an explicitly supplied ledger',()=>{
 const s=read('npc-made.js'),a=s.indexOf('  const ownedDriver=sourceOwnership===null'),b=s.indexOf('  const self={tick,claimGateDeparture',a);
 assert.ok(a>=0&&b>a);
 const body=s.slice(a,b)+'return {ownedDriver,claimGateDeparture};';
 const f=fixture(),q=f.candidate(),owner={account:'pilot',session:f.session,quarter:q.from,identity:q.identity,controller:f.root.VoidBabylon.district.gates};
 const token={},driver={claim:(o,c)=>o===owner&&c===q?token:null},ledger={read:()=>owner};
 let created=0,policy=driver;
 f.root.VoidNpcOwnership={createMountedSourceOwnership:opts=>{created++;assert.equal(opts.ledger,ledger);return driver;}};
 const build=new Function('sourceOwnership','sourceLedger','where','root','gateSourcePolicy','gateDepartureCandidate','mountedAccount','mountedSession',body);
 const absent=build(null,null,{scene:'street',quarter:q.from},f.root,()=>policy,()=>q,'pilot',f.session);
 assert.equal(absent.ownedDriver,null);assert.equal(absent.claimGateDeparture(f.id),null);assert.equal(created,0);
 const mounted=build(null,ledger,{scene:'street',quarter:q.from},f.root,()=>policy,()=>q,'pilot',f.session);
 assert.equal(created,1);assert.equal(mounted.ownedDriver,driver);assert.equal(mounted.claimGateDeparture(f.id),token);
 policy=null;assert.equal(mounted.claimGateDeparture(f.id),null);policy=driver;owner.session={};assert.equal(mounted.claimGateDeparture(f.id),null);
});

function admissionFixture(options){
 const f=fixture(options),{createOwnershipLedger}=require('../void-runner/ncz-npc-ownership.js'),ledger=createOwnershipLedger();
 const s=read('npc-made.js'),a=s.indexOf('  const ownedDriver=sourceOwnership===null'),b=s.indexOf('  const self={tick,claimGateDeparture',a);
 assert.ok(a>=0&&b>a);
 const driver={claim:()=>{throw Error('registration must not claim');},releaseDisposedInitial:o=>ledger.releaseDisposedInitial(o)};
 f.root.VoidNpcOwnership={createMountedSourceOwnership:()=>driver};
 let active=true;
 const build=new Function('sourceOwnership','sourceLedger','where','root','gateSourcePolicy','gateDepartureCandidate','mountedAccount','mountedSession','cleanupPublishedVisibleArrivals',s.slice(a,b)+'return {registerGateSource,cleanupGateSources:typeof cleanupGateSources===\"function\"?cleanupGateSources:null};');
 const mounted=build(null,ledger,{scene:'street',quarter:'avenue'},f.root,()=>active?driver:null,()=>f.candidate(),'pilot',f.session,()=>0);
 return {f,ledger,register:g=>mounted.registerGateSource(f.id,g),cleanup:()=>mounted.cleanupGateSources(),disable:()=>{active=false;}};
}
test('explicit mounted source admission registers only the exact initial owner, and is idempotent',()=>{
 const x=admissionFixture();
 assert.equal(x.ledger.read('pilot',x.f.id),null);
 for(const invalid of [0,-1,1.5,'1',Infinity])assert.equal(x.register(invalid),null);
 const r=x.register(4);assert.ok(r);assert.equal(r.identity,x.f.node);assert.equal(r.session,x.f.session);
 assert.equal(r.controller,x.f.root.VoidBabylon.district.gates);assert.equal(r.generation,4);assert.equal(r.leg,0);
 assert.equal(x.register(4),r);assert.equal(x.register(5),null);assert.equal(x.ledger.read('pilot',x.f.id),r);
});
test('initial admission never overwrites an existing destination or replacement owner',()=>{
 const x=admissionFixture(),r=x.ledger.register({account:'pilot',actor:x.f.id,session:x.f.session,generation:4,leg:1,quarter:'port',identity:{},controller:{}});
 assert.ok(r);assert.equal(x.register(4),null);assert.equal(x.ledger.read('pilot',x.f.id),r);
});
test('initial admission rejects preemption, invalidated mount and foreign physical identity without writing a row',()=>{
 for(const change of [x=>x.f.state.mission=true,x=>x.f.state.foreign=true,x=>x.f.state.session={},x=>x.disable(),x=>x.f.hook(()=>x.disable())]){
  const x=admissionFixture();change(x);assert.equal(x.register(4),null);assert.equal(x.ledger.read('pilot',x.f.id),null);
 }
});

test('mounted cleanup releases only an admitted initial owner after confirmed physical disposal, even after scope loss',()=>{
 const x=admissionFixture(),r=x.register(4);assert.ok(r);
 assert.equal(x.cleanup(),0);assert.equal(x.ledger.read('pilot',x.f.id),r);
 x.disable();x.f.state.disposed=true;
 assert.equal(x.cleanup(),1);assert.equal(x.ledger.read('pilot',x.f.id),null);assert.equal(x.cleanup(),0);
});
test('mounted cleanup does not invalidate a successor or release an initial owner with outstanding destination resources',()=>{
 const x=admissionFixture(),r=x.register(4);
 const release=x.ledger.reserveDestination({account:r.account,actor:r.actor,session:r.session,generation:r.generation,leg:0,from:r.quarter,to:'port',sourceIdentity:r.identity,sourceController:r.controller,sourceLease:{}});
 assert.ok(release);x.f.state.disposed=true;assert.equal(x.cleanup(),0);assert.equal(x.ledger.read(r.account,r.actor),r);
 assert.equal(release(),true);assert.equal(x.cleanup(),1);
 const y=admissionFixture(),old=y.register(4);assert.equal(y.ledger.invalidate(old),true);
 const next=y.ledger.register({...old,leg:1,quarter:'port',identity:{},controller:{}});
 y.f.state.disposed=true;assert.equal(y.cleanup(),0);assert.equal(y.ledger.read(old.account,old.actor),next);
});
test('mounted driver retains an initial owner while a claim is active and releases it only after explicit cancellation',()=>{
 const x=ownedSourceFixture();assert.equal(x.driver.claim(x.owner,x.q),x.token);
 x.f.state.disposed=true;assert.equal(x.driver.releaseDisposedInitial(x.owner),false);assert.equal(x.ledger.read('pilot',x.f.id),x.owner);
 assert.equal(x.driver.cancel(x.token),true);assert.equal(x.driver.releaseDisposedInitial(x.owner),true);
 assert.equal(x.ledger.read('pilot',x.f.id),null);
});
test('actual mounted leave triggers cleanup after disposing the exact physical node',()=>{
 const x=admissionFixture(),r=x.register(4),s=read('npc-made.js');
 x.f.node.dispose=()=>{x.f.state.disposed=true;};x.f.p.props=[];
 const items=new Map(),leave=new Function('people','suspendReturn','wl','items','cleanupGateSources',part(s,'  function destroyMountedActor(p){','  function arrive(id,c,P)')+'return leave;')(x.f.people,()=>{},()=>({interactions:[]}),items,x.cleanup);
 leave(x.f.id);assert.equal(x.f.state.disposed,true);assert.equal(x.f.people.has(x.f.id),false);assert.equal(x.ledger.read(r.account,r.actor),null);
});
test('disposed initial release fails closed on lookalike, noninitial, or reentrant ledger mutation',()=>{
 const {createOwnershipLedger}=require('../void-runner/ncz-npc-ownership.js'),ledger=createOwnershipLedger();
 let row,checked=false;
 const data={account:'pilot',actor:'walker',session:{},generation:1,leg:0,quarter:'avenue',controller:{},identity:{isDisposed(){checked=true;assert.equal(ledger.invalidate(row),false);assert.equal(ledger.register(data),null);return true;}}};
 row=ledger.register(data);assert.equal(ledger.releaseDisposedInitial({...row}),false);assert.equal(checked,false);
 assert.equal(ledger.releaseDisposedInitial(row),true);assert.equal(checked,true);
 const next=ledger.register({...data,leg:1,identity:{isDisposed:()=>true}});
 assert.equal(ledger.releaseDisposedInitial(next),false);assert.equal(ledger.read('pilot','walker'),next);
});

test('mounted driver reconciles a revoked pre-scan claim without releasing ownership or another controller token',()=>{
 const x=ownedSourceFixture(),d=x.driver;assert.equal(d.claim(x.owner,x.q),x.token);
 assert.equal(d.reconcileAbandonedClaim(),false);
 x.setTracked(null);assert.equal(d.reconcileAbandonedClaim(),false);
 x.setTracked(false);assert.equal(d.reconcileAbandonedClaim(),true);
 assert.equal(d.sourceLeaseFor(x.frame),null);assert.equal(x.ledger.read('pilot',x.f.id),x.owner);
 x.setTracked(true);assert.equal(d.claim(x.owner,x.q),x.token);
});
test('mounted reconciliation retains reserved evidence even when transit loses its record',()=>{
 const x=ownedSourceFixture(),d=x.driver;assert.equal(d.claim(x.owner,x.q),x.token);
 const p=x.proof();assert.equal(d.onActorSourceScanComplete(p),true);
 x.setTracked(false);assert.equal(d.reconcileAbandonedClaim(),false);
 assert.equal(d.reservedEvidence(),p);assert.equal(d.claim(x.owner,x.q),null);
});

test('mounted driver retains exact pending settlement, polls once per call and releases only verified completion',()=>{
 const x=ownedSourceFixture(),d=x.driver;
 assert.equal(d.beginSettlement(x.f.id,x.settlementArgs),null);
 assert.equal(d.claim(x.owner,x.q),x.token);
 assert.equal(d.beginSettlement(x.f.id,x.settlementArgs),null);
 const p=x.proof();assert.equal(d.onActorSourceScanComplete(p),true);
 assert.equal(d.beginSettlement('other',x.settlementArgs),null);
 const h=d.beginSettlement(x.f.id,x.settlementArgs);assert.ok(h);assert.equal(h.status,'pending');
 assert.equal(d.settlement(),h);assert.equal(x.ledger.read('pilot',x.f.id),h.result.owner);
 assert.equal(d.beginSettlement(x.f.id,x.settlementArgs),null);
 assert.equal(d.cancel(x.token),false);assert.equal(d.finishSettlement(h),false);
 assert.equal(d.stepSettlement({}),null);assert.equal(d.stepSettlement(), 'pending');
 assert.equal(x.settlementCalls(),2);
 x.setSettlementBlocked(false);assert.equal(d.stepSettlement(h),'settled');
 assert.equal(d.stepSettlement(),'settled');assert.equal(x.settlementCalls(),3);
 assert.equal(d.cancel(x.token),false);assert.equal(d.finishSettlement({...h}),false);
 assert.equal(d.finishSettlement(h),true);assert.equal(d.settlement(),null);
 assert.equal(d.finishSettlement(h),false);assert.equal(x.ledger.read('pilot',x.f.id),h.result.owner);
});
test('pending mounted settlement pauses on lost scope and blocks reentrant cancellation',()=>{
 const x=ownedSourceFixture(),d=x.driver;d.claim(x.owner,x.q);
 assert.equal(d.onActorSourceScanComplete(x.proof()),true);
 x.setSettlementHook(()=>{assert.equal(d.cancel(x.token),false);assert.equal(d.beginSettlement(x.f.id,x.settlementArgs),null);assert.equal(d.stepSettlement(),null);});
 const h=d.beginSettlement(x.f.id,x.settlementArgs);assert.ok(h);assert.equal(h.status,'pending');
 x.setScope(false);assert.equal(d.stepSettlement(h),'pending');assert.equal(x.settlementCalls(),1);
 assert.equal(d.finishSettlement(h),false);assert.equal(d.cancel(x.token),false);
 x.setScope(true);x.setSettlementBlocked(false);assert.equal(d.stepSettlement(h),'settled');
 x.setScope(false);assert.equal(d.finishSettlement(h),false);assert.equal(d.settlement(),h);
 x.setScope(true);assert.equal(d.finishSettlement(h),true);
});
test('mounted settlement requiring recovery cannot be cancelled or advanced',()=>{
 const x=ownedSourceFixture(),d=x.driver;d.claim(x.owner,x.q);
 assert.equal(d.onActorSourceScanComplete(x.proof()),true);x.setSettlementDenied(true);
 const h=d.beginSettlement(x.f.id,x.settlementArgs);assert.ok(h);assert.equal(h.status,'recovery-required');
 assert.equal(d.stepSettlement(h),'recovery-required');assert.equal(d.finishSettlement(h),false);
 assert.equal(d.cancel(x.token),false);assert.equal(d.settlement(),h);
 assert.equal(d.claim(x.owner,x.q),null);assert.equal(x.ledger.read('pilot',x.f.id),h.result.owner);
});
test('mounted failed physical handoff retains original owner and does not invent a settlement handle',()=>{
 const x=ownedSourceFixture(),d=x.driver;d.claim(x.owner,x.q);
 assert.equal(d.onActorSourceScanComplete(x.proof()),true);x.breakArrival();
 assert.equal(d.beginSettlement(x.f.id,x.settlementArgs),null);assert.equal(d.settlement(),null);
 assert.equal(x.ledger.read('pilot',x.f.id),x.owner);assert.equal(x.f.people.get(x.f.id),x.f.p);
 assert.equal(d.cancel(x.token),true);
});
test('mounted scheduler binds the trusted settlement to its own actual actor adapter',()=>{
 const s=read('npc-made.js'),a=s.indexOf('  function beginGateSettlement('),b=s.indexOf('  const self={tick,claimGateDeparture',a);
 assert.ok(a>=0&&b>a);
 const self={people:new Map()},handle={},mount={},receipt={},identity={},foreign={};
 let calls=0,policy;
 const driver={beginSettlement(id,args){calls++;assert.equal(id,'walker');assert.equal(args.sourceActors,self);assert.equal(args.mount,mount);assert.equal(args.receipt,receipt);assert.equal(args.destinationIdentity,identity);return handle;},finishSettlement:h=>h===handle};
 policy=driver;
 const api=new Function('ownedDriver','gateSourcePolicy','self',s.slice(a,b)+'return {beginGateSettlement,finishGateSettlement};')(driver,()=>policy,self);
 assert.equal(api.beginGateSettlement('walker',{mount,receipt,destinationIdentity:identity,sourceActors:foreign}),handle);
 assert.equal(api.finishGateSettlement(handle),true);policy=null;
 assert.equal(api.beginGateSettlement('walker',{mount,receipt,destinationIdentity:identity}),null);
 assert.equal(api.finishGateSettlement(handle),false);assert.equal(calls,1);
 assert.ok(s.includes('ownedDriver?.stepSettlement?.();discardVisibleArrivals(true);sync();'));
});

function automaticAdmissionFixture(generation,lateGeneration){
 let grant=lateGeneration,beforeCandidate=()=>{},admission=true,cancels=0;
 const f=fixture(lateGeneration===undefined?{earlyGeneration:generation}:{earlyGeneration:generation,lateGeneration:()=>grant}),{createOwnershipLedger}=require('../void-runner/ncz-npc-ownership.js'),ledger=createOwnershipLedger();
 const s=read('npc-made.js'),a=s.indexOf('  const ownedDriver=sourceOwnership===null'),b=s.indexOf('  const self={tick,claimGateDeparture',a);
 assert.ok(a>=0&&b>a);
 const token={},publishedVisibleArrivals=new Map();let busy=false,active=true,calls=0,hook=()=>{},expectedGeneration=Number.isSafeInteger(generation)&&generation>0?generation:lateGeneration,expectedLeg=0;
 const driver={canAcquire:()=>active&&!busy,cancel(t){assert.equal(t,token);cancels++;busy=false;return true;},claim(owner,candidate){
  calls++;assert.equal(ledger.read('pilot',f.id),owner);assert.equal(owner.generation,expectedGeneration);assert.equal(owner.leg,expectedLeg);assert.equal(owner.identity,candidate.identity);
  hook(candidate);busy=true;return token;
 }};
 f.root.VoidNpcOwnership={createMountedSourceOwnership:()=>driver};
 const body=s.slice(a,b)+'return {tryAcquireGateDeparture:typeof tryAcquireGateDeparture==="function"?tryAcquireGateDeparture:null};';
 const api=new Function('sourceOwnership','sourceLedger','sourceGeneration','readCompletedMountGeneration','where','root','gateSourcePolicy','gateDepartureCandidate','mountedAccount','mountedSession','people','publishedVisibleArrivals',body)(null,ledger,generation,lateGeneration===undefined?null:()=>grant,{scene:'street',quarter:'avenue'},f.root,()=>active?driver:null,()=>{beforeCandidate();return f.candidate();},'pilot',f.session,f.people,publishedVisibleArrivals);
 function installRebound(g=3,leg=2){
  const owner=ledger.register({account:'pilot',actor:f.id,session:f.session,generation:g,leg,quarter:'avenue',identity:f.node,controller:f.root.VoidBabylon.district.gates});
  assert.ok(owner);expectedGeneration=g;expectedLeg=leg;
  publishedVisibleArrivals.set(f.id,{person:f.p,rebound:owner});return owner;
 }
 return {f,ledger,token,publishedVisibleArrivals,installRebound,poll:()=>api.tryAcquireGateDeparture?.(()=>admission),noAdmission:()=>api.tryAcquireGateDeparture?.(),setAdmission:v=>admission=v,cancels:()=>cancels,calls:()=>calls,disable:()=>active=false,setHook:v=>hook=v,setGrant:v=>grant=v,beforeCandidate:v=>beforeCandidate=v};
}
test('automatic gate admission remains inactive without explicit positive generation',()=>{
 for(const g of [null,undefined,0,-1,1.2,'1',Infinity]){const x=automaticAdmissionFixture(g);assert.equal(x.poll(),null);assert.equal(x.calls(),0);assert.equal(x.ledger.read('pilot',x.f.id),null);}
});
test('opted-in scheduler acquires one exact initial departure and does not reacquire while busy',()=>{
 const x=automaticAdmissionFixture(7);assert.equal(x.poll(),x.token);assert.equal(x.calls(),1);
 assert.equal(x.ledger.read('pilot',x.f.id).generation,7);assert.equal(x.poll(),null);assert.equal(x.calls(),1);
 assert.ok(read('npc-made.js').includes('sync();cleanupGateSources();const pump=stagedGateDestination;if(stagedGateMayAcquire(pump))tryAcquireGateDeparture(()=>stagedGateMayAcquire(pump));'));
});
test('automatic acquisition respects fresh mission priority, foreign ownership, lost scope and reentry',()=>{
 for(const change of [x=>x.f.state.mission=true,x=>x.f.state.foreign=true,x=>x.disable()]){
  const x=automaticAdmissionFixture(7);change(x);assert.equal(x.poll(),null);assert.equal(x.calls(),0);assert.equal(x.ledger.read('pilot',x.f.id),null);
 }
 const x=automaticAdmissionFixture(7);x.setHook(()=>assert.equal(x.poll(),null));assert.equal(x.poll(),x.token);assert.equal(x.calls(),1);
});
test('automatic acquisition of an exact published rebound retains its original generation and nonzero leg',()=>{
 const x=automaticAdmissionFixture(7),owner=x.installRebound(3,2);
 assert.equal(x.poll(),x.token);assert.equal(x.calls(),1);
 assert.equal(x.ledger.read('pilot',x.f.id),owner);assert.equal(x.poll(),null);
});
test('automatic rebound acquisition refuses missing or replaced publication records and inactive mounts',()=>{
 for(const change of [x=>x.publishedVisibleArrivals.set(x.f.id,{person:{...x.f.p},rebound:x.ledger.read('pilot',x.f.id)}),
  x=>{const row=x.ledger.read('pilot',x.f.id);assert.equal(x.ledger.invalidate(row),true);assert.ok(x.ledger.register({...row,generation:9}));},
  x=>{const row=x.ledger.read('pilot',x.f.id);assert.equal(x.ledger.invalidate(row),true);},
  x=>{x.f.state.mission=true;}]){
  const x=automaticAdmissionFixture(7);x.installRebound();change(x);
  const before=x.ledger.read('pilot',x.f.id);assert.equal(x.poll(),null);assert.equal(x.calls(),0);assert.equal(x.ledger.read('pilot',x.f.id),before);
 }
 const inactive=automaticAdmissionFixture(null),owner=inactive.installRebound();
 assert.equal(inactive.poll(),null);assert.equal(inactive.calls(),0);assert.equal(inactive.ledger.read('pilot',inactive.f.id),owner);
});
test('automatic claim cannot substitute a successor row during a fresh physical observation',()=>{
 const x=automaticAdmissionFixture(7),owner=x.installRebound();let successor=null;
 x.f.hook(()=>{if(!successor){assert.equal(x.ledger.invalidate(owner),true);successor=x.ledger.register({...owner,generation:9});assert.ok(successor);}});
 assert.equal(x.poll(),null);assert.ok(successor);assert.equal(x.calls(),0);assert.equal(x.ledger.read('pilot',x.f.id),successor);
});

test('automatic late grant admits an exact initial departure without an early generation',()=>{
 const x=automaticAdmissionFixture(null,7);assert.equal(x.poll(),x.token);assert.equal(x.calls(),1);
 assert.equal(x.ledger.read('pilot',x.f.id).generation,7);assert.equal(x.poll(),null);
});
test('automatic late grant rejects denied or malformed generation without registering a row',()=>{
 for(const g of [null,0,-1,1.2,'7',Infinity]){const x=automaticAdmissionFixture(null,g);assert.equal(x.poll(),null);assert.equal(x.calls(),0);assert.equal(x.ledger.read('pilot',x.f.id),null);}
});
test('automatic late grant preserves exact rebound itinerary generation and leg',()=>{
 const x=automaticAdmissionFixture(null,7),owner=x.installRebound(3,2);
 assert.equal(x.poll(),x.token);assert.equal(x.calls(),1);assert.equal(x.ledger.read('pilot',x.f.id),owner);
});
test('automatic late grant cannot substitute a replacement mount during initial or rebound candidate construction',()=>{
 for(const rebound of [false,true]){const x=automaticAdmissionFixture(null,7),owner=rebound?x.installRebound(3,2):null;
  x.beforeCandidate(()=>x.setGrant(8));assert.equal(x.poll(),null);assert.equal(x.calls(),0);assert.equal(x.ledger.read('pilot',x.f.id),owner);
 }
});
test('automatic late grant revoked during fresh observation denies claim and preserves the rebound row',()=>{
 const x=automaticAdmissionFixture(null,7),owner=x.installRebound(3,2);x.f.hook(()=>x.setGrant(null));
 assert.equal(x.poll(),null);assert.equal(x.calls(),0);assert.equal(x.ledger.read('pilot',x.f.id),owner);
});

test('mounted driver admits automatic acquisition only while idle in the original scope',()=>{
 const x=ownedSourceFixture(),d=x.driver;
 assert.equal(typeof d.canAcquire,'function');assert.equal(d.canAcquire(),true);x.setScope(false);assert.equal(d.canAcquire(),false);x.setScope(true);
 assert.equal(d.claim(x.owner,x.q),x.token);assert.equal(d.canAcquire(),false);
 assert.equal(d.cancel(x.token),true);assert.equal(d.canAcquire(),true);
 const y=ownedSourceFixture();y.driver.claim(y.owner,y.q);y.driver.onActorSourceScanComplete(y.proof());
 assert.ok(y.driver.beginSettlement(y.f.id,y.settlementArgs));assert.equal(y.driver.canAcquire(),false);
});


test('mounted departure selects only its original authored model and catalog idle',()=>{
 const f=fixture(),q=f.candidate(),d=q.destinationPreparation();
 assert.ok(Object.isFrozen(d));assert.equal(d.actor,f.id);assert.equal(d.model,f.p.c.model);
 assert.equal(d.src,'assets/models/crowd/npc-model.glb');assert.equal(d.clip,'idle');
 f.state.centre=true;f.state.x=8;assert.equal(q.destinationPreparation().model,d.model);
});
test('mounted destination descriptor rejects changed model, absent idle, missing asset and mission priority',()=>{
 for(const change of [f=>f.p.c.model='replacement',f=>f.catalog.clips=['walk'],f=>f.catalog.asset='foreign',f=>f.setAssetSource(''),f=>f.state.mission=true,f=>f.state.user={},f=>f.state.foreign=true]){
  const f=fixture(),q=f.candidate();change(f);assert.equal(q.destinationPreparation(),null);
 }
});
test('mounted destination descriptor revalidates route and source through catalog reads',()=>{
 for(const change of [f=>f.state.mission=true,f=>f.p.c.model='replacement',f=>f.P.crossings.avenue.via='other']){
  const f=fixture(),q=f.candidate();f.assetHook(()=>change(f));assert.equal(q.destinationPreparation(),null);
 }
 const f=fixture(),q=f.candidate();let calls=0;f.assetHook(()=>{if(++calls===3)f.setAssetSource('changed.glb');});assert.equal(q.destinationPreparation(),null);
});


// Compose the actual mounted scheduler, ownership driver and destination mount.
// Geometry and scene resources are simulated; no gameplay bootstrap is enabled.
function reservedPreparedMountFixture(onLoad=()=>{}){
 const x=ownedSourceFixture(),d=x.driver,{createDestinationMount}=require('../void-runner/ncz-npc-destination.js');
 const Q={valid:q=>['avenue','port'].includes(q),lane:k=>k==='north'?{kind:'foot',gate:'north',mid:[6,5],doors:{hi:{id:'exit',x:7,z:5}}}:null,
  gate:()=>({id:'north',axis:'x',ends:{lo:{quarter:'avenue'},hi:{quarter:'port'}}}),
  endOf:(g,q)=>Object.keys(g.ends).find(k=>g.ends[k].quarter===q),beyond:(g,q)=>g.ends[q==='avenue'?'hi':'lo'],
  solids:()=>[{id:'exit',position:[7,0,5],size:[1,2,3],open:false}]};
 const scene={},parent={getScene:()=>scene};let enabled=false,disposed=false,loads=0,people,activated=0;
 const node={position:{x:6,z:5},getScene:()=>scene,isDisposed:()=>disposed,isEnabled:()=>enabled};
 const resources={scene,parent,dispose(){enabled=false;disposed=true;return true;},
  async stageAsset(src,id){loads++;assert.equal(src,'assets/models/crowd/npc-model.glb');assert.equal(id,'crowd:npc-model');await onLoad(x);return true;},
  materializeActor(actor,model){assert.equal(actor,x.f.id);assert.equal(model,x.f.p.c.model);return node;},
  positionActor:n=>n===node,styleActor:async n=>n===node,stagePose:(n,clip)=>n===node&&clip==='idle',
  preparedActor:n=>n===node?{actor:x.f.id,node,position:{x:6,z:5,quarter:'port'}}:null,
  activateActor(n){assert.equal(n,node);assert.equal(people.size,0);activated++;enabled=true;return node;}};
 const mount=createDestinationMount({Q,makeScene:()=>resources,isCurrent:d.destinationScopeCurrent,
  resolvePreparation:d.resolveDestinationPreparation,reserveDestination:x.ledger.reserveDestination,
  buildGate:o=>{people=o.actorPeople();return {quarter:o.quarter,dispose(){return true;},tick(){},actorPosition(id){
   return people.has(id)?{x:6,z:5,quarter:o.quarter,identity:node}:null;}};}});
 return {...x,mount,node,loads:()=>loads,activated:()=>activated,disposed:()=>disposed,people:()=>people};
}
test('reserved destination scope is derived from exact scanned owner and cannot be forged',()=>{
 const x=reservedPreparedMountFixture(),d=x.driver;
 assert.equal(d.reservedDestinationScope(),null);
 assert.equal(d.claim(x.owner,x.q),x.token);assert.equal(d.reservedDestinationScope(),null);
 const p=x.proof();assert.equal(d.onActorSourceScanComplete(p),true);
 const s=d.reservedDestinationScope();assert.ok(Object.isFrozen(s));assert.equal(s.sourceLease,x.token);
 assert.equal(s.sourceScene,x.f.node.getScene());assert.equal(s.sourceIdentity,x.f.node);assert.equal(s.session,x.f.session);
 assert.equal(s.actor,x.f.id);assert.equal(s.from,x.q.from);assert.equal(s.to,x.q.to);assert.equal(s.link,x.q.via);
 assert.equal(d.destinationScopeCurrent(s),true);
 for(const key of ['account','session','actor','generation','leg','link','lane','from','to','sourceScene','sourceIdentity','sourceController','sourceLease']){
  assert.equal(d.destinationScopeCurrent({...s,[key]:{}}),false,key);
 }
 assert.equal(d.cancel(x.token),true);assert.equal(d.destinationScopeCurrent(s),false);assert.equal(d.reservedDestinationScope(),null);
});
test('actual reserved source resolver drives exact destination preparation without changing source ownership',async()=>{
 const x=reservedPreparedMountFixture(),d=x.driver;
 assert.equal(d.claim(x.owner,x.q),x.token);assert.equal(d.onActorSourceScanComplete(x.proof()),true);
 const s=d.reservedDestinationScope(),m=x.mount.open(s);assert.ok(m);assert.equal(x.mount.open(s),null);
 assert.equal(await m.prepareAndAttach(),true);assert.equal(x.loads(),1);assert.equal(x.activated(),1);
 assert.equal(m.observe().identity,x.node);assert.equal(x.ledger.read('pilot',x.f.id),x.owner);
 assert.equal(x.f.node.isEnabled(),true);assert.equal(m.authorizeExit({}),false);
 assert.equal(m.close(),true);assert.equal(x.disposed(),true);assert.equal(d.cancel(x.token),true);
});
test('reserved source asset change or preemption during import prevents late destination activation',async()=>{
 for(const change of [x=>x.f.setAssetSource('changed.glb'),x=>x.f.state.mission=true,x=>x.setScope(false),x=>x.driver.cancel(x.token)]){
  const x=reservedPreparedMountFixture(change),d=x.driver;
  assert.equal(d.claim(x.owner,x.q),x.token);assert.equal(d.onActorSourceScanComplete(x.proof()),true);
  const s=d.reservedDestinationScope(),m=x.mount.open(s);assert.ok(m);
  assert.equal(await m.prepareAndAttach(),false);assert.equal(x.loads(),1);assert.equal(x.activated(),0);
  assert.equal(x.disposed(),true);assert.equal(x.people().size,0);assert.equal(x.f.node.isEnabled(),true);
  assert.equal(x.ledger.read('pilot',x.f.id),x.owner);assert.equal(d.destinationScopeCurrent(s),false);
 }
});

/* A session owner must be able to revisit the actual disposed scheduler cleanup
 * without ticking an old district or dropping a scanner reservation. */
function disposedSourceCleanupFixture(){
 const x=ownedSourceFixture(),s=read('npc-made.js');
 const body=part(s,'  function cleanupGateSources(){','  // Explicit initial ownership admission');
 const discard=part(s,'  function discardVisibleArrivals(rejectedOnly=false){','  // Published actors participate');
 let disposed=false;
 const cleanup=new Function('ownedDriver','initialGateSources','sourceLedger','mountedAccount','isDisposed','cleanupPublishedVisibleArrivals',
  'let disposed=false;const stagedVisibleArrivals=new Map();'+discard+body+'return ()=>{disposed=isDisposed();return reconcileDisposedGateSources();};')
  (x.driver,new Map([[x.f.id,x.owner]]),x.ledger,'pilot',()=>disposed,()=>0);
 return {...x,cleanup,disposeScope:()=>{disposed=true;x.setScope(false);x.f.state.disposed=true;}};
}
test('disposed scheduler reaps a revoked pre-scan claim only after exact absence is confirmed',()=>{
 const x=disposedSourceCleanupFixture();assert.equal(x.driver.claim(x.owner,x.q),x.token);
 x.setTracked(false);assert.equal(x.cleanup(),0);assert.equal(x.ledger.read('pilot',x.f.id),x.owner);
 x.setTracked(true);x.disposeScope();assert.equal(x.cleanup(),0);
 x.setTracked(null);assert.equal(x.cleanup(),0);assert.equal(x.ledger.read('pilot',x.f.id),x.owner);
 x.setTracked(false);assert.equal(x.cleanup(),1);assert.equal(x.ledger.read('pilot',x.f.id),null);
 assert.equal(x.cleanup(),0);
});
test('disposed scheduler retains reserved evidence even if the original claim becomes untracked',()=>{
 const x=disposedSourceCleanupFixture();assert.equal(x.driver.claim(x.owner,x.q),x.token);
 assert.equal(x.driver.onActorSourceScanComplete(x.proof()),true);
 x.disposeScope();x.setTracked(false);assert.equal(x.cleanup(),0);
 assert.equal(x.ledger.read('pilot',x.f.id),x.owner);
});
test('disposed scheduler never releases a replacement owner and exposes cleanup for session retries',()=>{
 const x=disposedSourceCleanupFixture();assert.equal(x.ledger.invalidate(x.owner),true);
 const successor=x.ledger.register({...x.owner,leg:1,quarter:'port',identity:{},controller:{}});
 assert.ok(successor);x.disposeScope();assert.equal(x.cleanup(),0);
 assert.equal(x.ledger.read('pilot',x.f.id),successor);
 const s=read('npc-made.js');
 const api=part(s,'  const self={tick,claimGateDeparture','  const liveFn=');
 for(const member of ['registerGateSource','cleanupGateSources','reconcileDisposedGateSources','beginGateSettlement','finishGateSettlement']){
  assert.ok(new RegExp('(?:^|,)\\s*'+member+'\\s*(?:,|:|})').test(api),member+' exposed by mounted scheduler');
 }
 assert.ok(api.includes('isGateSourceDisposed:()=>disposed'));
 assert.ok(api.includes('disposedGateSourcesPending:()=>'));
 assert.ok(s.includes('for(const id of [...people.keys()])leave(id);reconcileDisposedGateSources();'));
});

/* Compose the old scheduler's recovery with a separate street scheduler's
 * admission boundary. Neither fixture may fabricate or clear a ledger row. */
function replacementStreetGuard(x,{account='pilot',session=x.f.session,scopeCurrent=()=>true}={}){
 const body=part(read('npc-made.js'),'  function gateSpawnBlocked(id){','  function arrive(id,c,P)');
 return new Function('sourceLedger','where','retirementScopeCurrent','mountedAccount','mountedUser','mountedSession',body+'return gateSpawnBlocked;')
 (x.ledger,{scene:'street',quarter:x.q.to},scopeCurrent,account,{uid:account},session);
}
test('replacement street remains blocked until disposed source confirms abandoned pre-scan ownership',()=>{
 const x=disposedSourceCleanupFixture(),blocked=replacementStreetGuard(x);
 assert.equal(x.driver.claim(x.owner,x.q),x.token);
 x.disposeScope();x.setTracked(null);
 assert.equal(blocked(x.f.id),true);assert.equal(x.cleanup(),0);assert.equal(blocked(x.f.id),true);
 x.setTracked(false);assert.equal(x.cleanup(),1);assert.equal(blocked(x.f.id),false);
 const successor=x.ledger.register({...x.owner,generation:2,quarter:x.q.to,identity:{},controller:{}});
 assert.ok(successor);assert.equal(x.cleanup(),0);assert.equal(blocked(x.f.id),true);
 assert.equal(x.ledger.read('pilot',x.f.id),successor);
});
test('replacement street cannot spawn over a reserved scan even when original tracking disappears',()=>{
 const x=disposedSourceCleanupFixture(),blocked=replacementStreetGuard(x);
 assert.equal(x.driver.claim(x.owner,x.q),x.token);
 assert.equal(x.driver.onActorSourceScanComplete(x.proof()),true);
 x.disposeScope();x.setTracked(false);
 assert.equal(x.cleanup(),0);assert.equal(blocked(x.f.id),true);
 assert.equal(x.ledger.read('pilot',x.f.id),x.owner);
 assert.equal(replacementStreetGuard(x,{account:'other'})(x.f.id),false);
 assert.equal(replacementStreetGuard(x,{account:'other',scopeCurrent:()=>false})(x.f.id),true);
});

test('ordinary late-reader mount fails closed without an exact positive grant',()=>{
 for(const grant of [null,0,-1,1.2,'1',Infinity,()=>{throw Error('revoked');}]){
  const f=fixture({lateGeneration:grant});assert.equal(f.candidate(),null);
 }
 const legacy=fixture({lateGeneration:null,earlyGeneration:7});assert.ok(legacy.candidate());
});
test('issued late departure cannot borrow a replacement grant or outlive revocation',()=>{
 const f=fixture({lateGeneration:7}),q=f.candidate();assert.ok(q);assert.equal(q.mountGeneration,7);
 assert.equal(q.sourcePolicyCurrent(),true);assert.equal(q.entryPolicyCurrent(entryRequest(f,q)),true);
 f.state.centre=true;f.state.x=8;assert.equal(q.scanPolicyCurrent(),true);
 f.setGrant(8);assert.equal(q.sourcePolicyCurrent(),false);assert.equal(q.entryPolicyCurrent(entryRequest(f,q)),false);assert.equal(q.scanPolicyCurrent(),false);
 f.setGrant(null);assert.equal(f.candidate(),null);
});
test('late grant revoked during source observation cannot issue or use a candidate',()=>{
 const a=fixture({lateGeneration:7});a.hook(()=>a.setGrant(null));assert.equal(a.candidate(),null);
 const b=fixture({lateGeneration:7}),q=b.candidate();assert.ok(q);b.hook(()=>b.setGrant(null));
 assert.equal(q.entryPolicyCurrent(entryRequest(b,q)),false);
 const c=fixture({lateGeneration:7}),t=c.candidate();assert.ok(t);c.state.centre=true;c.state.x=8;c.hook(()=>c.setGrant(null));
 assert.equal(t.scanPolicyCurrent(),false);
});
test('late initial source registration requires the exact authorized generation',()=>{
 const x=admissionFixture({lateGeneration:7});
 assert.equal(x.register(8),null);assert.equal(x.ledger.read('pilot',x.f.id),null);
 const row=x.register(7);assert.ok(row);assert.equal(row.generation,7);
 x.f.setGrant(null);assert.equal(x.register(7),null);assert.equal(x.ledger.read('pilot',x.f.id),row);
});
test('late grant revocation does not invalidate already retired settlement policy',()=>{
 const {f,q,owner,successor}=retiredFixture({lateGeneration:1});
 f.setGrant(null);assert.equal(q.retiredPolicyCurrent(owner,successor),true);assert.equal(q.sourcePolicyCurrent(),false);
});

test('automatic admission requires its waiting pump authority before any registration',()=>{
 const x=automaticAdmissionFixture(7);assert.equal(x.noAdmission(),null);
 x.setAdmission(false);assert.equal(x.poll(),null);assert.equal(x.calls(),0);assert.equal(x.ledger.read('pilot',x.f.id),null);
});
test('automatic admission refuses a revoked pump during initial or rebound candidate construction',()=>{
 for(const rebound of [false,true]){
  const x=automaticAdmissionFixture(null,7),owner=rebound?x.installRebound(3,2):null;
  x.beforeCandidate(()=>x.setAdmission(false));assert.equal(x.poll(),null);assert.equal(x.calls(),0);assert.equal(x.ledger.read('pilot',x.f.id),owner);
 }
});
test('automatic admission permanently denies a pump revoked during claim callbacks and cancels only its token',()=>{
 const x=automaticAdmissionFixture(null,7),owner=x.installRebound(3,2);
 let issued; x.setHook(candidate=>{issued=candidate;x.setAdmission(false);});
 assert.equal(x.poll(),null);assert.equal(x.calls(),1);assert.equal(x.cancels(),1);
 x.setAdmission(true);assert.equal(issued.sourcePolicyCurrent(),false);assert.equal(x.ledger.read('pilot',x.f.id),owner);
});
