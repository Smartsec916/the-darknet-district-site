'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const modules=['ncz-npc-ownership.js','ncz-npc-destination.js'];
test('game bootstrap loads each NPC travel foundation once before gate transit',()=>{
 const html=read('void-runner.html');
 assert.equal(read('static/void-runner.html'),html,'both checked-in game entrypoints must match');
 const scripts=[...html.matchAll(/<script type="text\/tdd-game" src="([^"]+)"><\/script>/g)].map(m=>m[1]);
 const transit=scripts.indexOf('void-runner/ncz-gate-transit.js');
 assert.ok(transit>=2);
 assert.deepEqual(scripts.slice(transit-2,transit),modules.map(n=>'void-runner/'+n));
 for(const n of modules)assert.equal(scripts.filter(s=>s==='void-runner/'+n).length,1);
});
test('browser-loaded travel foundations only expose factories; loading does not mount or move actors',()=>{
 const context=vm.createContext({});
 for(const n of modules)vm.runInContext(read('void-runner/'+n),context,{filename:n});
 assert.deepEqual(Object.keys(context).sort(),['VoidNpcDestination','VoidNpcOwnership']);
 assert.equal(typeof context.VoidNpcDestination.createDestinationMount,'function');
 assert.equal(typeof context.VoidNpcOwnership.createOwnershipLedger,'function');
 const ledger=context.VoidNpcOwnership.createOwnershipLedger();
 assert.equal(ledger.read('test','test'),null);
});

const gatePolicyKeys=['actorHandoffContext','actorEntryAllowed','actorScanAllowed','onActorSourceScanComplete','actorSettlementVerified','actorRetiredSettlementAllowed'];
function gateFixture(){
 const calls=[],policy=Object.fromEntries(gatePolicyKeys.map(key=>[key,function(request){calls.push([key,request,this]);return request;}]));
 let mount={gateSourcePolicy:()=>policy};
 const bridge=require('../void-runner/ncz-gate-transit.js').createMountedGatePolicyBridge(()=>mount);
 return {policy,bridge,calls,get mount(){return mount;},set mount(v){mount=v;}};
}
test('browser gate bridge is absent by default and rejects incomplete driver bundles',()=>{
 const f=gateFixture();f.mount=null;
 for(const key of gatePolicyKeys)assert.equal(f.bridge[key],undefined);
 f.mount={gateSourcePolicy:()=>({actorHandoffContext:()=>({})})};
 for(const key of gatePolicyKeys)assert.equal(f.bridge[key],undefined);
});
test('browser gate bridge dispatches all six trusted callbacks without copying or replacing evidence',()=>{
 const f=gateFixture(),proof=Object.freeze({});
 for(const key of gatePolicyKeys){assert.equal(f.bridge[key](proof),proof);assert.deepEqual(f.calls.at(-1),[key,proof,f.policy]);}
 const deps=Object.defineProperties({},Object.getOwnPropertyDescriptors(f.bridge));
 f.mount=null;
 for(const key of gatePolicyKeys)assert.equal(deps[key],undefined);
});
test('captured gate callback denies mount replacement, callback replacement and in-call invalidation',()=>{
 for(const key of gatePolicyKeys){
  const f=gateFixture(),request={},saved=f.bridge[key];f.mount={gateSourcePolicy:()=>f.policy};assert.equal(saved(request),false);assert.equal(f.calls.length,0);
  const g=gateFixture(),previous=g.bridge[key];g.policy[key]=()=>true;assert.equal(previous(request),false);
  const h=gateFixture();h.policy[key]=()=>{h.mount=null;return true;};assert.equal(h.bridge[key](request),false);
 }
});
test('mounted scheduler exposes its driver only in the exact authenticated street scope',()=>{
 const source=read('void-runner/npc-made.js'),a=source.indexOf('  function gateSourcePolicy(){'),b=source.indexOf('  function sourceSuppressed(id){',a);
 assert.ok(a>=0&&b>a);
 const self={},user={uid:'pilot'},where={scene:'street',quarter:'avenue'},district={quarter:'avenue',gates:{quarter:'avenue'},streetPair:{made:self}};
 const root={VoidBabylon:{district}},location={id:'neochinatown',area:'street',quarter:'avenue'},policy={};
 let current=true;
 const get=new Function('root','where','self','mountedUser','mountedAccount','sourceOwnership','retirementScopeCurrent','wl',source.slice(a,b)+'return gateSourcePolicy;');
 const fn=get(root,where,self,user,'pilot',policy,()=>current,()=>location);
 assert.equal(fn(),policy);current=false;assert.equal(fn(),null);current=true;
 user.uid='other';assert.equal(fn(),null);user.uid='pilot';district.streetPair.made={};assert.equal(fn(),null);
 district.streetPair.made=self;location.quarter='port';assert.equal(fn(),null);location.quarter='avenue';district.gates.quarter='port';assert.equal(fn(),null);
 assert.equal(get(root,where,self,user,'pilot',null,()=>true,()=>location)(),null);
});
test('game browser wiring keeps dynamic policy getters and does not create an autonomous driver',()=>{
 const gate=read('void-runner/ncz-gate-transit.js'),made=read('void-runner/npc-made.js');
 assert.ok(gate.includes('const mountedPolicies=createMountedGatePolicyBridge('));
 assert.ok(gate.includes('Object.getOwnPropertyDescriptors(mountedPolicies)'));
 assert.ok(made.includes('restoreSource,gateSourcePolicy,dispose()'));
 assert.ok(made.includes('sourceOwnership=null'));
});

