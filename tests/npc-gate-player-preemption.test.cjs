'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const Q=require('../void-runner/ncz-quarters.js'),T=require('../void-runner/ncz-gate-transit.js'),E=require('../void-runner/exploration-controller.js');
require('../void-runner/ncz-gates.js');
const {mountedActorPositions,mountedActorInLane,doorWantsOpen}=globalThis.VoidGates;
const L=Q.lane('north:foot-w'),G=Q.gate(L.gate),from='oldtown',to='avenue',entry=Q.endOf(G,from),exit=Q.other(entry);
const outside=(end,quarter,n=1)=>{const p=L.doors[end],v=end==='lo'?-n:n;return {x:p.x+(G.axis==='x'?v:0),z:p.z+(G.axis==='z'?v:0),quarter};};
function fixture(retreat,centre=false,lateActor=false,physical=false){
 const loc={id:'neochinatown',area:'street',quarter:from,bounds:[1000,1000],solids:[]},me={x:125,z:-75,yaw:0},calls=[];
 let clock=0,waits=0,sealedWhileOccupied=false,mode='walking',ctl,token,replacedGate=null;
 const node={position:outside(entry,from),isEnabled:()=>true},people=new Map([['iris',{node}]]);
 let g;
 function mount(quarter){
  loc.quarter=quarter;
  const list=['lo','hi'].map(end=>({...L.doors[end],axis:G.axis==='z'?'x':'z',foot:true,can:Q.openable(L,end,quarter),open:0,kick:0,hold:false}));
  loc.solids=physical==='driver'?Q.solids(quarter):list.map(d=>({id:d.id,open:false}));
  const doors={list,secured:false,secure(on){this.secured=on;for(const d of list){d.retreat=0;if(on){d.kick=0;d.hold=false;}}},closed:()=>list.every(d=>d.open<=.02&&loc.solids.find(s=>s.id===d.id)?.open===false),openness:()=>list.reduce((sum,d)=>sum+d.open,0),
   release(id,seconds=6){const d=list.find(d=>d.id===id&&d.can);if(!d)return false;d.kick=seconds;calls.push(['release',quarter,id,seconds]);return true;}};
  if(physical)doors.retreat=id=>{const d=list.find(x=>x.id===id&&x.foot&&x.can);if(!doors.secured||!d||g.scanners.get(L.key).on)return false;d.retreat=.35;calls.push(['retreat',quarter,id]);return true;};
  g={quarter,doors,actorPosition:actor=>people.has(actor)?{...people.get(actor).node.position,identity:people.get(actor).node}:null,actorLaneOccupied:()=>mountedActorInLane(people,Q,quarter),scanners:new Map([[L.key,{on:false}]]),scan(key,on){assert.equal(key,L.key);if(on){assert.equal(doors.closed(),true,'scanner must not start before every door is sealed');assert.equal(doors.secured,true);assert.equal(this.actorLaneOccupied(),false,'scanner must not start while a mounted NPC is in a lane');}this.scanners.get(key).on=on;calls.push(['scan',quarter,on]);return true;}};
 }
 function advanceDoor(dt){
  for(const d of g.doors.list){
   d.kick=Math.max(0,d.kick-dt);d.retreat=Math.max(0,(d.retreat||0)-dt);
   const want=doorWantsOpen(d,g.doors.secured,{},mountedActorPositions(people));
   d.open=Math.max(0,Math.min(1,d.open+(want?1:-1)*dt*1.5));
   loc.solids.find(s=>s.id===d.id).open=d.open>=.8;
  }
 }
 mount(from);
 ctl=T.create({Q,now:()=>clock,mode:()=>mode,walker:()=>me,location:()=>loc,gates:()=>g,streetKey:()=> 'street',
  actorBlocked:(x,z)=>physical==='driver'?E.blocked(x,z,loc):true,
  sleep:async ms=>{
   clock+=ms;
   if(g.doors.secured&&g.quarter===from&&!g.scanners.get(L.key).on){
    waits++;
    assert.equal(ctl.refreshActorGateClaim(token,node.position),null,'player transaction revoked NPC token');
    if(g.doors.closed()&&g.actorLaneOccupied())sealedWhileOccupied=true;
    if(!centre&&waits<=3){assert.equal(g.doors.list.find(d=>d.id===L.doors[entry].id).open,1);assert.equal(calls.some(c=>c[0]==='scan'),false);}
    if(retreat&&!physical&&waits===(centre?12:3))node.position=outside(entry,from);
    if(physical==='driver'){
     assert.equal(ctl.actorRetreatStep('other',node.position,ms/1000,2),null);
     assert.equal(ctl.actorRetreatStep('iris',{x:node.position.x+1,z:node.position.z},ms/1000,2),null);
     const p=ctl.actorRetreatStep('iris',node.position,ms/1000,2);
     if(retreat&&p?.clip==='walk'){assert.ok(Math.hypot(p.x-node.position.x,p.z-node.position.z)<=.120001);assert.equal(E.blocked(p.x,p.z,loc),false);node.position={x:p.x,z:p.z,quarter:from};calls.push(['actor-step',p.x,p.z]);}
    }
    else if(retreat&&physical&&waits>=12&&g.doors.list.find(d=>d.id===L.doors[entry].id).open>=.8){const target=outside(entry,from),p=node.position,dx=target.x-p.x,dz=target.z-p.z,len=Math.hypot(dx,dz);if(len<=.15)node.position=target;else node.position={x:p.x+dx/len*.15,z:p.z+dz/len*.15,quarter:from};}
   }
   if(lateActor&&g.quarter===from&&g.scanners.get(L.key).on){
    if(lateActor==='check-pin'){
     assert.equal(ctl.actorGatePinned('iris',node),true,'original node stays pinned throughout source scan');
     assert.equal(ctl.actorGatePinned('iris',{}),false);
    }
    else if(lateActor==='replace'){replacedGate=g;mount(from);}
    else if(lateActor==='remove-original'||lateActor==='replace-original'){
     assert.equal(g.actorLaneOccupied(),false,'original NPC already physically cleared before scan');
     if(lateActor==='remove-original')people.delete('iris');
     else people.set('iris',{node:{position:outside(entry,from),isEnabled:()=>true}});
     ctl.tick(); // A frame may prune pending recovery while the scan is active.
    }
    else node.position={x:L.mid[0],z:L.mid[1],quarter:from};
   }
   advanceDoor(ms/1000);
  },
  freeze:()=>{mode='preparing';},overlay:{show:()=>calls.push(['show']),hide:async()=>calls.push(['hide'])},
  enterWalking:async(key,opts)=>{assert.equal(key,'street');calls.push(['exchange',opts.quarter]);mount(opts.quarter);people.clear();mode='walking';},
  save:()=>calls.push(['save']),warn:e=>{throw e;}
 });
 const req={actor:'iris',lane:L.key,from,to,position:node.position};
 token=ctl.claimActorGate(req);assert.ok(token);assert.equal(ctl.requestActorGateEntry(token,node.position),true);
 // Simulate the actuator advancing until its real door-decision helper reports a traversable opening.
 advanceDoor(.7);
 assert.equal(g.doors.list.find(d=>d.id===L.doors[entry].id).open,1);
 node.position={x:L.doors[entry].x,z:L.doors[entry].z,quarter:from};
 assert.ok(ctl.refreshActorGateClaim(token,node.position));
 if(centre){node.position={x:L.mid[0],z:L.mid[1],quarter:from};assert.ok(ctl.refreshActorGateClaim(token,node.position));}
 me.x=L.mid[0];me.z=L.mid[1];
 return {ctl,loc,me,node,people,advanceClock:ms=>{clock+=ms;},calls,get gate(){return g;},get replacedGate(){return replacedGate;},get waits(){return waits;},get sealedWhileOccupied(){return sealedWhileOccupied;},token};
}
test('player preemption waits for mounted NPC retreat, then scans and exchanges exactly once',async()=>{
 const w=fixture(true);
 assert.equal(await w.ctl.go(),true);
 assert.ok(w.waits>=3);assert.equal(w.loc.quarter,to);assert.equal(w.ctl.busy,false);
 assert.deepEqual(w.calls.filter(c=>c[0]==='exchange'),[['exchange',to]]);
 assert.deepEqual(w.calls.filter(c=>c[0]==='save'),[['save']]);
 assert.deepEqual(w.calls.filter(c=>c[0]==='scan'),[['scan',from,true],['scan',to,true],['scan',to,false]]);
 assert.equal(w.ctl.refreshActorGateClaim(w.token,w.node.position),null);
});
test('player seal times out safely if the mounted NPC remains in the doorway',async()=>{
 const w=fixture(false),before={...w.me};
 assert.equal(await w.ctl.go(),false);
 assert.equal(w.ctl.state,'RECOVERY');assert.equal(w.ctl.busy,false);assert.equal(w.gate.doors.secured,false);
 assert.equal(w.loc.quarter,from);assert.deepEqual(w.me,before);
 assert.equal(w.calls.some(c=>['scan','exchange','save'].includes(c[0])),false);
 assert.equal(w.calls.at(-1)[2],L.doors[entry].id);
 assert.equal(w.ctl.refreshActorGateClaim(w.token,w.node.position),null);
});

