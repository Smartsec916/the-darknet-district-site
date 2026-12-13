const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const N=require('../void-runner/neochinatown.js');
const {parseGlb,ready}=require('../tools/assets/glb-lib.cjs');

test('the terminal shares District textures and stays inside the configured kiosk base',async()=>{
 const key='district:service-terminal',def=N.modelsFor('interior')[key];
 assert.ok(def);
 assert.equal(N.modelsFor('street')[key],undefined);
 await ready;
 const {json:g}=parseGlb(readFileSync(join(__dirname,'../void-runner',def.src)));
 assert.ok(g.extensionsRequired.includes('EXT_meshopt_compression'));
 assert.equal(g.images?.length||0,0);
 assert.equal(g.meshes.length,1);
 assert.equal(g.meshes[0].primitives.length,1);
 const {attributes:a,indices}=g.meshes[0].primitives[0],position=g.accessors[a.POSITION];
 assert.ok(g.accessors[indices].count/3<=2300);
 for(const name of ['NORMAL','TEXCOORD_0','COLOR_0'])assert.equal(g.accessors[a[name]].count,position.count);
 assert.equal(g.accessors[a.TEXCOORD_0].normalized,true);
 const zone=N.layout('interior');
 assert.ok(Math.abs(position.min[1])<1e-5);
 for(const {id} of zone.kiosks){
  const {size}=zone.solids.find(s=>s.id===id);
  for(const axis of [0,2]){
   assert.ok(position.min[axis]>=-size[axis]/2&&position.max[axis]<=size[axis]/2);
  }
 }
});
