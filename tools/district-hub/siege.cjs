// Slots 0/1 attack, 2/3 defend. A vacant slot is an NPC sentry.
const sides=['attack','defend'];
// Castle patrols run locally for solo visits and on the hub for shared visits.
// Keep this pure simulation in sync across the two independently deployed roots.
const treasure=[0,4.19];
function loseLife(a,i){
 if(a.down[i]||a.winner)return;
 a.down[i]=true;
 a.lives[i]--;
 if(!a.lives[i]&&!a.lives[i^1])a.winner=i<2?'defend':'attack';
}
function patrol(i){
 const [x,z]=[[-10.5,-41.75],[-13.55,-43.2],[-2.15,-1.05],[2.25,.4]][i];
 return {x,z,y:0,next:0,swing:0,enemy:-1};
}
function duel(b,i,dt,guards,slots,down,hurt){
 let enemy=-1,best=1.63;
 for(let j=0;j<4;j++){
  if((j>>1)===(i>>1)||slots[j]||down[j])continue;
  const p=guards[j],d=Math.hypot(b.x-p.x,b.z-p.z,b.y-p.y);
  if(d<best){enemy=j;best=d;}
 }
 b.enemy=enemy;
 if(enemy<0){b.strike=0;return false;}
 b.strike=(b.strike||0)+dt;
 if(b.strike>=1.65){b.strike-=1.65;b.swing++;hurt(enemy,false);}
 return true;
}
function moveGuard(b,x,z,y,speed,dt){
 const dx=x-b.x,dz=z-b.z,dy=y-b.y,d=Math.hypot(dx,dz,dy);
 const f=d?Math.min(1,dt*speed/d):1;
 b.x+=dx*f;b.y+=dy*f;b.z+=dz*f;
 return f===1;
}
// [x,z,width,depth,height]. Leave the ram lane and both tower tracks open.
const rocks=[
 [-10,-20,12,8,5.8],[-15,-17,6,7,4.2],[-4,-19,4,4,3.3],
 // Keep the new cover at the camp outcrop, clear of the exposed approach.
 [-2.85,-21.55,1.94,2.32,2.46],[7.24,-17.56,1.93,2.21,2.31],
 [-2.52,-22.63,1.54,1.36,1.13],[7.83,-16.92,1.5,1.45,.98],
 // Extend the western ridge behind the left catapult's line of fire.
 [-16.7,-20.52,3.54,2.85,3.22],[-18.17,-19.86,1.92,1.83,1.38],
 [-17.17,-23.17,3.46,3.85,2.69],
 // The eastern cluster leaves a corridor to the original catapult.
 [8.65,-19.4,3.95,3.05,3.65],[10.63,-20.37,2.46,2.15,1.62],
 [7.98,-23.54,2.98,2.34,2.85],[12.58,-18.48,4.28,3.13,3.14],
 [11.21,-17.11,2.45,2.65,1.64],[9.42,-22.25,2.26,1.96,2.1],
 // Screen the rear camp while leaving a clear path around either end.
 [-10,-35.5,10.4,6.1,4.9],[-15.2,-36.3,4.9,4.4,3.5],[-5.7,-34.7,3.8,4.2,3.25]
];
function rockCover(b,p){
 // Sample the NPC bow arc against the same inset hulls as player arrows.
 const steps=Math.ceil(Math.hypot(p.x-b.x,p.z-b.z)*8);
 for(let i=1;i<steps;i++){
  const t=i/steps,x=b.x+(p.x-b.x)*t,z=b.z+(p.z-b.z)*t;
  const y=(1.4+b.y)*(1-t)+(1+p.y)*t+1.04*t*(1-t);
  if(rocks.some(([cx,cz,w,d,h])=>y<h&&Math.abs(x-cx)<w*.42&&Math.abs(z-cz)<d*.4))return true;
 }
 return false;
}
// A moving tower is visible from the front of the keep. Cover both bridges
// when both are active, keeping the swordsman on the player-led assault.
function wallPost(a,i,archer){
 const left=a.towers[0]>-14,right=a.towers[1]>-17;
 if(!left&&!right)return 0;
 if(!left||!right)return left?-1:1;
 const alone=a.slots[i^1]||a.down[i^1];
 if(!alone&&a.lead==null)return i===2?-1:1;
 const lead=a.lead??(a.towers[0]>=a.towers[1]?0:1);
 return (lead?1:-1)*(alone||!archer?1:-1);
}
// Commit to a staircase until clear of the rails. Reassignments on the
// rampart use the wall walk rather than cutting across open space.
function wallRoute(b,post,dt,side){
 const speed=post?3.6:2.15;
 if(!b.stair)b.stair=post||side;
 const x=b.stair*3.65;
 if(!b.leg)b.leg=1;
 if(b.leg===1){
  if(moveGuard(b,Math.max(-2.38,Math.min(2.38,b.x)),1.06,0,speed,dt))b.leg=2;
 }else if(b.leg===2){
  if(moveGuard(b,x,1.06,0,speed,dt))b.leg=3;
 }else if(b.leg===3){
  if(moveGuard(b,x,.52,0,speed,dt))b.leg=4;
 }else if(b.leg===4){
  if(moveGuard(b,x,-3.54,2.45,speed,dt))b.leg=5;
 }else{
  const mark=post?post*(b.bow?2.64:5.16):x;
  if(b.z> -4.23){moveGuard(b,x,-4.23,2.45,speed,dt);return;}
  moveGuard(b,mark,-4.23,2.45,speed,dt);
  return true;
 }
}
function advanceGuard(b,i,dt,a,hurt){
 const side=i%2?1:-1;
 if(i>=2){
  const assigned=!a.bows.some((on,j)=>on&&j>=2&&!a.down[j])&&i===a.slots.findIndex((id,j)=>j>=2&&!id&&!a.down[j]);
  const post=wallPost(a,i,assigned);
  // A relief guard already covering a bridge keeps it covered. A human bow
  // pickup frees the NPC to defend the same landing with sword and shield.
  if(!assigned)b.bow=false;
  if(assigned&&!b.bow&&!b.leg){
   if(moveGuard(b,-.7,1.74,0,2.25,dt))b.bow=true;
   return;
  }
  if(post||b.bow){
   const ready=wallRoute(b,post,dt,side);
   if(!ready||!b.bow)return;
   b.reload=Math.max(0,(b.reload||0)-dt);
   for(let j=0;j<2;j++){
    const p=a.guards[j];
    if(a.slots[j]||a.down[j]||p.z< -19||p.z> -5.4||rockCover(b,p))continue;
    b.enemy=j;
    if(!b.reload){b.reload=5;b.swing++;hurt(j,true);}
    break;
   }
   return;
  }
  if(b.leg){
   const x=b.stair*3.65;
   if(b.leg===5&&moveGuard(b,x,-3.54,2.45,2.5,dt))b.leg=4;
   else if(b.leg===4&&moveGuard(b,x,.52,0,2.5,dt))b.leg=3;
   else if(b.leg===3&&moveGuard(b,x,1.06,0,2.5,dt))b.leg=2;
   else if(b.leg<=2&&moveGuard(b,side*2,1.06,0,2.5,dt)){b.stair=b.leg=b.next=0;}
   return;
  }
  const intruder=a.guards.find((p,j)=>j<2&&!a.slots[j]&&!a.down[j]&&p.next>=8&&p.z<1.8);
  if(intruder){
   moveGuard(b,Math.min(2.44,Math.max(-2.44,intruder.x)),1,0,1.9,dt);
   return;
  }
  const route=[[side*2.1,-1.03],[side*.39,-1.02],[side*.39,-3.71],[side*.39,-.42],[side*1.97,.52]];
  const [x,z]=route[b.next%route.length];
  if(moveGuard(b,x,z,0,1.25,dt))b.next++;
  return;
 }
 const x=side*4,stair=side*3.65;
 const approach=[[.32+side*.77,i?-41.7:-40.45],[.46+side*.8,-21.7],[1.35+side*.8,i?-18.6:-15.6]];
 if(b.next<3){
  if(moveGuard(b,...approach[b.next],0,2.24,dt))b.next++;
  return;
 }
 if(b.next===3){
  // Give a human time to finish a push sequence before resuming NPC duty.
  if(b.yieldPush>0)return;
  // Catch up to a player-pushed tower. Only push while physically behind it.
  const z=a.towers[i];
  if(moveGuard(b,x,z-1.48,0,2.24,dt)){
   if(z>=-6.65)b.next++;
   else{
    a.towers[i]=Math.min(-6.65,z+dt*.94);
    b.z=a.towers[i]-1.48;
   }
  }
  return;
 }
 const route=[[x,-8.13,3.7],[x,-5.75,3.7],[stair,-4.23,2.45],[stair,-3.54,2.45],
  [stair,.52,0],[stair,1.02,0],[2.28,1.14,0],[2.28,3.72,0],[1.17,4.05,0]];
 const target=route[b.next-4];
 if(target){
  if(moveGuard(b,...target,b.next===4?1.48:1.9,dt))b.next++;
 }else{
  b.opening=(b.opening||0)+dt;
  if(b.opening>=1){a.chest=true;a.winner='attack';}
 }
}
function march(a,i,dt,hurt){
 const b=a.guards[i];
 if(a.winner||a.slots[i]||a.down[i])return;
 if(b.yieldPush>0)b.yieldPush-=dt;
 if(!duel(b,i,dt,a.guards,a.slots,a.down,hurt))advanceGuard(b,i,dt,a,hurt);
}
function resetSlot(a,i,id){
 a.guards[i]=patrol(i);a.slots[i]=id;a.bows[i]=false;a.health[i]=a.lives[i]?100:0;a.down[i]=!a.lives[i];a.events[i]=null;
}
function create(s,p){
 const env=JSON.parse(s.opts)?.environment;
 if(s.exp!=='suite'||!['siege','siege-attacker'].includes(env))return;
 s.siege={lives:[3,3,3,3],bows:[false,false,false,false],winner:null,chest:false,guards:[0,1,2,3].map(patrol),slots:[null,null,null,null],towers:[-14,-17],hp:[3,3,3,3],health:[100,100,100,100],events:[null,null,null,null],hits:[0,0,0,0],down:[false,false,false,false],ammo:[3,3,3],shots:[null,null,null]};
 s.ready={};s.pending=[];
 seat(s,p,env==='siege'?'defend':'attack');
}
function seat(s,p,side){
 const a=s.siege;
 if(!a)return true;
 const open=i=>a.slots[i]==null&&a.lives[i]>0&&!a.winner;
 if(!side)side=a.slots.slice(0,2).filter(Boolean).length<=a.slots.slice(2).filter(Boolean).length?'attack':'defend';
 const first=sides.indexOf(side)*2;
 const i=open(first)?first:first+1;
 if(first<0||!open(i))return false;
 resetSlot(a,i,p.id);
 return true;
}
function info(s,member){
 if(!s.siege)return {};
 const a=s.siege;
 return {cap:4,teams:sides.map((_,j)=>a.slots.slice(2*j,2*j+2).filter(Boolean).length),
  ...(member?{siege:JSON.parse(JSON.stringify(a))}:{})};
}
function valid(m,keys){
 return keys==='action,t,x,y'&&['push','launch','strike','hit','guard','lower','sentry','bow','chest'].includes(m.action)&&Number.isFinite(m.x)&&Number.isFinite(m.y)&&Math.abs(m.x)<=16&&Math.abs(m.y)<=8;
}
function publish(hub,s){
 hub.broadcast('vr:'+s.id,{t:'vr-update',session:hub.vrInfo(s,true)});
}
function tick(hub){
 const now=hub.now();
 for(const s of hub.sessions.values()){
  const a=s.siege;if(!a||a.winner)continue;
  const dt=Math.min(.4,Math.max(0,(now-(s.lastMarch??now))/1000));s.lastMarch=now;
  let changed=false;
  for(let i=0;i<4;i++)if(!a.slots[i]&&!a.down[i]&&dt){
   march(a,i,dt,(j,arrow)=>contact(s,a,j,null,arrow,now,i));
   changed=true;
  }
  s.pending=s.pending.filter(event=>{
   if(a.winner)return false;
   if(event.at>now)return true;
   event.apply();changed=true;return false;
  });
  if(changed)publish(hub,s);
 }
}
// Events persist until the next contact, so multiple copies of a room update play one sound.
function contact(s,a,i,other,arrow,now,source){
 if(a.winner||a.down[i]||other?.safeUntil>now)return;
 const blocked=other?.siegeGuard>now;
 if(!blocked)a.health[i]=Math.max(0,a.health[i]-(arrow?25:35));
 const event=a.events[i]={id:++a.hits[i],arrow,blocked,source};
 if(a.health[i])return;
 loseLife(a,i);
 if(!a.lives[i]||a.winner)return;
 if(other){other.siegeGuard=0;other.safeUntil=now+5000;}
 s.pending.push({at:now+(other?3000:8000),apply(){
  if(a.events[i]!==event)return; // A replacement player or NPC owns this slot now.
  a.down[i]=false;a.health[i]=100;if(!other)a.guards[i]=patrol(i);
  if(other)other.lastSnap=-Infinity;
 }});
}
function act(hub,conn,m){
 const p=hub.byConn.get(conn),s=p&&hub.vrOf(p),a=s?.siege;
 if(!a||!p.placed||m.y<0)return;
 const slot=a.slots.indexOf(p.id),team=slot>>1,now=hub.now();
 if(slot<0||a.down[slot]||a.winner)return;
 if(m.action==='bow'){
  if(!team||![0,1].includes(m.x))return;
  if(m.x&&Math.hypot(p.x+.7,p.z-2.55)>3)return;
  a.bows[slot]=!!m.x;
  publish(hub,s);return;
 }
 if(m.action==='chest'){
  if(team||Math.abs(p.y??0)>.55||Math.hypot(p.x-treasure[0],p.z-treasure[1])>1.95)return;
  a.chest=true;a.winner='attack';publish(hub,s);return;
 }
 if(m.action==='lower'){p.siegeGuard=0;return;}
 if(m.action==='sentry'){
  const i=m.x;
  if(!a.guards[i]||!Number.isInteger(i)||a.slots[i]||a.down[i]||(i>>1)===team||now<(p.nextSentry||0))return;
  if(Math.hypot(p.x-a.guards[i].x,p.z-a.guards[i].z)>(m.y===1?23:3))return;
  p.nextSentry=now+1100;
  contact(s,a,slot,p,m.y===1,now,i);publish(hub,s);return;
 }
 if(now<(p.nextSiege||0))return;
 p.nextSiege=now+200;
 const near=(x,z,r)=>Math.hypot(p.x-x,p.z-z)<=r;
 const i=m.x;
 if(m.action==='push'){
  if(team||![0,1].includes(i)||!near(i?4:-4,a.towers[i]-1.25,2.7)||now<s.ready['push'+i])return;
  a.lead=i;a.guards[i].yieldPush=4;
  a.towers[i]=Math.min(-6.65,a.towers[i]+2.8);s.ready['push'+i]=now+1350;
 }else if(m.action==='launch'){
  // Infer the launcher from the firing player's position. Ammo belongs to
  // the crew's machine and survives player substitutions.
  const gun=team?(near(3.9,2.6,3.5)?1:-1):near(5,-22,3.5)?0:near(-22,-15.4,3.5)?2:-1;
  if(gun<0||!a.ammo[gun]||now<s.ready[gun])return;
  a.ammo[gun]--;
  s.ready[gun]=now+4500;
  const x=Math.abs(i);
  const target=team?(Math.abs(i-5.4)<1.25&&m.y<=2.65?1:-1):x<=1.46&&m.y<=2.65?0:x>=2.64&&x<=6.17&&m.y<=3.15?(i<0?2:3):-1;
  a.shots[gun]={x:i,y:m.y,id:now};
  s.pending.push({at:now+1250,apply(){
   a.shots[gun]=null;
   if(target>=0&&a.hp[target])a.hp[target]--;
  }});
 }else if(m.action==='strike'){
  const range=m.y===0?55:4;
  if(now<(p.nextStrike||0)||!(team?near(5.4,-18.5,range):near(0,-5.7,range)))return;
  p.nextStrike=now+440;
  const ram=!team&&m.y===2&&near(0,-5.7,3.5);
  a.hp[team]=Math.max(0,a.hp[team]-(ram?2:1));
 }else if(m.action==='guard'){
  if(now<(p.nextGuard||0))return;
  p.siegeGuard=now+1800;p.nextGuard=now+3000;return;
 }else if(m.action==='hit'){
  if(!Number.isInteger(i)||i<0||i>3||(i>>1)===team||a.down[i]||now<(p.nextStrike||0))return;
  p.nextStrike=now+440;
  const other=hub.roomPeers(p.room).find(q=>q.id===a.slots[i]);
  const [x,z]=other?[other.x,other.z]:[a.guards[i].x,a.guards[i].z];
  if((other&&!other.placed)||!near(x,z,m.y===1?55:3.25))return;
  p.siegeGuard=0;
  contact(s,a,i,other,m.y===1,now,slot);
 }else return;
 publish(hub,s);
}
module.exports={rocks,rockCover,march,loseLife,duel,patrol,advanceGuard,resetSlot,create,seat,info,act,valid,tick};
