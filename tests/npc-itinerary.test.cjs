/* Registered links and the authored schedule determine travel for all tiers. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const R=p=>path.join(__dirname,'..',p);
const P=require(R('void-runner/npc-paths.js')),A=require(R('void-runner/npc-areas.js'));
const REV='tea-host',CAT='street-cat';
const place=id=>{const p=A.places().find(q=>q.id===id);assert.ok(p,id);return {x:p.x,z:p.z};};
const stay=(from,to,id,extra)=>({from,to,mode:'stay',...place(id),yaw:0,actions:['idle'],...extra});

test('all tiers can use an authored schedule crossing when a route exists',()=>{
 const day=(tier,cross)=>({mode:'original',...(tier?{tier}:{}),schedule:[stay('08:00','12:00','laundry'),stay('12:00','14:00','oldtown-alley-mouth',cross?{cross:true}:{})]});
 for(const tier of [undefined,1,2,3]){
  assert.deepEqual(P.planProblems(REV,day(tier,true)),[]);
  const at=P.planNow(REV,{plan:day(tier,true),minute:13*60});
  const source=P.scheduledScenePlan(REV,at,new Set(['avenue']));
  const destination=P.scheduledScenePlan(REV,at,new Set(['oldtown']));
  assert.equal(source.area,'avenue');assert.equal(A.areaOf(source),'avenue');
  assert.equal(destination.area,'oldtown');assert.equal(A.areaOf(destination.entry),'oldtown');
  assert.deepEqual(destination.actions,['idle']);
 }
 assert.equal(P.planNow(REV,{plan:day(2,false),minute:13*60}).crossings,undefined,'crossing presentation is opt-in');
 const route=day(1,true),town=route.schedule[1];
 route.schedule[1]={mode:'path',from:town.from,to:town.to,cross:true,name:'夜の巡回 🌙',points:[{x:town.x,z:town.z,action:'idle',seconds:4},{x:town.x+.4,z:town.z,action:'idle',seconds:4}]};
 assert.deepEqual(P.planProblems(REV,route),[]);
 assert.equal(P.clean(route).schedule[1].name,'夜の巡回 🌙');
 const routed=P.scheduledScenePlan(REV,P.planNow(REV,{plan:route,minute:13*60}),new Set(['oldtown']));
 assert.equal(routed.mode,'path');assert.equal(A.areaOf(routed.entry),'oldtown');assert.deepEqual(routed.points,route.schedule[1].points);
 assert.match(P.planProblems(REV,{mode:'original',tier:2,schedule:[stay('08:00','12:00','laundry'),stay('12:00','14:00','corporate-boulevard',{cross:true})]}).join(' '),/cannot walk/);
 const catPlan={mode:'original',schedule:[{...stay('08:00','12:00','laundry'),actions:['cat-sit']},{...stay('12:00','14:00','district-hall',{cross:true}),actions:['cat-sit']}]};
 assert.deepEqual(P.planProblems(CAT,catPlan),[]);
 const indoors=P.planNow(CAT,{plan:catPlan,minute:13*60});
 assert.equal(indoors.area,'district');
 assert.ok(indoors.crossings.oldtown.entry&&indoors.crossings.oldtown.depart);
 assert.deepEqual(P.scheduledScenePlan(CAT,indoors,new Set(['oldtown'])).actions,['cat-look']);
 const sp=fs.readFileSync(R('void-runner/ncz-street-pair.js'),'utf8'),ed=fs.readFileSync(R('void-runner/npc-editor.js'),'utf8');
 assert.match(sp,/scenePlan/);assert.match(ed,/data-npc-tier-select/);assert.match(ed,/Walk through the gates/);
});

test('the walking routine follows its approach once then keeps the scheduled destination',()=>{
 const actor='tea-host',plan={mode:'original',schedule:[stay('08:00','12:00','laundry'),stay('12:00','14:00','oldtown-alley-mouth',{cross:true})]};
 const E=require('../void-runner/npc-escort'),S=require('../void-runner/ncz-street-pair');
 const projected=P.scheduledScenePlan(actor,P.planNow(actor,{plan,minute:13*60}),new Set(['oldtown']));
 assert.ok(Math.hypot(projected.entry.x-projected.x,projected.entry.z-projected.z)>1);
 const before={area:globalThis.VoidNPCAreas,escort:globalThis.VoidNPCEscort,paths:globalThis.VoidNPCPaths};
 Object.assign(globalThis,{VoidNPCAreas:A,VoidNPCEscort:E,VoidNPCPaths:P});
 try{
  const s={who:actor,mode:'plan-go',x:projected.entry.x,z:projected.entry.z,yaw:0};
  for(let i=0;i<3000;i++)S.routineStep(s,.1,()=>.5,S.config,{plan:projected});
  assert.equal(s.x,projected.x);assert.equal(s.z,projected.z);assert.equal(s.clip,'idle');
 }finally{Object.assign(globalThis,{VoidNPCAreas:before.area,VoidNPCEscort:before.escort,VoidNPCPaths:before.paths});}
});

/* Round trip over multiple registered area links, with an overnight dwell.
   This checks the existing schedule projection, not autonomous crossing or
   apartment access. No fabricated residential destination is needed. */
