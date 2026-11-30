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
