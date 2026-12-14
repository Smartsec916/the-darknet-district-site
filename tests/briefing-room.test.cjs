'use strict';
const test = require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs');
const {briefingInvited,briefingApproach,behindBriefingWall,toWorld}=require('../void-runner/neochinatown.js');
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

test('Briefing visibility respects the doorway at both oblique angles and conservative actor bounds',()=>{
 const xyz=(x,z,y=1.68)=>{const [a,b]=toWorld(x,z);return {x:a,y,z:b}};
 const mid=xyz(3,62.5);
 for(const x of [4.1,6,9,13.9])for(const z of [57.1,60.1,62.5,64.9,67.9]){
  const eye=xyz(x,z);
  assert.equal(behindBriefingWall(eye,xyz(12,65,0),xyz(5,59,3)),false);
  for(const side of [-2,-1.95,0,1.95,2])for(const distance of [.3,2,6,12]){
   const slope=(mid.z+side-eye.z)/(mid.x-eye.x);
   const point={x:mid.x+distance,y:1.1,z:mid.z+side+slope*distance};
   assert.equal(behindBriefingWall(eye,point,point),false,'sight line through opening');
   assert.equal(behindBriefingWall(eye,{...point,z:point.z-1},{...point,z:point.z+1}),false);
  }
 }
 const eye=xyz(13.5,62.5);
 assert.ok(behindBriefingWall(eye,xyz(12,50),xyz(7,47)));
 assert.ok(behindBriefingWall(eye,xyz(-4,49),xyz(-6,47)));
 assert.ok(behindBriefingWall(eye,xyz(10,75),xyz(8,73)));
 assert.equal(behindBriefingWall(eye,xyz(0,66),xyz(0,65.6),1.65),false);
 assert.equal(behindBriefingWall(eye,xyz(6,55,0),xyz(3,52,4.25)),false);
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
