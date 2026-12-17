'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const Q=require('../void-runner/ncz-quarters.js'),T=require('../void-runner/ncz-gate-transit.js'),E=require('../void-runner/exploration-controller.js');
const L=Q.lane('north:foot-w'),G=Q.gate(L.gate),from='oldtown',to='avenue',entry=Q.endOf(G,from),exit=Q.other(entry);
function point(end,quarter){const p=L.doors[end],delta=end==='lo'?-1:1;return {x:p.x+(G.axis==='x'?delta:0),z:p.z+(G.axis==='z'?delta:0),quarter};}
function world(physical=false,scanAllowed,onActorSourceScanComplete,actorHandoffContext,actorSettlementVerified){
 const loc={id:'neochinatown',area:'street',quarter:from,bounds:[1000,1000],solids:[]},me={x:125,z:-75},calls=[];
 let clock=0,blocked=false;const doors={secured:false,list:[],closed:()=>doors.list.every(d=>d.open<=.02),secure:()=>calls.push('secure'),release:(id,seconds)=>{calls.push(['release',id,seconds]);return true;}};
 const actors=new Map(['iris','rook'].map(id=>[id,{position:point(entry,from)}]));
 const g={quarter:from,doors,actorPosition:id=>{const node=actors.get(id);return node?{...node.position,identity:node}:null;},scanners:new Map([[L.key,{on:false}]]),scan:()=>calls.push('scan')};
 let mounted=g;
 const mount=q=>{loc.quarter=g.quarter=q;doors.list=['lo','hi'].map(end=>({id:L.doors[end].id,can:Q.openable(L,end,q),open:0}));loc.solids=physical?Q.solids(q):doors.list.map(d=>({id:d.id,open:false}));};
 mount(from);
 const ctl=T.create({Q,actorScanAllowed:scanAllowed,onActorSourceScanComplete,actorHandoffContext,actorSettlementVerified,now:()=>clock,location:()=>loc,walker:()=>me,mode:()=>'walking',gates:()=>mounted,actorBlocked:(x,z)=>blocked||(physical&&E.blocked(x,z,loc)),enterWalking:()=>calls.push('exchange'),save:()=>calls.push('save')});
 const observe=(position,patch={})=>ctl.observeActorGate({lane:L.key,from,to,position,...patch});
 // Move the simulated physical node explicitly before requesting a lease for that position.
 const claim=req=>{actors.get(req.actor).position={...req.position};return ctl.claimActorGate(req);};
 const refresh=(token,p)=>{actors.get('iris').position={...p};return ctl.refreshActorGateClaim(token,p);};
 const request=(token,p)=>{actors.get('iris').position={...p};return ctl.requestActorGateEntry(token,p);};
 return {loc,me,g,doors,calls,mount,replaceController:next=>{mounted=next;},observe,ctl,actors,claim,refresh,request,block:v=>{blocked=v;},advance:ms=>{clock+=ms;}};
}
test('real gate geometry observes mounted source, centre and destination without moving the player',()=>{
 const w=world(),start=w.observe(point(entry,from));
 assert.equal(start.atSource,true);assert.equal(start.atDestination,false);assert.equal(start.playerBusy,false);assert.equal(start.doorsClosed,true);
 const mid=w.observe({x:L.mid[0],z:L.mid[1],quarter:from});assert.equal(mid.atCentre,true);assert.equal(mid.atDestination,false);
 assert.equal(w.observe(point(exit,to)),null,'unmounted destination cannot be observed');
 w.mount(to);const end=w.observe(point(exit,to));assert.equal(end.atDestination,true);assert.equal(end.atSource,false);assert.equal(end.exitOpen,false);
 assert.deepEqual(w.calls,[]);assert.deepEqual(w.me,{x:125,z:-75});
});
test('the raw door sensor and collision solid must both confirm an open exit',()=>{
 const w=world();w.mount(to);const id=L.doors[exit].id,door=w.doors.list.find(d=>d.id===id),solid=w.loc.solids.find(d=>d.id===id),p=point(exit,to);
 door.open=.7999;solid.open=true;assert.equal(w.observe(p).exitOpen,false);
 door.open=.9;solid.open=false;assert.equal(w.observe(p).exitOpen,false);
 solid.open=true;assert.equal(w.observe(p).exitOpen,true);assert.equal(w.observe(p).doorsClosed,false);
 w.g.scanners.get(L.key).on=true;assert.equal(w.observe(p).scannerActive,true);assert.deepEqual(w.calls,[]);
});
test('actor gate observations fail closed on wrong lanes, stale scene and missing sensors; player occupancy is separate',()=>{
 const w=world(),p=point(entry,from);
 for(const patch of [{lane:'north:bay-n'},{lane:'missing'},{to:'port'},{from:to,to:to}])assert.equal(w.observe(p,patch),null);
 assert.equal(w.observe({...p,x:NaN}),null);assert.equal(w.observe({...p,quarter:to}),null);
 w.me.x=L.mid[0];w.me.z=L.mid[1];assert.equal(w.observe(p).playerBusy,true);
 w.g.quarter=to;assert.equal(w.observe(p),null);w.g.quarter=from;
 w.loc.solids=null;assert.equal(w.observe(p),null);assert.deepEqual(w.calls,[]);
});

test('actor advisory claim is exclusive, renewable and released only by the exact token',()=>{
 const w=world(),position=point(entry,from),req={actor:'iris',lane:L.key,from,to,position};
 const token=w.claim(req);assert.ok(token);
 assert.equal(w.claim({...req,actor:'rook'}),null);
 assert.equal(w.refresh({},position),null);
 assert.equal(w.ctl.releaseActorGateClaim({}),false);
 w.advance(9000);
 const id=L.doors[entry].id,door=w.doors.list.find(d=>d.id===id),solid=w.loc.solids.find(d=>d.id===id);
 door.open=.9;solid.open=true;
 const mid={x:L.mid[0],z:L.mid[1],quarter:from};
 assert.equal(w.refresh(token,mid).atCentre,true);
 door.open=0;solid.open=false;
 w.advance(9000);assert.equal(w.ctl.releaseActorGateClaim(token),true);
 assert.equal(w.claim({...req,actor:'rook'}),null,'occupied reservation remains unresolved after release');
 w.actors.get('iris').position=position;
 const next=w.claim({...req,actor:'rook'});assert.ok(next);
 assert.equal(w.ctl.releaseActorGateClaim(token),false);
 assert.equal(w.ctl.releaseActorGateClaim(next),true);assert.deepEqual(w.calls,[]);
});
test('actor advisory claims fail closed on player traffic, scanner ownership, expiry and scene changes',()=>{
 const w=world(),position=point(entry,from),req={actor:'iris',lane:L.key,from,to,position};
 w.doors.secured=true;assert.equal(w.claim(req),null);w.doors.secured=false;
 w.g.scanners.get(L.key).on=true;assert.equal(w.claim(req),null);w.g.scanners.get(L.key).on=false;
 let token=w.claim(req);assert.ok(token);
 w.me.x=L.mid[0];w.me.z=L.mid[1];w.ctl.tick();
 assert.equal(w.refresh(token,position),null);
 w.me.x=125;w.me.z=-75;
 token=w.claim(req);assert.ok(token);
 w.advance(10000);assert.equal(w.refresh(token,position),null);
 token=w.claim(req);assert.ok(token);w.mount(to);w.ctl.tick();w.mount(from);
 assert.equal(w.refresh(token,position),null);
 token=w.claim(req);assert.ok(token);
 assert.equal(w.refresh(token,{x:125,z:-75,quarter:from}),null);
 assert.deepEqual(w.calls,[]);
});

test('real doorway threshold retains a continuous advisory lease only while raw door and collision agree',()=>{
 const w=world(),position=point(entry,from),req={actor:'iris',lane:L.key,from,to,position};
 const d=L.doors[entry],door=w.doors.list.find(x=>x.id===d.id),solid=w.loc.solids.find(x=>x.id===d.id);
 const offset=n=>({x:d.x+(G.axis==='x'?n:0),z:d.z+(G.axis==='z'?n:0),quarter:from}),sign=entry==='lo'?-1:1;
 const threshold=offset(sign*.3),inside=offset(-sign*.4),mid={x:L.mid[0],z:L.mid[1],quarter:from};
 assert.equal(w.observe(threshold).atEntryThreshold,true);
 assert.equal(w.observe(threshold).atSource,false);
 let token=w.claim(req);assert.ok(token);
 assert.equal(w.refresh(token,threshold),null,'closed door cannot admit an actor');
 door.open=.9;solid.open=false;
 token=w.claim(req);assert.ok(token);
 assert.equal(w.refresh(token,threshold),null,'collision still solid');
 solid.open=true;
 token=w.claim(req);assert.ok(token);
 for(const p of [offset(sign*.8),threshold,offset(0),inside,mid]){
  w.advance(100);assert.ok(w.refresh(token,p),'continuous open-door approach');
 }
 door.open=0;solid.open=false;
 assert.equal(w.refresh(token,mid).atCentre,true,'closed entry after the actor reaches the lane is allowed');
 assert.equal(w.refresh(token,position),null,'closed door cannot be retreated through');
 token=w.claim(req);assert.ok(token);
 assert.equal(w.refresh(token,mid),null,'a jump to the centre cannot cross a closed entry');
 assert.deepEqual(w.calls,[]);assert.deepEqual(w.me,{x:125,z:-75});
});

test('global scanner activity blocks another NPC lane claim or renewal',()=>{
 const w=world(),position=point(entry,from),req={actor:'iris',lane:L.key,from,to,position};
 w.g.scanners.set('other-mounted-lane',{on:true});
 assert.equal(w.claim(req),null);
 w.g.scanners.get('other-mounted-lane').on=false;
 const token=w.claim(req);assert.ok(token);
 w.g.scanners.get('other-mounted-lane').on=true;
 assert.equal(w.refresh(token,position),null);
 w.g.scanners.get('other-mounted-lane').on=false;
 assert.equal(w.refresh(token,position),null,'revoked tokens cannot recover');
 w.g.scanners.set('other-mounted-lane',{});
 assert.equal(w.claim(req),null,'unknown scanner state fails closed');
 assert.deepEqual(w.calls,[]);
});
test('entry door request is bounded and claim-owned, not a clearance or scene exchange',()=>{
 const w=world(),position=point(entry,from),req={actor:'iris',lane:L.key,from,to,position};
 assert.equal(w.request({},position),false);
 const token=w.claim(req);assert.ok(token);
 assert.equal(w.request(token,position),true);
 assert.deepEqual(w.calls,[['release',L.doors[entry].id,1.5]]);
 assert.equal(w.observe(position).entryOpen,false,'actuator request is not sensor confirmation');
 const mid={x:L.mid[0],z:L.mid[1],quarter:from};
 assert.equal(w.request(token,mid),false,'closed doorway cannot be crossed');
 assert.equal(w.request(token,position),false,'claim revoked');
 const next=w.claim(req);assert.ok(next);
 w.me.x=L.mid[0];w.me.z=L.mid[1];
 assert.equal(w.request(next,position),false,'player priority');
 assert.deepEqual(w.calls,[['release',L.doors[entry].id,1.5]]);
});

test('claims and refreshes require the actual mounted node and matching coordinates',()=>{
 const w=world(),position=point(entry,from),req={actor:'iris',lane:L.key,from,to,position};
 const old=w.actors.get('iris');w.actors.delete('iris');assert.equal(w.ctl.claimActorGate(req),null);
 w.actors.set('iris',old);assert.equal(w.ctl.claimActorGate({...req,position:{...position,x:position.x+.15}}),null);
 const token=w.ctl.claimActorGate(req);assert.ok(token);
 w.actors.set('iris',{position});assert.equal(w.ctl.refreshActorGateClaim(token,position),null);
 assert.equal(w.ctl.requestActorGateEntry(token,position),false);
 assert.deepEqual(w.calls,[]);
});

test('bounded source entry needs the exact lease, explicit door request and both physical sensors',()=>{
 const w=world(true),p=point(entry,from),req={actor:'iris',lane:L.key,from,to,position:p};
 const token=w.claim(req);assert.ok(token);
 assert.equal(w.ctl.actorEntryStep(token,p,.08,2),null);
 assert.equal(w.request(token,p),true);
 const door=w.doors.list.find(d=>d.id===L.doors[entry].id),solid=w.loc.solids.find(s=>s.id===door.id);
 assert.equal(w.ctl.actorEntryStep({},p,.08,2),null);
 assert.equal(w.ctl.actorEntryStep(token,p,.08,2).clip,'idle');
 door.open=.9;assert.equal(w.ctl.actorEntryStep(token,p,.08,2).clip,'idle');
 door.open=.7;solid.open=true;assert.equal(w.ctl.actorEntryStep(token,p,.08,2).clip,'idle');
 door.open=.9;w.block(true);assert.equal(w.ctl.actorEntryStep(token,p,.08,2).clip,'idle');w.block(false);
 assert.equal(w.ctl.actorEntryStep(token,p,NaN,2).clip,'idle');
 const step=w.ctl.actorEntryStep(token,p,1,100);assert.equal(step.clip,'walk');
 assert.ok(Math.hypot(step.x-p.x,step.z-p.z)<=.120001);
 assert.deepEqual(w.actors.get('iris').position,p,'proposal does not mutate the mounted node');
 assert.deepEqual(w.calls,[['release',door.id,1.5]]);
});
test('source entry can reach the registered scanner centre in real collision-checked bounded steps, without exchange',()=>{
 const w=world(true),p=point(entry,from),token=w.claim({actor:'iris',lane:L.key,from,to,position:p});assert.ok(token);assert.equal(w.request(token,p),true);
 const door=w.doors.list.find(d=>d.id===L.doors[entry].id),solid=w.loc.solids.find(s=>s.id===door.id);door.open=.9;solid.open=true;
 let steps=0;while(steps<150){
  const pos=w.actors.get('iris').position,step=w.ctl.actorEntryStep(token,pos,.08,2);assert.ok(step);
  if(step.clip==='idle')break;
  assert.ok(Math.hypot(step.x-pos.x,step.z-pos.z)<=.120001);assert.equal(E.blocked(step.x,step.z,w.loc),false);
  w.actors.get('iris').position={x:step.x,z:step.z,quarter:from};steps++;w.advance(80);
 }
 assert.ok(steps>5&&steps<150);assert.equal(Q.atCentre(L,w.actors.get('iris').position),true);
 assert.equal(w.ctl.actorEntryStep(token,w.actors.get('iris').position,.08,2).clip,'idle');
 assert.deepEqual(w.calls,[['release',door.id,1.5]]);assert.deepEqual(w.me,{x:125,z:-75});assert.equal(w.loc.quarter,from);
});
for(const loss of ['player','replacement','expiry','scanner']){
 test('source entry stops on '+loss+' without scan, transfer or save',()=>{
  const w=world(true),p=point(entry,from),token=w.claim({actor:'iris',lane:L.key,from,to,position:p});assert.ok(token);assert.equal(w.request(token,p),true);
  const door=w.doors.list.find(d=>d.id===L.doors[entry].id),solid=w.loc.solids.find(s=>s.id===door.id);door.open=.9;solid.open=true;
  assert.equal(w.ctl.actorEntryStep(token,p,.08,2).clip,'walk');
  if(loss==='player')Object.assign(w.me,{x:L.mid[0],z:L.mid[1]});
  if(loss==='replacement')w.actors.set('iris',{position:p});
  if(loss==='expiry')w.advance(10000);
  if(loss==='scanner')w.g.scanners.get(L.key).on=true;
  assert.equal(w.ctl.actorEntryStep(token,p,.08,2),null);
  assert.deepEqual(w.calls,[['release',door.id,1.5]]);
 });
}

