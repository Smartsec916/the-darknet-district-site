// Run from the repository. Uses the real local game with a fresh, offline campaign.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),crypto=require('node:crypto'),{chromium}=require('playwright');
const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
function deviceMiB(){
 try{return Number(execFileSync('nvidia-smi',['--query-gpu=memory.used','--format=csv,noheader,nounits'],{encoding:'utf8',windowsHide:true}).trim().split('\n')[0])}
 catch{return null}
}
const height=+process.env.HEIGHT||720;const root=process.cwd();
const label=process.env.LABEL||'wardrobe',quality=process.env.QUALITY||'medium',out=path.resolve(process.env.OUT||'work/fidelity');
fs.mkdirSync(out,{recursive:true});
const known=new Map(Object.entries(require(path.join(root,'void-runner/asset-manifest.json'))).map(([f,e])=>[e.key,{f,e}]));
const mime={'.js':'application/javascript','.mjs':'application/javascript','.css':'text/css','.html':'text/html','.json':'application/json','.webp':'image/webp','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{
 let f;
 try{f=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname))}
 catch{return res.writeHead(400).end()}
 if(!f.startsWith(root+path.sep)||path.relative(root,f).split(path.sep).some(k=>k.startsWith('.'))||!fs.statSync(f,{throwIfNoEntry:false})?.isFile())return res.writeHead(404).end();
 res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream','Content-Length':fs.statSync(f).size});fs.createReadStream(f).pipe(res);
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME||undefined,args:['--enable-gpu','--force-high-performance-gpu','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']});
 try{
 const page=await browser.newPage({viewport:{width:height*16/9,height},serviceWorkers:'block'}), errors=[],missing=new Set(),sizes={total:0};
 page.on('pageerror',e=>{console.log(e.message.slice(0,220));errors.push(e.message)});
 page.on('console',m=>{if(m.text().includes('[VOID frame]'))errors.push(m.text());if(/fidelity|Error compiling|FRAGMENT SHADER|WebGL renderer|not prepared|VOID frame|WebGL context lost/i.test(m.text()))console.log(m.text().slice(0,250))});
 const pending=new Set();
 page.on('requestfinished',req=>{const p=req.sizes().then(s=>{sizes.total+=s.responseBodySize}).catch(()=>{});pending.add(p);p.finally(()=>pending.delete(p))});
 page.on('response',r=>{if(r.status()===404)missing.add(r.url().replace(base,''))});
 await page.route('https://**/*',async r=>{
   const u=new URL(r.request().url());
   if(u.hostname!=='assets.thedarknetdistrict.com')return r.abort();
   const hit=known.get(u.pathname.slice(1));
   if(hit)for(const dir of [root,...(process.env.ASSET_ROOTS||'').split(';').filter(Boolean)]){
     const file=path.join(dir,hit.f);
     if(fs.statSync(file,{throwIfNoEntry:false})?.size!==hit.e.size)continue;
     const bytes=fs.readFileSync(file);
     if(crypto.createHash('sha256').update(bytes).digest('hex')===hit.e.sha256)return r.fulfill({body:bytes,headers:{'access-control-allow-origin':'*'}});
   }
   if(process.env.R2==='1'&&hit)return r.continue();
   missing.add(u.pathname);return r.abort()
 });
 await page.route('**/api/**',r=>r.fulfill({status:503,body:'{}'}));
 await page.addInitScript(({quality})=>{
   localStorage.setItem('void-runner-graphics-v1',JSON.stringify({quality,chosen:true,v:2}));
   window.draws=0;window.tris=0;
   for(const proto of [WebGLRenderingContext.prototype,WebGL2RenderingContext.prototype])for(const name of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){
     const orig=proto[name];if(!orig)continue;
     proto[name]=function(...a){
       draws++;
       if(a[0]===4)tris+=a[name.includes('Arrays')?2:1]*(name.includes('Instanced')?a.at(-1):1)/3;
       return orig.apply(this,a)
     }
   }
 },{quality});
 const identity=`export const auth={currentUser:{uid:'test-pilot',displayName:'Test Pilot',getIdToken:async()=> 'test-pilot'}},provider={};let listener;export function onAuthStateChanged(a,fn){listener=fn;queueMicrotask(()=>fn(auth.currentUser));return ()=>{};}export async function getRedirectResult(){}export async function signInWithPopup(){auth.currentUser={uid:'test-pilot',displayName:'Test Pilot',getIdToken:async()=> 'test-pilot'};listener(auth.currentUser);}export async function signOut(){auth.currentUser=null;listener(null);}`;
 let cloud=null,revision=0;
 await page.route('**/firebase-auth.js',r=>r.fulfill({contentType:'text/javascript',body:identity}));
 await page.route('**/api/void-runner/**',async r=>{
  const action=new URL(r.request().url()).pathname.split('/').pop();let body;
  if(action==='account')body={owned:[],revision,save:cloud,savedAt:cloud?.savedAt};
  else if(action==='save'){const data=r.request().postDataJSON();assert.equal(data.revision,revision);cloud=data.save;revision++;body={revision,savedAt:Date.now()};}
  else if(action==='catalog')body={products:[]};else return r.fallback();
  await r.fulfill({contentType:'application/json',body:JSON.stringify(body)});
 });
 const fallback=process.env.BLOCK_AISLE==='1';
 if(fallback)await page.route('**/aisle.glb*',r=>r.abort());
 if(process.env.BLOCK_DISPENSER==='1')await page.route('**/dispenser.glb*',r=>r.abort());
 if(process.env.BLOCK_OUTER==='1')await page.route('**/vending-neon.vrpak*',r=>r.abort());
 if(process.env.BLOCK_SIDES==='1')await page.route('**/lanes.webp*',r=>r.abort());
 if(process.env.BLOCK_PAINT==='1')await page.route('**/paint.webp*',r=>r.abort());
 if(process.env.BLOCK_PASSAGE==='1')await page.route(/\/(reader|leaf)\.glb/,r=>r.abort());
 if(process.env.BLOCK_STUDIO==='1')await page.route(/\/(cradle|concourse)\.glb/,r=>r.abort());
 if(process.env.BLOCK_CABINET==='1')await page.route('**/cabinet.glb*',r=>r.abort());
 if(process.env.BLOCK_LOUNGE==='1')await page.route(/\/(?:oxygen|booth)\.glb(?:\?.*)?$/,r=>r.abort());
 if(process.env.BLOCK_TERMINAL==='1')await page.route('**/service-terminal.glb*',r=>r.abort());
 const bareCounter=process.env.BLOCK_COUNTER==='1';
 if(bareCounter)await page.route('**/district_shop_counter_8m.glb*',r=>r.abort());
 const metrics={label,quality,height,shots:[],errors};
 const t0=Date.now();
 async function shot(name,n=150){
   await page.waitForTimeout(550);
   const m=await page.evaluate(async n=>{
     const s=VoidBabylon.scene,e=s.getEngine(),gl=e._gl,ext=gl.getExtension('WEBGL_debug_renderer_info');
     let last=performance.now(),dc=draws,tc=tris,data=[];
     await new Promise(resolve=>{const obs=s.onAfterRenderObservable.add(()=>{
       const t=performance.now();data.push([t-last,draws-dc,tris-tc]);dc=draws;tc=tris;last=t;
       if(data.length>n){s.onAfterRenderObservable.remove(obs);resolve()}
     })});
     data.shift();
     const a=data.map(r=>r[0]).sort((a,b)=>b-a),avg=x=>x.reduce((a,b)=>a+b)/x.length;
     return {mode,render:[e.getRenderWidth(),e.getRenderHeight()],gpu:ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),camera:[...s.activeCamera.globalPosition.asArray(),...s.activeCamera.rotation.asArray()],fps:1000/avg(a),low:1000/avg(a.slice(0,Math.ceil(n*.01))),ms:avg(a),worst:a[0],calls:avg(data.map(r=>r[1])),tri:avg(data.map(r=>r[2])),objects:s.meshes.filter(m=>m.name==='fitting-bay'||m.name.startsWith('character-creator')).map(m=>m.name),lights:s.lights.filter(l=>l.name.startsWith('character-creator')).map(l=>l.name),data}
   },n);
   m.name=name;m.deviceMiB=deviceMiB();m.bytes=sizes.total;metrics.shots.push(m);
   console.log(name,m.fps.toFixed(1),m.calls.toFixed(1),m.render,m.camera);
   await page.screenshot({path:path.join(out,label+'-'+name+'.png')});
 }
 // Opt-in failure injection never travels with the game.
 const recovery=process.env.RECOVERY==='1',requests=[];
 if(recovery)await page.route(/\/void-runner\/(menu|character-creator)\.js(?:\?.*)?$/,route=>{
   const url=new URL(route.request().url());
   requests.push(url.pathname+url.search);
   if(!url.searchParams.has('tdd-retry'))return route.fulfill({status:503,contentType:'text/plain',body:'Temporary outage'});
   return route.continue();
 });
 page.setDefaultTimeout(100000);
 await page.goto(base+'/void-runner.html',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.VoidStartup?.started);
 await page.waitForFunction(()=>VoidAccount.user?.uid==='test-pilot'&&!VoidAccount.busy,null,{timeout:12000});
 metrics.boot=Date.now()-t0;
 await page.evaluate(()=>{const watch=new MutationObserver(()=>{const b=document.querySelector('#character-creator.on [data-cc=auto][aria-pressed=true]');if(b){watch.disconnect();b.click()}});watch.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['class']})});
 await page.click('[data-action=menu-new]');
 const confirm=page.locator('[data-action=menu-new-confirm]');if(await confirm.count())await confirm.click();
 await page.waitForSelector('#character-creator.on');
 const ready=()=>page.waitForFunction(()=>!document.querySelector('[data-cc=confirm]').disabled&&VoidAssets.pending===0);
 await ready();metrics.entry=Date.now()-t0;
 assert.equal(await page.evaluate(()=>VoidCharacterCreator.stored()),null);
 if(recovery){
  assert.deepEqual(requests.sort(),['character-creator','menu'].flatMap(n=>['/void-runner/'+n+'.js','/void-runner/'+n+'.js?tdd-retry=1']));
  assert.deepEqual(await page.evaluate(()=>[VoidStartup.starts,VoidDeviceGate.failed]),[1,[]]);
  const selection=()=>page.locator('[data-cc=look][aria-pressed=true]').getAttribute('data-v');
  const look=await selection();
  await page.evaluate(()=>{
   const original=draw;
   draw=function(){draw=original;throw Error('Injected preview failure')};
  });
  await page.waitForSelector('[data-cc=retry]',{timeout:5000});
  assert.deepEqual(await page.evaluate(()=>[mode,!!walker,VoidCharacterCreator.framePaused,document.querySelector('[data-cc=confirm]').disabled]),['character-creator',true,true,true]);
  await page.screenshot({path:path.join(out,label+'-recovery.png')});
  await page.click('[data-cc=retry]');await ready();
  assert.equal(await selection(),look);
  assert.deepEqual(await page.evaluate(()=>[mode,VoidCharacterCreator.framePaused,VoidCharacterCreator.stored()]),['character-creator',false,null]);
 }
 const before=await page.evaluate(()=>[state.credits,state.location,JSON.stringify(state.inventory)]);
 const click=async(k,v)=>{console.log(k,v);await page.locator('[data-cc="'+k+'"]'+(v?'[data-v="'+v+'"]':'')).click();await ready()};
 await shot('first',+process.env.FRAMES||150);
 assert.ok(metrics.shots[0].objects.includes('fitting-bay'));
 for(const [k,v] of [['base','female'],['look','street-office-f']])await click(k,v);
 const figure=await page.evaluateHandle(()=>VoidBabylon.scene.getTransformNodeByName('character:street-office-f'));
 assert.ok(await figure.evaluate(node=>!!node));
 const original=await figure.evaluateHandle(node=>{
  const m=node.getChildMeshes().find(m=>m.skeleton&&m.getTotalVertices());
  return {m,rig:m.skeleton,indices:m.getIndices().slice()};
 });
 const count=()=>original.evaluate(({m,rig})=>!m.isDisposed()&&m.skeleton===rig?m.getTotalIndices():-1);
 const full=await count();
 await click('locks','locks-knot');
 const cropped=await count();
 assert.ok(cropped>0&&cropped<full);
 await click('wear','wear-rider');
 const both=await count();
 assert.ok(both>0&&both<cropped);
 await page.locator('[data-cc=locks][data-v=""]').click();await ready();
 assert.ok(await count()>both);
 await page.locator('[data-cc=wear][data-v=""]').click();await ready();
 assert.equal(await count(),full);
 assert.ok(await original.evaluate(({m,indices})=>{const now=m.getIndices();return indices.every((v,i)=>v===now[i])}));
 await original.dispose();
 await click('locks','locks-knot');await click('wear','wear-rider');
 await shot('rider',10);
 await click('wear','wear-aegis');
 assert.ok(await figure.evaluate(n=>n.getChildMeshes().some(m=>m.name==='wardrobe:locks-knot')));
 await click('locks','locks-sweep');
 assert.ok(await figure.evaluate(n=>n.getChildMeshes().some(m=>m.name==='wardrobe:wear-aegis')));
 await click('clothingColor','crimson');
 assert.equal(await page.locator('.cc-sw[aria-pressed=true] span').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(140, 31, 43)');
 await page.evaluate(()=>VoidBabylon.scene.whenReadyAsync());
 await shot('custom',10);
 assert.ok(await figure.evaluate(node=>node.getChildMeshes().some(m=>m.material?.pluginManager?.getPlugin('NpcTint')?.joints?.length>=4)),'protect head, neck and both hands');
 await click('style','street-office-f-navy');
 await page.evaluate(()=>VoidBabylon.scene.whenReadyAsync());
 assert.ok(await figure.evaluate(node=>!node.isDisposed()&&node.getChildMeshes().length>0));
 await figure.dispose();
 await click('look','street-casual-f');
 const cheek=await page.evaluate(()=>{
  const root=VoidBabylon.scene.getTransformNodeByName('character:street-casual-f');
  const m=root.getChildMeshes().find(m=>m.skeleton&&m.getTotalVertices()>5000&&!m.name.startsWith('wardrobe:'));
  const p=m.getVerticesData('position'),n=m.getVerticesData('normal'),front=[];
  for(let i=0;i<p.length;i+=3){
   if(Math.abs(p[i])<.052&&p[i+1]>1.48&&p[i+1]<1.54&&p[i+2]>.06)front.push(n[i+2]);
  }
  return {count:front.length,forward:Math.min(...front)};
 });
 assert.ok(cheek.count>10&&cheek.forward>.6,JSON.stringify(cheek));
 for(const id of ['locks-sweep','wear-aegis']){
  assert.equal(await page.locator('[data-v="'+id+'"][aria-pressed=true]').count(),1);
 }
 await click('look','street-office-f');
 await click('style','street-office-f-navy');
 assert.equal(await page.locator('[data-cc=style][aria-pressed=true]').getAttribute('data-v'),'street-office-f-navy');
 assert.equal(await page.locator('[data-cc=clothingColor][aria-pressed=true]').count(),0);
 await shot('outfit');
 for(const [slot,source] of [['locks','street-merc'],['wear','street-office-m']]){
  await page.selectOption('select[data-slot="'+slot+'"]',slot+'-'+source);
  await ready();
 }
 await shot('originals',15);
 await click('rotl');await shot('turn',60);
 await page.evaluate(()=>{window.gaps=[];let t=performance.now();window.obs=VoidBabylon.scene.onAfterRenderObservable.add(()=>{let now=performance.now();gaps.push(now-t);t=now})});
 const t1=Date.now();
 await page.click('[data-cc=confirm]');
 await page.waitForFunction(()=>mode==='pod-waking'&&walker&&VoidAssets.pending===0);
 metrics.wake=Date.now()-t1;
 assert.deepEqual(await page.evaluate(()=>[state.credits,state.location,JSON.stringify(state.inventory)]),before);
 assert.equal(await page.evaluate(()=>VoidCharacterCreator.stored().look),'street-office-f-navy');
 assert.deepEqual(await page.evaluate(()=>VoidCharacterCreator.stored().accessories.sort()),['locks-street-merc','wear-street-office-m']);
 await shot('wake',90);
 if(process.env.PODS==='1'||process.env.AISLE==='1'){
  await page.keyboard.press('q'); await shot('controls');
  await page.keyboard.press('q');
  for(const [side,pitch] of [['inside',0],['vending',0],['hatch',-.82],['hatch',.66],['hatch',0]]){
    await page.evaluate(([side,pitch])=>Object.assign(walker,{yaw:VoidDistrictArea.POD_VIEW[side],pitch}),[side,pitch]); await shot(side+pitch);
  }
  const verification=await page.evaluate(()=>{
    const s=VoidBabylon.scene,l=s.getLightByName('ncz-berth'), rows=s.materials.filter(m=>/^ncz-(berth-seal|tesana-pod-(paint|fabric|rib|vent|facade|lining)|pod-mattress)$/.test(m.name));
    return {lamp:l&&[l.getAbsolutePosition().asArray(),l.intensity,l.includedOnlyMeshes.map(m=>m.material.name)],surfaces:rows.map(m=>[m.name,m.emissiveColor.asArray(),!!m.emissiveTexture])}
  });
  metrics.berth=verification;
  const plates=await page.evaluate(()=>VoidBabylon.scene.meshes.filter(m=>m.material?.name==='ncz-berth-index').map(m=>[m.getTotalVertices(),m.isPickable]));
  assert.deepEqual(plates,[[40,false]],'Ten non-interactive ID plates must batch together');
  assert.ok(verification.surfaces.some(([name])=>name==='ncz-berth-seal'));
  assert.ok(verification.surfaces.length>=8&&verification.surfaces.every(([,c,t])=>!t&&c.every(v=>v===0)));
  if(quality!=='low')assert.ok(verification.lamp[2].includes('ncz-tesana-pod-fabric'));
  await page.evaluate(()=>{VoidPodMusic.setLighting('reading');walker.pitch=.66});
  await shot('reading');
  if(quality!=='low')assert.ok(await page.evaluate(()=>VoidBabylon.scene.getLightByName('ncz-berth').intensity)>verification.lamp[1]);
  await page.evaluate(()=>{VoidPodMusic.setLighting('rest');walker.pitch=0});
  await page.keyboard.press('v'); await page.waitForSelector('.pod-vend:not([hidden])',{timeout:3500});await shot('vendor');
  await page.click('[data-vend=back]');await page.evaluate(()=>Object.assign(walker,{yaw:VoidDistrictArea.POD_VIEW.hatch,pitch:0}));await page.waitForTimeout(500);
 }
 const point=await page.evaluate(()=>{for(let y=0;y<innerHeight;y+=12)for(let x=0;x<innerWidth;x+=12){const h=VoidNeoChinatown.podPick(x,y);if(h&&h.kind==='exit'&&h.distance<4)return [x,y]}});
 assert.ok(point);await page.mouse.click(...point);
 await page.waitForFunction(()=>mode==='walking'&&!state.story.flags.podWakePending);
 metrics.transition=await page.evaluate(()=>{VoidBabylon.scene.onAfterRenderObservable.remove(obs);return Math.max(...gaps)});
 await shot('exit',90);
 const exit=metrics.shots.at(-1);
 assert.deepEqual(exit.objects,[]);assert.deepEqual(exit.lights,[]);
 if(process.env.PODS==='1'||process.env.AISLE==='1'){
  await page.keyboard.press('k');
  await page.waitForTimeout(300);
  // Re-enter through the gameplay routine and make sure the single light follows
  // both rows. End at berth 01 to leave the saved position as it was.
  for(const index of [2,3,4,5,6,7,8,9,10,1]){
   assert.ok(await page.evaluate(i=>enterSleepingPod(i),index));
   await page.waitForFunction(({i,low})=>{
    if(mode!=='pod-waking'||state.story.flags.activePod!==i)return false;
    const lamp=VoidBabylon.scene.getLightByName('ncz-berth');
    if(low)return !lamp;
    const source=lamp.getAbsolutePosition();
    return Math.abs(source.x-walker.x)<.01&&Math.abs(source.y-walker.y-.28)<.01&&Math.abs(source.z-walker.z)<.01;
   },{i:index,low:quality==='low'},{timeout:5000});
   if(index===10)await shot('upper',60);
   await page.keyboard.press('e');
   await page.waitForFunction(()=>mode==='walking',null,{timeout:8000});
  }
  await page.keyboard.down('w');await page.waitForTimeout(790);await page.keyboard.up('w');await shot('aisle');
  await page.evaluate(()=>Object.assign(walker,{x:131.51,z:-114.93,yaw:Math.PI,pitch:-.08}));await shot('berths');
  for(const [name,x,z,yaw,pitch] of [['bank',126.9,-110.6,Math.PI,0],['plate',132.55,-116.45,Math.PI+.97,.14],['side',130.02,-116.31,Math.PI-.96,.18]]){
    await page.evaluate(p=>Object.assign(walker,p),{x,z,yaw,pitch});await shot(name);
  }
 }
 if(process.env.AISLE==='1'){
  const fixtures=await page.evaluate(()=>{
   const s=VoidBabylon.scene,meshes=s.meshes.filter(m=>m.name.startsWith('district:aisle-')&&m.getTotalVertices());
   return [meshes.length,meshes.some(m=>m.isPickable),s.lights.filter(l=>l.name.startsWith('ncz-service-')&&l.includedOnlyMeshes.length===1).length];
  });
  assert.deepEqual(fixtures,fallback?[0,false,0]:[7,false,quality==='low'?0:3]);
  async function at(name,lx,lz,yaw,pitch=0,n=80){
    await page.evaluate(([x,z,yaw,pitch])=>{
      [walker.x,walker.z]=VoidNeoChinatown.toWorld(x,z);Object.assign(walker,{yaw,pitch})
    },[lx,lz,yaw,pitch]);await page.waitForTimeout(600);await shot(name,n);
  }
  await at('ladder',5.7,73.16,Math.PI+.48,0,300);
  await at('rungs',7.61,74.5,Math.PI-.8,-.11);
  await at('wall',-6.5,75,Math.PI/4,0);
  await at('wardrobe',-9,73.5,0,.065,300);
  await page.keyboard.press('e');await page.waitForSelector('#character-creator.on',{timeout:5000});await ready();
  await page.keyboard.press('Escape');await page.waitForFunction(()=>mode==='walking');
  await at('steps',10.34,74.4,-Math.PI/2,-.04,300);
  await at('rail',11.82,71.77,-2.36,-.05);
  await at('climb',12.4,74.4,-Math.PI/2,-.25);
  await page.keyboard.press('e');await page.waitForFunction(()=>{const [x,z]=VoidNeoChinatown.toWorld(30.6,66.5);return Math.hypot(walker.x-x,walker.z-z)<.1});
  await shot('terrace');
  await at('return',30.6,66.5,Math.PI-.38);
  await page.keyboard.press('e');await shot('down');
  assert.ok(await page.evaluate(()=>{const [x,z]=VoidNeoChinatown.toWorld(12.6,74.4);return Math.hypot(walker.x-x,walker.z-z)<.1}));
  await at('hall',0,74.3,0);
  if(process.env.TERMINALS==='1'){
   const expected=await page.evaluate(()=>walkingLocation.kiosks.filter(k=>k.kit==='scanner_kiosk_1m').length);
   const check=await page.evaluate(()=>{
    const s=VoidBabylon.scene,mesh=s.meshes.filter(m=>m.name.startsWith('district:service-terminal-')&&m.getTotalVertices());
    const trim=s.meshes.find(m=>m.name==='district:aisle-wardrobe-case'&&m.getTotalVertices())?.material;
    const lights=s.lights.filter(l=>l.name.startsWith('ncz-terminal-'));
    return {count:mesh.length,lamps:lights.length,shared:mesh.every(m=>!m.isPickable&&trim&&m.material===trim),
     scoped:lights.every(l=>l.includedOnlyMeshes.length>0&&l.includedOnlyMeshes.every(m=>mesh.includes(m))),
     controls:s.meshes.filter(m=>m.material?.name==='ncz-vendor-display'&&m.isEnabled()).length};
   });
   assert.equal(check.count,fallback||process.env.BLOCK_TERMINAL==='1'?0:expected);
   const expectedLamps=await page.evaluate(()=>new Set(walkingLocation.kiosks.filter(k=>k.kit==='scanner_kiosk_1m').map(k=>k.x<10)).size);
   assert.equal(check.lamps,quality==='low'||!check.count?0:expectedLamps);
   assert.ok(check.shared&&check.scoped);
   assert.equal(check.controls,1);
   const placements=await page.evaluate(()=>walkingLocation.kiosks);
   for(const k of placements){
    await at(k.id,k.x,k.z+1.55,0,.38,120);
    const selected=await page.evaluate(()=>VoidExplorer.select(walker,walkingLocation,i=>!i.when||VoidStory.matches(state,i.when))?.id);
    assert.equal(selected,k.id);
    await page.keyboard.press('KeyE');
    await page.waitForSelector('dialog[aria-label="Vendor catalog"][open]',{timeout:5000});
    await page.getByRole('dialog',{name:'Vendor catalog'}).getByRole('button',{name:'Close',exact:true}).click({timeout:15000});
    await page.waitForSelector('dialog[aria-label="Vendor catalog"][open]',{state:'hidden',timeout:5000});
   }
   await at('kiosk-return',0,74.3,0);
  }
  if(process.env.VENDING==='1'){
   await at('vend-bank',-3.3,49.5,Math.PI/2,.14,200);
   if(process.env.BLOCK_OUTER==='1')await page.waitForFunction(()=>VoidBabylon.scene.meshes.filter(m=>m.name.startsWith('district-stock-')).length===3);
   const stats=await page.evaluate(()=>{
    const s=VoidBabylon.scene;
    const products=s.meshes.filter(m=>m.name.startsWith('district-stock-'));
    const cases=s.meshes.filter(m=>m.name.startsWith('district:dispenser-')&&m.getTotalVertices());
    const lights=s.lights.filter(l=>l.name.startsWith('ncz-case-'));
    const shared=s.meshes.find(m=>m.name==='district:aisle-wardrobe-case'&&m.getTotalVertices())?.material;
    return {shells:cases.length,groups:products.length,lights:lights.length,shared:cases.every(m=>shared&&m.material===shared&&!m.isPickable),
     paper:products.every(m=>!m.isPickable&&!m.material.emissiveTexture&&m.material.emissiveColor.asArray().every(c=>c===0)&&m.material.albedoTexture&&m.getTotalVertices()>800),
     slots:products.map(m=>m.lightSources.findIndex(l=>l.name.startsWith('ncz-case-'))),
     scope:lights.every(l=>l.includedOnlyMeshes.every(m=>products.includes(m)||cases.includes(m)||m.material?.name==='ncz-dr-vending-cap'))};
   });
   console.log('shelf metrics',JSON.stringify(stats));
   assert.equal(stats.shells,fallback||process.env.BLOCK_DISPENSER==='1'?0:stats.groups);
   assert.ok(stats.shared&&stats.paper&&stats.scope&&stats.groups>0&&stats.lights===stats.groups);
   assert.ok(stats.slots.every(n=>n>=0&&n<4));
   for(const [name,x,z] of [['drinks',-4.72,47.6],['dispensary',-5.43,49.5],['neurohackers',-4.72,51.4]]){
    await at('vend-'+name,x,z,Math.PI/2,name==='dispensary'?.29:.1);
    const selected=await page.evaluate(()=>VoidExplorer.select(walker,walkingLocation,i=>!i.when||VoidStory.matches(state,i.when))?.id);
    assert.equal(selected,'vend-'+name);
    await page.keyboard.press('KeyE');
    const dialog=page.getByRole('dialog',{name:'Vendor catalog'});
    await dialog.waitFor({timeout:6500});
    await dialog.getByRole('button',{name:'Close',exact:true}).click({timeout:15000});
    await dialog.waitFor({state:'hidden',timeout:4000});
   }
   await at('vend-return',0,74.3,0);
  }
  if(process.env.LOUNGE==='1'){
   await at('bar-approach',3.1,33.8,-2.04,.08);
   await at('bar-seats',7.2,35.9,-.66,.25);
   await at('bar-nyx',10,36.6,Math.PI,.06,180);
   await page.waitForFunction(()=>VoidBabylon.scene.animationGroups.some(a=>a.name.startsWith('crowd:npc-nyx-')&&a.isPlaying),null,{timeout:20000});
   const bar=await page.evaluate(()=>{
    const s=VoidBabylon.scene,meshes=s.meshes.filter(m=>m.getTotalVertices()&&m.isEnabled());
    const hardware=key=>meshes.filter(m=>m.name.startsWith('district:'+key+'-')&&!m.isPickable).length;
    const actor=meshes.filter(m=>m.name.startsWith('crowd:npc-nyx-'));
    const active=actor.map(m=>m.lightSources.slice(0,m.material.maxSimultaneousLights).filter(l=>l.name.startsWith('ncz-lounge-')).length);
    const emission=s.materials.filter(m=>m.name.startsWith('ncz-lounge-')&&m.emissiveColor).filter(m=>m.emissiveTexture||m.emissiveColor.asArray().some(c=>c!==0));
    return {counter:hardware('oxygen'),seats:hardware('booth'),active,emission:emission.map(m=>m.name)};
   });
   assert.equal(bar.counter,fallback||process.env.BLOCK_LOUNGE==='1'?0:1);
   assert.equal(bar.seats,fallback||process.env.BLOCK_LOUNGE==='1'?0:2);
   assert.deepEqual(bar.emission,[]);
   assert.ok(bar.active.length&&bar.active.every(n=>n===(quality==='low'?1:3)));
   assert.equal(await page.evaluate(()=>VoidExplorer.select(walker,walkingLocation,i=>!i.when||VoidStory.matches(state,i.when))?.id),'district-bar');
   await page.keyboard.press('KeyE');
   await page.waitForFunction(()=>speech?.lines[speech.index]?.who==='Bartender'&&VoidBabylon.scene.animationGroups.some(a=>a.name==='crowd:npc-nyx-talk'&&a.isPlaying),null,{timeout:6000});
   await shot('bar-dialogue',20);
   await page.waitForFunction(()=>!speech&&mode==='walking'&&VoidBabylon.scene.animationGroups.some(a=>a.name==='crowd:npc-nyx-idle'&&a.isPlaying),null,{timeout:24000});
   await at('bar-return',0,74.3,0);
  }
  if(process.env.STUDIO==='1'){
   const blocked=fallback||process.env.BLOCK_STUDIO==='1';
   await at('vr-rack',-5.8,30.4,0,.08);
   await at('vr-floor',-3.1,35.9,Math.PI/2,.05);
   await at('vr-view',-5.91,36,Math.PI/2,.2);
   const result=await page.evaluate(()=>{
    const s=VoidBabylon.scene,meshes=s.meshes.filter(m=>m.isEnabled()&&m.getTotalVertices());
    const count=prefix=>meshes.filter(m=>m.name.startsWith(prefix)).length;
    const p=s.materials.find(m=>m.name==='ncz-dr-vr-pad-dots');
    const scr=s.textures.find(t=>t.name==='ncz-vr-terminal-screen');
    const selected=VoidExplorer.select(walker,walkingLocation,i=>!i.when||VoidStory.matches(state,i.when));
    return [selected?.id,count('district:cradle-'),count('district:concourse-'),count('kiosk-screen'),
     s.lights.filter(l=>l.name.startsWith('ncz-studio-')&&l.includedOnlyMeshes.length).length,
     !!p?.albedoTexture&&!p.emissiveTexture&&p.emissiveColor.asArray().every(c=>c===0),
     scr?.getSize().width,VoidVR.listed().filter(e=>e.status==='ready').map(e=>e.id)];
   });
   console.log('VR fittings',result);
   assert.deepEqual(result.slice(0,7),['district-vr',blocked?0:1,blocked?0:1,1,blocked?2:4,true,512]);
   await page.keyboard.press('KeyE');
   await page.locator('#vr-menu').waitFor({state:'visible'});
   const choices=await page.locator('#vr-menu [data-vr^="pick:"]').evaluateAll(nodes=>nodes.map(n=>n.dataset.vr.slice(5)));
   assert.ok(choices.length>0);
   assert.deepEqual(choices,result[7]);
   await page.locator('#vr-menu [data-vr=close]').click();
   await page.waitForFunction(()=>mode==='walking');
   await at('vr-north',-7.7,32.3,Math.PI/2,.1);
   await at('vr-south',-7.7,39.1,Math.PI/2,.1);
   await at('vr-return',0,74.3,0);
  }
  if(process.env.CABINETS==='1'){
   const {GAMES}=require('../void-runner/district-arcade.js');
   const cabinets=await page.evaluate(()=>VoidNeoChinatown.arcade);
   await at('arcade-door',-4.55,61.9,Math.PI/2,.12);

    const receivers=await page.evaluate(()=>{
      const s=VoidBabylon.scene;
      const wall=s.meshes.find(m=>m.material?.name==='ncz-arcade-wall'&&m.getTotalVertices());
      if(!wall)return null;
      return [wall.material.emissiveColor.asArray(),!!wall.material.emissiveTexture,
       wall.lightSources.slice(0,4).filter(l=>l.name.startsWith('ncz-cabinets-')).length,
       s.materials.filter(m=>m.name.startsWith('ncz-arcade-screen-')&&m.emissiveTexture?.level>1).length];
    });
    console.log('arcade lining',JSON.stringify(receivers));
    assert.deepEqual(receivers,[[0,0,0],false,2,5]);
   const counts=await page.evaluate(()=>{
    const scene=VoidBabylon.scene,all=scene.meshes.filter(m=>m.isEnabled());
    const shells=all.filter(m=>m.name.startsWith('district:cabinet-')&&m.getTotalVertices());
    return [shells.length,all.filter(m=>m.name==='arcade-cab-screen').length,
     scene.textures.filter(t=>t.name.startsWith('ncz-arcade-screen-')).length,
     shells.every(m=>!m.isPickable&&m.lightSources.slice(0,4).filter(l=>l.name.startsWith('ncz-cabinets-')).length===2),
     scene.materials.filter(m=>/^ncz-(arcade-poster-|arcade-carpet|hotel-cabinet)/.test(m.name)).every(m=>!m.emissiveTexture&&m.emissiveColor.asArray().every(c=>c===0))];
   });
   assert.deepEqual(counts,[fallback||process.env.BLOCK_CABINET==='1'?0:cabinets.length,5,5,true,true]);
   for(const c of cabinets){
    const game=GAMES[c.game];
    await at(c.id,c.x+1.35,c.z,Math.PI/2,.12);
    const selected=await page.evaluate(()=>VoidExplorer.select(walker,walkingLocation,i=>!i.when||VoidStory.matches(state,i.when))?.game);
    assert.equal(selected,c.game);
    await page.keyboard.press('KeyE');
    const frame=page.frameLocator('iframe[title="'+game.title+'"]');
    await frame.locator('body').waitFor({timeout:10000});
    assert.equal(await frame.locator('body').evaluate(b=>b.ownerDocument.location.pathname),'/'+game.page);
    await page.locator('[data-arcade=leave]').click();
    await page.waitForFunction(()=>mode==='walking',null,{timeout:5000});
    assert.equal(await page.locator('iframe[title="'+game.title+'"]').count(),0);
   }
   await at('arcade-return',0,74.3,0);
  }
  if(process.env.BRIEFING==='1'){
   const visible=()=>page.evaluate(()=>VoidBabylon.scene.getMeshByName('district:aisle-briefing-table')?.isEnabled()||false);
   await at('meeting',-.55,62.5,-Math.PI/2,-.06);
   assert.equal(await visible(),false);
   assert.equal(await page.evaluate(()=>VoidBabylon.scene.getMeshByName('meeting-door')?.isEnabled()),true);
   if(!fallback){
    // Only change presentation in this test. Keep collision and mission flags intact.
    for(const closed of [false,true]){
     await page.evaluate(v=>VoidBabylon.scene.getMeshByName('meeting-door').setEnabled(v),closed);
     await page.waitForFunction(v=>VoidBabylon.scene.getMeshByName('district:aisle-briefing-table').isEnabled()===!v,closed,{timeout:5000});
    }
   }
   // Survey the interior without setting meetingOpen or unlocking any objective.
   await at('table',4.35,62.5,-Math.PI/2,.13);
   assert.equal(await visible(),!fallback);
   await at('chairs',6.8,59.6,-2.30,.32);
   await at('screen',10.8,62.5,-Math.PI/2,-.1);
   await at('iris',12.43,45.89,Math.PI);
   assert.equal(await visible(),false);
   const hasDisplay=await page.evaluate(()=>VoidBabylon.scene.meshes.some(m=>m.name==='counter-register'));
   assert.equal(hasDisplay,!bareCounter);
   await page.waitForFunction(()=>['iris','admin'].every(id=>VoidBabylon.scene.getTransformNodeByName('npc-'+id)?.getChildMeshes().some(m=>m.getTotalVertices())),null,{timeout:15000});
   const illumination=await page.evaluate(()=>['iris','admin'].map(id=>{
    const staff=VoidBabylon.scene.getTransformNodeByName('npc-'+id);
    return staff.getChildMeshes().filter(m=>m.getTotalVertices()).map(m=>
     m.lightSources.slice(0,m.material.maxSimultaneousLights).filter(l=>l.name.startsWith('ncz-shop-staff-'+id+'-')).length);
   }));
   for(const meshes of illumination)assert.ok(meshes.length&&meshes.every(n=>n===(quality==='low'||bareCounter?0:2)));

   for(const [name,x,id] of [['iris',12.43,'district-iris'],['admin',8.12,'admin']]){
    await at(name+'-prompt',x,45.89,Math.PI);
    const selected=await page.evaluate(()=>VoidExplorer.select(walker,walkingLocation,i=>!i.when||VoidStory.matches(state,i.when))?.id);
    assert.equal(selected,id);
   }
   await at('hall-return',0,74.3,0);
  }
  if(process.env.PASSAGE==='1'){
   const blocked=process.env.BLOCK_PASSAGE==='1';
   const verify=async area=>{
    const snapshot=await page.evaluate(()=>{
     const s=VoidBabylon.scene,all=s.meshes.filter(m=>m.isEnabled()&&m.getTotalVertices());
     const count=p=>all.filter(m=>m.name.startsWith(p)).length;
     const metal=s.materials.filter(m=>m.name.startsWith('ncz-entry-kit_'));
     const faces=s.materials.filter(m=>m.name.startsWith('ncz-door-face-'));
     const lights=s.lights.filter(l=>l.name.startsWith('ncz-portal-'));
     return [walkingLocation.area,count('entry:leaf-'),count('entry:reader-'),count('entry-reader-glass'),
      metal.length>0&&metal.every(m=>!m.emissiveTexture&&m.emissiveColor.asArray().every(c=>!c)),
      faces.length===2&&faces.every(m=>m.albedoTexture&&m.emissiveTexture?.name===m.name+'-lamps'),
      lights.length,lights.every(l=>l.includedOnlyMeshes.length>0&&!l.includedOnlyMeshes.some(m=>m.isDisposed())),
      VoidDistrict.history.slice(-4)];
    });
    console.log('passage',snapshot);
    assert.deepEqual(snapshot.slice(0,8),[area,blocked?0:8,blocked?0:1,blocked?0:1,true,true,3,true]);
    return snapshot.at(-1);
   };
   const cross=async(area,yaw)=>{
    await page.evaluate(y=>Object.assign(walker,{yaw:y,pitch:0}),yaw);
    await page.keyboard.down('w');
    try{await page.waitForFunction(()=>VoidDistrict.busy,null,{timeout:15000});}
    finally{await page.keyboard.up('w');}
    await page.waitForFunction(()=>!document.getElementById('district-transition').hidden,null,{timeout:8000});
    await page.screenshot({path:path.join(out,label+'-scan-'+area+'.png')});
    await page.waitForFunction(()=>!VoidDistrict.busy&&mode==='walking',null,{timeout:150000});
    assert.deepEqual(await verify(area),['DESTINATION_LOADING','DESTINATION_READY','EXIT_DOOR_OPEN','COMPLETE']);
   };
   await at('exit-approach',0,29.6,0,.08);await verify('interior');
   await at('exit-reader',1.02,24.57,-1.52,.32);
   await at('exit-chamber',0,24.93,0,.08);
   await cross('street',0);
   await at('street-out',0,18.1,0,.04);
   if(process.env.MASONRY==='1'){
    const missing=process.env.BLOCK_PAINT==='1';
    if(!missing)await page.waitForFunction(()=>VoidBabylon.scene.textures.some(t=>t.name.endsWith('paint.webp')&&t.isReady()),null,{timeout:20000});
    const check=await page.evaluate(()=>{
     const s=VoidBabylon.scene,m=s.getMaterialByName('ncz-alley-brick');
     const walls=s.meshes.filter(x=>x.material===m&&x.isEnabled()&&x.getTotalVertices());
     const paint=m.pluginManager?.getPlugin('StreetPaint');
     const texture=paint?.pigment;
     return [m.getClassName(),m.emissiveColor.asArray(),!!m.emissiveTexture,m.metallic,m.roughness,
       !!m.bumpTexture,!!m.albedoTexture,!!paint,
       [texture?.getSize().width,texture?.getSize().height],walls.length>0&&walls.every(w=>m.isReady(w)),s.meshes.filter(x=>x.name==='alley-lamp-wash').length];
    });
    console.log('masonry',check);
    assert.deepEqual(check,['PBRMaterial',[0,0,0],false,0,.86,true,true,true,missing?[1,1]:[2048,1024],true,0]);

    const ground=await page.evaluate(()=>{
      const s=VoidBabylon.scene;
      const lightOn=['ncz-alley-asphalt','ncz-dumpster'].map(name=>{
        const m=s.getMaterialByName(name);
        return [!!m?.pluginManager?.getPlugin('LaneReceiver'),m?.emissiveColor.asArray(),!!m?.emissiveTexture];
      });
      return [lightOn,s.meshes.filter(m=>m.name.startsWith('alley-lamp-pool')).length];
    });
    console.log('road lighting',JSON.stringify(ground));
    assert.deepEqual(ground,[[[true,[0,0,0],false],[true,[0,0,0],false]],0]);
    await at('paint-watch',1.77,15.41,0,-.06);
    await at('paint-cat',6.19,16.22,Math.PI,0);
    await at('paint-west',-1.1,16.98,-1.18,.035);
    await at('paint-koi',9.55,16.72,0,.035);
    await at('paint-mouth',48.5,16.22,1.45,.035);
   }

   if(process.env.SIDE_ART==='1'){
    const missing=process.env.BLOCK_SIDES==='1';
    if(!missing)await page.waitForFunction(()=>VoidBabylon.scene.textures.some(t=>t.name.endsWith('lanes.webp')&&t.isReady()),null,{timeout:20000});

    await at('north-connector',15.2,8.1,Math.PI,.035);
    const pavement=await page.evaluate(()=>{
      const s=VoidBabylon.scene;
      const maps=s.textures.filter(t=>t.name==='ncz-local-irradiance');
      const materials=['back-floor','ncz-crosswalk','ncz-asphalt','ncz-shopfront','ncz-paving'];
      const lit=materials.every(name=>{
        const m=s.getMaterialByName(name);
        return m&&!m.emissiveTexture&&m.emissiveColor.asArray().every(c=>c===0)&&
          m.pluginManager?.getPlugin('StreetLightMap')?.hasTexture(maps[0]);
      });
      const floor=s.meshes.find(m=>m.name==='back-floor-oldtown');
      const ray=s.activeCamera.getForwardRay(5);
      ray.direction.set(0,-1,0);
      const hit=s.pickWithRay(ray,m=>m===floor);
      return [maps.length,maps[0]?.getSize().width,maps[0]?.getSize().height,
        lit,!!hit?.hit,floor?.material.isReady(floor)];
    });
    console.log('pavement',JSON.stringify(pavement));
    assert.deepEqual(pavement,[1,256,320,true,true,true]);
    await at('crossing-null',56.9,16.6,-Math.PI/2,.035);
    await at('north-mural',32.55,6.53,0,.047);
    const side=await page.evaluate(()=>{
     const s=VoidBabylon.scene,ray=s.activeCamera.getForwardRay(5);
     const walls=s.materials.filter(m=>m.name.startsWith('ncz-painted-'));
     const hit=s.pickWithRay(ray,m=>walls.includes(m.material));
     return {hit:!!hit?.hit,walls:walls.map(m=>{
      const t=m.pluginManager?.getPlugin('StreetPaint')?.pigment;
      return [m.getClassName(),m.emissiveColor.asArray(),!!m.emissiveTexture,t?.getSize().width,t?.getSize().height];
     })};
    });
    console.log('north mural',JSON.stringify(side));
    assert.ok(side.hit&&side.walls.length>0);
    for(const wall of side.walls)assert.deepEqual(wall,['PBRMaterial',[0,0,0],false,...(missing?[1,1]:[2048,1920])]);
   }
   await at('street-return',-.24,15.9,Math.PI,.05);
   await at('street-scanner',-.3,21.13,Math.PI,.06);
   await cross('interior',Math.PI);
   await at('exit-return',0,29.6,0,.08);
   await at('hall-return',0,74.3,0);
  }
 }
 const reopen=async()=>{await page.evaluate(()=>VoidCharacterCreator.open({context:'wardrobe'}));await ready()};
 const check=()=>page.evaluate(()=>[mode,VoidCharacterCreator.stored().look,VoidBabylon.scene.meshes.filter(m=>m.name==='fitting-bay').length,VoidBabylon.scene.postProcessRenderPipelineManager?.supportedPipelines?.find(p=>p.name==='void-look')?.sharpen?.colorAmount]);
 const initial=await check();
 await reopen();await page.waitForFunction(()=>VoidBabylon.scene.meshes.some(m=>m.name==='fitting-bay'));
 await page.keyboard.press('Escape');await page.waitForFunction(()=>mode==='walking');
 assert.deepEqual(await check(),initial);
 await page.route('**/fitting-bay.glb',r=>r.abort());
 await reopen();await page.waitForTimeout(1100);
 assert.equal((await check())[2],0);
 await page.click('[data-cc=confirm]');await page.waitForFunction(()=>mode==='walking');
 assert.deepEqual(await check(),initial);
 await page.reload();await page.waitForFunction(()=>window.VoidStartup?.started&&VoidAccount.user?.uid==='test-pilot'&&!VoidAccount.busy);
 await page.click('[data-action=menu-continue]');
 await page.waitForFunction(()=>mode==='pod-waking'||mode==='walking'||mode==='character-creator');
 assert.equal(await page.evaluate(()=>VoidCharacterCreator.isOpen),false);
 assert.equal(await page.evaluate(()=>VoidCharacterCreator.stored().look),'street-office-f-navy');
 assert.deepEqual(await page.evaluate(()=>[...VoidCharacterCreator.stored().accessories].sort()),['locks-street-merc','wear-street-office-m']);
 metrics.missing=[...missing];metrics.sizes=sizes;
 fs.writeFileSync(path.join(out,label+'.json'),JSON.stringify(metrics));
 assert.deepEqual(errors,[]);
 console.log('Passed',metrics.entry,metrics.transition,missing.size);
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
