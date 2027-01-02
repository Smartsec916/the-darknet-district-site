'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),Native=require('../void-runner/vendor/babylon-8.26.0.js');
const source=fs.readFileSync(require.resolve('../void-runner/ncz-industrial.js'),'utf8');

// Exercise the actual quarter builder and Babylon floor geometry with inert
// textures and gate lifecycle fixtures. No renderer admission is granted.
for(const quarter of ['industrial','industrial-rail'])test('industrial builder exposes exact physical floor: '+quarter,()=>{
 const engine=new Native.NullEngine(),scene=new Native.Scene(engine);
 try{
  const parent=new Native.TransformNode('quarter root',scene);
  const tex=()=>{const t=Native.RawTexture.CreateRGBATexture(new Uint8Array([255,255,255,255]),1,1,scene,false,false);
   t.getContext=()=>({fillRect(){},fillText(){}});t.update=()=>{};return t;};
  const B={...Native,Texture:class{constructor(){return tex();}},DynamicTexture:class{constructor(){return tex();}}};
  let gateDisposed=0;
  const root={BABYLON:B,VoidGates:{build:()=>({tick(){},dispose(){gateDisposed++;}})}};
  const m={exports:{}};
  new Function('module','globalThis','URL',source)(m,root,function(p){this.href=p;});
  const data=m.exports.layout(quarter),floors=data.parts.filter(p=>p.id==='floor'&&p.mat==='road');
  assert.equal(floors.length,1);
  const floor=floors[0],handle=m.exports.build({scene,parent,quality:'low',quarter});
  const decoy=Native.MeshBuilder.CreateGround('unrelated floor',{width:1,height:1},scene);
  assert.equal(handle.quarter,quarter);
  assert.ok(Array.isArray(handle.streetFloors));
  assert.ok(Object.isFrozen(handle.streetFloors));
  assert.equal(handle.streetFloors.length,1);
  const mesh=handle.streetFloors[0];mesh.computeWorldMatrix(true);
  assert.equal(mesh.name,'floor');
  assert.equal(mesh.getScene(),scene);
  assert.equal(mesh.isPickable,false);
  assert.equal(mesh.isDisposed(),false);
  assert.ok(scene.meshes.includes(mesh));
  assert.ok(!handle.streetFloors.includes(decoy));
  const [x,,z]=floor.position;
  const ray=(u,v)=>new Native.Ray(new Native.Vector3(u,1,v),new Native.Vector3(0,-1,0),2).intersectsMesh(mesh);
  const hit=ray(x,z);
  assert.ok(hit.hit);
  assert.equal(hit.pickedMesh,mesh);
  assert.ok(Math.abs(hit.pickedPoint.y)<1e-5);
  assert.equal(ray(x+floor.size[0]/2+1,z).hit,false);
  handle.dispose();
  assert.equal(mesh.isDisposed(),true);
  assert.equal(decoy.isDisposed(),false);
  assert.equal(gateDisposed,1);
 }finally{scene.dispose();engine.dispose();}
});