test('source door renewal is rate limited and allowed only for the original request on the source half',()=>{
 const w=world(true),p=point(entry,from),token=w.claim({actor:'iris',lane:L.key,from,to,position:p});assert.ok(token);assert.equal(w.request(token,p),true);
 w.advance(100);assert.equal(w.request(token,p),true);assert.equal(w.calls.length,1);
 const door=w.doors.list.find(d=>d.id===L.doors[entry].id),solid=w.loc.solids.find(s=>s.id===door.id);door.open=.9;solid.open=true;
 const sign=entry==='lo'?-1:1,d=L.doors[entry],threshold={x:d.x+(G.axis==='x'?sign*.3:0),z:d.z+(G.axis==='z'?sign*.3:0),quarter:from};
 w.advance(600);assert.equal(w.request(token,threshold),true);assert.deepEqual(w.calls,[['release',door.id,1.5],['release',door.id,1.5]]);
 const mid={x:L.mid[0],z:L.mid[1],quarter:from};w.advance(600);assert.equal(w.request(token,mid),false);assert.equal(w.calls.length,2);
});
test('repeated renewals cannot extend the absolute source entry attempt budget',()=>{
 const w=world(),p=point(entry,from),token=w.claim({actor:'iris',lane:L.key,from,to,position:p});assert.ok(token);assert.equal(w.request(token,p),true);
 for(let i=0;i<9;i++){w.advance(1000);assert.equal(w.request(token,p),true);}
 w.advance(1000);assert.equal(w.request(token,p),false);assert.equal(w.calls.length,10);
});
test('renewal cannot issue a first door request from a threshold or the opposite half',()=>{
 const w=world(),p=point(entry,from),token=w.claim({actor:'iris',lane:L.key,from,to,position:p});assert.ok(token);
 const door=w.doors.list.find(d=>d.id===L.doors[entry].id),solid=w.loc.solids.find(s=>s.id===door.id);door.open=.9;solid.open=true;
 const sign=entry==='lo'?-1:1,d=L.doors[entry],threshold={x:d.x+(G.axis==='x'?sign*.3:0),z:d.z+(G.axis==='z'?sign*.3:0),quarter:from};
 assert.equal(w.request(token,threshold),false);assert.deepEqual(w.calls,[]);
 const w2=world(),t2=w2.claim({actor:'iris',lane:L.key,from,to,position:p});assert.ok(t2);assert.equal(w2.request(t2,p),true);
 const d2=w2.doors.list.find(d=>d.id===L.doors[entry].id),s2=w2.loc.solids.find(s=>s.id===d2.id);d2.open=.9;s2.open=true;
 const far={x:L.mid[0]-(G.axis==='x'?sign*1.1:0),z:L.mid[1]-(G.axis==='z'?sign*1.1:0),quarter:from};
 w2.advance(600);assert.equal(w2.request(t2,far),false);assert.equal(w2.calls.length,1);
});
for(const loss of ['player','replacement','scanner']){
 test('source door renewal fails closed on '+loss,()=>{
  const w=world(),p=point(entry,from),token=w.claim({actor:'iris',lane:L.key,from,to,position:p});assert.ok(token);assert.equal(w.request(token,p),true);
  w.advance(600);
  if(loss==='player')Object.assign(w.me,{x:L.mid[0],z:L.mid[1]});
  if(loss==='replacement')w.actors.set('iris',{position:p});
  if(loss==='scanner')w.g.scanners.get(L.key).on=true;
  assert.equal(w.request(token,p),false);assert.equal(w.calls.length,1);
 });
}

function independentRecovery(w,expired=false){
 const p=point(entry,from),token=w.claim({actor:'iris',lane:L.key,from,to,position:p});assert.ok(token);assert.equal(w.request(token,p),true);
 const door=w.doors.list.find(d=>d.id===L.doors[entry].id),solid=w.loc.solids.find(s=>s.id===door.id);door.open=.9;solid.open=true;
 const sign=entry==='lo'?-1:1,d=L.doors[entry],inside={x:d.x+(G.axis==='x'?-sign*.4:0),z:d.z+(G.axis==='z'?-sign*.4:0),quarter:from};
 assert.ok(w.refresh(token,inside));
 if(expired){w.advance(10000);assert.equal(w.refresh(token,inside),null);}else assert.equal(w.ctl.releaseActorGateClaim(token),true);
 door.open=0;solid.open=false;w.calls.length=0;
 return {door,solid,inside,node:w.actors.get('iris')};
}
for(const expired of [false,true]){
 test('independent '+(expired?'expired':'cancelled')+' NPC retreat opens only the original entrance and clears by physical movement',()=>{
  const w=world(true),{door,solid,inside,node}=independentRecovery(w,expired);
  assert.equal(w.ctl.actorGatePinned('iris',node),true);
  assert.equal(w.ctl.actorRetreatStep('iris',inside,.08,2)?.clip,'idle');
  assert.deepEqual(w.calls,[['release',door.id,1.5]]);
  door.open=.9;assert.equal(w.ctl.actorRetreatStep('iris',inside,.08,2)?.clip,'idle');
  solid.open=true;
  for(let i=0;i<25&&w.ctl.actorGatePinned('iris',node);i++){
   const p=node.position,step=w.ctl.actorRetreatStep('iris',p,.08,2);assert.ok(step);assert.equal(step.clip,'walk');assert.ok(Math.hypot(step.x-p.x,step.z-p.z)<=.120001);assert.equal(E.blocked(step.x,step.z,w.loc),false);
   node.position={x:step.x,z:step.z,quarter:from};w.advance(80);
  }
  assert.equal(w.ctl.actorGatePinned('iris',node),false);
  assert.ok(w.calls.every(c=>Array.isArray(c)&&c[0]==='release'&&c[1]===door.id));
  assert.deepEqual(w.me,{x:125,z:-75});assert.equal(w.loc.quarter,from);
 });
}
test('independent retreat yields to player, scanner, missing identity and scene change',()=>{
 const w=world(true),{inside,node}=independentRecovery(w);
 assert.equal(w.ctl.actorRetreatStep('rook',inside,.08,2),null);
 Object.assign(w.me,{x:L.mid[0],z:L.mid[1]});assert.equal(w.ctl.actorRetreatStep('iris',inside,.08,2)?.clip,'idle');
 Object.assign(w.me,{x:125,z:-75});w.g.scanners.get(L.key).on=true;assert.equal(w.ctl.actorRetreatStep('iris',inside,.08,2)?.clip,'idle');w.g.scanners.get(L.key).on=false;
 w.actors.set('iris',{position:inside});assert.equal(w.ctl.actorRetreatStep('iris',inside,.08,2),null);
 w.actors.set('iris',node);w.mount(to);assert.equal(w.ctl.actorRetreatStep('iris',inside,.08,2),null);assert.deepEqual(w.calls,[]);
});
test('independent retreat rate limits door requests and stops at the deadline without losing physical identity pin',()=>{
 const w=world(true),{inside,node,door,solid}=independentRecovery(w);
 assert.equal(w.ctl.actorRetreatStep('iris',inside,.08,2)?.clip,'idle');w.advance(100);
 assert.equal(w.ctl.actorRetreatStep('iris',inside,.08,2)?.clip,'idle');assert.equal(w.calls.length,1);
 door.open=.9;solid.open=true;w.block(true);w.advance(500);
 assert.equal(w.ctl.actorRetreatStep('iris',inside,.08,2)?.clip,'idle');assert.equal(w.calls.length,2);
 w.advance(6000);w.block(false);assert.equal(w.ctl.actorRetreatStep('iris',inside,.08,2)?.clip,'idle');assert.equal(w.calls.length,2);
 assert.equal(w.ctl.actorGatePinned('iris',node),true);
 assert.deepEqual(node.position,inside);
});

test('cancelled NPC at scanner centre retreats through original door with physical collision checks',()=>{
 const w=world(true),p=point(entry,from),token=w.claim({actor:'iris',lane:L.key,from,to,position:p});assert.ok(token);assert.equal(w.request(token,p),true);
 const door=w.doors.list.find(d=>d.id===L.doors[entry].id),solid=w.loc.solids.find(s=>s.id===door.id),node=w.actors.get('iris');
 door.open=.9;solid.open=true;
 for(let i=0;i<60&&!w.observe(node.position).atCentre;i++){
  const step=w.ctl.actorEntryStep(token,node.position,.08,2);assert.ok(step);assert.equal(step.clip,'walk');assert.equal(E.blocked(step.x,step.z,w.loc),false);
  node.position={x:step.x,z:step.z,quarter:from};w.advance(80);
 }
 assert.equal(w.observe(node.position).atCentre,true);assert.equal(w.ctl.releaseActorGateClaim(token),true);
 w.calls.length=0;door.open=0;solid.open=false;
 assert.equal(w.ctl.actorRetreatStep('iris',node.position,.08,2)?.clip,'idle');
 assert.deepEqual(w.calls,[['release',door.id,1.5]]);
 door.open=.9;solid.open=true;
 for(let i=0;i<70&&w.ctl.actorGatePinned('iris',node);i++){
  const step=w.ctl.actorRetreatStep('iris',node.position,.08,2);assert.ok(step);assert.equal(step.clip,'walk');assert.equal(E.blocked(step.x,step.z,w.loc),false);
  node.position={x:step.x,z:step.z,quarter:from};w.advance(80);
 }
 assert.equal(w.ctl.actorGatePinned('iris',node),false);assert.equal(w.observe(node.position).atSource,true);
 assert.ok(w.calls.every(c=>Array.isArray(c)&&c[0]==='release'&&c[1]===door.id));
 assert.equal(w.loc.quarter,from);assert.deepEqual(w.me,{x:125,z:-75});
});
test('a second NPC cannot claim a lane while the original actor is in physical recovery',()=>{
 const w=world(true),{door,solid,node}=independentRecovery(w);
 const request={actor:'rook',lane:L.key,from,to,position:point(entry,from)};
 assert.equal(w.claim(request),null);assert.equal(w.ctl.actorGatePinned('iris',node),true);
 assert.equal(w.ctl.actorRetreatStep('iris',node.position,.08,2)?.clip,'idle');door.open=.9;solid.open=true;
 for(let i=0;i<25&&w.ctl.actorGatePinned('iris',node);i++){
  assert.equal(w.claim(request),null);
  const step=w.ctl.actorRetreatStep('iris',node.position,.08,2);assert.ok(step);assert.equal(step.clip,'walk');
  node.position={x:step.x,z:step.z,quarter:from};w.advance(80);
 }
 assert.equal(w.ctl.actorGatePinned('iris',node),false);
 const token=w.claim(request);assert.ok(token);assert.equal(w.ctl.releaseActorGateClaim(token),true);
 assert.ok(w.calls.every(c=>Array.isArray(c)&&c[0]==='release'&&c[1]===door.id));
});

require('../void-runner/ncz-gates.js');
function atScanPreflight(policy,onComplete,context,verifySettlement){
 const w=world(true,policy,onComplete,context,verifySettlement),p=point(entry,from),token=w.claim({actor:'iris',lane:L.key,from,to,position:p});
 const node=w.actors.get('iris');
 for(const n of w.actors.values())n.isEnabled=()=>true;
 w.g.actorOwnsLane=(actor,identity,lane)=>globalThis.VoidGates.mountedActorOwnsLane(new Map([...w.actors].map(([id,n])=>[id,{node:n}])),Q,from,actor,identity,lane);
 assert.ok(token);assert.equal(w.ctl.actorScanPreflight(token),false);
 assert.equal(w.request(token,p),true);
 const door=w.doors.list.find(d=>d.id===L.doors[entry].id),solid=w.loc.solids.find(s=>s.id===door.id);
 door.open=.9;solid.open=true;
 let reached=false;
 for(let i=0;i<80;i++){
  const pos=node.position,step=w.ctl.actorEntryStep(token,pos,.08,2);
  assert.ok(step);
  if(step.clip==='idle'){reached=true;break;}
  assert.equal(E.blocked(step.x,step.z,w.loc),false);
  node.position={x:step.x,z:step.z,quarter:from};w.advance(80);
 }
 assert.equal(reached,true);assert.equal(Q.atCentre(L,node.position),true);
 return {w,token,node,door};
}
test('NPC source scan preflight requires exact live lease, physical centre, exclusive occupancy and explicit eligibility',()=>{
 let allowed=false,seen;
 const {w,token,node,door}=atScanPreflight(q=>{seen=q;return allowed;});
 assert.equal(w.ctl.actorScanPreflight(token),false);
 allowed=true;assert.equal(w.ctl.actorScanPreflight({}),false);
 assert.equal(w.ctl.actorScanPreflight(token),true);
 assert.equal(seen.actor,'iris');assert.equal(seen.identity,node);assert.equal(seen.lane,L.key);assert.equal(seen.from,from);assert.equal(seen.to,to);
 assert.deepEqual(w.calls,[['release',door.id,1.5]],'preflight commands no door or scanner');
 assert.deepEqual(w.me,{x:125,z:-75});assert.equal(w.loc.quarter,from);
 allowed=false;assert.equal(w.ctl.actorScanPreflight(token),false,'mission eligibility rechecked');
});
test('NPC source scan preflight fails closed without trusted policy or exclusive occupancy sensor',()=>{
 for(const policy of [undefined,()=>1,()=>{throw Error('policy unavailable');}]){
  const {w,token}=atScanPreflight(policy);assert.equal(w.ctl.actorScanPreflight(token),false);
 }
 const {w,token}=atScanPreflight(()=>true);
 assert.equal(w.ctl.actorScanPreflight(token),true);
 w.g.actorOwnsLane=undefined;assert.equal(w.ctl.actorScanPreflight(token),false);
 w.g.actorOwnsLane=()=>{throw Error('sensor unavailable');};assert.equal(w.ctl.actorScanPreflight(token),false);
});
test('NPC source scan preflight rechecks competing lanes, player traffic and live scanner state',()=>{
 const {w,token,door}=atScanPreflight(()=>true);
 const competitor=w.actors.get('rook'),other=Q.lane('north:bay-n');
 competitor.position={x:other.mid[0],z:other.mid[1],quarter:from};
 assert.equal(w.ctl.actorScanPreflight(token),false);
 competitor.position=point(entry,from);assert.equal(w.ctl.actorScanPreflight(token),true);
 Object.assign(w.me,{x:L.mid[0],z:L.mid[1]});assert.equal(w.ctl.actorScanPreflight(token),false);
 Object.assign(w.me,{x:125,z:-75});w.g.scanners.get(L.key).on=true;assert.equal(w.ctl.actorScanPreflight(token),false);
 assert.deepEqual(w.calls,[['release',door.id,1.5]]);
});
test('NPC source scan preflight rejects identity replacement, expired lease and cancellation',()=>{
 for(const loss of ['replacement','expiry','cancel','unobserved-position']){
  const {w,token,node,door}=atScanPreflight(()=>true);
  assert.equal(w.ctl.actorScanPreflight(token),true);
  if(loss==='replacement')w.actors.set('iris',{...node});
  if(loss==='expiry')w.advance(10000);
  if(loss==='cancel')assert.equal(w.ctl.releaseActorGateClaim(token),true);
  if(loss==='unobserved-position')node.position={...node.position,x:node.position.x+.1};
  assert.equal(w.ctl.actorScanPreflight(token),false,loss);
  assert.deepEqual(w.calls,[['release',door.id,1.5]]);
 }
});

