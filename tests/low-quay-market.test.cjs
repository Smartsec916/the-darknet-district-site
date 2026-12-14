'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const {parseGlb,ready}=require('../tools/assets/glb-lib.cjs');
const {STANDS,TABLES,greetingYaw,solids}=require('../void-runner/low-quay-court.js');

test('Low Quay kitchens, mess and gallery ship one vertex-coloured primitive each',async()=>{
 await ready;
 let bytes=0;
 for(const [name,tris,x,y,z] of [
  ['buns',11000,4.82,3.55,.84],['socket',11000,4.82,3.55,.84],
  ['mess',2700,1.15,.95,1.6],['pier',1550,2.001,4.45,.28]
 ]){
  const data=readFileSync(join(__dirname,'../void-runner/assets/models/low-quay',name+'.glb'));
  bytes+=data.length;
  const {json:g}=parseGlb(data);
  assert.ok(g.extensionsRequired.includes('EXT_meshopt_compression'));
  assert.equal(g.images?.length||0,0);
  assert.equal(g.meshes.length,1);
  assert.equal(g.meshes[0].primitives.length,1);
  const {attributes:a,indices}=g.meshes[0].primitives[0],pos=g.accessors[a.POSITION];
  assert.ok(g.accessors[indices].count<=tris*3,name);
  for(const key of ['NORMAL','COLOR_0'])assert.equal(g.accessors[a[key]].count,pos.count);
  assert.ok(pos.min[0]>=-x&&pos.max[0]<=x&&pos.min[1]>=0&&pos.max[1]<=y&&pos.min[2]>=-z&&pos.max[2]<=z,name);
 }
 assert.ok(bytes<1150000);
 assert.equal(TABLES.length,12);
});

test('decorative menu boards leave both service points and offers intact',()=>{
 assert.deepEqual(STANDS.map(s=>[s.id,s.item,s.price,s.cook]),[
  ['lq-food-stand-west','low-quay-footlong',12,'npc-cook-old'],
  ['lq-food-stand-east','low-quay-loaded-taco',12,'npc-cook-f']
 ]);
});
test('a greeting at either register has room for two speakers outside the grill',()=>{
 for(const stand of STANDS){
  const x=stand.x+Math.sin(stand.yaw)*1.7,z=stand.z,yaw=-stand.yaw;
  const angle=greetingYaw(stand,{x,z,yaw});
  for(const side of [-.575,.575]){
   const tx=x+Math.sin(angle)*1.8+Math.cos(angle)*side,tz=z+Math.cos(angle)*1.8-Math.sin(angle)*side;
   for(const {position:p,size:s,id} of solids()){
    assert.ok(Math.abs(tx-p[0])>=s[0]/2+.32||Math.abs(tz-p[2])>=s[2]/2+.32,id);
   }
  }
  assert.equal(greetingYaw(stand,{x,z,yaw:0}),0);
  assert.equal(greetingYaw(stand,{x,z:z+6,yaw}),yaw);
 }
});
