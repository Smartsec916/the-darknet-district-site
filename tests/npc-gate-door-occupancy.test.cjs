'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
require('../void-runner/ncz-gates.js');
const {mountedActorPositions,doorWantsOpen}=globalThis.VoidGates;
const door={x:10,z:20,axis:'x',half:1,foot:true,open:1,can:true,kick:0,hold:false};
const actor=(x,z,enabled=true,extra={})=>({node:{position:{x,z},isEnabled:()=>enabled,...extra}});
test('only actual enabled mounted actor positions are sampled',()=>{
 const people=new Map([['valid',actor(10,20)],['hidden',actor(10,20,false)],['gone',actor(10,20,true,{isDisposed:()=>true})],['invalid',actor(NaN,20)],['cab',{...actor(10,20),esc:{st:{ride:'in-cab'}}}]]);
 assert.deepEqual(mountedActorPositions(people),[{x:10,z:20}]);
 assert.deepEqual(mountedActorPositions(null),[]);
});
test('NPC occupancy keeps an already-open foot door open even during sealing',()=>{
 for(const secured of [false,true]){
  assert.equal(doorWantsOpen(door,secured,{},[{x:10,z:20.2}]),true);
  assert.equal(doorWantsOpen(door,secured,{},[{x:10,z:21}]),false);
  assert.equal(doorWantsOpen({...door,axis:'z'},secured,{},[{x:10.2,z:20}]),true);
  assert.equal(doorWantsOpen({...door,open:0},secured,{},[{x:10,z:20}]),false);
  assert.equal(doorWantsOpen({...door,foot:false},secured,{},[{x:10,z:20}]),false);
 }
});
test('occupancy never authorizes a new opening or overrides the player seal',()=>{
 assert.equal(doorWantsOpen({...door,can:false,open:0},false,{near:true},[{x:10,z:20}]),false);
 assert.equal(doorWantsOpen({...door,open:0,kick:1.5},true,{},[]),false);
 assert.equal(doorWantsOpen({...door,open:0,kick:1.5},false,{},[]),true);
 assert.equal(doorWantsOpen(door,true,{inDoorway:true},[]),true);
 assert.equal(doorWantsOpen(door,false,{near:true},[]),true);
 assert.equal(doorWantsOpen(door,true,{near:true},[]),false);
});

test('only an explicit retreat grant can reopen a sealed openable foot door; ordinary kick cannot',()=>{
 const d={...door,open:0,retreat:.35};assert.equal(doorWantsOpen(d,true,{},[]),true);assert.equal(doorWantsOpen({...d,can:false},true,{},[]),false);assert.equal(doorWantsOpen({...d,foot:false},true,{},[]),false);assert.equal(doorWantsOpen({...d,retreat:0,kick:6},true,{},[]),false);
});

test('NPC scanner occupancy requires the exact sole mounted actor across all lanes',()=>{
 const Q=require('../void-runner/ncz-quarters.js'),lane=Q.lane('north:foot-w'),other=Q.lane('north:bay-n'),quarter='oldtown';
 const {mountedActorOwnsLane,mountedActorInLane}=globalThis.VoidGates;
 const own=actor(...lane.mid),people=new Map([['iris',own]]);
 const check=()=>mountedActorOwnsLane(people,Q,quarter,'iris',own.node,lane.key);
 assert.equal(check(),true);
 assert.equal(mountedActorInLane(people,Q,quarter),true,'ordinary player occupancy still includes the NPC');
 assert.equal(mountedActorOwnsLane(people,Q,quarter,'iris',{},lane.key),false);
 assert.equal(mountedActorOwnsLane(people,Q,quarter,'iris',own.node,other.key),false);
 people.set('rook',actor(...lane.mid));assert.equal(check(),false);
 people.set('rook',actor(...other.mid));assert.equal(check(),false,'all lanes must be exclusive');
 people.set('rook',actor(...other.mid,false));assert.equal(check(),true);
 people.set('rook',own);assert.equal(check(),false,'duplicate record cannot be excluded by identity alone');
 people.delete('rook');people.set('iris',actor(...lane.mid));assert.equal(check(),false,'replacement node cannot acquire old authority');
});
test('NPC scanner occupancy fails closed for missing sensors, invalid quarter and unavailable actor',()=>{
 const Q=require('../void-runner/ncz-quarters.js'),lane=Q.lane('north:foot-w'),own=actor(...lane.mid),people=new Map([['iris',own]]);
 const f=globalThis.VoidGates.mountedActorOwnsLane;
 assert.equal(f(null,Q,'oldtown','iris',own.node,lane.key),false);
 assert.equal(f(people,Q,'missing','iris',own.node,lane.key),false);
 assert.equal(f(people,Q,'oldtown','missing',own.node,lane.key),false);
 own.node.isEnabled=()=>false;assert.equal(f(people,Q,'oldtown','iris',own.node,lane.key),false);
 own.node.isEnabled=()=>true;own.node.isDisposed=()=>true;assert.equal(f(people,Q,'oldtown','iris',own.node,lane.key),false);
 own.node.isDisposed=()=>false;own.esc={st:{ride:'in-cab'}};assert.equal(f(people,Q,'oldtown','iris',own.node,lane.key),false);
 assert.equal(f(people,{valid:()=>true,laneAt:()=>{throw Error('missing sensor');}},'oldtown','iris',own.node,lane.key),false);
});

