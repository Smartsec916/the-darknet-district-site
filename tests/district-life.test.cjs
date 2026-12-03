/* The District residents' routines (the owner, 15 Nov 2026): arcade, store, bar; about half wear an oxygen mask at the bar. */
'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const L=require('../void-runner/district-life.js'),T0=1.8e9;
test('Tacta has three or four reproducible visits in distinct daily windows',()=>{
 const counts=new Set(),arrivals=new Set();
 for(let day=1;day<=60;day++){
  const visits=L.tactaVisits(day);
  assert.deepEqual(visits,L.tactaVisits(day));
  counts.add(visits.length);arrivals.add(visits[0].arrival);
  for(const [i,visit] of visits.entries()){
   const start=[8,12,17,21][i]*60;
   assert.ok(visit.arrival>=start&&visit.arrival<start+120);
   assert.ok(visit.seconds>=180&&visit.seconds<=420);
  }
 }
 assert.deepEqual([...counts].sort(),[3,4]);assert.ok(arrivals.size>1);
});
test('Tacta walks from door 35 through the checkpoint, visits the Store, and retraces the route',()=>{
 const A=require('../void-runner/apartments.js'),N=require('../void-runner/neochinatown.js');
 const C=require('../void-runner/crosswalks.js'),E=require('../void-runner/npc-escort.js'),clock=require('../void-runner/game-clock.js');
 const paths=L.tactaRoute(A.door('apt-road-n-34'),N,C,E,A,0);
 assert.deepEqual(paths.flat[0],A.residenceSpot('normal',0));
 assert.equal(paths.hall[0][0],A.geo('normal').HALL.slots[0].x);
 assert.deepEqual(paths.street[0],A.door('apt-road-n-34').front);
 assert.deepEqual(paths.street.at(-1),paths.interior[0]);
 const [meetingX,meetingZ]=N.toWorld(15.55,47.2),[endX,endZ]=paths.interior.at(-1);
 assert.ok(Math.hypot(endX-meetingX,endZ-meetingZ)<.001);
 for(const id of ['ar-customs','ar-main','ot-alley']){
  for(const end of C.get(id).ends)assert.ok(paths.street.some(p=>Math.hypot(p[0]-end[0],p[1]-end[1])<.01));
 }
 const visit=L.tactaVisits(1)[0],states=new Set();let last;
 for(let sec=-300;sec<visit.seconds+300;sec++){
  const s=L.tactaAt(1,visit.arrival+sec*clock.RATE/60,paths,clock.RATE);
  if(s&&last&&s.area===last.area)assert.ok(Math.hypot(s.x-last.x,s.z-last.z)<=L.SPEED+.001);
  states.add(s?s.phase+' '+s.area+' '+!!s.returning:'home');last=s;
 }
 assert.deepEqual([...states],['home','walk flat false','walk hall false','walk street false','scan checkpoint false','walk interior false','visit interior false','walk interior true','scan checkpoint true','walk street true','walk hall true','walk flat true']);
 assert.equal(L.tactaAt(1,visit.arrival,paths,clock.RATE,2).remaining,120);
});
test('players sharing a visit receive identical timed recordings with no overlap or repeated exchanges',()=>{
 const recordings=require('../void-runner/tacta-iris-dialogue.json');
 for(const seconds of [60,180,420,600]){
  const cues=L.visitDialogue('23-1',seconds,recordings);
  assert.deepEqual(cues,L.visitDialogue('23-1',seconds,recordings));
  assert.equal(new Set(cues.map(c=>c.line.id)).size,cues.length);
  assert.ok(cues.every((c,i)=>c.end<=seconds&&c.start<c.end&&(!i||c.start>cues[i-1].end)));
  assert.ok(recordings.find(e=>e.lines.includes(cues[0].line)).stage==='arrival');
  assert.ok(recordings.find(e=>e.lines.includes(cues.at(-1).line)).stage==='goodbye');
 }
});
test('every resident spends time at home, walking, and at the arcade, the store and the bar',()=>{
 for(const id of L.WHO){const seen=new Set();for(let t=0;t<L.ROUND*40;t+=7){const s=L.at(id,T0+t);seen.add(s.home?'home':s.kind==='walk'?'walk':s.what);}
  for(const k of ['home','walk','arcade','store','bar'])assert.ok(seen.has(k),id+' '+k);}
});
test('a round joins up: it starts and ends at home and nobody jumps',()=>{
 for(const id of L.WHO)for(let n=100;n<120;n++){const steps=L.round(id,n);assert.equal(steps[0].kind,'home');assert.equal(steps[steps.length-1].kind,'home');
  for(let i=1;i<steps.length;i++)assert.ok(Math.abs(steps[i].start-steps[i-1].end)<1e-6);assert.ok(steps[steps.length-2].end<=L.ROUND,'the round fits');}
 for(const id of L.WHO){let prev=null;for(let t=0;t<L.ROUND*3;t+=.5){const s=L.at(id,T0+t);if(!s.home&&prev&&!prev.home)assert.ok(Math.hypot(s.x-prev.x,s.z-prev.z)<=L.SPEED*.5+.01,id+' moved too far in half a second');prev=s;}}
});
test('two residents are never sent to the same place in the same leg of a round',()=>{
 for(let n=0;n<60;n++){const a=new Set(),b=new Set();for(const id of L.WHO){const st=L.round(id,n).filter(s=>s.kind==='stay');a.add(st[0].place);b.add(st[1].place);}assert.equal(a.size,L.WHO.length);assert.equal(b.size,L.WHO.length);}
});
test('about half of the people at the bar wear an oxygen mask, and nobody wears one anywhere else',()=>{
 let bar=0,mask=0;for(const id of L.WHO)for(let t=0;t<L.ROUND*400;t+=20){const s=L.at(id,T0+t);if(s.home||s.kind!=='stay')continue;if(s.what==='bar'){bar++;if(s.mask)mask++;}else assert.equal(s.mask,false);}
 assert.ok(mask/bar>.3&&mask/bar<.7,'share '+mask/bar);
});
test('the arcade spots stand in front of the four cabinets available to other residents; the game hands the figures over',()=>{
 const N=require('../void-runner/neochinatown.js'),cabs=L.PLACES.filter(p=>p.kind==='arcade');const available=N.arcade.filter(c=>c.game!=='hotel-headshots');assert.equal(cabs.length,available.length);
 available.forEach((c,i)=>{assert.ok(Math.abs(cabs[i].at[1]-c.z)<.01);assert.ok(cabs[i].at[0]>c.x&&cabs[i].face[0]<=c.x+.01);});
 assert.ok(fs.readFileSync('void-runner/babylon-renderer.js','utf8').includes('metadata?.life'));assert.ok(fs.readFileSync('void-runner/crowd.js','utf8').includes('controller:node=>'));
 assert.ok(fs.readFileSync('void-runner.html','utf8').includes('void-runner/district-life.js'));
});

