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

test('native Babylon release proposal rejects obstructed path and unowned ground without freeing paid claim',()=>{
 const {selectCabReleaseLanding:choose}=require('../void-runner/npc-made.js');
 const f=fixture(),{scene,world,cab,job,scope,owner,root,cabRoot,paint,attest,place}=f;
 try{
  cab.yaw=0;paint(.016,0);
  const token=T.reserveCompanionSeat(world,scope,owner);assert.ok(token);
  place();assert.ok(T.confirmCompanionSeat(world,token,scope,owner,attest));
  job.phase=cab.phase='arrived';
  const doors=T.doorPoints({x:cabRoot.position.x,z:cabRoot.position.z,yaw:cabRoot.rotation.y});
  const door=doors[0],landing={x:door.x,z:door.z+1};
  const floor=B.MeshBuilder.CreateGround('owned landing floor',{width:1.2,height:1.2},scene);
  floor.position.set(landing.x,0,landing.z);floor.computeWorldMatrix(true);
  const decoy=B.MeshBuilder.CreateGround('unowned landing floor',{width:1.2,height:1.2},scene);
  decoy.position.set(doors[1].x,0,doors[1].z+1);decoy.computeWorldMatrix(true);
  const wall=B.MeshBuilder.CreateBox('obstructed release path',{width:.5,height:1,depth:.25},scene);
  wall.position.set(door.x,.5,door.z+.5);wall.computeWorldMatrix(true);
  const down=p=>new B.Ray(new B.Vector3(p.x,2,p.z),new B.Vector3(0,-1,0),3);
  const hit=(ray,mesh)=>scene.pickWithRay(ray,m=>m===mesh&&m.isEnabled())?.hit===true;
  const clear=p=>!hit(down(p),wall),ground=p=>hit(down(p),floor);
  const sweep=(a,b)=>{
   const delta=new B.Vector3(b.x-a.x,0,b.z-a.z),length=delta.length();
   return length>0&&!hit(new B.Ray(new B.Vector3(a.x,.5,a.z),delta.normalize(),length),wall);
  };
  const current=()=>world.job===job&&!job.released&&cab.mesh.root===cabRoot&&root.getScene()===scene&&!root.isDisposed();
  const options={player:{x:cab.x,z:cab.z},snap:d=>({x:d.x,z:d.z+1}),clear,ground,sweep,current};
  assert.ok(clear(door)&&clear(landing));assert.ok(ground(landing));
  assert.ok(hit(down({x:doors[1].x,z:doors[1].z+1}),decoy));
  assert.equal(ground({x:doors[1].x,z:doors[1].z+1}),false);
  assert.equal(sweep(door,landing),false);
  assert.equal(choose(doors,options),null);
  const save={credits:76,story:{flags:{[T.FLAG]:'avenue:24'}}};
  assert.equal(T.exitRide(world,save).ok,false);assert.equal(job.released,false);
  assert.equal(save.credits,76);assert.equal(save.story.flags[T.FLAG],'avenue:24');
  assert.ok(T.companionSeatEvidence(world,token,scope,owner));
  wall.setEnabled(false);
  const proposed=choose(doors,options);assert.ok(proposed);
  assert.ok(near(proposed.landing.x,landing.x)&&near(proposed.landing.z,landing.z));
  assert.equal(T.exitRide(world,save).ok,false);
  // Test-owned placement and explicit cleanup; not gameplay renderer authority.
  root.position.set(proposed.landing.x,0,proposed.landing.z);root.computeWorldMatrix(true);
  const placed=root.getAbsolutePosition();
  assert.ok(near(placed.x,landing.x)&&near(placed.y,0)&&near(placed.z,landing.z));
  assert.ok(ground(placed)&&clear(placed)&&current());
  assert.equal(T.hasCompanionSeatClaim(world),true);
  assert.equal(T.releaseCompanionSeat(world,token,scope,owner),true);
  assert.equal(T.hasCompanionSeatClaim(world),false);
 }finally{f.scene.dispose();f.engine.dispose();}
});

