const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const N=require('../void-runner/neochinatown.js');
const {parseGlb,ready}=require('../tools/assets/glb-lib.cjs');

for(const [name,limit,bounds] of [
 ['oxygen',4700,[6.54,1.113,10.03]],
 ['booth',2200,[1.75,1.29,1.44]]
])test('District '+name+' fits the lounge and shares the aisle trim',async()=>{
 const key='district:'+name,def=N.modelsFor('interior')[key];
 assert.ok(def);
 assert.equal(N.modelsFor('street')[key],undefined);
 await ready;
 const {json:g}=parseGlb(readFileSync(join(__dirname,'../void-runner',def.src)));
 assert.ok(g.extensionsRequired.includes('EXT_meshopt_compression'));
 assert.equal(g.images?.length||0,0);
 assert.equal(g.meshes.length,1);
 assert.equal(g.meshes[0].primitives.length,1);
 const {attributes:a,indices}=g.meshes[0].primitives[0],position=g.accessors[a.POSITION];
 assert.ok(g.accessors[indices].count/3<=limit);
 for(const name of ['NORMAL','TEXCOORD_0','COLOR_0'])assert.equal(g.accessors[a[name]].count,position.count);
 assert.equal(g.accessors[a.TEXCOORD_0].normalized,true);
 for(const [axis,limit] of bounds.entries()){
  assert.ok(position.max[axis]<=limit);
  assert.ok(position.min[axis]>=(axis===1?0:-limit));
 }
});