function streetPairMountFixture({missing=false,failMade=false,failDispose=false}={}){
 const source=read('void-runner/npc-made.js'),a=source.indexOf('(function wrap(){'),b=source.indexOf(' // the inside of Milked',a);
 assert.ok(a>=0&&b>a);
 const calls=[],options={where:{scene:'street',quarter:'avenue'},sourceLedger:{},sourceGeneration:3};
 const pair={tick(dt){calls.push(['pair tick',dt]);},dispose(){calls.push(['pair dispose']);}};
 const made={tick(dt){calls.push(['made tick',dt]);},dispose(){calls.push(['made dispose']);if(failDispose)throw Error('made disposal');}};
 const root={VoidStreetPair:{start(o){calls.push(['pair start',o]);return missing?null:pair;}}};
 const start=o=>{calls.push(['made start',o]);if(failMade)throw Error('made mount');return made;};
 const install=new Function('root','start',source.slice(a,b));
 install(root,start);install(root,start);
 return {calls,options,pair,made,root};
}
test('failed street pair construction must not start an orphaned made-NPC scheduler',()=>{
 const f=streetPairMountFixture({missing:true});
 assert.equal(f.root.VoidStreetPair.start(f.options),null);
 assert.deepEqual(f.calls,[['pair start',f.options]]);
});
test('trusted mount options reach the exact scheduler once and disposal precedes the base pair',()=>{
 const f=streetPairMountFixture(),p=f.root.VoidStreetPair.start(f.options);
 assert.equal(p,f.pair);assert.equal(p.made,f.made);
 assert.equal(f.calls[0][1],f.options);assert.equal(f.calls[1][1],f.options);
 p.tick(.08);p.dispose();
 assert.deepEqual(f.calls,[['pair start',f.options],['made start',f.options],['pair tick',.08],['made tick',.08],['made dispose'],['pair dispose']]);
});
test('failed made mount leaves original pair usable and failed made disposal still cleans base pair',()=>{
 const f=streetPairMountFixture({failMade:true}),p=f.root.VoidStreetPair.start(f.options);
 assert.equal(p,f.pair);assert.equal(p.made,undefined);p.tick(.08);p.dispose();
 assert.deepEqual(f.calls.map(x=>x[0]),['pair start','made start','pair tick','pair dispose']);
 const g=streetPairMountFixture({failDispose:true}),q=g.root.VoidStreetPair.start(g.options);
 q.dispose();assert.deepEqual(g.calls.map(x=>x[0]),['pair start','made start','made dispose','pair dispose']);
});

