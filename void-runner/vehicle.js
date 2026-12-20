/* Drivable utility vehicle (browser side). Rules, numbers and input mapping: vehicle-rules.js (VoidVehicleRules, Node-tested). Model: Blender build
   tools/assets/vehicles/build_utility_vehicle.py -> assets/models/vehicles/utility-vehicle.glb (made by Claude; no third-party assets). The look, the name
   UTILITY VEHICLE, the prompt DRIVE UTILITY VEHICLE and the Vesper parking spot are PROPOSED defaults (owner decision pending).
   How it fits the game (no new mode, no save data):
   - The game stays in mode 'walking'; while driving, VoidVehicle.driving makes input-state.js resolve its existing 'seated' policy (pointer lock and mouse look
     kept, on-foot movement, jumping, weapons and game shortcuts off), the same policy the tea-room seat and VR seats use. So menus, dialogue, the V1 device and
     every other UI keep working and pause the vehicle; nothing drives while a text field, menu or conversation has the input.
   - The player (walker) sits in the driver's seat, so zones, music, NPC awareness and multiplayer see him there. Only the picture changes: renderRoom gets a
     chase camera (or the bonnet view; C or R3 switches) in place of the walker's own eye; the mouse / right stick turn that camera through the walker's own yaw and pitch.
   - Enter at the driver door with the interact key (E, or the gamepad's interact button); the same key exits. The parked body is three box solids for people on
     foot (opened while someone drives). The parked pose resets on every load of the location; nothing is saved.
   - Reusable: VoidVehicle.configure(locationId, {spot, groundHeight, inBounds, solids}) lets a location (e.g. the Vesper road, once it lands) supply its parking
     spot, ground height and drivable area without changing this file. */
