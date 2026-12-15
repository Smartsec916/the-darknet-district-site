const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME});
 try{
 const p=await b.newPage({viewport:{width:1360,height:910}}),errs=[];
 p.on('pageerror',e=>errs.push(e.message));
 await p.goto(require('url').pathToFileURL(require('path').resolve('docs/development/AD_SOUND_MAP.html')).href);
 assert.deepEqual(errs,[]);
 await p.screenshot({path:'work/first/ad-map.png',fullPage:true});
 await p.click('#tone');
 await p.waitForFunction(()=>ac?.state==='running'&&tones.some(v=>v.g.gain.value>.01));
 await p.click('#tone');
 for(const btn of await p.locator('#tabs button').all()){
  await btn.click();
  const id=await btn.getAttribute('value');
  await p.screenshot({path:'work/first/map-'+id+'.png',fullPage:true});
  console.log(await p.locator('#region').textContent(),await p.locator('#count').textContent());
 }
 await p.locator('#tabs button[value=oldtown]').click();
 const separation=()=>p.evaluate(()=>Math.hypot(spots[2].x-spots[6].x,spots[2].z-spots[6].z));
 assert.ok(await separation()>=6.5);
 await p.click('#old');assert.ok(await separation()<2);
 await p.click('#new');assert.ok(await separation()>=6.5);
 assert.equal(await p.evaluate(()=>Object.values(rooms).every(({spots})=>spots.every((s,i)=>spots.slice(i+1).every(t=>Math.hypot(s.x-t.x,s.z-t.z)>=6.5)))),true);
 await p.locator('#tabs button').first().click();
 await p.selectOption('#solo','2');
 await p.locator('#plot').focus();await p.keyboard.press('ArrowUp');
 await p.click('#reach');await p.click('#walk');
 await p.waitForTimeout(10000);
 assert.equal(await p.locator('#count').innerText(),'0 audible');
 await p.click('#old');assert.equal(await p.locator('#count').innerText(),'1 audible');
 await p.click('#reset');await p.click('#new');
 assert.deepEqual(errs,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
