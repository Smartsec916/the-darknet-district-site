/* Multiplayer skirmish on the hub (tools/district-hub/skirmish.cjs): lobbies, the three modes, and that the hub alone decides damage, score and result. */
const test=require('node:test'),assert=require('node:assert/strict');
const {Hub,parse}=require('../tools/district-hub/protocol.cjs');
const SK=require('../tools/district-hub/skirmish.cjs');
const R=SK.RULES,A=SK.ARENA,GUN=SK.DEFAULTS.gun;
function rig(){let now=1e6;const sent=new Map(),closed=[];
 const hub=new Hub({send:(c,m)=>{(sent.get(c)||sent.set(c,[]).get(c)).push(m);},close:(c,code,why)=>closed.push([c,code,why]),now:()=>now});
 const r={hub,sent,closed,adv:ms=>{now+=ms;hub.skirmish.tick();},msgs:c=>sent.get(c)||[],of:(c,t)=>(sent.get(c)||[]).filter(m=>m.t===t),last:(c,t)=>(sent.get(c)||[]).filter(m=>!t||m.t===t).at(-1),
  join(name,extra={}){const c={name};assert(hub.join(c,{t:'hello',token:'x',room:'outskirts-practice-lobby'},{uid:'uid-'+name,anonymous:false,model:'district-resident',handle:name,...extra}));return c;},
  sk:(c,m)=>{const raw=JSON.stringify(m);assert(parse(raw),'parses: '+raw);return hub.skirmish.handle(c,m);},
  lobby:c=>r.last(c,'sk-lobby').lobby,id:c=>hub.byConn.get(c).id,
  at(c,x,z){const p=hub.byConn.get(c);p.x=x;p.z=z;}};
 return r;}
const make=(mode='team',size=2,opts={},priv=false)=>({t:'sk-create',mode,size,private:priv,opts});
/* Two players in a running team match: a on west, b on east. */
function running(mode='team',opts={}){const r=rig(),a=r.join('Ann'),b=r.join('Bob');
 r.sk(a,make(mode,2,opts));r.sk(b,{t:'sk-join',id:r.lobby(a).id});r.sk(b,{t:'sk-ready',on:true});
 assert.equal(r.sk(a,{t:'sk-start'}).ok,true);r.sk(a,{t:'sk-loaded'});r.sk(b,{t:'sk-loaded'});r.adv(R.countdownMs+10);return {r,a,b};}