test('daily multi-link itinerary projects each directed link and returns across midnight',()=>{
 const E=require('../void-runner/npc-escort');
 const day={mode:'original',tier:2,schedule:[
  stay('08:00','12:00','laundry'),
  stay('12:00','18:00','district-hall',{cross:true}),
  stay('18:00','08:00','laundry',{cross:true})
 ]};
 const checkLeg=(minute,source,dest)=>{
  const before=JSON.stringify(day);
  const P0=P.planNow(REV,{plan:day,minute});
  assert.equal(P0.why,'schedule');
  assert.equal(P0.area,A.areaOf(dest));
  assert.equal(P0.tier,2);
  const legs=E.areaRoute(REV,{...source,area:A.areaOf(source)},{...dest,area:A.areaOf(dest)});
  assert.ok(legs&&legs.length>=2,'the District trip traverses more than one registered link');
  assert.equal(legs[0].a,A.areaOf(source));
  assert.equal(legs.at(-1).b,A.areaOf(dest));
  for(let i=0;i<legs.length;i++){
   const {link,a,b}=legs[i];
   if(i)assert.equal(legs[i-1].b,a,'directed legs are contiguous');
   assert.deepEqual(P0.crossings[a].depart,link.ends[a].wait);
    assert.equal(P0.crossings[a].via,link.id);
    assert.equal(P0.crossings[a].next,b);
   assert.deepEqual(P0.crossings[b].entry,link.ends[b].ahead);
   const departing=P.scheduledScenePlan(REV,P0,new Set([a]));
   assert.equal(departing.area,a);
   assert.equal(departing.mode,'stay');
   assert.deepEqual({x:departing.x,z:departing.z},{x:link.ends[a].wait.x,z:link.ends[a].wait.z});
  }
  const arriving=P.scheduledScenePlan(REV,P0,new Set([P0.area]));
  assert.equal(arriving.area,P0.area);
  assert.deepEqual(arriving.entry,legs.at(-1).link.ends[P0.area].ahead);
  assert.deepEqual({x:arriving.x,z:arriving.z},dest);
  assert.equal(JSON.stringify(day),before,'scene projection does not mutate the authored day');
  return P0;
 };
 const street=place('laundry'),inside=place('district-hall');
 checkLeg(13*60,street,inside);
 const evening=checkLeg(19*60,inside,street);
 const overnight=checkLeg(2*60,inside,street);
 assert.equal(evening.key,overnight.key,'midnight does not restart the same schedule block');
});

test('mission waiting takes precedence over a scheduled cross-area journey',()=>{
 const day={mode:'original',tier:3,schedule:[
  stay('08:00','12:00','laundry'),
  stay('12:00','18:00','district-hall',{cross:true})
 ]};
 const waiting={...place('laundry'),yaw:0,mission:'test-wait'};
 const planned=P.planNow(REV,{plan:day,minute:13*60,waiting});
 assert.equal(planned.why,'waiting');
 assert.equal(planned.area,A.areaOf(waiting));
 assert.equal(planned.crossings,undefined);
 assert.deepEqual({x:planned.x,z:planned.z},{x:waiting.x,z:waiting.z});
 assert.equal(P.scheduledScenePlan(REV,planned,new Set([planned.area])),planned);
});

/* Arrival in an active scene is only a projection. Reaching a departure point
   must not itself advance the actor to the next area. The next runtime
   increment needs explicit crossing authority and durable per-actor progress. */
test('projected source and intermediate legs walk to their registered departures and wait',()=>{
 const E=require('../void-runner/npc-escort'),S=require('../void-runner/ncz-street-pair');
 const day={mode:'original',tier:2,schedule:[
  stay('08:00','12:00','laundry'),
  stay('12:00','18:00','district-hall',{cross:true})
 ]};
 const from=place('laundry'),to=place('district-hall');
 const route=E.areaRoute(REV,{...from,area:A.areaOf(from)},{...to,area:A.areaOf(to)});
 assert.ok(route?.length>=2);
 const planned=P.planNow(REV,{plan:day,minute:13*60});
 const before={area:globalThis.VoidNPCAreas,escort:globalThis.VoidNPCEscort,paths:globalThis.VoidNPCPaths};
 Object.assign(globalThis,{VoidNPCAreas:A,VoidNPCEscort:E,VoidNPCPaths:P});
 try{
  for(let i=0;i<route.length;i++){
   const {a,link}=route[i],start=i?route[i-1].link.ends[a].ahead:from;
   const target=link.ends[a].wait,projected=P.scheduledScenePlan(REV,planned,new Set([a]));
   const actor={who:REV,mode:'plan-go',x:start.x,z:start.z,yaw:0};
   let walked=0,steps=0;
   for(;steps<10000&&actor.mode!=='plan-do';steps++){
    const x=actor.x,z=actor.z;
    S.routineStep(actor,.1,()=>.25,S.config,{plan:projected});
    const delta=Math.hypot(actor.x-x,actor.z-z);
    assert.ok(delta<=S.config.speed*.1+.021,'bounded walking step in '+a);
    walked+=delta;
   }
   assert.ok(steps<10000,'reached departure in '+a);
   assert.ok(walked>0,'physical approach in '+a);
   assert.deepEqual({x:actor.x,z:actor.z},{x:target.x,z:target.z});
   for(let t=0;t<300;t++)S.routineStep(actor,.1,()=>.25,S.config,{plan:projected});
   assert.deepEqual({x:actor.x,z:actor.z},{x:target.x,z:target.z},'wait without inventing a crossing');
   assert.equal(actor.planKey,projected.key);
  }
 }finally{Object.assign(globalThis,{VoidNPCAreas:before.area,VoidNPCEscort:before.escort,VoidNPCPaths:before.paths});}
});

