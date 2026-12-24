// VR arcade worlds: each registers properly, spawns on open floor and every interaction can be reached on foot.
const test=require('node:test'),assert=require('node:assert/strict'),E=require('../void-runner/exploration-controller.js');
const registered=[];
globalThis.VoidVR={register:e=>registered.push(e)};
globalThis.VoidVRKit={kit:ctx=>ctx.testKit,spot:(id,label,x,z,range=2.4)=>({id:'vr-'+id,label,position:[x,1.7,z],action:'vr-act',range})};
for(const f of ['vr-forest','vr-tropical','vr-combat','vr-suite'])require('../void-runner/'+f+'.js');
function reachable(L,S=.5){const seen=new Set(),key=(x,z)=>x.toFixed(1)+','+z.toFixed(1),q=[[L.spawn[0],L.spawn[2]]];seen.add(key(...q[0]));
 for(let i=0;i<q.length&&i<120000;i++){const [x,z]=q[i];for(const [dx,dz] of [[S,0],[-S,0],[0,S],[0,-S]]){const nx=x+dx,nz=z+dz,k=key(nx,nz);if(seen.has(k)||E.blocked(nx,nz,L))continue;seen.add(k);q.push([nx,nz]);}}return q;}

test('forest terrain leaves the panorama visible above the clearing on all sides',async()=>{
 const forest=registered.find(e=>e.id==='forest');
 const stop=new Error('terrain captured');
 let sample,half;
 const testKit={light(){},sky(){},material(){},terrain(name,size,div,height){
  half=size/2;sample=height;throw stop;
 }};
 await assert.rejects(forest.build({testKit}),e=>e===stop);
 for(let x=-half;x<=half;x++)for(let z=-half;z<=half;z++){
  const rise=sample(x,z);
  assert.ok(rise<8,'sky obstructed at '+[x,z]);
  if(Math.abs(x)<=46&&Math.abs(z)<=46)assert.ok(rise<.4,'walkable area raised at '+[x,z]);
 }
});

