'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const {parseGlb,ready}=require('../tools/assets/glb-lib.cjs');
const club=require('../void-runner/low-quay-club.js');

for(const [name,budget,stage] of [['petal',11000,true],['wire',8000,true],['velour',4800,false],['rivet',4600,false]]){
 test('The '+name+' kit fits the mirrored venue frame',async()=>{
  await ready;
  const data=readFileSync(join(__dirname,'../void-runner/assets/models/low-quay',name+'.glb'));
  assert.ok(data.length<(stage?530000:250000));
  const {json:g}=parseGlb(data);
  assert.ok(g.extensionsRequired.includes('EXT_meshopt_compression'));
  assert.equal(g.images?.length||0,0);
  assert.equal(g.meshes.length,1);
  assert.equal(g.meshes[0].primitives.length,1);
  const {attributes:a,indices}=g.meshes[0].primitives[0],p=g.accessors[a.POSITION];
  assert.ok(g.accessors[indices].count/3<=budget);
  for(const field of ['NORMAL','COLOR_0'])assert.equal(g.accessors[a[field]].count,p.count);
  const span=stage?club.STAGE.apothem+.55:1.48;
  for(const i of [0,2])assert.ok(p.min[i]>=-span&&p.max[i]<=span);
  assert.ok(p.min[1]>=0&&p.max[1]<=(stage?club.H-.199:1.1));
  // The first glTF axis is reflected on import. Leave the service aisle open.
  if(!stage)assert.ok(p.min[0]>-.51);
 });
}

test('venue culling releases on exit, at the threshold and for alternate cameras',()=>{
 const B=require('../void-runner/vendor/babylon-8.26.0.js');
 const src=readFileSync(require.resolve('../void-runner/low-quay.js'),'utf8');
 const body=src.slice(src.indexOf('  const rooms=(club()?.VENUES'),src.indexOf('  let yardEye=null;'));
 const wall={isEnabled:()=>true,isVisible:true,visibility:1,material:{alpha:1}};
 const scene={meshes:{find:()=>wall}},parent={position:{y:-8.6}};
 const evaluate=require('node:vm').runInNewContext(body+'\ninteriorOnly',{club:()=>club,B,scene,parent,CITY_Y:8.6,root:{}});
 const camera={name:'presentation-camera',minZ:.1};
 for(const v of club.VENUES){
  const eye=new B.Vector3(v.SPAWN.x,1.68,v.SPAWN.z);
  const aim=(target)=>{
   const view=B.Matrix.LookAtLH(eye,target,B.Axis.Y);
   const projection=B.Matrix.PerspectiveFovLH(.99,16/9,.1,500);
   scene.frustumPlanes=B.Frustum.GetPlanes(view.multiply(projection));
  };
  aim(new B.Vector3(v.DOOR.x,1.68,v.DOOR.z));
  assert.equal(evaluate(camera,eye),null);
  aim(new B.Vector3(v.STAGE.x,1.68,v.STAGE.z));
  assert.equal(evaluate(camera,eye),v.CLUB);
  assert.equal(evaluate({...camera,cameraRigMode:11},eye),null);
  assert.equal(evaluate({...camera,name:'portrait'},eye),null);
  assert.equal(evaluate(camera,new B.Vector3(v.DOOR.x,1.68,v.DOOR.z)),null);
  wall.isVisible=false;assert.equal(evaluate(camera,eye),null);wall.isVisible=true;
 }
});