function interiorMountFixture(source,{missing=false,failMade=false,failDispose=false}={}){
 const a=source.indexOf('(function wrapMilked(){'),b=source.indexOf(' // TALK TO <NAME>',a);
 assert.ok(a>=0&&b>a);
 const calls=[],options={scene:{},parent:{},where:{scene:'ignored'}};
 const root={VoidMadeNPCs:{}};
 for(const key of ['VoidMilked','VoidCorporate','VoidTemple']){
  root[key]={build(o){calls.push(['base build',key,o]);return missing?null:{
   tick(t){calls.push(['base tick',key,t]);return key;},
   dispose(){calls.push(['base dispose',key]);return key;}
  };}};
 }
 const start=o=>{calls.push(['made start',o]);if(failMade)throw Error('made mount');return {
  tick(dt){calls.push(['made tick',dt]);},
  dispose(){calls.push(['made dispose']);if(failDispose)throw Error('made disposal');}
 };};
 const install=new Function('root','start','performance',source.slice(a,b));
 install(root,start,{now:()=>1000});install(root,start,{now:()=>1000});
 return {root,calls,options};
}
for(const [key,sceneId] of [['VoidMilked','milked'],['VoidCorporate','corporate'],['VoidTemple','temple']]){
 test(sceneId+' failed base mount cannot start an orphaned made-NPC scheduler',()=>{
  const f=interiorMountFixture(read('void-runner/npc-made.js'),{missing:true});
  assert.equal(f.root[key].build(f.options),null);
  assert.deepEqual(f.calls,[['base build',key,f.options]]);
 });
 test(sceneId+' preserves exact scene options, tick order and cleanup after made disposal failure',()=>{
  const f=interiorMountFixture(read('void-runner/npc-made.js'),{failDispose:true});
  const h=f.root[key].build(f.options);assert.ok(h.made);
  assert.deepEqual(f.calls[1],['made start',{...f.options,where:{scene:sceneId}}]);
  assert.equal(h.tick(2),key);assert.equal(h.dispose(),key);
  assert.deepEqual(f.calls.map(x=>x[0]),['base build','made start','base tick','made tick','made dispose','base dispose']);
  const g=interiorMountFixture(read('void-runner/npc-made.js'),{failMade:true});
  const q=g.root[key].build(g.options);assert.equal(q.made,undefined);
  assert.equal(q.tick(2),key);assert.equal(q.dispose(),key);
  assert.deepEqual(g.calls.map(x=>x[0]),['base build','made start','base tick','base dispose']);
 });
}

/* Exercise the actual street sync and pre-registration allocation boundary.
 * Stub scene assets, not the ledger or the production admission guard. */