for(const quarter of ['industrial','industrial-rail']){
 test('industrial quarter mounts exact street pair and binds gate actors: '+quarter,()=>{
 // The actual early dispatch in NeoChinatown must forward the renderer-owned
 // mount factory instead of bypassing it. Isolated direct builds stay opt-in.
 const nc=fs.readFileSync(require.resolve('../void-runner/neochinatown.js'),'utf8');
 const start=nc.indexOf('  function build({scene,parent,quality,characterModel:makeCharacter');
 const stop=nc.indexOf("    if(QK==='underground'",start);
 assert.ok(start>=0&&stop>start);
 const dispatch=new Function('root','QT','industrial','configuredKiosks',nc.slice(start,stop)+'return null;} return build;');
 const modelInstance=()=>null;
 for(const withOwner of [true,false]){
  const engine=new Native.NullEngine(),scene=new Native.Scene(engine);
  try{
   const parent=new Native.TransformNode('industrial lifecycle',scene);
   const tex=()=>{const t=Native.RawTexture.CreateRGBATexture(new Uint8Array([255,255,255,255]),1,1,scene,false,false);
    t.getContext=()=>({fillRect(){},fillText(){}});t.update=()=>{};return t;};
   const B={...Native,Texture:class{constructor(){return tex();}},DynamicTexture:class{constructor(){return tex();}}};
   let actorPeople,gateDisposed=0,mounted=0,disposed=0;
   const events=[],people=new Map(),pair={made:{people},tick(dt){events.push(['pair',dt]);},dispose(){disposed++;events.push(['pair-dispose']);}};
   const root={BABYLON:B,VoidGates:{build(o){actorPeople=o.actorPeople;return {tick(dt){events.push(['gate',dt,actorPeople?.()]);},dispose(){gateDisposed++;events.push(['gate-dispose']);}};}},VoidStreetPair:{start(){throw Error('wrong mount factory');}}};
   const m={exports:{}};
   new Function('module','globalThis','URL',source)(m,root,function(p){this.href=p;});
   if(!withOwner)delete root.VoidStreetPair;
   const build=dispatch(root,{valid:q=>q},m.exports,()=>[]);
   const factory=o=>{mounted++;assert.equal(o.B,B);assert.equal(o.scene,scene);assert.equal(o.parent,parent);
    assert.equal(o.quality,'low');assert.deepEqual(o.where,{scene:'street',quarter});return pair;};
   const handle=build({scene,parent,quality:'low',area:'street',quarter,instance:modelInstance,startStreetPair:factory});
   assert.equal(mounted,withOwner?1:0);
   assert.equal(handle.streetPair,withOwner?pair:null);
   assert.equal(typeof actorPeople,'function');
   assert.equal(actorPeople(),withOwner?people:undefined);
   handle.tick(10);handle.tick(10.08);
   assert.equal(events.length,withOwner?4:2);
   assert.equal(events[0][0],withOwner?'pair':'gate');
   assert.equal(events[events.length-1][0],'gate');
   assert.equal(events[events.length-1][2],withOwner?people:undefined);
   assert.ok(Math.abs(events[events.length-1][1]-.08)<1e-8);
   const floor=handle.streetFloors[0];
   handle.dispose();handle.dispose();handle.tick(11);
   assert.equal(disposed,withOwner?1:0);assert.equal(gateDisposed,1);
   assert.equal(actorPeople(),null);assert.equal(floor.isDisposed(),true);
   assert.equal(events[events.length-1][0],'gate-dispose');
   if(withOwner)assert.equal(events[events.length-2][0],'pair-dispose');
  }finally{scene.dispose();engine.dispose();}
 }

 });
 test('industrial quarter cleans its geometry after rejected mount: '+quarter,()=>{
 const engine=new Native.NullEngine(),scene=new Native.Scene(engine);
 try{
  const parent=new Native.TransformNode('industrial failed mount',scene);
  const tex=()=>{const t=Native.RawTexture.CreateRGBATexture(new Uint8Array([255,255,255,255]),1,1,scene,false,false);
   t.getContext=()=>({fillRect(){},fillText(){}});t.update=()=>{};return t;};
  const B={...Native,Texture:class{constructor(){return tex();}},DynamicTexture:class{constructor(){return tex();}}};
  let gateDisposed=0,actors;
  const root={BABYLON:B,VoidGates:{build(o){actors=o.actorPeople;return {tick(){},dispose(){gateDisposed++;}};}}};
  const m={exports:{}};
  new Function('module','globalThis','URL',source)(m,root,function(p){this.href=p;});
  const error=new Error('mount rejected');
  assert.throws(()=>m.exports.build({scene,parent,quality:'low',quarter,startStreetPair(){throw error;}}),e=>e===error);
  assert.equal(gateDisposed,1);assert.equal(actors(),null);
  assert.equal(parent.getChildMeshes(false).length,0);
  assert.equal(parent.isDisposed(),false);
 }finally{scene.dispose();engine.dispose();}

 });
}

