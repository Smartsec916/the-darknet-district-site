/* Rules shared by the Flight CTF simulation and its cockpit overlay. */
(function(root){
 const systems=['communion','stale','natural-order'];
 const names=['Cantor','Stale','Garrow'];
 const bases=[{system:0,x:0,y:0,z:-70},{system:2,x:0,y:0,z:70}];
 const scoreLimit=3,radius=12;
 function create(){return {carriers:[null,null],score:[0,0]};}
 function touches(a,b,spot){
  if(b.system!==spot.system||a.system!==b.system)return false;
  const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z;
  const t=Math.max(0,Math.min(1,((spot.x-a.x)*dx+(spot.y-a.y)*dy+(spot.z-a.z)*dz)/(dx*dx+dy*dy+dz*dz||1)));
  return Math.hypot(a.x+t*dx-spot.x,a.y+t*dy-spot.y,a.z+t*dz-spot.z)<=radius;
 }
 function pass(game,id,team,from,to){
  const enemy=1-team;
  if(game.carriers[enemy]===id&&touches(from,to,bases[team])){
   game.carriers[enemy]=null;game.score[team]++;return 'score';
  }
  if(game.carriers[enemy]===null&&touches(from,to,bases[enemy])){
   game.carriers[enemy]=id;return 'pickup';
  }
 }
 function release(game,id){const flag=game.carriers.indexOf(id);if(flag>=0)game.carriers[flag]=null;}
 function jump(p,dir){if(Math.abs(dir)!==1||p.system+dir<0||p.system+dir>2)return false;
  Object.assign(p,{system:p.system+dir,x:0,y:0,z:-dir*120});return true;
 }
 const api={systems,names,bases,scoreLimit,radius,create,pass,release,jump};
 if(typeof module==='object')module.exports=api;else root.VoidFlightCTF=api;
})(globalThis);
(function(root){
 if(typeof module==='object')return;
 const rules=root.VoidFlightCTF,hero='player',axes=['x','y','z'];
 const relative=(point,origin)=>({x:point.x-origin.x,y:point.y-origin.y,z:point.z-origin.z});
 const jumpRoute=dir=>({phase:'align',aligned:0,recharge:0,vector:{x:0,y:0,z:dir}});
 function start(m,pilot){
  const bots=enemies.map((ship,i)=>({id:'red-'+i,ship,system:2,x:18*i,y:0,z:65,wait:0,charge:0}));
  m.ctf={...rules.create(),bots,pilot,route:jumpRoute(1)};
  Object.assign(m.position,rules.bases[0]);flight.yaw=flight.pitch=flight.roll=0;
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
  const local=m.ctf.bots.filter(b=>!b.wait&&b.system===m.position.system);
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
 function event(m,id,team,old,pos){
  const action=rules.pass(m.ctf,id,team,old,pos);
  if(action)announce((team?'RED':'BLUE')+(action==='score'?' SCORES':' HAS THE ENEMY FLAG'));
 }
 function stepBot(m,b,dt){
  const g=m.ctf;
  if(b.wait){
   b.wait=Math.max(0,b.wait-dt);if(!b.wait){spawnEnemy();b.ship=enemies.pop();VoidEnemyPilots.init(b.ship,g.pilot,g.bots.indexOf(b));Object.assign(b,rules.bases[1]);}
   return;
  }
  if(b.ship.dead){rules.release(g,b.id);b.wait=5;b.charge=0;return;}
  const old={system:b.system,x:b.x,y:b.y,z:b.z},goal=objective(m,b),dir=Math.sign(goal.system-b.system);
  if(b.system===m.position.system){for(const a of axes)b[a]=m.position[a]+b.ship[a];}
  else{
   const target=dir?{x:0,y:0,z:dir*125}:goal,d=relative(target,b),len=Math.hypot(d.x,d.y,d.z);
   for(const a of axes)b[a]+=d[a]*Math.min(1,24*dt/(len||1));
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
  const order=g.carriers[1]===hero?'YOU CARRY RED FLAG · Return to Cantor':'Take the red flag in Garrow';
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
  rules.bases.forEach((base,i)=>{if(p.system===base.system)marker(relative(base,p),(i?'RED':'BLUE')+(g.carriers[i]?' BASE':' FLAG'),i?'#ff818a':'#7fbfff',true);});
  const b=g.bots.find(b=>b.id===g.carriers[0]);if(b&&b.system===p.system)marker(b.ship,'BLUE FLAG CARRIER','#ffcb59',true);
  if(g.carriers[1]===hero){ctx.save();ctx.textAlign='center';ctx.fillStyle='#ffcb59';ctx.font='bold 14px Consolas';ctx.fillText('⚑  YOU CARRY THE RED FLAG',W*.5,H*.19);ctx.restore();}
 }
 Object.assign(rules,{start,steer,respawn,step,draw});
})(globalThis);
