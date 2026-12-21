// Slots 0/1 attack, 2/3 defend. A vacant slot is an NPC sentry.
const sides=['attack','defend'];
// Castle patrols run locally for solo visits and on the hub for shared visits.
// Keep this pure simulation in sync across the two independently deployed roots.
function patrol(i){
 const [x,z]=[[-10.5,-25.75],[-13.55,-27.2],[-2.15,-1.05],[2.25,.4]][i];
 return {x,z,next:0,swing:0,windup:0};
}
function rival(b,i,guards,slots,down){
 let enemy=-1,best=1.63;
 for(let j=0;j<4;j++){
  if((j>>1)===(i>>1)||slots[j]||down[j])continue;
  const d=Math.hypot(b.x-guards[j].x,b.z-guards[j].z);
  if(d<best){enemy=j;best=d;}
 }
 return enemy;
}
function duel(b,i,dt,guards,slots,down,hurt){
 const enemy=rival(b,i,guards,slots,down);
 b.enemy=enemy;
 if(enemy<0){b.strike=0;return false;}
 b.strike=(b.strike||0)+dt;
 if(b.strike>=1.65){b.strike-=1.65;b.swing++;hurt(enemy);}
 return true;
}
function advanceGuard(b,i,dt,gate){
 const side=i%2?1:-1;
 const approach=i<2?[[.32+side*.77,i?-25.7:-24.45],[.46+side*.8,-21.7],[1.35+side*.8,-18],[.34+side*.92,-12],[side*.57,-7.85],[side*.52,-6.56]]:[];
 const route=i<2?[[side*.4,-4],[side*.4,-.97],[side*1.86,.33],[side*1.88,-1.05],[side*.4,-1.06],[side*.4,-2.88]]:
  [[side*2.1,-1.03],[side*.39,-1.02],[side*.39,-3.71],[side*.39,-.42],[side*1.97,.52]];
 const outside=b.next<approach.length;
 if(!outside&&i<2&&gate){
  b.windup+=dt;
  if(b.windup>=4){b.windup-=4;b.swing++;return true;}
  return false;
 }
 const [x,z]=outside?approach[b.next]:route[(b.next-approach.length)%route.length];
 const dx=x-b.x,dz=z-b.z,d=Math.hypot(dx,dz),step=dt*(outside?2.24:i<2?1.56:1.17);
 if(d<=step){b.x=x;b.z=z;b.next++;}
 else{b.x+=dx*step/d;b.z+=dz*step/d;}
 return false;
}
function resetSlot(a,i,id){
 a.guards[i]=patrol(i);a.slots[i]=id;a.health[i]=100;a.down[i]=false;a.events[i]=null;
}
function create(s,p){
 const env=JSON.parse(s.opts)?.environment;
 if(s.exp!=='suite'||!['siege','siege-attacker'].includes(env))return;
 s.siege={guards:[0,1,2,3].map(patrol),slots:[null,null,null,null],towers:[-14,-17],hp:[3,3,3,3],health:[100,100,100,100],events:[null,null,null,null],hits:[0,0,0,0],down:[false,false,false,false],shots:[null,null]};
 s.ready={};s.pending=[];
 seat(s,p,env==='siege'?'defend':'attack');
}
function seat(s,p,side){
 const a=s.siege;
 if(!a)return true;
 const open=i=>a.slots[i]==null;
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
 return keys==='action,t,x,y'&&['push','launch','strike','hit','guard','lower','sentry'].includes(m.action)&&Number.isFinite(m.x)&&Number.isFinite(m.y)&&Math.abs(m.x)<=16&&Math.abs(m.y)<=8;
}
function publish(hub,s){
 hub.broadcast('vr:'+s.id,{t:'vr-update',session:hub.vrInfo(s,true)});
}
function tick(hub){
 const now=hub.now();
 for(const s of hub.sessions.values()){
  const a=s.siege;if(!a)continue;
  const dt=Math.min(.4,Math.max(0,(now-(s.lastMarch??now))/1000));s.lastMarch=now;
  let changed=false;
  for(let i=0;i<4;i++)if(!a.slots[i]&&!a.down[i]&&dt){
   if(duel(a.guards[i],i,dt,a.guards,a.slots,a.down,j=>contact(s,a,j,null,false,now,i))){
    changed=true;continue;
   }
   if(advanceGuard(a.guards[i],i,dt,a.hp[0]))a.hp[0]=Math.max(0,a.hp[0]-1);
   changed=true;
  }
  s.pending=s.pending.filter(event=>{
   if(event.at>now)return true;
   event.apply();changed=true;return false;
  });
  if(changed)publish(hub,s);
 }
}
// Events persist until the next contact, so multiple copies of a room update play one sound.
function contact(s,a,i,other,arrow,now,source){
 if(other?.safeUntil>now)return;
 const blocked=other?.siegeGuard>now;
 if(!blocked)a.health[i]=Math.max(0,a.health[i]-(arrow?25:35));
 const event=a.events[i]={id:++a.hits[i],arrow,blocked,source};
 if(a.health[i])return;
 a.down[i]=true;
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
 if(slot<0||a.down[slot])return;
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
  a.towers[i]=Math.min(-6.65,a.towers[i]+2.8);s.ready['push'+i]=now+1350;
 }else if(m.action==='launch'){
  if(!(team?near(3.9,2.6,3.5):near(5,-22,3.5))||now<s.ready[team])return;
  s.ready[team]=now+4500;
  const x=Math.abs(i);
  const target=team?(Math.abs(i-5.4)<1.25&&m.y<=2.65?1:-1):x<=1.46&&m.y<=2.65?0:x>=2.64&&x<=6.17&&m.y<=3.15?(i<0?2:3):-1;
  a.shots[team]={x:i,y:m.y,id:now};
  s.pending.push({at:now+1250,apply(){
   a.shots[team]=null;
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
module.exports={duel,patrol,advanceGuard,resetSlot,create,seat,info,act,valid,tick};
