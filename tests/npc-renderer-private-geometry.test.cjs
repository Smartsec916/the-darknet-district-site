'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const source=fs.readFileSync(require.resolve('../void-runner/babylon-renderer.js'),'utf8');
const a=source.indexOf('  function createStreetPrivateGeometryDependencies(');
const b=source.indexOf('  // Read-only physical ground evidence for a canonical gate arrival',a);
assert.ok(a>=0&&b>a);
function fixture(){
 const state={},user={uid:'pilot'},engine={scenes:[]},scene={isDisposed:false,getEngine:()=>engine,transformNodes:[]};
 const privateScene={isDisposed:false,getEngine:()=>engine,transformNodes:[]};
 const parent={getScene:()=>privateScene,isDisposed:()=>false};
 // The actual reserved controller uses new B.Scene(engine,{virtual:true}).
 privateScene.transformNodes.push(parent);engine.scenes.push(scene);
 let calls=[],live=true,liveHook=()=>{};
 const provider={buildStaticDestination(context){assert.equal(this,provider);calls.push(context);return context;}};
 const root={VoidAccount:{user},VoidIndustrial:provider};
 const record={committed:true,quarter:'oldtown'},handle={},def={};
 const make=new Function('root','state','engine','scene','streetPreparationLive',source.slice(a,b)+
 'return createStreetPrivateGeometryDependencies;')(root,state,engine,scene,(r,h,d)=>{liveHook();return r===record&&h===handle&&d===def&&live;});
 const scope=Object.freeze({account:'pilot',session:state,sourceScene:scene,from:'oldtown',to:'industrial'});
 const context=Object.freeze({scene:privateScene,parent,quarter:'industrial',quality:'low'});
 return {root,record,handle,def,state,engine,scene,privateScene,parent,provider,calls,scope,context,make:()=>make(record,handle,def),lose:()=>{live=false;},restore:()=>{live=true;},onLive:fn=>{liveHook=fn;}};
}
test('renderer selects only authored industrial quarters and preserves other gate-only destinations',()=>{
 const f=fixture(),d=f.make();assert.ok(Object.isFrozen(d));
 for(const to of ['industrial','industrial-rail','avenue','oldtown','',null]){
  const expected=to==='industrial'||to==='industrial-rail'?true:to==='avenue'?false:null;
  assert.equal(d.selectDestinationGeometry(Object.freeze({...f.scope,to})),expected);
 }
 assert.equal(d.selectDestinationGeometry({...f.scope}),null);
 for(const change of [{sourceScene:{}},{account:'other'},{session:{}},{from:'avenue'}])
  assert.equal(d.selectDestinationGeometry(Object.freeze({...f.scope,...change})),null);
 assert.equal(f.calls.length,0);
});
test('renderer refuses precommit or revoked geometry dependencies',()=>{
 const f=fixture();f.record.committed=false;assert.equal(f.make(),null);
 f.record.committed=true;const d=f.make();assert.ok(d);
 f.lose();assert.equal(d.selectDestinationGeometry(f.scope),null);
 f.restore();assert.equal(d.selectDestinationGeometry(f.scope),null);
 assert.throws(()=>d.buildDestinationGeometry(f.context),TypeError);assert.equal(f.calls.length,0);
});
test('renderer builder accepts virtual scene and refuses source, foreign and unowned geometry',()=>{
 const f=fixture(),d=f.make();
 for(const change of [{scene:f.scene},{parent:{}},{quarter:'avenue'},{scene:{...f.privateScene}}])
  assert.throws(()=>d.buildDestinationGeometry(Object.freeze({...f.context,...change})),TypeError);
 assert.throws(()=>d.buildDestinationGeometry({...f.context}),TypeError);
 f.privateScene.transformNodes=[];assert.throws(()=>d.buildDestinationGeometry(f.context),TypeError);
 f.privateScene.transformNodes=[f.parent];
 assert.equal(d.buildDestinationGeometry(f.context),f.context);
 const rail=Object.freeze({...f.context,quarter:'industrial-rail'});
 assert.equal(d.buildDestinationGeometry(rail),rail);assert.deepEqual(f.calls,[f.context,rail]);
});
test('renderer provider replacement permanently revokes a dependency pair',()=>{
 const f=fixture(),d=f.make();f.root.VoidIndustrial={...f.provider};
 assert.equal(d.selectDestinationGeometry(f.scope),null);
 f.root.VoidIndustrial=f.provider;
 assert.throws(()=>d.buildDestinationGeometry(f.context),TypeError);assert.equal(f.calls.length,0);
});
test('renderer preserves construction error and retry cleanup for controller rollback',()=>{
 const f=fixture(),failure=Object.assign(new Error('construction failed'),{retryCleanup(){return true;}});
 f.provider.buildStaticDestination=()=>{throw failure;};
 const d=f.make();assert.throws(()=>d.buildDestinationGeometry(f.context),e=>e===failure);
});

test('renderer rejects active destination scenes and virtual parents leaked into active scene membership',()=>{
 const f=fixture(),d=f.make();
 f.engine.scenes.push(f.privateScene);
 assert.throws(()=>d.buildDestinationGeometry(f.context),TypeError);
 f.engine.scenes.pop();
 f.scene.transformNodes.push(f.parent);
 assert.throws(()=>d.buildDestinationGeometry(f.context),TypeError);
 f.scene.transformNodes.pop();
 f.engine.scenes.splice(0,1);
 assert.throws(()=>d.buildDestinationGeometry(f.context),TypeError);
 f.engine.scenes.push(f.scene);
 assert.equal(d.buildDestinationGeometry(f.context),f.context);
 assert.deepEqual(f.calls,[f.context]);
});

test('renderer private geometry revokes same-UID replacement and source-quarter drift',()=>{
 for(const mutate of [
  f=>{const previous=f.root.VoidAccount.user;f.root.VoidAccount.user={uid:'pilot'};return ()=>{f.root.VoidAccount.user=previous;};},
  f=>{const previous=f.record.quarter;f.record.quarter='avenue';return ()=>{f.record.quarter=previous;};}
 ]){
  const f=fixture(),d=f.make();assert.equal(d.selectDestinationGeometry(f.scope),true);
  const restore=mutate(f);
  assert.equal(d.selectDestinationGeometry(Object.freeze({...f.scope,from:f.record.quarter})),null);
  restore();
  assert.equal(d.selectDestinationGeometry(f.scope),null);
  assert.throws(()=>d.buildDestinationGeometry(f.context),TypeError);
  assert.equal(f.calls.length,0);
 }
});
test('renderer private geometry denies identity substitution inside mounted liveness callback',()=>{
 const f=fixture(),d=f.make(),previous=f.root.VoidAccount.user;
 f.onLive(()=>{f.root.VoidAccount.user={uid:'pilot'};});
 assert.throws(()=>d.buildDestinationGeometry(f.context),TypeError);
 f.onLive(()=>{});f.root.VoidAccount.user=previous;
 assert.equal(d.selectDestinationGeometry(f.scope),null);
 assert.equal(f.calls.length,0);
});