function sourceProofFixture(){
 const w=world(true,()=>true),p=point(entry,from),token=w.claim({actor:'iris',lane:L.key,from,to,position:p});
 const node=w.actors.get('iris');
 for(const n of w.actors.values())n.isEnabled=()=>true;
 w.g.actorOwnsLane=(actor,identity,lane)=>globalThis.VoidGates.mountedActorOwnsLane(new Map([...w.actors].map(([id,n])=>[id,{node:n}])),Q,from,actor,identity,lane);
 assert.ok(token);assert.equal(w.request(token,p),true);
 const door=w.doors.list.find(d=>d.id===L.doors[entry].id),solid=w.loc.solids.find(s=>s.id===door.id);
 door.open=.9;solid.open=true;
 return {w,p,token,node,door,solid};
}
test('scanner preflight denies a direct open-door jump to the centre even with a valid lease and policy',()=>{
 const {w,token,node,door}=sourceProofFixture(),mid={x:L.mid[0],z:L.mid[1],quarter:from};
 assert.equal(w.refresh(token,mid).atCentre,true,'advisory observation is still allowed');
 assert.equal(w.ctl.actorScanPreflight(token),false);
 assert.equal(w.ctl.actorEntryStep(token,node.position,.08,2).clip,'idle');
 assert.equal(w.ctl.actorScanPreflight(token),false);
 assert.deepEqual(w.calls,[['release',door.id,1.5]]);
});
for(const loss of ['altered','stale','blocked']){
 test('scanner entry proof rejects '+loss+' movement even if later steps reach centre',()=>{
  const {w,token,node,door}=sourceProofFixture();
  const proposal=w.ctl.actorEntryStep(token,node.position,.08,2);
  assert.equal(proposal.clip,'walk');
  if(loss==='stale')w.advance(251);
  if(loss==='blocked')w.block(true);
  node.position={x:proposal.x+(loss==='altered'?.01:0),z:proposal.z,quarter:from};
  assert.ok(w.refresh(token,node.position));
  w.block(false);
  for(let i=0;i<80;i++){
   const s=w.ctl.actorEntryStep(token,node.position,.08,2);assert.ok(s);
   if(s.clip==='idle')break;
   node.position={x:s.x,z:s.z,quarter:from};w.advance(80);
  }
  assert.equal(Q.atCentre(L,node.position),true);
  assert.equal(w.ctl.actorScanPreflight(token),false);
  assert.deepEqual(w.calls,[['release',door.id,1.5]]);
 });
}
test('an unapplied proposal may be retried at the original position without fabricating progress',()=>{
 const {w,token,node}=sourceProofFixture();
 const s=w.ctl.actorEntryStep(token,node.position,.08,2);assert.equal(s.clip,'walk');
 w.advance(300);
 const retry=w.ctl.actorEntryStep(token,node.position,.08,2);assert.equal(retry.clip,'walk');
 assert.equal(retry.x,s.x);assert.equal(retry.z,s.z);
 assert.equal(w.ctl.actorScanPreflight(token),false);
 for(let i=0;i<80;i++){
  const step=w.ctl.actorEntryStep(token,node.position,.08,2);assert.ok(step);
  if(step.clip==='idle')break;
  node.position={x:step.x,z:step.z,quarter:from};w.advance(80);
 }
 assert.equal(Q.atCentre(L,node.position),true);
 assert.equal(w.ctl.actorScanPreflight(token),true);
});

 // Independent source seal is only a door-owner transaction, never a scanner
 // receipt. These fixtures simulate the real actuator and raw door sensors.
function sourceSealFixture(policy=()=>true,onComplete,context,verifySettlement){
 const f=atScanPreflight(policy,onComplete,context,verifySettlement),{w,door}=f;
 w.doors.secure=on=>{w.doors.secured=on;w.calls.push(['secure',on]);};
 const close=()=>{door.open=0;w.loc.solids.find(s=>s.id===door.id).open=false;};
 return {...f,close};
}
test('NPC source seal acquires exact ownership, verifies closed doors, and ends in physical recovery without scan',()=>{
 const {w,token,node,close}=sourceSealFixture();
 assert.equal(w.ctl.beginActorSourceSeal({}),false);
 assert.equal(w.ctl.beginActorSourceSeal(token),true);
 assert.equal(w.ctl.actorSourceSealState,'SEALING');
 assert.equal(w.ctl.actorGatePinned('iris',node),true);
 assert.equal(w.ctl.actorGatePinned('iris',{}),false);
 assert.equal(w.claim({actor:'rook',lane:L.key,from,to,position:point(entry,from)}),null);
 assert.equal(w.ctl.releaseActorGateClaim({}),false);
 w.ctl.tick();assert.equal(w.ctl.actorSourceSealState,'SEALING');
 close();w.ctl.tick();assert.equal(w.ctl.actorSourceSealState,'SEALED');
 assert.equal(w.ctl.actorScanPreflight(token),false,'old advisory token is not a scan receipt');
 assert.equal(w.ctl.beginActorSourceSeal(token),false);
 assert.equal(w.ctl.releaseActorGateClaim(token),true);
 assert.equal(w.ctl.actorSourceSealState,'IDLE');assert.equal(w.doors.secured,false);
 assert.equal(w.ctl.actorGatePinned('iris',node),true,'original actor must physically retreat');
 assert.equal(w.ctl.releaseActorGateClaim(token),false);
 assert.deepEqual(w.calls.slice(1),[['secure',true],['secure',false]]);
});
for(const loss of ['mission','player','replacement','timeout','occupancy']){
 test('NPC source seal fails closed on '+loss+' without moving player or scanning',()=>{
  let allowed=true;const {w,token,node,close}=sourceSealFixture(()=>allowed);
  assert.equal(w.ctl.beginActorSourceSeal(token),true);close();w.ctl.tick();
  assert.equal(w.ctl.actorSourceSealState,'SEALED');
  if(loss==='mission')allowed=false;
  if(loss==='player')Object.assign(w.me,point(entry,from));
  if(loss==='replacement')w.actors.set('iris',{...node});
  if(loss==='timeout')w.advance(9000);
  if(loss==='occupancy')w.actors.get('rook').position={x:L.mid[0],z:L.mid[1],quarter:from};
  w.ctl.tick();
  assert.equal(w.ctl.actorSourceSealState,'IDLE');assert.equal(w.doors.secured,false);
  assert.equal(w.ctl.actorGatePinned('iris',node),true);
  assert.deepEqual(w.calls.slice(1),[['secure',true],['secure',false]]);
  assert.equal(w.loc.quarter,from);
 });
}
test('NPC source seal cannot unlock a foreign scanner and recovers once it is idle',()=>{
 const {w,token,node,close}=sourceSealFixture();
 assert.equal(w.ctl.beginActorSourceSeal(token),true);close();w.ctl.tick();
 w.g.scanners.set('foreign',{on:true});w.ctl.tick();
 assert.equal(w.ctl.actorSourceSealState,'RECOVERY');assert.equal(w.doors.secured,true);
 assert.equal(w.ctl.actorGatePinned('iris',node),true);
 assert.equal(w.ctl.releaseActorGateClaim(token),false);
 assert.deepEqual(w.calls.slice(1),[['secure',true]]);
 w.g.scanners.get('foreign').on=false;w.ctl.tick();
 assert.equal(w.ctl.actorSourceSealState,'IDLE');assert.equal(w.doors.secured,false);
 assert.deepEqual(w.calls.slice(1),[['secure',true],['secure',false]]);
});
test('NPC source seal cannot unlock a changed quarter controller or reuse its old token',()=>{
 const {w,token}=sourceSealFixture();
 assert.equal(w.ctl.beginActorSourceSeal(token),true);
 w.mount(to);w.ctl.tick();
 assert.equal(w.ctl.actorSourceSealState,'IDLE');
 assert.deepEqual(w.calls.slice(1),[['secure',true]]);
 assert.equal(w.ctl.beginActorSourceSeal(token),false);
});

function sourceScanFixture(policy=()=>true,onComplete,context,verifySettlement){
 const f=sourceSealFixture(policy,onComplete,context,verifySettlement),{w,token,close}=f;
 Object.assign(w.g,globalThis.VoidGates.scannerAuthority(w.g.scanners,()=>w.doors.secured===true&&w.doors.closed()===true));
 assert.equal(w.ctl.beginActorSourceSeal(token),true);
 return {...f,start:()=>{close();w.ctl.tick();return w.ctl.beginActorSourceScan(token);}};
}
test('explicit NPC scan requires exact lease and sealed doors, lasts full source duration, and returns to source recovery only',()=>{
 const {w,token,node,start}=sourceScanFixture();
 assert.equal(w.ctl.beginActorSourceScan(token),false);
 assert.equal(w.ctl.beginActorSourceScan({}),false);
 assert.equal(start(),true);
 assert.equal(w.ctl.actorSourceSealState,'SCANNING');
 assert.equal(w.g.scanners.get(L.key).on,true);
 assert.equal(w.g.scan(L.key,false),false);
 assert.equal(w.ctl.beginActorSourceScan(token),false);
 w.advance(T.SCAN_MS-1);w.ctl.tick();
 assert.equal(w.ctl.actorSourceSealState,'SCANNING');
 assert.equal(w.doors.secured,true);
 w.advance(1);w.ctl.tick();
 assert.equal(w.ctl.actorSourceSealState,'IDLE');
 assert.equal(w.g.scanners.get(L.key).on,false);
 assert.equal(w.doors.secured,false);
 assert.equal(w.ctl.actorGatePinned('iris',node),true);
 assert.equal(w.ctl.beginActorSourceScan(token),false);
 assert.equal(w.loc.quarter,from);assert.deepEqual(w.me,{x:125,z:-75});
 assert.deepEqual(w.calls.slice(1),[['secure',true],['secure',false]]);
});
for(const loss of ['mission','player','door','identity','occupancy','cancel','timeout']){
 test('active NPC source scan stops only its scanner before recovery on '+loss,()=>{
  let allowed=true;const {w,token,node,door,start}=sourceScanFixture(()=>allowed);
  assert.equal(start(),true);
  const secure=w.doors.secure;
  w.doors.secure=on=>{if(!on)assert.equal(w.g.scanners.get(L.key).on,false);secure(on);};
  if(loss==='mission')allowed=false;
  if(loss==='player')Object.assign(w.me,point(entry,from));
  if(loss==='door')door.open=.9;
  if(loss==='identity')w.actors.set('iris',{...node});
  if(loss==='occupancy')w.actors.get('rook').position={x:L.mid[0],z:L.mid[1],quarter:from};
  if(loss==='timeout')w.advance(9000);
  if(loss==='cancel')assert.equal(w.ctl.releaseActorGateClaim(token),true);
  else w.ctl.tick();
  assert.equal(w.ctl.actorSourceSealState,'IDLE');
  assert.equal(w.g.scanners.get(L.key).on,false);
  assert.equal(w.doors.secured,false);
  assert.equal(w.ctl.actorGatePinned('iris',node),true);
  assert.equal(w.loc.quarter,from);
  assert.deepEqual(w.calls.slice(1),[['secure',true],['secure',false]]);
 });
}
test('active NPC source scan never stops a foreign or replacement scanner and holds seal until idle',()=>{
 for(const replace of [false,true]){
  const {w,token,start}=sourceScanFixture();assert.equal(start(),true);
  const key=replace?L.key:'foreign',foreign={on:true};w.g.scanners.set(key,foreign);
  w.ctl.tick();assert.equal(w.ctl.actorSourceSealState,'RECOVERY');
  assert.equal(foreign.on,true);assert.equal(w.doors.secured,true);
  assert.equal(w.ctl.releaseActorGateClaim(token),false);
  foreign.on=false;w.ctl.tick();
  assert.equal(w.ctl.actorSourceSealState,'IDLE');assert.equal(w.doors.secured,false);
 }
});
test('NPC source scan fails closed if insufficient time remains or actuator is missing',()=>{
 for(const loss of ['time','actuator']){
  const {w,start}=sourceScanFixture();
  if(loss==='time')w.advance(9000-T.SCAN_MS);
  else w.g.beginActorScan=undefined;
  assert.equal(start(),false);assert.equal(w.ctl.actorSourceSealState,'IDLE');
  assert.equal(w.g.scanners.get(L.key).on,false);assert.equal(w.doors.secured,false);
 }
});

