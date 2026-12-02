// Use TEA_MODEL_DIR and TEA_PATCH_DIR for local licensed assets, or SITE_TEST_URL for the release.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
const local=!process.env.SITE_TEST_URL,base=process.env.SITE_TEST_URL||'http://localhost:5187',root=path.resolve(__dirname,'..');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE,args:['--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
 try{
  const page=await browser.newPage({serviceWorkers:'block'});page.on('pageerror',e=>console.error(e.message));page.on('console',m=>{if(['warning','error'].includes(m.type())||m.text().includes('not on this machine'))console.log(m.text().slice(0,240));});
  if(local)await page.route('**/void-runner/**',async route=>{
   const uri=new URL(route.request().url()).pathname,name=path.basename(uri);
   const file=uri.includes('/face-patches-private/')?path.join(process.env.TEA_PATCH_DIR,name):
    /npc-(nomi|se7en)\.vrpak$/.test(uri)?path.join(process.env.TEA_MODEL_DIR,name):path.join(root,uri.slice(1));
   try{await route.fulfill({path:file});}catch{await route.fulfill({status:404,body:''});}
  });
  await page.route('**/__tea_room_check',r=>r.fulfill({contentType:'text/html',body:'<canvas width="480" height="360"></canvas><script>let renderLine=()=>{},speech=null,screen=document.body;</script>'}));
  await page.goto(base+'/__tea_room_check');
  const graph=local?require('../void-runner/chance-encounter-tea-duo.json'):(await (await page.request.get('https://the-darknet-district-site.onrender.com/api/void-runner/chance-encounters')).json()).encounters.find(g=>g.id==='tea-duo');
  assert.ok(graph?.enabled);
  for(const name of ['vendor/babylon-8.26.0.js','vendor/babylonjs-loaders-8.26.0.min.js','asset-pipeline.js','face-patches.js','npc-lip-sync.js','modules.js','ncz-underground.js','crowd.js','vr-companions.js','voice-clips.js','npc-advanced-interactions.js','tea-duo.js','chance-encounter-game.js'])await page.addScriptTag({url:base+'/void-runner/'+name});
  const rehearsal=structuredClone(graph);
  if(process.env.TEA_SEATING_CHECK)rehearsal.settings.invites=['inviteSit','joinSofa'];
  await page.evaluate(graph=>{
   const B=BABYLON,T=VoidTeaDuo,scene=new B.Scene(new B.Engine(document.querySelector('canvas'),true));
   window.VoidNetwork={request:async()=>({encounters:[graph]})};window.VoidBabylon={scene};window.mode='walking';
   const [x,z]=T.door(),y=T.placement('nomi').y;
   window.walker={x:x-.85,z,y:y+1.6};window.walkingLocation={id:'neochinatown',area:'street',quarter:'underground',solids:[]};
   const cam=new B.FreeCamera('visitor',new B.Vector3(walker.x,y+1.5,z),scene);
   cam.setTarget(new B.Vector3(T.placement('nomi').x,y+1.2,z));new B.HemisphericLight('room',B.Axis.Y,scene);
   const ctx=new AudioContext();window.events=[];window.phrases=[];new MutationObserver(()=>{const text=document.querySelector('.tea-duo-choices')?.textContent;if(text&&phrases.at(-1)!==text)phrases.push(text);}).observe(document.body,{subtree:true,childList:true});window.peaks={nomi:0,se7en:0};window.leaks=0;window.moves={nomi:0,se7en:0};
   window.VoidAudio={speak(id,text,a,b,c,d,actor){events.push(id);phrases.push(text);VoidVoiceClips.speak({characterId:id,text,actor,bus:ctx.destination});return true;},cancel:()=>VoidVoiceClips.cancel()};
   window.announce=()=>{};
   scene.onBeforeRenderObservable.add(()=>{
    const actor=T.figure(events.at(-1)||'nomi');if(actor){const eye=actor.head.computeWorldMatrix(true).getTranslation();cam.setTarget(eye);}
   });
   scene.onAfterRenderObservable.add(()=>{
    for(const id of T.MEMBERS){const f=T.figure(id);if(!f)continue;
     moves[id]=Math.max(moves[id],Math.hypot(f.node.position.x-f.home.x,f.node.position.z-f.home.z));
     const v=Math.max(0,...VoidLipSync.inspect(f.node).targets.map(t=>t.t.influence));
     if(events.at(-1)===id)peaks[id]=Math.max(peaks[id],v);else if(v>.02)leaks++;
    }
   });
   scene.getEngine().runRenderLoop(()=>scene.render());ctx.resume();
  },rehearsal);
  try{await page.waitForFunction(()=>peaks.nomi>.1&&peaks.se7en>.1,null,{timeout:120000});}
  catch(e){console.error(await page.evaluate(()=>({events,peaks,moves,ready:VoidTeaDuo.ready,state:VoidTeaDuo.state,played:VoidVoiceClips.played,now:VoidVoiceClips.now,figs:VoidTeaDuo.MEMBERS.map(id=>{const f=VoidTeaDuo.figure(id);return f&&[f.post,f.clip,f.node.position.asArray(),VoidLipSync.inspect(f.node).targets.length];})})));throw e;}
  const report=await page.evaluate(()=>({events,peaks,moves,leaks}));assert.deepEqual(report.events.slice(0,2),['nomi','se7en']);assert.equal(report.leaks,0);assert.ok(Object.values(report.moves).every(n=>n>.35));
  if(process.env.TEA_SEATING_CHECK){
   const choice=page.locator('.tea-duo-choices button').first();
   try{await choice.waitFor({timeout:120000});}catch(e){
    console.log(await page.evaluate(()=>({events,phrases,buttons:[...document.querySelectorAll('button')].map(b=>b.textContent),state:VoidTeaDuo.state,activity:VoidTeaDuo.activity})));throw e;}assert.match(await choice.innerText(),/Sit together/);await choice.click();
   await page.evaluate(()=>Object.assign(walker,VoidTeaDuo.groupSeats().player.stand));
   await page.waitForFunction(()=>VoidTeaDuo.seated&&VoidTeaDuo.MEMBERS.every(id=>VoidTeaDuo.figure(id).post==='sit'),null,{timeout:45000});
   await page.getByRole('button',{name:'Stand up',exact:true}).click();
   assert.equal(await page.evaluate(()=>VoidTeaDuo.seated),false);report.seating='Both hosts and guest seated, then stood';
  }
  await page.evaluate(()=>{walker.x=VoidTeaDuo.door()[0]+1;});
  await page.waitForFunction(()=>!VoidTeaDuo.seated&&VoidTeaDuo.MEMBERS.every(id=>{const f=VoidTeaDuo.figure(id);return f.post==='sit'&&Math.hypot(f.node.position.x-f.home.x,f.node.position.z-f.home.z)<.1&&VoidLipSync.inspect(f.node).targets.every(t=>t.t.influence<.01);}),null,{timeout:45000});
  for(const name of ['voice-imports.js','chance-encounter.js','chance-encounter-editor.js'])await page.addScriptTag({url:base+'/void-runner/'+name});
  await page.evaluate(async graph=>{
   const host=document.createElement('div');document.body.append(host);
   await VoidEncounterEditor.mount(host,{uid:'qa',authorized:true,request:async (route,body)=>{
    if(!body)return {encounters:[{id:graph.id,revision:1,live:graph,draft:graph}]};
    if(route!=='developer/chance-encounters'||body.action!=='save')throw Error('Unexpected editor request');
    window.savedRoom=body.graph;return {id:graph.id,revision:2,draft:body.graph,live:graph};
   }});
  },graph);
  await page.getByLabel('Select an encounter').selectOption('tea-duo');
  await page.getByLabel('Encounter probability (%)').fill('42');
  await page.getByLabel('Speaker',{exact:true}).selectOption('se7en');
  await page.getByLabel('Dialogue pool').selectOption('inviteDance');
  await page.getByLabel('On accepting inviteDance').selectOption('sit');
  await page.getByRole('button',{name:'Save draft',exact:true}).click();
  await page.waitForFunction(()=>window.savedRoom?.conditions.chance===42);
  assert.deepEqual(await page.evaluate(()=>[savedRoom.dialogue.length,savedRoom.settings.branches.inviteDance]),[250,'sit']);
  console.log(JSON.stringify({...report,editorDraft:'passed'}));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
