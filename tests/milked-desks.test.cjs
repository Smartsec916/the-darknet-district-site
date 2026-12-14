const fs=require('node:fs'),vm=require('node:vm');
const test=require('node:test'),assert=require('node:assert/strict');
const B=require('../void-runner/vendor/babylon-8.26.0.js');
const MK=require('../void-runner/milked.js');

// Babylon runs the material and mesh code. Only the 2D drawing surface and model transport are fake.
function room(scene,quality,loadContainer){
 const pixels=(x,y,w,h)=>({data:new Uint8ClampedArray((w||x)*(h||y)*4)});
 const ctx=new Proxy({getImageData:pixels,createImageData:pixels},{get:(o,k)=>o[k]||(()=>ctx)});
 const canvas=()=>({getContext:()=>ctx});
 const engine=scene.getEngine();
 engine.createCanvas=canvas;
 const scope={document:{createElement:canvas},VoidMilked:{...MK},VoidAssets:{loadContainer,ownInstance(){}},console};
 const src=fs.readFileSync('void-runner/milked-build.js','utf8');
 vm.runInNewContext(src.replace('MK.create=create;', 'MK.kit=kit;MK.create=create;'),scope);
 return scope.VoidMilked.kit({B,scene,quality,area:MK.AREA});
}

for(const quality of ['low','medium'])test('Milked '+quality+' keeps desk shells until replacement, and physical surfaces unlit without lamps',async()=>{
 const engine=new B.NullEngine();
 try{
  const scene=new B.Scene(engine);
  let resolve;
  const kit=room(scene,quality,()=>new Promise(ok=>{resolve=ok}));
  for(const m of [...Object.values(kit.S),kit.metal,kit.black,kit.grate,kit.quilt,kit.rubber]){
   assert.ok(!m.emissiveTexture,m.name);
   assert.equal(m.emissiveColor.toHexString(),'#000000',m.name);
  }
  const panel=()=>kit.box(1,1,1,0,0,0,kit.black,true);
  const shell=panel();
  kit.desk('reception',81.3,-80.6,0,[shell]);
  assert.equal(shell.isDisposed(),false);
  let piece;
  resolve({materials:[],dispose(){},instantiateModelsToScene(){
   piece=B.MeshBuilder.CreateBox('desk',{},scene);
   return {rootNodes:[piece]};
  }});
  await Promise.all(kit.late);
  assert.ok(shell.isDisposed());
  assert.equal(piece.material.name,'milked-console-frame');
  assert.equal(piece.isPickable,false);
  assert.equal(piece.receiveShadows,quality!=='low');
  assert.equal(piece.material.metadata.mk,'core');
  assert.ok(Math.abs(piece.getAbsolutePosition().z-(-80.6+MK.OFFSET[1]))<.0001);
  assert.equal(piece.material.emissiveColor.toHexString(),'#000000');
  const other=panel();
  kit.desk('control',96.9,-76.9,-Math.PI/2,[other]);
  resolve({materials:[],dispose(){},instantiateModelsToScene(){return {rootNodes:[]}}});
  await Promise.all(kit.late);
  assert.equal(other.isDisposed(),false);
  let released=false;
  kit.desk('late',0,0,0,[panel()]);
  kit.dispose();
  resolve({dispose(){released=true}});
  await Promise.all(kit.late);
  assert.ok(released);
  assert.ok(piece.isDisposed());
 }finally{engine.dispose()}
});
