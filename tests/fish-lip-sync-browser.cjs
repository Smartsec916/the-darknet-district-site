const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {chromium}=require('playwright'),root=path.resolve(__dirname,'..');
const scripts=['vendor/babylon-8.26.0.js','vendor/babylonjs-loaders-8.26.0.min.js','asset-pipeline.js','face-patches.js','npc-lip-sync.js','voice-clips.js'];
const html='<canvas id="view" width="640" height="480"></canvas><button id="speak">Speak</button><script>let speech=null,renderLine=()=>{},screen=document.body;</script>'+scripts.map(s=>'<script src="/void-runner/'+s+'"></script>').join('');
(async()=>{
 const server=http.createServer((req,res)=>{
  const uri=new URL(req.url,'http://localhost').pathname;
  if(uri==='/'){res.writeHead(200,{'content-type':'text/html'});return res.end(html);}
  const file=path.resolve(root,'.'+uri);if(!file.startsWith(root+path.sep))return res.writeHead(403).end();
  fs.readFile(file,(e,b)=>{if(e)return res.writeHead(404).end();res.setHeader('Content-Type',({'.js':'text/javascript','.json':'application/json','.wasm':'application/wasm'})[path.extname(file)]||'application/octet-stream');res.end(b);});
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE});
  const p=await browser.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')console.error(m.text());});
  await p.goto('http://127.0.0.1:'+server.address().port);
  if(process.env.CHECK_SPEECH_CAST){
   const files=fs.readdirSync(path.join(root,'void-runner/face-patches')).filter(f=>f.endsWith('.json'));
   const cast=await p.evaluate(async files=>{
    const engine=new BABYLON.Engine(document.querySelector('canvas'),true),scene=new BABYLON.Scene(engine);
    await VoidLipSync.checkAssignments({encounters:[{cast:[{id:'qa-fish',model:'npc-fish'}]}]});
    const results=[];
    for(const file of files){
     const id=file.slice(0,-5),src='assets/models/crowd/'+id+'.glb';
     const localBuffer=await (await fetch('/void-runner/'+src)).arrayBuffer();const container=await VoidAssets.loadContainer({src,localBuffer},scene,null,'check:'+id);
     const instance=container.instantiateModelsToScene(n=>n);
     const actor=new BABYLON.TransformNode(id,scene);for(const n of instance.rootNodes)n.parent=actor;
     const rig=VoidLipSync.inspect(actor);
     results.push({id,shapes:new Set(rig.targets.map(x=>x.t.name)).size,animations:instance.animationGroups.length});
     instance.dispose();actor.dispose();container.dispose();
    }
    scene.dispose();engine.dispose();return results;
   },files);
   for(const actor of cast)assert.equal(actor.shapes,8,actor.id);
   assert.deepEqual(errors,[]);console.log('Validated cast models',JSON.stringify(cast));return;
  }
  if(process.env.FISH_REFERENCE)await p.evaluate(()=>{VoidFacePatches.prepare=async b=>b;});
  const loaded=await p.evaluate(async()=>{
   const B=BABYLON,engine=new B.Engine(document.querySelector('canvas'),true),scene=new B.Scene(engine);
   const cam=new B.ArcRotateCamera('cam',Math.PI/2,Math.PI/2,.37,new B.Vector3(.0125,1.439,0),scene);cam.minZ=.001;
   new B.HemisphericLight('light',new B.Vector3(0,1,-1),scene).intensity=1.6;
   const c=await VoidAssets.loadContainer({src:'assets/models/crowd/npc-fish.glb'},scene,null,'fish');
   const inst=c.instantiateModelsToScene(s=>'milked-fish-'+s,false,{doNotInstantiate:true}),actor=new B.TransformNode('Fish',scene);for(const n of inst.rootNodes)n.parent=actor;
   const rig=VoidLipSync.inspect(actor);VoidLipSync.bind(actor,'milked-fish');
   const ctx=new AudioContext();window.f={actor,rig,ctx,scene,engine,inst};engine.runRenderLoop(()=>scene.render());
   return {kind:rig.kind,targets:rig.targets.map(x=>x.t.name),body:inst.animationGroups.map(g=>g.name)};
  });
  if(process.env.FISH_REFERENCE){await p.waitForTimeout(500);await p.locator('canvas').screenshot({path:process.env.FISH_REFERENCE});return;}
  assert.ok(loaded.body.some(n=>n.endsWith('walk')));assert.ok(loaded.targets.includes('visemeaa'),JSON.stringify(loaded));
  await p.waitForFunction(()=>VoidVoiceClips.pairOf('milked-fish',"Give me some time to work on it. I'll call you if anything comes up."));
  await p.locator('button').click();
  const result=await p.evaluate(async()=>{
   const {rig,ctx,actor,scene}=f;await ctx.resume();
   const phrase="Give me some time to work on it. I'll call you if anything comes up.";
   let peak=0,frames=0;const sub=scene.onAfterRenderObservable.add(()=>{peak=Math.max(peak,...rig.targets.map(x=>x.t.influence));frames++;});
   const options={characterId:'milked-fish',text:phrase,bus:ctx.destination,actor};
   await VoidVoiceClips.speak(options);const natural=rig.targets.every(t=>t.t.influence===0);
   const p=VoidVoiceClips.speak(options);await new Promise(r=>setTimeout(r,450));VoidVoiceClips.cancel();await p;
   scene.onAfterRenderObservable.remove(sub);return {record:VoidVoiceClips.played.at(-1),peak,frames,natural,cancel:rig.targets.every(t=>t.t.influence===0)};
  });
  assert.equal(result.record.primary.id,'extra:fish-m003-zh');assert.equal(result.record.secondary.id,'extra:fish-m003-en');assert.ok(result.peak>.3&&result.natural&&result.cancel,JSON.stringify(result));assert.deepEqual(errors,[]);
  if(process.env.FISH_SHOT)await p.locator('canvas').screenshot({path:process.env.FISH_SHOT});
  console.log('Fish primary and V1 overlay verified',JSON.stringify(result));
 }finally{await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
