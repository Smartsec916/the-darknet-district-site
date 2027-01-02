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
 let auditFails=false,foreignScene=false,auditHook=()=>{};
 const root={VoidAccount:{user:f.user},VoidNpcOwnership:O,VoidStreetPair:{start:f.start},
  VoidNpcDestination:{createRendererSceneDisposalEvidence(o){audits.push(o);auditHook();if(auditFails)throw Error('audit unavailable');return evidence;}}};
 let fail=false,stale=false,raw=0,pair=null,beforePair=()=>{},afterPair=()=>{},handleDisposals=0,handleFail=false,handleDisposeHook=()=>{};
 const district={build(options){
  if(!options.startStreetPair){raw++;return {raw:true};}
  if(stale)root.VoidAccount.user={uid:'other'};beforePair();
  pair=options.startStreetPair({scene:foreignScene?{}:scene,where:{scene:'street',quarter:'avenue'}});
  if(fail)throw Error('scene failed');
  const mounted=pair;
  afterPair();
  return {pair:mounted,dispose(){handleDisposals++;handleDisposeHook();if(handleFail)throw Error('district cleanup failed');mounted.dispose();}};
 }};
 const c=source.indexOf('  function clearRoom() {'),d=source.indexOf('  /* Crowd animation throttle',c);
 assert.ok(c>=0&&d>c);
 const clearFixture=`function clearRoomForTest(districtHandle){
   let handGun=null,roomRoot=null,openingHandle=null,derelictHandle=null,zoneHandle=null,planetHandle=null,vrHandle=null,signs=[],room=null,actors=[],waitingCrowd=[],stationActivity=null,lastActivityTime=null;
   const disposeNode=()=>{};
   ${source.slice(c,d)}
   clearRoom();
   return districtHandle;
 }`;
 const impl=new Function('root','state','VoidNeoChinatown','performance','engine','scene',source.slice(a,b)+clearFixture+'return {buildDistrictWithStreetOwnership,sweepStreetOwnership,clearRoomForTest,revokeStreetAdmission,replaceScene:value=>{scene=value;},replaceEngine:value=>{engine=value;}};')(root,f.session,district,{now:()=>2000},engine,scene);
 return {...f,...impl,root,engine,scene,evidence,audits,onAudit:f=>{auditHook=f;},beforePair:f=>{beforePair=f;},afterPair:f=>{afterPair=f;},handleDisposals:()=>handleDisposals,onHandleDispose:f=>{handleDisposeHook=f;},setHandleFail:v=>{handleFail=v;},setAuditFails:v=>{auditFails=v;},setForeignScene:v=>{foreignScene=v;},options:{state:f.session},def:{area:'street',quarter:'avenue'},setFail:v=>{fail=v;},setStale:v=>{stale=v;},raw:()=>raw,pair:()=>pair};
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
 const a=source.indexOf('  let stagingGateDestination=false,'),b=source.indexOf('  const self={tick,claimGateDeparture',a);
 assert.ok(a>=0&&b>a);
 const stage=new Function('root','ownedDriver','sourceLedger','destinationRegistry','rendererSceneEvidence','gateSourcePolicy','scene','NPL','sessionNow','userNow','mountedSession','mountedUser','mountedAccount','B','quality','A','self','disposed','sourceGeneration','readCompletedMountGeneration',source.slice(a,b)+'return stageGateDestinationTransfer;');
 const user={uid:'pilot'},session={},driver={},ledger={},registry={},engine={},scene={getEngine:()=>engine},self={},evidence={register:()=>true,confirm:()=>true},replacement={register:()=>true,confirm:()=>true};
 const calls=[],controller={},transfer={status:()=> 'waiting',requestStop(){}};
 const root={VoidNpcDestination:{createReservedDestinationController(o){calls.push(o);return controller;},createReservedDestinationTransfer(o){assert.equal(o.controller,controller);assert.equal(o.registry,registry);assert.equal(o.sourceActors,self);return transfer;}}};
 const mount=e=>stage(root,driver,ledger,registry,e,()=>driver,scene,()=>({}),()=>session,()=>user,session,user,'pilot',{},'medium',{},self,false,null,()=>null);
 for(const missing of [null,{}, {register:()=>true}])assert.equal(mount(missing)({rendererSceneEvidence:replacement}),null);
 assert.equal(calls.length,0);
 const run=mount(evidence);const external=()=>false;
 assert.equal(run({rendererSceneEvidence:replacement,confirmGateDisposed:external}),transfer);
 assert.equal(calls.length,1);assert.equal(calls[0].rendererSceneEvidence,evidence);assert.equal(calls[0].confirmGateDisposed,external);assert.equal(calls[0].engine,engine);
 assert.equal(run({}),null);
});

