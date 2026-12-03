/* Low Quay: eating in, sharing a table, standing about (void-runner/low-quay-court.js; the owner, 3 Dec 2026). */
'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const C=require('../void-runner/low-quay-court.js'),Q=require('../void-runner/low-quay.js'),CN=require('../void-runner/npc-corner.js');
const src=fs.readFileSync(path.join(__dirname,'..','void-runner/low-quay-court.js'),'utf8');
const solids=C.solids().filter(s=>s.position[1]-s.size[1]/2<1.3);
const hit=(x,z,r)=>solids.find(s=>Math.abs(x-s.position[0])<s.size[0]/2+r&&Math.abs(z-s.position[2])<s.size[2]/2+r);
test('every stool is a place of its own: six a table, none shared, each facing its table',()=>{
 assert.equal(C.SEATS.length,C.TABLES.length*6);assert.equal(new Set(C.SEATS.map(s=>s.id)).size,C.SEATS.length);
 for(const [i,a] of C.SEATS.entries()){
  const t=C.TABLES[a.table];assert(Math.sin(a.yaw)*(t.x-a.x)>0,a.id+' faces the table');assert.equal(C.seatById(a.id),a);
  for(const b of C.SEATS.slice(i+1))assert(Math.hypot(a.x-b.x,a.z-b.z)>1,a.id+' and '+b.id+' are a body apart');
 }
 assert.equal(C.seatById('lq-seat-99w0'),null);
});
test('one person a stool: a taken stool is refused until its own holder gives it back',()=>{
 const s=C.Seating(),id=C.SEATS[0].id;
 assert.equal(s.claim(id,'ann'),true);assert.equal(s.claim(id,'bob'),false);assert.equal(s.owner(id),'ann');
 s.release(id,'bob');assert.equal(s.owner(id),'ann','somebody else cannot free it');
 s.release(id,'ann');assert.equal(s.owner(id),null);assert.equal(s.claim(id,'bob'),true);assert.equal(s.claim('nowhere','bob'),false);
 assert.equal(s.free().length,C.SEATS.length-1);
});
test('tables are shared: someone sociable sits next to or across from whoever is there; someone else gets a table of their own',()=>{
 for(let n=0;n<40;n++){
  const s=C.Seating(),first=s.pick(true,n/40,.3);assert(first);s.claim(first.id,'a');
  const second=s.pick(true,(n*7%40)/40,(n%5)/5);assert.equal(second.table,first.table);assert.notEqual(second.id,first.id);assert(Math.hypot(second.x-first.x,second.z-first.z)<1.9,'beside or across');s.claim(second.id,'b');
  const alone=s.pick(false,n/40,.5);assert.notEqual(alone.table,first.table);
 }
 const full=C.Seating();for(const q of C.SEATS)full.claim(q.id,q.id);assert.equal(full.pick(true,.5,.5),null,'a full court seats nobody twice');
 // filling the whole court one pick at a time never hands out a stool twice
 const s=C.Seating(),got=new Set();for(let i=0;i<C.SEATS.length;i++){const q=s.pick(i%2===0,(i*37%100)/100,(i*53%100)/100);assert(q&&!got.has(q.id));got.add(q.id);assert(s.claim(q.id,'p'+i));}
});
test('the way to every stool is clear of the tables, the booth walls and the stands, and ends on the stool',()=>{
 for(const seat of C.SEATS){
  const raw=C.seatPath(seat),p=CN.round(raw,{radius:.5}),end=p[p.length-1];
  assert.deepEqual(end,[seat.x,seat.z]);
  for(let i=1;i<p.length;i++){const n=Math.ceil(Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1])/.1);for(let k=0;k<=n;k++){const x=p[i-1][0]+(p[i][0]-p[i-1][0])*k/n,z=p[i-1][1]+(p[i][1]-p[i-1][1])*k/n,h=hit(x,z,.12);
   assert(!h||/table|bench|stool|seat/.test(h.id)&&Math.hypot(x-seat.x,z-seat.z)<.75,seat.id+' walks into '+(h&&h.id)+' at '+x.toFixed(2)+','+z.toFixed(2));}}
 }
});
test('the places to stand about are off the middle of the walk, clear of everything, and people there face each other',()=>{
 assert.equal(C.HANGOUTS.length,4);
 for(const h of C.HANGOUTS){
  assert(C.inCourt?C.inCourt(h.x,h.z)!==false:true);
  for(const [i,a] of h.slots.entries()){
   assert(!hit(a.x,a.z,.3),h.id+' slot '+i+' stands in '+(hit(a.x,a.z,.3)||{}).id);assert(Math.abs(a.x-Q.AXIS)>2,'not in the middle of the walk');
   assert(Math.sin(a.yaw)*(h.x-a.x)+Math.cos(a.yaw)*(h.z+.1-a.z)>0,'faces the middle of the group');
   for(const b of h.slots.slice(i+1))assert(Math.hypot(a.x-b.x,a.z-b.z)>.9,'not shoulder through shoulder');
  }
  for(const q of C.SEATS)assert(Math.hypot(q.x-h.x,q.z-h.z)>2,'not at a table');
 }
});
test('what a patron comes for varies: some eat in, some take away, some only stand about; stays are a range, not one number',()=>{
 const n={dine:0,takeaway:0,hang:0};for(let i=0;i<1000;i++)n[C.patronChoice(i/1000)]++;
 assert(n.dine>300&&n.takeaway>150&&n.hang>300,JSON.stringify(n));
 for(const k of ['order','dine','hang','away']){const [a,b]=C.PATRON[k];assert(b>=a*1.5,k+' varies');assert.equal(C.span(C.PATRON[k],0),a);assert.equal(C.span(C.PATRON[k],1),b);}
 assert(C.PATRON.count.low<C.PATRON.count.high&&C.PATRON.count.high<=8,'a modest number, fewer on a slow machine');
 assert(new Set(C.PATRON.looks).size>=8);
});
test('the people who are always at a table hold their stools, so nobody is sat on top of them; named visitors and Chance Encounters are not touched',()=>{
 assert.match(src,/function stageDiners\(\{scene,parent,Y\},seating\)/);assert.match(src,/seating\.claim\(/);
 assert.match(src,/const seating=Seating\(\),diners=stageDiners\(c,seating\)/);
 const patrons=src.slice(src.indexOf('function stagePatrons'),src.indexOf('function stagePatrons')+12000);
 assert.doesNotMatch(patrons,/VoidChance|VoidSchedule|state\.|save\(/,'patrons read and write no schedule, encounter, campaign state or save');
 assert.doesNotMatch(patrons,/crew-|npc-nyx|companion/,'never a named character');
});
