'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {createOwnershipLedger}=require('../void-runner/ncz-npc-ownership');
function fixture(settlement=true,begin=true){
 const ledger=createOwnershipLedger(),identity={},destinationIdentity={},controller={},session={};
 const owner=ledger.register({account:'pilot',session,actor:'iris',generation:1,leg:0,quarter:'oldtown',identity,controller});
 let enabled=true,disposed=false,closed=false,settled=settlement,observeHook=()=>{},observed={identity:destinationIdentity,quarter:'avenue',x:1,z:2};
 const people=new Map([['iris',{node:identity}]]),receipt={},proof={sourceScope:{account:'pilot',session,generation:1,leg:0,link:'gate'},actor:'iris',from:'oldtown',to:'avenue',sourceIdentity:identity,sourceController:controller,sourceLease:{}};
 identity.isEnabled=()=>enabled;identity.isDisposed=()=>disposed;
 const mount={consumeArrivalReceipt:r=>r===receipt?observed:null,observeArrival:()=>observed,promoteOwner:o=>ledger.read('pilot','iris')===o,observe:()=>{observeHook();return closed?null:observed;},close:()=>{closed=true;}};
 const source={actorSourceReservationCurrent:()=>true,beginActorSourceSettlement:()=>begin,settleActorSourceRecovery:()=>settled};
 const sourceActors={people,retireSource:()=>{enabled=false;people.delete('iris');return {};},restoreSource:()=>{enabled=true;people.set('iris',{node:identity});return true;}};
 const handle=ledger.beginRetirementSettlement(owner,{proof,receipt,source,mount,destinationIdentity,sourceActors});
 assert.ok(handle);
 return {ledger,handle,owner,disposeSource:()=>disposed=true,close:()=>closed=true,settle:()=>settled=true,observation:v=>observed=v,hook:f=>observeHook=f};
}
test('settled continuation requires explicit current scope and passes exact owner',()=>{
 const {handle}=fixture();let calls=0;assert.equal(handle.status,'settled');assert.equal(handle.continuationCurrent(),false);
 assert.equal(handle.continuationCurrent(o=>{calls++;assert.equal(o,handle.result.owner);return true;}),true);assert.equal(calls,2);
 assert.equal(handle.continuationCurrent(()=>1),false);assert.equal(handle.continuationCurrent(()=>false),false);
});
test('pending and recovery-required cannot authorize continuation',()=>{
 const a=fixture(false),b=fixture(true,false);assert.equal(a.handle.status,'pending');assert.equal(b.handle.status,'recovery-required');
 assert.equal(a.handle.continuationCurrent(()=>true),false);assert.equal(b.handle.continuationCurrent(()=>true),false);
 a.settle();assert.equal(a.handle.step(),'settled');assert.equal(a.handle.continuationCurrent(()=>true),true);
});
test('historically settled handle cannot authorize a replaced owner',()=>{
 const {ledger,handle}=fixture(),o=handle.result.owner;assert.equal(ledger.invalidate(o),true);assert.ok(ledger.register({...o}));
 assert.equal(handle.status,'settled');assert.equal(handle.continuationCurrent(()=>true),false);
});
test('retired source disposal does not revoke a live settled destination',()=>{
 const f=fixture();f.disposeSource();assert.equal(f.handle.continuationCurrent(()=>true),true);
});
test('closed destination or wrong physical observation fails closed',()=>{
 for(const observation of [null,{identity:{},quarter:'avenue',x:1,z:2},{quarter:'elsewhere',x:1,z:2},{quarter:'avenue',x:NaN,z:2}]){
  const f=fixture();f.observation(observation&&{identity:f.handle.result.owner.identity,...observation});assert.equal(f.handle.continuationCurrent(()=>true),false);
 }
 const f=fixture();f.close();assert.equal(f.handle.continuationCurrent(()=>true),false);
});
test('scope invalidation during physical observation prevents continuation',()=>{
 const f=fixture();let current=true;f.hook(()=>current=false);assert.equal(f.handle.continuationCurrent(()=>current),false);
});
test('owner invalidation during scope or physical observation prevents continuation',()=>{
 const a=fixture(),b=fixture();assert.equal(a.handle.continuationCurrent(o=>{a.ledger.invalidate(o);return true;}),false);
 b.hook(()=>b.ledger.invalidate(b.handle.result.owner));assert.equal(b.handle.continuationCurrent(()=>true),false);
});
test('throwing or reentrant predicates fail closed without changing settled history',()=>{
 const f=fixture(),h=f.handle;assert.equal(h.continuationCurrent(()=>{throw Error('scope lost');}),false);
 assert.equal(h.continuationCurrent(()=>{assert.equal(h.continuationCurrent(()=>true),false);return true;}),true);
 f.hook(()=>{throw Error('disposed');});assert.equal(h.continuationCurrent(()=>true),false);assert.equal(h.status,'settled');
});
