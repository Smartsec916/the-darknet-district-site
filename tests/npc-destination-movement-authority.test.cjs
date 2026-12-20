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
  stepExit(dt,speed,current){hit('step');if(typeof current==='function'&&current())hit('physical-write');},observeArrival(){hit('arrival');return {identity:destinationIdentity};},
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

test('pump passes live movement permission into the physical step, including a reentrant stop',async()=>{
 for(const action of ['deny','stop']){
  const f=fixture();assert.equal(await f.pump.advance(.08,1),'crossing');
  f.events.length=0;f.hook(k=>{if(k==='step'){if(action==='deny')f.deny();else f.pump.requestStop();}});
  assert.equal(await f.pump.advance(.08,2),'blocked');
  assert.ok(f.events.includes('step'));assert.ok(!f.events.includes('physical-write'));assert.ok(!f.events.includes('receipt'));
 }
 const f=fixture();assert.equal(await f.pump.advance(.08,1),'crossing');
 assert.equal(await f.pump.advance(.08,2),'settling');assert.ok(f.events.includes('physical-write'));
});
test('physical destination step rechecks permission after collision, position and door callbacks',()=>{
 const start=source.indexOf('    function stepExit('),end=source.indexOf('    // The trusted scheduler must arm',start);
 assert.ok(start>=0&&end>start);
 for(const when of ['legacy','normal','denied','invalid','exception','position','door','collision']){
  const p={x:0,z:0},rec={node:{position:p}};
  let allowed=true,positions=0,doors=0;
  const checked=()=>{if(++positions===2&&when==='position')allowed=false;return {...p};};
  const door=()=>{if(++doors===2&&when==='door')allowed=false;return true;};
  const collision=()=>{if(when==='collision')allowed=false;return false;};
  const factory=new Function('rec','checkedPosition','exitOpen','blocked','observe','near',
   "let authorized=true,stepping=false,invalidMotion=false,goal={x:1,z:0},axis='x',end='hi',scope={to:'q'},solids=[],movement={arrived:false};const close=()=>{};"+source.slice(start,end)+";return stepExit;");
  const step=factory(rec,checked,door,collision,()=>({...p}),(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)<1e-9);
  const policy=when==='legacy'?undefined:when==='invalid'?null:when==='exception'?()=>{throw Error('test');}:()=>allowed&&when!=='denied';
  const result=step(.08,2,policy),moves=when==='legacy'||when==='normal';
  assert.equal(p.x,moves ? .12 : 0,when);assert.equal(p.z,0,when);assert.equal(!!result,moves,when);
 }
});
