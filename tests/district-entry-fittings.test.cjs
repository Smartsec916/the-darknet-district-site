const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const N=require('../void-runner/neochinatown.js');
const {parseGlb,ready}=require('../tools/assets/glb-lib.cjs');

for(const [key,budget,lo,hi] of [
 ['entry:leaf',1450,[-1.41,-1.55,-.105],[1.41,1.55,0]],
 ['entry:reader',1800,[-.3,0,-.25],[.3,1.5,.25]]
])test(key+' fits the existing entrance on both sides of the district transition',async()=>{
 const def=N.modelsFor('interior')[key];
 assert.ok(def);
 for(const q of ['oldtown','outskirts','far-south'])assert.deepEqual(N.modelsFor('street',q)[key],def);
 await ready;
 const {json:g}=parseGlb(readFileSync(join(__dirname,'../void-runner',def.src)));
 assert.ok(g.extensionsRequired.includes('EXT_meshopt_compression'));
 assert.equal(g.images?.length||0,0);
 assert.equal(g.meshes.length,1);
 assert.equal(g.meshes[0].primitives.length,1);
 const {attributes:a,indices}=g.meshes[0].primitives[0],position=g.accessors[a.POSITION];
 assert.ok(g.accessors[indices].count/3<=budget);
 for(const attr of ['NORMAL','TEXCOORD_0','COLOR_0'])assert.equal(g.accessors[a[attr]].count,position.count);
 for(let i=0;i<3;i++){
  assert.ok(position.min[i]>=lo[i]-.00001);
  assert.ok(position.max[i]<=hi[i]+.00001);
 }
});
