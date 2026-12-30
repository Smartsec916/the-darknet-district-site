'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),B=require('../void-runner/vendor/babylon-8.26.0.js');
const Q=require('../void-runner/ncz-quarters.js');
const source=fs.readFileSync(require.resolve('../void-runner/ncz-gates.js'),'utf8');

// Execute the actual gate frame, lane-floor creation and material merge, without
// unrelated textures/guards. This proves only the isolated lane floor geometry,
// never ordinary street ground, actor ownership or traversal authorization.
const start=source.indexOf('  function gateFrame(g)'),end=source.indexOf('  const doorList=',start);
const floorLine=source.split('\n').find(l=>l.includes("flat('lane-floor',"));
const mergeLine=source.split('\n').find(l=>l.includes('for(const [m,list] of merge)'));
assert.ok(start>=0&&end>start&&floorLine&&mergeLine);
const buildFloors=new Function('B','scene','parent','Q','quarter','floorM',
 'const nodes=[],merge=new Map();\n'+source.slice(start,end)+
 '\nfor(const g of Q.gatesOf(quarter)){if(!Q.sidesOf(g,quarter).length)continue;'+
 'const F=gateFrame(g),{s,mid,flat}=F,D=s.u1-s.u0;'+
 'for(const l of Q.lanesOf(g.id)){const [a,b]=g.lanes.find(x=>x.id===l.id).v;'+floorLine+'}}\n'+
 mergeLine+'\nreturn nodes.filter(n=>n.material===floorM&&n.name==="gate-static");');
const routes=Q.LANES.filter(l=>{const g=Q.gate(l.gate);return l.kind==='foot'&&!g.shut&&g.ends.lo?.quarter&&g.ends.hi?.quarter&&g.ends.lo.quarter!==g.ends.hi.quarter;})
 .flatMap(l=>['lo','hi'].map(end=>({l,end,g:Q.gate(l.gate)})));
test('native lane-floor matrix covers all inter-quarter foot directions',()=>assert.equal(routes.length,16));
for(const quarter of new Set(routes.map(r=>r.g.ends[r.end].quarter))){
 test('native merged non-pickable gate floor and absent connector ground: '+quarter,()=>{
  const engine=new B.NullEngine(),scene=new B.Scene(engine);
  try{
   const parent=new B.TransformNode('isolated gate floor root',scene),mat=new B.StandardMaterial('exact gate floor',scene);
   const meshes=buildFloors(B,scene,parent,Q,quarter,mat);
   assert.equal(meshes.length,1);
   const floor=meshes[0];floor.computeWorldMatrix(true);
   assert.equal(floor.getScene(),scene);assert.equal(floor.isPickable,false);assert.equal(floor.isDisposed(),false);
   const hitAt=(mesh,x,z)=>new B.Ray(new B.Vector3(x,1,z),new B.Vector3(0,-1,0),2).intersectsMesh(mesh);
   for(const {l,end,g} of routes.filter(r=>r.g.ends[r.end].quarter===quarter)){
    const axis=g.axis,sign=end==='lo'?-1:1,edge=axis==='x'?l.rect[end==='lo'?0:1]:l.rect[end==='lo'?2:3];
    const mid={x:l.mid[0],z:l.mid[1]},inside={...mid,[axis]:edge-sign*.05},outside={...mid,[axis]:edge+sign*.15};
    for(let i=0;i<=8;i++){
     const p={x:mid.x+(inside.x-mid.x)*i/8,z:mid.z+(inside.z-mid.z)*i/8},hit=hitAt(floor,p.x,p.z);
     assert.ok(hit.hit,l.key+' '+end+' missing exact gate-floor triangle at '+JSON.stringify(p));
     assert.equal(hit.pickedMesh,floor);assert.ok(Math.abs(hit.pickedPoint.y-.035)<1e-4);
    }
    // A lane floor may not supply evidence for a point beyond its authored edge.
    // A separate mesh can exist there without becoming the exact gate floor.
    const decoy=B.MeshBuilder.CreateGround('unrelated surface',{width:.1,height:.1},scene);
    decoy.position.set(outside.x,.18,outside.z);decoy.computeWorldMatrix(true);
    assert.ok(hitAt(decoy,outside.x,outside.z).hit);
    assert.equal(hitAt(floor,outside.x,outside.z).hit,false,l.key+' '+end+' isolated floor extended beyond lane');
    decoy.dispose();
   }
  }finally{scene.dispose();engine.dispose();}
 });
}