test('route selection can reject a registered itinerary link without synthesizing a transfer',()=>{
 const E=require('../void-runner/npc-escort');
 const a=place('laundry'),b=place('district-hall');
 const from={...a,area:A.areaOf(a)},to={...b,area:A.areaOf(b)};
 const ordinary=E.areaRoute(REV,from,to);
 assert.ok(ordinary?.length>=2);
 const denied=ordinary[0].link.id;
 const alternative=E.areaRoute(REV,from,to,l=>l.id!==denied);
 if(alternative)assert.ok(alternative.every(({link})=>link.id!==denied));
 assert.equal(E.areaRoute(REV,from,to,()=>false),null);
});

test('scheduled gate candidate verifies the directed registry link and mounted source',()=>{
 const E=require('../void-runner/npc-escort');
 const day={mode:'original',tier:2,schedule:[
  stay('08:00','12:00','laundry',{cross:true}),
  stay('12:00','08:00','oldtown-alley-mouth',{cross:true})
 ]};
 const policy={enabled:true,missionPreempted:false,allowGate:()=>true};
 for(const minute of [9*60,13*60]){
  const plan=P.planNow(REV,{plan:day,minute});
  const area=Object.keys(plan.crossings).find(a=>plan.crossings[a].depart),part=plan.crossings[area];
  const actor={...part.depart,area,quarter:A.get(area).quarter,identity:{}};
  const actual=E.linkById(part.via);
  assert.equal(actual.kind,'gate');
  const before=JSON.stringify(plan),candidate=P.scheduledGateCandidate(REV,plan,actor,policy);
  assert.ok(candidate);
  assert.equal(candidate.via,actual.id);
  assert.equal(candidate.lane,actual.id.slice(5));
  assert.equal(candidate.from,actor.quarter);
  assert.equal(candidate.to,A.get(part.next).quarter);
  assert.deepEqual(candidate.wait,actual.ends[area].wait);
  assert.equal(JSON.stringify(plan),before);
  assert.equal(P.scheduledGateCandidate(REV,plan,{...actor,quarter:candidate.to},policy),null);
  assert.equal(P.scheduledGateCandidate(REV,plan,{...actor,identity:null},policy),null);
  assert.equal(P.scheduledGateCandidate(REV,plan,{...actor,x:actor.x+1},policy),null);
  assert.equal(P.scheduledGateCandidate(REV,plan,actor,{...policy,missionPreempted:true}),null);
  assert.equal(P.scheduledGateCandidate(REV,plan,actor,{...policy,allowGate:()=>false}),null);
  assert.equal(P.scheduledGateCandidate(REV,plan,actor,{...policy,allowGate:()=>{throw Error('stale controller');}}),null);
  assert.equal(P.scheduledGateCandidate(REV,{...plan,why:'waiting'},actor,policy),null);
  const altered=JSON.parse(JSON.stringify(plan));
  altered.crossings[part.next].entry.x+=.1;
  assert.equal(P.scheduledGateCandidate(REV,altered,actor,policy),null);
  altered.crossings[part.next].entry.x-=.1;
  altered.crossings[area].via='gate:missing';
  assert.equal(P.scheduledGateCandidate(REV,altered,actor,policy),null);
 }
});
test('scheduled gate candidate refuses a non-gate leg even with permission',()=>{
 const day={mode:'original',tier:2,schedule:[stay('08:00','12:00','laundry'),stay('12:00','18:00','district-hall',{cross:true})]};
 const plan=P.planNow(REV,{plan:day,minute:13*60});
 const area=Object.keys(plan.crossings).find(a=>plan.crossings[a].via==='door:district');
 assert.ok(area);
 const actor={...plan.crossings[area].depart,area,quarter:A.get(area).quarter,identity:{}};
 assert.equal(P.scheduledGateCandidate(REV,plan,actor,{enabled:true,missionPreempted:false,allowGate:()=>true}),null);
});