function gateSpawnFixture({shared=true,street=true,ready=true,readFails=false}={}){
 const source=read('void-runner/npc-made.js'),a=source.indexOf('  function gateSpawnBlocked('),b=source.indexOf('  function arrive(');
 const end=source.indexOf('n.metadata=',b),s=source.indexOf('  function sync(){'),e=source.indexOf('  function tick(dt)',s);
 assert.ok(b>=0&&end>b&&s>=0&&e>s);
 const guard=a>=0?source.slice(a,b):'';
 const {createOwnershipLedger}=require('../void-runner/ncz-npc-ownership.js');
 const ledger=createOwnershipLedger(),session={},user={uid:'pilot'},character={model:'monk-model'};
 let currentSession=session,currentUser=user,onAllocate=()=>{};
 const allocated=[],asked=[],people=new Map();
 const env={
  root:{},where:{scene:street?'street':'temple',quarter:'avenue'},sourceLedger:shared?(readFails?{read(){throw Error('ledger unavailable');}}:ledger):null,
  mountedAccount:'pilot',mountedUser:user,mountedSession:session,
  retirementScopeCurrent:()=>currentSession===session&&currentUser===user,
  sessionNow:()=>currentSession,userNow:()=>currentUser,
  A:{instance(){const n={enabled:true,disposed:false,setEnabled(v){this.enabled=v;},dispose(){this.disposed=true;}};allocated.push(n);onAllocate();return n;}},
  parent:{},scenePlan:p=>p,cache:()=>null,retired:new Map(),clearRetiredSources:()=>{},wl:()=>null,
  chars:()=>({monk:character}),camNow:()=>null,people,sourceSuppressed:()=>false,gatePinned:()=>false,
  present:()=>true,atHome:()=>false,inView:()=>false,leave:id=>people.delete(id),
  HERE:new Set(['street']),planOf:()=>({mode:'stay',area:'street',x:1,z:2}),areaOfPlan:p=>p.area,
  away:new Set(),seenAt:()=>false,has:()=>ready,ask:m=>asked.push(m),items:new Map(),itemFor:()=>null,nameCards:()=>{}
 };
 const make=new Function('env','const {'+Object.keys(env).join(',')+'}=env;'+guard+source.slice(b,end)+'return n;}'+source.slice(s,e)+'return {sync,arriveProbe:arrive};');
 const f=make(env);
 return {...f,allocated,asked,ledger,session,user,owner:(ownerSession=session)=>ledger.register({account:'pilot',actor:'monk',session:ownerSession,generation:1,leg:1,quarter:'oldtown',identity:{},controller:{}}),
  replaceSession:()=>{currentSession={};},onAllocate:fn=>{onAllocate=fn;}};
}
test('new street mount does not duplicate a retained NPC and admits it only after ledger release',()=>{
 const f=gateSpawnFixture(),owner=f.owner();assert.ok(owner);
 f.sync();assert.equal(f.allocated.length,0);assert.equal(f.ledger.read('pilot','monk'),owner);
 assert.equal(f.ledger.invalidate(owner),true);
 f.sync();assert.equal(f.allocated.length,1);
});
test('a retained owner from a previous session blocks model requests until exact cleanup',()=>{
 const f=gateSpawnFixture({ready:false}),owner=f.owner({});assert.ok(owner);
 f.sync();assert.deepEqual(f.asked,[]);
 assert.equal(f.ledger.invalidate(owner),true);f.sync();assert.deepEqual(f.asked,['monk-model']);
});
test('ordinary non-travel street and interior spawns remain unchanged',()=>{
 for(const options of [{shared:false},{street:false}]){
  const f=gateSpawnFixture(options);assert.ok(f.owner());f.sync();assert.equal(f.allocated.length,1);
 }
});
test('injected street ledger fails closed on invalid session, account or read error',()=>{
 const a=gateSpawnFixture();a.replaceSession();a.sync();assert.equal(a.allocated.length,0);
 const b=gateSpawnFixture();b.user.uid='other';b.sync();assert.equal(b.allocated.length,0);
 const c=gateSpawnFixture({readFails:true});c.sync();assert.equal(c.allocated.length,0);
});
test('pre-registration allocation refuses an already owned actor even without a sync poll',()=>{
 const f=gateSpawnFixture();assert.ok(f.owner());assert.equal(f.arriveProbe('monk',{model:'monk-model'},{}),null);
 assert.equal(f.allocated.length,0);
});
test('ownership appearing during model instantiation disables and disposes the duplicate before registration',()=>{
 const f=gateSpawnFixture();f.onAllocate(()=>assert.ok(f.owner()));f.sync();
 assert.equal(f.allocated.length,1);assert.equal(f.allocated[0].enabled,false);assert.equal(f.allocated[0].disposed,true);
 assert.ok(f.ledger.read('pilot','monk'));
});


/* A trusted runtime owner retains disposed schedulers independently of the
 * player district, without granting the next mount automatic acquisition. */
