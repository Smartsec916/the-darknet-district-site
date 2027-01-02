'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {createDestinationMount}=require('../void-runner/ncz-npc-destination.js');
const {createOwnershipLedger}=require('../void-runner/ncz-npc-ownership.js');
function fixture({ledger,account='pilot',confirmDisposed}={}){
 const sourceScene={},sourceIdentity={},scene={},parent={getScene:()=>scene},session={};
 const sourceController={},sourceLease={};
 const scope={account,session,sourceController,sourceLease,actor:'iris',generation:1,leg:0,link:'north-link',lane:'north:foot-w',from:'oldtown',to:'avenue',sourceScene,sourceIdentity};
 const baseline=[{id:'door',position:[1,2,3],size:[1,2,3],open:false}];
 let active=true,resourcesDisposed=0,gatesDisposed=0,opts,ticks=0,override=null,failBuild=false,failTick=false,failDispose=false,failObserve=false,resourceFailure=null,factories=0,onResourceDispose=()=>{},onTick=()=>{};
 const Q={valid:q=>['oldtown','avenue','port'].includes(q)?q:null,lane:k=>k===scope.lane?{kind:'foot',gate:'north'}:null,gate:()=>({id:'north'}),endOf:(g,q)=>q==='oldtown'?'lo':q==='avenue'?'hi':null,beyond:(g,q)=>({quarter:q==='oldtown'?'avenue':'oldtown'}),solids:()=>baseline};
 const makeScene=()=>{factories++;return override||{scene,parent,dispose(){resourcesDisposed++;onResourceDispose();if(resourceFailure==='throw')throw Error('scene disposal');if(resourceFailure==='false')return false;}};};
 const buildGate=o=>{opts=o;if(failBuild)throw Error('build');return {quarter:o.quarter,dispose(){gatesDisposed++;if(failDispose)throw Error('dispose');},tick(){if(failTick)throw Error('tick');ticks++;onTick();},actorPosition(id){if(failObserve)throw Error('observe');const node=o.actorPeople().get(id)?.node;return node?{...node.position,quarter:o.quarter,identity:node}:null;}};};
 const owner=ledger?.register({account,session,actor:scope.actor,generation:scope.generation,leg:scope.leg,quarter:scope.from,identity:sourceIdentity,controller:sourceController});
 const mount=createDestinationMount({Q,makeScene,buildGate,reserveDestination:ledger?.reserveDestination,confirmDisposed,isCurrent:s=>active&&s.session===session&&s.generation===1});
 const actor=()=>({getScene:()=>scene,isEnabled:()=>true,isDisposed:()=>false,position:{x:2,z:3}});
 return {scope,mount,owner,factories:()=>factories,scene,sourceScene,sourceIdentity,baseline,actor,opts:()=>opts,counts:()=>[gatesDisposed,resourcesDisposed,ticks],invalidate:()=>{active=false;},override:r=>{override=r;},failBuild:()=>{failBuild=true;},failTick:()=>{failTick=true;},failDispose:()=>{failDispose=true;},failObserve:()=>{failObserve=true;},failResources:v=>{resourceFailure=v;},onResourceDispose:f=>{onResourceDispose=f;},onTick:f=>{onTick=f;},reactivate:()=>{active=true;}};
}
test('destination owns cloned collision solids and sealed local gate context',()=>{
 const f=fixture(),m=f.mount.open(f.scope);assert.ok(m);
 const o=f.opts();assert.equal(o.scene,f.scene);assert.equal(o.quarter,'avenue');
 assert.deepEqual(o.doorContext.traffic(),{walker:null,riding:false});assert.equal(o.doorContext.initialSecured(),true);
 const solids=o.doorContext.solids();assert.notEqual(solids,f.baseline);solids[0].open=true;solids[0].position[0]=99;assert.equal(f.baseline[0].open,false);assert.equal(f.baseline[0].position[0],1);
 assert.equal(m.observe(),null);assert.equal(m.close(),true);assert.deepEqual(f.counts(),[1,1,0]);
});
test('mount only observes exact enabled destination node; no source actor reuse',()=>{
 const f=fixture(),m=f.mount.open(f.scope),a=f.actor();
 assert.equal(m.attach(f.sourceIdentity),false);assert.equal(m.attach({...a,getScene:()=>f.sourceScene}),false);
 assert.equal(m.attach({...a,isEnabled:()=>false}),false);assert.equal(m.attach(a),true);assert.equal(m.attach(f.actor()),false);
 assert.equal(m.observe().identity,a);assert.equal(m.observe().quarter,'avenue');
 a.isDisposed=()=>true;assert.equal(m.observe(),null);m.close();assert.equal(f.opts().actorPeople().size,0);
});
test('wrong route, stale scope and source scene are rejected without source disposal',()=>{
 const f=fixture();assert.equal(f.mount.open({...f.scope,to:'port'}),null);assert.equal(f.mount.open({...f.scope,session:{}}),null);
 let destroyed=0;f.override({scene:f.sourceScene,parent:{getScene:()=>f.sourceScene},dispose(){destroyed++;}});
 assert.equal(f.mount.open(f.scope),null);assert.equal(destroyed,0);assert.equal(f.opts(),undefined);
});
test('only one mount is reserved; close is idempotent and old handles stay inert',()=>{
 const f=fixture(),a=f.mount.open(f.scope);assert.ok(a);assert.equal(f.mount.open(f.scope),null);assert.equal(a.close(),true);assert.equal(a.close(),true);
 const b=f.mount.open(f.scope);assert.ok(b);assert.equal(a.tick(1,1),false);assert.equal(a.attach(f.actor()),false);assert.equal(a.observe(),null);
 assert.equal(b.tick(1,1),true);b.close();assert.deepEqual(f.counts(),[2,2,1]);
});
test('session invalidation closes resources before any further observation or ticking',()=>{
 const f=fixture(),m=f.mount.open(f.scope);assert.equal(m.attach(f.actor()),true);f.invalidate();
 assert.equal(m.observe(),null);assert.equal(m.tick(1,1),false);assert.deepEqual(f.counts(),[1,1,0]);assert.equal(f.mount.open(f.scope),null);
});
test('gate construction failure disposes only isolated resources',()=>{
 const f=fixture();f.failBuild();assert.equal(f.mount.open(f.scope),null);assert.deepEqual(f.counts(),[0,1,0]);
});
test('tick failure tears down; invalid time cannot drive gate',()=>{
 const f=fixture(),m=f.mount.open(f.scope);assert.equal(m.tick(-1,1),false);assert.equal(m.tick(NaN,1),false);
 f.failTick();assert.equal(m.tick(1,1),false);assert.deepEqual(f.counts(),[1,1,0]);assert.equal(m.tick(1,1),false);
});
test('gate disposal error still cleans isolated scene and releases reservation',()=>{
 const f=fixture(),m=f.mount.open(f.scope);f.failDispose();assert.equal(m.close(),false);assert.equal(m.close(),false);assert.deepEqual(f.counts(),[1,1,0]);assert.ok(f.mount.open(f.scope));
});
test('observation error invalidates mount and cleans up',()=>{
 const f=fixture(),m=f.mount.open(f.scope);assert.ok(m.attach(f.actor()));f.failObserve();assert.equal(m.observe(),null);assert.deepEqual(f.counts(),[1,1,0]);
});

for(const failure of ['throw','false'])test('failed scene disposal quarantines destination slot: '+failure,()=>{
 const f=fixture(),m=f.mount.open(f.scope);assert.ok(m.attach(f.actor()));
 f.failResources(failure);assert.equal(m.close(),false);assert.equal(m.close(),false);
 assert.equal(m.observe(),null);assert.equal(m.tick(.08,1),false);
 assert.equal(f.mount.open(f.scope),null);assert.deepEqual(f.counts(),[1,1,0]);
});
test('reentrant close cannot acknowledge an unfinished scene disposal',()=>{
 const f=fixture(),m=f.mount.open(f.scope);let nested;
 f.onResourceDispose(()=>{nested=m.close();assert.equal(f.mount.open(f.scope),null);});
 assert.equal(m.close(),true);assert.equal(nested,false);assert.deepEqual(f.counts(),[1,1,0]);
 f.onResourceDispose(()=>{});const next=f.mount.open(f.scope);assert.ok(next);assert.equal(next.close(),true);
});
test('failed scene disposal after scope invalidation does not admit a replacement account or actor',()=>{
 const f=fixture(),m=f.mount.open(f.scope);assert.ok(m.attach(f.actor()));f.failResources('throw');f.invalidate();
 assert.equal(m.observe(),null);assert.equal(m.close(),false);assert.deepEqual(f.counts(),[1,1,0]);
 f.reactivate();assert.equal(f.mount.open({...f.scope,account:'other',actor:'another'}),null);
});

test('scope invalidated inside a destination tick cannot acknowledge a successful frame',()=>{
 const f=fixture(),m=f.mount.open(f.scope);assert.ok(m);assert.ok(m.attach(f.actor()));
 f.onTick(()=>f.invalidate());assert.equal(m.tick(.08,1),false);
 assert.deepEqual(f.counts(),[1,1,1]);assert.equal(m.observe(),null);
});
test('destination tick cannot acknowledge an already closed mount after a reentrant teardown',()=>{
 const f=fixture(),m=f.mount.open(f.scope);assert.ok(m);
 f.onTick(()=>assert.equal(m.close(),true));assert.equal(m.tick(.08,1),false);
 assert.deepEqual(f.counts(),[1,1,1]);assert.equal(m.tick(.08,2),false);
});

test('destination attachment cannot publish an actor after a node callback closes its scene',()=>{
 const f=fixture(),m=f.mount.open(f.scope),a=f.actor();
 a.isEnabled=()=>{m.close();return true;};
 assert.equal(m.attach(a),false);assert.equal(f.opts().actorPeople().size,0);
 assert.deepEqual(f.counts(),[1,1,0]);assert.equal(m.observe(),null);
});
test('nested destination attachment cannot replace the actor being attached',()=>{
 const f=fixture(),m=f.mount.open(f.scope),a=f.actor(),b=f.actor();let attempted=false,nested;
 a.isEnabled=()=>{if(!attempted){attempted=true;nested=m.attach(b);}return true;};
 assert.equal(m.attach(a),true);assert.equal(nested,false);
 assert.equal(m.observe().identity,a);assert.equal(f.opts().actorPeople().size,1);
 m.close();
});
test('destination attachment rejects scope invalidation while reading actor position',()=>{
 const f=fixture(),m=f.mount.open(f.scope),a=f.actor();
 Object.defineProperty(a,'position',{get(){f.invalidate();return {x:2,z:3};}});
 assert.equal(m.attach(a),false);assert.equal(f.opts().actorPeople().size,0);
 assert.deepEqual(f.counts(),[1,1,0]);
});

test('destination observation cannot return evidence after the final node usability check closes the scene',()=>{
 const f=fixture(),m=f.mount.open(f.scope),a=f.actor();assert.ok(m.attach(a));let reads=0;
 a.isEnabled=()=>{if(++reads===2)m.close();return true;};
 assert.equal(m.observe(),null);assert.deepEqual(f.counts(),[1,1,0]);
});
test('destination observation rejects scope invalidated by the final node usability check',()=>{
 const f=fixture(),m=f.mount.open(f.scope),a=f.actor();assert.ok(m.attach(a));let reads=0;
 a.isEnabled=()=>{if(++reads===2)f.invalidate();return true;};
 assert.equal(m.observe(),null);assert.deepEqual(f.counts(),[1,1,0]);
});
test('nested destination observation cannot emit competing evidence',()=>{
 const f=fixture(),m=f.mount.open(f.scope),a=f.actor();assert.ok(m.attach(a));let entered=false,nested;
 a.isEnabled=()=>{if(!entered){entered=true;nested=m.observe();}return true;};
 assert.equal(m.observe().identity,a);assert.equal(nested,null);assert.equal(m.close(),true);
});

test('shared ledger rejects competing factories before any destination scene construction',()=>{
 const ledger=createOwnershipLedger(),a=fixture({ledger}),b=fixture({ledger});
 assert.ok(a.owner);assert.equal(b.owner,null);const first=a.mount.open(a.scope);assert.ok(first);
 assert.equal(b.mount.open(b.scope),null);assert.equal(b.factories(),0);
 assert.equal(first.close(),true);assert.equal(b.mount.open(b.scope),null);assert.equal(b.factories(),0);
 assert.equal(ledger.invalidate(a.owner),true);
 const next=ledger.register({account:b.scope.account,session:b.scope.session,actor:b.scope.actor,generation:b.scope.generation,leg:b.scope.leg,quarter:b.scope.from,identity:b.scope.sourceIdentity,controller:b.scope.sourceController});
 assert.ok(next);const second=b.mount.open(b.scope);assert.ok(second);assert.equal(b.factories(),1);assert.equal(second.close(),true);
});
test('a failed destination disposal prevents replacement ownership and construction after invalidation',()=>{
 const ledger=createOwnershipLedger(),a=fixture({ledger}),b=fixture({ledger});
 const first=a.mount.open(a.scope);assert.ok(first);a.failResources('false');assert.equal(first.close(),false);
 assert.equal(ledger.invalidate(a.owner),true);
 assert.equal(ledger.register({account:b.scope.account,session:b.scope.session,actor:b.scope.actor,generation:b.scope.generation,leg:b.scope.leg,quarter:b.scope.from,identity:b.scope.sourceIdentity,controller:b.scope.sourceController}),null);
 assert.equal(ledger.read(b.scope.account,b.scope.actor),null);
 assert.equal(b.mount.open(b.scope),null);assert.equal(b.factories(),0);
});
test('shared admission permits separate accounts and releases only after cleanup',()=>{
 const ledger=createOwnershipLedger(),a=fixture({ledger,account:'a'}),b=fixture({ledger,account:'b'});
 const first=a.mount.open(a.scope),second=b.mount.open(b.scope);assert.ok(first);assert.ok(second);
 a.onResourceDispose(()=>{assert.equal(a.mount.open(a.scope),null);assert.equal(second.tick(.08,1),true);});
 assert.equal(first.close(),true);const again=a.mount.open(a.scope);assert.ok(again);assert.equal(again.close(),true);assert.equal(second.close(),true);
});
test('invalid factory return quarantines guarded admission instead of trusting unconfirmed cleanup',()=>{
 const ledger=createOwnershipLedger(),a=fixture({ledger});a.override({scene:a.sourceScene,parent:{getScene:()=>a.sourceScene},dispose(){throw Error('source scene must not be disposed');}});
 assert.equal(a.mount.open(a.scope),null);assert.equal(a.factories(),1);assert.equal(a.mount.open(a.scope),null);assert.equal(a.factories(),1);
});

test('guarded failed gate construction releases admission after isolated scene cleanup',()=>{
 const ledger=createOwnershipLedger(),a=fixture({ledger});
 a.failBuild();assert.equal(a.mount.open(a.scope),null);assert.equal(a.factories(),1);
 assert.deepEqual(a.counts(),[0,1,0]);
 const release=ledger.reserveDestination(a.scope);assert.equal(typeof release,'function');assert.equal(release(),true);
});
test('guarded failed gate construction retains admission when scene cleanup fails',()=>{
 const ledger=createOwnershipLedger(),a=fixture({ledger});
 a.failBuild();a.failResources('false');assert.equal(a.mount.open(a.scope),null);
 assert.deepEqual(a.counts(),[0,1,0]);assert.equal(ledger.reserveDestination(a.scope),null);
 assert.equal(a.mount.open(a.scope),null);assert.equal(a.factories(),1);
});
test('a stale release closure cannot free a newer destination reservation',()=>{
 const ledger=createOwnershipLedger(),a=fixture({ledger});
 const first=ledger.reserveDestination(a.scope);assert.equal(typeof first,'function');assert.equal(first(),true);
 const second=ledger.reserveDestination(a.scope);assert.equal(typeof second,'function');assert.equal(first(),false);
 assert.equal(ledger.reserveDestination(a.scope),null);assert.equal(second(),true);
 const m=a.mount.open(a.scope);assert.ok(m);assert.equal(m.close(),true);
});
test('mismatched source identity, lease or itinerary generation never constructs a guarded scene',()=>{
 const ledger=createOwnershipLedger(),a=fixture({ledger});
 for(const change of [{sourceIdentity:{}},{sourceController:{}},{sourceLease:null},{generation:2},{leg:1}]){
  assert.equal(a.mount.open({...a.scope,...change}),null);assert.equal(a.factories(),0);
 }
 const m=a.mount.open(a.scope);assert.ok(m);assert.equal(m.close(),true);
});

test('quarantine cannot recover without a trusted verifier',()=>{
 const ledger=createOwnershipLedger(),f=fixture({ledger}),m=f.mount.open(f.scope);
 assert.ok(m);f.failResources('false');assert.equal(m.close(),false);
 assert.equal(f.mount.recoverQuarantine(),false);assert.equal(f.mount.open(f.scope),null);
 assert.equal(ledger.reserveDestination(f.scope),null);
});
test('trusted recovery rejects denial, exceptions and reentrant cleanup',()=>{
 const ledger=createOwnershipLedger();let mode='deny',calls=0,context;
 const f=fixture({ledger,confirmDisposed:c=>{
  calls++;context=c;assert.equal(f.mount.recoverQuarantine(),false);
  assert.equal(f.mount.open(f.scope),null);
  if(mode==='throw')throw Error('verification failed');
  return mode==='confirm';
 }});
 const m=f.mount.open(f.scope);assert.ok(m);
 f.onResourceDispose(()=>assert.equal(f.mount.recoverQuarantine(),false));
 assert.equal(f.mount.recoverQuarantine(),false);assert.equal(calls,0);
 f.failResources('false');assert.equal(m.close(),false);assert.equal(calls,0);
 assert.equal(f.mount.recoverQuarantine(),false);mode='throw';
 assert.equal(f.mount.recoverQuarantine(),false);assert.equal(ledger.reserveDestination(f.scope),null);
 mode='confirm';assert.equal(f.mount.recoverQuarantine(),true);
 assert.ok(Object.isFrozen(context));assert.equal(context.scope.sourceIdentity,f.sourceIdentity);
 assert.equal(context.resources.scene,f.scene);assert.equal(context.factoryStarted,true);
 assert.equal(m.close(),true);assert.equal(m.tick(.08,1),false);
 assert.equal(f.mount.recoverQuarantine(),false);assert.equal(calls,3);
 const next=f.mount.open(f.scope);assert.ok(next);f.failResources(null);f.onResourceDispose(()=>{});
 assert.equal(next.close(),true);assert.equal(m.close(),true);
});
test('confirmed quarantine recovery permits replacement ownership only after release',()=>{
 const ledger=createOwnershipLedger(),a=fixture({ledger,confirmDisposed:()=>true}),b=fixture({ledger});
 const m=a.mount.open(a.scope);assert.ok(m);a.failResources('throw');assert.equal(m.close(),false);
 assert.equal(ledger.invalidate(a.owner),true);
 const owner={account:b.scope.account,session:b.scope.session,actor:b.scope.actor,generation:b.scope.generation,leg:b.scope.leg,quarter:b.scope.from,identity:b.scope.sourceIdentity,controller:b.scope.sourceController};
 assert.equal(ledger.register(owner),null);assert.equal(b.mount.open(b.scope),null);
 assert.equal(a.mount.recoverQuarantine(),true);assert.ok(ledger.register(owner));
 const next=b.mount.open(b.scope);assert.ok(next);assert.equal(m.close(),true);assert.equal(ledger.reserveDestination(b.scope),null);
 assert.equal(next.close(),true);
});
test('invalid factory return recovers only after trusted factory verifies cleanup',()=>{
 const ledger=createOwnershipLedger();let verified=false,seen;
 const f=fixture({ledger,confirmDisposed:c=>{seen=c;return verified;}});
 f.override({scene:f.sourceScene,parent:{getScene:()=>f.sourceScene},dispose(){throw Error('source must not be disposed');}});
 assert.equal(f.mount.open(f.scope),null);assert.equal(f.mount.recoverQuarantine(),false);
 assert.equal(seen.resources,null);assert.equal(seen.factoryStarted,true);
 verified=true;assert.equal(f.mount.recoverQuarantine(),true);
 assert.equal(f.mount.recoverQuarantine(),false);const release=ledger.reserveDestination(f.scope);
 assert.equal(typeof release,'function');assert.equal(release(),true);
});

test('guarded gate disposal failure quarantines admission until trusted recovery, even when scene cleanup succeeds',()=>{
 const ledger=createOwnershipLedger();let verified=false,seen;
 const f=fixture({ledger,confirmDisposed:c=>{seen=c;return verified;}});
 const m=f.mount.open(f.scope);assert.ok(m);
 f.failDispose();assert.equal(m.close(),false);
 assert.equal(f.counts()[0],1);assert.equal(f.counts()[1],1);
 assert.equal(f.mount.open(f.scope),null);assert.equal(ledger.reserveDestination(f.scope),null);
 assert.equal(f.mount.recoverQuarantine(),false);assert.ok(seen.gate);
 assert.equal(seen.scope.sourceIdentity,f.sourceIdentity);
 verified=true;assert.equal(f.mount.recoverQuarantine(),true);
 assert.equal(m.close(),true);assert.equal(m.tick(.08,1),false);
 const next=f.mount.open(f.scope);assert.ok(next);assert.equal(f.factories(),2);
 assert.equal(next.close(),false);assert.equal(ledger.reserveDestination(f.scope),null);
});

const {createIsolatedSceneFactory}=require('../void-runner/ncz-npc-destination.js');
function isolatedSceneFixture({failParent=false,assets,looks,Q,groundY,route,authorizeActivation,confirmGateDisposed,confirmAssetDisposed,requireGateCleanup=false,privateGuardModels=false}={}){
 const engine={scenes:[]};let built=0,disposed=0,failDispose=false,last=null;
 class Scene{
  constructor(e,options){assert.equal(e,engine);assert.equal(options.virtual,true);built++;this.isDisposed=false;last=this;}
  getEngine(){return engine;}
  dispose(){disposed++;if(!failDispose)this.isDisposed=true;}
 }
 class TransformNode{
  constructor(name,scene){if(failParent)throw Error('parent failure');this.scene=scene;this.position={set(x,y,z){Object.assign(this,{x,y,z});}};this.rotation={y:0};}
  getScene(){return this.scene;}
  isDisposed(){return this.scene.isDisposed;}
  setEnabled(value){this.enabled=value;}
  isEnabled(){return this.enabled!==false;}
 }
 const sourceScene={getEngine:()=>engine,isDisposed:false};
 engine.scenes.push(sourceScene);
 const scope={sourceScene,actor:'monk',...route};
 const factory=createIsolatedSceneFactory({B:{Scene,TransformNode},engine,quality:'low',assets,looks,Q,groundY,authorizeActivation,confirmGateDisposed,confirmAssetDisposed,requireGateCleanup,privateGuardModels});
 return {factory,engine,sourceScene,scope,counts:()=>[built,disposed],last:()=>last,fail:v=>{failDispose=v;}};
}
test('isolated scene factory owns an exact virtual scene and leaves source scene untouched',()=>{
 const f=isolatedSceneFixture(),r=f.factory.makeScene(f.scope);
 assert.notEqual(r.scene,f.sourceScene);assert.equal(r.parent.getScene(),r.scene);
 assert.equal(r.quality,'low');assert.deepEqual(f.engine.scenes,[f.sourceScene]);
 assert.throws(()=>f.factory.makeScene(f.scope));assert.equal(r.dispose(),true);assert.equal(r.dispose(),true);
 assert.deepEqual(f.counts(),[1,1]);assert.equal(f.sourceScene.isDisposed,false);
 assert.equal(f.factory.confirmDisposed({scope:f.scope,resources:r,gate:null,factoryStarted:true}),true);
});
test('isolated scene factory refuses stale or foreign source before allocating anything',()=>{
 const f=isolatedSceneFixture();
 assert.throws(()=>f.factory.makeScene({sourceScene:{getEngine:()=>({}),isDisposed:false}}));
 f.sourceScene.isDisposed=true;assert.throws(()=>f.factory.makeScene(f.scope));
 assert.deepEqual(f.counts(),[0,0]);
});
test('partial isolated parent construction disposes only the isolated scene and verifies exact recovery',()=>{
 const f=isolatedSceneFixture({failParent:true});assert.throws(()=>f.factory.makeScene(f.scope));
 assert.deepEqual(f.counts(),[1,1]);assert.equal(f.last().isDisposed,true);assert.equal(f.sourceScene.isDisposed,false);
 assert.equal(f.factory.confirmDisposed({scope:{...f.scope},resources:null,gate:null,factoryStarted:true}),false);
 assert.equal(f.factory.confirmDisposed({scope:f.scope,resources:null,gate:null,factoryStarted:true}),true);
});
test('isolated scene recovery requires physical disposal and explicit gate cleanup confirmation',()=>{
 let gateOK=false;
 const f=isolatedSceneFixture({confirmGateDisposed:()=>gateOK}),r=f.factory.makeScene(f.scope),ctx={scope:f.scope,resources:r,gate:{},factoryStarted:true};
 f.fail(true);assert.equal(r.dispose(),false);assert.equal(f.factory.confirmDisposed(ctx),false);
 f.fail(false);assert.equal(r.dispose(),true);assert.equal(f.factory.confirmDisposed(ctx),false);
 gateOK=true;assert.equal(f.factory.confirmDisposed({...ctx,resources:{}}),false);
 assert.equal(f.factory.confirmDisposed(ctx),true);assert.equal(f.sourceScene.isDisposed,false);
});
test('native Babylon isolated virtual scene does not replace or register beside the source scene',()=>{
 const B=require('../void-runner/vendor/babylon-8.26.0.js'),engine=new B.NullEngine(),sourceScene=new B.Scene(engine);
 let resources;
 try{
  const initial=engine.scenes.slice(),last=B.EngineStore.LastCreatedScene;
  const scope={sourceScene},factory=createIsolatedSceneFactory({B,engine});
  resources=factory.makeScene(scope);
  assert.deepEqual(engine.scenes,initial);
  assert.equal(B.EngineStore.LastCreatedScene,last);
  assert.equal(resources.parent.getScene(),resources.scene);
  assert.notEqual(resources.scene,sourceScene);
  assert.equal(resources.dispose(),true);
  assert.equal(resources.scene.isDisposed,true);
  assert.equal(sourceScene.isDisposed,false);
  assert.deepEqual(engine.scenes,initial);
  assert.equal(B.EngineStore.LastCreatedScene,last);
 }finally{resources?.dispose();sourceScene.dispose();engine.dispose();}
});