test('the four experiences are registered with titles, descriptions and a status',()=>{
  assert.deepEqual(registered.map(e=>e.id).sort(),['combat','forest','suite','tropical']);
  for(const e of registered){assert.ok(e.title&&e.description,e.id);assert.equal(e.status,'ready');assert.equal(typeof e.layout,'function');assert.equal(typeof e.build,'function');}
});
test('NeoChinatown Apartment opens the companion picker, with a female and a male choice',()=>{
  globalThis.VoidCrowd=require('../void-runner/crowd.js');const s=registered.find(e=>e.id==='suite'),p=s.picker;
  assert.deepEqual(p.steps[0].choices([]).map(c=>c.id),['female','male']);
  assert.deepEqual(p.steps[1].choices(['female']).map(c=>c.id),['nadia','ava','eva','base-f','luna','ava+eva']);assert.deepEqual(p.steps[1].choices(['male']).map(c=>c.id),['kai','zane','base-m']);
  assert.deepEqual(p.options(['female','nadia']),{companion:'nadia'});
});
test('the Combat Simulator is registered but not offered at the terminal',()=>{
  assert.equal(registered.find(e=>e.id==='combat').listed,false);assert.deepEqual(registered.filter(e=>e.listed!==false).map(e=>e.id).sort(),['forest','suite','tropical']);
  // Private Escapes can be opened as a shared session: its options travel through the hub as short plain text and come back as the picker's own options.
  const suite=registered.find(e=>e.id==='suite'),{parse}=require('../tools/district-hub/protocol.cjs');assert.equal(suite.shared,true);
  const wire=JSON.stringify(suite.shareOpts({companion:'ava'}));assert(parse(JSON.stringify({t:'vr-create',exp:'suite',opts:wire,private:false})),'the hub accepts '+wire);assert.deepEqual(suite.fromShare(JSON.parse(wire)),{companion:'ava'});
  assert.deepEqual(suite.fromShare({party:'one-a:two-b'}),{companions:['one-a','two-b']},'two companions travel as one short text');assert(parse(JSON.stringify({t:'vr-create',exp:'suite',opts:JSON.stringify({party:'one-a:two-b'}),private:true})));
  assert.deepEqual(suite.fromShare({party:'../x:<b>'}),{companion:''},'anything that is not a companion id is dropped');
});
test('every world spawns on open floor and every interaction is reachable on foot',()=>{
  for(const e of registered){const L=e.layout({choice:'f'});assert.equal(E.blocked(L.spawn[0],L.spawn[2],L),false,e.id+' spawn');
   const cells=reachable(L);for(const i of L.interactions.filter(i=>i.id!=='vr-companion'))assert.ok(cells.some(([x,z])=>Math.hypot(x-i.position[0],z-i.position[2])<=i.range),e.id+' '+i.id+' reachable');}
});
test('the combat range keeps the player behind the firing line',()=>{
  const L=registered.find(e=>e.id==='combat').layout({}),cells=reachable(L);assert.ok(cells.length>100);assert.ok(cells.every(([,z])=>z<-14.4),'nothing past the firing line can be reached');
});
test('the bedroom keeps every seat and its companion spots off the furniture, and its interactions unchanged',()=>{
  const L=registered.find(e=>e.id==='suite').layout({choice:'f'});
  assert.deepEqual(L.interactions.map(i=>i.label),['TALK','MOOD LIGHTING','MUSIC','CURTAINS','SIT ON THE SOFA','SIT ON THE BED','SIT IN THE ARMCHAIR','LEAN ON THE BALCONY RAIL']);
  // Where the companion stands, and the spot it walks to before sitting, are open floor.
  for(const [x,z] of [[3.6,.3],[-3.7,.55]])assert.equal(E.blocked(x,z,L),false,x+','+z);
});
test('the bedroom geometry builds outward-facing boxes and draped cloth',()=>{
  require('../void-runner/vr-suite-room.js');const {box}=globalThis.VoidVRSuiteRoom;
  for(const d of [box([1,2,3]),box([.8,.2,.5],.09,1.4,8)]){assert.equal(d.p.length,d.n.length);assert.equal(d.uv.length/2,d.p.length/3);
   // Every triangle faces the same way as its normals (Babylon's convention: (p1-p2) x (p3-p2)).
   for(let t=0;t<d.i.length;t+=3){const [a,b,c]=[d.i[t]*3,d.i[t+1]*3,d.i[t+2]*3],P=d.p,N=d.n,u=[P[a]-P[b],P[a+1]-P[b+1],P[a+2]-P[b+2]],v=[P[c]-P[b],P[c+1]-P[b+1],P[c+2]-P[b+2]];
    const f=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];assert.ok(f[0]*(N[a]+N[b]+N[c])+f[1]*(N[a+1]+N[b+1]+N[c+1])+f[2]*(N[a+2]+N[b+2]+N[c+2])>=-1e-9);}}
});

test('each standalone arcade destination launches directly and keeps its room on shared visits',()=>{
 const suite=registered.find(e=>e.id==='suite'),destinations=suite.picker.destinations;
 const protocol=require('../tools/district-hub/protocol.cjs');
 assert.deepEqual(destinations.map(d=>d.id),suite.picker.steps[2].choices([]).map(d=>d.id));
 assert.deepEqual(destinations.filter(d=>d.group===suite.picker.homeGroup).map(d=>d.id),['apartment','future','chamber']);
 assert.equal(destinations[0].launchOptions,undefined);
 assert.deepEqual(suite.picker.options(['female','ava','apartment']),{companion:'ava'});
 for(const {id,label,launchOptions:opts} of destinations.slice(1)){
  assert.deepEqual(opts,{environment:id});
  assert.equal(suite.validate(opts),true,id);
  const wire=suite.shareOpts(opts);
  assert.deepEqual(wire,opts);
  assert.ok(protocol.parse(JSON.stringify({t:'vr-create',exp:'suite',opts:JSON.stringify(wire),private:false})),id);
  assert.deepEqual(suite.fromShare(wire),opts);
  const room=suite.layout(opts),ids=room.interactions.map(i=>i.id);
  assert.equal(room.name,label);
  assert.equal(ids.includes('vr-chalkboard'),id==='college');
  assert.equal(ids.includes('vr-sit-sofa'),!id.startsWith('siege'));
  assert.ok(!ids.some(i=>i.startsWith('vr-companion')),id);
  assert.ok(suite.layout({...opts,companion:'ava'}).interactions.some(i=>i.id==='vr-companion'));
  assert.equal(suite.validate(suite.fromShare({...wire,party:'../bad'})),false);
 }
 assert.equal(suite.validate({environment:'missing'}),false);
 assert.equal(suite.validate({}),false);
});

