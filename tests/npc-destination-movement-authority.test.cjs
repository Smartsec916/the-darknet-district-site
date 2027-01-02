'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const source=require('node:fs').readFileSync(require.resolve('../void-runner/ncz-npc-destination.js'),'utf8');
const a=source.indexOf(' function createReservedDestinationTransfer('),b=source.indexOf(' // Renderer-side scene evidence',a);
assert.ok(a>=0&&b>a);
const body=source.slice(a,b);
function fixture({legacy=false,invalid=false,scopeSession=null,scopeRegistry=null,movementPolicy=null}={}){
 const session=scopeSession||{},actor='iris',identity={},sourceController={},destinationIdentity={},registry=scopeRegistry||{},controller={},proof={},receipt={},settlement={},successor={};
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
  ...(legacy?{}:{movementCurrent:invalid?null:()=>{policyCalls++;return movementPolicy?movementPolicy():allowed;}})});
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

 // Cross-module contract: the real completed-mount lifecycle supplies a
 // revocable, exact-generation permission to the real destination pump.
 // This fixture is intentionally not the production scheduler or renderer.
 const O=require('../void-runner/ncz-npc-ownership.js');
 function completedMountFixture(){
  const session={},registry={retainSettled(){},observe(){},dispose(){},retainedOwner(){}};
  let allowed=true;
  const life=O.createStreetOwnershipLifecycle({createDestinationRegistry:()=>registry,
   authorizeCompletedMount:()=>allowed});
  function mount(){
   let disposed=false,options;
   const made={isGateSourceDisposed:()=>disposed,disposedGateSourcesPending:()=>false,reconcileDisposedGateSources(){}};
   const pair=life.mountPair('pilot',session,o=>{options=o;return {made,dispose(){disposed=true;}};});
   return {pair,read:options.readCompletedMountGeneration,authorize:()=>life.authorizeMountedPair(pair,{})};
  }
  return {session,registry,mount,deny:()=>allowed=false,allow:()=>allowed=true};
 }
 test('real completed mount revocation during pump preparation blocks exit',async()=>{
  const l=completedMountFixture(),m=l.mount();
  assert.equal(m.read(),null);
  const g=m.authorize();assert.ok(g);
  const f=fixture({scopeSession:l.session,scopeRegistry:l.registry,movementPolicy:()=>m.read()===g.generation});
  let resolve;f.prepare(new Promise(r=>resolve=r));
  const work=f.pump.advance(.08,1);assert.equal(f.pump.status(),'preparing');
  l.deny();resolve(f.mount);assert.equal(await work,'blocked');
  assert.equal(m.read(),null);assert.ok(f.events.includes('close'));assert.ok(!f.events.includes('authorize'));
  m.pair.dispose();
 });
 test('replacement completed mount cannot revive an old generation-bound pump',async()=>{
  const l=completedMountFixture(),m=l.mount(),g=m.authorize();assert.ok(g);
  const old=fixture({scopeSession:l.session,scopeRegistry:l.registry,movementPolicy:()=>m.read()===g.generation});
  m.pair.dispose();const next=l.mount(),n=next.authorize();assert.ok(n);assert.ok(n.generation>g.generation);
  assert.equal(m.read(),null);assert.equal(next.read(),n.generation);
  assert.equal(await old.pump.advance(.08,1),'blocked');assert.deepEqual(old.events,['revoke']);assert.equal(old.reads(),0);
  const fresh=fixture({scopeSession:l.session,scopeRegistry:l.registry,movementPolicy:()=>next.read()===n.generation});
  assert.equal(await fresh.pump.advance(.08,1),'crossing');
  next.pair.dispose();
 });
 test('real completed mount revocation after receipt consumption preserves settlement',async()=>{
  const l=completedMountFixture(),m=l.mount(),g=m.authorize();assert.ok(g);
  const f=fixture({scopeSession:l.session,scopeRegistry:l.registry,movementPolicy:()=>m.read()===g.generation});
  assert.equal(await f.pump.advance(.08,1),'crossing');
  assert.equal(await f.pump.advance(.08,2),'settling');
  l.deny();assert.equal(m.read(),null);
  const reads=f.policyCalls();assert.equal(f.pump.requestStop(),false);
  f.complete();assert.equal(await f.pump.advance(.08,3),'retained');
  assert.equal(f.pump.retainedOwner(),f.successor);assert.equal(f.policyCalls(),reads);
  assert.ok(!f.events.includes('close'));m.pair.dispose();
 });

 // Temporary door/collision waits must not be treated as loss of mount
 // ownership. Exercise actual physical stepExit and real mount generation.
 function physicalWaitFixture(){
  const l=completedMountFixture(),m=l.mount(),g=m.authorize();
  assert.ok(g);
  const p={x:0,z:0},rec={node:{position:p}};
  let open=false,obstructed=false;
  const start=source.indexOf('    function stepExit('),end=source.indexOf('    // The trusted scheduler must arm',start);
  assert.ok(start>=0&&end>start);
  const factory=new Function('rec','checkedPosition','exitOpen','blocked','observe','near',
   "let authorized=true,stepping=false,invalidMotion=false,goal={x:1,z:0},axis='x',end='hi',scope={to:'q'},solids=[],movement={arrived:false};const close=()=>{};"+source.slice(start,end)+";return stepExit;");
  const observe=()=>({...p});
  const step=factory(rec,observe,()=>open,()=>obstructed,observe,(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)<1e-9);
  return {l,m,g,p,step:()=>step(.08,2,()=>m.read()===g.generation),open:()=>{open=true;},block:()=>{obstructed=true;},clear:()=>{obstructed=false;}};
 }
 test('temporary door and collision waits preserve the same live completed-mount grant',()=>{
  const f=physicalWaitFixture();
  assert.equal(f.step(),null);assert.equal(f.p.x,0);assert.equal(f.m.read(),f.g.generation);
  f.open();f.block();assert.equal(f.step(),null);assert.equal(f.p.x,0);
  assert.equal(f.m.read(),f.g.generation);
  f.clear();assert.ok(f.step());assert.equal(f.p.x,.12);
  assert.equal(f.m.read(),f.g.generation);f.m.pair.dispose();
 });
 test('permanent mount revocation during a temporary wait cannot be revived by clearing the obstacle',()=>{
  const f=physicalWaitFixture();
  assert.equal(f.step(),null);assert.equal(f.p.x,0);
  f.l.deny();assert.equal(f.m.read(),null);
  f.l.allow();f.open();f.clear();
  assert.equal(f.step(),null);assert.equal(f.p.x,0);assert.equal(f.m.read(),null);
  f.m.pair.dispose();
 });