(function(){
 'use strict';
 const R=globalThis.VoidVehicleRules;if(!R||typeof document==='undefined')return;
 const B=()=>globalThis.BABYLON,scene=()=>globalThis.VoidBabylon?.scene;
 const config={};                                         // locationId -> parking spots, driving bounds and terrain
 let v=null,loc=null,active=null,fleet=[],assetLoads=new Map(),driving=false,view='chase',keys=new Set(),prevPad={},lastYaw=0,expectYaw=null,idle=0,cam=null,hud=null,padSeen=0;
 const exitItem={id:'utility-vehicle-exit',action:'vehicle-exit',label:'EXIT VEHICLE',position:[0,0,0],range:99};
 const spotsFor=id=>{
  const c=config[id],spot=c?.spot||R.SPOTS[id];
  return [...(c?.spots||(spot?[spot]:[])),...(c?.extraSpots?.()||[])];
 };
 const here=()=>{try{return typeof walkingLocation!=='undefined'&&walkingLocation&&typeof walker!=='undefined'&&walker&&spotsFor(walkingLocation.id).length?walkingLocation:null;}catch{return null;}};
 const policy=()=>globalThis.VoidInputState?.current||{};
 const ctx=()=>({mode:typeof mode==='string'?mode:'',ui:!!policy().ui||(globalThis.VoidHUD?.isOpen??false),busy:!!globalThis.VoidGraphics?.busy,cutscene:!!document.getElementById('screen')?.dataset?.scene,driving});
 const world=()=>{const c=config[loc?.id]||{};return {solids:[...(loc?.solids||[]),...(c.solids||[])],bounds:loc?.bounds,inBounds:c.inBounds,groundHeight:c.groundHeight,ignore:s=>active?.walk.includes(s)};};
 const blockedOnFoot=(x,z)=>globalThis.VoidExplorer?.blocked?.(x,z,loc)??false;

 // ---- model ----
 function placeholder(sc,b,S){   // only if the GLB cannot load: plain boxes with the same node names (a labelled placeholder, not the finished look)
  const own=[],root=new b.TransformNode('utility-vehicle-fallback',sc),m=new b.PBRMaterial('utility-vehicle-fallback-paint',sc);m.albedoColor=new b.Color3(.5,.32,.14);m.roughness=.7;m.metallic=.1;own.push(m);
  const body=b.MeshBuilder.CreateBox('body',{width:S.circleR*2,height:(S.walkHeight||2)*.64,depth:2*(S.circles.at(-1)+S.circleR)},sc);body.position.y=(S.walkHeight||2)*.53;body.material=m;body.parent=root;
  const parts={root,steer:{},wheel:{}};
  for(const [n,x,z] of [['FL',-S.track/2,S.wheelbase/2],['FR',S.track/2,S.wheelbase/2],['RL',-S.track/2,-S.wheelbase/2],['RR',S.track/2,-S.wheelbase/2]]){
   const p=new b.TransformNode('steer_'+n,sc);p.parent=root;p.position.set(x,S.wheelR,z);const w=b.MeshBuilder.CreateCylinder('wheel_'+n,{diameter:S.wheelR*2,height:.3,tessellation:14},sc);w.rotation.z=Math.PI/2;w.material=m;
   const hub=new b.TransformNode('wheel-node-'+n,sc);hub.parent=p;w.parent=hub;parts.steer[n]=n[0]==='F'?p:null;parts.wheel[n]=hub;}
  return {root,own,parts};
 }
 function instantiate(sc,container){
  const b=B(),root=new b.TransformNode('utility-vehicle',sc);
  const inst=container.instantiateModelsToScene(n=>'utility-vehicle-'+n,false);
  for(const r of inst.rootNodes)r.parent=root;
  const all=root.getDescendants(false),find=n=>all.find(x=>x.name==='utility-vehicle-'+n||x.name.endsWith('-'+n))||null;
  const parts={root,steer:{FL:find('steer_FL'),FR:find('steer_FR')},wheel:{FL:find('wheel_FL'),FR:find('wheel_FR'),RL:find('wheel_RL'),RR:find('wheel_RR'),R2L:find('wheel_R2L'),R2R:find('wheel_R2R')}};
  for(const group of inst.animationGroups)group.stop();
  return {root,own:[],parts,inst};
 }
 function shadows(sc,root){try{const g=sc.getLightByName('sun')?.getShadowGenerator?.();if(!g)return;for(const m of root.getChildMeshes(false)){g.addShadowCaster(m,false);m.receiveShadows=true;}}catch{}}
 function build(sc,record){
  if(record.built||record.loading)return;
  const b=B(),A=globalThis.VoidAssets,model=record.model,at=loc;
  const done=made=>{
   record.built=made;record.decorate?.(made,record);
   for(const m of made.root.getChildMeshes(false))m.isPickable=false;
   for(const part of [...Object.values(made.parts.steer),...Object.values(made.parts.wheel)]){
    if(part)record.rest.set(part,part.rotationQuaternion?.clone()||b.Quaternion.FromEulerVector(part.rotation));
   }
   shadows(sc,made.root);
   // headlights (vehicle-lights.js): after the shadows, so the glow is not a shadow caster
   if(made.inst&&model.headlights){const hl=globalThis.VoidVehicleLights?.headlights(b,sc,made.root,model.headlights);if(hl)made.own.push(hl);}
   sync(record);record.item.hidden=false;
  };
  if(!A?.loadContainer){done(placeholder(sc,b,record.v.spec));return;}
  record.loading=true;
  const pending=assetLoads;
  if(!pending.has(model.id)){
   pending.set(model.id,Promise.resolve().then(()=>A.loadContainer({src:model.src},sc,null,model.id)));
  }
  pending.get(model.id).then(container=>{
   if(scene()===sc&&loc===at&&assetLoads===pending&&fleet.includes(record))done(instantiate(sc,container));
  }).catch(e=>{
   if(scene()!==sc||loc!==at||assetLoads!==pending||!fleet.includes(record))return;
   console.warn('[vehicle] model load failed; using fallback',e?.message||e);
   done(placeholder(sc,b,record.v.spec));
  }).finally(()=>{record.loading=false;});
 }
 function dispose(record){
  const built=record.built;
  try{built?.root?.dispose(false,false);}catch{}
  for(const group of built?.inst?.animationGroups||[])group.dispose();
  for(const o of built?.own||[])try{o.dispose();}catch{}
 }

 // ---- location lifecycle ----
 function teardown(){
  if(driving)leave(true);
  for(const record of fleet){
   loc.solids=loc.solids.filter(s=>!record.walk.includes(s));
   loc.interactions=loc.interactions.filter(i=>i!==record.item);
   dispose(record);
  }
  for(const pending of assetLoads.values())pending.then(c=>c.dispose(),()=>{});
  assetLoads=new Map();fleet=[];active=null;v=null;loc=null;keys.clear();cam=null;
 }
 function attachRecord(spot,key,index){
  const model=spot.model||R.MODEL,vehicle=R.create(spot,spot.spec||R.SPEC);
  R.pose(vehicle,world().groundHeight);
  const suffix=index===0?'':'-'+key+'-',walk=R.walkSolids(vehicle,false,suffix);
  const item={id:'utility-vehicle-door'+suffix,action:'vehicle-enter',label:'DRIVE '+model.name,position:R.doorPoint(vehicle),range:2.6,hidden:true};
  loc.solids.push(...walk);loc.interactions.push(item);
  return {key,decorate:spot.decorate,v:vehicle,item,walk,model,rest:new Map(),built:null,loading:false};
 }
 function refreshFleet(){
  const wanted=spotsFor(loc.id).map((spot,index)=>({spot,index,key:spot.id||String(index)}));
  for(const record of fleet.slice()){
   if(driving&&record===active||wanted.some(w=>w.key===record.key))continue;
   loc.solids=loc.solids.filter(s=>!record.walk.includes(s));
   loc.interactions=loc.interactions.filter(i=>i!==record.item);
   dispose(record);fleet.splice(fleet.indexOf(record),1);
  }
  for(const {spot,key,index} of wanted)if(!fleet.some(r=>r.key===key))fleet.push(attachRecord(spot,key,index));
  if(!fleet.includes(active)){active=fleet[0]||null;v=active?.v||null;}
 }
 function setup(at){loc=at;refreshFleet();}
 function syncSolids(){
  const fresh=R.walkSolids(v,driving);
  active.walk.forEach((s,i)=>{s.position=fresh[i].position;s.open=fresh[i].open;});
  active.item.position=R.doorPoint(v);
 }
 function sync(record=active,dt=0){
  if(!record?.built)return;
  const b=B(),{root,parts}=record.built,state=record.v;
  const offset=config[loc.id]?.renderOffset?.(walker.x,walker.z)||0;
  root.position.set(state.x,state.y+offset,state.z);
  const aim=b.Quaternion.RotationYawPitchRoll(state.yaw,state.pitch,state.roll);
  root.rotationQuaternion=dt&&root.rotationQuaternion?b.Quaternion.Slerp(root.rotationQuaternion,aim,1-Math.exp(-14*dt)):aim;
  const rotate=(part,axis,angle)=>{
   if(part)part.rotationQuaternion=record.rest.get(part).multiply(b.Quaternion.RotationAxis(axis,angle));
  };
  for(const part of Object.values(parts.steer))rotate(part,b.Axis.Y,state.steer*record.model.steerSign);
  for(const part of Object.values(parts.wheel))rotate(part,b.Axis.X,state.spin*record.model.spinSign);
 }

 // ---- enter / exit ----
 function lock(){setTimeout(()=>{try{const c=document.getElementById('space');if(c&&document.pointerLockElement!==c&&policy().pointerLock!==false)Promise.resolve(c.requestPointerLock?.()).catch(()=>{});}catch{}},60);}
 function enter(item){
  const ok=R.canEnter(ctx()),target=item?fleet.find(r=>r.item===item||r.item.id===item.id):active;
  if(!ok.ok||!target?.built)return false;
  active=target;v=target.v;
  try{if(typeof groundState!=='undefined'&&groundState.drawn&&typeof groundAction==='function')groundAction('draw');}catch{}   // holster first (the hand weapon is drawn on the camera)
  driving=true;v.vx=v.vz=0;keys.clear();prevPad={};syncSolids();
  walker.vx=walker.vz=0;walker.jumpRequested=false;walker.height=0;walker.yaw=v.yaw;walker.pitch=.24;lastYaw=v.yaw;expectYaw=walker.yaw;idle=0;
  try{walkingKeys.clear();}catch{}
  try{VoidAudio.eventAt('door',R.doorPoint(v));}catch{}
  placeDriver();lock();return true;
 }
 function leave(silent){
  if(!driving)return;driving=false;v.vx=v.vz=0;v.speed=0;keys.clear();syncSolids();   // the vehicle parks where it is
  if(!silent&&active&&globalThis.VoidQuayStoryFreight&&active.key===VoidQuayStoryFreight.rig){VoidQuayStoryFreight.put(state,loc.id,v);save();}
  if(!silent&&loc&&walker){
   const p=R.exitPoint(v,blockedOnFoot)||(()=>{const s=R.seat(v),f=globalThis.VoidExplorer?.free?.(s.x,s.z,loc,8);return f&&!f.failed?{x:f.x,z:f.z,yaw:v.yaw}:{x:s.x,z:s.z,yaw:v.yaw};})();
   walker.x=p.x;walker.z=p.z;walker.yaw=p.yaw;walker.pitch=0;walker.vx=walker.vz=0;walker.height=0;walker.jumpRequested=false;walker.y=(walker.eye||1.68)+(loc.walkFloor?.(walker.x,walker.z)||0);
   try{VoidAudio.eventAt('door',R.doorPoint(v));}catch{}lock();
  }
  cam=null;if(hud)hud.hidden=true;
 }
 function placeDriver(){const s=R.seat(v);walker.x=s.x;walker.z=s.z;}

 // ---- input ----
 const editable=t=>!!t&&(/INPUT|TEXTAREA|SELECT/.test(t.tagName||'')||t.isContentEditable);
 addEventListener('keydown',e=>{
  if(!driving||editable(e.target)||e.ctrlKey||e.metaKey||e.altKey)return;
  if(!R.canDrive(ctx())){keys.clear();return;}
  if(R.KEYS.camera.includes(e.code)){if(!e.repeat)toggleView();e.preventDefault();return;}
  if(R.DRIVE_KEYS.includes(e.code)){keys.add(e.code);e.preventDefault();}
 },true);
 addEventListener('keyup',e=>keys.delete(e.code),true);
 addEventListener('blur',()=>keys.clear());
 addEventListener('void-input-clear',()=>keys.clear());
 function toggleView(){view=view==='chase'?'hood':'chase';}
 function readPad(){let pad=null;try{for(const p of navigator.getGamepads?.()||[])if(p&&p.connected!==false&&(p.mapping==='standard'||p.axes?.length>=4)){pad=p;break;}}catch{}
  const c=globalThis.VoidInput?.controller||{};return R.gamepadInput(pad,{bindings:c.bindings,leftDeadZone:c.leftDeadZone,rightDeadZone:c.rightDeadZone,invertY:c.invertY});}

 // ---- per frame ----
 function tick(dt){
  const at=here();
  if(loc&&(at!==loc||fleet.some(r=>r.built?.root.isDisposed())))teardown();
  if(!at)return;
  if(!loc)setup(at);
  else if(config[loc.id]?.extraSpots)refreshFleet();
  const sc=scene();if(sc)for(const record of fleet)if(!record.built)build(sc,record);
  if(!v)return;
  if(driving){
   const play=R.canDrive(ctx());
   const pad=readPad(),edge=R.edges(prevPad,pad.buttons);prevPad=pad.buttons;
   if(pad.throttle||pad.brake||pad.steer||pad.lookX||pad.lookY||Object.values(pad.buttons).some(Boolean))padSeen=3;else padSeen=Math.max(0,padSeen-dt);
   let input=play?R.combine(R.keyboardInput(keys),pad):R.none();
   if(play){
    if(edge.pause&&typeof openGameMenu==='function'){openGameMenu();return;}
    if(edge.exit){leave(false);return;}
    if(edge.camera)toggleView();
    const c=globalThis.VoidInput?.controller||{},sens=(c.sensitivity||1)*dt*2.5;
    if(pad.lookX||pad.lookY){walker.yaw+=pad.lookX*sens;walker.pitch=Math.max(-1.2,Math.min(1.2,walker.pitch+pad.lookY*sens));}
    R.step(v,input,dt,world());
   }
   // The camera turns with the vehicle; mouse / stick look is an offset that eases back behind the vehicle after a quiet moment while moving.
   const turned=R.yawDelta(lastYaw,v.yaw);lastYaw=v.yaw;
   const looked=expectYaw!==null&&Math.abs(R.yawDelta(expectYaw,walker.yaw))>1e-4;
   walker.yaw+=turned;
   idle=looked?0:idle+dt;
   if(view==='chase'&&idle>1.5&&Math.abs(v.speed)>2){const back=v.speed<0?Math.PI:0;walker.yaw+=R.yawDelta(walker.yaw,v.yaw+back)*Math.min(1,dt*1.6);}
   expectYaw=walker.yaw;
   placeDriver();syncSolids();
   const w=world();const occluded=(x,y,z)=>{y-=loc.walkFloor?.(x,z)||0;if(w.inBounds&&!w.inBounds(x,z,0))return false;return w.solids.some(s=>!s.open&&!String(s.id||'').startsWith(R.SOLID_PREFIX)&&Math.abs(x-s.position[0])<s.size[0]/2&&Math.abs(z-s.position[2])<s.size[2]/2&&y<s.position[1]+s.size[1]/2&&y>s.position[1]-s.size[1]/2);};
   cam=view==='chase'?R.chaseCamera(v,{yaw:walker.yaw,pitch:walker.pitch},occluded):R.hoodCamera(v,{yaw:walker.yaw,pitch:walker.pitch});
   paintHud();
  }
  for(const record of fleet)sync(record,dt);
 }
 let lastHudMarkup;
 function paintHud(){
  if(!hud){
   // Stack with the exit button so the mission, test banner and wrapped controls resize independently.
   hud=document.createElement('div');hud.id='vehicle-hud';hud.setAttribute('role','status');
   hud.style.cssText='box-sizing:border-box;width:max-content;max-width:min(94%,max(300px,100vw - 530px));margin:0 auto 12px;padding:6px 12px;color:#e2c99a;background:#0b0f12ed;border:1px solid #6b5536;font:12px/1.45 monospace;letter-spacing:.08em;pointer-events:none;text-align:center;white-space:normal;text-wrap:balance';
   document.getElementById('walking-ui').prepend(hud);
  }
  const kmh=Math.round(Math.abs(v.speed)*3.6),gear=v.speed<-.3?'R':Math.abs(v.speed)<.3?'N':'D';
  const help=padSeen>0?'RT DRIVE · LT BRAKE / REVERSE · L STICK STEER · '+label('jump')+' HANDBRAKE · R3 CAMERA · '+label('interact')+' EXIT':'W DRIVE · S BRAKE / REVERSE · A/D STEER · SPACE HANDBRAKE · SHIFT BOOST · C CAMERA · E EXIT';
  const markup=active.model.name+' · '+gear+' · '+kmh+' KM/H<br><small style="color:#c3b69f">'+help+'</small>';
  if(markup!==lastHudMarkup){hud.innerHTML=markup;lastHudMarkup=markup;}
  const hidden=!(driving&&typeof mode==='string'&&mode==='walking');if(hud.hidden!==hidden)hud.hidden=hidden;
 }
 const label=id=>{try{const n=['A','B','X','Y','LB','RB','LT','RT','VIEW','MENU','L3','R3','UP','DOWN','LEFT','RIGHT','HOME'];return n[globalThis.VoidInput.controller.bindings[id]]||id.toUpperCase();}catch{return id.toUpperCase();}};

 // ---- hooks into the existing walking loop ----
 const X=globalThis.VoidExplorer;
 if(X){
  const step=X.step;X.step=function(player,...a){if(driving&&typeof walker!=='undefined'&&player===walker)return;return step.call(this,player,...a);};
  const select=X.select;X.select=function(player,...a){if(driving&&typeof walker!=='undefined'&&player===walker)return exitItem;return select.call(this,player,...a);};
 }
 const VB=globalThis.VoidBabylon;
 if(VB?.renderRoom){const render=VB.renderRoom;VB.renderRoom=function(player,...a){if(driving&&cam&&typeof walker!=='undefined'&&player===walker)return render.call(this,cam,...a);return render.call(this,player,...a);};}
 const wait=setInterval(()=>{if(typeof VoidInteractions==='undefined'||!VoidInteractions.register)return;clearInterval(wait);
  VoidInteractions.register('vehicle-enter',({item})=>{enter(item);});
  VoidInteractions.register('vehicle-exit',()=>{leave(false);});
 },300);
 const vehicleUpdate=update;update=function(dt){vehicleUpdate(dt);try{tick(dt);}catch(e){console.warn('[vehicle]',e);}};

 globalThis.VoidVehicle={
  get driving(){return driving;},get vehicle(){return v;},get view(){return view;},get camera(){return cam;},get built(){return !!active?.built;},get fleet(){return fleet.map(r=>({key:r.key,item:r.item,state:r.v,built:!!r.built}));},get location(){return loc?.id||null;},
  configure(id,opts={}){config[id]={...(config[id]||{}),...opts};if(loc?.id===id&&(opts.spot||opts.spots)&&!driving){teardown();}},   // a new spot applies on the next frame
  enter,exit:()=>leave(false),toggleView,
  setPose(p){if(!v)return;Object.assign(v,p);R.pose(v,world().groundHeight);syncSolids();sync();}   // tests / Dev Tools placement
 };
})();
