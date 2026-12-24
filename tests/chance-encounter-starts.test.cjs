const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const { randomUUID } = require('node:crypto');
const engine = require('../void-runner/chance-encounter.js');
const source = fs.readFileSync(require.resolve('../void-runner/chance-encounter-game.js'), 'utf8');

test('finishing a published Admin encounter changes only the temporary run', async () => {
  const posts=[];
  const world={VoidConsumableGame:{request:(path,body)=>posts.push([path,body])},setInterval(){},addEventListener(){}};
  vm.runInNewContext(source.replace('root.VoidEncounterGame={','root.VoidEncounterGame={finishOutcome,'),world);
  const graph={id:'street-tacos'},adminHistory={stage:'activated'};
  await world.VoidEncounterGame.finishOutcome({graph,private:true,adminHistory},'leave');
  assert.deepEqual(adminHistory,{stage:'finished',finished:true,outcome:'leave'});
  await world.VoidEncounterGame.finishOutcome({graph,private:true},'leave');
  assert.equal(posts.length,0);
  await world.VoidEncounterGame.finishOutcome({graph,private:false,token:'campaign-run'},'leave');
  assert.equal(posts[0][0],'chance-encounters/outcome');assert.equal(posts[0][1].run,'campaign-run');
});

test('Play As Admin checks published stands in range and keeps timers and outcomes in its session', async () => {
  const graphs=['street-tacos','street-meat'].map(id=>require('../void-runner/chance-encounter-'+id+'.json'));
  let tick,time=1e6;
  const requests=[],writes=[],first=new Map();
  const world={mode:'walking',walker:{x:0,z:440},walkingLocation:{id:'planet-low-quay'},VoidAccount:{user:{uid:'owner'}},
    VoidDevTest:{active:true,adminEncounters:first},state:{story:{flags:{gameMin:14}}},VoidChanceEncounter:engine,Date:{now:()=>time},console,
    addEventListener(){},setInterval:(fn,ms)=>{if(ms===2000)tick=fn;},VoidNetwork:{request:async()=>({encounters:graphs})},
    VoidConsumableGame:{request:async(path)=>{writes.push(path);return {active:false};}},
    VoidDevTools:{request:async(path,body)=>{
      assert.equal(path,'developer/chance-encounters/opportunity');requests.push(body);
      return {active:false,rolled:true,history:{next:1120},next:1120};
    }}};
  vm.runInNewContext(source,world);await tick();assert.equal(requests.length,0);
  for(const g of graphs){world.walker.x=g.playtest.x;await tick();await tick();}
  assert.deepEqual(requests.map(r=>r.id),graphs.map(g=>g.id));assert.equal(first.size,2);
  assert.equal(requests[0].adminSession.flags.gameMin,14);
  world.VoidDevTest.adminEncounters=new Map();await tick();assert.equal(requests.length,3);
  world.VoidDevTest.adminEncounters=null;time+=121000;await tick();assert.equal(requests.length,3);
  assert.deepEqual(writes,[]);
});

test('standing players receive new publications and recover from request failures without spending an interval', async () => {
  const graph=structuredClone(require('../void-runner/chance-encounter-street-tacos.json'));
  let tick,time=1e6,graphs=[],attempts=0;
  const world={mode:'walking',walker:{x:15.9,z:440},walkingLocation:{id:'planet-low-quay'},VoidAccount:{user:{uid:'a',isAnonymous:true}},
    VoidChanceEncounter:engine,Date:{now:()=>time},console,addEventListener(){},setInterval:(fn,ms)=>{if(ms===2000)tick=fn;},
    VoidNetwork:{request:async()=>({encounters:structuredClone(graphs)})},
    VoidConsumableGame:{request:async(_,body)=>{
      assert.equal(body.position.scene,'planet-low-quay');
      if(++attempts===1)throw Error('temporary outage');
      return {active:false,rolled:true,next:time/1000+120};
    }}};
  vm.runInNewContext(source,world);
  await tick();assert.match(world.VoidEncounterGame.diagnostic(graph).reason,/register a District handle/);
  world.VoidAccount.handle='quay-runner';await tick();graphs=[graph];time+=60001;await tick();
  assert.match(world.VoidEncounterGame.diagnostic(graph).last,/temporary outage/);
  time+=5001;await tick();assert.equal(attempts,2);
  time+=2000;await tick();assert.equal(attempts,2);
  time+=121000;await tick();assert.equal(attempts,2,'remaining in range does not reroll Street Tacos');
  world.walker.x=0;await tick();world.walker.x=15.9;await tick();
  assert.equal(attempts,3,'a return after the interval can roll again');
  graphs[0].conditions.chance=73;
  world.VoidEncounterGame.refreshPublication();await tick();assert.equal(attempts,4);
  world.VoidDevTest={active:true};await tick();
  assert.match(world.VoidEncounterGame.diagnostic(graph).reason,/Private developer/);
});

