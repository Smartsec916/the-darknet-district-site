const test=require('node:test'),assert=require('node:assert/strict');
const freight=require('../void-runner/quay-freight-road.js'),city=require('../void-runner/low-quay.js');
const explorer=require('../void-runner/exploration-controller.js'),vehicles=require('../void-runner/vehicle-rules.js');

test('the west warehouse gate and each return door land on walkable ground',()=>{
 const places=new Map([['planet-low-quay',city.layout()],...[freight.LOT,freight.HUB,freight.WEST].map(id=>[id,freight.layout(id)])]);
 const entry=places.get('planet-low-quay').interactions.find(i=>i.id==='west-apron-gate');
 assert.equal(entry.to,freight.LOT);
 for(const place of places.values())for(const door of place.interactions.filter(i=>i.action==='quay-freight-door')){
  assert.ok(!explorer.blocked(door.position[0],door.position[2],place),door.id+' approach');
  assert.ok(!explorer.blocked(door.spawn[0],door.spawn[2],places.get(door.to)),door.id+' arrival');
 }
});

test('the two-kilometre road carries a loaded rig around the bends and keeps it on deck',()=>{
 const {stations,LOT,WEST,CHECK,LENGTH}=freight;
 let length=0;
 const loaded={...vehicles.RIG_SPEC,circles:[-13.6,-12,-10,-8,-6,...vehicles.RIG_SPEC.circles]};
 for(let i=1;i<stations.length;i++){
  const a=stations[i-1],b=stations[i],dx=b.x-a.x,dz=b.z-a.z;length+=Math.hypot(dx,dz);
  if(b.s<24||b.s>LENGTH-24)continue;
  const id=b.s<CHECK?LOT:WEST,inBounds=(x,z,r)=>freight.deck(id,x,z,r);
  for(const lane of [-4,4])assert.equal(vehicles.collides(b.x+b.nx*lane,b.z+b.nz*lane,Math.atan2(dx,dz),{inBounds},loaded),false,'station '+b.s);
 }
 assert.ok(Math.abs(length-2000)<.001);
 const edge=freight.road(544,14);assert.equal(freight.deck(LOT,edge.x,edge.z,.38),false);
 assert.ok(freight.deck(LOT,freight.depot.x,freight.depot.z+18,1.46));
});
