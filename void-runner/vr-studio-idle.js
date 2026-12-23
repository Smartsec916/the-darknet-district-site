// Independent idle, awareness and between-filming movement for the two studio actresses.
// Reuses the existing Set_ IK poses and morphs. No new animation clips.
(function(root){
 'use strict';
 // These Set_ rigs cannot sell crossed arms, hair touches or hand-to-face IK. Idle stays on relaxed hangs, hip rests, weight shifts and head/gaze changes.
 const gestures=['still','idle','weight','hip','tilt','rest','smirk','glance'];
 const reactions=['smile','laugh','brow','shake','eyeroll','shrug','amused','embarrassed','glance','knowing'];
 const looks=['player','partner','director','room','away','camera'];
 const personalities={
  1:{id:1,name:'confident',hold:[3.4,8.6],still:.16,walk:.34,lookPlayer:.42,lookAway:.16,react:.52,express:1.18,eye:.5,amp:1.08,
   prefer:{idle:1.1,weight:1.45,hip:1.5,glance:1.25,rest:.85,still:.75,tilt:.8,smirk:.7}},
  2:{id:2,name:'mischievous',hold:[4.6,11.2],still:.28,walk:.24,lookPlayer:.26,lookAway:.28,react:.4,express:.82,eye:.34,amp:.86,
   prefer:{idle:1.15,weight:1.05,hip:.7,glance:1.05,rest:1.35,still:1.35,tilt:1.55,smirk:1.6}}
 };
 const marks={1:{x:-1.76,z:1.37},2:{x:1.76,z:1.37}};
 const stools={1:{x:-1.76,z:1.72,hipY:.595},2:{x:1.76,z:1.72,hipY:.595}};
 const furniture={camera:{x:2.75,z:-2.25},couch:{x:-4.72,z:-.64},bed:{x:0,z:3.2},director:{x:2.86,z:-3.1}};
 const spots={
  1:[{id:'mark',x:-1.76,z:1.37},{id:'stool',x:-1.76,z:1.72,sit:true},{id:'partner',x:-.62,z:.42},{id:'operator',x:1.42,z:-1.18},{id:'couch',x:-3.18,z:-.58,lean:true},{id:'side',x:-2.48,z:.18},{id:'wait',x:-1.18,z:.62}],
  2:[{id:'mark',x:1.76,z:1.37},{id:'stool',x:1.76,z:1.72,sit:true},{id:'partner',x:.62,z:.42},{id:'operator',x:1.88,z:-1.28},{id:'couch',x:-3.12,z:.22,lean:true},{id:'side',x:2.52,z:.12},{id:'wait',x:1.22,z:.58}]
 };
 const rooms=[{x:-2.4,z:-.4},{x:2.2,z:.2},{x:0,z:-1.4},{x:-.4,z:1.8},{x:3.1,z:.6}];
 const bound={x:3.28,z0:-1.72,z1:2.02};
 function rng(seed){let s=seed>>>0;return()=>{s=Math.imul(s^s>>>15,1|s);s^=s+Math.imul(s^s>>>7,61|s);return((s^s>>>14)>>>0)/4294967296;};}
 function clamp(v,a,b){return Math.min(b,Math.max(a,v));}
 function wrap(a){return Math.atan2(Math.sin(a),Math.cos(a));}
 function dist(a,b){return Math.hypot(a.x-b.x,a.z-b.z);}
 function pick(list,random){return list[Math.floor(random()*list.length)];}
 function weighted(map,random,avoid){
  const entries=Object.entries(map).filter(([k])=>k!==avoid);
  let sum=0;for(const [,w] of entries)sum+=w;
  let n=random()*sum;for(const [k,w] of entries){n-=w;if(n<=0)return k;}
  return entries[0][0];
 }
 function blocked(x,z,world,self){
  if(Math.abs(x)>bound.x||z<bound.z0||z>bound.z1)return true;
  if(world.player&&dist({x,z},world.player)<.84)return true;
  if(world.other&&self&&dist({x,z},world.other)<.74)return true;
  if(dist({x,z},furniture.camera)<1.05)return true;
  if(dist({x,z},furniture.director)<.9)return true;
  if(x<-3.85&&Math.abs(z+.64)<1.55)return true;
  if(Math.abs(x)<1.55&&z>2.12)return true;
  for(const s of Object.values(stools)){
   const d=dist({x,z},s);
   if(d>=.3)continue;
   // The seat itself is a valid destination. Walkers may approach their own stool.
   if(d<.06)continue;
   if(self&&dist(self,s)<.3)continue;
   if(self&&self.sit&&dist(self,s)<.45)continue;
   if(self&&self.target&&self.target.sit&&dist(self.target,s)<.08)continue;
   return true;
  }
  return false;
 }
 function headingTo(from,to){return Math.atan2(to.x-from.x,to.z-from.z);}
 function actress(index,random,seed){
  const p=personalities[index],home=marks[index];
  return {
   index,personality:p,random,x:home.x,z:home.z,yaw:index===1?Math.PI-.44:Math.PI+.32,
   pose:'idle',hold:0,until:0,still:false,sit:false,lean:false,walk:0,travel:0,heading:0,target:null,
   look:'camera',lookYaw:0,lookPitch:0,wantYaw:0,wantPitch:0,lookUntil:0,lookAge:0,
   detail:rng(seed+index*107),eyeX:0,eyeY:0,fixation:0,drift:0,gesture:0,beatAt:index*.92,beatStart:-10,blinkEnd:0,blink:0,blinkUntil:.8+random()*2.4,breath:random()*6.28,rate:.93+random()*.14,phase:random()*6.28,
   weight:random()<.5?-1:1,amp:p.amp,react:null,reactAt:0,reactUntil:0,paused:false,clock:random()*9,
   lastPose:'',history:[],sync:0,step:0,heard:-1
  };
 }
 function holdFor(a){const [lo,hi]=a.personality.hold;return lo+a.random()*(hi-lo);}
 function choosePose(a,other){
  if(a.random()<a.personality.still){a.still=true;return a.random()<.55?'still':'idle';}
  a.still=false;
  let pose=weighted(a.personality.prefer,a.random,a.lastPose);
  if(other&&pose===other.pose&&pose!=='idle'&&pose!=='still')pose=weighted(a.personality.prefer,a.random,pose);
  if(a.history.slice(-3).includes(pose)&&a.random()<.7)pose=weighted(a.personality.prefer,a.random,pose);
  return pose;
 }
 function lookPoint(a,world,kind){
  if(kind==='player'&&world.player)return world.player;
  if(kind==='partner'&&world.other)return world.other;
  if(kind==='director')return world.director||furniture.director;
  if(kind==='camera')return furniture.camera;
  if(kind==='away')return {x:a.x+Math.sin(a.yaw+.9)*2,z:a.z+Math.cos(a.yaw+.9)*2};
  return pick(rooms,a.random);
 }
 function chooseLook(a,world){
  const p=a.personality,near=world.player&&dist(a,world.player)<4.4;
  if(world.speaker===0)return 'director';
  if(world.speaker===3-a.index)return a.random()<.72?'partner':'player';
  if(near&&a.random()<p.lookPlayer)return 'player';
  if(a.random()<p.lookAway)return 'away';
  if(a.random()<.22)return 'partner';
  if(a.random()<.12)return 'director';
  return a.random()<.5?'room':'camera';
 }
 function scheduleReaction(a,world){
  if(world.speaker!==3-a.index&&world.speaker!==0){a.heard=world.speaker;return;}
  if(a.heard===world.speaker)return;
  a.heard=world.speaker;
  if(a.react||a.reactAt)return;
  if(a.random()>a.personality.react)return;
  const delay=.38+a.random()*.86+(a.index===2?.12:0);
  a.reactAt=world.now+delay;
  const pool=a.index===1?['smile','laugh','brow','glance','knowing','shrug','amused']:['smirk','eyeroll','amused','tilt','knowing','laugh','glance','embarrassed'];
  a.nextReact=pick(pool,a.random);
 }
 function startWalk(a,world){
  if(a.walk>.05)return;
  if((a.sit||a.lean)&&a.random()>.42)return;
  if(!a.sit&&!a.lean&&a.random()>a.personality.walk)return;
  const options=spots[a.index].filter(s=>!blocked(s.x,s.z,world,a)&&Math.hypot(s.x-a.x,s.z-a.z)>.18);
  if(!options.length)return;
  const dest=pick(options,a.random);
  a.target={...dest};a.sit=false;a.lean=false;
 }
 function stepWalk(a,dt,world){
  if(!a.target){a.walk+=(0-a.walk)*(1-Math.exp(-dt*8));return;}
  const dx=a.target.x-a.x,dz=a.target.z-a.z,remain=Math.hypot(dx,dz);
  if(remain<.04){
   a.x=a.target.x;a.z=a.target.z;a.sit=!!a.target.sit;a.lean=!!a.target.lean;a.target=null;a.walk=0;
   if(a.sit)a.pose=a.random()<.5?'idle':'rest';if(a.lean)a.pose='rest';
   return;
  }
  const speed=.78+a.personality.express*.08,step=Math.min(remain,speed*dt);
  const nx=a.x+dx/remain*step,nz=a.z+dz/remain*step;
  if(blocked(nx,nz,{...world,other:world.other},a)){a.target={...marks[a.index],id:'mark'};return;}
  a.heading=Math.atan2(dx,dz);a.x=nx;a.z=nz;a.distance=(a.distance||0)+step;a.walk+=(1-a.walk)*(1-Math.exp(-dt*10));
 }
 function applyLook(a,dt,world){
  const point=lookPoint(a,world,a.look);
  const yaw=wrap(headingTo(a,point)-a.yaw);
  const range=Math.max(.2,dist(a,point));
  const pitch=clamp(Math.atan2(1.52-(world.player&&a.look==='player'?world.player.y||1.6:1.5),range),-.28,.22);
  a.wantYaw=clamp(yaw,-.66,.66);a.wantPitch=pitch;
  const ease=1-Math.exp(-dt*(a.look==='player'?3.4:2.6));
  a.lookYaw+=(a.wantYaw-a.lookYaw)*ease;a.lookPitch+=(a.wantPitch-a.lookPitch)*ease;
  a.lookYaw=clamp(a.lookYaw,-.66,.66);a.lookPitch=clamp(a.lookPitch,-.3,.24);
 }
 function tickActress(a,other,dt,world){
  a.clock+=dt*a.rate;a.breath+=dt*(1.7+a.index*.13)*a.rate;
  if(a.clock>a.blinkUntil){a.blinkEnd=a.clock+.11;a.blinkUntil=a.clock+1.8+a.random()*3.4;}
  a.blink=a.clock<a.blinkEnd?1:0;
  if(a.paused){a.walk=0;a.target=null;return;}
  if(world.now>=a.until){
   a.lastPose=a.pose;
   a.pose=a.sit?pick(['idle','rest','tilt'].filter(p=>p!==a.lastPose),a.random):choosePose(a,other);
   a.history.push(a.pose);if(a.history.length>8)a.history.shift();
   a.until=world.now+(a.sit?Math.min(7.5,holdFor(a)):holdFor(a));a.hold=a.until-world.now;
   if(a.pose==='weight')a.weight=-a.weight;
   if(!a.sit&&!a.target&&world.allowWalk)startWalk(a,world);
  }
  if(world.now>=a.lookUntil){
   a.look=chooseLook(a,world);a.lookUntil=world.now+1.6+a.random()*3.8;a.lookAge=0;
  }else a.lookAge+=dt;
  if(a.look==='player'&&a.lookAge>2.4+a.personality.eye*2&&a.random()<dt*.7){a.look='away';a.lookUntil=world.now+1.1+a.random()*1.6;}
  if(a.reactAt&&world.now>=a.reactAt){
   a.react=a.nextReact;a.reactUntil=world.now+1.05+a.random()*.7;a.reactAt=0;
   if(a.react==='laugh'||a.react==='shrug')a.pose='tilt';
   if(a.react==='shake')a.pose='tilt';
   if(a.react==='eyeroll'||a.react==='smirk')a.pose=a.react==='eyeroll'?'tilt':'smirk';
   if(a.react==='glance')a.look='player';
   if(a.react==='knowing')a.look='partner';
  }
  if(a.react&&world.now>=a.reactUntil)a.react=null;
  scheduleReaction(a,world);
  if(world.allowWalk)stepWalk(a,dt,world);else{a.target=null;a.walk+=(0-a.walk)*(1-Math.exp(-dt*8));}
  applyLook(a,dt,world);
  if(a.clock>=a.fixation){
   a.drift=(a.detail()-.5)*.42;
   a.fixation=a.clock+.48+a.detail()*1.42;
  }
  a.eyeX=clamp((a.lookYaw-a.wantYaw)*1.7+a.drift,-1,1);
  a.eyeY=a.react==='eyeroll'?.95:clamp(-a.wantPitch*2+a.drift*.4,-.55,.55);
  if(a.clock>=a.beatAt){
   a.beatStart=a.clock;
   a.beatAt=a.clock+(a.index===1?3.4:5.2)+a.detail()*5;
   a.hand=a.detail()<.65?1:-1;
  }
  const u=(a.clock-a.beatStart)/1.34;
  a.gesture=a.walk>.05||a.still||u>=1?0:a.hand*Math.sin(Math.PI*u)**2*(a.index===1?.94:.58);
  if(other&&a.pose===other.pose&&a.pose!=='idle'&&a.pose!=='still')a.sync+=dt;else a.sync=Math.max(0,a.sync-dt*1.6);
  if(a.sync>1.15){a.pose=choosePose(a,other);a.until=world.now+holdFor(a);a.sync=0;}
 }
 function snapshot(a){
  return {index:a.index,x:a.x,z:a.z,yaw:a.yaw,pose:a.pose,sit:a.sit,lean:a.lean,walk:a.walk,heading:a.heading,
   gesture:a.gesture,eyeX:a.eyeX,eyeY:a.eyeY,look:a.look,lookYaw:a.lookYaw,lookPitch:a.lookPitch,blink:a.blink,breath:a.breath,rate:a.rate,phase:a.phase,
   weight:a.weight,amp:a.amp,still:a.still,react:a.react,paused:a.paused,clock:a.clock,personality:a.personality.name};
 }
 function createPair(opt={}){
  const seed=opt.seed??((Math.random()*1e9)|0);
  const random=opt.random||Math.random;
  const a1=actress(1,opt.rng1|| (opt.seed!=null?rng(seed+17):random),seed);
  const a2=actress(2,opt.rng2|| (opt.seed!=null?rng(seed+91):random),seed);
  a1.until=holdFor(a1)*.35;a2.until=holdFor(a2)*.8+1.1;
  a1.lookUntil=.4+a1.random()*1.2;a2.lookUntil=1.1+a2.random()*1.8;
  a1.pose=choosePose(a1);a2.pose=choosePose(a2,a1);
  let paused=false,now=0,lastSpeaker=-1;
  function worldOf(input={}){
   return {now,player:input.player||null,director:input.director||furniture.director,speaker:input.speaker??-1,
    allowWalk:input.allowWalk!==false&&!paused&&!input.filming,filming:!!input.filming,other:null};
  }
  function tick(dt,input={}){
   now+=dt;
   const filming=!!input.filming||!!input.paused;
   if(filming&&!paused){paused=true;a1.paused=a2.paused=true;a1.target=a2.target=null;}
   if(!filming&&paused){
    paused=false;a1.paused=a2.paused=false;
    a1.until=now+holdFor(a1)*.5;a2.until=now+holdFor(a2)*.7;
    a1.pose=choosePose(a1);a2.pose=choosePose(a2,a1);
   }
   const speaker=input.speaker??-1;
   if(speaker!==lastSpeaker){lastSpeaker=speaker;}
   const w1=worldOf(input);w1.other=a2;tickActress(a1,a2,dt,{...w1,speaker});
   const w2=worldOf(input);w2.other=a1;tickActress(a2,a1,dt,{...w2,speaker});
   if(!paused&&Math.abs(a1.rate-a2.rate)<.012)a2.rate=clamp(a2.rate+.03,.9,1.12);
   return api();
  }
  function api(){return {now,paused,one:snapshot(a1),two:snapshot(a2)};}
  function simulate(seconds,dt=.1,input={}){
   const samples=[];const steps=Math.round(seconds/dt);
   for(let i=0;i<steps;i++){tick(dt,typeof input==='function'?input(now):input);if(i%Math.round(1/dt)===0)samples.push(api());}
   return samples;
  }
  return {tick,simulate,pause(){paused=true;a1.paused=a2.paused=true;},resume(){paused=false;a1.paused=a2.paused=false;},
   get state(){return api();},get actors(){return [a1,a2];}};
 }
 function lodInterval(distance,visible){
  if(!visible)return .25;
  if(distance>14)return .12;
  if(distance>8)return .06;
  return 0;
 }
 const api={gestures,reactions,looks,personalities,marks,stools,furniture,spots,bound,blocked,createPair,lodInterval,rng};
 if(typeof module==='object')module.exports=api;else root.VoidStudioIdle=api;
})(globalThis);
