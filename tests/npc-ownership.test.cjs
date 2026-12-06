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

function retiringFixture(){
 const f=fixture(),node=f.owner.identity,people=new Map([['iris',{node}]]);
 let enabled=true,closed=false,ticket={},refuse=false,loseDestination=false,restoreDenied=false,closeDenied=false;
 node.isEnabled=()=>enabled;
 const mount=f.args.mount;
 mount.promoteOwner=owner=>f.ledger.read(owner.account,owner.actor)===owner;
 mount.observe=()=>closed||loseDestination?null:{identity:f.args.destinationIdentity,quarter:'avenue',x:1,z:2};
 mount.close=()=>{if(closeDenied)throw Error('close failure');closed=true;return true;};
 f.args.sourceActors={people,retireSource:(id,identity,next)=>{
  assert.equal(f.ledger.read('pilot','iris'),next);assert.equal(identity,node);
  assert.equal(f.ledger.invalidate(next),false);
  if(refuse)return null;
  enabled=false;people.delete(id);return ticket;
 },restoreSource:(t,owner)=>{
  assert.equal(t,ticket);assert.equal(f.ledger.read('pilot','iris'),owner);
  assert.equal(closed,true);if(restoreDenied)return false;
  enabled=true;people.set('iris',{node});return true;
 }};
 return {...f,node,people,run:()=>f.ledger.transferAndRetire(f.owner,f.args),closed:()=>closed,
  refuse:()=>refuse=true,lose:()=>loseDestination=true,denyRestore:()=>restoreDenied=true,denyClose:()=>closeDenied=true};
}
test('retirement transaction publishes only after the exact source becomes inactive',()=>{
 const f=retiringFixture(),r=f.run();assert.equal(r.status,'committed');assert.equal(r.owner.leg,1);
 assert.equal(f.ledger.read('pilot','iris'),r.owner);assert.equal(f.people.has('iris'),false);assert.equal(f.node.isEnabled(),false);
 assert.equal(f.closed(),false);assert.equal(f.run(),null);
});
test('retirement refusal revokes the promoted destination and preserves the original source',()=>{
 const f=retiringFixture();f.refuse();assert.equal(f.run(),null);assert.equal(f.closed(),true);
 assert.equal(f.ledger.read('pilot','iris'),f.owner);assert.equal(f.people.get('iris').node,f.node);assert.equal(f.node.isEnabled(),true);
 assert.equal(f.run(),null);
});
test('destination loss after retirement restores the exact original source and itinerary',()=>{
 const f=retiringFixture();f.lose();assert.equal(f.run(),null);assert.equal(f.closed(),true);
 assert.equal(f.ledger.read('pilot','iris'),f.owner);assert.equal(f.people.get('iris').node,f.node);assert.equal(f.node.isEnabled(),true);
});
test('unrestorable physical source is reported as recovery-required, never committed',()=>{
 const f=retiringFixture();f.lose();f.denyRestore();const r=f.run();
 assert.equal(r.status,'recovery-required');assert.equal(r.owner,f.owner);assert.ok(r.retirement);assert.equal(f.closed(),true);
 assert.equal(f.node.isEnabled(),false);assert.equal(f.ledger.read('pilot','iris'),f.owner);
});
test('unconfirmed destination closure reports recovery-required without restoring an inactive source',()=>{
 const f=retiringFixture();f.lose();f.denyClose();const r=f.run();
 assert.equal(r.status,'recovery-required');assert.equal(f.node.isEnabled(),false);assert.equal(f.ledger.read('pilot','iris'),f.owner);
});

for(const closeResult of [false,undefined]){
 test('rollback does not reactivate a retired source when cleanup returns '+String(closeResult),()=>{
  const f=retiringFixture();f.lose();let restoreCalls=0;
  f.args.mount.close=()=>closeResult;
  const restore=f.args.sourceActors.restoreSource;
  f.args.sourceActors.restoreSource=(...args)=>{restoreCalls++;return restore(...args);};
  const result=f.run();
  assert.equal(result.status,'recovery-required');assert.equal(result.owner,f.owner);
  assert.equal(restoreCalls,0);assert.equal(f.node.isEnabled(),false);
  assert.equal(f.people.has('iris'),false);assert.equal(f.ledger.read('pilot','iris'),f.owner);
  assert.equal(f.run(),null);
 });
}
test('rollback requires absent physical destination even after successful cleanup acknowledgment',()=>{
 const f=retiringFixture(),mount=f.args.mount;f.lose();let closed=false;
 const observe=mount.observe;
 mount.close=()=>{closed=true;return true;};
 mount.observe=()=>closed?{identity:f.args.destinationIdentity,quarter:'avenue',x:1,z:2}:observe();
 const result=f.run();assert.equal(result.status,'recovery-required');
 assert.equal(f.node.isEnabled(),false);assert.equal(f.people.has('iris'),false);
});

test('logical invalidation cannot reopen registration while destination resources are reserved',()=>{
 const f=fixture(),p=f.args.proof;
 const scope={...p.sourceScope,actor:p.actor,from:p.from,to:p.to,sourceIdentity:p.sourceIdentity,sourceController:p.sourceController,sourceLease:p.sourceLease};
 const release=f.ledger.reserveDestination(scope);assert.equal(typeof release,'function');
 assert.equal(f.ledger.invalidate(f.owner),true);
 const replacement={...f.owner,session:{},identity:{},controller:{}};
 assert.equal(f.ledger.register(replacement),null);
 assert.equal(f.ledger.read(f.owner.account,f.owner.actor),null);
 assert.ok(f.ledger.register({...replacement,account:'other'}));
 assert.equal(release(),true);
 assert.ok(f.ledger.register(replacement));
});
test('an old destination release cannot unblock a later owner reservation',()=>{
 const f=fixture(),p=f.args.proof;
 const scope={...p.sourceScope,actor:p.actor,from:p.from,to:p.to,sourceIdentity:p.sourceIdentity,sourceController:p.sourceController,sourceLease:p.sourceLease};
 const release=f.ledger.reserveDestination(scope);assert.equal(typeof release,'function');assert.equal(release(),true);
 const second=f.ledger.reserveDestination(scope);assert.equal(typeof second,'function');
 assert.equal(f.ledger.invalidate(f.owner),true);assert.equal(release(),false);
 assert.equal(f.ledger.register({...f.owner,identity:{}}),null);
 assert.equal(second(),true);assert.ok(f.ledger.register({...f.owner,identity:{}}));
});
