'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {createDestinationCollision}=require('../void-runner/ncz-npc-destination.js');
const {blocked}=require('../void-runner/exploration-controller.js');
const door={id:'gate-north-foot-hi',gate:'north',door:true,open:false,position:[1,1,0],size:[.3,2,2]};
const wall={id:'gate-north-wall',gate:'north',position:[1,1,3],size:[.3,2,2]};
const copy=s=>({...s,position:[...s.position],size:[...s.size]});
function fixture(){
 const authored=[door,wall].map(copy),live=authored.map(copy);
 const layout={area:'street',quarter:'avenue',bounds:[10,10],solids:authored.map(copy)};
 const Q={valid:q=>q==='avenue',inQuarter:(q,x,z)=>q==='avenue'&&x>=0&&x<=8&&Math.abs(z)<=8,solids:()=>authored.map(copy)};
 const scope={quarter:'avenue',solids:live};
 const check=createDestinationCollision({Q,layoutFor:()=>layout,collision:blocked});
 return {check,scope,layout,live,Q};
}
test('private open/closed gate state replaces only the matching authored door',()=>{
 const f=fixture();assert.equal(f.check(1,0,f.scope),true);
 f.live[0].open=true;assert.equal(f.check(1,0,f.scope),false);
 assert.equal(f.layout.solids[0].open,false);
 assert.equal(f.check(1,3,f.scope),true);
 f.live[0].open=false;assert.equal(f.check(1,0,f.scope),true);
});
test('non-gate authored obstacle remains in the destination collision map',()=>{
 const f=fixture();f.live[0].open=true;
 f.layout.solids.push({id:'street-prop',position:[1,1,0],size:[.4,2,.4]});
 assert.equal(f.check(1,0,f.scope),true);
});
test('wrong quarter, absent bounds, and points outside destination region fail closed',()=>{
 const f=fixture();f.live[0].open=true;
 assert.equal(f.check(-1,0,f.scope),true);
 assert.equal(f.check(1,0,{...f.scope,quarter:'oldtown'}),true);
 f.layout.quarter='oldtown';assert.equal(f.check(1,0,f.scope),true);
 f.layout.quarter='avenue';delete f.layout.bounds;assert.equal(f.check(1,0,f.scope),true);
});
test('missing, duplicate or altered private gate geometry cannot authorize movement',()=>{
 const f=fixture();f.live[0].open=true;
 assert.equal(f.check(1,0,{...f.scope,solids:[f.live[0]]}),true);
 assert.equal(f.check(1,0,{...f.scope,solids:[f.live[0],f.live[0]]}),true);
 f.live[0].position[0]=2;assert.equal(f.check(1,0,f.scope),true);
 f.live[0].position[0]=1;f.live[1].open=true;assert.equal(f.check(1,0,f.scope),true);
});
test('missing or stale authored gate copy and malformed geometry fail closed',()=>{
 const f=fixture();f.live[0].open=true;
 f.layout.solids.pop();assert.equal(f.check(1,0,f.scope),true);
 f.layout.solids.push(copy(wall));f.layout.solids[0].size[0]=.1;
 assert.equal(f.check(1,0,f.scope),true);
 f.layout.solids[0]=copy(door);f.layout.solids.push({id:'invalid',position:[NaN,1,0],size:[1,1,1]});
 assert.equal(f.check(1,0,f.scope),true);
});
test('throwing or non-boolean collision result never allows a step',()=>{
 const f=fixture();f.live[0].open=true;
 for(const collision of [()=>{throw Error('collision failed');},()=>undefined,()=>0]){
  const check=createDestinationCollision({Q:f.Q,layoutFor:()=>f.layout,collision});
  assert.equal(check(1,0,f.scope),true);
 }
 assert.equal(f.check(NaN,0,f.scope),true);
});


test('isolated bounded sweep detects corner clipping between free endpoints and rechecks private doors',()=>{
 const f=fixture(),{blockedSegment}=require('../void-runner/exploration-controller.js');
 f.live[0].open=true;
 // Expanded prop corner at (2.5,2.5): both endpoints outside, midpoint inside.
 f.layout.solids.push({id:'corner-prop',position:[3,1,3],size:[.24,2,.24]});
 const check=createDestinationCollision({Q:f.Q,layoutFor:()=>f.layout,collision:blocked,sweep:blockedSegment});
 const a={x:2.48,z:2.54},b={x:2.54,z:2.48};
 assert.equal(check(a.x,a.z,f.scope),false);assert.equal(check(b.x,b.z,f.scope),false);
 assert.equal(check.segment(a,b,f.scope),true);
 assert.equal(check.segment({x:.97,z:0},{x:1.03,z:0},f.scope),false);
 f.live[0].open=false;
 assert.equal(check.segment({x:.97,z:0},{x:1.03,z:0},f.scope),true);
});
test('isolated sweep denies a door or geometry change during validation and missing sweep',()=>{
 const f=fixture(),{blockedSegment}=require('../void-runner/exploration-controller.js');
 f.live[0].open=true;
 const a={x:.97,z:0},b={x:1.03,z:0};
 assert.equal(f.check.segment(a,b,f.scope),true);
 const check=createDestinationCollision({Q:f.Q,layoutFor:()=>f.layout,collision:blocked,
  sweep:(from,to,loc)=>{const result=blockedSegment(from,to,loc);f.live[0].open=false;return result;}});
 assert.equal(check.segment(a,b,f.scope),true);
 f.live[0].open=true;
 const safe=createDestinationCollision({Q:f.Q,layoutFor:()=>f.layout,collision:blocked,sweep:blockedSegment});
 assert.equal(safe.segment(a,b,f.scope),false);
 assert.equal(safe.segment(a,{x:1.3,z:0},f.scope),true);
 assert.equal(safe.segment(a,{x:NaN,z:0},f.scope),true);
});