test('companion environments share their picker selection and keep furniture and adjoining rooms reachable',()=>{
 const suite=registered.find(e=>e.id==='suite'),rooms=suite.picker.steps[2].choices([]);
 assert.equal(rooms.length,9);
 for(const room of rooms.slice(1)){
  const opts=suite.picker.options(['female','ava+eva',room.id]),L=suite.layout(opts);
  assert.deepEqual(suite.fromShare(suite.shareOpts(opts)),opts);
  assert.ok(require('node:fs').existsSync(room.preview));
  // The treasure is reached from inside the keep after a climb or breach.
  const cells=reachable(L);
  const court=room.id==='siege-attacker'?reachable({...L,spawn:[0,1.7,1.7]},.2):cells;
  for(const [x,z] of [[-3,-3.9],[3.6,.3],[3.6,-1.5],[-3.7,.55],[-3.7,-1.95]]){
   assert.ok(!E.blocked(x,z,L),room.id+' open at '+[x,z]);
  }
  for(const i of L.interactions)assert.ok((i.id==='vr-castle-treasure'?court:cells).some(([x,z])=>Math.hypot(x-i.position[0],z-i.position[2])<=i.range),room.id+' '+i.label);
  if(['college','future'].includes(room.id))assert.ok(cells.some(([x,z])=>x>7&&z>1),room.id+' adjoining room');
  assert.equal(L.interactions.some(i=>i.id==='vr-sit-bed'),['future','chamber','studio'].includes(room.id));
 }
 assert.deepEqual(suite.fromShare({party:'ava',environment:'missing'}),{companion:'ava'});
});

test('classroom windows have open sight lines while the wall still blocks walking',()=>{
 const sets=require('../void-runner/vr-suite-environments.js');
 const boxes=[],prints=[];
 const plan=sets.plan('college',{box:(mat,p,size)=>boxes.push({p,size}),print:name=>prints.push(name)});
 assert.ok(!prints.includes('campus'));
 for(const z of [-3.25,-1,1,3.25]){
  assert.ok(E.blocked(-6.2,z,plan));
  const blocksSight=boxes.some(({p:[x,y,cz],size:[w,h,d]})=>
   x-w/2<-5.8&&Math.abs(y-1.68)<h/2&&Math.abs(cz-z)<d/2);
  assert.equal(blocksSight,false,'clear pane at '+z);
 }
});

test('studio cast leave the foot of the bed and its seat accessible',()=>{
 const L=registered.find(e=>e.id==='suite').layout({environment:'studio'});
 const cells=reachable(L,.2);
 for(const x of [-1.76,1.76])assert.ok(E.blocked(x,1.37,L));
 assert.ok(cells.some(([x,z])=>Math.abs(x)<.2&&z>1.5));
 const seat=L.interactions.find(i=>i.id==='vr-sit-bed');
 assert.ok(cells.some(([x,z])=>x>2.25&&Math.hypot(x-seat.position[0],z-seat.position[2])<seat.range));
});