/* Before wiring the staged pump into gameplay, exercise its actual scheduler
 * adapter's authority boundary, including synchronous dependency callbacks. */
function stagedAuthorityFixture(){
 const source=read('void-runner/npc-made.js'),a=source.indexOf('  let stagingGateDestination=false,'),b=source.indexOf('  const self={tick,claimGateDeparture',a);
 assert.ok(a>=0&&b>a);
 const stage=new Function('root','ownedDriver','sourceLedger','destinationRegistry','rendererSceneEvidence','gateSourcePolicy','scene','NPL','sessionNow','userNow','mountedSession','mountedUser','mountedAccount','B','quality','A','self','disposed','sourceGeneration','readCompletedMountGeneration',source.slice(a,b)+'return stageGateDestinationTransfer;');
 const user={uid:'pilot'},session={},driver={},registry={},self={},engine={},controller={},evidence={register:()=>true,confirm:()=>true};
 const owner={account:'pilot',actor:'monk',session,identity:{},controller:{}};
 let active=true,liveUser=user,liveSession=session,record=owner,readHook=()=>{},controllerHook=()=>{},transferHook=()=>{},stopped=0,created=0,transfers=0,options;
 const ledger={read(account,actor){assert.equal(account,'pilot');assert.equal(actor,'monk');readHook();return record;}};
 const transfer={status:()=> 'waiting',requestStop(){stopped++;return true;}};
 const root={VoidNpcDestination:{
  createReservedDestinationController(o){created++;options=o;controllerHook();return controller;},
  createReservedDestinationTransfer(o){transfers++;assert.equal(o.controller,controller);assert.equal(o.sourceDriver,driver);assert.equal(o.registry,registry);assert.equal(o.sourceActors,self);transferHook();return transfer;}
 }};
 const run=stage(root,driver,ledger,registry,evidence,()=>active&&liveUser===user&&liveSession===session?driver:null,{getEngine:()=>engine},()=>({}),()=>liveSession,()=>liveUser,session,user,'pilot',{},'medium',{},self,false,null,()=>null);
 return {run,root,owner,user,session,transfer,options:()=>options,created:()=>created,transfers:()=>transfers,stopped:()=>stopped,
  revoke:()=>{active=false;},setUser:v=>{liveUser=v;},setSession:v=>{liveSession=v;},setRecord:v=>{record=v;},
  onRead:f=>{readHook=f;},onController:f=>{controllerHook=f;},onTransfer:f=>{transferHook=f;}};
}
test('staged gameplay adapter recognizes only the exact current owner and campaign',()=>{
 const f=stagedAuthorityFixture();assert.equal(f.run({}),f.transfer);
 const current=f.options().ownerScopeCurrent;
 assert.equal(current(f.owner),true);assert.equal(current({...f.owner}),false);
 assert.equal(current({...f.owner,account:'foreign'}),false);
 assert.equal(current({...f.owner,session:{}}),false);
 f.setRecord({...f.owner});assert.equal(current(f.owner),false);
 f.setRecord(f.owner);f.setUser({uid:'pilot'});assert.equal(current(f.owner),false);
 f.setUser(f.user);f.setSession({});assert.equal(current(f.owner),false);
 f.setSession(f.session);assert.equal(current(f.owner),true);
 assert.equal(f.run({}),null);assert.equal(f.created(),1);assert.equal(f.transfers(),1);
});
test('staged gameplay adapter rechecks scope after the ownership read',()=>{
 const f=stagedAuthorityFixture();assert.equal(f.run({}),f.transfer);
 const current=f.options().ownerScopeCurrent;
 f.onRead(()=>f.setSession({}));assert.equal(current(f.owner),false);
 f.setSession(f.session);f.onRead(()=>f.setUser({uid:'pilot'}));assert.equal(current(f.owner),false);
 f.setUser(f.user);f.onRead(()=>{});assert.equal(current(f.owner),true);
});
test('staged gameplay adapter rejects revocation during controller construction',()=>{
 const f=stagedAuthorityFixture();f.onController(f.revoke);
 assert.equal(f.run({}),null);assert.equal(f.created(),1);assert.equal(f.transfers(),0);
});
test('staged gameplay adapter stops a just-created pump when its source scope changes',()=>{
 const f=stagedAuthorityFixture();f.onTransfer(()=>f.setSession({}));
 assert.equal(f.run({}),null);assert.equal(f.created(),1);assert.equal(f.transfers(),1);assert.equal(f.stopped(),1);
});
test('staged gameplay adapter refuses reentrant staging and a replaced destination module',()=>{
 const f=stagedAuthorityFixture();f.onController(()=>assert.equal(f.run({}),null));
 assert.equal(f.run({}),f.transfer);assert.equal(f.created(),1);assert.equal(f.transfers(),1);
 const g=stagedAuthorityFixture();g.onTransfer(()=>{g.root.VoidNpcDestination={};});
 assert.equal(g.run({}),null);assert.equal(g.stopped(),1);
});

