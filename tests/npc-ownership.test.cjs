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


function onwardFixture({reserved=true,settled=true}={}){
 const f=retiringFixture(),p=f.args.proof;
 f.node.isDisposed=()=>false;
 f.args.source.beginActorSourceSettlement=()=>true;
 f.args.source.settleActorSourceRecovery=()=>settled;
 const incoming={...p.sourceScope,actor:p.actor,from:p.from,to:p.to,sourceIdentity:p.sourceIdentity,sourceController:p.sourceController,sourceLease:p.sourceLease};
 const release=reserved?f.ledger.reserveDestination(incoming):null;
 if(reserved)assert.equal(typeof release,'function');
 const h=f.ledger.beginRetirementSettlement(f.owner,f.args);assert.ok(h);
 const o=h.result.owner;
 const request={account:o.account,session:o.session,actor:o.actor,generation:o.generation,leg:o.leg,from:o.quarter,to:'oldtown',link:'return-gate',sourceIdentity:o.identity,sourceController:o.controller,sourceLease:{}};
 return {...f,h,o,release,request,admit:(s=request,check=()=>true)=>h.reserveOnwardDestination(s,check)};
}
test('settled mounted owner admits one onward leg without dropping its prior cleanup obligation',()=>{
 const f=onwardFixture(),second=f.admit();assert.equal(typeof second,'function');
 assert.equal(f.admit(),null);assert.equal(f.ledger.reserveDestination(f.request),null);
 assert.equal(f.ledger.invalidate(f.o),true);assert.equal(f.ledger.register(f.o),null);
 assert.equal(f.release(),true);assert.equal(f.release(),false);assert.equal(f.ledger.register(f.o),null);
 assert.equal(second(),true);assert.equal(second(),false);assert.ok(f.ledger.register(f.o));
});
test('onward cancellation leaves existing mount admission intact and permits one safe retry',()=>{
 const f=onwardFixture(),second=f.admit();assert.equal(typeof second,'function');assert.equal(second(),true);
 const retry=f.admit();assert.equal(typeof retry,'function');assert.equal(second(),false);
 assert.equal(f.admit(),null);assert.equal(retry(),true);
 assert.equal(f.ledger.invalidate(f.o),true);assert.equal(f.ledger.register(f.o),null);
 assert.equal(f.release(),true);assert.ok(f.ledger.register(f.o));
});
test('onward admission requires settled exact ownership, original guarded mount and a new lease',()=>{
 for(const options of [{reserved:false},{settled:false}]){const f=onwardFixture(options);assert.equal(f.admit(),null);}
 const f=onwardFixture();
 for(const change of [{session:{}},{generation:2},{leg:0},{sourceIdentity:{}},{sourceController:{}},{sourceLease:f.args.proof.sourceLease},{to:f.o.quarter},{link:''}]){
  assert.equal(f.admit({...f.request,...change}),null);
 }
 assert.equal(f.admit(f.request,()=>false),null);
 assert.equal(f.admit(f.request,()=>{throw Error('stale scope');}),null);
 assert.equal(f.ledger.invalidate(f.o),true);assert.equal(f.admit(),null);
});
test('onward admission rejects reentrant competition and cleanup during current-scope checks',()=>{
 const f=onwardFixture();let nested;
 const second=f.admit(f.request,()=>{nested=f.admit();return true;});
 assert.equal(nested,null);assert.equal(typeof second,'function');assert.equal(second(),true);
 const g=onwardFixture();assert.equal(g.admit(g.request,()=>{g.release();return true;}),null);
});

function secondLegFixture(){
 const f=onwardFixture(), release=f.admit();
 assert.equal(typeof release,'function');
 const sourceNode=f.o.identity, people=new Map([['iris',{node:sourceNode}]]);
 let enabled=true, closed=false, lost=false, restores=0;
 sourceNode.isEnabled=()=>enabled;sourceNode.isDisposed=()=>false;
 const r=f.request, proof=Object.freeze({sourceScope:Object.freeze({account:r.account,session:r.session,generation:r.generation,leg:r.leg,link:r.link}),actor:r.actor,from:r.from,to:r.to,sourceIdentity:r.sourceIdentity,sourceController:r.sourceController,sourceLease:r.sourceLease});
 const receipt={},destinationIdentity={},arrival={identity:destinationIdentity,quarter:r.to,x:3,z:4};
 const source={actorSourceReservationCurrent:(lease,p)=>lease===r.sourceLease&&p===proof,beginActorSourceSettlement:()=>true,settleActorSourceRecovery:()=>true};
 const mount={consumeArrivalReceipt:t=>t===receipt?arrival:null,observeArrival:()=>arrival,
  promoteOwner:o=>f.ledger.read('pilot','iris')===o,observe:()=>closed||lost?null:arrival,
  close:()=>{closed=true;return release();}};
 const ticket={};
 const sourceActors={people,retireSource(id,node,next){assert.equal(node,sourceNode);assert.equal(f.ledger.read('pilot',id),next);enabled=false;people.delete(id);return ticket;},
  restoreSource(t,owner){assert.equal(t,ticket);assert.equal(owner,f.o);assert.equal(closed,true);restores++;enabled=true;people.set('iris',{node:sourceNode});return true;}};
 const args={proof,receipt,destinationIdentity,source,mount,sourceActors};
 return {...f,sourceNode,people,args,releaseNext:release,lose:()=>lost=true,restores:()=>restores,commitNext:()=>f.ledger.beginRetirementSettlement(f.o,args)};
}
test('two successive settlements preserve both cleanup obligations until the first mount is removed',()=>{
 const f=secondLegFixture(),h=f.commitNext();assert.ok(h);assert.equal(h.status,'settled');
 const o=h.result.owner;assert.equal(o.leg,2);assert.equal(o.quarter,'oldtown');
 assert.equal(f.ledger.read('pilot','iris'),o);assert.equal(f.people.has('iris'),false);
 assert.equal(f.sourceNode.isEnabled(),false);assert.equal(f.h.continuationCurrent(()=>true),false);
 const request={...f.request,leg:o.leg,from:o.quarter,to:'avenue',sourceIdentity:o.identity,sourceController:o.controller,sourceLease:{}};
 assert.equal(h.reserveOnwardDestination(request,()=>true),null);
 assert.equal(f.release(),true);
 const third=h.reserveOnwardDestination(request,()=>true);assert.equal(typeof third,'function');
 assert.equal(f.release(),false);assert.equal(h.reserveOnwardDestination(request,()=>true),null);
 assert.equal(f.ledger.invalidate(o),true);assert.equal(f.ledger.register(o),null);
 assert.equal(f.releaseNext(),true);assert.equal(f.ledger.register(o),null);
 assert.equal(third(),true);assert.ok(f.ledger.register(o));
});
test('failed second-leg retirement restores the exact settled source and retains its cleanup obligation',()=>{
 const f=secondLegFixture();f.lose();assert.equal(f.commitNext(),null);
 assert.equal(f.ledger.read('pilot','iris'),f.o);assert.equal(f.sourceNode.isEnabled(),true);
 assert.equal(f.people.get('iris').node,f.sourceNode);assert.equal(f.restores(),1);
 assert.equal(f.releaseNext(),false);assert.equal(f.h.continuationCurrent(()=>true),true);
 const retry=f.admit();assert.equal(typeof retry,'function');assert.equal(retry(),true);
 assert.equal(f.ledger.invalidate(f.o),true);assert.equal(f.ledger.register(f.o),null);
 assert.equal(f.release(),true);assert.ok(f.ledger.register(f.o));
});
