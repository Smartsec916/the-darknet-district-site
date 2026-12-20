/* Mission 014 uses a dedicated surface truck. Its two loads follow the saved objectives. */
(function(root){
 'use strict';
 const mission='m014-two-deliveries',rig='warehouse-01-freight',city='planet-low-quay';

 function stage(s){
  const records=s?.universe?.missions||{},m=records[mission];
  if(m?.completed)return 'done';
  if(m?.acquired){const o=m.objectives||{};return o.loam?'electronics':o.collect?'driving':o.nia?'full':'loading';}
  return records['m013-west-quay-delivery']?.acquired?'empty':null;
 }
 function parked(s){try{const [id,x,z,yaw]=JSON.parse(s.story.flags.m014TruckPark);if(typeof id==='string'&&[x,z,yaw].every(Number.isFinite))return {id,x,z,yaw};}catch{}return null;}
 function put(s,id,p){s.story.flags.m014TruckPark=JSON.stringify([id,Math.round(p.x*10)/10,Math.round(p.z*10)/10,Math.round(p.yaw*100)/100]);}
 function receivers(site,bay,receiver){return site==='farm'?[{id:'greenhouse-receiver',label:'SPEAK WITH VENN',x:bay.x-6,z:bay.z,model:'npc-venn'}]:
  site==='high'?[{id:'high-quay-receiver',label:'CHECK IN WITH SYN-7',x:receiver.x,z:receiver.z,model:'npc-syn-7'}]:[];}
 // Aim a limb in the character's bind frame, before Babylon mirrors the glTF root.
 function limbPose(holder){
  const B=root.BABYLON,joints=new Map(holder.getChildTransformNodes().map(n=>[n.name.split(':').pop(),n]));
  const world=n=>n?.name.includes('mixamorig:')?world(n.parent).multiply(n.rotationQuaternion||B.Quaternion.Identity()):B.Quaternion.Identity();
  return (name,child,x,y,z)=>{
   const joint=joints.get(name),end=joints.get(child);
   if(!joint||!end)return;
   const parent=world(joint.parent),q=world(joint),axis=end.position.normalizeToNew().applyRotationQuaternion(q);
   const swing=B.Quaternion.FromUnitVectorsToRef(axis,new B.Vector3(x,y,z).normalize(),new B.Quaternion());
   joint.rotationQuaternion=parent.conjugate().multiply(swing).multiply(q).normalize();
  };
 }
 function growerIdle(holder,group){
  // The donor idle pulls the boots across each other and folds the shoulders.
  // Fit the clavicles to his jacket, keep the bind rotations and blend in breathing.
  holder.scaling.x=1.16;
  const aim=limbPose(holder);
  for(const joint of holder.getChildTransformNodes()){
   if(/:(Left|Right)Arm$/.test(joint.name))joint.position.scaleInPlace(.65);
  }
  for(const [side,sign] of [['Left',1],['Right',-1]]){
   aim(side+'Shoulder',side+'Arm',sign,-.23,-.08);
   aim(side+'Arm',side+'ForeArm',sign*.156,-1,.01);
   aim(side+'ForeArm',side+'Hand',-sign*.06,-1,.43);
   aim(side+'UpLeg',side+'Leg',sign*.22,-1,.04);
   aim(side+'Leg',side+'Foot',sign*.16,-1,-.04);
  }
  for(const track of [...group.targetedAnimations]){
   const {target,animation}=track;
   if(!/:(Spine1|Spine2|Head)$/.test(target.name)||animation.targetProperty!=='rotationQuaternion'){
    group.removeTargetedAnimation(animation);continue;
   }
   track.animation=animation.clone();
   track.animation.setKeys(animation.getKeys().map(k=>({...k,value:root.BABYLON.Quaternion.Slerp(target.rotationQuaternion,k.value,.32)})));
  }
 }
 function actor(scene,parent,id,src,x,y,z,yaw,clip){
  const B=root.BABYLON;
  const key='quay-story:'+id,prepared=root.VoidAssets.container?.(key);
  return Promise.resolve(prepared||root.VoidAssets.loadContainer({src},scene,undefined,key)).then(c=>{
   if(parent.isDisposed()||scene.isDisposed)return;
   const a=new B.TransformNode(id,scene);a.parent=parent;a.position.set(x,y,z);a.rotation.y=yaw;
   const inst=c.instantiateModelsToScene(n=>id+'-'+n,false);for(const n of inst.rootNodes)n.parent=a;
   root.VoidAssets.ownInstance(inst,a);
   root.VoidLipSync?.bind(a,id==='plugplay-nia'?'nia':id);
   const idle=inst.animationGroups.find(g=>clip.test(g.name));
   if(id==='greenhouse-receiver'&&idle)growerIdle(a,idle);
   idle?.start(true);
   if(id==='plugplay-nia'||id.endsWith('-receiver'))root.VoidIdleLife?.direct?.(a,idle);
   return a;
  });
 }
 function cargo(scene,parent,focus){
  const B=root.BABYLON,goods=new B.TransformNode('electronics-half',scene),loam=new B.TransformNode('living-loam-half',scene);goods.parent=loam.parent=parent;
  // Clear the rear locking bars on the box body, including the fallback cases.
  goods.position.z=-.36;
  const mats=[];
  function material(name,r,g,b){const m=new B.PBRMaterial(name,scene);m.albedoColor=new B.Color3(r,g,b);m.metallic=.19;m.roughness=.67;m.maxSimultaneousLights=8;mats.push(m);return m;}
  const crate=material('electronics-transit-case',.21,.25,.27),metal=material('ingot-band',.51,.54,.52),copper=material('reclaimed-copper',.69,.34,.16),seal=material('sealed-loam',.22,.31,.24);
  function box(id,p,x,y,z,w,h,d,mat){const m=B.MeshBuilder.CreateBox(id,{width:w,height:h,depth:d},scene);m.parent=p;m.position.set(x,y,z);m.material=mat;return m;}
  function cylinder(id,p,x,y,z,d,h,mat){const m=B.MeshBuilder.CreateCylinder(id,{diameter:d,height:h,tessellation:16},scene);m.parent=p;m.position.set(x,y,z);m.material=mat;return m;}
  const tex=new B.DynamicTexture('loam-handling-mark',{width:256,height:64},scene,false);tex.drawText('KEEP ALIVE',12,44,'bold 36px sans-serif','#232b25','#d8d4aa',true);const label=material('loam-handling-label',1,1,1);label.albedoTexture=tex;
  for(const side of [-.56,.56]){
   box('gallium-wafer-case',goods,side,1.7,-5.4,.95,.88,1.7,crate);
   for(let i=0;i<3;i++)box('banded-ingots',goods,side,1.4+i*.22,-7.05,.91,.18,1.1,metal);
   cylinder('copper-spool',goods,side,1.83,-8.6,.92,1.15,copper);
   for(const z of [-10.4,-12,-13.6]){
    cylinder('sealed-loam-canister',loam,side,1.97,z,.98,1.48,seal);cylinder('canister-lid',loam,side,2.73,z,1.01,.10,metal);
    const tag=B.MeshBuilder.CreatePlane('keep-alive',{width:.55,height:.19},scene);
    tag.parent=loam;tag.position.set(side+Math.sign(side)*.496,2.17,z);
    tag.rotation.y=-Math.sign(side)*Math.PI/2;tag.material=label;tag.isPickable=false;
   }
  }
  const repeatLoad=new B.TransformNode('quay-manifest-pallets',scene);repeatLoad.parent=parent;
  for(const z of [-6.25,-9.05,-11.85]){
   box('freight-case',repeatLoad,0,1.95,z,2.04,1.38,2.55,crate);
   for(const offset of [-.82,.82])box('case-band',repeatLoad,0,1.95,z+offset,2.06,1.4,.095,metal);
  }
  parent.onDisposeObservable.addOnce(()=>{for(const m of mats)m.dispose();tex.dispose();});
  // Keep each physical load on its own mission pivot, including during streaming.
  // A late result must never restore a delivered load or affect the repeat pallets.
  function payload(pivot,key){
   const assets=root.VoidAssets,id='quay:'+key;
   let requested=false;
   const coarse=pivot.getChildMeshes().filter(m=>m.name!=='keep-alive');
   function install(){
    if(pivot.isDisposed()||scene.isDisposed)return;
    const container=assets.container(id);
    const parts=container?.meshes.filter(m=>m.getTotalVertices());
    if(!parts?.length)return;
    if(!parts[0].material?.metadata?.quayCargo){
     const finish=new B.PBRMaterial(key+'-finish',scene);
     finish.metadata={quayCargo:true};finish.metallic=.32;
     finish.roughness=.56;finish.maxSimultaneousLights=8;
     container.materials.push(finish);
     for(const part of parts){part.material=finish;part.useVertexColors=true;part.hasVertexAlpha=false;}
    }
    const fit=assets.instance(id,pivot);if(!fit)return;
    for(const part of fit.getChildMeshes())part.isPickable=false;
    focus?.(fit);
    for(const part of coarse)part.setEnabled(false);
    for(const mark of pivot.getChildMeshes())if(mark.name==='keep-alive')mark.position.x=Math.sign(mark.position.x)*1.04;
   }
   return active=>{
    pivot.setEnabled(active);
    if(!active||requested||!assets?.requestModel||!assets.onLoaded||!assets.container)return;
    requested=true;
    if(assets.container(id)){install();return;}
    const stop=assets.onLoaded((k,ok)=>{if(k===id){stop();if(ok)install();}});
    parent.onDisposeObservable.addOnce(stop);
    assets.requestModel(id,{src:'assets/models/low-quay/'+key+'.glb'},scene);
   };
  }
  const showGoods=payload(goods,'quay-wafer'),showLoam=payload(loam,'quay-loam');
  return phase=>{
   repeatLoad.setEnabled(phase==='manifest');
   showGoods(['loading','full','driving','electronics'].includes(phase));
   showLoam(['full','driving'].includes(phase));
  };
 }
 function deck(scene,parent,s,wheels,focus){
  const B=root.BABYLON,m=new B.PBRMaterial('flatbed-steel',scene);m.albedoColor=new B.Color3(.19,.22,.23);m.metallic=.42;m.roughness=.64;m.maxSimultaneousLights=8;
  const bed=B.MeshBuilder.CreateBox('freight-flatbed',{width:2.5,height:.14,depth:11.8},scene);bed.parent=parent;bed.position.set(0,1.19,-9.3);bed.material=m;
  // A narrow load-bearing frame clears the full-size tires. Matching the
  // tractor radius keeps tread speed correct through the wrapped spin angle.
  const frame=B.MeshBuilder.CreateBox('freight-underframe',{width:1.6,height:.58,depth:10.24},scene);
  frame.parent=parent;frame.position.set(0,.83,-9.45);frame.material=m;
  // Duplicate the rear axle geometry under its original GLB parent, so the
  // model conversion and the vehicle's normal wheel-spin update both apply.
  for(const [i,z] of [-12.3,-13.6].entries())for(const n of [-1,1]){
   const side=n<0?'L':'R',source=wheels?.['R2'+side];
   if(source){
    const key='trailer'+i+side,hub=source.clone('rear-wheel-'+key,source.parent);
    hub.position.set(-n*1.02,.55,z);
    wheels[key]=hub;
   }else{
    const wheel=B.MeshBuilder.CreateCylinder('rear-wheel',{diameter:1.1,height:.4,tessellation:16},scene);
    wheel.rotation.z=Math.PI/2;wheel.parent=parent;wheel.position.set(n*1.02,.55,z);wheel.material=m;
   }
  }
  const paint=cargo(scene,parent,focus);focus?.(parent);let last;const tick=()=>{const now=s.story?.flags?.quayCargoRig===rig?'manifest':stage(s);if(now!==last){paint(now);last=now;}};tick();
  const obs=scene.onBeforeRenderObservable.add(tick);parent.onDisposeObservable.addOnce(()=>{scene.onBeforeRenderObservable.remove(obs);m.dispose();});
 }
 const api={deck,mission,rig,city,stage,parked,put,receivers,actor,limbPose,cargo};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.VoidQuayStoryFreight=api;
})(globalThis);
