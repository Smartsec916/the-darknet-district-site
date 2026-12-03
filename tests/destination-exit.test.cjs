'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {createDestinationMount}=require('../void-runner/ncz-npc-destination.js');
function fixture({axis='z',end='hi',start=null,collision=true}={}){
 const sourceScene={},sourceIdentity={},scene={},parent={getScene:()=>scene},session={};
 const sign=end==='hi'?1:-1,exit={id:'exit',x:axis==='x'?sign*2:0,z:axis==='z'?sign*2:0};
 const lane={kind:'foot',gate:'north',mid:[0,0],doors:{[end]:exit}};
 const scope={account:'pilot',session,actor:'iris',generation:1,leg:0,link:'north-link',lane:'north:foot-w',from:'oldtown',to:'avenue',sourceScene,sourceIdentity};
 const Q={valid:q=>['oldtown','avenue'].includes(q),lane:()=>lane,gate:()=>({axis}),endOf:(g,q)=>q==='avenue'?end:end==='hi'?'lo':'hi',beyond:()=>({quarter:'avenue'}),solids:()=>[{id:'exit',position:[exit.x,1,exit.z],size:[1,2,1],open:false}]};
 let active=true,opts,obstructed=false,disposed=0,hook=null;
 const doors={secured:true,list:[{id:'exit',can:true,open:0}]};
 const mount=createDestinationMount({Q,isCurrent:()=>active,makeScene:()=>({scene,parent,dispose(){disposed++;}}),buildGate:o=>{opts=o;return {quarter:o.quarter,doors,tick(){},dispose(){},actorPosition(id){const node=o.actorPeople().get(id)?.node;return node?{...node.position,quarter:o.quarter,identity:node}:null;}};},blocked:collision?(x,z,loc)=>{assert.equal(loc.quarter,'avenue');assert.equal(loc.solids,opts.doorContext.solids());hook?.();return obstructed;}:undefined});
 const handle=mount.open(scope),actor={getScene:()=>scene,isEnabled:()=>true,isDisposed:()=>false,position:start||{x:0,z:0}};
 assert.ok(handle.attach(actor));
 return {handle,actor,doors,exit,sign,axis,solids:()=>opts.doorContext.solids(),open(){doors.secured=false;doors.list[0].open=1;opts.doorContext.solids()[0].open=true;},block:v=>obstructed=v,invalidate:()=>active=false,hook:v=>hook=v,disposed:()=>disposed};
}
for(const axis of ['x','z'])for(const end of ['lo','hi'])test('continuous bounded motion to exact destination '+axis+' '+end,()=>{
 const f=fixture({axis,end}),m=f.handle;assert.equal(m.observeArrival(),null);assert.equal(m.stepExit(1,99),null);f.open();let n=0;
 while(!m.observeArrival()&&n++<100){const old={...f.actor.position};assert.ok(m.stepExit(1,99));assert.ok(Math.hypot(f.actor.position.x-old.x,f.actor.position.z-old.z)<=.120000001);}
 const a=m.observeArrival();assert.ok(a);assert.equal(a.identity,f.actor);assert.ok(Math.abs(a[axis]-f.sign*3.1)<.0001);assert.equal(m.stepExit(1,1),null);
 f.actor.position[axis]+=.2;assert.equal(m.observeArrival(),null);f.actor.position[axis]-=.2;assert.equal(m.observeArrival(),null);
});
test('door sensors and local solid must agree, including ambiguity and seal',()=>{const f=fixture(),m=f.handle;f.open();f.solids()[0].open=false;assert.equal(m.stepExit(1,1),null);f.solids()[0].open=true;f.doors.list[0].open=.79;assert.equal(m.stepExit(1,1),null);f.doors.list[0].open=1;f.doors.list.push({...f.doors.list[0]});assert.equal(m.stepExit(1,1),null);f.doors.list.pop();f.doors.secured=true;assert.equal(m.stepExit(1,1),null);f.doors.secured=false;assert.ok(m.stepExit(1,1));});
test('blocked, invalid timestep or absent collision helper cannot move actor',()=>{const f=fixture(),m=f.handle;f.open();f.block(true);assert.equal(m.stepExit(1,1),null);f.block(false);assert.equal(m.stepExit(NaN,1),null);assert.deepEqual(f.actor.position,{x:0,z:0});const g=fixture({collision:false});g.open();assert.equal(g.handle.stepExit(1,1),null);});
test('arbitrary starting position and later displacement cannot establish arrival',()=>{const f=fixture({start:{x:0,z:3.1}});f.open();assert.equal(f.handle.stepExit(1,1),null);assert.equal(f.handle.observeArrival(),null);const g=fixture();g.open();assert.ok(g.handle.stepExit(1,1));const z=g.actor.position.z;g.actor.position.z=3.1;assert.equal(g.handle.stepExit(1,1),null);g.actor.position.z=z;assert.equal(g.handle.stepExit(1,1),null);});
test('session invalidation during collision check closes mount without moving',()=>{const f=fixture();f.open();f.hook(f.invalidate);assert.equal(f.handle.stepExit(1,1),null);assert.equal(f.disposed(),1);assert.deepEqual(f.actor.position,{x:0,z:0});assert.equal(f.handle.observeArrival(),null);});
test('door reclosure during collision check prevents step',()=>{const f=fixture();f.open();f.hook(()=>f.doors.secured=true);assert.equal(f.handle.stepExit(1,1),null);assert.deepEqual(f.actor.position,{x:0,z:0});});
test('reentrant collision callback cannot create a second motion step',()=>{const f=fixture();f.open();f.hook(()=>assert.equal(f.handle.stepExit(1,1),null));assert.ok(f.handle.stepExit(1,1));assert.ok(Math.abs(f.actor.position.z-.08)<.0001);});