test('Freight to Old Town uses the merged lane, access road and south sidewalk in their own scenes',()=>{
 const city=require('../void-runner/neochinatown.js'),areas=require('../void-runner/npc-areas.js'),escort=require('../void-runner/npc-escort.js');
 const {createDestinationGround,createDestinationStreetArrivalGround,createDestinationApproach,createDestinationApproachStepGround,createDestinationApproachCursor,createDestinationCollision}=require('../void-runner/ncz-npc-destination.js');
 const {blocked:collision,blockedSegment:sweep}=require('../void-runner/exploration-controller.js');
 const src=fs.readFileSync(require.resolve('../void-runner/neochinatown.js'),'utf8');
 const line=part=>{const s=src.split('\n').find(l=>l.includes(part));assert.ok(s,part);return s;};
 // Use the game's road dimensions, ground and sidewalk builders and south
 // pavement spans, without loading the surrounding shopfronts.
 const street=new Function('B','scene','QT','road','paving','pavementSpecs',[
  "const QK='oldtown',add=(m,mat,pos)=>{m.material=mat;m.position.set(...pos);m.isPickable=false;return m;};let free=false;",
  line('function ground(name,[x0'),line('const slab=([w,h,d]'),
  "ground('ncz-road',road,new B.StandardMaterial('road',scene),0,4);",
  'for(const spec of pavementSpecs)slab(spec.size,spec.position);return scene.meshes.slice();'
 ].join('\n'));
 const southPavement=city.oldTownPavementSpecs().filter(({size:[,height,depth],position:[x,y,z]})=>
  height===.18&&y===.09&&depth===1.5&&z===city.streets.road[2]+depth/2&&x>=city.streets.road[0]&&x<=city.streets.road[1]);
 assert.ok(southPavement.length>1,'missing authored freight south pavement');
 const engine=new B.NullEngine(),gateScene=new B.Scene(engine),streetScene=new B.Scene(engine);
 try{
  const scope=Object.freeze({from:'industrial',to:'oldtown',lane:'freight-entry:foot',link:'gate:freight-entry:foot'});
  const [laneFloor]=buildFloors(B,gateScene,new B.TransformNode('gate',gateScene),Q,scope.to,new B.StandardMaterial('floor',gateScene));
  const [road,...slabs]=street(B,streetScene,Q,city.streets.road,new B.StandardMaterial('paving',streetScene),southPavement);
  const mats={asphalt:road.material,paving:slabs[0].material};
  const mergeStreet=new Function('B','staticMeshes','mats',
   "const parent=null,area='street',podLamp=null;"+
   src.slice(src.indexOf('const streetFloors=[];'),src.indexOf('Object.freeze(streetFloors);'))+
   'return Object.freeze(streetFloors);');
  const streetFloors=mergeStreet(B,new Map([[mats.asphalt,[road]],[mats.paving,slabs]]),mats);
  assert.equal(streetFloors.length,2);
  assert.ok(slabs.length>1&&slabs.every(m=>m.isDisposed()));
  const solids=Q.solids(scope.to);
  const exitDoor=solids.find(s=>s.id===Q.lane(scope.lane).doors.hi.id);
  exitDoor.open=true;
  const blocked=createDestinationCollision({Q,layoutFor:q=>city.layout('street',q),collision,sweep});
  let current=true;
  const args={B,scope,gateScene,streetScene,gate:{quarter:scope.to,laneFloor},street:{quarter:scope.to,streetFloors},isCurrent:()=>current};
  const groundAt=createDestinationGround(args);
  // Compose the actual taxi reservation rules with the native geometry. The
  // stationary cab is a synthetic traffic fixture, not a live gameplay feed.
  const T=require('../void-runner/road-taxi-rules.js');
  const world=T.createTraffic(1,1,'oldtown'),cab=world.taxis[0],rival={};
  Object.assign(cab,{x:35,z:-118.5,yaw:-Math.PI/2,speed:0,phase:'parked'});
  let trafficNow=100;
  const tick=()=>T.stepWorld(world,.05,null,[],trafficNow);
  const actor=new B.TransformNode('bounded freight test actor',gateScene);
  tick();
  const claim=T.reserveFreightCrossing(world,actor,trafficNow);
  assert.ok(claim);
  const trafficClear=()=>T.freightCrossingClear(world,claim,actor,trafficNow);
  assert.equal(trafficClear(),false);
  trafficNow+=50;tick();assert.equal(trafficClear(),true);
  const plan=createDestinationApproach({Q,areas,escort,blocked,groundAt,crossingClear:trafficClear});
  const p=plan(scope,solids);
  assert.ok(p);
  assert.ok(Math.abs(p.samples.at(-1).y-.18)<1e-5);

  // Drive the exact actor through actual merged floor triangles and authored
  // collision, with real reservation rules. Withhold the traffic observation
  // after preflight; the plan must not be treated as current clearance.
  actor.position.set(p.samples[0].x,p.samples[0].y,p.samples[0].z);
  T.invalidateFreightTrafficFeed(world);
  let crossingAttempt=false,writes=0;
  const isCurrent=(s,a)=>current&&s===scope&&a===actor&&!actor.isDisposed()&&actor.getScene()===gateScene;
  const stepGround=createDestinationApproachStepGround({scope,plan:p,actor,groundAt,isCurrent});
  const cursor=createDestinationApproachCursor({scope,plan:p,actor,
   observe:()=>({identity:actor,x:actor.position.x,y:actor.position.y,z:actor.position.z}),
   isCurrent,
   validateStep:r=>{
    const crossing=r.fromSample.kind==='crossing'||r.toSample.kind==='crossing';
    if(crossing){crossingAttempt=true;if(!trafficClear())return null;}
    const context={quarter:scope.to,solids};
    // Native ground and the actual isolated swept adapter must agree on every
    // bounded request; endpoint-only collision cannot certify this crossing.
    if(blocked.segment(r.from,r.point,context)!==false)return null;
    return stepGround(r);
   },
   move:r=>{writes++;actor.position.set(r.target.x,r.target.y,r.target.z);return true;}
  });
  assert.ok(cursor);
  const advance=(dt)=>{
   const before={x:actor.position.x,y:actor.position.y,z:actor.position.z},count=writes;
   const next=cursor.advance(dt,2);
   if(next){
    assert.equal(writes,count+1);
    assert.ok(Math.hypot(next.x-before.x,next.z-before.z)<=Math.min(.1,dt*2)+1e-6);
    assert.deepEqual([actor.position.x,actor.position.y,actor.position.z],[next.x,next.y,next.z]);
   }else{
    assert.equal(writes,count);
    assert.deepEqual([actor.position.x,actor.position.y,actor.position.z],[before.x,before.y,before.z]);
   }
   return next;
  };
  // Start with a genuinely partial lane segment; then stop exactly before
  // the first crossing segment when the retained claim has no fresh clearance.
  assert.ok(advance(.016));
  // Revoke the actual private gate exit before the actor reaches it. The
  // actor may approach the closed door, but must stop short without skipping
  // a sample. Reopen the same door, not the player's global door state.
  exitDoor.open=false;
  let stoppedAtDoor=false;
  for(let i=0;i<160;i++){
   const next=advance(.08);
   assert.equal(crossingAttempt,false,'closed exit must stop before road crossing');
   if(!next){stoppedAtDoor=true;break;}
  }
  assert.equal(stoppedAtDoor,true);
  assert.equal(cursor.status(),'moving');
  assert.equal(advance(.08),null);
  exitDoor.open=true;
  assert.ok(advance(.08),'restored private door permits the same bounded step');
  for(let i=0;i<160&&!crossingAttempt;i++){
   const next=advance(.08);
   if(!crossingAttempt)assert.ok(next);
   else assert.equal(next,null);
  }
  assert.equal(crossingAttempt,true);assert.equal(cursor.arrived(),false);
  assert.equal(cursor.status(),'moving');
  assert.equal(advance(.08),null);
  assert.equal(T.reserveFreightCrossing(world,rival,trafficNow),null);
  trafficNow+=50;tick();assert.equal(trafficClear(),true);
  // Losing the actual destination pavement must still block a permitted road crossing.
  streetFloors[1].setEnabled(false);assert.equal(advance(.08),null);
  streetFloors[1].setEnabled(true);
  // Native Babylon scene membership must remain valid across the actual
  // street-floor ray. Exercise both engine registry detachments without
  // disposing either scene, then restore the exact membership and retry.
  // This is a controlled fault injection, not production mount activation.
  for(const detachedScene of [gateScene,streetScene]){
   const mesh=streetFloors[0],compute=mesh.computeWorldMatrix;
   const scenes=engine.scenes,index=scenes.indexOf(detachedScene);
   assert.ok(index>=0);
   let removed=false;
   mesh.computeWorldMatrix=function(...args){
    if(!removed){scenes.splice(index,1);removed=true;}
    return compute.apply(this,args);
   };
   try{
    assert.equal(advance(.08),null);
    assert.equal(removed,true,'expected actual street floor ray');
    assert.equal(scenes.includes(detachedScene),false);
    assert.equal(cursor.status(),'moving');
    assert.equal(advance(.08),null);
   }finally{
    mesh.computeWorldMatrix=compute;
    if(!scenes.includes(detachedScene))scenes.splice(index,0,detachedScene);
   }
   assert.equal(scenes[index],detachedScene);
  }
  assert.ok(advance(.08));
  // A live feed that goes stale during traversal must pause this actor, not
  // drop the reservation or permit a rival to acquire it. A fresh tick
  // permits continuation of the same bounded cursor.
  trafficNow+=1000;
  assert.equal(trafficClear(),false);
  assert.equal(advance(.08),null);
  assert.equal(cursor.status(),'moving');
  assert.equal(T.reserveFreightCrossing(world,rival,trafficNow),null);
  tick();assert.equal(trafficClear(),true);
  for(let i=0;i<600&&cursor.status()==='moving';i++)assert.ok(advance(i%2===0?.016:.08));
  assert.equal(cursor.arrived(),true);
  assert.equal(actor.position.x,p.entry.x);assert.equal(actor.position.z,p.entry.z);
  assert.ok(Math.abs(actor.position.y-.18)<1e-5);
  assert.equal(advance(.08),null);
  // The authored arrival is not the independent safe pavement release point.
  assert.equal(T.releaseFreightCrossing(world,claim,actor,actor.position),false);
  assert.equal(T.reserveFreightCrossing(world,rival,trafficNow),null);
  current=false;assert.equal(cursor.arrived(),false);current=true;
  actor.dispose();
  T.retireFreightTrafficWorld(world);

  const probe={scope,point:p.entry,kind:'walk'};
  assert.equal(groundAt({...probe,scope:{...scope}}),null);
  assert.equal(createDestinationGround({...args,streetScene:gateScene})(probe),null);
  assert.equal(createDestinationGround({...args,street:{quarter:'industrial',streetFloors}})(probe),null);
  current=false;assert.equal(plan(scope,solids),null);current=true;
  streetFloors[1].setEnabled(false);assert.equal(plan(scope,solids),null);
  streetFloors[1].setEnabled(true);
  // The dual-scene probe must fail after gate disposal. A separately
  // scoped street-only proof may attest only the exact canonical entry.
  const streetGround=createDestinationStreetArrivalGround({...args,Q,areas,escort});
  const closeToPavement=()=>assert.ok(Math.abs(streetGround(probe)-.18)<1e-5&&streetGround(probe)!==null);
  closeToPavement();
  laneFloor.dispose();assert.equal(plan(scope,solids),null);
  gateScene.dispose();assert.equal(groundAt(probe),null);closeToPavement();
  assert.equal(streetGround({...probe,scope:{...scope}}),null);
  assert.equal(streetGround({...probe,point:{...p.entry,x:p.entry.x+.01}}),null);
  current=false;assert.equal(streetGround(probe),null);current=true;
  streetFloors[1].setEnabled(false);assert.equal(streetGround(probe),null);
  streetFloors[1].setEnabled(true);closeToPavement();
  // A higher unrelated surface does not become street evidence.
  const decoy=B.MeshBuilder.CreateGround('unrelated arrival surface',{width:1,height:1},streetScene);
  decoy.position.set(p.entry.x,.4,p.entry.z);decoy.computeWorldMatrix(true);
  closeToPavement();decoy.dispose();
  const compute=streetFloors[1].computeWorldMatrix;
  streetFloors[1].computeWorldMatrix=function(...a){current=false;return compute.apply(this,a);};
  assert.equal(streetGround(probe),null);
  streetFloors[1].computeWorldMatrix=compute;current=true;closeToPavement();
  // Even a successful final owner callback can retire the physical floor.
  let checks=0;
  const lateDisable=createDestinationStreetArrivalGround({...args,Q,areas,escort,
   isCurrent:()=>{if(++checks===4)streetFloors[1].setEnabled(false);return true;}});
  assert.equal(lateDisable(probe),null);assert.equal(checks,4);
  streetFloors[1].setEnabled(true);closeToPavement();
  checks=0;
  const lateRemove=createDestinationStreetArrivalGround({...args,Q,areas,escort,
   isCurrent:()=>{if(++checks===4)streetScene.removeMesh(streetFloors[1]);return true;}});
  assert.equal(lateRemove(probe),null);assert.equal(checks,4);
  streetScene.addMesh(streetFloors[1]);closeToPavement();
 }finally{streetScene.dispose();if(!gateScene.isDisposed)gateScene.dispose();engine.dispose();}
});

