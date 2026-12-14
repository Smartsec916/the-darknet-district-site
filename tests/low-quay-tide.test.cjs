'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {join}=require('node:path');
const {readFileSync}=require('node:fs');
const {parseGlb,accessor,ready}=require('../tools/assets/glb-lib.cjs');

test('the four passage ends share a compact pump with walkable head clearance',async()=>{
 await ready;
 const data=readFileSync(join(__dirname,'../void-runner/assets/models/low-quay/sluice.glb'));
 assert.ok(data.length<180000);
 const glb=parseGlb(data),g=glb.json;
 assert.equal(g.meshes.length,1);
 assert.equal(g.meshes[0].primitives.length,1);
 const p=g.meshes[0].primitives[0],a=p.attributes;
 assert.ok(g.accessors[p.indices].count<=3600*3);
 assert.equal(g.images?.length||0,0);
 assert.equal(g.accessors[a.COLOR_0].count,g.accessors[a.POSITION].count);
 const v=accessor(glb,a.POSITION).values;
 for(let i=0;i<v.length;i+=3){
  const x=v[i],y=v[i+1],out=-v[i+2];
  assert.ok(Math.abs(x)<=1.72&&y>=0&&y<5.1);
  assert.ok(out<=(y<2.3?.212:.96),'front must stay inside player clearance');
 }
});
