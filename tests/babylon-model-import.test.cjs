const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const B=require('../void-runner/vendor/babylon-8.26.0.js');
const ctx={BABYLON:B,console,TextDecoder,TextEncoder,URL,Blob,ArrayBuffer,Uint8Array,DataView,setTimeout,clearTimeout};
ctx.globalThis=ctx;ctx.self=ctx;
vm.runInNewContext(fs.readFileSync(require.resolve('../void-runner/vendor/babylonjs-loaders-8.26.0.min.js'),'utf8'),ctx);

test('successive Babylon imports use the final scene light budget without invalidating settled materials',async()=>{
 const glb=fs.readFileSync(require.resolve('../void-runner/assets/models/bars/low-quay.glb'));
 const engine=new B.NullEngine();
 try{
  for(const [lights,cap,initial,expected] of [[13,8,8,8],[13,8,4,8],[5,8,4,5],[3,8,6,6],[13,undefined,4,13]]){
   const scene=new B.Scene(engine);
   if(cap!==undefined)scene.voidModelLightLimit=cap;
   for(let i=0;i<lights;i++)new B.PointLight('lamp',B.Vector3.Zero(),scene);
   const material=new B.StandardMaterial('existing',scene);material.maxSimultaneousLights=initial;
   let writes=0;const descriptor=Object.getOwnPropertyDescriptor(B.StandardMaterial.prototype,'maxSimultaneousLights');
   Object.defineProperty(material,'maxSimultaneousLights',{get(){return descriptor.get.call(this);},set(value){writes++;descriptor.set.call(this,value);}});
   for(let i=0;i<2;i++){
    const container=await B.SceneLoader.LoadAssetContainerAsync('',new Uint8Array(glb),scene,null,'.glb');
    assert.equal(material.maxSimultaneousLights,expected);
    assert.equal(writes,initial===expected?0:1);
    assert.ok(container.meshes.some(m=>m.getTotalVertices()>0));
    container.dispose();
   }
   scene.dispose();
  }
 }finally{engine.dispose();}
});

test('the Low Quay counter validates before joining its room and disposes with it',async()=>{
 const {mountBar}=await import('../void-runner/district-service-bar.mjs');
 const engine=new B.NullEngine(),scene=new B.Scene(engine),parent=new B.TransformNode('upper bar',scene);
 const original=globalThis.VoidAssets;
 let checked=false,container;
 globalThis.VoidAssets={async loadContainer({src}){
  const bytes=fs.readFileSync(require.resolve('../void-runner/'+src));
  container=await B.SceneLoader.LoadAssetContainerAsync('',new Uint8Array(bytes),scene,null,'.glb');
  const add=container.addAllToScene.bind(container);
  container.addAllToScene=()=>{assert.ok(container._isValidHierarchy());checked=true;add();};
  return container;
 }};
 try{
  await mountBar(B,scene,parent,'low-quay',12,3,4);
  const counter=scene.getTransformNodeByName('low-quay-service-counter');
  assert.ok(checked);assert.equal(counter.parent,parent);assert.deepEqual(counter.position.asArray(),[12,3,4]);
  assert.equal(counter.rotation.y,Math.PI);assert.ok(counter.getChildMeshes().some(m=>m.getTotalVertices()>0));
  parent.dispose();assert.equal(container.meshes.length,0);
 }finally{if(original===undefined)delete globalThis.VoidAssets;else globalThis.VoidAssets=original;engine.dispose();}
});