test('isolated asset staging is opt-in and forwards only the trusted model to the caller-owned loader',async()=>{
 const f=isolatedSceneFixture(),r=f.factory.makeScene(f.scope);
 assert.equal(await r.stageAsset('model.glb','crowd:model'),null);assert.equal(r.dispose(),true);
 let calls=0,disposed=0;
 const g=isolatedSceneFixture({assets:{loadContainer(def,scene,task,id){
  calls++;assert.deepEqual(def,{src:'model.vrpak'});assert.equal(scene,g.last());assert.equal(task,undefined);assert.equal(id,'crowd:model');
  return Promise.resolve({scene,dispose(){disposed++;}});
 }}});
 const s=g.factory.makeScene(g.scope);
 assert.equal(await s.stageAsset('','crowd:model'),null);
 const container=await s.stageAsset('model.vrpak','crowd:model');assert.ok(container);assert.equal(container.scene,s.scene);
 assert.equal(await s.stageAsset('other.glb','crowd:other'),null);assert.equal(calls,1);
 assert.equal(s.dispose(),true);assert.equal(s.dispose(),true);assert.equal(disposed,1);
 assert.equal(g.sourceScene.isDisposed,false);assert.deepEqual(g.counts(),[1,1]);
});
test('closing during asset staging withholds cleanup proof until the late container and scene are disposed',async()=>{
 let resolve,disposals=0;
 const f=isolatedSceneFixture({assets:{loadContainer(){return new Promise(r=>{resolve=r;});}}});
 const r=f.factory.makeScene(f.scope),context={scope:f.scope,resources:r,gate:null,factoryStarted:true};
 const pending=r.stageAsset('model.glb','crowd:model');
 assert.equal(await r.stageAsset('model.glb','crowd:model'),null);
 assert.equal(r.dispose(),false);assert.equal(f.factory.confirmDisposed(context),false);
 assert.equal(r.scene.isDisposed,false);
 resolve({scene:r.scene,dispose(){disposals++;}});
 assert.equal(await pending,null);assert.equal(disposals,1);assert.equal(r.scene.isDisposed,true);
 assert.equal(f.factory.confirmDisposed(context),true);assert.equal(r.dispose(),true);
 assert.equal(await r.stageAsset('model.glb','crowd:model'),null);assert.equal(f.sourceScene.isDisposed,false);
});
test('asset load failures and foreign containers require trusted recovery without disposing foreign resources',async()=>{
 for(const kind of ['rejected','foreign']){
  let foreignDisposals=0,verified=false,checks=0;
  const f=isolatedSceneFixture({assets:{loadContainer(){
   if(kind==='rejected')throw Error('load failed after allocation');
   return {scene:f.sourceScene,dispose(){foreignDisposals++;}};
  }},confirmAssetDisposed:()=>{checks++;return verified;}});
  const r=f.factory.makeScene(f.scope),context={scope:f.scope,resources:r,gate:null,factoryStarted:true};
  assert.equal(await r.stageAsset('model.glb','crowd:model'),null);
  assert.equal(r.scene.isDisposed,true);assert.equal(f.sourceScene.isDisposed,false);assert.equal(foreignDisposals,0);
  assert.equal(r.dispose(),false);assert.equal(f.factory.confirmDisposed(context),false);
  verified=true;assert.equal(f.factory.confirmDisposed(context),true);assert.equal(checks,2);
  assert.equal(r.dispose(),true);assert.equal(foreignDisposals,0);
 }
});
test('failed owned asset disposal cannot acknowledge scene cleanup until a successful retry',async()=>{
 let fail=true,calls=0;
 const f=isolatedSceneFixture({assets:{loadContainer(def,scene){
  return {scene,dispose(){calls++;if(fail)throw Error('container cleanup failed');}};
 }}});
 const r=f.factory.makeScene(f.scope),context={scope:f.scope,resources:r,gate:null,factoryStarted:true};
 assert.ok(await r.stageAsset('model.glb','crowd:model'));assert.equal(r.dispose(),false);
 assert.equal(r.scene.isDisposed,false);assert.equal(f.factory.confirmDisposed(context),false);
 fail=false;assert.equal(r.dispose(),true);assert.equal(calls,2);assert.equal(f.factory.confirmDisposed(context),true);
 assert.equal(f.sourceScene.isDisposed,false);
});

test('isolated actor materialization requires exact authored actor and staged model, and owns disabled rig cleanup',async()=>{
 let f,clones=0,trim=0,stops=0;const order=[];
 const roots=[{getScene:()=>f.last()}],groups=[{stop(){stops++;}}];
 const result={rootNodes:roots,animationGroups:groups,skeletons:[{}],dispose(){order.push('instance');}};
 const assets={
  loadContainer(def,scene){return {scene,dispose(){order.push('container');},instantiateModelsToScene(rename,materials){clones++;assert.equal(rename('rig'),'monk-destination-rig');assert.equal(materials,false);return result;}};},
  keepTrim(container,copy){trim++;assert.equal(copy,result);}
 };
 f=isolatedSceneFixture({assets});
 const r=f.factory.makeScene(f.scope);
 assert.equal(r.materializeActor('monk','elder'),null);
 assert.ok(await r.stageAsset('elder.glb','crowd:elder'));
 assert.equal(r.materializeActor('other','elder'),null);assert.equal(r.materializeActor('monk','other'),null);
 const actor=r.materializeActor('monk','elder');assert.ok(actor);assert.equal(actor.getScene(),r.scene);
 assert.equal(actor.parent,r.parent);assert.equal(actor.isEnabled(),false);assert.equal(roots[0].parent,actor);
 assert.equal(actor.metadata.character,'monk');assert.equal(actor.metadata.animationGroups,groups);
 assert.equal(r.materializeActor('monk','elder'),null);assert.equal(clones,1);assert.equal(trim,1);assert.equal(stops,1);
 assert.equal(r.dispose(),true);assert.deepEqual(order,['instance','container']);assert.equal(r.dispose(),true);
 assert.equal(f.sourceScene.isDisposed,false);assert.deepEqual(order,['instance','container']);
});
test('reentrant close during isolated rig cloning prevents publication and cleans up after cloning finishes',async()=>{
 let r;const order=[];
 const assets={keepTrim(){},loadContainer(def,scene){
  return {scene,dispose(){order.push('container');},instantiateModelsToScene(){
   assert.equal(r.dispose(),false);assert.equal(scene.isDisposed,false);
   return {rootNodes:[{getScene:()=>scene}],animationGroups:[],skeletons:[],dispose(){order.push('instance');}};
  }};
 }};
 const f=isolatedSceneFixture({assets});
 r=f.factory.makeScene(f.scope);assert.ok(await r.stageAsset('elder.glb','crowd:elder'));
 assert.equal(r.materializeActor('monk','elder'),null);assert.deepEqual(order,['instance','container']);
 assert.equal(r.scene.isDisposed,true);assert.equal(f.sourceScene.isDisposed,false);
 assert.equal(f.factory.confirmDisposed({scope:f.scope,resources:r,gate:null,factoryStarted:true}),true);
});
test('invalid foreign rig or partial clone failure cannot acknowledge cleanup without trusted verification',async()=>{
 for(const type of ['foreign','throw']){
  let f,verified=false,foreignDisposals=0;
  const assets={keepTrim(){},loadContainer(def,scene){
   return {scene,dispose(){},instantiateModelsToScene(){
    if(type==='throw')throw Error('partial clone');
    return {rootNodes:[{getScene:()=>f.sourceScene}],animationGroups:[],skeletons:[],dispose(){foreignDisposals++;}};
   }};
  }};
  f=isolatedSceneFixture({confirmAssetDisposed:()=>verified,assets});
  const r=f.factory.makeScene(f.scope);assert.ok(await r.stageAsset('elder.glb','crowd:elder'));
  assert.equal(r.materializeActor('monk','elder'),null);assert.equal(foreignDisposals,0);
  const context={scope:f.scope,resources:r,gate:null,factoryStarted:true};
  assert.equal(r.dispose(),false);assert.equal(f.factory.confirmDisposed(context),false);
  verified=true;assert.equal(f.factory.confirmDisposed(context),true);assert.equal(r.dispose(),true);
  assert.equal(f.sourceScene.isDisposed,false);
 }
});
test('failed instance cleanup blocks shared material disposal until successful retry',async()=>{
 let fail=true;const order=[];
 const assets={keepTrim(){},loadContainer(def,scene){
  return {scene,dispose(){order.push('container');},instantiateModelsToScene(){
   return {rootNodes:[{getScene:()=>scene}],animationGroups:[],skeletons:[],dispose(){order.push('instance');if(fail)throw Error('cleanup failed');}};
  }};
 }};
 const f=isolatedSceneFixture({assets}),r=f.factory.makeScene(f.scope);
 assert.ok(await r.stageAsset('elder.glb','crowd:elder'));
 assert.ok(r.materializeActor('monk','elder'));assert.equal(r.dispose(),false);
 assert.deepEqual(order,['instance']);assert.equal(r.scene.isDisposed,false);
 const context={scope:f.scope,resources:r,gate:null,factoryStarted:true};
 assert.equal(f.factory.confirmDisposed(context),false);
 fail=false;assert.equal(r.dispose(),true);assert.deepEqual(order,['instance','instance','container']);
 assert.equal(f.factory.confirmDisposed(context),true);
});


function placementFixture({reverse=false,groundY=()=>.18,route={},Q,enabled=false}={}){
 const g={id:'north',ends:{lo:{quarter:'oldtown'},hi:{quarter:'avenue'}}};
 const q=Q||{valid:k=>['oldtown','avenue'].includes(k),lane:k=>k==='north:foot-w'?{kind:'foot',gate:g.id,mid:[52.8,-23]}:null,
  gate:k=>k===g.id?g:null,endOf:(v,k)=>Object.keys(v.ends).find(e=>v.ends[e].quarter===k),
  beyond:(v,k)=>v.ends[k==='oldtown'?'hi':'lo'],yawInto:(k,to)=>to==='avenue'?0:Math.PI};
 const assets={keepTrim(){},loadContainer(def,scene){return {scene,dispose(){},instantiateModelsToScene(){return {
  rootNodes:[{getScene:()=>scene}],animationGroups:[],skeletons:[],dispose(){}};}};}};
 const f=isolatedSceneFixture({assets,Q:q,groundY,route:{lane:'north:foot-w',from:reverse?'avenue':'oldtown',to:reverse?'oldtown':'avenue',...route}});
 const r=f.factory.makeScene(f.scope);
 return {f,r,async actor(){await r.stageAsset('elder.glb','crowd:elder');const a=r.materializeActor('monk','elder');if(enabled)a.setEnabled(true);return a;}};
}
test('disabled isolated actor is positioned only at its canonical checkpoint, facing either exit',async()=>{
 for(const reverse of [false,true]){
  let query;
  const {f,r,actor}=placementFixture({reverse,groundY:q=>{query=q;return 1.25;}});
  const a=await actor();assert.ok(a);
  assert.equal(r.positionActor({}),null);
  const p=r.positionActor(a);
  assert.deepEqual(p,{x:52.8,y:1.25,z:-23,yaw:reverse?Math.PI:0,quarter:reverse?'oldtown':'avenue'});
  assert.ok(Object.isFrozen(p));assert.ok(Object.isFrozen(query));assert.equal(query.quarter,p.quarter);
  assert.deepEqual([a.position.x,a.position.y,a.position.z],[p.x,p.y,p.z]);assert.equal(a.rotation.y,p.yaw);
  assert.equal(a.isEnabled(),false);assert.equal(r.positionActor(a),null);
  assert.equal(r.dispose(),true);assert.equal(f.sourceScene.isDisposed,false);
 }
});
test('isolated position rejects an invalid lane, mismatched destination and unknown floor',async()=>{
 for(const options of [{route:{lane:'north:bay-n'}},{route:{to:'oldtown'}},{groundY:()=>NaN}]){
  const {f,r,actor}=placementFixture(options),a=await actor();
  assert.equal(r.positionActor(a),null);assert.equal(r.scene.isDisposed,true);
  assert.equal(f.sourceScene.isDisposed,false);assert.equal(r.positionActor(a),null);
  assert.equal(f.factory.confirmDisposed({scope:f.scope,resources:r,gate:null,factoryStarted:true}),true);
 }
});
test('reentrant close during floor query blocks acknowledgement until positioning unwinds',async()=>{
 let r;
 const p=placementFixture({groundY:()=>{assert.equal(r.dispose(),false);assert.equal(r.scene.isDisposed,false);return .18;}});
 r=p.r;const a=await p.actor();
 assert.equal(r.positionActor(a),null);assert.equal(r.scene.isDisposed,true);
 assert.equal(a.position.x,undefined);assert.equal(p.f.sourceScene.isDisposed,false);
 assert.equal(p.f.factory.confirmDisposed({scope:p.f.scope,resources:r,gate:null,factoryStarted:true}),true);
});
test('an enabled or reparented actor cannot be staged as a disabled destination',async()=>{
 for(const enabled of [true,false]){
  const {f,r,actor}=placementFixture({enabled}),a=await actor();
  if(!enabled)a.parent={};
  assert.equal(r.positionActor(a),null);assert.equal(r.scene.isDisposed,true);assert.equal(f.sourceScene.isDisposed,false);
 }
});

test('native Babylon stages an existing rigged NPC GLB in the isolated scene and disposes it without touching the source',async()=>{
 const B=require('../void-runner/vendor/babylon-8.26.0.js'),fs=require('node:fs'),vm=require('node:vm');
 const ctx={BABYLON:B,console,TextDecoder,TextEncoder,URL,Blob,ArrayBuffer,Uint8Array,DataView,setTimeout,clearTimeout};
 ctx.globalThis=ctx;ctx.self=ctx;
 vm.runInNewContext(fs.readFileSync(require.resolve('../void-runner/vendor/babylonjs-loaders-8.26.0.min.js'),'utf8'),ctx);
 const engine=new B.NullEngine(),sourceScene=new B.Scene(engine),sourceNode=new B.TransformNode('source-npc',sourceScene);
 const src='assets/models/crowd/npc-monk-elder.glb',id='crowd:npc-monk-elder';
 let resources,container,loadError,decodeCalls=0;
 // Node's NullEngine has no browser script loader/Worker. Use the exact
 // bundled WASM decoder through Babylon's extension interface, not a mock.
 const decoder=require('../void-runner/vendor/meshopt_decoder-1.3.0.js');
 const originalDefault=Object.getOwnPropertyDescriptor(B.MeshoptCompression,'Default');
 try{
  await decoder.ready;
  assert.equal(decoder.supported,true);
  Object.defineProperty(B.MeshoptCompression,'Default',{configurable:true,value:{
   decodeGltfBufferAsync(bytes,count,stride,mode,filter){
    decodeCalls++;
    return decoder.decodeGltfBufferAsync(count,stride,bytes,mode,filter);
   }
  }});
  const initial=engine.scenes.slice(),last=B.EngineStore.LastCreatedScene;
  const Q=require('../void-runner/ncz-quarters.js');
  const factory=createIsolatedSceneFactory({B,engine,Q,groundY:()=>.18,assets:{keepTrim:require('../void-runner/asset-pipeline.js').keepTrim,async loadContainer(def,scene,task,key){
   assert.equal(def.src,src);assert.equal(key,id);assert.notEqual(scene,sourceScene);
   const bytes=fs.readFileSync(require.resolve('../void-runner/'+src));
   try{return await B.SceneLoader.LoadAssetContainerAsync('',new Uint8Array(bytes),scene,null,'.glb');}
   catch(error){loadError=error;throw error;}
  }}});
  const scope={sourceScene,actor:'monk',lane:'north:foot-w',from:'oldtown',to:'avenue'};resources=factory.makeScene(scope);
  container=await resources.stageAsset(src,id);
  if(loadError)throw loadError;
  assert.ok(container,'Expected a container owned by the isolated destination scene');
  assert.ok(decodeCalls>0,'The compressed NPC must exercise the bundled decoder');
  assert.equal(container.scene,resources.scene);
  assert.ok(container.meshes.some(m=>m.getTotalVertices()>0));
  assert.ok(container.animationGroups.length>0);
  assert.ok(container.meshes.every(m=>m.getScene()===resources.scene));
  assert.equal(sourceScene.getTransformNodeByName('source-npc'),sourceNode);
  assert.deepEqual(engine.scenes,initial);assert.equal(B.EngineStore.LastCreatedScene,last);
  const actor=resources.materializeActor('monk','npc-monk-elder');
  assert.ok(actor,'Expected real cloned rig in isolated scene');
  assert.equal(actor.getScene(),resources.scene);assert.equal(actor.parent,resources.parent);
  assert.equal(actor.isEnabled(),false);
  assert.ok(actor.getChildMeshes(false).some(m=>m.getTotalVertices()>0));
  assert.equal(actor.metadata.animationGroups.length,container.animationGroups.length);
  assert.equal(resources.materializeActor('monk','npc-monk-elder'),null);
  const p=resources.positionActor(actor),[x,z]=Q.lane(scope.lane).mid;
  assert.deepEqual(p,{x,y:.18,z,yaw:Q.yawInto('north','avenue'),quarter:'avenue'});
  assert.equal(actor.isEnabled(),false);assert.deepEqual([actor.position.x,actor.position.y,actor.position.z],[x,.18,z]);
  const idle=actor.metadata.animationGroups.find(g=>g.name==='idle'||g.name==='monk-destination-idle');
  assert.ok(idle,'Expected exact embedded idle clip');
  assert.deepEqual(resources.stagePose(actor,'idle'),{clip:'idle',from:idle.from,to:idle.to});
  assert.equal(idle.isPlaying,false);assert.equal(idle.isStarted,true);
  assert.ok(idle.animatables.length>0);assert.ok(idle.animatables.every(a=>a.paused===true&&Number.isFinite(a.masterFrame)));
  assert.equal(actor.isEnabled(),false);
  assert.equal(resources.dispose(),true);assert.equal(container.meshes.length,0);
  assert.equal(actor.isDisposed(),true);
  assert.equal(resources.scene.isDisposed,true);assert.equal(sourceScene.isDisposed,false);assert.equal(sourceNode.isDisposed(),false);
  assert.equal(factory.confirmDisposed({scope,resources,gate:null,factoryStarted:true}),true);
  assert.deepEqual(engine.scenes,initial);assert.equal(B.EngineStore.LastCreatedScene,last);
 }finally{
  Object.defineProperty(B.MeshoptCompression,'Default',originalDefault);
  resources?.dispose();sourceScene.dispose();engine.dispose();
 }
});

function styleFixture({ready=async()=>true,drain=async()=>{},reset=()=>{},verified=()=>false}={}){
 const order=[],look={id:'authored'};
 let f;
 const looks={
  lookFor(model,id){assert.equal(model,'elder');assert.equal(id,'monk');order.push('look');return look;},
  applyLookReady(node,model,chosen,opts){
   assert.equal(model,'elder');assert.equal(chosen,look);assert.equal(opts.scene,f.last());
   assert.equal(node.isEnabled(),false);order.push('apply');return ready(node);
  },
  reset(node){assert.equal(node.getScene(),f.last());order.push('reset');reset(node);},
  disposeSceneTemplates(scene){assert.equal(scene,f.last());order.push('drain');return drain(scene);}
 };
 const assets={keepTrim(){},loadContainer(def,scene){return {scene,dispose(){order.push('container');},instantiateModelsToScene(){return {
  rootNodes:[{getScene:()=>scene}],animationGroups:[],skeletons:[],dispose(){order.push('instance');}};}};}};
 f=isolatedSceneFixture({assets,looks,confirmAssetDisposed:verified});
 const r=f.factory.makeScene(f.scope),context={scope:f.scope,resources:r,gate:null,factoryStarted:true};
 return {f,r,context,order,async actor(){assert.ok(await r.stageAsset('elder.glb','crowd:elder'));return r.materializeActor('monk','elder');}};
}
async function flushStyle(){for(let i=0;i<10;i++)await Promise.resolve();}
test('isolated appearance selects exact staged actor and remains disabled; drain follows fitted copies and precedes scene disposal',async()=>{
 let finish;
 const {f,r,context,order,actor}=styleFixture({drain:()=>new Promise(resolve=>{finish=resolve;})});
 const a=await actor();
 assert.equal(await r.styleActor({}),false);
 assert.equal(await r.styleActor(a),true);assert.equal(a.isEnabled(),false);
 assert.equal(await r.styleActor(a),false);
 assert.deepEqual(order,['look','apply']);
 assert.equal(r.dispose(),false);assert.equal(r.dispose(),false);
 await flushStyle();assert.deepEqual(order,['look','apply','reset','instance','drain']);
 assert.equal(r.scene.isDisposed,false);assert.equal(f.factory.confirmDisposed(context),false);
 finish();await flushStyle();
 assert.deepEqual(order,['look','apply','reset','instance','drain','container']);
 assert.equal(r.scene.isDisposed,true);assert.equal(r.dispose(),true);
 assert.equal(f.factory.confirmDisposed(context),true);assert.equal(f.sourceScene.isDisposed,false);
});
test('close during appearance import waits for the pending look and rejects late readiness',async()=>{
 let finish;
 const {f,r,context,order,actor}=styleFixture({ready:()=>new Promise(resolve=>{finish=resolve;})});
 const a=await actor(),pending=r.styleActor(a);
 assert.equal(r.dispose(),false);assert.equal(r.scene.isDisposed,false);
 assert.equal(f.factory.confirmDisposed(context),false);
 assert.equal(await r.styleActor(a),false);
 finish(true);assert.equal(await pending,false);await flushStyle();
 assert.deepEqual(order,['look','apply','reset','instance','drain','container']);
 assert.equal(r.scene.isDisposed,true);assert.equal(f.factory.confirmDisposed(context),true);
});
test('failed appearance or failed template drain requires trusted recovery and is not silently retried',async()=>{
 for(const type of ['look','drain','reset']){
  let trusted=false;
  const {f,r,context,order,actor}=styleFixture({verified:()=>trusted,
   ready:async()=>{if(type==='look')throw Error('look failure');return true;},
   drain:async()=>{if(type==='drain')throw Error('drain failure');},
   reset:()=>{if(type==='reset')throw Error('reset failure');}});
  const a=await actor();
  assert.equal(await r.styleActor(a),type!=='look');
  r.dispose();await flushStyle();
  assert.equal(r.scene.isDisposed,true);assert.equal(r.dispose(),false);
  assert.equal(f.factory.confirmDisposed(context),false);
  trusted=true;assert.equal(f.factory.confirmDisposed(context),true);assert.equal(r.dispose(),true);
  assert.equal(order.filter(x=>x==='drain').length,1);assert.equal(f.sourceScene.isDisposed,false);
 }
});
test('appearance readiness refusal closes the disabled isolated destination without activating it',async()=>{
 const {f,r,context,order,actor}=styleFixture({ready:async()=>false});
 const a=await actor();assert.equal(await r.styleActor(a),false);assert.equal(a.isEnabled(),false);
 await flushStyle();assert.equal(r.scene.isDisposed,true);
 assert.deepEqual(order,['look','apply','reset','instance','drain','container']);
 assert.equal(f.factory.confirmDisposed(context),true);
});

