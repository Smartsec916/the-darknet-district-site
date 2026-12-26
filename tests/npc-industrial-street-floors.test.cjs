'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),Native=require('../void-runner/vendor/babylon-8.26.0.js');
const source=fs.readFileSync(require.resolve('../void-runner/ncz-industrial.js'),'utf8');

// Exercise the actual quarter builder and Babylon floor geometry with inert
// textures and gate lifecycle fixtures. No renderer admission is granted.
for(const quarter of ['industrial','industrial-rail'])test('industrial builder exposes exact physical floor: '+quarter,()=>{
 const engine=new Native.NullEngine(),scene=new Native.Scene(engine);
 try{
  const parent=new Native.TransformNode('quarter root',scene);
  const tex=()=>{const t=Native.RawTexture.CreateRGBATexture(new Uint8Array([255,255,255,255]),1,1,scene,false,false);
   t.getContext=()=>({fillRect(){},fillText(){}});t.update=()=>{};return t;};
  const B={...Native,Texture:class{constructor(){return tex();}},DynamicTexture:class{constructor(){return tex();}}};
  let gateDisposed=0;
  const root={BABYLON:B,VoidGates:{build:()=>({tick(){},dispose(){gateDisposed++;}})}};
  const m={exports:{}};
  new Function('module','globalThis','URL',source)(m,root,function(p){this.href=p;});
  const data=m.exports.layout(quarter),floors=data.parts.filter(p=>p.id==='floor'&&p.mat==='road');
  assert.equal(floors.length,1);
  const floor=floors[0],handle=m.exports.build({scene,parent,quality:'low',quarter});
  const decoy=Native.MeshBuilder.CreateGround('unrelated floor',{width:1,height:1},scene);
  assert.equal(handle.quarter,quarter);
  assert.ok(Array.isArray(handle.streetFloors));
  assert.ok(Object.isFrozen(handle.streetFloors));
  assert.equal(handle.streetFloors.length,1);
  const mesh=handle.streetFloors[0];mesh.computeWorldMatrix(true);
  assert.equal(mesh.name,'floor');
  assert.equal(mesh.getScene(),scene);
  assert.equal(mesh.isPickable,false);
  assert.equal(mesh.isDisposed(),false);
  assert.ok(scene.meshes.includes(mesh));
  assert.ok(!handle.streetFloors.includes(decoy));
  const [x,,z]=floor.position;
  const ray=(u,v)=>new Native.Ray(new Native.Vector3(u,1,v),new Native.Vector3(0,-1,0),2).intersectsMesh(mesh);
  const hit=ray(x,z);
  assert.ok(hit.hit);
  assert.equal(hit.pickedMesh,mesh);
  assert.ok(Math.abs(hit.pickedPoint.y)<1e-5);
  assert.equal(ray(x+floor.size[0]/2+1,z).hit,false);
  handle.dispose();
  assert.equal(mesh.isDisposed(),true);
  assert.equal(decoy.isDisposed(),false);
  assert.equal(gateDisposed,1);
 }finally{scene.dispose();engine.dispose();}
});
