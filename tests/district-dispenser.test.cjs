const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const N=require('../void-runner/neochinatown.js');
const {parseGlb,ready}=require('../tools/assets/glb-lib.cjs');

test('the dispenser uses shared trim, fits the existing alcove and includes no private assets',async()=>{
 const key='district:dispenser',def=N.modelsFor('interior')[key];
 assert.ok(def);
 assert.equal(N.modelsFor('street')[key],undefined);
 await ready;
 const {json:g}=parseGlb(readFileSync(join(__dirname,'../void-runner',def.src)));
 assert.ok(g.extensionsRequired.includes('EXT_meshopt_compression'));
 assert.equal(g.images?.length||0,0);
 assert.equal(g.meshes.length,1);
 assert.equal(g.meshes[0].primitives.length,1);
 const {attributes:a,indices}=g.meshes[0].primitives[0],position=g.accessors[a.POSITION];
 assert.ok(g.accessors[indices].count/3<=4500);
 for(const name of ['NORMAL','TEXCOORD_0','COLOR_0'])assert.equal(g.accessors[a[name]].count,position.count);
 assert.equal(g.accessors[a.TEXCOORD_0].normalized,true);
 // The glTF loader reflects X. The hinge projects 29 mm beyond the case.
 const [x,y,z]=position.max,[left,bottom,back]=position.min;
 assert.ok(x<=.51&&left>=-.54&&Math.abs(bottom)<1e-5&&y<=2.32);
 assert.ok(z<=.83&&back>=-.83); // 1.9 m between machines
});
