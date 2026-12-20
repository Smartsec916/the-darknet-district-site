'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const graphs=require('../void-runner/chance-encounter-streets.json');
const engine=require('../void-runner/chance-encounter');
const neo=require('../void-runner/neochinatown');
const low=require('../void-runner/low-quay');
const freight=require('../void-runner/quay-freight-road');
const walk=require('../void-runner/exploration-controller');
const escort=require('../void-runner/npc-escort');

test('city encounters have open approach lanes and editor-valid choices with distinct endings',()=>{
 const ids=new Set(),cities=new Map();
 for(const g of graphs){
  assert.ok(!ids.has(g.id));ids.add(g.id);
  const p=g.playtest,a=g.cast[0];
  const location=p.scene==='sacramento'?neo.layout('street',p.quarter):p.scene==='planet-low-quay'?low.layout():freight.layout(p.scene);
  assert.equal(engine.matchesScene(p,location),true,g.id);
  assert.deepEqual(engine.validate(g),[],g.id);
  assert.equal(walk.blocked(p.x,p.z,location),false,g.id);
  assert.equal(walk.blocked(a.x,a.z,location),false,g.id);
  const route=escort.gridRoute(a,p,location.solids,{radius:.32,grid:.5,pad:14});
  assert.ok(route?.length&&Math.hypot(route.at(-1).x-p.x,route.at(-1).z-p.z)<.7,g.id);
  const endings=g.nodes.filter(n=>n.kind==='end');
  assert.ok(endings.length>=3&&endings.some(n=>n.id==='pass'));
  for(const n of g.nodes.filter(n=>n.kind==='choice'))assert.ok(n.edges.length>=2);
  if(g.conditions.afterEncounter){
   const prior=graphs.find(h=>h.id===g.conditions.afterEncounter);
   assert.ok(prior.nodes.some(n=>n.kind==='end'&&n.id===g.conditions.afterOutcome));
  }
  const here=cities.get(p.scene)||[];
  for(const other of here)assert.ok(Math.hypot(p.x-other.x,p.z-other.z)>2*g.conditions.radius,g.id);
  here.push(p);cities.set(p.scene,here);
 }
 assert.equal(cities.size,3);
});