function ownershipLifecycleFixture(){
 const {createStreetOwnershipLifecycle}=require('../void-runner/ncz-npc-ownership.js');
 const life=createStreetOwnershipLifecycle(),session={},otherSession={};
 const mount=()=>{let disposed=false,pending=true,fail=false,calls=0;
  return {isGateSourceDisposed:()=>disposed,disposedGateSourcesPending:()=>pending,
   reconcileDisposedGateSources(){calls++;if(fail)throw Error('scanner unavailable');},
   dispose(){disposed=true;},clear(){pending=false;},fail(v){fail=v;},calls:()=>calls};};
 return {life,session,otherSession,mount};
}
test('street lifecycle admits one exact mount and does not enable automatic acquisition',()=>{
 const f=ownershipLifecycleFixture(),a=f.life.begin('pilot',f.session),m=f.mount();
 assert.ok(a);assert.equal(a.options.sourceGeneration,null);
 assert.equal(f.life.begin('pilot',f.session),null);
 assert.equal(f.life.attach({...a},m),false);
 assert.equal(f.life.attach(a,m),true);assert.equal(f.life.abort(a),false);
 assert.equal(f.life.retire(a,m),false);assert.equal(f.life.retire(a,f.mount()),false);
 assert.equal(f.life.sweep(),0);assert.equal(m.calls(),0);
 m.dispose();assert.equal(f.life.retire(a,m),true);
 const b=f.life.begin('pilot',f.session);assert.ok(b);
 assert.equal(b.options.sourceLedger,a.options.sourceLedger);
 assert.equal(f.life.attach(b,m),false);assert.equal(f.life.abort(b),true);
});
test('street lifecycle preserves old account and session ownership until confirmed cleanup',()=>{
 const f=ownershipLifecycleFixture(),a=f.life.begin('pilot',f.session),m=f.mount(),ledger=a.options.sourceLedger;
 const owner=ledger.register({account:'pilot',actor:'monk',session:f.session,generation:1,leg:0,quarter:'avenue',identity:{},controller:{}});
 assert.ok(owner);assert.equal(f.life.attach(a,m),true);m.dispose();assert.equal(f.life.retire(a,m),true);
 const b=f.life.begin('other',f.otherSession);assert.ok(b);assert.equal(b.options.sourceLedger,ledger);
 assert.equal(ledger.read('other','monk'),null);assert.equal(ledger.read('pilot','monk'),owner);
 assert.equal(f.life.sweep(),0);assert.equal(f.life.retainedCount(),1);
 assert.equal(ledger.invalidate(owner),true);m.clear();
 assert.equal(f.life.sweep(),1);assert.equal(f.life.retainedCount(),0);
 assert.equal(f.life.sweep(),0);assert.equal(m.calls(),2);
 assert.equal(f.life.abort(b),true);
});
test('street lifecycle retains failed or uncertain recovery and refuses stale leases',()=>{
 const f=ownershipLifecycleFixture(),a=f.life.begin('pilot',f.session),m=f.mount();
 assert.equal(f.life.attach(a,m),true);m.dispose();assert.equal(f.life.retire(a,m),true);
 const b=f.life.begin('pilot',f.otherSession),n=f.mount();assert.ok(b);assert.equal(f.life.attach(b,n),true);
 assert.equal(f.life.retire(a,m),false);assert.equal(f.life.abort(a),false);
 m.fail(true);m.clear();assert.equal(f.life.sweep(),0);assert.equal(f.life.retainedCount(),1);
 m.fail(false);assert.equal(f.life.sweep(),1);assert.equal(f.life.retainedCount(),0);
 assert.equal(n.calls(),0);assert.equal(f.life.retire(b,n),false);
});
test('street lifecycle rejects invalid scope and refuses a scheduler that is already disposed',()=>{
 const f=ownershipLifecycleFixture();assert.equal(f.life.begin('',f.session),null);assert.equal(f.life.begin('pilot',null),null);
 const a=f.life.begin('pilot',f.session),m=f.mount();m.dispose();
 assert.equal(f.life.attach(a,m),false);assert.equal(f.life.attach(a,{}),false);assert.equal(f.life.abort(a),true);
 assert.equal(f.life.abort(a),false);assert.ok(f.life.begin('pilot',f.otherSession));
});