// The renderer captures both the authenticated user object and its UID. An
// in-place account change during a synchronous builder/audit callback must
// not acquire a ledger mount for the former account.
test('renderer rejects in-place account UID change before street pair start',()=>{
 const f=rendererFixture();f.beforePair(()=>{f.user.uid='other';});
 assert.throws(()=>f.buildDistrictWithStreetOwnership(f.def,f.options),/scope changed/);
 assert.equal(f.starts.length,0);assert.equal(f.audits.length,0);
 f.user.uid='pilot';f.beforePair(()=>{});
 const pair=f.buildDistrictWithStreetOwnership(f.def,f.options).pair;assert.equal(f.starts.length,1);
 assert.equal(f.starts[0].options.sourceGeneration,null);pair.clear();pair.dispose();
});
test('renderer rejects in-place account UID change during disposal evidence creation',()=>{
 const f=rendererFixture();f.onAudit(()=>{f.user.uid='other';});
 assert.throws(()=>f.buildDistrictWithStreetOwnership(f.def,f.options),/scope changed/);
 assert.equal(f.starts.length,0);assert.equal(f.audits.length,1);
 f.user.uid='pilot';f.onAudit(()=>{});
 const pair=f.buildDistrictWithStreetOwnership(f.def,f.options).pair;assert.equal(f.starts.length,1);
 assert.equal(f.starts[0].options.rendererSceneEvidence,f.evidence);assert.equal(f.starts[0].options.sourceGeneration,null);pair.clear();pair.dispose();
});

test('renderer rejects UID changes during destination registry initialization',()=>{
 const f=rendererFixture();
 f.root.VoidNpcDestination.createSessionDestinationRegistry=()=>{
  f.user.uid='other';return {retainSettled(){},observe(){},dispose(){},retainedOwner(){}};
 };
 assert.throws(()=>f.buildDistrictWithStreetOwnership(f.def,f.options),/scope changed/);
 assert.equal(f.starts.length,0);
 f.user.uid='pilot';
 const pair=f.buildDistrictWithStreetOwnership(f.def,f.options).pair;
 assert.equal(f.starts.length,1);assert.equal(f.starts[0].options.sourceGeneration,null);pair.clear();pair.dispose();
});
test('renderer retires exact mounted pair after UID changes inside pair factory',()=>{
 const f=rendererFixture();
 f.root.VoidStreetPair.start=p=>{const pair=f.start(p);f.user.uid='other';return pair;};
 assert.throws(()=>f.buildDistrictWithStreetOwnership(f.def,f.options),/scope changed/);
 assert.equal(f.starts.length,1);
 const stale=f.starts[0].pair;assert.equal(stale.disposedCalls(),1);stale.clear();
 f.user.uid='pilot';f.root.VoidStreetPair.start=f.start;
 const pair=f.buildDistrictWithStreetOwnership(f.def,f.options).pair;
 assert.equal(f.starts.length,2);assert.equal(f.starts[1].options.sourceGeneration,null);assert.equal(stale.disposedCalls(),1);pair.clear();pair.dispose();
});