test('isolated point clearance rejects a private door closing during the collision callback',()=>{
 const f=fixture();f.live[0].open=true;
 const check=createDestinationCollision({Q:f.Q,layoutFor:()=>f.layout,
  collision:(x,z,loc)=>{const result=blocked(x,z,loc);f.live[0].open=false;return result;}});
 assert.equal(check(1,0,f.scope),true);
 f.live[0].open=true;
 assert.equal(f.check(1,0,f.scope),false);
});
test('isolated point clearance rejects a newly authored obstruction during the collision callback',()=>{
 const f=fixture();f.live[0].open=true;
 const check=createDestinationCollision({Q:f.Q,layoutFor:()=>f.layout,
  collision:(x,z,loc)=>{const result=blocked(x,z,loc);f.layout.solids.push({id:'new-prop',position:[1,1,0],size:[1,1,1]});return result;}});
 assert.equal(check(1,0,f.scope),true);
 assert.equal(f.check(1,0,f.scope),true);
});
test('isolated point clearance rejects replacement private gate solids during collision callback',()=>{
 const f=fixture();f.live[0].open=true;
 const check=createDestinationCollision({Q:f.Q,layoutFor:()=>f.layout,
  collision:(x,z,loc)=>{const result=blocked(x,z,loc);f.scope.solids=f.live.map(copy);return result;}});
 assert.equal(check(1,0,f.scope),true);
 assert.equal(f.check(1,0,f.scope),false);
});

 // Exercise the real authored quarter layouts, not just the small synthetic fixture.
 const Q=require('../void-runner/ncz-quarters.js');
 const city=require('../void-runner/neochinatown.js');
 const routes=Q.GATES.filter(g=>!g.shut&&g.ends.lo?.quarter&&g.ends.hi?.quarter&&g.ends.lo.quarter!==g.ends.hi.quarter)
  .flatMap(g=>Q.lanesOf(g.id).filter(l=>l.kind==='foot').flatMap(l=>['lo','hi'].map(end=>({g,l,end}))));
 test('authored inter-quarter foot routes include both directions of the current eight lanes',()=>{
  assert.ok(routes.length>=16);
 });
 for(const {g,l,end} of routes){
  const quarter=g.ends[end].quarter;
  test('authored destination collision: '+l.key+' into '+quarter,()=>{
   const layout=city.layout('street',quarter),solids=Q.solids(quarter),door=l.doors[end],scope={quarter,solids};
   const check=createDestinationCollision({Q,layoutFor:q=>city.layout('street',q),collision:blocked});
   assert.equal(check(door.x,door.z,scope),true,'closed exit must block');
   const gateDoor=solids.find(s=>s.id===door.id);
   assert.ok(gateDoor);
   gateDoor.open=true;
   const sign=end==='lo'?-1:1,x=door.x+(g.axis==='x'?1.1*sign:0),z=door.z+(g.axis==='z'?1.1*sign:0);
   const n=Math.ceil(Math.hypot(x-l.mid[0],z-l.mid[1])/.12);
   for(let i=0;i<=n;i++){
    const px=l.mid[0]+(x-l.mid[0])*i/n,pz=l.mid[1]+(z-l.mid[1])*i/n;
    assert.equal(check(px,pz,scope),false,'blocked authored exit sample '+i+' of '+n);
   }
   const far=l.doors[end==='lo'?'hi':'lo'];
   assert.equal(check(far.x,far.z,scope),true,'far door must stay shut');
   assert.equal(layout.solids.find(s=>s.id===door.id).open,false,'authored layout must remain unchanged');
   gateDoor.open=false;
   assert.equal(check(door.x,door.z,scope),true,'reclosed exit must block');
  });
  // Exercise continuous collision clearance, not only discrete point samples.
  test('authored destination bounded sweep: '+l.key+' into '+quarter,()=>{
   const {blockedSegment}=require('../void-runner/exploration-controller.js');
   const solids=Q.solids(quarter),door=l.doors[end],scope={quarter,solids};
   const check=createDestinationCollision({Q,layoutFor:q=>city.layout('street',q),collision:blocked,sweep:blockedSegment});
   const gateDoor=solids.find(s=>s.id===door.id);
   assert.ok(gateDoor);
   const sign=end==='lo'?-1:1;
   const start={x:l.mid[0],z:l.mid[1]};
   const goal={x:door.x+(g.axis==='x'?1.1*sign:0),z:door.z+(g.axis==='z'?1.1*sign:0)};
   const count=Math.ceil(Math.hypot(goal.x-start.x,goal.z-start.z)/.1);
   assert.ok(count>1);
   assert.equal(check.segment({x:door.x,z:door.z},{x:door.x,z:door.z},scope),true,'closed exit must deny a sweep');
   gateDoor.open=true;
   let previous=start;
   for(let i=1;i<=count;i++){
    const next={x:start.x+(goal.x-start.x)*i/count,z:start.z+(goal.z-start.z)*i/count};
    assert.ok(Math.hypot(next.x-previous.x,next.z-previous.z)<=.100001);
    assert.equal(check.segment(previous,next,scope),false,'blocked authored exit segment '+i+' of '+count);
    previous=next;
   }
   const far=l.doors[end==='lo'?'hi':'lo'];
   assert.equal(check.segment({x:far.x,z:far.z},{x:far.x,z:far.z},scope),true,'opposite door must remain closed');
   gateDoor.open=false;
   assert.equal(check.segment({x:door.x,z:door.z},{x:door.x,z:door.z},scope),true,'reclosed exit must deny a sweep');
  });

 }
