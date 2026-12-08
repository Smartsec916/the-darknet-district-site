// The coastal high-speed rail carriage (the owner, 7 Dec 2026: "make it so the player can walk around on it ... Also add seats and passengers").
const test=require('node:test'),assert=require('node:assert/strict');
const R=require('../void-runner/quay-coastal-rail.js');
test('the ride is long enough to walk the car, and its calls come in order',()=>{
 assert.ok(R.RIDE.arrive>=30,'at least half a minute aboard');assert.ok(R.RIDE.depart<R.RIDE.approach&&R.RIDE.approach<R.RIDE.arrive);
});
test('the carriage is long, with a bench either side all the way down, and the aisle stays walkable',()=>{
 assert.ok(R.CAR.half>=12);assert.equal(R.BENCHES.length,24);for(const side of [-1,1])assert.equal(R.BENCHES.filter(b=>b.side===side).length,12);
 const F=require('../void-runner/quay-freight-road.js'),car=F.railway.carriage;
 assert.ok(car.bounds[0]>=1.5&&car.bounds[1]>=11.5,'the player can walk the whole aisle');assert.ok(Math.abs(car.spawn[2])<car.bounds[1]);
 for(const s of car.solids)assert.ok(Math.abs(s.position[0])>.9,'a standing passenger leaves the middle of the aisle free: '+s.id);
});
test('every journey seats passengers on different benches, facing the aisle, and the same seed gives the same car',()=>{
 for(const q of ['low','medium','high']){const list=R.riders(12345,q),seated=list.filter(p=>p.seated);
  assert.equal(seated.length,R.PASSENGERS.seated[q]);assert.equal(new Set(seated.map(p=>Math.round((p.z+11)/2)+':'+Math.sign(p.x))).size,seated.length,'one person a bench');
  for(const p of seated){assert.ok(Math.abs(Math.abs(p.x)-R.SIT.x)<1e-9);assert.ok(Math.abs(p.yaw+Math.sign(p.x)*Math.PI/2)<1e-9,'faces the aisle');assert.ok(R.PASSENGERS.looks.includes(p.look));}
 }
 assert.deepEqual(R.riders(7,'high'),R.riders(7,'high'));assert.notDeepEqual(R.riders(7,'high'),R.riders(8,'high'));
 const crowd=require('../void-runner/crowd.js');for(const l of R.PASSENGERS.looks)assert.ok(crowd.clips[l].includes('sit')&&crowd.clips[l].includes('sit-talk'),l+' can sit');
});
// Stops along the line (the owner, 8 Dec 2026): the player stays aboard at each stop, may step off with E while the train stands there, and otherwise rides on.
test('a journey stops at every station in the direction boarded and ends at the end of the line',()=>{
 const F=require('../void-runner/quay-freight-road.js'),rail=F.railway;
 const ride=first=>{const out=[];for(let l=first;l;l=rail.leg(l.stop+l.direction,l.direction))out.push(l);return out;};
 const east=ride(rail.cityOutbound),west=ride(rail.highReturn);
 assert.deepEqual(east.map(l=>l.next),['Greenhouse','Solar Panel Area','High Quay']);
 assert.deepEqual(west.map(l=>l.next),['Solar Panel Area','Greenhouse','Low Quay']);
 // eastbound the last leg still ends in High Quay rail security; westbound on the Low Quay platform
 assert.equal(east.at(-1).to,rail.security);assert.deepEqual(east.at(-1).spawn,[0,1.68,-9]);assert.equal(west.at(-1).to,'planet-low-quay');
 // boarding part-way along goes on from there, and every stop sets the player down where that platform's own train would
 assert.deepEqual(ride(rail.leg(2,1)).map(l=>l.next),['Solar Panel Area','High Quay']);assert.deepEqual(ride(rail.leg(3,-1)).map(l=>l.next),['Greenhouse','Low Quay']);
 for(const id of rail.stations.filter(id=>id!==rail.terminal))for(const b of rail.layout(id).interactions.filter(i=>i.action==='quay-coastal-board')){
  const l=rail.leg(b.stop,b.direction);assert.equal(l.to,b.to);assert.deepEqual(l.spawn,b.spawn);assert.equal(l.next,b.next);
 }
 assert.equal(rail.leg(4,1),null);assert.equal(rail.leg(1,-1),null);
});
test('at a stop part-way the train waits DWELL seconds before going on; at the end of the line the player steps off on arrival',()=>{
 const {RIDE,DWELL,phase}=R;assert.ok(Number.isFinite(DWELL)&&DWELL>0);
 assert.equal(phase(0,false),'departing');assert.equal(phase(RIDE.depart+.1,false),'moving');assert.equal(phase(RIDE.approach+.1,false),'approaching');
 assert.equal(phase(RIDE.arrive,false),'stopped');assert.equal(phase(RIDE.arrive+DWELL-.1,false),'stopped');assert.equal(phase(RIDE.arrive+DWELL,false),'onward');
 assert.equal(phase(RIDE.arrive,true),'end');assert.equal(phase(RIDE.arrive-.1,true),'approaching');
});
test('the carriage has one exit prompt, hidden until the train stands at a stop, using the shared interaction system',()=>{
 const car=require('../void-runner/quay-freight-road.js').railway.carriage;
 const exits=car.interactions.filter(i=>i.action==='quay-coastal-exit');assert.equal(exits.length,1);assert.equal(exits[0].hidden,true);assert.ok(exits[0].range>0);
});
