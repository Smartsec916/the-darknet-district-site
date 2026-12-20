/* Rules shared by the Flight CTF simulation and its cockpit overlay. */
(function(root){
 const systems=['communion','stale','natural-order'];
 const names=['Cantor','Stale','Garro'];
 const bases=[{system:0,x:0,y:0,z:-70},{system:2,x:0,y:0,z:70}];
 const scoreLimit=3,radius=12;
 const bar={x:-5,z:50},hangar={x:0,z:-14};
 function create(stations=false){return {stations,carriers:[null,null],score:[0,0]};}
 function touches(a,b,spot){
  if(b.system!==spot.system||a.system!==b.system)return false;
  const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z;
  const t=Math.max(0,Math.min(1,((spot.x-a.x)*dx+(spot.y-a.y)*dy+(spot.z-a.z)*dz)/(dx*dx+dy*dy+dz*dz||1)));
  return Math.hypot(a.x+t*dx-spot.x,a.y+t*dy-spot.y,a.z+t*dz-spot.z)<=radius;
 }
 function pass(game,id,team,from,to,inside=false){
  if(game.stations!==inside)return;
  const enemy=1-team;
  const contact=side=>inside?to.system===bases[side].system&&Math.hypot(to.x-bar.x,to.z-bar.z)<=1.6:touches(from,to,bases[side]);
  if(game.carriers[enemy]===id&&contact(team)){
   game.carriers[enemy]=null;game.score[team]++;return 'score';
  }
  if(game.carriers[enemy]===null&&contact(enemy)){
   game.carriers[enemy]=id;return 'pickup';
  }
 }
 function release(game,id){const flag=game.carriers.indexOf(id);if(flag>=0)game.carriers[flag]=null;}
 function jump(p,dir){if(Math.abs(dir)!==1||p.system+dir<0||p.system+dir>2)return false;
  Object.assign(p,{system:p.system+dir,x:0,y:0,z:-dir*120});return true;
 }
 const api={bar,hangar,systems,names,bases,scoreLimit,radius,create,pass,release,jump};
 if(typeof module==='object')module.exports=api;else root.VoidFlightCTF=api;
})(globalThis);
(function(root){
 if(typeof module==='object')return;
 const rules=root.VoidFlightCTF,hero='player',axes=['x','y','z'];
 const relative=(point,origin)=>({x:point.x-origin.x,y:point.y-origin.y,z:point.z-origin.z});
 const jumpRoute=dir=>({phase:'align',aligned:0,recharge:0,vector:{x:0,y:0,z:dir}});
 function start(m,pilot){
  const bots=enemies.map((ship,i)=>({id:'red-'+i,ship,system:2,x:18*i,y:0,z:65,wait:0,charge:0}));
  m.ctf={...rules.create(m.selected.arena==='station-ctf'),bots,pilot,route:jumpRoute(1)};
  Object.assign(m.position,rules.bases[0]);if(m.ctf.stations)m.position.z+=30;flight.yaw=flight.pitch=flight.roll=0;
  resetSpace(m);
 }
 function resetSpace(m){
  const p=m.position,id=VoidUniverse.systems[rules.systems[p.system]].arrival;
  state.location=id;current.destination=id;
  bullets=[];hostile=[];missiles=[];enemyMissiles=[];sparks=[];selectedTarget=null;missileLock=VoidTargeting.fresh();
  flight.velocity={x:0,y:0,z:0};flight.travel=0;
  $('route-name').textContent=rules.names[p.system].toUpperCase()+' SYSTEM · CTF';
  syncShips(m);
 }
 function syncShips(m){
  const local=m.ctf.bots.filter(b=>!b.wait&&!b.onFoot&&b.system===m.position.system);
  for(const b of local)Object.assign(b.ship,relative(b,m.position));
  enemies=local.map(b=>b.ship);
 }
 function objective(m,b){
  const game=m.ctf;if(game.carriers[0]===b.id)return rules.bases[1];
  if(game.carriers[1]===hero)return m.position;
  return game.carriers[0]===null?rules.bases[0]:rules.bases[1];
 }
 function steer(m,ship){
  const bot=m.ctf.bots.find(b=>b.ship===ship);if(!bot)return;
  const goal=objective(m,bot);
  if(goal===m.position&&goal.system===bot.system)return; // use the combat pilot to intercept
  const delta=relative(goal.system===bot.system?goal:{x:0,y:0,z:Math.sign(goal.system-bot.system)*125},bot);
  const length=Math.hypot(delta.x,delta.y,delta.z),speed=Math.min(length*2,24);
  for(const axis of axes)ship.velocity[axis]=delta[axis]*speed/(length||1);
 }
 function event(m,id,team,old,pos,inside=false){
  const action=rules.pass(m.ctf,id,team,old,pos,inside);
  if(action)announce((team?'RED':'BLUE')+(action==='score'?' SCORES':' HAS THE ENEMY FLAG'));
 }
 function stepBot(m,b,dt){
  const g=m.ctf;
  if(b.wait){
   b.wait=Math.max(0,b.wait-dt);if(!b.wait){spawnEnemy();b.ship=enemies.pop();VoidEnemyPilots.init(b.ship,g.pilot,g.bots.indexOf(b));Object.assign(b,rules.bases[1]);}
   return;
  }
  if(b.ship.dead){rules.release(g,b.id);b.wait=5;b.charge=0;return;}
  if(b.onFoot){stationBot(m,b,dt);return;}
  const old={system:b.system,x:b.x,y:b.y,z:b.z},goal=objective(m,b),dir=Math.sign(goal.system-b.system);
  if(!g.room&&b.system===m.position.system){for(const a of axes)b[a]=m.position[a]+b.ship[a];}
  else{
   const target=dir?{x:0,y:0,z:dir*125}:goal,d=relative(target,b),len=Math.hypot(d.x,d.y,d.z);
   for(const a of axes)b[a]+=d[a]*Math.min(1,24*dt/(len||1));
  }
  if(g.stations&&goal!==m.position&&goal.system===b.system&&Math.hypot(b.x-goal.x,b.y-goal.y,b.z-goal.z)<12&&(g.carriers[0]===b.id||goal===rules.bases[0]&&g.carriers[0]===null)){
   b.onFoot={...rules.hangar,stage:0};b.charge=0;return;
  }
  event(m,b.id,1,old,b);
  b.charge=dir&&Math.hypot(b.x,b.y,b.z-dir*125)<12?b.charge+dt:0;
  if(b.charge>=warpSpoolSeconds()){
   if(selectedTarget===b.ship)selectedTarget=null;
   if(missileLock.target===b.ship)missileLock=VoidTargeting.fresh();
   missiles=missiles.filter(missile=>missile.target!==b.ship);
   rules.jump(b,dir);b.charge=0;
  }
 }
 function respawn(m){
  rules.release(m.ctf,hero);Object.assign(m.position,rules.bases[0]);m.ctf.route=jumpRoute(1);
  hp=VoidFlightCraft.stats().hull;shieldHP=VoidFlightCraft.stats().shield;damageTime=2;
  mode='play';screen.classList.add('hidden');flightUI(true);canvas.focus({preventScroll:true});flight.yaw=flight.pitch=flight.roll=0;resetSpace(m);hud();announce('BLUE SHIP RESPAWNED');
 }
 function step(m,dt,prev){
  if(m.ctf.stations&&!m.ctf.room){
   const base=rules.bases.find(v=>v.system===m.position.system);
   if(base&&Math.hypot(m.position.x-base.x,m.position.y-base.y,m.position.z-base.z)<14){void dock(m);return;}
  }
  const g=m.ctf,p=m.position;
  event(m,hero,0,prev,p);
  for(const b of g.bots){if(Math.max(...g.score)>=rules.scoreLimit)break;stepBot(m,b,dt);}
  const f=flightBasis().f,dir=p.system===0?1:p.system===2?-1:f.z>=0?1:-1;
  if(g.route.vector.z!==dir){g.route.vector.z=dir;g.route.aligned=0;}
  VoidWarp.step(g.route,dt,f,false,{held:VoidInput.down('warp'),seconds:warpSpoolSeconds()});
  if(g.route.phase==='warp'){rules.jump(p,dir);g.route=jumpRoute(dir);resetSpace(m);announce('ENTERING '+rules.names[p.system].toUpperCase());}
  syncShips(m);
  const carrier=g.bots.find(b=>b.id===g.carriers[0]);
  $('route-status').textContent='BLUE '+g.score[0]+' — '+g.score[1]+' RED';
  const order=g.stations?(g.carriers[1]===hero?'Dock at the Vigil · Return flag to Refectory':'Dock at Holdfast · Take flag from Mess Hall'):g.carriers[1]===hero?'YOU CARRY RED FLAG · Return to Cantor':'Take the red flag in Garro';
  $('flight-objective').textContent=order+(carrier?' · BLUE FLAG CARRIER: '+rules.names[carrier.system]:'')+' · Align and hold '+VoidInput.label(VoidInput.bindings.warp)+' to jump'+(g.route.aligned?' · '+Math.floor(100*g.route.aligned/warpSpoolSeconds())+'%':'');
 }
 function marker(v,label,color,flag){
  const p=flightPoint(v);if(p.z<=0||p.x<W*.08||p.x>W*.92||p.y<H*.12||p.y>H*.78){cockpitArrow(v,label,color);return;}
  ctx.save();ctx.strokeStyle=color;ctx.fillStyle=color;ctx.lineWidth=2;ctx.beginPath();
  if(flag){ctx.moveTo(p.x-6,p.y+10);ctx.lineTo(p.x-6,p.y-12);ctx.lineTo(p.x+10,p.y-8);ctx.lineTo(p.x-6,p.y-3);}
  else ctx.arc(p.x,p.y,14,0,2*Math.PI);
  ctx.stroke();ctx.font='bold 12px Consolas';ctx.textAlign='center';ctx.fillText(label,p.x,p.y+29);ctx.restore();
 }
 function draw(m){
  const g=m.ctf,p=m.position;
  for(const dir of [-1,1])if(rules.names[p.system+dir])marker({x:0,y:0,z:dir*180},'WARP · '+rules.names[p.system+dir],'#adcbce',false);
  rules.bases.forEach((base,i)=>{if(p.system===base.system)marker(relative(base,p),g.stations?(i?'HOLDFAST · DOCK':'THE VIGIL · DOCK'):(i?'RED':'BLUE')+(g.carriers[i]?' BASE':' FLAG'),i?'#ff818a':'#7fbfff',true);});
  const b=g.bots.find(b=>b.id===g.carriers[0]);if(b&&b.system===p.system)marker(b.onFoot?relative(rules.bases[b.system/2],p):b.ship,'BLUE FLAG CARRIER','#ffcb59',true);
  if(g.carriers[1]===hero){ctx.save();ctx.textAlign='center';ctx.fillStyle='#ffcb59';ctx.font='bold 14px Consolas';ctx.fillText('⚑  YOU CARRY THE RED FLAG',W*.5,H*.19);ctx.restore();}
 }
 function stationBot(m,b,dt){
  const p=b.onFoot,waypoints=[{x:0,z:rules.bar.z},rules.bar,{x:0,z:rules.bar.z},rules.hangar];
  const to=waypoints[p.stage],dx=to.x-p.x,dz=to.z-p.z,len=Math.hypot(dx,dz),fraction=Math.min(1,4.8*dt/(len||1));
  p.x+=dx*fraction;p.z+=dz*fraction;p.yaw=Math.atan2(dx,dz);
  if(len>.25)return;
  if(p.stage===1)event(m,b.id,1,null,{system:b.system,...p},true);
  if(++p.stage===waypoints.length){b.onFoot=null;b.z=rules.bases[b.system/2].z+(b.system===0?22:-22);}
 }
 function cleanupRoom(m){
  const r=m.ctf.room;if(!r)return;
  for(const actor of r.actors.values())actor.dispose();r.node?.dispose(false,true);
  m.ctf.room=null;
 }
 function placeFlag(r){
  const scene=VoidBabylon.scene,B=root.BABYLON;
  r.node=new B.TransformNode('ctf-bar-flag',scene);r.node.position.set(rules.bar.x,0,rules.bar.z);
  function part(name,size,at,color){
   const mesh=B.MeshBuilder.CreateBox(name,{width:size[0],height:size[1],depth:size[2]},scene);
   mesh.parent=r.node;mesh.position.set(...at);const mat=new B.StandardMaterial(name+'-material',scene);
   mat.diffuseColor=B.Color3.FromHexString(color);mat.emissiveColor=mat.diffuseColor.scale(.25);mesh.material=mat;return mesh;
  }
  part('flag-base',[.65,.12,.65],[0,.06,0],'#57616a');part('flag-pole',[.06,2.2,.06],[0,1.1,0],'#a5aeb2');
  r.flag=part('team-standard',[.94,.56,.035],[.47,1.88,0],r.team?'#df3749':'#4687df');
 }
 async function dock(m){
  if(m.ctf.room)return;
  const team=m.position.system===0?0:1,def=VoidStationLayouts.layout(team?'holdfast':'vigil',m.selected.ship);
  def.solids.find(s=>s.id==='crew-pressure-door').open=true;
  const room={team,def,actors:new Map(),keys:new Set(),walker:{x:0,y:1.7,z:-9,yaw:0,pitch:0},elapsed:0};
  m.ctf.room=room;clearInput();mode='station-ctf-loading';flightUI(false);
  try{await VoidBabylon.prepareRoom(def);if(m!==VoidFlightSkirmish.active||room!==m.ctf.room)return;
   placeFlag(room);mode='station-ctf';canvas.focus({preventScroll:true});
  }catch(error){if(m===VoidFlightSkirmish.active){console.error('[Station CTF]',error);await leaveRoom(m);}}
 }
 async function leaveRoom(m){
  const r=m.ctf.room;if(!r||r.leaving)return;r.leaving=true;clearInput();mode='station-ctf-loading';
  try{await VoidBabylon.prepareSpace(VoidUniverse.systems[rules.systems[m.position.system]].arrival);
   if(m!==VoidFlightSkirmish.active||r!==m.ctf.room)return;
   cleanupRoom(m);const base=rules.bases[m.position.system/2];Object.assign(m.position,base);m.position.z+=base.system===0?24:-24;
   mode='play';flightUI(true);resetSpace(m);canvas.focus({preventScroll:true});
  }catch(error){if(m===VoidFlightSkirmish.active){console.error('[Station CTF]',error);await VoidFlightSkirmish.end();VoidFlightSkirmish.setup();}}
 }
 function walk(m,dt){
  const g=m.ctf,r=g.room,w=r.walker,h=r.keys;
  const axis=(pos,neg)=>Number(h.has(pos))-Number(h.has(neg));
  r.elapsed+=dt;
  w.yaw+=(axis('ArrowRight','ArrowLeft')+VoidInput.axes.lookX)*dt*1.9;
  w.pitch=FM.clamp(w.pitch+VoidInput.axes.lookY*dt*1.4,-1.25,1.25);
  VoidExplorer.step(w,{x:FM.clamp(axis('KeyD','KeyA')+VoidInput.axes.moveX,-1,1),z:FM.clamp(axis('KeyW','KeyS')+VoidInput.axes.moveZ,-1,1),run:h.has('ShiftLeft')||VoidInput.virtual.has('sprint')},dt,r.def);
  event(m,hero,0,null,{...w,system:m.position.system},true);
  for(const b of g.bots){if(Math.max(...g.score)>=rules.scoreLimit)break;stepBot(m,b,dt);}
  if(Math.hypot(w.x-rules.hangar.x,w.z-rules.hangar.z)<2.5&&(h.has('KeyE')||VoidInput.virtual.has('interact')))void leaveRoom(m);
 }
 function drawRoom(m){
  const r=m.ctf.room;
  if(mode==='station-ctf-loading'){ctx.fillStyle='#0a1016';ctx.fillRect(0,0,W,H);}
  else{
   r.flag.setEnabled(m.ctf.carriers[r.team]===null);
   for(const b of m.ctf.bots){
    let actor=r.actors.get(b.id);const present=b.system===m.position.system&&!!b.onFoot;
    if(!actor&&present){
     const id=Object.keys(VoidCrowd.models(r.def.id,VoidBabylon.quality)).find(k=>k.startsWith('crowd:'));
     if(id){actor=VoidAssets.instance(id,r.node);if(actor)r.actors.set(b.id,actor);}
    }
    if(actor){actor.setEnabled(present);if(present){actor.position.set(b.onFoot.x-rules.bar.x,0,b.onFoot.z-rules.bar.z);actor.rotation.y=b.onFoot.yaw;}}
   }
   const img=VoidBabylon.renderRoom(r.walker,W,H,r.elapsed);if(img)ctx.drawImage(img,0,0,W,H);
  }
  const carrying=m.ctf.carriers[1]===hero,byShip=Math.hypot(r.walker.x-rules.hangar.x,r.walker.z-rules.hangar.z)<2.5;
  ctx.save();ctx.textAlign='center';ctx.font='bold 15px Consolas';ctx.fillStyle='#e8ddb2';ctx.shadowBlur=5;ctx.shadowColor='#000';
  const label=mode==='station-ctf-loading'?(r.leaving?'LAUNCHING':'DOCKING'):byShip?'E · BOARD SHIP':carrying?(r.team?'RED FLAG ACQUIRED · Return to the hangar':'RETURN RED FLAG · Refectory'):(r.team?'TAKE RED FLAG · Mess Hall':'BLUE BASE · Refectory');
  ctx.fillText(label,W/2,H*.13);ctx.fillText('BLUE '+m.ctf.score[0]+'  —  '+m.ctf.score[1]+' RED',W/2,H*.09);ctx.restore();
 }
 const stationKeys=new Set(['KeyW','KeyA','KeyS','KeyD','KeyE','ArrowLeft','ArrowRight','ShiftLeft','Escape']);
 addEventListener('keydown',e=>{
  if(mode!=='station-ctf'||!stationKeys.has(e.code)||!VoidInputState.current.movement&&e.code!=='Escape')return;e.preventDefault();
  if(e.code==='Escape'){if(!e.repeat){VoidFlightSkirmish.active.ctf.room.keys.clear();openGameMenu();}return;}
  VoidFlightSkirmish.active.ctf.room.keys.add(e.code);
 });
 addEventListener('keyup',e=>root.VoidFlightSkirmish?.active?.ctf?.room?.keys.delete(e.code));
 addEventListener('blur',()=>root.VoidFlightSkirmish?.active?.ctf?.room?.keys.clear());
 canvas.addEventListener('mousemove',e=>{
  const w=root.VoidFlightSkirmish?.active?.ctf?.room?.walker;
  if(!w||mode!=='station-ctf'||document.pointerLockElement!==canvas)return;
  w.yaw+=e.movementX*VoidExplorer.config.sensitivity;w.pitch=FM.clamp(w.pitch+e.movementY*VoidExplorer.config.sensitivity,-1.25,1.25);
 });

 Object.assign(rules,{start,steer,respawn,step,draw,walk,drawRoom,leaveRoom,cleanupRoom});
})(globalThis);