function poseFixture({duplicate=false,missing=false,onStart=()=>{},onPause=()=>{},stopFails=()=>false}={}){
 const events=[];
 const track={masterFrame:2,paused:false};
 const group={name:missing?'monk-destination-walk':'monk-destination-idle',from:2,to:24,isPlaying:false,isStarted:false,animatables:[track],
  start(loop,speed,from,to){events.push(['start',loop,speed,from,to]);this.isStarted=true;this.isPlaying=true;track.paused=false;onStart();},
  goToFrame(frame){events.push(['frame',frame]);track.masterFrame=frame;},
  pause(){events.push('pause');this.isPlaying=false;track.paused=true;onPause(this);},
  stop(){events.push('stop');if(stopFails())return false;this.isPlaying=false;this.isStarted=false;}};
 const groups=duplicate?[group,{...group,name:'idle'}]:[group];
 const assets={keepTrim(){},loadContainer(def,scene){return {scene,dispose(){events.push('container');},instantiateModelsToScene(){return {
  rootNodes:[{getScene:()=>scene}],animationGroups:groups,skeletons:[],dispose(){events.push('instance');}};}};}};
 const f=isolatedSceneFixture({assets}),r=f.factory.makeScene(f.scope);
 return {f,r,group,events,context:{scope:f.scope,resources:r,gate:null,factoryStarted:true},async actor(){
  assert.ok(await r.stageAsset('elder.glb','crowd:elder'));
  const node=r.materializeActor('monk','elder');events.length=0;return node;
 }};
}
test('exact embedded destination pose is paused at its first frame without enabling the rig',async()=>{
 const {f,r,group,events,actor}=poseFixture(),a=await actor();
 assert.equal(r.stagePose({},'idle'),null);
 assert.equal(r.stagePose(a,'other/idle'),null);
 const pose=r.stagePose(a,'idle');
 assert.deepEqual(pose,{clip:'idle',from:2,to:24});assert.ok(Object.isFrozen(pose));
 assert.equal(a.isEnabled(),false);assert.equal(group.isPlaying,false);
 assert.equal(r.stagePose(a,'idle'),null);
 assert.deepEqual(events,[['start',false,1,2,24],['frame',2],'pause']);
 assert.equal(r.dispose(),true);assert.deepEqual(events.slice(3),['stop','instance','container']);
 assert.equal(f.sourceScene.isDisposed,false);
});
test('missing or ambiguous exact pose does not fall back to a different animation',async()=>{
 for(const opts of [{missing:true},{duplicate:true}]){
  const {f,r,events,actor,context}=poseFixture(opts),a=await actor();
  assert.equal(r.stagePose(a,'idle'),null);assert.deepEqual(events,['instance','container']);
  assert.equal(r.scene.isDisposed,true);assert.equal(f.factory.confirmDisposed(context),true);
 }
});
test('reentrant disposal during pose start blocks admission and cleans up only after callback returns',async()=>{
 let r;
 const p=poseFixture({onStart:()=>{assert.equal(r.dispose(),false);assert.equal(r.scene.isDisposed,false);}});
 r=p.r;const a=await p.actor();
 assert.equal(r.stagePose(a,'idle'),null);
 assert.deepEqual(p.events,[['start',false,1,2,24],'stop','instance','container']);
 assert.equal(p.f.factory.confirmDisposed(p.context),true);assert.equal(p.f.sourceScene.isDisposed,false);
});
test('unconfirmed paused pose and failed stop cannot release an isolated instance early',async()=>{
 let fail=false;
 const p=poseFixture({onPause:g=>{g.isPlaying=true;fail=true;},stopFails:()=>fail}),a=await p.actor();
 assert.equal(p.r.stagePose(a,'idle'),null);assert.equal(p.r.scene.isDisposed,false);
 assert.equal(p.f.factory.confirmDisposed(p.context),false);
 fail=false;assert.equal(p.r.dispose(),true);assert.equal(p.f.factory.confirmDisposed(p.context),true);
 assert.deepEqual(p.events.slice(-3),['stop','instance','container']);
});
test('appearance selection that invalidates the source disposes the isolated resources',async()=>{
 const order=[];let f;
 const looks={lookFor(){f.sourceScene.isDisposed=true;return {};},applyLookReady(){throw Error('must not apply');},reset(){order.push('reset');},async disposeSceneTemplates(){order.push('drain');}};
 const assets={keepTrim(){},loadContainer(def,scene){return {scene,dispose(){order.push('container');},instantiateModelsToScene(){return {rootNodes:[{getScene:()=>scene}],animationGroups:[],skeletons:[],dispose(){order.push('instance');}};}};}};
 f=isolatedSceneFixture({assets,looks});const r=f.factory.makeScene(f.scope);
 assert.ok(await r.stageAsset('elder.glb','crowd:elder'));const a=r.materializeActor('monk','elder');
 assert.equal(await r.styleActor(a),false);await flushStyle();
 assert.equal(r.scene.isDisposed,true);assert.deepEqual(order,['reset','instance','drain','container']);
});

function completePreparationFixture({groundY=()=>.18,ready=async()=>true,authorizeActivation,onRestart=()=>{}}={}){
 const gate={id:'north',ends:{lo:{quarter:'oldtown'},hi:{quarter:'avenue'}}};
 const Q={valid:q=>['oldtown','avenue'].includes(q),lane:k=>k==='north:foot-w'?{kind:'foot',gate:'north',mid:[52.8,-23]}:null,
  gate:()=>gate,endOf:(g,q)=>Object.keys(g.ends).find(k=>g.ends[k].quarter===q),beyond:(g,q)=>g.ends[q==='oldtown'?'hi':'lo'],yawInto:()=>0};
 const track={masterFrame:0,paused:false};
 const group={name:'monk-destination-idle',from:0,to:12,isPlaying:false,isStarted:false,animatables:[track],
  start(){this.isStarted=true;this.isPlaying=true;track.paused=false;},goToFrame(frame){track.masterFrame=frame;},
  pause(){this.isPlaying=false;track.paused=true;},restart(){this.isPlaying=true;track.paused=false;onRestart(this);},stop(){this.isPlaying=false;this.isStarted=false;}};
 const assets={keepTrim(){},loadContainer(def,scene){return {scene,dispose(){},instantiateModelsToScene(){return {rootNodes:[{getScene:()=>scene}],animationGroups:[group],skeletons:[],dispose(){}};}};}};
 const looks={lookFor:()=>({id:'authored'}),applyLookReady:ready,reset(){},async disposeSceneTemplates(){}};
 const f=isolatedSceneFixture({assets,looks,Q,groundY,authorizeActivation,route:{lane:'north:foot-w',from:'oldtown',to:'avenue'}}),r=f.factory.makeScene(f.scope);
 return {f,r,group,async actor(){assert.ok(await r.stageAsset('elder.glb','crowd:elder'));return r.materializeActor('monk','elder');}};
}
test('complete disabled destination preparation requires position, look and exact paused pose',async()=>{
 const {f,r,actor}=completePreparationFixture(),a=await actor();
 assert.equal(r.preparedActor(a),null);
 assert.ok(r.positionActor(a));assert.equal(r.preparedActor(a),null);
 assert.equal(await r.styleActor(a),true);assert.equal(r.preparedActor(a),null);
 assert.ok(r.stagePose(a,'idle'));assert.equal(r.preparedActor({}),null);
 const s=r.preparedActor(a);
 assert.equal(s.actor,'monk');assert.equal(s.node,a);assert.ok(Object.isFrozen(s));assert.ok(Object.isFrozen(s.position));assert.ok(Object.isFrozen(s.pose));
 assert.deepEqual(s.position,{x:52.8,y:.18,z:-23,yaw:0,quarter:'avenue'});assert.deepEqual(s.pose,{clip:'idle',from:0,to:12});
 assert.equal(a.isEnabled(),false);assert.equal(f.sourceScene.isDisposed,false);
 r.dispose();await flushStyle();assert.equal(r.preparedActor(a),null);assert.equal(r.scene.isDisposed,true);
});
test('destination readiness rejects mutated position, active animation, enabled rig or stale source',async()=>{
 for(const change of ['position','animation','enabled','source']){
  const {f,r,group,actor}=completePreparationFixture(),a=await actor();
  assert.ok(r.positionActor(a));assert.equal(await r.styleActor(a),true);assert.ok(r.stagePose(a,'idle'));assert.ok(r.preparedActor(a));
  if(change==='position')a.position.x++;
  if(change==='animation')group.isPlaying=true;
  if(change==='enabled')a.setEnabled(true);
  if(change==='source')f.sourceScene.isDisposed=true;
  assert.equal(r.preparedActor(a),null);await flushStyle();assert.equal(r.scene.isDisposed,true);assert.equal(r.preparedActor(a),null);
 }
});
test('pending appearance blocks positioning and readiness until the exact request settles',async()=>{
 let finish;
 const {r,actor}=completePreparationFixture({ready:()=>new Promise(resolve=>{finish=resolve;})}),a=await actor();
 const pending=r.styleActor(a);assert.equal(r.positionActor(a),null);assert.equal(r.preparedActor(a),null);
 assert.equal(r.stagePose(a,'idle'),null);finish(true);assert.equal(await pending,true);
 assert.ok(r.positionActor(a));assert.ok(r.stagePose(a,'idle'));assert.ok(r.preparedActor(a));r.dispose();await flushStyle();
});
test('positioning callback cannot begin a reentrant appearance request',async()=>{
 let r,a,pending;
 const f=completePreparationFixture({groundY:()=>{pending=r.styleActor(a);return .18;}});r=f.r;a=await f.actor();
 assert.ok(r.positionActor(a));assert.equal(await pending,false);assert.equal(await r.styleActor(a),true);
 assert.ok(r.stagePose(a,'idle'));assert.ok(r.preparedActor(a));r.dispose();await flushStyle();
});
test('reentrant close during readiness inspection cannot acknowledge a prepared rig',async()=>{
 const {r,actor}=completePreparationFixture(),a=await actor();
 assert.ok(r.positionActor(a));assert.equal(await r.styleActor(a),true);assert.ok(r.stagePose(a,'idle'));
 a.getScene=()=>{assert.equal(r.dispose(),false);return r.scene;};
 assert.equal(r.preparedActor(a),null);await flushStyle();assert.equal(r.scene.isDisposed,true);
});

test('destination readiness rejects stopped, moved, renamed, resumed or replaced paused animation tracks',async()=>{
 for(const change of ['stopped','frame','renamed','resumed','replaced','empty']){
  const {f,r,group,actor}=completePreparationFixture(),a=await actor();
  assert.ok(r.positionActor(a));assert.equal(await r.styleActor(a),true);
  assert.ok(r.stagePose(a,'idle'));assert.ok(r.preparedActor(a));
  if(change==='stopped')group.stop();
  if(change==='frame')group.animatables[0].masterFrame=6;
  if(change==='renamed')group.name='monk-destination-walk';
  if(change==='resumed')group.animatables[0].paused=false;
  if(change==='replaced')group.animatables=[{...group.animatables[0]}];
  if(change==='empty')group.animatables=[];
  assert.equal(r.preparedActor(a),null,change);
  await flushStyle();assert.equal(r.scene.isDisposed,true);assert.equal(f.sourceScene.isDisposed,false);
 }
});
test('staging refuses a stopped group or unpaused individual track even when group isPlaying is false',async()=>{
 for(const change of ['stopped','unpaused','nonfinite']){
  const {f,r,group,actor}=poseFixture({onPause:g=>{
   if(change==='stopped')g.isStarted=false;
   if(change==='unpaused')g.animatables[0].paused=false;
   if(change==='nonfinite')g.animatables[0].masterFrame=NaN;
  }}),a=await actor();
  assert.equal(r.stagePose(a,'idle'),null,change);
  assert.equal(r.scene.isDisposed,true);assert.equal(f.sourceScene.isDisposed,false);
 }
});

test('native Babylon virgin animation groups have undefined flags and can be staged without weakening paused-track validation',async()=>{
 const B=require('../void-runner/vendor/babylon-8.26.0.js');
 const engine=new B.NullEngine(),sourceScene=new B.Scene(engine);
 let group,resources;
 try{
  const factory=createIsolatedSceneFactory({B,engine,assets:{keepTrim(){},loadContainer(def,scene){
   return {scene,dispose(){},instantiateModelsToScene(){
    const target=new B.TransformNode('synthetic-rig',scene);
    group=new B.AnimationGroup('monk-destination-idle',scene);
    for(const axis of ['x','y']){
     const animation=new B.Animation('track-'+axis,'position.'+axis,60,B.Animation.ANIMATIONTYPE_FLOAT,B.Animation.ANIMATIONLOOPMODE_CYCLE);
     animation.setKeys([{frame:4,value:0},{frame:24,value:2}]);group.addTargetedAnimation(animation,target);
    }
    group.normalize(0,24);
    return {rootNodes:[target],animationGroups:[group],skeletons:[],dispose(){group.dispose();target.dispose();}};
   }};
  }}});
  resources=factory.makeScene({sourceScene,actor:'monk'});
  assert.ok(await resources.stageAsset('synthetic.glb','crowd:elder'));
  const actor=resources.materializeActor('monk','elder');
  assert.ok(actor);assert.equal(group.isStarted,undefined);assert.equal(group.isPlaying,undefined);
  assert.equal(group.animatables.length,0);
  assert.deepEqual(resources.stagePose(actor,'idle'),{clip:'idle',from:0,to:24});
  assert.equal(group.isStarted,true);assert.equal(group.isPlaying,false);
  assert.equal(group.animatables.length,2);
  assert.ok(group.animatables.every(a=>a.paused===true&&Number.isFinite(a.masterFrame)));
  assert.equal(actor.isEnabled(),false);assert.equal(resources.dispose(),true);
  assert.equal(sourceScene.isDisposed,false);
 }finally{resources?.dispose();sourceScene.dispose();engine.dispose();}
});
test('undefined pre-start flags are accepted only for a virgin group with no live tracks',async()=>{
 for(const flags of [[undefined,undefined],[undefined,false],[false,undefined],[true,false]]){
  const {f,r,group,actor}=poseFixture(),a=await actor();
  [group.isStarted,group.isPlaying]=flags;
  // Inconsistent state: a track is already present, including in the undefined case.
  assert.equal(r.stagePose(a,'idle'),null);
  assert.equal(r.scene.isDisposed,true);assert.equal(f.sourceScene.isDisposed,false);
 }
});

async function prepareForActivation(p){
 const a=await p.actor();
 assert.ok(p.r.positionActor(a));
 assert.equal(await p.r.styleActor(a),true);
 assert.ok(p.r.stagePose(a,'idle'));
 return a;
}
test('isolated playback requires an exact complete preparation and trusted owner approval',async()=>{
 let approved=0;
 const p=completePreparationFixture({authorizeActivation:request=>{
  approved++;assert.equal(request.scope,p.f.scope);assert.equal(request.actor,'monk');
  assert.ok(Object.isFrozen(request));assert.equal(request.node.isEnabled(),false);
  assert.equal(request.pose.clip,'idle');assert.equal(request.position.quarter,'avenue');
  assert.equal(p.r.activateActor(request.node),null);
  assert.equal(p.r.preparedActor(request.node),null);
  return true;
 }});
 const a=await p.actor();
 assert.equal(p.r.activateActor(a),null);assert.equal(approved,0);
 assert.ok(p.r.positionActor(a));assert.equal(await p.r.styleActor(a),true);
 assert.ok(p.r.stagePose(a,'idle'));assert.equal(p.r.activateActor({}),null);
 assert.equal(p.r.activateActor(a),a);assert.equal(approved,1);
 assert.equal(a.isEnabled(),true);assert.equal(p.group.isPlaying,true);
 assert.equal(p.group.animatables[0].paused,false);
 assert.equal(p.r.preparedActor(a),null);assert.equal(p.r.activateActor(a),null);
 assert.equal(approved,1);assert.equal(p.f.sourceScene.isDisposed,false);
 assert.equal(p.r.dispose(),false);assert.equal(a.isEnabled(),false);
 await flushStyle();assert.equal(p.r.scene.isDisposed,true);
 assert.equal(p.f.sourceScene.isDisposed,false);
});
test('isolated activation remains disabled when no trusted authorization provider is configured',async()=>{
 const p=completePreparationFixture(),a=await prepareForActivation(p);
 assert.equal(p.r.activateActor(a),null);assert.equal(a.isEnabled(),false);
 assert.ok(p.r.preparedActor(a));assert.equal(p.group.isPlaying,false);
 p.r.dispose();await flushStyle();
});
test('denied or non-boolean authorization closes only the isolated destination',async()=>{
 for(const answer of [false,{},Promise.resolve(true)]){
  const p=completePreparationFixture({authorizeActivation:()=>answer}),a=await prepareForActivation(p);
  assert.equal(p.r.activateActor(a),null);assert.equal(a.isEnabled(),false);
  await flushStyle();assert.equal(p.r.scene.isDisposed,true);assert.equal(p.f.sourceScene.isDisposed,false);
 }
});
test('authorization callback cannot close or mutate a preparation and still activate it',async()=>{
 for(const change of ['close','position','source','track']){
  const p=completePreparationFixture({authorizeActivation:request=>{
   if(change==='close'){assert.equal(p.r.dispose(),false);assert.equal(p.r.scene.isDisposed,false);}
   if(change==='position')request.node.position.x++;
   if(change==='source')p.f.sourceScene.isDisposed=true;
   if(change==='track')p.group.animatables[0].paused=false;
   return true;
  }}),a=await prepareForActivation(p);
  assert.equal(p.r.activateActor(a),null,change);assert.equal(a.isEnabled(),false);
  await flushStyle();assert.equal(p.r.scene.isDisposed,true);
 }
});
test('failed or reentrant restart cannot enable the staged isolated actor',async()=>{
 for(const change of ['paused','replaced','close','throw']){
  const p=completePreparationFixture({authorizeActivation:()=>true,onRestart:g=>{
   if(change==='paused')g.animatables[0].paused=true;
   if(change==='replaced')g.animatables=[{...g.animatables[0]}];
   if(change==='close')assert.equal(p.r.dispose(),false);
   if(change==='throw')throw Error('restart failed');
  }}),a=await prepareForActivation(p);
  assert.equal(p.r.activateActor(a),null,change);assert.equal(a.isEnabled(),false);
  await flushStyle();assert.equal(p.r.scene.isDisposed,true);assert.equal(p.f.sourceScene.isDisposed,false);
 }
});
test('failed actor enable rolls back before disposing the isolated scene',async()=>{
 const p=completePreparationFixture({authorizeActivation:()=>true}),a=await prepareForActivation(p);
 const original=a.setEnabled.bind(a);
 a.setEnabled=value=>{original(value);if(value)throw Error('enable failed');};
 assert.equal(p.r.activateActor(a),null);assert.equal(a.isEnabled(),false);
 await flushStyle();assert.equal(p.r.scene.isDisposed,true);assert.equal(p.f.sourceScene.isDisposed,false);
});

test('native Babylon authorized isolated playback resumes real paused tracks and disables before cleanup',async()=>{
 const B=require('../void-runner/vendor/babylon-8.26.0.js');
 const Q=require('../void-runner/ncz-quarters.js');
 const engine=new B.NullEngine(),sourceScene=new B.Scene(engine);
 let resources,group,approved=0;
 try{
  const factory=createIsolatedSceneFactory({B,engine,Q,groundY:()=>.18,
   looks:{lookFor:()=>({}),applyLookReady:async()=>true,reset(){},async disposeSceneTemplates(){}},
   authorizeActivation:request=>{approved++;assert.equal(request.node.isEnabled(),false);return true;},
   assets:{keepTrim(){},loadContainer(def,scene){return {scene,dispose(){},instantiateModelsToScene(){
    const target=new B.TransformNode('activation-rig',scene);
    group=new B.AnimationGroup('monk-destination-idle',scene);
    for(const axis of ['x','y']){
     const animation=new B.Animation('track-'+axis,'position.'+axis,60,B.Animation.ANIMATIONTYPE_FLOAT,B.Animation.ANIMATIONLOOPMODE_CYCLE);
     animation.setKeys([{frame:0,value:0},{frame:24,value:2}]);group.addTargetedAnimation(animation,target);
    }
    group.normalize(0,24);
    return {rootNodes:[target],animationGroups:[group],skeletons:[],dispose(){group.dispose();target.dispose();}};
   }};}}});
  const scope={sourceScene,actor:'monk',lane:'north:foot-w',from:'oldtown',to:'avenue'};
  resources=factory.makeScene(scope);
  assert.ok(await resources.stageAsset('synthetic.glb','crowd:elder'));
  const a=resources.materializeActor('monk','elder');
  assert.ok(resources.positionActor(a));assert.equal(await resources.styleActor(a),true);
  assert.ok(resources.stagePose(a,'idle'));
  const tracks=group.animatables.slice();
  assert.equal(resources.activateActor(a),a);assert.equal(approved,1);
  assert.equal(a.isEnabled(),true);assert.equal(group.isPlaying,true);
  assert.ok(group.animatables.every((track,i)=>track===tracks[i]&&track.paused===false));
  assert.equal(resources.dispose(),false);assert.equal(a.isEnabled(),false);
  await flushStyle();assert.equal(resources.scene.isDisposed,true);
  assert.equal(sourceScene.isDisposed,false);
  assert.equal(factory.confirmDisposed({scope,resources,gate:null,factoryStarted:true}),true);
 }finally{resources?.dispose();sourceScene.dispose();engine.dispose();}
});