// The street builder continues executing after mounting its scheduler. Its
// final returned handle must not escape when a later callback changes scope.
test('renderer rejects a stale district handle returned after street pair attachment',()=>{
 const f=rendererFixture();f.afterPair(()=>{f.user.uid='other';});
 assert.throws(()=>f.buildDistrictWithStreetOwnership(f.def,f.options),/scope changed/);
 assert.equal(f.handleDisposals(),1);assert.equal(f.starts.length,1);
 const stale=f.starts[0].pair;assert.equal(stale.disposedCalls(),1);stale.clear();
 f.user.uid='pilot';f.afterPair(()=>{});
 const pair=f.buildDistrictWithStreetOwnership(f.def,f.options).pair;
 assert.equal(f.starts.length,2);assert.equal(f.starts[1].options.sourceGeneration,null);
 assert.equal(stale.disposedCalls(),1);pair.clear();pair.dispose();
});
test('renderer retires the exact stale pair even if returned district disposal fails',()=>{
 const f=rendererFixture();f.setHandleFail(true);f.afterPair(()=>{f.root.VoidAccount.user={uid:'other'};});
 assert.throws(()=>f.buildDistrictWithStreetOwnership(f.def,f.options),/scope changed/);
 assert.equal(f.handleDisposals(),1);assert.equal(f.starts.length,1);
 const stale=f.starts[0].pair;assert.equal(stale.disposedCalls(),1);stale.clear();
 f.root.VoidAccount.user=f.user;f.setHandleFail(false);f.afterPair(()=>{});
 const pair=f.buildDistrictWithStreetOwnership(f.def,f.options).pair;
 assert.equal(f.starts.length,2);assert.equal(stale.disposedCalls(),1);pair.clear();pair.dispose();
});