for(const quarter of ['industrial','industrial-rail'])test('static industrial destination owns geometry without mounting gates or actors: '+quarter,()=>{
 const engine=new Native.NullEngine(),scene=new Native.Scene(engine),otherScene=new Native.Scene(engine);
 try{
  const parent=new Native.TransformNode('private destination root',scene),otherParent=new Native.TransformNode('other owner',otherScene);
  const unrelated=Native.MeshBuilder.CreateGround('unrelated floor',{width:1,height:1},otherScene);
  const tex=()=>{const t=Native.RawTexture.CreateRGBATexture(new Uint8Array([255,255,255,255]),1,1,scene,false,false);
   t.getContext=()=>({fillRect(){},fillText(){}});t.update=()=>{};return t;};
  const B={...Native,Texture:class{constructor(){return tex();}},DynamicTexture:class{constructor(){return tex();}}};
  const root={BABYLON:B};
  for(const key of ['VoidGates','VoidStreetPair','VoidAssets','VoidVehicleRules','VoidCrowd','VoidVehicleLights','VoidGateTransit','VoidAudio'])Object.defineProperty(root,key,{get(){throw Error('static destination touched '+key);}});
  const m={exports:{}};
  new Function('module','globalThis','URL',source)(m,root,function(p){this.href=p;});
  assert.throws(()=>m.exports.buildStaticDestination({scene,parent:otherParent,quality:'low',quarter}),TypeError);
  assert.throws(()=>m.exports.buildStaticDestination({scene,parent,quality:'low',quarter:'unknown'}),TypeError);
  assert.equal(parent.getChildMeshes(false).length,0);
  const handle=m.exports.buildStaticDestination({scene,parent,quality:'low',quarter});
  assert.ok(Object.isFrozen(handle));
  assert.equal(handle.quarter,quarter);
  assert.equal(handle.gates,undefined);assert.equal(handle.streetPair,undefined);assert.equal(handle.tick,undefined);
  assert.equal(handle.streetFloors.length,1);assert.ok(Object.isFrozen(handle.streetFloors));
  const floor=handle.streetFloors[0];assert.equal(floor.getScene(),scene);
  assert.ok(parent.getChildMeshes(false).includes(floor));
  const authored=m.exports.layout(quarter).parts.find(p=>p.id==='floor'&&p.mat==='road');
  const [x,,z]=authored.position;
  floor.computeWorldMatrix(true);
  const hit=new Native.Ray(new Native.Vector3(x,1,z),new Native.Vector3(0,-1,0),2).intersectsMesh(floor);
  assert.ok(hit.hit);assert.equal(hit.pickedMesh,floor);assert.ok(Math.abs(hit.pickedPoint.y)<1e-5);
  const lights=scene.lights.slice();assert.ok(lights.length>0);
  handle.dispose();handle.dispose();
  assert.equal(floor.isDisposed(),true);assert.equal(parent.getChildMeshes(false).length,0);
  assert.equal(parent.isDisposed(),false);assert.equal(otherParent.isDisposed(),false);assert.equal(unrelated.isDisposed(),false);
  assert.ok(lights.every(l=>l.isDisposed()));
 }finally{scene.dispose();otherScene.dispose();engine.dispose();}
});

