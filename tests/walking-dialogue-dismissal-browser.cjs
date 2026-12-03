const {chromium}=require('playwright');
const assert=require('node:assert/strict');

(async()=>{
 const browser=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE||undefined,args:['--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({serviceWorkers:'block'});
  await page.route('https://**/*',route=>route.abort());
  await page.goto((process.env.SITE_TEST_URL||'http://127.0.0.1:5187')+'/void-runner.html?renderer=babylon');
  await page.waitForFunction(()=>window.VoidStartup?.started,null,{timeout:120000});
  await page.evaluate(async()=>{
   state=C.startDistrictCampaign(C.fresh());state.location='low-quay';state.universe.freeTravel=true;
   await enterWalking(VoidQuayFreight.WEST,{silent:true});
   announce('First remark');
  });
  await page.waitForTimeout(2500);
  await page.evaluate(()=>announce('Second remark'));
  await page.waitForTimeout(1800);
  assert.equal(await page.locator('#notice').textContent(),'Second remark');
  await page.waitForFunction(()=>document.getElementById('notice').textContent==='');
  await page.evaluate(()=>talk('',[{who:'Guard',text:'All clear.',ambient:true,unvoiced:true}],resumeWalking));
  await page.waitForFunction(()=>!speech&&mode==='walking'&&screen.classList.contains('hidden'));
  await page.evaluate(()=>{
   window.selectedAuditChoice=false;
   talkChoice([{who:'Guard',text:'Pick a route.',ambient:true,unvoiced:true}],
    [{label:'Accept',run:()=>{window.selectedAuditChoice=true;resumeWalking();}},{label:'Leave',run:resumeWalking}]);
  });
  await page.waitForFunction(()=>speech?.shown===speech?.lines[0].text.length);
  await page.waitForTimeout(3000);
  assert.equal(await page.evaluate(()=>!!speech&&!window.selectedAuditChoice&&!screen.classList.contains('hidden')),true);
  console.log('Walking remarks expire, passive dialogue closes and pending choices remain selectable.');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
