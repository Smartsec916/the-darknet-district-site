const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const {parseGlb,accessor,ready}=require('../tools/assets/glb-lib.cjs');
const room=require('../void-runner/cult-room.js');
const B=require('../void-runner/vendor/babylon-8.26.0.js');

test('Blackrock set fits the existing stage and leaves the stencil and procession clear',async()=>{
 await ready;
 const bytes=fs.readFileSync('void-runner/assets/models/district/dais.glb');
 assert.ok(bytes.length<400*1024);
 const glb=parseGlb(bytes);
 assert.equal(glb.json.meshes.length,1);
 const [mesh]=glb.json.meshes;
 assert.equal(mesh.primitives.length,1);
 const [part]=mesh.primitives,p=accessor(glb,part.attributes.POSITION);
 assert.equal(accessor(glb,part.attributes.COLOR_0).def.count,p.def.count);
 assert.ok(accessor(glb,part.indices).def.count<=8200*3);
 assert.ok(!glb.json.images?.length);
 const {altar:a,owl,size,height}=room.ROOM;
 let counter=-Infinity;
 for(let i=0;i<p.values.length;i+=3){
  const x=Math.abs(p.values[i]),y=p.values[i+1],z=p.values[i+2];
  assert.ok(x<size/2&&y>=-.001&&y<height&&z<size/2);
  if(z<a.z-a.d/2-.16)assert.ok(y<.021,'only the drain on the walking surface');
  if(y>a.h+.06)assert.ok(x>owl.w/2,'keep the owl clear');
  if(x<.18&&Math.abs(z-a.z)<.31)counter=Math.max(counter,y);
 }
 assert.ok(Math.abs(counter-a.h)<.005);
});

test('The lid clears the card before pickup with the fallback set',()=>{
 const engine=new B.NullEngine();
 // Supply only the canvas primitives. Let Babylon calculate all transforms.
 const gradient=()=>({addColorStop(){}}),ctx={createLinearGradient:gradient,createRadialGradient:gradient,fillRect(){},arc(){},fill(){},beginPath(){}};
 class Canvas extends B.Texture{constructor(name,size,s){super(null,s)}getContext(){return ctx}update(){}}
 const context={BABYLON:{...B,DynamicTexture:Canvas,SceneLoader:{LoadAssetContainerAsync:()=>new Promise(()=>{})}},VoidCultRoom:room};
 const source=fs.readFileSync('void-runner/cult-room-build.js','utf8');
 vm.runInNewContext(source,context);
 try{
  const r=context.VoidCultRoomBuild.create(engine),hinge=r.scene.getTransformNodeByName('cult-lid-hinge');
  const lid=hinge.getChildMeshes()[0],y=()=>{lid.computeWorldMatrix(true);return lid.getAbsolutePosition().y};
  const closed=y();
  r.tick(r.compiled.events.find(e=>e.type==='box').t+1);
  assert.ok(y()>closed+.08);
  assert.ok(r.card.position.y<hinge.position.y);
  assert.ok(r.owl.material.emissiveColor.equals(B.Color3.Black()));
  assert.ok(r.lights.length<=8);
  r.dispose();
 }finally{engine.dispose()}
});
