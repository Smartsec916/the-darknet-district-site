'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {createOwnershipLedger}=require('../void-runner/ncz-npc-ownership');
function fixture(){
 const ledger=createOwnershipLedger(),owner=ledger.register({account:'pilot',session:{},actor:'iris',generation:1,leg:0,quarter:'oldtown',identity:{},controller:{}});
 const proof=Object.freeze({sourceScope:Object.freeze({account:owner.account,session:owner.session,generation:1,leg:0,link:'gate'}),actor:owner.actor,from:owner.quarter,to:'avenue',sourceIdentity:owner.identity,sourceController:owner.controller,sourceLease:{}});
 const receipt={},destinationIdentity={};let current=true,consumes=0,hook=()=>{},arrival={identity:destinationIdentity,quarter:'avenue',x:1,z:2};
 const args={proof,receipt,destinationIdentity,source:{actorSourceReservationCurrent:(t,p)=>current&&t===proof.sourceLease&&p===proof},mount:{consumeArrivalReceipt:t=>{consumes++;hook();return t===receipt?arrival:null;},observeArrival:()=>arrival}};
 return {ledger,owner,args,commit:(o=owner,a=args)=>ledger.transfer(o,a),deny:()=>current=false,allow:()=>current=true,hook:f=>hook=f,arrival:v=>arrival=v,consumes:()=>consumes};
}
test('commits one exact owner and itinerary leg together',()=>{
 const f=fixture(),next=f.commit();assert.ok(next);assert.equal(next.leg,1);assert.equal(next.quarter,'avenue');assert.equal(next.identity,f.args.destinationIdentity);assert.equal(next.controller,f.args.mount);assert.equal(f.ledger.read('pilot','iris'),next);assert.ok(Object.isFrozen(next));assert.equal(f.commit(),null);assert.equal(f.consumes(),1);
});
test('copies and foreign scopes cannot replace the registered owner',()=>{
 const f=fixture();assert.equal(f.commit({...f.owner}),null);assert.equal(f.commit(f.owner,{...f.args,proof:{...f.args.proof,sourceScope:{...f.args.proof.sourceScope,session:{}}}}),null);assert.equal(f.consumes(),0);assert.equal(f.ledger.read('pilot','iris'),f.owner);assert.ok(f.commit());
});
test('reservation loss during receipt consumption leaves source owner unchanged',()=>{
 const f=fixture();f.hook(f.deny);assert.equal(f.commit(),null);assert.equal(f.ledger.read('pilot','iris'),f.owner);f.allow();f.hook(()=>{});assert.equal(f.commit(),null);assert.equal(f.consumes(),1);
});
test('reentrant transfer, registration and invalidation cannot mutate the locked actor',()=>{
 const f=fixture();f.hook(()=>{assert.equal(f.commit(),null);assert.equal(f.ledger.invalidate(f.owner),false);assert.equal(f.ledger.register(f.owner),null);});assert.ok(f.commit());assert.equal(f.consumes(),1);
});
test('wrong arrival identity, quarter or invalid coordinate leaves ownership unchanged',()=>{
 for(const change of [{identity:{}},{quarter:'elsewhere'},{x:NaN}]){const f=fixture();f.arrival({identity:f.args.destinationIdentity,quarter:'avenue',x:1,z:2,...change});assert.equal(f.commit(),null);assert.equal(f.ledger.read('pilot','iris'),f.owner);assert.equal(f.commit(),null);}
});
test('throwing receipt adapter fails closed and leaves unrelated accounts untouched',()=>{
 const f=fixture(),other=f.ledger.register({...f.owner,account:'other'});f.hook(()=>{throw Error('disposed');});assert.equal(f.commit(),null);assert.equal(f.ledger.read('pilot','iris'),f.owner);assert.equal(f.ledger.read('other','iris'),other);assert.equal(f.commit(),null);assert.equal(f.ledger.invalidate(f.owner),true);
});
test('destination invalidation after consumption prevents publication',()=>{
 const f=fixture();f.args.mount.observeArrival=()=>null;assert.equal(f.commit(),null);assert.equal(f.ledger.read('pilot','iris'),f.owner);assert.equal(f.commit(),null);
});
