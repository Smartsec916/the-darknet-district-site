/* Multiplayer skirmish: lobbies and matches (the owner, approved in NPC_ADVANCED_INTERACTIONS_HANDOFF.md "Multiplayer skirmish lobbies"; asked for on 3 Dec 2026).
   Pure rules, like protocol.cjs: no network, no clock of its own, no storage. docs/development/MULTIPLAYER_SKIRMISH.md describes it in plain words.

   A lobby is a room of its own on the hub, named 'sk:<id>', so everything that is per room (who sees whom, chat, voice) is per lobby without further code.
   PUBLIC lobbies are listed and joined by id. PRIVATE lobbies are never listed and are entered only with their invite code (the answer for a private lobby's id
   is the same as for one that does not exist). The creator is the host: the host chooses mode, team size and the match options and presses START; when the host
   leaves, the longest-present member becomes host. A lobby ends when its last member leaves.

   THE HUB DECIDES every result. A player's game only says "I fired, and my shot was on this player / this AI"; the hub checks the shooter is alive, the rate of
   fire, the range and a clear line over the arena's walls (its own copy: skirmish-rules.json), applies the damage from the match's gun values, and tells everyone
   the health, the kill, the respawn, the score and the winner. Nobody's game is believed about its own health, score or result.

   CO-OP: the AI's movement and aim are simulated by the HOST's game (the hub has no pathfinding) and relayed; the AI's health, every hit on an AI and every hit
   by an AI are still checked and applied here, the same way. When the host leaves, the next host's game carries the AI on from where it stood.

   Nothing here grants credits, items, achievements or campaign progress: a match changes nothing outside itself. */
'use strict';
const crypto=require('node:crypto');
const RULES_FILE=require('./skirmish-rules.json');
const ARENA=RULES_FILE.arena;

const R={
  cap:8,maxLobbies:30,createEveryMs:5000,codeMs:30*60*1000,badCodes:5,badCodeWindowMs:60000,
  loadMs:35000,countdownMs:5000,respawnMs:4000,coopRespawnMs:8000,shieldMs:2500,resultMs:25000,forfeitMs:20000,rejoinMs:90000,
  range:65,rangeSlack:4,baseRadius:3.5,botsRelayMs:90,maxBots:12,perSecond:60,
  modes:['team','ctf','coop'],sizes:[1,2,3,4],kills:[5,10,15,20,30],minutes:[3,5,8,10,15],caps:[1,3,5],difficulty:['easy','normal','hard'],
  defaults:{mode:'team',size:2,opts:{kills:10,minutes:8,caps:3,difficulty:'normal'}},
  // A host's game may pass the Combat Balance values it runs with (the owner: what changes in ground combat changes in Skirmish too). Each is held to a
  // quarter to four times the shipped default, so a tampered game cannot make a one-shot or an endless match.
  balanceSpan:[.25,4]
};
const ID=/^[0-9a-f]{12}$/,CODE=/^[A-HJ-NP-Z2-9]{8}$/,CODE_ALPHABET='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const newCode=()=>[...crypto.randomBytes(8)].map(b=>CODE_ALPHABET[b&31]).join('');
const num=v=>typeof v==='number'&&Number.isFinite(v);
const keysOf=m=>Object.keys(m).sort().join();
const TEAMS=['west','east'],other=t=>t==='west'?'east':'west';

function cleanOpts(o){
  if(!o||typeof o!=='object'||Array.isArray(o))return null;
  const out={...R.defaults.opts};
  for(const k of Object.keys(o)){if(!['kills','minutes','caps','difficulty'].includes(k))return null;if(!R[k].includes(o[k]))return null;out[k]=o[k];}
  return out;
}
/* The host's balance values, clamped. Unknown keys are refused; a missing value keeps the default. */
function cleanBalance(b){
  const gun={...RULES_FILE.gun},bots=JSON.parse(JSON.stringify(RULES_FILE.bots));
  if(b===undefined)return {gun,bots};
  if(!b||typeof b!=='object'||Array.isArray(b))return null;
  const [lo,hi]=R.balanceSpan,r3=v=>Math.round(v*1000)/1000,hold=(v,d)=>r3(Math.min(d*hi,Math.max(d*lo,v)));
  for(const k of Object.keys(b)){
    if(!num(b[k]))return null;
    if(k==='magazine'){gun.magazine=Math.round(hold(b[k],RULES_FILE.gun.magazine));continue;}
    if(Object.hasOwn(RULES_FILE.gun,k)){gun[k]=hold(b[k],RULES_FILE.gun[k]);continue;}
    // enemy values are the Normal ones; the three difficulties keep their own scaling of them
    const m=/^enemy(Damage|Accuracy|Reaction|Speed|Health)$/.exec(k);if(!m)return null;
    const f=m[1].toLowerCase(),base=RULES_FILE.bots.normal[f];
    for(const d of R.difficulty){const scale=RULES_FILE.bots[d][f]/base;bots[d][f]=r3(f==='accuracy'?Math.min(1,hold(b[k],base)*scale):hold(b[k],base)*scale);}
  }
  gun.aimDamage=Math.max(gun.aimDamage,gun.damage);
  return {gun,bots};
}

