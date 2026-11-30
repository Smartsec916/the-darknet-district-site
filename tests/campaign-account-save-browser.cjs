const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true}),page=await browser.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 const identity=`export const auth={currentUser:null},provider={};let listener;export function onAuthStateChanged(a,fn){listener=fn;queueMicrotask(()=>fn(null));return ()=>{};}export async function getRedirectResult(){}export async function signInWithPopup(){auth.currentUser={uid:window.fixturePilot||'test-pilot',getIdToken:async()=>window.fixturePilot||'test-pilot'};listener(auth.currentUser);}export async function signOut(){auth.currentUser=null;listener(null);}`;
 let cloud=null,revision=0,offline=false,attempts=0;
 await page.route('**/firebase-auth.js',r=>r.fulfill({contentType:'text/javascript',body:identity}));
 await page.route('**/api/void-runner/**',async r=>{
  const action=r.request().url().split('/').pop();let body;
  if(action==='account')body=r.request().headers().authorization==='Bearer second-pilot'?{owned:[],revision:0,save:null,developer:true}:{owned:[],revision,save:cloud,savedAt:cloud?.savedAt};
  else if(action==='save'){
   attempts++;const data=r.request().postDataJSON();
   if(offline)return r.abort('failed');
   if(data.revision!==revision)return r.fulfill({status:409,contentType:'application/json',body:'{"error":"Cloud journey changed"}'});
   cloud=data.save;revision++;body={revision,savedAt:Date.now()};
  }
  else if(action==='catalog')body={products:[]};else body={values:{},revision:0};
  await r.fulfill({contentType:'application/json',body:JSON.stringify(body)});
 });
 try{
  await page.goto('http://127.0.0.1:5187/void-runner.html');await page.waitForFunction(()=>VoidStartup.started&&VoidAccount.request);
  await page.evaluate(()=>{
   state=C.fresh();state.location='vesper';Object.assign(state.progression.opening,{hologram:true,pistol:true,cans:[0,1,2,3]});
   state.progression.personal.weapon='ward-pistol';state.progression.personal.ammo=10;P.repairOpening(state);state.credits=765;save();
  });
  await page.locator('[data-action="menu-account"]').click();await page.getByText('Already have an account?',{exact:true}).click();await page.locator('[data-action="sign-in"]').click();await page.waitForFunction(()=>VoidAccount.user&&!VoidAccount.busy);
  await page.locator('[data-action="cloud-save-prompt"]').click();await page.locator('[data-action="cloud-save"]').click();await page.waitForFunction(()=>!VoidAccount.busy);
  assert.equal(cloud.progression.personal.ammo,10);assert.equal(cloud.progression.flags.shootingTutorialComplete,true);assert.equal(cloud.credits,765);
  await page.locator('[data-action="account-main-menu"]').click();const local=await page.evaluate(()=>localStorage.getItem(SAVE_KEY));
  await page.locator('[data-action="menu-logout"]').click();await page.waitForFunction(()=>!VoidAccount.user&&!VoidAccount.busy);
  assert.equal(await page.evaluate(()=>localStorage.getItem(SAVE_KEY)),local);
  await page.locator('[data-action="menu-account"]').click();await page.getByText('Already have an account?',{exact:true}).click();await page.locator('[data-action="sign-in"]').click();await page.waitForFunction(()=>VoidAccount.user&&!VoidAccount.busy&&VoidAccount.cloud);
  await page.locator('[data-action="cloud-load-prompt"]').click();await page.locator('[data-action="cloud-load"]').click();
  assert.equal(await page.evaluate(()=>state.credits),765);assert.equal(await page.evaluate(()=>VoidOpening.next(state)),'handoff');
  await page.locator('[data-action="account-main-menu"]').click();await page.locator('[data-action="menu-campaign"]').click();await page.locator('[data-action="menu-new"]').click();
  assert.equal(await page.locator('[data-action="menu-new-confirm"]').count(),1);assert.equal(await page.evaluate(()=>state.credits),765);
  await page.locator('[data-action="menu-back"]').click();assert.equal(await page.evaluate(()=>state.credits),765);
  await page.evaluate(()=>{state.credits=766;save();state.credits=767;save();});
  const before=revision;await page.waitForFunction(()=>VoidAccount.cloud?.credits===767);assert.equal(revision,before+1);
  offline=true;const beforeOffline=attempts;
  await page.evaluate(()=>{state.credits=768;save();});
  for(let i=0;i<100&&attempts===beforeOffline;i++)await new Promise(resolve=>setTimeout(resolve,100));
  assert.ok(attempts>beforeOffline);assert.equal(cloud.credits,767);
  offline=false;await page.evaluate(()=>dispatchEvent(new Event('online')));
  await page.waitForFunction(()=>VoidAccount.cloud?.credits===768,null,{timeout:45000});
  cloud={...cloud,credits:900};revision++;
  await page.evaluate(()=>{state.credits=769;save();});
  await page.waitForFunction(()=>VoidAccount.cloud?.credits===900);
  assert.equal(cloud.credits,900);assert.equal(await page.evaluate(()=>state.credits),769);
  await page.evaluate(async()=>{window.fixturePilot='second-pilot';await (await import('/firebase-auth.js')).signInWithPopup();});
  await page.waitForFunction(()=>VoidAccount.user?.uid==='second-pilot'&&VoidAccount.profileReady&&VoidDevTools.authorized);
  const previousAttempts=attempts;
  await page.evaluate(()=>{state.credits=770;save();});
  const result=await page.evaluate(async()=>{
   const local=localStorage.getItem(SAVE_KEY);
   const result=await VoidDevTest.session({build:()=>C.fresh(),enter:async()=>{}});
   state.credits=111;const saved=save();
   VoidAccount.request('cloud-save');
   return {entered:result.started,saved,unchanged:local===localStorage.getItem(SAVE_KEY)};
  });
  assert.deepEqual(result,{entered:true,saved:false,unchanged:true});
  await page.waitForTimeout(4500);assert.equal(attempts,previousAttempts);assert.equal(cloud.credits,900);
  assert.deepEqual(errors,[]);console.log('PASS automatic checkpoints, offline retry, revision conflict, account switch, Dev Tools isolation, manual cloud save/restore and campaign continuity.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