test('native factory virtual lane ground requires the exact registered renderer audit',()=>{
 const {createDestinationGround,createIsolatedSceneFactory,createRendererSceneDisposalEvidence}=require('../void-runner/ncz-npc-destination.js');
 const engine=new B.NullEngine(),sourceScene=new B.Scene(engine),streetScene=new B.Scene(engine);
 let resources;
 try{
  const scope=Object.freeze({sourceScene,from:'industrial',to:'oldtown',lane:'freight-entry:foot',link:'gate:freight-entry:foot'});
  const factory=createIsolatedSceneFactory({B,engine});
  resources=factory.makeScene(scope);
  const gateScene=resources.scene,initial=engine.scenes.slice();
  assert.equal(initial.includes(gateScene),false);
  const [laneFloor]=buildFloors(B,gateScene,resources.parent,Q,scope.to,new B.StandardMaterial('private lane',gateScene));
  const lane=Q.lane(scope.lane),point={x:lane.mid[0],z:lane.mid[1]};
  const pavement=B.MeshBuilder.CreateGround('street probe pavement',{width:1,height:1},streetScene);
  pavement.position.set(point.x,.18,point.z);
  const gate={quarter:scope.to,laneFloor},street={quarter:scope.to,streetFloors:Object.freeze([pavement])};
  const audit=createRendererSceneDisposalEvidence({engine,sourceScene});
  let current=true;
  const args={B,scope,gateScene,streetScene,gate,street,isCurrent:()=>current};
  const laneProbe={scope,point,kind:'lane'},streetProbe={scope,point,kind:'walk'};
  assert.ok(new B.Ray(new B.Vector3(point.x,1,point.z),new B.Vector3(0,-1,0),2).intersectsMesh(laneFloor).hit);
  assert.equal(createDestinationGround(args)(laneProbe),null);
  assert.equal(createDestinationGround({...args,rendererSceneEvidence:audit})(laneProbe),null);
  assert.equal(audit.register({scope,resources,gate}),true);
  const ground=createDestinationGround({...args,rendererSceneEvidence:audit});
  const height=(p,y)=>{const actual=ground(p);assert.notEqual(actual,null);assert.ok(Math.abs(actual-y)<1e-5);};
  height(laneProbe,.035);height(streetProbe,.18);
  assert.deepEqual(engine.scenes,initial);
  assert.equal(createDestinationGround({...args,rendererSceneEvidence:{...audit}})(laneProbe),null);
  assert.equal(createDestinationGround({...args,gate:{...gate},rendererSceneEvidence:audit})(laneProbe),null);
  const decoy=B.MeshBuilder.CreateGround('private decoy',{width:1,height:1},gateScene);
  decoy.position.set(point.x,.035,point.z);
  gate.laneFloor=decoy;
  assert.equal(ground(laneProbe),null);
  assert.equal(createDestinationGround({...args,rendererSceneEvidence:audit})(laneProbe),null);
  gate.laneFloor=laneFloor;decoy.dispose();height(laneProbe,.035);
  current=false;assert.equal(ground(laneProbe),null);current=true;
  engine.scenes.push(gateScene);
  try{assert.equal(ground(laneProbe),null);assert.equal(ground(streetProbe),null);}
  finally{engine.scenes.splice(engine.scenes.indexOf(gateScene),1);}
  height(streetProbe,.18);
  laneFloor.setEnabled(false);assert.equal(ground(laneProbe),null);laneFloor.setEnabled(true);
  height(laneProbe,.035);
  const compute=laneFloor.computeWorldMatrix;
  laneFloor.computeWorldMatrix=function(...a){current=false;return compute.apply(this,a);};
  try{assert.equal(ground(laneProbe),null);}finally{laneFloor.computeWorldMatrix=compute;current=true;}
  height(laneProbe,.035);
  assert.equal(resources.dispose(),true);
  assert.equal(ground(laneProbe),null);assert.equal(ground(streetProbe),null);
  assert.deepEqual(engine.scenes,initial);
 }finally{if(resources&&!resources.scene.isDisposed)resources.dispose();streetScene.dispose();sourceScene.dispose();engine.dispose();}
});


