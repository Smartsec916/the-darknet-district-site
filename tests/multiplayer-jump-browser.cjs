/* Start node tools/preview-server.cjs, then node tests/multiplayer-jump-browser.cjs.
   Two real game clients use separate local test identities and an in-process District hub. */
'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const {start}=require('../tools/district-hub/hub-server.cjs');
const base=process.env.SITE_TEST_URL||'http://127.0.0.1:5187';

async function main(){
 const hub=await start({identify:async token=>['pilot-a','pilot-b'].includes(token)?{uid:token,anonymous:false,model:token==='pilot-a'?'district-resident':'district-smuggler'}:null});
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
  // Read the displayed skeleton, independently of the pose name sent over the wire.
  for(const page of [a,b])await page.evaluate(()=>{
   window.remotePosture=()=>{
    const peer=VoidRemotePlayers.peers[0],node=VoidBabylon.scene.getTransformNodeByName('remote-player:'+peer.id);
    const bones=node.getDescendants(),head=bones.find(n=>n.name.endsWith(':Head'));
    if(!head)return null;
    head.computeWorldMatrix(true);
    return {height:head.absolutePosition.y-node.position.y,eye:walker.eye,
     ducking:bones.some(n=>n.metadata?.animationGroups?.some(g=>g.isPlaying&&g.name.endsWith('vr-duck')))};
   };
  });
  for(const [actor,observer,key] of [[a,b,'KeyC'],[b,a,'ControlLeft']]){
   await actor.bringToFront();if(await actor.locator('#keymap').isVisible())await actor.keyboard.press('KeyK');
   await actor.waitForFunction(()=>VoidInputState.current.name==='exploration');
   for(const page of [actor,observer])await page.waitForFunction(()=>remotePosture()?.height>1);
   const otherStanding=await actor.evaluate(()=>remotePosture().height),actorStanding=await observer.evaluate(()=>remotePosture().height);
   await actor.keyboard.down(key);
   try{
    await actor.waitForFunction(()=>walker.eye<1.1);
    await observer.waitForFunction(h=>{const p=remotePosture();return p.ducking&&p.height<h-.15;},actorStanding);
    const held=await observer.evaluate(()=>new Promise(resolve=>{
     const end=performance.now()+3200,samples=[];
     function sample(){samples.push(remotePosture());if(performance.now()<end)requestAnimationFrame(sample);else resolve(samples);}sample();
    }));
    assert(held.every(p=>p.ducking&&p.height<actorStanding-.10),'the displayed avatar stays crouched throughout the held key');
    const seen=held.at(-1),idle=await actor.evaluate(()=>remotePosture());
    assert(seen.eye>1.66,'observer stays standing locally');
    assert(!idle.ducking&&Math.abs(idle.height-otherStanding)<.09,'the crouching player sees the other avatar stay standing');
    console.log(key+' crouch seen by peer: head dropped '+(actorStanding-seen.height).toFixed(3)+' m; observer eye '+seen.eye.toFixed(2)+' m');
   }finally{await actor.keyboard.up(key);}
   await actor.waitForFunction(()=>walker.eye>1.66);
   await observer.waitForFunction(h=>{const p=remotePosture();return !p.ducking&&Math.abs(p.height-h)<.09;},actorStanding);
  }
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
