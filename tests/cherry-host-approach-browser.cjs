// Run with CHROME set, node tests/cherry-host-approach-browser.cjs [public catalog snapshot].
// Disposable guest only. No live account, API, developer login or external writes.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const snapshot=process.argv[2]?JSON.parse(fs.readFileSync(process.argv[2],'utf8')).encounters:null;
const graph=id=>snapshot?snapshot.find(g=>g.id===id):require('../void-runner/chance-encounter-'+id+'.json');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME,headless:true,args:['--enable-gpu','--autoplay-policy=no-user-gesture-required']});
 try{
 for(const host of ['street-tacos','street-meat']){
  const page=await browser.newPage({viewport:{width:1280,height:720},serviceWorkers:'block'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.text().startsWith('QA '))console.log(m.text());});
  await page.route('**/*',route=>{
   const r=route.request(),u=new URL(r.url());
   if(!['GET','HEAD'].includes(r.method())||!['thedarknetdistrict.com','www.thedarknetdistrict.com','assets.thedarknetdistrict.com'].includes(u.hostname)||u.pathname.includes('/api/')||u.pathname.endsWith('/firebase-auth.js'))return route.abort();
   const js=u.pathname.match(/^\/void-runner\/(chance-encounter-game|chance-encounter|cherry-byte|tea-duo|low-quay-court)\.js$/);
   return js?route.fulfill({path:'void-runner/'+js[1]+'.js',contentType:'text/javascript'}):route.continue();
  });
  await page.goto('https://thedarknetdistrict.com/void-runner.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.VoidStartup?.started,null,{timeout:120000});
  const parent=graph(host),guest=graph('cherry-byte');
  await page.evaluate(async ({parent,guest})=>{
   const announceBefore=announce;
   announce=t=>{console.log('QA '+t);return announceBefore(t);};
   VoidDevTest.session=async opts=>{
    state=opts.build();
    VoidExplorationData.locations['planet-low-quay']??=VoidLowQuay.layout();
    await opts.enter();
    if(!document.getElementById('dev-test-banner'))document.body.appendChild(document.createElement('div')).id='dev-test-banner';
    return {};
   };
   window.sample={travel:0,closest:Infinity,first:null,approached:false,joined:false};
   const observe=setInterval(()=>{
    if(typeof walker==='undefined'||!walker||!window.VoidBabylon?.scene)return;
    const live=VoidCherryByte.live;
    if(live&&!live.observed){
     const begin=live.begin;
     if(begin){live.observed=true;live.begin=function(...args){
      const result=begin.apply(this,args);
      if(result)sample.joined=true;
      return result;
     };}
    }
    const actors=parent.cast.map(a=>VoidBabylon.scene.getTransformNodeByName('encounter-cast-'+a.id));
    if(!actors.every(a=>a?.isEnabled()))return;
    const ds=actors.map(a=>Math.hypot(a.position.x-walker.x,a.position.z-walker.z));
    sample.first??=ds;
    sample.travel=Math.max(sample.travel,Math.hypot(walker.x-parent.playtest.x,walker.z-parent.playtest.z));
    sample.closest=Math.min(sample.closest,Math.max(...ds));
    if(Math.max(...ds)<2.6)sample.approached=true;
    sample.current=ds;
   },65);
   await VoidEncounterGame.playtest(guest,guest.start,undefined,parent);
  },{parent,guest});
  try{
   await page.waitForFunction(()=>sample.first,null,{timeout:125000});
   console.log(host,'initial',await page.evaluate(()=>sample.first));
   await page.waitForFunction(()=>sample.approached,null,{timeout:45000});
   if(process.env.OUT)await page.screenshot({path:process.env.OUT+'/'+host+'-rendezvous.png'});
   await page.waitForFunction(()=>sample.joined,null,{timeout:95000});
   const proof=await page.evaluate(()=>sample);console.log(host,proof);
   assert.ok(proof.travel<.1,'player stayed at the editor marker');
   assert.ok(proof.closest<2.6&&proof.joined);
   assert.deepEqual(errors,[]);
  }catch(e){
   console.log('failed',host,await page.evaluate(()=>sample),errors);
   if(process.env.OUT)await page.screenshot({path:process.env.OUT+'/'+host+'-stalled.png'});
   throw e;
  }finally{await page.close();}
 }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});