const test=require('node:test'),assert=require('node:assert/strict');
const {createSourceLeaseCoordinator}=require('../void-runner/ncz-npc-ownership.js');
function fixture({retiredPolicy=false}={}){
 const identity={},controller={},session={},token={},other={};
 const owner=Object.freeze({account:'account',session,actor:'iris',generation:1,leg:0,quarter:'source',identity,controller});
 let current=true,entry=true,scan=true,reserve=true,held=null,releaseCount=0,hook=()=>{},retired=true,verifyHook=()=>{},expected=null;
 const candidate=Object.freeze({actor:'iris',identity,from:'source',to:'destination',lane:'lane',via:'gate',
  position:Object.freeze({identity,quarter:'source',x:1,z:2}),entryPolicyCurrent:()=>entry,scanPolicyCurrent:()=>scan});
 const context={actor:'iris',identity,sourceController:controller,sourceLease:token,lane:'lane',from:'source',to:'destination'};
 const transit={claimActorGate(q){assert.equal(q.position,candidate.position);const scope=coordinator.actorHandoffContext(context);if(!scope)return null;hook();return token;},
  releaseActorGateClaim(t){assert.equal(t,token);releaseCount++;held=null;return true;},
  reserveActorSourceEvidence(t,p){assert.equal(t,token);if(!reserve||held)return null;held=p;return p;},
  actorSourceReservationCurrent(t,p){return t===token&&held===p;}};
 const coordinator=createSourceLeaseCoordinator({getTransit:()=>transit,isCurrent:(o,c)=>current&&o===owner&&c===candidate,
  isRetiredCurrent:retiredPolicy?(o,c,n)=>retired&&o===owner&&c===candidate&&n===expected?.result.owner:undefined,
  settlementCurrent:retiredPolicy?a=>{verifyHook();return a.proof===expected?.proof&&a.receipt===expected?.receipt&&a.result===expected?.result;}:undefined});
 const frame={actor:'iris',identity,controller,quarter:'source',session,user:'account'};
 const proof=()=>Object.freeze({actor:'iris',sourceIdentity:identity,sourceController:controller,sourceLease:token,lane:'lane',from:'source',to:'destination',
  sourceScope:coordinator.actorHandoffContext(context)});
 return {owner,candidate,coordinator,token,other,context,frame,proof,transit,setCurrent:v=>current=v,setEntry:v=>entry=v,setScan:v=>scan=v,setReserve:v=>reserve=v,setHook:v=>hook=v,setRetired:v=>retired=v,setVerifyHook:v=>verifyHook=v,authorize:p=>expected=Object.freeze({proof:p,receipt:{},result:Object.freeze({status:'committed',retirement:{},owner:Object.freeze({...owner,leg:1,quarter:'destination',identity:{},controller:{}})})}),get releases(){return releaseCount;}};
}
test('trusted lease is issued only for the exact current actor and mount',()=>{const f=fixture(),c=f.coordinator;
 assert.equal(c.claim(f.owner,Object.freeze({...f.candidate,identity:{}})),null);
 assert.equal(c.claim(f.owner,f.candidate),f.token);assert.equal(c.claim(f.owner,f.candidate),null);
 assert.equal(c.sourceLeaseFor(f.frame),f.token);
 for(const k of ['identity','controller','session','user','quarter','actor'])assert.equal(c.sourceLeaseFor({...f.frame,[k]:f.other}),null);
 assert.equal(c.actorHandoffContext({...f.context,sourceLease:f.other}),null);
});
test('entry and scan callbacks use live mounted policies',()=>{const f=fixture(),c=f.coordinator;c.claim(f.owner,f.candidate);
 assert.equal(c.actorEntryAllowed(f.context),true);assert.equal(c.actorScanAllowed(f.context),true);
 f.setEntry(false);f.setScan(false);assert.equal(c.actorEntryAllowed(f.context),false);assert.equal(c.actorScanAllowed(f.context),false);
 assert.equal(c.actorEntryAllowed({...f.context,sourceLease:f.other}),false);assert.equal(c.actorScanAllowed({...f.context,identity:f.other}),false);
});
test('source evidence is reserved synchronously and exactly once',()=>{const f=fixture(),c=f.coordinator;c.claim(f.owner,f.candidate);const p=f.proof();
 assert.equal(c.onActorSourceScanComplete({...p,sourceLease:f.other}),false);
 assert.equal(c.onActorSourceScanComplete({...p,sourceScope:{...p.sourceScope,leg:2}}),false);
 assert.equal(c.onActorSourceScanComplete(p),true);assert.equal(c.reservedEvidence(),p);
 assert.equal(c.onActorSourceScanComplete(p),false);assert.equal(c.cancel(f.other),false);assert.equal(c.cancel(f.token),true);
 assert.equal(c.reservedEvidence(),null);assert.equal(f.releases,1);
});
test('invalid scope during claim releases the exact token',()=>{const f=fixture(),c=f.coordinator;
 f.setHook(()=>f.setCurrent(false));assert.equal(c.claim(f.owner,f.candidate),null);assert.equal(f.releases,1);
 assert.equal(c.sourceLeaseFor(f.frame),null);
});
test('reservation failure and stale scope cannot authorize handoff',()=>{const f=fixture(),c=f.coordinator;c.claim(f.owner,f.candidate);const p=f.proof();
 f.setReserve(false);assert.equal(c.onActorSourceScanComplete(p),false);assert.equal(c.reservedEvidence(),null);
 f.setReserve(true);assert.equal(c.onActorSourceScanComplete(p),true);f.setCurrent(false);
 assert.equal(c.reservedEvidence(),null);assert.equal(c.actorScanAllowed(f.context),false);assert.equal(c.sourceLeaseFor(f.frame),null);
 assert.equal(c.cancel(f.token),true);
});
test('reentrant cancellation during initial claim is denied until controller completes',()=>{const f=fixture(),c=f.coordinator;
 f.setHook(()=>assert.equal(c.cancel(f.token),false));assert.equal(c.claim(f.owner,f.candidate),f.token);
 assert.equal(c.cancel(f.token),true);assert.equal(f.releases,1);
});