test('the rules file the hub ships is the game\'s own arena and combat defaults',()=>{
 const B=require('../tools/build-hub-skirmish-rules.cjs'),fs=require('node:fs');
 assert.equal(fs.readFileSync(B.target,'utf8'),B.text(),'run: node tools/build-hub-skirmish-rules.cjs');
 const V=require('../void-runner/skirmish-village.js'),Z=require('../void-runner/zones.js');
 assert.equal(A.id,V.layout.id);assert.equal(A.solids.length,V.layout.solids.length);assert.equal(GUN.damage,Z.gun(null).damage);assert.equal(GUN.health,Z.gun(null).health);
 assert.equal(SK.DEFAULTS.bots.hard.damage,Math.round(Z.skirmish(null,'hard').damage*1000)/1000);
});
test('only well-formed skirmish messages parse; nothing carries a health, a score, a damage or an identity',()=>{
 for(const ok of [{t:'sk-list'},make(),make('coop',4,{difficulty:'hard'},true),{t:'sk-join',id:'0123456789ab'},{t:'sk-join',code:'ABCDEFGH'},{t:'sk-team',team:'east'},{t:'sk-ready',on:true},{t:'sk-shot',aim:false},{t:'sk-shot',aim:true,target:'0123456789ab'},{t:'sk-shot',aim:false,bot:3},{t:'sk-bots',b:[[0,1.5,-2,0.1,1]]},{t:'sk-bot-hit',bot:0,target:'0123456789ab'},{t:'sk-flag',act:'take'},{...make(),bal:{damage:40,enemyDamage:9}}])assert(parse(JSON.stringify(ok)),JSON.stringify(ok));
 for(const bad of [{t:'sk-shot',aim:true,target:'0123456789ab',damage:999},{t:'sk-shot',aim:true,hp:100},{t:'sk-hp',id:'0123456789ab',hp:100},{t:'sk-end',winner:'west'},{t:'sk-kill',id:'0123456789ab'},{t:'sk-create',mode:'royale',size:2,private:false,opts:{}},{t:'sk-create',mode:'team',size:9,private:false,opts:{}},make('team',2,{kills:9999}),make('team',2,{uid:'x'}),{...make(),bal:{damage:'big'}},{...make(),bal:{credits:5}},{t:'sk-team',team:'north'},{t:'sk-bots',b:[[0,1,2,3]]},{t:'sk-bots',b:Array(13).fill([0,0,0,0,0])},{t:'sk-shot',aim:false,bot:99},{t:'sk-flag',act:'win'},{t:'sk-ready',on:true,uid:'other'}])assert.equal(parse(JSON.stringify(bad)),null,JSON.stringify(bad));
 assert.equal(parse(JSON.stringify({t:'sk-bots',b:Array(12).fill([11,-59.123,-32.123,-3.1415,7])})).t,'sk-bots','a full co-op relay fits in one message');
});
test('a host\'s balance values are held to a quarter to four times the defaults',()=>{
 const c=SK.cleanBalance({damage:9999,health:1,enemyDamage:0,cooldown:.01});
 assert.equal(c.gun.damage,GUN.damage*4);assert.equal(c.gun.health,GUN.health/4);assert.equal(c.gun.cooldown,Math.round(GUN.cooldown/4*1000)/1000);assert(c.gun.aimDamage>=c.gun.damage);
 assert.equal(c.bots.normal.damage,SK.DEFAULTS.bots.normal.damage/4);assert(c.bots.hard.damage>c.bots.normal.damage,'the difficulties keep their own scaling');
 assert.deepEqual(SK.cleanBalance(undefined).gun,GUN);
});
test('a public lobby is listed and joined; a private one is never listed and needs its code; guests are refused',()=>{
 const r=rig(),a=r.join('Ann'),b=r.join('Bob'),c=r.join('Cy'),g=r.join('Gus',{anonymous:true});
 assert.equal(r.last(a,'welcome').features.skirmish,true);assert.equal(r.last(g,'welcome').features.skirmish,false);
 assert.equal(r.sk(g,make()).ok,false);assert.match(r.last(g,'sk-refused').reason,/registered account/);
 r.sk(a,make('team',2));const L=r.lobby(a);assert.equal(L.status,'lobby');assert.equal(L.host,r.id(a));assert.equal(L.members.length,1);assert.equal(r.hub.byConn.get(a).room,'sk:'+L.id);
 r.sk(b,{t:'sk-list'});assert.deepEqual(r.last(b,'sk-lobbies').list.map(x=>[x.id,x.mode,x.count,x.cap,x.hostName]),[[L.id,'team',1,4,'Ann']]);assert.equal(r.last(b,'sk-lobbies').list[0].code,undefined);
 r.sk(b,{t:'sk-join',id:L.id});assert.deepEqual(r.lobby(a).members.map(m=>[m.name,m.team]),[['Ann','west'],['Bob','east']],'the second player balances the teams');
 r.adv(R.createEveryMs+1);r.sk(c,make('coop',2,{},true));const P=r.lobby(c);assert.match(P.code,/^[A-HJ-NP-Z2-9]{8}$/);
 r.sk(g,{t:'sk-list'});assert(!r.last(g,'sk-lobbies').list.some(x=>x.id===P.id),'a private lobby is not listed');
 const d=r.join('Dee');assert.equal(r.sk(d,{t:'sk-join',id:P.id}).ok,false);assert.equal(r.last(d,'sk-refused').reason,'That lobby is not available.');
 assert.equal(r.sk(d,{t:'sk-join',code:'ZZZZZZZZ'}).ok,false);assert.equal(r.sk(d,{t:'sk-join',code:P.code.toLowerCase()}).ok,true);assert.equal(r.lobby(d).members.length,2);
 for(let i=0;i<R.badCodes;i++)r.sk(b,{t:'sk-join',code:'ZZZZZZZ'+i});assert.match(r.last(b,'sk-refused').reason,/Too many wrong codes|Leave your current lobby|not valid/);
});
test('lobby members share a room: they are listed to each other and chat reaches only them',()=>{
 const r=rig(),a=r.join('Ann'),b=r.join('Bob'),out=r.join('Out');r.hub.state(out,{t:'state',x:1,z:1,yaw:0});
 r.sk(a,make());r.sk(b,{t:'sk-join',id:r.lobby(a).id});
 assert.deepEqual(r.last(b,'sk-room').peers.map(p=>p.name),['Ann']);assert(r.of(a,'join').some(m=>m.peer.name==='Bob'));
 assert.equal(r.hub.chat(a,{t:'chat',text:'ready when you are'}).ok,true);assert(r.of(b,'chat').length===1&&r.of(out,'chat').length===0);
});
test('the host sets the match; everyone must be ready and each team needs a player before START',()=>{
 const r=rig(),a=r.join('Ann'),b=r.join('Bob');r.sk(a,make('team',1));r.sk(b,{t:'sk-join',id:r.lobby(a).id});
 assert.equal(r.sk(b,{t:'sk-config',mode:'coop',size:2,opts:{}}).ok,false,'only the host');assert.equal(r.sk(b,{t:'sk-start'}).ok,false);
 assert.equal(r.sk(a,{t:'sk-start'}).ok,false);assert.match(r.last(a,'sk-refused').reason,/ready/);
 r.sk(b,{t:'sk-team',team:'west'});assert.equal(r.last(b,'sk-refused').reason,'That team is full.');
 r.sk(a,{t:'sk-config',mode:'team',size:2,opts:{kills:5}});r.sk(b,{t:'sk-team',team:'west'});r.sk(b,{t:'sk-ready',on:true});
 assert.equal(r.sk(a,{t:'sk-start'}).ok,false);assert.match(r.last(a,'sk-refused').reason,/Each team/);
 r.sk(b,{t:'sk-team',team:'east'});assert.equal(r.lobby(a).members[1].ready,false,'changing team clears ready');r.sk(b,{t:'sk-ready',on:true});
 assert.equal(r.sk(a,{t:'sk-start'}).ok,true);assert.equal(r.lobby(a).status,'loading');
 assert.equal(r.sk(a,{t:'sk-config',mode:'coop',size:2,opts:{}}).ok,false,'not while it runs');
});
test('the match begins when everyone has loaded (or the wait runs out): players appear at their own base, shielded, after a countdown',()=>{
 const r=rig(),a=r.join('Ann'),b=r.join('Bob');r.sk(a,make('team',1));r.sk(b,{t:'sk-join',id:r.lobby(a).id});r.sk(b,{t:'sk-ready',on:true});r.sk(a,{t:'sk-start'});
 r.sk(a,{t:'sk-loaded'});assert.equal(r.lobby(a).status,'loading');
 r.adv(R.loadMs+1);const L=r.lobby(a);assert.equal(L.status,'active','a slow loader does not hold the others for ever');
 const sa=r.last(a,'sk-spawn');assert.deepEqual([sa.id,sa.x,sa.z],[r.id(a),A.west[0],A.west[1]]);assert.equal(sa.hp,GUN.health);
 assert.equal(r.of(a,'sk-spawn').length,1,'the one who has not loaded is not in the arena yet');
 r.sk(b,{t:'sk-loaded'});r.adv(1600);const sb=r.of(a,'sk-spawn').at(-1);assert.deepEqual([sb.id,sb.x],[r.id(b),A.east[0]]);
 // the hub put them there itself: the first position from the base is not "moving too fast"
 assert.equal(r.hub.state(b,{t:'state',x:A.east[0]-1,z:A.east[1],yaw:0}).ok,true);
});
test('team battle: only the hub turns a shot into damage; rate, range, walls, shields, friends and the dead are refused',()=>{
 const {r,a,b}=running('team',{kills:5}),ida=r.id(a),idb=r.id(b),shoot=(c,target,aim=false)=>r.sk(c,{t:'sk-shot',aim,target});
 r.at(a,-10,-1);r.at(b,10,-1);
 assert.equal(shoot(a,idb).reason,'shield','a fresh spawn cannot be shot');r.adv(R.shieldMs);
 assert.equal(shoot(a,idb).hit,true);const hp=r.last(b,'sk-hp');assert.deepEqual([hp.id,hp.hp,hp.by],[idb,GUN.health-GUN.damage,ida]);assert.equal(r.last(a,'sk-hp').hp,GUN.health-GUN.damage);
 assert.equal(r.last(b,'sk-shot').id,ida,'the others hear the shot');
 assert.equal(shoot(a,idb).reason,'rate','faster than the gun cycles');
 r.adv(GUN.cooldown*1000);assert.equal(shoot(a,ida).reason,'target','not yourself');
 r.adv(GUN.cooldown*1000);r.at(b,10+R.range+R.rangeSlack+1,-1);assert.equal(shoot(a,idb).reason,'line','out of range');
 // a wall of the arena between them (the hub's own copy of the solids)
 const wall=A.solids.find(s=>s[4]<=1.4&&s[5]>=1.4&&s[2]>2);r.at(a,wall[0],wall[1]-wall[3]/2-3);r.at(b,wall[0],wall[1]+wall[3]/2+3);
 r.adv(GUN.cooldown*1000);assert.equal(shoot(a,idb).reason,'line','through a wall');
 r.at(a,-10,-1);r.at(b,10,-1);
 r.adv(GUN.cooldown*1000);assert.equal(shoot(a,idb,true).hit,true);assert.equal(r.last(a,'sk-hp').hp,GUN.health-GUN.damage-GUN.aimDamage,'aimed shots use the aimed damage');
 r.adv(GUN.cooldown*1000);assert.equal(shoot(a,idb).hit,true);const k=r.last(a,'sk-kill');assert.deepEqual([k.id,k.by,k.score.west,k.score.east],[idb,ida,1,0]);
 r.adv(GUN.cooldown*1000);assert.equal(shoot(a,idb).reason,'target','the dead cannot be shot');assert.equal(shoot(b,ida).reason,'rate','and cannot shoot');
 r.adv(R.respawnMs);const sp=r.last(a,'sk-spawn');assert.deepEqual([sp.id,sp.hp,sp.x],[idb,GUN.health,A.east[0]]);
 const m=r.lobby(a).members;assert.equal(m.length,2);
});
test('team battle ends at the kill target, or on time with the higher score; then the lobby is ready for another match',()=>{
 const {r,a,b}=running('team',{kills:5,minutes:3}),idb=r.id(b);r.adv(R.shieldMs);
 for(let k=0;k<5;k++){r.at(a,-10,-1);r.at(b,10,-1);for(let i=0;i<3;i++){r.adv(Math.max(GUN.cooldown*1000,400));r.sk(a,{t:'sk-shot',aim:false,target:idb});}r.adv(R.respawnMs);r.adv(R.shieldMs);}
 const end=r.last(b,'sk-end');assert.deepEqual([end.winner,end.score.west,end.reason],['west',5,'Kill target reached.']);assert.equal(end.members.find(x=>x.name==='Ann').kills,5);assert.equal(r.lobby(a).status,'ended');
 assert.equal(r.sk(a,{t:'sk-shot',aim:false,target:idb}).ok,false,'nothing counts after the end');
 assert.equal(r.sk(b,{t:'sk-again'}).ok,false);assert.equal(r.sk(a,{t:'sk-again'}).ok,true);assert.equal(r.lobby(a).status,'lobby');assert(r.lobby(a).members.every(x=>!x.ready));
 // on time
 const t=running('team',{kills:30,minutes:3});t.r.adv(3*60000+10);assert.deepEqual([t.r.last(t.a,'sk-end').winner,t.r.last(t.a,'sk-end').reason],['draw','Time is up.']);
 t.r.adv(R.resultMs+10);assert.equal(t.r.lobby(t.a).status,'lobby','the result screen gives way to the lobby by itself');
});
test('capture the flag: the hub checks where the player stands; a carrier who goes down loses the flag; captures decide the match',()=>{
 const {r,a,b}=running('ctf',{caps:1}),ida=r.id(a),idb=r.id(b);r.adv(R.shieldMs);
 assert.equal(r.sk(a,{t:'sk-flag',act:'take'}).ok,false,'not from the wrong side of the map');
 r.at(a,A.east[0]+1,A.east[1]);assert.equal(r.sk(a,{t:'sk-flag',act:'take'}).ok,true);assert.deepEqual(r.last(b,'sk-flag'),{t:'sk-flag',team:'east',carrier:ida,why:'taken'});
 assert.equal(r.sk(a,{t:'sk-flag',act:'cap'}).ok,false,'only at the home base');
 r.at(b,A.east[0]-5,A.east[1]);for(let i=0;i<3;i++){r.adv(400);r.sk(b,{t:'sk-shot',aim:false,target:ida});}
 assert.equal(r.last(a,'sk-flag').why,'dropped');assert.equal(r.lobby(a).flags.east,null);
 r.adv(R.respawnMs);r.adv(R.shieldMs);r.at(a,A.east[0],A.east[1]);r.sk(a,{t:'sk-flag',act:'take'});r.at(a,A.west[0],A.west[1]+1);
 assert.equal(r.sk(a,{t:'sk-flag',act:'cap'}).ok,true);assert.deepEqual([r.last(b,'sk-end').winner,r.last(b,'sk-end').score.west],['west',1]);
});
test('co-op: the host\'s game moves the AI, the hub owns its health and every hit on or by it; the squad wins by clearing it and loses when all are down',()=>{
 const {r,a,b}=running('coop',{difficulty:'hard'}),ida=r.id(a),idb=r.id(b),bot=SK.DEFAULTS.bots.hard;r.adv(R.shieldMs);
 const L=r.lobby(a);assert.equal(L.ai.length,6,'two plus two for each player');assert(L.members.every(m=>m.team==='west'));assert.equal(L.ai[0].hp,bot.health);
 assert.equal(r.sk(a,{t:'sk-shot',aim:false,target:idb}).reason,'friendly','no friendly fire in co-op');
 // only the host relays the AI; the others receive it
 assert.equal(r.sk(b,{t:'sk-bots',b:[[0,0,0,0,1]]}).ok,false);assert.equal(r.sk(a,{t:'sk-bots',b:[[0,5,-1,0,1],[1,9999,0,0,0]]}).ok,true);
 const relay=r.last(b,'sk-bots').b;assert.deepEqual(relay[0],[0,5,-1,0,1]);assert.notEqual(relay[1][1],9999,'a position outside the arena is ignored');assert.equal(r.of(a,'sk-bots').length,0);
 // a player's shot on an AI
 r.at(b,0,-1);r.adv(300);assert.equal(r.sk(b,{t:'sk-shot',aim:false,bot:0}).hit,true);assert.deepEqual([r.last(a,'sk-bot').id,r.last(a,'sk-bot').hp],[0,bot.health-GUN.damage]);
 // an AI's shot on a player: host only, rate limited, in range
 r.at(a,2,-1);assert.equal(r.sk(b,{t:'sk-bot-hit',bot:0,target:ida}).ok,false,'only the host');
 assert.equal(r.sk(a,{t:'sk-bot-hit',bot:0,target:ida}).ok,true);assert.equal(r.last(a,'sk-hp').hp,GUN.health-bot.damage);assert.equal(r.last(a,'sk-hp').bot,0);
 assert.equal(r.sk(a,{t:'sk-bot-hit',bot:0,target:ida}).reason,'rate');
 r.at(a,-50,20);r.adv(bot.reaction*1000);assert.equal(r.sk(a,{t:'sk-bot-hit',bot:0,target:ida}).reason,'line','too far for that AI');
 // clearing every AI wins
 r.at(b,0,-1);for(const x of r.lobby(a).ai){r.sk(a,{t:'sk-bots',b:[[x.id,3,-1,0,0]]});for(let i=0;i<3&&r.lobby(a).status==='active';i++){r.adv(400);r.sk(b,{t:'sk-shot',aim:false,bot:x.id});}}
 assert.deepEqual([r.last(a,'sk-end').winner,r.last(a,'sk-end').reason],['players','Every hostile is down.']);
 // and a squad that is all down loses
 const t=running('coop',{difficulty:'hard'});t.r.adv(R.shieldMs);t.r.sk(t.a,{t:'sk-bots',b:[[0,0,0,0,1],[1,0,0,0,1]]});t.r.at(t.a,2,0);t.r.at(t.b,2,1);
 for(const [c,botId] of [[t.a,0],[t.b,1]])for(let i=0;i<8;i++){t.r.adv(bot.reaction*1000);t.r.sk(t.a,{t:'sk-bot-hit',bot:botId,target:t.r.id(c)});if(t.r.last(t.a,'sk-end'))break;}
 assert.equal(t.r.last(t.b,'sk-end')?.winner,'ai');
});
test('leaving and dropping out: the host role passes on, a dropped player keeps their place for a while, an empty team forfeits, the last one out ends the lobby',()=>{
 const {r,a,b}=running('team',{kills:30}),id=r.lobby(a).id;
 // b's connection drops mid-match
 r.hub.drop(b,4004,'timed out');assert.equal(r.lobby(a).members.find(m=>m.name==='Bob').here,false);
 const b2=r.join('Bob');assert.equal(r.sk(b2,{t:'sk-join',id}).ok,true);assert.equal(r.last(b2,'sk-room').lobby.status,'active');
 r.sk(b2,{t:'sk-loaded'});r.adv(1600);assert.equal(r.last(a,'sk-spawn').id,r.id(b2),'back in the match with their old seat');assert.equal(r.lobby(a).members.length,2);
 // the host leaves: the other member is host; with a team empty the match is forfeited after a wait
 assert.equal(r.sk(a,{t:'sk-leave'}).ok,true);assert.equal(r.hub.byConn.get(a).room,'outskirts-practice-lobby','back where they came from');assert.equal(r.last(a,'sk-room').lobby,null);
 assert.equal(r.lobby(b2).host,r.id(b2));r.adv(300);r.adv(R.forfeitMs-100);assert.equal(r.lobby(b2).status,'active','a short absence is not a forfeit');r.adv(400);assert.deepEqual([r.last(b2,'sk-end').winner,r.last(b2,'sk-end').reason],['east','The other team left the match.']);
 r.sk(b2,{t:'sk-leave'});assert.equal(r.hub.skirmish.lobbies.size,0);
 r.sk(a,{t:'sk-list'});assert.deepEqual(r.last(a,'sk-lobbies').list,[]);
});
test('a full lobby refuses another player; a match changes nothing outside itself',()=>{
 const r=rig(),a=r.join('Ann'),b=r.join('Bob'),c=r.join('Cy');r.sk(a,make('team',1));r.sk(b,{t:'sk-join',id:r.lobby(a).id});
 assert.equal(r.sk(c,{t:'sk-join',id:r.lobby(a).id}).ok,false);assert.equal(r.last(c,'sk-refused').reason,'That lobby is full.');
 const src=require('node:fs').readFileSync(require.resolve('../tools/district-hub/skirmish.cjs'),'utf8');
 assert.doesNotMatch(src,/ledger|credits\s*[+\-=]|fetch\(|require\('\.\/(trade|ledger|api-providers)/,'no ledger, no credits, no network: nothing is granted for a match');
});
test('the last player dropping out of a running match does not end it: they can come straight back; if nobody does, the lobby is removed',()=>{
 const r=rig(),a=r.join('Ann');r.sk(a,make('coop',1));const id=r.lobby(a).id;r.sk(a,{t:'sk-start'});r.sk(a,{t:'sk-loaded'});r.adv(R.countdownMs+10);
 r.hub.drop(a,1012,'restarting');assert.equal(r.hub.skirmish.lobbies.size,1,'kept while empty');
 const o=r.join('Out');r.sk(o,{t:'sk-list'});assert.deepEqual(r.last(o,'sk-lobbies').list,[],'an empty lobby is not offered');
 r.adv(5000);const a2=r.join('Ann');assert.equal(r.sk(a2,{t:'sk-join',id}).ok,true);const L=r.last(a2,'sk-room').lobby;assert.deepEqual([L.status,L.host,L.ai.length],['active',r.id(a2),4]);
 r.sk(a2,{t:'sk-loaded'});r.adv(1600);assert.equal(r.last(a2,'sk-spawn').id,r.id(a2));
 r.hub.drop(a2,1006,'gone');r.adv(R.rejoinMs+500);assert.equal(r.hub.skirmish.lobbies.size,0);
 const a3=r.join('Ann');assert.equal(r.sk(a3,{t:'sk-join',id}).ok,false);assert.equal(r.last(a3,'sk-refused').reason,'That lobby is not available.');
 // leaving on purpose ends an empty lobby at once
 const b=r.join('Bob');r.sk(b,make('coop',1));r.sk(b,{t:'sk-start'});r.sk(b,{t:'sk-loaded'});r.sk(b,{t:'sk-leave'});assert.equal(r.hub.skirmish.lobbies.size,0);
});
test('a flood of skirmish messages from one connection is dropped, not obeyed',()=>{
 const r=rig(),a=r.join('Ann');let refused=0;for(let i=0;i<R.perSecond+40;i++)if(r.sk(a,{t:'sk-list'})?.reason==='flood')refused++;
 assert.equal(refused,40);assert.equal(r.of(a,'sk-lobbies').length,R.perSecond);r.adv(1000);assert.notEqual(r.sk(a,{t:'sk-list'})?.reason,'flood');
});
