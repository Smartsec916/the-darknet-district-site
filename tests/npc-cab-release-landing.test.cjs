'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {selectCabReleaseLanding:choose}=require('../void-runner/npc-made.js');
const doors=[{x:1,z:0},{x:-1,z:0},{x:3,z:0}];
const options=(extra={})=>({player:{x:0,z:0},clear:()=>true,ground:()=>true,sweep:()=>true,current:()=>true,...extra});
test('release candidate never falls back to an obstructed door or unavailable collision provider',()=>{
 assert.equal(choose(doors,options({clear:()=>false})),null);
 assert.equal(choose(doors,options({clear:undefined})),null);
 assert.equal(choose(doors,options({clear:()=>{throw Error('missing collision');}})),null);
});
test('release candidate rechecks canonical snapped coordinates and refuses a missing or nonfinite snap',()=>{
 for(const snap of [()=>null,()=>({x:NaN,z:0}),()=>({x:Infinity,z:0}),()=>({x:8,z:0})]){
  assert.equal(choose(doors,options({snap,clear:p=>p.x!==8})),null);
 }
 assert.equal(choose([{x:NaN,z:0}],options()),null);
});
test('release candidate requires strict synchronous ground and sweep evidence',()=>{
 for(const extra of [{ground:()=>false},{ground:()=>1},{ground:()=>Promise.resolve(true)},{sweep:()=>false},{sweep:()=>{throw Error('no sweep');}},{sweep:undefined}]){
  assert.equal(choose(doors,options(extra)),null);
 }
});
test('release candidate tries alternate doors and passes the exact frozen final point to ground and sweep',()=>{
 const result=choose(doors,options({snap:d=>({x:d.x,z:2}),clear:p=>p.x!==3,ground:p=>{assert.ok(Object.isFrozen(p));assert.equal(p.z,2);return true;},sweep:(d,p)=>{assert.ok(Object.isFrozen(d)&&Object.isFrozen(p));assert.equal(d.x,p.x);return d.x<0;}}));
 assert.deepEqual(result,{door:{x:-1,z:0},landing:{x:-1,z:2}});
 assert.ok(Object.isFrozen(result)&&Object.isFrozen(result.landing));
});
test('release candidate loses authority on revocation in any validation phase',()=>{
 for(const phase of ['clear','snap','ground','sweep']){
  let live=true;
  const extra={current:()=>live,[phase]:(p)=>{live=false;return phase==='snap'?p:true;}};
  assert.equal(choose(doors,options(extra)),null);
 }
});
test('release candidate is a read-only proposal, not physical release or a mutation of authored doors',()=>{
 const local=[{x:3,z:0}],raw={x:4,z:2};
 const result=choose(local,options({snap:()=>raw}));
 assert.deepEqual(result,{door:{x:3,z:0},landing:{x:4,z:2}});
 raw.x=99;local[0].x=77;
 assert.equal(result.door.x,3);assert.equal(result.landing.x,4);
});

test('release candidate aborts rather than trying another door after transient authority loss',()=>{
 for(const phase of ['clear','ground','sweep']){
  for(const accepted of [true,false]){
   let revoke=false,checks=0;
   const extra={current:()=>{if(revoke){revoke=false;return false;}return true;},
    [phase]:()=>{checks++;if(checks===1){revoke=true;return accepted;}return true;}};
   assert.equal(choose(doors,options(extra)),null);
   assert.equal(checks,1);
  }
 }
});
