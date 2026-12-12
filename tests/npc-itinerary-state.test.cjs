'use strict';
// Executable prototype only. Not loaded by the game or a security boundary.
// The eventual runtime adapter must supply verified actor observations and
// one-use receipts from the actual gate controller, never player input.
const test=require('node:test'),assert=require('node:assert/strict');
const point=p=>p&&typeof p.area==='string'&&p.area.length>0&&Number.isFinite(p.x)&&Number.isFinite(p.z);
const copy=p=>({area:p.area,x:p.x,z:p.z});
const near=(a,b)=>point(a)&&point(b)&&a.area===b.area&&Math.hypot(a.x-b.x,a.z-b.z)<=.12;
const same=(a,b)=>near(a,b)&&a.x===b.x&&a.z===b.z;
const id=x=>typeof x==='string'&&x.length>0;
function createItineraryPrototype(adapter){
 const rows=new Map();
 const key=(scope,npc)=>JSON.stringify([scope,npc]);
 const view=s=>s?JSON.parse(JSON.stringify(s)):null;
 const get=(scope,npc)=>rows.get(key(scope,npc));
 // Scene disposal can invalidate the observation adapter before remount.
 // A missing/throwing driver is not movement or crossing evidence.
 const actor=(scope,npc,generation)=>{try{return adapter.actor(scope,npc,generation);}catch{return null;}};
 const eligible=(scope,npc,tier)=>{try{return adapter.eligible(scope,npc,tier)===true;}catch{return false;}};
 // A revoked itinerary is terminal for this generation. A later grant must
 // create a new generation, and the old receipt cannot resume movement.
 function active(s){
  if(s.phase==='revoked')return false;
  if(eligible(s.scope,s.npc,s.tier))return true;
  s.phase='revoked';s.pending=null;return false;
 }
 const allowed=(s,l)=>{try{return l&&l.kind==='gate'&&adapter.allow(s.scope,s.npc,l.id,l.from,l.to)===true;}catch{return false;}};
 function next(s){
  s.pending=null;
  if(s.at.area===s.destination.area){s.phase='arrive';return;}
  let l=null;
  try{l=adapter.nextLeg(s.scope,s.npc,copy(s.at),copy(s.destination));}catch{}
  if(!l||l.from!==s.at.area||l.to===l.from||!id(l.id)||!point(l.wait)||!point(l.entry)||
     l.wait.area!==l.from||l.entry.area!==l.to||!allowed(s,l)){s.phase='blocked';return;}
  s.pending={id:l.id,kind:l.kind,from:l.from,to:l.to,wait:copy(l.wait),entry:copy(l.entry)};
  s.phase=near(s.at,s.pending.wait)?'wait':'approach';
 }
 function start({scope,npc,generation,block,tier,enabled,at,destination}){
  if(!id(scope)||!id(npc)||!id(block)||!Number.isSafeInteger(generation)||generation<1||
     enabled!==true||![2,3].includes(tier)||!point(at)||!point(destination)||!eligible(scope,npc,tier))return null;
  const old=get(scope,npc);
  if(old&&generation<=old.generation)return view(old);
  const s={scope,npc,generation,block,tier,at:copy(old?old.at:at),destination:copy(destination),leg:0,phase:'approach',pending:null};
  // Superseding a schedule cannot teleport an actor to its authored origin.
  rows.set(key(scope,npc),s);next(s);return view(s);
 }
 function observe(scope,npc,generation){
  const s=get(scope,npc);if(!s||s.generation!==generation||!active(s)||s.phase==='paused'||s.phase==='dwell')return view(s);
  const p=actor(scope,npc,generation);
  // Only a live local observation can move a same-area state. A scene
  // projection on the far side cannot be treated as crossing completion.
  if(!point(p)||p.area!==s.at.area)return view(s);
  s.at=copy(p);
  if(s.phase==='blocked'){next(s);return view(s);}
  if(s.pending){
   if(!allowed(s,s.pending)){s.phase='blocked';s.pending=null;}
   else s.phase=near(s.at,s.pending.wait)?'wait':'approach';
  }else if(s.phase==='arrive'&&near(s.at,s.destination))s.phase='dwell';
  return view(s);
 }
 function cross(scope,npc,generation,receipt){
  const s=get(scope,npc),l=s?.pending;
  if(!s||s.generation!==generation||!active(s)||s.phase!=='wait'||!l||!near(s.at,l.wait))return view(s);
  if(!allowed(s,l)){s.phase='blocked';s.pending=null;return view(s);}
  // The adapter must validate AND consume the exact completion once.
  // Re-check the actual actor on the destination side, not a proposed spawn.
  const p=actor(scope,npc,generation);
  if(!near(p,l.entry))return view(s);
  let ok=false;
  try{ok=adapter.consume(receipt,{scope,npc,generation,leg:s.leg,link:l.id,from:l.from,to:l.to})===true;}catch{}
  if(!ok)return view(s);
  s.at=copy(p);s.leg++;next(s);return view(s);
 }
 function pause(scope,npc,generation){
  const s=get(scope,npc);if(s?.generation===generation&&active(s)&&s.phase!=='dwell')s.phase='paused';return view(s);
 }
 function resume(scope,npc,generation){
  const s=get(scope,npc);if(s?.generation===generation&&active(s)&&s.phase==='paused'){
   // Mission/escort may have moved the actor locally; use only a same-area
   // verified observation. Cross-area mission reconciliation is future work.
   const p=actor(scope,npc,generation);
   if(point(p)&&p.area===s.at.area){s.at=copy(p);next(s);}
  }return view(s);
 }
 return {start,observe,cross,pause,resume,read:(scope,npc)=>view(get(scope,npc))};
}
const A={area:'a',x:0,z:0},W={area:'a',x:2,z:0},B={area:'b',x:0,z:0},V={area:'b',x:2,z:0},C={area:'c',x:0,z:0},D={area:'c',x:3,z:0};
const links=[{id:'ab',kind:'gate',from:'a',to:'b',wait:W,entry:B},{id:'bc',kind:'gate',from:'b',to:'c',wait:V,entry:C}];
function fixture(){
 const actors=new Map(),issued=new Map(),denied=new Set(),revoked=new Set();let n=0;
 const k=(s,npc,g)=>JSON.stringify([s,npc,g]);
 const api=createItineraryPrototype({
  eligible:(scope)=>!revoked.has(scope),
  nextLeg:(_s,_n,from)=>links.find(l=>l.from===from.area),
  allow:(_s,_n,id)=>!denied.has(id),
  actor:(s,npc,g)=>actors.get(k(s,npc,g)),
  consume:(token,want)=>{const have=issued.get(token);if(!have||Object.keys(want).some(k=>have[k]!==want[k]))return false;issued.delete(token);return true;}
 });
 const put=(p,s='p1',g=1)=>actors.set(k(s,'npc',g),copy(p));
 const start=(over={})=>api.start({scope:'p1',npc:'npc',generation:1,block:'midday',tier:2,enabled:true,at:A,destination:D,...over});
 const receipt=(over={})=>{const token='receipt'+(++n);issued.set(token,{scope:'p1',npc:'npc',generation:1,leg:0,link:'ab',from:'a',to:'b',...over});return token;};
 const read=(s='p1')=>api.read(s,'npc');
 const observe=(s='p1',g=1)=>api.observe(s,'npc',g);
 const cross=(t,s='p1',g=1)=>api.cross(s,'npc',g,t);
 return {api,put,start,receipt,read,observe,cross,denied,revoked};
}
test('prototype waits at each gate and requires exact consumed crossing receipt before next leg',()=>{
 const f=fixture();assert.equal(f.start().phase,'approach');f.put(W);assert.equal(f.observe().phase,'wait');
 f.put(B);assert.equal(f.observe().at.area,'a','destination projection is not a crossing');
 assert.equal(f.cross('invented').leg,0);const first=f.receipt();assert.equal(f.cross(first).leg,1);
 assert.deepEqual(f.read().at,B);f.put(V);assert.equal(f.observe().phase,'wait');f.put(C);
 assert.equal(f.cross(first).leg,1,'old receipt cannot advance second leg');
 assert.equal(f.cross(f.receipt({leg:1,link:'bc',from:'b',to:'c'})).phase,'arrive');
 f.put(D);assert.equal(f.observe().phase,'dwell');assert.deepEqual(f.read().at,D);
});
test('prototype rejects denied routes and unobserved crossings, then replans without displacement',()=>{
 const f=fixture();f.denied.add('ab');assert.equal(f.start().phase,'blocked');
 f.put(A);assert.deepEqual(f.observe().at,A);f.denied.clear();assert.equal(f.observe().phase,'approach');
 f.put(W);f.observe();const t=f.receipt();assert.equal(f.cross(t).leg,0,'actor still at departure');
 f.denied.add('ab');f.put(B);assert.equal(f.cross(t).phase,'blocked');assert.deepEqual(f.read().at,W);
});
test('prototype isolates accounts and rejects stale generations after a new schedule',()=>{
 const f=fixture();f.start();f.start({scope:'p2'});f.put(W);f.observe();const old=f.receipt();
 assert.equal(f.start({generation:2,block:'evening',at:D}).generation,2);
 assert.deepEqual(f.read().at,W);f.put(B,'p1',2);assert.equal(f.cross(old,'p1',2).leg,0);
 assert.equal(f.cross(old,'p1',1).generation,2);
 f.put(W,'p2');f.observe('p2');f.put(B,'p2');assert.equal(f.cross(old,'p2').leg,0);
 assert.equal(f.cross(f.receipt({scope:'p2'}),'p2').leg,1);assert.equal(f.read().leg,0);
});
test('prototype mission pause and model remount preserve last observation; ordinary wandering untouched',()=>{
 const f=fixture();assert.equal(f.start({enabled:false}),null);assert.equal(f.start({tier:1}),null);
 f.start();f.put(W);f.observe();f.api.pause('p1','npc',1);f.put(B);
 assert.equal(f.cross(f.receipt()).phase,'paused');assert.equal(f.api.resume('p1','npc',1).phase,'paused');
 const snapshot=f.read();snapshot.at.x=999;assert.deepEqual(f.read().at,W);
 f.put({area:'a',x:1,z:0});assert.equal(f.api.resume('p1','npc',1).phase,'approach');
 assert.equal(f.read().at.x,1);assert.equal(f.start().at.x,1,'same generation cannot restart on remount');
});