test('renderer-owned destination registry survives street replacement but not account or campaign changes',()=>{
 const {createStreetOwnershipLifecycle}=require('../void-runner/ncz-npc-ownership.js');
 const {createSessionDestinationRegistry}=require('../void-runner/ncz-npc-destination.js');
 const scopes=[],life=createStreetOwnershipLifecycle({createDestinationRegistry:s=>{scopes.push(s);return createSessionDestinationRegistry(s);}});
 const session={},otherSession={},a=life.begin('pilot',session);
 assert.ok(a.options.destinationRegistry);assert.equal(a.options.sourceGeneration,null);
 assert.equal(scopes.length,1);assert.equal(scopes[0].ledger,a.options.sourceLedger);
 assert.equal(life.abort(a),true);
 const b=life.begin('pilot',session);assert.equal(b.options.destinationRegistry,a.options.destinationRegistry);
 assert.equal(scopes.length,1);assert.equal(life.abort(b),true);
 const c=life.begin('other',session);assert.ok(c.options.destinationRegistry);
 assert.notEqual(c.options.destinationRegistry,a.options.destinationRegistry);assert.equal(life.abort(c),true);
 const d=life.begin('pilot',otherSession);assert.ok(d.options.destinationRegistry);
 assert.notEqual(d.options.destinationRegistry,a.options.destinationRegistry);
 assert.equal(scopes.length,3);assert.equal(life.abort(d),true);
});
test('street mount uses its trusted registry, not caller-supplied registry or generation',()=>{
 const {createStreetOwnershipLifecycle}=require('../void-runner/ncz-npc-ownership.js');
 const {createSessionDestinationRegistry}=require('../void-runner/ncz-npc-destination.js');
 const life=createStreetOwnershipLifecycle({createDestinationRegistry:createSessionDestinationRegistry}),session={};
 let seen,disposed=false;
 const m={isGateSourceDisposed:()=>disposed,disposedGateSourcesPending:()=>false,reconcileDisposedGateSources(){}};
 const start=o=>{seen=o;return {made:m,dispose(){disposed=true;}};};
 const fake={},pair=life.mountPair('pilot',session,start,{destinationRegistry:fake,sourceGeneration:12});
 assert.ok(seen.destinationRegistry);assert.notEqual(seen.destinationRegistry,fake);assert.equal(seen.sourceGeneration,null);
 const actual=seen.destinationRegistry;pair.dispose();
 const next=life.begin('pilot',session);assert.equal(next.options.destinationRegistry,actual);assert.equal(life.abort(next),true);
});
test('destination registry creation is nonreentrant and failure never enables acquisition',()=>{
 const {createStreetOwnershipLifecycle}=require('../void-runner/ncz-npc-ownership.js');
 const {createSessionDestinationRegistry}=require('../void-runner/ncz-npc-destination.js');
 const session={};let life,attempts=0;
 life=createStreetOwnershipLifecycle({createDestinationRegistry:s=>{
  attempts++;assert.equal(life.begin('pilot',session),null);
  if(attempts===1)throw Error('destination factory unavailable');
  return createSessionDestinationRegistry(s);
 }});
 const a=life.begin('pilot',session);assert.ok(a);assert.equal(a.options.destinationRegistry,null);assert.equal(a.options.sourceGeneration,null);
 assert.equal(life.abort(a),true);const b=life.begin('pilot',session);
 assert.ok(b.options.destinationRegistry);assert.equal(b.options.sourceGeneration,null);assert.equal(attempts,2);
 assert.equal(life.abort(b),true);
});
test('actual renderer binds the real registry factory to the authenticated street ledger',()=>{
 const source=read('void-runner/babylon-renderer.js'),a=source.indexOf('  let streetOwnership=null'),b=source.indexOf('  async function prepareRoom(',a);
 assert.ok(a>=0&&b>a);
 const ownership=require('../void-runner/ncz-npc-ownership.js'),destination=require('../void-runner/ncz-npc-destination.js');
 const state={},user={uid:'pilot'},root={VoidAccount:{user},VoidNpcOwnership:ownership,VoidNpcDestination:destination};
 let seen,disposed=false;
 root.VoidStreetPair={start(o){seen=o;disposed=false;return {made:{isGateSourceDisposed:()=>disposed,disposedGateSourcesPending:()=>false,reconcileDisposedGateSources(){}},dispose(){disposed=true;}};}};
 const engine={scenes:[]},scene={getEngine:()=>engine,isDisposed:false,transformNodes:[]};engine.scenes.push(scene);
 const builder={build:o=>o.startStreetPair?o.startStreetPair({scene,where:{scene:'street',quarter:'avenue'}}):null};
 const build=new Function('root','state','VoidNeoChinatown','performance','scene','engine',source.slice(a,b)+'return buildDistrictWithStreetOwnership;')(root,state,builder,{now:()=>0},scene,engine);
 const def={area:'street',quarter:'avenue'},p=build(def,{state});
 assert.ok(seen.destinationRegistry);assert.equal(seen.sourceGeneration,null);
 const registry=seen.destinationRegistry;p.dispose();const q=build(def,{state});
 assert.equal(seen.destinationRegistry,registry);q.dispose();
 root.VoidAccount.user=null;assert.equal(build(def,{state}),null);
});