function preparedMountFixture({authorize=()=>true,reserve=true,resolvePreparation,onLoad,onLook}={}){
 const Q={valid:q=>['oldtown','avenue'].includes(q),lane:k=>k==='north:foot-w'?{kind:'foot',gate:'north',mid:[52.8,-23],doors:{hi:{id:'exit',x:53.8,z:-23}}}:null,
  gate:()=>({id:'north',axis:'x',ends:{lo:{quarter:'oldtown'},hi:{quarter:'avenue'}}}),
  endOf:(g,q)=>Object.keys(g.ends).find(k=>g.ends[k].quarter===q),beyond:(g,q)=>g.ends[q==='oldtown'?'hi':'lo'],yawInto:()=>0,
  solids:()=>[{id:'exit',position:[53.8,0,-23],size:[1,2,3],open:false}]};
 const track={masterFrame:0,paused:false},group={name:'monk-destination-idle',from:0,to:12,isPlaying:false,isStarted:false,animatables:[track],
  start(){this.isStarted=true;this.isPlaying=true;track.paused=false;},goToFrame(frame){track.masterFrame=frame;},
  pause(){this.isPlaying=false;track.paused=true;},restart(){this.isPlaying=true;track.paused=false;},stop(){this.isPlaying=false;this.isStarted=false;}};
 const assets={keepTrim(){},async loadContainer(def,scene,task,id){await onLoad?.(def,id);return {scene,dispose(){},instantiateModelsToScene(){return {rootNodes:[{getScene:()=>scene}],animationGroups:[group],skeletons:[],dispose(){}};}};}};
 const looks={lookFor:()=>({}),applyLookReady:async()=>{await onLook?.();return true;},reset(){},async disposeSceneTemplates(){}};
 let active=true,resources,people,approved=0;
 const f=isolatedSceneFixture({assets,looks,Q,groundY:()=>.18,authorizeActivation:request=>{approved++;return authorize(request);},confirmGateDisposed:()=>true});
 const scope={...f.scope,account:'pilot',session:{},generation:1,leg:0,link:'north-link',lane:'north:foot-w',from:'oldtown',to:'avenue',sourceIdentity:{},sourceController:{},sourceLease:{}};
 const ledger=createOwnershipLedger(),owner=ledger.register({account:scope.account,session:scope.session,actor:scope.actor,generation:1,leg:0,quarter:scope.from,identity:scope.sourceIdentity,controller:scope.sourceController});
 const mount=createDestinationMount({Q,makeScene:s=>(resources=f.factory.makeScene(s)),isCurrent:()=>active,resolvePreparation,
  reserveDestination:reserve?ledger.reserveDestination:undefined,confirmDisposed:f.factory.confirmDisposed,
  buildGate:o=>{people=o.actorPeople();return {quarter:o.quarter,dispose(){},tick(){},actorPosition(id){const node=people.get(id)?.node;return node?{x:node.position.x,z:node.position.z,quarter:o.quarter,identity:node}:null;}};}});
 const m=mount.open(scope);assert.ok(m);
 return {m,mount,scope,ledger,owner,f,group,people,approved:()=>approved,invalidate:()=>{active=false;},
  async prepare(){assert.ok(await resources.stageAsset('elder.glb','crowd:elder'));const a=resources.materializeActor('monk','elder');assert.ok(a);assert.ok(resources.positionActor(a));assert.equal(await resources.styleActor(a),true);assert.ok(resources.stagePose(a,'idle'));return a;}};
}
test('prepared mount atomically activates the exact reserved actor before gate publication',async()=>{
 let p;
 p=preparedMountFixture({authorize:request=>{assert.equal(p.people.size,0);assert.equal(p.m.observe(),null);assert.equal(p.m.attachPrepared(request.node),false);return true;}});
 const a=await p.prepare();assert.equal(p.m.attach(a),false);assert.equal(a.isEnabled(),false);
 assert.equal(p.m.attachPrepared(a),true);assert.equal(p.approved(),1);assert.equal(p.people.size,1);assert.equal(p.m.observe().identity,a);
 assert.equal(p.group.isPlaying,true);assert.equal(p.m.attachPrepared(a),false);assert.equal(p.m.authorizeExit({}),false);
 assert.equal(p.ledger.read(p.scope.account,p.scope.actor),p.owner);
 assert.equal(p.m.close(),false);assert.equal(p.people.size,0);assert.equal(a.isEnabled(),false);await flushStyle();
 assert.equal(p.mount.recoverQuarantine(),true);assert.equal(p.f.sourceScene.isDisposed,false);
});
test('prepared mount refuses activation without an ownership reservation',async()=>{
 const p=preparedMountFixture({reserve:false}),a=await p.prepare();
 assert.equal(p.m.attachPrepared(a),false);assert.equal(p.approved(),0);assert.equal(p.people.size,0);assert.equal(a.isEnabled(),false);
 p.m.close();await flushStyle();
});
test('prepared mount refuses foreign node and legacy pre-enabled attachment',async()=>{
 const p=preparedMountFixture(),a=await p.prepare();
 assert.equal(p.m.attachPrepared(p.scope.sourceIdentity),false);assert.equal(p.approved(),0);
 a.setEnabled(true);assert.equal(p.m.attach(a),false);assert.equal(p.m.attachPrepared(a),false);assert.equal(p.people.size,0);
 a.setEnabled(false);p.m.close();await flushStyle();assert.equal(p.mount.recoverQuarantine(),true);
});
test('prepared mount refuses denied activation and holds the reservation until verified cleanup',async()=>{
 const p=preparedMountFixture({authorize:()=>false}),a=await p.prepare();
 assert.equal(p.m.attachPrepared(a),false);assert.equal(p.approved(),1);assert.equal(p.people.size,0);assert.equal(a.isEnabled(),false);
 assert.equal(p.mount.open(p.scope),null);assert.equal(p.ledger.reserveDestination(p.scope),null);
 await flushStyle();assert.equal(p.mount.recoverQuarantine(),true);assert.equal(p.f.sourceScene.isDisposed,false);
});
test('prepared mount invalidation inside authorization cannot publish a late actor',async()=>{
 let p;p=preparedMountFixture({authorize:()=>{p.invalidate();return true;}});const a=await p.prepare();
 assert.equal(p.m.attachPrepared(a),false);assert.equal(p.people.size,0);assert.equal(a.isEnabled(),false);
 assert.equal(p.ledger.reserveDestination(p.scope),null);await flushStyle();assert.equal(p.mount.recoverQuarantine(),true);
});
test('prepared mount reentrant close during authorization cannot publish or free the reserved actor',async()=>{
 let p;p=preparedMountFixture({authorize:()=>{assert.equal(p.m.close(),false);return true;}});const a=await p.prepare();
 assert.equal(p.m.attachPrepared(a),false);assert.equal(p.people.size,0);assert.equal(a.isEnabled(),false);
 assert.equal(p.ledger.reserveDestination(p.scope),null);await flushStyle();assert.equal(p.mount.recoverQuarantine(),true);
});


const chosenPreparation=()=>({actor:'monk',model:'elder',src:'elder.glb',clip:'idle'});
test('trusted mount preparation selects exact assets and publishes only after authorized activation',async()=>{
 let p,loads=0,resolutions=0;
 p=preparedMountFixture({resolvePreparation:scope=>{
  resolutions++;assert.equal(scope.actor,'monk');assert.ok(Object.isFrozen(scope));
  assert.equal(p.people.size,0);return chosenPreparation();
 },onLoad:(def,id)=>{loads++;assert.deepEqual(def,{src:'elder.glb'});assert.equal(id,'crowd:elder');},
 authorize:request=>{assert.equal(p.people.size,0);assert.equal(request.pose.clip,'idle');assert.equal(request.node.isEnabled(),false);return true;}});
 assert.equal(await p.m.prepareAndAttach(),true);
 const a=p.m.observe().identity;
 assert.equal(a.isEnabled(),true);assert.equal(p.people.size,1);assert.equal(p.approved(),1);
 assert.equal(loads,1);assert.equal(resolutions,1);assert.equal(await p.m.prepareAndAttach(),false);
 assert.equal(p.m.authorizeExit({}),false);assert.equal(p.ledger.read(p.scope.account,p.scope.actor),p.owner);
 assert.equal(p.m.close(),false);await flushStyle();assert.equal(p.mount.recoverQuarantine(),true);
});
test('trusted mount preparation is opt-in and requires reservation before model resolution',async()=>{
 let calls=0;
 const p=preparedMountFixture(),q=preparedMountFixture({reserve:false,resolvePreparation:()=>{calls++;return chosenPreparation();}});
 assert.equal(await p.m.prepareAndAttach(),false);assert.equal(await q.m.prepareAndAttach(),false);
 assert.equal(calls,0);assert.equal(p.approved(),0);assert.equal(q.approved(),0);
 p.m.close();q.m.close();
});
test('trusted mount preparation rejects foreign and incomplete descriptors without loading',async()=>{
 for(const descriptor of [{...chosenPreparation(),actor:'foreign'},{...chosenPreparation(),clip:''},{...chosenPreparation(),src:' elder.glb'},Promise.resolve(chosenPreparation())]){
  let loads=0;const p=preparedMountFixture({resolvePreparation:()=>descriptor,onLoad:()=>{loads++;}});
  assert.equal(await p.m.prepareAndAttach(),false);assert.equal(loads,0);assert.equal(p.approved(),0);
  assert.equal(p.people.size,0);assert.equal(p.f.sourceScene.isDisposed,false);
  assert.equal(p.mount.recoverQuarantine(),false);
 }
});
test('trusted mount preparation refuses duplicate attempts and holds reservation across pending import cancellation',async()=>{
 let resume;const p=preparedMountFixture({resolvePreparation:chosenPreparation,onLoad:()=>new Promise(r=>{resume=r;})});
 const pending=p.m.prepareAndAttach();assert.equal(typeof resume,'function');
 assert.equal(await p.m.prepareAndAttach(),false);assert.equal(p.m.close(),false);
 assert.equal(p.ledger.reserveDestination(p.scope),null);assert.equal(p.mount.recoverQuarantine(),false);
 resume();assert.equal(await pending,false);assert.equal(p.approved(),0);assert.equal(p.people.size,0);
 assert.equal(p.mount.recoverQuarantine(),true);assert.equal(p.f.sourceScene.isDisposed,false);
});
test('trusted mount preparation rejects scope invalidation during appearance loading',async()=>{
 let resume;const p=preparedMountFixture({resolvePreparation:chosenPreparation,onLook:()=>new Promise(r=>{resume=r;})});
 const pending=p.m.prepareAndAttach();await flushStyle();assert.equal(typeof resume,'function');
 p.invalidate();resume();assert.equal(await pending,false);assert.equal(p.approved(),0);
 assert.equal(p.people.size,0);await flushStyle();assert.equal(p.mount.recoverQuarantine(),true);
 assert.equal(p.f.sourceScene.isDisposed,false);
});
test('trusted mount preparation cannot bypass resolver via legacy attachment and denied activation stays reserved',async()=>{
 const p=preparedMountFixture({resolvePreparation:chosenPreparation}),a=await p.prepare();
 assert.equal(p.m.attachPrepared(a),false);assert.equal(p.m.attach(a),false);assert.equal(p.approved(),0);
 p.m.close();await flushStyle();assert.equal(p.mount.recoverQuarantine(),true);
 const q=preparedMountFixture({resolvePreparation:chosenPreparation,authorize:()=>false});
 assert.equal(await q.m.prepareAndAttach(),false);assert.equal(q.approved(),1);assert.equal(q.people.size,0);
 await flushStyle();assert.equal(q.mount.recoverQuarantine(),true);assert.equal(q.f.sourceScene.isDisposed,false);
});


// Compose the actual isolated factory and mount against the actual source
// ownership driver; engine, scanner and assets are deterministic fixtures.
function reservedControllerFixture({onLoad=async()=>{},onLook=async()=>{},onGateTick=()=>{},onExitRelease=()=>{},blocked=()=>false,allowOwner=()=>true,settleImmediately=false,independentOwner=false,ledger:injectedLedger,session:injectedSession,privateGuardModels=false,privateHumanGuardModels=false,guardProviderFactory,verifyGate=()=>true,onGateBuild=()=>{},rendererSceneEvidence,buildDestinationGeometry,selectDestinationGeometry,nativeBabylon,nativePlacementAudit=false,placementFloor=()=>null,destinationQuarter='avenue'}={}){
 const {createReservedDestinationController,createRendererSceneDisposalEvidence}=require('../void-runner/ncz-npc-destination.js');
 const {createMountedSourceOwnership}=require('../void-runner/ncz-npc-ownership.js');
 const Q={valid:q=>['oldtown',destinationQuarter].includes(q),lane:k=>k==='north:foot-w'?{kind:'foot',gate:'north',mid:[52.8,-23],doors:{hi:{id:'exit',x:53.8,z:-23}}}:null,
  gate:()=>({id:'north',axis:'x',ends:{lo:{quarter:'oldtown'},hi:{quarter:destinationQuarter}}}),
  endOf:(g,q)=>Object.keys(g.ends).find(k=>g.ends[k].quarter===q),beyond:(g,q)=>g.ends[q==='oldtown'?'hi':'lo'],yawInto:()=>0,
  solids:()=>[{id:'exit',position:[53.8,0,-23],size:[1,2,3],open:false}]};
 const engine=nativeBabylon?new nativeBabylon.NullEngine():{};let built=0,loads=0,active=true,people=null,held=null,last=null,releaseCalls=0;
 class MockScene{constructor(e,o){assert.equal(e,engine);assert.equal(o.virtual,true);built++;this.isDisposed=false;this.meshes=[];last=this;}getEngine(){return engine;}dispose(){this.isDisposed=true;}}
 class MockTransformNode{constructor(name,scene){this.scene=scene;this.position={set(x,y,z){Object.assign(this,{x,y,z});}};this.rotation={y:0};}getScene(){return this.scene;}isDisposed(){return this.scene.isDisposed;}setEnabled(v){this.enabled=v;}isEnabled(){return this.enabled!==false;}}
 const Scene=nativeBabylon?class extends nativeBabylon.Scene{constructor(e,o){super(e,o);assert.equal(e,engine);assert.equal(o.virtual,true);built++;last=this;}}:MockScene;
 const TransformNode=nativeBabylon?nativeBabylon.TransformNode:MockTransformNode;
 const sourceScene=nativeBabylon?new nativeBabylon.Scene(engine):{getEngine:()=>engine,isDisposed:false},source=new TransformNode('source',sourceScene),ledger=injectedLedger||createOwnershipLedger();
 const owner=ledger.register({account:'pilot',session:injectedSession||{},actor:'monk',generation:1,leg:0,quarter:'oldtown',identity:source,controller:{}});
 const sourcePeople=new Map([['monk',{node:source}]]);let settlement=null,clearance=settleImmediately,retirements=0;
 const sourceActors={people:sourcePeople,retireSource(id,node,next){
  const q={actor:id,identity:node,quarter:owner.quarter,session:owner.session,user:{uid:owner.account},destinationOwner:next};
  if(!driver.canRetire(q)||sourcePeople.get(id)?.node!==node)return null;
  retirements++;sourcePeople.delete(id);node.setEnabled(false);return Object.freeze({});
 },restoreSource(ticket,old){if(old!==owner)return false;source.setEnabled(true);sourcePeople.set('monk',{node:source});return true;}};
 const candidate=Object.freeze({actor:'monk',identity:source,from:'oldtown',to:destinationQuarter,via:'north-link',lane:'north:foot-w',
  position:Object.freeze({x:50,z:-23,quarter:'oldtown',identity:source}),sourcePolicyCurrent:()=>active&&source.isEnabled(),retiredPolicyCurrent:(o,n)=>active&&o===owner&&!source.isEnabled()&&ledger.read('pilot','monk')===n,
  entryPolicyCurrent:()=>true,scanPolicyCurrent:()=>true,destinationPreparation:()=>({actor:'monk',model:'elder',src:'elder.glb',clip:'idle'})});
 const token={},request={actor:'monk',identity:source,sourceController:owner.controller,sourceLease:token,lane:candidate.lane,from:candidate.from,to:candidate.to};
 const transit={claimActorGate:()=>driver.actorHandoffContext(request)?token:null,
  reserveActorSourceEvidence:(t,p)=>t===token&&!held?(held=p):null,actorSourceReservationCurrent:(t,p)=>t===token&&held===p,
  releaseActorGateClaim:()=>{held=null;return true;},
  beginActorSourceSettlement(t,p,receipt,result){
   if(t!==token||p!==held||!driver.actorRetiredSettlementAllowed({proof:p,receipt,result})||!driver.actorSettlementVerified({proof:p,receipt,result}))return false;
   if(settlement)return settlement.receipt===receipt&&settlement.result===result;
   settlement={receipt,result};return true;
  },
  settleActorSourceRecovery(t,p,receipt,result){
   if(t!==token||p!==held||settlement?.receipt!==receipt||settlement?.result!==result||!clearance)return false;
   if(!driver.actorRetiredSettlementAllowed({proof:p,receipt,result}))return false;
   held=null;settlement=null;return true;
  },actorSourceSettlementPending:t=>t===token&&!!settlement};
 const driver=createMountedSourceOwnership({ledger,getTransit:()=>transit,scopeCurrent:()=>active});
 const track={masterFrame:0,paused:false},group={name:'monk-destination-idle',from:0,to:12,isPlaying:false,isStarted:false,animatables:[track],
  start(){this.isStarted=true;this.isPlaying=true;track.paused=false;},goToFrame(frame){track.masterFrame=frame;},
  pause(){this.isPlaying=false;track.paused=true;},restart(){this.isPlaying=true;track.paused=false;},stop(){this.isPlaying=false;this.isStarted=false;}};
 const assets={keepTrim(){},async loadContainer(def,scene,task,id){loads++;assert.equal(def.src,'elder.glb');assert.equal(id,'crowd:elder');await onLoad();return {scene,dispose(){},instantiateModelsToScene(){const child=nativeBabylon?new TransformNode('fixture-clone',scene):{getScene:()=>scene};return {rootNodes:[child],animationGroups:[group],skeletons:[],dispose(){if(nativeBabylon)child.dispose();}};}};}};
 const looks={lookFor:(model,actor)=>{assert.equal(model,'elder');assert.equal(actor,'monk');return {};},applyLookReady:async()=>{await onLook();return true;},reset(){},async disposeSceneTemplates(){}};
 if(guardProviderFactory)assets.createSceneModelProvider=guardProviderFactory;
 const controller=createReservedDestinationController({sourceDriver:driver,ledger,ownerScopeCurrent:o=>(independentOwner||active)&&allowOwner(o),Q,B:{Scene,TransformNode,Ray:nativeBabylon?.Ray,Vector3:nativeBabylon?.Vector3},engine,assets,looks,groundY:()=>.18,blocked,confirmGateDisposed:verifyGate,privateGuardModels,privateHumanGuardModels,buildDestinationGeometry,selectDestinationGeometry,rendererSceneEvidence:nativePlacementAudit?createRendererSceneDisposalEvidence({engine,sourceScene}):rendererSceneEvidence,
  buildGate:o=>{
   onGateBuild(o);
   people=o.actorPeople();const sensor={id:'exit',can:false,open:0},solid=o.doorContext.solids()[0];
   const doors={secured:true,list:[sensor],closed:()=>sensor.open===0,secure(v){this.secured=v;},release(id){
    if(this.secured||id!==sensor.id)return false;
    releaseCalls++;sensor.can=true;onExitRelease();return true;
   }};
   let evidence=null;
   return {quarter:o.quarter,laneFloor:nativePlacementAudit?placementFloor(o):undefined,doors,dispose(){evidence=completeGateEvidence();},cleanupSnapshot:()=>evidence,tick(){onGateTick();if(sensor.can){sensor.open=1;solid.open=true;}},
    actorOwnsLane:(id,node,lane)=>id==='monk'&&lane===candidate.lane&&people.get(id)?.node===node,
    actorPosition(id){const node=people.get(id)?.node;return node?{x:node.position.x,z:node.position.z,quarter:o.quarter,identity:node}:null;}};
  }});
 return {controller,driver,ledger,owner,engine,source,sourceActors,retirements:()=>retirements,clear:()=>{clearance=true;},sourceScene,group,built:()=>built,loads:()=>loads,last:()=>last,people:()=>people,releaseCalls:()=>releaseCalls,invalidate:()=>{active=false;},
  claim:()=>driver.claim(owner,candidate),scan:()=>driver.onActorSourceScanComplete(Object.freeze({actor:'monk',sourceIdentity:source,sourceController:owner.controller,sourceLease:token,lane:candidate.lane,from:candidate.from,to:candidate.to,sourceScope:driver.actorHandoffContext(request),scanStartedAt:1000,completedAt:2500}))};
}
test('reserved controller composes exact source driver, ledger, actual factory and mount only after scan',async()=>{
 const x=reservedControllerFixture();
 assert.equal(await x.controller.prepareReserved(),null);assert.equal(x.built(),0);
 assert.ok(x.claim());assert.equal(await x.controller.prepareReserved(),null);assert.equal(x.built(),0);
 assert.equal(x.scan(),true);
 const m=await x.controller.prepareReserved();assert.ok(m);assert.equal(x.built(),1);assert.equal(x.loads(),1);
 assert.equal(x.group.isPlaying,true);assert.equal(m.observe().identity,x.people().get('monk').node);
 assert.equal(x.ledger.read('pilot','monk'),x.owner);assert.equal(x.source.isEnabled(),true);
 assert.equal(await x.controller.prepareReserved(),null);assert.equal(x.built(),1);assert.equal(m.authorizeExit({}),false);
 m.close();await flushStyle();assert.equal(x.controller.recoverQuarantine(),true);
 assert.equal(x.last().isDisposed,true);assert.equal(x.sourceScene.isDisposed,false);
});

test('reserved guard options forward exact private scene provider only on explicit opt-in',async()=>{
 for(const [robots,humans] of [[false,false],[true,false],[true,true]]){
  let made=0,drained=0,provider,gateOpts,ownedScene,checks=0;
  const x=reservedControllerFixture({privateGuardModels:robots,privateHumanGuardModels:humans,
   guardProviderFactory:scene=>{
    made++;ownedScene=scene;
    provider={ownsScene:s=>s===scene,container(){},requestModel(){},onLoaded(){},instance(){},dispose(){drained++;return true;}};
    return provider;
   },onGateBuild:o=>{gateOpts=o;},verifyGate:context=>{
    checks++;assert.equal(context.resources.scene.isDisposed,true);
    assert.equal(context.resources.guardModelProvider,provider);
    return true;
   }});
  assert.equal(made,0);assert.equal(await x.controller.prepareReserved(),null);
  assert.ok(x.claim());assert.equal(x.scan(),true);
  const mount=await x.controller.prepareReserved();assert.ok(mount);
  assert.equal(made,robots?1:0);assert.equal(gateOpts.guardModelProvider,provider);
  assert.equal(gateOpts.isolatedHumanGuardModels===true,humans);
  if(robots){assert.equal(ownedScene,x.last());assert.notEqual(ownedScene,x.sourceScene);}
  assert.equal(drained,0);mount.close();await flushStyle();
  assert.equal(x.controller.recoverQuarantine(),true);
  assert.equal(drained,robots?1:0);assert.equal(checks,1);
  assert.equal(x.last().isDisposed,true);assert.equal(x.sourceScene.isDisposed,false);
 }
});
test('reserved guard options reject invalid opt-in and unavailable verifier or provider',()=>{
 const factory=()=>{throw Error('must not create a scene during controller construction');};
 assert.throws(()=>reservedControllerFixture({privateHumanGuardModels:true,guardProviderFactory:factory}),/guard/i);
 assert.throws(()=>reservedControllerFixture({privateGuardModels:'true',guardProviderFactory:factory}),/guard/i);
 assert.throws(()=>reservedControllerFixture({privateGuardModels:true,guardProviderFactory:factory,verifyGate:null}),/guard/i);
 assert.throws(()=>reservedControllerFixture({privateGuardModels:true}),/guard/i);
});
test('reserved guard options retain exact reservation after independent verifier denial',async()=>{
 let allow=false,checks=0,drained=0;
 const x=reservedControllerFixture({privateGuardModels:true,privateHumanGuardModels:true,
  guardProviderFactory:scene=>({ownsScene:s=>s===scene,container(){},requestModel(){},onLoaded(){},instance(){},dispose(){drained++;return true;}}),
  verifyGate:context=>{checks++;assert.equal(context.resources.scene.isDisposed,true);return allow;}});
 assert.ok(x.claim());assert.equal(x.scan(),true);
 const scope=x.driver.reservedDestinationScope(),mount=await x.controller.prepareReserved();assert.ok(mount);
 mount.close();await flushStyle();assert.equal(x.controller.recoverQuarantine(),false);
 assert.equal(x.ledger.reserveDestination(scope),null);assert.equal(drained,1);assert.equal(checks,1);
 allow=true;assert.equal(x.controller.recoverQuarantine(),true);
 assert.equal(checks,2);assert.equal(x.controller.recoverQuarantine(),false);
 const release=x.ledger.reserveDestination(scope);assert.equal(typeof release,'function');assert.equal(release(),true);
 assert.equal(x.sourceScene.isDisposed,false);
});

