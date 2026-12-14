'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {join}=require('node:path');
const {readFileSync}=require('node:fs');
const {parseGlb,accessor,ready}=require('../tools/assets/glb-lib.cjs');
const {KITCHEN,ARMS}=require('../void-runner/low-quay-club.js');

test('mirrored galley keeps both work aisles clear and supports each arm',async()=>{
 await ready;
 const data=readFileSync(join(__dirname,'../void-runner/assets/models/low-quay/galley.glb'));
 assert.ok(data.length<500000);
 const glb=parseGlb(data),g=glb.json;
 assert.equal(g.images?.length||0,0);
 assert.equal(g.meshes.length,1);
 assert.equal(g.meshes[0].primitives.length,1);
 const {attributes,indices}=g.meshes[0].primitives[0];
 assert.ok(g.accessors[indices].count<=10000*3);
 assert.equal(g.accessors[attributes.COLOR_0].count,g.accessors[attributes.POSITION].count);
 const p=accessor(glb,attributes.POSITION).values;
 const bases=new Set();
 const footprints=['counter','range','island','fridge','pass'].map(k=>KITCHEN[k]);
 for(let i=0;i<p.length;i+=3){
  const x=36.1-p[i],y=p[i+1],z=380.8+p[i+2];
  assert.ok(y>0&&y<=3.56);
  if(y>2.1)continue;
  assert.ok(footprints.some(([w,e,s,n])=>x>=w-.115&&x<=e+.115&&z>=s-.115&&z<=n+.115),
   'appliance outside collision footprint at '+[x,y,z]);
  for(const base of ARMS)if(Math.abs(Math.hypot(base.x-x,base.z-z)-.192)<.001&&Math.abs(y-.944)<.001)bases.add(base.id);
 }
 assert.equal(bases.size,ARMS.length);
});

test('the exterior tower remains visible at the doorway and in other camera passes',()=>{
 const src=readFileSync(require.resolve('../void-runner/low-quay.js'),'utf8');
 const filter=src.slice(src.indexOf('  function clubGuest('),src.indexOf('  for(const mesh of world.getChildMeshes())distanceFilter'));
 const scene={activeCamera:{globalPosition:{z:384}},frustumPlanes:[]};
 const context={scene,FACADE_ID:'lowquay:plugplay-facade',world:{},yardEye:null,cabEye:null,sealedRoom:{}};
 const {distanceFilter,restoreVisibility}=require('node:vm').runInNewContext(filter+'\n;({distanceFilter,restoreVisibility})',context);
 const original=()=>true;
 const mesh={name:context.FACADE_ID+'-Smoked glazing',isDescendantOf:()=>true,isInFrustum:original};
 distanceFilter(mesh);
 assert.equal(mesh.isInFrustum(scene.frustumPlanes),false);
 assert.equal(mesh.isInFrustum([]),true);
 context.sealedRoom=null;
 assert.equal(mesh.isInFrustum(scene.frustumPlanes),true);
 restoreVisibility.get(mesh)();
 assert.equal(mesh.isInFrustum,original);
});

test('both venues return each performer to the pole origin on successive changes',async()=>{
 const club=require('../void-runner/low-quay-club.js');
 const B=require('../void-runner/vendor/babylon-8.26.0.js');
 const src=readFileSync(require.resolve('../void-runner/low-quay-club.js'),'utf8');
 const body=src.slice(src.indexOf(' function stagePerformer('),src.indexOf(' api.build=function(c)'));
 const engine=new B.NullEngine();
 try{
  for(const venue of club.VENUES){
   const scene=new B.Scene(engine),parent=new B.TransformNode('test',scene);
   const changes=[];
   function group(name){
    return {name,isPlaying:false,stop(){this.isPlaying=false;},pause(){this.stop();},
     play(){this.isPlaying=true;if(/pole/i.test(name))changes.push(scene.transformNodes.find(t=>t.metadata?.character&&t.isEnabled()).position.asArray());}};
   }
   const model={instantiateModelsToScene:()=>({rootNodes:[],animationGroups:['PoleDance','low-quay-pole-routine','Walking'].map(group)})};
   const root={VoidAssets:{container:()=>model,loadContainer:async()=>model,ownInstance(){}}};
   const perform=require('node:vm').runInNewContext(body+'\nstagePerformer',{...club,root,performance,ikeKey:'ike',ikeModel:{src:'ike'},console});
   const tick=perform({B,scene,parent,Y:0,owned:[]},venue);
   tick(0,venue.SPAWN);
   await new Promise(resolve=>setImmediate(resolve));
   for(let i=1;i<=30*136;i++)tick(i/30,venue.SPAWN);
   assert.equal(changes.length,3);
   for(const position of changes)assert.deepEqual(position,[club.STAGE.x,club.STAGE.h+.02,club.STAGE.z]);
   scene.dispose();
  }
 }finally{engine.dispose();}
});

test('warehouse stock and independent trucks are culled only behind a closed club wall',()=>{
 const src=readFileSync(require.resolve('../void-runner/low-quay.js'),'utf8');
 const filter=src.slice(src.indexOf('  function clubGuest('),src.indexOf('  for(const mesh of world.getChildMeshes())distanceFilter'));
 const scene={activeCamera:{globalPosition:{z:384}},frustumPlanes:[]};
 const room={x0:-49,x1:-34,z0:361,z1:392};
 const c={scene,FACADE_ID:'lowquay:plugplay-facade',world:{},yardEye:null,cabEye:null,sealedRoom:room};
 const {distanceFilter,restoreVisibility}=require('node:vm').runInNewContext(filter+'\n;({distanceFilter,restoreVisibility})',c);
 for(const name of ['static','utility-vehicle-body_primitive0','quay:quay-loam-quay-loam','quay:quay-wafer-quay-wafer']){
  const original=()=>true;
  const b={minimumWorld:{x:-102,z:333},maximumWorld:{x:-98,z:346}};
  const owner={name:'standalone'};
  const m={name,material:{name:'lq-rack-deck'},parent:{parent:owner},isDescendantOf:()=>false,isInFrustum:original,getBoundingInfo:()=>({boundingBox:b})};
  distanceFilter(m);assert.equal(m.isInFrustum,original);
  if(name==='static')m.isDescendantOf=()=>true;
  else owner.name='utility-vehicle';
  distanceFilter(m);
  assert.equal(m.isInFrustum(scene.frustumPlanes),false);
  assert.equal(m.isInFrustum([]),true);
  for(const key of ['hasThinInstances','hasInstances']){m[key]=true;assert.equal(m.isInFrustum(scene.frustumPlanes),true);m[key]=false;}
  scene.activeCamera.isRigCamera=true;assert.equal(m.isInFrustum(scene.frustumPlanes),true);scene.activeCamera.isRigCamera=false;
  c.sealedRoom=null;assert.equal(m.isInFrustum(scene.frustumPlanes),true);c.sealedRoom=room;
  b.maximumWorld={x:-51,z:375};assert.equal(m.isInFrustum(scene.frustumPlanes),true);
  restoreVisibility.get(m)();assert.equal(m.isInFrustum,original);
 }
});
