/* Multiplayer skirmish in two real browser windows against a local hub (not part of `npm test`).
     node tests/serve-modern.cjs          (in another terminal: the game on http://127.0.0.1:5187)
     node tests/skirmish-net-browser.cjs  [out-folder for screenshots]
   Starts the hub's own code on 127.0.0.1:8787 with a test identity (the token is the player's name; nothing reaches Firebase, Render or the live hub),
   opens two windows as Ann and Bob, and plays: lobby, ready, start, a takedown, the respawn. Uses the Chromium that comes with Playwright (software GL).
   What it prints is the evidence; it exits 1 when a step does not happen. See docs/development/MULTIPLAYER_SKIRMISH.md. */
const path=require('node:path'),{chromium}=require('playwright');
const out=process.argv[2]||require('node:os').tmpdir(),ROOT=path.join(__dirname,'..');
const fail=m=>{console.error('FAILED:',m);process.exitCode=1;};
async function client(browser,name){
 const ctx=await browser.newContext({viewport:{width:1280,height:720}});await ctx.addInitScript(n=>{try{localStorage.setItem('tdd-dev-mp-token',n);localStorage.setItem('tdd-multiplayer','1');}catch{}},name);
 const p=await ctx.newPage(),errs=[];p.on('pageerror',e=>errs.push(String(e)));
 await p.goto('http://127.0.0.1:5187/void-runner.html?multiplayer=1',{waitUntil:'load'});await p.waitForFunction(()=>{try{return mode==='menu';}catch{return false;}},null,{timeout:120000});
 const click=async(re,wait=600)=>{await p.getByRole('button',{name:re}).first().click({timeout:15000});await p.waitForTimeout(wait);};
 return {name,p,errs,click,
  toMulti:async()=>{await click(/^SKIRMISH$/);await click(/MULTIPLAYER MATCHES/);await p.waitForFunction(()=>VoidRemotePlayers?.skirmish.available,null,{timeout:60000});},
  state:()=>p.evaluate(()=>{const s=VoidSkirmish.net.match,L=VoidSkirmishNet.lobby;return {view:VoidSkirmishNet.view,status:L?.status,score:L?.score,members:L?.members.map(m=>[m.name,m.team,m.alive,m.hp,m.kills,m.deaths]),me:s&&{down:s.down,health:s.health,x:+s.player.x.toFixed(1)}};}),
  standFacing:(x,z,tx,tz)=>p.evaluate(([x,z,tx,tz])=>{const pl=VoidSkirmish.net.match.player;pl.x=x;pl.z=z;pl.yaw=Math.atan2(tx-x,tz-z);pl.pitch=0;},[x,z,tx,tz]),
  fire:()=>p.evaluate(()=>{const s=VoidSkirmish.net.match;s.player.pitch=.05;s.cooldown=0;VoidSkirmish.action('fire',true);})};   // aimed at the chest: at eye level the gun's spread and recoil can pass over a head
}
(async()=>{
 const {start}=require(path.join(ROOT,'tools/district-hub/hub-server.cjs'));
 const hub=await start({identify:async t=>/^[A-Za-z]{3,12}$/.test(t)?{uid:'uid-'+t,anonymous:false,handle:t,model:'district-smuggler'}:null,access:{allowed:null,denied:new Set(),registeredOnly:false,verifiedEmail:false},origins:null,port:8787,host:'127.0.0.1',log:()=>{}});
 // PW_CHROMIUM: a Chromium to use instead of Playwright's own download (cloud containers ship one at /opt/pw-browsers/chromium)
 const exe=process.env.PW_CHROMIUM||(require('node:fs').existsSync('/opt/pw-browsers/chromium')?'/opt/pw-browsers/chromium':undefined);
 const browser=await chromium.launch({executablePath:exe,args:['--headless=new','--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 try{
  const [A,B]=await Promise.all([client(browser,'Ann'),client(browser,'Bob')]);await Promise.all([A.toMulti(),B.toMulti()]);
  await A.p.locator('[data-action="sk-net-f-size:1"]').click();await A.click(/CREATE LOBBY/,1500);await B.click(/REFRESH/,1200);await B.click(/^JOIN$/,1500);
  if(!await A.p.locator('[data-action="sk-net-start"]').isDisabled())fail('START should wait for READY');
  await B.click(/PRESS WHEN READY/,1000);await A.click(/START MATCH/,500);
  await Promise.all([A,B].map(c=>c.p.waitForFunction(()=>VoidSkirmish.net.active&&VoidSkirmish.net.match&&!VoidSkirmish.net.match.down&&!VoidSkirmish.net.match.frozen,null,{timeout:180000})));
  console.log('in the match:',JSON.stringify(await A.state()));
  await A.standFacing(-6,-1,6,-1);await B.standFacing(6,-1,-6,-1);await A.p.waitForTimeout(6000);   // one jump each is allowed; then their positions are the hub's
  for(let i=0;i<3;i++){await A.fire();await A.p.waitForTimeout(450);}await A.p.waitForTimeout(800);
  const a=await A.state(),b=await B.state();console.log('after three shots:',JSON.stringify(a.members),'| Bob:',JSON.stringify(b.me));
  if(a.score?.west!==1||!b.me?.down)fail('three body shots should take Bob down and score for West');
  await B.p.waitForFunction(()=>!VoidSkirmish.net.match.down,null,{timeout:15000});console.log('Bob is back at his base:',JSON.stringify((await B.state()).me));
  await A.p.screenshot({path:path.join(out,'skirmish-net-ann.png')});await B.p.screenshot({path:path.join(out,'skirmish-net-bob.png')});
  if(A.errs.length||B.errs.length)fail('page errors: '+JSON.stringify([...A.errs,...B.errs]).slice(0,400));
 }catch(e){fail(e.message);}
 await browser.close();await hub.close();process.exit(process.exitCode||0);
})();