test('sealed doors are not clearance while a mounted NPC is at the scanner centre',async()=>{
 const w=fixture(true,true);
 assert.equal(await w.ctl.go(),true);
 assert.ok(w.sealedWhileOccupied);assert.ok(w.waits>=12);
 assert.deepEqual(w.calls.filter(c=>c[0]==='exchange'),[['exchange',to]]);
 assert.deepEqual(w.calls.filter(c=>c[0]==='save'),[['save']]);
});
test('sealed scanner lane times out without a scan, exchange or save if an NPC cannot retreat',async()=>{
 const w=fixture(false,true),before={...w.me};
 assert.equal(await w.ctl.go(),false);
 assert.ok(w.sealedWhileOccupied);assert.equal(w.ctl.state,'RECOVERY');assert.equal(w.gate.doors.secured,false);
 assert.deepEqual(w.me,before);assert.equal(w.loc.quarter,from);
 assert.equal(w.calls.some(c=>['scan','exchange','save'].includes(c[0])),false);
});

test('NPC appearing during a source scan cancels clearance without transfer or save',async()=>{
 const w=fixture(true,true,true),before={...w.me};
 assert.equal(await w.ctl.go(),false);
 assert.equal(w.ctl.state,'RECOVERY');assert.equal(w.ctl.busy,false);assert.equal(w.gate.doors.secured,false);
 assert.equal(w.loc.quarter,from);assert.deepEqual(w.me,before);
 assert.deepEqual(w.calls.filter(c=>c[0]==='scan'),[['scan',from,true],['scan',from,false]]);
 assert.equal(w.calls.some(c=>['exchange','save'].includes(c[0])),false);
});