/* A raw message of this family becomes a checked message or null. */
function parse(m){
  const k=keysOf(m);
  switch(m.t){
    case 'sk-list':case 'sk-leave':case 'sk-start':case 'sk-loaded':case 'sk-again':return k==='t'?m:null;
    case 'sk-create':return (k==='mode,opts,private,size,t'||k==='bal,mode,opts,private,size,t')&&R.modes.includes(m.mode)&&R.sizes.includes(m.size)&&typeof m.private==='boolean'&&cleanOpts(m.opts)&&cleanBalance(m.bal)?m:null;
    case 'sk-config':return k==='mode,opts,size,t'&&R.modes.includes(m.mode)&&R.sizes.includes(m.size)&&cleanOpts(m.opts)?m:null;
    case 'sk-join':return (k==='id,t'&&ID.test(String(m.id)))||(k==='code,t'&&typeof m.code==='string'&&m.code.length<=12)?m:null;
    case 'sk-team':return k==='t,team'&&TEAMS.includes(m.team)?m:null;
    case 'sk-ready':return k==='on,t'&&typeof m.on==='boolean'?m:null;
    case 'sk-shot':return typeof m.aim==='boolean'&&(k==='aim,t'||(k==='aim,t,target'&&ID.test(String(m.target)))||(k==='aim,bot,t'&&Number.isInteger(m.bot)&&m.bot>=0&&m.bot<R.maxBots))?m:null;
    case 'sk-bots':return k==='b,t'&&Array.isArray(m.b)&&m.b.length<=R.maxBots&&m.b.every(r=>Array.isArray(r)&&r.length===5&&Number.isInteger(r[0])&&r[0]>=0&&r[0]<R.maxBots&&num(r[1])&&num(r[2])&&num(r[3])&&Number.isInteger(r[4])&&r[4]>=0&&r[4]<8)?m:null;
    case 'sk-bot-hit':return k==='bot,t,target'&&Number.isInteger(m.bot)&&m.bot>=0&&m.bot<R.maxBots&&ID.test(String(m.target))?m:null;
    case 'sk-flag':return k==='act,t'&&['take','cap'].includes(m.act)?m:null;
    default:return null;
  }
}

/* A clear line between two points over the arena's solids, at chest height (the game's own rule, zones.js lineClear; exact here rather than sampled, and a
   little more lenient at the edges so a shot the shooter saw land is not refused for a few centimetres). */
function lineClear(a,b,eye=1.4){
  const dx=b.x-a.x,dz=b.z-a.z;if(Math.hypot(dx,dz)<.6)return true;
  for(const s of ARENA.solids){
    if(s[4]>eye||s[5]<eye)continue;
    // the segment against the solid's footprint, drawn in by 15 cm (never to nothing: a thin wall still blocks)
    const hx=Math.max(.05,s[2]/2-.15),hz=Math.max(.05,s[3]/2-.15);let t0=0,t1=1,hit=true;
    for(const [o,d,c,h] of [[a.x,dx,s[0],hx],[a.z,dz,s[1],hz]]){
      if(Math.abs(d)<1e-9){if(Math.abs(o-c)>h){hit=false;break;}continue;}
      let n=(c-h-o)/d,f=(c+h-o)/d;if(n>f)[n,f]=[f,n];t0=Math.max(t0,n);t1=Math.min(t1,f);if(t0>t1){hit=false;break;}
    }
    if(hit)return false;
  }
  return true;
}
/* Where a team's nth player appears: a short row at its base, facing the other side. */
function spawnPoint(team,slot){const b=ARENA[team],row=[0,2,-2,4,-4,6,-6,8][slot%8];return {x:b[0],z:Math.max(-ARENA.bounds[1]+2,Math.min(ARENA.bounds[1]-2,b[1]+row)),yaw:team==='west'?Math.PI/2:-Math.PI/2};}
/* Where the AI team starts in co-op: rows behind the east base. */
function botStart(i){const col=i%3,rowN=Math.floor(i/3),z=[-1,3,-5,7][rowN%4];return {x:ARENA.east[0]-2*col,z};}