// Both directions of the industrial rail checkpoint, using the real authored
// industrial floor and real Babylon lane triangles in independent scenes.
// Exercise the actual renderer preparation receipt and committed street probes
// against that same authored floor/layout. The scheduler pair, actor and gate
// animation providers are fixtures; this is not autonomous travel admission,
// traffic reservation or authenticated multiplayer.
for(const end of ['lo','hi'])test('rail continuous native destination floor: '+end,()=>{
 const city=require('../void-runner/neochinatown.js'),areas=require('../void-runner/npc-areas.js'),escort=require('../void-runner/npc-escort.js');
 const {createDestinationGround,createDestinationApproach,createDestinationApproachStepGround,createDestinationApproachCursor,createDestinationCollision}=require('../void-runner/ncz-npc-destination.js');
 const {blocked:collision,blockedSegment:sweep}=require('../void-runner/exploration-controller.js');
 const industrial=fs.readFileSync(require.resolve('../void-runner/ncz-industrial.js'),'utf8');
 const engine=new B.NullEngine(),gateScene=new B.Scene(engine),streetScene=new B.Scene(engine);
 try{
  const lane=Q.lane('freight-rail:foot'),gate=Q.gate(lane.gate),to=gate.ends[end].quarter,from=gate.ends[end==='lo'?'hi':'lo'].quarter;
  const scope=Object.freeze({from,to,lane:lane.key,link:'gate:'+lane.key});
  const solids=Q.solids(to),door=solids.find(s=>s.id===lane.doors[end].id);
  assert.ok(door);door.open=true;
  const [laneFloor]=buildFloors(B,gateScene,new B.TransformNode('rail lane root',gateScene),Q,to,new B.StandardMaterial('rail lane floor',gateScene));
  assert.ok(laneFloor);
  const tex=()=>{const t=B.RawTexture.CreateRGBATexture(new Uint8Array([255,255,255,255]),1,1,streetScene,false,false);
   t.getContext=()=>({fillRect(){},fillText(){}});t.update=()=>{};return t;};
  const fixtureB={...B,Texture:class{constructor(){return tex();}},DynamicTexture:class{constructor(){return tex();}}};
  const root={BABYLON:fixtureB,VoidGates:{build:()=>({tick(){},dispose(){}})}};
  const m={exports:{}};
  new Function('module','globalThis','URL',industrial)(m,root,function(p){this.href=p;});
  // Run the real renderer's street ownership/preparation boundary around
  // the actual industrial builder, not a replacement street handle.
  const D=require('../void-runner/ncz-npc-destination.js'),O=require('../void-runner/ncz-npc-ownership.js');
  const rendererSource=fs.readFileSync(require.resolve('../void-runner/babylon-renderer.js'),'utf8');
  const start=rendererSource.indexOf('  let streetOwnership=null,lastStreetSweep=0;');
  const finish=rendererSource.indexOf('  async function prepareRoom(def, task)',start);
  assert.ok(start>=0&&finish>start);
  const session={},def={...city.layout('street',to),id:'rail-regression-'+to};
  const liveDoor=def.solids.find(s=>s.id===door.id);
  assert.ok(liveDoor);liveDoor.open=true;
  let mountOptions=null;
  Object.assign(root,{VoidNpcOwnership:O,VoidNpcDestination:D,VoidQuarters:Q,VoidNPCAreas:areas,VoidNPCEscort:escort,
   VoidExplorer:{blocked:collision,blockedSegment:sweep},VoidAccount:{user:{uid:'rail-fixture'}},
   VoidStreetPair:{start(options){
    mountOptions=options;
    let disposed=false;
    const made={isGateSourceDisposed:()=>disposed,disposedGateSourcesPending:()=>false,reconcileDisposedGateSources(){}};
    return {made,dispose(){disposed=true;}};
   }}});
  const renderer=new Function('root','state','VoidNeoChinatown','performance','engine','scene','B',
   'let districtHandle=null,room=null,roomRoot=null,walkingLocation=null;'+rendererSource.slice(start,finish)+
   'return {open(def,parent){room=def;roomRoot=parent;districtHandle=buildDistrictWithStreetOwnership(def,{scene,parent,state,quality:"low",quarter:def.quarter});walkingLocation=def;return districtHandle;},captureStreetPreparation,commitStreetPreparation,probeCommittedStreetArrivalGround,probeCommittedStreetArrivalCollision,probeCommittedStreetSegmentCollision,revokeStreetAdmission};'
  )(root,session,{build:m.exports.build},{now:()=>0},engine,streetScene,()=>B);
  const street=renderer.open(def,new B.TransformNode('rail street root',streetScene));
  assert.ok(mountOptions&&street.streetPair);
  assert.equal(mountOptions.sourceGeneration,null);
  assert.equal(mountOptions.readCompletedMountGeneration(),null);
  assert.equal(street.streetFloors.length,1);
  const floor=street.streetFloors[0];
  const groundAt=createDestinationGround({B,scope,gateScene,streetScene,gate:{quarter:to,laneFloor},street,isCurrent:s=>s===scope});
  const blocked=createDestinationCollision({Q,layoutFor:q=>city.layout('street',q),collision,sweep});
  const plan=createDestinationApproach({Q,areas,escort,blocked,groundAt})(scope,solids);
  assert.ok(plan,'native rail route must have continuous authored floor support');
  assert.ok(plan.samples.some(s=>s.kind==='walk'));
  assert.equal(renderer.probeCommittedStreetArrivalGround(scope,plan.entry),null);
  const receipt=renderer.captureStreetPreparation(street,def,{signal:{aborted:false}});
  assert.ok(receipt);assert.equal(renderer.commitStreetPreparation(def,receipt),true);
  const height=renderer.probeCommittedStreetArrivalGround(scope,plan.entry);
  assert.notEqual(height,null);
  assert.ok(Math.abs(height-areas.groundY(plan.entry,escort.areaOfQuarter(to)))<1e-5);
  assert.equal(renderer.probeCommittedStreetArrivalCollision(scope,plan.entry),true);
  const context={quarter:to,solids};
  let rendererSweeps=0;
  const clear=req=>{
   liveDoor.open=door.open;
   if(door.open!==true||blocked.segment(req.from,req.point,context)!==false)return false;
   // Lane and seam still require the separate private gate evidence. For
   // street-only substeps also consult the actual committed renderer layout.
   if(req.fromSample.kind==='walk'&&req.toSample.kind==='walk'){
    rendererSweeps++;
    return renderer.probeCommittedStreetSegmentCollision(req.scope,req.from,req.point);
   }
   return true;
  };
  function mount(fault){
   const actor=new B.TransformNode('rail fixture actor',gateScene),start=plan.samples[0];
   actor.position.set(start.x,start.y,start.z);
   let writes=0,deniedAtWrite=false;
   const isCurrent=(s,a)=>s===scope&&a===actor&&!actor.isDisposed()&&actor.getScene()===gateScene;
   const stepGround=createDestinationApproachStepGround({scope,plan,actor,groundAt,isCurrent});
   const cursor=createDestinationApproachCursor({scope,plan,actor,isCurrent,
    observe:()=>({identity:actor,x:actor.position.x,y:actor.position.y,z:actor.position.z}),
    validateStep:req=>clear(req)?stepGround(req):null,
    move:req=>{
     if(fault&&req.toSample.kind==='walk'){
      floor.setEnabled(false);
      try{deniedAtWrite=stepGround(req)===null;return false;}finally{floor.setEnabled(true);}
     }
     if(!clear(req)||stepGround(req)!==req.target.y||!isCurrent(req.scope,req.actor))return false;
     actor.position.set(req.target.x,req.target.y,req.target.z);writes++;return true;
    }});
   assert.ok(cursor);
   const advance=()=>{
    const before=actor.position.clone(),count=writes,result=cursor.advance(.016,2);
    if(result){
     assert.equal(writes,count+1);
     assert.ok(Math.hypot(actor.position.x-before.x,actor.position.z-before.z)<=.032001);
     assert.deepEqual([actor.position.x,actor.position.y,actor.position.z],[result.x,result.y,result.z]);
    }else{
     assert.equal(writes,count);
     assert.deepEqual([actor.position.x,actor.position.y,actor.position.z],[before.x,before.y,before.z]);
    }
    return result;
   };
   return {actor,cursor,advance,get writes(){return writes;},get deniedAtWrite(){return deniedAtWrite;}};
  }
  const healthy=mount(false);
  door.open=false;
  assert.equal(healthy.advance(),null);assert.equal(healthy.cursor.status(),'moving');
  door.open=true;
  for(let i=0;i<512&&!healthy.cursor.arrived();i++)assert.ok(healthy.advance());
  assert.equal(healthy.cursor.arrived(),true);
  assert.ok(rendererSweeps>0,'the native cursor must exercise committed renderer street sweeps');
  const entry=plan.entry;
  assert.equal(healthy.actor.position.x,entry.x);assert.equal(healthy.actor.position.z,entry.z);
  assert.ok(Math.abs(healthy.actor.position.y-areas.groundY(entry,escort.areaOfQuarter(to)))<1e-5);
  healthy.actor.dispose();
  const revoked=mount(true);
  for(let i=0;i<512&&revoked.cursor.status()==='moving';i++){
   const next=revoked.advance();
   if(!next)break;
  }
  assert.equal(revoked.deniedAtWrite,true,'disabled physical floor must deny write-bound ground');
  assert.equal(revoked.cursor.status(),'invalid');assert.equal(revoked.cursor.arrived(),false);
  assert.equal(floor.isEnabled(),true);
  const count=revoked.writes;
  assert.equal(revoked.advance(),null);assert.equal(revoked.writes,count);
  revoked.actor.dispose();
  // The canonical street proof is independent of the private gate scene.
  gateScene.dispose();
  assert.equal(renderer.probeCommittedStreetArrivalGround(scope,entry),height);
  floor.setEnabled(false);
  assert.equal(renderer.probeCommittedStreetArrivalGround(scope,entry),null);
  assert.equal(renderer.probeCommittedStreetArrivalCollision(scope,entry),false);
  floor.setEnabled(true);
  assert.equal(renderer.probeCommittedStreetArrivalGround(scope,entry),height);
  renderer.revokeStreetAdmission(street);
  assert.equal(renderer.probeCommittedStreetArrivalGround(scope,entry),null);
  assert.equal(mountOptions.readCompletedMountGeneration(),null);
  street.dispose();
 }finally{if(!gateScene.isDisposed)gateScene.dispose();streetScene.dispose();engine.dispose();}
});


