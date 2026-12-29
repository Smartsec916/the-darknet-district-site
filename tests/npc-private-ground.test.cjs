'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {createIsolatedSceneFactory}=require('../void-runner/ncz-npc-destination.js');
function fixture(required=true){
 const engine={scenes:[]};
 class Scene{
  constructor(e,{virtual=false}={}){this.e=e;this.isDisposed=false;this.meshes=[];this.transformNodes=[];if(!virtual)e.scenes.push(this);}
  getEngine(){return this.e;}
  dispose(){this.isDisposed=true;}
 }
 class TransformNode{
  constructor(name,scene){this.scene=scene;scene.transformNodes.push(this);}
  getScene(){return this.scene;}
  isDisposed(){return false;}
 }
 class Vector3{constructor(x,y,z){Object.assign(this,{x,y,z});}}
 class Ray{
  constructor(origin){this.origin=origin;}
  intersectsMesh(m){m.sampled++;if(m.onRay)m.onRay();return m.contains(this.origin)?{hit:true,pickedMesh:m.hitMesh||m,pickedPoint:{y:m.height}}:{hit:false};}
 }
 const B={Scene,TransformNode,Vector3,Ray},sourceScene=new Scene(engine);
 const scope=Object.freeze({sourceScene,actor:'npc',to:'industrial'});
 function mesh(scene,height,contains=()=>true){
  const m={height,contains,sampled:0,enabled:true,disposed:false,getScene:()=>scene,isDisposed:()=>m.disposed,isEnabled:()=>m.enabled,computeWorldMatrix(){}};
  scene.meshes.push(m);return m;
 }
 let floors,geometry;
 const factory=createIsolatedSceneFactory({B,engine,requireGateCleanup:true,geometryRequired:()=>required,
  buildDestinationGeometry({scene,quarter}){
   floors=Object.freeze([mesh(scene,0),mesh(scene,.18,p=>p.x>1)]);
   geometry=Object.freeze({quarter,streetFloors:floors,dispose(){return true;}});
   return geometry;
  }
 });
 const resources=factory.makeScene(scope),scene=resources.scene;
 const laneFloor=mesh(scene,.1),gate={quarter:scope.to,laneFloor};
 const decoy=mesh(scene,.8),foreign=mesh(sourceScene,.9);
 const context=Object.freeze({scope,resources,gate,factoryStarted:true});
 const probe=(kind='walk',x=2)=>({scope,kind,point:{x,z:0}});
 return {engine,scene,sourceScene,scope,resources,gate,laneFloor,decoy,foreign,probe,
  floors:()=>floors,prepare:()=>factory.prepareGeometry(context),ground:p=>resources.privateGroundAt(p)};
}
test('private destination ground samples exact retained lane and street floors only',()=>{
 const f=fixture();
 assert.equal(f.ground(f.probe()),null);
 assert.equal(f.prepare(),true);
 assert.equal(f.ground(f.probe('lane')),.1);
 assert.equal(f.ground(f.probe('walk',0)),0);
 assert.equal(f.ground(f.probe('connector')),.18);
 assert.equal(f.ground(f.probe('crossing')),.18);
 assert.equal(f.decoy.sampled,0);
 assert.equal(f.foreign.sampled,0);
});
test('private destination ground denies absent geometry, copied scope and malformed point',()=>{
 const f=fixture(false);assert.equal(f.prepare(),true);assert.equal(f.ground(f.probe()),null);
 const g=fixture();assert.equal(g.prepare(),true);
 assert.equal(g.ground({...g.probe(),scope:{...g.scope}}),null);
 assert.equal(g.ground(g.probe('unknown')),null);
 assert.equal(g.ground(g.probe('walk',NaN)),null);
});
test('private destination ground denies disabled, missing and foreign floor evidence',()=>{
 const f=fixture();assert.equal(f.prepare(),true);
 const floor=f.floors()[1];
 floor.enabled=false;assert.equal(f.ground(f.probe()),null);floor.enabled=true;
 f.scene.meshes.splice(f.scene.meshes.indexOf(floor),1);assert.equal(f.ground(f.probe()),null);f.scene.meshes.push(floor);
 f.sourceScene.meshes.push(floor);assert.equal(f.ground(f.probe()),null);f.sourceScene.meshes.pop();
 f.gate.laneFloor=f.decoy;assert.equal(f.ground(f.probe()),null);f.gate.laneFloor=f.laneFloor;
 floor.hitMesh=f.decoy;assert.equal(f.ground(f.probe()),null);delete floor.hitMesh;
 assert.equal(f.ground(f.probe()),.18);
});
test('private destination ground rechecks ray-time changes and rejects recursive sampling',()=>{
 const f=fixture();assert.equal(f.prepare(),true);
 const p=f.probe(),floor=f.floors()[1];
 floor.onRay=()=>{assert.equal(f.ground(p),null);p.point.x=5;};
 assert.equal(f.ground(p),null);
 floor.onRay=()=>{floor.enabled=false;};
 assert.equal(f.ground(f.probe()),null);
 floor.enabled=true;delete floor.onRay;
 assert.equal(f.ground(f.probe()),.18);
});
test('private destination ground denies active private scene, lost source and cleanup request',()=>{
 const f=fixture();assert.equal(f.prepare(),true);
 f.engine.scenes.push(f.scene);assert.equal(f.ground(f.probe()),null);f.engine.scenes.pop();
 f.sourceScene.isDisposed=true;assert.equal(f.ground(f.probe()),null);f.sourceScene.isDisposed=false;
 assert.equal(f.ground(f.probe()),.18);
 f.resources.dispose();
 assert.equal(f.ground(f.probe()),null);
});
