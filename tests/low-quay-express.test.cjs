'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const {runInNewContext}=require('node:vm');
const {parseGlb,accessor,ready}=require('../tools/assets/glb-lib.cjs');
const ramps=require('../void-runner/quay-boarding-ramps.js');
const read=name=>readFileSync(join(__dirname,'../void-runner/',name));

test('shuttle bays retain the door, headroom and centre aisle with compact shared geometry',async()=>{
 await ready;
 for(const [name,limit,budget] of [['express',200000,4000],['express-rib',110000,2200]]){
  const data=read('assets/models/low-quay/'+name+'.glb');
  assert.ok(data.length<limit);
  const glb=parseGlb(data),g=glb.json;
  assert.equal(g.meshes.length,1);
  assert.equal(g.meshes[0].primitives.length,1);
  const p=g.meshes[0].primitives[0],a=p.attributes;
  assert.ok(g.accessors[p.indices].count<=budget*3);
  assert.equal(g.images?.length||0,0);
  assert.equal(g.accessors[a.COLOR_0].count,g.accessors[a.POSITION].count);
  const v=accessor(glb,a.POSITION).values;
  for(let i=0;i<v.length;i+=3){
   const x=Math.abs(v[i]),y=v[i+1],z=Math.abs(v[i+2]);
   if(name==='express'){
    assert.ok(y>=.47&&y<=3.36&&x<=1.57,'inside car shell');
    assert.ok(4.85-z>=ramps.city.width/2&&4.85+z<8.5,'opening and bulkhead');
    assert.ok(y>2.3||x>.90,'clear aisle');
   }else assert.ok(4.37+y>3.7&&x<4.1,'platform headroom');
  }
 }
});

test('both door pairs unplug before sliding and seal before either kind of departure',()=>{
 const src=read('low-quay.js').toString(),positions=[];
 const state={ride:null,commuting:null,expressCars:[{doors:[-1,1].map((sign,i)=>({sign,slide:{position:{set:(...p)=>positions[i]=p}}}))}]};
 const step=runInNewContext(src.slice(src.indexOf('  let lastDoorTime='),src.indexOf('  const stopName='))+'moveDoors',state);
 const open=()=>assert.deepEqual(positions,[[-.222,0,-1.126],[-.222,0,1.126]]);
 const shut=()=>assert.ok(positions.every(a=>a.every(v=>v===0)));
 step(0,18);open();
 for(let i=1;i<=30;i++)step(i*50,1.5-i*.05);
 shut();
 state.commuting={};step(2500,0);shut();
 state.commuting=null;step(2600,18);
 assert.ok(positions[0][0]<0&&positions[0][2]===0);
 for(let i=1;i<=26;i++)step(2600+i*50,18);
 open();
 state.ride={t:-1.44};
 for(let i=1;i<=26;i++){state.ride.t+=.05;step(3900+i*50,18);}
 shut();
 state.ride.t=3;step(8500,18);shut();
});

test('all ten visitors clear the ramp before turning and ride away from both cameras',()=>{
 const src=read('low-quay-court.js').toString();
 const path=runInNewContext(src.slice(src.indexOf(' function passengerPath('),src.indexOf(' function stageVisitors('))+'passengerPath',{P:Math.PI});
 const slots=[];
 for(let i=0;i<10;i++){
  const at=ramps.waypoint(ramps.city,(i%5-2)*.29),actor={at,indexInCrowd:i,seat:at.z-275};
  let prev;
  for(let j=0;j<=100;j++){
   const pos=path({...actor,crossing:j/100},ramps);
   if(pos.x<5.3)assert.equal(pos.z,actor.seat);
   if(prev)assert.ok(Math.hypot(pos.x-prev.x,pos.z-prev.z)<.1);
   prev=pos;
  }
  assert.ok(Math.abs(prev.x-6)<.5&&prev.z>-7.5&&prev.z<-1.5&&prev.y===.67);
  for(const p of slots)assert.ok(Math.hypot(p.x-prev.x,p.z-prev.z)>.8);
  slots.push(prev);
 }
});

test('the cab cannot hide scenery visible through the side windows, even at oblique angles',()=>{
 const src=read('low-quay.js').toString(),trainRoot={position:{z:210}};
 const hidden=runInNewContext(src.slice(src.indexOf('  function behindCab('),src.indexOf('  function insideShuttle('))+'behindCab',{trainRoot});
 for(const dir of [-1,1]){
  const eye={x:6.15,y:1.68,z:210+dir*9};
  const box=(x,y,d)=>({minimumWorld:{x:x-1,y:y-1,z:eye.z+d-1},maximumWorld:{x:x+1,y:y+1,z:eye.z+d+1}});
  assert.equal(hidden(box(6,2,dir*150),eye),true);
  assert.equal(hidden(box(6,2,dir*8),eye),false);
  assert.equal(hidden(box(20,2,dir*30),eye),false);
  assert.equal(hidden(box(6,20,dir*30),eye),false);
  for(let d=-300;d<=300;d+=13)for(let x=-51;x<60;x+=7)for(let y=-20;y<38;y+=6){
   const b=box(x,y,d);
   if(!hidden(b,eye))continue;
   for(const p of [b.minimumWorld,b.maximumWorld]){
    const u=(210+Math.sign(d)*17.9-eye.z)/(p.z-eye.z);
    assert.ok(u>0&&u<1);
    assert.ok(Math.abs(eye.x+(p.x-eye.x)*u-6)<1.65);
    const hit=eye.y+(p.y-eye.y)*u;
    assert.ok(hit>.45&&hit<3.75);
   }
  }
 }
});

test('pier and berth occlusion only runs during the primary ride evaluation',()=>{
 const src=read('low-quay.js').toString();
 const filter=src.slice(src.indexOf('  function clubGuest('),src.indexOf('  for(const mesh of world.getChildMeshes())distanceFilter'));
 const scene={activeCamera:{globalPosition:{z:0}},frustumPlanes:[]};
 const context={scene,world:{},cabEye:{},yardEye:null,sealedRoom:null,FACADE_ID:'unused',behindCab:()=>true};
 const {distanceFilter,restoreVisibility}=runInNewContext(filter+'\n;({distanceFilter,restoreVisibility})',context);
 for(const name of ['pole-i','ship:starter-hull']){
  const original=()=>true;
  const mesh={name,isDescendantOf:()=>true,isInFrustum:original,getBoundingInfo:()=>({boundingBox:{}})};
  distanceFilter(mesh);
  const visible=()=>mesh.isInFrustum(scene.frustumPlanes);
  assert.equal(visible(),false);
  assert.equal(mesh.isInFrustum([]),true);
  mesh.hasInstances=true;assert.equal(visible(),true);mesh.hasInstances=false;
  mesh.hasThinInstances=true;assert.equal(visible(),true);mesh.hasThinInstances=false;
  scene.activeCamera.isRigCamera=true;assert.equal(visible(),true);scene.activeCamera.isRigCamera=false;
  context.cabEye=null;assert.equal(visible(),true);context.cabEye={};
  restoreVisibility.get(mesh)();assert.equal(mesh.isInFrustum,original);
 }
});
