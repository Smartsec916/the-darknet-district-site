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
 // A multiplayer match (match.net, see NET below) runs on the gun values the hub announced for it, so every player and the hub count the same.
 const GG=()=>match?.net?{...G(),...match.net.gun}:G();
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
 const room=()=>village()?(match.net?root.VoidVillageArena.layout:root.VoidVillageArena.soloLayout):scenario()?root.VoidDerelictStation.layout:layout;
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
  let fps=mapPicker+'<h2>LOCATION</h2><p class="skirmish-location">'+(choice.type==='ctf'?'CINDERWASH CROSSING · TAKE THE EAST FLAG WITH F AND RETURN TO WEST BASE':villageType(choice.type)?'CINDERWASH CROSSING · WEST TEAM / EAST TEAM':choice.type==='zones'?'DERELICT STATION · Friendly hangar / Neutral customs and concourse / Hostile stronghold':'THREE-SECTOR STATION')+'</p><h2>ENEMY DIFFICULTY</h2><div class="skirmish-choices">'+Object.keys(tuning).map(v=>button(v.toUpperCase(),'skirmish-difficulty:'+v,choice.difficulty!==v)).join('')+'</div><h2>LOADOUT</h2><div class="skirmish-choices">'+Object.entries(weapons).map(([id,w])=>button(w.name,'skirmish-weapon:'+id,choice.weapon!==id)).join('')+'</div><p class="fine">'+escapeText(weapons[choice.weapon].note)+'</p>'+(teamSelectable()?'<h2>TEAM</h2>'+button('SOLO','skirmish-solo',hasPartner())+button('WITH THE SALVAGE LOOKOUT','skirmish-partner',!hasPartner()):'')+button(practice?'START PRACTICE':'ENTER SKIRMISH','skirmish-enter');menuShell('skirmish','<section class="settings-panel skirmish-menu"><p class="menu-kicker">THE DARKNET DISTRICT / SINGLE-PLAYER SIMULATION</p><h1 tabindex="-1">'+(practice?'OUTSKIRTS PRACTICE LOBBY':'SKIRMISH')+'</h1><p>Match resources and damage are temporary. Campaign progress is untouched.</p>'+(root.VoidSkirmishNet?'<h2>MULTIPLAYER</h2><p class="fine">Team battle, capture the flag and co-op against the East team, with other players, on Cinderwash Crossing.</p>'+button('MULTIPLAYER MATCHES','skirmish-multiplayer'):'')+'<h2>COMBAT TYPE</h2><div class="skirmish-choices">'+choices+'</div>'+(choice.type!=='flight'?fps:'<p class="fine">Flight Skirmish is not available in this build. Campaign flight remains available.</p>')+exitButton()+'</section>');}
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
 function end(invalidate=true){if(invalidate)generation++;if(match){for(const x of match.extras||[])try{x.dispose();}catch{}for(const flag of match.yardFlags||match.flags||[])flag.root.dispose(false,true);match.partner?.anim?.dispose();match.partner?.node.dispose();match.gun?.dispose();verify(match.original);match.enemies.forEach(e=>{e.node?.dispose();e.material?.dispose();e.visor?.dispose();});match=null;}keys.clear();hud.hidden=true;document.body.classList.remove('skirmish-active');document.exitPointerLock?.();VoidBabylon.release();}
 function main(){end();VoidMenu.returnTo=null;if(practice){const {spawn,yaw,previous}=practice;practice=null;choice=previous;leaveMenu();void enterWalking('apt-module',{spawn,yaw,silent:true});return;}renderMainMenu();}
 function blocked(x,z){return VoidExplorer.blocked(x,z,room());}
 function visible(a,b){return Z.lineClear(a,b,room().solids);}
 function spawn(s){const B=BABYLON,scene=VoidBabylon.scene;let id=0;
  for(const zone of (s.net?[{id:'hostile',enemies:s.net.ai.map(b=>[b.x,b.z])}]:village()?root.VoidVillageArena.soloPosts:scenario()?factionPosts:sectors))for(const [x,z] of zone.enemies){const figure=zone.id==='hostile'?'enforcer':'security',e={...Z.enemy({id:id++,figure,role:'guard',yaw:village()?-Math.PI/2:Math.PI},{x,z},Z.tune(bal())),zone:zone.id,civilian:!!zone.civilian,level:0};const node=new B.TransformNode('derelict-raider-'+e.id,scene);
   if(village()&&!s.net&&e.id<2){e.role='patrol';e.route=root.VoidVillageArena.patrols[e.id];}
   if(s.net){const b=s.net.ai[e.id];e.hp=e.max=b.hp;if(b.dead){e.dead=true;e.state='down';}}   // the hub owns the AI's health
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
 async function start(){if(!['fps','zones','village','ctf'].includes(choice.type))return;const token=++generation;if(match)end(false);const original=snapshot(),arena=villageType(choice.type)?root.VoidVillageArena.soloLayout:choice.type==='zones'?root.VoidDerelictStation.layout:layout;menuShell('skirmish-loading','<section class="settings-panel skirmish-menu"><h1>'+escapeText(arena.name.toUpperCase())+'</h1><p>Opening the hangar…</p></section>');mode='skirmish-loading';
  try{const models=hasPartner()?{...actorModels,'crowd:npc-lookout':{src:'assets/models/crowd/npc-lookout.glb'}}:actorModels;await VoidBabylon.prepareRoom({...arena,actorModels:models});if(token!==generation)return;if(hasPartner()){await root.VoidCharacterAssembler.ensureLook('npc-lookout',VoidBabylon.scene);if(token!==generation)return;}const g0=G();match={type:choice.type,player:{x:arena.spawn[0],y:arena.spawn[1],z:arena.spawn[2],yaw:arena.yaw,pitch:0,eye:1.68},health:g0.health,maxHealth:g0.health,ammo:g0.magazine,reserve:g0.reserve*2,drawn:true,aim:false,reload:0,cooldown:0,grace:0,safety:{armedAt:null},esc:{at:null,until:0},zone:'friendly',notice:'',noticeUntil:0,elapsed:0,kills:0,enemies:[],status:'active',difficulty:choice.difficulty,weapon:choice.weapon,original};const gun=VoidBabylon.wardPistol(VoidBabylon.scene,VoidBabylon.scene.activeCamera,'skirmish-ward-pistol');match.gun={root:gun,dispose:()=>gun.dispose()};spawn(match);if(village()){match.yardFlags=createFlags(true);if(match.type==='ctf')match.flags=match.yardFlags;}if(hasPartner())spawnPartner(match);mode='skirmish-fps';view='skirmish';leaveMenu();screen.classList.add('hidden');flightUI(false);hud.hidden=false;document.body.classList.add('skirmish-active');keys.clear();canvas.focus({preventScroll:true});refresh();}
  catch(error){if(token!==generation)return;console.error('[SKIRMISH load]',error);menuShell('skirmish-error','<section class="settings-panel"><h1>STATION UNAVAILABLE</h1><p>'+escapeText(error.message)+'</p>'+button('SKIRMISH SETUP','skirmish-setup',true)+'</section>');verify(original);}
 }
 function createFlags(solo=false){
  const B=BABYLON,scene=VoidBabylon.scene,arena=root.VoidVillageArena;
  if(solo)return [[arena.soloLayout.spawn[0],arena.soloLayout.spawn[2]],arena.soloPosts[0].enemies[0]].map(([x,z],side)=>root.VoidVesperSites.yardFlag(B,scene,null,x,z,side));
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
 function nearbyCrate(s){
  return !s.net&&village()&&root.VoidVillageArena.crates.find(c=>Math.hypot(s.player.x-c.x,s.player.z-c.z)<=1.65);
 }
 function useTownItem(s){
  if(nearbyCrate(s)){
   const added=root.VoidVesperSites.refillReserve(s,G().reserve*2);
   s.notice=added?'PISTOL RESERVE +'+added:'PISTOL RESERVE FULL';s.noticeUntil=s.elapsed+2;refresh();
  }else if(s.flags)takeFlag(s);
 }
 function flagDistance(s,flag){return Math.hypot(s.player.x-flag.x,s.player.z-flag.z);}
 function flagHint(s){
  const distance=flagDistance(s,s.flags[s.carrying?0:1]);
  if(s.carrying&&s.elapsed<s.flagAnnounceUntil)return 'EAST TEAM FLAG PICKED UP · RETURN TO BLUE WEST BASE';
  if(!s.carrying&&distance<=2.5)return '[F] PICK UP EAST FLAG';
  return (s.carrying?'CARRYING EAST TEAM FLAG · RETURN TO BLUE WEST BASE':'TAKE THE PINK EAST FLAG · F TO PICK UP')+' · '+VoidUnits.fmtDist(distance).toUpperCase();
 }
 function takeFlag(s){
  if(s.net){if(s.status==='active'&&!s.down&&!s.frozen)s.net.hooks.flag();return;}
  if(s.status!=='active'||s.carrying||flagDistance(s,s.flags[1])>2.5)return;
  s.carrying=true;s.flagAnnounceUntil=s.elapsed+4;
  s.flags[1].banner.setEnabled(false);VoidAudio.event('flagPickup');refresh();
 }
 function outcome(won){if(!match)return;const s=match,hostiles=s.enemies.filter(e=>e.zone==='hostile');s.status=won?'cleared':'defeated';keys.clear();document.exitPointerLock?.();hud.hidden=true;mode='skirmish-result';screen.classList.remove('hidden');const mins=Math.floor(s.elapsed/60),secs=String(Math.floor(s.elapsed%60)).padStart(2,'0');panel(village()?'CINDERWASH CROSSING':scenario()?'THREE-ZONE SKIRMISH':'FPS SKIRMISH',won?(s.flags?'FLAG CAPTURED · WEST TEAM WINS':village()?'WEST TEAM WINS':scenario()?'STRONGHOLD CLEARED':'THREE-SECTOR STATION CLEARED'):'SKIRMISH DEFEAT','<p>'+s.difficulty.toUpperCase()+' · '+hostiles.filter(e=>e.dead).length+'/'+hostiles.length+' hostiles defeated · '+mins+':'+secs+'</p><p>Campaign progress is unchanged.</p>',button('RESTART SKIRMISH','skirmish-restart')+button('SKIRMISH SETUP','skirmish-setup',true)+exitButton());verify(s.original);}
 function refresh(){if(!match||hud.hidden)return;if(match.net){netHud(match);return;}const s=match,p=s.player,zone=currentZone(p),I=Z.INFO[zone],alive=s.enemies.filter(e=>!e.dead&&e.zone==='hostile'),next=alive.reduce((best,e)=>!best||Math.hypot(e.x-p.x,e.z-p.z)<Math.hypot(best.x-p.x,best.z-p.z)?e:best,null);hud.innerHTML='<div class="skirmish-vitals"><b style="color:'+I.colour+'">'+I.icon+' '+I.word+'</b><span>'+I.help+'</span><span>HEALTH '+Math.ceil(s.health)+'</span><span>WARD PISTOL '+s.ammo+' / '+s.reserve+(s.reload?' · RELOADING':'')+'</span></div><div class="skirmish-objective">'+(s.noticeUntil>s.elapsed?s.notice:nearbyCrate(s)?'[F] RESTOCK PISTOL AMMO':s.flags?flagHint(s):alive.length+(village()?' EAST TEAM REMAINING':scenario()?(zone==='friendly'?' HOSTILES · LEAVE THE HANGAR THROUGH CUSTOMS':zone==='neutral'?' HOSTILES · FOLLOW THE CONCOURSE TO THE STRONGHOLD':' HOSTILES IN THE STRONGHOLD'):' HOSTILES REMAIN · TEST ALL THREE ZONES')+(next?' · NEAREST '+VoidUnits.fmtDist(Math.hypot(next.x-p.x,next.z-p.z)).toUpperCase():''))+'</div><div class="skirmish-controls">WASD MOVE · SHIFT RUN · C CROUCH · SPACE JUMP · 1 DRAW · RMB AIM · LMB FIRE · R RELOAD · ESC MENU</div>';}
 function fire(){const s=match;if(!s||s.status!=='active'||!s.drawn||s.reload||s.cooldown||s.down||s.frozen)return;if(!s.ammo){VoidAudio.event('pistolDry');return;}const zone=currentZone(s.player),c=Z.tune(bal()),gate=Z.press(s.safety,zone,s.elapsed,c);if(gate!=='fire'){s.notice=gate==='locked'?'WEAPONS LOCKED HERE':'NEUTRAL: PRESS FIRE AGAIN TO SHOOT';s.noticeUntil=s.elapsed+(gate==='warn'?c.safetyWindow:1.4);refresh();return;}if(zone==='neutral')Z.provoke(s.esc,zone,s.elapsed,c);const g=GG();s.ammo--;s.cooldown=g.cooldown;s.kick=.05;const B=BABYLON,p=s.player,dir=new B.Vector3(...Z.shotDir(p.yaw,p.pitch,g.spread,s.aim));p.pitch=FM.clamp(p.pitch-g.recoil*Math.PI/180,-1.25,1.25);const hit=VoidBabylon.scene.pickWithRay(new B.Ray(new B.Vector3(p.x,p.y,p.z),dir,65),m=>m.isEnabled()&&(Number.isInteger(m.metadata?.skirmishEnemy)||(!!s.net&&!!m.metadata?.skirmishPlayer&&m.metadata.on)));if(s.net)netShot(s,hit,p);else if(hit?.hit){const e=s.enemies[hit.pickedMesh.metadata.skirmishEnemy];if(e&&!e.dead&&!e.civilian&&e.zone===zone&&visible(p,e)){if(Z.hurt(e,s.aim?g.aimDamage:g.damage)){e.actor?.setActive(false);e.node.setEnabled(false);s.kills++;if(!s.flags&&s.enemies.every(e=>e.zone!=='hostile'||e.dead))outcome(true);}}}VoidAudio.event('pistol');refresh();}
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
 function step(dt){const s=match;if(!s||s.status!=='active')return;dt=Math.min(.04,dt);s.elapsed+=dt;s.kick=Math.max(0,(s.kick||0)-dt*.4);pose(s);s.grace=Math.max(0,s.grace-dt);s.cooldown=Math.max(0,s.cooldown-dt);if(s.reload){s.reload=Math.max(0,s.reload-dt);if(!s.reload){const n=Math.min(GG().magazine-s.ammo,s.reserve);s.ammo+=n;s.reserve-=n;}}
  const p=s.player,crouch=keys.has('KeyC')||VoidInput.virtual.has('crouch');if(!(s.net&&(s.down||s.frozen)))VoidExplorer.step(p,{x:FM.clamp(Number(keys.has('KeyD'))-Number(keys.has('KeyA'))+VoidInput.axes.moveX,-1,1),z:FM.clamp(Number(keys.has('KeyW'))-Number(keys.has('KeyS'))+VoidInput.axes.moveZ,-1,1),crouch,run:keys.has('ShiftLeft')||VoidInput.virtual.has('sprint')},dt,room());
  if(scenario()){
   const deck=Math.abs(p.x)>13&&Math.abs(p.x)<17&&p.z>-71&&p.z<-27?Math.min(4.5,(p.z+71)*.56):0;
   p.fall=(p.elev||0)>deck?(p.fall||0)+18*dt:0;
   p.elev=Math.max(deck,(p.elev||0)-p.fall*dt);p.y=p.eye+p.elev+(p.height||0);
  }
  if(s.net){stepNet(s,dt,p,crouch);return;}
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
 openGameMenu=function(){if(mode==='skirmish-fps'){keys.clear();document.exitPointerLock?.();hud.hidden=true;VoidMenu.returnTo=()=>{mode='skirmish-fps';screen.classList.add('hidden');leaveMenu();hud.hidden=false;canvas.focus({preventScroll:true});};
  if(match?.net){menuShell('skirmish-pause','<section class="settings-panel skirmish-menu"><h1>MATCH MENU</h1><p>The match keeps running while this menu is open.</p>'+button('RESUME','menu-resume')+button('SETTINGS','menu-settings',true)+button('LEAVE MATCH','sk-net-leave',true)+'</section>');return;}menuShell('skirmish-pause','<section class="settings-panel skirmish-menu"><h1>SKIRMISH PAUSED</h1>'+button('RESUME','menu-resume')+button('SETTINGS','menu-settings',true)+button('RESTART','skirmish-restart')+button('SKIRMISH SETUP','skirmish-setup',true)+exitButton()+'</section>');return;}oldMenu();};
 function action(id,held=false){if(!match||mode!=='skirmish-fps')return;if(id==='fire'){if(held)fire();return;}if(id==='aim'){match.aim=held;return;}if(!held)return;if(id==='interact'&&village()&&!match.net)useTownItem(match);else if(id==='jump')match.player.jumpRequested=true;else if(id==='reload'&&match.drawn&&!match.reload&&match.reserve>0&&match.ammo<GG().magazine&&!match.down){match.reload=GG().reload;VoidAudio.event('pistolReload');}else if(id==='draw'){match.drawn=!match.drawn;if(!match.drawn)Z.rearm(match.safety);}}
 /* ================= NET: a multiplayer match (the hub's rules: tools/district-hub/skirmish.cjs; the lobby and the messages: skirmish-net.js) =================
    The same arena, gun, movement and AI code as above; what differs is who decides. Here nothing is decided locally: a shot is REPORTED (hooks.shot), and health,
    going down, respawns, the AI's health, the flags, the score and the result all arrive from the hub through NET below. cfg (from skirmish-net.js):
    {mode:'team'|'ctf'|'coop', gun, bot, ai:[{id,x,z,hp,dead}], base:{x,z,yaw}, hooks:{me(), others() -> [{id,team,enemy,alive,x,z,node}], peer(id), isHost(),
     shot(aim,playerId,botId), bots(list), botHit(botId,playerId), flag(), line(s) -> the HUD's middle line (HTML), badge() -> [label, colour]}} */
 const TEAM_COLOUR={west:'#33ccff',east:'#ff446e'};
 async function startNet(cfg){const token=++generation;if(match)end(false);const original=snapshot(),arena=root.VoidVillageArena.layout;
  menuShell('skirmish-loading','<section class="settings-panel skirmish-menu"><h1>'+escapeText(arena.name.toUpperCase())+'</h1><p>Loading the match…</p></section>');mode='skirmish-loading';
  try{await VoidBabylon.prepareRoom({...arena,actorModels:cfg.mode==='coop'?actorModels:{}});if(token!==generation)return false;
   const g0={...G(),...cfg.gun},b=cfg.base;
   match={type:cfg.mode==='ctf'?'ctf':'village',net:cfg,player:{x:b.x,y:arena.spawn[1],z:b.z,yaw:b.yaw,pitch:0,eye:1.68},health:g0.health,maxHealth:g0.health,ammo:g0.magazine,reserve:g0.reserve*2,drawn:true,aim:false,reload:0,cooldown:0,grace:0,safety:{armedAt:null},esc:{at:null,until:0},zone:'hostile',notice:'',noticeUntil:0,elapsed:0,kills:0,enemies:[],status:'active',difficulty:'normal',weapon:'ward-pistol',original,down:true,frozen:true,extras:[]};
   const gun=VoidBabylon.wardPistol(VoidBabylon.scene,VoidBabylon.scene.activeCamera,'skirmish-ward-pistol');match.gun={root:gun,dispose:()=>gun.dispose()};
   if(cfg.mode==='coop')spawn(match);if(cfg.mode==='ctf')match.flags=createFlags();
   mode='skirmish-fps';view='skirmish';leaveMenu();screen.classList.add('hidden');flightUI(false);hud.hidden=false;document.body.classList.add('skirmish-active');keys.clear();canvas.focus({preventScroll:true});refresh();return true;}
  catch(error){if(token===generation){console.error('[SKIRMISH net load]',error);verify(original);}throw error;}
 }
 // My shot: report it, with the player or AI it was on when the ray and a clear line agree. The hub checks it again and applies the damage.
 function netShot(s,hit,p){const md=hit?.hit?hit.pickedMesh.metadata:null,h=s.net.hooks;
  if(md?.skirmishPlayer){const t=h.peer(md.skirmishPlayer);if(t&&visible(p,t)){h.shot(s.aim,md.skirmishPlayer,null);return;}}
  else if(md&&Number.isInteger(md.skirmishEnemy)){const e=s.enemies[md.skirmishEnemy];if(e&&!e.dead&&visible(p,e)){h.shot(s.aim,null,e.id);return;}}
  h.shot(s.aim,null,null);}
 // The other players in the arena: an invisible capsule to aim at (enemies who are up) and a small light in their team's colour over their head.
 function netActors(s){const B=BABYLON,scene=VoidBabylon.scene;
  for(const o of s.net.hooks.others()){const node=o.node;if(!node)continue;
   if(!node._skBox||node._skBox.isDisposed()){
    const box=B.MeshBuilder.CreateCapsule('skirmish-player-hitbox',{radius:.32,height:1.83,tessellation:10},scene);box.parent=node;box.position.y=.92;box.visibility=0;box.metadata={skirmishPlayer:o.id,on:false};node._skBox=box;
    const mat=new B.StandardMaterial('skirmish-team-'+o.id,scene);mat.emissiveColor=B.Color3.FromHexString(TEAM_COLOUR[o.team]||'#ffffff');mat.disableLighting=true;
    const mark=B.MeshBuilder.CreateSphere('skirmish-team-mark',{diameter:.14,segments:8},scene);mark.parent=node;mark.position.y=2.1;mark.isPickable=false;mark.material=mat;mark.onDisposeObservable.add(()=>mat.dispose());node._skMark=mark;node._skTeam=o.team;
    // until the player's own figure has downloaded, a plain shape in their team's colour stands in: nobody is ever invisible and still a target
    const stand=B.MeshBuilder.CreateCapsule('skirmish-player-standin',{radius:.26,height:1.75,tessellation:10},scene);stand.parent=node;stand.position.y=.875;stand.isPickable=false;stand.material=mat;node._skStand=stand;}
   if(node._skStand&&(node._skChecked||0)<s.elapsed){node._skChecked=s.elapsed+.5;if(node.getChildMeshes(false).some(m=>m!==node._skBox&&m!==node._skMark&&m!==node._skStand&&m.getTotalVertices()>0)){node._skStand.dispose();node._skStand=null;}}
   if(node._skTeam!==o.team){node._skTeam=o.team;node._skMark.material.emissiveColor=B.Color3.FromHexString(TEAM_COLOUR[o.team]||'#ffffff');}
   node._skBox.metadata.on=!!o.alive&&!!o.enemy;}
 }
 // Co-op: the host's game runs the East team's AI (the same Z.step as single-player, aimed at the nearest player who is up) and relays where it stands;
 // everyone else's game draws what was relayed. A hit by the AI is REPORTED (hooks.botHit), never applied here.
 function stepBots(s,dt,p,crouch){const n=s.net,h=n.hooks,host=h.isHost();
  const c={...Z.tune(bal()),footEnemyDamage:n.bot.damage,footEnemyAccuracy:n.bot.accuracy,footEnemyReaction:n.bot.reaction,footEnemySpeed:n.bot.speed,detectRange:n.bot.detectRange};
  const targets=host?[...(s.down||s.frozen?[]:[{id:h.me(),x:p.x,z:p.z,crouch}]),...h.others().filter(o=>o.alive).map(o=>({id:o.id,x:o.x,z:o.z,crouch:false}))]:[];
  for(const e of s.enemies){if(e.dead)continue;const oldX=e.x,oldZ=e.z;
   if(host){let t=null,best=1e9;for(const q of targets){const d=Math.hypot(q.x-e.x,q.z-e.z);if(d<best){best=d;t=q;}}
    const out=Z.step(e,t,dt,{cfg:c,hostile:!s.frozen&&!!t,clear:visible,blocked});e.aiming=e.alert&&!!e.actor?.has('vr-aim');
    if(out.shot){e.fired=true;if(e.aiming)e.actor.playOnce('vr-shoot','vr-aim');VoidAudio.groundShot(e,p);}
    if(out.hit&&t)h.botHit(e.id,t.id);}
   else if(e.tx!==undefined){const k=Math.min(1,dt*10);e.x+=(e.tx-e.x)*k;e.z+=(e.tz-e.z)*k;let d=e.tyaw-e.yaw;d=Math.atan2(Math.sin(d),Math.cos(d));e.yaw+=d*k;}
   moveActor(e,oldX,oldZ);}
  if(host){s.botClock=(s.botClock||0)+dt;if(s.botClock>=.1){s.botClock=0;h.bots(s.enemies.filter(e=>!e.dead).map(e=>{const st=(Math.hypot(e.x-(e.sx??e.x),e.z-(e.sz??e.z))>.01?1:0)|(e.aiming?2:0)|(e.fired?4:0);e.sx=e.x;e.sz=e.z;e.fired=false;return [e.id,+e.x.toFixed(2),+e.z.toFixed(2),+e.yaw.toFixed(2),st];}));}}
 }
 function stepNet(s,dt,p,crouch){netActors(s);if(s.net.mode==='coop')stepBots(s,dt,p,crouch);if(Math.floor(s.elapsed*4)!==Math.floor((s.elapsed-dt)*4))refresh();}
 function netHud(s){const h=s.net.hooks,[label,colour]=h.badge();
  hud.innerHTML='<div class="skirmish-vitals"><b style="color:'+colour+'">'+label+'</b><span>HEALTH '+Math.ceil(s.health)+'</span><span>WARD PISTOL '+s.ammo+' / '+s.reserve+(s.reload?' · RELOADING':'')+'</span></div><div class="skirmish-objective">'+h.line(s)+(s.noticeUntil>s.elapsed?'<br><span class="skirmish-feed">'+escapeText(s.notice)+'</span>':'')+'</div><div class="skirmish-controls">WASD MOVE · SHIFT RUN · C CROUCH · SPACE JUMP · RMB AIM · LMB FIRE · R RELOAD'+(s.flags?' · F FLAG':'')+' · ESC MENU</div>';}
 /* What the hub decided, applied to this game's match. Every function is a no-op outside a multiplayer match. */
 const NET={
  get active(){return !!match?.net;},get match(){return match?.net?match:null;},
  spawn(x,z,yaw,hp){const s=match;if(!s?.net)return;const p=s.player,g=GG();Object.assign(p,{x,z,yaw,pitch:0,height:0,fall:0,elev:0});s.health=s.maxHealth=hp;s.down=false;s.ammo=g.magazine;s.reserve=g.reserve*2;s.reload=0;s.cooldown=0;s.aim=false;s.carrying=false;refresh();},
  freeze(on){if(match?.net&&match.frozen!==!!on){match.frozen=!!on;refresh();}},
  health(hp){const s=match;if(!s?.net)return;if(hp<s.health){VoidAudio.event('pistolHit');hud.classList.add('hit');setTimeout(()=>hud.classList.remove('hit'),180);}s.health=hp;refresh();},
  down(){const s=match;if(!s?.net)return;s.down=true;s.health=0;s.aim=false;s.reload=0;keys.clear();refresh();},
  note(text,seconds=3.5){const s=match;if(!s?.net)return;s.notice=String(text);s.noticeUntil=s.elapsed+seconds;refresh();},
  heard(at){if(match?.net&&at)VoidAudio.groundShot(at,match.player);},
  bots(list){const s=match;if(!s?.net)return;for(const [id,x,z,yaw,st] of list){const e=s.enemies[id];if(!e||e.dead)continue;e.tx=x;e.tz=z;e.tyaw=yaw;e.aiming=!!(st&2)&&!!e.actor?.has('vr-aim');if(st&4){if(e.aiming)e.actor.playOnce('vr-shoot','vr-aim');VoidAudio.groundShot(e,s.player);}}},
  botHp(id,hp,dead){const s=match,e=s?.net?s.enemies[id]:null;if(!e)return;if(hp<e.hp){e.alert=true;e.lost=0;}e.hp=hp;if(dead&&!e.dead){e.dead=true;e.state='down';e.actor?.setActive(false);e.node.setEnabled(false);}refresh();},
  flags(state){const s=match;if(!s?.net||!s.flags)return;s.flags[0].banner.setEnabled(!state.west);s.flags[1].banner.setEnabled(!state.east);refresh();},
  result(title,body,actions){const s=match;if(!s?.net)return;s.status='ended';keys.clear();document.exitPointerLock?.();hud.hidden=true;mode='skirmish-result';screen.classList.remove('hidden');panel(root.VoidVillageArena.layout.name.toUpperCase(),title,body,actions);},
  refresh
 };
 root.VoidSkirmish={startNet,net:NET,showSetup:()=>showSetup(),balance:()=>({gun:G(),enemy:Z.skirmish(bal(),'normal')}),get practice(){return !!practice;},setup,start,end,action,showType(){choice.type='fps';choice.location='skirmish-three-sector';showSetup();},get active(){return match;},get selection(){return {...choice};},difficulty:tuning,layout,zoneAt,sectors,factionZone,factionPosts};
 document.addEventListener('click',e=>{const a=e.target.closest('button')?.dataset.action;if(!a)return;if(teamSelectable()&&(a==='skirmish-solo'||a==='skirmish-partner')){if(practice)practice.partner=a==='skirmish-partner';else menuPartner=a==='skirmish-partner';showSetup();}else if(a==='skirmish-multiplayer'){if(match)end();root.VoidSkirmishNet?.open();}else if(a==='skirmish-main')main();else if(a==='skirmish-setup'){end();showSetup();}else if(a==='skirmish-enter'||a==='skirmish-restart')start();else if(a.startsWith('skirmish-type:')||a.startsWith('skirmish-map:')){choice.type=a.split(':')[1];choice.location=villageType(choice.type)?root.VoidVillageArena.layout.id:choice.type==='zones'?'derelict-station':'skirmish-three-sector';showSetup();}else if(a.startsWith('skirmish-difficulty:')){choice.difficulty=a.split(':')[1];showSetup();}else if(a.startsWith('skirmish-weapon:')){const id=a.split(':')[1];if(weapons[id])choice.weapon=id;showSetup();}});
 addEventListener('keydown',e=>{if(mode!=='skirmish-fps'||!VoidInputState.current.movement||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;if(['KeyW','KeyA','KeyS','KeyD','ShiftLeft','KeyC','Space','KeyR','Digit1'].includes(e.code))e.preventDefault();keys.add(e.code);if(e.repeat)return;if(e.code==='KeyF'&&village()&&!match.net){e.preventDefault();useTownItem(match);}else if(e.code==='KeyF'&&match?.flags){e.preventDefault();takeFlag(match);}
 if(e.code==='KeyR')action('reload',true);if(e.code==='Digit1'&&match)action('draw',true);if(e.code==='Space'&&match)match.player.jumpRequested=true;});addEventListener('keyup',e=>keys.delete(e.code));
 addEventListener('void-input-clear',()=>{keys.clear();if(match)match.aim=false;});
 canvas.addEventListener('mousedown',e=>{if(mode!=='skirmish-fps'||!VoidInputState.current.movement||!match)return;if(e.button===2)match.aim=true;if(e.button===0)fire();});canvas.addEventListener('mouseup',e=>{if(e.button===2&&match)match.aim=false;});canvas.addEventListener('contextmenu',e=>{if(mode==='skirmish-fps')e.preventDefault();});canvas.addEventListener('mousemove',e=>{if(mode!=='skirmish-fps'||!match||!VoidInputState.current.camera||document.pointerLockElement!==canvas)return;match.player.yaw+=e.movementX*VoidExplorer.config.sensitivity;match.player.pitch=FM.clamp(match.player.pitch+e.movementY*VoidExplorer.config.sensitivity,-1.25,1.25);});
})(globalThis);
