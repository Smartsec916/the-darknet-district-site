const test=require('node:test'),assert=require('node:assert/strict');
const M=require('../void-runner/modules.js'),S=require('../void-runner/main-story.js'),Z=require('../void-runner/zones.js');
const MC=require('../void-runner/mission-content.js'),E=require('../void-runner/exploration-controller.js');
const mission=S.M009,loc=mission.apartments.find(a=>a.id==='facility');
const floor=()=>M.layout({loc,id:loc.id,mission:mission.id});

test('M009 preserves the original entrance, server panel and 20-second objective',()=>{
 assert.deepEqual(M.problems(loc),[]);
 assert.deepEqual(Z.combatProblems(mission,{types:M.inventory().types}),[]);
 const d=floor(),step=mission.objectives.find(o=>o.id==='advanced-hack');
 assert.equal(loc.entry,'maint.s0');
 assert.equal(step.hold,20);assert.ok(step.stay);
 assert.deepEqual(d.interactions.find(i=>i.ap===step.ap).position,[601.85,1.4,601.16]);
 for(const room of ['records','stores'])assert.ok(d.cluster.doors.some(r=>r.id.includes('lobby.')&&r.id.includes(room+'.')&&!r.locked));
});

test('M009 patrol crosses both thresholds for multiple laps without sticking to door frames',()=>{
 for(const hz of [10,24,30,60,120]){
  const d=floor(),l=d.cluster.mods.find(m=>m.id==='lobby'),g=mission.combat.armed.find(a=>a.id==='lobby-guard');
  assert.equal(g.figure,'robot');
  const world=([x,z])=>({x:l.cx+x,z:l.cz+z});
  const start=world([g.x,g.z]),e=Z.enemy(g,{...start,route:[start,...g.route.map(world)]});
  const panels=d.cluster.doors.map(rec=>[rec,d.solids.find(s=>s.door===rec.id)]);
  const visits=[];let stall=0,roomTime=0;
  for(let i=0;i<64*hz;i++){
   for(const [rec,solid] of panels)solid.open=M.doorWanted(rec,null,[e],1.28,rec.id.includes('lobby.')&&rec.tg[0]!==0 ? .82 : undefined);
   const x=e.x,z=e.z;
   Z.step(e,null,1/hz,{blocked:(x,z)=>E.blocked(x,z,d)});
   stall=Math.hypot(e.x-x,e.z-z)<.001?stall+1:0;
   assert.ok(stall<hz,'stalled at '+e.x+', '+e.z+' at '+hz+' Hz');
   const side=e.x<l.cx-3.5?'west':e.x>l.cx+3.5?'east':'';
   if(side){roomTime++;if(visits.at(-1)!==side)visits.push(side);}
   else if(roomTime){assert.ok(roomTime>=2.5*hz,'time in side room at '+hz+' Hz');roomTime=0;}
  }
  assert.deepEqual(visits.slice(0,5),['west','east','west','east','west']);
 }
});

test('an exported stock facility updates once, without overwriting an edited route or floor',()=>{
 const old=structuredClone(mission);
 old.apartments[0].modules=old.apartments[0].modules.filter(p=>!['records','stores'].includes(p.id));
 Object.assign(old.combat.armed[0],{figure:'security',x:-2,z:0,yaw:1.57,route:[[2,0]]});
 const legacy={id:S.TREE_ID,missions:[old]};
 const restored=MC.storyTrees([legacy]).find(t=>t.id===S.TREE_ID).missions.find(m=>m.id===mission.id);
 assert.deepEqual(restored.combat,mission.combat);
 assert.deepEqual(restored.apartments,mission.apartments);
 assert.equal(old.apartments[0].modules.length,5);
 for(const edit of [m=>m.combat.armed[0].route=[[1,0]],m=>m.apartments[0].modules[0].rot=1]){
  const custom=structuredClone(legacy);edit(custom.missions[0]);
  const before=structuredClone(custom);assert.equal(S.refreshFacility(custom),0);assert.deepEqual(custom,before);
 }
 assert.equal(S.refreshFacility(legacy),1);assert.equal(S.refreshFacility(legacy),0);
});
