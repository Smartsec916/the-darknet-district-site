/* Run against the local test site with node tests/null-dj-booth-browser.cjs. */
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const base=process.env.SITE_TEST_URL||'http://127.0.0.1:5187';

(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL,args:['--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:760,height:480},serviceWorkers:'block'}),errors=[];
  page.on('pageerror',error=>errors.push(error.message));page.setDefaultTimeout(240000);
  await page.addInitScript(()=>localStorage.setItem('void-runner-graphics-v1',JSON.stringify({quality:'low'})));
  await page.goto(base+'/void-runner.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.VoidStartup?.started);
  await page.locator('[data-action=menu-new]').click();await page.waitForSelector('#character-creator.on');
  await page.waitForFunction(()=>!document.querySelector('[data-cc=confirm]').disabled);await page.locator('[data-cc=confirm]').click();
  await page.waitForSelector('#pod-wake:not([hidden])');await page.keyboard.press('KeyE');await page.waitForFunction(()=>mode==='walking');
  await page.evaluate(async()=>{
   state.location='earth';state.story.flags.districtBadge=true;delete state.story.flags.area;
   await enterWalking(VoidDistrictArea.KEY.street,{silent:true,quarter:'oldtown',checkpointArrival:true,spawn:[26,1.68,-58.5]});
  });
  await page.waitForFunction(()=>mode==='walking'&&walkingLocation?.quarter==='oldtown'&&VoidNeoChinatown.nightclub?.people.some(p=>p.id==='dj'&&p.spawned));
  const booth=await page.evaluate(()=>{
   const scene=VoidBabylon.scene,dj=scene.transformNodes.find(n=>n.metadata?.club==='dj');
   const top=scene.getMeshByName('ncz-null-dj-top').getBoundingInfo().boundingBox;
   const riser=scene.getMeshByName('ncz-null-dj-riser').getBoundingInfo().boundingBox;
   const feet=dj.getAbsolutePosition();
   return {clear:top.minimumWorld.x-feet.x,lift:feet.y-riser.maximumWorld.y,center:VoidNightclub.djRequest.position};
  });
  assert(booth.clear>.5&&booth.lift>=-.005&&booth.lift<.025,'DJ stands behind the desk on top of the riser');
  for(let i=0;i<8;i++){
   await page.evaluate(({center,angle})=>Object.assign(walker,{
    x:center[0]+3.7*Math.sin(angle),z:center[2]+3.7*Math.cos(angle),yaw:angle+Math.PI,pitch:0
   }),{center:booth.center,angle:i*Math.PI/4});
   await page.waitForFunction(()=>walkTarget?.id==='club-dj');await page.keyboard.press('KeyE');
   const picker=page.locator('dialog[open]');await picker.waitFor();assert.match(await picker.innerText(),/Request a song at NULL/);
   await picker.getByText('Cancel',{exact:true}).click();await picker.waitFor({state:'detached'});
  }
  assert.deepEqual(errors,[]);console.log('NULL DJ placement and song requests on all four sides and corners passed.');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