test('prototype revocation invalidates a waiting or paused itinerary without altering another account',()=>{
 const f=fixture();f.start();f.start({scope:'p2'});f.put(W);f.observe();
 const stale=f.receipt();f.api.pause('p1','npc',1);f.revoked.add('p1');
 assert.equal(f.api.resume('p1','npc',1).phase,'revoked');
 assert.deepEqual(f.read().at,W);assert.equal(f.read().pending,null);
 f.put(B);assert.equal(f.cross(stale).phase,'revoked');
 assert.equal(f.start({generation:2}),null);
 assert.equal(f.read('p2').phase,'approach');
 f.revoked.delete('p1');
 assert.equal(f.api.resume('p1','npc',1).phase,'revoked');
 assert.equal(f.start().phase,'revoked','same generation cannot restart');
 assert.equal(f.start({generation:2}).phase,'wait');
 assert.deepEqual(f.read().at,W);
 f.put(B,'p1',2);assert.equal(f.cross(stale,'p1',2).leg,0);
});

// Exercise the real registered route planner and walking routine, but do not
// simulate authority from a production gate. The receipt adapter stays closed.
test('prototype approaches an actual public gate via canonical routing and cannot cross on scene projection',()=>{
 const E=require('../void-runner/npc-escort'),A=require('../void-runner/npc-areas');
 const P=require('../void-runner/npc-paths'),S=require('../void-runner/ncz-street-pair');
 const npc='tea-host',scope='fixture',generation=1;
 const place=name=>{const p=A.places().find(q=>q.id===name);assert.ok(p,name);return {area:A.areaOf(p),x:p.x,z:p.z};};
 const from=place('laundry'),dest=place('oldtown-alley-mouth'),denied=new Set();
 const can=(id,l,a,b)=>!!(l?.kind==='gate'&&A.get(a)?.scene==='street'&&A.get(b)?.scene==='street'&&
  !denied.has(l.id)&&l.ends[a]&&l.ends[b]&&E.mayEnter(id,a,l.ends[a].wait).ok&&E.mayEnter(id,b,l.ends[b].ahead).ok);
 const route=(id,a,b)=>E.areaRoute(id,a,b,(l,x,y)=>can(id,l,x,y));
 const route0=route(npc,from,dest);assert.ok(route0?.length);
 const driver={who:npc,mode:'plan-go',x:from.x,z:from.z,yaw:0};let area=from.area;
 const api=createItineraryPrototype({
  eligible:(s,id,tier)=>s===scope&&id===npc&&tier===2,
  nextLeg:(_s,id,a,b)=>{const l=route(id,a,b)?.[0];return l&&{id:l.link.id,kind:l.link.kind,from:l.a,to:l.b,
   wait:{...l.link.ends[l.a].wait,area:l.a},entry:{...l.link.ends[l.b].ahead,area:l.b}};},
  allow:(_s,id,link,a,b)=>can(id,E.linkById(link),a,b),
  actor:()=>({area,x:driver.x,z:driver.z}),
  consume:()=>false
 });
 let state=api.start({scope,npc,generation,block:'real-public-gate-fixture',tier:2,enabled:true,at:from,destination:dest});
 assert.equal(state.pending.id,route0[0].link.id);
 const day={mode:'original',tier:2,schedule:[
  {from:'08:00',to:'12:00',mode:'stay',x:from.x,z:from.z,yaw:0,actions:['idle']},
  {from:'12:00',to:'18:00',mode:'stay',x:dest.x,z:dest.z,yaw:0,actions:['idle'],cross:true}
 ]};
 const projected=P.scheduledScenePlan(npc,P.planNow(npc,{plan:day,minute:13*60}),new Set([from.area]));
 assert.deepEqual({x:projected.x,z:projected.z},{x:state.pending.wait.x,z:state.pending.wait.z});
 const before={area:globalThis.VoidNPCAreas,escort:globalThis.VoidNPCEscort,paths:globalThis.VoidNPCPaths};
 Object.assign(globalThis,{VoidNPCAreas:A,VoidNPCEscort:E,VoidNPCPaths:P});
 try{
  for(let i=0;i<10000&&driver.mode!=='plan-do';i++){
   const x=driver.x,z=driver.z;
   S.routineStep(driver,.1,()=>.25,S.config,{plan:projected});
   assert.ok(Math.hypot(driver.x-x,driver.z-z)<=S.config.speed*.1+.021);
   state=api.observe(scope,npc,generation);
   assert.equal(state.leg,0);
  }
 }finally{Object.assign(globalThis,{VoidNPCAreas:before.area,VoidNPCEscort:before.escort,VoidNPCPaths:before.paths});}
 assert.equal(driver.mode,'plan-do');assert.equal(state.phase,'wait');
 const waiting=state.at,entry=state.pending.entry;
 // A fixture remount on the other side is not a controller completion.
 area=entry.area;driver.x=entry.x;driver.z=entry.z;
 assert.deepEqual(api.observe(scope,npc,generation).at,waiting);
 assert.equal(api.cross(scope,npc,generation,'invented').leg,0);
 denied.add(state.pending.id);
 assert.equal(api.cross(scope,npc,generation,'invented').phase,'blocked');
 assert.deepEqual(api.read(scope,npc).at,waiting);
});