test('NPC scan cleanup stops the original actuator when the quarter changes without commanding doors',()=>{
 const {w,start}=sourceScanFixture();assert.equal(start(),true);
 const scanner=w.g.scanners.get(L.key);
 w.mount(to);w.ctl.tick();
 assert.equal(scanner.on,false);
 assert.equal(w.ctl.actorSourceSealState,'IDLE');
 assert.deepEqual(w.calls.slice(1),[['secure',true]]);
});
for(const replaced of [false,true]){
 test('detached NPC scan preserves replacement controller and '+(replaced?'replacement lane scanner':'original door state'),()=>{
  const {w,start}=sourceScanFixture();assert.equal(start(),true);
  const original=w.g.scanners.get(L.key),replacement={on:true},other={on:true};
  if(replaced)w.g.scanners.set(L.key,replacement);
  const next={quarter:from,scanners:new Map([[L.key,other]]),doors:{secure:()=>assert.fail('new controller doors touched')},endActorScan:()=>assert.fail('new controller scanner touched')};
  w.replaceController(next);w.ctl.tick();
  assert.equal(w.ctl.actorSourceSealState,'IDLE');
  assert.equal((replaced?replacement:original).on,replaced);
  assert.equal(other.on,true);assert.deepEqual(w.calls.slice(1),[['secure',true]]);
 });
}
test('detached NPC scan cleanup failure retains ownership until exact actuator retry',()=>{
 const {w,start}=sourceScanFixture();assert.equal(start(),true);
 const original=w.g.scanners.get(L.key),stop=w.g.endActorScan;
 w.g.endActorScan=()=>{throw Error('temporary actuator failure');};
 w.replaceController({quarter:from});w.ctl.tick();
 assert.equal(w.ctl.actorSourceSealState,'RECOVERY');assert.equal(original.on,true);
 w.g.endActorScan=stop;w.ctl.tick();
 assert.equal(w.ctl.actorSourceSealState,'IDLE');assert.equal(original.on,false);
 assert.deepEqual(w.calls.slice(1),[['secure',true]]);
});

test('source evidence is emitted once for the exact physical scan after safe cleanup, not a crossing receipt',()=>{
 const events=[];const {w,token,node,start}=sourceScanFixture(()=>true,e=>events.push(e));
 assert.equal(start(),true);w.advance(T.SCAN_MS-1);w.ctl.tick();assert.equal(events.length,0);
 w.advance(1);w.ctl.tick();assert.equal(events.length,1);
 const e=events[0];assert.equal(Object.isFrozen(e),true);assert.equal(e.actor,'iris');
 assert.equal(e.sourceIdentity,node);assert.equal(e.sourceController,w.g);assert.equal(e.sourceLease,token);
 assert.equal(e.lane,L.key);assert.equal(e.from,from);assert.equal(e.to,to);
 assert.equal(e.completedAt-e.scanStartedAt,T.SCAN_MS);
 assert.equal(w.ctl.actorSourceSealState,'IDLE');assert.equal(w.doors.secured,false);
 assert.equal(w.g.scanners.get(L.key).on,false);assert.equal(w.ctl.actorGatePinned('iris',node),true);
 w.ctl.tick();assert.equal(events.length,1);assert.equal(w.loc.quarter,from);
 assert.deepEqual(w.me,{x:125,z:-75});
});
for(const loss of ['mission','player','identity','controller','cancel','cleanup']){
 test('source evidence is suppressed on '+loss+' even at completion time',()=>{
  let allowed=true;const events=[];const {w,token,node,start}=sourceScanFixture(()=>allowed,e=>events.push(e));
  assert.equal(start(),true);w.advance(T.SCAN_MS);
  const stop=w.g.endActorScan;
  if(loss==='mission')allowed=false;
  if(loss==='player')Object.assign(w.me,point(entry,from));
  if(loss==='identity')w.actors.set('iris',{...node});
  if(loss==='controller')w.replaceController({quarter:from});
  if(loss==='cleanup')w.g.endActorScan=()=>{throw Error('cleanup blocked');};
  if(loss==='cancel')assert.equal(w.ctl.releaseActorGateClaim(token),true);
  else w.ctl.tick();
  assert.equal(events.length,0);
  if(loss==='cleanup'){assert.equal(w.ctl.actorSourceSealState,'RECOVERY');w.g.endActorScan=stop;w.ctl.tick();}
  w.ctl.tick();assert.equal(events.length,0);assert.equal(w.ctl.actorSourceSealState,'IDLE');
 });
}
test('source evidence observer failure cannot prevent recovery or repeat the notification',()=>{
 let calls=0;const {w,node,start}=sourceScanFixture(()=>true,()=>{calls++;throw Error('observer failed');});
 assert.equal(start(),true);w.advance(T.SCAN_MS);w.ctl.tick();w.ctl.tick();
 assert.equal(calls,1);assert.equal(w.ctl.actorSourceSealState,'IDLE');assert.equal(w.doors.secured,false);
 assert.equal(w.g.scanners.get(L.key).on,false);assert.equal(w.ctl.actorGatePinned('iris',node),true);
});

function handoffScopeFixture(){
 let current={account:'pilot-a',session:{},generation:3,leg:1,link:'gate:north:foot-w'},fail=false;
 const calls=[],events=[];
 const context=q=>{calls.push(q);if(fail)throw Error('context unavailable');return current;};
 const f=sourceScanFixture(()=>true,e=>events.push(e),context);
 return {...f,calls,events,get current(){return current;},change:p=>{current={...current,...p};},clear:()=>{current=null;},fail:()=>{fail=true;}};
}
test('scoped source completion snapshots exact driver context at lease acquisition',()=>{
 const f=handoffScopeFixture(),original={...f.current};
 assert.equal(f.start(),true);f.w.advance(T.SCAN_MS);f.w.ctl.tick();
 assert.equal(f.events.length,1);const evidence=f.events[0],scope=evidence.sourceScope;
 assert.ok(Object.isFrozen(scope));assert.deepEqual(scope,original);assert.equal(scope.session,original.session);
 for(const q of f.calls){assert.ok(Object.isFrozen(q));assert.equal(q.actor,'iris');assert.equal(q.identity,f.node);assert.equal(q.sourceController,f.w.g);assert.equal(q.sourceLease,f.token);assert.equal(q.lane,L.key);assert.equal(q.from,from);assert.equal(q.to,to);}
 f.change({generation:4});assert.equal(scope.generation,3);
 assert.equal(f.w.loc.quarter,from);assert.equal(f.w.ctl.actorGatePinned('iris',f.node),true);
});
for(const field of ['account','session','generation','leg','link','missing','throw']){
 test('scoped scan revokes on changed '+field+' before completion',()=>{
  const f=handoffScopeFixture();assert.equal(f.start(),true);f.w.advance(T.SCAN_MS);
  if(field==='missing')f.clear();
  else if(field==='throw')f.fail();
  else f.change({[field]:field==='session'?{}:typeof f.current[field]==='number'?f.current[field]+1:'different'});
  f.w.ctl.tick();assert.equal(f.events.length,0);assert.equal(f.w.ctl.actorSourceSealState,'IDLE');
  assert.equal(f.w.g.scanners.get(L.key).on,false);assert.equal(f.w.doors.secured,false);
  assert.equal(f.w.ctl.actorGatePinned('iris',f.node),true);assert.equal(f.w.loc.quarter,from);
 });
}
test('generation change after entry but before source seal revokes original lease',()=>{
 let generation=1;const session={};
 const {w,token,node}=atScanPreflight(()=>true,undefined,()=>({account:'pilot-a',session,generation,leg:0,link:'north'}));
 generation++;assert.equal(w.ctl.actorScanPreflight(token),false);assert.equal(w.ctl.beginActorSourceSeal(token),false);
 w.ctl.tick();assert.equal(w.ctl.actorGatePinned('iris',node),true);assert.equal(w.ctl.actorSourceSealState,'IDLE');
});
test('invalid or unavailable configured context cannot acquire a source lease',()=>{
 for(const context of [()=>null,()=>({account:'pilot-a',session:{},generation:0,leg:0,link:'north'}),()=>({account:'',session:{},generation:1,leg:0,link:'north'}),()=>{throw Error('unavailable');},null]){
  const w=world(true,()=>true,undefined,context);
  assert.equal(w.claim({actor:'iris',lane:L.key,from,to,position:point(entry,from)}),null);
  assert.equal(w.ctl.actorSourceSealState,'IDLE');
 }
});
test('scope is revalidated after cleanup before evidence can be emitted',()=>{
 const f=handoffScopeFixture();assert.equal(f.start(),true);
 const secure=f.w.doors.secure;f.w.doors.secure=on=>{secure(on);if(!on)f.change({generation:4});};
 f.w.advance(T.SCAN_MS);f.w.ctl.tick();
 assert.equal(f.events.length,0);assert.equal(f.w.ctl.actorSourceSealState,'IDLE');assert.equal(f.w.doors.secured,false);
});

function completedScopedEvidence(policy=()=>true,notify,verifySettlement){
 let context={account:'pilot-a',session:{},generation:3,leg:1,link:'gate:north:foot-w'};
 const events=[];
 const f=sourceScanFixture(policy,e=>{events.push(e);notify?.(e);},()=>context,verifySettlement);
 assert.equal(f.start(),true);
 f.w.advance(T.SCAN_MS);f.w.ctl.tick();
 assert.equal(events.length,1);
 return {...f,events,get current(){return context;},change:p=>{context={...context,...p};}};
}
test('scoped source evidence requires its exact lease and cannot be cancelled by a foreign lease',()=>{
 const f=completedScopedEvidence(),ctl=f.w.ctl;
 assert.equal(ctl.peekActorSourceEvidence(f.token),f.events[0]);
 assert.equal(ctl.peekActorSourceEvidence({}),null);
 assert.equal(ctl.releaseActorGateClaim({}),false);
 assert.equal(ctl.peekActorSourceEvidence(f.token),f.events[0]);
 assert.equal(ctl.releaseActorGateClaim(f.token),true);
 assert.equal(ctl.peekActorSourceEvidence(f.token),null);
 assert.equal(ctl.releaseActorGateClaim(f.token),false);
 assert.equal(ctl.actorGatePinned('iris',f.node),true);
 assert.equal(f.w.loc.quarter,from);
});
for(const loss of ['expiry','rollback','account','session','generation','leg','link','identity','controller','retreat','player','mission','foreign scanner']){
 test('scoped source evidence is irrevocably invalidated by '+loss,()=>{
  let allowed=true;
  const f=completedScopedEvidence(()=>allowed),ctl=f.w.ctl,w=f.w;
  assert.equal(ctl.peekActorSourceEvidence(f.token),f.events[0]);
  if(loss==='expiry'){w.advance(999);assert.equal(ctl.peekActorSourceEvidence(f.token),f.events[0]);w.advance(1);}
  if(loss==='rollback')w.advance(-1);
  if(loss==='account')f.change({account:'pilot-b'});
  if(loss==='session')f.change({session:{}});
  if(loss==='generation')f.change({generation:4});
  if(loss==='leg')f.change({leg:2});
  if(loss==='link')f.change({link:'other'});
  if(loss==='identity')w.actors.set('iris',{...f.node});
  if(loss==='controller')w.replaceController({quarter:from});
  if(loss==='retreat')f.node.position=point(entry,from);
  if(loss==='player')Object.assign(w.me,point(entry,from));
  if(loss==='mission')allowed=false;
  if(loss==='foreign scanner')w.g.scanners.set('foreign',{on:true});
  assert.equal(ctl.peekActorSourceEvidence(f.token),null);
  allowed=true;w.actors.set('iris',f.node);w.replaceController(w.g);
  Object.assign(w.me,{x:125,z:-75});w.g.scanners.delete('foreign');
  assert.equal(ctl.peekActorSourceEvidence(f.token),null);
  assert.equal(w.loc.quarter,from);
 });
}
test('scope-less scans and failing completion consumers cannot retain source evidence',()=>{
 const a=sourceScanFixture(()=>true,()=>{});assert.equal(a.start(),true);
 a.w.advance(T.SCAN_MS);a.w.ctl.tick();
 assert.equal(a.w.ctl.peekActorSourceEvidence(a.token),null);
 const b=completedScopedEvidence(()=>true,()=>{throw Error('driver failed');});
 assert.equal(b.w.ctl.peekActorSourceEvidence(b.token),null);
 assert.equal(b.w.ctl.actorGatePinned('iris',b.node),true);
});


/* The mounted renderer must actually apply the gate controller's recovery
   proposal to the same node. Exercise that adapter rather than moving the
   fixture by hand; no browser, player exchange or destination is simulated. */
