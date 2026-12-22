'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const O=require('../void-runner/ncz-npc-ownership.js');
const source=fs.readFileSync(path.join(__dirname,'../void-runner/babylon-renderer.js'),'utf8');
const a=source.indexOf('  let streetOwnership=null,lastStreetSweep=0;'),b=source.indexOf('  async function prepareRoom(def, task)',a);
assert.ok(a>=0&&b>a);
function fixture(){
 const state={},user={uid:'pilot'},engine={},scene={isDisposed:false,getEngine:()=>engine,meshes:[]};
 const floor={getScene:()=>scene,isDisposed:()=>false,isEnabled:()=>true};scene.meshes.push(floor);
 let optionsSeen;
 const root={VoidAccount:{user},VoidNpcOwnership:O,VoidStreetPair:{start(options){
  optionsSeen=options;
  let disposed=false,hook=null;
  const made={isGateSourceDisposed(){hook?.();return disposed;},disposedGateSourcesPending:()=>false,reconcileDisposedGateSources(){}};
  return {made,dispose(){disposed=true;},setHook(fn){hook=fn;}};
 }}};
 const builder={build(options){
  const pair=options.startStreetPair?.({scene,where:{scene:'street',quarter:'avenue'}});
  return {pair,streetPair:pair,quarter:'avenue',streetFloors:Object.freeze([floor]),dispose(){pair?.dispose();}};
 }};
 const api=new Function('root','state','VoidNeoChinatown','performance','engine','scene',
  'let districtHandle=null,room=null,roomRoot=null;'+source.slice(a,b)+
  'return {open(def,parent){room=def;roomRoot=parent;districtHandle=buildDistrictWithStreetOwnership(def,{state,parent});return districtHandle;},captureStreetPreparation,commitStreetPreparation,revokeStreetAdmission,replaceScene:value=>{scene=value;},replaceRoot:value=>{roomRoot=value;}};'
 )(root,state,builder,{now:()=>0},engine,scene);
 const def={id:'avenue',area:'street',quarter:'avenue'},parent={isDisposed:()=>false,getScene:()=>scene},task={signal:{aborted:false}};
 const handle=api.open(def,parent);
 return {...api,root,user,def,parent,scene,floor,task,handle,options:()=>optionsSeen};
}
test('renderer street preparation receipt is exact, single-use and grants no generation',()=>{
 const f=fixture(),receipt=f.captureStreetPreparation(f.handle,f.def,f.task);
 assert.ok(receipt);assert.ok(Object.isFrozen(receipt));
 assert.equal(f.captureStreetPreparation(f.handle,f.def,f.task),null);
 assert.equal(f.commitStreetPreparation(f.def,{}),false);
 assert.equal(f.commitStreetPreparation(f.def,receipt),true);
 assert.equal(f.commitStreetPreparation(f.def,receipt),false);
 assert.equal(f.options().sourceGeneration,null);
 assert.equal(f.options().readCompletedMountGeneration(),null);
});
test('renderer street preparation rejects aborted, disposed and wrong-root evidence',()=>{
 for(const invalidate of [f=>{f.task.signal.aborted=true;},f=>{f.scene.isDisposed=true;},f=>f.replaceRoot({})]){
  const f=fixture();invalidate(f);
  assert.equal(f.captureStreetPreparation(f.handle,f.def,f.task),null);
 }
});
test('renderer street commit revalidates account, quarter, task and scene after preparation',()=>{
 for(const invalidate of [f=>{f.root.VoidAccount.user={uid:'pilot'};},f=>{f.def.quarter='other';},f=>{f.task.signal.aborted=true;},f=>f.replaceScene({}),f=>f.replaceRoot({})]){
  const f=fixture(),receipt=f.captureStreetPreparation(f.handle,f.def,f.task);assert.ok(receipt);
  invalidate(f);assert.equal(f.commitStreetPreparation(f.def,receipt),false);
 }
});
test('renderer street commit consumes receipt before reentrant callback and refuses revoked mount',()=>{
 const f=fixture(),receipt=f.captureStreetPreparation(f.handle,f.def,f.task);assert.ok(receipt);
 let nested;
 f.handle.pair.setHook(()=>{nested=f.commitStreetPreparation(f.def,receipt);f.revokeStreetAdmission(f.handle);});
 assert.equal(f.commitStreetPreparation(f.def,receipt),false);
 assert.equal(nested,false);
 assert.equal(f.commitStreetPreparation(f.def,receipt),false);
});
test('renderer stale receipt and retired handle cannot consume successor receipt',()=>{
 const f=fixture(),old=f.captureStreetPreparation(f.handle,f.def,f.task);assert.ok(old);
 f.handle.dispose();
 const next=f.open(f.def,f.parent),receipt=f.captureStreetPreparation(next,f.def,f.task);assert.ok(receipt);
 f.revokeStreetAdmission(f.handle);
 assert.equal(f.commitStreetPreparation(f.def,old),false);
 assert.equal(f.commitStreetPreparation(f.def,receipt),true);
});

test('renderer receipt rejects substituted completed handle or floor membership before capture',()=>{
 for(const invalidate of [
  f=>{f.handle.streetPair={...f.handle.pair};},
  f=>{f.handle.quarter='other';},
  f=>{f.handle.streetFloors=Object.freeze([f.floor]);},
  f=>{f.scene.meshes=[];},
  f=>{f.floor.isDisposed=()=>true;},
  f=>{f.floor.isEnabled=()=>false;},
  f=>{f.floor.getScene=()=>({});}
 ]){
  const f=fixture();invalidate(f);
  assert.equal(f.captureStreetPreparation(f.handle,f.def,f.task),null);
  assert.equal(f.options().readCompletedMountGeneration(),null);
 }
});
test('renderer receipt rechecks exact completed handle and live floors at commit',()=>{
 for(const invalidate of [
  f=>{f.handle.streetPair={...f.handle.pair};},
  f=>{f.handle.quarter='other';},
  f=>{f.handle.streetFloors=Object.freeze([f.floor]);},
  f=>{f.scene.meshes=[];},
  f=>{f.floor.isDisposed=()=>true;},
  f=>{f.floor.isEnabled=()=>false;},
  f=>{f.floor.getScene=()=>({});}
 ]){
  const f=fixture(),receipt=f.captureStreetPreparation(f.handle,f.def,f.task);
  assert.ok(receipt);invalidate(f);
  assert.equal(f.commitStreetPreparation(f.def,receipt),false);
  assert.equal(f.options().readCompletedMountGeneration(),null);
 }
});
test('renderer receipt rechecks live floor membership after scheduler callback',()=>{
 const f=fixture(),receipt=f.captureStreetPreparation(f.handle,f.def,f.task);
 assert.ok(receipt);f.handle.pair.setHook(()=>{f.scene.meshes=[];});
 assert.equal(f.commitStreetPreparation(f.def,receipt),false);
 f.scene.meshes.push(f.floor);
 assert.equal(f.commitStreetPreparation(f.def,receipt),false);
 assert.equal(f.options().readCompletedMountGeneration(),null);
});