test('prototype preserves last verified position if actor observation fails during disposal or remount',()=>{
 let position=A,disposed=false,consumes=0;
 const api=createItineraryPrototype({
  eligible:()=>true,nextLeg:(_s,_n,from)=>links.find(l=>l.from===from.area),
  allow:()=>true,actor:()=>{if(disposed)throw new Error('driver disposed');return position;},
  consume:()=>{consumes++;return true;}
 });
 const args={scope:'p1',npc:'npc',generation:1,block:'midday',tier:2,enabled:true,at:A,destination:D};
 api.start(args);position=W;assert.equal(api.observe('p1','npc',1).phase,'wait');
 const waiting=api.read('p1','npc');disposed=true;
 assert.deepEqual(api.observe('p1','npc',1),waiting);
 assert.deepEqual(api.cross('p1','npc',1,'receipt'),waiting);assert.equal(consumes,0);
 api.pause('p1','npc',1);const paused=api.read('p1','npc');
 assert.deepEqual(api.resume('p1','npc',1),paused);
 disposed=false;position=W;assert.equal(api.resume('p1','npc',1).phase,'wait');
 position=B;assert.equal(api.cross('p1','npc',1,'receipt').leg,1);assert.equal(consumes,1);
 assert.deepEqual(api.read('p1','npc').at,B);
});
