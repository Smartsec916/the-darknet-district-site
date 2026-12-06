/* Multiplayer skirmish: the lobby screens, and the glue between the hub's messages and the match (BROWSER ONLY; phones never download this script).
   The owner approved multiplayer skirmish lobbies (docs/development/NPC_ADVANCED_INTERACTIONS_HANDOFF.md) and asked for playable matches on 3 Dec 2026.
   Plain words: docs/development/MULTIPLAYER_SKIRMISH.md.

   Three files, three jobs:
     tools/district-hub/skirmish.cjs   the hub: lobbies, and EVERY result (damage, health, kills, respawns, flags, score, the winner);
     void-runner/skirmish.js (NET)     the match in this game: the arena, the gun, movement, the co-op AI's movement; it reports shots and shows what the hub decided;
     this file                         the lobby (list, create, join by code, teams, ready, the host's settings, chat), and passing messages between the two.
   The connection is the District's own (remote-players.js): the same sign-in, the same hub, no second socket. Nothing here writes the campaign or a save.

   The pure helpers at the top (text, checks) also load in Node for tests. */
(function(root){
 'use strict';
 const MODES={team:{name:'TEAM BATTLE',blurb:'West against East. A takedown is a point; first to the target, or ahead when the clock runs out.'},
  ctf:{name:'CAPTURE THE FLAG',blurb:'Take the other team\'s flag from its base (F) and carry it to your own.'},
  coop:{name:'CO-OP · HOLD THE CROSSING',blurb:'Everyone on one squad against the East team\'s AI. Clear them all; the squad loses if everyone is down at once.'}};
 const CHOICES={size:[1,2,3,4],kills:[5,10,15,20,30],minutes:[3,5,8,10,15],caps:[1,3,5],difficulty:['easy','normal','hard']};
 const TEAM={west:{name:'WEST',colour:'#33ccff'},east:{name:'EAST',colour:'#ff446e'}};
 const other=t=>t==='west'?'east':'west';
 const esc=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const clock=ms=>{const s=Math.max(0,Math.ceil(ms/1000));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');};
 /* What a lobby is, in one line (the list, the lobby's heading). */
 function summary(l){const m=MODES[l.mode]||MODES.team,o=l.opts||{};
  return m.name+' · '+(l.mode==='coop'?'up to '+l.size+' player'+(l.size===1?'':'s')+' · '+String(o.difficulty||'normal').toUpperCase():l.size+' v '+l.size+' · '+(l.mode==='ctf'?'first to '+o.caps+' flag'+(o.caps===1?'':'s'):'first to '+o.kills)+' · '+o.minutes+' min');}
 /* Why the host cannot start yet ('' when they can): the hub's own conditions, said before the button is pressed. */
 function startBlock(l,meId){
  if(!l||l.status!=='lobby')return 'The match is already running.';
  if(l.host!==meId)return 'Only the host starts the match.';
  const here=l.members.filter(m=>m.here);
  if(here.some(m=>m.id!==l.host&&!m.ready))return 'Waiting for everyone to press READY.';
  if(l.mode!=='coop'&&['west','east'].some(t=>!here.some(m=>m.team===t)))return 'Each team needs at least one player.';
  return '';
 }
 /* The Combat Balance values this game runs with, in the shape the hub accepts (it clamps them). */
 function balanceOut(b){const r=v=>Math.round(v*1000)/1000,g=b?.gun||{},e=b?.enemy||{},out={};
  for(const [k,v] of [['damage',g.damage],['aimDamage',g.aimDamage],['cooldown',g.cooldown],['magazine',g.magazine],['reload',g.reload],['health',g.health],['enemyDamage',e.damage],['enemyAccuracy',e.accuracy],['enemyReaction',e.reaction],['enemySpeed',e.speed],['enemyHealth',e.health]])if(typeof v==='number'&&Number.isFinite(v)&&v>0)out[k]=r(v);
  return out;}
 /* The result screen's heading for this player. */
 function verdict(end,myTeam){
  if(end.mode==='coop')return end.winner==='players'?'SQUAD WINS':'SQUAD DOWN';
  if(end.winner==='draw')return 'DRAW';
  return (end.winner===myTeam?'VICTORY':'DEFEAT')+' · '+TEAM[end.winner].name+' TEAM WINS';
 }
 const pure={MODES,CHOICES,TEAM,summary,startBlock,balanceOut,verdict,clock};
 if(typeof module!=='undefined'&&module.exports){module.exports=pure;return;}
 if(typeof document==='undefined')return;

 let rp=null,off=null,offChat=null,view='closed',lobby=null,list=[],note='',loading=false,wantId=null,ticker=0,pollAt=0,lastCap=0,end=null;
 const form={mode:'team',size:2,private:false,kills:10,minutes:8,caps:3,difficulty:'normal'};
 const SK=()=>root.VoidSkirmish,N=()=>root.VoidSkirmish?.net;
 let lastTeam='west';
 const me=()=>rp?.me||'',seat=id=>lobby?.members.find(m=>m.id===(id||me()))||null,myTeam=()=>{const t=seat()?.team;if(t)lastTeam=t;return lastTeam;};   // the last known team holds while the connection is away
 const now=()=>rp?.serverNow?.()??Date.now();
 const send=m=>!!rp?.skirmish.send(m);
 const base=team=>{const A=root.VoidVillageArena,p=team==='east'?A.posts[0].enemies[0]:[A.layout.spawn[0],A.layout.spawn[2]];return {x:p[0],z:p[1],yaw:team==='east'?-Math.PI/2:Math.PI/2};};
 const nameOf=id=>id===me()?'You':(seat(id)?.name||'A player');

 // ---- what the match asks of this file (skirmish.js NET hooks) ----
 const hooks={
  me,isHost:()=>!!lobby&&lobby.host===me(),
  peer:id=>rp?.skirmish.peer(id)||null,
  others(){if(!lobby)return [];const mine=myTeam();return lobby.members.filter(m=>m.id!==me()&&m.here).map(m=>{const p=rp.skirmish.peer(m.id);return {id:m.id,team:m.team,enemy:lobby.mode!=='coop'&&m.team!==mine,alive:!!m.alive,x:p?p.x:0,z:p?p.z:0,node:p?p.node:null};});},
  shot(aim,player,bot){send({t:'sk-shot',aim:!!aim,...(player?{target:player}:Number.isInteger(bot)?{bot}:{})});},
  bots(b){if(b.length)send({t:'sk-bots',b});},
  botHit(bot,target){send({t:'sk-bot-hit',bot,target});},
  flag(){if(!lobby||lobby.mode!=='ctf')return;send({t:'sk-flag',act:lobby.flags[other(myTeam())]===me()?'cap':'take'});},
  badge(){const t=TEAM[myTeam()],coop=(lobby?.mode||N()?.match?.net.mode)==='coop';return [coop?'SQUAD':t.name+' TEAM',t.colour];},
  line(s){
   if(!lobby)return 'CONNECTION LOST · RECONNECTING…';
   const t=now(),mine=seat();
   if(lobby.status==='loading'||(lobby.goAt&&t<lobby.goAt&&!mine?.alive))return 'WAITING FOR THE OTHER PLAYERS…';
   if(lobby.goAt&&t<lobby.goAt)return 'MATCH STARTS IN '+Math.ceil((lobby.goAt-t)/1000);
   const downLine=s.down?(mine&&!mine.deaths?'JOINING THE MATCH…':mine?.respawnAt?'DOWN · BACK IN '+Math.max(1,Math.ceil((mine.respawnAt-t)/1000)):'DOWN')+' · ':'';
   if(lobby.mode==='coop'){const up=lobby.members.filter(m=>m.here&&m.alive).length,all=lobby.members.filter(m=>m.here).length;return downLine+s.enemies.filter(e=>!e.dead).length+' HOSTILES LEFT · SQUAD '+up+' / '+all+' UP';}
   const sc=lobby.score||{west:0,east:0},score='<span style="color:'+TEAM.west.colour+'">WEST '+sc.west+'</span> · <span style="color:'+TEAM.east.colour+'">EAST '+sc.east+'</span> · FIRST TO '+(lobby.mode==='ctf'?lobby.opts.caps:lobby.opts.kills)+(lobby.endsAt?' · '+clock(lobby.endsAt-t):'');
   if(lobby.mode!=='ctf')return downLine+score;
   const theirs=other(myTeam()),carrying=lobby.flags[theirs]===me(),p=s.player,to=base(carrying?myTeam():theirs),d=Math.hypot(p.x-to.x,p.z-to.z),dist=root.VoidUnits?root.VoidUnits.fmtDist(d).toUpperCase():Math.round(d)+' M';
   const hint=carrying?'YOU HAVE THE FLAG · RETURN TO '+TEAM[myTeam()].name+' BASE · '+dist:lobby.flags[theirs]?esc(nameOf(lobby.flags[theirs]).toUpperCase())+' HAS THEIR FLAG':d<=2.5?'[F] TAKE THE '+TEAM[theirs].name+' FLAG':'TAKE THE '+TEAM[theirs].name+' FLAG · '+dist;
   return downLine+score+'<br>'+hint+(lobby.flags[myTeam()]?' · YOUR FLAG IS TAKEN':'');
  }
 };
 // While the skirmish screens are open: keeps the District connection (also from the main menu), and in a match says where I stand and who is drawn.
 const bridge={
  pos(){const s=N()?.match;if(!s||s.down||s.status!=='active')return null;const p=s.player;return [p.x,p.z,p.yaw,undefined,p.crouched];},
  draws:()=>!!N()?.active,
  shown:id=>!!seat(id)?.alive
 };

 // ---- screens ----
 // pick: one of several options (says which is chosen); act: something that happens
 const pick=(label,action,on,disabled=false)=>'<button data-action="'+action+'" class="'+(on?'':'quiet')+'" aria-pressed="'+(on?'true':'false')+'"'+(disabled?' disabled':'')+'>'+label+'</button>';
 const act=(label,action,primary,disabled=false)=>'<button data-action="'+action+'" class="'+(primary?'':'quiet')+'"'+(disabled?' disabled':'')+'>'+label+'</button>';
 function options(prefix,o,canEdit){
  const row=(title,key,values,label=v=>v)=>'<h2>'+title+'</h2><div class="skirmish-choices">'+values.map(v=>pick(String(label(v)).toUpperCase(),prefix+key+':'+v,o[key]===v,!canEdit)).join('')+'</div>';
  let h='<h2>MODE</h2><div class="skirmish-choices">'+Object.entries(MODES).map(([id,m])=>pick(m.name,prefix+'mode:'+id,o.mode===id,!canEdit)).join('')+'</div><p class="fine">'+esc(MODES[o.mode].blurb)+'</p>';
  h+=row(o.mode==='coop'?'SQUAD SIZE':'PLAYERS PER TEAM','size',CHOICES.size);
  if(o.mode==='team')h+=row('TAKEDOWNS TO WIN','kills',CHOICES.kills);
  if(o.mode==='ctf')h+=row('FLAGS TO WIN','caps',CHOICES.caps);
  if(o.mode!=='coop')h+=row('TIME LIMIT','minutes',CHOICES.minutes,v=>v+' min');
  if(o.mode==='coop')h+=row('ENEMY DIFFICULTY','difficulty',CHOICES.difficulty);
  return h;
 }
 function statusLine(){
  const a=root.VoidAccount;
  if(!rp)return 'Multiplayer is switched off (Settings › Multiplayer test) or is not available on this page.';
  if(rp.skirmish.available)return '';
  if(!a?.user&&!/^(localhost|127\.0\.0\.1)$/.test(root.location.hostname))return 'Sign in to play with other players (main menu › SIGN IN). Solo skirmish needs no account.';
  if(a?.user?.isAnonymous)return 'Multiplayer skirmish needs an account secured with an email or Google.';
  const st=rp.status;
  if(st==='in')return 'This server does not offer multiplayer skirmish yet.';
  if(st==='waking the server')return 'Waking the multiplayer server. It sleeps when nobody is playing; this can take about a minute…';
  if(/handle|character/.test(st))return 'Choose your District handle and save a character first (main menu › ACCOUNT / CLOUD SAVES).';
  if(st==='off'||st==='connecting'||st==='checking account')return 'Connecting to the multiplayer server…';
  return 'Not connected ('+esc(st)+'). Trying again…';
 }
 function chatHtml(){
  const C=root.VoidDistrictChat,lines=(C?.lines||[]).filter(l=>l.kind!=='sys').slice(-6);
  return '<h2>LOBBY CHAT</h2><div class="skirmish-chat" aria-live="polite">'+(lines.length?lines.map(l=>'<p><b>'+esc(l.kind==='me'?'You':l.name)+'</b> '+esc(l.text)+'</p>').join(''):'<p class="fine">Only the players in this lobby read this.</p>')+'</div>'
   +(rp?.features?.chat?'<div class="skirmish-code"><input id="sk-net-chat" maxlength="200" autocomplete="off" placeholder="Say something to the lobby (no links)"><button data-action="sk-net-say" class="quiet">SEND</button></div>':'');
 }
 function browseHtml(){
  const st=statusLine(),ready=!st;
  let h='<section class="settings-panel skirmish-menu skirmish-net"><p class="menu-kicker">THE DARKNET DISTRICT / MULTIPLAYER SIMULATION</p><h1 tabindex="-1">MULTIPLAYER SKIRMISH</h1><p>Cinderwash Crossing, with other players. Match resources and damage are temporary; campaign progress, credits and equipment are untouched.</p>';
  if(st)h+='<p class="skirmish-location" role="status">'+st+'</p>';
  if(note)h+='<p class="skirmish-note" role="alert">'+esc(note)+'</p>';
  if(ready){
   h+='<h2>OPEN LOBBIES</h2>'+(list.length?list.map(l=>'<div class="skirmish-lobby-row"><span><b>'+esc(l.hostName||'A player')+'</b> · '+esc(summary(l))+' · '+l.count+' / '+l.cap+(l.status==='lobby'?'':' · MATCH RUNNING')+'</span>'+act('JOIN','sk-net-join:'+l.id,true,l.count>=l.cap)+'</div>').join(''):'<p class="fine">No public lobby is open right now. Create one: other players can then join you.</p>')
    +'<div class="skirmish-choices">'+act('REFRESH','sk-net-refresh',false)+'</div>'
    +'<h2>JOIN WITH AN INVITE CODE</h2><div class="skirmish-code"><input id="sk-net-code" maxlength="12" autocomplete="off" spellcheck="false" placeholder="8-character code" aria-label="Invite code"><button data-action="sk-net-code" class="quiet">JOIN</button></div>'
    +'<h1 class="skirmish-sub">CREATE A LOBBY</h1>'+options('sk-net-f-',form,true)
    +'<h2>WHO CAN JOIN</h2><div class="skirmish-choices">'+pick('PUBLIC · LISTED','sk-net-f-private:0',!form.private)+pick('PRIVATE · INVITE CODE','sk-net-f-private:1',form.private)+'</div>'
    +'<div class="skirmish-choices">'+act('CREATE LOBBY','sk-net-create',true)+'</div>';
  }
  return h+'<div class="skirmish-choices">'+act('BACK','sk-net-back',false)+'</div></section>';
 }
 function lobbyHtml(){
  const l=lobby,host=l.host===me(),mine=seat(),block=startBlock(l,me()),running=l.status!=='lobby';
  const names=team=>{const rows=l.members.filter(m=>m.here&&(l.mode==='coop'||m.team===team));return rows.length?rows.map(m=>'<li>'+esc(m.name)+(m.id===me()?' (you)':'')+(m.id===l.host?' · HOST':'')+(m.id===l.host||m.ready?' · <span class="ok">READY</span>':' · not ready')+'</li>').join(''):'<li class="fine">empty</li>';};
  let h='<section class="settings-panel skirmish-menu skirmish-net"><p class="menu-kicker">THE DARKNET DISTRICT / MULTIPLAYER SIMULATION · LOBBY</p><h1 tabindex="-1">'+MODES[l.mode].name+'</h1><p class="skirmish-location">CINDERWASH CROSSING · '+esc(summary(l).split(' · ').slice(1).join(' · ').toUpperCase())+'</p>';
  if(l.private)h+='<p class="skirmish-invite">INVITE CODE <b>'+esc(l.code||'')+'</b> · give it to the players you want here. It works for 30 minutes.</p>';
  if(note)h+='<p class="skirmish-note" role="alert">'+esc(note)+'</p>';
  if(running)h+='<p class="skirmish-location" role="status">'+(l.status==='ended'?'The last match is over. '+(host?'Open the lobby again for another.':'The host can open the lobby again.'):'A match is running.')+'</p>';
  h+=l.mode==='coop'?'<h2>SQUAD · '+l.count+' / '+l.cap+'</h2><ul class="skirmish-roster">'+names('west')+'</ul>'
   :'<div class="skirmish-teams"><div><h2 style="color:'+TEAM.west.colour+'">WEST TEAM</h2><ul class="skirmish-roster">'+names('west')+'</ul></div><div><h2 style="color:'+TEAM.east.colour+'">EAST TEAM</h2><ul class="skirmish-roster">'+names('east')+'</ul></div></div>';
  if(!running){
   h+='<div class="skirmish-choices">'+(l.mode!=='coop'?act('SWITCH TO '+TEAM[other(mine.team)].name,'sk-net-team',false):'')+(host?'':act(mine.ready?'READY ✓ · PRESS TO UNDO':'PRESS WHEN READY','sk-net-ready',!mine.ready))+'</div>';
   h+=host?options('sk-net-c-',{mode:l.mode,size:l.size,...l.opts},true)+'<div class="skirmish-choices">'+act('START MATCH','sk-net-start',true,!!block)+'</div>'+(block?'<p class="fine">'+esc(block)+'</p>':'')
    :'<p class="fine">The host sets the match and starts it when everyone is ready.</p>';
  }else if(host&&l.status==='ended')h+='<div class="skirmish-choices">'+act('OPEN THE LOBBY AGAIN','sk-net-again',true)+'</div>';
  return h+chatHtml()+'<div class="skirmish-choices">'+act('LEAVE LOBBY','sk-net-leave',false)+'</div></section>';
 }
 function render(){
  if(view!=='browse'&&view!=='lobby')return;
  const keep={};for(const el of document.querySelectorAll('#sk-net-code,#sk-net-chat'))keep[el.id]={v:el.value,f:document.activeElement===el};
  const top=document.querySelector('.skirmish-net')?.scrollTop||0,page=document.scrollingElement?.scrollTop||0;
  menuShell('skirmish-net',view==='lobby'&&lobby?lobbyHtml():browseHtml());
  for(const [id,k] of Object.entries(keep)){const el=document.getElementById(id);if(el){el.value=k.v;if(k.f)el.focus({preventScroll:true});}}
  const sec=document.querySelector('.skirmish-net');if(sec)sec.scrollTop=top;if(document.scrollingElement)document.scrollingElement.scrollTop=page;
 }

 // ---- the match ----
 function beginMatch(){
  if(loading||N()?.active||!lobby)return;loading=true;end=null;const l=lobby;
  SK().startNet({mode:l.mode,gun:l.gun,bot:l.bot,ai:l.ai||[],base:base(myTeam()),hooks})
   .then(ok=>{loading=false;if(!ok)return;view='match';send({t:'sk-loaded'});if(lobby?.flags)N().flags(lobby.flags);N().refresh();})
   .catch(e=>{loading=false;note='The arena could not be loaded ('+(e?.message||'unknown reason')+').';leave();});
 }
 function closeMatch(){let m='';try{m=mode;}catch{}if(N()?.active||m==='skirmish-result'||m==='skirmish-loading')SK().end();loading=false;try{VoidMenu.returnTo=null;}catch{}}
 function showResult(){
  if(!end||!N()?.active)return;const mine=myTeam();
  const rows=[...end.members].sort((a,b)=>b.kills-a.kills).map(m=>'<tr><td'+(end.mode==='coop'?'':' style="color:'+TEAM[m.team].colour+'"')+'>'+esc(m.name)+(m.id===me()?' (you)':'')+'</td><td>'+m.kills+'</td><td>'+m.deaths+'</td></tr>').join('');
  N().result(verdict(end,mine),'<p>'+esc(end.reason||'')+(end.mode==='coop'?'':' West '+end.score.west+' · East '+end.score.east+'.')+'</p><table class="skirmish-scores"><thead><tr><th>PLAYER</th><th>TAKEDOWNS</th><th>DOWN</th></tr></thead><tbody>'+rows+'</tbody></table><p>Campaign progress, credits and equipment are unchanged.</p>',
   button('RETURN TO LOBBY','sk-net-lobby')+button('LEAVE','sk-net-leave',true));
 }
 function tick(){
  if(view==='closed')return;const t=performance.now();
  if(view==='browse'&&rp&&t-pollAt>3000){pollAt=t;if(rp.skirmish.available)send({t:'sk-list'});render();}
  const s=N()?.match;if(!s||!lobby)return;
  N().freeze(lobby.status!=='active'||now()<lobby.goAt);
  // carrying their flag at my own base: the capture is asked for at once (the hub checks where I stand)
  if(lobby.mode==='ctf'&&!s.down&&lobby.flags[other(myTeam())]===me()){const b=base(myTeam());if(Math.hypot(s.player.x-b.x,s.player.z-b.z)<=2.5&&t-lastCap>600){lastCap=t;send({t:'sk-flag',act:'cap'});}}
 }

 // ---- what the hub says ----
 function onHub(m){
  if(view==='closed')return;
  switch(m.t){
   case 'sk-online':if(wantId)send({t:'sk-join',id:wantId});else if(view==='browse'){send({t:'sk-list'});render();}break;
   case 'sk-offline':lobby=null;N()?.freeze(true);N()?.note('Connection lost. Reconnecting…',8);if(view==='lobby'){view='browse';note='The connection was lost. Your lobby is rejoined when it is back.';}render();break;
   case 'sk-lobbies':list=Array.isArray(m.list)?m.list.slice(0,30):[];if(view==='browse')render();break;
   case 'sk-refused':note=String(m.reason||'Refused.').slice(0,160);
    if(wantId&&!lobby){wantId=null;if(view==='match'){closeMatch();view='browse';pollAt=0;note='Your match is no longer running ('+note+')';}}   // I was coming back to a match that ended while I was away
    N()?.note(note);render();break;
   case 'sk-room':
    lobby=m.lobby||null;
    if(!lobby){wantId=null;closeMatch();view='browse';pollAt=0;render();break;}
    wantId=lobby.id;note='';
    if(N()?.active&&lobby.status==='lobby'){closeMatch();view='lobby';render();}   // the match ended while I was away
    else if(N()?.active){send({t:'sk-loaded'});view='match';}   // back in a match I was already playing (a reconnect)
    else if(lobby.status==='loading'||lobby.status==='active'){view='match';beginMatch();}
    else{view='lobby';render();}
    break;
   case 'sk-lobby':{
    const was=lobby?.status;lobby=m.lobby;if(lobby.flags)N()?.flags(lobby.flags);
    if((lobby.status==='loading'||lobby.status==='active')&&!N()?.active&&!loading){view='match';beginMatch();}
    else if(lobby.status==='lobby'&&was!=='lobby'&&view==='match'){closeMatch();view='lobby';}   // the result screen has run its time, or the host opened the lobby again
    if(view==='lobby')render();else N()?.refresh();
    break;}
   case 'sk-spawn':{const x=seat(m.id);if(x){x.alive=true;x.hp=m.hp;x.shieldUntil=m.shieldUntil;x.respawnAt=0;}if(m.id===me())N()?.spawn(m.x,m.z,m.yaw,m.hp);else rp.skirmish.jump(m.id,m.x,m.z,m.yaw);break;}
   case 'sk-hp':{const x=seat(m.id);if(x)x.hp=m.hp;if(m.id===me())N()?.health(m.hp);break;}
   case 'sk-kill':{const x=seat(m.id);if(x){x.alive=false;x.hp=0;x.deaths++;x.respawnAt=m.respawnAt;}const by=m.by?seat(m.by):null;if(by)by.kills++;if(lobby&&m.score)lobby.score=m.score;
    if(m.id===me())N()?.down();N()?.note(m.by?(m.id===me()?nameOf(m.by)+' took you down.':nameOf(m.by)+' took down '+nameOf(m.id)+'.'):(m.id===me()?'You are':nameOf(m.id)+' is')+' down.');break;}
   case 'sk-shot':N()?.heard(rp.skirmish.peer(m.id));break;
   case 'sk-bots':N()?.bots(m.b);break;
   case 'sk-bot':if(lobby&&m.score)lobby.score=m.score;if(lobby?.ai&&lobby.ai[m.id]){lobby.ai[m.id].hp=m.hp;lobby.ai[m.id].dead=m.dead;}N()?.botHp(m.id,m.hp,m.dead);if(m.dead){const by=seat(m.by);if(by)by.kills++;N()?.note(nameOf(m.by)+' took down a hostile.');}break;
   case 'sk-flag':if(!lobby?.flags)break;lobby.flags[m.team]=m.carrier;if(m.score)lobby.score=m.score;N()?.flags(lobby.flags);
    N()?.note(m.why==='taken'?nameOf(m.carrier)+' took the '+TEAM[m.team].name+' flag.':m.why==='captured'?nameOf(m.by)+' captured the '+TEAM[m.team].name+' flag!':'The '+TEAM[m.team].name+' flag is back at its base.');break;
   case 'sk-end':end=m;if(lobby){lobby.status='ended';lobby.score=m.score;}showResult();break;
  }
 }

 // ---- opening, leaving ----
 function open(){
  rp=root.VoidRemotePlayers||null;note='';list=[];lobby=null;wantId=null;end=null;view='browse';pollAt=0;
  if(rp){off?.();off=rp.skirmish.on(onHub);rp.skirmish.bridge(bridge);offChat?.();offChat=root.VoidDistrictChat?.onChange(()=>{if(view==='lobby')render();})||null;}
  clearInterval(ticker);ticker=setInterval(tick,250);render();
 }
 function leave(){   // out of the lobby (or the match), back to the list
  closeMatch();if(lobby||wantId)send({t:'sk-leave'});lobby=null;wantId=null;end=null;view='browse';pollAt=0;render();
 }
 function close(){   // out of multiplayer altogether, back to the skirmish setup page (or the range's terminal)
  closeMatch();if(lobby||wantId)send({t:'sk-leave'});lobby=null;wantId=null;view='closed';clearInterval(ticker);off?.();off=null;offChat?.();offChat=null;rp?.skirmish.bridge(null);SK().showSetup();
 }
 function configure(key,value){
  const o={mode:lobby.mode,size:lobby.size,...lobby.opts};o[key]=value;
  send({t:'sk-config',mode:o.mode,size:o.size,opts:{kills:o.kills,minutes:o.minutes,caps:o.caps,difficulty:o.difficulty}});
 }
 const typed=v=>/^\d+$/.test(v)?Number(v):v;
 document.addEventListener('click',e=>{
  const a=e.target.closest('button')?.dataset.action;if(!a||!a.startsWith('sk-net-')||view==='closed')return;
  note='';
  if(a==='sk-net-back')return close();
  if(a==='sk-net-leave')return leave();
  if(a==='sk-net-lobby'){closeMatch();view='lobby';return render();}
  if(a==='sk-net-refresh'){pollAt=0;return tick();}
  if(a.startsWith('sk-net-f-')){const [k,v]=a.slice(9).split(':');form[k]=k==='private'?v==='1':typed(v);return render();}
  if(a==='sk-net-create'){if(!send({t:'sk-create',mode:form.mode,size:form.size,private:form.private,opts:{kills:form.kills,minutes:form.minutes,caps:form.caps,difficulty:form.difficulty},bal:balanceOut(SK().balance())}))note='Not connected right now.';return render();}
  if(a.startsWith('sk-net-join:')){if(!send({t:'sk-join',id:a.slice(12)}))note='Not connected right now.';return render();}
  if(a==='sk-net-code'){const code=(document.getElementById('sk-net-code')?.value||'').trim();if(!code)note='Type the invite code first.';else if(!send({t:'sk-join',code}))note='Not connected right now.';return render();}
  if(!lobby)return;
  if(a==='sk-net-team')return void send({t:'sk-team',team:other(myTeam())});
  if(a==='sk-net-ready')return void send({t:'sk-ready',on:!seat()?.ready});
  if(a==='sk-net-start')return void send({t:'sk-start'});
  if(a==='sk-net-again')return void send({t:'sk-again'});
  if(a.startsWith('sk-net-c-')){const [k,v]=a.slice(9).split(':');return configure(k,typed(v));}
  if(a==='sk-net-say'){const el=document.getElementById('sk-net-chat'),text=(el?.value||'').trim();if(text&&rp.sendChat(text))el.value='';return;}
 });
 document.addEventListener('keydown',e=>{
  if(e.key!=='Enter'||view==='closed')return;
  if(e.target?.id==='sk-net-chat'){e.preventDefault();e.stopPropagation();document.querySelector('[data-action="sk-net-say"]')?.click();}
  else if(e.target?.id==='sk-net-code'){e.preventDefault();e.stopPropagation();document.querySelector('[data-action="sk-net-code"]')?.click();}
 },true);
 root.VoidSkirmishNet={open,close,leave,...pure,get view(){return view;},get lobby(){return lobby;},get lobbies(){return list.slice();},get note(){return note;}};
})(globalThis);