for(const quarter of ['industrial','industrial-rail'])test('static industrial disposal retries exact failed resource: '+quarter,()=>{
 const engine=new Native.NullEngine(),scene=new Native.Scene(engine);
 try{
  const parent=new Native.TransformNode('private destination root',scene);
  const decoy=Native.MeshBuilder.CreateGround('unrelated floor',{width:1,height:1},scene);
  const tex=()=>{const t=Native.RawTexture.CreateRGBATexture(new Uint8Array([255,255,255,255]),1,1,scene,false,false);
   t.getContext=()=>({fillRect(){},fillText(){}});t.update=()=>{};return t;};
  const B={...Native,Texture:class{constructor(){return tex();}},DynamicTexture:class{constructor(){return tex();}}};
  const m={exports:{}};
  new Function('module','globalThis','URL',source)(m,{BABYLON:B},function(p){this.href=p;});
  const handle=m.exports.buildStaticDestination({scene,parent,quality:'low',quarter});
  const floor=handle.streetFloors[0],lights=scene.lights.slice();
  const failed=lights[0],other=lights[1],disposeFailed=failed.dispose.bind(failed),disposeOther=other.dispose.bind(other);
  let attempts=0,otherAttempts=0;
  const fault=new Error('transient light disposal failure');
  failed.dispose=()=>{attempts++;if(attempts===1)throw fault;disposeFailed();};
  other.dispose=()=>{otherAttempts++;disposeOther();};
  assert.throws(()=>handle.dispose(),e=>e instanceof AggregateError&&e.errors.includes(fault));
  assert.equal(attempts,1);assert.equal(otherAttempts,1);
  assert.equal(failed.isDisposed(),false);assert.ok(lights.slice(1).every(l=>l.isDisposed()));
  assert.equal(floor.isDisposed(),true);assert.equal(parent.getChildMeshes(false).length,0);
  assert.equal(decoy.isDisposed(),false);assert.equal(parent.isDisposed(),false);
  handle.dispose();handle.dispose();
  assert.equal(attempts,2);assert.equal(otherAttempts,1);
  assert.equal(failed.isDisposed(),true);assert.equal(decoy.isDisposed(),false);
 }finally{scene.dispose();engine.dispose();}
});

for(const quarter of ['industrial','industrial-rail'])for(const mode of ['early','late','retry'])test('static industrial construction rolls back returned resources: '+quarter+' / '+mode,()=>{
 const engine=new Native.NullEngine(),scene=new Native.Scene(engine);
 try{
  const parent=new Native.TransformNode('private owner',scene);
  const decoy=Native.MeshBuilder.CreateGround('unrelated floor',{width:1,height:1},scene);
  // Warm the scene-owned Babylon default material and shared BRDF texture.
  // They are not destination allocations and must survive rollback.
  void scene.defaultMaterial;
  const warm=new Native.PBRMaterial('warm shared defaults',scene);warm.dispose();
  const fields=['meshes','transformNodes','materials','textures','lights'];
  const before=Object.fromEntries(fields.map(k=>[k,scene[k].slice()]));
  const fault=new Error('construction fault'),cleanupFault=new Error('cleanup fault');
  let allocations=0,retryTexture=null,attempts=0;
  const tex=()=>Native.RawTexture.CreateRGBATexture(new Uint8Array([255,255,255,255]),1,1,scene,false,false);
  const B={...Native,Texture:class{constructor(){
   if(++allocations===2&&mode!=='late')throw fault;
   const t=tex();
   if(mode==='retry'&&allocations===1){retryTexture=t;const dispose=t.dispose.bind(t);t.dispose=()=>{if(++attempts===1)throw cleanupFault;dispose();};}
   return t;
  }},DynamicTexture:class{constructor(){const t=tex();t.getContext=()=>{throw fault;};t.update=()=>{};return t;}}};
  const m={exports:{}};
  new Function('module','globalThis','URL',source)(m,{BABYLON:B},function(p){this.href=p;});
  let caught;
  try{m.exports.buildStaticDestination({scene,parent,quality:'low',quarter});}catch(error){caught=error;}
  if(mode==='retry'){
   assert.ok(caught instanceof AggregateError);
   assert.equal(caught.errors[0],fault);
   assert.ok(caught.errors[1].errors.includes(cleanupFault));
   assert.equal(typeof caught.retryCleanup,'function');
   assert.equal(attempts,1);assert.ok(scene.textures.includes(retryTexture));
   caught.retryCleanup();caught.retryCleanup();
   assert.equal(attempts,2);
  }else assert.equal(caught,fault);
  for(const k of fields){assert.equal(scene[k].length,before[k].length,k);for(const item of before[k])assert.ok(scene[k].includes(item),k);}
  assert.equal(decoy.isDisposed(),false);assert.equal(parent.isDisposed(),false);
 }finally{scene.dispose();engine.dispose();}
});