test('source controller replacement during a scan cannot authorize transfer or release the new controller',async()=>{
 const w=fixture(true,true,'replace'),before={...w.me};
 assert.equal(await w.ctl.go(),false);
 assert.ok(w.replacedGate);assert.notEqual(w.gate,w.replacedGate);
 assert.equal(w.ctl.state,'RECOVERY');assert.equal(w.ctl.busy,false);
 assert.equal(w.loc.quarter,from);assert.deepEqual(w.me,before);
 assert.equal(w.replacedGate.scanners.get(L.key).on,false);
 assert.equal(w.gate.scanners.get(L.key).on,false);
 assert.deepEqual(w.calls.filter(c=>c[0]==='scan'),[['scan',from,true],['scan',from,false]]);
 assert.equal(w.calls.filter(c=>c[0]==='release').length,1,'only initial NPC entry request may release a door');
 assert.equal(w.calls.some(c=>['exchange','save'].includes(c[0])),false);
});

test('preempted mounted actor receives only bounded original source door grants and player scans after physical clearance',async()=>{
 const w=fixture(true,true,false,true);assert.equal(await w.ctl.go(),true);
 const grants=w.calls.filter(c=>c[0]==='retreat');assert.ok(grants.length>0);assert.ok(grants.length<=76);assert.ok(grants.every(c=>c[1]===from&&c[2]===L.doors[entry].id));
 assert.ok(w.calls.findIndex(c=>c[0]==='scan')>w.calls.findLastIndex(c=>c[0]==='retreat'));assert.deepEqual(w.calls.filter(c=>c[0]==='save'),[['save']]);
});
test('bounded recovery grants expire if the actor cannot move; no scan or exchange',async()=>{
 const w=fixture(false,true,false,true);assert.equal(await w.ctl.go(),false);const grants=w.calls.filter(c=>c[0]==='retreat');assert.ok(grants.length>0&&grants.length<=76);assert.equal(w.ctl.state,'RECOVERY');assert.equal(w.calls.some(c=>['scan','exchange','save'].includes(c[0])),false);
});

