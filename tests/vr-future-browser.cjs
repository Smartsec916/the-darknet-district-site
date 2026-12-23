// VR_FUTURE_PACKS points at the private pack. No production requests.
const pathLib=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const assets=process.env.VR_TEST_GAME_ROOT||'void-runner';
const {unscramble}=require('../tools/assets/build-pages.cjs');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 try{
 const page=await browser.newPage({viewport:{width:650,height:500}});
 const errors=[],clips=new Set(),manifest={};
 for(const {file,sha256} of require('../tools/audio/future-takes.json')){
  manifest['assets/audio/voice/'+file]={key:'sha256/'+sha256+'/'+pathLib.basename(file)};
 }
 fs.mkdirSync("work",{recursive:true});
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{if(['error','warning'].includes(m.type())||m.text().startsWith('QA'))console.log(m.text().slice(0,450))});
 await page.route('**/*',r=>{
  const path=new URL(r.request().url()).pathname;
  if(path==='/')return r.fulfill({contentType:'text/html',body:'<style>body{margin:0}#vr-companion-line:not(.show){display:none}</style><canvas width="650" height="500"></canvas><div id="screen"></div>'});
  if(path==='/asset-manifest.json')return r.fulfill({json:manifest});
  if(path.startsWith('/sha256/')){
   const file='assets/audio/voice/extra/future/'+pathLib.basename(path);
   assert.equal(path,'/'+manifest[file].key);
   clips.add(file);
   return r.fulfill({path:'void-runner/'+file,headers:{'Access-Control-Allow-Origin':'*'}});
  }
  if(path.endsWith('.vrpak'))return r.fulfill({body:unscramble(fs.readFileSync(pathLib.join(process.env.VR_FUTURE_PACKS,pathLib.basename(path))))});
  if(/^\/[\w-]+\.json$/.test(path))return r.fulfill({json:[]});
  if(path.endsWith('/manifest.json'))return r.fulfill({json:{lines:{}}});
  if(path==='/meshopt_decoder.js')return r.fulfill({path:assets+'/vendor/meshopt_decoder-1.3.0.js'});
  if(path.startsWith('/assets/audio/voice/extra/future/'))return r.fulfill({path:'void-runner'+path});
  if(path.startsWith('/assets/')&&fs.existsSync(assets+path))return r.fulfill({path:assets+path});
  if(/^\/[\w.-]+\.js$/.test(path))return r.fulfill({path:'void-runner'+path});
  console.log('missing',path);return r.abort();
 });
 await page.goto('http://localhost/');
 await page.addScriptTag({content:`const screen=document.querySelector('#screen'),VoidVR={register:o=>window.suite=o},$=id=>document.getElementById(id);
 window.renderLine=()=>{};window.VoidInputState={current:{movement:false}};window.talk=(_,lines)=>{window.speech={lines};screen.innerHTML='<div class="dialogue-window"><div class="speech-controls"><button id="speech-next"></button></div></div>'};
 window.resumeWalking=()=>{mode='walking';screen.innerHTML=''};
 window.VoidAudio={cancel(){},speakNearby(id,text){(window.spoken??=[]).push([id,text]);window.words=text}};
 `});
 for(const file of ['vendor/babylon-8.26.0','vendor/babylonjs-loaders-8.26.0.min'])await page.addScriptTag({content:fs.readFileSync('void-runner/'+file+'.js','utf8')});
 for(const file of ['imported-speech','npc-lip-sync','voice-clips','exploration-controller','vr-kit','vr-suite-room','vr-suite-environments','vr-castle-field','vr-companions','vr-future-lines','vr-future-rig','vr-future','vr-suite'])await page.addScriptTag({url:'/'+file+'.js'});
 await page.evaluate(async()=>{
  const B=BABYLON,V=B.Vector3,canvas=document.querySelector('canvas'),engine=new B.Engine(canvas,true,{preserveDrawingBuffer:true}),scene=new B.Scene(engine);
  new B.HemisphericLight('ambient',V.Up(),scene);new B.DirectionalLight('sun',new V(-.3,-1,.4),scene);
  const parent=new B.TransformNode('suite',scene),cam=new B.FreeCamera('test',new V(-3,1.6,-3.9),scene);
  cam.minZ=.03;cam.fov=.86;
  window.VoidAssets={ownInstance(){},loadContainer:async({src})=>B.SceneLoader.LoadAssetContainerAsync('',new Uint8Array(await (await fetch('/'+src)).arrayBuffer()),scene,null,'.glb')};
  const opts={environment:'future'};
  window.walker={x:-3,y:1.7,z:-3.9,yaw:.5,pitch:0};window.mode='walking';window.walkingLocation=suite.layout(opts);
  const api={session:{settings:{}},sit(seat){mode='vr-seated';Object.assign(walker,seat)}};
  window.revisit=async()=>{walkingLocation=suite.layout(opts);const revisit=await suite.build({scene,parent,opts,api,settings:{music:'off'},quality:'low'});revisit.onEnter();revisit.tick(0);revisit.tick(.03);if(revisit.future.actors.n||revisit.future.state.guest!=='away')throw Error('stale guest');revisit.dispose()};
  const world=window.world=await suite.build({scene,parent,opts,api,settings:{music:'off'},quality:'low'});
  if(!world.future)throw Error('LUMA unavailable');
  const f=window.f=world.future;let clock=0;
  window.advance=s=>{for(let i=0;i<s*30;i++){
    world.tick(clock+=1/30);
    const q=f.actors.n?.node;
    if(q?.isEnabled()&&VoidExplorer.blocked(q.position.x,q.position.z,walkingLocation))throw Error('Furniture collision '+q.position.toString());
   }};
  window.bench=stereo=>{
   const start=performance.now(),x=cam.position.x;
   for(let i=0;i<12;i++){
    advance(1/30);
    for(const offset of stereo?[-.032,.032]:[0]){
     cam.position.x=x+offset;scene.render();
     if(!scene.getActiveMeshes().contains(f.actors.n.mesh)||!scene.getActiveMeshes().contains(f.actors.l.mesh))throw Error('lost actor');
    }
   }
   engine._gl.finish();cam.position.x=x;return (performance.now()-start)/12;
  };
  window.shot=async(x=0,y=1.28,z=-3.3,tx=0,ty=.93,tz=-.6)=>{
   cam.position.set(x,y,z);cam.setTarget(new V(tx,ty,tz));
   scene.render();await scene.whenReadyAsync();
   for(let pass=0;pass<4;pass++){scene.render();await new Promise(r=>setTimeout(r,30))}
   console.log('QA',f.actors.l.node.position.asArray().join(),f.actors.n?.node.position.asArray().join(),scene.getActiveMeshes().length,f.actors.l.mesh.isReady(true));
  };
  window.choose=(label,actor='luma')=>{world.interact({id:'vr-'+actor});const button=[...screen.querySelectorAll('.vr-choice')].find(b=>b.textContent===label.toUpperCase());
   if(!button)throw Error(label+' '+screen.innerText);button.click()};
  world.onEnter();advance(2);await shot();
 });
 const snap=async name=>page.screenshot({path:'work/future-'+name+'.jpg'});
 await snap('luma');
 assert.ok(await page.evaluate(()=>!f.actors.n&&f.state.level===1));
 await page.evaluate(()=>{choose('Invite a friend');advance(1);choose('Just us');advance(9);if(f.actors.n)throw Error('Guest after decline');
  choose('Invite a friend');advance(1);choose('Invite Cleo');});
 await page.waitForFunction(()=>!!f.actors.n);
 await page.evaluate(async()=>{for(let i=0;i<600&&f.state.guest!=='here';i++)advance(1/30);
  choose('Quiet evening');
  // Frame both actors at equal camera depth without moving either avatar.
  const a=f.actors.l.node.position,b=f.actors.n.node.position,x=(a.x+b.x)/2,z=(a.z+b.z)/2;
  const d=3/Math.hypot(b.x-a.x,b.z-a.z);
  Object.assign(walker,{x:x+d*(b.z-a.z),z:z-d*(b.x-a.x)});advance(2);await shot(walker.x,1.16,walker.z,x,.88,z)});
 await snap('both');
 const heights=await page.evaluate(()=>{
  const scene=f.actors.l.node.getScene();
  if(scene.meshes.some(m=>['luma-emitter','prism-ring'].includes(m.name)))throw Error('Projector still present');
  return Object.values(f.actors).map(({mesh,node})=>{
   const points=mesh.getPositionData(true,true),matrix=mesh.computeWorldMatrix(true),v=new BABYLON.Vector3();
   let low=Infinity,high=-Infinity;
   for(let i=0;i<points.length;i+=3){
    BABYLON.Vector3.TransformCoordinatesFromFloatsToRef(points[i],points[i+1],points[i+2],matrix,v);
    low=Math.min(low,v.y);high=Math.max(high,v.y);
   }
   return {low,high,root:node.position.y,scale:node.scaling.asArray()};
  });
 });
 console.log('World heights',heights);
 for(const actor of heights){
  assert.equal(actor.root,0);assert.deepEqual(actor.scale,[1,1,1]);
  assert.ok(Math.abs(actor.low)<.01&&Math.abs(actor.high-1.7)<.01);
 }
 assert.ok(Math.abs(heights[0].high-heights[1].high)<.01);
 await page.evaluate(()=>{
  const start=spoken.length;
  advance(30);
  if(spoken.length!==start)throw Error('Speech during quiet evening');
  choose('Resume conversation');
  const eyes=new Set();
  for(let i=0;i<120;i++){
   advance(.5);
   const glance=w=>f.actors[w].mesh.morphTargetManager.getTarget(3).influence;
   eyes.add((glance('l')-glance('n')).toFixed(2));
  }
  if(eyes.size<10||spoken.length===start)throw Error('No ambient dialogue or independent gaze');
  choose('Spend time together');spoken.length=0;advance(14);
  if(new Set(spoken.map(([id])=>id)).size!==2)throw Error('Missing interlocutor');
  choose('Quiet evening');
 });
 const peaks=await page.evaluate(async()=>{
  const context=new AudioContext(),bus=context.createGain();bus.gain.value=0;bus.connect(context.destination);
  await context.resume();
  const peaks=[];
  for(const id of ['l000','n178','n299','l300']){
   const {who,text}=VoidFuture.lines.get(id),{node:actor,mesh,speaker:characterId}=f.actors[who];
   if(!VoidVoiceClips.has(characterId,text))throw Error('Missing recording');
   let peak=0;
   const sample=setInterval(()=>{actor.getScene().onAfterAnimationsObservable.notifyObservers();peak=Math.max(peak,mesh.morphTargetManager.getTarget(0).influence)},20);
   await VoidVoiceClips.speak({characterId,text,bus,actor});
   clearInterval(sample);peaks.push(peak);
  }
  await context.close();return peaks;
 });
 console.log('Lip peaks',peaks);assert.ok(peaks.every(v=>v>0));
 console.log(await page.evaluate(()=>[f.state,f.actors.l.mesh.material.alpha,f.actors.n.mesh.material.alpha]));
 await page.evaluate(async()=>{const q=f.actors.n.node.position;await shot(q.x,1.56,q.z-.6,q.x,1.54,q.z)});
 await snap('cleo');
 await page.evaluate(async()=>{const q=f.actors.l.node.position;await shot(q.x,1.64,q.z-.65,q.x,1.62,q.z)});
 await snap('face');
 await page.evaluate(async()=>{choose('Holographic overlay');advance(4);const q=f.actors.n.node.position;await shot(q.x,1.17,q.z-2.5,q.x,.9,q.z)});
 await snap('overlay');
 await page.evaluate(async()=>{
  const q=f.actors.n.node.position;
  Object.assign(walker,{x:q.x-1.1,z:q.z-1.8});advance(1.5);
  await shot(walker.x,1.64,walker.z,q.x,1.13,q.z);
 });
 await snap('tight');

 console.log('Software ms per frame',await page.evaluate(()=>[bench(false),bench(true)]));
 assert.ok(await page.evaluate(()=>f.state.mix>.98&&f.actors.n.mesh.material.alpha===1));
 await page.evaluate(async()=>{choose('Watch synchronized movement');advance(1.1);await shot(0,1.3,-4.3,2,.9,-1.4)});
 await snap('walking');
 const maxGap=await page.evaluate(()=>{
  const {l,n}=f.actors;let gap=0,turn=0;
  for(let i=0;i<300;i++){
   advance(1/30);
   gap=Math.max(gap,BABYLON.Vector3.Distance(l.node.position,n.node.position));
   turn=Math.max(turn,Math.abs(VoidVRCompanions.wrap(l.node.rotation.y-n.node.rotation.y)));
  }
  return {gap,turn};
 });
 console.log('Overlay separation (m, rad)',maxGap);
 assert.ok(maxGap.gap<.022&&maxGap.turn<.014);
 await page.evaluate(async()=>{choose('Dance together');advance(1.8);const p=f.actors.n.node.position;await shot(p.x,1.2,p.z-2.6,p.x,.9,p.z)});
 await snap('dance');
 await page.evaluate(()=>{choose('Recalibrate');advance(1);choose('End overlay');advance(5);choose('Dismiss Cleo','cleo');advance(14);choose('Deactivate');advance(2)});
 assert.ok(await page.evaluate(()=>!f.state.level&&f.state.guest==='away'&&!f.actors.n.node.isEnabled()));
 await page.evaluate(()=>{choose('Reactivate LUMA');advance(2);choose('Room lighting');choose('Projection color');advance(1);
  if(f.actors.l.node.position.y!==0)throw Error('Hover on reactivation');
  if(f.state.color!=='violet')throw Error('palette');
  choose('Invite a friend');advance(1);choose('Invite Cleo');choose('Cancel visit');advance(12);
  if(f.actors.n.node.isEnabled())throw Error('Cancelled arrival');
  for(let i=0;i<160&&!f.state.offer;i++)advance(1);
  if(!f.state.offer)throw Error('Missing spontaneous invitation');
  choose('Just us');advance(10)});
 // Isolate a full walking cycle after the visit tests. Measure the actual boot vertices.
 const gait=await page.evaluate(()=>{
  const actor=f.actors.n,{node,mesh}=actor,scene=node.getScene(),B=BABYLON;
  node.setEnabled(true);node.position.set(0,0,-.4);node.rotation.y=0;
  const joints=Object.fromEntries(node.getChildTransformNodes().map(n=>[n.name.split(':').pop(),n]));
  let error=0,clearance=Infinity;
  const v=new B.Vector3();
  for(let i=0;i<24;i++){
   actor.pose(1/24,1+i/24,i/24,1,0,{x:0,z:4},0,false,false,0);
   scene.render();
   const positions=mesh.getPositionData(true,true),m=mesh.computeWorldMatrix(true);
   let low=Infinity;
   for(let j=0;j<positions.length;j+=3){
    B.Vector3.TransformCoordinatesFromFloatsToRef(positions[j],positions[j+1],positions[j+2],m,v);
    low=Math.min(low,v.y);
   }
   error=Math.max(error,Math.abs(low));
   const a=joints.LeftFoot.absolutePosition,b=joints.RightFoot.absolutePosition;
   if(Math.abs(a.z-b.z)<.13)clearance=Math.min(clearance,Math.abs(a.x-b.x));
  }
  world.dispose();return {error,clearance};
 });
 console.log('Walking sole deviation and passing ankle separation in meters',gait);
 assert.ok(gait.error<.008&&gait.clearance>.095&&Number.isFinite(gait.clearance));
 await page.evaluate(()=>revisit());assert.ok(clips.size>=4);assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
