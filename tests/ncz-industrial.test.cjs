const test=require('node:test'),assert=require('node:assert/strict');
const I=require('../void-runner/ncz-industrial'),N=require('../void-runner/neochinatown'),E=require('../void-runner/exploration-controller');
const Q=require('../void-runner/ncz-quarters'),R=require('../void-runner/road-taxi-rules');
function reachable(layout,from,points){
 const key=(x,z)=>x+','+z,seen=new Set(),todo=[from];
 for(let i=0;i<todo.length;i++){
  const [x,z]=todo[i];
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const a=x+dx,b=z+dz,k=key(a,b);if(seen.has(k)||E.blocked(a,b,layout)||E.blocked(x+dx/2,z+dz/2,layout))continue;
   seen.add(k);todo.push([a,b]);
  }
 }
 for(const [x,z] of points)assert.ok(seen.has(key(x,z)),x+','+z+' must be reachable');
}
test('from the freight gate, a walker reaches both sheds, office, rear road and rail gate',()=>{
 const L=N.layout('street',I.yard);
 reachable(L,[3,-119],[[-69,-152],[-25,-152],[-9,-107],[-45,-173],[-93,-119],[-47,-118]]);
 for(const w of I.layout(I.yard).workers)for(let z=w.z;z<=w.end;z+=.25)assert.ok(!E.blocked(w.x,z,L),'staff path');
 assert.ok(E.blocked(-9,-105.5,L),'service counter separates driver and clerk');
 for(const x of [-69,-25])assert.ok(!E.blocked(x,-129,L),'dock approach');
});
test('both platforms are reachable around the buffer and the track bed is closed to pedestrians',()=>{
 const L=N.layout('street',I.station);reachable(L,[-104,-119],[[-129,-125],[-142,-125],[-135,-89],[-119,-125]]);
 assert.ok(E.blocked(-135,-118,L));assert.equal(Q.gatesBetween('industrial','industrial-rail'),null);
 assert.ok(R.network(I.yard).none&&R.network(I.station).none);
});
test('destination definitions generate separate boarding points without creating cities',()=>{
 assert.equal(I.connections.destinations.length,0);
 const r={id:'fixture',name:'Test service',walk:'test-scene',spawn:[1,1.7,2],z:-135};
 try{assert.ok(I.addDestination(r));assert.ok(!I.addDestination(r));assert.ok(!I.addDestination({...r,id:'out-of-bounds',z:-10}));
  const p=I.layout(I.station).interactions.find(p=>p.destination==='fixture');assert.equal(p.action,'industrial-board');assert.deepEqual(p.position,[-128.2,1.6,-135]);
 }finally{I.connections.destinations.length=0;}
});
test('ground floor clears other surface quarters and resolves separately from the tunnels below',()=>{
 const places=require('../void-runner/places');
 for(const q of [I.yard,I.station]){
  const [a,b,c,d]=I.quarters[q].streets[0];
  for(const other of Q.IDS.filter(k=>k!==q&&k!=='underground'))for(const [x0,x1,z0,z1] of Q.region(other))
   assert.ok(Math.min(b,x1)<=Math.max(a,x0)||Math.min(d,z1)<=Math.max(c,z0),q+' intersects '+other);
 }
 const x=-2.73,z=-118;
 assert.equal(Q.settle([x,1.7,z],I.yard).quarter,I.yard);
 assert.equal(places.deepest({scene:'neochinatown',x,y:1.7,z}),'industrial-yard');
 assert.match(places.deepest({scene:'neochinatown',x,y:-1.3,z}),/^under-/);
});