test('physical destination step uses a supplied swept adapter and pauses at an intermediate corner',()=>{
 const {createDestinationCollision}=require('../void-runner/ncz-npc-destination.js');
 const {blocked,blockedSegment}=require('../void-runner/exploration-controller.js');
 const door={id:'gate',door:true,open:true,position:[1,1,0],size:[.3,2,2]};
 const prop={id:'corner',position:[3,1,3],size:[.24,2,.24]};
 const layout={area:'street',quarter:'q',bounds:[10,10],solids:[{...door,open:false},prop]};
 const solids=[{...door}],Q={valid:q=>q==='q',inQuarter:(q,x,z)=>q==='q'&&Math.abs(x)<8&&Math.abs(z)<8,solids:()=>[{...door,open:false}]};
 const collision=createDestinationCollision({Q,layoutFor:()=>layout,collision:blocked,sweep:blockedSegment});
 const p={x:2.48,z:2.54},rec={node:{position:p}};
 const start=source.indexOf('    function stepExit('),end=source.indexOf('    // The trusted scheduler must arm',start);
 const factory=new Function('rec','checkedPosition','exitOpen','blocked','observe','near','solids',
  "let authorized=true,stepping=false,invalidMotion=false,goal={x:2.54,z:2.48},axis='x',end='hi',scope={to:'q'},movement={arrived:false};const close=()=>{};"+source.slice(start,end)+";return stepExit;");
 const observe=()=>({...p}),step=factory(rec,observe,()=>true,collision,observe,(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)<1e-9,solids);
 assert.equal(collision(p.x,p.z,{quarter:'q',solids}),false);
 assert.equal(collision(2.54,2.48,{quarter:'q',solids}),false);
 assert.equal(step(.08,2,()=>true),null);assert.deepEqual(p,{x:2.48,z:2.54});
 layout.solids.pop();assert.ok(step(.08,2,()=>true));assert.deepEqual(p,{x:2.54,z:2.48});
});
test('supplied sweep is bounded and cannot degrade to endpoint validation during the same step',()=>{
 for(const mode of ['valid','invalid','removed','denied']){
  const p={x:0,z:0},rec={node:{position:p}},observe=()=>({...p});
  let calls=0,endpoint=0;
  const collision=()=>{endpoint++;return false;};
  collision.segment=mode==='invalid'?null:(a,b)=>{calls++;assert.ok(Math.hypot(a.x-b.x,a.z-b.z)<=.100001);if(mode==='removed')delete collision.segment;return mode==='denied';};
  const start=source.indexOf('    function stepExit('),end=source.indexOf('    // The trusted scheduler must arm',start);
  const factory=new Function('rec','checkedPosition','exitOpen','blocked','observe','near',
   "let authorized=true,stepping=false,invalidMotion=false,goal={x:1,z:0},axis='x',end='hi',scope={to:'q'},solids=[],movement={arrived:false};const close=()=>{};"+source.slice(start,end)+";return stepExit;");
  const step=factory(rec,observe,()=>true,collision,observe,(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)<1e-9);
  assert.equal(!!step(.08,2,()=>true),mode==='valid',mode);
  assert.equal(p.x,mode==='valid'?.1:0,mode);assert.equal(endpoint,0,mode);assert.equal(calls,mode==='invalid'?0:1,mode);
 }
});

