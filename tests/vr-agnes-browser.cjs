// VR_AGNES_PACK points at the private pack. No production requests.
const pathLib=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const assets=process.env.VR_TEST_GAME_ROOT||'void-runner';
const {unscramble}=require('../tools/assets/build-pages.cjs');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 try{
 const page=await browser.newPage({viewport:{width:650,height:500}});
 const errors=[];
 fs.mkdirSync("work",{recursive:true});
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{if(['error','warning'].includes(m.type())||m.text().startsWith('QA'))console.log(m.text().slice(0,220))});
 await page.route('**/*',r=>{
  const path=new URL(r.request().url()).pathname;
  if(path==='/')return r.fulfill({contentType:'text/html',body:'<style>body{margin:0}</style><canvas width="650" height="500"></canvas><div id="screen"></div>'});
  if(path.endsWith('chamber-rat.vrpak'))return r.fulfill({body:unscramble(fs.readFileSync(process.env.VR_RAT_PACK||pathLib.join(pathLib.dirname(process.env.VR_AGNES_PACK),'chamber-rat.vrpak')))});
  if(path.endsWith('npc-agnes.vrpak'))return r.fulfill({body:unscramble(fs.readFileSync(process.env.VR_AGNES_PACK))});
  if(/^\/[\w-]+\.json$/.test(path))return r.fulfill({json:[]});
  if(path.endsWith('/manifest.json'))return r.fulfill({json:{lines:{}}});
  if(path==='/assets/vr/scenery/chamber-dusk.jpg')return r.fulfill({path:'void-runner'+path});
  if(path.startsWith('/assets/audio/voice/extra/agnes/'))return r.fulfill({path:'void-runner'+path});
  if(path.startsWith('/assets/')&&fs.existsSync(assets+path))return r.fulfill({path:assets+path});
  if(/^\/[\w.-]+\.js$/.test(path))return r.fulfill({path:'void-runner'+path});
  console.log('missing',path);return r.abort();
 });
 await page.goto('http://localhost/');
 await page.addScriptTag({content:`const screen=document.querySelector('#screen'),VoidVR={register:o=>window.suite=o},$=id=>document.getElementById(id);
 window.renderLine=()=>{};window.VoidInputState={current:{movement:false}};window.talk=(_,lines)=>{window.speech={lines};screen.innerHTML='<div class="dialogue-window"><div class="speech-controls"><button id="speech-next"></button></div></div>'};
 window.resumeWalking=()=>{mode='walking';screen.innerHTML=''};
 window.VoidAudio={cancel(){},speakNearby(id,text){window.words=text}};
 `});
 for(const file of ['vendor/babylon-8.26.0','vendor/babylonjs-loaders-8.26.0.min'])await page.addScriptTag({content:fs.readFileSync('void-runner/'+file+'.js','utf8')});
 for(const file of ['imported-speech','npc-lip-sync','voice-clips','exploration-controller','vr-kit','vr-suite-room','vr-suite-environments','vr-castle-field','vr-companions','vr-agnes-lines','vr-agnes-rig','vr-agnes','vr-suite'])await page.addScriptTag({url:'/'+file+'.js'});
 await page.evaluate(async()=>{
  const B=BABYLON,V=B.Vector3,canvas=document.querySelector('canvas'),engine=new B.Engine(canvas,true,{preserveDrawingBuffer:true}),scene=new B.Scene(engine);
  new B.HemisphericLight('ambient',V.Up(),scene);new B.DirectionalLight('sun',new V(-.3,-1,.4),scene);
  const parent=new B.TransformNode('suite',scene),cam=new B.FreeCamera('test',new V(-3,1.6,-3.9),scene);
  cam.minZ=.03;cam.fov=.86;
  window.VoidAssets={loadContainer:async({src})=>B.SceneLoader.LoadAssetContainerAsync('',new Uint8Array(await (await fetch('/'+src)).arrayBuffer()),scene,null,'.glb')};
  const opts={environment:'chamber'};
  window.walker={x:-3,y:1.7,z:-3.9,yaw:.5,pitch:0};window.mode='walking';window.walkingLocation=suite.layout(opts);
  const api={exit(){window.exited=true},session:{},sit(seat){mode='vr-seated';Object.assign(walker,seat)}};
  const world=window.world=await suite.build({scene,parent,opts,api,settings:{music:'off'},quality:'low'});
  if(!world.agnes)throw Error('Agnes unavailable');
  window.a=world.agnes;
  const pool=VoidVoiceClips.linesFor('agnes-southwark');
  if(pool.length!==97)throw Error('Voice registration '+pool.length);
  window.stereo=offset=>{
   cam.position.set(-4.4+offset,1.1,-1.2);
   cam.setTarget(new V(-4.55+offset,1.25,.08));
   scene.render();
  };
  let time=0;
  window.advance=seconds=>{for(let i=0;i<seconds*30;i++)world.tick(time+=1/30)};
  window.shot=(x,y,z,h)=>{cam.position.set(x,y,z);const p=a.node.position;cam.setTarget(new V(p.x,h,p.z));scene.render()};
  window.choose=word=>{world.interact({id:'vr-agnes'});[...screen.querySelectorAll('.vr-choice')].find(b=>b.textContent===word).click()};
  world.onEnter();const start=performance.now();advance(4.8);console.log('QA mean tick ms',(performance.now()-start)/144);await scene.whenReadyAsync();shot(-4,1.52,-5,.87);
 });
 const shot=async id=>page.screenshot({path:'work/agnes-'+id+'.jpg'});
 await shot('hello');
 await page.evaluate(()=>{
  const scene=a.node.getScene(),cam=scene.activeCamera;
  cam.position.set(1.45,1.58,-1.5);cam.setTarget(new BABYLON.Vector3(1.45,1.27,-5));scene.render();
  for(let z=-1.5;z>=-4.55;z-=.1)if(VoidExplorer.blocked(1.45,z,walkingLocation))throw Error('Exit approach blocked');
 });
 await shot('door');
 for(const x of [-4.1,4.1]){
  await page.evaluate(x=>{
   const scene=a.node.getScene(),cam=scene.activeCamera;
   const views=scene.materials.filter(m=>m.name==='art-chamber-dusk');
   if(views.length!==2||views.some(m=>!m.emissiveTexture?.isReady()))throw Error('Missing window texture');
   cam.position.set(x,1.6,1.65);cam.setTarget(new BABYLON.Vector3(x,1.7,5));scene.render();
  },x);
  await shot(x<0?'west':'east');
 }
 await page.evaluate(()=>{
  const cam=a.node.getScene().activeCamera;
  if(!VoidExplorer.blocked(-2.34,2.66,walkingLocation))throw Error('Missing pot collision');
  cam.position.set(-2.8,1.7,1.85);
  cam.setTarget(new BABYLON.Vector3(-2.34,.14,2.66));
  cam.getScene().render();
 });
 await shot('pot');
 await page.evaluate(()=>{
  const scene=a.node.getScene(),cam=scene.activeCamera;
  if(scene.getMeshByName('pot-liquid').material.alpha>=.6)throw Error('Expected translucent liquid');
  cam.position.set(-2.66,.67,2.02);cam.setTarget(new BABYLON.Vector3(-2.34,.14,2.66));scene.render();
 });
 await shot('pot-close');
 await page.evaluate(()=>{
  const scene=a.node.getScene(),cam=scene.activeCamera;
  cam.position.set(-2.34,.381,2.617);cam.setTarget(new BABYLON.Vector3(-2.34,.224,2.684));scene.render();
 });
 await shot('kernels');
 assert.match(await page.evaluate(()=>a.state.line),/^greet-/);
 await page.evaluate(()=>{choose('COMPLIMENT HER');advance(1);shot(-2.95,1.56,-3.9,1.41)});
 await shot('talk');
 await page.evaluate(()=>{a.state.gesture='laugh';advance(.42);shot(-2.95,1.56,-3.9,1.3)});
 await shot('laugh');
 await page.evaluate(()=>{a.state.gesture='heart';advance(.16);shot(-2.95,1.56,-3.9,1.3)});
 await shot('heart');
 const peak=await page.evaluate(async()=>{
  const context=new AudioContext(),bus=context.createGain();bus.gain.value=0;bus.connect(context.destination);
  const actor=a.node,characterId='agnes-southwark',text=words;
  if(!VoidVoiceClips.has(characterId,text))throw Error('Missing recording');
  await context.resume();
  let peak=0;
  const sample=setInterval(()=>{actor.getScene().onAfterAnimationsObservable.notifyObservers();peak=Math.max(peak,a.state.mouth)},20);
  await VoidVoiceClips.speak({characterId,text,bus,actor});
  clearInterval(sample);await context.close();return peak;
 });
 console.log('Recorded mouth peak',peak);assert.ok(peak>0);
 await page.evaluate(()=>{
  for(const [label,pattern] of [['VILLAGE LIFE',/^village-/],['MEDIEVAL COURTSHIP',/^court-/],['THE PLAGUE',/^plague-/],['A SCANDALOUS STORY',/^(story|gossip)-/],['SHOW AN ANKLE',/^ankle-/]]){
   choose(label);advance(.85);
   if(!pattern.test(a.state.line))throw Error(label);
  }
  shot(-4,1.52,-5,.87);
 });
 await shot('ankle');
 await page.evaluate(()=>{
  choose('SIT TOGETHER');advance(.35);mode='walking';world.onStand();advance(.5);
  if(a.state.sit>.01||a.activity!=='idle')throw Error('Interrupted seating');
  choose('SIT TOGETHER');advance(8);shot(-1.9,1.15,-1.3,.79)});
 await shot('seat');
 console.log(await page.evaluate(()=>[a.state.sit,a.node.position.asArray(),a.activity]));
 assert.ok(await page.evaluate(()=>a.state.sit>.99));
 for(const offset of [-.032,.032]){
  await page.evaluate(x=>stereo(x),offset);
  await shot(offset<0?'left':'right');
 }
 const contact=await page.evaluate(()=>{
  const cloth=a.node.getChildMeshes().filter(m=>m.getTotalVertices())[8],p=cloth.getVerticesData('position'),matrix=cloth.computeWorldMatrix(true);
  let hit=0,ground=Infinity;
  for(const i of new Set(cloth.getIndices())){
   const v=BABYLON.Vector3.TransformCoordinates(BABYLON.Vector3.FromArray(p,i*3),matrix);
   ground=Math.min(ground,v.y);
   if(v.x<-4.22&&v.x>-5.15&&v.y<.55&&v.y>.08)hit++;
  }
  return {hit,ground};
 });
 console.log('Skirt contact',contact);
 assert.ok(contact.ground>-.025&&contact.ground<.05);
 assert.ok(contact.hit<5);
 await page.evaluate(()=>{mode='walking';walker.x=-2;walker.z=-1;world.onStand();advance(2);choose('DANCE TOGETHER');advance(2);shot(-1,1.5,-1,.88)});
 await shot('dance');
 assert.ok(await page.evaluate(()=>a.state.dance>.95&&a.state.sit<.01));
 await page.evaluate(()=>{
  const start=performance.now();advance(22);console.log('QA warm mean tick ms',(performance.now()-start)/660);world.interact({id:'vr-agnes'});
  window.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}));
  const pad={axes:[0,0],buttons:[{pressed:true}]};
  Object.defineProperty(navigator,'getGamepads',{value:()=>[pad]});
  world.interact({id:'vr-agnes'});advance(.1);
  if(!a.state.line.startsWith('talk-'))throw Error('Controller select');
  pad.buttons[0].pressed=false;
  walker.x=4;walker.z=-3;
  advance(26);
  if(a.state.line!=='hum-0')throw Error('No humming');
  walker.x=0;walker.z=-1;
  advance(45);
  if(!a.state.line.startsWith('ignore-'))throw Error('No idle reaction');
  choose('SAY GOODBYE');advance(40);
  if(!a.state.line.startsWith('bye-'))throw Error('Unwanted interruption');
 });
 for(const start of [true,false]){
  await page.evaluate(start=>{
   const scene=a.node.getScene(),rat=scene.getTransformNodeByName('chamber-rat'),cam=scene.activeCamera;
   window.rat=rat;
   for(let i=0;i<1800;i++){
    advance(1/30);
    if(!rat.isEnabled())continue;
    const {x,z}=rat.position;
    if(start?Math.abs(x-6)>0.08&&Math.abs(x+6)>0.08:Math.abs(x)>3.8)continue;
    if(start)cam.position.set(x-Math.sign(x)*.62,.38,z-.69);
    else cam.position.set(x+Math.sin(rat.rotation.y)*.84,.29,z+Math.cos(rat.rotation.y)*.84);
    cam.setTarget(new BABYLON.Vector3(x,.08,z));scene.render();return;
   }
   throw Error('No rat run');
  },start);
  await shot(start?'hole':'rat');
 }
 const hidden=await page.evaluate(()=>{
  for(let i=0;i<400&&rat.isEnabled();i++)advance(1/30);
  if(rat.isEnabled())throw Error('Rat did not return to a hole');
  let ticks=0;
  while(!rat.isEnabled()&&ticks<1120){advance(1/30);ticks++;}
  return ticks/30;
 });
 console.log('Rat hidden seconds',hidden);
 assert.ok(hidden>=10&&hidden<=36.04);
 assert.ok(await page.evaluate(()=>{world.interact(walkingLocation.interactions.find(i=>i.id==='vr-chamber-exit'));world.dispose();return window.exited&&rat.isDisposed()&&a.node.isDisposed()}));
 assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