test('studio operator stands behind the tripod and leaves both aisles open',()=>{
 const sets=require('../void-runner/vr-suite-environments.js');
 const camera=sets.plan('studio').props.find(p=>p.name==='camera-tripod');
 const L=registered.find(e=>e.id==='suite').layout({environment:'studio'});
 const x=camera.x-.85*Math.sin(camera.yaw),z=camera.z-.85*Math.cos(camera.yaw);
 assert.ok(E.blocked(x,z,L));
 const cells=reachable(L,.2);
 for(const side of [-1,1]){
  const px=x+side*1.35*Math.cos(camera.yaw),pz=z-side*1.35*Math.sin(camera.yaw);
  assert.ok(cells.some(([a,b])=>Math.hypot(a-px,b-pz)<.25));
 }
});

test('office aisles connect each cubicle, break room, restroom and director’s desk',()=>{
 const L=registered.find(e=>e.id==='suite').layout({environment:'office'});
 const cells=reachable(L,.2);
 assert.ok(L.interactions.some(i=>i.id==='vr-office-exit'));
 // The route beside the sofa must work without circling behind the desks.
 const path=[[-3,0],[-3.76,.62],[-3.76,1.45],[-5.35,1.45],[-5.35,2.4],[-8.5,2.4],[-8.5,3.1]];
 for(let i=1;i<path.length;i++){
  const [x,z]=path[i-1],[tx,tz]=path[i];
  for(let j=0;j<=40;j++)assert.ok(!E.blocked(x+(tx-x)*j/40,z+(tz-z)*j/40,L),'break room segment '+i);
 }
 for(const [x,z] of [[4.95,-3.6],[-3.7,1.6],[-.7,1.6],[2.3,1.6],[-8.5,3.1],[-8,-3.4],[-10.5,-3.4],[7,-1.4],[8,3.6]]){
  assert.ok(cells.some(([a,b])=>Math.hypot(a-x,b-z)<.42),'walk to '+[x,z]);
 }
 for(const [x,z] of [[-6.1,2.35],[-6.1,-3.4],[6,-1.26]])assert.ok(!E.blocked(x,z,L),'door '+[x,z]);
 for(const [x,z] of [[6,1],[8,-2],[-1.4,2],[-9.48,-2],[-8,-1.08],[-9.28,1.38]])assert.ok(E.blocked(x,z,L),'obstacle '+[x,z]);
});

test('one Castle Siege card launches either role with medieval music and reachable racks',()=>{
 const suite=registered.find(e=>e.id==='suite');
 const roles=suite.picker.destinations.filter(d=>d.group?.id==='castle');
 assert.deepEqual(roles.map(d=>d.id).sort(),['siege','siege-attacker']);
 assert.deepEqual(suite.visitDefaults({environment:'college'}),{});
 for(const {id,launchOptions} of roles){
  assert.equal(launchOptions.environment,id);
  assert.equal(suite.visitDefaults(launchOptions).music,'bard');
  assert.deepEqual(suite.settings(launchOptions).find(s=>s.key==='music').values.map(v=>v[0]),['off','medieval','bard']);
  const L=suite.layout(launchOptions),attack=id==='siege-attacker';
  for(const tool of ['sword','shield','bow','arrows']){
   const item=L.interactions.find(i=>i.id==='vr-castle-'+tool);
   const [x,y,z]=item.position;
   assert.equal(E.select({x,y,z:z+(attack?1.35:-1.35),yaw:attack?Math.PI:0},L),item);
  }
 }
});

