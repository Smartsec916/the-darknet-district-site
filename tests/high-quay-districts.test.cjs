const test=require('node:test'),assert=require('node:assert/strict');
const city=require('../void-runner/high-quay.js'),quarter=require('../void-runner/high-quay-districts.js'),F=require('../void-runner/quay-freight-road.js');
const explorer=require('../void-runner/exploration-controller.js'),maps=require('../void-runner/quay-location-maps.js');

test('each place in the Communion quarter stands on the south face of a real city block',()=>{
 assert.deepEqual(quarter.places.map(p=>p.kind),['sanctuary','clinic','administration','greenhouse','housing','housing']);
 for(const p of quarter.places){
  const b=city.blocks[p.seed],mine=quarter.block(p.seed);
  assert.deepEqual([mine.x,mine.z,mine.w,mine.d],[b.x,b.z,b.w,b.d],p.id+' block');
  assert.ok(p.width<b.w,p.id+' fits its block');
  // no place shares a block with a food counter, a shop or an apartment door
  for(const other of [...city.businesses,...city.addresses])assert.ok(Math.hypot(other.x-p.x,other.z-p.z)>20,p.id+' clear of '+other.id);
 }
});

test('every notice and every person in the quarter can be walked up to, and is on the map',()=>{
 const street=F.layout(city.city);
 for(const p of quarter.places){
  const item=street.interactions.find(i=>i.id===p.id);assert.ok(item,p.id);assert.equal(item.action,'hq-notice');
  assert.equal(explorer.blocked(item.position[0],item.position[2],street),false,p.id+' notice');
  assert.ok(p.notice.length>20&&p.notice.length<200);
 }
 for(const person of quarter.people){
  assert.ok(city.residents.includes(person),person.id+' is a High Quay resident');
  const item=street.interactions.find(i=>i.id===person.id);assert.ok(item,person.id);
  assert.equal(explorer.blocked(item.position[0],item.position[2],street),false,person.id);
  assert.ok(maps.places.some(s=>s.scene===city.city&&s.target[0]===item.position[0]&&s.target[1]===item.position[2]),person.id+' map pin');
  assert.ok(person.line&&person.name&&person.role);
  // people stand clear of one another and of the furniture
  for(const other of quarter.people)if(other!==person)assert.ok(Math.hypot(other.x-person.x,other.z-person.z)>2,person.id+' / '+other.id);
 }
 assert.equal(new Set(city.residents.map(p=>p.id)).size,city.residents.length);
});
