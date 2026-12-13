const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const N=require('../void-runner/neochinatown.js');
const {parseGlb,ready}=require('../tools/assets/glb-lib.cjs');

for(const [name,budget,w,h,back,front] of [
 ['concourse',2100,.356,1.88,-.574,.574],
 ['cradle',3900,1.101,2.531,-.063,.318]
])test('the '+name+' stays within the existing VR fitting footprint',async()=>{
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
 assert.ok(g.accessors[indices].count/3<=budget);
 for(const attr of ['NORMAL','TEXCOORD_0','COLOR_0'])assert.equal(g.accessors[a[attr]].count,position.count);
 assert.equal(g.accessors[a.TEXCOORD_0].normalized,true);
 const [x,y,z]=position.max,[left,bottom,rear]=position.min;
 assert.ok(x<=w&&left>=-w&&Math.abs(bottom)<1e-5&&y<=h);
 assert.ok(z<=front&&rear>=back);
});
