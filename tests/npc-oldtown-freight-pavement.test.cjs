'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const Native=require('../void-runner/vendor/babylon-8.26.0.js');
const QT=require('../void-runner/ncz-quarters.js'),T=require('../void-runner/road-taxi-rules.js');

// Build physical meshes from the same authored descriptors used by the ordinary street.
const NC=require('../void-runner/neochinatown.js');
function pavement(B,scene,parent){
 return NC.oldTownPavementSpecs().map(({size:[width,height,depth],position})=>{
  const mesh=B.MeshBuilder.CreateBox('sidewalk',{width,height,depth},scene);
  mesh.position.set(...position);mesh.parent=parent;mesh.isPickable=false;return mesh;
 });
}
test('Old Town sidewalk descriptors are fresh and use ordinary quarter culling',()=>{
 const first=NC.oldTownPavementSpecs(),second=NC.oldTownPavementSpecs();
 assert.ok(first.length>0);assert.deepEqual(first,second);
 assert.ok(first.every(({size,position:[x,y,z]})=>size[1]===.18&&y===.09&&QT.keepDetail('oldtown',x,z)));
 first[0].position[0]=123456;first[0].size[0]=999;
 assert.deepEqual(NC.oldTownPavementSpecs(),second);
});

test('Old Town freight arrival and safe release stand on authored physical pavement',()=>{
 const engine=new Native.NullEngine(),scene=new Native.Scene(engine);
 try{
  const parent=new Native.TransformNode('isolated Old Town pavement fixture',scene);
  const floors=pavement(Native,scene,parent);
  assert.ok(floors.length>0);
  const hit=(x,z)=>floors.map(mesh=>{mesh.computeWorldMatrix(true);return new Native.Ray(new Native.Vector3(x,1,z),new Native.Vector3(0,-1,0),2).intersectsMesh(mesh);}).filter(h=>h.hit);
  for(const z of [-119.7,-119.9,-120,-120.9]){
   const matches=hit(15.1,z);assert.ok(matches.length>0,'missing authored pavement at '+z);
   assert.ok(matches.every(h=>Math.abs(h.pickedPoint.y-.18)<1e-5));
  }
  assert.equal(hit(15.1,-118.5).length,0,'road centre is not pavement');
  assert.equal(hit(15.1,-121.1).length,0,'outside the south curb is not pavement');
  // A planned arrival point is not a traffic release point, even on pavement.
  const w=T.createTraffic(1,1,'oldtown'),taxi=w.taxis[0],owner={};
  Object.assign(taxi,{x:35,z:-118.5,speed:0,phase:'parked'});
  T.stepWorld(w,.05,null,[],100);
  const token=T.reserveFreightCrossing(w,owner,100);assert.ok(token);
  assert.equal(T.releaseFreightCrossing(w,token,owner,{x:15.1,z:-119.7}),false);
  assert.equal(T.releaseFreightCrossing(w,token,owner,{x:15.1,z:-120}),true);
 }finally{scene.dispose();engine.dispose();}
});


test('private Old Town freight ground owns exact authored road and curb meshes only',()=>{
 const engine=new Native.NullEngine(),active=new Native.Scene(engine),scene=new Native.Scene(engine,{virtual:true});
 try{
  const parent=new Native.TransformNode('private freight ground',scene),other=new Native.TransformNode('active owner',active);
  const decoy=Native.MeshBuilder.CreateGround('unrelated active floor',{width:200,height:200},active);
  const localDecoy=Native.MeshBuilder.CreateGround('unrelated private floor',{width:1,height:1},scene);
  const build=NC.buildOldTownFreightGround;
  assert.throws(()=>build({B:Native,scene:active,parent:other,quarter:'oldtown'}),TypeError);
  assert.throws(()=>build({B:Native,scene,parent:other,quarter:'oldtown'}),TypeError);
  assert.throws(()=>build({B:Native,scene,parent,quarter:'industrial'}),TypeError);
  const handle=build({B:Native,scene,parent,quarter:'oldtown'});
  assert.ok(Object.isFrozen(handle));assert.ok(Object.isFrozen(handle.streetFloors));
  assert.equal(handle.quarter,'oldtown');assert.equal(handle.tick,undefined);
  const floors=handle.streetFloors;
  assert.equal(floors.filter(m=>m.name==='ncz-road').length,1);
  assert.ok(floors.every(m=>m.getScene()===scene&&m.parent===parent&&!m.isPickable&&scene.meshes.includes(m)));
  assert.ok(!floors.includes(decoy)&&!floors.includes(localDecoy));
  const hit=(x,z)=>floors.map(m=>{m.computeWorldMatrix(true);return new Native.Ray(new Native.Vector3(x,1,z),new Native.Vector3(0,-1,0),2).intersectsMesh(m);}).filter(h=>h.hit).map(h=>h.pickedPoint.y);
  assert.ok(Math.abs(Math.max(...hit(15.1,-118.5)))<1e-5);
  for(const z of [-119.7,-119.9,-120,-120.9])assert.ok(Math.abs(Math.max(...hit(15.1,z))-.18)<1e-5);
  assert.equal(hit(15.1,-121.1).length,0);assert.equal(hit(12,-118.5).length,0);
  handle.dispose();handle.dispose();
  assert.ok(floors.every(m=>m.isDisposed()));
  assert.equal(parent.isDisposed(),false);assert.equal(decoy.isDisposed(),false);assert.equal(localDecoy.isDisposed(),false);
 }finally{scene.dispose();active.dispose();engine.dispose();}
});

test('private Old Town freight construction preserves exact retry cleanup on failed rollback',()=>{
 const engine=new Native.NullEngine(),scene=new Native.Scene(engine,{virtual:true});
 try{
  const parent=new Native.TransformNode('private freight ground failure',scene);
  const unrelated=Native.MeshBuilder.CreateGround('unrelated',{width:1,height:1},scene);
  const failure=new Error('box construction failed');let road,tries=0;
  const B={MeshBuilder:{CreateGround(...args){
   road=Native.MeshBuilder.CreateGround(...args);const dispose=road.dispose.bind(road);
   road.dispose=(...a)=>{if(++tries===1)throw Error('temporary disposal failure');return dispose(...a);};return road;
  },CreateBox(){throw failure;}}};
  let caught;try{NC.buildOldTownFreightGround({B,scene,parent,quarter:'oldtown'});}catch(error){caught=error;}
  assert.ok(caught instanceof AggregateError);assert.equal(caught.errors[0],failure);
  assert.equal(typeof caught.retryCleanup,'function');assert.equal(road.isDisposed(),false);
  caught.retryCleanup();caught.retryCleanup();
  assert.equal(road.isDisposed(),true);assert.equal(tries,2);
  assert.equal(parent.isDisposed(),false);assert.equal(unrelated.isDisposed(),false);
 }finally{scene.dispose();engine.dispose();}
});
