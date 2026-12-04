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
