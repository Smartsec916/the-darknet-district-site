'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {createDestinationApproach,createDestinationApproachCursor}=require('../void-runner/ncz-npc-destination.js');
// Controlled synthetic geometry: exercises the real preflight and cursor,
// not Babylon, traffic reservation, renderer authorization or publication.
function fixture(){
 const scope=Object.freeze({from:'a',to:'b',lane:'gate:foot',link:'gate:gate:foot'});
 const lane={key:scope.lane,kind:'foot',gate:'g',mid:[0,0],rect:[-1,1,-.5,.5],doors:{hi:{id:'door',x:1,z:0}}};
 const gate={axis:'x',shut:false};
 const Q={lane:()=>lane,gate:()=>gate,valid:q=>q==='a'||q==='b',endOf:(g,q)=>q==='a'?'lo':'hi',beyond:()=>({quarter:'b'})};
 const entry={x:1.25,z:0,yaw:0};
 // The production area registry returns a stable authored area object.
 const streetArea=Object.freeze({quarter:'b'});
 const areas={get:()=>streetArea,check:p=>({ok:p.x>1,area:'street'}),areaOf:()=> 'street',groundY:()=>.18};
 const escort={areaOfQuarter:()=> 'street',linkById:()=>({kind:'gate',ends:{street:{ahead:entry}}})};
 const solids=[{id:'door',open:true}];
 const plan=createDestinationApproach({Q,areas,escort,blocked:()=>false,groundAt:p=>p.expected})(scope,solids);
 assert.ok(plan);
 const actor={},state={position:{x:0,y:.035,z:0},current:true,writes:0,valid:true};
 const args={scope,plan,actor,observe:()=>({identity:actor,...state.position}),
  isCurrent:(s,a)=>s===scope&&a===actor&&state.current,
  validateStep:r=>state.valid?(r.point.x>1?.18:.035):null,
  move:r=>{state.writes++;state.position={...r.target};return true;}};
 return {scope,plan,actor,state,args,entry};
}
test('cursor accepts only the exact issued plan, scope and starting actor',()=>{
 const f=fixture();
 assert.ok(createDestinationApproachCursor(f.args));
 assert.equal(createDestinationApproachCursor({...f.args,plan:{...f.plan}}),null);
 assert.equal(createDestinationApproachCursor({...f.args,scope:Object.freeze({...f.scope})}),null);
 assert.equal(createDestinationApproachCursor({...f.args,actor:{}}),null);
 f.state.position.x=.01;assert.equal(createDestinationApproachCursor(f.args),null);
});
test('cursor traverses all samples without skipping or exceeding frame budget',()=>{
 const f=fixture(),c=createDestinationApproachCursor(f.args);
 let i=0;
 while(!c.arrived()&&i++<200){
  const before={...f.state.position},p=c.advance(.016,100);
  assert.ok(p);assert.ok(Math.hypot(p.x-before.x,p.z-before.z)<=.032001);
 }
 assert.equal(c.arrived(),true);assert.equal(f.state.position.x,f.entry.x);
 assert.equal(f.state.position.z,f.entry.z);assert.equal(c.advance(1,2),null);
 assert.equal(c.status(),'at-end');
});
test('large frame is capped and a denied live segment does not advance',()=>{
 const f=fixture(),c=createDestinationApproachCursor(f.args);
 f.state.valid=false;assert.equal(c.advance(10,100),null);assert.equal(f.state.writes,0);
 f.state.valid=true;assert.ok(c.advance(10,100));assert.ok(f.state.position.x<=.100001);
});
test('revocation during segment validation prevents the write',()=>{
 const f=fixture(),c=createDestinationApproachCursor({...f.args,validateStep:()=>{f.state.current=false;return .035;}});
 assert.equal(c.advance(.08,2),null);assert.equal(f.state.writes,0);assert.equal(c.status(),'invalid');
});
test('external displacement invalidates rather than snapping the actor',()=>{
 const f=fixture(),c=createDestinationApproachCursor(f.args);
 f.state.position.x=.01;assert.equal(c.advance(.08,2),null);
 assert.equal(f.state.writes,0);assert.equal(c.status(),'invalid');
});
test('ambiguous movement callback cannot retry or claim arrival',()=>{
 const f=fixture(),c=createDestinationApproachCursor({...f.args,move:r=>{f.args.move(r);return false;}});
 assert.equal(c.advance(.08,2),null);assert.equal(c.status(),'invalid');
 assert.equal(c.advance(.08,2),null);assert.equal(c.arrived(),false);assert.equal(f.state.writes,1);
});
test('callback reentrancy cannot consume another segment',()=>{
 const f=fixture();let c;
 c=createDestinationApproachCursor({...f.args,validateStep:r=>{assert.equal(c.advance(.08,2),null);assert.equal(c.arrived(),false);return f.args.validateStep(r);}});
 assert.ok(c.advance(.08,2));assert.equal(f.state.writes,1);
});
test('arrival is not reported after the exact actor loses ownership',()=>{
 const f=fixture(),c=createDestinationApproachCursor(f.args);
 for(let i=0;i<100&&c.status()==='moving';i++)assert.ok(c.advance(.08,2));
 assert.equal(c.arrived(),true);f.state.current=false;assert.equal(c.arrived(),false);assert.equal(c.status(),'invalid');
});