test('native Babylon confirmed passenger refresh follows post-paint cab transforms and retains invalid claim',()=>{
 const f=fixture(),{world,cab,job,scope,owner,root,cabRoot,paint,anchor,attest,place}=f;
 try{
  paint(.016,0);
  const token=T.reserveCompanionSeat(world,scope,owner);assert.ok(token);
  place();assert.ok(T.confirmCompanionSeat(world,token,scope,owner,attest));
  let placements=0;
  for(let i=0;i<24;i++){
   cab.x+=.21;cab.z-=.13;cab.yaw=i*Math.PI/12;
   paint(.032,i*.032);
   const at=anchor(),before=root.getAbsolutePosition();
   assert.ok(Math.hypot(before.x-at.x,before.z-at.z)>.01);
   const p=T.refreshCompanionSeat(world,token,scope,owner,(s,o,seat)=>{
    assert.equal(s,scope);assert.equal(o,owner);
    assert.ok(Object.isFrozen(seat));
    assert.ok(['x','y','z'].every(k=>near(seat[k],at[k])));
    placements++;place();return true;
   });
   assert.ok(p);
   assert.ok(['x','y','z'].every(k=>near(p[k],root.getAbsolutePosition()[k])));
   assert.ok(near(root.rotation.y,cabRoot.rotation.y));
   assert.ok(T.companionSeatEvidence(world,token,scope,owner));
  }
  assert.equal(placements,24);
  job.phase=cab.phase='arrived';root.setEnabled(false);
  assert.equal(T.refreshCompanionSeat(world,token,scope,owner,()=>{placements++;return true;}),null);
  assert.equal(placements,24);
  root.setEnabled(true);place();
  assert.equal(T.companionSeatEvidence(world,token,scope,owner),null);
  const save={credits:76,story:{flags:{[T.FLAG]:'avenue:24'}}};
  assert.equal(T.exitRide(world,save).ok,false);
  assert.equal(job.released,false);assert.equal(save.credits,76);
  assert.equal(save.story.flags[T.FLAG],'avenue:24');
  assert.equal(T.hasCompanionSeatClaim(world),true);
  // Test fixture cleanup only, not proof of a safe landing.
  assert.equal(T.releaseCompanionSeat(world,token,scope,owner),true);
 }finally{f.scene.dispose();f.engine.dispose();}
});

test('native Babylon parented passenger needs absolute pose and rejects local-only seat placement',()=>{
 for(const localOnly of [false,true]){
  const f=fixture(),{world,cab,job,scope,owner,root,paint,anchor}=f;
  try{
   const parent=new B.TransformNode('translated rotated actor parent',f.scene);
   parent.position.set(7,1,-4);parent.rotation.y=.65;root.parent=parent;
   parent.computeWorldMatrix(true);
   const attest=(s,o,p)=>{
    const m=root.computeWorldMatrix(true),pos=root.getAbsolutePosition();
    const forward=B.Vector3.TransformNormal(new B.Vector3(0,0,1),m);
    return s===scope&&o===owner&&root.isEnabled()&&!root.isDisposed()&&
     ['x','y','z'].every(k=>near(pos[k],p[k])&&near(anchor()[k],p[k]))&&
     near(forward.x,Math.sin(p.yaw))&&near(forward.z,Math.cos(p.yaw));
   };
   const place=(p)=>{
    parent.computeWorldMatrix(true);
    root.setAbsolutePosition(new B.Vector3(p.x,p.y,p.z));
    root.rotation.y=p.yaw-parent.rotation.y;root.computeWorldMatrix(true);
   };
   paint(.016,0);
   const token=T.reserveCompanionSeat(world,scope,owner);assert.ok(token);
   const seat=T.reservedCompanionSeat(world,token,scope,owner);assert.ok(seat);
   place(seat);assert.ok(T.confirmCompanionSeat(world,token,scope,owner,attest));
   cab.x+=3;cab.z-=2;cab.yaw=-.8;paint(.032,1);
   const result=T.refreshCompanionSeat(world,token,scope,owner,(s,o,p)=>{
    assert.equal(s,scope);assert.equal(o,owner);
    if(localOnly){root.position.set(p.x,p.y,p.z);root.rotation.y=p.yaw;root.computeWorldMatrix(true);}
    else place(p);
    return true;
   });
   if(localOnly){
    assert.equal(result,null);
    const at=anchor(),actual=root.getAbsolutePosition();
    assert.ok(Math.hypot(actual.x-at.x,actual.z-at.z)>1);
    assert.equal(T.companionSeatEvidence(world,token,scope,owner),null);
   }else{
    assert.ok(result);assert.ok(attest(scope,owner,result));
    assert.ok(T.companionSeatEvidence(world,token,scope,owner));
   }
   job.phase=cab.phase='arrived';
   const save={credits:76,story:{flags:{[T.FLAG]:'avenue:24'}}};
   assert.equal(T.exitRide(world,save).ok,false);assert.equal(job.released,false);
   assert.equal(save.credits,76);assert.equal(T.hasCompanionSeatClaim(world),true);
   assert.equal(T.releaseCompanionSeat(world,token,scope,owner),true);
  }finally{f.scene.dispose();f.engine.dispose();}
 }
});