test('retired settlement binds exact reserved evidence without reopening source liveness',()=>{
 const f=fixture({retiredPolicy:true}),c=f.coordinator;c.claim(f.owner,f.candidate);
 const p=f.proof();assert.equal(c.onActorSourceScanComplete(p),true);const a=f.authorize(p);f.setCurrent(false);
 assert.equal(c.sourceLeaseFor(f.frame),null);assert.equal(c.reservedEvidence(),null);
 assert.equal(c.actorRetiredSettlementAllowed(a),true);
 assert.equal(c.actorRetiredSettlementAllowed({...a,proof:{...p}}),false);
 assert.equal(c.actorRetiredSettlementAllowed({...a,receipt:{}}),false);
 assert.equal(c.actorRetiredSettlementAllowed({...a,result:{...a.result}}),false);
 assert.equal(c.cancel(f.token),true);assert.equal(c.actorRetiredSettlementAllowed(a),false);
});
test('retired settlement is opt-in and denies scope changes during verification',()=>{
 const f=fixture(),c=f.coordinator;c.claim(f.owner,f.candidate);const p=f.proof();c.onActorSourceScanComplete(p);
 assert.equal(c.actorRetiredSettlementAllowed(f.authorize(p)),false);
 const g=fixture({retiredPolicy:true}),d=g.coordinator;d.claim(g.owner,g.candidate);const q=g.proof();d.onActorSourceScanComplete(q);
 const a=g.authorize(q);g.setCurrent(false);g.setVerifyHook(()=>g.setRetired(false));
 assert.equal(d.actorRetiredSettlementAllowed(a),false);assert.equal(g.releases,0);
});
test('retired verification denies reentrant release and fails closed on exceptions',()=>{
 const f=fixture({retiredPolicy:true}),c=f.coordinator;c.claim(f.owner,f.candidate);
 const p=f.proof();c.onActorSourceScanComplete(p);const a=f.authorize(p);f.setCurrent(false);
 f.setVerifyHook(()=>{assert.equal(c.cancel(f.token),false);assert.equal(c.actorRetiredSettlementAllowed(a),false);});
 assert.equal(c.actorRetiredSettlementAllowed(a),true);assert.equal(f.releases,0);
 f.setVerifyHook(()=>{throw Error('scope lost');});assert.equal(c.actorRetiredSettlementAllowed(a),false);
 assert.equal(c.cancel(f.token),true);
});

test('abandoned pre-scan reconciliation requires two exact negative controller observations',()=>{
 const f=fixture(),c=f.coordinator;assert.equal(c.claim(f.owner,f.candidate),f.token);
 assert.equal(c.reconcileAbandonedClaim(),false);
 let calls=0;f.transit.actorSourceClaimTracked=t=>{assert.equal(t,f.token);return calls++===0?false:true;};
 assert.equal(c.reconcileAbandonedClaim(),false);assert.equal(f.releases,0);
 f.transit.actorSourceClaimTracked=t=>{assert.equal(t,f.token);assert.equal(c.cancel(t),false);return false;};
 assert.equal(c.reconcileAbandonedClaim(),true);assert.equal(f.releases,0);
 assert.equal(c.sourceLeaseFor(f.frame),null);assert.equal(c.claim(f.owner,f.candidate),f.token);
});
test('abandoned reconciliation retains reserved evidence and denies indeterminate controller state',()=>{
 const f=fixture(),c=f.coordinator;c.claim(f.owner,f.candidate);
 for(const v of [true,null,undefined]){f.transit.actorSourceClaimTracked=()=>v;assert.equal(c.reconcileAbandonedClaim(),false);}
 f.transit.actorSourceClaimTracked=()=>{throw Error('unavailable');};assert.equal(c.reconcileAbandonedClaim(),false);
 const p=f.proof();assert.equal(c.onActorSourceScanComplete(p),true);
 f.transit.actorSourceClaimTracked=()=>false;assert.equal(c.reconcileAbandonedClaim(),false);assert.equal(c.reservedEvidence(),p);
});