test('frame tick preserves source recovery after player approach has already revoked the claim',async()=>{
 const w=fixture(true,true,false,true),far=outside(entry,from,5),near=outside(entry,from,1);
 Object.assign(w.me,far);assert.equal(w.ctl.tick(),false);Object.assign(w.me,near);assert.equal(w.ctl.tick(),false);
 assert.equal(w.ctl.refreshActorGateClaim(w.token,w.node.position),null);
 assert.equal(w.ctl.claimActorGate({actor:'other',lane:L.key,from,to,position:near}),null);
 Object.assign(w.me,{x:L.mid[0],z:L.mid[1]});assert.equal(await w.ctl.tick(),true);
 const grants=w.calls.filter(c=>c[0]==='retreat');assert.ok(grants.length>0);assert.ok(grants.every(c=>c[1]===from&&c[2]===L.doors[entry].id));assert.deepEqual(w.calls.filter(c=>c[0]==='save'),[['save']]);
});

test('mounted recovery driver uses actual source door collision and bounded steps before player scan',async()=>{
 const w=fixture(true,true,false,'driver');assert.equal(await w.ctl.go(),true);
 const steps=w.calls.filter(c=>c[0]==='actor-step');assert.ok(steps.length>5);
 assert.ok(w.calls.findIndex(c=>c[0]==='scan')>w.calls.findLastIndex(c=>c[0]==='actor-step'));
 assert.equal(w.ctl.actorRetreatStep('iris',w.node.position,.08,2),null);
 assert.deepEqual(w.calls.filter(c=>c[0]==='save'),[['save']]);
});
test('mounted recovery driver cannot authorize a scan when actor refuses or cannot advance',async()=>{
 const w=fixture(false,true,false,'driver');assert.equal(await w.ctl.go(),false);
 assert.equal(w.calls.some(c=>['scan','exchange','save','actor-step'].includes(c[0])),false);
 const before=w.calls.length;
 // Failed player transfer retains physical recovery, but player proximity prevents independent movement or door grants.
 assert.deepEqual(w.ctl.actorRetreatStep('iris',w.node.position,.08,2),{x:w.node.position.x,z:w.node.position.z,clip:'idle'});
 assert.equal(w.calls.length,before);
 assert.equal(w.ctl.actorGatePinned('iris',w.node),true);
 // Once the player leaves, independent recovery may request only the original source door.
 Object.assign(w.me,outside(entry,from,5));
 assert.equal(w.ctl.actorRetreatStep('iris',w.node.position,.08,2)?.clip,'idle');
 assert.deepEqual(w.calls.slice(before),[['release',from,L.doors[entry].id,1.5]]);
 assert.equal(w.ctl.actorGatePinned('iris',w.node),true);
 assert.equal(w.calls.some(c=>['scan','exchange','save','actor-step'].includes(c[0])),false);
});

 // Reservation authority and physical lane occupancy are separate: ending a lease
 // neither grants a scan through an occupied lane nor prevents one after real exit.
 for(const ending of ['expiry','release']){
  for(const cleared of [false,true]){
   test('NPC gate '+ending+' '+(cleared?'allows scan after physical exit':'does not clear occupied lane'),async()=>{
    const w=fixture(false,true,false,true),mid={x:w.me.x,z:w.me.z};
    const far=outside(entry,from,5);
    Object.assign(w.me,{x:far.x,z:far.z});
    if(cleared)w.node.position=outside(entry,from);
    if(ending==='expiry'){w.advanceClock(10001);w.ctl.tick();}
    else assert.equal(w.ctl.releaseActorGateClaim(w.token),true);
    Object.assign(w.me,mid);const before={...w.me};
    assert.equal(await w.ctl.go(),cleared);
    assert.equal(w.ctl.busy,false);
    if(cleared){
     assert.deepEqual(w.calls.filter(c=>c[0]==='exchange'),[['exchange',to]]);
     assert.deepEqual(w.calls.filter(c=>c[0]==='save'),[['save']]);
    }else{
     assert.equal(w.ctl.state,'RECOVERY');
     assert.equal(w.gate.doors.secured,false);
     assert.equal(w.loc.quarter,from);assert.deepEqual(w.me,before);
     assert.equal(w.calls.some(c=>['scan','exchange','save'].includes(c[0])),false);
    }
   });
  }
 }

