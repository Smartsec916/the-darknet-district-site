/* Browser identity/API bridge for the NPC multiplayer gate. Loads the real account.js,
   network.js and district-identity.js. Only the auth module is replaced in this
   disposable browser by the same Firebase SDK version connected to local emulators.
   First verify the small UI shell/raw hub socket, then (with --rendered) run
   two real game pages with the same emulator-backed browser identities. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
// Poll from the test runner rather than scheduling the readiness checks on
// Chromium's heavily loaded render thread. Do not bypass the real input gate.
function podExitEvidence(){
  const evidence={mode,focus:document.hasFocus(),hidden:document.hidden,
    input:VoidInputState.current.name,camera:VoidInputState.current.camera,
    podFree:podFree(),podHidden:podWake.hidden,vendingHidden:podVend.box.hidden,
    podPending:state.story.flags.podWakePending===true,walker:!!walker};
  return {...evidence,ready:evidence.focus&&evidence.camera&&evidence.podFree&&evidence.podPending};
}
async function waitForPodExitReady(page,timeout=60000,now=Date.now,pause=ms=>new Promise(resolve=>setTimeout(resolve,ms))){
  const deadline=now()+timeout;
  for(;;){
    const evidence=await page.evaluate(podExitEvidence);
    if(evidence.ready)return evidence;
    if(now()>=deadline)throw new Error('Pod input readiness deadline: '+JSON.stringify(evidence));
    await pause(250);
  }
}

function peerEvidence({model,diagnostic=false},root=window){
  // The wire/account model is the legacy identity. Both fixtures are creator
  // characters: remote-players.js migrates the appearance before assembly.
  // Require the actual replacement GLB and a visible mesh cloned from it.
  const expected=({
    'district-smuggler':{look:'street-casual-m',source:'npc-casual-m'},
    'district-resident':{look:'street-casual-f',source:'npc-casual-f'}
  })[model];
  const remote=root.VoidRemotePlayers,peer=remote?.peers[0],scene=root.VoidBabylon?.scene;
  const appearance=root.VoidCharacterAppearance;
  const shown=appearance?.validate(peer?.appearance)?appearance.migrate(peer.appearance):null;
  const actualSource=shown&&appearance.CATALOG.looks[shown.look]?.model;
  const node=peer&&scene?.transformNodes.find(n=>n.name==='remote-player:'+peer.id&&!n.isDisposed());
  const meshes=node?.getChildMeshes()||[];
  const body=meshes.filter(m=>m.name!=='remote-tag'&&m.name!=='remote-fallback'&&m.isEnabled()&&m.isVisible&&m.getTotalVertices()>0);
  // Asset-pipeline.instance prefixes cloned mesh names with the exact asset id.
  // Checking geometry provenance rejects an unrelated visible mesh or a cached
  // correct source with the wrong model mounted.
  const modelBody=expected?body.filter(m=>m.name.startsWith('crowd:'+expected.source+'-')):[];
  const fallback=meshes.some(m=>m.name==='remote-fallback');
  let lo=Infinity,hi=-Infinity;
  for(const m of modelBody){
    m.computeWorldMatrix(true);
    const box=m.getBoundingInfo().boundingBox;
    lo=Math.min(lo,box.minimumWorld.y);hi=Math.max(hi,box.maximumWorld.y);
  }
  const height=modelBody.length?hi-lo:0;
  const evidence={connected:!!remote?.connected,peerCount:remote?.peers.length||0,
    drawn:!!peer?.drawn,expectedModel:model,actualModel:peer?.model||null,
    assembled:!!shown,expectedLook:expected?.look||null,actualLook:shown?.look||null,
    expectedSource:expected?.source||null,actualSource:actualSource||null,
    sourceReady:!!expected&&!!root.VoidAssets?.container('crowd:'+expected.source),
    nodeFound:!!node,meshCount:meshes.length,bodyCount:body.length,modelBodyCount:modelBody.length,
    visibleVertices:modelBody.reduce((n,m)=>n+m.getTotalVertices(),0),fallback,
    height:Number.isFinite(height)?Math.round(height*100)/100:null};
  const ready=!!expected&&evidence.connected&&evidence.peerCount===1&&evidence.drawn&&
    evidence.actualModel===model&&evidence.assembled&&evidence.actualLook===expected.look&&
    evidence.actualSource===expected.source&&evidence.sourceReady&&evidence.nodeFound&&
    evidence.modelBodyCount>0&&!evidence.fallback&&Number.isFinite(height)&&height>0;
  return diagnostic?{...evidence,ready}:ready;
}

function verifyPeerEvidence(appearance,assert){
  const fixture=(model='district-smuggler')=>{
    const source=model==='district-smuggler'?'npc-casual-m':'npc-casual-f';
    const peer={id:'fixture',model,appearance:appearance.defaults(model),drawn:true};
    const mesh={name:'crowd:'+source+'-body',isEnabled:()=>true,isVisible:true,getTotalVertices:()=>100,
      computeWorldMatrix(){},getBoundingInfo:()=>({boundingBox:{minimumWorld:{y:0},maximumWorld:{y:1.7}}})};
    const meshes=[mesh],node={name:'remote-player:fixture',isDisposed:()=>false,getChildMeshes:()=>meshes};
    const cache=new Set(['crowd:'+source]);
    const root={VoidCharacterAppearance:appearance,VoidRemotePlayers:{connected:true,peers:[peer]},
      VoidBabylon:{scene:{transformNodes:[node]}},VoidAssets:{container:id=>cache.has(id)?{}:null}};
    return {model,root,peer,mesh,meshes,cache,node};
  };
  const cases=[
    ['male retired identity, correct replacement',()=>fixture(),true],
    ['female retired identity, correct replacement',()=>fixture('district-resident'),true],
    ['already migrated appearance',()=>{const f=fixture();f.peer.appearance=appearance.defaults('street-casual-m');return f;},true],
    ['wrong geometry despite correct cached model',()=>{const f=fixture();f.mesh.name='crowd:npc-casual-f-body';return f;},false],
    ['wrong appearance despite correct mesh',()=>{const f=fixture();f.peer.appearance=appearance.defaults('street-casual-f');return f;},false],
    ['legacy cache only',()=>{const f=fixture();f.cache.clear();f.cache.add('crowd:district-smuggler');return f;},false],
    ['fallback mesh present',()=>{const f=fixture();f.meshes.push({...f.mesh,name:'remote-fallback'});return f;},false],
    ['hidden body',()=>{const f=fixture();f.mesh.isVisible=false;return f;},false],
    ['wrong account model',()=>{const f=fixture();f.peer.model='district-resident';return f;},false],
    ['disconnected',()=>{const f=fixture();f.root.VoidRemotePlayers.connected=false;return f;},false],
    ['no node',()=>{const f=fixture();f.root.VoidBabylon.scene.transformNodes=[];return f;},false],
    ['invalid or missing appearance',()=>{const f=fixture();f.peer.appearance=null;return f;},false]
  ];
  for(const [name,make,expected] of cases){const f=make();assert.equal(peerEvidence({model:f.model},f.root),expected,name);}
  return cases.length;
}
// The visible observer has its own active-play clock even while the other
// browser receives keyboard input. Keep all campaign fields exact except for
// the documented clock counters, which must still advance at a bounded rate.
function assertObserverCampaign(after,before,message,clock){
  const {activeMs:oldMs,gameMin:oldMinute,capturedAt:oldTime,...oldCampaign}=before;
  const {activeMs:newMs,gameMin:newMinute,capturedAt:newTime,...newCampaign}=after;
  assert.deepEqual(newCampaign,oldCampaign,message);
  assert(Number.isSafeInteger(oldMinute)&&oldMinute>=0&&Number.isSafeInteger(newMinute)&&newMinute>=oldMinute,message+': invalid or reversed observer clock');
  assert(Number.isFinite(oldTime)&&Number.isFinite(newTime)&&newTime>=oldTime,message+': invalid observer sampling times');
  // The first tick after a sample may include up to MAX_STEP seconds from
  // before the sample; the fractional clock also rounds to whole minutes.
  assert(Number.isSafeInteger(oldMs)&&oldMs>=0&&Number.isSafeInteger(newMs)&&newMs>=oldMs,message+': invalid or reversed active-play time');
  assert(newMs-oldMs<=Math.ceil(newTime-oldTime+clock.MAX_STEP*1000),message+': active-play time exceeds local elapsed time');
  const maxAdvance=Math.ceil(((newTime-oldTime)/1000+clock.MAX_STEP)*clock.RATE/60);
  assert(newMinute-oldMinute<=maxAdvance,message+': observer clock exceeds local elapsed time');
}
function verifyObserverCampaign(clock){
  const before={activeMs:5000,gameMin:17,capturedAt:1000,location:'earth',credits:100,quest:'inheritance',story:JSON.stringify({flags:{keymapSeen:true},events:[]}),model:'district-resident',uid:'observer'};
  const after={...before,activeMs:65000,gameMin:29,capturedAt:61000};
  assertObserverCampaign(before,before,'unchanged observer',clock);
  assertObserverCampaign(after,before,'normal clock progress',clock);
  const rejected=[
    {activeMs:4999},{activeMs:71000},{activeMs:NaN},{gameMin:16},{gameMin:32},{gameMin:29.5},{gameMin:NaN},{capturedAt:999},
    {credits:101},{story:JSON.stringify({flags:{keymapSeen:false},events:[]})},
    {quest:'changed'},{location:'changed'},{model:'district-smuggler'},{uid:'other'}
  ];
  for(const patch of rejected)assert.throws(()=>assertObserverCampaign({...after,...patch},before,'observer isolation',clock));
  return 2+rejected.length;
}
const evidenceCases=verifyPeerEvidence(require('../void-runner/character-appearance.js'),assert);
console.log('PEER_EVIDENCE_CASES_OK '+evidenceCases);
const campaignClock=require('../void-runner/game-clock.js');
console.log('OBSERVER_CAMPAIGN_CASES_OK '+verifyObserverCampaign(campaignClock));
if(process.argv.includes('--peer-evidence-only'))process.exit(0);
const http=require('node:http'),crypto=require('node:crypto'),{spawn}=require('node:child_process'),readline=require('node:readline');
const {create}=require('../tools/district-hub/emulator-providers.cjs');
const {start}=require('../tools/district-hub/hub-server.cjs');
const providers=create(); // refuses nonlocal endpoints and real Google credentials
const authOrigin='http://'+process.env.FIREBASE_AUTH_EMULATOR_HOST;
const origin='http://127.0.0.1:5188',root=path.resolve(__dirname,'..');
const modules=process.env.VOID_EMULATOR_NODE_MODULES;
assert(modules&&path.isAbsolute(modules),'set VOID_EMULATOR_NODE_MODULES to the isolated SDK installation');
const {chromium}=require('playwright'),esbuild=require(path.join(modules,'esbuild'));
const password='correct-horse-9';
const rendered=process.argv.includes('--rendered'),staticOrigin='http://127.0.0.1:5187';
const staticRoots=new Set(['/void-runner.html','/site-return.js','/void-runner-backdrop.js','/favicon.ico','/favicon-48x48.png','/favicon-96x96.png','/favicon-192x192.png','/apple-touch-icon.png']);
const staticAllowed=p=>staticRoots.has(p)||['/void-runner/','/assets/','/static/','/vendor/'].some(prefix=>p.startsWith(prefix));
const sdkSource=[
  "import {initializeApp} from 'firebase/app';",
  "import {getAuth,connectAuthEmulator,GoogleAuthProvider} from 'firebase/auth';",
  "const app=initializeApp({apiKey:'fake',authDomain:'localhost',projectId:'demo-darknet-local'});",
  "export const auth=getAuth(app),provider=new GoogleAuthProvider();",
  "connectAuthEmulator(auth,"+JSON.stringify(origin)+",{disableWarnings:true});",
  "export {createUserWithEmailAndPassword,signInWithEmailAndPassword,onAuthStateChanged,signOut,getRedirectResult,isSignInWithEmailLink,signInWithEmailLink,sendSignInLinkToEmail,signInWithPopup,signInWithRedirect,signInAnonymously,EmailAuthProvider,linkWithCredential,linkWithPopup} from 'firebase/auth';"
].join('\n');
const shell='<!doctype html><meta charset="utf-8"><div id="fixture"></div>'+
 '<script>const screen=document.getElementById("fixture"),mode="fixture",view="";'+
 'window.VoidDevTools={identity(){}};window.VoidLoading={stage(){}};'+
 'function setOwnedGear(){} function announce(){}</script>'+
 '<script src="/void-runner/network.js"></script><script src="/void-runner/account.js"></script>';
const paths=new Set(['/void-runner/network.js','/void-runner/account.js','/district-identity.js']);
const realApiPaths=new Set(['/api/void-runner/account','/api/void-runner/character']);
const residency=process.argv.includes('--residency');
if(residency){
  assert(rendered,'--residency requires --rendered');
  realApiPaths.add('/api/void-runner/residency');
  realApiPaths.add('/api/void-runner/shop/state');
}
// Firebase's emulator SDK uses these provider-prefixed REST paths. The browser
// shell is served by an actual loopback HTTP listener; proxy these requests to the
// real loopback emulator rather than relying on cross-origin browser transport.
const authPaths=new Set([
  '/identitytoolkit.googleapis.com/v1/accounts:signUp',
  '/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword',
  '/identitytoolkit.googleapis.com/v1/accounts:lookup',
  '/securetoken.googleapis.com/v1/token'
]);

async function verifyAuthenticatedNpcReturn(A,B,a,b,snap,campaignClock,assertObserverCampaign){
  // Only test fixture placement is synthetic: the actual published-content
  // validator, mounted Babylon NPC, ordinary dialogue choices, walking driver,
  // Firebase identities and hub connections are all the game's real code.
  const id='test-ordinary-return',home={x:19.5,z:2.5};
  for(const s of [A,B]){
    await s.page.evaluate(({home})=>enterWalking('sacramento',{quarter:'avenue',silent:true,spawn:[home.x,1.7,home.z],yaw:0}),{home});
    const setup=await s.page.evaluate(({id,home})=>{
      const A=VoidNPCAreas,area=VoidNPCEscort.areaOfQuarter(walkingLocation.quarter),opts={adult:true,made:true};
      if(area!=='avenue')throw Error('NPC multiplayer fixture requires Avenue');
      const candidates=[6,8,4].flatMap(d=>Array.from({length:16},(_,i)=>({x:home.x+d*Math.cos(i*Math.PI/8),z:home.z+d*Math.sin(i*Math.PI/8)})));
      const target=candidates.find(q=>{const c=A.check(q,area,undefined,opts);return c.ok&&c.area===area&&!A.leg(home,q,opts).length;});
      if(!target)throw Error('no checked same-area follow target');
      const content={format:'darknet-district-mission-content',version:1,
        characters:{[id]:{name:'Return test walker',model:'npc-casual-m',adult:true}},
        npcs:{[id]:{mode:'stay',...home,yaw:0,actions:['idle'],tier:1}},
        interactions:{[id]:{distance:3,cooldown:30,advanced:{follow:{role:'follow',invite:'Walk with me.',accept:'WALK TOGETHER',decline:'NOT NOW',maxWait:120,districtTravel:true}}}}};
      const ok=VoidLiveContent.use(content,'published',1);VoidLiveContent.replan();
      return {ok,refused:VoidLiveContent.current.refused,target,area};
    },{id,home});
    assert(setup.ok,JSON.stringify(setup.refused));
    s.npcFixture=setup;
    await s.page.waitForFunction(id=>VoidMadeNPCs.live?.()?.people.some(p=>p.id===id&&p.enabled&&p.talk),id,{timeout:120000,polling:250});
  }
  const waitStreetPeer=s=>s.page.waitForFunction(()=>VoidRemotePlayers.connected&&VoidRemotePlayers.diagnostics.room==='neochinatown-street'&&VoidRemotePlayers.peers.length===1,null,{timeout:120000,polling:250});
  await Promise.all([waitStreetPeer(A),waitStreetPeer(B)]);
  const observe=()=>A.page.evaluate(id=>{
    const actor=VoidBabylon.district?.streetPair?.made?.people.get(id);
    if(!actor||!actor.node.isEnabled())throw Error('observer NPC is not mounted');
    return {x:actor.s.x,z:actor.s.z,returning:!!actor.returnJourney,social:!!VoidLiveContent.plans()[id]?.social};
  },id);
  const before=await snap(A),observerStart=await observe();
  assert(!observerStart.returning&&!observerStart.social,'observer has its own untouched NPC routine');
  assert.equal(await A.page.evaluate(()=>VoidAccount.user.uid),a.uid);
  assert.equal(await B.page.evaluate(()=>VoidAccount.user.uid),b.uid);
  const exerciseReturn=suspend=>B.page.evaluate(({id,home,target,area,suspend})=>{
    const A=VoidNPCAreas,made=VoidBabylon.district?.streetPair?.made,actor=made?.people.get(id),opts={adult:true,made:true};
    if(!actor||!actor.node.isEnabled())throw Error('acting NPC is not mounted');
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
    choose('WALK TOGETHER');Object.assign(walker,{...target,yaw:0,pitch:0});
    for(let i=0;i<480&&dist(pos(),home)<2.5;i++)made.tick(.05);
    const displaced=pos(),active=VoidLiveContent.plans()[id];
    if(dist(displaced,home)<2.5||!active?.social||!actor.esc)throw Error('NPC did not physically follow');
    choose('STOP FOLLOWING');
    const cancelled=pos();Object.assign(walker,{...target,yaw:0,pitch:0});
    if(suspend){
      for(let i=0;i<8;i++)made.tick(.05);
      const observed=pos(),legal=A.check(observed,area,undefined,opts);
      if(!actor.returnJourney||!legal.ok||legal.area!==area||dist(observed,home)<1.5)throw Error('no legal authenticated mid-return observation');
      globalThis.npcReturnFixtureOldNode=actor.node;
      return {observed,distance:dist(observed,home)};
    }
    let maxStep=0,total=0,sawReturn=false,blocked=0,renderError=0,arrived=false;
    for(let i=0;i<600;i++){
      const last=pos();made.tick(.05);const next=pos(),step=dist(last,next);
      maxStep=Math.max(maxStep,step);total+=step;
      if(step>1e-8&&A.leg(last,next,opts).length)blocked++;
      renderError=Math.max(renderError,dist(next,actor.node.position));
      sawReturn||=actor.s.mode==='return';
      if(sawReturn&&!actor.returnJourney&&dist(next,home)<=.03){arrived=true;break;}
    }
    return {displaced:dist(displaced,home),cancelJump:dist(displaced,cancelled),maxStep,total,blocked,renderError,sawReturn,arrived,remaining:dist(pos(),home),social:!!VoidLiveContent.plans()[id]?.social};
  },{id,home,...B.npcFixture,suspend});
  const probe=await exerciseReturn(false);
  assert(probe.displaced>=2.5&&probe.cancelJump<.001,'follow and cancel without relocation');
  assert(probe.sawReturn&&probe.arrived&&probe.remaining<=.03,'mounted return must complete');
  assert(probe.maxStep<=.31&&probe.total+.03>=probe.displaced,'physical return distance and bounded stride');
  assert.equal(probe.blocked,0,'checked pedestrian geometry');
  assert(probe.renderError<.03&&!probe.social,'rendered actor and cleared invitation');
  const assertObserver=async label=>{
    const observed=await observe();
    assert(Math.hypot(observed.x-observerStart.x,observed.z-observerStart.z)<.15,label+': observer NPC must not be moved');
    assert(!observed.returning&&!observed.social,label+': observer must not inherit social state');
    assertObserverCampaign(await snap(A),before,label,campaignClock);
  };
  await assertObserver('NPC follow/cancel/return isolation');
  // Exercise the real public transport lifecycle, without signing out or
  // substituting an identity, and require the same account to return to the room.
  await B.page.evaluate(()=>VoidRemotePlayers.disconnect());
  await A.page.waitForFunction(()=>VoidRemotePlayers.connected&&VoidRemotePlayers.peers.length===0,null,{timeout:60000,polling:250});
  await assertObserver('NPC observer after disconnect');
  await B.page.evaluate(()=>VoidRemotePlayers.reconnect());
  await Promise.all([waitStreetPeer(A),waitStreetPeer(B)]);
  assert.equal(await B.page.evaluate(()=>VoidAccount.user.uid),b.uid);
  await assertObserver('NPC observer after reconnect');
  assert(await B.page.evaluate(id=>{
    const actor=VoidBabylon.district?.streetPair?.made?.people.get(id);
    return !!actor&&actor.node.isEnabled()&&!actor.returnJourney&&!VoidLiveContent.plans()[id]?.social&&Math.hypot(actor.s.x-19.5,actor.s.z-2.5)<=.15;
  },id),'reconnection must not restart the completed NPC return');
  console.log('AUTHENTICATED_NPC_RETURN_OK '+JSON.stringify(probe));
  // Repeat with an actual scene remount while the actor is returning, using
  // the same signed-in identity. Do not reset the runtime or replace the user.
  await B.page.evaluate(({home})=>enterWalking('sacramento',{quarter:'avenue',silent:true,spawn:[home.x,1.7,home.z],yaw:0}),{home});
  await B.page.waitForFunction(id=>VoidMadeNPCs.live?.()?.people.some(p=>p.id===id&&p.enabled&&p.talk),id,{timeout:120000,polling:250});
  await Promise.all([waitStreetPeer(A),waitStreetPeer(B)]);
  const suspended=await exerciseReturn(true);
  try{
    await assertObserver('NPC observer before acting scene reload');
    await B.page.evaluate(({target})=>enterWalking('sacramento',{quarter:'avenue',silent:true,spawn:[target.x,1.7,target.z],yaw:0}),B.npcFixture);
    await B.page.waitForFunction(id=>VoidBabylon.district?.streetPair?.made?.people.get(id)?.node.isEnabled(),id,{timeout:120000,polling:250});
    const remounted=await B.page.evaluate(({id,home,area,suspended})=>{
      const made=VoidBabylon.district.streetPair.made,actor=made.people.get(id),A=VoidNPCAreas,opts={adult:true,made:true};
      const pos=()=>({x:actor.s.x,z:actor.s.z}),dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
      const start=pos(),old=globalThis.npcReturnFixtureOldNode;
      const recreated=!!old&&actor.node!==old&&old.isDisposed(),resumed=!!actor.returnJourney;
      const remainingAtMount=dist(start,home),discontinuity=dist(start,suspended.observed);
      let maxStep=0,blocked=0,renderError=0,arrived=false;
      for(let i=0;i<600;i++){
        const last=pos();made.tick(.05);const next=pos(),step=dist(last,next);
        maxStep=Math.max(maxStep,step);
        if(step>1e-8&&A.leg(last,next,opts).length)blocked++;
        renderError=Math.max(renderError,dist(next,actor.node.position));
        if(!actor.returnJourney&&dist(next,home)<=.03){arrived=true;break;}
      }
      return {recreated,resumed,remainingAtMount,discontinuity,maxStep,blocked,renderError,arrived,remaining:dist(pos(),home),social:!!VoidLiveContent.plans()[id]?.social};
    },{id,home,...B.npcFixture,suspended});
    assert(remounted.recreated,'authenticated scene reload disposes and remounts the actual NPC');
    assert(remounted.resumed&&remounted.remainingAtMount>1,'authenticated return remains active after remount');
    assert(remounted.discontinuity<1,'retained position allowing ordinary elapsed ticks');
    assert(remounted.arrived&&remounted.remaining<=.03&&remounted.maxStep<=.31,'resumed return physically completes');
    assert.equal(remounted.blocked,0,'remounted actor obeys real pedestrian geometry');
    assert(remounted.renderError<.03&&!remounted.social,'remounted model and cleared invitation');
    await Promise.all([waitStreetPeer(A),waitStreetPeer(B)]);
    assert.equal(await A.page.evaluate(()=>VoidAccount.user.uid),a.uid);
    assert.equal(await B.page.evaluate(()=>VoidAccount.user.uid),b.uid);
    await assertObserver('NPC observer after acting scene reload');
    assert.deepEqual([...A.errors,...B.errors],[]);
    console.log('AUTHENTICATED_NPC_RETURN_RELOAD_OK '+JSON.stringify({suspended,remounted}));
  }finally{
    await B.page.evaluate(()=>{delete globalThis.npcReturnFixtureOldNode;});
  }
  return before;
}


async function verifyAuthenticatedNpcDoorway(A,B,a,b,snap,campaignClock,assertObserverCampaign){
  // Same real Old Town passing-only geometry as stabilization-browser.cjs.
  // Seed only a disposable actor's starting position and return driver; keep
  // both actual Firebase users, production actor lifecycle and live local hub.
  const doorwayId='test-doorway-return';
  const route=await B.page.evaluate(()=>{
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
  const enter=s=>s.page.evaluate(({from})=>enterWalking('sacramento',{quarter:'oldtown',silent:true,spawn:[from.x,1.7,from.z],yaw:0}),route);
  const waitStreetPeer=s=>s.page.waitForFunction(()=>VoidRemotePlayers.connected&&VoidRemotePlayers.diagnostics.room==='neochinatown-street'&&VoidRemotePlayers.peers.length===1,null,{timeout:120000,polling:250});
  for(const s of [A,B]){
    await enter(s);
    const accepted=await s.page.evaluate(({id,home})=>{
     const content={format:'darknet-district-mission-content',version:1,
      // The persisted character schema uses omission, not false, for the default flag.
      characters:{[id]:{name:'Doorway return test walker',model:'npc-casual-m'}},
      npcs:{[id]:{mode:'stay',...home,yaw:0,actions:['idle'],tier:1}}};
     const ok=VoidLiveContent.use(content,'published',1);VoidLiveContent.replan();
     return {ok,refused:VoidLiveContent.current.refused};
    },{id:doorwayId,...route});
    assert(accepted.ok,JSON.stringify(accepted.refused));
    await s.page.waitForFunction(id=>VoidBabylon.district?.streetPair?.made?.people.get(id)?.node.isEnabled(),doorwayId,{timeout:120000});
  }
  await Promise.all([waitStreetPeer(A),waitStreetPeer(B)]);
  const observe=()=>A.page.evaluate(id=>{
    const actor=VoidBabylon.district?.streetPair?.made?.people.get(id);
    if(!actor||!actor.node.isEnabled())throw Error('observer doorway NPC is not mounted');
    return {x:actor.s.x,z:actor.s.z,returning:!!actor.returnJourney,social:!!VoidLiveContent.plans()[id]?.social};
  },doorwayId);
  const before=await snap(A),observerStart=await observe();
  assert(Math.hypot(observerStart.x-route.home.x,observerStart.z-route.home.z)<=.15&&!observerStart.returning&&!observerStart.social,'observer starts at its own doorway fixture routine');
  const assertObserver=async label=>{
    const actor=await observe();
    assert(Math.hypot(actor.x-observerStart.x,actor.z-observerStart.z)<=.15&&!actor.returning&&!actor.social,label+': observer routine unchanged');
    assertObserverCampaign(await snap(A),before,label,campaignClock);
    assert.equal(await A.page.evaluate(()=>VoidAccount.user.uid),a.uid);
    assert.equal(await B.page.evaluate(()=>VoidAccount.user.uid),b.uid);
  };
  try{
    const suspended=await B.page.evaluate(({id,from,home,area})=>{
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
    await assertObserver('doorway observer before acting remount');
    await enter(B);
    await B.page.waitForFunction(id=>VoidBabylon.district?.streetPair?.made?.people.get(id)?.node.isEnabled(),doorwayId,{timeout:120000});
    const remounted=await B.page.evaluate(({id,home,area,suspended})=>{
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
    console.log('AUTHENTICATED_NPC_DOORWAY_RELOAD_OK '+JSON.stringify({suspended,remounted}));
    assert(remounted.recreated&&remounted.sameDriver,'actual model disposal and exact issued driver retained');
    assert(remounted.discontinuity<1&&remounted.remainingAtMount>1,'resume near observed transit, not the routine endpoint');
    assert(remounted.arrived&&remounted.maxStep<=.31&&remounted.blocked===0&&remounted.renderError<.03,'resumed model walks to routine without relocation or collision');
    await Promise.all([waitStreetPeer(A),waitStreetPeer(B)]);
    await assertObserver('doorway observer after acting remount');
    await B.page.evaluate(()=>VoidRemotePlayers.disconnect());
    await A.page.waitForFunction(()=>VoidRemotePlayers.connected&&VoidRemotePlayers.peers.length===0,null,{timeout:60000,polling:250});
    await assertObserver('doorway observer after disconnect');
    await B.page.evaluate(()=>VoidRemotePlayers.reconnect());
    await Promise.all([waitStreetPeer(A),waitStreetPeer(B)]);
    await assertObserver('doorway observer after reconnect');
    assert(await B.page.evaluate(({id,home})=>{
      const actor=VoidBabylon.district?.streetPair?.made?.people.get(id);
      return !!actor&&actor.node.isEnabled()&&!actor.returnJourney&&!VoidLiveContent.plans()[id]?.social&&Math.hypot(actor.s.x-home.x,actor.s.z-home.z)<=.15;
    },{id:doorwayId,home:route.home}),'reconnect does not restart completed doorway return');
    assert.deepEqual([...A.errors,...B.errors],[]);
    console.log('AUTHENTICATED_NPC_DOORWAY_ISOLATION_OK');
  }finally{
    await B.page.evaluate(()=>{
      const old=globalThis.doorwayFixtureOld;if(old)old.made.tick=old.tick;
      delete globalThis.doorwayFixtureOld;
    });
  }
  return before;
}

// Opt-in test after the normal creator and pod introduction. Use the real
// client, account and menu, with a campaign already docked in the Quays.
async function checkResidency(page,uid){
  const policy=require('../void-runner/residency-policy.json');
  const cities={
    high:['Stale','High Quay','apt-high-quay-','high-quay-city','low-quay','stale'],
    low:['Stale','Low Quay','apt-low-quay-','planet-low-quay','low-quay','stale'],
    neo:['Tessaly','NeoChinatown','apt-avenue-','neochinatown','earth','sol']
  };
  const city=process.argv.find(arg=>arg.startsWith('--residency-city='))?.split('=')[1]||'high';
  assert(Object.hasOwn(cities,city),'choose high, low or neo');
  const [system,label,building,street,planet,chart]=cities[city];
  await page.evaluate(async()=>{
    state.location='low-quay';
    VoidUniverse.visit(state);
    Object.assign(state.story.flags,{districtBadge:true,flightCheckpoint:true});
    await enterWalking('high-quay-city',{silent:true});
    Object.assign(walker,{x:34,z:-107.25,yaw:0,pitch:.12});
  });
  await page.waitForFunction(()=>mode==='walking'&&walkingLocation?.id==='high-quay-city');
  // Sample continuous movement near the desk without editing the invitation flag.
  const steps=Math.max(policy.arrivalSeconds+2,Math.ceil(policy.walkMetres/2)+3);
  for(let i=0;i<steps;i++){
    await page.waitForTimeout(1000);
    await page.evaluate(i=>walker.x=34+(i%2)*2,i);
  }
  await page.waitForFunction(()=>!!state.story.flags.v1m_residency_start,null,{timeout:30000});
  await page.waitForTimeout(14500);
  await page.evaluate(()=>{walker.x=34;save();});
  await page.waitForTimeout(1200);
  await page.keyboard.press('KeyE');
  const desk=page.locator('dialog.residency-desk[open]');
  await desk.getByText('Verify local journey',{exact:true}).click({timeout:20000});
  await desk.locator('select').first().selectOption({label:system});
  await desk.locator('select').nth(1).selectOption({label});
  await desk.locator('.home-map button').first().click();
  const chosen=await desk.locator('select').last().inputValue();
  await desk.getByText('Review address',{exact:true}).click();
  await desk.getByText('Confirm residency',{exact:true}).click();
  await desk.getByText('Keycard issued · Apartment '+chosen,{exact:true}).waitFor({timeout:20000});
  const home=await page.evaluate(async()=>(await VoidConsumableGame.request('residency',{})).home);
  assert.ok(home.startsWith('residence/'+building));
  await desk.getByText('Leave',{exact:true}).click();
  async function resume(){
    await page.reload();
    await page.waitForFunction(uid=>window.VoidAccount?.user?.uid===uid&&VoidAccount.profileReady&&window.VoidStartup?.started,uid);
    await page.click('[data-action=menu-continue]');
  }
  await resume();
  if(city==='neo'){
    // The prepared visit still has the starter mission. Keep that player
    // at the current dock. Only a later idle login can move the ship.
    await page.waitForFunction(()=>mode==='walking'&&walkingLocation?.id==='planet-low-quay',null,{timeout:90000});
    const protectedState=await page.evaluate(()=>[state.location,state.universe.currentSystem,
      Object.values(state.universe.missions).some(m=>m.acquired&&!m.completed)]);
    assert.deepEqual(protectedState,['low-quay','stale',true]);
    console.log('RESIDENCY_ACTIVE_JOB_PROTECTED');
    // Prepare a separate free-travel checkpoint in this disposable local save.
    await page.evaluate(()=>{
      for(const m of Object.values(state.universe.missions))if(m.acquired)m.completed=true;
      state.universe.autoTrack=false;
      state.universe.trackedMission=null;
      save();
    });
    await page.waitForTimeout(1200);
    await resume();
  }
  await page.waitForFunction(key=>mode==='walking'&&walkingLocation?.inst===key,home,{timeout:90000});
  assert.equal(await page.evaluate(()=>state.universe.station?.location),planet);
  await page.evaluate(()=>VoidApartments.backToHall());
  await page.evaluate(()=>VoidApartments.backToStreet());
  await page.waitForFunction(id=>mode==='walking'&&walkingLocation?.id===id,street,{timeout:90000});
  assert.deepEqual(await page.evaluate(()=>[state.location,state.universe.currentSystem]),[planet,chart]);
  console.log('RESIDENCY_RELOAD_OK',label);
}

async function main(){
  const bundle=await esbuild.build({stdin:{contents:sdkSource,resolveDir:root,sourcefile:'emulator-auth.js'},nodePaths:[modules],bundle:true,platform:'browser',format:'esm',write:false});
  const sdk=bundle.outputFiles[0].text;
  // Reuse the exact local Flask/API/Firestore bootstrap already covered by the Python suite.
  const proc=spawn('python',['-u','-c','from tests.test_character_emulator import CharacterEmulatorTests as C; import threading; C.setUpClass(); print(C.base,flush=True); threading.Event().wait()'],{cwd:root,stdio:['ignore','pipe','inherit']});
  let browser,secondBrowser,hub,fixture,staticHost;
  const lines=readline.createInterface({input:proc.stdout});
  try{
    const apiBase=await new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(new Error('local API startup timeout')),30000);
      lines.on('line',line=>{if(/^http:\/\/127\.0\.0\.1:\d+\/api\/void-runner$/.test(line)){clearTimeout(timer);resolve(line);}});
      proc.once('error',e=>{clearTimeout(timer);reject(e);});
      proc.once('exit',code=>{clearTimeout(timer);reject(new Error('local API exited '+code));});
    });
    if(rendered){
      // Use the same static test host as the repository's real-asset smoke suite.
      staticHost=spawn(process.execPath,['tests/serve-modern.cjs'],{cwd:root,stdio:['ignore','ignore','inherit']});
      let ready=false,hostError=null;staticHost.once('error',error=>{hostError=error;});
      for(let i=0;i<100&&!ready;i++){
        if(hostError||staticHost.exitCode!==null)throw hostError||new Error('static test host exited');
        try{ready=(await fetch(staticOrigin+'/void-runner.html',{signal:AbortSignal.timeout(1000)})).ok;}catch{}
        if(!ready)await new Promise(resolve=>setTimeout(resolve,100));
      }
      assert(ready,'local gameplay asset host must start');
    }
    const hubEvents=[];
    hub=await start({origins:[origin],identify:t=>providers.identify(t),log:(event,...args)=>{
      // Record only transport event names and close codes, never auth tokens or account identifiers.
      if(event==='leave')hubEvents.push('leave:'+args[1]);
      else if(event==='identified')hubEvents.push('identified:'+args[0]);
      else hubEvents.push(event);
    }});
    const hubUrl='ws://127.0.0.1:'+hub.port;
    // A real document origin and TCP listener are required for the Chromium
    // WebSocket upgrade; route.fulfill alone never opened the fixture origin.
    // CSP and the finite HTTP path allowlist keep all browser traffic local.
    fixture=http.createServer(async(req,res)=>{
      const send=(status,contentType,body)=>{
        res.writeHead(status,{'content-type':contentType,'cache-control':'no-store',
          'content-security-policy':"default-src 'none'; script-src 'self' 'unsafe-inline'; connect-src 'self' "+hubUrl+"; style-src 'self' 'unsafe-inline'; img-src 'self' data:"});
        res.end(body);
      };
      try{
        if(req.headers.host!==new URL(origin).host)return send(403,'text/plain','host refused');
        const u=new URL(req.url,origin);
        if(u.origin!==origin)return send(403,'text/plain','origin refused');
        if(req.method==='GET'){
          if(u.pathname==='/')return send(200,'text/html',shell);
          if(u.pathname==='/firebase-auth.js')return send(200,'text/javascript',sdk);
          if(paths.has(u.pathname))return send(200,'text/javascript',fs.readFileSync(path.join(root,u.pathname.slice(1)),'utf8'));
          if(rendered&&staticAllowed(u.pathname)){
            // Real same-origin HTTP for game code and assets; no auth module or
            // API request ever falls through to the static host. Stream GLBs.
            const upstream=http.get(staticOrigin+u.pathname+u.search,response=>{
              res.writeHead(response.statusCode,{'content-type':response.headers['content-type']||'application/octet-stream','cache-control':'no-store'});
              response.pipe(res);
            });
            upstream.on('error',()=>{if(!res.headersSent)send(502,'text/plain','static host unavailable');else res.destroy();});
            res.on('close',()=>upstream.destroy());
            return;
          }
        }
        const isAuth=authPaths.has(u.pathname)&&req.method==='POST';
        const isApi=realApiPaths.has(u.pathname)&&['GET','POST'].includes(req.method);
        if(!isAuth&&!isApi)return send(u.pathname.startsWith('/api/')?503:404,'application/json','{}');
        const headers={'content-type':req.headers['content-type']||'application/json'};
        if(isApi){
          if(!req.headers.authorization?.startsWith('Bearer '))return send(401,'application/json','{}');
          headers.authorization=req.headers.authorization;
        }
        const chunks=[];let length=0;
        for await(const chunk of req){length+=chunk.length;if(length>65536)return send(413,'application/json','{}');chunks.push(chunk);}
        const target=isAuth?authOrigin+u.pathname+u.search:apiBase+u.pathname.slice('/api/void-runner'.length)+u.search;
        const result=await fetch(target,{method:req.method,headers,redirect:'error',body:length?Buffer.concat(chunks):undefined});
        return send(result.status,'application/json',await result.text());
      }catch(e){
        // Never log request bodies, SDK tokens or account identifiers.
        return send(502,'application/json','{}');
      }
    });
    await new Promise((resolve,reject)=>{fixture.once('error',reject);fixture.listen(5188,'127.0.0.1',resolve);});
    assert.equal((await fetch(origin+'/')).status,200,'fixture HTTP listener reachable');
    assert.equal((await fetch('http://127.0.0.1:'+hub.port+'/health')).status,200,'hub HTTP listener reachable');
    // Real gameplay sessions must not share Chromium's network/GPU process or
    // be frozen merely because the other player is focused in CI. This changes
    // only the test launcher, not the game's input or multiplayer implementation.
    const args=['--no-sandbox','--no-proxy-server',...(rendered?['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']:[])];
    browser=await chromium.launch({args});
    if(rendered)secondBrowser=await chromium.launch({args});
    async function session(owner=browser){
      const ctx=await owner.newContext({serviceWorkers:'block',viewport:{width:1280,height:800},reducedMotion:'reduce'}),page=await ctx.newPage(),errors=[],apiCalls=[],authCalls=[],socketEvents=[],assetFailures=[];
      page.on('pageerror',e=>errors.push(e.message));
      // Only local static paths/statuses, never headers, tokens or API payloads.
      page.on('response',response=>{const u=new URL(response.url());if(u.origin===origin&&staticAllowed(u.pathname)&&response.status()>=400&&assetFailures.length<30)assetFailures.push({path:u.pathname,status:response.status()});});
      // Observe genuine HTTP responses instead of fulfilling the document
      // through Playwright. Block non-loopback HTTP(S) as defense in depth.
      await ctx.route('https://**/*',route=>route.abort());
      await ctx.route(/^http:\/\/(?!127\.0\.0\.1(?::\d+)?\/)/,route=>route.abort());
      page.on('response',response=>{
        const u=new URL(response.url());
        if(u.origin!==origin)return;
        if(authPaths.has(u.pathname))authCalls.push({path:u.pathname,status:response.status()});
        if(realApiPaths.has(u.pathname))apiCalls.push({path:u.pathname,method:response.request().method(),status:response.status()});
      });
      const cdp=await ctx.newCDPSession(page);
      await cdp.send('Network.enable');
      cdp.on('Network.webSocketHandshakeResponseReceived',e=>socketEvents.push('handshake HTTP '+e.response.status));
      cdp.on('Network.webSocketFrameError',()=>socketEvents.push('frame error'));
      page.on('websocket',ws=>{
        if(ws.url()!==hubUrl&&ws.url()!==hubUrl+'/'){socketEvents.push('unexpected socket');return;}
        socketEvents.push('socket created');
        ws.on('socketerror',()=>socketEvents.push('socket error'));
        ws.on('close',()=>socketEvents.push('socket closed'));
      });
      await page.goto(origin+'/');
      assert.equal(await page.evaluate(()=>location.origin),origin,'actual loopback document origin');
      await page.waitForFunction(()=>window.VoidAccount?.authStatus==='ready'&&!VoidAccount.user,{},{timeout:30000});
      return {ctx,page,errors,apiCalls,authCalls,socketEvents,assetFailures};
    }
    const A=await session(),B=await session(secondBrowser||browser);
    async function register(s,base){
      const email='browser-'+crypto.randomUUID()+'@example.test';
      const uid=await s.page.evaluate(async({email,password})=>{
        const fb=await import('/firebase-auth.js');
        return (await fb.createUserWithEmailAndPassword(fb.auth,email,password)).user.uid;
      },{email,password});
      await s.page.waitForFunction(uid=>VoidAccount.user?.uid===uid&&VoidAccount.profileReady,uid,{timeout:30000});
      assert(s.authCalls.some(x=>x.path.endsWith('/accounts:signUp')&&x.status===200),'real emulator signup must succeed');
      assert.equal(await s.page.evaluate(()=>VoidAccount.character),null);
      const created=await s.page.evaluate(base=>VoidAccount.completeMultiplayerCharacter({base}),base);
      assert.equal(created.created,true);
      assert.equal(created.character.model,base==='female'?'district-resident':'district-smuggler');
      assert(s.apiCalls.some(x=>x.path==='/api/void-runner/character'&&x.method==='POST'&&x.status===201),'real API creation must succeed');
      return {uid,email,model:created.character.model};
    }
    const a=await register(A,'female'),b=await register(B,'male');
    assert.notEqual(a.uid,b.uid);
    assert.equal(await providers.characterModel(a.uid),a.model,'hub provider reads A actual stored model');
    assert.equal(await providers.characterModel(b.uid),b.model,'hub provider reads B actual stored model');
    async function connect(s,uid){
      await s.page.evaluate(async url=>{
        const token=await VoidAccount.user.getIdToken();
        const socket=new WebSocket(url);
        window.fixtureHub={socket,messages:[],closed:null,failed:false,opened:false};
        socket.addEventListener('message',event=>fixtureHub.messages.push(JSON.parse(event.data)));
        socket.addEventListener('close',event=>fixtureHub.closed=event.code);
        socket.addEventListener('error',()=>{fixtureHub.failed=true;});
        socket.addEventListener('open',()=>{fixtureHub.opened=true;socket.send(JSON.stringify({t:'hello',token,room:'district-interior'}));});
      },hubUrl);
      try{
        await s.page.waitForFunction(()=>fixtureHub.failed||fixtureHub.closed!==null||fixtureHub.messages.some(m=>['welcome','error','refused'].includes(m.t)),null,{timeout:15000});
        assert(await s.page.evaluate(()=>fixtureHub.messages.some(m=>m.t==='welcome')),'real hub must welcome the authenticated browser');
      }catch(e){
        const status=await s.page.evaluate(()=>({opened:fixtureHub.opened,failed:fixtureHub.failed,closed:fixtureHub.closed,types:fixtureHub.messages.map(m=>m.t)}));
        throw new Error('Browser hub handshake failed: '+JSON.stringify({status,socketEvents:s.socketEvents,hubEvents}),{cause:e});
      }
      await s.page.evaluate(()=>fixtureHub.socket.send(JSON.stringify({t:'state',x:10,z:10,yaw:0})));
      // The welcome is sent before first placement; wait for the authoritative
      // server placement before joining the next client and checking its peer list.
      const deadline=Date.now()+5000;
      while(!hub.hub.peers.get(uid)?.placed&&Date.now()<deadline)await new Promise(resolve=>setTimeout(resolve,25));
      assert(hub.hub.peers.get(uid)?.placed,'real hub must place the browser peer');
    }
    await connect(A,a.uid);
    await connect(B,b.uid);
    await A.page.waitForFunction(model=>fixtureHub.messages.some(m=>m.t==='join'&&m.peer.model===model),b.model,{timeout:15000});
    const welcome=await B.page.evaluate(()=>fixtureHub.messages.find(m=>m.t==='welcome'));
    assert(welcome.peers.some(p=>p.model===a.model),'hub sees the character created by the real API');
    assert.equal(hub.hub.peers.size,2);
    // A real SDK logout clears the actual account module; the raw fixture socket
    // is closed explicitly. This does not claim the gameplay reconnect path works.
    await A.page.evaluate(async()=>{fixtureHub.socket.close();const fb=await import('/firebase-auth.js');await fb.signOut(fb.auth);});
    await A.page.waitForFunction(()=>!VoidAccount.user&&!VoidAccount.profileReady&&VoidAccount.character===null,null,{timeout:15000});
    await B.page.waitForFunction(()=>fixtureHub.messages.some(m=>m.t==='leave'),null,{timeout:15000});
    await A.page.evaluate(async({email,password})=>{const fb=await import('/firebase-auth.js');await fb.signInWithEmailAndPassword(fb.auth,email,password);},{email:a.email,password});
    await A.page.waitForFunction(({uid,model})=>VoidAccount.user?.uid===uid&&VoidAccount.profileReady&&VoidAccount.character?.model===model,a,{timeout:30000});
    assert(A.authCalls.some(x=>x.path.endsWith('/accounts:signInWithPassword')&&x.status===200),'real emulator relogin must succeed');
    await A.page.reload();
    await A.page.waitForFunction(({uid,model})=>VoidAccount.user?.uid===uid&&VoidAccount.profileReady&&VoidAccount.character?.model===model,a,{timeout:30000});
    assert.equal(await B.page.evaluate(()=>VoidAccount.character.model),b.model);
    assert.equal(await B.page.evaluate(()=>VoidAccount.user.uid),b.uid);
    assert.equal(await A.page.evaluate(()=>localStorage.getItem('tdd-dev-mp-token')),null);
    assert.equal(await B.page.evaluate(()=>localStorage.getItem('tdd-dev-mp-token')),null);
    assert.deepEqual([...A.errors,...B.errors],[]);
    assert(![...A.socketEvents,...B.socketEvents].includes('unexpected socket'),'only the local test hub may be contacted');
    console.log('BROWSER_ACCOUNT_GATE_OK');
    if(rendered){
      // Close the fixture socket before entering the game; the actual remote
      // player module must open its own authenticated connection, not inherit it.
      await B.page.evaluate(()=>fixtureHub.socket.close());
      const end=Date.now()+10000;
      while(hub.hub.peers.size&&Date.now()<end)await new Promise(resolve=>setTimeout(resolve,25));
      assert.equal(hub.hub.peers.size,0,'raw fixture peers must leave before actual game startup');
      // Keep raw-socket evidence separate from the real game phase.
      hubEvents.length=0; A.socketEvents.length=0; B.socketEvents.length=0;
      const url=origin+'/void-runner.html?multiplayer=1&hub='+encodeURIComponent(hubUrl);
      const connectionDiagnostic=async s=>({
        ...(await s.page.evaluate(()=>({remote:window.VoidRemotePlayers?.diagnostics,
          trace:window.VoidRemotePlayers?.trace,mode:typeof mode==='undefined'?null:mode,
          pending:window.VoidAssets?.pending,focused:document.hasFocus(),
          hidden:document.hidden,loopbackHub: /^ws:\/\/127\.0\.0\.1:\d+$/.test(window.VoidRemotePlayers?.hubUrl?.()||'')}))),
        socketEvents:s.socketEvents.slice(-30),pageErrorCount:s.errors.length
      });
      const hubDiagnostic=()=>({events:hubEvents.slice(-40),sockets:hub.wss.clients.size,
        peers:hub.hub.peers.size,placed:[...hub.hub.peers.values()].filter(p=>p.placed).length});
      async function enter(s,who){
        const page=s.page;page.setDefaultTimeout(240000);
        // The game deliberately ignores input in a background tab. A and B
        // were created before navigation, so explicitly focus the active player.
        await page.bringToFront();
        await page.evaluate(()=>localStorage.setItem('void-runner-graphics-v1',JSON.stringify({quality:'low'})));
        const accountsBefore=s.apiCalls.length;
        await page.goto(url);
        await page.waitForFunction(()=>window.VoidStartup?.started,null,{timeout:120000});
        await page.waitForFunction(({uid,model})=>window.VoidAccount?.user?.uid===uid&&VoidAccount.profileReady&&VoidAccount.character?.model===model,who,{timeout:60000});
        assert(s.apiCalls.slice(accountsBefore).some(x=>x.path==='/api/void-runner/account'&&x.status===200),'game page must restore the real account through HTTP');
        assert.equal(await page.evaluate(()=>localStorage.getItem('tdd-dev-mp-token')),null,'no substitute hub token');
        await page.click('[data-action=menu-new]');
        const confirm=page.locator('[data-action=menu-new-confirm]');if(await confirm.count())await confirm.click();
        await page.waitForFunction(()=>mode==='pod-waking'&&walker,null,{timeout:120000});
        await page.evaluate(()=>{state.story.flags.appearanceOffered=true;}); // same fixture setup as multiplayer-browser.cjs; character is already stored by the real API
        await page.waitForSelector('#pod-wake:not([hidden])');
        await page.bringToFront();
        try{
          const ready=await waitForPodExitReady(page);
          console.log('RENDERED_POD_INPUT_READY '+JSON.stringify(ready));
          await page.keyboard.press('KeyE');
          await page.waitForFunction(()=>mode==='walking'&&walker,null,{timeout:30000,polling:200});
          // The district continuously schedules optional NPC packs, including
          // licensed assets absent from the CI checkout. Global queue idleness
          // is not a gameplay readiness contract. Require the actual peer
          // models and their rendered instances below, rather than waiting for
          // unrelated background requests to stop.
          assert.equal(await page.evaluate(()=>state.story.flags.podWakePending===true),false,'pod exit must complete');
          assert.equal(await page.evaluate(()=>podWake.hidden),true,'pod overlay must close');
        }catch(e){
          const diagnostic=await page.evaluate(()=>{const exit=walker&&walkingLocation?VoidDistrictArea.podExit(VoidNeoChinatown,state.story.flags.activePod||1):null;return {mode,focus:document.hasFocus(),hidden:document.hidden,input:VoidInputState.current.name,camera:VoidInputState.current.camera,podFree:podFree(),podHidden:podWake.hidden,vendingHidden:podVend.box.hidden,podPending:state.story.flags.podWakePending===true,walker:!!walker,exitBlocked:exit?VoidExplorer.blocked(exit.spawn[0],exit.spawn[2],walkingLocation):null,assetPending:VoidAssets.pending,assetFailedCount:VoidAssets.failed.size};});
          throw new Error('Rendered pod exit gate failed: '+JSON.stringify({diagnostic,assetFailures:s.assetFailures,pageErrorCount:s.errors.length}),{cause:e});
        }
      }
      async function enterAndConnect(s,who,label){
        await enter(s,who);
        // Distinguish socket/placement failure from mesh or animation failure.
        // Neither real token validation nor the peer rendering assertions are bypassed.
        try{
          await s.page.waitForFunction(()=>window.VoidRemotePlayers?.connected,null,{timeout:120000,polling:200});
          const deadline=Date.now()+15000;
          while(!hub.hub.peers.get(who.uid)?.placed&&Date.now()<deadline)await new Promise(resolve=>setTimeout(resolve,50));
          assert(hub.hub.peers.get(who.uid)?.placed,'actual game connection must be placed by hub');
        }catch(e){
          throw new Error('Rendered game connection '+label+' failed: '+JSON.stringify({client:await connectionDiagnostic(s),hub:hubDiagnostic()}),{cause:e});
        }
      }
      await enterAndConnect(A,a,'A');
      if(residency)return await checkResidency(A.page,a.uid);
      await enterAndConnect(B,b,'B');
      const waitForPeer=(s,model)=>s.page.waitForFunction(peerEvidence,{model},{timeout:120000,polling:500});
      try{await Promise.all([waitForPeer(A,b.model),waitForPeer(B,a.model)]);}catch(e){
        const diagnostics=[];
        for(const [s,model] of [[A,b.model],[B,a.model]]){
          diagnostics.push({...await connectionDiagnostic(s),peer:await s.page.evaluate(peerEvidence,{model,diagnostic:true})});
        }
        throw new Error('Rendered authenticated peer gate failed: '+JSON.stringify({diagnostics,hub:hubDiagnostic(),assetFailures:[A.assetFailures,B.assetFailures]}),{cause:e});
      }
      for(const [s,model] of [[A,b.model],[B,a.model]]){
        const evidence=await s.page.evaluate(peerEvidence,{model,diagnostic:true});
        assert(evidence.ready,'real visible peer geometry must remain present: '+JSON.stringify(evidence));
        console.log('RENDERED_PEER_EVIDENCE '+JSON.stringify(evidence));
      }
      assert.equal(hub.hub.peers.size,2);
      for(const who of [a,b])assert(hub.hub.peers.get(who.uid)?.placed,'authoritative hub must place the actual account');
      const snap=s=>s.page.evaluate(()=>{
        const story=JSON.parse(JSON.stringify(state.story)),gameMin=story.flags.gameMin??0;
        const activeMs=story.flags.gc_activeMs??0;
        delete story.flags.gc_activeMs;
        delete story.flags.gameMin;
        return {location:state.location,credits:state.credits,quest:state.quest,
          story:JSON.stringify(story),model:VoidAccount.character.model,uid:VoidAccount.user.uid,
          activeMs,gameMin,capturedAt:performance.now()};
      });
      const before=await snap(A),start=await B.page.evaluate(()=>({x:walker.x,z:walker.z}));
      await B.page.bringToFront();
      try{
        // First pod exit intentionally opens the KeyMap onboarding dialog.
        // The normal close button's layout stability check can starve in
        // software-rendered Chromium. Use the player's rebindable keyboard
        // shortcut instead; never set flags or call the UI's show() directly.
        const keymap=await B.page.evaluate(()=>({
          open:!!window.VoidKeyMapUI?.open,
          visible:!!document.querySelector('#keymap:not([hidden])'),
          binding:window.VoidInput?.bindings?.keymap||'KeyK'
        }));
        if(keymap.open||keymap.visible){
          assert(keymap.open&&keymap.visible,'KeyMap UI and DOM must agree before keyboard dismissal');
          await B.page.keyboard.press(keymap.binding);
          await B.page.waitForFunction(()=>!document.querySelector('#keymap:not([hidden])')&&!window.VoidKeyMapUI?.open,null,{timeout:30000,polling:200});
          console.log('RENDERED_KEYMAP_DISMISSED '+keymap.binding);
        }
        await B.page.waitForFunction(()=>document.hasFocus()&&VoidInputState.current.movement,null,{timeout:15000,polling:200});
      }catch(e){
        const input=await B.page.evaluate(()=>({mode,focus:document.hasFocus(),input:VoidInputState.current.name,
          visiblePanels:[...document.querySelectorAll('dialog[open],#screen,#character-creator,[role="dialog"],#personal-device')].filter(el=>!el.closest('[hidden],.hidden,[aria-hidden="true"]')&&el.getClientRects().length&&getComputedStyle(el).visibility!=='hidden').map(el=>el.id||el.tagName).slice(0,20)}));
        throw new Error('Rendered movement input not ready: '+JSON.stringify(input),{cause:e});
      }
      await B.page.keyboard.down('KeyW');
      try{
        await A.page.waitForFunction(()=>VoidRemotePlayers.peers[0]?.seen.includes('walk'),null,{timeout:90000});
        await B.page.waitForFunction(p=>Math.hypot(walker.x-p.x,walker.z-p.z)>.8,start,{timeout:60000});
      }finally{await B.page.keyboard.up('KeyW');}
      await A.page.waitForFunction(()=>VoidRemotePlayers.peers[0]?.clip==='idle',null,{timeout:60000});
      const target=await B.page.evaluate(()=>({x:walker.x,z:walker.z}));
      await A.page.waitForFunction(p=>{const peer=VoidRemotePlayers.peers[0];return peer&&Math.hypot(peer.x-p.x,peer.z-p.z)<.35;},target,{timeout:60000});
      console.log('RENDERED_MOVEMENT_OK');
      assertObserverCampaign(await snap(A),before,'other account walking must not change the observer campaign',campaignClock);
      assert.deepEqual([...A.errors,...B.errors],[]);
      await verifyAuthenticatedNpcReturn(A,B,a,b,snap,campaignClock,assertObserverCampaign);
      const streetBefore=await verifyAuthenticatedNpcDoorway(A,B,a,b,snap,campaignClock,assertObserverCampaign);
      // Removing one game page must remove only its peer, not the other account.
      await B.ctx.close();
      await A.page.waitForFunction(()=>VoidRemotePlayers.connected&&VoidRemotePlayers.peers.length===0,null,{timeout:60000});
      assert.equal(await A.page.evaluate(()=>VoidAccount.user.uid),a.uid);
      assertObserverCampaign(await snap(A),streetBefore,'disconnect must not change the observer campaign',campaignClock);
      console.log('RENDERED_ACCOUNT_GATE_OK');
    }
  }finally{
    try{try{if(secondBrowser)await secondBrowser.close();}finally{if(browser)await browser.close();}}finally{
      try{if(hub)await hub.close();}finally{try{if(fixture?.listening)await new Promise(resolve=>fixture.close(resolve));}finally{lines.close();proc.kill();if(staticHost)staticHost.kill();}}
    }
  }
}
main().catch(e=>{console.error(e);process.exitCode=1;});
