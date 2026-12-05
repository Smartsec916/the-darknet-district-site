const test=require('node:test'),assert=require('node:assert/strict');
const {createSourceLeaseCoordinator}=require('../void-runner/ncz-npc-ownership.js');
function fixture(){
 const identity={},controller={},session={},token={},other={};
 const owner=Object.freeze({account:'account',session,actor:'iris',generation:1,leg:0,quarter:'source',identity,controller});
 let current=true,entry=true,scan=true,reserve=true,held=null,releaseCount=0,hook=()=>{};
 const candidate=Object.freeze({actor:'iris',identity,from:'source',to:'destination',lane:'lane',via:'gate',
  position:Object.freeze({identity,quarter:'source',x:1,z:2}),entryPolicyCurrent:()=>entry,scanPolicyCurrent:()=>scan});
 const context={actor:'iris',identity,sourceController:controller,sourceLease:token,lane:'lane',from:'source',to:'destination'};
 const transit={claimActorGate(q){assert.equal(q.position,candidate.position);const scope=coordinator.actorHandoffContext(context);if(!scope)return null;hook();return token;},
  releaseActorGateClaim(t){assert.equal(t,token);releaseCount++;held=null;return true;},
  reserveActorSourceEvidence(t,p){assert.equal(t,token);if(!reserve||held)return null;held=p;return p;},
  actorSourceReservationCurrent(t,p){return t===token&&held===p;}};
 const coordinator=createSourceLeaseCoordinator({getTransit:()=>transit,isCurrent:(o,c)=>current&&o===owner&&c===candidate});
 const frame={actor:'iris',identity,controller,quarter:'source',session,user:'account'};
 const proof=()=>Object.freeze({actor:'iris',sourceIdentity:identity,sourceController:controller,sourceLease:token,lane:'lane',from:'source',to:'destination',
  sourceScope:coordinator.actorHandoffContext(context)});
 return {owner,candidate,coordinator,token,other,context,frame,proof,setCurrent:v=>current=v,setEntry:v=>entry=v,setScan:v=>scan=v,setReserve:v=>reserve=v,setHook:v=>hook=v,get releases(){return releaseCount;}};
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
