'use strict';
const test = require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs');
const {briefingInvited,briefingApproach}=require('../void-runner/neochinatown.js');
const {parseGlb,accessor,ready}=require('../tools/assets/glb-lib.cjs');

test('The Leverage invitation applies only while the mission is active',()=>{
 const m={acquired:false,completed:false},s={universe:{missions:{'m011-leverage':m}}};
 assert.equal(briefingInvited(),false);
 assert.equal(briefingInvited({universe:{missions:{}}}),false);
 assert.equal(briefingInvited(s),false);
 m.acquired=true;
 assert.equal(briefingInvited(s),true);
 m.objectives={meet:true,deliver:true};
 assert.equal(briefingInvited(s),true);
 m.completed=true;
 assert.equal(briefingInvited(s),false);
});

test('A player can leave from either side of the table without the door closing on them',()=>{
 for(const side of [56.6,62.5,68.6])assert.equal(briefingApproach(13,side,true),true);
 for(const x of [-2,0,2]){
  assert.equal(briefingApproach(x,54,false),false);
  assert.equal(briefingApproach(x,58.9,false),false);
  assert.equal(briefingApproach(x,58.9,true),true);
  assert.equal(briefingApproach(x,62.5,false),true);
  assert.equal(briefingApproach(x,71,true),false);
 }
});

test('The private room kit stays outside the passage, table and map screen',async()=>{
 await ready;
 const bytes=fs.readFileSync('void-runner/assets/models/district/brief-liner.glb');
 assert.ok(bytes.length<300*1024);
 const glb=parseGlb(bytes);
 assert.equal(glb.json.meshes.length,1);
 const [mesh]=glb.json.meshes;
 assert.equal(mesh.primitives.length,1);
 const [part]=mesh.primitives,p=accessor(glb,part.attributes.POSITION);
 assert.equal(accessor(glb,part.attributes.COLOR_0).def.count,p.def.count);
 assert.ok(accessor(glb,part.indices).def.count<=7000*3);
 assert.ok(!glb.json.images?.length);
 for(let i=0;i<p.values.length;i+=3){
  const x=-p.values[i],y=p.values[i+1],z=p.values[i+2];
  assert.ok(x>3&&x<15&&z>56&&z<69&&y>=.01&&y<4.05);
  if(Math.abs(z-62.5)<2.6)assert.ok(y<.04,'only the floor crosses the central aisle');
  if(y>.04&&y<3.15&&x<14)assert.ok(Math.abs(z-62.5)>5.29);
 }
});
