'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const Q=require('../void-runner/ncz-quarters.js'),A=require('../void-runner/npc-areas.js'),E=require('../void-runner/npc-escort.js');
const city=require('../void-runner/neochinatown.js'),{blocked}=require('../void-runner/exploration-controller.js');
const {createDestinationCollision}=require('../void-runner/ncz-npc-destination.js');
// Geometry-only audit. A lane rectangle is not Babylon scene/ground attestation.
// These baseline classifications must be reviewed with any authored connector change;
// never use this matrix as actor-specific or renderer travel authorization.
const clear=new Set(['freight-entry:foot>industrial','freight-rail:foot>industrial','freight-rail:foot>industrial-rail']);
const routes=Q.LANES.filter(l=>{const g=Q.gate(l.gate);return l.kind==='foot'&&!g.shut&&g.ends.lo?.quarter&&g.ends.hi?.quarter&&g.ends.lo.quarter!==g.ends.hi.quarter;})
 .flatMap(l=>['lo','hi'].map(end=>({l,end,g:Q.gate(l.gate)})));
test('canonical approach audit covers all current directional foot routes',()=>assert.equal(routes.length,16));
for(const {l,end,g} of routes){
 const quarter=g.ends[end].quarter,key=l.key+'>'+quarter;
 test('canonical destination approach: '+key,()=>{
  const area=E.areaOfQuarter(quarter),entry=E.linkById('gate:'+l.key).ends[area].ahead;
  const mid={x:l.mid[0],z:l.mid[1]},door=l.doors[end],solids=Q.solids(quarter),scope={quarter,solids};
  const check=createDestinationCollision({Q,layoutFor:q=>city.layout('street',q),collision:blocked});
  assert.equal(A.check(entry,area).ok,true);
  assert.equal(A.areaOf(entry,area),area);
  assert.ok(Number.isFinite(A.groundY(entry,area)));
  assert.equal(check(door.x,door.z,scope),true);
  solids.find(s=>s.id===door.id).open=true;
  const n=Math.ceil(Math.hypot(entry.x-mid.x,entry.z-mid.z)/.1);
  let collisionGaps=0,groundGaps=0;
  for(let i=0;i<=n;i++){
   const x=mid.x+(entry.x-mid.x)*i/n,z=mid.z+(entry.z-mid.z)*i/n;
   if(check(x,z,scope)!==false)collisionGaps++;
   const inside=x>=l.rect[0]&&x<=l.rect[1]&&z>=l.rect[2]&&z<=l.rect[3];
   const at=A.check({x,z},area);
   if(!inside&&(!at.ok||at.area!==area||!Number.isFinite(A.groundY({x,z},area))))groundGaps++;
  }
  assert.equal(collisionGaps>0,key==='freight-entry:foot>oldtown','review the actual canonical straight approach, not the short exit goal');
  assert.equal(groundGaps===0,clear.has(key),'review pedestrian connector eligibility before enabling this direction');
  solids.find(s=>s.id===door.id).open=false;
  assert.equal(check(door.x,door.z,scope),true);
 });
}
