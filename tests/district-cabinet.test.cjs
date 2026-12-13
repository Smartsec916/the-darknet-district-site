const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const N=require('../void-runner/neochinatown.js');
const {parseGlb,ready}=require('../tools/assets/glb-lib.cjs');

test('the five play stations share one compact CRT shell and a local trim sheet',async()=>{
 const key='district:cabinet',def=N.modelsFor('interior')[key];
 assert.ok(def);
 assert.equal(N.modelsFor('street')[key],undefined);
 await ready;
 const {json:g}=parseGlb(readFileSync(join(__dirname,'../void-runner',def.src)));
 assert.ok(g.extensionsRequired.includes('EXT_meshopt_compression'));
 assert.equal(g.images?.length||0,0);
 assert.equal(g.meshes.length,1);
 assert.equal(g.meshes[0].primitives.length,1);
 const {attributes:a,indices}=g.meshes[0].primitives[0],position=g.accessors[a.POSITION];
 assert.ok(g.accessors[indices].count/3<=2000);
 for(const name of ['NORMAL','TEXCOORD_0','COLOR_0'])assert.equal(g.accessors[a[name]].count,position.count);
 assert.equal(g.accessors[a.TEXCOORD_0].normalized,true);
 const [x,y,z]=position.max,[left,bottom,back]=position.min;
 assert.ok(x<=.375&&left>=-.375&&Math.abs(bottom)<1e-5&&y<=2.08);
 assert.ok(z<=.46&&back>=-.605);
 assert.equal(N.arcade.length,5);
});
