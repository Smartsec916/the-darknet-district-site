'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {createReturnTools}=require('../void-runner/npc-return.js');

// Exercise the actual mounted actor adapter with neutral scene fixtures, not
// a second implementation of its movement or priority logic.
const source=readFileSync(require.resolve('../void-runner/npc-made.js'),'utf8');
const start=source.indexOf('  function step(p,dt,cam)');
const end=source.indexOf('  function sync(){',start);
assert.ok(start>=0&&end>start,'mounted actor step boundary not found');
const stepSource=source.slice(start,end);
const pinSource=source.slice(source.indexOf('  function gatePinned(p){'),start);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
function fixture({shift={x:10,z:20},path=false,scene='street',retreatStep,pinned=false,enabled=true,nodeDisposed=false}={}){
 const area='avenue',from={x:0,z:0},to={x:2,z:0};
 const local=q=>({x:q.x-shift.x,z:q.z-shift.z});
 const world=q=>({x:q.x+shift.x,z:q.z+shift.z});
 const safe=q=>Number.isFinite(q.x)&&Number.isFinite(q.z)&&!(q.x>.9&&q.x<1.1&&q.z<1);
 const A={CLEAR:.3,get:id=>id===area?{}:null,check:(q,id)=>({ok:id===area&&safe(q),area:id}),
  leg:(a,b)=>Array.from({length:101},(_,i)=>({x:a.x+(b.x-a.x)*i/100,z:a.z+(b.z-a.z)*i/100})).every(safe)?[]:['blocked']};
 const E={walkRoute:(a,b)=>[{x:a.x,z:1.5},{x:b.x,z:1.5},b]};
 const plan={key:'routine',area,why:path?'path':'stay',mode:path?'path':'stay',...local(to),points:[local(to)],actions:['idle']};
 let current=plan,talking=false,pose=null,routineCalls=0;
 const position={...local(from),y:0,set(x,y,z){Object.assign(this,{x,y,z});}};
 const p={id:'fixture',node:{position,rotation:{y:0},isEnabled:()=>enabled,isDisposed:()=>nodeDisposed,setEnabled(){}},s:{...local(from),yaw:0},y:0,key:'social:fixture',plan:{key:'social:fixture',social:true,area,mode:'escort'},esc:{key:'social:fixture',st:{}},c:{}};
 const mountedSession={},mountedUser={},originalNode=p.node;let currentSession=mountedSession,currentUser=mountedUser;
 const root={VoidNPCReturn:createReturnTools(A,E),VoidLiveContent:{socialPose:()=>pose},VoidGateTransit:{actorRetreatStep:retreatStep,actorGatePinned:(id,n)=>pinned&&id===p.id&&n===originalNode}};
 const deps={root,sourceOwnership:null,where:{scene},disposed:false,mountedSession,mountedUser,sessionNow:()=>currentSession,userNow:()=>currentUser,scenePlan:x=>x,planOf:()=>current,HERE:new Set([area]),chatting:()=>talking?p.id:null,me:()=>null,Ar:{leg:(a,b)=>A.leg(world(a),world(b))},inView:()=>false,seenAt:()=>false,yAt:()=>0,shift,cfg:{speed:1,showRadius:100},SP:{routineStep(s){routineCalls++;s.clip='idle';}},rnd:()=>.5,companionPlan:(p,plan)=>plan,items:new Map(),escTick:()=>{throw Error('unexpected escort');},animRadius:50,NPX:()=>({crowdClips:()=>['idle','talk']})};
 const step=new Function(...Object.keys(deps),pinSource+stepSource+'\nreturn step;')(...Object.values(deps));
 return {p,A,plan,to,world,tick:()=>step(p,.05,null),talk:v=>{talking=v;},pose:v=>{pose=v;},setPlan:v=>{current=v;},routineCalls:()=>routineCalls,switchSession:()=>{currentSession={};},switchUser:()=>{currentUser={};},replaceNode:()=>{p.node={...p.node};}};
}
test('mounted adapter walks after social travel, in shifted coordinates, for stay and path routines',()=>{
 for(const path of [false,true]){
  const f=fixture({path});let total=0;
  for(let i=0;i<400;i++){
   const old=f.world(f.p.s);f.tick();const next=f.world(f.p.s),step=dist(old,next);
   assert.ok(step<=.05000001,'mounted actor jumped');assert.equal(f.A.leg(old,next).length,0);
   assert.ok(dist(f.world(f.p.node.position),next)<1e-8,'render node did not follow actor');
   total+=step;if(!f.p.returnJourney)break;
  }
  assert.ok(total>3,'did not walk around obstacle');assert.ok(dist(f.world(f.p.s),f.to)<=.025);assert.equal(f.p.returnJourney,null);
  assert.equal(f.routineCalls(),0);f.tick();assert.equal(f.routineCalls(),1);
 }
});
test('mounted adapter stops during chat and social pose, then resumes without relocation',()=>{
 const f=fixture();f.tick();const pos=f.world(f.p.s);
 f.talk(true);for(let i=0;i<10;i++)f.tick();assert.ok(dist(f.world(f.p.s),pos)<1e-8);
 f.talk(false);f.pose('talk');for(let i=0;i<10;i++)f.tick();assert.ok(dist(f.world(f.p.s),pos)<1e-8);
 f.pose(null);f.tick();assert.ok(dist(f.world(f.p.s),pos)>0);assert.ok(dist(f.world(f.p.s),pos)<=.05000001);
});
test('mounted adapter relinquishes ordinary return on a new priority plan',()=>{
 const f=fixture();f.tick();assert.ok(f.p.returnJourney);
 f.setPlan({...f.plan,key:'mission:fixture',why:'mission',x:f.p.s.x,z:f.p.s.z});
 f.tick();assert.equal(f.p.returnJourney,null);assert.equal(f.routineCalls(),1);
});
test('mounted adapter does not seize a taxi escort on the routine transition',()=>{
 const f=fixture();f.p.esc.st.ride='in-cab';f.tick();assert.equal(f.p.returnJourney,undefined);assert.equal(f.routineCalls(),1);
});