test('expanded castle grounds hide the attacking party and give each side its field equipment',()=>{
 const suite=registered.find(e=>e.id==='suite');
 const A=suite.layout({environment:'siege-attacker'}),D=suite.layout({environment:'siege'});
 assert.deepEqual(A.bounds,[48,55]);
 assert.deepEqual(D.bounds,A.bounds);
 const field=require('../void-runner/vr-castle-field.js');
 for(const slot of [0,1]){
  const [x,,z]=field.start('siege-attacker',slot);
  assert.equal(z,-43);
  assert.ok(!E.blocked(x,z,A));
  assert.ok(A.interactions.some(p=>p.id==='vr-castle-sword'&&Math.hypot(x-p.position[0],z-p.position[2])<4));
  assert.ok(field.patrol(slot).z<-40);
 }
 assert.equal(A.interactions.find(p=>p.id==='vr-castle-ram').position[2],-43);
 for(const L of [A,D]){
  assert.equal(E.blocked(L.spawn[0],L.spawn[2],L),false);
  assert.ok(E.blocked(0,-5.45,L),'gate starts shut');
  for(const id of ['sword','shield','bow','arrows','catapult'])assert.ok(L.interactions.some(s=>s.id==='vr-castle-'+id));
  for(const id of ['ram','tower-0','tower-1'])assert.equal(L.interactions.some(s=>s.id==='vr-castle-'+id),L===A);
 }
 const rocks=A.solids.filter(s=>s.id.startsWith('castle-rock-'));
 for(const [tx,tz] of [[A.spawn[0],A.spawn[2]],[A.spawn[0]-1.6,A.spawn[2]+1],[A.spawn[0]+1.6,A.spawn[2]+1]]){
  let hidden=false;
  for(let i=0;i<=100;i++){
   const x=D.spawn[0]+(tx-D.spawn[0])*i/100,z=D.spawn[2]+(tz-D.spawn[2])*i/100;
   if(rocks.some(r=>Math.abs(x-r.position[0])<r.size[0]/2&&Math.abs(z-r.position[2])<r.size[2]/2&&r.size[1]>2))hidden=true;
  }
  assert.ok(hidden,'continuous rock cover between starts');
 }
});

test('siege stairs connect the whole wall walk above a separate gate passage',()=>{
 const L=registered.find(e=>e.id==='suite').layout({environment:'siege'});
 const w={x:-3.65,z:.95,y:1.68,yaw:Math.PI};
 function walk(x,z){
  for(let i=0;i<360;i++){
   if(Math.hypot(w.x-x,w.z-z)<.06)break;
   w.yaw=Math.atan2(x-w.x,z-w.z);
   E.step(w,{x:0,z:1},1/60,L);
  }
  assert.ok(Math.hypot(x-w.x,z-w.z)<.07,'walk to '+[x,z]);
  w.vx=w.vz=0;
 }
 walk(-3.65,-1.51);assert.ok(w.y>2.8&&w.y<3.1);
 for(const [x,z] of [[-3.65,-4.23],[-5.12,-4.23],[-5.12,4.23],[5.12,4.23],[5.12,-4.23],[-3.65,-4.23],[3.65,-4.23]]){
  walk(x,z);assert.equal(w.rampart,true);assert.ok(Math.abs(w.y-4.13)<.01);
  assert.equal(E.select(w,L),null);
 }
 walk(3.65,1);assert.equal(w.rampart,false);assert.equal(w.y,1.68);
 assert.equal(L.walkFloor(0,-4.23),0);
 assert.ok(!L.interactions.some(i=>i.id==='vr-sit-sofa'));
});

test('studio uses its quieter music mix and leaves other suite presets alone',()=>{
 const suite=registered.find(e=>e.id==='suite'),studio={environment:'studio'},office={environment:'office'};
 assert.equal(suite.visitDefaults(studio).music,'wink');
 assert.equal(suite.ambience(studio).studio,true);
 assert.ok(!suite.ambience(office).studio);
 for(const opts of [studio,office]){
  const list=suite.settings(opts).find(s=>s.key==='music').values.map(v=>v[0]);
  assert.equal(list.includes('wink'),opts===studio);
  assert.ok(list.includes('off'));
 }
});

