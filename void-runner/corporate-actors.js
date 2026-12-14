/* Reusable security actors built from Babylon primitives: the security robot, the patrol drone and the security camera (docs/development/CORPORATE.md).
   Browser only. Each builder returns an object with a root TransformNode and the few parts that move; the pure rules that decide where they go and what they see are in
   corporate-security.js. Robots are PASSIVE: nothing here shoots. `hooks` on the security object (see corporate-security.js on()) is where later missions attach escalation.
   Merged by material (a robot is about ten meshes), shared materials, no real lights.
   THE ROBOT'S LOOK (10 Dec 2026, docs/development/ROBOTS.md): every robot wears the standard robot model of the registry (crowd.js `robots`: the owner's robot guard, 2 m) as soon
   as its file is loaded; the robot built from boxes below shows until then, and stays if the file cannot be loaded. Callers are unchanged. */
(function(root){
 'use strict';
 function kit(B,scene,own){
  const cache=new Map();
  const M=(name,hex,em,spec=.12)=>{const k=name+hex+em;if(cache.has(k))return cache.get(k);const m=new B.StandardMaterial('act-'+name,scene);m.diffuseColor=B.Color3.FromHexString(hex);m.specularColor=new B.Color3(spec,spec,spec*1.1);m.specularPower=24;if(em)m.emissiveColor=B.Color3.FromHexString(em);own.push(m);cache.set(k,m);return m;};
  const G=(name,hex,k=1)=>{const key='g'+name+hex+k;if(cache.has(key))return cache.get(key);const m=new B.StandardMaterial('act-'+name,scene);m.diffuseColor=B.Color3.Black();m.specularColor=B.Color3.Black();m.emissiveColor=B.Color3.FromHexString(hex).scale(k);m.disableLighting=true;own.push(m);cache.set(key,m);return m;};
  return {M,G};
 }
 const merge=(B,parts,parent,name)=>{const groups=new Map();for(const p of parts){if(!groups.has(p.material))groups.set(p.material,[]);groups.get(p.material).push(p);}
  for(const [mat,list] of groups){const m=list.length>1?B.Mesh.MergeMeshes(list,true,true,undefined,false,false):list[0];if(m){m.name=name;m.parent=parent;m.material=mat;m.isPickable=false;}}};

 // ---- Security robot: bulky humanoid, matte black segmented armour, rounded faceless helmet, red/pink eyes, small orange chest light, side hoses, back antenna, rifle held low ----
 /* The standard robot model on a robot built below. The model (one skinned mesh, 13 clips) is copied from the one loaded file: geometry, material and textures are shared, each
    copy has its own skeleton and clips (asset-pipeline.js instance, crowd.js animate). It stands still in `idle` and walks while place() moves it. Far from the camera its clip is
    held (crowd.js lod) or frozen, and a robot whose area is switched off does not animate.
    OWNERSHIP: the material and textures belong to the loaded file, which all robots share. dispose() takes the model off without them; a caller that disposes the parent with
    dispose(false,true) must dispose the robot first (corporate-build.js and ncz-gates.js do; the Quay scenes dispose their world without materials). */
 const FAR=70,MID=28,HEAD_TURN=1.2;   // metres from the camera: beyond FAR the clip is frozen, beyond MID it moves on every third frame; the head turns at most HEAD_TURN radians from the body
 function wearModel(r,{B,scene,shell,look,useSharedModel=true,assetProvider}){
  const none={dispose(){},privateObserverEvidence:()=>null,prepareObserverCleanup:()=>false,observerCleanupPreparationState:()=>'failed',assetSubscriptionCleanupVerified:()=>false,observerCleanupVerified:()=>false,instanceCleanupVerified:()=>false};
  // Isolated checkpoints may only use an explicitly supplied, live, scene-owned provider. Never fall back to the player cache.
  let A;
  if(useSharedModel)A=root.VoidAssets;
  else {try{if(assetProvider?.ownsScene?.(scene)!==true)return none;A=assetProvider;}catch{return none;}}
  const C=root.VoidCrowd;if(!A?.instance||!C?.robotModel||!C.animate||!scene?.onBeforeRenderObservable)return none;
  const M=C.robotModel(look),rootN=r.root,now=()=>(root.performance?root.performance.now():Date.now())/1000;
  let node=null,ctrl=null,gun=null,head=null,base=null,wrote=null,turn=0,tries=0,next=0,last=null,gone=false,observerStopRequested=false,observerStopFailed=false;
  // Evidence is scoped to returned model/held instances, never to the primitive shell or shared materials.
  const instances=[];let instanceEvidenceValid=true;
  function trackInstance(owner){
   try{
    const descendants=owner.getDescendants(false),keys=['meshes','transformNodes'];
    const registries=keys.map(key=>({key,list:scene[key]}));
    if(!Array.isArray(descendants)||!registries.every(({list})=>Array.isArray(list)))throw Error('instance registry');
    const items=[...new Set([owner,...descendants])];
    if(!items.every(item=>item&&registries.some(({list})=>list.includes(item))))throw Error('instance membership');
    instances.push({owner,items,registries});
   }catch(e){instanceEvidenceValid=false;}
  }
  function instanceCleanupVerified(){
   if(!gone||!instanceEvidenceValid||!instances.length)return false;
   try{return instances.every(({owner,items,registries})=>
    A.instanceAnimationCleanupVerified?.(owner)===true&&A.instanceMorphCleanupVerified?.(owner)===true&&registries.every(({key,list})=>{
     const current=scene[key];return Array.isArray(current)&&items.every(item=>!list.includes(item)&&!current.includes(item));
    }));}catch(e){return false;}
  }
  function attach(){if(gone||observerStopRequested||node)return;if(!A.container?.(M.id))return;
   try{node=A.instance(M.id,rootN);}catch(e){node=null;}if(!node){instanceEvidenceValid=false;return;}trackInstance(node);
   node.metadata={...(node.metadata||{}),crowd:M.look,robot:r.id};for(const m of node.getChildMeshes())m.isPickable=false;
   // The model is bound with its arms straight out, and clips cross-fade from whatever pose a figure is in. So it is put in the first frame of its idle before any clip
   // starts: the first time anyone sees it, it is standing guard (cross-fading from the bind pose showed a robot lowering its arms, for seconds on a slow machine).
   const first=(node.metadata?.animationGroups||[]).find(g=>g.name==='idle'||g.name.endsWith('-idle'));
   for(const ta of first?.targetedAnimations||[]){try{const v=ta.animation.evaluate(first.from),cur=ta.target?.[ta.animation.targetProperty];if(cur?.copyFrom&&v)cur.copyFrom(v);}catch(e){}}
   ctrl=C.animate(node,M.look,'idle',{isolated:!useSharedModel});
   shell.setEnabled(false);r.model=node;r.anim=ctrl;r.modelLook=M.look;arm();}
  // What the robot carries (VoidCrowd.robots held): one more shared model, hung on the hand joint. It arrives after the robot; until then the hand is empty.
  function arm(){const H=M.held;if(gone||observerStopRequested||gun||!node||!H||r.unarmed)return;if(!A.container?.(H.id)){try{A.requestModel?.(H.id,H.def,scene);}catch(e){}return;}
   const hand=node.getDescendants(false).find(t=>t.name.endsWith('mixamorig:'+H.hand));if(!hand)return;try{gun=A.instance(H.id,hand);}catch(e){gun=null;}if(!gun){instanceEvidenceValid=false;return;}trackInstance(gun);
   gun.position.set(...H.pos);gun.rotationQuaternion=new B.Quaternion(...H.quat);gun.scaling.set(...H.scale);
   for(const m of gun.getChildMeshes()){m.isPickable=false;const mat=m.material;if(mat&&H.colour&&!mat.metadata?.robotHeld){const c=B.Color3.FromHexString(H.colour);if(mat.albedoColor){mat.albedoColor=c;mat.metallic=.75;mat.roughness=.42;}else if(mat.diffuseColor)mat.diffuseColor=c;mat.metadata={...(mat.metadata||{}),robotHeld:true};}}
   r.held=gun;}
  function ask(){if(gone||observerStopRequested)return;if(A.container?.(M.id)){attach();return;}if(tries>=3&&A.failed?.has?.(M.id))return;tries++;try{A.requestModel?.(M.id,M.def,scene);}catch(e){}}
  const off=A.onLoaded?.(id=>{if(id===M.id)attach();else if(M.held&&id===M.held.id)arm();});
  const beforeObservable=scene.onBeforeRenderObservable,afterObservable=scene.onAfterAnimationsObservable;
  const member=(observable,observer)=>{try{const list=observable?.observers;return observer&&Array.isArray(list)?list.includes(observer):null;}catch(e){return null;}};
  const tick=beforeObservable.add(()=>{
   if(gone||observerStopRequested)return;const t=now(),dt=last===null?0:Math.min(.1,Math.max(0,t-last));last=t;
   if(!node){if(t>=next){next=t+2;ask();}return;}
   if(!gun&&M.held&&!r.unarmed&&t>=next){next=t+2;arm();}
   const cam=scene.activeCamera,at=rootN.getAbsolutePosition(),eye=cam?.globalPosition,d=eye?Math.hypot(eye.x-at.x,eye.z-at.z):0,on=rootN.isEnabled()&&d<FAR&&!r.still;
   ctrl.setActive(on);if(!on)return;
   if(t-r.movedAt<.3){ctrl.walk(t);ctrl.setWalkRate(Math.max(.6,Math.min(1.5,r.speed/1.35)));}else{const want=r.stance&&ctrl.has(r.stance)?r.stance:'idle';if(ctrl.clip!==want&&!ctrl.busy)ctrl.play(want);}   // r.stance: the clip a standing robot holds (the armed robots of a mission aim while alert); r.still: stop animating (a robot that is down)
   ctrl.lod(d>MID?3:1,dt);});
  // The head: the clip sets it every frame it plays; the turn toward `look()` is added after the clips. When the clip did not move the head this frame (held or frozen), the turn
  // is taken off the pose it was added to, so it never adds up.
  const after=afterObservable?.add(()=>{
   if(gone||observerStopRequested||!head||head.isDisposed?.())return;const want=Math.max(-HEAD_TURN,Math.min(HEAD_TURN,r.headYaw||0));turn+=(want-turn)*.12;
   const q=head.rotationQuaternion;if(!wrote||!q.equalsWithEpsilon(wrote,1e-6))base=q.clone();
   if(Math.abs(turn)<.002&&Math.abs(want)<.002){if(wrote){q.copyFrom(base);wrote=null;}return;}
   q.copyFrom(base.multiply(B.Quaternion.RotationAxis(B.Axis.Y,turn)));wrote=q.clone();});
  // Capture exact membership at registration; a successful remove() is not independent evidence (Babylon may defer removal).
  const observersTracked=member(beforeObservable,tick)===true&&member(afterObservable,after)===true;
  // Retain the exact private registration identities for an independent renderer audit.
  // Never expose ordinary shared guard observers or infer ownership from a callback name.
  const privateObservers=!useSharedModel&&observersTracked?Object.freeze([
   Object.freeze({key:'onBeforeRenderObservable',observable:beforeObservable,observer:tick,list:beforeObservable.observers}),
   Object.freeze({key:'onAfterAnimationsObservable',observable:afterObservable,observer:after,list:afterObservable.observers})
  ]):null;
  // Private close preparation only: Babylon Observable.remove defers physical removal.
  // Keep the scene and model alive while the owner polls exact membership on a later
  // turn. Never force synchronous removal during notification or edit Babylon internals.
  // A caller must still run dispose() and all independent gate/renderer checks.
  function prepareObserverCleanup(){
   if(useSharedModel||gone||!observersTracked||observerStopFailed)return false;
   if(!observerStopRequested){
    observerStopRequested=true;
    for(const [observable,observer] of [[beforeObservable,tick],[afterObservable,after]]){
     try{if(member(observable,observer)!==true||observable.remove(observer)!==true)observerStopFailed=true;}catch(e){observerStopFailed=true;}
    }
   }
   return !observerStopFailed&&member(beforeObservable,tick)===false&&member(afterObservable,after)===false;
  }
  function observerCleanupPreparationState(){
   if(useSharedModel||gone||!observersTracked||observerStopFailed)return 'failed';
   if(!observerStopRequested)return 'unstarted';
   const before=member(beforeObservable,tick),afterMember=member(afterObservable,after);
   if(before===null||afterMember===null)return 'failed';
   return before===false&&afterMember===false?'ready':'pending';
  }
  ask();
  return {instanceCleanupVerified,privateObserverEvidence:()=>privateObservers,prepareObserverCleanup,observerCleanupPreparationState,observerCleanupVerified(){return gone&&!observerStopFailed&&observersTracked&&member(beforeObservable,tick)===false&&member(afterObservable,after)===false;},assetSubscriptionCleanupVerified(){if(!gone)return false;try{return off?.isSubscribed?.()===false;}catch(e){return false;}},dispose(){if(gone)return;gone=true;try{off?.();}catch(e){}if(!observerStopRequested){beforeObservable.remove(tick);if(after)afterObservable.remove(after);}
   try{ctrl?.dispose();}catch(e){}try{node?.dispose(false,false);}catch(e){}node=null;r.model=null;r.anim=null;}};
 }
 function buildRobot({B,scene,parent,own,id,x=0,z=0,yaw=0,look,useSharedModel=true,assetProvider}){
  const {M,G}=kit(B,scene,own),armor=M('armor','#0c0d10',null,.08),seg=M('seg','#17191d',null,.14),worn=M('worn','#202328','#050607',.2),cableM=M('cable','#050506',null,.05),rifleM=M('rifle','#08090a',null,.18),
   eye=G('eye','#ff2a5a',1.1),chest=G('chest','#ff8a1f',1),tip=G('tip','#ff2a2a',1);
  const rootN=new B.TransformNode('robot-'+id,scene);rootN.parent=parent;rootN.position.set(x,0,z);rootN.rotation.y=yaw;
  const shell=new B.TransformNode('robot-built-'+id,scene);shell.parent=rootN;   // the robot built from boxes: shown until the model is on, then switched off (kept: the model may fail to load)
  const parts=[];const box=(w,h,d,px,py,pz,mat,rx=0,rz=0)=>{const m=B.MeshBuilder.CreateBox('rb',{width:w,height:h,depth:d},scene);m.position.set(px,py,pz);m.rotation.x=rx;m.rotation.z=rz;m.material=mat;parts.push(m);return m;};
  const cyl=(dia,h,px,py,pz,mat,rx=0,rz=0)=>{const m=B.MeshBuilder.CreateCylinder('rb',{diameter:dia,height:h,tessellation:10},scene);m.position.set(px,py,pz);m.rotation.x=rx;m.rotation.z=rz;m.material=mat;parts.push(m);return m;};
  for(const s of [-1,1]){box(.24,.82,.28,s*.18,.45,0,armor);box(.28,.22,.3,s*.18,.62,.03,seg);box(.27,.12,.42,s*.18,.07,.05,worn);box(.2,.3,.22,s*.18,.9,0,seg);}   // legs, knee guards, boots, thighs
  box(.6,.26,.36,0,1.04,0,worn);box(.66,.3,.4,0,1.3,0,armor);box(.62,.26,.42,0,1.56,.01,seg);box(.7,.2,.36,0,1.74,0,armor);   // pelvis, stacked torso plates (segmented)
  box(.1,.1,.05,.14,1.45,.22,chest);box(.5,.05,.04,0,1.34,.21,worn);box(.5,.05,.04,0,1.62,.23,worn);
  for(const s of [-1,1]){box(.34,.2,.38,s*.5,1.76,0,seg);box(.3,.14,.34,s*.52,1.65,0,armor);box(.16,.42,.17,s*.52,1.4,.04,worn);box(.15,.34,.16,s*.5,1.12,.2,armor,-.9);box(.12,.12,.12,s*.48,1.05,.36,worn);}   // pauldrons, arms, forearms, hands
  box(.5,.56,.22,0,1.5,-.3,worn);cyl(.025,.7,.16,2.12,-.34,seg);box(.04,.04,.04,.16,2.48,-.34,tip);cyl(.05,.5,-.18,1.9,-.3,worn,0,.2);   // backpack, antenna with a red tip
  box(.08,.09,.9,.28,1.04,.42,rifleM,.12);box(.09,.14,.2,.28,.97,.14,rifleM,.12);box(.05,.05,.22,.28,1.07,.92,rifleM,.12);   // rifle, held low across the body
  merge(B,parts,shell,'robot-body');
  // side hoses: dark tubes from the backpack down each side of the waist
  for(const s of [-1,1]){const path=[new B.Vector3(s*.22,1.55,-.3),new B.Vector3(s*.42,1.4,-.2),new B.Vector3(s*.42,1.15,.02),new B.Vector3(s*.3,.98,.12)];const t=B.MeshBuilder.CreateTube('robot-hose',{path,radius:.025,tessellation:6},scene);t.material=cableM;t.parent=shell;t.isPickable=false;}
  // head: a rounded faceless helmet on a neck, with a dark band and two small red/pink eyes. It turns on its own node (scanning).
  const head=new B.TransformNode('robot-head',scene);head.parent=shell;head.position.set(0,1.98,0);
  const hp=[];const hm=(mesh,mat,px,py,pz)=>{mesh.material=mat;mesh.parent=head;mesh.position.set(px,py,pz);mesh.isPickable=false;hp.push(mesh);return mesh;};
  const helmet=hm(B.MeshBuilder.CreateSphere('robot-helmet',{diameterX:.34,diameterY:.4,diameterZ:.38,segments:12},scene),armor,0,.1,0);
  hm(B.MeshBuilder.CreateBox('robot-visor',{width:.3,height:.09,depth:.06},scene),worn,0,.08,.17);hm(B.MeshBuilder.CreateBox('robot-neck',{width:.2,height:.14,depth:.2},scene),seg,0,-.1,0);
  const eyes=[-1,1].map(s=>hm(B.MeshBuilder.CreateBox('robot-eye',{width:.07,height:.035,depth:.02},scene),eye,s*.075,.085,.205));
  const light=B.MeshBuilder.CreateBox('robot-chest-light',{width:.1,height:.1,depth:.05},scene);light.material=chest;light.parent=shell;light.position.set(.14,1.45,.23);light.isPickable=false;
  const clock=()=>(root.performance?root.performance.now():Date.now())/1000,wrap=a=>((a+Math.PI*3)%(Math.PI*2))-Math.PI;
  const r={id,root:rootN,shell,head,eyes,light,pos:{x,z},yaw,headYaw:0,movedAt:-9,speed:0,model:null,anim:null,
   place(px,pz,by){const t=clock(),d=Math.hypot(px-this.pos.x,pz-this.pos.z);if(d>.0005){if(this.placedAt!=null&&t>this.placedAt)this.speed=Math.min(6,d/(t-this.placedAt));this.movedAt=t;}this.placedAt=t;
    rootN.position.set(px,0,pz);rootN.rotation.y=by;this.pos.x=px;this.pos.z=pz;this.yaw=by;},
   look(worldYaw){this.headYaw=wrap(worldYaw-rootN.rotation.y);head.rotation.y=this.headYaw;},
   assetSubscriptionCleanupVerified(){return wearing.assetSubscriptionCleanupVerified();},
   privateObserverEvidence(){return wearing.privateObserverEvidence();},
   prepareObserverCleanup(){return wearing.prepareObserverCleanup();},
   observerCleanupPreparationState(){return wearing.observerCleanupPreparationState();},
   observerCleanupVerified(){return wearing.observerCleanupVerified();},
   instanceCleanupVerified(){return wearing.instanceCleanupVerified();},
   // Primitive materials are registered in the caller's own list. A retained imported descendant may still use container-owned materials.
   dispose(){wearing.dispose();rootN.dispose(false,false);}};
  const wearing=wearModel(r,{B,scene,shell,look,useSharedModel,assetProvider});
  return r;
 }

 // ---- Patrol drone: a small body, four spinning rotors, blinking navigation lights, a downward sensor eye and a soft pool of light on the ground ----
 function buildDrone({B,scene,parent,own,id,y=10}){
  const {M,G}=kit(B,scene,own),body=M('drone','#14161a','#06070a',.25),arm=M('drone-arm','#0c0d10',null,.1),redL=G('nav-red','#ff2a2a',1),grnL=G('nav-green','#39ff9c',1),whtL=G('nav-white','#e8f6ff',1),eye=G('drone-eye','#ff2a5a',1);
  const rootN=new B.TransformNode('drone-'+id,scene);rootN.parent=parent;
  const part=(mesh,mat,px,py,pz)=>{mesh.material=mat;mesh.parent=rootN;mesh.position.set(px,py,pz);mesh.isPickable=false;return mesh;};
  part(B.MeshBuilder.CreateCylinder('drone-body',{diameter:.55,height:.16,tessellation:12},scene),body,0,0,0);part(B.MeshBuilder.CreateBox('drone-belly',{width:.3,height:.1,depth:.34},scene),arm,0,-.1,0);
  const rotors=[];for(const [px,pz] of [[.4,.4],[-.4,.4],[.4,-.4],[-.4,-.4]]){const a=part(B.MeshBuilder.CreateBox('drone-arm',{width:.05,height:.04,depth:.05},scene),arm,px*.55,0,pz*.55);a.scaling.set(Math.hypot(px,pz)*8,1,1);a.rotation.y=-Math.atan2(pz,px);
   const r=part(B.MeshBuilder.CreateDisc('drone-rotor',{radius:.17,tessellation:14},scene),arm,px,.07,pz);r.rotation.x=Math.PI/2;r.material=arm;const rm=new B.StandardMaterial('drone-rotor',scene);rm.diffuseColor=new B.Color3(.05,.06,.07);rm.alpha=.35;rm.backFaceCulling=false;own.push(rm);r.material=rm;rotors.push(r);}
  const lights=[part(B.MeshBuilder.CreateBox('drone-nav',{width:.07,height:.05,depth:.07},scene),redL,-.3,.02,0),part(B.MeshBuilder.CreateBox('drone-nav',{width:.07,height:.05,depth:.07},scene),grnL,.3,.02,0),part(B.MeshBuilder.CreateBox('drone-nav',{width:.07,height:.05,depth:.07},scene),whtL,0,.02,-.3)];
  part(B.MeshBuilder.CreateDisc('drone-eye',{radius:.06,tessellation:10},scene),eye,0,-.16,0).rotation.x=Math.PI/2;
  // the sensor pool on the ground (additive, soft): follows the drone, so players can read where it is looking
  const pool=new B.DynamicTexture('drone-pool',{width:64,height:64},scene,false);own.push(pool);{const g=pool.getContext(),rg=g.createRadialGradient(32,32,2,32,32,32);rg.addColorStop(0,'rgba(120,230,255,.55)');rg.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle='#000';g.fillRect(0,0,64,64);g.fillStyle=rg;g.fillRect(0,0,64,64);pool.update();}
  const pm=new B.StandardMaterial('drone-pool',scene);pm.diffuseColor=B.Color3.Black();pm.specularColor=B.Color3.Black();pm.emissiveTexture=pool;pm.disableLighting=true;pm.alphaMode=B.Engine.ALPHA_ADD;pm.alpha=.4;pm.disableDepthWrite=true;own.push(pm);
  const spot=B.MeshBuilder.CreateGround('drone-spot',{width:11,height:11},scene);spot.material=pm;spot.parent=parent;spot.isPickable=false;
  let h=0;
  return {id,root:rootN,y,place(px,pz,heading,t,dt){h=h===0?heading:h;const d=((heading-h+Math.PI*3)%(Math.PI*2))-Math.PI;h+=d*Math.min(1,dt*2.4);rootN.position.set(px,y+Math.sin(t*1.3+px*.1)*.18,pz);rootN.rotation.y=h;rootN.rotation.z=-d*.25;spot.position.set(px,.06,pz);
    for(const r of rotors)r.rotation.y+=dt*60;const k=Math.floor(t*1.8)%2;lights[0].isVisible=k===0;lights[1].isVisible=k===1;lights[2].isVisible=Math.floor(t*3.6)%6===0;},
   dispose(){rootN.dispose(false,true);spot.dispose();}};
 }

 // ---- Security camera: a housing on a bracket with a head that sweeps, a red indicator and a floor footprint of its detection cone ----
 function buildCamera({B,scene,parent,own,cam}){
  const {M,G}=kit(B,scene,own),body=M('cam','#16181c','#07080a',.3),dark=M('cam-dark','#0b0c0f',null,.1),led=G('cam-led','#ff2a2a',1);
  const rootN=new B.TransformNode('camera-'+cam.id,scene);rootN.parent=parent;rootN.position.set(cam.x,cam.y||5,cam.z);
  const part=(mesh,mat,px,py,pz,par)=>{mesh.material=mat;mesh.parent=par||rootN;mesh.position.set(px,py,pz);mesh.isPickable=false;return mesh;};
  part(B.MeshBuilder.CreateBox('cam-mount',{width:.26,height:.26,depth:.12},scene),dark,0,0,0);part(B.MeshBuilder.CreateBox('cam-arm',{width:.07,height:.07,depth:.4},scene),dark,0,-.05,.2);
  const head=new B.TransformNode('cam-head',scene);head.parent=rootN;head.position.set(0,-.12,.4);
  part(B.MeshBuilder.CreateBox('cam-housing',{width:.2,height:.18,depth:.5},scene),body,0,0,.05,head);part(B.MeshBuilder.CreateCylinder('cam-lens',{diameter:.12,height:.1,tessellation:12},scene),dark,0,0,.32,head).rotation.x=Math.PI/2;
  const dot=part(B.MeshBuilder.CreateBox('cam-led',{width:.05,height:.05,depth:.05},scene),led,.09,.11,-.05,head);
  // the detection cone's footprint on the ground: a disc sector (additive, low alpha) that turns with the head. Gaps between sweeps are the blind spots.
  const arc=Math.min(.98,(cam.fov*2)/(Math.PI*2)),sector=B.MeshBuilder.CreateDisc('cam-cone',{radius:cam.range,arc,tessellation:22},scene);sector.parent=parent;sector.position.set(cam.x,.07,cam.z);sector.rotation.x=Math.PI/2;sector.isPickable=false;
  const cm=new B.StandardMaterial('cam-cone',scene);cm.diffuseColor=B.Color3.Black();cm.specularColor=B.Color3.Black();cm.emissiveColor=new B.Color3(.5,.07,.1);cm.disableLighting=true;cm.alpha=.08;cm.backFaceCulling=false;cm.disableDepthWrite=true;cm.alphaMode=B.Engine.ALPHA_ADD;own.push(cm);sector.material=cm;
  return {id:cam.id,root:rootN,head,dot,sector,cone:cm,
   aim(yaw,seen){head.rotation.y=yaw-0;sector.rotation.y=yaw+cam.fov-Math.PI/2;cm.alpha=seen?.26:.08;},
   blink(t,seen){dot.isVisible=seen?true:Math.floor(t*1.4)%3!==0;},
   dispose(){rootN.dispose(false,true);sector.dispose();}};
 }
 const api={buildRobot,buildDrone,buildCamera,merge,kit,wear:wearModel,FAR,MID,HEAD_TURN};
 if(typeof module==='object'&&module.exports)module.exports=api;else root.VoidCorporateActors=api;
})(typeof globalThis!=='undefined'?globalThis:this);