// Inject an opt-in test policy into the actual renderer adapter. Production
// continues to construct its lifecycle without an authorization policy.
function rendererWithLateGrant(){
 const f=rendererFixture();let life;
 f.root.VoidNpcOwnership={...O,createStreetOwnershipLifecycle:o=>(life=O.createStreetOwnershipLifecycle({...o,authorizeCompletedMount:()=>true}))};
 f.root.VoidNpcDestination.createSessionDestinationRegistry=()=>({retainSettled(){},observe(){},dispose(){},retainedOwner(){}});
 function open(){
  const handle=f.buildDistrictWithStreetOwnership(f.def,f.options),pair=handle.pair;
  const read=f.starts.at(-1).options.readCompletedMountGeneration,grant=life.authorizeMountedPair(pair,{});
  assert.ok(grant);assert.equal(read(),grant.generation);
  return {handle,pair,read,grant};
 }
 return {...f,open};
}
test('renderer revokes completed NPC mount before district geometry disposal including failed teardown',()=>{
 const f=rendererWithLateGrant(),a=f.open();
 f.onHandleDispose(()=>{assert.equal(a.read(),null);assert.equal(a.pair.disposedCalls(),0);});
 f.setHandleFail(true);assert.throws(()=>a.handle.dispose(),/district cleanup failed/);
 assert.equal(a.grant.current(),false);assert.equal(a.pair.disposedCalls(),0);
 assert.throws(()=>f.buildDistrictWithStreetOwnership(f.def,f.options),/already active/);
 f.setHandleFail(false);a.pair.clear();a.handle.dispose();assert.equal(a.pair.disposedCalls(),1);
 f.onHandleDispose(()=>{});const next=f.open();next.pair.clear();next.handle.dispose();
});
test('retired district teardown cannot revoke a replacement completed NPC mount',()=>{
 const f=rendererWithLateGrant(),a=f.open();a.pair.clear();a.handle.dispose();
 const b=f.open();a.handle.dispose();assert.equal(b.read(),b.grant.generation);
 assert.equal(a.read(),null);b.pair.clear();b.handle.dispose();assert.equal(b.read(),null);
});
test('renderer revokes exact street admission before shared room cleanup throws',()=>{
 const f=rendererWithLateGrant(),a=f.open();
 f.root.VoidRelayScreens={release(){
  assert.equal(a.read(),null);
  assert.equal(a.pair.disposedCalls(),0);
  throw Error('early room cleanup failed');
 }};
 assert.throws(()=>f.clearRoomForTest(a.handle),/early room cleanup failed/);
 assert.equal(a.grant.current(),false);
 assert.equal(a.pair.disposedCalls(),0);
 delete f.root.VoidRelayScreens;
 a.pair.clear();assert.equal(f.clearRoomForTest(a.handle),null);
 assert.equal(a.pair.disposedCalls(),1);
});
test('renderer room cleanup closes admission before shared callbacks without early settlement',()=>{
 const f=rendererWithLateGrant(),a=f.open(),order=[];
 f.root.VoidRelayScreens={release(){order.push('screens');assert.equal(a.read(),null);assert.equal(a.pair.disposedCalls(),0);}};
 f.root.VoidCrowd={release(){order.push('crowd');assert.equal(a.read(),null);assert.equal(a.pair.disposedCalls(),0);}};
 f.onHandleDispose(()=>{order.push('district');assert.equal(a.read(),null);assert.equal(a.pair.disposedCalls(),0);});
 a.pair.clear();assert.equal(f.clearRoomForTest(a.handle),null);
 assert.equal(order.join(','),'screens,crowd,district');assert.equal(a.pair.disposedCalls(),1);
});

test('walking transition revokes exact outgoing admission without disposing the mounted pair',()=>{
 const f=rendererWithLateGrant(),a=f.open();
 f.revokeStreetAdmission(a.handle);assert.equal(a.read(),null);assert.equal(a.grant.current(),false);
 assert.equal(a.pair.disposedCalls(),0);assert.equal(f.handleDisposals(),0);
 a.pair.clear();a.handle.dispose();
 const b=f.open();f.revokeStreetAdmission(a.handle);assert.equal(b.read(),b.grant.generation);
 b.pair.clear();b.handle.dispose();
});

// Scene/engine identity is part of the mount, not just account and campaign.
test('renderer rejects scene replacement during disposal evidence creation',()=>{
 const f=rendererFixture();f.onAudit(()=>f.replaceScene({getEngine:()=>f.engine}));
 assert.throws(()=>f.buildDistrictWithStreetOwnership(f.def,f.options),/scope changed/);
 assert.equal(f.starts.length,0);f.replaceScene(f.scene);f.onAudit(()=>{});
 const pair=f.buildDistrictWithStreetOwnership(f.def,f.options).pair;pair.clear();pair.dispose();
});
test('renderer retires the exact pair when the engine changes after attachment',()=>{
 const f=rendererFixture();f.afterPair(()=>f.replaceEngine({}));
 assert.throws(()=>f.buildDistrictWithStreetOwnership(f.def,f.options),/scope changed/);
 assert.equal(f.handleDisposals(),1);assert.equal(f.starts.length,1);
 const stale=f.starts[0].pair;assert.equal(stale.disposedCalls(),1);stale.clear();
 f.replaceEngine(f.engine);f.afterPair(()=>{});
 const next=f.buildDistrictWithStreetOwnership(f.def,f.options).pair;next.clear();next.dispose();
});
