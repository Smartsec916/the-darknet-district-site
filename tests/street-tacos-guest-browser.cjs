// Run with node tests/street-tacos-guest-browser.cjs [cherry|sugar|decline|opening].
// Uses a disposable browser profile, published assets and a private playtest with this checkout's scripts.
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('playwright');
const pick=process.argv[2]||'cherry';
assert(['cherry','sugar','decline','opening'].includes(pick));
(async()=>{
 const browser=await chromium.launch({channel:'msedge',args:['--no-proxy-server','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
 try{
  const page=await browser.newPage({serviceWorkers:'block',viewport:{width:640,height:420}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(/^(QA |\[encounter voice\])/.test(m.text()))console.log(m.text());});
  for(const name of ['chance-encounter-game','cherry-byte','voice-clips','live-content','asset-url','crowd','low-quay-court','npc-look','personal-device','face-patches','ship-audio','room-acoustics']){
   await page.route(new RegExp('/void-runner/'+name+'\\.js(?:\\?|$)'),async route=>{
    let body=require('node:fs').readFileSync(path.join(__dirname,'../void-runner',name+'.js'),'utf8');
    if(name==='crowd'){
     const published=await (await route.fetch()).text(),registry=published.match(/Object\.entries\((\{[^\n]*\})\)\)registerPublishedModel/);
     assert(registry,'published cast registry');body=body.replace('/* published NPC models */{}',()=>registry[1]);
    }
    return route.fulfill({body,contentType:'text/javascript'});
   });
  }
  let fault=false;
  await page.route(/\/cherry-[\w-]+\.mp3(?:\?|$)/,route=>{
   if(fault)return route.continue();fault=true;return route.fulfill({status:404,body:''});
  });
  await page.goto('https://thedarknetdistrict.com/void-runner.html',{waitUntil:'domcontentloaded',timeout:120000});await page.waitForFunction(()=>window.VoidStartup?.started,null,{timeout:120000});await page.mouse.click(4,4);
  console.log('Loaded game');
  await page.evaluate(async pick=>{
   const graph=async id=>(await fetch('void-runner/chance-encounter-'+id+'.json')).json();
   const guest=await graph('cherry-byte'),parent=pick==='opening'?(await VoidNetwork.request('chance-encounters')).encounters.find(g=>g.id==='street-tacos'):await graph('street-tacos');
   const entrance=VoidApartments.door(parent.nodes.find(n=>n.visit).visit.door).front;
   const old=announce;window.qa={entrance,rooms:[],prompts:[],lines:[],faults:[],heard:[],seat:null,finished:false};
   announce=t=>{qa.lines.push(t);console.log('QA '+t);return old(t);};
   const face=VoidLipSync.start;VoidLipSync.start=o=>{qa.heard.push(o.speaker);return face(o);};
   VoidDevTest.session=async o=>{state=o.build();VoidExplorationData.locations['planet-low-quay']??=VoidLowQuay.layout();await o.enter();console.log('QA entered Low Quay');
    const banner=document.createElement('div');banner.id='dev-test-banner';document.body.append(banner);return {};};
   const has=VoidVoiceClips.has,speak=VoidAudio.speak;
   VoidVoiceClips.has=(id,...args)=>id==='qa-freight'||has(id,...args);
   VoidAudio.speak=(id,...args)=>{if(id==='qa-freight'){qa.callPlayed=VoidEncounterGame.tacoDialogue?'during':'after';return true;}return speak(id,...args);};
   Math.random=()=>.28;
   let trace=0,settle=0;
   const driver=setInterval(()=>{
    const scene=window.VoidBabylon?.scene;if(!scene||typeof walker==='undefined'||!walker)return;
    const actor=id=>scene.getTransformNodeByName('encounter-cast-'+id),s=actor('sugar'),sp=actor('spice'),c=actor('cherry-byte');
    if(Date.now()>trace){trace=Date.now()+15000;console.log('QA state '+JSON.stringify([mode,walkingLocation?.part||walkingLocation?.id,VoidEncounterGame.journal()?.objective,document.querySelector('#chance-interaction:not([hidden]) p')?.textContent]));}
    if(pick==='opening'){
     qa.firstVisible??={};
     for(const [id,f] of [['sugar',s],['spice',sp]])if(f?.isEnabled()&&!qa.firstVisible[id])qa.firstVisible[id]=f.position.asArray();
     if(qa.lines.some(t=>/^Sugar ·|^Spice ·/.test(t))&&s?.isEnabled()&&sp?.isEnabled()&&qa.heard.length){qa.finished=true;clearInterval(driver);}
     return;
    }
    if(!s||!sp)return;
    if(!walkingLocation.part&&qa.lines.some(t=>t.startsWith('Cherry Byte ·'))&&!qa.inviteDistance)qa.inviteDistance=Math.hypot(s.position.x-entrance[0],s.position.z-entrance[1]);
    if(!walkingLocation.part){
     if(!qa.hostsMet){
      const d=f=>Math.hypot(f.position.x-walker.x,f.position.z-walker.z);
      if(Math.max(d(s),d(sp))>2.6)return;
      qa.hostsMet=true;
     }
     walker.x=s.position.x+.28;walker.z=s.position.z+.3;
    }
    else if(walkingLocation.part==='hall'){
     qa.rooms[0]='hall';walker.x=s.position.x+.28;walker.z=s.position.z+.3;
     const slot=walkingLocation.open?.[0]?.slot,door=walkingLocation.interactions.find(i=>i.action==='apt-hall-door'&&i.slot===slot);
     if(door&&!qa.entered&&qa.lines.filter(t=>/^Enter apartment/.test(t)).length>=2){
      qa.entered=true;walker.x=door.position[0];walker.z=door.position[2];VoidInteractions.handlers.get('apt-hall-door')({item:door});
     }
    }else if(walkingLocation.part==='flat'){
     qa.rooms[1]='flat';if(c&&!qa.seat)qa.seat=c.position.asArray();
     if(!scene.getTransformNodeByName('encounter-crowd:npc-hacker')){walker.x=s.position.x+.4;walker.z=s.position.z+.4;}
    }
    const panel=document.querySelector('#chance-interaction:not([hidden])');if(!panel)return;
    const buttons=[...panel.querySelectorAll('button')],labels=buttons.map(b=>b.textContent.replace(/^\d+ · /,''));
    if(labels.includes('Sugar')&&labels.includes('Spice'))qa.favorite=labels;
    const wanted=labels.find(t=>t===(pick==='decline'?'Maybe another time':'Invite Cherry')||t.startsWith('Enter ')||
      t===(pick==='cherry'?'Cherry Byte':'Sugar')||t==='Top');
    if(wanted?.startsWith('Enter ')&&!walkingLocation.part&&pick==='cherry'){
     const v=VoidCherryByte.live.node.position;qa.heldAtDoor??={at:Date.now(),x:v.x,z:v.z};
     if(Date.now()-qa.heldAtDoor.at<2000)return;qa.doorDrift=Math.hypot(v.x-qa.heldAtDoor.x,v.z-qa.heldAtDoor.z);
    }
    if(wanted){qa.prompts.push(wanted);buttons[labels.indexOf(wanted)].click();return;}
    if(labels.includes('Switch position')){
     if(!settle){
      settle=Date.now();VoidLiveContent.deliver({messages:[{id:'qa-freight',from:'qa-freight',fromName:'QA',text:'Cargo call test',channel:'comms'}]});return;
     }
     if(Date.now()-settle<1800)return;
     if(pick==='sugar'&&c){
      const bones=c.getDescendants(),head=bones.find(n=>/mixamorig:Head$/i.test(n.name)),front=bones.find(n=>/headfront$/i.test(n.name));
      if(head&&front){const eye=scene.activeCamera.globalPosition,h=head.computeWorldMatrix(true).getTranslation(),f=front.computeWorldMatrix(true).getTranslation().subtract(h).normalize();
       qa.gaze=Math.acos(Math.min(1,Math.max(-1,BABYLON.Vector3.Dot(f,eye.subtract(h).normalize()))))*180/Math.PI;}
     }
     const playing=f=>f?.metadata.animationGroups.filter(g=>g.isPlaying).map(g=>g.name)||[];
     qa.result={cherry:playing(c),sugar:playing(s),spice:playing(sp),sugarAt:s.position.asArray(),switches:labels};
     if(pick==='cherry'&&!qa.top){qa.top=qa.result;settle=0;buttons[labels.indexOf('Switch position')].click();return;}
     if(pick==='cherry'&&!panel.textContent.includes('Bottom'))return;
     qa.finished=true;clearInterval(driver);if(pick!=='sugar')buttons[labels.indexOf('Leave')].click();
    }
   },100);
   console.log('QA starting the walk');if(pick==='opening')await VoidEncounterGame.playtest(parent,parent.start);else await VoidEncounterGame.playtest(guest,guest.start,undefined,parent);
  },pick);
  await page.waitForFunction(()=>qa.finished,null,{timeout:360000});
  const q=await page.evaluate(()=>qa);assert.deepEqual(errors,[]);
  if(pick==='opening'){for(const id of ['sugar','spice']){const [x,,z]=q.firstVisible[id];assert(Math.hypot(x-q.entrance[0],z-q.entrance[1])<4,id+' first appears at home');}console.log('Cold published opening passed');return;}
  assert.ok(q.hostsMet,'both hosts approached before the player followed');
  assert.deepEqual(q.rooms,['hall','flat']);assert(fault);assert.equal(q.callPlayed,undefined,'incoming cargo audio waits during Top');
  if(pick==='sugar'){
   await page.getByRole('button',{name:/Switch to Cherry Byte$/}).dispatchEvent('click');
   await page.waitForFunction(()=>document.querySelector('#chance-interaction:not([hidden]) p')?.textContent==='Cherry Byte · Top',null,{timeout:90000});
   const seated=await page.evaluate(()=>VoidBabylon.scene.getTransformNodeByName('encounter-cast-sugar').position.asArray());
   assert(Math.hypot(...seated.map((n,i)=>n-q.seat[i]))<.02,'the previous partner takes Cherry’s seat');
   await page.getByRole('button',{name:/Leave$/}).dispatchEvent('click');
  }
  await page.waitForFunction(()=>qa.callPlayed==='after',null,{timeout:60000});
  assert.equal(q.favorite.includes('Cherry Byte'),pick!=='decline');
  assert(q.heard.includes('cherry-byte'),'other recordings played after the missing clip');
  if(pick==='cherry'){assert(q.top.cherry.some(s=>s.endsWith('-PgF')));assert(q.result.cherry.some(s=>s.endsWith('-CowgirlF')));assert(q.doorDrift<.15,'Cherry waits for the player at the street door');assert(q.result.sugar.some(s=>s.endsWith('floor-knees')));
   assert(Math.hypot(...q.result.sugarAt.map((n,i)=>n-q.seat[i]))<.02);assert(q.result.spice.some(s=>s.endsWith('floor-knees')));}
  assert(q.inviteDistance>3,'Cherry met the hosts before they reached the door');
  if(pick==='sugar'){console.log('Cherry gaze error in degrees',q.gaze);assert(q.gaze<40,'seated Cherry turns toward the player');}
  console.log(pick+' passed',q.prompts,q.result);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});