test('reserved controller serializes concurrent prepare calls and does not activate after scope loss',async()=>{
 let unblock;const wait=new Promise(resolve=>{unblock=resolve;});
 const x=reservedControllerFixture({onLoad:()=>wait});assert.ok(x.claim());assert.equal(x.scan(),true);
 const p=x.controller.prepareReserved();assert.equal(await x.controller.prepareReserved(),null);
 assert.equal(x.built(),1);assert.equal(x.loads(),1);assert.equal(x.controller.recoverQuarantine(),false);
 x.invalidate();unblock();assert.equal(await p,null);await flushStyle();
 assert.equal(x.people().size,0);assert.equal(x.group.isPlaying,false);
 assert.equal(x.ledger.read('pilot','monk'),x.owner);assert.equal(x.source.isEnabled(),true);
 assert.equal(x.sourceScene.isDisposed,false);
});
test('reserved controller closes late appearance without publishing or transferring source ownership',async()=>{
 let x; x=reservedControllerFixture({onLook:async()=>x.invalidate()});
 assert.ok(x.claim());assert.equal(x.scan(),true);assert.equal(await x.controller.prepareReserved(),null);
 await flushStyle();assert.equal(x.people().size,0);assert.equal(x.group.isPlaying,false);
 assert.equal(x.ledger.read('pilot','monk'),x.owner);assert.equal(x.source.isEnabled(),true);
 assert.equal(x.controller.recoverQuarantine(),true);assert.equal(x.last().isDisposed,true);
});


test('reserved controller accepts only the original scanner proof and waits for the exit door before bounded walking',async()=>{
 const x=reservedControllerFixture();assert.ok(x.claim());assert.equal(x.scan(),true);
 const m=await x.controller.prepareReserved();assert.ok(m);
 const proof=x.driver.reservedEvidence();assert.ok(proof);
 assert.equal(m.issueArrivalReceipt(),null);
 assert.equal(m.authorizeExit(proof),true);assert.equal(x.releaseCalls(),1);
 assert.equal(m.authorizeExit(proof),false);assert.equal(x.releaseCalls(),1);
 assert.equal(m.stepExit(.08,2),null,'released is not yet physically open');
 assert.equal(m.tick(.08,1),true);
 const before=m.observe();
 const after=m.stepExit(.08,2);assert.ok(after);assert.ok(after.x>before.x);
 assert.ok(after.x-before.x<=.120001);assert.equal(after.z,before.z);
 for(let i=0;i<40&&!m.observeArrival();i++)m.stepExit(.08,2);
 const arrived=m.observeArrival();assert.ok(arrived);assert.ok(Math.abs(arrived.x-54.9)<.0001);
 const receipt=m.issueArrivalReceipt();assert.ok(receipt);
 assert.equal(m.issueArrivalReceipt(),null);
 assert.equal(m.consumeArrivalReceipt({}),null);
 assert.equal(m.consumeArrivalReceipt(receipt).identity,arrived.identity);
 assert.equal(m.consumeArrivalReceipt(receipt),null);
 assert.equal(x.ledger.read('pilot','monk'),x.owner);assert.equal(x.source.isEnabled(),true);
 m.close();await flushStyle();assert.equal(x.controller.recoverQuarantine(),true);
 assert.equal(x.sourceScene.isDisposed,false);
});


test('reserved controller never writes movement after final permission callback revokes source scope',async()=>{
 for(const swept of [false,true]){
  const blocked=()=>false;
  if(swept)blocked.segment=()=>false;
  const x=reservedControllerFixture({blocked});
  assert.ok(x.claim());assert.equal(x.scan(),true);
  const m=await x.controller.prepareReserved();assert.ok(m);
  assert.equal(m.authorizeExit(x.driver.reservedEvidence()),true);
  assert.equal(m.tick(.08,1),true);
  const node=x.people().get('monk').node,before={x:node.position.x,z:node.position.z};
  let calls=0;
  assert.equal(m.stepExit(.08,2,()=>{if(++calls===2)x.invalidate();return true;}),null);
  assert.equal(calls,2);
  assert.equal(node.position.x,before.x);assert.equal(node.position.z,before.z);
  assert.equal(m.issueArrivalReceipt(),null);
  assert.equal(x.ledger.read('pilot','monk'),x.owner);assert.equal(x.source.isEnabled(),true);
  await flushStyle();assert.equal(x.controller.recoverQuarantine(),true);
  assert.equal(x.sourceScene.isDisposed,false);
 }
});

test('reserved controller rejects a field-identical but unreserved scanner proof without releasing the door',async()=>{
 const x=reservedControllerFixture();assert.ok(x.claim());assert.equal(x.scan(),true);
 const m=await x.controller.prepareReserved();assert.ok(m);
 const proof=x.driver.reservedEvidence();assert.ok(proof);
 assert.equal(m.authorizeExit(Object.freeze({...proof})),false);assert.equal(x.releaseCalls(),0);
 assert.equal(m.authorizeExit(proof),false);assert.equal(m.observe(),null);
 assert.equal(x.ledger.read('pilot','monk'),x.owner);assert.equal(x.source.isEnabled(),true);
 await flushStyle();assert.equal(x.controller.recoverQuarantine(),true);
});

test('reserved controller prevents arrival receipts while exit collision blocks movement',async()=>{
 let obstacle=true;
 const x=reservedControllerFixture({blocked:()=>obstacle});assert.ok(x.claim());assert.equal(x.scan(),true);
 const m=await x.controller.prepareReserved();assert.ok(m);
 assert.equal(m.authorizeExit(x.driver.reservedEvidence()),true);assert.equal(m.tick(.08,1),true);
 const before=m.observe();assert.equal(m.stepExit(.08,2),null);
 assert.equal(m.observe().x,before.x);assert.equal(m.issueArrivalReceipt(),null);
 obstacle=false;assert.ok(m.stepExit(.08,2));
 assert.equal(m.issueArrivalReceipt(),null);assert.equal(x.ledger.read('pilot','monk'),x.owner);
 m.close();await flushStyle();assert.equal(x.controller.recoverQuarantine(),true);
});

async function arrivedReservedController(options){
 const x=reservedControllerFixture(options);assert.ok(x.claim());assert.equal(x.scan(),true);
 const m=await x.controller.prepareReserved();assert.ok(m);
 assert.equal(m.authorizeExit(x.driver.reservedEvidence()),true);assert.equal(m.tick(.08,1),true);
 for(let i=0;i<40&&!m.observeArrival();i++)m.stepExit(.08,2);
 const arrival=m.observeArrival();assert.ok(arrival);
 const receipt=m.issueArrivalReceipt();assert.ok(receipt);
 return {x,m,arrival,receipt,args:{receipt,mount:m,destinationIdentity:arrival.identity,sourceActors:x.sourceActors}};
}
test('reserved controller retires source and retains exact successor through pending settlement',async()=>{
 const {x,m,arrival,args}=await arrivedReservedController();
 const settlement=x.driver.beginSettlement('monk',args);assert.ok(settlement);
 assert.equal(settlement.status,'pending');assert.equal(x.driver.settlement(),settlement);
 const next=x.ledger.read('pilot','monk');assert.equal(next,settlement.result.owner);
 assert.equal(next.identity,arrival.identity);assert.equal(next.leg,1);assert.equal(next.quarter,'avenue');
 assert.equal(m.observe().identity,next.identity);assert.equal(x.source.isEnabled(),false);
 assert.equal(x.sourceActors.people.has('monk'),false);assert.equal(x.retirements(),1);
 assert.equal(x.driver.beginSettlement('monk',args),null);assert.equal(x.driver.finishSettlement(settlement),false);
 assert.equal(x.driver.stepSettlement(settlement),'pending');assert.equal(await x.controller.prepareReserved(),null);
 x.clear();assert.equal(x.driver.stepSettlement(settlement),'settled');
 assert.equal(x.driver.finishSettlement(settlement),true);assert.equal(x.driver.settlement(),null);
 assert.equal(m.observe().identity,next.identity);assert.equal(x.sourceScene.isDisposed,false);
 m.close();await flushStyle();assert.equal(x.controller.recoverQuarantine(),true);
});
test('reserved controller rolls back when the successor owner predicate rejects promotion',async()=>{
 let checked=false;
 const {x,m,args}=await arrivedReservedController({allowOwner:()=>{checked=true;return false;}});
 assert.equal(x.driver.beginSettlement('monk',args),null);assert.equal(checked,true);
 assert.equal(x.ledger.read('pilot','monk'),x.owner);assert.equal(x.source.isEnabled(),true);
 assert.equal(x.retirements(),0);assert.equal(m.observe(),null);
 await flushStyle();assert.equal(x.controller.recoverQuarantine(),true);assert.equal(x.sourceScene.isDisposed,false);
});
test('reserved controller rejects changed arrival coordinates during owner promotion',async()=>{
 let changed=false;
 const {x,m,args}=await arrivedReservedController({allowOwner:o=>{if(!changed){changed=true;o.identity.position.x+=.5;}return true;}});
 assert.equal(x.driver.beginSettlement('monk',args),null);assert.equal(changed,true);
 assert.equal(x.ledger.read('pilot','monk'),x.owner);assert.equal(x.source.isEnabled(),true);
 assert.equal(x.retirements(),0);assert.equal(m.observe(),null);
 await flushStyle();assert.equal(x.controller.recoverQuarantine(),true);
});

test('settled owner survives original source teardown and releases only after verified destination cleanup',async()=>{
 const {x,m,args}=await arrivedReservedController({independentOwner:true,settleImmediately:true});
 const settlement=x.driver.beginSettlement('monk',args);assert.ok(settlement);
 assert.equal(settlement.status,'settled');assert.equal(x.driver.finishSettlement(settlement),true);
 const next=x.ledger.read('pilot','monk');assert.equal(next,settlement.result.owner);
 assert.equal(settlement.releaseDisposedOwner(),false);
 x.invalidate();x.sourceScene.isDisposed=true;
 assert.equal(m.observe().identity,next.identity);assert.equal(m.tick(.08,2),true);
 assert.equal(x.ledger.read('pilot','monk'),next);assert.equal(settlement.releaseDisposedOwner(),false);
 m.close();assert.equal(settlement.releaseDisposedOwner(),false);
 await flushStyle();assert.equal(x.controller.recoverQuarantine(),true);
 assert.equal(next.identity.isDisposed(),true);assert.equal(settlement.releaseDisposedOwner(),true);
 assert.equal(x.ledger.read('pilot','monk'),null);assert.equal(settlement.releaseDisposedOwner(),false);
 const replacement=x.ledger.register({...next,generation:2,leg:0,identity:{},controller:{}});
 assert.ok(replacement);assert.equal(settlement.releaseDisposedOwner(),false);
 assert.equal(x.ledger.read('pilot','monk'),replacement);
});
test('pending settlement does not release a disposed successor even after physical cleanup',async()=>{
 const {x,m,args}=await arrivedReservedController();
 const settlement=x.driver.beginSettlement('monk',args);assert.ok(settlement);
 assert.equal(settlement.status,'pending');
 const next=settlement.result.owner;
 m.close();await flushStyle();assert.equal(x.controller.recoverQuarantine(),true);
 assert.equal(next.identity.isDisposed(),true);assert.equal(settlement.releaseDisposedOwner(),false);
 assert.equal(x.ledger.read('pilot','monk'),next);
});
test('settled owner disposal cannot release the row while an onward reservation exists',async()=>{
 const {x,m,args}=await arrivedReservedController({settleImmediately:true});
 const settlement=x.driver.beginSettlement('monk',args);assert.ok(settlement);
 assert.equal(settlement.status,'settled');assert.equal(x.driver.finishSettlement(settlement),true);
 const next=settlement.result.owner;
 const release=settlement.reserveOnwardDestination({account:next.account,actor:next.actor,session:next.session,
  generation:next.generation,leg:next.leg,from:next.quarter,to:'oldtown',link:'return-link',
  sourceIdentity:next.identity,sourceController:next.controller,sourceLease:{}},()=>true);
 assert.equal(typeof release,'function');
 m.close();await flushStyle();assert.equal(x.controller.recoverQuarantine(),true);
 assert.equal(next.identity.isDisposed(),true);assert.equal(settlement.releaseDisposedOwner(),false);
 assert.equal(x.ledger.read('pilot','monk'),next);assert.equal(release(),true);
 assert.equal(settlement.releaseDisposedOwner(),true);
});


test('session registry retains exact settled mount after source teardown and retries verified disposal',async()=>{
 const {createSessionDestinationRegistry}=require('../void-runner/ncz-npc-destination.js');
 const {x,m,args}=await arrivedReservedController({independentOwner:true,settleImmediately:true});
 const settlement=x.driver.beginSettlement('monk',args);assert.ok(settlement);
 const owner=settlement.result.owner;
 const registry=createSessionDestinationRegistry({account:'pilot',session:owner.session,ledger:x.ledger});
 assert.equal(registry.retainSettled(x.driver,x.controller),owner);
 assert.equal(x.driver.settlement(),null);assert.equal(registry.retainedOwner('monk'),owner);
 assert.equal(registry.retainSettled(x.driver,x.controller),null);
 x.invalidate();x.sourceScene.isDisposed=true;
 assert.equal(registry.observe(owner).identity,owner.identity);
 assert.equal(registry.observe({...owner}),null);assert.equal(registry.dispose({...owner}),false);
 assert.equal(registry.dispose(owner),false);assert.equal(registry.retainedOwner('monk'),owner);
 await flushStyle();assert.equal(registry.dispose(owner),true);
 assert.equal(registry.retainedOwner('monk'),null);assert.equal(x.ledger.read('pilot','monk'),null);
 assert.equal(registry.dispose(owner),false);
});
test('session registry refuses pending settlement, foreign session and unrelated controller',async()=>{
 const {createSessionDestinationRegistry}=require('../void-runner/ncz-npc-destination.js');
 const {x,args}=await arrivedReservedController({independentOwner:true});
 const settlement=x.driver.beginSettlement('monk',args);assert.ok(settlement);
 const owner=settlement.result.owner,registry=createSessionDestinationRegistry({account:'pilot',session:owner.session,ledger:x.ledger});
 const foreign=createSessionDestinationRegistry({account:'pilot',session:{},ledger:x.ledger});
 assert.equal(registry.retainSettled(x.driver,x.controller),null);
 assert.equal(registry.retainedOwner('monk'),null);assert.equal(x.driver.settlement(),settlement);
 x.clear();assert.equal(x.driver.stepSettlement(settlement),'settled');
 assert.equal(foreign.retainSettled(x.driver,x.controller),null);
 assert.equal(registry.retainSettled(x.driver,reservedControllerFixture().controller),null);
 assert.equal(x.driver.settlement(),settlement);
 assert.equal(registry.retainSettled(x.driver,x.controller),owner);
 assert.equal(registry.dispose(owner),false);await flushStyle();assert.equal(registry.dispose(owner),true);
});
test('session registry retains cleanup obligation while onward reservation blocks owner release',async()=>{
 const {createSessionDestinationRegistry}=require('../void-runner/ncz-npc-destination.js');
 const {x,args}=await arrivedReservedController({settleImmediately:true});
 const settlement=x.driver.beginSettlement('monk',args);assert.ok(settlement);
 const owner=settlement.result.owner,registry=createSessionDestinationRegistry({account:'pilot',session:owner.session,ledger:x.ledger});
 assert.equal(registry.retainSettled(x.driver,x.controller),owner);
 const release=settlement.reserveOnwardDestination({account:owner.account,actor:owner.actor,session:owner.session,
  generation:owner.generation,leg:owner.leg,from:owner.quarter,to:'oldtown',link:'return-link',
  sourceIdentity:owner.identity,sourceController:owner.controller,sourceLease:{}},()=>true);
 assert.equal(typeof release,'function');
 assert.equal(registry.dispose(owner),false);await flushStyle();
 assert.equal(registry.dispose(owner),false);assert.equal(registry.retainedOwner('monk'),owner);
 assert.equal(x.ledger.read('pilot','monk'),owner);assert.equal(release(),true);
 assert.equal(registry.dispose(owner),true);assert.equal(x.ledger.read('pilot','monk'),null);
 const replacement=x.ledger.register({...owner,generation:2,leg:0,identity:{},controller:{}});
 assert.ok(replacement);assert.equal(registry.dispose(owner),false);
 assert.equal(x.ledger.read('pilot','monk'),replacement);
});


test('staged transfer waits for exact source proof, drives bounded exit, and retains only settled ownership',async()=>{
 const {createReservedDestinationTransfer,createSessionDestinationRegistry}=require('../void-runner/ncz-npc-destination.js');
 const x=reservedControllerFixture({independentOwner:true});
 const registry=createSessionDestinationRegistry({account:'pilot',session:x.owner.session,ledger:x.ledger});
 const opts={sourceDriver:x.driver,controller:x.controller,registry,sourceActors:x.sourceActors};
 const t=createReservedDestinationTransfer(opts);assert.throws(()=>createReservedDestinationTransfer(opts));
 assert.equal(await t.advance(.08,1),'waiting');assert.equal(x.built(),0);
 assert.ok(x.claim());assert.equal(await t.advance(.08,1),'waiting');assert.equal(x.built(),0);
 assert.equal(x.scan(),true);assert.equal(await t.advance(.08,1),'crossing');assert.equal(x.releaseCalls(),1);
 for(let i=0;i<50&&t.status()==='crossing';i++)await t.advance(.08,2+i);
 assert.equal(t.status(),'settling');assert.equal(x.retirements(),1);assert.equal(t.retainedOwner(),null);
 const next=x.ledger.read('pilot','monk');assert.equal(next.leg,1);assert.equal(next.quarter,'avenue');
 assert.equal(x.source.isEnabled(),false);assert.equal(await t.advance(.08,99),'settling');
 x.clear();assert.equal(await t.advance(.08,100),'retained');assert.equal(t.retainedOwner(),next);
 assert.equal(registry.retainedOwner('monk'),next);assert.equal(x.driver.settlement(),null);
 assert.equal(await t.advance(.08,101),'retained');assert.equal(x.retirements(),1);assert.equal(x.loads(),1);
 x.invalidate();assert.equal(registry.observe(next).identity,next.identity);
 assert.equal(registry.dispose(next),false);await flushStyle();assert.equal(registry.dispose(next),true);
});
test('staged transfer serializes async preparation and never advances an invalidated source',async()=>{
 const {createReservedDestinationTransfer,createSessionDestinationRegistry}=require('../void-runner/ncz-npc-destination.js');
 let unblock;const wait=new Promise(resolve=>{unblock=resolve;});
 const x=reservedControllerFixture({onLoad:()=>wait});
 const registry=createSessionDestinationRegistry({account:'pilot',session:x.owner.session,ledger:x.ledger});
 const t=createReservedDestinationTransfer({sourceDriver:x.driver,controller:x.controller,registry,sourceActors:x.sourceActors});
 assert.ok(x.claim());assert.equal(x.scan(),true);
 const p=t.advance(.08,1);assert.equal(await t.advance(.08,2),'preparing');assert.equal(x.loads(),1);
 x.invalidate();unblock();assert.equal(await p,'blocked');await flushStyle();
 assert.equal(await t.advance(.08,3),'blocked');assert.equal(x.releaseCalls(),0);assert.equal(x.retirements(),0);
 assert.equal(x.ledger.read('pilot','monk'),x.owner);assert.equal(x.source.isEnabled(),true);
 assert.equal(registry.retainedOwner('monk'),null);x.controller.recoverQuarantine();
 assert.equal(x.last().isDisposed,true);assert.equal(x.sourceScene.isDisposed,false);
});
test('staged transfer waits for collision clearance and refuses mismatched source controller',async()=>{
 const {createReservedDestinationTransfer,createSessionDestinationRegistry}=require('../void-runner/ncz-npc-destination.js');
 let obstacle=true;const x=reservedControllerFixture({blocked:()=>obstacle,settleImmediately:true});
 const registry=createSessionDestinationRegistry({account:'pilot',session:x.owner.session,ledger:x.ledger});
 assert.throws(()=>createReservedDestinationTransfer({sourceDriver:x.driver,controller:reservedControllerFixture().controller,registry,sourceActors:x.sourceActors}));
 const t=createReservedDestinationTransfer({sourceDriver:x.driver,controller:x.controller,registry,sourceActors:x.sourceActors});
 assert.ok(x.claim());assert.equal(x.scan(),true);assert.equal(await t.advance(.08,1),'crossing');
 for(let i=0;i<30;i++)assert.equal(await t.advance(.08,2+i),'crossing');
 assert.equal(x.retirements(),0);assert.equal(x.ledger.read('pilot','monk'),x.owner);
 obstacle=false;for(let i=0;i<50&&t.status()==='crossing';i++)await t.advance(.08,40+i);
 assert.equal(t.status(),'retained');assert.equal(x.retirements(),1);
 const owner=t.retainedOwner();assert.equal(registry.dispose(owner),false);await flushStyle();assert.equal(registry.dispose(owner),true);
});
test('staged transfer terminates after displaced private actor without retiring source',async()=>{
 const {createReservedDestinationTransfer,createSessionDestinationRegistry}=require('../void-runner/ncz-npc-destination.js');
 const x=reservedControllerFixture(),registry=createSessionDestinationRegistry({account:'pilot',session:x.owner.session,ledger:x.ledger});
 const t=createReservedDestinationTransfer({sourceDriver:x.driver,controller:x.controller,registry,sourceActors:x.sourceActors});
 assert.ok(x.claim());assert.equal(x.scan(),true);assert.equal(await t.advance(.08,1),'crossing');
 const node=x.people().get('monk').node;
 node.position.x+=.25;
 assert.equal(await t.advance(.08,2),'blocked');
 assert.equal(await t.advance(.08,3),'blocked');
 assert.equal(x.retirements(),0);assert.equal(x.ledger.read('pilot','monk'),x.owner);
 assert.equal(x.source.isEnabled(),true);assert.equal(registry.retainedOwner('monk'),null);
 await flushStyle();assert.equal(x.controller.recoverQuarantine(),true);
 assert.equal(x.last().isDisposed,true);assert.equal(x.sourceScene.isDisposed,false);
});
test('staged transfer blocks foreign session before importing or changing ownership',async()=>{
 const {createReservedDestinationTransfer,createSessionDestinationRegistry}=require('../void-runner/ncz-npc-destination.js');
 const x=reservedControllerFixture(),registry=createSessionDestinationRegistry({account:'pilot',session:{},ledger:x.ledger});
 const t=createReservedDestinationTransfer({sourceDriver:x.driver,controller:x.controller,registry,sourceActors:x.sourceActors});
 assert.ok(x.claim());assert.equal(x.scan(),true);assert.equal(await t.advance(.08,1),'blocked');
 assert.equal(x.loads(),0);assert.equal(x.retirements(),0);assert.equal(x.ledger.read('pilot','monk'),x.owner);
 assert.equal(x.source.isEnabled(),true);
});

