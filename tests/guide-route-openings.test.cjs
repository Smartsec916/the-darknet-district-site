const test=require('node:test'),assert=require('node:assert/strict');
const guide=require('../void-runner/guide-route.js'),city=require('../void-runner/neochinatown.js');
test('the seven District hall portals match the clear spans in the collision walls',()=>{
 const solids=city.layout('interior').solids,g=guide.graphFor('neochinatown');
 for(const [name,a,b,axis] of [
  ...['vr','vend','arcade','bar','shop','meeting'].map((name,i)=>{const wall='hall-'+(i<3?'west':'east')+'-';return [name,wall+i%3,wall+(i%3+1),2];}),
  ['pods','pods-rear-sw','pods-rear-se',0]]){
  const [lo,hi]=[a,b].map(id=>solids.find(s=>s.id===id)).sort((a,b)=>a.position[axis]-b.position[axis]);
  const start=lo.position[axis]+lo.size[axis]/2,end=hi.position[axis]-hi.size[axis]/2;
  const portal=g.portals.find(p=>p.id==='district-'+name+'-door');
  assert.ok(Math.abs(portal.half-(end-start)/2)<1e-6,name+' width');
  assert.ok(Math.abs((axis===2?portal.z:portal.x)-(end+start)/2)<1e-6,name+' centre');
  assert.ok(Math.abs((axis===2?portal.x:portal.z)-lo.position[2-axis])<1e-6,name+' plane');
 }
});
test('the arrow leads a blind walker around a wall corner in both directions',()=>{
 const loc={id:'fixture',bounds:[9,9],solids:[{id:'fence',position:[0,0,0],size:[.12,2,4]}]};
 const explorer=require('../void-runner/exploration-controller.js'),graph=guide.graphFor(loc.id,null,loc);
 const ends=[{x:-2,z:-1},{x:2,z:1}],walkers=ends.map((p,i)=>({p:{...p},goal:ends[1-i],f:guide.follower()}));
 for(let tick=0;tick<200;tick++)for(const w of walkers){
  if(Math.hypot(w.goal.x-w.p.x,w.goal.z-w.p.z)<.15)continue;
  const o=w.f.update({graph,scene:loc.id,solids:loc.solids,player:w.p,goal:w.goal,key:'walk',dt:1/60});
  assert.ok(o);w.p.x+=.065*Math.sin(o.bearing);w.p.z+=.065*Math.cos(o.bearing);
  assert.equal(explorer.blocked(w.p.x,w.p.z,loc),false);
 }
 for(const w of walkers)assert.ok(Math.hypot(w.goal.x-w.p.x,w.goal.z-w.p.z)<.15);
});
test('reopening a door restores the direct guide leg while the player is standing still',()=>{
 const door={id:'sliding',position:[0,0,0],size:[.2,2,3],open:false},loc={id:'fixture',bounds:[8,8],solids:[door]};
 const f=guide.follower(),args={graph:guide.graphFor(loc.id,null,loc),scene:loc.id,solids:loc.solids,player:{x:-3,z:0},goal:{x:3,z:0},key:'walk',dt:1/60};
 assert.equal(f.update(args).waypoint.kind,'corner');door.open=true;assert.equal(f.update(args).waypoint.kind,'goal');
 door.open=false;assert.equal(f.update(args).waypoint.kind,'corner');
});
test('all three underground checkpoint door feet stay in the tunnel graph',()=>{
 const g=guide.graphFor('neochinatown'),stairs=g.portals.filter(p=>p.transition&&p.inside&&p.id.startsWith('stairs:'));
 assert.equal(stairs.length,3);
 for(const p of stairs)for(const offset of [-.3,0,.3]){
  assert.equal(guide.regionAt(g,p.inside.x+p.nx*offset,p.inside.z+p.nz*offset,'underground'),p.b,p.id);
 }
});
test('a failed local search keeps the arrow visible and retries after meaningful movement',t=>{
 const escort=require('../void-runner/npc-escort.js'),probe=t.mock.method(escort,'gridRoute',()=>null);
 const f=guide.follower(),wall={position:[0,0,0],size:[1,2,20]},args={scene:'fixture',solids:[wall],goal:{x:8,z:0},key:'walk',dt:1/60};
 for(const x of [-8,-7.8,-7.4,-7])assert.ok(f.update({...args,player:{x,z:0}}));
 assert.equal(probe.mock.callCount(),1);
 assert.ok(f.update({...args,player:{x:-3.5,z:0}}));assert.equal(probe.mock.callCount(),2);
});
test('the guide finishes the Vesper delivery past the end of the road and leads back out',()=>{
 const loc=require('../void-runner/opening-data.js').layout(),road=require('../void-runner/vesper-world.js');
 const yard=require('../void-runner/vesper-sites.js').sites().find(s=>s.id==='facility').area;
 const ends=[road.centreline().at(-20),{x:yard[1]-.5,z:(yard[2]+yard[3])/2}],graph=guide.graphFor(loc.id,'station',loc);
 const explorer=require('../void-runner/exploration-controller.js');
 for(let i=0;i<2;i++){
  const p={...ends[i]},goal=ends[1-i],f=guide.follower(),remaining=()=>Math.hypot(p.x-goal.x,p.z-goal.z);
  for(let tick=0;tick<4000&&remaining()>2.6;tick++){
   const r=f.update({graph,scene:loc.id,solids:loc.solids,player:p,goal,key:'freight',dt:1/60});
   assert.ok(r);p.x+=.065*Math.sin(r.bearing);p.z+=.065*Math.cos(r.bearing);assert.ok(!explorer.blocked(p.x,p.z,loc));
  }
  assert.ok(remaining()<=2.6,'arrives without doubling back to the road');
 }
});