test('mounted adapter grants street retreat precedence without affecting other scenes',()=>{
 let calls=0;
 const retreatStep=(id,pos,dt,speed)=>{calls++;assert.equal(id,'fixture');assert.equal(dt,.05);assert.equal(speed,1);return {x:pos.x,z:pos.z+.05,yaw:0,clip:'walk'};};
 const street=fixture({retreatStep,pinned:true});street.tick();assert.equal(calls,1);assert.equal(street.p.s.clip,'walk');assert.equal(street.p.s.z,-19.95);assert.equal(street.p.node.position.z,street.p.s.z);assert.equal(street.routineCalls(),0);assert.equal(street.p.returnJourney,undefined);
 const interior=fixture({scene:'interior',retreatStep});interior.tick();assert.equal(calls,1);assert.ok(interior.p.returnJourney);
});

test('checkpoint pin prevents routine relocation or distance culling until recovery releases it',()=>{
 const f=fixture({pinned:true});
 const pos={...f.p.node.position};
 f.setPlan({...f.plan,key:'changed',why:'mission',x:100,z:100});
 f.tick();assert.equal(f.routineCalls(),0);assert.equal(f.p.node.position.x,pos.x);assert.equal(f.p.node.position.z,pos.z);
 assert.equal(f.p.s.clip,'idle');
});
test('physical retreat still takes priority over a checkpoint pin',()=>{
 const f=fixture({pinned:true,retreatStep:(id,pos)=>({x:pos.x,z:pos.z+.05,yaw:0,clip:'walk'})});
 f.tick();assert.equal(f.p.s.clip,'walk');assert.equal(f.p.s.z,-19.95);
 assert.equal(f.routineCalls(),0);
});

// A controller receipt must belong to this exact active mounted adapter.
for(const change of ['switchSession','switchUser','replaceNode'])test('checkpoint retreat is not applied after '+change,()=>{
 let calls=0;const f=fixture({pinned:true,retreatStep:(id,pos)=>{calls++;return {x:pos.x,z:pos.z+.12,clip:'walk'};}});
 const before={...f.p.node.position};f[change]();f.tick();assert.equal(calls,0);assert.ok(dist(f.p.node.position,before)<=.05000001,'stale retreat moved the actor');
});
for(const status of ['disabled','disposed'])test('checkpoint retreat does not move a '+status+' node',()=>{
 let calls=0;const f=fixture({pinned:true,enabled:status!=='disabled',nodeDisposed:status==='disposed',retreatStep:(id,pos)=>{calls++;return {x:pos.x,z:pos.z+.05,clip:'walk'};}});
 const before={...f.p.node.position};f.tick();assert.equal(calls,0);assert.equal(f.p.node.position.x,before.x);assert.equal(f.p.node.position.z,before.z);
});