function mountedRecoveryStep(w,node){
 const source=require('node:fs').readFileSync(require.resolve('../void-runner/npc-made.js'),'utf8');
 const a=source.indexOf('  function gatePinned(p){'),b=source.indexOf('   const R=p.going?',a);
 assert.ok(a>=0&&b>a);
 node.isEnabled=()=>true;node.isDisposed=()=>false;node.rotation={y:0};
 const position=node.position;
 position.set=(x,y,z)=>{position.x=x;position.y=y;position.z=z;};
 position.y=.18;
 const session={},user={},item={position:[position.x,1.6,position.z]},items=new Map([['iris',item]]),clips=[];
 const p={id:'iris',node,c:{},s:{x:position.x,z:position.z,yaw:0,lift:1,zo:1,step:{},sub:'chat',planKey:'stale',itineraryRoute:{},itineraryDone:true},y:.18,clip:'talk',anim:{setActive:()=>{},play:c=>clips.push(c)}};
 const deps={root:{VoidGateTransit:w.ctl},disposed:false,where:{scene:'street'},mountedSession:session,mountedUser:user,sessionNow:()=>session,userNow:()=>user,cfg:{speed:2},yAt:()=>.18,items};
 // The cut point deliberately throws if routine/escort handling runs while
 // the gate owns the node, making priority violations visible.
 const step=new Function(...Object.keys(deps),source.slice(a,b)+'throw Error("ordinary routine ran while checkpoint pinned");}\nreturn step;')(...Object.values(deps));
 return {p,item,clips,tick:()=>step(p,.08,null)};
}
test('mounted renderer applies real cancelled checkpoint recovery without routine projection or crossing',()=>{
 const w=world(true),{door,solid,inside,node}=independentRecovery(w),m=mountedRecoveryStep(w,node);
 m.tick();assert.equal(node.position.x,inside.x);assert.equal(node.position.z,inside.z);assert.equal(m.p.clip,'idle');
 assert.deepEqual(w.calls,[['release',door.id,1.5]]);
 door.open=.9;m.tick();assert.equal(node.position.x,inside.x);assert.equal(node.position.z,inside.z);
 solid.open=true;
 let moved=0;
 for(let i=0;i<40&&w.ctl.actorGatePinned('iris',node);i++){
  const x=node.position.x,z=node.position.z;m.tick();const distance=Math.hypot(node.position.x-x,node.position.z-z);
  assert.ok(distance<=.120001);if(distance>0)moved++;
  assert.equal(E.blocked(node.position.x,node.position.z,w.loc),false);
  assert.equal(m.p.s.x,node.position.x);assert.equal(m.p.s.z,node.position.z);
  assert.equal(m.item.position[0],node.position.x);assert.equal(m.item.position[2],node.position.z);
  assert.equal(m.p.s.lift,0);assert.equal(m.p.s.itineraryDone,false);assert.equal(m.p.s.itineraryRoute,undefined);
  w.advance(80);
 }
 assert.ok(moved>0);assert.equal(w.ctl.actorGatePinned('iris',node),false);
 assert.equal(w.observe(node.position).atSource,true);assert.equal(w.loc.quarter,from);
 assert.deepEqual(w.me,{x:125,z:-75});assert.ok(w.calls.every(c=>Array.isArray(c)&&c[0]==='release'&&c[1]===door.id));
});
test('mounted renderer yields recovery movement to player traffic and competing scanners',()=>{
 const w=world(true),{door,solid,inside,node}=independentRecovery(w),m=mountedRecoveryStep(w,node);
 door.open=.9;solid.open=true;Object.assign(w.me,{x:L.mid[0],z:L.mid[1]});
 m.tick();assert.equal(node.position.x,inside.x);assert.equal(node.position.z,inside.z);assert.equal(m.p.clip,'idle');
 Object.assign(w.me,{x:125,z:-75});w.g.scanners.get(L.key).on=true;
 m.tick();assert.equal(node.position.x,inside.x);assert.equal(node.position.z,inside.z);assert.equal(m.p.clip,'idle');
 w.g.scanners.get(L.key).on=false;m.tick();
 assert.ok(Math.hypot(node.position.x-inside.x,node.position.z-inside.z)>0);
 assert.equal(w.ctl.actorGatePinned('iris',node),true);assert.equal(w.loc.quarter,from);
});

test('checkpoint cancellation before lease acquisition is a harmless no-op',()=>{
 const w=world();
 for(const token of [undefined,null,false,0,'',{}]){
  assert.equal(w.ctl.releaseActorGateClaim(token),false);
 }
 assert.equal(w.ctl.releaseActorGateClaim(),false);
 assert.equal(w.ctl.actorSourceSealState,'IDLE');
 assert.deepEqual(w.calls,[]);
});
test('invalid cancellation cannot release another mounted actor lease',()=>{
 const w=world(),position=point(entry,from),req={actor:'iris',lane:L.key,from,to,position};
 const token=w.claim(req);assert.ok(token);
 for(const invalid of [undefined,null,false,0,'',{}]){
  assert.equal(w.ctl.releaseActorGateClaim(invalid),false);
  assert.equal(w.ctl.actorGatePinned('iris',w.actors.get('iris')),true);
  assert.equal(w.claim({...req,actor:'rook'}),null);
 }
 assert.equal(w.ctl.releaseActorGateClaim(token),true);
 assert.equal(w.ctl.releaseActorGateClaim(),false);
 assert.equal(w.ctl.actorGatePinned('iris',w.actors.get('iris')),false);
 assert.deepEqual(w.calls,[]);
});

for(const quarter of [from,to]){
 test('actor door observation rejects ambiguous local sensors in '+quarter,()=>{
  const w=world(),end=quarter===from?entry:exit,key=quarter===from?'entryOpen':'exitOpen';w.mount(quarter);
  const id=L.doors[end].id,p=point(end,quarter),door=w.doors.list.find(x=>x.id===id),solid=w.loc.solids.find(x=>x.id===id);
  door.open=.9;solid.open=true;assert.equal(w.observe(p)[key],true);
  w.loc.solids.push({...solid,open:false});assert.equal(w.observe(p)[key],false);w.loc.solids.pop();
  w.doors.list.push({...door,open:0});assert.equal(w.observe(p)[key],false);w.doors.list.pop();
  assert.equal(w.observe(p)[key],true);
 });
}
test('independent actor retreat waits when a local doorway has duplicate sensors or solids',()=>{
 const w=world(),{door,solid,inside,node}=independentRecovery(w);
 door.open=.9;solid.open=true;
 w.doors.list.push({...door,open:0});
 assert.equal(w.ctl.actorRetreatStep('iris',inside,.08,2)?.clip,'idle');w.doors.list.pop();
 w.loc.solids.push({...solid,open:false});
 assert.equal(w.ctl.actorRetreatStep('iris',inside,.08,2)?.clip,'idle');w.loc.solids.pop();
 assert.equal(w.ctl.actorRetreatStep('iris',inside,.08,2)?.clip,'walk');
 assert.equal(w.ctl.actorGatePinned('iris',node),true);
});

test('a mounted destination with an open exit does not convert source evidence into crossing clearance',()=>{
 const f=completedScopedEvidence(),w=f.w,ctl=w.ctl;
 assert.equal(ctl.peekActorSourceEvidence(f.token),f.events[0]);
 // Changing the mounted quarter invalidates the source evidence. An open
 // destination door and an apparent arrival are not independent handoff authority.
 w.mount(to);
 const p=point(exit,to),door=w.doors.list.find(d=>d.id===L.doors[exit].id),solid=w.loc.solids.find(s=>s.id===door.id);
 door.open=.9;solid.open=true;
 assert.equal(w.observe(p).atDestination,true);
 assert.equal(w.observe(p).exitOpen,true);
 assert.equal(ctl.peekActorSourceEvidence(f.token),null);
 w.mount(from);
 assert.equal(ctl.peekActorSourceEvidence(f.token),null,'remount cannot revive a stale source proof');
 assert.equal(f.events.length,1);
 assert.deepEqual(w.me,{x:125,z:-75});
 assert.ok(!w.calls.includes('exchange')&&!w.calls.includes('save'));
});

test('source proof requires affirmative scanner cleanup, even when the scanner is idle',()=>{
 const f=handoffScopeFixture(),w=f.w;assert.equal(f.start(),true);
 const stop=w.g.endActorScan;
 w.g.endActorScan=(...args)=>{stop(...args);return false;};
 w.advance(T.SCAN_MS);w.ctl.tick();
 assert.equal(f.events.length,0);assert.equal(w.ctl.peekActorSourceEvidence(f.token),null);
 assert.equal(w.ctl.actorSourceSealState,'IDLE');assert.equal(w.doors.secured,false);
 assert.equal(w.ctl.actorGatePinned('iris',f.node),true);
});
test('source proof rejects scanner replacement during cleanup',()=>{
 const f=handoffScopeFixture(),w=f.w;assert.equal(f.start(),true);
 const stop=w.g.endActorScan;
 w.g.endActorScan=(...args)=>{w.g.scanners.set(L.key,{on:false});return stop(...args);};
 w.advance(T.SCAN_MS);w.ctl.tick();
 assert.equal(f.events.length,0);assert.equal(w.ctl.peekActorSourceEvidence(f.token),null);
 assert.equal(w.ctl.actorSourceSealState,'IDLE');assert.equal(w.doors.secured,false);
 assert.equal(w.ctl.actorGatePinned('iris',f.node),true);
});
test('source proof rejects scanner replacement during door unseal',()=>{
 const f=handoffScopeFixture(),w=f.w;assert.equal(f.start(),true);
 const secure=w.doors.secure;
 w.doors.secure=on=>{secure(on);if(!on)w.g.scanners.set(L.key,{on:false});};
 w.advance(T.SCAN_MS);w.ctl.tick();
 assert.equal(f.events.length,0);assert.equal(w.ctl.peekActorSourceEvidence(f.token),null);
 assert.equal(w.ctl.actorSourceSealState,'IDLE');assert.equal(w.doors.secured,false);
 assert.equal(w.ctl.actorGatePinned('iris',f.node),true);
});
test('source proof invalidates on idle scanner replacement after successful completion',()=>{
 const f=completedScopedEvidence(),w=f.w,original=w.g.scanners.get(L.key);
 assert.equal(w.ctl.peekActorSourceEvidence(f.token),f.events[0]);
 w.g.scanners.set(L.key,{on:false});
 assert.equal(w.ctl.peekActorSourceEvidence(f.token),null);
 w.g.scanners.set(L.key,original);
 assert.equal(w.ctl.peekActorSourceEvidence(f.token),null);
 assert.equal(w.ctl.actorGatePinned('iris',f.node),true);
});

test('one-use source handoff takes only exact evidence and lease, retaining physical recovery',()=>{
 const f=completedScopedEvidence(),w=f.w,ctl=w.ctl,e=f.events[0];
 assert.equal(ctl.takeActorSourceEvidence({},e),null);
 assert.equal(ctl.takeActorSourceEvidence(f.token,{...e}),null);
 assert.equal(ctl.peekActorSourceEvidence(f.token),e);
 assert.equal(ctl.takeActorSourceEvidence(f.token,e),e);
 assert.equal(ctl.takeActorSourceEvidence(f.token,e),null);
 assert.equal(ctl.peekActorSourceEvidence(f.token),null);
 assert.equal(ctl.releaseActorGateClaim(f.token),false);
 assert.equal(ctl.actorGatePinned('iris',f.node),true);
 assert.equal(w.loc.quarter,from);
 assert.ok(!w.calls.includes('exchange')&&!w.calls.includes('save'));
});
for(const invalidation of ['expiry','mission','scope','scene']){
 test('one-use source handoff rejects stale '+invalidation+' before taking evidence',()=>{
  let allowed=true;const f=completedScopedEvidence(()=>allowed),w=f.w,ctl=w.ctl,e=f.events[0];
  if(invalidation==='expiry')w.advance(1000);
  if(invalidation==='mission')allowed=false;
  if(invalidation==='scope')f.change({generation:4});
  if(invalidation==='scene')w.mount(to);
  assert.equal(ctl.takeActorSourceEvidence(f.token,e),null);
  allowed=true;f.change({generation:3});w.mount(from);
  assert.equal(ctl.takeActorSourceEvidence(f.token,e),null);
  assert.ok(!w.calls.includes('exchange')&&!w.calls.includes('save'));
 });
}
test('one-use source handoff may take the exact proof synchronously during completion',()=>{
 const session={};let f,seen;
 f=sourceScanFixture(()=>true,e=>{seen=f.w.ctl.takeActorSourceEvidence(f.token,e);},()=>({account:'pilot-a',session,generation:1,leg:0,link:'north'}));
 assert.equal(f.start(),true);f.w.advance(T.SCAN_MS);f.w.ctl.tick();
 assert.ok(seen);assert.equal(seen.sourceLease,f.token);
 assert.equal(f.w.ctl.peekActorSourceEvidence(f.token),null);
 assert.equal(f.w.ctl.actorGatePinned('iris',f.node),true);
 assert.ok(!f.w.calls.includes('exchange')&&!f.w.calls.includes('save'));
});


// Exercise both actual controller modules together. The destination scene and
// door actuators are fixtures, but source evidence is emitted and consumed by
// the real source controller, not fabricated by the destination fixture.
function connectedDestination(f,sourceCurrent=()=>true,{reserve=false,isOwnerCurrent}={}){
 const {w,token,node}=f,e=f.events[0],scene={},sourceScene={};
 const scope={...e.sourceScope,actor:e.actor,lane:e.lane,from:e.from,to:e.to,sourceIdentity:node,sourceController:w.g,sourceLease:token,sourceScene};
 let opts,disposals=0,releases=0,takes=0,reserved=false;
 const doors={secured:true,list:['lo','hi'].map(end=>({id:L.doors[end].id,can:Q.openable(L,end,to),open:0})),
  closed(){return this.list.every(d=>d.open===0);},secure(on){this.secured=on;},
  release(id){const sensor=this.list.find(d=>d.id===id&&d.can);if(!sensor)return false;releases++;sensor.open=1;opts.doorContext.solids().find(s=>s.id===id).open=true;return true;}};
 const factory=require('../void-runner/ncz-npc-destination.js').createDestinationMount({
  Q,isOwnerCurrent,isCurrent:s=>s.session===scope.session&&s.generation===scope.generation&&sourceCurrent(s)&&(!reserved||w.ctl.actorSourceReservationCurrent(token,e)),
  consumeSourceEvidence:(s,p)=>{
   takes++;
   if(!reserve)return w.ctl.takeActorSourceEvidence(s.sourceLease,p);
   const result=w.ctl.reserveActorSourceEvidence(s.sourceLease,p);
   reserved=result===e;return result;
  },
  makeScene:()=>({scene,parent:{getScene:()=>scene},dispose(){disposals++;}}),
  buildGate:o=>{opts=o;return {quarter:o.quarter,doors,tick(){},dispose(){},
   actorOwnsLane:(id,identity,lane)=>globalThis.VoidGates.mountedActorOwnsLane(o.actorPeople(),Q,to,id,identity,lane),
   actorPosition(id){const n=o.actorPeople().get(id)?.node;return n?{...n.position,quarter:to,identity:n}:null;}};},
  blocked:(x,z,loc)=>E.blocked(x,z,{...loc,bounds:[1000,1000]})});
 const mount=factory.open(scope),actor={position:{x:L.mid[0],z:L.mid[1]},getScene:()=>scene,isEnabled:()=>true,isDisposed:()=>false};
 assert.ok(mount);assert.ok(mount.attach(actor));
 return {mount,actor,scope,doors,releases:()=>releases,takes:()=>takes,disposals:()=>disposals};
}
test('actual source controller proof authorizes independent destination once without player exchange',()=>{
 const f=completedScopedEvidence(),d=connectedDestination(f),e=f.events[0];
 assert.equal(d.mount.stepExit(.08,2),null);
 assert.equal(d.mount.authorizeExit(e),true);
 assert.equal(d.takes(),1);assert.equal(d.releases(),1);
 assert.equal(f.w.ctl.peekActorSourceEvidence(f.token),null);
 assert.equal(d.mount.authorizeExit(e),false);
 let steps=0;
 while(!d.mount.observeArrival()&&steps++<150)assert.ok(d.mount.stepExit(.08,2));
 assert.ok(steps>0&&steps<150);assert.equal(d.mount.observeArrival()?.identity,d.actor);
 assert.equal(f.w.ctl.actorGatePinned('iris',f.node),true,'source recovery is not a committed transfer');
 assert.equal(f.w.loc.quarter,from);assert.deepEqual(f.w.me,{x:125,z:-75});
 assert.ok(!f.w.calls.includes('exchange')&&!f.w.calls.includes('save'));
 assert.equal(d.mount.close(),true);
});
for(const invalid of ['copy','expired','mission','source replacement']){
 test('actual source consumer refuses destination admission for '+invalid,()=>{
  let allowed=true;const f=completedScopedEvidence(()=>allowed),d=connectedDestination(f),e=f.events[0];
  if(invalid==='expired')f.w.advance(1000);
  if(invalid==='mission')allowed=false;
  if(invalid==='source replacement')f.w.actors.set('iris',{...f.node});
  assert.equal(d.mount.authorizeExit(invalid==='copy'?{...e}:e),false);
  assert.equal(d.takes(),1);assert.equal(d.releases(),0);assert.equal(d.disposals(),1);
  assert.equal(d.mount.observeArrival(),null);assert.equal(f.w.loc.quarter,from);
  assert.ok(!f.w.calls.includes('exchange')&&!f.w.calls.includes('save'));
  if(invalid==='copy')assert.equal(f.w.ctl.peekActorSourceEvidence(f.token),e,'forgery cannot consume real proof');
 });
}


