/* Assisted first-person flight: 3D camera and movement, billboard ships, swept shots. */
const FM=VoidCockpitMath;
const flight={yaw:0,pitch:0,roll:0,yawRate:0,pitchRate:0,throttle:.8,mouseX:0,mouseY:0,travel:0,rocks:[],nav:{x:0,y:0,z:140},arrows:[]};
const flightBasis=()=>FM.basis(flight.yaw,flight.pitch,flight.roll);
const flightPoint=o=>FM.project(o,flightBasis(),W,H);
const cockpitLaunch=launch;
launch=function(){VoidDevTools?.applyPending();VoidFlightCraft.initialize();cockpitLaunch();if(mode!=='play')return;Object.assign(flight,{yaw:0,pitch:0,roll:0,yawRate:0,pitchRate:0,throttle:.8,mouseX:0,mouseY:0,travel:0,nav:{x:0,y:0,z:140}});VoidPilotFlight.reset(flight);flight.route=trialGear?null:VoidWarp.restore(state.travel,state.location,current.destination,current.id||state.quest,current.enemies>0||['salvage','hazard','escort'].includes(current.kind));
 flight.arrivalHeading=VoidUniverse.openSpace(state.location)?[flight.yaw,flight.pitch]:null;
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
 if(flight.battle||['ctf','station-ctf'].includes(globalThis.VoidFlightSkirmish?.active?.selected.arena))return;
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
 if(!combat){VoidAudio.update(stats.ship,flight.throttle,Math.abs(flight.yawRate),route.phase,true);updateWarpHud();if(route.phase==='arrived'&&VoidUniverse.openSpace(route.destination)){
  const completed=C.complete(state);
  if(completed?.connection){
   const target=completed.finalDestination||VoidFlightNav.target(state);
   const next=(target&&VoidFlightNav.markerFor(state,target,VoidUniverse,VoidMissions.active(state,C)))||VoidNav.shown()[0]||VoidUniverse.destinations(state)[0];
   if(next)setFlightDestination(next);
   flight.arrivalHeading=[flight.yaw,flight.pitch];
   globalThis.VoidFlightNav?.arrived(state);
   save();hud();announce((VoidUniverse.locations[state.location].type==='relay'?VoidUniverse.locations[state.location].name:'Entered '+VoidUniverse.systems[VoidUniverse.system(state.location)].name)+'. Align and hold warp.');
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
 const before=route.phase,visible=warpMarkerOpacity()>0&&!flightMarkerHidden(route);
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
// The old canvas star dome drew 2,550 numbers from the seeded generator here. The 3D renderer draws the sky now; the draws stay so every later random value (rock fields, enemy fire) is unchanged.
for(let i=0;i<2550;i++)random();
function cockpitArrow(o,label,color){const a=FM.arrow(o,flightBasis(),W,H);flight.arrows.push({...a,label});ctx.save();ctx.translate(a.x,a.y);ctx.rotate(a.angle);ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(10,0);ctx.lineTo(-7,-6);ctx.lineTo(-3,0);ctx.lineTo(-7,6);ctx.fill();ctx.restore();ctx.fillStyle=color;ctx.font='11px Consolas';ctx.textAlign='center';ctx.fillText(a.behind?label+' / BEHIND':label,a.x,a.y+20);ctx.textAlign='left';}
// Touch controls remain outside the canopy; buttons alter the same flight throttle.
const throttleControls=document.createElement('div');throttleControls.id='flight-throttle';throttleControls.innerHTML='<button type="button" aria-label="Decrease throttle">− THRUST</button><button type="button" aria-label="Increase throttle">+ THRUST</button>';
document.body.append(throttleControls);throttleControls.children[0].onclick=()=>flight.throttle=FM.clamp(flight.throttle-.15,.3,1.4);throttleControls.children[1].onclick=()=>flight.throttle=FM.clamp(flight.throttle+.15,.3,1.4);
$('controls').textContent='WASD / ARROWS TURN · SPACE FIRE · P PAUSE';
canvas.setAttribute('aria-label','Cockpit flight. Controls are remappable in Settings. Mouse aims, left click fires, right click launches a locked missile. Touch drag steers and fires. Red arrows mark hostiles; green marks friendlies.');
