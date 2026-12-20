const test=require('node:test'),assert=require('node:assert/strict');
const arena=require('../void-runner/skirmish-village.js');
const village=require('../void-runner/vesper-sites-data.js').village;
const sites=require('../void-runner/vesper-sites.js');
const explorer=require('../void-runner/exploration-controller.js');
const zones=require('../void-runner/zones.js');
test('Cinderwash starts and routes use the campaign town with screened flag yards',()=>{
 const l=arena.soloLayout,site=sites.sites().find(s=>s.id==='village');
 assert.equal(l.name,site.name);
 assert.equal(l.solids.length,site.solids.length);
 assert.deepEqual(l.spawn,[-49,1.68,19]);
 const enemies=arena.soloPosts[0].enemies;
 assert.deepEqual(enemies[0],[40,-21]);
 for(const [x,z] of enemies){
  assert.ok(!explorer.blocked(x,z,l));
  for(const px of [-49,-50])assert.equal(zones.lineClear({x:px,z:19},{x,z},l.solids),false);
 }
 for(const route of arena.patrols){
  for(let i=0;i<route.length;i++){
   const a=route[i],b=route[(i+1)%route.length],steps=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)*4);
   for(let j=0;j<=steps;j++)assert.ok(!explorer.blocked(a.x+(b.x-a.x)*j/steps,a.z+(b.z-a.z)*j/steps,l),'obstructed route leg '+i);
  }
 }
 const [x,z]=l.bounds;
 for(const [px,pz] of [[-x,0],[x,0],[0,-z],[0,z]])assert.ok(explorer.blocked(px,pz,l));
});
test('both shops offer reachable resupply at the same site coordinates in campaign and Skirmish',()=>{
 const site=sites.sites().find(s=>s.id==='village');
 for(const c of arena.crates){
  const prompt=site.interactions.find(i=>i.id==='cinderwash-ammo-'+c.id);
  const [ox,oz]=village.zone.origin;
  assert.deepEqual([prompt.position[0]-ox,prompt.position[2]-oz],[c.x,c.z+1]);
  assert.ok(explorer.blocked(c.x,c.z,arena.soloLayout));
  assert.ok(!explorer.blocked(c.x-1,c.z,arena.soloLayout));
 }
 const ammo={reserve:11};
 assert.equal(sites.refillReserve(ammo,48),37);
 assert.equal(sites.refillReserve(ammo,48),0);
 ammo.reserve=100;assert.equal(sites.refillReserve(ammo,96),0);assert.equal(ammo.reserve,100);
});

test('the full back-lot track clears the visible fences baked into the village model',()=>{
 // Endpoints authored in tools/assets/vesper/build_vesper_village.py, in site metres.
 const fences=[[-44,20,-44,26],[-44,26,-21,26],[9,21,30,21],[-43,-21,-18,-21],[26,-22,36,-22]];
 for(const route of [sites.backLane,sites.streetRun]){
  for(let i=1;i<route.length;i++){
   const [ax,az]=route[i-1],[bx,bz]=route[i],steps=Math.ceil(Math.hypot(bx-ax,bz-az)*20);
   for(let j=0;j<=steps;j++){
    const x=ax+(bx-ax)*j/steps,z=az+(bz-az)*j/steps;
    for(const [x1,z1,x2,z2] of fences){
     const fx=Math.min(Math.max(x,x1),x2),fz=Math.min(Math.max(z,z1),z2);
     assert.ok(Math.hypot(x-fx,z-fz)>1.25,'track clips yard fence at '+[x,z]);
    }
   }
  }
 }
});