test('place and moving NPC visits arm one roll on arrival and stay private to the current player', async () => {
  const seed = require('../void-runner/chance-encounter-seed.json');
  const graphs = ['place','near'].map(kind => ({
    ...seed, enabled:true, id:kind,
    conditions:{...seed.conditions,startTrigger:kind==='near'?{kind,target:'admin',distance:3}:{kind,target:'store'}}
  }));
  let tick, time=1e6, distance=9;
  const requests=[], listeners=new Map();
  const world={
    mode:'walking',walker:{x:5,z:10},walkingLocation:{part:'shop',area:'interior'},
    crypto:{randomUUID},console,Date:{now:()=>time},VoidAccount:{user:{uid:'a'}},VoidDevTest:{active:false},
    VoidChanceEncounter:engine,VoidNetwork:{request:async()=>({encounters:graphs})},
    VoidLiveContent:{nearBlocked:()=>false,giverDistance:()=>distance},
    VoidConsumableGame:{request:async(_,body)=>{requests.push(body);return {active:false,rolled:!!body.startEvent};}},
    setInterval:(fn,ms)=>{if(ms===2000)tick=fn;},addEventListener:(name,fn)=>listeners.set(name,fn)
  };
  vm.runInNewContext(source,world);
  const enter=()=>listeners.get('void-place')({detail:{entered:['store'],left:[]}});
  await tick();distance=2;enter();await tick();
  assert.equal(requests.length,0);
  world.walkingLocation={part:'street',area:'street',quarter:'oldtown'};
  world.walker={x:52,z:-84};distance=10;
  await tick();
  assert.deepEqual(requests.map(r=>r.startEvent.kind),['place','near']);
  await tick();assert.equal(requests.length,2);
  time+=300000;await tick();
  assert.equal(requests.filter(r=>r.startEvent).length,2);
  world.VoidDevTest.active=true;enter();await tick();
  world.VoidDevTest.active=false;world.VoidAccount.user={uid:'b'};await tick();
  assert.equal(requests.filter(r=>r.startEvent).length,2);
  enter();await tick();
  assert.equal(requests.filter(r=>r.startEvent).length,3);
});

test('nightclubs track continuous visits between polls and exclude busy Cherry, dialogue and Nia',async()=>{
 const graphs=['cherry-on-top','cherry-after-dark'].map(id=>require('../void-runner/chance-encounter-'+id+'.json'));
 let tick,time=1e6,available=true;
 const posts=[],nia={acquired:true,objectives:{}};
 const world={mode:'walking',walker:{x:0,z:375},walkingLocation:{id:'planet-low-quay'},VoidAccount:{user:{uid:'owner'}},
  state:{story:{flags:{}},universe:{missions:{'m014-two-deliveries':nia}}},VoidChanceEncounter:engine,crypto:{randomUUID},
  VoidLowQuayClub:require('../void-runner/low-quay-club.js'),VoidCherryByte:{configure(){},live:{available:()=>available}},
  Date:{now:()=>time},performance:{now:()=>time},console,addEventListener(){},setInterval(fn,ms){if(ms===2000)tick=fn;},
  VoidNetwork:{request:async()=>({encounters:graphs})},VoidConsumableGame:{request:async(path,body)=>{posts.push(body);return {rolled:true,active:false};}}};
 vm.runInNewContext(source,world);
 for(const g of graphs){
  const n=posts.length;
  world.walker.x=g.playtest.x;await tick();time+=9999;await tick();assert.equal(posts.length,n);
  world.VoidEncounterGame.playerStep({x:0,z:375});world.VoidEncounterGame.playerStep(world.walker);
  time+=9999;await tick();assert.equal(posts.length,n);time++;
  if(g.conditions.blockNia){await tick();assert.equal(posts.length,n);nia.objectives.nia=true;}
  else nia.objectives.nia=false;
  available=false;await tick();available=true;world.speech={};await tick();world.speech=null;assert.equal(posts.length,n);
  await tick();time+=70000;await tick();assert.equal(posts.length,n+1);assert.equal(posts[n].clubVisit.seconds,10);
  world.walker.x=0;await tick();world.walker.x=g.playtest.x;await tick();time+=10000;await tick();
  assert.equal(posts.length,n+2);assert.notEqual(posts[n].clubVisit.id,posts[n+1].clubVisit.id);
 }
});
