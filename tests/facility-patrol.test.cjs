const test=require('node:test'),assert=require('node:assert/strict');
const M=require('../void-runner/modules.js'),S=require('../void-runner/main-story.js'),Z=require('../void-runner/zones.js');
const E=require('../void-runner/exploration-controller.js');
const mission=S.M009,loc=mission.apartments.find(a=>a.id==='facility');
const floor=()=>M.layout({loc,id:loc.id,mission:mission.id});

test('M009 preserves the original entrance, server panel and 20-second objective',()=>{
 assert.deepEqual(M.problems(loc),[]);
 assert.deepEqual(Z.combatProblems(mission,{types:M.inventory().types}),[]);
 const d=floor(),step=mission.objectives.find(o=>o.id==='advanced-hack');
 assert.equal(loc.entry,'maint.s0');
 assert.equal(step.hold,20);assert.ok(step.stay);
 assert.deepEqual(d.interactions.find(i=>i.ap===step.ap).position,[600.85,1.4,602.16]);
 for(const room of ['west','east'])assert.ok(d.cluster.doors.some(r=>r.id.includes('lobby.')&&r.id.includes(room+'.')&&!r.locked));
});

test('M009 patrol crosses both thresholds for multiple laps without sticking to door frames',()=>{
 for(const hz of [10,24,30,60,120]){
  const d=floor(),l=d.cluster.mods.find(m=>m.id==='lobby'),g=mission.combat.armed.find(a=>a.id==='lobby-guard');
  assert.equal(g.figure,'robot');
  const world=([x,z])=>({x:l.cx+x,z:l.cz+z});
  const start=world([g.x,g.z]),e=Z.enemy(g,{...start,route:[start,...g.route.map(world)]});
  const panels=d.cluster.doors.map(rec=>[rec,d.solids.find(s=>s.door===rec.id)]);
  const visits=[];let stall=0,roomTime=0;
  for(let i=0;i<130*hz;i++){
   for(const [rec,solid] of panels)solid.open=M.doorWanted(rec,null,[e],2.2);
   const x=e.x,z=e.z;
   Z.step(e,null,1/hz,{blocked:(x,z)=>E.blocked(x,z,d)});
   stall=Math.hypot(e.x-x,e.z-z)<.001?stall+1:0;
   assert.ok(stall<hz,'stalled at '+e.x+', '+e.z+' at '+hz+' Hz');
   const side=e.x<l.cx-3.5?'west':e.x>l.cx+3.5?'east':'';
   if(side){roomTime++;if(visits.at(-1)!==side)visits.push(side);}
   else if(roomTime){assert.ok(roomTime>=2.5*hz,'time in side room at '+hz+' Hz');roomTime=0;}
  }
  assert.deepEqual(visits.slice(0,5),['east','west','east','west','east']);
 }
});
