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
