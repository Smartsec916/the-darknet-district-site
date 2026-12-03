/* Multiplayer skirmish, the game's side (void-runner/skirmish-net.js, the NET part of skirmish.js, the bridge in remote-players.js).
   The hub's rules are tested in district-hub-skirmish.test.cjs; a two-browser run is tests/skirmish-net-browser.cjs. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const N=require('../void-runner/skirmish-net.js'),SK=require('../tools/district-hub/skirmish.cjs'),{parse}=require('../tools/district-hub/protocol.cjs');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const net=read('void-runner/skirmish-net.js'),sk=read('void-runner/skirmish.js'),rp=read('void-runner/remote-players.js');
const member=(id,team,ready=false)=>({id,name:id,team,ready,here:true});

test('the lobby offers exactly what the hub accepts (modes, sizes and every match option)',()=>{
 assert.deepEqual(Object.keys(N.MODES),SK.RULES.modes);
 for(const k of ['size','kills','minutes','caps','difficulty'])assert.deepEqual(N.CHOICES[k],k==='size'?SK.RULES.sizes:SK.RULES[k],k);
 for(const mode of SK.RULES.modes)for(const size of N.CHOICES.size)assert(parse(JSON.stringify({t:'sk-create',mode,size,private:false,opts:{kills:N.CHOICES.kills[0],minutes:N.CHOICES.minutes[0],caps:N.CHOICES.caps[0],difficulty:N.CHOICES.difficulty[0]}})));
});
test('a lobby is described in one plain line',()=>{
 assert.equal(N.summary({mode:'team',size:2,opts:{kills:10,minutes:8}}),'TEAM BATTLE · 2 v 2 · first to 10 · 8 min');
 assert.equal(N.summary({mode:'ctf',size:3,opts:{caps:1,minutes:5}}),'CAPTURE THE FLAG · 3 v 3 · first to 1 flag · 5 min');
 assert.equal(N.summary({mode:'coop',size:1,opts:{difficulty:'hard'}}),'CO-OP · HOLD THE CROSSING · up to 1 player · HARD');
 assert.equal(N.clock(61000),'1:01');assert.equal(N.clock(-5),'0:00');
});
test('the START button says why it is not ready, by the hub\'s own conditions',()=>{
 const L=m=>({status:'lobby',mode:'team',host:'a',members:m});
 assert.equal(N.startBlock(L([member('a','west'),member('b','east',true)]),'a'),'');
 assert.match(N.startBlock(L([member('a','west'),member('b','east')]),'a'),/READY/);
 assert.match(N.startBlock(L([member('a','west'),member('b','west',true)]),'a'),/Each team/);
 assert.match(N.startBlock(L([member('a','west'),member('b','east',true)]),'b'),/Only the host/);
 assert.equal(N.startBlock({status:'lobby',mode:'coop',host:'a',members:[member('a','west')]},'a'),'','co-op can be started alone');
 assert.match(N.startBlock({...L([member('a','west')]),status:'active'},'a'),/already running/);
 assert.equal(N.startBlock(L([member('a','west'),member('b','east',true),{...member('c','east'),here:false}]),'a'),'','a player who dropped out does not hold the start');
});
test('the game\'s Combat Balance values go to the hub in the shape it accepts, and nothing else does',()=>{
 const Z=require('../void-runner/zones.js'),out=N.balanceOut({gun:Z.gun(null),enemy:Z.skirmish(null,'normal')});
 assert.deepEqual(Object.keys(out).sort(),['aimDamage','cooldown','damage','enemyAccuracy','enemyDamage','enemyHealth','enemyReaction','enemySpeed','health','magazine','reload']);
 const c=SK.cleanBalance(out);assert(c,'accepted');assert.deepEqual(c.gun,SK.DEFAULTS.gun,'the defaults pass through unchanged');assert.deepEqual(c.bots,SK.DEFAULTS.bots);
 assert(JSON.stringify({t:'sk-create',mode:'team',size:4,private:true,opts:{kills:30,minutes:15,caps:5,difficulty:'normal'},bal:out}).length<500,'fits the hub\'s message size');
 assert.deepEqual(N.balanceOut({gun:{damage:NaN,health:-1},enemy:null}),{},'bad values are left out (the hub keeps its default)');
});
test('the result is worded for the player who reads it',()=>{
 assert.equal(N.verdict({mode:'team',winner:'west'},'west'),'VICTORY · WEST TEAM WINS');assert.equal(N.verdict({mode:'ctf',winner:'west'},'east'),'DEFEAT · WEST TEAM WINS');
 assert.equal(N.verdict({mode:'team',winner:'draw'},'east'),'DRAW');assert.equal(N.verdict({mode:'coop',winner:'players'},'west'),'SQUAD WINS');assert.equal(N.verdict({mode:'coop',winner:'ai'},'west'),'SQUAD DOWN');
});
test('every message the game sends is one the hub parses',()=>{
 const sent=[...net.matchAll(/send\(\{t:'(sk-[a-z-]+)'/g)].map(m=>m[1]);
 assert.deepEqual([...new Set(sent)].sort(),['sk-again','sk-bot-hit','sk-bots','sk-config','sk-create','sk-flag','sk-join','sk-leave','sk-list','sk-loaded','sk-ready','sk-shot','sk-start','sk-team']);
 const shape={ 'sk-again':{},'sk-bot-hit':{bot:0,target:'0123456789ab'},'sk-bots':{b:[[0,1,2,3,0]]},'sk-config':{mode:'team',size:1,opts:{}},'sk-create':{mode:'team',size:1,private:false,opts:{}},'sk-flag':{act:'take'},'sk-join':{id:'0123456789ab'},'sk-leave':{},'sk-list':{},'sk-loaded':{},'sk-ready':{on:true},'sk-shot':{aim:false},'sk-start':{},'sk-team':{team:'east'}};
 for(const t of new Set(sent))assert(parse(JSON.stringify({t,...shape[t]})),t);
 // and every message the hub sends is one the game handles
 const hubSrc=read('tools/district-hub/skirmish.cjs'),out=new Set([...hubSrc.matchAll(/\{t:'(sk-[a-z-]+)'/g)].map(m=>m[1]));
 for(const t of out)assert(net.includes("case '"+t+"'")||rp.includes("'"+t+"'"),'the game handles '+t);
});
test('in a multiplayer match the game decides nothing: no damage, health, score or result is applied locally',()=>{
 const netPart=sk.slice(sk.indexOf('NET: a multiplayer match'),sk.indexOf('root.VoidSkirmish={'));
 assert(netPart.length>2000);
 assert.doesNotMatch(netPart,/Z\.hurt\(/,'the AI\'s and the players\' health come from the hub');
 assert.doesNotMatch(netPart,/outcome\(/,'the result comes from the hub');
 assert.doesNotMatch(netPart,/s\.health\s*-=|s\.health=Math\.max\(0,s\.health-/);
 assert.match(sk,/if\(s\.net\)netShot\(s,hit,p\);else if\(hit\?\.hit\)/,'a shot is reported, not applied');
 assert.match(sk,/if\(s\.net\)\{stepNet\(s,dt,p,crouch\);return;\}/,'the single-player enemy loop (which applies damage) does not run');
 assert.match(netPart,/if\(out\.hit&&t\)h\.botHit\(e\.id,t\.id\)/,'an AI hit is reported to the hub, also when it is on the host');
 assert.doesNotMatch(net,/save\(|localStorage|state\.credits|VoidAchievements/,'the lobby and match write no save, credits or achievements');
 assert.match(sk,/const GG=\(\)=>match\?\.net\?\{\.\.\.G\(\),\.\.\.match\.net\.gun\}:G\(\)/,'the match runs on the hub\'s gun values');
});
test('the District connection carries the lobby: one socket, kept open from the main menu, and nobody is drawn or reported outside a match',()=>{
 assert.match(rp,/const inRoom=\(\)=>!!skBridge\|\|/);
 assert.match(rp,/const reported=\(\)=>\{if\(skSession\)return skBridge\?\.pos\?\.\(\)\|\|null;if\(typeof walker==='undefined'\|\|!walker\)return null;/);
 assert.match(rp,/const at=reported\(\);if\(at\)\{lastSend=now;ws\.send/,'no position is sent without one');
 assert.match(rp,/!vrSession&&!skSession&&!skBridge&&roomNow\(\)&&joinedRoom&&roomNow\(\)!==joinedRoom/,'a lobby is not mistaken for walking into another place');
 assert.doesNotMatch(net,/new WebSocket/);
 assert.match(net,/pos\(\)\{const s=N\(\)\?\.match;if\(!s\|\|s\.down\|\|s\.status!=='active'\)return null;/,'a player who is down reports no position (the hub moves them to their base itself)');
});
test('the page loads the lobby after the skirmish module; the setup page offers it; a sealed match does not move the campaign\'s news',()=>{
 const html=read('void-runner.html');assert(html.indexOf('void-runner/skirmish-net.js')>html.indexOf('void-runner/skirmish.js"'));assert.equal(html,read('static/void-runner.html'));
 assert.match(sk,/root\.VoidSkirmishNet\?'<h2>MULTIPLAYER<\/h2>/);assert.match(sk,/a==='skirmish-multiplayer'\)\{if\(match\)end\(\);root\.VoidSkirmishNet\?\.open\(\);\}/);
 assert.match(read('void-runner/relay-radio.js'),/String\(mode\)\.startsWith\('skirmish'\)\)return;/);
});
