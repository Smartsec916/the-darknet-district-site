'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const Q=require('../void-runner/ncz-quarters.js'),areas=require('../void-runner/npc-areas.js'),escort=require('../void-runner/npc-escort.js');
const city=require('../void-runner/neochinatown.js'),{blocked:collision}=require('../void-runner/exploration-controller.js');
const {createDestinationCollision,createDestinationApproach}=require('../void-runner/ncz-npc-destination.js');
const blocked=createDestinationCollision({Q,layoutFor:q=>city.layout('street',q),collision});
const routes=Q.LANES.filter(l=>{const g=Q.gate(l.gate);return l.kind==='foot'&&!g.shut&&g.ends.lo?.quarter&&g.ends.hi?.quarter&&g.ends.lo.quarter!==g.ends.hi.quarter;})
 .flatMap(l=>['lo','hi'].map(end=>({l,end,g:Q.gate(l.gate)})));
function setup({l,end,g}){
 const to=g.ends[end].quarter,from=g.ends[end==='lo'?'hi':'lo'].quarter,area=escort.areaOfQuarter(to),scope={from,to,lane:l.key,link:'gate:'+l.key};
 const entry=escort.linkById(scope.link).ends[area].ahead,solids=Q.solids(to),door=solids.find(s=>s.id===l.doors[end].id);
 door.open=true;
 // Deliberately simulated ground evidence; not actual Babylon attestation.
 const groundAt=s=>s.expected??areas.groundY(entry,area);
 const plan=(fn=groundAt,sc=scope,collisionCheck=blocked,crossingClear=()=>true,quarterApi=Q,escortApi=escort)=>createDestinationApproach({Q:quarterApi,areas,escort:escortApi,blocked:collisionCheck,groundAt:fn,crossingClear})(sc,solids);
 return {to,area,scope,entry,solids,door,groundAt,plan};
}
test('canonical preflight route matrix covers all directions',()=>assert.equal(routes.length,16));
for(const r of routes){
 const key=r.l.key+'>'+r.g.ends[r.end].quarter;
 test('canonical preflight: '+key,()=>{
  const t=setup(r),p=t.plan();
  assert.ok(p);
  assert.deepEqual(p.entry,t.entry);
  assert.ok(Object.isFrozen(p)&&Object.isFrozen(p.entry)&&Object.isFrozen(p.samples)&&p.samples.every(Object.isFrozen));
  assert.equal(p.samples[0].kind,'lane');assert.equal(p.samples.at(-1).kind,'walk');
  assert.equal(p.samples.some(s=>s.kind==='connector'),!key.startsWith('freight'));
  assert.ok(p.samples.every((s,i)=>Number.isFinite(s.y)&&(!i||Math.hypot(s.x-p.samples[i-1].x,s.z-p.samples[i-1].z)<=.100001)));
  t.door.open=false;assert.equal(t.plan(),null);
 });
}
const freight=routes.find(r=>r.l.key==='freight-entry:foot'&&r.end==='hi');
test('Freight clears the jamb before crossing to the Old Town pavement',()=>{
 const t=setup(freight),p=t.plan(),cross=p.samples.filter(s=>s.kind==='crossing');
 assert.ok(cross.length>10);
 assert.ok(cross.every(s=>s.x<=14.2&&s.x>13&&(s.z===-118.5||s.x===14.2)));
 assert.ok(cross.some(s=>s.y===0)&&cross.some(s=>s.y===.18));
 for(const s of cross)assert.equal(areas.check(s,t.area).ok,false);
 assert.equal(areas.check(t.entry,t.area).ok,true);
});
test('Freight requires traffic clearance, physical ground and collision clearance through the turn',()=>{
 const t=setup(freight);
 for(const clear of [null,()=>false,()=>undefined,()=>{throw Error('traffic unavailable')},s=>s.point.z>=-119])
  assert.equal(t.plan(t.groundAt,t.scope,blocked,clear),null);
 assert.equal(t.plan(s=>s.kind==='crossing'?null:t.groundAt(s)),null);
 assert.equal(t.plan((s)=>t.groundAt(s),t.scope,(x,z,c)=>x===14.2&&z<-119||blocked(x,z,c)),null);
 assert.equal(t.plan(s=>{if(s.kind==='crossing')t.door.open=false;return t.groundAt(s)}),null);
});
const ordinary=routes.find(r=>r.l.key==='north:foot-w'&&r.end==='lo');
test('connector preflight denies missing physical-ground evidence',()=>{
 const t=setup(ordinary);assert.equal(t.plan(s=>s.kind==='connector'?null:t.groundAt(s)),null);
 assert.equal(t.plan(()=>undefined),null);
});
test('connector preflight rejects implausible ground heights',()=>{
 const t=setup(ordinary);assert.equal(t.plan(s=>s.kind==='lane'?.18:t.groundAt(s)),null);
 assert.equal(t.plan(s=>s.kind==='connector'?2:t.groundAt(s)),null);
});
test('connector preflight rejects door closure during ground observation',()=>{
 const t=setup(ordinary);assert.equal(t.plan(s=>{t.door.open=false;return t.groundAt(s);}),null);
});
test('connector preflight rejects changed scope and wrong route identity',()=>{
 const t=setup(ordinary);assert.equal(t.plan(t.groundAt,{...t.scope,link:'gate:wrong'}),null);
 assert.equal(t.plan(s=>{t.scope.to='outskirts';return t.groundAt(s);}),null);
});
test('connector preflight does not change authored ordinary placement policy',()=>{
 const t=setup(ordinary),p=t.plan();assert.ok(p);
 for(const s of p.samples.filter(s=>s.kind==='connector'))assert.equal(areas.check(s,t.area).ok,false);
});

