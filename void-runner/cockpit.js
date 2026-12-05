/* Assisted first-person flight: 3D camera and movement, billboard ships, swept shots. */
const FM=VoidCockpitMath;
const cockpitArt=texture('cockpit-kestrel.png',true); // Retained reference; modern flight never loads it.
const flight={yaw:0,pitch:0,roll:0,yawRate:0,pitchRate:0,throttle:.8,mouseX:0,mouseY:0,travel:0,rocks:[],nav:{x:0,y:0,z:140},arrows:[]};
const flightBasis=()=>FM.basis(flight.yaw,flight.pitch,flight.roll);
const flightPoint=o=>FM.project(o,flightBasis(),W,H);
const cockpitLaunch=launch;
launch=function(){VoidDevTools?.applyPending();VoidFlightCraft.initialize();cockpitLaunch();if(mode!=='play')return;Object.assign(flight,{yaw:0,pitch:0,roll:0,yawRate:0,pitchRate:0,throttle:.8,mouseX:0,mouseY:0,travel:0,nav:{x:0,y:0,z:140}});VoidPilotFlight.reset(flight);flight.route=trialGear?null:VoidWarp.restore(state.travel,state.location,current.destination,current.id||state.quest,current.enemies>0||['salvage','hazard','escort'].includes(current.kind));
 flight.arrivalHeading=VoidUniverse.locations[state.location]?.type==='arrival'?[flight.yaw,flight.pitch]:null;
 // Modern departure has no bitmap asset dependency.
 if(flight.route){state.travel=flight.route;flight.nav={x:flight.route.vector.x*140,y:flight.route.vector.y*140,z:flight.route.vector.z*140};if(flight.route.encounter.state==='cleared'&&!flight.route.encounter.evaded)spawned=resolved=current.enemies;save();}
 flight.battle=null;resetMissileFlight();VoidCombatEffects.reset();$('route-status').textContent='DEPARTURE GUIDANCE';const weapon=VoidFlightCraft.active()?.config.modules.weapon,ship=VoidFlightCraft.ship();$('weapon').textContent=VoidFlightCraft.stats().piercing?'WRAITH / PIERCING':(VoidProgression.modules[weapon]?.name||VoidShips.factory[ship.id]?.weapon||`PULSE MK ${VoidFlightCraft.upgrades().guns+1}`).toUpperCase();flight.rocks=Array.from({length:34},(_,i)=>({x:(i%2?1:-1)*(28+random()*100),y:(random()-.5)*120,z:25+random()*300,size:1.5+random()*6,phase:random()*6}));announce('Cockpit online · '+VoidInput.label(VoidInput.bindings.fire)+' primary · '+VoidInput.label(VoidInput.bindings.missile)+' missile · '+VoidInput.label(VoidInput.bindings.pause)+' menu');};
