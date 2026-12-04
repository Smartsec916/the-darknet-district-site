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

test('explicit gate contexts keep identical door IDs, traffic, seal and sound isolated',()=>{
 const {createDoorContext}=globalThis.VoidGates;
 const d={id:'shared-gate-door',open:0},a={id:d.id,open:false},b={id:d.id,open:false};
 let sounds=0;
 const A=createDoorContext({solids:()=>[a],traffic:()=>({walker:{x:1,z:2},riding:true}),initialSecured:()=>true,doorOpened:()=>sounds++});
 const B=createDoorContext({solids:()=>[b],traffic:()=>({walker:null,riding:false}),initialSecured:()=>false});
 assert.equal(A.solidOf(d),a);assert.equal(B.solidOf(d),b);
 A.solidOf(d).open=true;assert.equal(A.closed([d]),false);assert.equal(B.closed([d]),true);
 assert.deepEqual(A.traffic(),{walker:{x:1,z:2},riding:true});
 assert.deepEqual(B.traffic(),{walker:null,riding:false});
 assert.equal(A.initialSecured(),true);assert.equal(B.initialSecured(),false);
 A.doorOpened();B.doorOpened();assert.equal(sounds,1);
});
test('explicit gate context refuses absent, ambiguous or invalid collision sensors',()=>{
 const {createDoorContext}=globalThis.VoidGates,d={id:'door',open:0};
 let solids=[],traffic={walker:null,riding:false},secured=false;
 const C=createDoorContext({solids:()=>solids,traffic:()=>traffic,initialSecured:()=>secured});
 assert.equal(C.closed([d]),false);assert.equal(C.closed([]),false);
 solids=[{id:'door'}];assert.equal(C.closed([d]),false);
 solids=[{id:'door',open:false},{id:'door',open:false}];assert.equal(C.solidOf(d),null);assert.equal(C.closed([d]),false);
 solids=[{id:'door',open:false}];assert.equal(C.closed([d]),true);
 assert.equal(C.closed([{...d,open:.03}]),false);
 traffic={walker:{x:NaN,z:2},riding:false};assert.throws(()=>C.traffic(),TypeError);
 secured='false';assert.throws(()=>C.initialSecured(),TypeError);
 assert.throws(()=>createDoorContext(null),TypeError);assert.throws(()=>createDoorContext({solids:()=>[]}),TypeError);
});
test('legacy player gate context retains dynamic globals; explicit context never falls back to them',()=>{
 const {createDoorContext}=globalThis.VoidGates;
 const names=['walkingLocation','walker','mode','VoidGateTransit','VoidAudio'];
 const saved=names.map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]);
 try{
  const d={id:'door',open:0,x:9,z:11},solid={id:d.id,open:false},p={x:3,z:4};const sounds=[];
  Object.assign(globalThis,{walkingLocation:{solids:[solid]},walker:p,mode:'road-taxi',VoidGateTransit:{busy:true},VoidAudio:{event:()=>assert.fail('non-positional gate audio'),eventAt:(...args)=>sounds.push(args)}});
  const A=createDoorContext(),B=createDoorContext({solids:()=>[],traffic:()=>({walker:null,riding:false}),initialSecured:()=>false});
  assert.equal(A.solidOf(d),solid);assert.equal(A.closed([d]),true);assert.deepEqual(A.traffic(),{walker:p,riding:true});assert.equal(A.initialSecured(),true);
  assert.equal(B.solidOf(d),null);assert.equal(B.closed([d]),false);assert.deepEqual(B.traffic(),{walker:null,riding:false});assert.equal(B.initialSecured(),false);
  A.doorOpened(d);B.doorOpened(d);A.doorOpened({...d,y:2});assert.deepEqual(sounds,[['door',{x:9,y:1.5,z:11}],['door',{x:9,y:2,z:11}]]);
  globalThis.mode='menu';globalThis.walkingLocation={solids:[]};globalThis.VoidGateTransit.busy=false;
  assert.deepEqual(A.traffic(),{walker:null,riding:false});assert.equal(A.closed([d]),true);assert.equal(A.initialSecured(),false);
 }finally{for(const [k,v] of saved){if(v)Object.defineProperty(globalThis,k,v);else delete globalThis[k];}}
});

test('source and destination gate contexts with the same lane id isolate concurrent scanner leases',()=>{
 const {createDoorContext,scannerAuthority}=globalThis.VoidGates;
 const id='north:foot-w',door={id:'shared-door',open:0};
 function mount(){
  const solid={id:door.id,open:false},scanners=new Map([[id,{on:false}]]);let secured=true;
  const env=createDoorContext({solids:()=>[solid],traffic:()=>({walker:null,riding:false}),initialSecured:()=>secured});
  const ctl=scannerAuthority(scanners,()=>secured&&env.closed([door]));
  return {solid,scanners,ctl,env,unseal:()=>{secured=false;}};
 }
 const a=mount(),b=mount();
 const ta=a.ctl.beginActorScan(id),tb=b.ctl.beginActorScan(id);
 assert.ok(ta);assert.ok(tb);assert.notEqual(ta,tb);
 assert.equal(a.ctl.ownsActorScan(id,tb),false);
 assert.equal(b.ctl.ownsActorScan(id,ta),false);
 assert.equal(a.ctl.endActorScan(id,tb),false);
 assert.equal(b.ctl.endActorScan(id,ta),false);
 a.solid.open=true;
 assert.equal(a.ctl.ownsActorScan(id,ta),false);
 assert.equal(b.ctl.ownsActorScan(id,tb),true);
 a.unseal();assert.equal(a.ctl.endActorScan(id,ta),true);
 assert.equal(a.scanners.get(id).on,false);
 assert.equal(b.scanners.get(id).on,true);
 assert.equal(b.ctl.endActorScan(id,tb),true);
});
test('a replacement destination controller cannot inherit a disposed mount scanner token',()=>{
 const {scannerAuthority}=globalThis.VoidGates,id='north:foot-w';
 let oldMounted=true;
 const oldMap=new Map([[id,{on:false}]]),freshMap=new Map([[id,{on:false}]]);
 const old=scannerAuthority(oldMap,()=>oldMounted),fresh=scannerAuthority(freshMap,()=>true);
 const prior=old.beginActorScan(id);assert.ok(prior);
 oldMounted=false;assert.equal(old.ownsActorScan(id,prior),false);
 const next=fresh.beginActorScan(id);assert.ok(next);
 assert.equal(fresh.ownsActorScan(id,prior),false);
 assert.equal(fresh.endActorScan(id,prior),false);
 assert.equal(old.endActorScan(id,prior),true);
 assert.equal(freshMap.get(id).on,true);
 assert.equal(fresh.ownsActorScan(id,next),true);
 assert.equal(fresh.endActorScan(id,next),true);
});