test('preflight denies a door closed by the first collision callback before observing ground',()=>{
 const t=setup(ordinary);let observed=0;
 assert.equal(t.plan(s=>{observed++;t.door.open=true;return t.groundAt(s);},t.scope,(x,z,c)=>{const result=blocked(x,z,c);t.door.open=false;return result;}),null);
 assert.equal(observed,0);
});
for(const mutation of ['door','scope'])test('preflight rejects '+mutation+' change during final collision callback',()=>{
 const t=setup(ordinary);let observedEntry=false,changed=false;
 const result=t.plan(s=>{if(s.point.x===t.entry.x&&s.point.z===t.entry.z)observedEntry=true;return t.groundAt(s);},t.scope,(x,z,c)=>{
  const result=blocked(x,z,c);
  if(observedEntry&&x===t.entry.x&&z===t.entry.z){changed=true;if(mutation==='door')t.door.open=false;else t.scope.to='outskirts';}
  return result;
 });
 assert.equal(changed,true);assert.equal(result,null);
});

test('Freight rejects traffic revoked during the last crossing ground callback',()=>{
 const t=setup(freight),last=t.plan().samples.filter(s=>s.kind==='crossing').at(-1);let clear=true,changed=false;
 const p=t.plan(s=>{if(s.point.x===last.x&&s.point.z===last.z){clear=false;changed=true;}return t.groundAt(s);},t.scope,blocked,()=>clear);
 assert.equal(changed,true);assert.equal(p,null);
});
test('Freight rejects traffic revoked during the last crossing collision callback',()=>{
 const t=setup(freight),last=t.plan().samples.filter(s=>s.kind==='crossing').at(-1);let clear=true,observed=false,changed=false;
 const p=t.plan(s=>{if(s.point.x===last.x&&s.point.z===last.z)observed=true;return t.groundAt(s);},t.scope,(x,z,c)=>{
  const result=blocked(x,z,c);if(observed&&x===last.x&&z===last.z){clear=false;changed=true;}return result;
 },()=>clear);
 assert.equal(changed,true);assert.equal(p,null);
});
test('Freight rejects traffic revoked after reaching the scheduled pavement entry',()=>{
 const t=setup(freight);let clear=true,changed=false;
 const p=t.plan(s=>{if(s.point.x===t.entry.x&&s.point.z===t.entry.z){clear=false;changed=true;}return t.groundAt(s);},t.scope,blocked,()=>clear);
 assert.equal(changed,true);assert.equal(p,null);
});
test('Freight rejects door closure during traffic revalidation of the same probe',()=>{
 const t=setup(freight);let previous=null,changed=false;
 const p=t.plan(t.groundAt,t.scope,blocked,s=>{if(previous===s){t.door.open=false;changed=true;}previous=s;return true;});
 assert.equal(changed,true);assert.equal(p,null);
});
test('Freight rechecks earlier spatial crossing clearance before returning a plan',()=>{
 const t=setup(freight),first=t.plan().samples.find(s=>s.kind==='crossing');let revoked=false;
 const p=t.plan(s=>{if(s.point.x===t.entry.x&&s.point.z===t.entry.z)revoked=true;return t.groundAt(s);},t.scope,blocked,s=>!(revoked&&s.point.x===first.x&&s.point.z===first.z));
 assert.equal(revoked,true);assert.equal(p,null);
});