function trustedMountFixture({policy,registry=true}={}){
 const {createStreetOwnershipLifecycle}=require('../void-runner/ncz-npc-ownership.js');
 const destination={retainSettled(){},observe(){},dispose(){},retainedOwner(){}};
 const life=createStreetOwnershipLifecycle({createDestinationRegistry:registry?()=>destination:undefined,authorizeDestinationMount:policy});
 const session={},evidence=()=>Object.freeze({register(){return true;},confirm(){return true;}});
 let seen=null;
 function mount(proof,{pending=false,fail=false,account='pilot',campaign=session}={}){
  let disposed=false,unresolved=pending;
  const made={isGateSourceDisposed:()=>disposed,disposedGateSourcesPending:()=>unresolved,reconcileDisposedGateSources(){}};
  const pair=life.mountPair(account,campaign,o=>{seen=o;if(fail)throw Error('start failed');return {made,dispose(){disposed=true;}};},
   {rendererSceneEvidence:proof,sourceGeneration:999,destinationRegistry:{}});
  return {pair,release:()=>{unresolved=false;}};
 }
 return {life,session,evidence,mount,seen:()=>seen,destination};
}
test('trusted street generation requires construction policy, exact evidence and literal approval',()=>{
 const denied=trustedMountFixture();denied.mount(denied.evidence());assert.equal(denied.seen().sourceGeneration,null);
 for(const policy of [()=>false,()=>1,()=>{throw Error('policy failed');}]){
  const f=trustedMountFixture({policy});f.mount(f.evidence());assert.equal(f.seen().sourceGeneration,null);
 }
 const noRegistry=trustedMountFixture({policy:()=>true,registry:false});noRegistry.mount(noRegistry.evidence());assert.equal(noRegistry.seen().sourceGeneration,null);
 let calls=0;const f=trustedMountFixture({policy:()=>{calls++;return true;}});
 for(const proof of [null,{},Object.freeze({register(){}})]){
  const m=f.mount(proof);assert.equal(f.seen().sourceGeneration,null);m.pair.dispose();
 }
 assert.equal(calls,0);
});
test('trusted street generations are scoped, monotonic and evidence cannot be reused',()=>{
 let f,proof,calls=0;
 f=trustedMountFixture({policy:o=>{
  calls++;assert.ok(Object.isFrozen(o));assert.equal(o.account,'pilot');assert.equal(o.session,f.session);
  assert.equal(o.destinationRegistry,f.destination);assert.equal(o.rendererSceneEvidence,proof);
  assert.equal(f.life.begin('pilot',f.session),null);return true;
 }});
 const ordinary=f.life.begin('pilot',f.session);assert.equal(ordinary.options.sourceGeneration,null);assert.equal(f.life.abort(ordinary),true);
 proof=f.evidence();const first=f.mount(proof);
 assert.equal(f.seen().sourceGeneration,1);assert.equal(f.seen().rendererSceneEvidence,proof);assert.equal(f.seen().destinationRegistry,f.destination);
 first.pair.dispose();const replay=f.mount(proof);assert.equal(f.seen().sourceGeneration,null);replay.pair.dispose();
 proof=f.evidence();const next=f.mount(proof);assert.equal(f.seen().sourceGeneration,2);next.pair.dispose();
 assert.equal(calls,2);
});
test('trusted street generation is consumed when mount construction fails',()=>{
 const f=trustedMountFixture({policy:()=>true}),proof=f.evidence();
 assert.throws(()=>f.mount(proof,{fail:true}),/start failed/);assert.equal(f.seen().sourceGeneration,1);
 const retry=f.mount(proof);assert.equal(f.seen().sourceGeneration,null);retry.pair.dispose();
 const fresh=f.mount(f.evidence());assert.equal(f.seen().sourceGeneration,2);fresh.pair.dispose();
});
test('unresolved prior street cleanup blocks another automatic mount across campaigns',()=>{
 const f=trustedMountFixture({policy:()=>true}),first=f.mount(f.evidence(),{pending:true});assert.equal(f.seen().sourceGeneration,1);
 first.pair.dispose();assert.equal(f.life.retainedCount(),1);
 const other=f.mount(f.evidence(),{account:'other',campaign:{}});assert.equal(f.seen().sourceGeneration,null);other.pair.dispose();
 first.release();assert.equal(f.life.sweep(),1);
 const fresh=f.mount(f.evidence());assert.equal(f.seen().sourceGeneration,2);fresh.pair.dispose();
});
