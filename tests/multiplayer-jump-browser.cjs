/* Start node tools/preview-server.cjs, then node tests/multiplayer-jump-browser.cjs.
   Two real game clients use separate local test identities and an in-process District hub. */
'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const {start}=require('../tools/district-hub/hub-server.cjs');
const base=process.env.SITE_TEST_URL||'http://127.0.0.1:5187';

async function main(){
 const hub=await start({identify:async token=>['pilot-a','pilot-b'].includes(token)?{uid:token,anonymous:false,model:'district-resident'}:null});
 let browser;
 try{
  browser=await chromium.launch({channel:process.env.PLAYWRIGHT_CHANNEL,args:['--enable-unsafe-swiftshader','--no-sandbox','--no-proxy-server']});
  async function player(token){
   const ctx=await browser.newContext({viewport:{width:960,height:600},serviceWorkers:'block'}),page=await ctx.newPage();
   page.setDefaultTimeout(120000);
   await page.addInitScript(id=>{
    localStorage.setItem('void-runner-graphics-v1','{"quality":"low","chosen":true,"v":2}');
    localStorage.setItem('tdd-dev-mp-token',id);
   },token);
   await page.goto(base+'/void-runner.html?multiplayer=1&hub=ws://127.0.0.1:'+hub.port,{waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>window.VoidStartup?.started);
   await page.locator('[data-action=menu-new]').click();
   const confirm=page.locator('[data-action=menu-new-confirm]');if(await confirm.isVisible())await confirm.click();
   await page.waitForSelector('#character-creator.on');
   await page.waitForFunction(()=>document.querySelector('[data-cc=confirm]')?.disabled===false);
   await page.locator('[data-cc=confirm]').click();
   await page.waitForSelector('#pod-wake:not([hidden])');await page.keyboard.press('KeyE');
   await page.waitForFunction(()=>mode==='walking'&&VoidRemotePlayers.connected);
   console.log(token+' joined on foot');return page;
  }
  const a=await player('pilot-a'),b=await player('pilot-b');
  for(const p of [a,b])await p.waitForFunction(()=>VoidRemotePlayers.peers.length===1&&VoidRemotePlayers.peers[0].drawn);
  for(const [jumper,observer] of [[a,b],[b,a]]){
   for(const page of [jumper,observer])await page.evaluate(()=>{
    const peer=VoidRemotePlayers.peers[0],node=VoidBabylon.scene.getTransformNodeByName('remote-player:'+peer.id);
    const base=node.position.y,s=window.jumpSample={local:0,remote:0,latest:0};function sample(){
     s.local=Math.max(s.local,walker.height||0);s.latest=node.position.y-base;s.remote=Math.max(s.remote,Math.abs(s.latest));
     if(s===window.jumpSample)requestAnimationFrame(sample);
    }sample();
   });
   await jumper.bringToFront();
   if(await jumper.locator('#keymap').isVisible())await jumper.keyboard.press('KeyK');
   await jumper.waitForFunction(()=>VoidInputState.current.name==='exploration');
   await jumper.keyboard.press('Space');
   await jumper.waitForFunction(()=>jumpSample.local>.15,null,{timeout:10000});
   await observer.waitForFunction(()=>jumpSample.remote>.15);
   await jumper.waitForFunction(()=>walker.height===0);
   await observer.waitForFunction(()=>Math.abs(jumpSample.latest)<.001);
   const own=await jumper.evaluate(()=>window.jumpSample),other=await observer.evaluate(()=>window.jumpSample);
   assert(own.remote<.015,'the jumper saw the idle peer move vertically by '+own.remote+' m');
   assert.equal(other.local,0,'the observing player stayed grounded');
   console.log('Jump peak (m): own '+own.local.toFixed(3)+', seen by peer '+other.remote.toFixed(3)+', idle avatar movement '+own.remote.toFixed(3));
   for(const page of [jumper,observer])await page.evaluate(()=>{window.jumpSample=null;});
  }
 }finally{await browser?.close();await hub.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
