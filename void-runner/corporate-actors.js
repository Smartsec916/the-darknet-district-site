/* Reusable security actors built from Babylon primitives: the security robot, the patrol drone and the security camera (docs/development/CORPORATE.md).
   Browser only. Each builder returns an object with a root TransformNode and the few parts that move; the pure rules that decide where they go and what they see are in
   corporate-security.js. Robots are PASSIVE: nothing here shoots. `hooks` on the security object (see corporate-security.js on()) is where later missions attach escalation.
   Merged by material (a robot is about ten meshes), shared materials, no real lights.
   THE ROBOT'S LOOK (10 Dec 2026, docs/development/ROBOTS.md): every robot wears the standard robot model of the registry (crowd.js `robots`: the owner's robot guard, 2 m) as soon
   as its file is loaded; the articulated shell keeps the guard visible during streaming and outages. Callers are unchanged. */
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

 // A self-contained, jointed chassis. One vertex-coloured geometry per rigid assembly, shared
 // across the scene. Profiles are [height, half width, half depth, forward offset, lateral offset].
 // Narrow rings cut panel returns and collars into the silhouette without a texture download.
 function chassis({B,scene,parent,material,lamp,service=false,fallen=false}){
  const shell=service?[.8,.85,.86]:[.34,.39,.43],rim=service?[.54,.61,.64]:[.22,.25,.29],
   rubber=[.065,.08,.105],joint=[.145,.18,.21],steel=[.42,.46,.48],stripe=service?[.81,.38,.1]:[.29,.12,.14];
  function assembly(name,owner,make){
   const key=(service?'nexus-service':'guard-shell')+'-'+name;
   const m=new B.Mesh(key,scene);m.parent=owner;m.material=material;m.isPickable=false;
   const shared=scene.getGeometryById(key);
   if(shared){shared.applyToMesh(m);return m;}
   const v=new B.VertexData(),p=[],c=[],idx=[],normal=[];
   function form(tone,x,z,rings,n=10,axis=null){
    const start=p.length/3;
    for(const [y,w,d,dz=0,dx=0] of rings)for(let j=0;j<n;j++){
     const a=(j+.5)*Math.PI*2/n,u=w*Math.cos(a)+dx;
     if(axis!==null)p.push(x+y,axis+u,z+dz+d*Math.sin(a));
     else p.push(x+u,y,z+dz+d*Math.sin(a));
     c.push(...tone,1);
    }
    for(let k=0;k<rings.length;k++)for(let j=0;j<n;j++){
     const i=start+k*n+j,b=start+k*n+(j+1)%n;
     if(k){if(axis!==null)idx.push(i-n,i,b-n,i,b,b-n);else idx.push(i-n,b-n,i,i,b-n,b);}
     if(j&&j<n-1&&(k===0||k===rings.length-1)){
      const a=start+k*n;if((k===0)===(axis!==null))idx.push(a,i,b);else idx.push(a,b,i);
     }
    }
   }
   function sleeve(t,x,z,y,h,w,d=w,n=10,axis=null){
    const e=Math.min(h*.18,w*.18);
    form(t,x,z,[[y,w*.82,d*.82],[y+e,w,d],[y+h-e,w,d],[y+h,w*.82,d*.82]],n,axis);
   }
   function axle(x,y,z,r,length){
    sleeve(joint,x,z,-length/2,length,r,r,12,y);
    sleeve(steel,x,z,-length/2-.003,length+.006,r*.69,r*.69,12,y);
    sleeve(rubber,x,z,-length/2-.006,length+.012,r*.41,r*.41,8,y);
   }
   make(form,sleeve,axle);
   B.VertexData.ComputeNormals(p,idx,normal);Object.assign(v,{positions:p,indices:idx,normals:normal,colors:c});
   v.applyToMesh(m);m.geometry.id=key;return m;
  }
  const armX=service?.377:.322;
  const body=assembly('torso',parent,(form,sleeve,axle)=>{
   for(const s of [-1,1]){
    const x=s*.149,z=s*.043;
    sleeve(rubber,x,z+.045,0,.052,.103,.185);
    form(rim,x,z,[[.045,.108,.17,.045],[.095,.097,.169,.045],[.158,.08,.081,-.005]],10);
    sleeve(joint,x,z,.13,.405,.055);
    form(shell,x,z,[[.15,.056,.07],[.205,.075,.09],[.42,.094,.111,.013],[.48,.078,.09,.01]]);
    sleeve(rim,x,z,.2,.026,.077,.093);
    axle(x,.508,z+.017,.074,.169);
    sleeve(joint,x,z,.51,.46,.072);
    form(rim,x,z,[[.581,.075,.077],[.748,.111,.111,-.008],[.86,.117,.103],[.893,.094,.091]]);
    form(shell,x,z+.061,[[.596,.066,.038],[.778,.1,.073],[.866,.099,.051]]);
    sleeve(joint,s*.094,-.122,1.12,.4,.059);
    sleeve(rim,s*.094,-.127,1.35,.23,.066);
    sleeve(steel,s*.091,.033,1,.34,.023);
   }
   sleeve(joint,0,0,.875,.171,.248,.14);
   form(rim,0,.055,[[.87,.096,.075],[.99,.222,.104],[1.055,.169,.097]]);
   sleeve(rubber,0,0,1.028,.317,.126,.111);
   for(let k=0;k<4;k++)sleeve(joint,0,0,1.053+k*.062,.046,.142+k*.009,.121);
   form(joint,0,0,[[1.25,.154,.14],[1.405,.241,.176],[1.583,.25,.155],[1.652,.133,.116]]);
   form(shell,0,.028,[[1.287,.143,.133],[1.43,.247,.179],[1.55,.254,.162],[1.624,.15,.104]],12);
   sleeve(rubber,0,.193,1.397,.127,.066,.022,8);
   for(let j=0;j<3;j++)sleeve(steel,0,.211,1.404+.023*j,.01,.041,.01,8);
   sleeve(steel,0,0,1.603,.159,.078);
   sleeve(joint,0,0,1.624,.055,.116);
   if(service)for(const s of [-1,1]){
    for(let i=0;i<4;i++)sleeve(joint,s*.093,.19-i*.003,1.454+i*.018,.009,.018,.008,8);
    sleeve(stripe,s*.162,.15,1.456,.066,.041,.02,8);
    sleeve(rubber,s*.122,-.162,1.187,.337,.067,.06);
    sleeve(rim,s*.122,-.162,1.283,.19,.071,.064);
   }
  });
  const head=new B.TransformNode('robot-head',scene);head.parent=parent;head.position.y=1.816;
  assembly('head',head,(form,sleeve,axle)=>{
   const w=service?.184:.127;
   sleeve(joint,0,.009,-.135,.231,w*.88,.12,12);
   sleeve(rubber,0,.036,-.045,.098,w,.132,12);
   form(shell,0,0,[[.041,w,.157,.009],[.079,w*1.04,.15],[.132,w*.88,.113,-.022],[.154,w*.57,.09,-.019]],12);
   axle(0,-.004,-.024,.058,w*2.1);
   if(service){
    sleeve(rim,0,.013,-.109,.05,w,.143,12);
    sleeve(stripe,0,-.117,.027,.034,w*.68,.037);
   }else for(const s of [-1,1])form(rim,s*.092,0,[[.053,.03,.092],[.091,.028,.073,-.03,s*.016],[.183,.006,.013,-.118,s*.056]],6);
  });
  function signal(owner,x,y,z,w,h){
   const key='robot-optic',geom=scene.getGeometryById(key);
   const m=geom?new B.Mesh(key,scene):B.MeshBuilder.CreateSphere(key,{diameter:1,segments:6},scene);
   if(geom)geom.applyToMesh(m);else m.geometry.id=key;
   m.scaling.set(w,h,.019);
   m.parent=owner;m.position.set(x,y,z);m.material=lamp;m.isPickable=false;return m;
  }
  const eyes=[-1,1].map(s=>signal(head,s*(service?.044:.03),.007,.164,service?.103:.067,service?.023:.027));
  const light=signal(body,0,1.493,.217,.067,.015);
  let arm,elbow;
  for(const s of [-1,1]){
   const upper=assembly('upper',parent,(form,sleeve,axle)=>{
    axle(0,0,0,.092,.197);sleeve(joint,0,0,-.346,.321,.052);
    form(shell,0,0,[[-.116,.101,.11],[.048,.118,.124],[.102,.072,.082]]);
    sleeve(stripe,0,0,-.111,.028,.106,.113);
    sleeve(steel,0,.039,-.298,.163,.021);
    axle(0,-.343,0,.067,.14);
   });
   upper.position.set(s*armX,1.505,0);upper.rotation.x=fallen?-.08:.076;
   if(fallen)upper.rotation.z=s*(s>0?.72:.21);
   const lower=assembly('forearm',upper,(form,sleeve)=>{
    sleeve(joint,0,0,-.367,.357,.044);
    form(rim,0,0,[[-.29,.054,.058],[-.148,.079,.087],[-.063,.067,.072]]);
    sleeve(shell,0,0,-.198,.109,.081,.086);
    sleeve(steel,0,0,-.336,.027,.055);
    sleeve(joint,0,0,-.412,.074,.063,.056);
    for(const t of [-1,1])form(steel,t*.046,0,[[-.502,.011,.031,.019,-t*.017],[-.455,.017,.041,.01],[-.398,.016,.036]],6);
   });
   lower.position.y=-.343;lower.rotation.x=fallen?-.41:-.23;
   if(s===1){arm=upper;elbow=lower;}
  }
  return {head,eyes,light,arm,elbow};
 }

 /* The standard robot model on a robot built below. The model (one skinned mesh, 13 clips) is copied from the one loaded file: geometry, material and textures are shared, each
    copy has its own skeleton and clips (asset-pipeline.js instance, crowd.js animate). It stands still in `idle` and walks while place() moves it. Far from the camera its clip is
    held (crowd.js lod) or frozen, and a robot whose area is switched off does not animate.
    OWNERSHIP: the material and textures belong to the loaded file, which all robots share. dispose() takes the model off without them; a caller that disposes the parent with
    dispose(false,true) must dispose the robot first (corporate-build.js and ncz-gates.js do; the Quay scenes dispose their world without materials). */
 const FAR=70,MID=28,HEAD_TURN=1.2;   // metres from the camera: beyond FAR the clip is frozen, beyond MID it moves on every third frame; the head turns at most HEAD_TURN radians from the body
 function wearModel(r,{B,scene,shell,look}){
  const A=root.VoidAssets,C=root.VoidCrowd,none={dispose(){}};if(!A?.instance||!C?.robotModel||!C.animate||!scene?.onBeforeRenderObservable)return none;
  const M=C.robotModel(look),rootN=r.root,now=()=>(root.performance?root.performance.now():Date.now())/1000;
  let node=null,ctrl=null,gun=null,head=null,base=null,wrote=null,turn=0,failures=0,next=0,last=null,gone=false;
  function attach(){if(gone||node)return;if(!A.container?.(M.id))return;
   try{node=A.instance(M.id,rootN);}catch(e){node=null;}if(!node)return;
   node.metadata={...(node.metadata||{}),crowd:M.look,robot:r.id};for(const m of node.getChildMeshes())m.isPickable=false;
   // The model is bound with its arms straight out, and clips cross-fade from whatever pose a figure is in. So it is put in the first frame of its idle before any clip
   // starts: the first time anyone sees it, it is standing guard (cross-fading from the bind pose showed a robot lowering its arms, for seconds on a slow machine).
   const first=(node.metadata?.animationGroups||[]).find(g=>g.name==='idle'||g.name.endsWith('-idle'));
   for(const ta of first?.targetedAnimations||[]){try{const v=ta.animation.evaluate(first.from),cur=ta.target?.[ta.animation.targetProperty];if(cur?.copyFrom&&v)cur.copyFrom(v);}catch(e){}}
   ctrl=C.animate(node,M.look,'idle');
   shell.setEnabled(false);r.model=node;r.anim=ctrl;r.modelLook=M.look;arm();}
  // What the robot carries (VoidCrowd.robots held): one more shared model, hung on the hand joint. It arrives after the robot; until then the hand is empty.
  function arm(){const H=M.held;if(gone||gun||!node||!H||r.unarmed)return;if(!A.container?.(H.id)){try{A.requestModel?.(H.id,H.def,scene);}catch(e){}return;}
   const hand=node.getDescendants(false).find(t=>t.name.endsWith('mixamorig:'+H.hand));if(!hand)return;try{gun=A.instance(H.id,hand);}catch(e){gun=null;}if(!gun)return;
   gun.position.set(...H.pos);gun.rotationQuaternion=new B.Quaternion(...H.quat);gun.scaling.set(...H.scale);
   for(const m of gun.getChildMeshes()){m.isPickable=false;const mat=m.material;if(mat&&H.colour&&!mat.metadata?.robotHeld){const c=B.Color3.FromHexString(H.colour);if(mat.albedoColor){mat.albedoColor=c;mat.metallic=.75;mat.roughness=.42;}else if(mat.diffuseColor)mat.diffuseColor=c;mat.metadata={...(mat.metadata||{}),robotHeld:true};}}
   r.held=gun;}
  function ask(){if(A.container?.(M.id)){attach();return;}if(failures>=3)return;
   try{A.requestModel?.(M.id,M.def,scene,'foreground');}catch(e){failures++;}}
  // Polling a queued (or slow) request is not a failure. Only count completed, unsuccessful loads.
  const off=A.onLoaded?.((id,ok)=>{if(id===M.id){
   if(ok===false){failures++;next=now()+Math.pow(2,failures);return;}
   attach();
  }else if(M.held&&id===M.held.id)arm();});
  const tick=scene.onBeforeRenderObservable.add(()=>{
   if(gone)return;const t=now(),dt=last===null?0:Math.min(.1,Math.max(0,t-last));last=t;
   if(!node){if(t>=next){next=t+2;ask();}return;}
   if(!gun&&M.held&&!r.unarmed&&t>=next){next=t+2;arm();}
   const cam=scene.activeCamera,at=rootN.getAbsolutePosition(),eye=cam?.globalPosition,d=eye?Math.hypot(eye.x-at.x,eye.z-at.z):0,on=rootN.isEnabled()&&d<FAR&&!r.still;
   ctrl.setActive(on);if(!on)return;
   if(t-r.movedAt<.3){ctrl.walk(t);ctrl.setWalkRate(Math.max(.6,Math.min(1.5,r.speed/1.35)));}else{const want=r.stance&&ctrl.has(r.stance)?r.stance:'idle';if(ctrl.clip!==want&&!ctrl.busy)ctrl.play(want);}   // r.stance: the clip a standing robot holds (the armed robots of a mission aim while alert); r.still: stop animating (a robot that is down)
   ctrl.lod(d>MID?3:1,dt);});
  // The head: the clip sets it every frame it plays; the turn toward `look()` is added after the clips. When the clip did not move the head this frame (held or frozen), the turn
  // is taken off the pose it was added to, so it never adds up.
  const after=scene.onAfterAnimationsObservable?.add(()=>{
   if(gone||!head||head.isDisposed?.())return;const want=Math.max(-HEAD_TURN,Math.min(HEAD_TURN,r.headYaw||0));turn+=(want-turn)*.12;
   const q=head.rotationQuaternion;if(!wrote||!q.equalsWithEpsilon(wrote,1e-6))base=q.clone();
   if(Math.abs(turn)<.002&&Math.abs(want)<.002){if(wrote){q.copyFrom(base);wrote=null;}return;}
   q.copyFrom(base.multiply(B.Quaternion.RotationAxis(B.Axis.Y,turn)));wrote=q.clone();});
  ask();
  return {dispose(){if(gone)return;gone=true;try{off?.();}catch(e){}scene.onBeforeRenderObservable.remove(tick);if(after)scene.onAfterAnimationsObservable.remove(after);
   try{ctrl?.dispose();}catch(e){}try{node?.dispose(false,false);}catch(e){}node=null;r.model=null;r.anim=null;}};
 }
 function guardShell(B,scene,own,rootN,id){
  const {M,G}=kit(B,scene,own),material=M('guard-composite','#dce3e8',null,.24),rifleM=M('rifle','#08090a',null,.18);
  const shell=new B.TransformNode('robot-built-'+id,scene);shell.parent=rootN;
  const {head,eyes,light}=chassis({B,scene,parent:shell,material,lamp:G('amber','#ffbb59',.84)});
  const parts=[];const box=(w,h,d,px,py,pz,mat,rx=0,rz=0)=>{const m=B.MeshBuilder.CreateBox('rb',{width:w,height:h,depth:d},scene);m.position.set(px,py,pz);m.rotation.x=rx;m.rotation.z=rz;m.material=mat;parts.push(m);return m;};
  box(.08,.09,.9,.28,1.04,.42,rifleM,.12);box(.09,.14,.2,.28,.97,.14,rifleM,.12);box(.05,.05,.22,.28,1.07,.92,rifleM,.12);   // rifle, held low across the body
  merge(B,parts,shell,'robot-body');
  return {shell,head,eyes,light};
 }
 function buildRobot({B,scene,parent,own,id,x=0,z=0,yaw=0,look}){
  const rootN=new B.TransformNode('robot-'+id,scene);rootN.parent=parent;rootN.position.set(x,0,z);rootN.rotation.y=yaw;
  const {shell,head,eyes,light}=guardShell(B,scene,own,rootN,id);
  const clock=()=>(root.performance?root.performance.now():Date.now())/1000,wrap=a=>((a+Math.PI*3)%(Math.PI*2))-Math.PI;
  const r={id,root:rootN,shell,head,eyes,light,pos:{x,z},yaw,headYaw:0,movedAt:-9,speed:0,model:null,anim:null,
   place(px,pz,by){const t=clock(),d=Math.hypot(px-this.pos.x,pz-this.pos.z);if(d>.0005){if(this.placedAt!=null&&t>this.placedAt)this.speed=Math.min(6,d/(t-this.placedAt));this.movedAt=t;}this.placedAt=t;
    rootN.position.set(px,0,pz);rootN.rotation.y=by;this.pos.x=px;this.pos.z=pz;this.yaw=by;},
   look(worldYaw){this.headYaw=wrap(worldYaw-rootN.rotation.y);head.rotation.y=this.headYaw;},
   dispose(){wearing.dispose();rootN.dispose(false,true);}};
  const wearing=wearModel(r,{B,scene,shell,look});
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
 const api={chassis,guardShell,buildRobot,buildDrone,buildCamera,merge,kit,wear:wearModel,FAR,MID,HEAD_TURN};
 if(typeof module==='object'&&module.exports)module.exports=api;else root.VoidCorporateActors=api;
})(typeof globalThis!=='undefined'?globalThis:this);