test('isolated physical movement retains its exact collision provider between frames, including waits',()=>{
 for(const firstBlocked of [false,true]){
  for(const replacement of ['removed','substituted']){
   const p={x:0,z:0},rec={node:{position:p}},observe=()=>({...p});
   let endpoint=0,other=0,denied=firstBlocked;
   const collision=()=>{endpoint++;return false;};
   const retained=()=>denied;
   collision.segment=retained;
   const start=source.indexOf('    function stepExit('),end=source.indexOf('    // The trusted scheduler must arm',start);
   const factory=new Function('rec','checkedPosition','exitOpen','blocked','observe','near',
    "let authorized=true,stepping=false,invalidMotion=false,goal={x:1,z:0},axis='x',end='hi',scope={to:'q'},solids=[],movement={arrived:false};const close=()=>{};"+source.slice(start,end)+";return stepExit;");
   const step=factory(rec,observe,()=>true,collision,observe,(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)<1e-9);
   assert.equal(!!step(.08,2,()=>true),!firstBlocked);
   const previous=p.x;
   denied=false;
   if(replacement==='removed')delete collision.segment;else collision.segment=()=>{other++;return false;};
   assert.equal(step(.08,2,()=>true),null);
   assert.equal(p.x,previous);assert.equal(endpoint,0);assert.equal(other,0);
   collision.segment=retained;
   assert.ok(step(.08,2,()=>true));assert.ok(Math.abs(p.x-previous-.1)<1e-9);
  }
 }
});