test('staged transfer teardown before admission does not claim or import an actor',async()=>{
 const {createReservedDestinationTransfer,createSessionDestinationRegistry}=require('../void-runner/ncz-npc-destination.js');
 const x=reservedControllerFixture(),registry=createSessionDestinationRegistry({account:'pilot',session:x.owner.session,ledger:x.ledger});
 const t=createReservedDestinationTransfer({sourceDriver:x.driver,controller:x.controller,registry,sourceActors:x.sourceActors});
 assert.equal(t.requestStop(),true);assert.equal(t.status(),'blocked');
 assert.ok(x.claim());assert.equal(x.scan(),true);
 assert.equal(await t.advance(.08,1),'blocked');assert.equal(x.loads(),0);assert.equal(x.releaseCalls(),0);
 assert.equal(x.ledger.read('pilot','monk'),x.owner);assert.equal(x.source.isEnabled(),true);
});
test('staged transfer teardown during import prevents activation even while source scope remains current',async()=>{
 const {createReservedDestinationTransfer,createSessionDestinationRegistry}=require('../void-runner/ncz-npc-destination.js');
 let unblock;const wait=new Promise(resolve=>{unblock=resolve;});
 const x=reservedControllerFixture({onLoad:()=>wait}),registry=createSessionDestinationRegistry({account:'pilot',session:x.owner.session,ledger:x.ledger});
 const t=createReservedDestinationTransfer({sourceDriver:x.driver,controller:x.controller,registry,sourceActors:x.sourceActors});
 assert.ok(x.claim());assert.equal(x.scan(),true);
 const p=t.advance(.08,1);assert.equal(t.status(),'preparing');assert.equal(x.loads(),1);
 assert.equal(t.requestStop(),true);assert.equal(x.controller.recoverQuarantine(),false);
 assert.equal(await t.advance(.08,2),'preparing');
 unblock();assert.equal(await p,'blocked');await flushStyle();
 assert.equal(x.people().size,0);assert.equal(x.group.isStarted,false);assert.equal(x.releaseCalls(),0);
 assert.equal(x.retirements(),0);assert.equal(x.ledger.read('pilot','monk'),x.owner);
 assert.equal(x.source.isEnabled(),true);assert.equal(x.sourceScene.isDisposed,false);
 x.controller.recoverQuarantine();assert.equal(x.last().isDisposed,true);
 assert.equal(await x.controller.prepareReserved(),null);assert.equal(x.loads(),1);
});
test('staged transfer teardown during exit preserves original authority and closes only the destination',async()=>{
 const {createReservedDestinationTransfer,createSessionDestinationRegistry}=require('../void-runner/ncz-npc-destination.js');
 const x=reservedControllerFixture(),registry=createSessionDestinationRegistry({account:'pilot',session:x.owner.session,ledger:x.ledger});
 const t=createReservedDestinationTransfer({sourceDriver:x.driver,controller:x.controller,registry,sourceActors:x.sourceActors});
 assert.ok(x.claim());assert.equal(x.scan(),true);assert.equal(await t.advance(.08,1),'crossing');
 assert.equal(await t.advance(.08,2),'crossing');const proof=x.driver.reservedEvidence();
 assert.equal(t.requestStop(),true);assert.equal(t.status(),'blocked');
 assert.equal(await t.advance(.08,3),'blocked');assert.equal(x.retirements(),0);
 assert.equal(x.driver.reservedEvidence(),proof);assert.equal(x.ledger.read('pilot','monk'),x.owner);
 assert.equal(x.source.isEnabled(),true);assert.equal(x.sourceScene.isDisposed,false);
 await flushStyle();x.controller.recoverQuarantine();assert.equal(x.last().isDisposed,true);
 assert.equal(x.people().size,0);assert.equal(registry.retainedOwner('monk'),null);
});
test('staged transfer teardown cannot interrupt pending settlement or retire its promoted owner',async()=>{
 const {createReservedDestinationTransfer,createSessionDestinationRegistry}=require('../void-runner/ncz-npc-destination.js');
 const x=reservedControllerFixture({independentOwner:true}),registry=createSessionDestinationRegistry({account:'pilot',session:x.owner.session,ledger:x.ledger});
 const t=createReservedDestinationTransfer({sourceDriver:x.driver,controller:x.controller,registry,sourceActors:x.sourceActors});
 assert.ok(x.claim());assert.equal(x.scan(),true);assert.equal(await t.advance(.08,1),'crossing');
 for(let i=0;i<50&&t.status()==='crossing';i++)await t.advance(.08,2+i);
 assert.equal(t.status(),'settling');const next=x.ledger.read('pilot','monk');
 assert.equal(t.requestStop(),false);assert.equal(x.last().isDisposed,false);
 assert.equal(x.ledger.read('pilot','monk'),next);assert.equal(x.source.isEnabled(),false);
 x.clear();assert.equal(await t.advance(.08,100),'retained');assert.equal(t.requestStop(),false);
 assert.equal(registry.retainedOwner('monk'),next);assert.equal(registry.observe(next).identity,next.identity);
 assert.equal(registry.dispose(next),false);await flushStyle();assert.equal(registry.dispose(next),true);
});

test('stopped transfer before admission cannot reopen its bound destination controller',async()=>{
 const {createReservedDestinationTransfer,createSessionDestinationRegistry}=require('../void-runner/ncz-npc-destination.js');
 const x=reservedControllerFixture(),registry=createSessionDestinationRegistry({account:'pilot',session:x.owner.session,ledger:x.ledger});
 const t=createReservedDestinationTransfer({sourceDriver:x.driver,controller:x.controller,registry,sourceActors:x.sourceActors});
 assert.equal(t.requestStop(),true);
 assert.ok(x.claim());assert.equal(x.scan(),true);
 assert.equal(await x.controller.prepareReserved(),null);
 assert.equal(x.built(),0);assert.equal(x.loads(),0);assert.equal(x.releaseCalls(),0);
 assert.equal(x.ledger.read('pilot','monk'),x.owner);assert.equal(x.source.isEnabled(),true);
});
test('stopped crossing cannot reopen its bound controller after verified destination disposal',async()=>{
 const {createReservedDestinationTransfer,createSessionDestinationRegistry}=require('../void-runner/ncz-npc-destination.js');
 const x=reservedControllerFixture(),registry=createSessionDestinationRegistry({account:'pilot',session:x.owner.session,ledger:x.ledger});
 const t=createReservedDestinationTransfer({sourceDriver:x.driver,controller:x.controller,registry,sourceActors:x.sourceActors});
 assert.ok(x.claim());assert.equal(x.scan(),true);assert.equal(await t.advance(.08,1),'crossing');
 const proof=x.driver.reservedEvidence();assert.equal(t.requestStop(),true);
 await flushStyle();assert.equal(x.controller.recoverQuarantine(),true);
 assert.equal(x.last().isDisposed,true);assert.equal(x.driver.reservedEvidence(),proof);
 assert.equal(await x.controller.prepareReserved(),null);
 assert.equal(x.built(),1);assert.equal(x.loads(),1);assert.equal(x.retirements(),0);
 assert.equal(x.ledger.read('pilot','monk'),x.owner);assert.equal(x.source.isEnabled(),true);
});

test('street lifecycle retains a settled destination through replacement and rejects foreign registry cleanup',async()=>{
 const {createStreetOwnershipLifecycle}=require('../void-runner/ncz-npc-ownership.js');
 const {createSessionDestinationRegistry,createReservedDestinationTransfer}=require('../void-runner/ncz-npc-destination.js');
 const life=createStreetOwnershipLifecycle({createDestinationRegistry:createSessionDestinationRegistry});
 const session={},otherSession={};
 function mount(account,campaign,onDispose=()=>{}){
  let options,disposed=false;
  const pair=life.mountPair(account,campaign,o=>{
   options=o;
   return {made:{isGateSourceDisposed:()=>disposed,disposedGateSourcesPending:()=>false,reconcileDisposedGateSources(){}},
    dispose(){onDispose();disposed=true;}};
  },{});
  return {pair,options};
 }
 let x;
 const first=mount('pilot',session,()=>{x.invalidate();x.sourceScene.isDisposed=true;});
 const registry=first.options.destinationRegistry,ledger=first.options.sourceLedger;
 x=reservedControllerFixture({ledger,session,independentOwner:true,settleImmediately:true});
 assert.ok(x.owner);assert.equal(x.owner.session,session);assert.equal(first.options.sourceGeneration,null);
 const transfer=createReservedDestinationTransfer({sourceDriver:x.driver,controller:x.controller,registry,sourceActors:x.sourceActors});
 assert.ok(x.claim());assert.equal(x.scan(),true);assert.equal(await transfer.advance(.08,1),'crossing');
 for(let i=0;i<50&&transfer.status()==='crossing';i++)await transfer.advance(.08,2+i);
 assert.equal(transfer.status(),'retained');const owner=transfer.retainedOwner();
 assert.equal(ledger.read('pilot','monk'),owner);assert.equal(registry.retainedOwner('monk'),owner);
 first.pair.dispose();assert.equal(life.retainedCount(),0);
 const second=mount('pilot',session);assert.equal(second.options.destinationRegistry,registry);
 assert.equal(registry.observe(owner).identity,owner.identity);
 assert.equal(ledger.register({...owner,generation:2,leg:0,identity:{},controller:{}}),null);
 second.pair.dispose();
 const foreign=mount('other',session);
 assert.notEqual(foreign.options.destinationRegistry,registry);
 assert.equal(foreign.options.destinationRegistry.dispose(owner),false);
 assert.equal(foreign.options.sourceLedger.read('other','monk'),null);
 foreign.pair.dispose();
 const replaced=mount('pilot',otherSession);
 assert.notEqual(replaced.options.destinationRegistry,registry);
 assert.equal(replaced.options.destinationRegistry.dispose(owner),false);
 assert.equal(ledger.register({...owner,session:otherSession,generation:2,leg:0,identity:{},controller:{}}),null);
 assert.equal(registry.dispose(owner),false);await flushStyle();assert.equal(registry.dispose(owner),true);
 const successor=ledger.register({...owner,session:otherSession,generation:2,leg:0,identity:{},controller:{}});
 assert.ok(successor);assert.equal(registry.dispose(owner),false);assert.equal(ledger.read('pilot','monk'),successor);
 assert.equal(replaced.options.sourceGeneration,null);replaced.pair.dispose();
});
test('foreign account street registry cannot admit an otherwise authorized source transfer',async()=>{
 const {createStreetOwnershipLifecycle}=require('../void-runner/ncz-npc-ownership.js');
 const {createSessionDestinationRegistry,createReservedDestinationTransfer}=require('../void-runner/ncz-npc-destination.js');
 const life=createStreetOwnershipLifecycle({createDestinationRegistry:createSessionDestinationRegistry}),session={};
 const foreign=life.begin('other',session);
 const x=reservedControllerFixture({ledger:foreign.options.sourceLedger,session});
 const transfer=createReservedDestinationTransfer({sourceDriver:x.driver,controller:x.controller,registry:foreign.options.destinationRegistry,sourceActors:x.sourceActors});
 assert.ok(x.claim());assert.equal(x.scan(),true);
 assert.equal(await transfer.advance(.08,1),'blocked');
 assert.equal(x.loads(),0);assert.equal(x.releaseCalls(),0);assert.equal(x.retirements(),0);
 assert.equal(x.ledger.read('pilot','monk'),x.owner);assert.equal(x.source.isEnabled(),true);
 assert.equal(foreign.options.destinationRegistry.retainedOwner('monk'),null);
 assert.equal(life.abort(foreign),true);
});

for(const mismatch of ['account','campaign'])test('terminal scope rejection revokes destination preparation: '+mismatch,async()=>{
 const {createReservedDestinationTransfer,createSessionDestinationRegistry}=require('../void-runner/ncz-npc-destination.js');
 const x=reservedControllerFixture();
 const registry=createSessionDestinationRegistry({account:mismatch==='account'?'other':'pilot',session:mismatch==='campaign'?{}:x.owner.session,ledger:x.ledger});
 const transfer=createReservedDestinationTransfer({sourceDriver:x.driver,controller:x.controller,registry,sourceActors:x.sourceActors});
 assert.ok(x.claim());assert.equal(x.scan(),true);
 const proof=x.driver.reservedEvidence();assert.ok(proof);
 assert.equal(await transfer.advance(.08,1),'blocked');
 // A terminal rejection must not leave a separately reachable controller
 // capable of opening a destination using the original valid source scan.
 assert.equal(await x.controller.prepareReserved(),null);
 assert.equal(await transfer.advance(.08,2),'blocked');
 assert.equal(x.loads(),0);assert.equal(x.built(),0);assert.equal(x.releaseCalls(),0);assert.equal(x.retirements(),0);
 assert.equal(x.driver.reservedEvidence(),proof);assert.equal(x.ledger.read('pilot','monk'),x.owner);assert.equal(x.source.isEnabled(),true);
});

for(const callback of ['door-release','gate-tick','collision'])test('reentrant destination stop prevents receipt settlement: '+callback,async()=>{
 const {createReservedDestinationTransfer,createSessionDestinationRegistry}=require('../void-runner/ncz-npc-destination.js');
 let transfer,acknowledged=false,calls=0;
 const stop=()=>{calls++;acknowledged=transfer.requestStop();};
 const x=reservedControllerFixture({onExitRelease:callback==='door-release'?stop:()=>{},onGateTick:callback==='gate-tick'?stop:()=>{},
  blocked:()=>{if(callback==='collision')stop();return false;}});
 const registry=createSessionDestinationRegistry({account:'pilot',session:x.owner.session,ledger:x.ledger});
 transfer=createReservedDestinationTransfer({sourceDriver:x.driver,controller:x.controller,registry,sourceActors:x.sourceActors});
 assert.ok(x.claim());assert.equal(x.scan(),true);const proof=x.driver.reservedEvidence();
 const first=await transfer.advance(.08,1);
 if(callback!=='door-release'){assert.equal(first,'crossing');await transfer.advance(.08,2);}
 assert.equal(calls,1);assert.equal(acknowledged,true);assert.equal(transfer.status(),'blocked');
 assert.equal(x.retirements(),0);assert.equal(x.driver.reservedEvidence(),proof);
 assert.equal(x.ledger.read('pilot','monk'),x.owner);assert.equal(x.source.isEnabled(),true);
 assert.equal(registry.retainedOwner('monk'),null);
 await flushStyle();x.controller.recoverQuarantine();
 assert.equal(x.last().isDisposed,true);assert.equal(x.sourceScene.isDisposed,false);
 assert.equal(await x.controller.prepareReserved(),null);assert.equal(x.loads(),1);
 assert.equal(await transfer.advance(.08,3),'blocked');
});

for(const initial of ['deny','throw','confirm'])test('guarded synchronous disposal requires trusted resource verification: '+initial,()=>{
 const ledger=createOwnershipLedger();let mode=initial,calls=0,m,f;
 f=fixture({ledger,confirmDisposed:context=>{
  calls++;assert.ok(Object.isFrozen(context));assert.equal(context.scope.sourceIdentity,f.sourceIdentity);
  assert.equal(context.resources.scene,f.scene);assert.ok(context.gate);
  assert.equal(m.close(),false);assert.equal(f.mount.recoverQuarantine(),false);
  assert.equal(f.mount.open(f.scope),null);
  if(mode==='throw')throw Error('gate cleanup not verified');
  return mode==='confirm';
 }});
 m=f.mount.open(f.scope);assert.ok(m);
 assert.equal(m.close(),initial==='confirm');assert.equal(calls,1);
 assert.deepEqual(f.counts(),[1,1,0]);
 if(initial!=='confirm'){
  assert.equal(ledger.reserveDestination(f.scope),null);assert.equal(f.mount.open(f.scope),null);
  mode='confirm';assert.equal(f.mount.recoverQuarantine(),true);assert.equal(calls,2);
 }
 assert.equal(m.close(),true);assert.equal(f.mount.recoverQuarantine(),false);
 assert.deepEqual(f.counts(),[1,1,0]);
 const release=ledger.reserveDestination(f.scope);assert.equal(typeof release,'function');assert.equal(release(),true);
});


// Historical evidence is captured before scene teardown by the composed
// trusted factory; the external resource verifier remains independently required.
function completeGateEvidence(changes={}){
 return Object.freeze({sceneLive:true,callbacks:true,staticResources:true,robotGuards:true,humanGuards:true,humanMaterials:true,humanTextures:true,scannerGlow:true,hologram:true,...changes});
}
test('strict isolated cleanup retains its scene until exact historical gate evidence is captured',()=>{
 let external=false,checks=0;
 const f=isolatedSceneFixture({requireGateCleanup:true,confirmGateDisposed:()=>{checks++;return external;}}),r=f.factory.makeScene(f.scope),e=completeGateEvidence(),g={cleanupSnapshot:()=>e};
 const ctx={scope:f.scope,resources:r,gate:g,factoryStarted:true,gateAttempted:true,gateOK:true};
 assert.equal(r.dispose(),false);assert.equal(r.scene.isDisposed,false);
 assert.equal(f.factory.captureGateCleanup({...ctx,resources:{}}),false);
 assert.equal(f.factory.captureGateCleanup(ctx),true);
 assert.equal(f.factory.captureGateCleanup(ctx),false);
 assert.equal(r.dispose(),true);assert.equal(r.scene.isDisposed,true);
 assert.equal(f.factory.confirmDisposed(ctx),false);assert.equal(checks,1);
 external=true;
 assert.equal(f.factory.confirmDisposed({...ctx,gate:{cleanupSnapshot:()=>e}}),false);
 assert.equal(f.factory.confirmDisposed({...ctx,gate:null}),false);
 assert.equal(f.factory.confirmDisposed(ctx),true);assert.equal(checks,2);
 assert.equal(f.sourceScene.isDisposed,false);
});
for(const fault of ['missing','mutable','false-flag','getter','changed','throw','gate-failed','partial-build'])test('strict factory permanently rejects unverified historical gate evidence: '+fault,()=>{
 let checks=0;
 const f=isolatedSceneFixture({requireGateCleanup:true,confirmGateDisposed:()=>{checks++;return true;}}),r=f.factory.makeScene(f.scope);
 let snapshot=completeGateEvidence();
 if(fault==='mutable')snapshot={...snapshot};
 if(fault==='false-flag')snapshot=completeGateEvidence({scannerGlow:false});
 if(fault==='getter'){const copy={...snapshot};Object.defineProperty(copy,'hologram',{get:()=>true,enumerable:true});snapshot=Object.freeze(copy);}
 const g={cleanupSnapshot:()=>{if(fault==='throw')throw Error('missing proof');if(fault==='missing')return null;if(fault==='changed')return completeGateEvidence();return snapshot;}};
 const ctx={scope:f.scope,resources:r,gate:fault==='partial-build'?null:g,factoryStarted:true,gateAttempted:true,gateOK:fault!=='gate-failed'};
 assert.equal(f.factory.captureGateCleanup(ctx),false);
 assert.equal(r.dispose(),true);
 g.cleanupSnapshot=()=>completeGateEvidence();
 assert.equal(f.factory.captureGateCleanup(ctx),false);
 assert.equal(f.factory.confirmDisposed(ctx),false);
 assert.equal(f.factory.confirmDisposed({...ctx,gate:null}),false);
 assert.equal(checks,0);assert.equal(f.sourceScene.isDisposed,false);
});
test('strict factory accepts scene-only recovery before gate construction was attempted',()=>{
 const f=isolatedSceneFixture({requireGateCleanup:true}),r=f.factory.makeScene(f.scope),ctx={scope:f.scope,resources:r,gate:null,factoryStarted:true,gateAttempted:false,gateOK:true};
 assert.equal(f.factory.captureGateCleanup(ctx),true);assert.equal(r.dispose(),true);
 assert.equal(f.factory.confirmDisposed(ctx),true);
});

for(const gateAttempted of [false,true])test('strict quarantine retries exact failed scene cleanup: '+gateAttempted,()=>{
 let external=false,checks=0;
 const f=isolatedSceneFixture({requireGateCleanup:true,confirmGateDisposed:()=>{checks++;return external;}}),r=f.factory.makeScene(f.scope);
 const e=completeGateEvidence(),g=gateAttempted?{cleanupSnapshot:()=>e}:null;
 const ctx={scope:f.scope,resources:r,gate:g,factoryStarted:true,gateAttempted,gateOK:true};
 assert.equal(f.factory.captureGateCleanup(ctx),true);
 f.fail(true);assert.equal(r.dispose(),false);assert.deepEqual(f.counts(),[1,1]);
 assert.equal(f.factory.confirmDisposed({...ctx,scope:{...ctx.scope}}),false);
 assert.equal(f.factory.confirmDisposed({...ctx,resources:{}}),false);
 assert.equal(f.factory.confirmDisposed({...ctx,gate:{}}),false);
 assert.deepEqual(f.counts(),[1,1]);
 assert.equal(f.factory.confirmDisposed(ctx),false);assert.deepEqual(f.counts(),[1,2]);
 assert.equal(r.scene.isDisposed,false);assert.equal(checks,0);
 f.fail(false);
 assert.equal(f.factory.confirmDisposed(ctx),!gateAttempted);
 assert.deepEqual(f.counts(),[1,3]);assert.equal(r.scene.isDisposed,true);
 assert.equal(checks,gateAttempted?1:0);
 external=true;assert.equal(f.factory.confirmDisposed(ctx),true);
 assert.deepEqual(f.counts(),[1,3]);assert.equal(f.sourceScene.isDisposed,false);
});

for(const fault of ['none','gate','scene','external'])test('trusted mount captures historical gate proof before actual isolated factory disposal: '+fault,()=>{
 let releases=0,checks=0,external=fault!=='external',resources=null,evidence=null,gateWasLive=false;
 const f=isolatedSceneFixture({requireGateCleanup:true,confirmGateDisposed:()=>{checks++;return external;}});
 const {createDestinationMount}=require('../void-runner/ncz-npc-destination.js');
 const Q={valid:q=>['oldtown','avenue'].includes(q),lane:()=>({kind:'foot',gate:'north'}),gate:()=>({id:'north',axis:'x'}),endOf:(g,q)=>q==='oldtown'?'lo':'hi',beyond:()=>({quarter:'avenue'}),solids:()=>[{id:'exit',position:[1,2,3],size:[1,2,3]}]};
 const scope={...f.scope,account:'pilot',session:{},actor:'monk',generation:1,leg:0,link:'north-link',lane:'north:foot-w',from:'oldtown',to:'avenue',sourceIdentity:{}};
 const gate={quarter:'avenue',tick(){},actorPosition(){return null;},cleanupSnapshot:()=>evidence,dispose(){gateWasLive=resources.scene.isDisposed===false;evidence=completeGateEvidence({hologram:fault!=='gate'});}};
 const m=createDestinationMount({Q,isCurrent:()=>true,makeScene:s=>resources=f.factory.makeScene(s),buildGate:()=>gate,
  reserveDestination:()=>()=>{releases++;return true;},confirmDisposed:f.factory.confirmDisposed,captureGateCleanup:f.factory.captureGateCleanup});
 const handle=m.open(scope);assert.ok(handle);f.fail(fault==='scene');
 assert.equal(resources.dispose(),false);assert.equal(resources.scene.isDisposed,false);
 assert.equal(handle.close(),fault==='none');assert.equal(gateWasLive,true);
 assert.equal(releases,fault==='none'?1:0);
 if(fault!=='none'){
  assert.equal(m.open(scope),null);
  if(fault==='scene'){assert.equal(m.recoverQuarantine(),false);assert.equal(releases,0);}
  f.fail(false);if(fault!=='scene')resources.dispose();external=true;
  if(fault==='gate')gate.cleanupSnapshot=()=>completeGateEvidence();
  assert.equal(m.recoverQuarantine(),fault!=='gate');assert.equal(releases,fault==='gate'?0:1);
 }
 assert.equal(f.sourceScene.isDisposed,false);
});

