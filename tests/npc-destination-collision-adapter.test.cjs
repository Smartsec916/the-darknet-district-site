'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {createDestinationCollision}=require('../void-runner/ncz-npc-destination.js');
const {blocked}=require('../void-runner/exploration-controller.js');
const door={id:'gate-north-foot-hi',gate:'north',door:true,open:false,position:[1,1,0],size:[.3,2,2]};
const wall={id:'gate-north-wall',gate:'north',position:[1,1,3],size:[.3,2,2]};
const copy=s=>({...s,position:[...s.position],size:[...s.size]});
function fixture(){
 const authored=[door,wall].map(copy),live=authored.map(copy);
 const layout={area:'street',quarter:'avenue',bounds:[10,10],solids:authored.map(copy)};
 const Q={valid:q=>q==='avenue',inQuarter:(q,x,z)=>q==='avenue'&&x>=0&&x<=8&&Math.abs(z)<=8,solids:()=>authored.map(copy)};
 const scope={quarter:'avenue',solids:live};
 const check=createDestinationCollision({Q,layoutFor:()=>layout,collision:blocked});
 return {check,scope,layout,live,Q};
}
test('private open/closed gate state replaces only the matching authored door',()=>{
 const f=fixture();assert.equal(f.check(1,0,f.scope),true);
 f.live[0].open=true;assert.equal(f.check(1,0,f.scope),false);
 assert.equal(f.layout.solids[0].open,false);
 assert.equal(f.check(1,3,f.scope),true);
 f.live[0].open=false;assert.equal(f.check(1,0,f.scope),true);
});
test('non-gate authored obstacle remains in the destination collision map',()=>{
 const f=fixture();f.live[0].open=true;
 f.layout.solids.push({id:'street-prop',position:[1,1,0],size:[.4,2,.4]});
 assert.equal(f.check(1,0,f.scope),true);
});
test('wrong quarter, absent bounds, and points outside destination region fail closed',()=>{
 const f=fixture();f.live[0].open=true;
 assert.equal(f.check(-1,0,f.scope),true);
 assert.equal(f.check(1,0,{...f.scope,quarter:'oldtown'}),true);
 f.layout.quarter='oldtown';assert.equal(f.check(1,0,f.scope),true);
 f.layout.quarter='avenue';delete f.layout.bounds;assert.equal(f.check(1,0,f.scope),true);
});
test('missing, duplicate or altered private gate geometry cannot authorize movement',()=>{
 const f=fixture();f.live[0].open=true;
 assert.equal(f.check(1,0,{...f.scope,solids:[f.live[0]]}),true);
 assert.equal(f.check(1,0,{...f.scope,solids:[f.live[0],f.live[0]]}),true);
 f.live[0].position[0]=2;assert.equal(f.check(1,0,f.scope),true);
 f.live[0].position[0]=1;f.live[1].open=true;assert.equal(f.check(1,0,f.scope),true);
});
test('missing or stale authored gate copy and malformed geometry fail closed',()=>{
 const f=fixture();f.live[0].open=true;
 f.layout.solids.pop();assert.equal(f.check(1,0,f.scope),true);
 f.layout.solids.push(copy(wall));f.layout.solids[0].size[0]=.1;
 assert.equal(f.check(1,0,f.scope),true);
 f.layout.solids[0]=copy(door);f.layout.solids.push({id:'invalid',position:[NaN,1,0],size:[1,1,1]});
 assert.equal(f.check(1,0,f.scope),true);
});
test('throwing or non-boolean collision result never allows a step',()=>{
 const f=fixture();f.live[0].open=true;
 for(const collision of [()=>{throw Error('collision failed');},()=>undefined,()=>0]){
  const check=createDestinationCollision({Q:f.Q,layoutFor:()=>f.layout,collision});
  assert.equal(check(1,0,f.scope),true);
 }
 assert.equal(f.check(NaN,0,f.scope),true);
});
