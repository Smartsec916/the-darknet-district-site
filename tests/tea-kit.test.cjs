const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const B=require('../void-runner/vendor/babylon-8.26.0.js');
const src=fs.readFileSync('void-runner/module-build.js','utf8');

test('the upholstery fits the existing 54 cm cushion and the 9 cm seat height on both meshes',()=>{
 const engine=new B.NullEngine(),scene=new B.Scene(engine);
 try{
  for(const low of [false,true]){
   const pad=src.slice(src.indexOf('function floorPad('),src.indexOf('function lantern('));
   let mesh;
   vm.runInThisContext('(function(B,scene,low,add){'+pad+'\nfloorPad(null,1,.18,-4)})')(B,scene,low,m=>{mesh=m});
   const bb=mesh.getBoundingInfo().boundingBox;
   assert.ok(bb.minimum.x>=-.271&&bb.maximum.x<=.271&&bb.minimum.z>=-.271&&bb.maximum.z<=.271);
   assert.ok(bb.minimum.y>=0&&bb.maximum.y<=.092&&bb.maximum.y>=.087);
   const data=mesh.getVerticesData(B.VertexBuffer.NormalKind);
   assert.ok(data.every(Number.isFinite));
   assert.ok(data.at(-2)>.9,'upholstery faces up');
   assert.ok(mesh.getTotalIndices()<2000);
  }
 }finally{engine.dispose()}
});