// Ownership is NOT transferred by consuming a local destination receipt.
// Exercise the existing source/destination controllers with an explicit
// test-owned liveness predicate. The eventual itinerary driver must enforce
// these same source checks and atomically replace the authoritative owner.
function receiptHandoffFixture(){
 let eligible=true;
 const f=completedScopedEvidence(()=>eligible),w=f.w;
 const initial={...f.node.position};
 const d=connectedDestination(f,s=>{
  const p=w.g.actorPosition('iris'),o=p&&w.observe(p);
  return eligible&&['account','session','generation','leg','link'].every(k=>f.current[k]===s[k])&&
   w.loc.quarter===s.from&&p?.identity===s.sourceIdentity&&
   Math.hypot(p.x-initial.x,p.z-initial.z)<=.00001&&o?.atCentre===true&&o.playerBusy===false&&
   w.ctl.actorGatePinned('iris',f.node);
 });
 assert.equal(d.mount.authorizeExit(f.events[0]),true);
 for(let i=0;i<150&&!d.mount.observeArrival();i++)assert.ok(d.mount.stepExit(.08,2));
 assert.equal(d.mount.observeArrival()?.identity,d.actor);
 const receipt=d.mount.issueArrivalReceipt();assert.ok(receipt);
 return {f,w,d,receipt,deny:()=>eligible=false,restore:()=>eligible=true};
}
test('handoff boundary: actual receipt is one-use but leaves source recovery owned by source controller',()=>{
 const {f,w,d,receipt}=receiptHandoffFixture();
 assert.equal(d.mount.consumeArrivalReceipt({...receipt}),null);
 const arrived=d.mount.consumeArrivalReceipt(receipt);
 assert.equal(arrived.identity,d.actor);assert.equal(arrived.quarter,to);
 assert.equal(d.mount.consumeArrivalReceipt(receipt),null);
 assert.equal(w.actors.get('iris'),f.node);
 assert.equal(w.ctl.actorGatePinned('iris',f.node),true);
 assert.equal(w.loc.quarter,from);assert.deepEqual(w.me,{x:125,z:-75});
 assert.ok(!w.calls.includes('exchange')&&!w.calls.includes('save'));
 assert.equal(d.mount.close(),true);assert.equal(d.disposals(),1);
 assert.equal(w.ctl.actorGatePinned('iris',f.node),true);
});
for(const loss of ['mission','generation','session','source replacement','player priority','physical source retreat']){
 test('handoff boundary: pending destination receipt aborts after '+loss,()=>{
  const {f,w,d,receipt,deny,restore}=receiptHandoffFixture(),prior=f.current,position={...f.node.position};
  if(loss==='mission')deny();
  if(loss==='generation')f.change({generation:prior.generation+1});
  if(loss==='session')f.change({session:{}});
  if(loss==='source replacement')w.actors.set('iris',{...f.node});
  if(loss==='player priority')Object.assign(w.me,point(entry,from));
  if(loss==='physical source retreat'){
   const door=w.doors.list.find(s=>s.id===L.doors[entry].id),solid=w.loc.solids.find(s=>s.id===door.id);
   door.open=.9;solid.open=true;
   const step=w.ctl.actorRetreatStep('iris',f.node.position,.08,2);
   assert.equal(step?.clip,'walk');
   f.node.position={x:step.x,z:step.z,quarter:from};
   assert.ok(Math.hypot(step.x-position.x,step.z-position.z)>0);
  }
  assert.equal(d.mount.consumeArrivalReceipt(receipt),null);
  assert.equal(d.disposals(),1);
  restore();f.change(prior);w.actors.set('iris',f.node);
  f.node.position=position;Object.assign(w.me,{x:125,z:-75});
  assert.equal(d.mount.consumeArrivalReceipt(receipt),null);
  assert.equal(d.mount.observeArrival(),null);
  assert.equal(w.loc.quarter,from);
  assert.equal(w.ctl.actorGatePinned('iris',f.node),true);
  assert.ok(!w.calls.includes('exchange')&&!w.calls.includes('save'));
 });
}

test('source reservation: exact one-use proof pauses only the original physical retreat',()=>{
 const f=completedScopedEvidence(),w=f.w,c=w.ctl,e=f.events[0];
 assert.equal(c.reserveActorSourceEvidence({},e),null);
 assert.equal(c.reserveActorSourceEvidence(f.token,{...e}),null);
 assert.equal(c.reserveActorSourceEvidence(f.token,e),e);
 assert.equal(c.takeActorSourceEvidence(f.token,e),null);
 assert.equal(c.reserveActorSourceEvidence(f.token,e),null);
 assert.equal(c.actorSourceReservationCurrent(f.token,e),true);
 assert.equal(c.actorSourceReservationCurrent({},e),false);
 const door=w.doors.list.find(s=>s.id===L.doors[entry].id),solid=w.loc.solids.find(s=>s.id===door.id);
 door.open=.9;solid.open=true;
 assert.equal(c.actorRetreatStep('iris',f.node.position,.08,2)?.clip,'idle');
 assert.equal(c.actorGatePinned('iris',f.node),true);
 assert.equal(c.releaseActorGateClaim({}),false);
 assert.equal(c.releaseActorGateClaim(f.token),true);
 assert.equal(c.actorSourceReservationCurrent(f.token,e),false);
 assert.equal(c.actorRetreatStep('iris',f.node.position,.08,2)?.clip,'walk');
 assert.equal(c.actorGatePinned('iris',f.node),true);
 assert.ok(!w.calls.includes('exchange')&&!w.calls.includes('save'));
});
for(const loss of ['timeout','mission','generation','player priority','actor replacement','controller replacement']){
 test('source reservation: releases hold permanently on '+loss,()=>{
  let allowed=true;const f=completedScopedEvidence(()=>allowed),w=f.w,c=w.ctl,e=f.events[0];
  assert.equal(c.reserveActorSourceEvidence(f.token,e),e);
  if(loss==='timeout')w.advance(15000);
  if(loss==='mission')allowed=false;
  if(loss==='generation')f.change({generation:4});
  if(loss==='player priority')Object.assign(w.me,point(entry,from));
  if(loss==='actor replacement')w.actors.set('iris',{...f.node});
  if(loss==='controller replacement')w.replaceController({...w.g});
  assert.equal(c.actorSourceReservationCurrent(f.token,e),false);
  allowed=true;f.change({generation:3});Object.assign(w.me,{x:125,z:-75});w.actors.set('iris',f.node);w.replaceController(w.g);
  assert.equal(c.actorSourceReservationCurrent(f.token,e),false);
  assert.equal(c.reserveActorSourceEvidence(f.token,e),null);
  assert.ok(!w.calls.includes('exchange')&&!w.calls.includes('save'));
 });
}
test('source reservation: policy cannot reenter validation or independent physical retreat',()=>{
 let hook=null;const f=completedScopedEvidence(()=>{hook?.();return true;}),w=f.w,c=w.ctl,e=f.events[0];
 assert.equal(c.reserveActorSourceEvidence(f.token,e),e);
 const door=w.doors.list.find(s=>s.id===L.doors[entry].id),solid=w.loc.solids.find(s=>s.id===door.id);
 door.open=.9;solid.open=true;
 hook=()=>{assert.equal(c.actorSourceReservationCurrent(f.token,e),false);assert.equal(c.actorRetreatStep('iris',f.node.position,.08,2)?.clip,'idle');};
 assert.equal(c.actorSourceReservationCurrent(f.token,e),true);
 hook=()=>f.change({generation:4});
 assert.equal(c.actorSourceReservationCurrent(f.token,e),false);
 hook=null;f.change({generation:3});assert.equal(c.actorSourceReservationCurrent(f.token,e),false);
});


// Integration contract: use actual source reservation as destination liveness
// authority after admission. Test-owned wiring, NOT authoritative transfer.
function reservedDestinationFixture(isOwnerCurrent,verifySettlement){
 let eligible=true;
 const f=completedScopedEvidence(()=>eligible,undefined,verifySettlement),w=f.w,c=w.ctl,e=f.events[0];
 const d=connectedDestination(f,()=>true,{reserve:true,isOwnerCurrent});
 assert.equal(d.mount.authorizeExit(e),true);
 assert.equal(c.actorSourceReservationCurrent(f.token,e),true);
 const door=w.doors.list.find(s=>s.id===L.doors[entry].id),solid=w.loc.solids.find(s=>s.id===door.id);
 door.open=.9;solid.open=true;
 const arrive=()=>{
  for(let i=0;i<150&&!d.mount.observeArrival();i++){
   w.advance(80);assert.ok(d.mount.stepExit(.08,2));
  }
  assert.equal(d.mount.observeArrival()?.identity,d.actor);
  const receipt=d.mount.issueArrivalReceipt();assert.ok(receipt);return receipt;
 };
 return {f,w,c,e,d,arrive,deny:()=>{eligible=false;}};
}
test('reserved destination integration: real source remains pinned throughout timed movement and receipt',()=>{
 const {f,w,c,e,d,arrive}=reservedDestinationFixture();
 assert.equal(c.actorRetreatStep('iris',f.node.position,.08,2)?.clip,'idle');
 const receipt=arrive();
 assert.equal(c.actorSourceReservationCurrent(f.token,e),true);
 assert.equal(c.actorRetreatStep('iris',f.node.position,.08,2)?.clip,'idle');
 assert.equal(d.mount.consumeArrivalReceipt(receipt)?.identity,d.actor);
 assert.equal(d.mount.consumeArrivalReceipt(receipt),null);
 assert.equal(w.actors.get('iris'),f.node,'local receipt alone never transfers ownership');
 assert.equal(c.actorGatePinned('iris',f.node),true);
 assert.equal(d.mount.close(),true);
 assert.equal(c.releaseActorGateClaim(f.token),true);
 assert.equal(c.actorRetreatStep('iris',f.node.position,.08,2)?.clip,'walk');
 assert.ok(!w.calls.includes('exchange')&&!w.calls.includes('save'));
});
for(const loss of ['timeout','mission','player priority','source replacement','explicit release']){
 test('reserved destination integration: receipt invalidated on '+loss,()=>{
  const {f,w,c,e,d,arrive,deny}=reservedDestinationFixture(),receipt=arrive();
  if(loss==='timeout')w.advance(15000);
  if(loss==='mission')deny();
  if(loss==='player priority')Object.assign(w.me,point(entry,from));
  if(loss==='source replacement')w.actors.set('iris',{...f.node});
  if(loss==='explicit release')assert.equal(c.releaseActorGateClaim(f.token),true);
  assert.equal(d.mount.consumeArrivalReceipt(receipt),null);
  assert.equal(d.disposals(),1);
  assert.equal(c.actorSourceReservationCurrent(f.token,e),false);
  assert.equal(d.mount.consumeArrivalReceipt(receipt),null);
  assert.equal(d.mount.observeArrival(),null);
  assert.equal(w.loc.quarter,from);
  assert.ok(!w.calls.includes('exchange')&&!w.calls.includes('save'));
 });
}
test('reserved destination integration: source timeout mid-crossing stops motion and disposes destination',()=>{
 const {f,w,c,e,d}=reservedDestinationFixture();
 assert.ok(d.mount.stepExit(.08,2));
 const position={...d.actor.position};
 w.advance(15000);
 assert.equal(d.mount.stepExit(.08,2),null);
 assert.deepEqual(d.actor.position,position);
 assert.equal(d.disposals(),1);
 assert.equal(d.mount.issueArrivalReceipt(),null);
 assert.equal(c.actorSourceReservationCurrent(f.token,e),false);
 assert.equal(c.actorRetreatStep('iris',f.node.position,.08,2)?.clip,'walk');
 assert.ok(!w.calls.includes('exchange')&&!w.calls.includes('save'));
});

/* Bind the actual local ownership ledger to both real crossing controllers.
   The fixture deliberately does not retire a physical actor or promote the
   destination scene; this boundary must stay inactive until that is implemented. */
