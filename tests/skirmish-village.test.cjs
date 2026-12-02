const test=require('node:test'),assert=require('node:assert/strict');
const arena=require('../void-runner/skirmish-village.js');
const village=require('../void-runner/vesper-sites-data.js').village;
const sites=require('../void-runner/vesper-sites.js');
const explorer=require('../void-runner/exploration-controller.js');
test('Cinderwash Crossing copies the village and puts the teams at opposing road entrances',()=>{
 const l=arena.layout;
 assert.equal(l.name,sites.sites().find(s=>s.id==='village').name);
 assert.equal(l.solids.length,village.solids.length);
 assert.ok(l.spawn[0]<-50);
 for(const [x,z] of arena.posts[0].enemies){assert.ok(x>50);assert.ok(!explorer.blocked(x,z,l));}
 assert.ok(!explorer.blocked(l.spawn[0],l.spawn[2],l));
 const [x,z]=l.bounds;
 for(const [px,pz] of [[-x,0],[x,0],[0,-z],[0,z]])assert.ok(explorer.blocked(px,pz,l));
 for(let i=-50;i<=50;i++)assert.equal(explorer.blocked(i,l.spawn[2],l),false);
});