test('every resident route stays clear of the current District solids',()=>{
 const N=require('../void-runner/neochinatown.js'),solids=N.layout('interior').solids;
 const places=[...Object.values(L.HOMES),...L.PLACES];
 for(const from of places)for(const to of places){
  if(from===to)continue;
  const path=L.route(from,to),length=L.length(path);
  for(let distance=0;distance<=length;distance+=.2){
   const point=L.along(path,distance),[x,z]=N.toWorld(point.x,point.z);
   const hit=solids.find(s=>s.position[1]-s.size[1]/2<1.6&&
    Math.abs(x-s.position[0])<s.size[0]/2+.25&&Math.abs(z-s.position[2])<s.size[2]/2+.25);
   assert.equal(hit,undefined,`${from.at} to ${to.at} crosses ${hit?.id} at ${point.x.toFixed(1)}, ${point.z.toFixed(1)}`);
  }
 }
});

test('Patch travels from door 35 apartment 102 to the alley and goes home between shifts',()=>{
 const A=require('../void-runner/apartments.js'),C=require('../void-runner/crosswalks.js'),E=require('../void-runner/npc-escort.js');
 const shift=L.PATCH_SHIFT,route=L.patchRoute(A.door('apt-road-n-34'),shift,E,A,C,1);
 assert.deepEqual(route.street.at(-1),[shift.x,shift.z]);
 const at=minute=>L.patchAt(1440+minute,route,shift,12);
 for(const minute of [60,720,1080])assert.equal(at(minute).phase,'sell');
 for(const minute of [360,870])assert.equal(at(minute),null);
 const travel=new Set();
 for(let t=530;t<=920;t+=.05){const p=at(t);if(p?.phase==='walk')travel.add(p.area+(p.returning?'-return':'-out'));}
 assert.deepEqual([...travel].sort(),['flat-out','flat-return','hall-out','hall-return','street-out','street-return']);
});
/* Hanging out in the hallway (the owner, 3 Dec 2026: residents "occasionally approach nearby NPCs and socialize", sit, and "should not appear synchronized"). */
const C=require('../void-runner/npc-corner.js'),DOORWAYS={'-1':[[31.5,36.5],[46.5,52.5]],'1':[[30.5,35.5],[44.5,49.5],[60.5,64.5]]};
const pos=(id,s)=>s.home?{x:L.HOMES[id].at[0],z:L.HOMES[id].at[1]}:s;
const windows=(n=600)=>Array.from({length:n},(_,i)=>Math.floor(T0/L.HANG)+i);
test('the places residents hang out are against a wall, clear of every doorway and of the middle of the hallway',()=>{
 assert.equal(L.NOOKS.length,4);
 for(const nook of L.NOOKS)for(const [i,slot] of nook.slots.entries()){
  const [x,z]=slot.at;assert(Math.abs(x)>=1.1,nook.id+': the centre line stays free');
  for(const [a,b] of DOORWAYS[String(Math.sign(x))])assert(z<a-1||z>b+1,nook.id+' slot '+i+' is in front of the doorway at '+a+'-'+b);
  for(const other of nook.slots.slice(i+1))assert(Math.hypot(x-other.at[0],z-other.at[1])>=.8,nook.id+': two people in one place');
 }
});
test('groups of one, two and three form by themselves, differently from window to window, and only from residents who are at their own spot',()=>{
 const sizes={},nooks=new Set(),line=[];
 for(const w of windows()){const g=L.gathering(w);sizes[g.who.length]=(sizes[g.who.length]||0)+1;if(g.who.length)nooks.add(g.nook.id);line.push(g.nook.id+':'+g.who.join(','));
  assert.equal(new Set(g.who.map(id=>g.plan[id].slot)).size,g.who.length,'one slot each');
  for(const id of g.who){for(const d of [0,L.HANG/2,L.HANG-.01])assert.equal(L.stepAt(id,w*L.HANG+d).s.kind,'home',id+' is pulled out of nothing');assert(L.HANG-g.plan[id].tOut-g.plan[id].tBack>=20,'time to be there');}
 }
 assert(sizes[0]>60,'often nobody is out: '+JSON.stringify(sizes));assert(sizes[1]>60&&sizes[2]>40&&sizes[3]>5,JSON.stringify(sizes));assert.equal(nooks.size,4);
 let same=0;for(let i=1;i<line.length;i++)if(line[i]===line[i-1]&&!line[i].endsWith(':'))same++;assert(same<line.length*.05,'the same group in the same place twice running is rare ('+same+')');
});
test('together they face each other and talk in turns: one speaker at a time, the turn passes on, the listeners look at the speaker',()=>{
 let checked=0,speakers=new Set();
 for(const w of windows(400)){const g=L.gathering(w);if(g.who.length<2)continue;
  const from=w*L.HANG+2+Math.max(...g.who.map(id=>g.plan[id].tOut)),until=(w+1)*L.HANG-2-Math.max(...g.who.map(id=>g.plan[id].tBack));
  for(let t=from;t<until;t+=1.5){const there=g.who.map(id=>({id,s:L.at(id,t)}));
   for(const o of there){assert.equal(o.s.kind,'stay');assert.equal(o.s.hang,g.nook.id);}
   const talking=there.filter(o=>o.s.talking);assert.equal(talking.length,1,'one speaker');speakers.add(w+':'+talking[0].id);
   assert.match(talking[0].s.clips[0],/^(talk|sit-talk)$/);
   for(const o of there){if(o===talking[0])continue;assert.doesNotMatch(o.s.clips[0],/talk/);
    if(!o.s.sit){const to=Math.atan2(talking[0].s.x-o.s.x,talking[0].s.z-o.s.z);assert(Math.abs(C.wrap(to-o.s.yaw))<.01,o.id+' looks at the speaker');}
    else assert(Math.abs(Math.sin(o.s.yaw))>.99,'someone on a bench sits square on it, facing the hallway');}
   checked++;}
 }
 assert(checked>500);const per={};for(const k of speakers){const w=k.split(':')[0];per[w]=(per[w]||0)+1;}assert(Object.values(per).every(n=>n>=2),'everybody in a group gets a turn');
});
test('going out and coming back joins up: nobody jumps, nobody walks through the hallway furniture, and the walk bends instead of turning on the spot',()=>{
 const N=require('../void-runner/neochinatown.js'),solids=N.layout('interior').solids.filter(s=>s.position[1]-s.size[1]/2<1.6&&s.position[1]+s.size[1]/2>.1);
 let walks=0;
 for(const w of windows(300)){const g=L.gathering(w);
  for(const id of g.who){let prev=null;
   for(let t=w*L.HANG-2;t<(w+1)*L.HANG+2;t+=.25){const s=L.at(id,t),q=pos(id,s);if(prev)assert(Math.hypot(q.x-prev.x,q.z-prev.z)<=L.SPEED*.25+.02,id+' jumps in window '+w);prev=q;
    if(s.kind!=='walk'||!s.hang)continue;walks++;const slot=g.plan[id].slot;if(slot.sit&&Math.hypot(s.x-slot.at[0],s.z-slot.at[1])<.9)continue;   // the last step onto the bench they sit on
    const [x,z]=N.toWorld(s.x,s.z),hit=solids.find(q=>Math.abs(x-q.position[0])<q.size[0]/2+.2&&Math.abs(z-q.position[2])<q.size[2]/2+.2);
    assert.equal(hit,undefined,id+' walks into '+hit?.id+' at '+s.x.toFixed(2)+', '+s.z.toFixed(2));}
   assert(C.sharpest(g.plan[id].out.map(p=>Array.isArray(p)?p:[p.x,p.z]))<.75,id+' turns a hard corner on the way out');
  }
 }
 assert(walks>1000);
});
test('two residents standing at the same place stand side by side, never inside each other',()=>{
 let together=0;
 for(let t=0;t<L.ROUND*30;t+=3){const all=L.WHO.map(id=>({id,s:L.at(id,T0+t)})).filter(o=>o.s.kind==='stay'||o.s.home).map(o=>({id:o.id,s:pos(o.id,o.s)}));
  for(const [i,a] of all.entries())for(const b of all.slice(i+1)){const d=Math.hypot(a.s.x-b.s.x,a.s.z-b.s.z);assert(d>=.6,a.id+' and '+b.id+' stand '+d.toFixed(2)+' m apart');if(d<1.2)together++;}
 }
 assert(together>0);
});