function ledgerCrossingFixture(){
 const {createOwnershipLedger}=require('../void-runner/ncz-npc-ownership.js');
 const x=reservedDestinationFixture(),{f,w,c,e,d}=x;
 const ledger=createOwnershipLedger(),owner=ledger.register({
  ...e.sourceScope,actor:e.actor,quarter:e.from,identity:e.sourceIdentity,controller:e.sourceController
 });
 assert.ok(owner);
 return {...x,ledger,owner,transfer:receipt=>ledger.transfer(owner,{proof:e,receipt,source:c,mount:d.mount,destinationIdentity:d.actor})};
}
test('ownership integration: genuine source and destination controllers commit one local owner and leg',()=>{
 const {f,w,c,e,d,arrive,ledger,owner,transfer}=ledgerCrossingFixture(),receipt=arrive();
 const next=transfer(receipt);assert.ok(next);
 assert.equal(next.quarter,to);assert.equal(next.identity,d.actor);assert.equal(next.leg,owner.leg+1);
 assert.equal(ledger.read(e.sourceScope.account,e.actor),next);assert.equal(transfer(receipt),null);
 assert.equal(w.actors.get('iris'),f.node);assert.equal(c.actorGatePinned('iris',f.node),true);
 assert.equal(w.loc.quarter,from);assert.ok(!w.calls.includes('exchange')&&!w.calls.includes('save'));
 // The current destination mount still depends on source liveness.
 // Releasing the reservation alone would destroy the new logical owner.
 assert.equal(c.releaseActorGateClaim(f.token),true);
 assert.equal(d.mount.observeArrival(),null);assert.equal(d.disposals(),1);
 assert.equal(ledger.read(e.sourceScope.account,e.actor),next);
});
for(const loss of ['timeout','mission','player priority','source replacement','destination closed']){
 test('ownership integration: genuine crossing fails closed on '+loss,()=>{
  const {f,w,c,e,d,arrive,deny,ledger,owner,transfer}=ledgerCrossingFixture(),receipt=arrive();
  if(loss==='timeout')w.advance(15000);
  if(loss==='mission')deny();
  if(loss==='player priority')Object.assign(w.me,point(entry,from));
  if(loss==='source replacement')w.actors.set('iris',{...f.node});
  if(loss==='destination closed')d.mount.close();
  assert.equal(transfer(receipt),null);
  assert.equal(ledger.read(e.sourceScope.account,e.actor),owner);
  assert.equal(transfer(receipt),null);
  assert.equal(w.loc.quarter,from);assert.ok(!w.calls.includes('exchange')&&!w.calls.includes('save'));
  d.mount.close();
 });
}


// Promotion uses both real crossing controllers, not a fake reservation.
// Source retirement is deliberately NOT performed by this fixture.
function promotedCrossingFixture(ownerPolicy=()=>true,verifySettlement){
 const {createOwnershipLedger}=require('../void-runner/ncz-npc-ownership.js');
 const ledger=createOwnershipLedger();
 const x=reservedDestinationFixture(row=>ledger.read(row.account,row.actor)===row&&ownerPolicy(row),verifySettlement);
 const {e,c,d}=x;
 const owner=ledger.register({...e.sourceScope,actor:e.actor,quarter:e.from,identity:e.sourceIdentity,controller:e.sourceController});
 assert.ok(owner);
 return {...x,ledger,owner,promote:receipt=>ledger.transferAndPromote(owner,{proof:e,receipt,source:c,mount:d.mount,destinationIdentity:d.actor})};
}
test('promotion integration: genuine reservation release preserves the promoted destination',()=>{
 const {f,w,c,e,d,arrive,ledger,owner,promote}=promotedCrossingFixture(),receipt=arrive();
 const next=promote(receipt);assert.ok(next);
 assert.equal(next.leg,owner.leg+1);assert.equal(next.identity,d.actor);
 assert.equal(c.releaseActorGateClaim(f.token),true);
 assert.equal(c.actorSourceReservationCurrent(f.token,e),false);
 assert.equal(d.mount.tick(.08,1),true);
 assert.equal(d.mount.observe()?.identity,d.actor);
 assert.equal(d.disposals(),0);assert.equal(promote(receipt),null);
 assert.equal(ledger.read(owner.account,owner.actor),next);
 assert.equal(w.actors.get('iris'),f.node,'physical source retirement is still required');
 assert.equal(w.loc.quarter,from);assert.ok(!w.calls.includes('exchange')&&!w.calls.includes('save'));
 assert.equal(d.mount.close(),true);
});
test('promotion integration: rejected owner policy rolls back the exact source record',()=>{
 const {f,w,c,e,d,arrive,ledger,owner,promote}=promotedCrossingFixture(()=>false),receipt=arrive();
 assert.equal(promote(receipt),null);assert.equal(ledger.read(owner.account,owner.actor),owner);
 assert.equal(d.disposals(),1);assert.equal(promote(receipt),null);
 assert.equal(c.actorSourceReservationCurrent(f.token,e),true);
 assert.equal(w.actors.get('iris'),f.node);assert.ok(!w.calls.includes('exchange')&&!w.calls.includes('save'));
});
test('promotion integration: losing the committed owner closes only the destination',()=>{
 const {f,w,c,d,arrive,ledger,promote}=promotedCrossingFixture(),receipt=arrive();
 const next=promote(receipt);assert.ok(next);
 assert.equal(c.releaseActorGateClaim(f.token),true);
 assert.equal(ledger.invalidate(next),true);
 assert.equal(d.mount.tick(.08,1),false);assert.equal(d.disposals(),1);
 assert.equal(w.actors.get('iris'),f.node);assert.equal(w.loc.quarter,from);
 assert.ok(!w.calls.includes('exchange')&&!w.calls.includes('save'));
});
for(const loss of ['mission','player priority','timeout']){
 test('promotion integration: no ownership promotion after '+loss,()=>{
  const {f,w,d,arrive,deny,ledger,owner,promote}=promotedCrossingFixture(),receipt=arrive();
  if(loss==='mission')deny();
  if(loss==='player priority')Object.assign(w.me,point(entry,from));
  if(loss==='timeout')w.advance(15000);
  assert.equal(promote(receipt),null);
  assert.equal(ledger.read(owner.account,owner.actor),owner);
  assert.equal(w.actors.get('iris'),f.node);assert.equal(promote(receipt),null);
  assert.ok(!w.calls.includes('exchange')&&!w.calls.includes('save'));
  d.mount.close();
 });
}


// Test-owned orchestration of the actual physical retirement adapter with the
// actual checkpoint/ownership controllers. This is not a production driver.
function mountedTransferFixture(verifySettlement){
 const x=promotedCrossingFixture(undefined,verifySettlement),{f,w,c,ledger,owner}=x;
 const source=require('node:fs').readFileSync(require.resolve('../void-runner/npc-made.js'),'utf8');
 const a=source.indexOf('  function gatePinned(p){'),b=source.indexOf('  function step(p,dt,cam)',a);
 assert.ok(a>=0&&b>a);
 const node=f.node,person={id:'iris',node},people=new Map([['iris',person]]),retired=new Map(),retiring=new Set(),items=new Map([['iris',{}]]);
 const user={},session=owner.session,where={scene:'street',quarter:from};
 let enabled=true,allowRetirement=true;
 node.isEnabled=()=>enabled;node.isDisposed=()=>false;node.setEnabled=v=>{enabled=v;};
 const L={interactions:[items.get('iris')]};
 // Mirror the renderer's active people registry into the simulated gate's
 // physical observations, including deletion of the exact mounted actor.
 const observe=w.g.actorPosition;
 w.g.actorPosition=id=>id==='iris'&&(!people.has(id)||!enabled)?null:observe(id);
 w.g.actorLaneOccupied=()=>[...w.actors.keys()].some(id=>{const p=w.g.actorPosition(id);return !!p&&!!Q.laneAt(p,from);});
 const deps={root:{VoidGateTransit:c},disposed:false,where,mountedSession:session,mountedUser:user,sessionNow:()=>session,userNow:()=>user,people,items,retired,retiring,wl:()=>L,destroyMountedActor:()=>{},sourceOwnership:{
  canRetire:s=>allowRetirement&&s.actor===owner.actor&&s.identity===owner.identity&&s.session===owner.session&&s.quarter===owner.quarter&&ledger.read(owner.account,owner.actor)===s.destinationOwner&&s.destinationOwner.leg===owner.leg+1,
  canRestore:s=>ledger.read(owner.account,owner.actor)===s.sourceOwner&&s.sourceOwner===owner
 }};
 const adapter=new Function(...Object.keys(deps),source.slice(a,b)+'\nreturn {retireSource,restoreSource,sourceSuppressed};')(...Object.values(deps));
 return {...x,adapter,people,L,node,denyRetirement:()=>{allowRetirement=false;}};
}
test('mounted transfer integration: promotion and exact retirement keep a single active local actor',()=>{
 const x=mountedTransferFixture(),{f,w,c,d,arrive,promote,adapter,people,node,L,ledger,owner}=x;
 const receipt=arrive(),next=promote(receipt);assert.ok(next);
 const ticket=adapter.retireSource('iris',node,next);assert.ok(ticket);
 assert.equal(node.isEnabled(),false);assert.equal(people.has('iris'),false);assert.equal(L.interactions.length,0);
 assert.equal(adapter.sourceSuppressed('iris'),true);
 assert.equal(c.releaseActorGateClaim(f.token),true);
 assert.equal(d.mount.tick(.08,1),true);assert.equal(d.mount.observe()?.identity,d.actor);
 assert.equal(ledger.read(owner.account,owner.actor),next);
 assert.equal(adapter.restoreSource(ticket,owner),false,'old owner no longer authoritative');
 assert.equal(w.loc.quarter,from);assert.ok(!w.calls.includes('exchange')&&!w.calls.includes('save'));
 d.mount.close();
});
test('mounted transfer integration: retirement refusal exposes need for atomic promotion rollback',()=>{
 const {w,d,arrive,promote,adapter,people,node,ledger,owner,denyRetirement}=mountedTransferFixture(),next=promote(arrive());
 assert.ok(next);denyRetirement();
 assert.equal(adapter.retireSource('iris',node,next),null);
 assert.equal(node.isEnabled(),true);assert.equal(people.get('iris')?.node,node);
 assert.equal(ledger.read(owner.account,owner.actor),next);
 assert.equal(d.mount.observe()?.identity,d.actor,'currently both actors remain active; do not activate');
 assert.equal(w.loc.quarter,from);assert.ok(!w.calls.includes('exchange')&&!w.calls.includes('save'));
 d.mount.close();
});
test('mounted transfer integration: physical removal alone does not settle source checkpoint recovery',()=>{
 const {f,w,c,d,arrive,promote,adapter,node}=mountedTransferFixture(),next=promote(arrive());
 assert.ok(next);assert.ok(adapter.retireSource('iris',node,next));assert.equal(c.releaseActorGateClaim(f.token),true);
 // Existing player-safety policy correctly refuses to infer clearance from a
 // missing source actor. An explicit trusted completion path is still needed.
 assert.equal(c.actorGatePinned('iris',node),true);
 assert.equal(w.claim({actor:'rook',lane:L.key,from,to,position:point(entry,from)}),null);
 assert.equal(d.mount.observe()?.identity,d.actor);assert.ok(!w.calls.includes('exchange')&&!w.calls.includes('save'));
 d.mount.close();
});


// Atomic retirement is still test-owned orchestration; checkpoint recovery
// settlement and production driver activation are explicitly out of scope.
function atomicMountedTransfer(x,receipt,retireSource=x.adapter.retireSource){
 const {e,c,d,ledger,owner,adapter,people}=x;
 return ledger.transferAndRetire(owner,{proof:e,receipt,source:c,mount:d.mount,destinationIdentity:d.actor,
  sourceActors:{people,retireSource,restoreSource:adapter.restoreSource}});
}
test('atomic mounted integration: transfer leaves exactly one active actor after release',()=>{
 const x=mountedTransferFixture(),{f,w,c,d,arrive,adapter,people,node,ledger,owner}=x;
 const receipt=arrive(),result=atomicMountedTransfer(x,receipt);
 assert.equal(result?.status,'committed');
 assert.equal(result.owner.identity,d.actor);assert.equal(result.owner.leg,owner.leg+1);
 assert.equal(ledger.read(owner.account,owner.actor),result.owner);
 assert.equal(node.isEnabled(),false);assert.equal(people.has('iris'),false);
 assert.equal(adapter.sourceSuppressed('iris'),true);
 assert.equal(c.releaseActorGateClaim(f.token),true);
 assert.equal(d.mount.tick(.08,1),true);assert.equal(d.mount.observe()?.identity,d.actor);
 assert.equal(atomicMountedTransfer(x,receipt),null);
 // This assertion records the remaining checkpoint-settlement blocker.
 assert.equal(c.actorGatePinned('iris',node),true);
 assert.equal(w.claim({actor:'rook',lane:L.key,from,to,position:point(entry,from)}),null);
 assert.equal(w.loc.quarter,from);assert.ok(!w.calls.includes('exchange')&&!w.calls.includes('save'));
 d.mount.close();
});
test('atomic mounted integration: retirement refusal restores original owner and closes destination',()=>{
 const x=mountedTransferFixture(),{w,d,arrive,people,node,ledger,owner,denyRetirement,adapter}=x;
 const receipt=arrive();denyRetirement();
 assert.equal(atomicMountedTransfer(x,receipt),null);
 assert.equal(ledger.read(owner.account,owner.actor),owner);
 assert.equal(people.get('iris')?.node,node);assert.equal(node.isEnabled(),true);
 assert.equal(adapter.sourceSuppressed('iris'),false);
 assert.equal(d.mount.observe(),null);assert.equal(d.disposals(),1);
 assert.equal(atomicMountedTransfer(x,receipt),null);
 assert.ok(!w.calls.includes('exchange')&&!w.calls.includes('save'));
});
test('atomic mounted integration: destination loss after retirement restores exact physical source',()=>{
 const x=mountedTransferFixture(),{w,d,arrive,people,node,ledger,owner,adapter}=x;
 const receipt=arrive();
 const result=atomicMountedTransfer(x,receipt,(...args)=>{
  const ticket=adapter.retireSource(...args);assert.ok(ticket);
  assert.equal(node.isEnabled(),false);assert.equal(people.has('iris'),false);
  d.mount.close();return ticket;
 });
 assert.equal(result,null);assert.equal(ledger.read(owner.account,owner.actor),owner);
 assert.equal(people.get('iris')?.node,node);assert.equal(node.isEnabled(),true);
 assert.equal(adapter.sourceSuppressed('iris'),false);
 assert.equal(d.mount.observe(),null);assert.equal(d.disposals(),1);
 assert.equal(atomicMountedTransfer(x,receipt),null);
 assert.ok(!w.calls.includes('exchange')&&!w.calls.includes('save'));
});
for(const loss of ['mission','player priority','timeout']){
 test('atomic mounted integration: preemption before transaction: '+loss,()=>{
  const x=mountedTransferFixture(),{w,d,arrive,deny,people,node,ledger,owner,adapter}=x;
  const receipt=arrive();
  if(loss==='mission')deny();
  if(loss==='player priority')Object.assign(w.me,point(entry,from));
  if(loss==='timeout')w.advance(15000);
  assert.equal(atomicMountedTransfer(x,receipt),null);
  assert.equal(ledger.read(owner.account,owner.actor),owner);
  assert.equal(people.get('iris')?.node,node);assert.equal(node.isEnabled(),true);
  assert.equal(adapter.sourceSuppressed('iris'),false);
  assert.ok(!w.calls.includes('exchange')&&!w.calls.includes('save'));
  d.mount.close();
 });
}