// Compose the real retained private scene factory and real authored industrial
// street floor. Lane and decoy meshes are native Babylon test fixtures, not
// renderer authorization, a live gate or a pedestrian traffic reservation.
for(const quarter of ['industrial','industrial-rail'])test('retained private destination probes authored physical ground: '+quarter,()=>{
 const {createIsolatedSceneFactory}=require('../void-runner/ncz-npc-destination.js');
 const engine=new Native.NullEngine(),sourceScene=new Native.Scene(engine);
 let resources,handle;
 try{
  const scope=Object.freeze({actor:'fixture-npc',sourceScene,to:quarter});
  let industrial,authored;
  const factory=createIsolatedSceneFactory({B:Native,engine,quality:'low',requireGateCleanup:true,
   buildDestinationGeometry({scene,parent,quality,quarter}){
    const tex=()=>{const t=Native.RawTexture.CreateRGBATexture(new Uint8Array([255,255,255,255]),1,1,scene,false,false);
     t.getContext=()=>({fillRect(){},fillText(){}});t.update=()=>{};return t;};
    const B={...Native,Texture:class{constructor(){return tex();}},DynamicTexture:class{constructor(){return tex();}}};
    const m={exports:{}};
    new Function('module','globalThis','URL',source)(m,{BABYLON:B},function(p){this.href=p;});
    industrial=m.exports;
    authored=industrial.layout(quarter).parts.find(p=>p.id==='floor'&&p.mat==='road');
    assert.ok(authored);
    return handle=industrial.buildStaticDestination({scene,parent,quality,quarter});
   }
  });
  resources=factory.makeScene(scope);
  const scene=resources.scene;
  assert.equal(engine.scenes.includes(scene),false);
  const lane=Native.MeshBuilder.CreateGround('fixture lane',{width:1,height:1},scene);
  lane.parent=resources.parent;
  const gate={quarter,laneFloor:lane};
  const probe=(kind,x,z,s=scope)=>resources.privateGroundAt({scope:s,kind,point:{x,z}});
  assert.equal(probe('walk',0,0),null);
  assert.equal(factory.prepareGeometry(Object.freeze({scope,resources,gate,factoryStarted:true})),true);
  const floor=handle.streetFloors[0],[x,,z]=authored.position,edge=x+authored.size[0]/2+2;
  lane.position.set(edge,.035,z);lane.isPickable=false;lane.computeWorldMatrix(true);
  const decoy=Native.MeshBuilder.CreateGround('private decoy',{width:1,height:1},scene);
  decoy.position.set(x,.8,z);decoy.computeWorldMatrix(true);
  const sourceFloor=Native.MeshBuilder.CreateGround('player floor',{width:4,height:4},sourceScene);
  sourceFloor.position.set(edge,.6,z);sourceFloor.computeWorldMatrix(true);
  const hit=(mesh,u,v)=>new Native.Ray(new Native.Vector3(u,1,v),new Native.Vector3(0,-1,0),2).intersectsMesh(mesh);
  assert.ok(hit(decoy,x,z).hit);assert.ok(hit(sourceFloor,edge,z).hit);
  for(const kind of ['walk','connector','crossing']){
   const y=probe(kind,x,z);assert.equal(typeof y,'number');assert.ok(Math.abs(y)<1e-5);
   assert.equal(probe(kind,edge,z),null,'outside authored floor must not use lane or player ground');
  }
  const laneY=probe('lane',edge,z);assert.equal(typeof laneY,'number');assert.ok(Math.abs(laneY-.035)<1e-5);
  assert.equal(probe('lane',edge+2,z),null);
  assert.equal(probe('walk',x,z,Object.freeze({...scope})),null);
  floor.setEnabled(false);assert.equal(probe('walk',x,z),null);
  floor.setEnabled(true);
  const restored=probe('walk',x,z);assert.equal(typeof restored,'number');assert.ok(Math.abs(restored)<1e-5);
  // Closing the reservation revokes reads immediately, even if strict gate
  // cleanup has not yet provided the required historical disposal evidence.
  assert.equal(resources.dispose(),false);
  assert.equal(probe('walk',x,z),null);assert.equal(probe('lane',edge,z),null);
  assert.equal(sourceFloor.isDisposed(),false);
 }finally{
  handle?.dispose();resources?.scene.dispose();sourceScene.dispose();engine.dispose();
 }
});
