const {test}=require('node:test');
const assert=require('node:assert/strict');
const {behindFace}=require('../void-runner/low-quay-city.js');
const box=(x0,y0,z0,x1,y1,z1)=>({minimumWorld:{x:x0,y:y0,z:z0},maximumWorld:{x:x1,y:y1,z:z1}});
const wall={min:{x:10,y:0,z:-5},max:{x:12,y:9,z:5},clearance:2};
test('a complete bound beyond a solid face is hidden in either direction',()=>{
 const target=box(20,2,-1,22,4,1);
 assert.equal(behindFace(target,{x:0,y:3,z:0},'x',1,wall),true);
 assert.equal(behindFace(box(0,2,-1,2,4,1),{x:22,y:3,z:0},'x',-1,wall),true);
});
test('a sliver of a target, a lintel opening, a target in front or a near-clipped face stays visible',()=>{
 const eye={x:0,y:3,z:0};
 for(const target of [box(20,2,-1,22,4,12),box(20,-6,-1,22,2,1),box(9,2,-1,14,4,1)])
  assert.equal(behindFace(target,eye,'x',1,wall),false);
 assert.equal(behindFace(box(20,2,-1,22,4,1),{x:9.9,y:3,z:0},'x',1,wall),false);
});

const layout=require('../void-runner/low-quay.js');
const {warehouseScreens,beyondWarehouse}=require('../void-runner/low-quay-city.js');
const walls=warehouseScreens(layout);
const person=(x,z)=>box(x-.5,0,z-.5,x+.5,1.84,z+.5);
test('West Quay guests visible through the two aligned door openings and the yard gaps stay active',()=>{
 for(const w of layout.WAREHOUSES){
  for(const x of [-133,-122,-110,-99,-93]){
   const p={x,y:1.68,z:w.dock};
   for(const dx of [-42,19])assert.equal(beyondWarehouse(person(dx,w.dock),p,walls),false);
  }
 }
 const eye={x:-110,y:1.68,z:360};
 assert.equal(beyondWarehouse(person(20,360),eye,walls),false);
 assert.equal(beyondWarehouse(person(20,365),eye,walls),false);
 assert.equal(beyondWarehouse(person(20,376),{...eye,z:328},walls),true);
 assert.equal(beyondWarehouse(person(-73,339.5),{...eye,z:328},walls),false);
 assert.equal(beyondWarehouse(box(19,6,364,20,8,365),{...eye,z:328},walls),false);
});

test('when hidden, all eight corners including gesture space have a blocking wall on the ray',()=>{
 // Independent ray/slab intersection, without the production face-projection code.
 function hits(origin,point,wall){
  let start=0,end=1;
  for(const k of ['x','y','z']){
   const d=point[k]-origin[k];
   if(!d){if(origin[k]<wall.min[k]||origin[k]>wall.max[k])return false;continue;}
   const a=(wall.min[k]-origin[k])/d,b=(wall.max[k]-origin[k])/d;
   start=Math.max(start,Math.min(a,b));end=Math.min(end,Math.max(a,b));
  }
  return start<end;
 }
 let hidden=0;
 for(const x of [-140,-125,-110,-96])for(let z=324;z<473;z+=4){
  const eye={x,y:1.68,z};
  for(const tx of [-42,-26,18,31])for(const tz of [338,358,365,376,380,416,451]){
   if(!beyondWarehouse(person(tx,tz),eye,walls))continue;
   hidden++;
   for(const x of [tx-3.5,tx+3.5])for(const y of [-1,3.84])for(const z of [tz-3.5,tz+3.5]){
    assert.ok(walls.some(w=>hits(eye,{x,y,z},w)));
   }
  }
 }
 assert.ok(hidden>500);
});