test('opt-in private gate pool delays scene destruction and retries only for exact historical context',()=>{
 let calls=0,ready=false,external=false,checks=0,pool,created;
 const assets={createSceneModelProvider(scene){created=scene;pool={ownsScene:s=>s===scene,container(){},requestModel(){},onLoaded(){},instance(){},dispose(){calls++;assert.equal(scene.isDisposed,false);return ready;}};return pool;}};
 const f=isolatedSceneFixture({assets,privateGuardModels:true,requireGateCleanup:true,confirmGateDisposed:()=>{checks++;return external;}});
 const r=f.factory.makeScene(f.scope),e=completeGateEvidence(),g={cleanupSnapshot:()=>e};
 const ctx={scope:f.scope,resources:r,gate:g,factoryStarted:true,gateAttempted:true,gateOK:true};
 assert.equal(created,r.scene);assert.equal(r.guardModelProvider,pool);
 assert.equal(r.dispose(),false);assert.equal(calls,0);assert.equal(r.scene.isDisposed,false);
 assert.equal(f.factory.captureGateCleanup(ctx),true);assert.equal(r.dispose(),false);
 assert.equal(calls,1);assert.equal(r.scene.isDisposed,false);assert.equal(checks,0);
 assert.equal(f.factory.confirmDisposed({...ctx,gate:{}}),false);
 assert.equal(f.factory.confirmDisposed({...ctx,resources:{}}),false);assert.equal(calls,1);
 assert.equal(f.factory.confirmDisposed(ctx),false);assert.equal(calls,2);
 ready=true;assert.equal(f.factory.confirmDisposed(ctx),false);assert.equal(calls,3);
 assert.equal(r.scene.isDisposed,true);assert.equal(checks,1);
 external=true;assert.equal(f.factory.confirmDisposed(ctx),true);assert.equal(calls,3);
 assert.equal(f.sourceScene.isDisposed,false);assert.deepEqual(f.counts(),[1,1]);
});
test('failed historical gate evidence stays failed after successful private pool drain',()=>{
 let ready=false,checks=0,calls=0;
 const assets={createSceneModelProvider(scene){return {ownsScene:s=>s===scene,container(){},requestModel(){},onLoaded(){},instance(){},dispose(){calls++;return ready;}};}};
 const f=isolatedSceneFixture({assets,privateGuardModels:true,requireGateCleanup:true,confirmGateDisposed:()=>{checks++;return true;}});
 const r=f.factory.makeScene(f.scope),e=completeGateEvidence({humanGuards:false}),g={cleanupSnapshot:()=>e};
 const ctx={scope:f.scope,resources:r,gate:g,factoryStarted:true,gateAttempted:true,gateOK:true};
 assert.equal(f.factory.captureGateCleanup(ctx),false);assert.equal(r.dispose(),false);
 ready=true;assert.equal(f.factory.confirmDisposed(ctx),false);assert.equal(r.scene.isDisposed,true);
 g.cleanupSnapshot=()=>completeGateEvidence();assert.equal(f.factory.captureGateCleanup(ctx),false);
 assert.equal(f.factory.confirmDisposed(ctx),false);assert.equal(checks,0);assert.equal(calls,2);
});
test('private guard provider is passed only to the isolated mount and never to source scene',()=>{
 const f=fixture(),pool={};
 f.override({scene:f.scene,parent:{getScene:()=>f.scene},guardModelProvider:pool,dispose(){return true;}});
 const m=f.mount.open(f.scope);assert.ok(m);assert.equal(f.opts().guardModelProvider,pool);
 assert.equal(f.opts().isolatedGuardModels,true);assert.equal(f.opts().scene,f.scene);assert.equal(m.close(),true);
});
test('private guard pool requires strict capture and rejects foreign ownership or uncertain disposal',()=>{
 assert.throws(()=>isolatedSceneFixture({privateGuardModels:true,assets:{createSceneModelProvider(){}}}));
 let disposed=0;
 const foreign=isolatedSceneFixture({privateGuardModels:true,requireGateCleanup:true,assets:{createSceneModelProvider(){return {ownsScene:()=>true,container(){},requestModel(){},onLoaded(){},instance(){},dispose(){disposed++;return true;}};}}});
 assert.throws(()=>foreign.factory.makeScene(foreign.scope));assert.equal(disposed,0);assert.equal(foreign.sourceScene.isDisposed,false);
 let calls=0;
 const f=isolatedSceneFixture({privateGuardModels:true,requireGateCleanup:true,assets:{createSceneModelProvider(scene){return {ownsScene:s=>s===scene,container(){},requestModel(){},onLoaded(){},instance(){},dispose(){calls++;throw Error('uncertain');}};}}});
 const r=f.factory.makeScene(f.scope),g={cleanupSnapshot:()=>completeGateEvidence()},e=g.cleanupSnapshot();g.cleanupSnapshot=()=>e;
 const ctx={scope:f.scope,resources:r,gate:g,factoryStarted:true,gateAttempted:true,gateOK:true};
 assert.equal(f.factory.captureGateCleanup(ctx),true);assert.equal(r.dispose(),false);assert.equal(f.factory.confirmDisposed(ctx),false);
 assert.equal(calls,1);assert.equal(r.scene.isDisposed,false);assert.equal(f.sourceScene.isDisposed,false);
});

test('private destination close polls exact pending gate before capturing history or releasing',()=>{
 const sourceScene={},scene={},parent={getScene:()=>scene};
 const scope={account:'pilot',session:{},actor:'iris',generation:1,leg:0,link:'north',lane:'foot',from:'a',to:'b',sourceScene,sourceIdentity:{}};
 const Q={valid:()=>true,lane:()=>({kind:'foot',gate:'north'}),gate:()=>({id:'north'}),endOf:()=> 'lo',beyond:()=>({quarter:'b'}),solids:()=>[{id:'door',position:[0,0,0],size:[1,1,1]}]};
 let phase='pending',prepares=0,disposed=0,drained=0,captured=0,verified=0,released=0,handle;
 const gate={quarter:'b',prepareClose(){prepares++;assert.equal(handle.close(),false);return phase;},dispose(){disposed++;},tick(){throw Error('closed gate ticked');},actorPosition(){return null;}};
 const resources={scene,parent,dispose(){drained++;return true;}};
 const mount=createDestinationMount({Q,isCurrent:()=>true,buildGate:()=>gate,makeScene:()=>resources,
  reserveDestination:()=>()=>{released++;return true;},
  captureGateCleanup:c=>{captured++;assert.equal(c.gate,gate);assert.equal(c.resources,resources);assert.equal(c.gateOK,true);assert.equal(drained,0);return true;},
  confirmDisposed:c=>{verified++;assert.equal(c.gate,gate);assert.equal(drained,1);return true;}});
 handle=mount.open(scope);assert.ok(handle);
 assert.equal(handle.close(),false);assert.equal(handle.tick(.1,1),false);assert.equal(handle.observe(),null);assert.equal(mount.open(scope),null);
 assert.deepEqual([prepares,disposed,drained,captured,verified,released],[1,0,0,0,0,0]);
 assert.equal(mount.recoverQuarantine(),false);
 assert.deepEqual([prepares,disposed,drained,captured,verified,released],[2,0,0,0,0,0]);
 phase='ready';assert.equal(mount.recoverQuarantine(),true);
 assert.deepEqual([prepares,disposed,drained,captured,verified,released],[3,1,1,1,1,1]);
 assert.equal(handle.close(),true);assert.equal(mount.recoverQuarantine(),false);assert.deepEqual([prepares,disposed,drained,captured,verified,released],[3,1,1,1,1,1]);
});
test('failed private gate preparation drains without claiming historical proof or releasing',()=>{
 const sourceScene={},scene={},parent={getScene:()=>scene};
 const scope={account:'pilot',session:{},actor:'iris',generation:1,leg:0,link:'north',lane:'foot',from:'a',to:'b',sourceScene,sourceIdentity:{}};
 const Q={valid:()=>true,lane:()=>({kind:'foot',gate:'north'}),gate:()=>({id:'north'}),endOf:()=> 'lo',beyond:()=>({quarter:'b'}),solids:()=>[{id:'door',position:[0,0,0],size:[1,1,1]}]};
 let phase='pending',disposed=0,drained=0,verified=0,released=0,gateOK;
 const gate={quarter:'b',prepareClose:()=>phase,dispose(){disposed++;},tick(){},actorPosition(){return null;}};
 const mount=createDestinationMount({Q,isCurrent:()=>true,buildGate:()=>gate,makeScene:()=>({scene,parent,dispose(){drained++;return true;}}),
  reserveDestination:()=>()=>{released++;return true;},captureGateCleanup:c=>{gateOK=c.gateOK;return false;},
  confirmDisposed:()=>{verified++;return false;}});
 const handle=mount.open(scope);assert.ok(handle);assert.equal(handle.close(),false);
 phase='failed';assert.equal(mount.recoverQuarantine(),false);assert.equal(gateOK,false);
 assert.deepEqual([disposed,drained,verified,released],[1,1,0,0]);assert.equal(mount.open(scope),null);assert.equal(handle.close(),false);
 assert.equal(mount.recoverQuarantine(),false);assert.deepEqual([disposed,drained,verified,released],[1,1,1,0]);
});

test('renderer scene evidence requires the original disposal event, registry removal and exact ownership',()=>{
 const {createRendererSceneDisposalEvidence}=require('../void-runner/ncz-npc-destination.js');
 const engine={scenes:[]},sourceScene={isDisposed:false,getEngine:()=>engine,transformNodes:[]};
 engine.scenes.push(sourceScene);
 let callback,dead=false;
 const scene={isDisposed:false,getEngine:()=>engine,transformNodes:[],onDisposeObservable:{observers:[],addOnce(fn){callback=fn;const observer={};this.observers.push(observer);return observer;}}};
 const parent={getScene:()=>scene,isDisposed:()=>dead};
 scene.transformNodes.push(parent);
 const scope=Object.freeze({sourceScene,to:'avenue'}),resources=Object.freeze({scene,parent}),gate={quarter:'avenue'};
 const context={scope,resources,gate,factoryStarted:true},audit=createRendererSceneDisposalEvidence({engine,sourceScene});
 assert.equal(audit.register({...context,scope:{...scope}}),false);
 assert.equal(audit.register(context),true);
 assert.equal(audit.register(context),false);
 assert.equal(audit.confirm(context),false);
 scene.isDisposed=true;dead=true;scene.transformNodes.length=0;
 assert.equal(audit.confirm(context),false);
 callback(sourceScene);assert.equal(audit.confirm(context),false);
 callback(scene);assert.equal(audit.confirm(context),false);
 scene.onDisposeObservable.observers.length=0;
 assert.equal(audit.confirm({...context,scope:Object.freeze({...scope})}),false);
 assert.equal(audit.confirm({...context,resources:{...resources}}),false);
 assert.equal(audit.confirm({...context,gate:{...gate}}),false);
 assert.equal(audit.confirm({...context,factoryStarted:false}),false);
 engine.scenes.push(scene);assert.equal(audit.confirm(context),false);engine.scenes.pop();
 sourceScene.transformNodes.push(parent);assert.equal(audit.confirm(context),false);sourceScene.transformNodes.pop();
 assert.equal(audit.confirm(context),true);
 assert.equal(sourceScene.isDisposed,false);
 sourceScene.isDisposed=true;engine.scenes.length=0;
 assert.equal(audit.confirm(context),true);
});
test('native Babylon renderer scene evidence observes exact virtual scene disposal without touching source',()=>{
 const B=require('../void-runner/vendor/babylon-8.26.0.js');
 const {createRendererSceneDisposalEvidence}=require('../void-runner/ncz-npc-destination.js');
 const engine=new B.NullEngine(),sourceScene=new B.Scene(engine),sourceNode=new B.TransformNode('renderer-source',sourceScene);
 let resources;
 try{
  const scope=Object.freeze({sourceScene,to:'avenue'}),factory=createIsolatedSceneFactory({B,engine});
  resources=factory.makeScene(scope);
  const gate={quarter:'avenue'},context={scope,resources,gate,factoryStarted:true};
  const audit=createRendererSceneDisposalEvidence({engine,sourceScene});
  assert.equal(audit.register(context),true);
  assert.equal(audit.confirm(context),false);
  assert.equal(resources.dispose(),true);
  assert.equal(audit.confirm({...context,gate:{quarter:'avenue'}}),false);
  assert.equal(audit.confirm(context),true);
  assert.equal(sourceNode.isDisposed(),false);
  assert.deepEqual(engine.scenes,[sourceScene]);
 }finally{resources?.dispose();sourceScene.dispose();engine.dispose();}
});


// Exercise the real mount/factory lifecycle with renderer scene evidence and
// a separately controlled external-resource verdict. This is deliberately a
// test-only composition, not a gameplay renderer or proof of guard resources.
for(const fault of ['none','external-denied','history-failed','missing-registration'])test('native Babylon mount requires scene evidence AND historical and external proof: '+fault,()=>{
 const B=require('../void-runner/vendor/babylon-8.26.0.js');
 const {createRendererSceneDisposalEvidence}=require('../void-runner/ncz-npc-destination.js');
 const engine=new B.NullEngine(),sourceScene=new B.Scene(engine),sourceNode=new B.TransformNode('renderer-mount-source',sourceScene);
 let resources,exactScope,context,snapshot,ready=false,external=fault!=='external-denied',registered=false;
 let checks=0,releases=0,gateDisposals=0,gateWasLive=false;
 try{
  const audit=createRendererSceneDisposalEvidence({engine,sourceScene});
  const factory=createIsolatedSceneFactory({B,engine,requireGateCleanup:true,confirmGateDisposed:c=>{
   checks++;
   return audit.confirm(c)&&external;
  }});
  const Q={valid:q=>['oldtown','avenue'].includes(q),lane:()=>({kind:'foot',gate:'north'}),gate:()=>({id:'north',axis:'x'}),endOf:(g,q)=>q==='oldtown'?'lo':'hi',beyond:()=>({quarter:'avenue'}),solids:()=>[{id:'exit',position:[1,2,3],size:[1,2,3]}]};
  const request={account:'pilot',session:{},actor:'monk',generation:1,leg:0,link:'north-link',lane:'north:foot-w',from:'oldtown',to:'avenue',sourceScene,sourceIdentity:sourceNode};
  const gate={quarter:'avenue',tick(){},actorPosition(){return null;},prepareClose:()=>ready?'ready':'pending',cleanupSnapshot:()=>snapshot,dispose(){
   gateDisposals++;gateWasLive=resources.scene.isDisposed===false;
   snapshot=completeGateEvidence({hologram:fault!=='history-failed'});
  }};
  const mount=createDestinationMount({Q,isCurrent:()=>true,makeScene:s=>{exactScope=s;return resources=factory.makeScene(s);},buildGate:()=>{
   context=Object.freeze({scope:exactScope,resources,gate,factoryStarted:true});
   if(fault!=='missing-registration')registered=audit.register(context);
   return gate;
  },reserveDestination:()=>()=>{releases++;return true;},confirmDisposed:factory.confirmDisposed,captureGateCleanup:factory.captureGateCleanup});
  const handle=mount.open(request);assert.ok(handle);
  assert.equal(registered,fault!=='missing-registration');
  assert.equal(audit.confirm(context),false);
  assert.equal(handle.close(),false);
  assert.equal(mount.recoverQuarantine(),false);
  assert.equal(mount.open(request),null);
  assert.deepEqual([gateDisposals,checks,releases],[0,0,0]);
  assert.equal(resources.scene.isDisposed,false);
  ready=true;
  assert.equal(mount.recoverQuarantine(),fault==='none');
  assert.equal(gateWasLive,true);
  assert.equal(resources.scene.isDisposed,true);
  assert.equal(audit.confirm(context),fault!=='missing-registration');
  assert.deepEqual([gateDisposals,checks,releases],[1,fault==='history-failed'?0:1,fault==='none'?1:0]);
  if(fault!=='none'){
   assert.equal(mount.open(request),null);
   external=true;
   // Late replacement of historical evidence cannot repair a failed snapshot.
   if(fault==='history-failed')snapshot=completeGateEvidence();
   // Registration after disposal cannot retroactively establish scene proof.
   if(fault==='missing-registration')assert.equal(audit.register(context),false);
   assert.equal(mount.recoverQuarantine(),fault==='external-denied');
   assert.deepEqual([gateDisposals,checks,releases],[1,fault==='history-failed'?0:2,fault==='external-denied'?1:0]);
  }
  const released=fault==='none'||fault==='external-denied';
  assert.equal(handle.close(),released);
  if(released)assert.equal(mount.recoverQuarantine(),false);
  assert.equal(releases,released?1:0);
  assert.equal(sourceNode.isDisposed(),false);
  assert.deepEqual(engine.scenes,[sourceScene]);
 }finally{resources?.dispose();sourceScene.dispose();engine.dispose();}
});

test('reserved renderer evidence registers exact mount before actor loading and requires both proofs',async()=>{
 let context,sceneProof=false,externalProof=false,registrations=0,sceneChecks=0,externalChecks=0;
 const x=reservedControllerFixture({
  onLoad:()=>{assert.equal(registrations,1);assert.equal(context.resources.scene,x.last());},
  rendererSceneEvidence:{
   register(c){registrations++;context=c;assert.equal(Object.isFrozen(c),true);assert.equal(Object.isFrozen(c.scope),true);assert.equal(c.scope.sourceScene,x.sourceScene);assert.equal(c.resources.scene.isDisposed,false);assert.equal(c.gate.quarter,c.scope.to);return true;},
   confirm(c){sceneChecks++;assert.equal(c.scope,context.scope);assert.equal(c.resources,context.resources);assert.equal(c.gate,context.gate);assert.equal(c.resources.scene.isDisposed,true);return sceneProof;}
  },
  verifyGate(c){externalChecks++;assert.equal(c.scope,context.scope);assert.equal(c.gate,context.gate);return externalProof;}
 });
 assert.equal(await x.controller.prepareReserved(),null);assert.equal(registrations,0);
 assert.ok(x.claim());assert.equal(x.scan(),true);
 const scope=x.driver.reservedDestinationScope(),m=await x.controller.prepareReserved();assert.ok(m);
 assert.equal(registrations,1);assert.equal(sceneChecks,0);assert.equal(externalChecks,0);
 assert.equal(m.close(),false);await flushStyle();
 assert.equal(x.controller.recoverQuarantine(),false);assert.equal(sceneChecks,1);assert.equal(externalChecks,0);
 assert.equal(x.ledger.reserveDestination(scope),null);
 sceneProof=true;assert.equal(x.controller.recoverQuarantine(),false);assert.equal(sceneChecks,2);assert.equal(externalChecks,1);
 assert.equal(x.ledger.reserveDestination(scope),null);
 externalProof=true;assert.equal(x.controller.recoverQuarantine(),true);assert.equal(sceneChecks,3);assert.equal(externalChecks,2);
 assert.equal(x.controller.recoverQuarantine(),false);assert.equal(m.close(),true);assert.equal(registrations,1);
 const release=x.ledger.reserveDestination(scope);assert.equal(typeof release,'function');assert.equal(release(),true);
 assert.equal(x.sourceScene.isDisposed,false);
});
test('reserved renderer evidence denies actor preparation and retains quarantine if registration fails',async()=>{
 for(const mode of ['denied','throws']){
  let attempts=0,checks=0,external=0;
  const x=reservedControllerFixture({rendererSceneEvidence:{
   register(){attempts++;if(mode==='throws')throw Error('registration failed');return false;},
   confirm(){checks++;return true;}
  },verifyGate(){external++;return true;}});
  assert.ok(x.claim());assert.equal(x.scan(),true);
  const scope=x.driver.reservedDestinationScope();
  assert.equal(await x.controller.prepareReserved(),null);assert.equal(attempts,1);assert.equal(x.loads(),0);
  assert.equal(x.last().isDisposed,true);assert.equal(x.controller.recoverQuarantine(),false);
  assert.equal(x.ledger.reserveDestination(scope),null);assert.equal(await x.controller.prepareReserved(),null);
  assert.equal(attempts,1);assert.equal(checks,0);assert.equal(external,0);assert.equal(x.sourceScene.isDisposed,false);
 }
});
test('reserved renderer evidence requires a complete registration and external verifier contract',()=>{
 for(const evidence of [null,{}, {register:()=>true},{confirm:()=>true}])
  assert.throws(()=>reservedControllerFixture({rendererSceneEvidence:evidence}),/renderer disposal evidence/);
 assert.throws(()=>reservedControllerFixture({rendererSceneEvidence:{register:()=>true,confirm:()=>true},verifyGate:null}),/renderer disposal evidence/);
});


// Use real Babylon scene/node disposal through the reserved controller, rather
// than injecting a precomputed scene-verification boolean. Gate, asset and
// animation providers remain fixtures; this does not verify live guard/GPU cleanup.
for(const mode of ['external-denial','cancel-during-load'])test('native Babylon reserved controller composes renderer audit: '+mode,async()=>{
 const B=require('../void-runner/vendor/babylon-8.26.0.js');
 const {createRendererSceneDisposalEvidence}=require('../void-runner/ncz-npc-destination.js');
 let audit,registered,checks=0,externalChecks=0,allowExternal=false,resume;
 const wait=new Promise(resolve=>{resume=resolve;});
 const x=reservedControllerFixture({nativeBabylon:B,
  onLoad:()=>{assert.ok(registered);assert.equal(registered.resources.scene,x.last());if(mode==='cancel-during-load')return wait;},
  rendererSceneEvidence:{
   register(c){
    assert.equal(registered,undefined);
    assert.equal(c.scope.sourceScene,x.sourceScene);
    audit=createRendererSceneDisposalEvidence({engine:x.engine,sourceScene:x.sourceScene});
    registered=c;
    return audit.register(c);
   },
   confirm(c){checks++;assert.equal(c.scope,registered.scope);assert.equal(c.resources,registered.resources);assert.equal(c.gate,registered.gate);return audit.confirm(c);}
  },
  verifyGate(c){externalChecks++;assert.equal(c.resources.scene.isDisposed,true);return allowExternal;}
 });
 try{
  assert.ok(x.claim());assert.equal(x.scan(),true);
  const scope=x.driver.reservedDestinationScope(),pending=x.controller.prepareReserved();
  if(mode==='cancel-during-load'){
   await flushStyle();assert.ok(registered);assert.equal(x.loads(),1);
   assert.equal(x.controller.cancelPreparation(),true);
   assert.equal(x.controller.recoverQuarantine(),false);
   assert.equal(registered.resources.scene.isDisposed,false);
   assert.equal(audit.confirm(registered),false);
   assert.equal(x.ledger.reserveDestination(scope),null);
   resume();assert.equal(await pending,null);
  }else{
   const mount=await pending;assert.ok(mount);
   assert.equal(audit.confirm(registered),false);
   assert.equal(mount.close(),false);
  }
  await flushStyle();
  assert.equal(registered.resources.scene.isDisposed,true);
  assert.equal(registered.resources.parent.isDisposed(),true);
  assert.equal(audit.confirm(registered),true);
  assert.equal(x.controller.recoverQuarantine(),false);
  assert.ok(checks>0);assert.ok(externalChecks>0);
  assert.equal(x.ledger.reserveDestination(scope),null);
  assert.equal(x.ledger.read('pilot','monk'),x.owner);
  assert.equal(x.source.isEnabled(),true);
  const previous=externalChecks;allowExternal=true;
  assert.equal(x.controller.recoverQuarantine(),true);
  assert.equal(externalChecks,previous+1);
  assert.equal(x.controller.recoverQuarantine(),false);
  const release=x.ledger.reserveDestination(scope);assert.equal(typeof release,'function');assert.equal(release(),true);
  assert.equal(x.source.isDisposed(),false);
  assert.equal(x.sourceScene.isDisposed,false);
  assert.deepEqual(x.engine.scenes,[x.sourceScene]);
 }finally{resume();x.last()?.dispose();x.sourceScene.dispose();x.engine.dispose();}
});


// The source scene can retain a guard-owned observer even after the isolated
// destination is destroyed. An independent identity check must keep the
// reservation quarantined until that exact observer is removed, without
// clearing an unrelated player-scene observer.
test('native reserved destination retains quarantine for an external source-scene observer',async()=>{
 const B=require('../void-runner/vendor/babylon-8.26.0.js');
 const {createRendererSceneDisposalEvidence}=require('../void-runner/ncz-npc-destination.js');
 let audit,registered,guardObserver,playerObserver,externalChecks=0;
 const x=reservedControllerFixture({nativeBabylon:B,
  rendererSceneEvidence:{
   register(c){
    audit=createRendererSceneDisposalEvidence({engine:x.engine,sourceScene:x.sourceScene});
    registered=c;
    guardObserver=x.sourceScene.onBeforeRenderObservable.add(()=>{});
    playerObserver=x.sourceScene.onBeforeRenderObservable.add(()=>{});
    return audit.register(c);
   },
   confirm(c){return audit.confirm(c);}
  },
  verifyGate(c){
   externalChecks++;
   assert.equal(c.scope,registered.scope);
   assert.equal(c.resources,registered.resources);
   assert.equal(c.gate,registered.gate);
   assert.equal(c.resources.scene.isDisposed,true);
   const observers=x.sourceScene.onBeforeRenderObservable.observers;
   return !observers.includes(guardObserver)&&observers.includes(playerObserver);
  }
 });
 try{
  assert.ok(x.claim());assert.equal(x.scan(),true);
  const scope=x.driver.reservedDestinationScope(),mount=await x.controller.prepareReserved();
  assert.ok(mount);assert.ok(guardObserver);assert.ok(playerObserver);
  assert.equal(mount.close(),false);await flushStyle();
  assert.equal(audit.confirm(registered),true);
  assert.equal(x.controller.recoverQuarantine(),false);
  assert.ok(externalChecks>0);
  assert.equal(x.ledger.reserveDestination(scope),null);
  const obs=x.sourceScene.onBeforeRenderObservable;
  assert.ok(obs.observers.includes(guardObserver));
  assert.ok(obs.observers.includes(playerObserver));
  assert.equal(obs.remove(guardObserver),true);
  // Babylon may defer physical observer removal until the next task.
  await new Promise(resolve=>setTimeout(resolve,0));
  assert.equal(obs.observers.includes(guardObserver),false);
  assert.equal(obs.observers.includes(playerObserver),true);
  const before=externalChecks;
  assert.equal(x.controller.recoverQuarantine(),true);
  assert.equal(externalChecks,before+1);
  assert.equal(x.controller.recoverQuarantine(),false);
  const release=x.ledger.reserveDestination(scope);
  assert.equal(typeof release,'function');assert.equal(release(),true);
  assert.equal(x.ledger.read('pilot','monk'),x.owner);
  assert.equal(x.source.isDisposed(),false);
  assert.equal(x.sourceScene.isDisposed,false);
  assert.deepEqual(x.engine.scenes,[x.sourceScene]);
  assert.ok(obs.observers.includes(playerObserver));
 }finally{x.last()?.dispose();x.sourceScene.dispose();x.engine.dispose();}
});