test('native virtual freight destination composes retained authored ground and crossing preflight',()=>{
 const city=require('../void-runner/neochinatown.js'),areas=require('../void-runner/npc-areas.js'),escort=require('../void-runner/npc-escort.js');
 const {createIsolatedSceneFactory,createDestinationApproach,createDestinationCollision}=require('../void-runner/ncz-npc-destination.js');
 const {blocked:collision,blockedSegment:sweep}=require('../void-runner/exploration-controller.js');
 const T=require('../void-runner/road-taxi-rules.js');
 const engine=new B.NullEngine(),sourceScene=new B.Scene(engine);
 let resources,geometry,world;
 try{
  const scope=Object.freeze({sourceScene,from:'industrial',to:'oldtown',lane:'freight-entry:foot',link:'gate:freight-entry:foot'});
  const factory=createIsolatedSceneFactory({B,engine,requireGateCleanup:true,
   geometryRequired:s=>s===scope,
   buildDestinationGeometry:context=>(geometry=city.buildOldTownFreightGround({...context,B}))});
  resources=factory.makeScene(scope);
  const scene=resources.scene;
  const [laneFloor]=buildFloors(B,scene,resources.parent,Q,scope.to,new B.StandardMaterial('private freight lane',scene));
  const gate={quarter:scope.to,laneFloor};
  // Neither an active-scene decoy nor a private unowned surface may supply ground.
  const decoy=B.MeshBuilder.CreateGround('private decoy',{width:2,height:2},scene);
  decoy.position.set(15.1,.9,-119.7);
  const foreign=B.MeshBuilder.CreateGround('source decoy',{width:2,height:2},sourceScene);
  foreign.position.copyFrom(decoy.position);
  const groundAt=resources.privateGroundAt;
  const arrival={scope,kind:'walk',point:{x:15.1,z:-119.7}};
  assert.equal(groundAt(arrival),null);
  assert.equal(factory.prepareGeometry(Object.freeze({scope,resources,gate,factoryStarted:true})),true);
  assert.equal(engine.scenes.includes(scene),false);
  assert.ok(geometry.streetFloors.every(m=>m.getScene()===scene));
  assert.ok(Math.abs(groundAt(arrival)-.18)<1e-5&&groundAt(arrival)!==null);
  assert.equal(groundAt({...arrival,scope:{...scope}}),null);
  assert.equal(groundAt({...arrival,point:{x:15.1,z:-121.1}}),null);
  const solids=Q.solids(scope.to),door=solids.find(s=>s.id===Q.lane(scope.lane).doors.hi.id);
  door.open=true;
  const blocked=createDestinationCollision({Q,layoutFor:q=>city.layout('street',q),collision,sweep});
  world=T.createTraffic(1,1,'oldtown');
  Object.assign(world.taxis[0],{x:35,z:-118.5,yaw:-Math.PI/2,speed:0,phase:'parked'});
  const owner={};let now=100;
  const tick=()=>T.stepWorld(world,.05,null,[],now);
  tick();const claim=T.reserveFreightCrossing(world,owner,now);assert.ok(claim);
  const clear=()=>T.freightCrossingClear(world,claim,owner,now);
  const plan=createDestinationApproach({Q,areas,escort,blocked,groundAt,crossingClear:clear});
  assert.equal(plan(scope,solids),null,'reservation alone is not fresh clearance');
  now+=50;tick();assert.equal(clear(),true);
  const route=plan(scope,solids);assert.ok(route,'authored gate and retained private street must cover the full approach');
  assert.ok(Math.abs(route.samples.at(-1).y-.18)<1e-5);
  door.open=false;assert.equal(plan(scope,solids),null);door.open=true;
  const floor=geometry.streetFloors.find(m=>m.name==='ncz-road');assert.ok(floor);
  floor.setEnabled(false);assert.equal(plan(scope,solids),null);floor.setEnabled(true);
  assert.ok(plan(scope,solids));
  T.invalidateFreightTrafficFeed(world);assert.equal(plan(scope,solids),null);
  // This is preflight, not physical actor movement or release authorization.
  assert.equal(T.releaseFreightCrossing(world,claim,owner,arrival.point),false);
  geometry.dispose();assert.equal(groundAt(arrival),null);
  assert.equal(decoy.isDisposed(),false);assert.equal(foreign.isDisposed(),false);
 }finally{
  if(world)T.retireFreightTrafficWorld(world);
  // Test fixture only: no live gate/actor cleanup evidence was registered.
  if(resources&&!resources.scene.isDisposed)resources.scene.dispose();
  sourceScene.dispose();engine.dispose();
 }
});
