// Run against tests/serve-modern.cjs with an isolated browser profile.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage();
  await page.goto((process.env.SITE_TEST_URL||'http://127.0.0.1:5187')+'/void-runner.html');
  await page.waitForFunction(()=>window.VoidStartup?.started);
  await page.evaluate(()=>{
   state=C.startDistrictCampaign(C.fresh());
   Object.assign(state.story.flags,{activePod:8,appearanceOffered:true});
   const prepare=VoidBabylon.prepareRoom;
   VoidBabylon.prepareRoom=function(def,...args){
    if(def.area==='interior'){
     VoidBabylon.prepareRoom=prepare;
     throw Error('Simulated pod preparation failure');
    }
    return prepare.call(this,def,...args);
   };
   return dock();
  });
  await page.locator('[data-action=walk-retry]').click();
  await page.waitForSelector('#pod-wake:not([hidden])',{timeout:120000});
  assert.deepEqual(await page.evaluate(()=>[mode,state.story.flags.activePod,walker.y]),['pod-waking',8,2.8]);
  await page.keyboard.press('KeyE');
  await page.waitForFunction(()=>mode==='walking'&&!state.story.flags.podWakePending);
  assert(await page.evaluate(()=>{
   const {spawn}=VoidDistrictArea.podExit(VoidNeoChinatown,8);
   return Math.hypot(walker.x-spawn[0],walker.z-spawn[2])<0.05;
  }));
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