async function visibleArrivalFixture(){
 const {createSessionDestinationRegistry}=require('../void-runner/ncz-npc-destination.js');
 const {x,args}=await arrivedReservedController({independentOwner:true,settleImmediately:true});
 const settlement=x.driver.beginSettlement('monk',args);assert.ok(settlement);
 const owner=settlement.result.owner,registry=createSessionDestinationRegistry({account:'pilot',session:owner.session,ledger:x.ledger});
 assert.equal(registry.retainSettled(x.driver,x.controller),owner);
 const scene={isDisposed:false,getEngine:()=>x.engine};
 function candidate(changes={}){
  let disposed=false,enabled=false;
  const identity={position:{x:owner.x,z:owner.z},getScene:()=>scene,isDisposed:()=>disposed,isEnabled:()=>enabled,
   dispose(){disposed=true;},setEnabled(v){enabled=v;}};
  return Object.freeze({account:owner.account,session:owner.session,actor:owner.actor,generation:owner.generation,leg:owner.leg,
   quarter:owner.quarter,identity,controller:{quarter:owner.quarter},scene,...changes});
 }
 return {x,owner,registry,settlement,scene,candidate};
}
test('visible arrival rebind preserves settled leg and waits for private cleanup',async()=>{
 const f=await visibleArrivalFixture(),c=f.candidate(),current=(o,v)=>o===f.owner&&v===c;
 assert.equal(f.settlement.rebindDisposedOwner(c,current),null);
 assert.equal(f.registry.adoptVisibleArrival(f.owner,c,current),null);
 assert.equal(f.x.ledger.read('pilot','monk'),f.owner);assert.equal(c.identity.isEnabled(),false);
 await flushStyle();
 const next=f.registry.adoptVisibleArrival(f.owner,c,current);assert.ok(next);
 assert.equal(f.owner.identity.isDisposed(),true);assert.equal(f.x.last().isDisposed,true);
 assert.equal(f.scene.isDisposed,false);assert.equal(f.x.sourceScene.isDisposed,false);
 assert.equal(next.identity,c.identity);assert.equal(next.controller,c.controller);
 for(const key of ['account','session','actor','generation','leg','quarter','x','z'])assert.equal(next[key],f.owner[key]);
 assert.equal(f.registry.retainedOwner('monk'),null);assert.equal(f.x.ledger.read('pilot','monk'),next);
 assert.equal(c.identity.isEnabled(),false);assert.equal(f.registry.adoptVisibleArrival(f.owner,c,current),null);
 assert.equal(f.x.ledger.register({...next,identity:{}}),null);
 const reservation=f.x.ledger.reserveDestination({account:next.account,session:next.session,actor:next.actor,generation:next.generation,
  leg:next.leg,from:next.quarter,to:'oldtown',link:'return',sourceIdentity:next.identity,sourceController:next.controller,sourceLease:{}});
 assert.equal(typeof reservation,'function');
 c.identity.dispose();assert.equal(f.x.ledger.releaseDisposedRebound(next),false);
 assert.equal(reservation(),true);assert.equal(f.x.ledger.releaseDisposedRebound({...next}),false);
 assert.equal(f.x.ledger.releaseDisposedInitial(next),false);assert.equal(f.x.ledger.releaseDisposedRebound(next),true);
 assert.equal(f.x.ledger.read('pilot','monk'),null);
});
test('visible arrival rebind rejects invalid candidate before private retirement',async()=>{
 const f=await visibleArrivalFixture(),scope=()=>true;
 for(const c of [f.candidate({session:{}}),f.candidate({quarter:'oldtown'}),f.candidate({controller:{quarter:'oldtown'}}),f.candidate({scene:f.x.last()})]){
  assert.equal(f.registry.adoptVisibleArrival(f.owner,c,scope),null);
 }
 const moved=f.candidate();moved.identity.position.x+=.1;
 assert.equal(f.registry.adoptVisibleArrival(f.owner,moved,scope),null);
 const enabled=f.candidate();enabled.identity.setEnabled(true);
 assert.equal(f.registry.adoptVisibleArrival(f.owner,enabled,scope),null);
 assert.equal(f.registry.adoptVisibleArrival(f.owner,f.candidate(),()=>false),null);
 assert.equal(f.registry.observe(f.owner).identity,f.owner.identity);assert.equal(f.x.last().isDisposed,false);
 assert.equal(f.registry.dispose(f.owner),false);await flushStyle();assert.equal(f.registry.dispose(f.owner),true);
});
test('visible arrival rebind keeps original row after scope loss and accepts fresh staged candidate',async()=>{
 const f=await visibleArrivalFixture(),old=f.candidate();
 assert.equal(f.registry.adoptVisibleArrival(f.owner,old,()=>true),null);
 await flushStyle();old.identity.dispose();
 assert.equal(f.registry.adoptVisibleArrival(f.owner,old,()=>false),null);
 assert.equal(f.x.ledger.read('pilot','monk'),f.owner);assert.equal(f.registry.retainedOwner('monk'),f.owner);
 const fresh=f.candidate(),next=f.registry.adoptVisibleArrival(f.owner,fresh,()=>true);
 assert.ok(next);assert.equal(next.identity,fresh.identity);assert.equal(next.leg,f.owner.leg);
 assert.equal(fresh.identity.isEnabled(),false);fresh.identity.dispose();assert.equal(f.x.ledger.releaseDisposedRebound(next),true);
});
test('visible arrival rebind refuses private retirement with an onward reservation',async()=>{
 const f=await visibleArrivalFixture(),o=f.owner,c=f.candidate();
 const release=f.settlement.reserveOnwardDestination({account:o.account,actor:o.actor,session:o.session,generation:o.generation,
  leg:o.leg,from:o.quarter,to:'oldtown',link:'return',sourceIdentity:o.identity,sourceController:o.controller,sourceLease:{}},()=>true);
 assert.equal(typeof release,'function');assert.equal(f.registry.adoptVisibleArrival(o,c,()=>true),null);
 assert.equal(f.registry.observe(o).identity,o.identity);assert.equal(f.x.last().isDisposed,false);assert.equal(release(),true);
 assert.equal(f.registry.adoptVisibleArrival(o,c,()=>true),null);await flushStyle();
 const next=f.registry.adoptVisibleArrival(o,c,()=>true);assert.ok(next);assert.equal(next.leg,o.leg);
 c.identity.dispose();assert.equal(f.x.ledger.releaseDisposedRebound(next),true);
});

// Exercise the real controller placement path with a genuine renderer audit.
for(const mode of ['exact','missing','elevated','off-centre','revoked'])test('native audited private placement: '+mode,async()=>{
 const B=require('../void-runner/vendor/babylon-8.26.0.js');
 let floor;
 const x=reservedControllerFixture({nativeBabylon:B,nativePlacementAudit:true,
  placementFloor(o){
   if(mode==='missing')return null;
   floor=B.MeshBuilder.CreateGround('registered private floor',{width:1,height:1},o.scene);
   floor.parent=o.parent;floor.position.set(mode==='off-centre'?55:52.8,mode==='elevated'?.18:.035,-23);
   return floor;
  },onLoad(){if(mode==='revoked'){
   const compute=floor.computeWorldMatrix;
   floor.computeWorldMatrix=function(...a){x.invalidate();return compute.apply(this,a);};
  }}
 });
 try{
  assert.ok(x.claim());assert.equal(x.scan(),true);
  const m=await x.controller.prepareReserved();
  if(mode==='exact'){
   assert.ok(m);const actor=x.people().get('monk').node;
   assert.equal(actor.isEnabled(),true);assert.ok(Math.abs(actor.position.y-.035)<1e-5);
   assert.deepEqual(x.engine.scenes,[x.sourceScene]);m.close();
  }else{
   assert.equal(m,null);assert.equal(x.people().has('monk'),false);
  }
  assert.equal(x.ledger.read('pilot','monk'),x.owner);assert.equal(x.source.isEnabled(),true);
  await flushStyle();
 }finally{if(x.last()&&!x.last().isDisposed)x.last().dispose();x.sourceScene.dispose();x.engine.dispose();}
});

// The optional geometry stage is after exact registration and before any actor import.
function retainedGeometryFixture(mode){
 let registered=null,drains=0,builds=0,fail=true,checks=0;
 const order=[];
 const x=reservedControllerFixture({
  rendererSceneEvidence:{register(c){registered=c;order.push('register');return true;},confirm(c){checks++;assert.equal(c.scope,registered.scope);assert.equal(c.resources,registered.resources);assert.equal(c.gate,registered.gate);assert.equal(c.resources.scene.isDisposed,true);return true;}},
  onLoad(){order.push('load');},
  buildDestinationGeometry(opts){
   builds++;order.push('geometry');assert.ok(registered);assert.equal(opts.scene,registered.resources.scene);assert.equal(opts.parent,registered.resources.parent);assert.equal(opts.quarter,registered.scope.to);assert.equal(opts.scene.isDisposed,false);
   const dispose=()=>{drains++;order.push('cleanup');assert.equal(opts.scene.isDisposed,false);assert.ok(registered.gate.cleanupSnapshot());if(mode==='retry'&&fail)throw Error('transient geometry cleanup');};
   if(mode==='retry'){const error=Error('construction rollback failed');error.retryCleanup=dispose;throw error;}
   const floor={getScene:()=>mode==='foreign'?x.sourceScene:opts.scene,isDisposed:()=>false};opts.scene.meshes.push(floor);
   if(mode==='revoked')x.invalidate();
   return Object.freeze({quarter:opts.quarter,streetFloors:Object.freeze([floor]),dispose});
  }
 });
 return {x,order,drains:()=>drains,builds:()=>builds,checks:()=>checks,allowCleanup:()=>{fail=false;}};
}
test('retained geometry: exact registration precedes construction and actor load',async()=>{
 const f=retainedGeometryFixture('success'),x=f.x;assert.ok(x.claim());assert.equal(x.scan(),true);
 const m=await x.controller.prepareReserved();assert.ok(m);assert.deepEqual(f.order,['register','geometry','load']);assert.equal(f.builds(),1);
 m.close();await flushStyle();assert.equal(x.controller.recoverQuarantine(),true);assert.equal(f.drains(),1);assert.equal(f.checks(),1);assert.equal(x.sourceScene.isDisposed,false);
});
test('retained geometry: construction rollback retry holds reservation until exact cleanup',async()=>{
 const f=retainedGeometryFixture('retry'),x=f.x;assert.ok(x.claim());assert.equal(x.scan(),true);const scope=x.driver.reservedDestinationScope();
 assert.equal(await x.controller.prepareReserved(),null);assert.equal(x.loads(),0);assert.equal(f.drains(),1);assert.equal(x.last().isDisposed,false);assert.equal(x.ledger.reserveDestination(scope),null);
 assert.equal(x.controller.recoverQuarantine(),false);assert.equal(f.drains(),2);f.allowCleanup();assert.equal(x.controller.recoverQuarantine(),true);assert.equal(f.drains(),3);assert.equal(f.checks(),1);assert.equal(x.last().isDisposed,true);assert.equal(x.sourceScene.isDisposed,false);
 const release=x.ledger.reserveDestination(scope);assert.equal(typeof release,'function');assert.equal(release(),true);
});
test('retained geometry: scope loss prevents actor import and disposes exact geometry',async()=>{
 const f=retainedGeometryFixture('revoked'),x=f.x;assert.ok(x.claim());assert.equal(x.scan(),true);
 assert.equal(await x.controller.prepareReserved(),null);assert.equal(f.builds(),1);assert.equal(x.loads(),0);assert.equal(f.drains(),1);assert.equal(x.last().isDisposed,true);assert.equal(x.sourceScene.isDisposed,false);
});
test('retained geometry: a foreign floor never authorizes foreign cleanup or reservation release',async()=>{
 const f=retainedGeometryFixture('foreign'),x=f.x;assert.ok(x.claim());assert.equal(x.scan(),true);const scope=x.driver.reservedDestinationScope();
 assert.equal(await x.controller.prepareReserved(),null);assert.equal(x.loads(),0);assert.equal(f.drains(),0);assert.equal(x.controller.recoverQuarantine(),false);assert.equal(x.ledger.reserveDestination(scope),null);assert.equal(x.sourceScene.isDisposed,false);
});
test('retained geometry: explicit opt-in requires independent renderer evidence',()=>{
 assert.throws(()=>reservedControllerFixture({buildDestinationGeometry:()=>null}),/renderer disposal evidence/);
});

 // Real authored geometry retained by the reserved controller; gate and actor
 // assets remain controlled fixtures, not canonical travel authorization.
 for(const quarter of ['industrial','industrial-rail'])test('native retained industrial geometry: '+quarter,async()=>{
  const B=require('../void-runner/vendor/babylon-8.26.0.js'),fs=require('node:fs');
  const source=fs.readFileSync(require.resolve('../void-runner/ncz-industrial.js'),'utf8');
  let floor,handle,loads=0;
  const x=reservedControllerFixture({destinationQuarter:quarter,nativeBabylon:B,nativePlacementAudit:true,
   placementFloor(o){
    floor=B.MeshBuilder.CreateGround('registered private gate floor',{width:1,height:1},o.scene);
    floor.parent=o.parent;floor.position.set(52.8,.035,-23);return floor;
   },
   buildDestinationGeometry(opts){
    assert.equal(opts.quarter,quarter);assert.equal(opts.scene,x.last());assert.notEqual(opts.scene,x.sourceScene);
    const tex=()=>{const t=B.RawTexture.CreateRGBATexture(new Uint8Array([255,255,255,255]),1,1,opts.scene,false,false);
     t.getContext=()=>({fillRect(){},fillText(){}});t.update=()=>{};return t;};
    const m={exports:{}},root={BABYLON:{...B,Texture:class{constructor(){return tex();}},DynamicTexture:class{constructor(){return tex();}}}};
    new Function('module','globalThis','URL',source)(m,root,function(p){this.href=p;});
    handle=m.exports.buildStaticDestination(opts);
    const road=handle.streetFloors[0],part=m.exports.layout(quarter).parts.find(p=>p.id==='floor');
    assert.notEqual(road,floor);assert.equal(road.getScene(),opts.scene);
    road.computeWorldMatrix(true);
    const hit=new B.Ray(new B.Vector3(part.position[0],1,part.position[2]),new B.Vector3(0,-1,0),2).intersectsMesh(road);
    assert.equal(hit.hit,true);assert.equal(hit.pickedMesh,road);assert.ok(Math.abs(hit.pickedPoint.y)<1e-5);
    return handle;
   },
   onLoad(){loads++;assert.ok(handle);assert.equal(handle.streetFloors[0].isDisposed(),false);}
  });
  try{
   const decoy=B.MeshBuilder.CreateGround('untouched source floor',{width:1,height:1},x.sourceScene);
   assert.ok(x.claim());assert.equal(x.scan(),true);
   const scope=x.driver.reservedDestinationScope(),m=await x.controller.prepareReserved();
   assert.ok(m);assert.equal(loads,1);assert.equal(x.ledger.reserveDestination(scope),null);
   assert.equal(x.source.isEnabled(),true);assert.deepEqual(x.engine.scenes,[x.sourceScene]);
   m.close();await flushStyle();x.controller.recoverQuarantine();
   assert.equal(handle.streetFloors[0].isDisposed(),true);assert.equal(x.last().isDisposed,true);
   assert.equal(decoy.isDisposed(),false);assert.equal(x.sourceScene.isDisposed,false);
   assert.equal(x.ledger.read('pilot','monk'),x.owner);
   const release=x.ledger.reserveDestination(scope);assert.equal(typeof release,'function');assert.equal(release(),true);
  }finally{if(x.last()&&!x.last().isDisposed)x.last().dispose();x.sourceScene.dispose();x.engine.dispose();}
 });

// Compose the actual renderer dependency seam with the real retained geometry controller.
 for(const quarter of ['industrial','industrial-rail'])test('native renderer-owned retained industrial geometry: '+quarter,async()=>{
  const B=require('../void-runner/vendor/babylon-8.26.0.js'),fs=require('node:fs');
  const source=fs.readFileSync(require.resolve('../void-runner/ncz-industrial.js'),'utf8');
  let floor,handle,loads=0,deps,selected=0,built=0;
  const x=reservedControllerFixture({destinationQuarter:quarter,nativeBabylon:B,nativePlacementAudit:true,
   placementFloor(o){
    floor=B.MeshBuilder.CreateGround('registered private gate floor',{width:1,height:1},o.scene);
    floor.parent=o.parent;floor.position.set(52.8,.035,-23);return floor;
   },
   selectDestinationGeometry(scope){selected++;return deps.selectDestinationGeometry(scope);},
   buildDestinationGeometry(opts){built++;return deps.buildDestinationGeometry(opts);},
   onLoad(){loads++;assert.ok(handle);assert.equal(handle.streetFloors[0].isDisposed(),false);}
  });
  const provider={buildStaticDestination(opts){
    assert.equal(opts.quarter,quarter);assert.equal(opts.scene,x.last());assert.notEqual(opts.scene,x.sourceScene);
    const tex=()=>{const t=B.RawTexture.CreateRGBATexture(new Uint8Array([255,255,255,255]),1,1,opts.scene,false,false);
     t.getContext=()=>({fillRect(){},fillText(){}});t.update=()=>{};return t;};
    const m={exports:{}},root={BABYLON:{...B,Texture:class{constructor(){return tex();}},DynamicTexture:class{constructor(){return tex();}}}};
    new Function('module','globalThis','URL',source)(m,root,function(p){this.href=p;});
    handle=m.exports.buildStaticDestination(opts);
    const road=handle.streetFloors[0],part=m.exports.layout(quarter).parts.find(p=>p.id==='floor');
    assert.notEqual(road,floor);assert.equal(road.getScene(),opts.scene);
    road.computeWorldMatrix(true);
    const hit=new B.Ray(new B.Vector3(part.position[0],1,part.position[2]),new B.Vector3(0,-1,0),2).intersectsMesh(road);
    assert.equal(hit.hit,true);assert.equal(hit.pickedMesh,road);assert.ok(Math.abs(hit.pickedPoint.y)<1e-5);
    return handle;
   }};
  const renderer=fs.readFileSync(require.resolve('../void-runner/babylon-renderer.js'),'utf8');
  const a=renderer.indexOf('  function createStreetPrivateGeometryDependencies(');
  const b=renderer.indexOf('  // Read-only physical ground evidence for a canonical gate arrival',a);
  assert.ok(a>=0&&b>a);
  const root={VoidAccount:{user:{uid:x.owner.account}},VoidIndustrial:provider};
  const record={committed:true,quarter:x.owner.quarter},mountHandle={},def={};
  const make=new Function('root','state','engine','scene','streetPreparationLive',renderer.slice(a,b)+'return createStreetPrivateGeometryDependencies;')(root,x.owner.session,x.engine,x.sourceScene,(r,h,d)=>r===record&&h===mountHandle&&d===def);
  deps=make(record,mountHandle,def);assert.ok(deps);
  try{
   const decoy=B.MeshBuilder.CreateGround('untouched source floor',{width:1,height:1},x.sourceScene);
   assert.ok(x.claim());assert.equal(x.scan(),true);
   const scope=x.driver.reservedDestinationScope(),m=await x.controller.prepareReserved();
   assert.ok(m);assert.equal(loads,1);assert.equal(selected,1);assert.equal(built,1);assert.equal(x.ledger.reserveDestination(scope),null);
   assert.equal(x.source.isEnabled(),true);assert.deepEqual(x.engine.scenes,[x.sourceScene]);
   m.close();await flushStyle();x.controller.recoverQuarantine();
   assert.equal(handle.streetFloors[0].isDisposed(),true);assert.equal(x.last().isDisposed,true);
   assert.equal(decoy.isDisposed(),false);assert.equal(x.sourceScene.isDisposed,false);
   assert.equal(x.ledger.read('pilot','monk'),x.owner);
   const release=x.ledger.reserveDestination(scope);assert.equal(typeof release,'function');assert.equal(release(),true);
  }finally{if(x.last()&&!x.last().isDisposed)x.last().dispose();x.sourceScene.dispose();x.engine.dispose();}
 });

test('retained geometry selection: exact mount scope selects supported routes and preserves other routes',async()=>{
 for(const quarter of ['avenue','industrial','industrial-rail']){
  let selected=0,built=0,disposed=0,registered=0,selectedScope;
  const x=reservedControllerFixture({destinationQuarter:quarter,
   rendererSceneEvidence:{register(c){registered++;assert.equal(c.scope,selectedScope);return true;},confirm(c){assert.equal(c.scope,selectedScope);return true;}},
   selectDestinationGeometry(scope){selected++;selectedScope=scope;assert.ok(Object.isFrozen(scope));const current=x.driver.reservedDestinationScope();for(const k of Object.keys(current))assert.equal(scope[k],current[k]);assert.equal(x.built(),0);assert.equal(registered,0);return ['industrial','industrial-rail'].includes(scope.to);},
   buildDestinationGeometry(opts){built++;assert.ok(Object.isFrozen(opts));assert.equal(opts.scope,selectedScope);assert.ok(Object.isFrozen(opts.scope));assert.equal(opts.quarter,quarter);assert.equal(registered,1);
    const floor={getScene:()=>opts.scene,isDisposed:()=>false};opts.scene.meshes.push(floor);
    return Object.freeze({quarter,streetFloors:Object.freeze([floor]),dispose(){disposed++;}});}
  });
  assert.ok(x.claim());assert.equal(x.scan(),true);
  const m=await x.controller.prepareReserved();assert.ok(m);assert.equal(selected,1);assert.equal(built,quarter==='avenue'?0:1);assert.equal(x.loads(),1);
  assert.equal(await x.controller.prepareReserved(),null);assert.equal(selected,1);
  m.close();await flushStyle();assert.equal(x.controller.recoverQuarantine(),true);
  assert.equal(disposed,built);assert.equal(x.sourceScene.isDisposed,false);
 }
});
test('retained geometry selection: invalid, throwing or revoked decision fails before allocation',async()=>{
 for(const mode of ['invalid','throw','revoked']){
  let selected=0,registered=0,built=0;
  const x=reservedControllerFixture({rendererSceneEvidence:{register(){registered++;return true;},confirm(){return true;}},
   selectDestinationGeometry(){selected++;if(mode==='throw')throw Error('selector failed');if(mode==='revoked'){x.invalidate();return true;}return undefined;},
   buildDestinationGeometry(){built++;throw Error('unexpected build');}
  });
  assert.ok(x.claim());assert.equal(x.scan(),true);assert.equal(await x.controller.prepareReserved(),null);
  assert.equal(selected,1);assert.equal(registered,0);assert.equal(built,0);assert.equal(x.built(),0);assert.equal(x.loads(),0);assert.equal(x.source.isEnabled(),true);
 }
});
test('retained geometry selection: selector cannot be installed without a builder',()=>{
 assert.throws(()=>reservedControllerFixture({selectDestinationGeometry:()=>false}),/selection requires a builder/);
});