// Trusted, opt-in checkpoint settlement: no absence-only clearance, no player
// exchange, no door commands. The real ledger binds exact result/receipt identities.
function settlementFixture(verify=true){
 let x;
 x=mountedTransferFixture(verify?(args=>x.ledger.settlementCurrent(args)):undefined);
 const receipt=x.arrive(),result=atomicMountedTransfer(x,receipt);
 assert.equal(result?.status,'committed');
 return {...x,receipt,result,settle:(r=result,a=receipt,p=x.e,t=x.f.token)=>x.c.settleActorSourceRecovery(t,p,a,r)};
}
test('trusted settlement: exact committed retirement clears original recovery and admits next NPC',()=>{
 const x=settlementFixture(),{c,w,node,d,receipt,result}=x;
 assert.equal(c.actorGatePinned('iris',node),true);
 const before=w.calls.length;
 assert.equal(x.settle(),true);
 assert.equal(c.actorGatePinned('iris',node),false);
 assert.equal(c.releaseActorGateClaim(x.f.token),false);
 assert.equal(x.settle(),false);
 assert.equal(w.calls.length,before);
 assert.ok(w.claim({actor:'rook',lane:L.key,from,to,position:point(entry,from)}));
 assert.equal(d.mount.observe()?.identity,d.actor);
 d.mount.close();
});
for(const loss of ['no verifier','forged result','forged receipt','forged proof','foreign lease','timeout','mission','player priority','foreign scanner','source replacement','released lease','invalidated owner','changed session','occupied lane']){
 test('trusted settlement: preserves recovery on '+loss,()=>{
  const x=settlementFixture(loss!=='no verifier'),{c,w,node,d,receipt,result}=x;
  let r=result,a=receipt,p=x.e,t=x.f.token;
  if(loss==='forged result')r={...result};
  if(loss==='forged receipt')a={};
  if(loss==='forged proof')p={...p};
  if(loss==='foreign lease')t={};
  if(loss==='timeout')w.advance(15000);
  if(loss==='mission')x.deny();
  if(loss==='player priority')Object.assign(w.me,point(entry,from));
  if(loss==='foreign scanner')w.g.scanners.set('other',{on:true});
  if(loss==='source replacement'){const original=w.g.actorPosition;w.g.actorPosition=id=>id==='iris'?{...point(entry,from),identity:{}}:original(id);}
  if(loss==='released lease')assert.equal(c.releaseActorGateClaim(t),true);
  if(loss==='invalidated owner')assert.equal(x.ledger.invalidate(result.owner),true);
  if(loss==='changed session')x.f.change({session:{}});
  if(loss==='occupied lane')w.actors.get('rook').position={x:L.mid[0],z:L.mid[1],quarter:from};
  const before=w.calls.length;
  assert.equal(x.settle(r,a,p,t),false);
  assert.equal(c.actorGatePinned('iris',node),true);
  assert.equal(w.calls.length,before);
  d.mount.close();
 });
}


// Driver ordering contract: retry only the existing committed settlement,
// never a second ownership transfer; ordinary source pruning is destructive.
for(const blocker of ['player','scanner']){
 test('settlement driver ordering: transient '+blocker+' denial preserves committed ownership and permits same-result retry',()=>{
  const x=settlementFixture(),{w,c,d,node,owner,ledger,receipt,result,adapter}=x;
  const player={...w.me};
  if(blocker==='player')Object.assign(w.me,point(entry,from));
  else w.g.scanners.set('other',{on:true});
  const before=w.calls.length;
  assert.equal(x.settle(),false);
  assert.equal(c.actorGatePinned('iris',node),true);
  assert.equal(ledger.read(owner.account,owner.actor),result.owner);
  assert.equal(adapter.sourceSuppressed('iris'),true);
  assert.equal(d.mount.observe()?.identity,d.actor);
  assert.equal(atomicMountedTransfer(x,receipt),null,'must not repeat a committed transfer');
  if(blocker==='player')Object.assign(w.me,player);
  else w.g.scanners.delete('other');
  assert.equal(x.settle(),true);
  assert.equal(c.actorGatePinned('iris',node),false);
  assert.equal(ledger.read(owner.account,owner.actor),result.owner);
  assert.equal(w.calls.length,before);
  const next=w.claim({actor:'rook',lane:L.key,from,to,position:point(entry,from)});
  assert.ok(next);
  assert.equal(x.settle(),false,'stale settlement must not clear a subsequent claim');
  assert.equal(c.actorGatePinned('rook',w.actors.get('rook')),true);
  d.mount.close();
 });
}
test('settlement driver ordering: source liveness polling after retirement destroys the settlement reservation',()=>{
 const x=settlementFixture(),{w,c,d,node,owner,ledger,result}=x;
 // Characterization, not a fix: the future driver must not poll this API
 // after physical retirement but before trusted checkpoint settlement.
 assert.equal(c.actorSourceReservationCurrent(x.f.token,x.e),false);
 assert.equal(x.settle(),false);
 assert.equal(c.actorGatePinned('iris',node),true);
 assert.equal(ledger.read(owner.account,owner.actor),result.owner);
 assert.equal(d.mount.observe()?.identity,d.actor);
 assert.equal(w.claim({actor:'rook',lane:L.key,from,to,position:point(entry,from)}),null);
 assert.ok(!w.calls.includes('exchange')&&!w.calls.includes('save'));
 d.mount.close();
});
test('settlement driver ordering: trusted verifier cannot reenter settlement',()=>{
 let x,receipt,result,calls=0;
 x=mountedTransferFixture(args=>{
  calls++;
  assert.equal(x.c.settleActorSourceRecovery(x.f.token,x.e,receipt,result),false);
  return x.ledger.settlementCurrent(args);
 });
 receipt=x.arrive();result=atomicMountedTransfer(x,receipt);
 assert.equal(result?.status,'committed');
 assert.equal(x.c.settleActorSourceRecovery(x.f.token,x.e,receipt,result),true);
 assert.equal(calls,1);
 assert.equal(x.c.actorGatePinned('iris',x.node),false);
 assert.equal(x.ledger.read(x.owner.account,x.owner.actor),result.owner);
 x.d.mount.close();
});

 // Explicit pending settlement is distinct from live source evidence.
 for(const blocker of ['none','player','scanner']){
  test('pending settlement: survives frame and liveness polling with '+blocker,()=>{
   const x=settlementFixture(),{w,c,d,node,owner,ledger,receipt,result}=x;
   const p={...w.me};
   if(blocker==='player')Object.assign(w.me,point(entry,from));
   if(blocker==='scanner')w.g.scanners.set('other',{on:true});
   assert.equal(c.beginActorSourceSettlement(x.f.token,x.e,receipt,result),true);
   assert.equal(c.beginActorSourceSettlement(x.f.token,x.e,receipt,result),true);
   for(let i=0;i<3;i++){
    w.advance(100);c.tick();
    assert.equal(c.actorSourceReservationCurrent(x.f.token,x.e),false);
    assert.equal(c.actorGatePinned('iris',node),true);
   }
   if(blocker!=='none')assert.equal(x.settle(),false);
   Object.assign(w.me,p);w.g.scanners.delete('other');
   assert.equal(x.settle(),true);
   assert.equal(ledger.read(owner.account,owner.actor),result.owner);
   assert.equal(d.mount.observe()?.identity,d.actor);
   assert.ok(w.claim({actor:'rook',lane:L.key,from,to,position:point(entry,from)}));
   assert.ok(!w.calls.includes('exchange')&&!w.calls.includes('save'));
   d.mount.close();
  });
 }
 for(const loss of ['forged result','forged receipt','foreign lease','no verifier']){
  test('pending settlement: refuses '+loss,()=>{
   const x=settlementFixture(loss!=='no verifier'),{c,receipt,result}=x;
   assert.equal(c.beginActorSourceSettlement(loss==='foreign lease'?{}:x.f.token,x.e,loss==='forged receipt'?{}:receipt,loss==='forged result'?{...result}:result),false);
   assert.equal(c.actorSourceReservationCurrent(x.f.token,x.e),false);
   assert.equal(x.settle(),false);x.d.mount.close();
  });
 }
 for(const loss of ['timeout','session','replacement']){
  test('pending settlement: remains fail closed after '+loss,()=>{
   const x=settlementFixture(),{w,c,node,receipt,result}=x;
   assert.equal(c.beginActorSourceSettlement(x.f.token,x.e,receipt,result),true);
   if(loss==='timeout')w.advance(15000);
   if(loss==='session')x.f.change({session:{}});
   if(loss==='replacement'){const old=w.g.actorPosition;w.g.actorPosition=id=>id==='iris'?{...point(entry,from),identity:{}}:old(id);}
   c.tick();
   assert.equal(x.settle(),false);
   assert.equal(c.actorGatePinned('iris',node),true);
   assert.equal(w.claim({actor:'rook',lane:L.key,from,to,position:point(entry,from)}),null);
   x.d.mount.close();
  });
 }

 test('pending settlement: ordinary release cannot discard committed evidence',()=>{
  const x=settlementFixture(),{w,c,node,receipt,result,d,ledger,owner}=x;
  assert.equal(c.beginActorSourceSettlement(x.f.token,x.e,receipt,result),true);
  w.g.scanners.set('other',{on:true});
  assert.equal(c.releaseActorGateClaim(x.f.token),false);
  assert.equal(c.actorSourceSettlementPending(x.f.token),true);
  c.tick();
  assert.equal(x.settle(),false);
  assert.equal(c.actorGatePinned('iris',node),true);
  assert.equal(ledger.read(owner.account,owner.actor),result.owner);
  assert.equal(d.mount.observe()?.identity,d.actor);
  assert.equal(w.claim({actor:'rook',lane:L.key,from,to,position:point(entry,from)}),null);
  w.g.scanners.delete('other');
  assert.equal(x.settle(),true);
  assert.equal(c.actorSourceSettlementPending(x.f.token),false);
  assert.equal(c.actorGatePinned('iris',node),false);
  assert.equal(c.releaseActorGateClaim(x.f.token),false);
  assert.ok(w.claim({actor:'rook',lane:L.key,from,to,position:point(entry,from)}));
  d.mount.close();
 });

 // The local coordinator owns retirement and settlement ordering, but is
 // deliberately not yet invoked by the gameplay scheduler.
 function coordinatedRetirement(x,receipt,retireSource=x.adapter.retireSource){
  return x.ledger.beginRetirementSettlement(x.owner,{proof:x.e,receipt,source:x.c,mount:x.d.mount,destinationIdentity:x.d.actor,
   sourceActors:{people:x.people,retireSource,restoreSource:x.adapter.restoreSource}});
 }
 function coordinatedFixture(verify=true){
  let x;x=mountedTransferFixture(verify?args=>x.ledger.settlementCurrent(args):undefined);return x;
 }
 test('retirement coordinator: immediate settlement admits next actor and cannot transfer twice',()=>{
  const x=coordinatedFixture(),receipt=x.arrive(),h=coordinatedRetirement(x,receipt);
  assert.equal(h?.status,'settled');assert.equal(h.result.status,'committed');
  assert.equal(x.ledger.read(x.owner.account,x.owner.actor),h.result.owner);
  assert.equal(h.step(),'settled');assert.equal(coordinatedRetirement(x,receipt),null);
  assert.equal(x.node.isEnabled(),false);assert.equal(x.adapter.sourceSuppressed('iris'),true);
  assert.ok(x.w.claim({actor:'rook',lane:L.key,from,to,position:point(entry,from)}));
  assert.equal(x.d.mount.observe()?.identity,x.d.actor);
  assert.ok(!x.w.calls.includes('exchange')&&!x.w.calls.includes('save'));x.d.mount.close();
 });
 for(const loss of ['player','scanner','timeout','session','owner invalidated']){
  test('retirement coordinator: pending settlement handles '+loss,()=>{
   const x=coordinatedFixture(),receipt=x.arrive(),p={...x.w.me};
   const h=coordinatedRetirement(x,receipt,(...args)=>{
    const ticket=x.adapter.retireSource(...args);
    x.w.g.scanners.set('other',{on:true});return ticket;
   });
   assert.equal(h?.status,'pending');assert.equal(x.node.isEnabled(),false);
   x.w.advance(100);x.c.tick();assert.equal(x.c.actorSourceReservationCurrent(x.f.token,x.e),false);
   if(loss==='player')Object.assign(x.w.me,point(entry,from));
   if(loss==='timeout')x.w.advance(15000);
   if(loss==='session')x.f.change({session:{}});
   if(loss==='owner invalidated')assert.equal(x.ledger.invalidate(h.result.owner),true);
   if(loss!=='scanner')x.w.g.scanners.delete('other');
   if(loss==='player'||loss==='scanner'){
    assert.equal(h.step(),'pending');Object.assign(x.w.me,p);x.w.g.scanners.delete('other');
    assert.equal(h.step(),'settled');assert.equal(x.d.mount.observe()?.identity,x.d.actor);
   }else{
    assert.equal(h.step(),'recovery-required');assert.equal(h.step(),'recovery-required');
    assert.equal(x.c.actorGatePinned('iris',x.node),true);
   }
   assert.equal(coordinatedRetirement(x,receipt),null);assert.equal(x.node.isEnabled(),false);
   assert.ok(!x.w.calls.includes('exchange')&&!x.w.calls.includes('save'));x.d.mount.close();
  });
 }
 test('retirement coordinator: retirement refusal leaves the original actor active',()=>{
  const x=coordinatedFixture(),receipt=x.arrive();x.denyRetirement();
  assert.equal(coordinatedRetirement(x,receipt),null);
  assert.equal(x.ledger.read(x.owner.account,x.owner.actor),x.owner);
  assert.equal(x.node.isEnabled(),true);assert.equal(x.people.get('iris')?.node,x.node);
  assert.equal(x.d.mount.observe(),null);
 });
 test('retirement coordinator: unavailable verifier reports recovery instead of repeating retirement',()=>{
  const x=coordinatedFixture(false),receipt=x.arrive(),h=coordinatedRetirement(x,receipt);
  assert.equal(h?.status,'recovery-required');assert.equal(h.result.status,'committed');
  assert.equal(h.step(),'recovery-required');assert.equal(coordinatedRetirement(x,receipt),null);
  assert.equal(x.node.isEnabled(),false);assert.equal(x.ledger.read(x.owner.account,x.owner.actor),h.result.owner);
  assert.equal(x.c.actorGatePinned('iris',x.node),true);x.d.mount.close();
 });
