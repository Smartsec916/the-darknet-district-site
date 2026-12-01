const test=require('node:test'),assert=require('node:assert/strict');
const city=require('../void-runner/high-quay.js'),F=require('../void-runner/quay-freight-road.js');
const housing=require('../void-runner/apartments.js'),catalog=require('../void-runner/consumables.js');
const explorer=require('../void-runner/exploration-controller.js'),maps=require('../void-runner/quay-location-maps.js');
test('High Quay street counters and people have reachable prompts and editor map pins',()=>{
 const street=F.layout(city.city),data=catalog.seed();
 for(const p of [...city.residents,...city.businesses]){
  const item=street.interactions.find(i=>i.id===p.id);assert.ok(item);
  const [x,,z]=item.position;assert.equal(explorer.blocked(x,z,street),false,p.id);
  assert.ok(maps.places.some(s=>s.scene===city.city&&s.target[0]===x&&s.target[1]===z),p.id);
  if(item.vendor)assert.ok(data.vendors.find(v=>v.entity===item.vendor)?.entries.length);
 }
 for(const d of city.addresses){
  assert.equal(housing.door(d.id).scene,city.city);assert.ok(!explorer.blocked(...d.front,street));
  assert.ok(housing.residenceInstances(city.homes).some(h=>h.door===d.id));
 }
});
