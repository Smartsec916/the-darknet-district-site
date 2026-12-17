/* Real Babylon assets and fresh browser storage. Default: ten visits + all public VR experiences/companions. */
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const smoke=process.env.STABILIZATION_SMOKE==='1',base=process.env.SITE_TEST_URL||'http://127.0.0.1:5187',out=process.env.STABILIZATION_OUTPUT||path.resolve('work/stabilization');
// Test-only accounting for public direct loads. Unlike VoidAssets.pending,
// these include CharacterAssembler.ensureLook's direct load promise. Install
// before the page starts so pre-existing work cannot escape the accounting.
function installSharedLoadTracker(root=globalThis){
 const pending=new Map();
 Object.defineProperty(root,'VoidAssets',{configurable:true,enumerable:true,set(api){
  for(const key of ['load','loadContainer']){
   const original=api[key];
   api[key]=function(...args){
    const promise=original.apply(this,args);
    pending.set(promise,{method:key,id:key==='load'?args[0]:args[3]||args[0]?.src});
    const settled=()=>pending.delete(promise);
    promise.then(settled,settled);
    return promise;
   };
  }
  Object.defineProperty(root,'VoidAssets',{value:api,configurable:true,enumerable:true,writable:true});
 }});
 root.__stabilizationSharedAssetIdle=async function(timeout=120000){
  const deadline=root.Date.now()+timeout;let quiet=0;
  while(root.Date.now()<deadline){
   // Two intervening task turns let load().then(container) and downstream
   // microtasks finish. Scheduled/queued background loads are checked too.
   quiet=pending.size===0&&root.VoidAssets?.pending===0?quiet+1:0;
   if(quiet>=3)return true;
   await new Promise(resolve=>root.setTimeout(resolve,25));
  }
  throw Error('Shared asset work did not drain: '+JSON.stringify({direct:[...pending.values()],background:root.VoidAssets?.pending}));
 };
}
const channel=process.env.BROWSER_CHANNEL||'msedge',result={resources:[],vr:[],timing:[],errors:[]};fs.mkdirSync(out,{recursive:true});
(async()=>{const browser=await chromium.launch({headless:true,...(process.env.BROWSER_EXECUTABLE?{executablePath:process.env.BROWSER_EXECUTABLE}:channel==='chromium'?{}:{channel})});try{
 const page=await browser.newPage({viewport:{width:1280,height:720},serviceWorkers:'block'});page.on('pageerror',e=>result.errors.push(e.stack));page.on('console',async m=>{if(/\[escort across\]|\[escort arrival\]/.test(m.text())){const details=await Promise.all(m.args().map(a=>a.evaluate(v=>v?.stack||v)));console.log('ESCORT DIAGNOSTIC',details);}if(/VOID frame|VOID.*preparation/.test(m.text())){const details=await Promise.all(m.args().map(a=>a.evaluate(v=>v?.error?.stack||v?.stack||v)));console.log('GAME ERROR',details);result.errors.push(m.text());}});
 await page.route('https://**/*',r=>r.abort());await page.route('**/api/**',r=>r.fulfill({status:503,body:'offline test'}));await page.route('**/firebase-auth.js',r=>r.fulfill({status:503,body:'offline test'}));
 await page.addInitScript(installSharedLoadTracker);
 await page.goto(base+'/void-runner.html');await page.waitForFunction(()=>VoidStartup.started,null,{timeout:90000});
 // Verify the served HUD source with real Chromium Canvas2D rendering and actual
 // VoidWarp transitions. Keep this presentation fixture separate from campaign state.
 const interdiction=await page.evaluate(async()=>{
  const response=await fetch('./void-runner/flight-hud.js');
  if(!response.ok)throw Error('Unable to load flight HUD: '+response.status);
  const source=await response.text(),W=1200,H=800;
  const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;
  const ctx=canvas.getContext('2d'),clock={now:()=>now},flight={route:null};
  let now=0,labels=[];
  const fillText=ctx.fillText.bind(ctx);
  ctx.fillText=(text,...args)=>{labels.push(text);return fillText(text,...args);};
  const draw=new Function('flight','ctx','W','H','performance',source+'\nreturn drawInterdictionWarning;')(flight,ctx,W,H,clock);
  const sample=t=>{
   now=t;labels=[];ctx.clearRect(0,0,W,H);draw();
   const pixel=Array.from(ctx.getImageData(451,89,1,1).data);
   return {labels:[...labels],pixel};
  };
  const route=flight.route=VoidWarp.create('meridian','kepler','legal-run',true);
  route.phase='encounter';route.encounter.state='active';route.progress=VoidWarp.config.interruption;
  const red=sample(100),redImage=canvas.toDataURL('image/png');
  for(let i=0;i<11;i++)VoidWarp.step(route,.25,route.vector,false,{held:true,escape:true});
  const before=sample(2850),beforePhase=route.phase;
  VoidWarp.step(route,.25,route.vector,false,{held:true,escape:true});
  const green=sample(3100),greenImage=canvas.toDataURL('image/png');
  const fade=sample(6099),expired=sample(6100),after=sample(6500);
  const outcome={phase:route.phase,evaded:route.encounter.evaded,state:route.encounter.state};
  flight.route=VoidWarp.restore(route,route.origin,route.destination,route.mission,true);
  const restored=sample(6600);
  return {red,before,beforePhase,green,fade,expired,after,outcome,restored,redImage,greenImage};
 });
 const {redImage,greenImage,...interdictionResults}=interdiction;
 for(const [name,data] of [['interdicted',redImage],['interdiction-clear',greenImage]])fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(data.split(',')[1],'base64'));
 result.interdiction=interdictionResults;
 console.log('INTERDICTION CANVAS',JSON.stringify(interdictionResults));
 assert.deepEqual(interdiction.red.labels,['INTERDICTED','HOSTILES IN RANGE']);
 assert.deepEqual(interdiction.red.pixel,[255,104,110,255],'red accent actually painted');
 assert.equal(interdiction.beforePhase,'encounter');
 assert.deepEqual(interdiction.before.labels,interdiction.red.labels);
 assert.deepEqual(interdiction.outcome,{phase:'warp',evaded:true,state:'cleared'});
 assert.deepEqual(interdiction.green.labels,['INTERDICTION CLEAR','WARP DRIVE AVAILABLE']);
 assert.deepEqual(interdiction.green.pixel,[112,245,167,255],'green accent actually painted');
 assert.deepEqual(interdiction.fade.labels,interdiction.green.labels);
 for(const frame of [interdiction.expired,interdiction.after,interdiction.restored]){
  assert.deepEqual(frame.labels,[]);assert.deepEqual(frame.pixel,[0,0,0,0],'no stale popup pixels');
 }
 // A software-rendered CI machine builds a scene several times slower than any player's device: give scene building room here, so the check measures the game and not the runner.
 await page.evaluate(()=>Object.assign(VoidPreparation.limits,{scene:60000,assets:60000,optional:30000}));
 await page.evaluate(()=>{leaveMenu();state=C.fresh();state.quest='open';state.location='meridian';state.universe.freeTravel=true;state.story.flags.tutorialSkipped=true;VoidGraphics.quality='low';VoidBabylon.setQuality('low');});
 async function settled(){await page.waitForFunction(()=>VoidAssets.pending===0,null,{timeout:120000});await page.waitForTimeout(350);}
 async function counts(){return page.evaluate(()=>{const s=VoidBabylon.scene;return {mode,error:VoidGraphics.error,meshes:s.meshes.length,textures:s.textures.length,materials:s.materials.length,skeletons:s.skeletons.length,groups:s.animationGroups.length,playing:s.animationGroups.filter(g=>g.isPlaying).length};});}
 for(let i=0;i<(smoke?3:10);i++){await page.evaluate(()=>enterWalking('hangar'));await settled();const c=await counts();result.resources.push(c);console.log('VISIT',i+1,c);assert(c.playing>=5,'crowd animations remain running');if(i>1)assert.deepEqual(c,result.resources[1],'resources plateau after warmup on visit '+(i+1));}
 await page.screenshot({path:path.join(out,'meridian.png')});
 // A frame-time observer is measured against RAF, not the stale engine FPS statistic.
 // Since the quarters (2026-11-16) the street is three quarters and an entry with no position lands in the Port, which has no street crowd. The governor is
 // checked where the crowd is: Old Town, entered at the spot on Main Street this test has always stood on.
 await page.evaluate(async()=>{state.location='earth';state.universe.currentSystem='sol';Object.assign(state.story.flags,{metAdmin:true,metIris:true,districtDoor:true,districtBadge:true});await enterWalking('sacramento',{spawn:[61,1.7,-65],yaw:0});Object.assign(walker,{x:61,z:-65,yaw:0,pitch:0});});await settled();
 // The walking HUD updates immediately on a changed count and preserves the same text node on idle frames.
 const ammoChangedOnce=await page.evaluate(async()=>{
  const magazine=document.getElementById('ammo-magazine'),personal=state.progression.personal,old=personal.ammo;
  const next=old>0?old-1:1,frame=()=>new Promise(requestAnimationFrame);
  try{
   personal.ammo=next;await frame();await frame();
   const node=magazine.firstChild;await frame();await frame();
   return magazine.textContent===String(next)&&node===magazine.firstChild;
  }finally{personal.ammo=old;}
 });
 assert.ok(ammoChangedOnce,'ammo changes are shown without replacing identical HUD text on subsequent frames');
 assert.equal(await page.evaluate(()=>walkingLocation.quarter),'oldtown');assert(await page.evaluate(()=>VoidBabylon.district.nightlife.stats().people)>=8,'Old Town has its street crowd');
 // Draft #671: exercise the actual gate builder in a separate Babylon scene.
 // The test-owned source-proof consumer below is synthetic, NOT a real source scan.
 const destinationMount=await page.evaluate(async()=>{
  const response=await fetch('./void-runner/ncz-npc-destination.js');
  if(!response.ok)throw Error('Destination module unavailable: '+response.status);
  const localModule={exports:{}};new Function('module',await response.text())(localModule);
  const {createDestinationMount}=localModule.exports,B=BABYLON,Q=VoidQuarters;
  const sourceScene=VoidBabylon.scene,engine=sourceScene.getEngine(),sourceGate=VoidBabylon.district.gates;
  const sourceLocation=walkingLocation,sourceWalker=walker,sourceState=state,sourceMode=mode;
  const sourceDoorState=JSON.stringify(sourceGate.doors.state());
  const sourceSolidState=JSON.stringify(sourceLocation.solids.filter(s=>s.door).map(s=>[s.id,s.open]));
  const sourceCamera=sourceScene.activeCamera,sourceScenes=engine.scenes.slice();
  const lane=Q.lane('north:foot-w'),g=Q.gate(lane.gate),exit=lane.doors[Q.endOf(g,'avenue')];
  const session={},sourceIdentity={},scope={account:'browser-fixture',session,actor:'fixture-actor',generation:1,leg:0,link:'north-fixture',lane:lane.key,from:'oldtown',to:'avenue',sourceScene,sourceIdentity,sourceController:sourceGate,sourceLease:{}};
  const proof={actor:scope.actor,lane:scope.lane,from:scope.from,to:scope.to,sourceIdentity,sourceController:sourceGate,sourceLease:scope.sourceLease,scanStartedAt:0,completedAt:1500,sourceScope:{account:scope.account,session,generation:scope.generation,leg:scope.leg,link:scope.link}};
  let scene,gate,solids,mount,active=true,cleanup=0,takes=0;
  try{
   const factory=createDestinationMount({Q,isCurrent:s=>active&&s.session===session,
    consumeSourceEvidence:(s,p)=>s.session===session&&p===proof&&takes++===0?proof:null,
    blocked:(x,z,loc)=>VoidExplorer.blocked(x,z,{bounds:[1000,1000],solids:loc.solids}),
    makeScene:()=>{scene=new B.Scene(engine,{virtual:true});const parent=new B.TransformNode('npc-destination-fixture-root',scene);return {B,scene,parent,quality:'low',dispose(){cleanup++;scene.dispose();}};},
    buildGate:opts=>{solids=opts.doorContext.solids();gate=VoidGates.build(opts);return gate;}});
   mount=factory.open(scope);if(!mount)throw Error('Actual Babylon destination gate mount failed');
   const actor=new B.TransformNode('npc-destination-fixture-actor',scene);actor.position.set(lane.mid[0],0,lane.mid[1]);
   const localLocation={bounds:[1000,1000],solids};
   const initial=gate.doors.secured===true&&gate.doors.closed()===true&&VoidExplorer.blocked(exit.x,exit.z,localLocation);
   const attached=mount.attach(actor),observed=mount.observe()?.identity===actor&&gate.actorOwnsLane(scope.actor,actor,lane.key);
   const rejectedSource=mount.attach(sourceIdentity)===false;
   const sealedMovement=mount.stepExit(.08,2)===null&&mount.observeArrival()===null;
   const release=mount.authorizeExit(proof),singleUse=mount.authorizeExit(proof)===false&&takes===1;
   for(let i=0;i<4;i++)if(!mount.tick(.25,i*.25))throw Error('Destination tick failed');
   const open=gate.doors.state()[exit.id]?.open>=.8&&solids.find(s=>s.id===exit.id)?.open===true&&!VoidExplorer.blocked(exit.x,exit.z,localLocation);
   // Actual local collision query and mounted actor position, not a teleport.
   let bounded=true;for(let i=0;i<200&&!mount.observeArrival();i++){
    if(!mount.tick(.08,1+i*.08))throw Error('Destination movement tick failed');
    const before=mount.observe(),after=mount.stepExit(.08,2);
    if(after&&Math.hypot(after.x-before.x,after.z-before.z)>.120001)bounded=false;
   }
   const arrival=mount.observeArrival(),end=Q.endOf(g,'avenue'),sign=end==='lo'?-1:1;
   const physicalArrival=!!arrival&&arrival.identity===actor&&Math.hypot(arrival.x-exit.x-(g.axis==='x'?sign*1.1:0),arrival.z-exit.z-(g.axis==='z'?sign*1.1:0))<.001&&!VoidExplorer.blocked(arrival.x,arrival.z,localLocation);
   const independent=VoidBabylon.scene===sourceScene&&walkingLocation===sourceLocation&&walker===sourceWalker&&state===sourceState&&mode===sourceMode&&sourceScene.activeCamera===sourceCamera&&JSON.stringify(sourceGate.doors.state())===sourceDoorState&&JSON.stringify(sourceLocation.solids.filter(s=>s.door).map(s=>[s.id,s.open]))===sourceSolidState;
   active=false;const invalidated=mount.observe()===null&&mount.tick(.25,1)===false&&gate.actorPosition(scope.actor)===null;
   const cleaned=cleanup===1&&scene.isDisposed===true&&engine.scenes.length===sourceScenes.length&&sourceScenes.every((s,i)=>engine.scenes[i]===s)&&VoidBabylon.scene===sourceScene;
   return {initial,attached,observed,rejectedSource,release,singleUse,open,sealedMovement,bounded,physicalArrival,independent,invalidated,cleaned};
  }finally{mount?.close();if(scene&&!scene.isDisposed)scene.dispose();}
 });
 console.log('NPC DESTINATION BABYLON',JSON.stringify(destinationMount));
 result.npcDestination=destinationMount;
 for(const [check,passed] of Object.entries(destinationMount))assert.equal(passed,true,'isolated destination: '+check);

 // Exercise strict historical gate admission with actual Babylon Scene disposal.
 // The real gate reports its own evidence (including any outstanding guard
 // proof); the controlled gate cases isolate reservation and external-proof
 // behavior without pretending to be a production renderer verifier.
 const strictGateCleanup=await page.evaluate(async()=>{
  const response=await fetch('./void-runner/ncz-npc-destination.js');
  if(!response.ok)throw Error('Strict destination module unavailable: '+response.status);
  const localModule={exports:{}};new Function('module',await response.text())(localModule);
  const {createDestinationMount,createIsolatedSceneFactory}=localModule.exports,B=BABYLON,Q=VoidQuarters;
  const sourceScene=VoidBabylon.scene,engine=sourceScene.getEngine(),before=engine.scenes.slice(),camera=sourceScene.activeCamera;
  const keys=['sceneLive','callbacks','staticResources','robotGuards','humanGuards','humanMaterials','humanTextures','scannerGlow','hologram'];
  const flags=Object.fromEntries(keys.map(k=>[k,true])),checks={},observations={};
  for(const scenario of ['actual','actual-ticked','controlled','failed-history']){
   const scope={account:'strict-browser-fixture',session:{},actor:'strict-'+scenario,generation:1,leg:0,link:'north-fixture',lane:'north:foot-w',from:'oldtown',to:'avenue',sourceScene,sourceIdentity:{}};
   let resources,gate,handle,mount,external=false,reservations=0,releases=0,externalCalls=0,disposed=0,observedExternal=false,controlledSnapshot;
   const factory=createIsolatedSceneFactory({B,engine,Q,quality:'low',requireGateCleanup:true,confirmGateDisposed:ctx=>{
    externalCalls++;
    observedExternal=ctx.gate===gate&&ctx.resources===resources&&resources.scene.isDisposed===true&&sourceScene.isDisposed===false;
    return observedExternal&&external;
   }});
   try{
    mount=createDestinationMount({Q,isCurrent:()=>true,
     reserveDestination:()=>{reservations++;return ()=>{releases++;return true;};},
     makeScene:s=>{resources=factory.makeScene(s);resources.scene.onDisposeObservable.add(()=>disposed++);return resources;},
     buildGate:opts=>{
      if(scenario.startsWith('actual'))gate=VoidGates.build(opts);
      else gate={quarter:opts.quarter,tick(){},actorPosition(){return null;},cleanupSnapshot:()=>controlledSnapshot,
       dispose(){controlledSnapshot=Object.freeze({...flags,sceneLive:resources.scene.isDisposed===false,hologram:scenario!=='failed-history'});}};
      return gate;
     },
     captureGateCleanup:factory.captureGateCleanup,confirmDisposed:factory.confirmDisposed});
    handle=mount.open(scope);if(!handle)throw Error('Strict browser destination mount failed: '+scenario);
    // The cold fixture does not tick and therefore has unattempted guard slots.
    // Separately exercise actual guard creation, while treating any access to
    // the player-scene asset cache as a regression (never forward the call).
    let guardObservations=null;
    if(scenario==='actual-ticked'){
     const A=VoidAssets,names=['container','instance','requestModel','onLoaded'],saved=Object.fromEntries(names.map(k=>[k,A[k]])),calls=[];
     let ticked=false;
     try{
      for(const k of names)A[k]=(...args)=>{calls.push(k);throw Error('Isolated guard touched shared assets: '+k);};
      ticked=handle.tick(.1,0);
     }finally{for(const k of names)A[k]=saved[k];}
     const robots=gate.guards.filter(p=>p.kind==='robot'||p.kind==='function'),humans=gate.guards.filter(p=>p.kind==='private');
     guardObservations={calls,robots:robots.length,humans:humans.length,attempts:gate.guards.map(p=>({kind:p.kind,tried:p.tried,spawned:!!p.node}))};
     checks['actual-ticked:tick']=ticked;
     checks['actual-ticked:no-shared-assets']=calls.length===0;
     checks['actual-ticked:isolated-shells']=robots.length>0&&robots.every(p=>p.tried>0&&p.node?.getScene()===resources.scene&&p.robot?.shell?.isEnabled()===true&&!p.robot.model);
     checks['actual-ticked:private-provider-missing']=humans.length>0&&humans.every(p=>p.tried>0&&!p.node);
    }
    const deferred=resources.dispose()===false&&resources.scene.isDisposed===false;
    const closed=handle.close(),snapshot=gate.cleanupSnapshot();
    const shape=!!snapshot&&Object.isFrozen(snapshot)&&Object.keys(snapshot).length===keys.length&&keys.every(k=>typeof Object.getOwnPropertyDescriptor(snapshot,k)?.value==='boolean');
    const complete=shape&&keys.every(k=>snapshot[k]===true);
    observations[scenario]={flags:snapshot,complete,externalCallsBeforeRecovery:externalCalls,...(guardObservations?{guards:guardObservations}:{})};
    if(scenario==='actual-ticked')checks['actual-ticked:missing-proof-quarantined']=!complete&&snapshot?.humanGuards===false&&snapshot?.humanMaterials===false;
    checks[scenario+':deferred']=deferred;
    checks[scenario+':snapshot']=shape&&snapshot.sceneLive===true&&gate.cleanupSnapshot()===snapshot;
    checks[scenario+':scene-disposed']=resources.scene.isDisposed===true&&disposed===1;
    checks[scenario+':hold']=closed===false&&releases===0&&mount.open(scope)===null&&reservations===1;
    checks[scenario+':external-gate']=externalCalls===(complete?1:0)&&(!complete||observedExternal);
    external=true;
    if(scenario==='failed-history')controlledSnapshot=Object.freeze({...flags});
    const recovered=mount.recoverQuarantine();
    checks[scenario+':recovery']=recovered===complete&&releases===(complete?1:0)&&externalCalls===(complete?2:0);
    checks[scenario+':one-shot']=mount.recoverQuarantine()===false&&handle.close()===complete&&releases===(complete?1:0)&&disposed===1;
    if(scenario==='controlled')checks[scenario+':complete']=complete;
    if(scenario==='failed-history')checks[scenario+':incomplete']=!complete;
   }finally{handle?.close();if(resources&&!resources.scene.isDisposed)resources.scene.dispose();}
  }
  checks.sourceIsolated=sourceScene.isDisposed===false&&VoidBabylon.scene===sourceScene&&sourceScene.activeCamera===camera&&engine.scenes.length===before.length&&before.every((s,i)=>engine.scenes[i]===s);
  return {checks,observations};
 });
 console.log('NPC STRICT GATE BABYLON',JSON.stringify(strictGateCleanup));
 result.npcStrictGateCleanup=strictGateCleanup;
 for(const [check,passed] of Object.entries(strictGateCleanup.checks))assert.equal(passed,true,'strict destination cleanup: '+check);


 // Real private asset containers, not fake dispose callbacks. A tiny synthetic
 // animated GLB uses the validated loader without licensed-model dependencies.
 // The synthetic cases do not certify authored guard assets. The last human
 // case also imports the checked-in human GLBs; robots remain synthetic.
 const privateGuardPool=await page.evaluate(async()=>{
  const B=BABYLON,A=VoidAssets,source=VoidBabylon.scene,engine=source.getEngine(),before=engine.scenes.slice(),camera=source.activeCamera,checks={},observations={};
  // The private-cache tripwire must not intercept ordinary player frames
  // while the deferred observer/import checks yield to the browser. Hold only
  // the game's own RAF callback; Babylon/loader callbacks and timers still run.
  // Drain ordinary background and direct loads while rendering is still active.
  await globalThis.__stabilizationSharedAssetIdle();
  const originalRAF=window.requestAnimationFrame;
  let heldLoop=null,holdTimeout;
  try{
   await new Promise((resolve,reject)=>{
    holdTimeout=setTimeout(()=>reject(Error('Player frame did not reach the fixture boundary')),10000);
    window.requestAnimationFrame=function(callback){
     if(callback!==loop)return originalRAF.call(window,callback);
     heldLoop=callback;clearTimeout(holdTimeout);resolve();return 0;
    };
   });
   checks.playerLoopHeld=heldLoop===loop;
   // The last player frame may have started another direct assembler load.
   // Wait with the loop held, BEFORE installing any global cache tripwire.
   // A failure to drain is an explicit fixture failure, never ignored access.
   checks.sharedLoadsQuiescent=await globalThis.__stabilizationSharedAssetIdle();
  const data=new Float32Array([0,0,0,1,0,0,0,1,0, 0,1, 0,0,0,0,.2,0]);
  const json={asset:{version:'2.0'},scene:0,scenes:[{nodes:[0]}],nodes:[{name:'fixture-guard',mesh:0,children:[1]},{name:'mixamorig:RightHand',translation:[0,.5,0]}],
   meshes:[{primitives:[{attributes:{POSITION:0},material:0}]}],materials:[{name:'fixture-material',pbrMetallicRoughness:{baseColorFactor:[.2,.3,.4,1],metallicFactor:0}}],
   buffers:[{byteLength:data.byteLength}],bufferViews:[{buffer:0,byteOffset:0,byteLength:36,target:34962},{buffer:0,byteOffset:36,byteLength:8},{buffer:0,byteOffset:44,byteLength:24}],
   accessors:[{bufferView:0,componentType:5126,count:3,type:'VEC3',min:[0,0,0],max:[1,1,0]},{bufferView:1,componentType:5126,count:2,type:'SCALAR',min:[0],max:[1]},{bufferView:2,componentType:5126,count:2,type:'VEC3'}],
   animations:[{name:'idle',samplers:[{input:1,output:2,interpolation:'LINEAR'}],channels:[{sampler:0,target:{node:0,path:'translation'}}]}]};
  const encoded=new TextEncoder().encode(JSON.stringify(json)),jsonSize=(encoded.length+3)&~3;
  const buffer=new ArrayBuffer(28+jsonSize+data.byteLength),view=new DataView(buffer),bytes=new Uint8Array(buffer);
  view.setUint32(0,0x46546c67,true);view.setUint32(4,2,true);view.setUint32(8,buffer.byteLength,true);
  view.setUint32(12,jsonSize,true);view.setUint32(16,0x4e4f534a,true);bytes.fill(32,20,20+jsonSize);bytes.set(encoded,20);
  view.setUint32(20+jsonSize,data.byteLength,true);view.setUint32(24+jsonSize,0x004e4942,true);bytes.set(new Uint8Array(data.buffer),28+jsonSize);
  const id='isolated-guard-browser-fixture',def={src:'assets/models/isolated-guard-browser-fixture.glb',scale:1,yaw:0};
  const left=new B.Scene(engine),right=new B.Scene(engine),pools=[],clones=[];
  const authoredHumanIds=new Set(['crowd:npc-security','crowd:fixer-01','crowd:communion-tech']);
  const imports=[],make=(scene,authoredLoads=null,options={})=>{const pool=A.createSceneModelProvider(scene,{...options,load:async (spec,target,task,key)=>{
    imports.push(target);
    let localBuffer=buffer.slice(0);
    if(authoredLoads&&authoredHumanIds.has(key)){
     // Use the exact registered, checked-in model bytes from the local test
     // host. Never fall back to synthetic bytes or the external asset host.
     const url=new URL('./void-runner/'+spec.src,location.href);
     if(url.origin!==location.origin)throw Error('Authored guard fixture needs a local model');
     const response=await fetch(url);
     if(!response.ok)throw Error('Authored guard model unavailable: '+key+' '+response.status);
     localBuffer=await response.arrayBuffer();
     if(localBuffer.byteLength<100000)throw Error('Authored guard fixture received a placeholder: '+key);
     authoredLoads.set(key,localBuffer.byteLength);
    }
    return A.loadContainer({...spec,localBuffer},target,task,key);
   }});pools.push(pool);return pool;};
  let off;
  try{
   const p=make(left),q=make(right),events=[];off=p.onLoaded(key=>events.push(key));
   const first=p.requestModel(id,def);checks.dedup=p.requestModel(id,{...def})===first;
   checks.loaded=await first===true&&await q.requestModel(id,def)===true;
   const c=p.container(id),d=q.container(id);
   if(!c||!d)throw Error('Private browser fixture did not import both containers');
   checks.independent=c!==d&&c.scene===left&&d.scene===right&&imports.length===2&&imports[0]===left&&imports[1]===right;
   checks.notShared=A.container(id)===null;
   checks.notified=events.length===1&&events[0]===id&&off.isSubscribed()===true;
   const lp=new B.TransformNode('private-fixture-left',left),rp=new B.TransformNode('private-fixture-right',right);
   checks.rejectForeignParent=p.instance(id,rp)===null;
   const a=p.instance(id,lp),b=p.instance(id,lp),other=q.instance(id,rp);clones.push(a,b,other);
   if(!a||!b||!other)throw Error('Private browser fixture failed to clone');
   const lm=c.materials.find(m=>m.name==='fixture-material'),rm=d.materials.find(m=>m.name==='fixture-material');
   if(!lm||!rm)throw Error('Private browser fixture missing authored materials');
   let ld=0,rd=0;lm.onDisposeObservable.add(()=>ld++);rm.onDisposeObservable.add(()=>rd++);
   const uses=(node,mat)=>node.getChildMeshes().some(m=>m.material===mat);
   checks.sharedOnlyInsidePool=lm!==rm&&uses(a,lm)&&uses(b,lm)&&uses(other,rm)&&!uses(other,lm);
   const groups=node=>node.metadata.animationGroups,ga=groups(a),gb=groups(b),go=groups(other);
   checks.independentAnimations=ga.length===1&&gb.length===1&&go.length===1&&ga[0]!==gb[0]&&gb[0]!==go[0]&&left.animationGroups.includes(ga[0])&&left.animationGroups.includes(gb[0])&&right.animationGroups.includes(go[0]);
   // Use a fresh copy of the real crowd module so release() exercises the
   // shared controller registry without stopping the actual player's NPCs.
   const crowdResponse=await fetch('./void-runner/crowd.js');
   if(!crowdResponse.ok)throw Error('Private animation fixture crowd module unavailable');
   const crowdModule={exports:{}};new Function('module',await crowdResponse.text())(crowdModule);
   const C=crowdModule.exports;
   const ordinary=C.animate(a,'npc-security','idle'),privateLeft=C.animate(b,'npc-security','idle',{isolated:true}),privateRight=C.animate(other,'npc-security','idle',{isolated:true});
   try{
    checks.isolatedControllerRegistries=C.controller(a)===ordinary&&C.figures().has(ordinary)&&C.controller(b)===null&&C.controller(other)===null&&!C.figures().has(privateLeft)&&!C.figures().has(privateRight);
    checks.isolatedClipsInitiallyPlaying=ga[0].isPlaying===true&&gb[0].isPlaying===true&&go[0].isPlaying===true;
    C.release();
    checks.sharedReleaseOrdinary=ordinary.controllerCleanupVerified()===true&&ga[0].isPlaying===false&&C.controller(a)===null&&C.figures().size===0;
    checks.sharedReleasePrivate=privateLeft.controllerCleanupVerified()===false&&privateRight.controllerCleanupVerified()===false&&gb[0].isPlaying===true&&go[0].isPlaying===true&&left.animationGroups.includes(gb[0])&&right.animationGroups.includes(go[0]);
    privateLeft.dispose();
    checks.independentPrivateDispose=privateLeft.controllerCleanupVerified()===true&&gb[0].isPlaying===false&&privateRight.controllerCleanupVerified()===false&&go[0].isPlaying===true;
    C.release();privateRight.dispose();
    checks.privateControllerCleanup=privateRight.controllerCleanupVerified()===true&&go[0].isPlaying===false;
   }finally{ordinary.dispose();privateLeft.dispose();privateRight.dispose();C.release();}
   // Private human guard appearance prerequisite: use the real street
   // wardrobe shader on independently owned model clones. Source-material
   // observers, not player-scene cleanup, must own cached uniform variants.
   const styledA=p.instance(id,lp),styledB=p.instance(id,lp),styledOther=q.instance(id,rp);
   clones.push(styledA,styledB,styledOther);
   if(!styledA||!styledB||!styledOther)throw Error('Private wardrobe fixture failed to clone');
   const tint=node=>VoidCrowd.dress(node,'npc-security','private-wardrobe-fixture','navy');
   const dressed=[styledA,styledB,styledOther].map(tint);
   const materialOf=node=>node.getChildMeshes().find(m=>m.material?.metadata?.npcVariantOf)?.material;
   const la=materialOf(styledA),lb=materialOf(styledB),ra=materialOf(styledOther);
   if(!la||!lb||!ra)throw Error('Private wardrobe fixture has no uniform material');
   let lv=0,rv=0;la.onDisposeObservable.add(()=>lv++);ra.onDisposeObservable.add(()=>rv++);
   checks.privateWardrobeApplied=dressed.every(x=>x==='navy')&&la!==lm&&ra!==rm&&la.metadata.npcVariantOf===lm&&ra.metadata.npcVariantOf===rm;
   checks.privateWardrobeSceneOwnership=la===lb&&la!==ra&&la.getScene()===left&&ra.getScene()===right&&left.materials.includes(la)&&right.materials.includes(ra)&&!left.materials.includes(ra)&&!right.materials.includes(la);
   checks.privateWardrobeOriginalsUntouched=uses(a,lm)&&uses(b,lm)&&uses(other,rm);
   styledA.dispose(false,false);
   checks.privateWardrobeSiblingSurvives=lv===0&&left.materials.includes(la)&&!styledB.isDisposed()&&uses(styledB,la);
   styledB.dispose(false,false);
   checks.privateWardrobeRetainedUntilDrain=lv===0&&left.materials.includes(la)&&left.materials.includes(lm)&&rv===0&&right.materials.includes(ra);
   checks.subscriptionBlocksClose=p.dispose()===false&&ld===0;off();
   checks.liveClonesBlockClose=p.dispose()===false&&ld===0&&off.isSubscribed()===false;
   checks.closedToNewWork=p.container(id)===null&&p.instance(id,lp)===null&&await p.requestModel(id,def)===false;
   a.dispose(false,false);
   checks.firstCloneEvidence=p.instanceAnimationCleanupVerified(a)===true&&p.instanceMorphCleanupVerified(a)===true&&!left.animationGroups.includes(ga[0]);
   checks.secondCloneProtected=p.dispose()===false&&ld===0&&!b.isDisposed()&&uses(b,lm)&&left.animationGroups.includes(gb[0]);
   b.dispose(false,false);
   checks.secondCloneEvidence=p.instanceAnimationCleanupVerified(b)===true&&p.instanceMorphCleanupVerified(b)===true&&!left.animationGroups.includes(gb[0]);
   checks.leftDrained=p.dispose()===true&&ld===1&&p.dispose()===true&&ld===1&&!left.materials.includes(lm);
   checks.privateWardrobeLeftDrained=lv===1&&!left.materials.includes(la)&&rv===0&&right.materials.includes(ra)&&!styledOther.isDisposed()&&uses(styledOther,ra);
   checks.rightUnaffected=rd===0&&!other.isDisposed()&&uses(other,rm)&&right.animationGroups.includes(go[0])&&q.container(id)===d;
   styledOther.dispose(false,false);
   checks.privateWardrobeRightRetained=rv===0&&right.materials.includes(ra);
   other.dispose(false,false);
   checks.rightDrained=q.instanceAnimationCleanupVerified(other)===true&&q.instanceMorphCleanupVerified(other)===true&&q.dispose()===true&&rd===1&&!right.materials.includes(rm);
   checks.privateWardrobeRightDrained=rv===1&&!right.materials.includes(ra);
   // Actual gate/robot builder with explicit private provider injection. Synthetic
   // bytes substitute for the two registered GLBs, not the registry or animator.
   const response=await fetch('./void-runner/ncz-npc-destination.js');
   if(!response.ok)throw Error('Private robot destination module unavailable');
   const mod={exports:{}};new Function('module',await response.text())(mod);
   const {createDestinationMount,createIsolatedSceneFactory,createRendererSceneDisposalEvidence}=mod.exports,Q=VoidQuarters;
   const scope={account:'private-robot-fixture',session:{},actor:'private-robot',generation:1,leg:0,link:'north-fixture',lane:'north:foot-w',from:'oldtown',to:'avenue',sourceScene:source,sourceIdentity:{}};
   const factory=createIsolatedSceneFactory({B,engine,Q,quality:'low',requireGateCleanup:true,confirmGateDisposed:()=>true});
   const spec=VoidCrowd.robotModel(),names=['container','instance','requestModel','onLoaded'],saved=Object.fromEntries(names.map(k=>[k,A[k]])),sharedCalls=[];
   // Keep the cumulative zero-call assertion; record the exact caller before
   // throwing so native CI distinguishes private leaks from unrelated async
   // player work that can outlive the held RAF. Do not suppress any call.
   const sharedCallDetails=[];
   const trapShared=(phase,k)=>function(...args){
    sharedCalls.push(k);
    const error=Error('Private guard accessed shared asset cache: '+phase+': '+k);
    if(sharedCallDetails.length<32)sharedCallDetails.push({
     phase,method:k,asset:typeof args[0]==='string'?args[0].slice(0,180):null,
     parentScene:args[1]?.getScene?.()===source?'player':args[1]?.getScene?.()?'other':null,
     stack:String(error.stack||'').slice(0,5000)
    });
    throw error;
   };
   let resources,gate,pool,handle,releases=0;
   try{
    const mount=createDestinationMount({Q,isCurrent:()=>true,reserveDestination:()=>()=>{releases++;return true;},
     makeScene:s=>{resources=factory.makeScene(s);pool=make(resources.scene);return resources;},
     buildGate:opts=>(gate=VoidGates.build({...opts,guardModelProvider:pool})),
     captureGateCleanup:factory.captureGateCleanup,confirmDisposed:factory.confirmDisposed});
    handle=mount.open(scope);
    if(!handle||!spec.held)throw Error('Private robot fixture has no mount or registered held asset');
    checks.robotAssetsLoaded=await pool.requestModel(spec.id,spec.def)===true&&await pool.requestModel(spec.held.id,spec.held.def)===true;
    const bodyContainer=pool.container(spec.id),heldContainer=pool.container(spec.held.id);
    if(!bodyContainer||!heldContainer)throw Error('Private robot fixture asset import failed');
    checks.robotContainersOwned=bodyContainer!==heldContainer&&bodyContainer.scene===resources.scene&&heldContainer.scene===resources.scene;
    for(const k of names)A[k]=trapShared('robot',k);
    checks.robotGateTick=handle.tick(.1,0)===true;
    const robots=gate.guards.filter(p=>p.kind==='robot'||p.kind==='function');
    checks.robotModelsMounted=robots.length>0&&robots.every(p=>p.robot?.model?.getScene()===resources.scene&&p.robot.shell.isEnabled()===false);
    checks.robotHeldMounted=robots.length>0&&robots.every(p=>p.robot?.held?.getScene()===resources.scene&&p.robot.held.parent?.name.endsWith('mixamorig:'+spec.held.hand));
    const owners=robots.flatMap(p=>[p.robot?.model,p.robot?.held]).filter(Boolean);
    checks.robotClonesDistinct=owners.length===robots.length*2&&new Set(owners).size===owners.length;
    const guardControllers=robots.map(p=>({model:p.robot?.model,controller:p.robot?.anim}));
    checks.robotControllersPrivate=guardControllers.length>0&&guardControllers.every(({model,controller})=>model&&controller&&VoidCrowd.controller(model)===null&&!VoidCrowd.figures().has(controller)&&controller.controllerCleanupVerified()===false);
    const materials=[...bodyContainer.materials,...heldContainer.materials],registry=resources.scene.materials;
    // Fixture-only ordering: gate before pool before scene. No factory lifetime
    // integration or independent external proof is implied.
    gate.dispose();
    const history=gate.cleanupSnapshot();
    checks.robotNodesDisposed=owners.length>0&&owners.every(n=>n.isDisposed()===true);
    checks.robotControllersReleased=guardControllers.length>0&&guardControllers.every(({controller})=>controller?.controllerCleanupVerified()===true);
    checks.robotCleanupEvidence=owners.length>0&&owners.every(n=>pool.instanceAnimationCleanupVerified(n)===true&&pool.instanceMorphCleanupVerified(n)===true);
    checks.robotMaterialsRetainedUntilPool=materials.length>0&&materials.every(m=>registry.includes(m));
    checks.robotPoolDrained=pool.dispose()===true&&pool.dispose()===true&&materials.every(m=>!registry.includes(m));
    checks.robotMissingHumanProof=Object.isFrozen(history)&&history.humanGuards===false&&history.humanMaterials===false;
    checks.robotQuarantined=handle.close()===false&&releases===0&&mount.open(scope)===null&&resources.scene.isDisposed===true;
    checks.robotSharedCacheUntouched=sharedCalls.length===0;
    console.log('NPC PRIVATE ROBOT GATE HISTORY',JSON.stringify(history));
   }finally{
    for(const k of names)A[k]=saved[k];
    gate?.dispose();pool?.dispose();handle?.close();
    if(resources&&!resources.scene.isDisposed)resources.scene.dispose();
   }
   // Actual factory owns the provider; hold a real detached container in flight
   // across close. Missing human proof must keep admission quarantined.
   const lateId='private-guard-late-import-fixture',lateScope={...scope,actor:'private-factory-robot',session:{}};
   let unblock,started,lateContainer,latePending,ownedResources,ownedGate,ownedPool,ownedHandle,ownedMount,ownedReleases=0,externalChecks=0;
   const latch=new Promise(resolve=>{unblock=resolve;}),entered=new Promise(resolve=>{started=resolve;});
   const disposalCalls=[],ownedContainers=new Map(),lateEvents=[];
   const ownedAssets={createSceneModelProvider(scene){
    ownedPool=A.createSceneModelProvider(scene,{load:async (spec,target,task,key)=>{
     const container=await A.loadContainer({...spec,localBuffer:buffer.slice(0)},target,task,key);
     ownedContainers.set(key,container);
     const dispose=container.dispose.bind(container);
     container.dispose=()=>{disposalCalls.push({key,sceneLive:scene.isDisposed===false});return dispose();};
     if(key===lateId){lateContainer=container;started();await latch;}
     return container;
    }});return ownedPool;
   }};
   const ownedFactory=createIsolatedSceneFactory({B,engine,Q,quality:'low',assets:ownedAssets,privateGuardModels:true,requireGateCleanup:true,confirmGateDisposed:()=>{externalChecks++;return true;}});
   let offLate;
   try{
    ownedMount=createDestinationMount({Q,isCurrent:()=>true,reserveDestination:()=>()=>{ownedReleases++;return true;},
     makeScene:s=>(ownedResources=ownedFactory.makeScene(s)),
     buildGate:opts=>(ownedGate=VoidGates.build(opts)),
     captureGateCleanup:ownedFactory.captureGateCleanup,confirmDisposed:ownedFactory.confirmDisposed});
    ownedHandle=ownedMount.open(lateScope);
    if(!ownedHandle||!ownedPool)throw Error('Factory private guard fixture failed to mount');
    checks.factoryOwnsProvider=ownedResources.guardModelProvider===ownedPool&&ownedPool.ownsScene(ownedResources.scene)===true&&ownedPool.ownsScene(source)===false;
    checks.factoryRobotAssets=await ownedPool.requestModel(spec.id,spec.def)===true&&await ownedPool.requestModel(spec.held.id,spec.held.def)===true;
    for(const k of names)A[k]=trapShared('factory-robot',k);
    checks.factoryRobotTick=ownedHandle.tick(.1,0)===true;
    const robots=ownedGate.guards.filter(p=>p.kind==='robot'||p.kind==='function');
    const nodes=robots.flatMap(p=>[p.robot?.model,p.robot?.held]).filter(Boolean);
    checks.factoryRobotModels=robots.length>0&&nodes.length===robots.length*2&&nodes.every(n=>n.getScene()===ownedResources.scene);
    offLate=ownedPool.onLoaded(key=>lateEvents.push(key));
    latePending=ownedPool.requestModel(lateId,def);
    await Promise.race([entered,latePending.then(()=>{if(!lateContainer)throw Error('Late fixture import never entered');})]);
    checks.factoryLateDetached=lateContainer?.scene===ownedResources.scene&&ownedPool.container(lateId)===null;
    offLate();
    checks.factoryCloseDeferred=ownedHandle.close()===false&&ownedResources.scene.isDisposed===false&&ownedReleases===0;
    checks.factoryObserverPending=ownedGate.cleanupSnapshot()===null&&nodes.length>0&&nodes.every(n=>!n.isDisposed())&&ownedHandle.tick(.1,1)===false&&ownedMount.open(lateScope)===null;
    await new Promise(resolve=>setTimeout(resolve,0));
    // Poll the real mount close; the held import still denies admission.
    checks.factoryCloseAfterObservers=ownedHandle.close()===false&&ownedReleases===0;
    const history=ownedGate.cleanupSnapshot();
    checks.factoryMissingHumanProof=Object.isFrozen(history)&&history.humanGuards===false&&history.humanMaterials===false;
    checks.factoryClonesReleased=nodes.length>0&&nodes.every(n=>n.isDisposed()===true&&ownedPool.instanceAnimationCleanupVerified(n)===true&&ownedPool.instanceMorphCleanupVerified(n)===true);
    checks.factoryPendingQuarantine=ownedMount.recoverQuarantine()===false&&ownedMount.open(lateScope)===null&&disposalCalls.length===0&&ownedResources.scene.isDisposed===false;
    checks.factoryClosedToNewWork=await ownedPool.requestModel('private-after-close',def)===false;
    unblock();
    checks.factoryLateNotPublished=await latePending===false&&ownedPool.container(lateId)===null&&lateEvents.length===0;
    checks.factoryDrainWithoutAdmission=ownedMount.recoverQuarantine()===false&&ownedResources.scene.isDisposed===true&&ownedReleases===0&&externalChecks===0;
    console.log('NPC FACTORY PRIVATE GUARD DISPOSALS',JSON.stringify({keys:[...ownedContainers.keys()],calls:disposalCalls}));
    checks.factoryContainersDisposedOnce=ownedContainers.size===3&&disposalCalls.length===3&&new Set(disposalCalls.map(c=>c.key)).size===3&&disposalCalls.every(c=>c.sceneLive&&ownedContainers.has(c.key));
    checks.factoryStickyQuarantine=ownedMount.recoverQuarantine()===false&&ownedMount.open(lateScope)===null&&ownedReleases===0&&disposalCalls.length===3;
    checks.factorySharedCacheUntouched=sharedCalls.length===0;
    console.log('NPC FACTORY PRIVATE GUARD HISTORY',JSON.stringify(history));
   }finally{
    unblock();offLate?.();if(latePending)await latePending;
    for(const k of names)A[k]=saved[k];
    ownedHandle?.close();ownedMount?.recoverQuarantine();
    if(ownedResources&&!ownedResources.scene.isDisposed)ownedResources.scene.dispose();
   }
   // Run the existing synthetic human case, then repeat it with checked-in
   // authored human models, skeletons and textures. Neither case authorizes travel.
   // The authored case additionally exercises reservation cleanup against a
   // controlled external verifier and the independent real renderer scene/observer audit;
   // this is still a browser fixture, not production gameplay admission.
   for(const authored of [false,true]){
   const caseChecks={},authoredLoads=authored?new Map():null;
   const humanScope={...scope,actor:authored?'private-authored-human-fixture':'private-human-fixture',session:{}};
   let humanResources,humanGate,humanPool,humanHandle,humanMount,humanReleases=0;
   let humanCleanupContext=null,externalAllowed=false;
   const externalContexts=[];
   let resourceSnapshot=[],textureAudit=null,detachedAssetAudit=null;
   // Capture pre-existing engine texture identities before the isolated mount.
   // These can legitimately be shared, so do not demand their eviction.
   const cacheBefore=authored?new Set(engine.getLoadedTexturesCache()):null;
   const registriesClear=(snap,scenes)=>snap.length>0&&scenes.every(s=>snap.every(({key,items})=>Array.isArray(s[key])&&items.every(item=>!s[key].includes(item))));
   // Instrument only the original detached rig objects in this fixture. A
   // successful disposal invocation is separate from registry absence and
   // does not establish that the GPU driver released physical memory.
   const observeRigDisposal=item=>{
    if(typeof item?.dispose!=='function')throw Error('Missing original rig disposal method');
    const original=item.dispose,row={item,calls:0,completed:0,foreign:0};
    const wrapper=function(...args){
     row.calls++;
     if(this!==item)row.foreign++;
     const value=original.apply(this,args);
     row.completed++;
     return value;
    };
    item.dispose=wrapper;
    if(item.dispose!==wrapper)throw Error('Cannot observe original rig disposal');
    return row;
   };
   const rigDisposalVerified=rows=>Array.isArray(rows)&&rows.length>0&&rows.every(row=>row.calls===1&&row.completed===1&&row.foreign===0);
   const rendererAudit=authored?createRendererSceneDisposalEvidence({engine,sourceScene:source}):null;
   const humanFactory=createIsolatedSceneFactory({B,engine,Q,quality:'low',assets:{createSceneModelProvider:(scene,options)=>(humanPool=make(scene,authoredLoads,options))},privateGuardModels:true,privateHumanGuardModels:true,privateGuardTextureAudit:authored,requireGateCleanup:true,confirmGateDisposed:context=>{
    if(!authored)return false;
    externalContexts.push(context);
    diagnostics.externalCalls.push({allowed:externalAllowed,sceneDisposed:humanResources.scene.isDisposed===true,scopeExact:context.scope===humanCleanupContext?.scope,resourcesExact:context.resources===humanResources,gateExact:context.gate===humanGate});
    caseChecks.humanRendererSceneProof=rendererAudit.confirm(context)===true;
    caseChecks.humanIndependentRegistryDrain=registriesClear(resourceSnapshot,[humanResources.scene,...engine.scenes]);
    caseChecks.humanDetachedTextureDisposal=textureAudit?.wrappers.every(row=>row.disposed===true)===true;
    caseChecks.humanOriginalAssetDisposal=detachedAssetAudit?.rows.every(row=>row.disposed===true)===true;
    caseChecks.humanOriginalAssetRegistryDrain=registriesClear(detachedAssetAudit?.registries||[],[humanResources.scene,...engine.scenes]);
    caseChecks.humanOriginalRigDisposal=rigDisposalVerified(detachedAssetAudit?.rigRows);
    if(detachedAssetAudit)diagnostics.originalRigDisposal={observed:detachedAssetAudit.rigRows.length,completed:detachedAssetAudit.rigRows.filter(row=>row.calls===1&&row.completed===1&&row.foreign===0).length};
    caseChecks.humanPrivateTextureCacheDrain=textureAudit?.exclusive.length>0&&textureAudit.exclusive.every(t=>!engine.getLoadedTexturesCache().includes(t));
    caseChecks.humanSharedTextureCachePreserved=textureAudit?.sourceCached.every(t=>engine.getLoadedTexturesCache().includes(t))===true;
    return externalAllowed&&caseChecks.humanRendererSceneProof&&caseChecks.humanIndependentRegistryDrain&&caseChecks.humanDetachedTextureDisposal&&caseChecks.humanOriginalAssetDisposal&&caseChecks.humanOriginalAssetRegistryDrain&&caseChecks.humanOriginalRigDisposal&&caseChecks.humanPrivateTextureCacheDrain&&caseChecks.humanSharedTextureCachePreserved&&context.scope===humanCleanupContext?.scope&&context.resources===humanResources&&context.gate===humanGate&&humanResources.scene.isDisposed===true;
   }});
   let humanOwners=[],humanMaterials=[],humanSkins=[],humanMaps=[],robotEvidence=[];
   const diagnostics={externalCalls:[]};
   try{
    humanMount=createDestinationMount({Q,isCurrent:()=>true,reserveDestination:()=>()=>{humanReleases++;return true;},
     makeScene:s=>(humanResources=humanFactory.makeScene(s)),buildGate:opts=>(humanGate=VoidGates.build(opts)),
     ...(authored?{registerDisposalEvidence:context=>(caseChecks.humanRendererRegistered=rendererAudit.register(Object.freeze({...context,privateGuardObservers:true}))===true)}:{}),
     captureGateCleanup:context=>{
      humanCleanupContext=context;
      const history=context.gate.cleanupSnapshot();
      if(authored)caseChecks.humanCompleteHistory=context.gateOK===true&&Object.isFrozen(history)&&Object.keys(history).length===9&&['sceneLive','callbacks','staticResources','robotGuards','humanGuards','humanMaterials','humanTextures','scannerGlow','hologram'].every(k=>history[k]===true);
      caseChecks.humanGateHistory=Object.isFrozen(history)&&history.humanGuards===true&&history.humanMaterials===true&&history.humanTextures===true;
      caseChecks.humanClonesReleased=humanOwners.length>0&&humanOwners.every(({node,anim})=>node.isDisposed()===true&&anim.controllerCleanupVerified()===true&&humanPool.instanceAnimationCleanupVerified(node)===true&&humanPool.instanceMorphCleanupVerified(node)===true);
      caseChecks.humanBaseMaterialsRetained=humanMaterials.length>0&&humanMaterials.every(m=>humanResources.scene.materials.includes(m));
      if(authored){
       caseChecks.humanCloneSkeletonsReleased=humanSkins.length>0&&humanSkins.every(s=>!humanResources.scene.skeletons.includes(s));
       caseChecks.humanBaseTexturesRetained=humanMaps.length>0&&humanMaps.every(t=>humanResources.scene.textures.includes(t));
      }
      if(authored){
       const verified=fn=>{try{return fn()===true;}catch{return false;}};
       diagnostics.history=history;
       diagnostics.gateOK=context.gateOK===true;
       diagnostics.gateAttempted=context.gateAttempted===true;
       diagnostics.baseTextureCount=humanMaps.length;
       diagnostics.retainedTextures=humanMaps.filter(t=>humanResources.scene.textures.includes(t)).length;
       diagnostics.robots=robotEvidence.map(({kind,robot,items,registeredBefore})=>({
        kind,registeredBefore,remaining:items.filter(n=>humanResources.scene.meshes.includes(n)||humanResources.scene.transformNodes.includes(n)).map(n=>n.name),
        subscription:verified(()=>robot.assetSubscriptionCleanupVerified()),
        observers:verified(()=>robot.observerCleanupVerified()),
        instances:verified(()=>robot.instanceCleanupVerified())
       }));
      }
      if(authored)caseChecks.humanRendererObserverProof=rendererAudit.confirmGuardObservers(context)===true;
      const historical=humanFactory.captureGateCleanup(context);
      return historical&&(!authored||caseChecks.humanRendererObserverProof);
     },confirmDisposed:humanFactory.confirmDisposed});
    humanHandle=humanMount.open(humanScope);
    if(!humanHandle||!humanPool)throw Error('Private human fixture failed to mount');
    caseChecks.humanOptIn=humanResources.isolatedHumanGuardModels===true&&humanPool.ownsScene(humanResources.scene)===true;
    const humanLooks=['npc-security','fixer-01','communion-tech'],humanIds=humanLooks.map(l=>'crowd:'+l);
    const loaded=await Promise.all([...humanLooks.map((l,i)=>humanPool.requestModel(humanIds[i],VoidCrowd.modelDefinition(l))),humanPool.requestModel(spec.id,spec.def),humanPool.requestModel(spec.held.id,spec.held.def)]);
    caseChecks.humanModelsLoaded=loaded.every(Boolean);
    if(authored)caseChecks.humanActualFiles=authoredLoads.size===humanIds.length&&humanIds.every(id=>authoredLoads.get(id)>100000);
    for(const k of names)A[k]=trapShared(authored?'authored-human':'synthetic-human',k);
    caseChecks.humanGateTick=humanHandle.tick(.1,0)===true;
    const humans=humanGate.guards.filter(p=>p.kind==='private');
    if(authored)robotEvidence=humanGate.guards.filter(p=>p.kind==='robot'||p.kind==='function').map(p=>{
     const items=p.node?[p.node,...p.node.getDescendants(false)]:[];
     return {kind:p.kind,robot:p.robot,items,registeredBefore:items.length>0&&items.every(n=>humanResources.scene.meshes.includes(n)||humanResources.scene.transformNodes.includes(n))};
    });
    humanOwners=humans.map(p=>({node:p.node,anim:p.anim})).filter(p=>p.node&&p.anim);
    // Only material identities actually used by mounted humans belong in
    // the gate-local preservation proof; unused detached containers need
    // not register their materials in this scene.
    humanMaterials=[...new Set(humans.flatMap(p=>[...(p.uniformBases||[]),...(p.node?.getChildMeshes()||[]).map(m=>m.material?.metadata?.npcVariantOf).filter(Boolean)]))];
    caseChecks.humanGuardModels=humans.length>0&&humanOwners.length===humans.length&&humans.every(p=>p.node.getScene()===humanResources.scene&&humanLooks.includes(p.node.metadata.crowd));
    caseChecks.humanControllersPrivate=humanOwners.length>0&&humanOwners.every(({node,anim})=>VoidCrowd.controller(node)===null&&!VoidCrowd.figures().has(anim));
    if(authored){
     const sourceSkins=humanIds.flatMap(id=>humanPool.container(id)?.skeletons||[]);
     const skinsOf=node=>[...new Set(node.getChildMeshes().map(m=>m.skeleton).filter(Boolean))];
     humanSkins=[...new Set(humanOwners.flatMap(({node})=>skinsOf(node)))];
     humanMaps=[...new Set(humanMaterials.flatMap(m=>m.getActiveTextures()))];
     caseChecks.humanSkinnedClones=sourceSkins.length>0&&humanOwners.length>0&&humanOwners.every(({node})=>{
      const skins=skinsOf(node);
      return skins.length>0&&skins.every(s=>humanResources.scene.skeletons.includes(s)&&!sourceSkins.includes(s));
     })&&humanOwners.every(({node},i)=>humanOwners.slice(i+1).every(other=>skinsOf(node).every(s=>!skinsOf(other.node).includes(s))));
     const sceneTextures=humanResources.scene.textures;
     const containerTextures=new Set(humanIds.flatMap(id=>humanPool.container(id)?.textures||[]));
     console.log('NPC AUTHORED HUMAN TEXTURE OWNERSHIP',JSON.stringify({maps:humanMaps.length,containerTextures:containerTextures.size,registered:humanMaps.filter(t=>sceneTextures.includes(t)).length,sceneOwned:humanMaps.filter(t=>t.getScene()===humanResources.scene).length,containerOwned:humanMaps.filter(t=>containerTextures.has(t)).length,missing:humanMaps.filter(t=>!sceneTextures.includes(t)).map(t=>({name:t.name,sceneOwned:t.getScene()===humanResources.scene,containerOwned:containerTextures.has(t)}))}));
     caseChecks.humanTexturedMaterials=humanMaps.length>0&&humanMaps.every(t=>t.getScene()===humanResources.scene&&sceneTextures.includes(t));
    }
    if(authored){
     // Capture actual mounted registry identities before teardown, independently
     // of the gate/provider's own cleanup verdict. An empty animation group list
     // is allowed; the other authored resource classes must be represented.
     const keys=['meshes','transformNodes','materials','textures','skeletons','animationGroups'];
     resourceSnapshot=keys.map(key=>({key,items:Array.from(humanResources.scene[key])}));
     caseChecks.humanIndependentRegistryOwnership=resourceSnapshot.every(({key,items})=>key==='animationGroups'||items.length>0)&&registriesClear(resourceSnapshot,engine.scenes.filter(s=>s!==humanResources.scene));
     // AssetContainer resources can be detached from scene registries. Observe
     // their original texture wrapper identities and the engine's cached internal
     // textures independently, before any gate or pool teardown. The cache
     // assertion is engine bookkeeping evidence, not a GPU-memory measurement.
     const containers=[...humanIds,spec.id,spec.held.id].map(id=>humanPool.container(id));
     if(containers.some(c=>!c||!Array.isArray(c.textures)))throw Error('Missing private container texture registry');
     // Original meshes, nodes and materials may never appear in the mounted
     // scene registry. Track their disposal events independently of the pool.
     // Skeletons and animation groups also need exact independent disposal
     // invocation evidence: absence from a registry alone is insufficient.
     const originalKeys=['meshes','transformNodes','materials','skeletons','animationGroups'];
     if(containers.some(c=>originalKeys.some(key=>!Array.isArray(c[key]))))throw Error('Missing private original asset registry');
     const registries=originalKeys.map(key=>({key,items:[...new Set(containers.flatMap(c=>c[key]))]}));
     const eventKeys=new Set(['meshes','transformNodes','materials']);
     const originalItems=[...new Set(registries.filter(({key})=>eventKeys.has(key)).flatMap(({items})=>items))];
     const rows=originalItems.map(item=>{
      const row={item,disposed:false};
      const observable=item.onDisposeObservable;
      const observer=observable?.addOnce(()=>{row.disposed=true;});
      if(item.getScene?.()!==humanResources.scene||!observer||!observable.observers.includes(observer)||row.disposed)throw Error('Cannot observe original private asset disposal');
      return row;
     });
     const detached=registries.filter(({key})=>eventKeys.has(key)).reduce((n,{key,items})=>n+items.filter(item=>!humanResources.scene[key].includes(item)).length,0);
     const rigRegistries=registries.filter(({key})=>key==='skeletons'||key==='animationGroups');
     const rigItems=[...new Set(rigRegistries.flatMap(({items})=>items))];
     const rigRows=rigItems.map(observeRigDisposal);
     detachedAssetAudit={registries,rows,rigRows};
     caseChecks.humanOriginalRigAuditArmed=rigRegistries.length===2&&rigRegistries.every(({items})=>items.length>0)&&rigRows.length===rigRegistries.reduce((n,{items})=>n+items.length,0)&&rigRows.every(row=>row.calls===0&&row.completed===0&&row.foreign===0)&&rigItems.every(item=>typeof item.getScene!=='function'||item.getScene()===humanResources.scene);
     caseChecks.humanOriginalAssetAuditArmed=rows.length>0&&detached>0&&registries.filter(({key})=>key==='meshes'||key==='materials').every(({items})=>items.length>0)&&registriesClear(registries,engine.scenes.filter(s=>s!==humanResources.scene));
     diagnostics.originalAssetAudit={detached,observed:rows.length,byRegistry:Object.fromEntries(registries.map(({key,items})=>[key,items.length]))};
     const originals=[...new Set(containers.flatMap(c=>c.textures))];
     const cached=new Set(engine.getLoadedTexturesCache());
     const internal=t=>t.getInternalTexture?.();
     const foreign=new Set(engine.scenes.filter(s=>s!==humanResources.scene).flatMap(s=>s.textures.map(internal)).filter(Boolean));
     const exclusive=[...new Set(originals.map(internal).filter(t=>t&&cached.has(t)&&!cacheBefore.has(t)&&!foreign.has(t)))];
     const sourceCached=[...new Set(source.textures.map(internal).filter(t=>t&&cacheBefore.has(t)&&cached.has(t)))];
     const wrappers=originals.map(texture=>{
      const row={texture,disposed:false};
      const observable=texture.onDisposeObservable;
      const observer=observable?.addOnce(()=>{row.disposed=true;});
      if(!observer||!observable.observers.includes(observer))throw Error('Cannot observe private texture disposal');
      return row;
     });
     textureAudit={wrappers,exclusive,sourceCached};
     caseChecks.humanPrivateTextureAuditArmed=wrappers.length>0&&exclusive.length>0&&wrappers.every(row=>row.texture.getScene()===humanResources.scene&&!row.disposed);
     diagnostics.textureAudit={containerWrappers:wrappers.length,detachedWrappers:originals.filter(t=>!humanResources.scene.textures.includes(t)).length,exclusiveCacheEntries:exclusive.length,sourceCached:sourceCached.length};
    }
    caseChecks.humanObserverPending=humanHandle.close()===false&&humanGate.cleanupSnapshot()===null&&humanCleanupContext===null&&humanResources.scene.isDisposed===false&&humanOwners.length>0&&humanOwners.every(({node})=>!node.isDisposed())&&humanHandle.tick(.1,1)===false&&humanGate.doors.secure(false)===false&&humanReleases===0&&externalContexts.length===0&&humanMount.open(humanScope)===null;
    await new Promise(resolve=>setTimeout(resolve,0));
    caseChecks.humanNoAdmission=humanHandle.close()===false&&humanReleases===0&&humanMount.open(humanScope)===null;
    caseChecks.humanSceneDrained=humanResources.scene.isDisposed===true&&humanMaterials.every(m=>!humanResources.scene.materials.includes(m));
    if(authored){
     caseChecks.humanTexturesDrained=humanMaps.length>0&&humanMaps.every(t=>!humanResources.scene.textures.includes(t));
     const context=externalContexts[0];
     const exactContext=c=>!!c&&Object.isFrozen(c)&&c.factoryStarted===true&&c.scope===humanCleanupContext?.scope&&c.resources===humanResources&&c.gate===humanGate;
     caseChecks.humanExternalReachedAfterDrain=externalContexts.length===1&&exactContext(context)&&humanResources.scene.isDisposed===true&&humanReleases===0;
     // Forged scope, resources and gate identities must never reach the
     // external verifier, even if it would now return a successful result.
     externalAllowed=true;
     caseChecks.humanForeignCleanupRejected=!!context&&humanFactory.confirmDisposed({...context,scope:{...context.scope}})===false&&humanFactory.confirmDisposed({...context,resources:{...humanResources}})===false&&humanFactory.confirmDisposed({...context,gate:{...humanGate}})===false&&externalContexts.length===1&&humanReleases===0;
     externalAllowed=false;
     caseChecks.humanExternalDenialRetainsReservation=humanMount.recoverQuarantine()===false&&externalContexts.length===2&&exactContext(externalContexts[1])&&humanReleases===0&&humanMount.open(humanScope)===null;
     externalAllowed=true;
     caseChecks.humanVerifiedRecovery=humanMount.recoverQuarantine()===true&&externalContexts.length===3&&exactContext(externalContexts[2])&&humanReleases===1;
     caseChecks.humanVerifiedRecoveryOnce=humanMount.recoverQuarantine()===false&&humanHandle.close()===true&&externalContexts.length===3&&humanReleases===1;
     diagnostics.releases=humanReleases;
     diagnostics.externalCount=externalContexts.length;
     observations.authored=diagnostics;
    }
    caseChecks.humanSharedCacheUntouched=sharedCalls.length===0;
   }finally{
    for(const k of names)A[k]=saved[k];
    humanHandle?.close();humanMount?.recoverQuarantine();humanGate?.dispose();humanPool?.dispose();
    if(humanResources&&!humanResources.scene.isDisposed)humanResources.scene.dispose();
   }
   for(const [key,value] of Object.entries(caseChecks))checks[authored?'authored'+key[0].toUpperCase()+key.slice(1):key]=value;
   }
   observations.sharedCache={total:sharedCalls.length,calls:sharedCallDetails};
  }finally{
   off?.();for(const clone of clones)if(clone&&!clone.isDisposed())clone.dispose(false,false);
   for(const pool of pools)pool.dispose();left.dispose();right.dispose();
  }
  checks.playerSceneUnchanged=source.isDisposed===false&&VoidBabylon.scene===source&&source.activeCamera===camera&&engine.scenes.length===before.length&&before.every((s,i)=>engine.scenes[i]===s);
  return {checks,observations};
  }finally{
   clearTimeout(holdTimeout);window.requestAnimationFrame=originalRAF;
   if(heldLoop)originalRAF.call(window,heldLoop);
   checks.playerLoopRestored=window.requestAnimationFrame===originalRAF&&heldLoop===loop;
  }
 });
 console.log('NPC PRIVATE GUARD POOL BABYLON',JSON.stringify(privateGuardPool.checks));
 console.log('NPC PRIVATE GUARD POOL DIAGNOSTICS',JSON.stringify(privateGuardPool.observations));
 result.npcPrivateGuardPool=privateGuardPool.checks;
 result.npcPrivateGuardPoolDiagnostics=privateGuardPool.observations;
 for(const [check,passed] of Object.entries(privateGuardPool.checks))assert.equal(passed,true,'private guard pool: '+check);

 // Check the actual scanner owner against the game's Babylon GlowLayer, not
 // a fake removal callback. Use a disposable scene and query while meshes
 // are still alive, so scene/mesh disposal cannot hide retained exclusions.
 const scannerGlow=await page.evaluate(async()=>{
  const response=await fetch('./void-runner/ncz-gates.js');
  if(!response.ok)throw Error('Scanner owner source unavailable: '+response.status);
  const source=await response.text(),a=source.indexOf(' function createScanGlowOwner(){'),b=source.indexOf(' function build({',a);
  if(a<0||b<=a)throw Error('Scanner owner source boundary unavailable');
  const create=new Function(source.slice(a,b)+'\nreturn createScanGlowOwner;')();
  const B=BABYLON,sourceScene=VoidBabylon.scene,engine=sourceScene.getEngine(),before=engine.scenes.slice();
  const scene=new B.Scene(engine,{virtual:true});
  let result;
  try{
   const layer=new B.GlowLayer('scanner-glow-proof',scene,{mainTextureFixedSize:32});
   const mesh=name=>B.MeshBuilder.CreateBox(name,{size:1},scene);
   const sheet=mesh('scanner-sheet'),floor=mesh('scanner-floor'),other=mesh('unrelated-exclusion'),fault=mesh('retained-exclusion');
   const owner=create(),retained=create(),preexisting=create(),eligible=[sheet,floor,other,fault].every(m=>layer.hasMesh(m)===true);
   layer.addExcludedMesh(other);preexisting.exclude(layer,other);sheet.setEnabled(false);owner.exclude(layer,sheet);owner.exclude(layer,floor);owner.exclude(layer,sheet);
   const excluded=[sheet,floor,other].every(m=>layer.hasMesh(m)===false);
   const callback=owner.release()===true&&owner.cleanupSucceeded()===true;
   const independentlyVerified=owner.cleanupVerified()===true;
   const preservesPreexisting=preexisting.release()===true&&preexisting.cleanupVerified()===false&&layer.hasMesh(other)===false;
   const removed=[sheet,floor].every(m=>layer.hasMesh(m)===true&&!m.isDisposed());
   const unrelated=layer.hasMesh(other)===false&&!other.isDisposed()&&scene.effectLayers.includes(layer);
   const repeat=owner.release()===true&&layer.hasMesh(sheet)===true&&layer.hasMesh(floor)===true;
   // Simulate a silent removal failure on just one real Babylon exclusion.
   // A successful callback alone must not be treated as independent proof.
   retained.exclude(layer,fault);
   const remove=layer.removeExcludedMesh;
   let silentFailure;
   try{
    layer.removeExcludedMesh=function(m){if(m!==fault)return remove.call(this,m);};
    silentFailure=retained.release()===true&&retained.cleanupSucceeded()===true&&retained.cleanupVerified()===false&&layer.hasMesh(fault)===false&&!fault.isDisposed();
   }finally{layer.removeExcludedMesh=remove;layer.removeExcludedMesh(fault);}
   const restored=layer.hasMesh(fault)===true&&layer.hasMesh(other)===false;
   result={eligible,excluded,callback,independentlyVerified,preservesPreexisting,removed,unrelated,repeat,silentFailure,restored};
  }finally{scene.dispose();}
  return {...result,isolated:VoidBabylon.scene===sourceScene&&engine.scenes.length===before.length&&before.every((s,i)=>engine.scenes[i]===s)};
 });
 result.scannerGlow=scannerGlow;
 console.log('NPC SCANNER GLOW BABYLON',JSON.stringify(scannerGlow));
 for(const [check,passed] of Object.entries(scannerGlow))assert.equal(passed,true,'scanner glow: '+check);

 // Run the actual uniform cloning and gate-local material proof with real
 // Babylon materials. Keep texture-copy observations separate from the
 // narrower verifier so a positive material result cannot certify GPU cleanup.
 const humanMaterial=await page.evaluate(async()=>{
  const response=await fetch('./void-runner/ncz-gates.js');
  if(!response.ok)throw Error('Human material source unavailable: '+response.status);
  const source=await response.text();
  const a=source.indexOf('  function spawnGuard(p){'),b=source.indexOf('\n\n  for(const g of Q.gatesOf',a);
  const c=source.indexOf('  const materialRegistries=()=>'),d=source.indexOf('  return {tick,doors,scan,',c);
  if(a<0||b<=a||c<0||d<=c)throw Error('Human material source boundary unavailable');
  const createSpawn=new Function('root','instance','LOOKS','parent','own','UNIFORM','B','isolatedGuardModels',source.slice(a,b)+'\nreturn spawnGuard;');
  const createProof=new Function('scene','guards','own','robotGuardKind',
   'let cleanupOutcome=null,humanGuardMaterialResources=null;\n'+source.slice(c,d)+
   '\nreturn {capture(){humanGuardMaterialResources=captureHumanGuardMaterials();return !!humanGuardMaterialResources;},finish(){cleanupOutcome=true;return humanGuardMaterialCleanupVerified();}};');
  const B=BABYLON,sourceScene=VoidBabylon.scene,engine=sourceScene.getEngine(),before=engine.scenes.slice();
  const checks={},observations={};
  for(const kind of ['standard','pbr']){
   for(const fault of ['none','retain-material','lose-shared-map']){
    const scene=new B.Scene(engine,{virtual:true});
    try{
     const mat=name=>kind==='standard'?new B.StandardMaterial(name,scene):new B.PBRMaterial(name,scene);
     const setMap=(m,t)=>{if(kind==='standard')m.diffuseTexture=t;else m.albedoTexture=t;};
     const map=()=>B.RawTexture.CreateRGBATexture(new Uint8Array([255,255,255,255]),1,1,scene,false,false);
     const sharedMap=map(),base=mat('guard-coat'),cached=mat('cached-hair');
     setMap(base,sharedMap);setMap(cached,sharedMap);cached.metadata={npcVariantOf:base};
     const node=new B.TransformNode('human-guard-proof',scene);
     const coat=B.MeshBuilder.CreateBox('coat',{size:1},scene),hair=B.MeshBuilder.CreateBox('hair',{size:1},scene);
     coat.parent=node;hair.parent=node;coat.material=base;hair.material=cached;
     const own=[],guard={kind:'private',gate:'material-test',i:0,x:0,z:0,yaw:0};
     const spawn=createSpawn({},()=>node,['fixture'],null,own,new B.Color3(.1,.2,.3),B,false);
     spawn(guard);
     const local=coat.material,key=kind+':'+fault;
     if(!local||local===base||own.length!==1||own[0]!==local)throw Error('Uniform clone ownership unavailable: '+key);
     checks[key+':clone']=guard.uniformBases?.[0]===base&&hair.material===cached&&scene.materials.includes(local);
     const sharedTextures=new Set([...base.getActiveTextures(),...cached.getActiveTextures()]);
     const actualCloneMaps=local.getActiveTextures().filter(t=>!sharedTextures.has(t));
     // Explicit distinct texture is a controlled copy-ownership probe even on
     // Babylon versions where material.clone happens to share texture objects.
     const localMap=map();setMap(local,localMap);
     const unique=new Set([...actualCloneMaps,localMap]);
     checks[key+':unique-map']=!sharedTextures.has(localMap)&&scene.textures.includes(localMap);
     const proof=createProof(scene,[guard],own,p=>p.kind==='robot'||p.kind==='function');
     checks[key+':captured']=proof.capture()===true;
     node.dispose(false,false);
     if(fault!=='retain-material')local.dispose();
     if(fault==='lose-shared-map')sharedMap.dispose();
     const beforeExplicitTextureCleanup=proof.finish();
     const retained=[...unique].filter(t=>scene.textures.includes(t));
     observations[key]={actualCloneMaps:actualCloneMaps.length,retainedUniqueMaps:retained.length,materialProofBeforeExplicitTextureCleanup:beforeExplicitTextureCleanup};
     for(const t of retained)t.dispose();
     checks[key+':explicit-map-cleanup']=[...unique].every(t=>!scene.textures.includes(t));
     const finalProof=proof.finish();
     checks[key+':proof']=finalProof===(fault==='none');
     if(fault==='none')checks[key+':preserve-shared']=scene.materials.includes(base)&&scene.materials.includes(cached)&&scene.textures.includes(sharedMap)&&!scene.materials.includes(local);
    }finally{scene.dispose();}
   }
  }
  // Exercise clone-time ownership and automatic release with actual Babylon
  // wrappers; a later assignment is deliberately not owned by the checkpoint.
  const createTextureProof=new Function('scene','guards','own','robotGuardKind',
   'let cleanupOutcome=null,humanGuardTextureResources=null,humanGuardTextureRelease=null;\n'+source.slice(c,d)+
   '\nreturn {capture(){humanGuardTextureResources=captureHumanGuardTextureCopies();return humanGuardTextureResources;},release(){humanGuardTextureRelease=releaseHumanGuardTextureCopies(humanGuardTextureResources);cleanupOutcome=true;return humanGuardTextureRelease;},verified(){return humanGuardTextureCleanupVerified();}};');
  for(const kind of ['standard','pbr']){
   for(const fault of ['none','surviving-material','environment','silent-disposal']){
    const scene=new B.Scene(engine,{virtual:true});
    try{
     const mat=name=>kind==='standard'?new B.StandardMaterial(name,scene):new B.PBRMaterial(name,scene);
     const setMap=(m,t)=>{if(kind==='standard')m.diffuseTexture=t;else m.albedoTexture=t;};
     const map=()=>B.RawTexture.CreateRGBATexture(new Uint8Array([255,255,255,255]),1,1,scene,false,false);
     const base=mat('texture-coat'),survivor=mat('texture-survivor'),shared=map(),emissive=map();
     setMap(base,shared);setMap(survivor,shared);base.emissiveTexture=emissive;
     const node=new B.TransformNode('texture-guard',scene),coat=B.MeshBuilder.CreateBox('coat',{size:1},scene);
     coat.parent=node;coat.material=base;
     const own=[],guard={kind:'private',gate:'texture-test',i:0,x:0,z:0,yaw:0};
     const initial=new Set(scene.textures);
     createSpawn({},()=>node,['fixture'],null,own,new B.Color3(.1,.2,.3),B,false)(guard);
     const local=coat.material,key='texture:'+kind+':'+fault;
     const copies=scene.textures.filter(t=>!initial.has(t));
     if(!copies.length||local===base)throw Error('Expected Babylon clone wrappers: '+key);
     const record=guard.uniformCopyRecords?.[0];
     checks[key+':exact-record']=!!record&&record.copies.length===copies.length&&copies.every(t=>record.copies.includes(t));
     checks[key+':detached-emissive']=copies.some(t=>!local.getActiveTextures().includes(t))&&local.emissiveTexture==null;
     const later=map();setMap(local,later);
     const proof=createTextureProof(scene,[guard],own,p=>p.kind==='robot'||p.kind==='function');
     const captured=proof.capture();
     checks[key+':captured']=!!captured?.complete&&captured.copies.size===copies.length&&!captured.copies.has(later);
     const protectedCopy=copies[0],dispose=protectedCopy.dispose;
     node.dispose(false,false);local.dispose();
     if(fault==='surviving-material')setMap(survivor,protectedCopy);
     if(fault==='environment')scene.environmentTexture=protectedCopy;
     if(fault==='silent-disposal')protectedCopy.dispose=()=>{};
     try{
      const released=proof.release();
      checks[key+':release']=released===(fault==='none')&&proof.verified()===(fault==='none');
      checks[key+':exact-cleanup']=copies.every(t=>scene.textures.includes(t)===(fault!=='none'&&t===protectedCopy));
      checks[key+':preserve-shared-and-later']=scene.textures.includes(shared)&&scene.textures.includes(emissive)&&scene.textures.includes(later)&&scene.materials.includes(base)&&scene.materials.includes(survivor);
     }finally{
      if(fault==='silent-disposal')protectedCopy.dispose=dispose;
      if(fault==='environment')scene.environmentTexture=null;
      if(fault==='surviving-material')setMap(survivor,shared);
     }
    }finally{scene.dispose();}
   }
  }
  checks.isolated=VoidBabylon.scene===sourceScene&&engine.scenes.length===before.length&&before.every((s,i)=>engine.scenes[i]===s);
  return {checks,observations};
 });
 result.humanMaterial=humanMaterial;
 console.log('NPC HUMAN MATERIAL BABYLON',JSON.stringify(humanMaterial));
 for(const [check,passed] of Object.entries(humanMaterial.checks))assert.equal(passed,true,'human material: '+check);

 const normal=await page.evaluate(async()=>{const times=[];await new Promise(resolve=>{let last=performance.now(),n=0;function f(t){times.push(t-last);last=t;if(++n===90)resolve();else requestAnimationFrame(f);}requestAnimationFrame(f);});return {metrics:VoidFrameMetrics.stats,raf:times.sort((a,b)=>a-b)[45],crowd:VoidBabylon.district.nightlife.stats()};});result.timing.push({normal});
 // Controlled presentation slowdown; no second simulation/render loop and no engine-FPS stub.
 await page.evaluate(()=>{const s=VoidBabylon.scene;globalThis.testSlowObserver=s.onBeforeRenderObservable.add(()=>{const until=performance.now()+55;while(performance.now()<until){}});});
 await page.waitForFunction(()=>VoidFrameMetrics.stats.ready&&VoidFrameMetrics.stats.fps>0&&VoidFrameMetrics.stats.fps<40&&VoidBabylon.district.nightlife.stats().budget<VoidBabylon.district.nightlife.stats().people&&VoidBabylon.district.nightlife.people.some(p=>p.anim&&!p.anim.active),null,{timeout:90000});const slow=await page.evaluate(()=>({metrics:VoidFrameMetrics.stats,crowd:VoidBabylon.district.nightlife.stats(),paused:VoidBabylon.district.nightlife.people.filter(p=>p.anim&&!p.anim.active).length}));result.timing.push({slow});assert(slow.metrics.ready&&slow.metrics.fps>0&&slow.metrics.fps<40);assert(slow.crowd.budget<slow.crowd.people,'slowdown reduces density budget');
 assert(slow.paused>0,'unseen crowd animation is paused');
 await page.evaluate(()=>VoidBabylon.scene.onBeforeRenderObservable.remove(testSlowObserver));
 // Moving to an empty, cheap view gives genuine recovery headroom while the same city governor remains active.
 await page.evaluate(()=>{Object.assign(walker,{x:0,z:-30,yaw:Math.PI,pitch:-1.1});});await page.waitForTimeout(smoke?8000:14000);
 const recovered=await page.evaluate(()=>({metrics:VoidFrameMetrics.stats,crowd:VoidBabylon.district.nightlife.stats()}));result.timing.push({recovered});
 if(recovered.metrics.fps>56)assert(recovered.crowd.budget>slow.crowd.budget,'density recovers gradually');
 await page.evaluate(()=>Object.assign(walker,{x:61,z:-65,yaw:0,pitch:0}));await page.waitForTimeout(1000);await page.screenshot({path:path.join(out,'neochinatown.png')});
 // Exercise the rendered street checkpoint with a disposable made character and the
 // real published-content validator, invitation handler, social plan, and actor runtime.
 // All network requests are blocked above; this content exists only in this browser.
 const socialId='test-gate-traveller';
 const fixture=await page.evaluate(id=>{
  const L=VoidNPCEscort.linkById('gate:north:foot-w'),a=VoidNPCEscort.areaOfQuarter(walkingLocation.quarter),w=L.ends[a].wait;
  const content={format:'darknet-district-mission-content',version:1,
   characters:{[id]:{name:'Gate test traveller',model:'npc-casual-m',adult:true}},
   npcs:{[id]:{mode:'stay',x:w.x,z:w.z,yaw:0,actions:['idle'],tier:1}},
   interactions:{[id]:{distance:3,cooldown:30,advanced:{follow:{role:'follow',invite:'Walk with me.',accept:'WALK TOGETHER',decline:'NOT NOW',maxWait:120,districtTravel:true}}}}};
  const ok=VoidLiveContent.use(content,'published',1);
  VoidLiveContent.replan();Object.assign(walker,{x:w.x,z:w.z+1,yaw:0,pitch:0});
  return {ok,refused:VoidLiveContent.current.refused,area:a};
 },socialId);
 assert(fixture.ok,JSON.stringify(fixture.refused));
 await page.waitForFunction(id=>VoidMadeNPCs.live?.()?.people.some(p=>p.id===id&&p.enabled&&p.talk),socialId,{timeout:120000});
 const invited=await page.evaluate(id=>{
  const item=walkingLocation.interactions.find(i=>i.character===id&&i.action==='made-npc');
  if(!item)return false;
  const actor=VoidMadeNPCs.live().people.find(p=>p.id===id);
  Object.assign(walker,{x:actor.x,z:actor.z+1,yaw:0,pitch:0});
  VoidInteractions.handlers.get(item.action)({item});
  const choice=speech?.choices?.[0];
  if(choice?.label!=='WALK TOGETHER')return false;
  speech=null;VoidAudio.cancel();choice.run();return true;
 },socialId);
 assert(invited,'the real dialogue invitation was accepted');
 await page.waitForFunction(id=>{const p=VoidLiveContent.plans()[id];return p?.social&&VoidLiveContent.socialTravelPolicy(id,p.step)?.enabled===true&&VoidEscortAcross.present().some(a=>a.npc===id);},socialId,{timeout:60000});
 // Deliberately fail after the destination scene has loaded to verify rollback and retry.
 // Keep a separate synthetic callback as an independent observation of scanner timing.
 async function scanSocialTransaction(fail){
  return page.evaluate(async ({fail,id})=>{
   const ctl=VoidGateTransit,lane=VoidQuarters.lane('north:foot-w'),from=walkingLocation.quarter;
   const gate=VoidQuarters.gate(lane.gate),to=gate.ends[VoidQuarters.other(VoidQuarters.endOf(gate,from))].quarter;
   const original=enterWalking,commits=[],queued=[],observed=[],entering=[];
   const plan=VoidLiveContent.plans()[id],session=plan?.step,leg=VoidLiveContent.socialTravelPolicy(id,session)?.leg;
   const snapshot=()=>{const plan=VoidLiveContent.plans()[id],policy=VoidLiveContent.socialTravelPolicy(id,session),actor=VoidMadeNPCs.live?.()?.people.find(p=>p.id===id),escort=VoidEscortAcross.present().find(p=>p.npc===id);return {carry:VoidLiveContent.carried(id),area:plan?.area,planKey:plan?.key,leg:policy?.leg,quarter:walkingLocation.quarter,mode,here:VoidEscortAcross.here(),walker:{x:walker.x,z:walker.z,area:VoidNPCAreas.areaOf(walker,plan?.area)},actor:actor?{x:actor.x,z:actor.z,enabled:actor.enabled,esc:actor.esc}:null,escort:escort?{x:escort.x,z:escort.z,phase:escort.phase,ride:escort.ride}:null,log:VoidEscortAcross.log().filter(e=>e.npc===id).slice(-4)};};
   const before=snapshot();
   enterWalking=async function(id,opts){
    if(opts?.gateLane===lane.key)entering.push({phase:ctl.state,lane:ctl.lane,target:VoidEscortAcross.target(id,opts),...snapshot()});
    const loaded=await original.apply(this,arguments);
    if(opts?.gateLane===lane.key){
     observed.push({phase:ctl.state,...snapshot()});
     queued.push(ctl.deferExchange(lane.key,()=>commits.push({phase:ctl.state,quarter:walkingLocation.quarter,overlayHidden:document.getElementById('gate-transit').hidden})));
     if(fail)throw Error('intentional test failure after destination scene load');
    }
    return loaded;
   };
   try{
    Object.assign(walker,{x:lane.mid[0],z:lane.mid[1],yaw:0,pitch:0});
    const ok=await ctl.go();
    return {ok,from,to,quarter:walkingLocation.quarter,phase:ctl.state,queued,commits,history:ctl.history,before,entering,observed,after:snapshot(),session,leg};
   }finally{enterWalking=original;}
  },{fail,id:socialId});
 }
 result.socialGate=[];
 for(const fail of [false,true,false]){
  if(result.socialGate.length)await page.waitForTimeout(1700);
  // Let the actual follower settle at the registered origin waiting point.
  await page.evaluate(()=>{const a=VoidNPCEscort.areaOfQuarter(walkingLocation.quarter),w=VoidNPCEscort.linkById('gate:north:foot-w').ends[a].wait;Object.assign(walker,{x:w.x,z:w.z,yaw:0,pitch:0});});
  await page.waitForFunction(id=>{const a=VoidNPCEscort.areaOfQuarter(walkingLocation.quarter),w=VoidNPCEscort.linkById('gate:north:foot-w').ends[a].wait,p=VoidEscortAcross.present().find(p=>p.npc===id);return p&&p.plan.area===a&&Math.hypot(p.x-w.x,p.z-w.z)<=1.8;},socialId,{timeout:60000});
  const scan=await scanSocialTransaction(fail);
  result.socialGate.push(scan);console.log('SOCIAL GATE TRANSACTION',JSON.stringify(scan));
  assert.deepEqual(scan.queued,[true],'the real EXCHANGE accepted exactly one deferred callback');
  assert.equal(scan.ok,!fail);
  assert.equal(scan.quarter,fail?scan.from:scan.to);
  assert.equal(scan.phase,fail?'RECOVERY':'COMPLETE');
  assert.deepEqual(scan.commits,fail?[]:[{phase:'COMPLETE',quarter:scan.to,overlayHidden:true}],'no premature or stale callback');
  assert(Number.isSafeInteger(scan.leg),'active social journey ordinal');
  assert.equal(scan.observed.length,1);
  assert.equal(scan.observed[0].phase,'EXCHANGE');
  assert.equal(scan.observed[0].carry?.area,scan.from,'actual NPC retains source area until clearance');
  assert.equal(scan.observed[0].leg,scan.leg,'journey does not advance while loading');
  assert.equal(scan.after.carry?.area,fail?scan.from:scan.to,'actual NPC commits only on clearance');
  assert.equal(scan.after.leg,scan.leg+(fail?0:1));
  assert.equal(scan.after.carry?.key,scan.session,'retry preserves the invitation generation');
  await settled();
  await page.waitForFunction(({id,area,session})=>{const p=VoidMadeNPCs.live?.()?.people.find(p=>p.id===id);return p?.enabled&&p.esc?.key===session&&VoidEscortAcross.present().some(a=>a.npc===id&&a.plan.area===area);},{id:socialId,area:fail?scan.from:scan.to,session:scan.session},{timeout:120000});
  await page.screenshot({path:path.join(out,'social-gate-'+result.socialGate.length+'.png')});
 }
 assert.equal(await page.evaluate(()=>walkingLocation.quarter),'oldtown','checkpoint retry returned to the original test district');

 // Reuse the actual disposable follower, never a removed world NPC. Drive the real taxi
 // controller; only accelerate its public traffic rules on open road, as in ncz-quarters-browser.
 // No actor/escort/carry state is injected. Fail after loading the destination, then hail again.
 result.socialTaxi=[];
 const taxiSnapshot=()=>page.evaluate(id=>{
  const T=VoidRoadTaxi,j=T.world?.job,p=VoidLiveContent.plans()[id],a=VoidMadeNPCs.live?.()?.people.find(x=>x.id===id),c=VoidLiveContent.carried(id),policy=VoidLiveContent.socialTravelPolicy(id,p?.step);
  const seat=j&&!j.released?VoidRoadTaxiRules.companionSeat(j.cab):null;
  // Distinguish an available TALK prompt from a genuinely paused escort.
  // Report only synthetic fixture identifiers and positions, never dialogue text or credentials.
  const mounted=VoidBabylon.district?.streetPair?.made?.people?.get(id);
  const pos=v=>Number.isFinite(v?.x)&&Number.isFinite(v?.z)?{x:v.x,z:v.z}:null;
  const distance=(u,v)=>{const a=pos(u),b=pos(v);return a&&b?Math.hypot(a.x-b.x,a.z-b.z):null;};
  const target=typeof walkTarget==='undefined'?null:walkTarget;
  const dialogue=typeof speech==='undefined'?null:speech;
  const doors=j&&!j.released&&j.cab?VoidRoadTaxiRules.doorPoints(j.cab).slice(0,2).map(pos):[];
  const diagnostic={conversationOpen:!!globalThis.VoidConversationUI?.isOpen,
   speakerIds:Array.isArray(dialogue?.lines)?[...new Set(dialogue.lines.map(l=>l?.who).filter(v=>typeof v==='string'))]:[],
   target:target?{action:target.action??null,character:target.character??null}:null,
   authoredPlan:p?{key:p.key??null,mode:p.mode??null,kind:p.kind??null}:null,
   mountedPlan:mounted?.plan?{key:mounted.plan.key??null,mode:mounted.plan.mode??null,kind:mounted.plan.kind??null}:null,
   hold:!!mounted?.hold,going:!!mounted?.going,returning:!!mounted?.returnJourney,
   actorSub:mounted?.s?.sub??null,talkPromptAvailable:a?.talk??null,
   walker:pos(walker),cab:pos(j?.cab),doors,playerCabDistance:distance(walker,j?.cab),
   playerActorDistance:distance(walker,mounted?.esc?.st||mounted?.s||a),
   actorDoorDistances:doors.map(d=>distance(mounted?.esc?.st||mounted?.s||a,d))};
  return {diagnostic,quarter:walkingLocation?.quarter,mode,gate:VoidGateTransit.state,rideOutcome:globalThis.socialTaxiProbe?.outcome||null,busy:VoidGateTransit.busy,crossing:T.crossing,active:T.active,phase:j&&!j.released?j.cab.phase:null,area:p?.area,session:p?.step,leg:policy?.leg,carry:c,actor:a||null,seatDistance:seat&&a?.esc?Math.hypot(a.esc.x-seat.x,a.esc.z-seat.z):null,credits:state.credits,trip:state.story.flags.roadTaxiTrip||null};
 },socialId);
 async function taxiUntil(test,label,advancePickup=false,advanceOccupied=false){
  const deadline=Date.now()+240000;let previous='';
  for(;;){
   if(advancePickup||advanceOccupied)await page.evaluate(({pickup,occupied})=>{
    const taxi=VoidRoadTaxi,world=taxi.world,cab=world?.job?.cab,made=VoidBabylon.district?.streetPair?.made;
    if(!cab||taxi.crossing||VoidGateTransit.busy)return;
    const phase=pickup?'to-pickup':'to-dest';
    if(occupied&&(!made||mode!=='road-taxi'))return;
    // Each traffic step has a matching actor step, including through corners.
    for(let i=0;i<25&&cab.phase===phase&&cab.pathLen-cab.s>3;i++){
     VoidRoadTaxiRules.stepWorld(world,.1,{x:walker.x,z:walker.z,riding:occupied});
     if(occupied)made.tick(.1);
    }
   },{pickup:advancePickup,occupied:advanceOccupied});
   const s=await taxiSnapshot();
   const key=JSON.stringify([s.mode,s.quarter,s.gate,s.crossing,s.phase,s.session,s.actor?.esc?.ride,s.rideOutcome?.ok,s.diagnostic.actorSub,s.diagnostic.conversationOpen,s.diagnostic.speakerIds,s.diagnostic.target,s.diagnostic.authoredPlan,s.diagnostic.mountedPlan,s.diagnostic.hold,s.diagnostic.going,s.diagnostic.returning]);
   if(key!==previous){previous=key;console.log('SOCIAL TAXI PROGRESS',label,JSON.stringify(s));}
   if(test(s))return s;
   assert(Date.now()<deadline,label+' timed out: '+JSON.stringify(s));await page.waitForTimeout(350);
  }
 }
 // Recalculate the plans at the exact moment the scene makes the passenger's actor again (after the gate, or after a refused crossing). On a slow runner
 // this happened by chance (plans are redone every half second and making a character can take longer): the actor has no escort state yet, and the
 // invitation used to be cancelled there ("actual NPC seated after clearance timed out", Dec 2026). Forcing it makes every run cover that moment.
 await page.evaluate(()=>{const A=VoidAssets,make=A.instance;globalThis.__taxiInstance=make;A.instance=function(name){const made=make.apply(this,arguments);if(name==='crowd:npc-casual-m')VoidLiveContent.replan();return made;};});
 for(const fail of [true,false]){
  const origin=await taxiSnapshot();assert.equal(origin.quarter,'oldtown');assert(origin.session&&Number.isSafeInteger(origin.leg),'invitation survived foot journey');
  // Stand beside the existing actor on the origin pavement before hailing.
  assert(await page.evaluate(id=>{const a=VoidMadeNPCs.live?.()?.people.find(p=>p.id===id),P=VoidLiveContent.plans()[id],point=a&&P&&VoidNPCAreas.nearest(a,P.area,12);if(!point)return false;Object.assign(walker,{x:point.x,z:point.z,yaw:0,pitch:0});state.credits=1000;return VoidRoadTaxi.hail('avenue');},socialId),'hail real taxi to the adjacent quarter');
  await taxiUntil(s=>s.phase==='waiting','taxi reaches pickup',true);
  assert(await page.evaluate(id=>{const P=VoidLiveContent.plans()[id],j=VoidRoadTaxi.world?.job;if(!P||!j)return false;const ds=VoidRoadTaxiRules.doorPoints(j.cab);for(const d of ds.slice(0,2)){const p=VoidNPCAreas.nearest(d,P.area,8);if(p){Object.assign(walker,{x:p.x,z:p.z,yaw:0,pitch:0});return true;}}return false;},socialId),'approach a real taxi door from the pavement');
  const seated=await taxiUntil(s=>s.actor?.esc?.ride==='in-cab'&&s.session===origin.session&&s.seatDistance<=1,'actual NPC boards',false);
  console.log('SOCIAL TAXI SEATED',JSON.stringify(seated));
  // Record the real scene exchange without changing its arrival callbacks.
  await page.evaluate(({id,fail})=>{
   const original=enterWalking,ride=VoidGateTransit.ride,records=[];
   const probe=globalThis.socialTaxiProbe={original,ride,records,outcome:null};
   const snap=()=>{const p=VoidLiveContent.plans()[id],a=VoidMadeNPCs.live?.()?.people.find(x=>x.id===id);return {phase:VoidGateTransit.state,quarter:walkingLocation?.quarter,carry:VoidLiveContent.carried(id),session:p?.step,leg:VoidLiveContent.socialTravelPolicy(id,p?.step)?.leg,ride:a?.esc?.ride||null};};
   // Capture the controller's own result before its walking tick resets RECOVERY to IDLE.
   VoidGateTransit.ride=async function(o){
    console.log('SOCIAL TAXI RIDE START',JSON.stringify({lane:o.lane,from:o.from,to:o.to,...snap()}));
    try{const ok=await ride.apply(this,arguments);probe.outcome={ok,...snap(),history:VoidGateTransit.history.slice(-15)};console.log('SOCIAL TAXI RIDE END',JSON.stringify(probe.outcome));return ok;}
    catch(e){console.log('SOCIAL TAXI RIDE ERROR',String(e));throw e;}
   };
   enterWalking=async function(key,opts){
    const bay=opts?.gateLane&&VoidQuarters.lane(opts.gateLane)?.kind==='bay'&&VoidGateTransit.state==='EXCHANGE';
    if(bay)records.push({point:'before',...snap()});
    const value=await original.apply(this,arguments);
    if(bay){records.push({point:'loaded',...snap()});if(fail)throw Error('intentional social taxi failure after destination load');}
    return value;
   };
  },{id:socialId,fail});
  let end,records;
  try{
   await page.evaluate(()=>VoidRoadTaxi.board());
   assert.equal(await page.evaluate(()=>mode),'road-taxi','player boarded the actual taxi');
   end=await taxiUntil(s=>!s.crossing&&!s.busy&&(fail?s.rideOutcome?.ok===false&&s.rideOutcome.phase==='RECOVERY'&&s.quarter==='oldtown'&&s.mode==='walking':s.rideOutcome?.ok===true&&s.rideOutcome.phase==='COMPLETE'&&s.quarter==='avenue'&&s.mode==='road-taxi'),'taxi checkpoint '+(fail?'recovery':'clearance'),false,true);
  }finally{records=await page.evaluate(()=>{const p=globalThis.socialTaxiProbe;enterWalking=p.original;VoidGateTransit.ride=p.ride;delete globalThis.socialTaxiProbe;return p.records;});console.log('SOCIAL TAXI EXCHANGE TRACE',JSON.stringify(records));}
  result.socialTaxi.push({fail,origin,seated,records,end});console.log('SOCIAL TAXI TRANSACTION',JSON.stringify(result.socialTaxi.at(-1)));
  assert.deepEqual(records.map(x=>x.point),['before','loaded'],'one actual bay exchange');
  assert.equal(records[0].ride,'in-cab','actual actor remains seated at exchange');
  assert.equal(records[0].session,origin.session);
  assert.equal(records[1].carry?.area,origin.area,'no premature taxi arrival');
  assert.equal(records[1].leg,origin.leg,'no premature leg advance');
  assert.equal(end.carry?.key,origin.session,'same invitation after exchange');
  assert.equal(end.leg,origin.leg+(fail?0:1),'only clearance advances the journey');
  const area=await page.evaluate(()=>VoidNPCEscort.areaOfQuarter(walkingLocation.quarter));
  assert.equal(end.carry?.area,area);
  if(fail){
   assert.equal(end.credits,1000,'failed trip refunded exactly once');assert.equal(end.trip,null);
   await taxiUntil(s=>s.actor?.enabled&&s.actor.esc?.key===origin.session&&!s.actor.esc.ride&&s.area===area,'actual NPC recovers on the source pavement',false);
  }else{
   await taxiUntil(s=>s.actor?.esc?.key===origin.session&&s.actor.esc.ride==='in-cab'&&s.seatDistance<=1,'actual NPC seated after clearance',false);
   await taxiUntil(s=>s.phase==='arrived','taxi reaches actual destination',false,true);
   await page.evaluate(()=>VoidRoadTaxi.exit());
   await taxiUntil(s=>s.mode==='walking'&&s.actor?.enabled&&s.actor.esc?.key===origin.session&&!s.actor.esc.ride&&s.area===area,'actual NPC exits taxi with player',false);
   assert.equal(await page.evaluate(()=>state.story.flags.roadTaxiTrip||null),null,'successful trip closes fare record');
  }
  await page.screenshot({path:path.join(out,'social-taxi-'+(fail?'recovery':'clearance')+'.png')});
 }
 await page.evaluate(()=>{VoidAssets.instance=globalThis.__taxiInstance;delete globalThis.__taxiInstance;});

 await page.evaluate(()=>{VoidLiveContent.resetRun();VoidLiveContent.use(null,'shipped',0);VoidLiveContent.replan();});

 // Same-area physical return: a fresh, disposable browser-only NPC in Avenue.
 // Use the real mounted actor, invitation and STOP FOLLOWING choice; never set
 // its position, escort state or return driver directly. Advance only its
 // existing runtime tick to keep this test independent of software GPU FPS.
 const returnId='test-ordinary-return';
 const returnFixture=await page.evaluate(id=>{
  const A=VoidNPCAreas,area=VoidNPCEscort.areaOfQuarter(walkingLocation.quarter),home={x:19.5,z:2.5};
  if(area!=='avenue')throw Error('return fixture requires Avenue');
  const opts={adult:true,made:true};
  const candidates=[6,8,4].flatMap(d=>Array.from({length:16},(_,i)=>({x:home.x+d*Math.cos(i*Math.PI/8),z:home.z+d*Math.sin(i*Math.PI/8)})));
  const target=candidates.find(q=>{const c=A.check(q,area,undefined,opts);return c.ok&&c.area===area&&!A.leg(home,q,opts).length;});
  if(!target)throw Error('no checked same-area follow target');
  const content={format:'darknet-district-mission-content',version:1,
   characters:{[id]:{name:'Return test walker',model:'npc-casual-m',adult:true}},
   npcs:{[id]:{mode:'stay',...home,yaw:0,actions:['idle'],tier:1}},
   interactions:{[id]:{distance:3,cooldown:30,advanced:{follow:{role:'follow',invite:'Walk with me.',accept:'WALK TOGETHER',decline:'NOT NOW',maxWait:120,districtTravel:true}}}}};
  const ok=VoidLiveContent.use(content,'published',1);VoidLiveContent.replan();Object.assign(walker,{...home,yaw:0,pitch:0});
  return {ok,refused:VoidLiveContent.current.refused,home,target,area};
 },returnId);
 assert(returnFixture.ok,JSON.stringify(returnFixture.refused));
 await page.waitForFunction(id=>VoidMadeNPCs.live?.()?.people.some(p=>p.id===id&&p.enabled&&p.talk),returnId,{timeout:120000});
 const returnProbe=await page.evaluate(({id,home,target,area})=>{
  const A=VoidNPCAreas,made=VoidBabylon.district?.streetPair?.made,actor=made?.people.get(id),opts={adult:true,made:true};
  if(!actor)throw Error('fixture NPC is not mounted');
  const pos=()=>({x:actor.s.x,z:actor.s.z}),dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  const choose=label=>{
   const item=walkingLocation.interactions.find(i=>i.character===id&&i.action==='made-npc');
   if(!item)throw Error('fixture TALK missing');
   Object.assign(walker,{...pos(),yaw:0,pitch:0});
   VoidInteractions.handlers.get(item.action)({item});
   const choice=speech?.choices?.find(c=>c.label===label);
   if(!choice)throw Error('missing choice '+label);
   speech=null;VoidAudio.cancel();choice.run();
  };
  choose('WALK TOGETHER');
  Object.assign(walker,{...target,yaw:0,pitch:0});
  for(let i=0;i<480&&dist(pos(),home)<2.5;i++)made.tick(.05);
  const displaced=pos(),active=VoidLiveContent.plans()[id];
  if(dist(displaced,home)<2.5||!active?.social||!actor.esc)throw Error('fixture did not physically follow: '+JSON.stringify({displaced,active}));
  choose('STOP FOLLOWING');
  const before=pos();Object.assign(walker,{...target,yaw:0,pitch:0});
  let maxStep=0,total=0,sawReturn=false,blocked=0,renderError=0,arrived=false;
  for(let i=0;i<600;i++){
   const last=pos();made.tick(.05);const next=pos(),step=dist(last,next);
   maxStep=Math.max(maxStep,step);total+=step;
   if(step>1e-8&&A.leg(last,next,opts).length)blocked++;
   renderError=Math.max(renderError,dist(next,actor.node.position));
   sawReturn||=actor.s.mode==='return';
   if(sawReturn&&!actor.returnJourney&&dist(next,home)<=.03){arrived=true;break;}
  }
  return {displaced:dist(displaced,home),cancelJump:dist(displaced,before),maxStep,total,blocked,renderError,sawReturn,arrived,remaining:dist(pos(),home),social:!!VoidLiveContent.plans()[id]?.social,mode:actor.s.mode};
 },{id:returnId,...returnFixture});
 console.log('NPC SAME AREA PHYSICAL RETURN',JSON.stringify(returnProbe));result.npcPhysicalReturn=returnProbe;
 assert(returnProbe.displaced>=2.5,'actor followed away from routine');
 assert(returnProbe.cancelJump<.001,'cancelling did not reposition the actor');
 assert(returnProbe.sawReturn&&returnProbe.arrived,'actual mounted return completed');
 assert(returnProbe.maxStep<=.31,'bounded physical strides, no relocation');
 assert(returnProbe.total+.03>=returnProbe.displaced,'walked the return distance');
 assert.equal(returnProbe.blocked,0,'return strides passed the real pedestrian geometry');
 assert(returnProbe.renderError<.03,'Babylon node follows the actual NPC position');
 assert.equal(returnProbe.social,false,'cancelled invitation is not active');
 await page.screenshot({path:path.join(out,'npc-physical-return.png')});

// Reload the real Avenue scene mid-return. Use an offline fixture identity only
// for this test: every remote API and Firebase request is blocked above.
 await page.evaluate(()=>{globalThis.npcReturnFixtureUser=VoidAccount.user;VoidAccount.user={uid:'offline-return-fixture',isAnonymous:true,getIdToken:async()=> 'offline-fixture'};});
 try{
  await page.evaluate(({home})=>enterWalking('sacramento',{quarter:'avenue',silent:true,spawn:[home.x,1.7,home.z],yaw:0}),returnFixture);
  await settled();
  await page.waitForFunction(id=>VoidBabylon.district?.streetPair?.made?.people.get(id)?.node.isEnabled(),returnId,{timeout:120000});
  const suspended=await page.evaluate(({id,home,target,area})=>{
   const made=VoidBabylon.district.streetPair.made,actor=made.people.get(id),A=VoidNPCAreas,opts={adult:true,made:true};
   const pos=()=>({x:actor.s.x,z:actor.s.z}),dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
   const choose=label=>{
    const item=walkingLocation.interactions.find(i=>i.character===id&&i.action==='made-npc');
    if(!item)throw Error('return reload fixture TALK missing');
    Object.assign(walker,{...pos(),yaw:0,pitch:0});
    VoidInteractions.handlers.get(item.action)({item});
    const choice=speech?.choices?.find(c=>c.label===label);
    if(!choice)throw Error('return reload fixture missing '+label);
    speech=null;VoidAudio.cancel();choice.run();
   };
   choose('WALK TOGETHER');Object.assign(walker,{...target,yaw:0,pitch:0});
   for(let i=0;i<480&&dist(pos(),home)<2.5;i++)made.tick(.05);
   if(dist(pos(),home)<2.5||!actor.esc)throw Error('reload fixture did not follow');
   choose('STOP FOLLOWING');Object.assign(walker,{...target,yaw:0,pitch:0});
   for(let i=0;i<8;i++)made.tick(.05);
   const observed=pos(),legal=A.check(observed,area,undefined,opts);
   if(!actor.returnJourney||!legal.ok||legal.area!==area||dist(observed,home)<1.5)throw Error('no legal mid-return observation');
   globalThis.npcReturnFixtureOldNode=actor.node;
   return {observed,distance:dist(observed,home)};
  },{id:returnId,...returnFixture});
  await page.evaluate(({target})=>enterWalking('sacramento',{quarter:'avenue',silent:true,spawn:[target.x,1.7,target.z],yaw:0}),returnFixture);
  await page.waitForFunction(id=>VoidBabylon.district?.streetPair?.made?.people.get(id)?.node.isEnabled(),returnId,{timeout:120000});
  const remounted=await page.evaluate(({id,home,area,suspended})=>{
   const made=VoidBabylon.district.streetPair.made,actor=made.people.get(id),A=VoidNPCAreas,opts={adult:true,made:true};
   const pos=()=>({x:actor.s.x,z:actor.s.z}),dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
   const start=pos(),recreated=actor.node!==globalThis.npcReturnFixtureOldNode&&globalThis.npcReturnFixtureOldNode.isDisposed();
   const resumed=!!actor.returnJourney,remainingAtMount=dist(start,home),discontinuity=dist(start,suspended.observed);
   let maxStep=0,blocked=0,arrived=false;
   for(let i=0;i<600;i++){const last=pos();made.tick(.05);const next=pos(),step=dist(last,next);maxStep=Math.max(maxStep,step);if(step>1e-8&&A.leg(last,next,opts).length)blocked++;if(!actor.returnJourney&&dist(next,home)<=.03){arrived=true;break;}}
   return {recreated,resumed,remainingAtMount,discontinuity,maxStep,blocked,arrived,remaining:dist(pos(),home)};
  },{id:returnId,...returnFixture,suspended});
  console.log('NPC SCENE RELOAD PHYSICAL RETURN',JSON.stringify({suspended,remounted}));result.npcReturnReload={suspended,remounted};
  assert(remounted.recreated,'actual NPC model disposed and remounted');
  assert(remounted.resumed&&remounted.remainingAtMount>1,'return still active after scene reload, not snapped home');
  assert(remounted.discontinuity<1,'retained position allowing ordinary elapsed walking ticks');
  assert(remounted.arrived&&remounted.maxStep<=.31&&remounted.blocked===0,'resumed return physically completed without collision');
  await page.screenshot({path:path.join(out,'npc-return-reload.png')});
 }finally{await page.evaluate(()=>{VoidAccount.user=globalThis.npcReturnFixtureUser;delete globalThis.npcReturnFixtureUser;delete globalThis.npcReturnFixtureOldNode;});}
 await page.evaluate(()=>{VoidLiveContent.resetRun();VoidLiveContent.use(null,'shipped',0);VoidLiveContent.replan();});


 // Rendered passing-only transit regression: seed a disposable actor at a legal
 // route endpoint, then use the actual mounted driver and scene lifecycle.
 // This isolates the return/remount adapter; the preceding tests cover the
 // real invitation and STOP FOLLOWING path without injecting actor state.
 const doorwayId='test-doorway-return';
 await page.evaluate(()=>{globalThis.doorwayFixtureUser=VoidAccount.user;VoidAccount.user={uid:'offline-doorway-fixture',isAnonymous:true,getIdToken:async()=> 'offline-fixture'};});
 try{
  const route=await page.evaluate(()=>{
   // Match the proven public-pavement passing-only regression fixture.
   const A=VoidNPCAreas,area='oldtown',opts={made:true,adult:false};
   const legal=(p,passing=false)=>{const c=A.check(p,area,passing?A.CLEAR-.1:undefined,{...opts,passing});return c.ok&&c.area===area;};
   for(let i=517;i<=524;i++){
    const x=i/10,from={x,z:-63},home={x,z:-54};
    if(!legal(from)||!legal(home)||A.leg(from,home,opts).length)continue;
    const samples=Array.from({length:46},(_,j)=>({x,z:-63+j*.2}));
    if(samples.every(p=>legal(p,true))&&samples.some(p=>!legal(p)))return {from,home,area};
   }
   throw Error('no real Old Town passing-only transit fixture');
  });
  await page.evaluate(({from})=>enterWalking('sacramento',{quarter:'oldtown',silent:true,spawn:[from.x,1.7,from.z],yaw:0}),route);
  await settled();
  const accepted=await page.evaluate(({id,home})=>{
   const content={format:'darknet-district-mission-content',version:1,
    // The persisted character schema uses omission, not false, for the default flag.
    characters:{[id]:{name:'Doorway return test walker',model:'npc-casual-m'}},
    npcs:{[id]:{mode:'stay',...home,yaw:0,actions:['idle'],tier:1}}};
   const ok=VoidLiveContent.use(content,'published',1);VoidLiveContent.replan();
   return {ok,refused:VoidLiveContent.current.refused};
  },{id:doorwayId,...route});
  assert(accepted.ok,JSON.stringify(accepted.refused));
  await page.waitForFunction(id=>VoidBabylon.district?.streetPair?.made?.people.get(id)?.node.isEnabled(),doorwayId,{timeout:120000});
  const suspended=await page.evaluate(({id,from,home,area})=>{
   const A=VoidNPCAreas,made=VoidBabylon.district.streetPair.made,actor=made.people.get(id),opts={adult:!!actor.c.adult,made:true};
   const legal=(p,passing=false)=>{const c=A.check(p,area,passing?A.CLEAR-.1:undefined,{...opts,passing});return c.ok&&c.area===area;};
   const pos=()=>({x:actor.s.x,z:actor.s.z}),dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
   made.tick(.05);
   if(opts.adult||actor.plan?.area!==area||dist(actor.plan,home)>.03||!legal(from))throw Error('invalid mounted doorway routine or fixture eligibility');
   Object.assign(actor.s,from);actor.node.position.x=from.x;actor.node.position.z=from.z;
   actor.returnJourney={area,driver:VoidNPCReturn.createMountedReturn()};
   let maxStep=0,blocked=0;
   for(let i=0;i<600;i++){
    const last=pos();made.tick(.05);const next=pos(),step=dist(last,next);
    maxStep=Math.max(maxStep,step);if(step>1e-8&&A.leg(last,next,opts).length)blocked++;
    if(step>1e-8&&!legal(next)&&legal(next,true)&&actor.returnJourney){
     // Prevent background ticks on the OLD instance between sampling and disposal.
     // The new scene starts normally; its first stride is not stubbed.
     globalThis.doorwayFixtureOld={node:actor.node,driver:actor.returnJourney.driver,made,tick:made.tick};
     made.tick=()=>{};
     return {observed:next,distance:dist(next,home),maxStep,blocked,renderError:dist(next,actor.node.position)};
    }
   }
   throw Error('mounted actor never reached a passing-only position');
  },{id:doorwayId,...route});
  assert(suspended.distance>1&&suspended.maxStep<=.31&&suspended.blocked===0&&suspended.renderError<.03,'verified rendered transit before unload');
  await page.evaluate(({from})=>enterWalking('sacramento',{quarter:'oldtown',silent:true,spawn:[from.x,1.7,from.z],yaw:0}),route);
  await page.waitForFunction(id=>VoidBabylon.district?.streetPair?.made?.people.get(id)?.node.isEnabled(),doorwayId,{timeout:120000});
  const remounted=await page.evaluate(({id,home,area,suspended})=>{
   const A=VoidNPCAreas,made=VoidBabylon.district.streetPair.made,actor=made.people.get(id),opts={adult:!!actor.c.adult,made:true};
   const old=globalThis.doorwayFixtureOld,pos=()=>({x:actor.s.x,z:actor.s.z}),dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
   const recreated=actor.node!==old.node&&old.node.isDisposed(),sameDriver=actor.returnJourney?.driver===old.driver;
   const start=pos(),discontinuity=dist(start,suspended.observed),remainingAtMount=dist(start,home);
   let maxStep=0,blocked=0,renderError=0,arrived=false;
   for(let i=0;i<600;i++){
    const last=pos();made.tick(.05);const next=pos(),step=dist(last,next);
    maxStep=Math.max(maxStep,step);if(step>1e-8&&A.leg(last,next,opts).length)blocked++;
    renderError=Math.max(renderError,dist(next,actor.node.position));
    if(!actor.returnJourney&&dist(next,home)<=.03){arrived=true;break;}
   }
   return {recreated,sameDriver,discontinuity,remainingAtMount,maxStep,blocked,renderError,arrived,remaining:dist(pos(),home)};
  },{id:doorwayId,...route,suspended});
  console.log('NPC PASSING-ONLY SCENE RELOAD',JSON.stringify({suspended,remounted}));result.npcDoorwayReload={suspended,remounted};
  assert(remounted.recreated&&remounted.sameDriver,'actual model disposal and exact issued driver retained');
  assert(remounted.discontinuity<1&&remounted.remainingAtMount>1,'resume near observed transit, not the routine endpoint');
  assert(remounted.arrived&&remounted.maxStep<=.31&&remounted.blocked===0&&remounted.renderError<.03,'resumed model walks to routine without relocation or collision');
  await page.screenshot({path:path.join(out,'npc-doorway-reload.png')});
 }finally{
  await page.evaluate(()=>{
   const old=globalThis.doorwayFixtureOld;if(old)old.made.tick=old.tick;
   delete globalThis.doorwayFixtureOld;VoidAccount.user=globalThis.doorwayFixtureUser;delete globalThis.doorwayFixtureUser;
   VoidLiveContent.resetRun();VoidLiveContent.use(null,'shipped',0);VoidLiveContent.replan();
  });
 }
 await page.evaluate(({home})=>enterWalking('sacramento',{quarter:'avenue',silent:true,spawn:[home.x,1.7,home.z],yaw:0}),returnFixture);
 await settled();

 // Full campaign data lives in the original object; VR gets only a detached simulation state.
 const options=smoke?[['forest',{}]]:[['forest',{}],['tropical',{}],['suite',{companion:'seren'}],['suite',{companion:'kai'}],['suite',{companion:'nadia'}]];
 for(const [id,opts]of options){
  assert(await page.evaluate(({id,opts})=>VoidVR.launch(id,opts),{id,opts}),'enter '+id);await page.waitForTimeout(200);
  const snapshot=await page.evaluate(()=>JSON.stringify(VoidSimulationEffects.session.campaign));const saved=await page.evaluate(()=>localStorage.getItem(SAVE_KEY));
  const probe=await page.evaluate(()=>{const owner=VoidSimulationEffects.session.campaign;delete state.progression.flags.jump;groundAction('jump');const jump=state.progression.flags.jump===true;state.credits=0;state.progression.personal.ammo=0;state.progression.personal.reserve=0;state.progression.equipment.owned=[];state.progression.reputation.test=99;state.story.flags.vrTest=true;state.story.events.push('vr-test');state.universe.completedObjectives.push('vr-test');save();return {jump,owner:JSON.stringify(owner),effects:VoidSimulationEffects.session.effects};});
  assert.equal(probe.jump,false,'jump is routed to the inert progression sink');assert.equal(probe.owner,snapshot,'campaign remains untouched during VR');assert.equal(await page.evaluate(()=>localStorage.getItem(SAVE_KEY)),saved,'VR cannot persist campaign changes');
  await page.screenshot({path:path.join(out,'vr-'+id+(opts.companion?'-'+opts.companion:'')+'.png')});
  await page.evaluate(()=>VoidVR.exit());assert(!await page.evaluate(()=>VoidSimulationEffects.active));assert(!await page.evaluate(()=>state.story.flags.vrTest));assert(!await page.evaluate(()=>state.universe.completedObjectives.includes('vr-test')));
  const restored=await page.evaluate(()=>({credits:state.credits,ammo:state.progression.personal.ammo,equipment:state.progression.equipment.owned,events:state.story.events,flags:state.progression.flags,reputation:state.progression.reputation})),prior=JSON.parse(snapshot);
  assert.deepEqual(restored,{credits:prior.credits,ammo:prior.progression.personal.ammo,equipment:prior.progression.equipment.owned,events:prior.story.events,flags:prior.progression.flags,reputation:prior.progression.reputation});assert.deepEqual(await page.evaluate(()=>VoidVR.debug.audio),{nodes:0,timers:0},'VR audio is fully disconnected');result.vr.push({id,opts,isolation:true,resources:await counts()});console.log('VR PASS',id,opts);
 }
 // Interrupted VR resumes the real checkpoint, not the modified sandbox.
 await page.evaluate(()=>VoidVR.launch('forest',{}));const saved=await page.evaluate(()=>({credits:VoidSimulationEffects.session.campaign.credits,ammo:VoidSimulationEffects.session.campaign.progression.personal.ammo}));
 await page.evaluate(()=>{state.credits=1;state.progression.personal.ammo=0;save();});await page.reload();await page.waitForFunction(()=>VoidStartup.started);await page.locator('[data-action=menu-continue]').click();
 // Since the District-first start (2026-11-10) Continue wakes the player in their Sleeping Pod, and a player with no saved look meets the character creator first.
 // Walk that path as a player would: save the look, then get up.
 await page.waitForFunction(()=>!VoidGraphics.busy&&(mode==='walking'||mode==='pod-waking'||!!document.querySelector('#character-creator.on')),null,{timeout:90000});
 if(await page.locator('#character-creator.on').count()){await page.waitForFunction(()=>!document.querySelector('[data-cc=confirm]').disabled,null,{timeout:90000});await page.locator('[data-cc=confirm]').click({timeout:180000});await page.waitForFunction(()=>mode==='pod-waking'||mode==='walking',null,{timeout:180000});}
 if(await page.evaluate(()=>mode==='pod-waking')){await page.waitForSelector('#pod-wake:not([hidden])',{timeout:180000});   // the strip's EXIT POD button was removed (16 Nov 2026); E is the key for it
  for(let i=0;i<40&&await page.evaluate(()=>mode==='pod-waking');i++){await page.keyboard.press('KeyE');await page.waitForTimeout(3000);}}   // pressed again only while still in the pod (a key pressed before the pod is ready is lost; a button click used to wait)
 await page.waitForFunction(()=>mode==='walking'&&!VoidGraphics.busy,null,{timeout:240000});assert.deepEqual(await page.evaluate(()=>({credits:state.credits,ammo:state.progression.personal.ammo})),saved);assert(!await page.evaluate(()=>state.story.flags.vrReturn));result.interruption=true;
 // Isolated UI mode fixtures: hold the simulation while the existing weapon UI RAF updates.
 const visibility=await page.evaluate(()=>{const e=document.getElementById('weapon-select-hud');return {hidden:e.hidden,display:getComputedStyle(e).display};});assert.equal(visibility.hidden,false);assert.notEqual(visibility.display,'none');
 await page.evaluate(()=>{globalThis.testUIOwner={update,draw};update=()=>{};draw=()=>{};});
 for(const modeName of ['play','road-taxi','menu','dialogue']){await page.evaluate(m=>{mode=m;},modeName);await page.waitForFunction(()=>{const e=document.getElementById('weapon-select-hud');return e.hidden&&getComputedStyle(e).display==='none';},null,{timeout:30000}).catch(()=>{});const v=await page.locator('#weapon-select-hud').evaluate(e=>({hidden:e.hidden,display:getComputedStyle(e).display}));assert(v.hidden&&v.display==='none',modeName);}
 await page.evaluate(()=>{update=testUIOwner.update;draw=testUIOwner.draw;resumeWalking();});assert.deepEqual(result.errors,[]);console.log(JSON.stringify(result,null,2));
 }finally{fs.writeFileSync(path.join(out,'results.json'),JSON.stringify(result,null,2));await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
