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
