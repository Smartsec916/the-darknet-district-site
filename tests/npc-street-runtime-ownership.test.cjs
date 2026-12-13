'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const O=require('../void-runner/ncz-npc-ownership.js');
function fixture(){
 const session={},user={uid:'pilot'},life=O.createStreetOwnershipLifecycle();
 const starts=[];
 function start(options){
  let disposed=false,pending=true,disposedCalls=0,recoveryCalls=0;
  const made={isGateSourceDisposed:()=>disposed,disposedGateSourcesPending:()=>pending,
   reconcileDisposedGateSources(){recoveryCalls++;}};
  const pair={made,dispose(){disposedCalls++;disposed=true;},clear(){pending=false;},disposedCalls:()=>disposedCalls,recoveryCalls:()=>recoveryCalls};
  starts.push({options,pair});return pair;
 }
 return {session,user,life,start,starts};
}
test('street pair adapter injects one ledger with acquisition disabled and retains exact disposed scheduler',()=>{
 const f=fixture(),first=f.life.mountPair('pilot',f.session,f.start,{sourceGeneration:99});
 const ledger=f.starts[0].options.sourceLedger;
 assert.ok(ledger);assert.equal(f.starts[0].options.sourceGeneration,null);
 const owner=ledger.register({account:'pilot',actor:'monk',session:f.session,generation:1,leg:0,quarter:'avenue',identity:{},controller:{}});
 assert.ok(owner);
 assert.throws(()=>f.life.mountPair('pilot',f.session,f.start,{}));
 first.dispose();assert.equal(first.disposedCalls(),1);assert.equal(f.life.retainedCount(),1);
 const second=f.life.mountPair('pilot',{},f.start,{});
 assert.equal(f.starts[1].options.sourceLedger,ledger);assert.equal(ledger.read('pilot','monk'),owner);
 first.dispose();assert.equal(first.disposedCalls(),1);
 assert.throws(()=>f.life.mountPair('pilot',f.session,f.start,{}));
 ledger.invalidate(owner);first.clear();assert.equal(f.life.sweep(),1);
 second.clear();second.dispose();assert.equal(f.life.retainedCount(),0);
});
test('street pair adapter aborts missing scheduler or failed creation without leaking a lease',()=>{
 const f=fixture(),catOnly={dispose(){}};
 assert.equal(f.life.mountPair('pilot',f.session,()=>catOnly,{}),catOnly);
 assert.throws(()=>f.life.mountPair('pilot',f.session,()=>{throw Error('load failed');},{}));
 let disposed=0;
 assert.throws(()=>f.life.mountPair('pilot',f.session,()=>({made:{},dispose(){disposed++;}}),{}));
 assert.equal(disposed,1);
 const pair=f.life.mountPair('pilot',f.session,f.start,{});pair.clear();pair.dispose();assert.equal(f.life.retainedCount(),0);
});
function rendererFixture(){
 const f=fixture(),source=read('void-runner/babylon-renderer.js');
 const a=source.indexOf('  let streetOwnership=null,lastStreetSweep=0;'),b=source.indexOf('  async function prepareRoom(def, task)',a);
 assert.ok(a>=0&&b>a);
 const engine={},scene={getEngine:()=>engine},evidence={register:()=>true,confirm:()=>true},audits=[];
 let auditFails=false,foreignScene=false;
 const root={VoidAccount:{user:f.user},VoidNpcOwnership:O,VoidStreetPair:{start:f.start},
  VoidNpcDestination:{createRendererSceneDisposalEvidence(o){audits.push(o);if(auditFails)throw Error('audit unavailable');return evidence;}}};
 let fail=false,stale=false,raw=0,pair=null;
 const district={build(options){
  if(!options.startStreetPair){raw++;return {raw:true};}
  if(stale)root.VoidAccount.user={uid:'other'};
  pair=options.startStreetPair({scene:foreignScene?{}:scene,where:{scene:'street',quarter:'avenue'}});
  if(fail)throw Error('scene failed');
  return {pair};
 }};
 const impl=new Function('root','state','VoidNeoChinatown','performance','engine','scene',source.slice(a,b)+'return {buildDistrictWithStreetOwnership,sweepStreetOwnership};')(root,f.session,district,{now:()=>2000},engine,scene);
 return {...f,...impl,root,engine,scene,evidence,audits,setAuditFails:v=>{auditFails=v;},setForeignScene:v=>{foreignScene=v;},options:{state:f.session},def:{area:'street',quarter:'avenue'},setFail:v=>{fail=v;},setStale:v=>{stale=v;},raw:()=>raw,pair:()=>pair};
}
test('gameplay renderer shares the ledger over real builder calls and cleans a partially built district',()=>{
 const f=rendererFixture(),a=f.buildDistrictWithStreetOwnership(f.def,f.options).pair;
 const ledger=f.starts[0].options.sourceLedger;
 a.dispose();f.setFail(true);
 assert.throws(()=>f.buildDistrictWithStreetOwnership(f.def,f.options),/scene failed/);
 assert.equal(f.pair().disposedCalls(),1);
 f.setFail(false);const b=f.buildDistrictWithStreetOwnership(f.def,f.options).pair;
 assert.equal(f.starts[2].options.sourceLedger,ledger);assert.equal(f.starts[2].options.sourceGeneration,null);
 b.clear();b.dispose();
});
test('guest, interior, preview state and stale account do not acquire trusted street ownership',()=>{
 const f=rendererFixture();
 assert.ok(f.buildDistrictWithStreetOwnership({area:'interior'},f.options).raw);
 assert.ok(f.buildDistrictWithStreetOwnership(f.def,{state:{}}).raw);
 f.root.VoidAccount.user=null;assert.ok(f.buildDistrictWithStreetOwnership(f.def,f.options).raw);
 assert.equal(f.starts.length,0);f.root.VoidAccount.user=f.user;f.setStale(true);
 assert.throws(()=>f.buildDistrictWithStreetOwnership(f.def,f.options),/scope changed/);
 assert.equal(f.starts.length,0);f.setStale(false);f.root.VoidAccount.user=f.user;
 const pair=f.buildDistrictWithStreetOwnership(f.def,f.options).pair;assert.equal(f.starts.length,1);pair.clear();pair.dispose();
});
test('both street builders consume the renderer callback, while the District interior retains its original path',()=>{
 const neo=read('void-runner/neochinatown.js'),renderer=read('void-runner/babylon-renderer.js');
 assert.match(neo,/mountStreetPair\(\{B:root\.BABYLON,scene,parent,quality,where:\{scene:'street',quarter:QK\}\}\)/);
 assert.match(neo,/mountStreetPair\(\{B,scene,parent,quality,where:\{scene:'street',quarter:QK\}\}\)/);
 assert.match(neo,/area==='interior'&&root\.VoidStreetPair\?root\.VoidStreetPair\.start/);
 assert.match(renderer,/districtHandle=buildDistrictWithStreetOwnership\(def,\{/);
 assert.match(renderer,/districtHandle\?\.dispose\(\);districtHandle=null;sweepStreetOwnership\(true\)/);
});

test('failed pair disposal retains the active lease until the exact scheduler confirms disposal',()=>{
 const f=fixture();let disposed=false,fail=true;
 const pair=f.life.mountPair('pilot',f.session,()=>({
  made:{isGateSourceDisposed:()=>disposed,disposedGateSourcesPending:()=>false,reconcileDisposedGateSources(){}},
  dispose(){if(fail)throw Error('still mounted');disposed=true;}
 }),{});
 assert.throws(()=>pair.dispose(),/still mounted/);
 assert.equal(f.life.retainedCount(),0);
 assert.throws(()=>f.life.mountPair('pilot',f.session,f.start,{}));
 fail=false;pair.dispose();assert.equal(f.life.retainedCount(),0);
 const next=f.life.mountPair('pilot',f.session,f.start,{});next.clear();next.dispose();
});

// Actual renderer adapter must bind only its own scene and preserve the
// existing ordinary street path when the audit cannot be created.
test('renderer binds exact scene evidence without enabling acquisition',()=>{
 const f=rendererFixture();
 for(const mode of ['valid','audit-error','foreign-scene']){
  f.setAuditFails(mode==='audit-error');f.setForeignScene(mode==='foreign-scene');
  const pair=f.buildDistrictWithStreetOwnership(f.def,f.options).pair;
  const options=f.starts.at(-1).options;
  assert.equal(options.rendererSceneEvidence,mode==='valid'?f.evidence:null);
  assert.equal(options.sourceGeneration,null);pair.clear();pair.dispose();
 }
 assert.equal(f.audits.length,2);
 for(const o of f.audits){assert.equal(o.engine,f.engine);assert.equal(o.sourceScene,f.scene);}
});

test('staged transfer uses mounted renderer evidence, not caller-supplied evidence',()=>{
 const source=read('void-runner/npc-made.js');
 const a=source.indexOf('  let stagingGateDestination=false,stagedGateDestination=null;'),b=source.indexOf('  const self=',a);
 assert.ok(a>=0&&b>a);
 const stage=new Function('root','ownedDriver','sourceLedger','destinationRegistry','rendererSceneEvidence','gateSourcePolicy','scene','NPL','sessionNow','userNow','mountedSession','mountedUser','mountedAccount','B','quality','A','self',source.slice(a,b)+'return stageGateDestinationTransfer;');
 const user={uid:'pilot'},session={},driver={},ledger={},registry={},engine={},scene={getEngine:()=>engine},self={},evidence={register:()=>true,confirm:()=>true},replacement={register:()=>true,confirm:()=>true};
 const calls=[],controller={},transfer={requestStop(){}};
 const root={VoidNpcDestination:{createReservedDestinationController(o){calls.push(o);return controller;},createReservedDestinationTransfer(o){assert.equal(o.controller,controller);assert.equal(o.registry,registry);assert.equal(o.sourceActors,self);return transfer;}}};
 const mount=e=>stage(root,driver,ledger,registry,e,()=>driver,scene,()=>({}),()=>session,()=>user,session,user,'pilot',{},'medium',{},self);
 for(const missing of [null,{}, {register:()=>true}])assert.equal(mount(missing)({rendererSceneEvidence:replacement}),null);
 assert.equal(calls.length,0);
 const run=mount(evidence);const external=()=>false;
 assert.equal(run({rendererSceneEvidence:replacement,confirmGateDisposed:external}),transfer);
 assert.equal(calls.length,1);assert.equal(calls[0].rendererSceneEvidence,evidence);assert.equal(calls[0].confirmGateDisposed,external);assert.equal(calls[0].engine,engine);
 assert.equal(run({}),null);
});
