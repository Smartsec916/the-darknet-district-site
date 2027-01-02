'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const B=require('../void-runner/vendor/babylon-8.26.0.js');
const T=require('../void-runner/road-taxi-rules.js');
const source=fs.readFileSync(require.resolve('../void-runner/road-taxi.js'),'utf8');
const start=source.indexOf(' function paint(dt,time)'),end=source.indexOf(' function status()',start);
assert.ok(start>=0&&end>start);
const createPaint=new Function('world','visual','yawDelta',source.slice(start,end)+';return paint;');
const near=(a,b)=>Math.abs(a-b)<1e-5;
function fixture(){
 const engine=new B.NullEngine(),scene=new B.Scene(engine);
 const world=T.createTraffic(2,1,'oldtown'),cab=world.taxis[0];
 cab.x=10;cab.z=20;cab.yaw=Math.PI/2;cab.speed=3;cab.phase='to-dest';
 const job=world.job={cab,phase:'to-dest',charged:true,released:false,fare:24};
 const scope=Object.freeze({quarter:world.quarter,account:'test-account',session:{},scene});
 const cabRoot=new B.TransformNode('painted cab',scene),root=new B.TransformNode('passenger',scene);
 cab.mesh={root:cabRoot,doorOpen:0,door:new B.TransformNode('door',scene),wheels:[]};
 const owner=Object.freeze({actor:{},escort:{},root,job,cab,cabRoot});
 const paint=createPaint(world,{[cab.id]:0},(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a)));
 // Independently derive the actual seat anchor from Babylon's world matrix.
 const anchor=()=>B.Vector3.TransformCoordinates(new B.Vector3(-.42,.3,-.1),cabRoot.computeWorldMatrix(true));
 const attest=(s,o,p)=>{
  const at=anchor();root.computeWorldMatrix(true);const actor=root.getAbsolutePosition();
  return s===scope&&o===owner&&root.isEnabled()&&!root.isDisposed()&&
   ['x','y','z'].every(k=>near(at[k],p[k])&&near(actor[k],at[k]))&&near(root.rotation.y,p.yaw);
 };
 const place=()=>{root.position.copyFrom(anchor());root.rotation.y=cabRoot.rotation.y;root.computeWorldMatrix(true);};
 return {engine,scene,world,cab,job,scope,cabRoot,root,owner,paint,anchor,attest,place};
}
test('native Babylon painted taxi anchor tracks turns independently of simulation yaw',()=>{
 const f=fixture(),{world,cab,scope,owner,cabRoot,root,paint,anchor,attest,place}=f;
 try{
  paint(.016,0);
  assert.ok(near(cabRoot.rotation.y,Math.PI*.04));
  const token=T.reserveCompanionSeat(world,scope,owner);assert.ok(token);
  const pending=T.reservedCompanionSeat(world,token,scope,owner);assert.ok(pending);
  const at=anchor(),logical=T.companionSeat(cab);
  assert.ok(['x','y','z'].every(k=>near(pending[k],at[k])));
  assert.ok(Math.hypot(at.x-logical.x,at.z-logical.z)>.1);
  assert.equal(T.companionSeatEvidence(world,token,scope,owner),null);
  place();assert.ok(T.confirmCompanionSeat(world,token,scope,owner,attest));
  for(let i=0;i<16;i++){
   cab.x+=.15;cab.z-=.08;cab.yaw=i*Math.PI/8;
   paint(.032,i*.032);place();
   const p=T.companionSeatEvidence(world,token,scope,owner);assert.ok(p);
   assert.ok(['x','y','z'].every(k=>near(p[k],root.getAbsolutePosition()[k])));
  }
  cab.x+=2;paint(.016,1);
  assert.equal(T.companionSeatEvidence(world,token,scope,owner),null);
  place();assert.equal(T.companionSeatEvidence(world,token,scope,owner),null);
  assert.equal(T.hasCompanionSeatClaim(world),true);
  assert.equal(T.releaseCompanionSeat(world,token,scope,owner),true);
 }finally{f.scene.dispose();f.engine.dispose();}
});
test('native Babylon disabled or replaced passenger geometry never silently frees its paid seat',()=>{
 for(const failure of ['disabled','cab replaced','actor disposed']){
  const f=fixture(),{world,cab,job,scope,owner,cabRoot,root,paint,attest,place}=f;
  try{
   paint(.016,0);
   const token=T.reserveCompanionSeat(world,scope,owner);assert.ok(token);
   place();assert.ok(T.confirmCompanionSeat(world,token,scope,owner,attest));
   job.phase=cab.phase='arrived';
   if(failure==='disabled')root.setEnabled(false);
   if(failure==='cab replaced'){
    const replacement=new B.TransformNode('successor cab',f.scene);
    replacement.position.copyFrom(cabRoot.position);replacement.rotation.copyFrom(cabRoot.rotation);
    cab.mesh={...cab.mesh,root:replacement};
   }
   if(failure==='actor disposed')root.dispose();
   assert.equal(T.companionSeatEvidence(world,token,scope,owner),null);
   const save={credits:76,story:{flags:{[T.FLAG]:'avenue:24'}}};
   assert.equal(T.exitRide(world,save).ok,false);
   assert.equal(job.released,false);assert.equal(save.credits,76);
   assert.equal(save.story.flags[T.FLAG],'avenue:24');
   const other=Object.freeze({...owner,actor:{}});
   assert.equal(T.reserveCompanionSeat(world,scope,other),null);
   assert.equal(T.releaseCompanionSeat(world,token,scope,other),false);
   // Explicit exact cleanup in this test only; this does NOT prove physical landing.
   assert.equal(T.releaseCompanionSeat(world,token,scope,owner),true);
   assert.equal(T.hasCompanionSeatClaim(world),false);
  }finally{f.scene.dispose();f.engine.dispose();}
 }
});