function destinationResolverFixture(){
 const {createMountedSourceOwnership,createOwnershipLedger}=require('../void-runner/ncz-npc-ownership.js');
 const scene={},identity={getScene:()=>scene},controller={},session={},token={},ledger=createOwnershipLedger();
 const owner=ledger.register({account:'account',session,actor:'iris',generation:1,leg:0,quarter:'source',identity,controller});
 let current=true,held=null,sourceScope,driver,calls=0,hook=()=>({actor:'iris',model:'exact',src:'assets/models/crowd/exact.vrpak',clip:'idle'});
 const candidate=Object.freeze({actor:'iris',identity,from:'source',to:'destination',lane:'lane',via:'gate',
  position:Object.freeze({identity,quarter:'source',x:1,z:2}),entryPolicyCurrent:()=>true,scanPolicyCurrent:()=>true,
  sourcePolicyCurrent:()=>current,retiredPolicyCurrent:()=>false,destinationPreparation:()=>{calls++;return hook();}});
 const transit={claimActorGate(){sourceScope=driver.actorHandoffContext({actor:'iris',identity,sourceController:controller,sourceLease:token,lane:'lane',from:'source',to:'destination'});return sourceScope?token:null;},
  reserveActorSourceEvidence(t,p){if(t!==token||held)return null;held=p;return p;},
  actorSourceReservationCurrent:(t,p)=>t===token&&held===p,releaseActorGateClaim(t){if(t!==token)return false;held=null;return true;}};
 driver=createMountedSourceOwnership({ledger,getTransit:()=>transit,scopeCurrent:()=>current});
 assert.equal(driver.claim(owner,candidate),token);
 const request=Object.freeze({account:'account',session,actor:'iris',generation:1,leg:0,link:'gate',lane:'lane',from:'source',to:'destination',sourceIdentity:identity,sourceController:controller,sourceScene:scene,sourceLease:token});
 const proof=Object.freeze({actor:'iris',sourceIdentity:identity,sourceController:controller,sourceLease:token,lane:'lane',from:'source',to:'destination',sourceScope});
 return {driver,request,proof,ledger,owner,scan:()=>driver.onActorSourceScanComplete(proof),calls:()=>calls,stale:()=>current=false,setHook:f=>hook=f,loseReservation:()=>held=null};
}
test('destination model resolution requires exact reserved source evidence and all scope fields',()=>{
 const f=destinationResolverFixture(),d=f.driver;
 assert.equal(d.resolveDestinationPreparation(f.request),null);assert.equal(f.calls(),0);assert.equal(f.scan(),true);
 for(const key of Object.keys(f.request))assert.equal(d.resolveDestinationPreparation({...f.request,[key]:{}}),null,key);
 assert.equal(f.calls(),0);const result=d.resolveDestinationPreparation(f.request);
 assert.equal(result.actor,'iris');assert.equal(result.model,'exact');assert.equal(result.src,'assets/models/crowd/exact.vrpak');assert.equal(result.clip,'idle');assert.equal(Object.isFrozen(result),true);
 assert.equal(f.ledger.read('account','iris'),f.owner);assert.equal(d.reservedEvidence(),f.proof);
});
test('destination model resolution fails closed on lost proof, scope, malformed descriptor or reentry',()=>{
 for(const invalid of [f=>f.stale(),f=>f.loseReservation()]){const f=destinationResolverFixture();assert.equal(f.scan(),true);invalid(f);assert.equal(f.driver.resolveDestinationPreparation(f.request),null);assert.equal(f.calls(),0);}
 for(const hook of [()=>({actor:'foreign',model:'exact',src:'a',clip:'idle'}),()=>({actor:'iris',model:'exact',src:'a',clip:'walk'}),()=>{throw Error('resolver');}]){const f=destinationResolverFixture();assert.equal(f.scan(),true);f.setHook(hook);assert.equal(f.driver.resolveDestinationPreparation(f.request),null);}
 const f=destinationResolverFixture();assert.equal(f.scan(),true);
 f.setHook(()=>{assert.equal(f.driver.resolveDestinationPreparation(f.request),null);f.loseReservation();return {actor:'iris',model:'exact',src:'a',clip:'idle'};});
 assert.equal(f.driver.resolveDestinationPreparation(f.request),null);assert.equal(f.calls(),1);assert.equal(f.ledger.read('account','iris'),f.owner);
});