test('castle side wall is sealed and the four patrols stay on passable ground',()=>{
 const field=require('../void-runner/vr-castle-field.js'),hub=require('../tools/district-hub/siege.cjs');
 const suite=registered.find(e=>e.id==='suite');
 for(let i=0;i<4;i++){
  const L=suite.layout({environment:i<2?'siege-attacker':'siege'});
  assert.ok(E.blocked(6.15,.92,L));
  const b=field.patrol(i),server=hub.patrol(i);
  if(i<2)assert.ok(b.z<-24&&b.x<-8);
  const make=()=>({slots:[null,null,i===3?'defender':null,null],bows:[false,false,false,false],down:[false,false,false,false],guards:[0,1,2,3].map(field.patrol),towers:[-14,-17]});
  const a=make(),other=make();
  for(let t=0;t<300&&!a.winner;t++){
   field.advanceGuard(b,i,.2,a,()=>{});
   hub.advanceGuard(server,i,.2,other,()=>{});
   assert.deepEqual(b,server);
   assert.deepEqual(a.towers,other.towers);
   a.towers.forEach((z,j)=>L.solids.find(v=>v.id==='castle-tower-'+j).position[2]=z);
   if(!b.y)assert.ok(!E.blocked(b.x,b.z,L),'slot '+i+' blocked at '+[b.x,b.z]);
  }
  if(i<2){assert.equal(a.winner,'attack');assert.equal(a.towers[i],-6.65);}
  else {assert.equal(b.bow,true);assert.equal(b.y,2.45);}
 }
});

test('defenders converge by stairs on a push and split across two active bridges',()=>{
 for(const sim of [require('../void-runner/vr-castle-field.js'),require('../tools/district-hub/siege.cjs')]){
  for(const lead of [0,1]){
   const a={slots:['a','b',null,null],bows:[],down:[],guards:[0,1,2,3].map(sim.patrol),towers:[-14,-17],lead};
   const run=n=>{for(let k=0;k<n;k++)for(const i of [2,3]){
    const b=a.guards[i];sim.advanceGuard(b,i,.25,a,()=>{});
    if(b.y>0&&b.y<2.45)assert.equal(Math.abs(b.x),3.65);
   }};
   run(32);
   const [, ,archer,sword]=a.guards,x=lead?4:-4;
   assert.equal(sword.y,0);assert.ok(archer.bow);
   a.towers[lead]+=2.8;run(25);
   const covers=(b,target)=>b.y===2.45&&Math.hypot(b.x-target,b.z+4.2)<1.5;
   assert.ok(covers(sword,x)&&covers(archer,x));
   a.towers[1-lead]+=2.8;run(14);
   assert.ok(covers(sword,x)&&covers(archer,-x));
  }
 }
});

test('castle arrows hit exposed NPCs at both heights and respect cover',()=>{
 const {traceArrow}=require('../void-runner/vr-castle-field.js');
 const tower={id:'castle-tower-1',position:[0,2,6],size:[1.6,4,2]};
 const gate={id:'castle-gate',position:[0,1.325,6],size:[2.9,2.65,.23]};
 const archer={x:0,y:1.68,z:0,pitch:0,yaw:0},enemy={x:0,z:12,footY:0};
 const shoot=(solids=[],blocks=()=>false)=>traceArrow(archer,0,0,[null,null,enemy],solids,blocks,false);
 assert.equal(shoot().victim,2);
 assert.equal(shoot([tower]).victim,2);
 assert.equal(shoot([tower],i=>i===1).cover,'tower');
 assert.ok(shoot([gate]).hit);gate.open=true;
 assert.equal(shoot([gate]).victim,2);
 enemy.footY=2.45;assert.equal(shoot().victim,-1);
 archer.pitch=-.25;assert.equal(shoot().victim,2);
 archer.y=4.13;archer.pitch=.23;enemy.footY=0;
 assert.equal(traceArrow(archer,1,1,[enemy],[],null,false).victim,0);
 assert.equal(traceArrow(archer,1,1,[null,null,enemy],[],null,false).victim,-1);
});