class Skirmish{
  /* hub: the Hub of protocol.cjs (its send, clock, peers and room helpers are used; nothing else). */
  constructor(hub){this.hub=hub;this.lobbies=new Map();}
  now(){return this.hub.now();}
  of(p){return p&&typeof p.room==='string'&&p.room.startsWith('sk:')?this.lobbies.get(p.room.slice(3))||null:null;}
  refuse(conn,reason){this.hub.send(conn,{t:'sk-refused',reason});return {ok:false,reason};}
  cap(s){return s.mode==='coop'?s.size:s.size*2;}
  teamCount(s,team){let n=0;for(const seat of s.seats.values())if(seat.team===team&&!seat.gone)n++;return n;}
  here(s){return [...s.seats.values()].filter(x=>!x.gone);}
  /* What members (and, without the code, the public list) are told about a lobby. */
  info(s,member){
    const host=this.hub.peers.get(s.owner);
    const base={id:s.id,mode:s.mode,size:s.size,opts:s.opts,private:s.private,status:s.status,count:s.members.size,cap:this.cap(s),host:host?host.id:'',hostName:host?host.name:''};
    if(!member)return base;
    return {...base,...(s.private?{code:s.code,codeExpires:s.createdAt+R.codeMs}:{}),gun:s.gun,bot:s.bots[s.opts.difficulty],goAt:s.goAt||0,endsAt:s.endsAt||0,resultUntil:s.resultUntil||0,score:s.score,winner:s.winner||null,reason:s.reason||'',
      flags:s.mode==='ctf'?s.flags:null,
      ai:s.mode==='coop'&&s.status!=='lobby'?s.ai.map(b=>({id:b.id,x:b.x,z:b.z,yaw:b.yaw,hp:b.hp,dead:b.dead})):null,
      members:[...s.seats.values()].map(x=>({id:x.id,name:x.name,team:x.team,ready:x.ready,loaded:x.loaded,alive:x.alive,hp:x.hp,kills:x.kills,deaths:x.deaths,here:!x.gone,shieldUntil:x.shieldUntil||0,respawnAt:x.respawnAt||0}))};
  }
  tell(s,message){for(const uid of s.members){const q=this.hub.peers.get(uid);if(q)this.hub.send(q.conn,message);}}
  sync(s){this.tell(s,{t:'sk-lobby',lobby:this.info(s,true)});}