for(const mutation of ['closed gate','vehicle lane','changed destination','changed entry'])test('preflight rejects '+mutation+' during final segment verification',()=>{
 const t=setup(ordinary);let changed=false,entryObserved=false;
 const lane=Q.lane(t.scope.lane),gate=Q.gate(lane.gate);
 const q={...Q,lane:id=>id===lane.key&&changed&&mutation==='vehicle lane'?{...lane,kind:'vehicle'}:Q.lane(id),
  gate:id=>id===gate.id&&changed&&mutation==='closed gate'?{...gate,shut:true}:Q.gate(id),
  beyond:(g,from)=>changed&&mutation==='changed destination'?{quarter:'outskirts'}:Q.beyond(g,from)};
 // Use the actual lane's gate key rather than assuming the gate object has an id.
 q.gate=id=>id===lane.gate&&changed&&mutation==='closed gate'?{...gate,shut:true}:Q.gate(id);
 const e={...escort,linkById:id=>{const route=escort.linkById(id);return changed&&mutation==='changed entry'&&id===t.scope.link?
  {...route,ends:{...route.ends,[t.area]:{...route.ends[t.area],ahead:{...t.entry,x:t.entry.x+.1}}}}:route;}};
 const p=t.plan(s=>{if(s.point.x===t.entry.x&&s.point.z===t.entry.z)entryObserved=true;return t.groundAt(s);},t.scope,(x,z,c)=>{
  const result=blocked(x,z,c);if(entryObserved&&x===t.entry.x&&z===t.entry.z)changed=true;return result;
 },()=>true,q,e);
 assert.equal(changed,true);assert.equal(p,null);
 changed=false;assert.ok(t.plan(t.groundAt,t.scope,blocked,()=>true,q,e));
});


const {createDestinationApproachCursor,createDestinationApproachStepGround}=require('../void-runner/ncz-npc-destination.js');
const {blockedSegment}=require('../void-runner/exploration-controller.js');
const swept=createDestinationCollision({Q,layoutFor:q=>city.layout('street',q),collision,sweep:blockedSegment});
for(const end of ['lo','hi'])test('rail bounded destination approach and ownership revocation: '+end,()=>{
 const route=routes.find(r=>r.l.key==='freight-rail:foot'&&r.end===end);
 assert.ok(route);
 const t=setup(route),scope=Object.freeze({...t.scope}),plan=t.plan(t.groundAt,scope,swept);
 assert.ok(plan);
 const context={quarter:t.to,solids:t.solids};
 function mount(){
  const actor={},start=plan.samples[0];
  let pos={x:start.x,y:start.y,z:start.z},current=true,writes=0;
  const isCurrent=(s,a)=>current&&s===scope&&a===actor;
  const ground=createDestinationApproachStepGround({scope,plan,actor,groundAt:t.groundAt,isCurrent});
  const clear=req=>t.door.open===true&&swept.segment(req.from,req.point,context)===false;
  const cursor=createDestinationApproachCursor({scope,plan,actor,isCurrent,observe:()=>({identity:actor,...pos}),
   validateStep:req=>clear(req)?ground(req):null,
   move:req=>{
    if(!clear(req)||ground(req)!==req.target.y||!isCurrent(req.scope,req.actor))return false;
    assert.ok(Math.hypot(req.target.x-pos.x,req.target.z-pos.z)<=.032001);
    pos={...req.target};writes++;return true;
   }});
  assert.ok(cursor);
  return {cursor,get pos(){return pos;},get writes(){return writes;},setCurrent:v=>{current=v;}};
 }
 const m=mount();
 t.door.open=false;
 for(let i=0;i<4;i++)assert.equal(m.cursor.advance(.016,2),null);
 assert.equal(m.writes,0);assert.equal(m.cursor.status(),'moving');
 t.door.open=true;
 for(let i=0;i<512&&!m.cursor.arrived();i++)assert.ok(m.cursor.advance(.016,2));
 assert.equal(m.cursor.arrived(),true);assert.ok(m.writes>0);
 assert.equal(m.pos.x,t.entry.x);assert.equal(m.pos.z,t.entry.z);
 assert.equal(m.pos.y,t.groundAt({expected:null}));
 const revoked=mount();
 assert.ok(revoked.cursor.advance(.016,2));
 const before=revoked.pos,writes=revoked.writes;
 revoked.setCurrent(false);assert.equal(revoked.cursor.advance(.016,2),null);
 revoked.setCurrent(true);assert.equal(revoked.cursor.advance(.016,2),null);
 assert.equal(revoked.cursor.status(),'invalid');assert.equal(revoked.writes,writes);assert.equal(revoked.pos,before);
});
