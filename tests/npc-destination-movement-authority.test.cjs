'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const source=require('node:fs').readFileSync(require.resolve('../void-runner/ncz-npc-destination.js'),'utf8');
const a=source.indexOf(' function createReservedDestinationTransfer('),b=source.indexOf(' // Renderer-side scene evidence',a);
assert.ok(a>=0&&b>a);
const body=source.slice(a,b);
function fixture({legacy=false,invalid=false}={}){
 const session={},actor='iris',identity={},sourceController={},destinationIdentity={},registry={},controller={},proof={},receipt={},settlement={},successor={};
 const owner={account:'pilot',session,actor,identity,controller:sourceController};
 const scope={account:'pilot',session,actor,sourceIdentity:identity,sourceController};
 let allowed=true,pending=true,prepare=null,hook=()=>{},reads=0,policyCalls=0;
 const events=[];
 const hit=k=>{events.push(k);hook(k);};
 const mount={authorizeExit(){hit('authorize');return true;},tick(){hit('tick');return true;},
  stepExit(){hit('step');},observeArrival(){hit('arrival');return {identity:destinationIdentity};},
  issueArrivalReceipt(){hit('receipt');return receipt;},close(){hit('close');return true;}};
 const sourceDriver={reservedDestinationScope(){hit('scope');return scope;},reservedEvidence(){hit('proof');return proof;},
  destinationScopeCurrent(){hit('current');return true;},settlement:()=>events.includes('begin')?settlement:null,
  beginSettlement(id,o){assert.equal(id,actor);assert.equal(o.receipt,receipt);hit('begin');return settlement;},
  stepSettlement(s){assert.equal(s,settlement);hit('settle');return pending?'pending':'settled';}};
 const ledger={read(){reads++;return owner;}};
 Object.assign(controller,{prepareReserved(){hit('prepare');return prepare||Promise.resolve(mount);},cancelPreparation(){hit('cancel');}});
 registry.retainSettled=()=>{hit('retain');return successor;};
 const binding={sourceDriver,ledger,transfer:false,revokePreparation(){hit('revoke');}};
 const factory=new Function('controllerMounts','registryBindings',body+'return createReservedDestinationTransfer;')(new Map([[controller,binding]]),new Map([[registry,{ledger,account:'pilot',session}]]));
 const pump=factory({sourceDriver,controller,registry,sourceActors:{retireSource(){},restoreSource(){}},
  ...(legacy?{}:{movementCurrent:invalid?null:()=>{policyCalls++;return allowed;}})});
 return {pump,events,mount,successor,deny:()=>allowed=false,hook:f=>hook=f,complete:()=>pending=false,
  prepare:p=>prepare=p,policyCalls:()=>policyCalls,reads:()=>reads};
}
test('legacy explicit pump preserves existing completion behavior',async()=>{
 const f=fixture({legacy:true});
 assert.equal(await f.pump.advance(.08,1),'crossing');
 assert.equal(await f.pump.advance(.08,2),'settling');
 f.complete();assert.equal(await f.pump.advance(.08,3),'retained');assert.equal(f.pump.retainedOwner(),f.successor);
});
test('denied or invalid optional movement policy blocks before reading source scope',async()=>{
 for(const f of [fixture(),fixture({invalid:true})]){
  f.deny();assert.equal(await f.pump.advance(.08,1),'blocked');
  assert.deepEqual(f.events,['revoke']);assert.equal(f.reads(),0);
 }
});
test('revocation during asynchronous destination preparation never authorizes exit',async()=>{
 const f=fixture();let resolve;
 f.prepare(new Promise(r=>resolve=r));
 const work=f.pump.advance(.08,1);assert.equal(f.pump.status(),'preparing');
 f.deny();resolve(f.mount);assert.equal(await work,'blocked');
 assert.ok(f.events.includes('close'));assert.ok(!f.events.includes('authorize'));
});
test('revocation during crossing callbacks never reaches the next movement or receipt boundary',async()=>{
 for(const [at,forbidden] of [['proof','tick'],['tick','step'],['step','arrival'],['arrival','receipt'],['receipt','begin']]){
  const f=fixture();assert.equal(await f.pump.advance(.08,1),'crossing');
  f.events.length=0;f.hook(k=>{if(k===at)f.deny();});
  assert.equal(await f.pump.advance(.08,2),'blocked');
  assert.ok(f.events.includes(at));assert.ok(!f.events.includes(forbidden));
  assert.ok(f.events.includes('close'));
 }
});
test('revocation after settlement starts does not interrupt pending settlement or retained ownership',async()=>{
 const f=fixture();assert.equal(await f.pump.advance(.08,1),'crossing');
 f.hook(k=>{if(k==='begin')f.deny();});
 assert.equal(await f.pump.advance(.08,2),'settling');
 const reads=f.policyCalls();assert.equal(f.pump.requestStop(),false);
 f.complete();assert.equal(await f.pump.advance(.08,3),'retained');
 assert.equal(f.pump.retainedOwner(),f.successor);assert.equal(f.policyCalls(),reads);
 assert.ok(!f.events.includes('close'));
});