test('native Babylon cab pose adapter writes an absolute upright pose only with current actor authority',()=>{
 const {placeCabPassengerPose:place}=require('../void-runner/npc-made.js');
 for(const scenario of ['plain','parent','nested','scaled','tilted','mirrored','disabled','quaternion','stale','invalid','authority lost']){
  const engine=new B.NullEngine(),scene=new B.Scene(engine);
  try{
   const root=new B.TransformNode('exact actor',scene),parent=new B.TransformNode('parent',scene);
   root.position.set(2,0,4);root.rotation.y=.2;
   parent.position.set(7,1,-4);parent.rotation.y=.65;
   if(scenario!=='plain')root.parent=parent;
   if(scenario==='nested'){
    const outer=new B.TransformNode('outer parent',scene);
    outer.position.set(-2,3,5);outer.rotation.y=-.4;parent.parent=outer;
   }
   if(scenario==='scaled')parent.scaling.x=2;
   if(scenario==='tilted')parent.rotation.x=.3;
   if(scenario==='mirrored')parent.scaling.x=-1;
   if(scenario==='disabled')root.setEnabled(false);
   if(scenario==='quaternion')root.rotationQuaternion=B.Quaternion.Identity();
   let current=scenario!=='stale',writes=0;
   const original=root.setAbsolutePosition.bind(root);
   root.setAbsolutePosition=v=>{writes++;const result=original(v);if(scenario==='authority lost')current=false;return result;};
   const seat={x:10,y:2,z:20,yaw:-.9};
   if(scenario==='invalid')seat.x=NaN;
   const initial=root.position.clone(),initialYaw=root.rotation.y;
   const result=place(root,seat,{scene,current:()=>current});
   const good=['plain','parent','nested'].includes(scenario);
   assert.equal(result,good,scenario);
   assert.equal(writes,good||scenario==='authority lost'?1:0,scenario);
   if(good){
    const m=root.computeWorldMatrix(true),pos=root.getAbsolutePosition();
    const forward=B.Vector3.TransformNormal(new B.Vector3(0,0,1),m);
    assert.ok(['x','y','z'].every(k=>near(pos[k],seat[k])),scenario);
    assert.ok(near(forward.x,Math.sin(seat.yaw))&&near(forward.y,0)&&near(forward.z,Math.cos(seat.yaw)),scenario);
   }else{
    assert.equal(root.rotation.y,initialYaw,scenario);
    if(scenario!=='authority lost')assert.ok(root.position.equals(initial),scenario);
   }
  }finally{scene.dispose();engine.dispose();}
 }
});
