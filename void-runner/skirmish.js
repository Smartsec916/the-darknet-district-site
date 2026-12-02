/* Disposable FPS Skirmish: no Campaign state writer or save path. */
(function(root){
 const sectors=[{id:'friendly',name:'SAFE HANGAR',enemies:[]},{id:'neutral',name:'CUSTOMS',enemies:[[-5,0],[5,4]]},{id:'hostile',name:'STRONGHOLD',enemies:[[-5,15],[5,19],[0,25]]}];
 const zoneAt=p=>p.z<-10?'friendly':p.z<10?'neutral':'hostile';
 const solids=[];const wall=(id,x,z,w,d,h=9)=>solids.push({id,position:[x,h/2,z],size:[w,h,d]});
 for(const z of [-10,10])for(const side of [-1,1])wall('bulkhead-'+z+'-'+side,side*6,z,8,.6);
 for(const [x,z] of [[-5,-20],[5,-16],[-6,-4],[6,6],[-4,18],[4,25]])wall('cargo-'+x+'-'+z,x,z,2.4,1.5,1.4);
 const layout={id:'skirmish-three-sector',name:'Three-sector station',kind:'room',color:'#343d43',music:'combat',bounds:[10,30],spawn:[0,1.68,-26],yaw:0,solids,interactions:[],signs:[{id:'neutral',text:'NEUTRAL / CUSTOMS',position:[0,5,-10],color:'#ff9a2e'},{id:'hostile',text:'HOSTILE / STRONGHOLD',position:[0,5,10],color:'#ff4646'},{id:'friendly',text:'FRIENDLY / SAFE HANGAR',position:[0,5,-29.5],color:'#37d67a'}]};
 // On-foot combat balance is SHARED with the campaign (zones.js gun() / skirmish(), Combat Balance > On foot): the gun, player health, the enemies' Normal values and
 // detection; the difficulty only scales the enemies. `tuning` (the exported difficulty table) shows the defaults.
 const Z=root.VoidZones,bal=()=>root.VOID_BALANCE,G=()=>Z.gun(bal(),root.VoidProgression?.tuning?.ground),T=d=>Z.skirmish(bal(),d);
 const tuning=Object.fromEntries(['easy','normal','hard'].map(d=>[d,Z.skirmish(null,d)]));
 // Loadout (the owner, 2026-10-23): one gun for now, the Ward pistol Mara hands you on Vesper.
 const weapons={'ward-pistol':{name:'WARD PISTOL',note:'Elias’s pistol, the one Mara gives you on Vesper. 10-round magazine.'}};
 let choice={type:'fps',location:'skirmish-three-sector',difficulty:'normal',weapon:'ward-pistol'},match=null,generation=0;
 // The independent faction scenario uses the authored station's actual bulkheads and side rooms.
 const factionZone=p=>p.z < -27?'friendly':p.z < 72?'neutral':'hostile';
 const factionPosts=[
  {id:'friendly',enemies:[[-10,-38],[8,-33]]},
  {id:'neutral',enemies:[[-5,-10],[5,-6],[-4,24]]},
  {id:'neutral',civilian:true,enemies:[[-20,26],[20,27]]},
  {id:'hostile',enemies:[[-5,88],[5,92],[0,98]]}
 ];
 const scenario=()=>match?.type==='zones';
 const villageType=type=>type==='village'||type==='ctf';
 const village=()=>villageType(match?.type);
 const room=()=>village()?root.VoidVillageArena.layout:scenario()?root.VoidDerelictStation.layout:layout;
 const currentZone=p=>village()?'hostile':scenario()?factionZone(p):zoneAt(p);
 const keys=new Set(),hud=document.createElement('div');hud.id='skirmish-hud';hud.hidden=true;document.body.append(hud);
 function snapshot(){return JSON.stringify(state);}
 function verify(original){if(original!==snapshot())console.error('[SKIRMISH] Campaign state changed during isolated match');}
 let practice=null,menuPartner=true;
 const teamSelectable=()=>!!practice||villageType(choice.type);
 const hasPartner=()=>practice?practice.partner:villageType(choice.type)&&menuPartner;
 function openPractice(){
  if(practice||!walkingLocation?.modular||VoidModules.visit?.inst?.key!=='outskirts/range-security')return;
  practice={spawn:[walker.x,walker.y,walker.z],yaw:walker.yaw,partner:true,previous:{...choice}};
  choice={...choice,type:'village',location:root.VoidVillageArena.layout.id,difficulty:'easy'};VoidMenu.returnTo=null;showSetup();
 }
 root.VoidPanels=root.VoidPanels||{};root.VoidPanels['outskirts-practice']=openPractice;
 const exitButton=()=>button(practice?'RETURN TO RANGE':'MAIN MENU','skirmish-main',true);
 function setup(){if(match)end();choice.type='fps';choice.location='skirmish-three-sector';VoidMenu.returnTo=null;showSetup();}
 function showSetup(){
  if(choice.type==='flight'&&root.VoidFlightSkirmish)return root.VoidFlightSkirmish.setup();
  const fpsSelected=choice.type==='fps'||villageType(choice.type);
  const maps={fps:'THREE-SECTOR STATION',village:root.VoidVillageArena.layout.name.toUpperCase(),ctf:'CC · CAPTURE THE FLAG'};
  const option=(id,label,selected)=>button(label,'skirmish-type:'+id,!selected);
  const choices=practice
   ? ['village','ctf','fps','zones'].map(id=>option(id,maps[id]||'DERELICT STATION',choice.type===id)).join('')
   : option('fps','FPS',fpsSelected)+option('flight','FLIGHT',choice.type==='flight')+option('zones','THREE-ZONE SKIRMISH',choice.type==='zones');
  const mapPicker=!practice&&fpsSelected?'<h2>MAP</h2><div class="skirmish-choices">'+Object.entries(maps).map(([id,label])=>button(label,'skirmish-map:'+id,choice.type!==id)).join('')+'</div>':'';
  let fps=mapPicker+'<h2>LOCATION</h2><p class="skirmish-location">'+(choice.type==='ctf'?'CINDERWASH CROSSING · TAKE THE EAST FLAG WITH F AND RETURN TO WEST BASE':villageType(choice.type)?'CINDERWASH CROSSING · WEST TEAM / EAST TEAM':choice.type==='zones'?'DERELICT STATION · Friendly hangar / Neutral customs and concourse / Hostile stronghold':'THREE-SECTOR STATION')+'</p><h2>ENEMY DIFFICULTY</h2><div class="skirmish-choices">'+Object.keys(tuning).map(v=>button(v.toUpperCase(),'skirmish-difficulty:'+v,choice.difficulty!==v)).join('')+'</div><h2>LOADOUT</h2><div class="skirmish-choices">'+Object.entries(weapons).map(([id,w])=>button(w.name,'skirmish-weapon:'+id,choice.weapon!==id)).join('')+'</div><p class="fine">'+escapeText(weapons[choice.weapon].note)+'</p>'+(teamSelectable()?'<h2>TEAM</h2>'+button('SOLO','skirmish-solo',hasPartner())+button('WITH THE SALVAGE LOOKOUT','skirmish-partner',!hasPartner()):'')+button(practice?'START PRACTICE':'ENTER SKIRMISH','skirmish-enter');menuShell('skirmish','<section class="settings-panel skirmish-menu"><p class="menu-kicker">THE DARKNET DISTRICT / SINGLE-PLAYER SIMULATION</p><h1 tabindex="-1">'+(practice?'OUTSKIRTS PRACTICE LOBBY':'SKIRMISH')+'</h1><p>Match resources and damage are temporary. Campaign progress is untouched.</p><h2>COMBAT TYPE</h2><div class="skirmish-choices">'+choices+'</div>'+(choice.type!=='flight'?fps:'<p class="fine">Flight Skirmish is not available in this build. Campaign flight remains available.</p>')+exitButton()+'</section>');}
 const looks={friendly:['npc-security'],neutral:['npc-security'],hostile:['npc-enforcer','npc-merc','npc-security'],civilian:['npc-casual-f','npc-casual-m']};
 const actorModels=Object.fromEntries([...new Set(Object.values(looks).flat())].map(look=>['crowd:'+look,{src:'assets/models/crowd/'+look+'.glb'}]));
 function cast(e,node){
  const roster=looks[e.civilian?'civilian':e.zone],look=roster[e.id%roster.length];
  const model=VoidAssets.instance('crowd:'+look,node);
  if(!model)return false;
  const hitbox=BABYLON.MeshBuilder.CreateCapsule('skirmish-hitbox-'+e.id,{radius:.32,height:1.83,tessellation:10},node.getScene());
  hitbox.parent=node;
  hitbox.position.y=.92;
  // Ray picking needs an enabled and visible mesh. Zero visibility keeps it out of the image.
  hitbox.visibility=0;
  hitbox.metadata={skirmishEnemy:e.id};
  for(const mesh of model.getChildMeshes())mesh.isPickable=false;
  e.actor=VoidCrowd.animate(model,look,'idle');
  return true;
 }
 function moveActor(e,x,z){
  const moving=Math.hypot(e.x-x,e.z-z)>.002;
  e.node.position.set(e.x,0,e.z);
  e.node.rotation.y=e.yaw;
  if(!e.actor?.busy)e.actor?.play(moving?'walk':e.aiming?'vr-aim':'idle');
 }
 // Hip, aim and reload poses as on Vesper, with a short kick back on each shot.
 function pose(s){const g=s.gun?.root;if(!g)return;g.setEnabled(s.drawn);const r=!!s.reload,k=s.kick||0;g.position.set(s.aim?0:.21,(r?-.40:s.aim?-.07:-.23)+k*.3,(s.aim?.5:.55)-k);g.rotation.set((r?.65:0)-k*2.2,0,r?.4:0);}
 function end(invalidate=true){if(invalidate)generation++;if(match){for(const flag of match.flags||[])flag.root.dispose(false,true);match.partner?.anim?.dispose();match.partner?.node.dispose();match.gun?.dispose();verify(match.original);match.enemies.forEach(e=>{e.node?.dispose();e.material?.dispose();e.visor?.dispose();});match=null;}keys.clear();hud.hidden=true;document.body.classList.remove('skirmish-active');document.exitPointerLock?.();VoidBabylon.release();}
 function main(){end();VoidMenu.returnTo=null;if(practice){const {spawn,yaw,previous}=practice;practice=null;choice=previous;leaveMenu();void enterWalking('apt-module',{spawn,yaw,silent:true});return;}renderMainMenu();}
 function blocked(x,z){return VoidExplorer.blocked(x,z,room());}
 function visible(a,b){return Z.lineClear(a,b,room().solids);}
 function spawn(s){const B=BABYLON,scene=VoidBabylon.scene;let id=0;
  for(const zone of (village()?root.VoidVillageArena.posts:scenario()?factionPosts:sectors))for(const [x,z] of zone.enemies){const figure=zone.id==='hostile'?'enforcer':'security',e={...Z.enemy({id:id++,figure,role:'guard',yaw:village()?-Math.PI/2:Math.PI},{x,z},Z.tune(bal())),zone:zone.id,civilian:!!zone.civilian,level:0};const node=new B.TransformNode('derelict-raider-'+e.id,scene);
   if(village())e.post.x=2; // Advance from the east spawn to the village street.
   node.position.set(x,0,z);node.rotation.y=e.yaw;e.node=node;s.enemies.push(e);
   if(cast(e,node))continue;
   const mat=new B.PBRMaterial('raider-armor-'+e.id,scene);mat.albedoColor=B.Color3.FromHexString(zone.civilian?'#79766b':zone.id==='hostile'?'#6c4444':zone.id==='friendly'?'#446662':'#4e5552');mat.metallic=.55;mat.roughness=.82;const visor=new B.StandardMaterial('raider-visor-'+e.id,scene);visor.emissiveColor=B.Color3.FromHexString('#b84439');visor.diffuseColor=B.Color3.FromHexString('#151f23');
   function part(name,shape,size,px,py,pz,m){const mesh=shape==='capsule'?B.MeshBuilder.CreateCapsule(name,{radius:size[0],height:size[1],tessellation:10},scene):shape==='sphere'?B.MeshBuilder.CreateSphere(name,{diameter:1,segments:12},scene):B.MeshBuilder.CreateBox(name,{width:size[0],height:size[1],depth:size[2]},scene);mesh.parent=node;mesh.position.set(px,py,pz);mesh.material=m;mesh.metadata={skirmishEnemy:e.id};return mesh;}
   const torso=part('armored-core','capsule',[.37,.95],0,1.24,0,mat);torso.scaling.z=.72;
   part('angled-chest-plate','box',[.65,.64,.13],0,1.38,.27,mat);part('webbing','box',[.69,.1,.08],0,1.31,.35,visor);
   const helmet=part('sealed-helmet','sphere',[],0,1.96,0,mat);helmet.scaling.set(.27,.29,.29);
   part('visor-slit','box',[.48,.115,.075],0,2,.25,visor);part('respirator','box',[.22,.16,.16],0,1.83,.27,mat);
   for(const side of [-1,1]){const shoulder=part('shoulder-pad','sphere',[],side*.42,1.55,0,mat);shoulder.scaling.set(.23,.19,.24);part('arm','capsule',[.13,.76],side*.46,1.04,.02,mat);part('gauntlet','box',[.29,.22,.31],side*.46,.8,.07,visor);part('thigh','capsule',[.155,.72],side*.22,.58,0,mat);part('knee-pad','box',[.30,.21,.34],side*.22,.48,.14,visor);part('boot','box',[.30,.24,.45],side*.22,.13,.10,mat);}
   part('field-pack','box',[.52,.58,.25],0,1.26,-.36,visor);if(!e.civilian){part('rifle-receiver','box',[.13,.17,.62],.42,.99,.4,visor);part('rifle-barrel','box',[.085,.085,.43],.42,.97,.92,mat);}e.material=mat;e.visor=visor;
  }
 }
 async function start(){if(!['fps','zones','village','ctf'].includes(choice.type))return;const token=++generation;if(match)end(false);const original=snapshot(),arena=villageType(choice.type)?root.VoidVillageArena.layout:choice.type==='zones'?root.VoidDerelictStation.layout:layout;menuShell('skirmish-loading','<section class="settings-panel skirmish-menu"><h1>'+escapeText(arena.name.toUpperCase())+'</h1><p>Opening the hangar…</p></section>');mode='skirmish-loading';
  try{const models=hasPartner()?{...actorModels,'crowd:npc-lookout':{src:'assets/models/crowd/npc-lookout.glb'}}:actorModels;await VoidBabylon.prepareRoom({...arena,actorModels:models});if(token!==generation)return;if(hasPartner()){await root.VoidCharacterAssembler.ensureLook('npc-lookout',VoidBabylon.scene);if(token!==generation)return;}const g0=G();match={type:choice.type,player:{x:arena.spawn[0],y:arena.spawn[1],z:arena.spawn[2],yaw:arena.yaw,pitch:0,eye:1.68},health:g0.health,maxHealth:g0.health,ammo:g0.magazine,reserve:g0.reserve*2,drawn:true,aim:false,reload:0,cooldown:0,grace:0,safety:{armedAt:null},esc:{at:null,until:0},zone:'friendly',notice:'',noticeUntil:0,elapsed:0,kills:0,enemies:[],status:'active',difficulty:choice.difficulty,weapon:choice.weapon,original};const gun=VoidBabylon.wardPistol(VoidBabylon.scene,VoidBabylon.scene.activeCamera,'skirmish-ward-pistol');match.gun={root:gun,dispose:()=>gun.dispose()};spawn(match);if(match.type==='ctf')match.flags=createFlags();if(hasPartner())spawnPartner(match);mode='skirmish-fps';view='skirmish';leaveMenu();screen.classList.add('hidden');flightUI(false);hud.hidden=false;document.body.classList.add('skirmish-active');keys.clear();canvas.focus({preventScroll:true});refresh();}
  catch(error){if(token!==generation)return;console.error('[SKIRMISH load]',error);menuShell('skirmish-error','<section class="settings-panel"><h1>STATION UNAVAILABLE</h1><p>'+escapeText(error.message)+'</p>'+button('SKIRMISH SETUP','skirmish-setup',true)+'</section>');verify(original);}
 }
 function createFlags(){
  const B=BABYLON,scene=VoidBabylon.scene,arena=root.VoidVillageArena;
  const bases=[[arena.layout.spawn[0],arena.layout.spawn[2]],arena.posts[0].enemies[0]];
  return bases.map(([x,z],side)=>{
   const rootNode=new B.TransformNode(side?'east-base':'west-base',scene);
   rootNode.position.set(x,0,z);
   const color=B.Color3.FromHexString(side?'#ff446e':'#33ccff');
   const material=new B.StandardMaterial(rootNode.name+'-light',scene);
   material.emissiveColor=color;
   const pole=B.MeshBuilder.CreateCylinder(rootNode.name+'-pole',{height:3,diameter:.12},scene);
   pole.parent=rootNode;pole.position.y=1.5;pole.material=material;pole.isPickable=false;
   const banner=B.MeshBuilder.CreateBox(rootNode.name+'-banner',{width:1.2,height:.7,depth:.05},scene);
   banner.parent=rootNode;banner.position.set(.6,2.55,0);banner.material=material;banner.isPickable=false;
   return {x,z,banner,root:rootNode};
  });
 }
 function flagDistance(s,flag){return Math.hypot(s.player.x-flag.x,s.player.z-flag.z);}
 function flagHint(s){
  const distance=flagDistance(s,s.flags[s.carrying?0:1]);
  if(s.carrying&&s.elapsed<s.flagAnnounceUntil)return 'EAST TEAM FLAG PICKED UP · RETURN TO BLUE WEST BASE';
  if(!s.carrying&&distance<=2.5)return '[F] PICK UP EAST FLAG';
  return (s.carrying?'CARRYING EAST TEAM FLAG · RETURN TO BLUE WEST BASE':'TAKE THE PINK EAST FLAG · F TO PICK UP')+' · '+VoidUnits.fmtDist(distance).toUpperCase();
 }
 function takeFlag(s){
  if(s.status!=='active'||s.carrying||flagDistance(s,s.flags[1])>2.5)return;
  s.carrying=true;s.flagAnnounceUntil=s.elapsed+4;
  s.flags[1].banner.setEnabled(false);VoidAudio.event('flagPickup');refresh();
 }
 function outcome(won){if(!match)return;const s=match,hostiles=s.enemies.filter(e=>e.zone==='hostile');s.status=won?'cleared':'defeated';keys.clear();document.exitPointerLock?.();hud.hidden=true;mode='skirmish-result';screen.classList.remove('hidden');const mins=Math.floor(s.elapsed/60),secs=String(Math.floor(s.elapsed%60)).padStart(2,'0');panel(village()?'CINDERWASH CROSSING':scenario()?'THREE-ZONE SKIRMISH':'FPS SKIRMISH',won?(s.flags?'FLAG CAPTURED · WEST TEAM WINS':village()?'WEST TEAM WINS':scenario()?'STRONGHOLD CLEARED':'THREE-SECTOR STATION CLEARED'):'SKIRMISH DEFEAT','<p>'+s.difficulty.toUpperCase()+' · '+hostiles.filter(e=>e.dead).length+'/'+hostiles.length+' hostiles defeated · '+mins+':'+secs+'</p><p>Campaign progress is unchanged.</p>',button('RESTART SKIRMISH','skirmish-restart')+button('SKIRMISH SETUP','skirmish-setup',true)+exitButton());verify(s.original);}
 function refresh(){if(!match||hud.hidden)return;const s=match,p=s.player,zone=currentZone(p),I=Z.INFO[zone],alive=s.enemies.filter(e=>!e.dead&&e.zone==='hostile'),next=alive.reduce((best,e)=>!best||Math.hypot(e.x-p.x,e.z-p.z)<Math.hypot(best.x-p.x,best.z-p.z)?e:best,null);hud.innerHTML='<div class="skirmish-vitals"><b style="color:'+I.colour+'">'+I.icon+' '+I.word+'</b><span>'+I.help+'</span><span>HEALTH '+Math.ceil(s.health)+'</span><span>WARD PISTOL '+s.ammo+' / '+s.reserve+(s.reload?' · RELOADING':'')+'</span></div><div class="skirmish-objective">'+(s.flags?flagHint(s):s.noticeUntil>s.elapsed?s.notice:alive.length+(village()?' EAST TEAM REMAINING':scenario()?(zone==='friendly'?' HOSTILES · LEAVE THE HANGAR THROUGH CUSTOMS':zone==='neutral'?' HOSTILES · FOLLOW THE CONCOURSE TO THE STRONGHOLD':' HOSTILES IN THE STRONGHOLD'):' HOSTILES REMAIN · TEST ALL THREE ZONES')+(next?' · NEAREST '+VoidUnits.fmtDist(Math.hypot(next.x-p.x,next.z-p.z)).toUpperCase():''))+'</div><div class="skirmish-controls">WASD MOVE · SHIFT RUN · C CROUCH · SPACE JUMP · 1 DRAW · RMB AIM · LMB FIRE · R RELOAD · ESC MENU</div>';}
 function fire(){const s=match;if(!s||s.status!=='active'||!s.drawn||s.reload||s.cooldown)return;if(!s.ammo){VoidAudio.event('pistolDry');return;}const zone=currentZone(s.player),c=Z.tune(bal()),gate=Z.press(s.safety,zone,s.elapsed,c);if(gate!=='fire'){s.notice=gate==='locked'?'WEAPONS LOCKED HERE':'NEUTRAL: PRESS FIRE AGAIN TO SHOOT';s.noticeUntil=s.elapsed+(gate==='warn'?c.safetyWindow:1.4);refresh();return;}if(zone==='neutral')Z.provoke(s.esc,zone,s.elapsed,c);const g=G();s.ammo--;s.cooldown=g.cooldown;s.kick=.05;const B=BABYLON,p=s.player,dir=new B.Vector3(...Z.shotDir(p.yaw,p.pitch,g.spread,s.aim));p.pitch=FM.clamp(p.pitch-g.recoil*Math.PI/180,-1.25,1.25);const hit=VoidBabylon.scene.pickWithRay(new B.Ray(new B.Vector3(p.x,p.y,p.z),dir,65),m=>m.isEnabled()&&Number.isInteger(m.metadata?.skirmishEnemy));if(hit?.hit){const e=s.enemies[hit.pickedMesh.metadata.skirmishEnemy];if(e&&!e.dead&&!e.civilian&&e.zone===zone&&visible(p,e)){if(Z.hurt(e,s.aim?g.aimDamage:g.damage)){e.actor?.setActive(false);e.node.setEnabled(false);s.kills++;if(!s.flags&&s.enemies.every(e=>e.zone!=='hostile'||e.dead))outcome(true);}}}VoidAudio.event('pistol');refresh();}
 function spawnPartner(s){
  const node=new BABYLON.TransformNode('range-teammate',VoidBabylon.scene),model=VoidAssets.instance('crowd:npc-lookout',node);
  if(!model){node.dispose();throw Error('The salvage lookout could not load.');}
  VoidCrowd.dress(model,'npc-lookout','os-salvage-lookout','worn');const anim=VoidCrowd.animate(model,'npc-lookout','idle');
  const pos=VoidExplorer.free(s.player.x-1,s.player.z,room());node.position.set(pos.x,0,pos.z);
  s.partner={node,anim,trail:[],last:{x:s.player.x,z:s.player.z},cooldown:0};
 }
 function stepPartner(s,dt){
  const ally=s.partner;if(!ally)return;
  const p=s.player,a=ally.node.position;
  if(Math.hypot(p.x-ally.last.x,p.z-ally.last.z)>.5){ally.last={x:p.x,z:p.z};ally.trail.push(ally.last);}
  const next=ally.trail[0];let moving=false;
  if(next&&Math.hypot(p.x-a.x,p.z-a.z)>1.4){const dx=next.x-a.x,dz=next.z-a.z,d=Math.hypot(dx,dz),k=Math.min(1,5*dt/(d||1));a.x+=dx*k;a.z+=dz*k;ally.node.rotation.y=Math.atan2(dx,dz);moving=true;if(k===1)ally.trail.shift();}
  ally.cooldown=Math.max(0,ally.cooldown-dt);
  const target=s.enemies.find(e=>!e.dead&&e.zone==='hostile'&&currentZone(p)==='hostile'&&currentZone(a)==='hostile'&&Math.hypot(e.x-a.x,e.z-a.z)<14&&visible(a,e));
  if(target){ally.node.rotation.y=Math.atan2(target.x-a.x,target.z-a.z);if(!ally.cooldown){ally.cooldown=1.5;VoidAudio.groundShot(a,p);
    if(Z.hurt(target,G().damage)){target.actor?.setActive(false);target.node.setEnabled(false);if(!s.flags&&s.enemies.every(e=>e.zone!=='hostile'||e.dead))outcome(true);}
  }}
  ally.anim?.play(moving?'walk':'idle');
 }
 function step(dt){const s=match;if(!s||s.status!=='active')return;dt=Math.min(.04,dt);s.elapsed+=dt;s.kick=Math.max(0,(s.kick||0)-dt*.4);pose(s);s.grace=Math.max(0,s.grace-dt);s.cooldown=Math.max(0,s.cooldown-dt);if(s.reload){s.reload=Math.max(0,s.reload-dt);if(!s.reload){const n=Math.min(G().magazine-s.ammo,s.reserve);s.ammo+=n;s.reserve-=n;}}
  const p=s.player,crouch=keys.has('KeyC')||keys.has('ControlLeft')||VoidInput.virtual.has('crouch');VoidExplorer.step(p,{x:FM.clamp(Number(keys.has('KeyD'))-Number(keys.has('KeyA'))+VoidInput.axes.moveX,-1,1),z:FM.clamp(Number(keys.has('KeyW'))-Number(keys.has('KeyS'))+VoidInput.axes.moveZ,-1,1),crouch,run:keys.has('ShiftLeft')||VoidInput.virtual.has('sprint')},dt,room());
  if(scenario()){
   const deck=Math.abs(p.x)>13&&Math.abs(p.x)<17&&p.z>-71&&p.z<-27?Math.min(4.5,(p.z+71)*.56):0;
   p.fall=(p.elev||0)>deck?(p.fall||0)+18*dt:0;
   p.elev=Math.max(deck,(p.elev||0)-p.fall*dt);p.y=p.eye+p.elev+(p.height||0);
  }
  if(s.carrying&&flagDistance(s,s.flags[0])<=2.5){outcome(true);return;}
  stepPartner(s,dt);if(s.status!=='active')return;
  const zone=currentZone(p),t=T(s.difficulty),c={...Z.tune(bal()),footEnemyDamage:t.damage,footEnemyAccuracy:t.accuracy,footEnemyReaction:t.reaction,footEnemySpeed:t.speed},provoked=Z.hostileNow(s.esc,zone,s.elapsed);
  if(zone!==s.zone){s.zone=zone;Z.rearm(s.safety);s.noticeUntil=0;refresh();}
  for(const e of s.enemies){if(e.dead)continue;const oldX=e.x,oldZ=e.z;if(e.civilian&&zone==='neutral'&&provoked){
    const dx=e.x-p.x,dz=e.z-p.z,d=Math.hypot(dx,dz);
    if(d<c.civilianFleeRadius){
     const x=e.x+(d?dx/d:Math.sin(e.yaw))*dt*2.1,z=e.z+(d?dz/d:Math.cos(e.yaw))*dt*2.1;
     if(!blocked(x,e.z))e.x=x;if(!blocked(e.x,z)&&currentZone({z})===e.zone)e.z=z;
     e.yaw=Math.atan2(dx,dz);e.state='flee';moveActor(e,oldX,oldZ);continue;
    }
   }
   const out=Z.step(e,{...p,crouch},dt,{cfg:c,hostile:!e.civilian&&e.zone===zone&&(Z.rules(zone).onSight||provoked),clear:visible,blocked:(x,z)=>blocked(x,z)||currentZone({z})!==e.zone});e.aiming=e.alert&&e.actor?.has('vr-aim');
   if(out.shot){if(e.aiming)e.actor.playOnce('vr-shoot','vr-aim');VoidAudio.groundShot(e,p);}
   moveActor(e,oldX,oldZ);if(out.hit){VoidAudio.event('pistolHit');s.health=Math.max(0,s.health-out.damage);hud.classList.add('hit');setTimeout(()=>hud.classList.remove('hit'),180);if(s.health<=0){outcome(false);return;}}}if(Math.floor(s.elapsed*4)!==Math.floor((s.elapsed-dt)*4))refresh();
 }
 const oldUpdate=update,oldDraw=draw,oldMenu=openGameMenu;
 update=function(dt){if(mode==='skirmish-fps'){step(dt);return;}if(mode==='skirmish-loading'||mode==='skirmish-result')return;oldUpdate(dt);};
 draw=function(){if(mode==='skirmish-fps'||mode==='skirmish-result'){const s=match;if(s){const image=VoidBabylon.renderRoom(s.player,W,H,s.elapsed);if(image)ctx.drawImage(image,0,0,W,H);if(mode==='skirmish-fps'){ctx.strokeStyle=s.aim?'#ef7470':'#e8ddd0';ctx.lineWidth=2;ctx.beginPath();for(const [x,y] of [[-7,0],[3,0],[0,-7],[0,3]]){ctx.moveTo(W/2+x,H/2+y);ctx.lineTo(W/2+x+(x?4:0),H/2+y+(y?4:0));}ctx.stroke();}}return;}if(mode==='skirmish-loading'){ctx.fillStyle='#07101a';ctx.fillRect(0,0,W,H);return;}oldDraw();};
 openGameMenu=function(){if(mode==='skirmish-fps'){keys.clear();document.exitPointerLock?.();hud.hidden=true;VoidMenu.returnTo=()=>{mode='skirmish-fps';screen.classList.add('hidden');leaveMenu();hud.hidden=false;canvas.focus({preventScroll:true});};menuShell('skirmish-pause','<section class="settings-panel skirmish-menu"><h1>SKIRMISH PAUSED</h1>'+button('RESUME','menu-resume')+button('SETTINGS','menu-settings',true)+button('RESTART','skirmish-restart')+button('SKIRMISH SETUP','skirmish-setup',true)+exitButton()+'</section>');return;}oldMenu();};
 function action(id,held=false){if(!match||mode!=='skirmish-fps')return;if(id==='fire'){if(held)fire();return;}if(id==='aim'){match.aim=held;return;}if(!held)return;if(id==='jump')match.player.jumpRequested=true;else if(id==='reload'&&match.drawn&&!match.reload&&match.reserve>0&&match.ammo<G().magazine){match.reload=G().reload;VoidAudio.event('pistolReload');}else if(id==='draw'){match.drawn=!match.drawn;if(!match.drawn)Z.rearm(match.safety);}}
 root.VoidSkirmish={setup,start,end,action,showType(){choice.type='fps';choice.location='skirmish-three-sector';showSetup();},get active(){return match;},get selection(){return {...choice};},difficulty:tuning,layout,zoneAt,sectors,factionZone,factionPosts};
 document.addEventListener('click',e=>{const a=e.target.closest('button')?.dataset.action;if(!a)return;if(teamSelectable()&&(a==='skirmish-solo'||a==='skirmish-partner')){if(practice)practice.partner=a==='skirmish-partner';else menuPartner=a==='skirmish-partner';showSetup();}else if(a==='skirmish-main')main();else if(a==='skirmish-setup'){end();showSetup();}else if(a==='skirmish-enter'||a==='skirmish-restart')start();else if(a.startsWith('skirmish-type:')||a.startsWith('skirmish-map:')){choice.type=a.split(':')[1];choice.location=villageType(choice.type)?root.VoidVillageArena.layout.id:choice.type==='zones'?'derelict-station':'skirmish-three-sector';showSetup();}else if(a.startsWith('skirmish-difficulty:')){choice.difficulty=a.split(':')[1];showSetup();}else if(a.startsWith('skirmish-weapon:')){const id=a.split(':')[1];if(weapons[id])choice.weapon=id;showSetup();}});
 addEventListener('keydown',e=>{if(mode!=='skirmish-fps'||!VoidInputState.current.movement||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;if(['KeyW','KeyA','KeyS','KeyD','ShiftLeft','KeyC','ControlLeft','Space','KeyR','Digit1'].includes(e.code))e.preventDefault();keys.add(e.code);if(e.repeat)return;if(e.code==='KeyF'&&match?.flags){e.preventDefault();takeFlag(match);}
 if(e.code==='KeyR')action('reload',true);if(e.code==='Digit1'&&match)action('draw',true);if(e.code==='Space'&&match)match.player.jumpRequested=true;});addEventListener('keyup',e=>keys.delete(e.code));
 addEventListener('void-input-clear',()=>{keys.clear();if(match)match.aim=false;});
 canvas.addEventListener('mousedown',e=>{if(mode!=='skirmish-fps'||!VoidInputState.current.movement||!match)return;if(e.button===2)match.aim=true;if(e.button===0)fire();});canvas.addEventListener('mouseup',e=>{if(e.button===2&&match)match.aim=false;});canvas.addEventListener('contextmenu',e=>{if(mode==='skirmish-fps')e.preventDefault();});canvas.addEventListener('mousemove',e=>{if(mode!=='skirmish-fps'||!match||!VoidInputState.current.camera||document.pointerLockElement!==canvas)return;match.player.yaw+=e.movementX*VoidExplorer.config.sensitivity;match.player.pitch=FM.clamp(match.player.pitch+e.movementY*VoidExplorer.config.sensitivity,-1.25,1.25);});
})(globalThis);
