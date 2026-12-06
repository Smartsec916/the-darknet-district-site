const test=require('node:test'),assert=require('node:assert/strict');
const places=require('../void-runner/places.js'),road=require('../void-runner/quay-freight-road.js');
const city=require('../void-runner/low-quay.js'),explorer=require('../void-runner/exploration-controller.js');

test('each Stale editor destination starts on walkable ground in its registered scene',()=>{
 const sectors=new Set(),entries=places.jumpLocations('low-quay');
 for(const node of entries){
  const w=places.jumpEntry(node.id);
  assert.equal(w.location,'low-quay',node.id);
  assert.equal(w.walk,node.scene,node.id);
  const layout=w.walk==='planet-low-quay'?city.layout():road.layout(w.walk);
  const [x,y,z]=w.spawn;assert.ok([x,y,z].every(Number.isFinite),node.id);
  assert.equal(explorer.blocked(x,z,layout),false,node.id);
  sectors.add(w.walk);
 }
 for(const id of road.sectorIds)assert.ok(sectors.has(id),id);
});
test('map landmarks enter the actual interior or quarter at their registered coordinates',()=>{
 for(const [id,walk] of [['temple-dais','temple'],['corp-function-gate','corporate'],['milked-reception','milked'],['district-hall','darknet-district'],['vesper-workshop','vesper']]){
  assert.equal(places.jumpEntry(id).walk,walk);
  assert.deepEqual(places.jumpEntry(id).spawn,places.target(id));
 }
 for(const id of ['industrial','industrial-rail']){
  assert.equal(places.jumpEntry(id).quarter,id);
  assert.deepEqual(places.jumpEntry(id).spawn,places.node(id).enter.spawn);
 }
});