test('tower cover follows the moving platform, braces and lowered bridge',()=>{
 const {towerSegment}=require('../void-runner/vr-castle-field.js');
 const parts=[{p:[0,2.05,0],size:[1.65,.14,1.94],rot:[0,0,0]},
  {p:[.7,1.35,0],size:[.1,2.1,.16],rot:[.73,0,0]},
  {p:[0,0,.95],size:[1.45,.11,1.95],bridge:true,rot:[0,0,0]}];
 const check=(x,y,z,angle=-Math.PI/2)=>towerSegment(parts,[x,y,-15],[x,y,-19],4,z,angle);
 assert.equal(check(4,1.53,-17),false);
 assert.equal(check(4,2.05,-17),true);
 assert.equal(check(4,2.05,-10),false);
 assert.equal(check(4.7,1.35,-17),true);
 assert.equal(check(4,4.3,-17),true);
 assert.equal(check(4,4.3,-17,0),false);
 assert.equal(check(4,3.59,-17,0),true);
});

test('outer rock cover stops arrows and preserves siege routes',()=>{
 const field=require('../void-runner/vr-castle-field.js'),hub=require('../tools/district-hub/siege.cjs');
 const suite=registered.find(e=>e.id==='suite');
 const L=suite.layout({environment:'siege-attacker'});
 const rocks=L.solids.filter(s=>s.id.startsWith('castle-rock-'));
 assert.deepEqual(field.rocks,hub.rocks);
 assert.equal(rocks.length,field.rocks.length);
 for(const r of rocks.slice(3))assert.ok(r.position[2]+r.size[2]/2 < -16,'keep the castle approach open');
 for(const x of [-4,0,4]){
  for(let z=x===0?-40:x<0?-16:-19;z< -6;z+=.1){
   assert.ok(!E.blocked(x,z,{...L,solids:rocks}),[x,z].join(','));
  }
 }
 for(const [x,z] of [[5,-22],[-5,-43],[-12,-44.65]])assert.ok(!E.blocked(x,z,{...L,solids:rocks}));
 for(const [x,z] of [[-2.85,-21.55],[7.24,-17.56]]){
  const b={x,y:2.45,z:-4.23},p={x,y:0,z:z-1.8};
  assert.ok(E.blocked(x,z,L));
  for(const sim of [field,hub]){
   assert.ok(sim.rockCover(b,p));
   assert.ok(!sim.rockCover({...b,x:0},{...p,x:0}));
  }
  const w={...b,y:4.13,yaw:Math.PI,pitch:Math.atan2(2.85,b.z-p.z)};
  assert.equal(field.traceArrow(w,1,1,[p],rocks,null,false).cover,'cover');
 }
});

test('the second attacker catapult is west of the rocks and only usable by attackers',()=>{
 const suite=registered.find(e=>e.id==='suite');
 for(const environment of ['siege-attacker','siege']){
  const L=suite.layout({environment});
  const west=L.solids.find(s=>s.id==='castle-catapult-west');
  assert.deepEqual(west.position,[-22,.75,-15.4]);
  assert.ok(!E.blocked(-24,-16.3,L));
  const machines=L.interactions.filter(i=>i.id.startsWith('vr-castle-catapult'));
  assert.equal(machines.length,environment==='siege'?1:2);
  assert.ok(machines.every(m=>m.label.includes('3/3')));
 }
});

test('castle tower flags and both sets of hanging banners use defender blue from either side',()=>{
 const sets=require('../void-runner/vr-suite-environments.js');
 const {teamColors}=require('../void-runner/vr-castle-field.js');
 assert.deepEqual(teamColors,['#b0412b','#285e9a']);
 for(const role of ['siege','siege-attacker']){
  const cloth=[];
  sets.plan(role,{box:(mat,p)=>{if(mat==='defender')cloth.push(p);}});
  for(const z of [-6.16,4.86,-5.45])assert.equal(cloth.filter(p=>p[2]===z).length,2);
  assert.ok(cloth.some(p=>p[2]===6.1));
 }
});