// The original node must clear the lane, not merely vanish or be replaced.
for(const ending of ['approach','expiry','release'])for(const replace of [false,true]){
 test('lost original mounted identity after '+ending+' ('+(replace?'replacement':'removal')+') cannot authorize transfer',async()=>{
  const w=fixture(false,true,false,'driver'),mid={x:w.me.x,z:w.me.z};
  Object.assign(w.me,outside(entry,from,5));
  if(ending==='approach'){Object.assign(w.me,outside(entry,from));w.ctl.tick();}
  else if(ending==='expiry'){w.advanceClock(10001);w.ctl.tick();}
  else assert.equal(w.ctl.releaseActorGateClaim(w.token),true);
  if(replace)w.people.set('iris',{node:{position:outside(entry,from),isEnabled:()=>true}});else w.people.delete('iris');
  Object.assign(w.me,mid);const before={...w.me};
  assert.equal(await w.ctl.go(),false);assert.equal(w.ctl.state,'RECOVERY');assert.equal(w.gate.doors.secured,false);
  assert.deepEqual(w.me,before);assert.equal(w.loc.quarter,from);
  assert.equal(w.calls.some(c=>['scan','exchange','save','retreat'].includes(c[0])),false);
 });
}

 // A source-side clearance receipt must remain valid for the full scanner delay.
 for(const kind of ['remove-original','replace-original']){
  test('source scan cancels if the cleared original NPC is '+kind,async()=>{
   const w=fixture(true,true,kind),before={...w.me};
   assert.equal(await w.ctl.go(),false);
   assert.equal(w.ctl.state,'RECOVERY');assert.equal(w.ctl.busy,false);
   assert.equal(w.gate.doors.secured,false);assert.equal(w.loc.quarter,from);
   assert.deepEqual(w.me,before);
   assert.deepEqual(w.calls.filter(c=>c[0]==='scan'),[['scan',from,true],['scan',from,false]]);
   assert.equal(w.calls.some(c=>['exchange','save'].includes(c[0])),false);
  });
 }

test('only the exact mounted source node is pinned during lease, expiry and recovery; release follows real exit',()=>{
 const w=fixture(false,true),far=outside(entry,from,5);
 Object.assign(w.me,far);
 assert.equal(w.ctl.actorGatePinned('iris',w.node),true);
 assert.equal(w.ctl.actorGatePinned('other',w.node),false);
 assert.equal(w.ctl.actorGatePinned('iris',{}),false);
 w.advanceClock(10001);w.ctl.tick();
 assert.equal(w.ctl.actorGatePinned('iris',w.node),true);
 w.node.position=outside(entry,from);
 assert.equal(w.ctl.actorGatePinned('iris',w.node),false);
});
test('original NPC stays pinned throughout source scan and pin is dropped after completed transaction',async()=>{
 const w=fixture(true,true,'check-pin');
 assert.equal(await w.ctl.go(),true);
 assert.equal(w.ctl.actorGatePinned('iris',w.node),false);
});
