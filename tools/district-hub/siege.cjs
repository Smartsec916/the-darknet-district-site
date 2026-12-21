// Slots 0/1 attack, 2/3 defend. A vacant slot is an NPC sentry.
const sides=['attack','defend'];
function create(s,p){
 const env=JSON.parse(s.opts)?.environment;
 if(s.exp!=='suite'||!['siege','siege-attacker'].includes(env))return;
 s.siege={slots:[null,null,null,null],towers:[-14,-17],hp:[3,3,3,3],hits:[0,0,0,0],down:[false,false,false,false],shots:[null,null]};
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
 a.slots[i]=p.id;a.down[i]=false;
 return true;
}
function info(s,member){
 if(!s.siege)return {};
 const a=s.siege;
 return {cap:4,teams:sides.map((_,j)=>a.slots.slice(2*j,2*j+2).filter(Boolean).length),
  ...(member?{siege:JSON.parse(JSON.stringify(a))}:{})};
}
function valid(m,keys){
 return keys==='action,t,x,y'&&['push','launch','strike','hit','guard'].includes(m.action)&&Number.isFinite(m.x)&&Number.isFinite(m.y)&&Math.abs(m.x)<=16&&Math.abs(m.y)<=8;
}
function publish(hub,s){
 hub.broadcast('vr:'+s.id,{t:'vr-update',session:hub.vrInfo(s,true)});
}
function tick(hub){
 const now=hub.now();
 for(const s of hub.sessions.values()){
  if(!s.pending?.length)continue;
  let changed=false;
  s.pending=s.pending.filter(event=>{
   if(event.at>now)return true;
   event.apply();changed=true;return false;
  });
  if(changed)publish(hub,s);
 }
}
function act(hub,conn,m){
 const p=hub.byConn.get(conn),s=p&&hub.vrOf(p),a=s?.siege;
 if(!a||!p.placed||m.y<0)return;
 const slot=a.slots.indexOf(p.id),team=slot>>1,now=hub.now();
 if(slot<0||now<(p.nextSiege||0))return;
 p.nextSiege=now+200;
 const near=(x,z,r)=>Math.hypot(p.x-x,p.z-z)<=r;
 const i=m.x;
 if(m.action==='push'){
  if(team||![0,1].includes(i)||!near(i?4:-4,a.towers[i]-1.25,2.7)||now<s.ready['push'+i])return;
  a.towers[i]=Math.min(-6.65,a.towers[i]+2.8);s.ready['push'+i]=now+1350;
 }else if(m.action==='launch'){
  if(!(team?near(3.9,2.6,3.5):near(5,-22,3.5))||now<s.ready[team])return;
  s.ready[team]=now+2200;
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
  p.siegeGuard=now+2500;return;
 }else if(m.action==='hit'){
  if(!Number.isInteger(i)||i<0||i>3||(i>>1)===team||a.down[i]||now<(p.nextStrike||0))return;
  p.nextStrike=now+440;
  const other=hub.roomPeers(p.room).find(q=>q.id===a.slots[i]);
  const [x,z]=other?[other.x,other.z]:[[-2,-12],[6,-16],[-2.25,-1.3],[2.4,.2]][i];
  if((other&&!other.placed)||!near(x,z,m.y===1?55:3.25)||other?.siegeGuard>now)return;
  a.hits[i]++;
  if(!other){
   a.down[i]=true;
   const hits=a.hits[i];
   s.pending.push({at:now+8000,apply(){if(a.hits[i]===hits)a.down[i]=false;}});
  }
  else other.lastSnap=-Infinity;
 }else return;
 publish(hub,s);
}
module.exports={create,seat,info,act,valid,tick};
