const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const A=require('../void-runner/apartments.js');
const MC=require('../void-runner/mission-content.js');
const policy=require('../void-runner/residency-policy.json');
const clip=require('../void-runner/assets/audio/voice/extra/manifest.json').lines['admin-residency'];
const source=fs.readFileSync(require.resolve('../void-runner/apartment-integration.js'),'utf8');
test('every offered address resolves to an existing private flat and leaves spare units',()=>{
 for(const [id,slots] of Object.entries(policy.buildings)){
  const door=A.door(id);
  assert.ok(['luxury','normal'].includes(door.style));
  const g=A.geo(door.style);
  assert.ok(slots.length<g.HALL.slots.length);
  for(const slot of slots)assert.equal(A.slotNumber(g.HALL.slots[slot].i,door.style),101+slot);
 }
});
test('Admin recording matches the readable, persistent Comms entry',()=>{
 const s={story:{flags:{v1m_residency_start:1234}},universe:{}},env={trees:[]};
 const [msg]=MC.inbox(s,env,'comms');
 assert.equal(msg.text,clip.text);
 assert.equal(msg.from,clip.speaker);
 assert.equal(MC.inbox(s,env,'messages').length,0);
 assert.ok(MC.markRead(s,msg.id));
 assert.equal(MC.inbox(s,env,'comms')[0].read,true);
 assert.equal(fs.readFileSync('void-runner/assets/audio/voice/'+clip.file).toString('ascii',0,4),'OggS');
});
function scenario(){
 const state={location:'low-quay',story:{flags:{districtBadge:true,flightCheckpoint:true}},universe:{missions:{}}};
 const account={user:{uid:'resident'}},entry=[],ctx={state,tenant:()=>account.user.uid,playerState:()=>state,
  A,root:{VoidUniverse:require('../void-runner/universe.js')},transition:null,visit:null,here:()=>entry.at(-1),onDoor:()=>[],
  status:async()=>({home:'residence/apt-high-quay-201/3'}),enterFlat:async a=>entry.push({inst:a.key}),clearTimeout,setTimeout,console:{warn(){}}};
 const wake=vm.runInNewContext('('+source.slice(source.indexOf('async function wakeAtHome'),source.indexOf(' Object.assign(root.VoidApartments,{open')).trim()+')',ctx);
 return {ctx,account,entry,state,run:()=>wake(state)};
}
test('the first controllable apartment frame includes the new ship dock before the fade ends',async()=>{
 const {ctx,state,run,entry}=scenario();
 const U=require('../void-runner/universe.js');
 state.location='earth';state.universe=U.fresh();U.visit(state);
 let dock;
 ctx.enterFlat=async (a,entered)=>{
  entry.push({inst:a.key});
  entered();
  dock=state.universe.station?.location;
 };
 assert.equal(await run(),true);
 assert.equal(dock,'low-quay');
});
test('returning pilot wakes at home without losing same-planet mission progress',async()=>{
 const {state,run,entry}=scenario();
 state.universe.missions.m014={acquired:true};
 assert.equal(await run(),true);assert.equal(entry[0].inst,'residence/apt-high-quay-201/3');
 assert.ok(state.universe.missions.m014.acquired);
});
test('a safe cross-system wake moves the dock and chart together, a failed load moves neither',async()=>{
 for(const fail of [false,true]){
  const {ctx,state,run}=scenario();
  const U=require('../void-runner/universe.js');
  state.location='earth';state.universe=U.fresh();U.visit(state);
  const initial=structuredClone(state.universe);
  if(fail)ctx.enterFlat=async()=>{};
  assert.equal(await run(),!fail);
  if(fail){assert.deepEqual(state.universe,initial);assert.equal(state.location,'earth');}
  else{
   assert.equal(state.universe.station.location,'low-quay');
   assert.equal(state.universe.currentSystem,'stale');
   assert.ok(state.universe.discoveredSystems.includes('stale'));
   assert.ok(state.universe.visitedLocations.includes('low-quay'));
  }
 }
});
test('unavailable, stale or invalid assignment, unfinished travel and pod intro use normal login',async()=>{
 for(const mutate of [s=>s.state.story.flags.podWakePending=true,s=>s.state.travel={},s=>s.state.contract='rook-run',
  s=>s.ctx.status=async()=>{throw Error('offline')},s=>s.ctx.status=async()=>({home:'residence/unknown/3'}),
  s=>s.ctx.onDoor=()=>[{mission:'reserved'}],s=>s.ctx.status=async()=>{s.account.user.uid='other';return {home:'residence/apt-high-quay-201/3'}},
  s=>{s.state.location='earth';s.state.universe.missions.test={acquired:true}}]){
  const s=scenario();mutate(s);const location=s.state.location;
  assert.equal(await s.run(),false);assert.equal(s.entry.length,0);assert.equal(s.state.location,location);
 }
});

test('vacancy pins follow entrance coordinates, aggregate open slots and omit occupied addresses',()=>{
 const plot=vm.runInNewContext('('+source.slice(source.indexOf('function vacancyPlot'),source.indexOf(' function reservationMap')).trim()+')');
 const ids=Object.keys(policy.buildings);
 for(const prefix of ['apt-avenue-', 'apt-high-quay-', 'apt-low-quay-']){
  const doors=ids.filter(id=>id.startsWith(prefix));
  const rows=doors.flatMap(door=>policy.buildings[door].map(slot=>({door,slot})));
  const {pins,W,H}=plot(rows,A.door);
  assert.equal(pins.length,doors.length);
  for(const pin of pins){
   assert.equal(pin.count,policy.buildings[pin.door.id].length);
   assert.ok(pin.x>44&&pin.x<W-44&&pin.labelY>32&&pin.labelY<H-16);
   for(const other of pins)if(pin!==other){
    assert.equal(Math.sign(pin.x-other.x),Math.sign(pin.door.x-other.door.x));
    assert.equal(Math.sign(pin.y-other.y),Math.sign(other.door.z-pin.door.z));
    assert.ok(Math.abs(pin.x-other.x)>86||Math.abs(pin.labelY-other.labelY)>34);
   }
  }
  const reduced=plot(rows.filter(row=>row.door!==doors[0]),A.door);
  assert.equal(reduced.pins.length,doors.length-1);
 }
 assert.equal(plot([],A.door),null);
});