const cockpitUI=flightUI;
flightUI=function(active){cockpitUI(active);document.body.classList.toggle('cockpit-flight',active);};
aim=function(e){const rect=canvas.getBoundingClientRect();flight.mouseX=FM.clamp((e.clientX-rect.left-W/2)/(W*.3),-1,1);flight.mouseY=FM.clamp((e.clientY-rect.top-H*.44)/(H*.3),-1,1);};
canvas.onpointerup=canvas.onpointercancel=()=>{pointer=false;firing=false;flight.mouseX=flight.mouseY=0;};
canvas.onpointerleave=()=>{if(!pointer)flight.mouseX=flight.mouseY=0;};
const cockpitClear=clearInput;
clearInput=function(){cockpitClear();flight.mouseX=flight.mouseY=0;if(VoidWarp.canSpool(flight.route))flight.route.aligned=0;};
const cockpitSpawn=spawnEnemy;
function battleBlocksSegment(a,b,pad=0){return !!flight.battle&&VoidFlightBattle.blocked(flight.battle.rocks,a,b,pad);}
function battleLineBlocked(e){return battleBlocksSegment(e,{x:0,y:0,z:0},2);}
function beginBattle(){
 if(flight.battle||globalThis.VoidFlightSkirmish?.active?.selected.arena==='ctf')return;
 flight.battle=VoidFlightBattle.site();flight.battle.scenery=flight.rocks;flight.rocks=flight.battle.rocks;
}
spawnEnemy=function(){cockpitSpawn();beginBattle();const e=enemies[enemies.length-1];
 Object.assign(e,VoidFlightBattle.layout(VoidWarp.interdictionPoint,spawned-1,current.enemies,flightBasis(),VOID_BALANCE.battleSpawnRange,flight.rocks));
 const d=FM.unit({x:-e.x,y:-e.y,z:-e.z});e.velocity={x:d.x*19,y:d.y*19,z:d.z*19};e.passTime=0;
 VoidEnemyPilots.init(e,current.tier>=2?'elite':current.tier>=1?'trained':'rookie',spawned);
};let interdictionRoute=null;function interdictionWave(){const route=flight.route;if(!route||route.phase!=='encounter'||interdictionRoute===route)return;interdictionRoute=route;while(spawned<current.enemies&&enemies.filter(VoidStory.hostile).length<4+Math.floor(current.tier))spawnEnemy();spawnClock=Math.max(1.4,(current.duration-10)/Math.max(1,current.enemies));}
function moveRelative(o,v,dt){o.x-=v.x*dt;o.y-=v.y*dt;o.z-=v.z*dt;}
function spawnAhead(distance,lateral=0,vertical=0){const b=flightBasis();return {x:b.f.x*distance+b.r.x*lateral+b.u.x*vertical,y:b.f.y*distance+b.r.y*lateral+b.u.y*vertical,z:b.f.z*distance+b.r.z*lateral+b.u.z*vertical};}
const campaignEnemyHitConsequences=C.enemyHitConsequences(()=>state,()=>save());
function hitEnemy(e,damage,consequences=campaignEnemyHitConsequences,profile){
 if(globalThis.VoidFlightSkirmish?.active)consequences=null;
 if(!VoidStory.hostile(e))return;
 // Campaign tutorial marking historically precedes the generator damage block.
 consequences?.beforeDamage?.();
 if(!e.generator&&enemies.some(q=>q.generator&&!q.dead))return;
 const {absorbed,hullDamage}=VoidEquipmentProfiles.damageLayers(e.shield||0,damage,profile);e.shield=(e.shield||0)-absorbed;e.armor-=hullDamage;
 VoidCombatEffects.explode(e,'impact');globalThis.VoidFlightFx?.impact(e,absorbed>0);globalThis.VoidFlightSfx&&globalThis.VoidAudio?.event(absorbed>0?'shieldHit':'hit',globalThis.VoidFlightCraft?.ship(),e,flightBasis());
 if(e.armor<=0){e.dead=true;resolved++;burst(e,e.boss?'#ff795f':'#ffbd69',e.boss?'large':'ship');consequences?.destroyed?.(e);}
}
function cockpitEquipment(dt){
 const stats=VoidFlightCraft.stats();shieldDelay=Math.max(0,shieldDelay-dt);driveCooldown=Math.max(0,driveCooldown-dt);driveTime=Math.max(0,driveTime-dt);if(!shieldDelay)shieldHP=VoidEquipmentProfiles.recharge(shieldHP,stats.shield,dt*stats.shieldRegen*(1+(globalThis.VoidConsumableGame?.modifier('shieldRecovery')||0)),VoidBalance.profiles[stats.shieldProfile]?.rechargeCurve);if(VoidInput.down('boost'))activateDrive();
 updateEquipmentHud();
}
function cockpitMission(dt,velocity){
 const stats=VoidFlightCraft.stats();
 droneClock-=dt;if(stats.drone&&droneClock<=0&&enemies.some(VoidStory.hostile)){const e=enemies.find(e=>e.generator&&VoidStory.hostile(e))||enemies.find(VoidStory.hostile);hitEnemy(e,stats.droneDamage);droneClock=stats.droneCooldown;}
 if(current.kind==='salvage'||current.kind==='hazard'){
  objectiveClock-=dt;if(objectiveClock<=0&&(current.kind==='hazard'?elapsed<current.duration:objectiveCount<3)){missionObjects.push({...spawnAhead(100,(random()-.5)*22,(random()-.5)*12),kind:current.kind,size:2,phase:random()*6});objectiveClock=current.kind==='salvage'?4:2.5;}
 }
 for(const o of missionObjects){moveRelative(o,velocity,dt);const distance=FM.length(o);if(distance<(o.kind==='salvage'?7:4)){if(o.kind==='salvage'){objectiveCount++;announce(`Signal recovered / ${Math.min(3,objectiveCount)} of 3`);}else hurt(VOID_BALANCE.collisionDamage*1.5);o.dead=true;}if(distance>230)o.dead=true;}
 missionObjects=missionObjects.filter(o=>!o.dead);
 if(current.kind==='escort'){escortClock-=dt;if(escortClock<=0&&enemies.some(VoidStory.hostile)){const e=enemies.find(VoidStory.hostile);hostile.push({...e,vx:0,vy:0,vz:0,life:5,escort:true,damage:VOID_BALANCE.enemyLaserDamage});const h=hostile[hostile.length-1],escort=typeof escortShip!=='undefined'&&escortShip?escortShip:{x:0,y:5,z:25},d=FM.unit({x:escort.x-e.x,y:escort.y-e.y,z:escort.z-e.z});Object.assign(h,{vx:d.x*VOID_BALANCE.enemyProjectileSpeed*(40/55),vy:d.y*VOID_BALANCE.enemyProjectileSpeed*(40/55),vz:d.z*VOID_BALANCE.enemyProjectileSpeed*(40/55),dead:false});escortClock=3.5/(VOID_BALANCE.enemyFireRate*3);}}
}
// Stations: the shared docking movement (docking-flight.js) flies the approach and says when the ship is docked. Planets, and a build without it, keep the timer below.
function dockingApproach(dt){const docked=globalThis.VoidDockingFlight?.arrivalStep(dt);if(docked===null||docked===undefined){alignDockingFlight(dt);return approachTime+dt>=VoidWarp.config.approachSeconds;}return docked;}
function alignDockingFlight(dt){
 // The ship itself turns toward the hangar normal. Camera and cockpit follow
 // the flight basis, so this works for every hull without a visual camera swap.
 const blend=Math.min(1,dt*2.2),yaw=Math.atan2(Math.sin(flight.yaw),Math.cos(flight.yaw));
 flight.yaw-=yaw*blend;flight.pitch-=flight.pitch*blend;flight.roll-=flight.roll*blend;
 flight.yawRate=flight.pitchRate=0;
}
const cockpitIdleUpdate=update;
update=function(dt){
 if(mode!=='play'){if(mode!=='pause')VoidCombatEffects.step(dt);VoidAudio.update((globalThis.VoidFlightCraft?.ship()||VoidShips.get(state)),0,0,'idle',false);cockpitIdleUpdate(dt);return;}
 VoidCombatEffects.step(dt);time+=dt;damageTime=Math.max(0,damageTime-dt);cockpitEquipment(dt);
 const stats=VoidFlightCraft.stats(),x=Number(VoidInput.down('yawRight'))-Number(VoidInput.down('yawLeft')),y=Number(VoidInput.down('pitchDown'))-Number(VoidInput.down('pitchUp'));
 if(!flight.route||['align','encounter'].includes(flight.route.phase))VoidPilotFlight.step(flight,{x:x||VoidInput.axes.flightX||flight.mouseX,y:y||VoidInput.axes.flightY||flight.mouseY,roll:FM.clamp(Number(VoidInput.down('rollRight'))-Number(VoidInput.down('rollLeft'))+VoidInput.axes.roll,-1,1),throttle:FM.clamp(Number(VoidInput.down('throttleUp'))-Number(VoidInput.down('throttleDown'))+VoidInput.axes.throttle,-1,1)},dt,stats.flight,driveTime>0,VoidFlightCraft.upgrades().engines);
 const b=flightBasis(),velocity=flight.velocity,speed=FM.length(velocity);flight.travel+=speed*dt;
 const route=flight.route,combat=!route||route.phase==='encounter';
 if(flight.battle&&(!combat||(!globalThis.VoidFlightSkirmish?.active&&resolved>=current.enemies&&!enemies.some(VoidStory.hostile)))){
  flight.rocks=flight.battle.scenery;flight.battle=null;
 }
 if(combat&&!flight.battle&&current.enemies>resolved)beginBattle();
 if(combat)elapsed+=dt*FM.clamp(flight.throttle/.8,.5,1.5);
 if(flight.arrivalHeading&&(route?.phase!=='align'||Math.hypot(flight.yaw-flight.arrivalHeading[0],flight.pitch-flight.arrivalHeading[1])>.025))flight.arrivalHeading=null;
 if(route&&!combat)advanceWarp(route,dt,b.f,stats.ship);
 if(!combat){VoidAudio.update(stats.ship,flight.throttle,Math.abs(flight.yawRate),route.phase,true);updateWarpHud();if(route.phase==='arrived'&&VoidUniverse.locations[route.destination]?.type==='arrival'){
  const completed=C.complete(state);
  if(completed?.connection){
   const target=completed.finalDestination||VoidFlightNav.target(state);
   const next=(target&&VoidFlightNav.markerFor(state,target,VoidUniverse,VoidMissions.active(state,C)))||VoidNav.shown()[0]||VoidUniverse.destinations(state)[0];
   if(next)setFlightDestination(next);
   flight.arrivalHeading=[flight.yaw,flight.pitch];
   save();hud();announce('Entered '+VoidUniverse.systems[VoidUniverse.system(state.location)].name+'. Align and hold warp.');
  }
  return;
 }if(route.phase==='arrived'){elapsed=current.duration;const docked=dockingApproach(dt);approachTime+=dt;if(docked)arrive();}return;}
 cockpitMission(dt,velocity);if(mode!=='play')return;
 shot-=dt;if((VoidInput.down('fire')||firing||touchFiring)&&shot<=0&&VoidProgression.consume(weaponBank,state,VoidFlightCraft.systems())){shot=stats.cooldown;for(const offset of [-.65,.65])bullets.push({x:b.r.x*offset,y:b.r.y*offset,z:b.r.z*offset,vx:b.f.x*VOID_BALANCE.laserProjectileSpeed,vy:b.f.y*VOID_BALANCE.laserProjectileSpeed,vz:b.f.z*VOID_BALANCE.laserProjectileSpeed,damage:stats.damage,life:VOID_BALANCE.laserRange/VOID_BALANCE.laserProjectileSpeed});VoidAudio.event('laser',stats.ship);globalThis.VoidFlightFx?.muzzle(b);}
 if(route?.phase==='encounter')interdictionWave();spawnClock-=dt;if(spawned<current.enemies&&spawnClock<=0&&enemies.filter(VoidStory.hostile).length<4+Math.floor(current.tier)){spawnEnemy();spawnClock=Math.max(1.4,(current.duration-10)/Math.max(1,current.enemies));}
 for(const e of enemies){
  if(!VoidStory.hostile(e)){moveRelative(e,velocity,dt);continue;}e.age+=dt;const distance=FM.length(e);
  const pilot=VoidEnemyPilots.step(e,dt,{detected:!globalThis.VoidFlightSensors||distance<VoidSensors.detectableAt(VoidFlightSensors.state.signature),velocity,forward:b.f,right:b.r,shieldsDown:stats.shield>0&&shieldHP===0,lockThreat:missileLock.target===e&&missileLock.progress>.3,missileThreat:missiles.some(m=>m.target===e&&!m.dead),underFire:bullets.some(q=>Math.hypot(q.x-e.x,q.y-e.y,q.z-e.z)<24)}),skill=VoidEnemyPilots.tiers[pilot.tier];
  if(flight.battle)VoidFlightBattle.avoid(flight.battle.rocks,e);else if(globalThis.VoidFlightSkirmish?.active?.ctf)VoidFlightCTF.steer(VoidFlightSkirmish.active,e);if(battleLineBlocked(e)){pilot.canFire=false;pilot.lock=0;}
  for(const axis of ['x','y','z'])e[axis]+=e.velocity[axis]*dt;moveRelative(e,velocity,dt);e.fire-=dt;
  if(e.fire<=0&&pilot.canFire){VoidAudio.event('enemyFire',stats.ship,e,b);e.fire=skill.fireInterval*(e.boss?.72:e.heavy?.85:1)/(3*VOID_BALANCE.enemyFireRate);const spread=(1-VOID_BALANCE.enemyAccuracy*skill.accuracy)*distance*.3,lead=VoidEnemyPilots.interceptTime({x:-e.x,y:-e.y,z:-e.z},velocity,VOID_BALANCE.enemyProjectileSpeed)*skill.lead;const d=FM.unit({x:-e.x+velocity.x*lead+(random()-.5)*spread,y:-e.y+velocity.y*lead+(random()-.5)*spread,z:-e.z+velocity.z*lead});for(const offset of e.boss?[-.07,0,.07]:[0])hostile.push({x:e.x,y:e.y,z:e.z,vx:(d.x+offset)*VOID_BALANCE.enemyProjectileSpeed,vy:d.y*VOID_BALANCE.enemyProjectileSpeed,vz:d.z*VOID_BALANCE.enemyProjectileSpeed,damage:VOID_BALANCE.enemyLaserDamage*skill.damage*(e.heavy?1.35:1),life:5});}
  if(pilot.lock>=1){launchEnemyMissile(e);pilot.lock=0;pilot.missileCooldown=9;}
  if(distance<3+e.size&&!e.colliding){hurt(VOID_BALANCE.collisionDamage*(e.heavy?25/12:1));e.colliding=true;}if(distance>12)e.colliding=false;
 }
 stepMissileCombat(dt,velocity);
 for(const shot of bullets){const from={x:shot.x,y:shot.y,z:shot.z};shot.life=(shot.life??2)-dt;shot.distance=(shot.distance||0)+VOID_BALANCE.laserProjectileSpeed*dt;if(shot.target&&!shot.target.dead){const d=FM.unit({x:shot.target.x-shot.x,y:shot.target.y-shot.y,z:shot.target.z-shot.z});shot.vx=d.x*VOID_BALANCE.laserProjectileSpeed;shot.vy=d.y*VOID_BALANCE.laserProjectileSpeed;shot.vz=d.z*VOID_BALANCE.laserProjectileSpeed;}shot.x+=(shot.vx||0)*dt;shot.y+=(shot.vy||0)*dt;shot.z+=(shot.vz??VOID_BALANCE.laserProjectileSpeed)*dt;moveRelative(shot,velocity,dt);
  if(battleBlocksSegment(from,shot))shot.dead=true;
  for(const e of enemies)if(!shot.dead&&VoidStory.hostile(e)&&!shot.hits?.has(e)&&FM.segmentHit(from,shot,e,e.size*2.1)){(shot.hits??=new Set()).add(e);shot.dead=!stats.piercing;const profile=VoidBalance.profiles[stats.piercing?'wraith':'pulse'];const scale=profile?.damageCurve?VoidEquipmentProfiles.sample(profile.damageCurve,shot.distance/VOID_BALANCE.laserRange):1;hitEnemy(e,shot.damage*scale,undefined,profile);}
 }
 for(const h of hostile){const from={x:h.x,y:h.y,z:h.z};h.x+=(h.vx||0)*dt;h.y+=(h.vy||0)*dt;h.z+=(h.vz??-VOID_BALANCE.enemyProjectileSpeed)*dt;moveRelative(h,velocity,dt);h.life=(h.life??5)-dt;if(battleBlocksSegment(from,h)){h.dead=true;continue;}if(h.escort){if(FM.segmentHit(from,h,typeof escortShip!=='undefined'&&escortShip?escortShip:{x:0,y:5,z:25},4)){h.x=0;h.y=2.4;escortImpact(h);h.dead=true;}}else if(FM.segmentHit(from,h,{x:0,y:0,z:0},1.8)){hurt(h.damage);h.dead=true;}}
 enemies=enemies.filter(e=>!e.dead);bullets=bullets.filter(o=>!o.dead&&o.life>0);hostile=hostile.filter(o=>!o.dead&&o.life>0);
 for(const s of sparks){s.life-=dt;s.x+=s.vx*dt;s.y+=s.vy*dt;s.z+=s.vz*dt;moveRelative(s,velocity,dt);}sparks=sparks.filter(s=>s.life>0);
 for(const rock of flight.rocks){moveRelative(rock,velocity,dt);if(!flight.battle&&!globalThis.VoidFlightSkirmish?.active&&(FM.length(rock)>380||FM.length(rock)<9)){Object.assign(rock,spawnAhead(260,(random()-.5)*210,(random()-.5)*140));}}
 if(flight.battle){
  const site=flight.battle;
  for(const axis of ['x','y','z'])site.position[axis]+=velocity[axis]*dt;
  for(const rock of site.rocks){const hit=VoidFlightBattle.impact(rock);if(!hit)continue;
   for(const axis of ['x','y','z']){const shift=hit[axis]*hit.depth;site.position[axis]-=shift;
    for(const o of [...site.rocks,...enemies,...bullets,...hostile,...missiles,...enemyMissiles,...sparks])o[axis]+=shift;}
   flight.velocity={x:velocity.x*.35,y:velocity.y*.35,z:velocity.z*.35};hurt(Math.min(12,hit.depth*1.5),'asteroidImpact');announce('ASTEROID IMPACT · Correct course.');
  }
  const edge=VoidFlightBattle.edge(site,dt);site.forfeit=edge.forfeit;
  if(edge.warning&&noticeTime<2)announce('LEAVING COMBAT AREA · RETURN TO ENGAGEMENT ZONE');
 }
 VoidAudio.update(stats.ship,flight.throttle,Math.abs(flight.yawRate),'encounter',true);
 const progress=route?route.progress:Math.min(1,elapsed/current.duration);if(!route){$('progress').style.width=progress*100+'%';$('route-status').textContent=`${Math.floor(progress*100)}% / ${routeClear()?'ROUTE CLEAR':'HOSTILE ACTIVITY'}`;
 $('flight-objective').textContent=current.kind==='salvage'&&objectiveCount<3?`RECOVER SIGNALS ${objectiveCount} / 3 · Steer through cyan beacons`:current.kind==='escort'?`SHUTTLE ${escortHP}% · Destroy attackers to protect it`:routeClear()?'Route clear · Docking guidance engaged':'Clear hostiles · Red arrows point toward off-screen ships';}
 if(route&&mode==='play'){
  advanceWarp(route,dt,b.f,stats.ship);
  updateWarpHud();
 }else if(!route&&mode==='play'&&elapsed>=current.duration&&routeClear()) {alignDockingFlight(dt);approachTime+=dt;if(approachTime>=VoidWarp.config.approachSeconds)arrive();}
};
function warpSpoolSeconds(){return VoidFlightCraft.stats().spool||VoidWarp.config.hold;}
function canEscapeInterdiction(){
 return !['salvage','escort','hazard'].includes(current.kind);
}
function advanceWarp(route,dt,forward,ship){
 const before=route.phase,visible=warpMarkerOpacity()>0;
 const trainingReady=current.kind!=='training'||['throttle','steer','roll'].every(id=>state.progression.flags[id]);
 const clear=routeClear()&&(current.kind!=='hazard'||elapsed>=current.duration);
 const changed=VoidWarp.step(route,dt,visible&&trainingReady?forward:{x:0,y:0,z:0},clear,{
  held:VoidInput.down('warp'),escape:canEscapeInterdiction(),seconds:warpSpoolSeconds()
 });
 if(!changed)return;
 if(before==='encounter'&&route.phase==='warp'){
  selectedTarget=null;missileLock=VoidTargeting.fresh();
  enemies.length=hostile.length=enemyMissiles.length=0;
  bullets.length=missiles.length=0;
  announce('JUMP ENGAGED · Interdiction evaded.');
 }
 state.travel=route;save();
 VoidAudio.event(route.phase==='warp'?'warp':route.phase==='encounter'||route.phase==='arrived'?'exit':'charge',ship);
 if(route.phase==='encounter'){
  VoidStory.emit(state,'enterCombat',current.id||state.quest);elapsed=0;interdictionWave();
  announce(canEscapeInterdiction()?'INTERDICTION · Fight or spool warp to escape.':'INTERDICTION · Complete the objective to resume warp.');
 }
 if(route.phase==='align'&&before==='encounter')announce('Route clear. Align and hold '+VoidInput.label(VoidInput.bindings.warp)+' to spool warp.');
}
// A surrounding sphere of stars stays fixed in space as the cockpit turns.
const domeStars=Array.from({length:850},()=>{const y=random()*2-1,a=random()*Math.PI*2,r=Math.sqrt(1-y*y);return {x:Math.cos(a)*r*1000,y:y*1000,z:Math.sin(a)*r*1000,bright:random()};});
let skyRenderer, skyRendererAttempted=false;
function makeSkyRenderer(){
 const surface=document.createElement('canvas'),gl=surface.getContext('webgl',{alpha:false,preserveDrawingBuffer:true});if(!gl)return null;
 const vs='attribute vec2 p;varying vec2 uv;void main(){uv=p;gl_Position=vec4(p,0.,1.);}';
 const fs='precision mediump float;varying vec2 uv;uniform vec3 right,up,forward;uniform float aspect;uniform sampler2D sky;void main(){vec3 d=normalize(forward+right*uv.x*aspect*.67-up*uv.y*.67);vec3 w=pow(abs(d),vec3(4.));w/=w.x+w.y+w.z;vec3 c=texture2D(sky,d.yz*.48+.5).rgb*w.x+texture2D(sky,d.xz*.48+.5).rgb*w.y+texture2D(sky,d.xy*.48+.5).rgb*w.z;gl_FragColor=vec4(c*.55,1.);}';
 function shader(type,source){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;}
 const program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vs));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fs));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))return null;gl.useProgram(program);
 const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),gl.STATIC_DRAW);const attribute=gl.getAttribLocation(program,'p');gl.enableVertexAttribArray(attribute);gl.vertexAttribPointer(attribute,2,gl.FLOAT,false,0,0);
 const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);const textures=new WeakMap();
 const uniforms=Object.fromEntries(['right','up','forward','aspect'].map(name=>[name,gl.getUniformLocation(program,name)]));
 return function(image,b){if(!image.complete||!image.naturalWidth)return false;const width=Math.round(W*.7),height=Math.round(H*.7);if(surface.width!==width||surface.height!==height){surface.width=width;surface.height=height;}gl.viewport(0,0,width,height);if(!textures.has(image)){const texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);textures.set(image,texture);}else gl.bindTexture(gl.TEXTURE_2D,textures.get(image));for(const [name,v]of [['right',b.r],['up',b.u],['forward',b.f]])gl.uniform3f(uniforms[name],v.x,v.y,v.z);gl.uniform1f(uniforms.aspect,W/H);gl.drawArrays(gl.TRIANGLES,0,6);ctx.drawImage(surface,0,0,W,H);return true;};
}
// The fallback allocates its own WebGL context only when legacy flight is drawn.
function hashNoise(x,y,z){const n=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453;return n-Math.floor(n);}
function noise(x,y,z){const ix=Math.floor(x),iy=Math.floor(y),iz=Math.floor(z),smooth=v=>v*v*(3-2*v),a=smooth(x-ix),b=smooth(y-iy),c=smooth(z-iz);let sum=0;for(let i=0;i<2;i++)for(let j=0;j<2;j++)for(let k=0;k<2;k++)sum+=hashNoise(ix+i,iy+j,iz+k)*(i?a:1-a)*(j?b:1-b)*(k?c:1-c);return sum;}
function fractal(x,y,z){let n=0,a=.55;for(let i=0;i<5;i++){n+=noise(x,y,z)*a;x*=2.03;y*=2.03;z*=2.03;a*=.5;}return n;}
const planetMaps={};
function planetMap(id){if(planetMaps[id])return planetMaps[id];const size=320,c=document.createElement('canvas');c.width=c.height=size;const g=c.getContext('2d'),data=g.createImageData(size,size);for(let y=0;y<size;y++)for(let x=0;x<size;x++){const nx=(x-size/2)/(size*.48),ny=(y-size/2)/(size*.48),rr=nx*nx+ny*ny;if(rr>1)continue;const nz=Math.sqrt(1-rr),n=fractal(nx*5+12,ny*5+6,nz*5),cloud=fractal(nx*10+30,ny*10,nz*10),light=.09+Math.max(0,-nx*.5-ny*.4+nz*.6)*.95;let rgb;if(id==='meridian'){const bands=Math.sin(ny*48+n*8)*.5+.5;rgb=[160+bands*65,115+bands*60,85+bands*48];}else if(id==='kepler'){rgb=n>.52?[45+n*55,75+n*60,45+n*40]:[12,55+n*35,95+n*85];const clouds=FM.clamp((cloud-.51)*7,0,.85);rgb=rgb.map(v=>v*(1-clouds)+235*clouds);}else if(id==='rusthaven'){const cracks=Math.abs(n-.48)<.017;rgb=cracks?[43,75,97]:[135+cloud*95,163+cloud*75,180+cloud*65];}else{const lava=Math.abs(n-.5)<.019;rgb=lava?[245,60+n*60,8]:[35+cloud*55,27+cloud*35,28+cloud*30];}const i=(y*size+x)*4;for(let k=0;k<3;k++)data.data[i+k]=rgb[k]*light;data.data[i+3]=Math.min(255,(1-rr)*12000);}g.putImageData(data,0,0);return planetMaps[id]=c;}
function cockpitPlanet(){const id=current.destination,side=id==='kepler'||id==='foundry'?-1:1,point=flightPoint({x:side*330,y:-125,z:800}),radius=point.s*165;if(point.z<1)return;ctx.save();ctx.translate(point.x,point.y);const glow=ctx.createRadialGradient(0,0,radius*.94,0,0,radius*1.09);glow.addColorStop(0,'#80c9ff00');glow.addColorStop(.55,id==='foundry'?'#ff653455':'#73beff55');glow.addColorStop(1,'#73beff00');ctx.fillStyle=glow;ctx.fillRect(-radius*1.1,-radius*1.1,radius*2.2,radius*2.2);if(id==='meridian'){ctx.save();ctx.rotate(-.35);for(let i=0;i<22;i++){ctx.strokeStyle=`rgba(179,157,133,${.15+(i%3)*.12})`;ctx.lineWidth=radius*.014;ctx.beginPath();ctx.ellipse(0,0,radius*(1.25+i*.025),radius*(.32+i*.008),0,0,Math.PI*2);ctx.stroke();}ctx.restore();}ctx.drawImage(planetMap(id),-radius,-radius,radius*2,radius*2);ctx.restore();}
const rockMesh=[];
for(let row=0;row<7;row++)for(let col=0;col<12;col++){const make=(a,b)=>{const phi=a*Math.PI/7,theta=(b%12)*Math.PI/6,r=.75+hashNoise(a,b%12,4)*.28;return {x:Math.sin(phi)*Math.cos(theta)*r,y:Math.cos(phi)*r,z:Math.sin(phi)*Math.sin(theta)*r};};const a=make(row,col),b=make(row+1,col),c=make(row+1,col+1),d=make(row,col+1);rockMesh.push([a,b,c],[a,c,d]);}
function drawRock(rock){const p=flightPoint(rock);if(p.z<2||p.s*rock.size<1||p.x< -200||p.x>W+200||p.y< -200||p.y>H+200)return;const a=rock.phase+time*.07,ca=Math.cos(a),sa=Math.sin(a),r=p.s*rock.size;const faces=rockMesh.map(face=>{const vertices=face.map(v=>({x:v.x*ca+v.z*sa,y:v.y,z:v.z*ca-v.x*sa}));return {vertices,depth:vertices.reduce((s,v)=>s+v.z,0)};}).sort((a,b)=>a.depth-b.depth);ctx.save();ctx.translate(p.x,p.y);for(const face of faces){const [a,b,c]=face.vertices,n=FM.unit({x:(b.y-a.y)*(c.z-a.z)-(b.z-a.z)*(c.y-a.y),y:(b.z-a.z)*(c.x-a.x)-(b.x-a.x)*(c.z-a.z),z:(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x)}),orientation=FM.dot(n,a)<0?-1:1,shade=50+Math.max(0,FM.dot(n,{x:-.5,y:-.6,z:.6})*orientation)*115;ctx.fillStyle=`rgb(${shade|0},${shade*.93|0},${shade*.86|0})`;ctx.beginPath();face.vertices.forEach((v,i)=>i?ctx.lineTo(v.x*r,v.y*r):ctx.moveTo(v.x*r,v.y*r));ctx.closePath();ctx.fill();}for(let i=0;i<26;i++){const u=hashNoise(i,3,7)*2-1,theta=hashNoise(i,8,2)*Math.PI*2,t=Math.sqrt(1-u*u),vx=t*Math.cos(theta),vz=t*Math.sin(theta),cx=vx*ca+vz*sa,cz=vz*ca-vx*sa;if(cz<.2)continue;const cr=r*(.025+hashNoise(i,5,1)*.055);ctx.fillStyle='#171b21aa';ctx.beginPath();ctx.ellipse(cx*r*.72,u*r*.72,cr,cr*(.35+cz*.5),a,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#b2a08b55';ctx.lineWidth=Math.max(.5,r*.008);ctx.beginPath();ctx.ellipse(cx*r*.72,u*r*.72,cr,cr*(.35+cz*.5),a,0,Math.PI);ctx.stroke();}ctx.restore();}
function cockpitEnemy(e){const p=flightPoint(e);if(p.z<1)return;const size=Math.min(H*.55,p.s*e.size*4.2),frame=fleetFrames[e.className]||fleetFrames.raider;if(p.x< -size||p.x>W+size||p.y< -size||p.y>H+size)return;ctx.save();ctx.translate(p.x,p.y);const facing=enemyView(e,flightBasis());ctx.rotate(facing.image?.naturalWidth?facing.bank:facing.heading+facing.bank);ctx.scale(Math.max(.8,Math.cos(facing.bank)),1);if(e.portrait?.naturalWidth)ctx.drawImage(e.portrait,-size/2,-size/2,size,size);else if(facing.image?.complete&&facing.image.naturalWidth)ctx.drawImage(facing.image,-size/2,-size/2,size,size);else if(fleetTexture.complete&&fleetTexture.naturalWidth)ctx.drawImage(fleetTexture,...frame,-size/2,-size/2,size,size*frame[3]/frame[2]);else{ctx.fillStyle='#db7994';ctx.beginPath();ctx.moveTo(0,size*.5);ctx.lineTo(-size*.4,-size*.4);ctx.lineTo(size*.4,-size*.4);ctx.fill();}ctx.restore();ctx.strokeStyle=VoidStory.contactColors[VoidStory.relationship(e)];const r=Math.max(12,size*.55);if(e!==missileLock.target){ctx.globalAlpha=.55;ctx.strokeRect(p.x-r,p.y-r,r*2,r*2);ctx.globalAlpha=1;}ctx.fillStyle=ctx.strokeStyle;ctx.fillRect(p.x-r,p.y-r-6,r*2*Math.max(0,e.armor/e.maxArmor),2);if(e.maxShield){ctx.fillStyle='#58cfff';ctx.fillRect(p.x-r,p.y-r-10,r*2*Math.max(0,e.shield/e.maxShield),2);}if(e.generator||e.boss){ctx.font='12px Consolas';ctx.fillText(e.generator?'SHIELD RELAY':'CAPITAL SHIP',p.x-r,p.y-r-14);}}
function cockpitArrow(o,label,color){const a=FM.arrow(o,flightBasis(),W,H);flight.arrows.push({...a,label});ctx.save();ctx.translate(a.x,a.y);ctx.rotate(a.angle);ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(10,0);ctx.lineTo(-7,-6);ctx.lineTo(-3,0);ctx.lineTo(-7,6);ctx.fill();ctx.restore();ctx.fillStyle=color;ctx.font='11px Consolas';ctx.textAlign='center';ctx.fillText(a.behind?label+' / BEHIND':label,a.x,a.y+20);ctx.textAlign='left';}
const cockpitDockDraw=draw;
draw=function(){
 if(mode!=='play'&&mode!=='pause'){cockpitDockDraw();VoidCombatEffects.draw();VoidDevTools.debug();return;}
 if(!skyRendererAttempted){skyRendererAttempted=true;try{skyRenderer=makeSkyRenderer();}catch{skyRenderer=null;}}
 const b=flightBasis(),r=flight.route,seconds=(r?.progress||0)*VoidWarp.config.warpSeconds;ctx.fillStyle='#030713';ctx.fillRect(0,0,W,H);if(skyRenderer){const blend=!r||r.phase==='arrived'?1:Math.max(0,Math.min(1,(seconds-VoidWarp.config.destinationRevealSeconds)/2.5));if(blend<1)skyRenderer(skyboxes[state.location],b);if(blend>0){ctx.save();ctx.globalAlpha=blend;skyRenderer(skyboxes[current.destination],b);ctx.restore();}}
 for(const star of domeStars){const p=FM.project(star,b,W,H);if(p.z>0&&p.x>=0&&p.x<W&&p.y>=0&&p.y<H){ctx.fillStyle=star.bright>.85?'#d4eaff':'#6e899c';ctx.fillRect(p.x,p.y,star.bright>.85?1.6:1,star.bright>.85?1.6:1);}}
 if(!r||r.phase==='encounter')cockpitPlanet();if(!r||['align','encounter'].includes(r.phase))for(const rock of [...flight.rocks].sort((a,b)=>flightPoint(b).z-flightPoint(a).z))drawRock(rock);

 for(const e of [...enemies].sort((a,b)=>flightPoint(b).z-flightPoint(a).z))cockpitEnemy(e);
 for(const list of [bullets,hostile])for(const o of list){const p=flightPoint(o),q=flightPoint({x:o.x-(o.vx||0)*.025,y:o.y-(o.vy||0)*.025,z:o.z-(o.vz||0)*.025});if(p.z>1&&q.z>1){ctx.strokeStyle=list===bullets?'#6bffe3':o.escort?'#ffbf61':'#ff526f';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);ctx.stroke();}}
 for(const s of sparks){const p=flightPoint(s);if(p.z>1){ctx.globalAlpha=Math.max(0,s.life/.8);ctx.fillStyle=s.color;ctx.fillRect(p.x,p.y,3,3);}}ctx.globalAlpha=1;
 for(const o of missionObjects){if(o.kind==='hazard'){drawRock(o);continue;}const p=flightPoint(o);if(p.z>1){const r=Math.max(7,p.s*2);ctx.strokeStyle='#58ffe1';ctx.save();ctx.translate(p.x,p.y);ctx.rotate(Math.PI/4);ctx.strokeRect(-r,-r,r*2,r*2);ctx.restore();}}
 if(current.kind==='escort'){const p=flightPoint({x:0,y:5,z:25});if(p.z>1){ctx.strokeStyle='#ffbd69';ctx.strokeRect(p.x-20,p.y-12,40,24);ctx.fillStyle='#ffbd69';ctx.fillText('SHUTTLE',p.x-24,p.y+28);}}
 VoidCombatEffects.drawExplosions();drawMissiles();
 drawWarpEffect();drawTravelStation();drawDeparture();drawShipCockpit(); // Required and decoded by bootstrap before flight.
 flight.arrows=[];for(const e of enemies){const p=flightPoint(e);if(p.z<=0||p.x<W*.12||p.x>W*.88||p.y<H*.15||p.y>H*.72)cockpitArrow(e,!VoidStory.hostile(e)?VoidStory.relationship(e).toUpperCase():e.generator?'RELAY':'HOSTILE',VoidStory.contactColors[VoidStory.relationship(e)]);}
 for(const o of missionObjects)if(o.kind==='salvage'){const p=flightPoint(o);if(p.z<=0||p.x<0||p.x>W||p.y<0||p.y>H*.75)cockpitArrow(o,'SIGNAL','#58ffe1');}
 drawFlightHud();
 drawWarpMarker();drawWarpSpool();drawMissileReticle();drawEnemyLockWarning();VoidCombatEffects.draw();VoidDevTools?.debug();
};
// Touch controls remain outside the canopy; buttons alter the same flight throttle.
const throttleControls=document.createElement('div');throttleControls.id='flight-throttle';throttleControls.innerHTML='<button type="button" aria-label="Decrease throttle">− THRUST</button><button type="button" aria-label="Increase throttle">+ THRUST</button>';
document.body.append(throttleControls);throttleControls.children[0].onclick=()=>flight.throttle=FM.clamp(flight.throttle-.15,.3,1.4);throttleControls.children[1].onclick=()=>flight.throttle=FM.clamp(flight.throttle+.15,.3,1.4);
$('controls').textContent='WASD / ARROWS TURN · SPACE FIRE · P PAUSE';
canvas.setAttribute('aria-label','Cockpit flight. Controls are remappable in Settings. Mouse aims, left click fires, right click launches a locked missile. Touch drag steers and fires. Red arrows mark hostiles; green marks friendlies.');