test('physical destination step refuses stale actor or position after final movement permission callback',()=>{
 for(const mode of ['normal','displace','replace-position','replace-node','closed','owner']){
  const p={x:0,z:0},node={position:p},rec={node},observe=()=>({...rec.node.position});
  let calls=0;
  const policy=()=>{
   if(++calls===2){
    if(mode==='displace')p.x=.05;
    else if(mode==='replace-position')node.position={x:0,z:0};
    else if(mode==='replace-node')rec.node={position:{x:0,z:0}};
    else if(mode==='closed')rec.closed=true;
    else if(mode==='owner')rec.owner={};
   }
   return true;
  };
  const start=source.indexOf('    function stepExit('),end=source.indexOf('    // The trusted scheduler must arm',start);
  assert.ok(start>=0&&end>start);
  const factory=new Function('rec','checkedPosition','exitOpen','blocked','observe','near',
   "let authorized=true,stepping=false,invalidMotion=false,goal={x:1,z:0},axis='x',end='hi',scope={to:'q'},solids=[],movement={arrived:false};const close=()=>{};"+source.slice(start,end)+";return stepExit;");
  const step=factory(rec,observe,()=>true,()=>false,observe,(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)<1e-9);
  assert.equal(!!step(.08,2,policy),mode==='normal',mode);
  const expected=mode==='normal'?.12:mode==='displace'?.05:0;
  assert.equal(rec.node.position.x,expected,mode);
  assert.equal(rec.node.position.z,0,mode);
  assert.equal(p.x,expected,mode);
 }
});

test('physical destination step pauses if the final permission callback closes the exit and resumes when reopened',()=>{
 for(const swept of [false,true]){
  const p={x:0,z:0},rec={node:{position:p}},observe=()=>({...p});
  let open=true,calls=0;
  const collision=()=>false;
  if(swept)collision.segment=()=>false;
  const start=source.indexOf('    function stepExit('),end=source.indexOf('    // The trusted scheduler must arm',start);
  assert.ok(start>=0&&end>start);
  const factory=new Function('rec','checkedPosition','exitOpen','blocked','observe','near',
   "let authorized=true,stepping=false,invalidMotion=false,goal={x:1,z:0},axis='x',end='hi',scope={to:'q'},solids=[],movement={arrived:false};const close=()=>{};"+source.slice(start,end)+";return stepExit;");
  const step=factory(rec,observe,()=>open,collision,observe,(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)<1e-9);
  assert.equal(step(.08,2,()=>{if(++calls===2)open=false;return true;}),null);
  assert.equal(calls,2);assert.equal(p.x,0);assert.equal(p.z,0);
  open=true;assert.ok(step(.08,2,()=>true));assert.equal(p.x,swept?.1:.12);assert.equal(p.z,0);
 }
});

test('physical destination step rejects private solid changes after clearance and retries on a fresh frame',()=>{
 for(const swept of [false,true]){
  for(const change of ['insert','move','resize','close']){
   const p={x:0,z:0},rec={node:{position:p}},observe=()=>({...p});
   const obstacle={id:'other-solid',position:[3,1,0],size:[1,2,1],open:true};
   const solids=[obstacle];
   const collision=()=>solids.length!==1||obstacle.position[0]!==3||obstacle.size[0]!==1||!obstacle.open;
   if(swept)collision.segment=collision;
   const start=source.indexOf('    function stepExit('),end=source.indexOf('    // The trusted scheduler must arm',start);
   assert.ok(start>=0&&end>start);
   const factory=new Function('rec','checkedPosition','exitOpen','blocked','observe','near','solids',
    "let authorized=true,stepping=false,invalidMotion=false,goal={x:1,z:0},axis='x',end='hi',scope={to:'q'},movement={arrived:false};const close=()=>{};"+source.slice(start,end)+";return stepExit;");
   const step=factory(rec,observe,()=>true,collision,observe,(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)<1e-9,solids);
   let calls=0;
   assert.equal(step(.08,2,()=>{
    if(++calls===2){
     if(change==='insert')solids.push({id:'new-solid',position:[.05,1,0],size:[.1,2,1]});
     else if(change==='move')obstacle.position[0]=.05;
     else if(change==='resize')obstacle.size[0]=8;
     else obstacle.open=false;
    }
    return true;
   }),null,change);
   assert.equal(calls,2);assert.deepEqual(p,{x:0,z:0});
   solids.splice(1);obstacle.position[0]=3;obstacle.size[0]=1;obstacle.open=true;
   assert.ok(step(.08,2,()=>true));assert.equal(p.x,swept?.1:.12);
  }
 }
});