test('actor scanner actuator preserves legacy scan behavior until exact ownership is acquired',()=>{
 const {scannerAuthority}=globalThis.VoidGates,scanners=new Map([['foot',{on:false}],['bay',{on:false}]]);
 let sealed=false;const a=scannerAuthority(scanners,()=>sealed);
 assert.equal(a.scan('missing',true),false);
 assert.equal(a.scan('foot',true),true);assert.equal(a.beginActorScan('bay'),null);
 assert.equal(a.scan('foot',false),true);assert.equal(a.beginActorScan('foot'),null);
 sealed=true;const token=a.beginActorScan('foot');assert.ok(token);
 assert.equal(a.ownsActorScan('foot',token),true);assert.equal(a.beginActorScan('bay'),null);
 assert.equal(a.scan('foot',false),false);assert.equal(a.scan('bay',true),false);
 assert.equal(a.endActorScan('foot',{}),false);assert.equal(a.endActorScan('bay',token),false);
 assert.equal(scanners.get('foot').on,true);assert.equal(scanners.get('bay').on,false);
 assert.equal(a.endActorScan('foot',token),true);assert.equal(a.endActorScan('foot',token),false);
 assert.equal(a.scan('bay',true),true);
});
test('actor scanner actuator invalidates lost seal or foreign scanning without stopping foreign scanner',()=>{
 const {scannerAuthority}=globalThis.VoidGates,scanners=new Map([['foot',{on:false}],['bay',{on:false}]]);
 let sealed=true;const a=scannerAuthority(scanners,()=>sealed),token=a.beginActorScan('foot');assert.ok(token);
 sealed=false;assert.equal(a.ownsActorScan('foot',token),false);
 sealed=true;scanners.get('bay').on=true;assert.equal(a.ownsActorScan('foot',token),false);
 assert.equal(a.endActorScan('foot',token),true);assert.equal(scanners.get('foot').on,false);
 assert.equal(scanners.get('bay').on,true);assert.equal(a.beginActorScan('foot'),null);
});
test('actor scanner actuator never switches off a replacement scanner using stale ownership',()=>{
 const {scannerAuthority}=globalThis.VoidGates,scanners=new Map([['foot',{on:false}]]);
 const a=scannerAuthority(scanners,()=>true),old=a.beginActorScan('foot');assert.ok(old);
 const replacement={on:true};scanners.set('foot',replacement);
 assert.equal(a.ownsActorScan('foot',old),false);assert.equal(a.endActorScan('foot',old),false);
 assert.equal(replacement.on,true);assert.equal(a.scan('foot',false),true);
 const token=a.beginActorScan('foot');assert.ok(token);assert.notEqual(token,old);
 assert.equal(a.endActorScan('foot',old),false);assert.equal(replacement.on,true);
 assert.equal(a.endActorScan('foot',token),true);
});
test('actor scanner actuator fails closed on absent or throwing seal policy',()=>{
 const {scannerAuthority}=globalThis.VoidGates,scanners=new Map([['foot',{on:false}]]);
 for(const policy of [undefined,()=>1,()=>{throw Error('sensor missing');}]){
  const a=scannerAuthority(scanners,policy);assert.equal(a.beginActorScan('foot'),null);
  assert.equal(scanners.get('foot').on,false);
 }
});