  /* Move a player between an ordinary room and a lobby's room: gone from the old room's screens, listed in the new one. In a lobby everyone is "present"
     at once (chat works before the match loads); the first real position comes with the match. */
  move(p,room){
    const h=this.hub;h.tea.leave(p);h.dialogue.depart(p);h.trades?.onLeave(p.uid);
    if(p.placed)h.broadcast(p.room,{t:'leave',id:p.id});
    h.vrDepart(p);
    p.room=room;p.crouched=false;p.y=undefined;p.lastSnap=-Infinity;p.clip='idle';p.placed=room.startsWith('sk:');
    if(p.placed){p.x=0;p.z=0;p.yaw=0;h.broadcast(room,{t:'join',peer:h.view(p)},p.id);}
    const s=this.of(p);
    h.send(p.conn,{t:'sk-room',lobby:s?this.info(s,true):null,peers:h.roomPeers(room).filter(q=>q.id!==p.id&&q.placed).map(q=>h.view(q))});
  }
  seatFor(s,p){
    let team='west';
    if(s.mode!=='coop')team=this.teamCount(s,'west')<=this.teamCount(s,'east')?'west':'east';
    return {uid:p.uid,id:p.id,name:p.name,team,ready:false,loaded:false,alive:false,hp:0,kills:0,deaths:0,respawnAt:0,shieldUntil:0,lastShot:-Infinity,shots:[],joinedAt:this.now(),gone:0};
  }
  list(conn){const p=this.hub.byConn.get(conn);if(!p)return;this.hub.send(conn,{t:'sk-lobbies',list:[...this.lobbies.values()].filter(s=>!s.private&&s.members.size).map(s=>this.info(s,false))});}
  create(conn,m){
    const p=this.hub.byConn.get(conn);if(!p)return {ok:false};const t=this.now();
    if(p.anonymous)return this.refuse(conn,'Multiplayer skirmish needs a registered account.');
    if(this.of(p))return this.refuse(conn,'Leave your current lobby first.');
    if(t-(p.lastSkCreate??-Infinity)<R.createEveryMs)return this.refuse(conn,'Wait a moment before opening another lobby.');
    if(this.lobbies.size>=R.maxLobbies)return this.refuse(conn,'Too many lobbies are open right now.');
    p.lastSkCreate=t;let id;do{id=crypto.randomBytes(6).toString('hex');}while(this.lobbies.has(id));
    const bal=cleanBalance(m.bal);
    const s={id,private:m.private,code:m.private?newCode():null,createdAt:t,owner:p.uid,mode:m.mode,size:m.size,opts:cleanOpts(m.opts),gun:bal.gun,bots:bal.bots,status:'lobby',
      members:new Set(),allowed:new Set([p.uid]),seats:new Map(),score:{west:0,east:0},flags:{west:null,east:null},ai:[],goAt:0,endsAt:0,loadBy:0,resultUntil:0,empty:{west:0,east:0},emptyAt:0,lastBots:0,winner:null,reason:'',from:new Map()};
    this.lobbies.set(id,s);this.enter(p,s);return {ok:true,id};
  }
  enter(p,s){
    s.from.set(p.uid,p.room.startsWith('sk:')?'district-interior':p.room);
    let seat=s.seats.get(p.uid);
    if(seat){seat.gone=0;seat.id=p.id;seat.name=p.name;seat.loaded=false;seat.alive=false;seat.respawnAt=0;}
    else{seat=this.seatFor(s,p);s.seats.set(p.uid,seat);}
    s.members.add(p.uid);s.emptyAt=0;if(!s.members.has(s.owner))s.owner=p.uid;this.move(p,'sk:'+s.id);this.sync(s);
  }
  join(conn,m){
    const p=this.hub.byConn.get(conn);if(!p)return {ok:false};const t=this.now(),NONE='That lobby is not available.';
    if(p.anonymous)return this.refuse(conn,'Multiplayer skirmish needs a registered account.');
    let s=null;
    if(m.code!==undefined){
      p.badSkCodes=(p.badSkCodes||[]).filter(x=>t-x<R.badCodeWindowMs);if(p.badSkCodes.length>=R.badCodes)return this.refuse(conn,'Too many wrong codes. Try again in a minute.');
      const code=String(m.code).toUpperCase().replace(/[^A-Z0-9]/g,'');
      s=CODE.test(code)?[...this.lobbies.values()].find(x=>x.private&&x.code===code&&t-x.createdAt<=R.codeMs)||null:null;
      if(!s){p.badSkCodes.push(t);return this.refuse(conn,'That code is not valid.');}
      s.allowed.add(p.uid);
    }else{s=this.lobbies.get(m.id)||null;if(!s||(s.private&&!s.allowed.has(p.uid)))return this.refuse(conn,NONE);}
    if(this.of(p)===s)return {ok:true,id:s.id};
    if(this.of(p))return this.refuse(conn,'Leave your current lobby first.');
    const back=s.seats.get(p.uid);   // someone who dropped out of a running match keeps their place for a while
    if(!back){
      if(s.members.size>=this.cap(s))return this.refuse(conn,'That lobby is full.');
      if(s.status==='loading')return this.refuse(conn,'That match is starting. Try again in a moment.');
    }
    this.enter(p,s);return {ok:true,id:s.id};
  }
  leave(conn){const p=this.hub.byConn.get(conn),s=this.of(p);if(!s)return {ok:false};const to=s.from.get(p.uid)||'district-interior';this.depart(p,false);this.move(p,to);return {ok:true};}
  /* A member is gone from its lobby (left, disconnected, kicked, moved elsewhere). `keep`: a dropped connection keeps its seat in a running match for a while. */
  depart(p,keep=true){
    const s=this.of(p);if(!s)return;
    s.members.delete(p.uid);s.from.delete(p.uid);
    const seat=s.seats.get(p.uid);
    if(seat){
      if(s.mode==='ctf')for(const team of TEAMS)if(s.flags[team]===seat.id){s.flags[team]=null;this.tell(s,{t:'sk-flag',team,carrier:null,why:'left'});}
      if(keep&&(s.status==='active'||s.status==='loading')){seat.gone=this.now();seat.alive=false;seat.loaded=false;}
      else s.seats.delete(p.uid);
    }
    if(!s.members.size){
      // the last player's connection dropped mid-match: the match waits for them (a network blip must not end it); nobody comes back -> tick() removes it
      if(keep&&seat&&seat.gone){s.emptyAt=this.now();return;}
      this.lobbies.delete(s.id);return;
    }
    if(s.owner===p.uid)s.owner=[...s.members][0];
    this.sync(s);
  }
  team(conn,m){
    const p=this.hub.byConn.get(conn),s=this.of(p);if(!s)return {ok:false};const seat=s.seats.get(p.uid);
    if(s.status!=='lobby')return this.refuse(conn,'Teams are fixed while a match is running.');
    if(s.mode==='coop'||seat.team===m.team)return {ok:true};
    if(this.teamCount(s,m.team)>=s.size)return this.refuse(conn,'That team is full.');
    seat.team=m.team;seat.ready=false;this.sync(s);return {ok:true};
  }
  ready(conn,m){const p=this.hub.byConn.get(conn),s=this.of(p);if(!s||s.status!=='lobby')return {ok:false};s.seats.get(p.uid).ready=m.on;this.sync(s);return {ok:true};}
  config(conn,m){
    const p=this.hub.byConn.get(conn),s=this.of(p);if(!s)return {ok:false};
    if(s.owner!==p.uid)return this.refuse(conn,'Only the host changes the match.');
    if(s.status!=='lobby')return this.refuse(conn,'The match is already running.');
    const cap=m.mode==='coop'?m.size:m.size*2;if(s.members.size>cap)return this.refuse(conn,'Too many players are here for that size.');
    s.mode=m.mode;s.size=m.size;s.opts=cleanOpts(m.opts);
    // a changed match is agreed again; teams are rebalanced only when they no longer fit
    const seats=this.here(s);for(const x of seats)x.ready=false;
    if(s.mode==='coop')for(const x of seats)x.team='west';
    else for(const team of TEAMS)while(this.teamCount(s,team)>s.size){const x=seats.filter(y=>y.team===team).pop();x.team=other(team);}
    this.sync(s);return {ok:true};
  }
  start(conn){
    const p=this.hub.byConn.get(conn),s=this.of(p);if(!s)return {ok:false};const t=this.now();
    if(s.owner!==p.uid)return this.refuse(conn,'Only the host starts the match.');
    if(s.status!=='lobby')return this.refuse(conn,'The match is already running.');
    const seats=this.here(s);
    if(seats.some(x=>x.uid!==s.owner&&!x.ready))return this.refuse(conn,'Everyone has to be ready first.');
    if(s.mode!=='coop'&&TEAMS.some(team=>!seats.some(x=>x.team===team)))return this.refuse(conn,'Each team needs at least one player.');
    s.status='loading';s.loadBy=t+R.loadMs;s.goAt=0;s.endsAt=0;s.score={west:0,east:0};s.flags={west:null,east:null};s.winner=null;s.reason='';s.empty={west:0,east:0};
    for(const x of s.seats.values()){x.loaded=false;x.alive=false;x.hp=0;x.kills=0;x.deaths=0;x.respawnAt=0;x.shieldUntil=0;x.lastShot=-Infinity;x.shots=[];}
    s.ai=[];
    if(s.mode==='coop'){const n=Math.min(R.maxBots,2+2*seats.length),hp=s.bots[s.opts.difficulty].health;for(let i=0;i<n;i++){const at=botStart(i);s.ai.push({id:i,x:at.x,z:at.z,yaw:-Math.PI/2,st:0,hp,max:hp,dead:false,lastHit:-Infinity});}}
    this.sync(s);return {ok:true};
  }
  loaded(conn){
    const p=this.hub.byConn.get(conn),s=this.of(p);if(!s||(s.status!=='loading'&&s.status!=='active'))return {ok:false};
    const seat=s.seats.get(p.uid);if(seat.loaded)return {ok:true};seat.loaded=true;
    if(s.status==='active'){seat.respawnAt=this.now()+1500;this.sync(s);}   // came in (or back) while the match runs
    this.tick();return {ok:true};
  }
  again(conn){const p=this.hub.byConn.get(conn),s=this.of(p);if(!s||s.owner!==p.uid||s.status!=='ended')return {ok:false};this.reset(s);return {ok:true};}
  reset(s){s.status='lobby';s.resultUntil=0;s.goAt=0;s.endsAt=0;s.ai=[];for(const [uid,x] of [...s.seats])if(x.gone)s.seats.delete(uid);else{x.ready=false;x.loaded=false;x.alive=false;}this.sync(s);}
  spawn(s,seat){
    const p=this.hub.peers.get(seat.uid);if(!p)return;const t=this.now();
    const slot=[...s.seats.values()].filter(x=>x.team===seat.team).indexOf(seat),at=spawnPoint(seat.team,Math.max(0,slot));
    seat.alive=true;seat.hp=s.gun.health;seat.respawnAt=0;seat.shieldUntil=Math.max(t,s.goAt)+R.shieldMs;   // at the start the protection runs from GO, not from the countdown
    p.x=at.x;p.z=at.z;p.yaw=at.yaw;p.lastSnap=-Infinity;p.lastMove=t;   // the jump to the base is the hub's own: never counted as moving too fast
    this.tell(s,{t:'sk-spawn',id:seat.id,x:at.x,z:at.z,yaw:at.yaw,hp:seat.hp,shieldUntil:seat.shieldUntil});
  }
  go(s){
    const t=this.now();s.status='active';s.goAt=t+R.countdownMs;s.endsAt=s.mode==='coop'?0:s.goAt+s.opts.minutes*60000;
    this.sync(s);for(const x of this.here(s))if(x.loaded)this.spawn(s,x);
  }
  finish(s,winner,reason){
    if(s.status!=='active')return;const t=this.now();
    s.status='ended';s.winner=winner;s.reason=reason;s.resultUntil=t+R.resultMs;for(const x of s.seats.values())x.alive=false;
    this.tell(s,{t:'sk-end',winner,reason,score:s.score,mode:s.mode,members:[...s.seats.values()].map(x=>({id:x.id,name:x.name,team:x.team,kills:x.kills,deaths:x.deaths}))});
    this.sync(s);
  }
  /* Everything that happens because time passed. Called by the transport a few times a second and before each message of this family. */
  tick(){
    const t=this.now();
    for(const s of [...this.lobbies.values()]){
      if(!s.members.size){if(t-(s.emptyAt||0)>R.rejoinMs)this.lobbies.delete(s.id);continue;}   // waiting for a dropped player: nothing moves on meanwhile
      if(s.status==='loading'){const seats=this.here(s);if(seats.length&&(seats.every(x=>x.loaded)||t>=s.loadBy))this.go(s);continue;}
      if(s.status==='ended'){if(t>=s.resultUntil)this.reset(s);continue;}
      if(s.status!=='active')continue;
      for(const [uid,x] of [...s.seats])if(x.gone&&t-x.gone>R.rejoinMs)s.seats.delete(uid);
      for(const x of this.here(s))if(!x.alive&&x.loaded&&x.respawnAt&&t>=x.respawnAt)this.spawn(s,x);
      if(s.mode!=='coop'){
        for(const team of TEAMS){const present=this.here(s).some(x=>x.team===team);if(present)s.empty[team]=0;else if(!s.empty[team])s.empty[team]=t;}
        const gone=TEAMS.find(team=>s.empty[team]&&t-s.empty[team]>=R.forfeitMs);
        if(gone){this.finish(s,other(gone),'The other team left the match.');continue;}
        if(t>=s.endsAt){const w=s.score.west,e=s.score.east;this.finish(s,w===e?'draw':w>e?'west':'east','Time is up.');continue;}
      }
    }
  }
  /* Is this seat's shot plausible right now? The trigger cannot be pulled faster than the gun cycles, nor more often than a magazine and a reload allow. */
  mayFire(s,seat,t){
    if(!seat.alive||s.status!=='active'||t<s.goAt)return false;
    if(t-seat.lastShot<s.gun.cooldown*1000*.7)return false;
    const window=(s.gun.magazine*s.gun.cooldown+s.gun.reload)*1000*.85;seat.shots=seat.shots.filter(x=>t-x<window);
    if(seat.shots.length>=s.gun.magazine+1)return false;
    seat.lastShot=t;seat.shots.push(t);return true;
  }
  hurt(s,seat,damage,by){
    seat.hp=Math.max(0,seat.hp-damage);
    if(seat.hp>0){this.tell(s,{t:'sk-hp',id:seat.id,hp:seat.hp,by:by.id??null,bot:by.bot??null});return;}
    const t=this.now();seat.alive=false;seat.deaths++;seat.respawnAt=t+(s.mode==='coop'?R.coopRespawnMs:R.respawnMs);
    if(by.seat){by.seat.kills++;if(s.mode==='team')s.score[by.seat.team]++;}
    if(s.mode==='ctf')for(const team of TEAMS)if(s.flags[team]===seat.id){s.flags[team]=null;this.tell(s,{t:'sk-flag',team,carrier:null,why:'dropped'});}
    this.tell(s,{t:'sk-kill',id:seat.id,by:by.id??null,bot:by.bot??null,respawnAt:seat.respawnAt,score:s.score});
    if(s.mode==='team'&&by.seat&&s.score[by.seat.team]>=s.opts.kills)this.finish(s,by.seat.team,'Kill target reached.');
    else if(s.mode==='coop'&&!this.here(s).some(x=>x.alive))this.finish(s,'ai','The whole squad went down.');
  }
  /* "I fired" (always relayed, so the others hear it), optionally "and it was on this player / this AI" (checked here). */
  shot(conn,m){
    const p=this.hub.byConn.get(conn),s=this.of(p);if(!s)return {ok:false};const seat=s.seats.get(p.uid),t=this.now();
    if(!this.mayFire(s,seat,t))return {ok:false,reason:'rate'};
    this.hub.broadcast(p.room,{t:'sk-shot',id:p.id},p.id);
    const far=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)>R.range+R.rangeSlack,damage=m.aim?s.gun.aimDamage:s.gun.damage;
    if(m.target!==undefined){
      if(s.mode==='coop')return {ok:false,reason:'friendly'};
      const victim=[...s.seats.values()].find(x=>x.id===m.target),q=victim&&this.hub.peers.get(victim.uid);
      if(!victim||!q||victim.gone||!victim.alive||victim.team===seat.team)return {ok:false,reason:'target'};
      if(t<victim.shieldUntil)return {ok:false,reason:'shield'};
      if(far(p,q)||!lineClear(p,q))return {ok:false,reason:'line'};
      this.hurt(s,victim,damage,{id:seat.id,seat});return {ok:true,hit:true};
    }
    if(m.bot!==undefined){
      const b=s.mode==='coop'?s.ai[m.bot]:null;if(!b||b.dead)return {ok:false,reason:'target'};
      if(far(p,b)||!lineClear(p,b))return {ok:false,reason:'line'};
      b.hp=Math.max(0,b.hp-damage);if(b.hp<=0){b.dead=true;seat.kills++;s.score.west++;}
      this.tell(s,{t:'sk-bot',id:b.id,hp:b.hp,dead:b.dead,by:seat.id,score:s.score});
      if(s.ai.every(x=>x.dead))this.finish(s,'players','Every hostile is down.');
      return {ok:true,hit:true};
    }
    return {ok:true};
  }
  /* The host's game reports where the AI stands (co-op). Relayed to the other members; never trusted for health. */
  botsMoved(conn,m){
    const p=this.hub.byConn.get(conn),s=this.of(p);if(!s||s.mode!=='coop'||s.status!=='active'||s.owner!==p.uid)return {ok:false};const t=this.now();
    const bx=ARENA.bounds[0]+4,bz=ARENA.bounds[1]+4;
    for(const [id,x,z,yaw,st] of m.b){const b=s.ai[id];if(!b||b.dead||Math.abs(x)>bx||Math.abs(z)>bz)continue;b.x=x;b.z=z;b.yaw=yaw;b.st=st;}
    if(t-s.lastBots<R.botsRelayMs)return {ok:true,dropped:true};s.lastBots=t;
    this.hub.broadcast(p.room,{t:'sk-bots',b:s.ai.filter(b=>!b.dead).map(b=>[b.id,b.x,b.z,b.yaw,b.st])},p.id);return {ok:true};
  }
  /* The host's game says an AI's shot was on a player (co-op). Checked like a player's shot: that AI alive, its rate of fire, range and line. */
  botHit(conn,m){
    const p=this.hub.byConn.get(conn),s=this.of(p);if(!s||s.mode!=='coop'||s.status!=='active'||s.owner!==p.uid)return {ok:false};const t=this.now();
    if(t<s.goAt)return {ok:false};
    const b=s.ai[m.bot],cfg=s.bots[s.opts.difficulty],victim=[...s.seats.values()].find(x=>x.id===m.target),q=victim&&this.hub.peers.get(victim.uid);
    if(!b||b.dead||!victim||!q||victim.gone||!victim.alive)return {ok:false,reason:'target'};
    if(t-b.lastHit<cfg.reaction*1000*.6)return {ok:false,reason:'rate'};
    if(t<victim.shieldUntil)return {ok:false,reason:'shield'};
    if(Math.hypot(q.x-b.x,q.z-b.z)>cfg.detectRange*1.2+R.rangeSlack||!lineClear(b,q))return {ok:false,reason:'line'};
    b.lastHit=t;this.hurt(s,victim,cfg.damage,{bot:b.id});return {ok:true};
  }
  /* Capture the flag: take the other team's flag at its base, bring it to your own. The hub checks where the player stands (its own record of their position). */
  flag(conn,m){
    const p=this.hub.byConn.get(conn),s=this.of(p);if(!s||s.mode!=='ctf'||s.status!=='active')return {ok:false};const seat=s.seats.get(p.uid),t=this.now();
    if(!seat.alive||t<s.goAt)return {ok:false};
    const near=team=>Math.hypot(p.x-ARENA[team][0],p.z-ARENA[team][1])<=R.baseRadius,theirs=other(seat.team);
    if(m.act==='take'){
      if(s.flags[theirs]||!near(theirs))return {ok:false,reason:'not there'};
      s.flags[theirs]=seat.id;this.tell(s,{t:'sk-flag',team:theirs,carrier:seat.id,why:'taken'});return {ok:true};
    }
    if(s.flags[theirs]!==seat.id||!near(seat.team))return {ok:false,reason:'not there'};
    s.flags[theirs]=null;s.score[seat.team]++;
    this.tell(s,{t:'sk-flag',team:theirs,carrier:null,why:'captured',by:seat.id,score:s.score});
    if(s.score[seat.team]>=s.opts.caps)this.finish(s,seat.team,'Flag target reached.');
    return {ok:true};
  }
  /* One message of this family from a joined connection. */
  handle(conn,m){
    // at most R.perSecond messages of this family a second from one connection; the rest are dropped (a match needs about 15)
    const who=this.hub.byConn.get(conn);if(who){const t=this.now();if(t-(who.skAt??-Infinity)>=1000){who.skAt=t;who.skCount=0;}if(++who.skCount>R.perSecond)return {ok:false,reason:'flood'};}
    this.tick();
    switch(m.t){
      case 'sk-list':return this.list(conn);
      case 'sk-create':return this.create(conn,m);
      case 'sk-join':return this.join(conn,m);
      case 'sk-leave':return this.leave(conn);
      case 'sk-team':return this.team(conn,m);
      case 'sk-ready':return this.ready(conn,m);
      case 'sk-config':return this.config(conn,m);
      case 'sk-start':return this.start(conn);
      case 'sk-loaded':return this.loaded(conn);
      case 'sk-again':return this.again(conn);
      case 'sk-shot':return this.shot(conn,m);
      case 'sk-bots':return this.botsMoved(conn,m);
      case 'sk-bot-hit':return this.botHit(conn,m);
      case 'sk-flag':return this.flag(conn,m);
    }
  }
}
module.exports={Skirmish,parse,cleanOpts,cleanBalance,lineClear,spawnPoint,botStart,RULES:R,ARENA,DEFAULTS:RULES_FILE};