test('physical destination step consumes current authored collision evidence after permission callbacks',()=>{
 const {createDestinationCollision}=require('../void-runner/ncz-npc-destination.js');
 const {blocked,blockedSegment}=require('../void-runner/exploration-controller.js');
 const start=source.indexOf('    function stepExit('),end=source.indexOf('    // The trusted scheduler must arm',start);
 for(const swept of [false,true])for(const change of ['none','insert','move','resize','close','replace','revoke','swap-validator']){
  const p={x:0,z:0},rec={node:{position:p}},observe=()=>({...p});
  const gate={id:'g',gate:'north',door:true,open:true,position:[3,1,0],size:[.3,2,1]};
  const copy=s=>({...s,position:[...s.position],size:[...s.size]});
  const authored=[copy(gate)],solids=[copy(gate)];
  const obstacle={id:'street-prop',position:[3,1,0],size:[.2,2,1],open:change==='close'};
  let layout={area:'street',quarter:'q',bounds:[10,10],solids:[copy(gate),obstacle]};
  if(change==='close')obstacle.position[0]=.05;
  const Q={valid:q=>q==='q',inQuarter:(q,x,z)=>q==='q'&&Math.abs(x)<=8&&Math.abs(z)<=8,solids:()=>authored.map(copy)};
  const check=createDestinationCollision({Q,layoutFor:()=>layout,collision:blocked,sweep:blockedSegment});
  if(!swept)delete check.segment;
  const original=check.clearanceCurrent;
  const factory=new Function('rec','checkedPosition','exitOpen','blocked','observe','near','solids',
   "let authorized=true,stepping=false,invalidMotion=false,goal={x:1,z:0},axis='x',end='hi',scope={to:'q'},movement={arrived:false};const close=()=>{};"+source.slice(start,end)+";return stepExit;");
  const step=factory(rec,observe,()=>true,check,observe,(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)<1e-9,solids);
  let calls=0;
  const value=step(.08,2,()=>{if(++calls===2){
   if(change==='insert')layout.solids.push({id:'inserted',position:[.05,1,0],size:[.1,2,1]});
   if(change==='move')obstacle.position[0]=.05;
   if(change==='resize')obstacle.size[0]=8;
   if(change==='close')obstacle.open=false;
   if(change==='replace')layout={...layout,solids:[copy(gate),{id:'new',position:[.05,1,0],size:[.1,2,1]}]};
   if(change==='revoke')return false;
   if(change==='swap-validator')check.clearanceCurrent=()=>true;
  }return true;});
  const expected=change==='none';
  assert.equal(!!value,expected,change);assert.equal(p.x,expected?(swept?.1:.12):0,change);assert.equal(calls,2);
  // A new safe frame may retry, but cannot reuse the previous clearance.
  if(!expected){
   layout={area:'street',quarter:'q',bounds:[10,10],solids:[copy(gate)]};
   check.clearanceCurrent=original;
   assert.ok(step(.08,2,()=>true),change);assert.equal(p.x,swept?.1:.12);
  }
 }
});

test('destination collision evidence is exact-request, single-use and invalidated by denied clearance',()=>{
 const {createDestinationCollision}=require('../void-runner/ncz-npc-destination.js');
 const {blocked,blockedSegment}=require('../void-runner/exploration-controller.js');
 const gate={id:'g',gate:'north',door:true,open:true,position:[3,1,0],size:[.3,2,1]};
 const copy=s=>({...s,position:[...s.position],size:[...s.size]});
 const solids=[copy(gate)],context={quarter:'q',solids};
 const Q={valid:q=>q==='q',inQuarter:q=>q==='q',solids:()=>[copy(gate)]};
 const check=createDestinationCollision({Q,layoutFor:()=>({area:'street',quarter:'q',bounds:[10,10],solids:[copy(gate)]}),collision:blocked,sweep:blockedSegment});
 assert.equal(check(0,0,context),false);
 assert.equal(check.clearanceCurrent({...context}),false);
 assert.equal(check.clearanceCurrent(context),true);
 assert.equal(check.clearanceCurrent(context),false);
 assert.equal(check.segment({x:0,z:0},{x:.1,z:0},context),false);
 assert.equal(check.segment({x:0,z:0},{x:1,z:0},context),true);
 assert.equal(check.clearanceCurrent(context),false);
});
