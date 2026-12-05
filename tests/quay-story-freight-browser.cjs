/* Set QUAY_EDITOR_JUMP=1 to play the same run from Test & Jump To. Optional QUAY_NIA_PACK supplies the private model before the sealed Pages build. */
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch({channel:'msedge',headless:true,args:['--enable-unsafe-swiftshader']});
 try{
  const editorJump=process.env.QUAY_EDITOR_JUMP==='1';
  const page=await browser.newPage({viewport:editorJump?{width:1366,height:768}:{width:960,height:640},serviceWorkers:'block'});page.setDefaultTimeout(120000);
  page.on('pageerror',e=>console.error('Game error',e.message));
  if(editorJump){
   await page.route('**/firebase-auth.js',r=>r.fulfill({status:503,body:'offline editor test'}));
   await page.route('**/api/**',r=>r.fulfill({status:404,contentType:'application/json',body:'{}'}));
  }
  if(process.env.QUAY_NIA_PACK)await page.route('**/plugplay-nia.vrpak*',r=>r.fulfill({path:process.env.QUAY_NIA_PACK}));
  await page.goto((process.env.SITE_TEST_URL||'http://127.0.0.1:5187')+'/void-runner.html');await page.waitForFunction(()=>window.VoidStartup?.started);
  let originalSave;
  if(editorJump){
   await page.evaluate(()=>VoidDevTools.identity(async()=>({values:VoidBalance.defaults,revision:1,preset:'NORMAL'})));
   await page.evaluate(()=>VoidDevTools.open('test'));
   await page.locator('#dev-test-stage').selectOption('mission:m014-two-deliveries');
   originalSave=await page.evaluate(()=>localStorage.getItem(SAVE_KEY));
   await page.locator('[data-dev="test-start"]').click();
   await page.waitForFunction(()=>VoidDevTest.active&&walkingLocation?.id==='planet-low-quay'&&mode==='walking');
  }else await page.evaluate(async()=>{
   C.startDistrictCampaign(state);C.grantShip(state);state.location='low-quay';state.story.flags.podWakePending=false;
   state.universe.missions['m013-west-quay-delivery']={acquired:true,completed:true,objectives:{load:true,handoff:true}};
   await enterWalking('planet-low-quay',{silent:true});
  });await page.evaluate(()=>{window.quayStartCredits=state.credits;});console.log('Entered Low Quay');
  const observed=[];
  const talk=async id=>{const text=await page.evaluate(async who=>{const item=walkingLocation.interactions.find(i=>i.character===who);if(!item)throw Error('Missing '+who);walker.x=item.position[0];walker.z=item.position[2]-1;await VoidInteractions.handlers.get(item.action)({item,state,resume:resumeWalking,save});
   if(!speech||!VoidConversationUI.isOpen)throw Error('No conversation with '+who);
   if(speech.lines.some(l=>!VoidVoiceClips.has(l.who,l.text)))throw Error('Missing recording for '+who);
   const lines=speech.lines.map(l=>l.text);for(let i=0;i<2*lines.length+1&&speech;i++)document.getElementById('speech-next')?.click();return lines.join(' ');
  },id);observed.push(text);await page.waitForFunction(()=>mode==='walking');};
  const phase=()=>page.evaluate(()=>VoidQuayStoryFreight.stage(state));
  assert.equal(await phase(),'empty');await talk('warehouse-receiver');assert.equal(await phase(),'loading');
  await talk('nia');assert.equal(await phase(),'full');
  await page.waitForFunction(()=>VoidBabylon.scene.getTransformNodeByName('plugplay-nia')?.getChildMeshes().length);
  await talk('warehouse-receiver');assert.equal(await phase(),'driving');
  await page.waitForFunction(()=>VoidVehicle.fleet.some(r=>r.key===VoidQuayStoryFreight.rig&&r.built));
  await page.evaluate(()=>{const r=VoidVehicle.fleet.find(r=>r.key===VoidQuayStoryFreight.rig);walker.x=r.item.position[0];walker.z=r.item.position[2];if(!VoidVehicle.enter(r.item))throw Error('Cannot board assigned truck');VoidVehicle.setPose({x:-136,z:360,yaw:-Math.PI/2});VoidQuayFreight.enterWestGate(walker);});
  const driving=async where=>{await page.waitForFunction(id=>walkingLocation?.id===id&&VoidVehicle.location===id&&mode==='walking'&&!VoidGraphics.busy&&VoidVehicle.driving&&VoidVehicle.fleet.some(r=>r.key===VoidQuayStoryFreight.rig&&r.state===VoidVehicle.vehicle),where);console.log('Drove to',where);};

  const gate=async to=>{await page.evaluate(dest=>{const i=walkingLocation.interactions.find(it=>it.axis&&it.to===dest);if(!i)throw Error('No vehicle crossing to '+dest);VoidVehicle.setPose({x:i.position[0],z:i.position[2],yaw:Math.atan2(i.axis.dx,i.axis.dz)});return VoidInteractions.handlers.get(i.action)({item:i,state,save});},to);await driving(to);};
  await driving('quay-freight-apron');await gate('quay-west-causeway');await gate('quay-north-outbound');
  const park=()=>page.evaluate(()=>{const p=VoidQuayFreight.docks[walkingLocation.id].bay;VoidVehicle.setPose({x:p.x,z:p.z});VoidVehicle.exit();});
  const reboard=()=>page.evaluate(()=>{const r=VoidVehicle.fleet.find(r=>r.key===VoidQuayStoryFreight.rig);walker.x=r.item.position[0];walker.z=r.item.position[2];if(!VoidVehicle.enter(r.item))throw Error('Cannot reboard truck');});
  await page.waitForFunction(()=>VoidBabylon.scene.getTransformNodeByName('greenhouse-receiver')?.getChildMeshes().length);await park();await talk('greenhouse-receiver');assert.equal(await phase(),'electronics');assert(await page.evaluate(()=>state.credits===quayStartCredits));
  await reboard();await gate('quay-west-causeway');await gate('quay-west-outbound');const legs=await page.evaluate(()=>VoidQuayFreight.highlands.gates.map(g=>g.to));for(const leg of legs)await gate(leg);
  await page.waitForFunction(()=>{const scene=VoidBabylon.scene,optic=scene.getMeshByName('receiver-optic'),actor=scene.getTransformNodeByName('high-quay-receiver');if(!optic||!actor)return false;
   const d=optic.getAbsolutePosition().subtract(actor.getAbsolutePosition());return Math.hypot(d.x,d.z)<.35&&d.y>1.4&&d.y<1.9;});await park();await talk('high-quay-receiver');assert.equal(await phase(),'done');assert(await page.evaluate(()=>state.credits===quayStartCredits+850));
  const mission=require('../void-runner/main-story.js').trees().find(t=>t.id==='shattered-convictions').missions.find(m=>m.number===14);
  const conversations=[mission.offer,...mission.objectives.map(o=>o.say)];assert.equal(observed.length,conversations.length);
  conversations.forEach((lines,i)=>{for(const l of lines)assert(observed[i].includes(l.text),'Missing dialogue from '+l.who);});
  console.log('All nine lines resolved to recordings. 014 paid once after both on-foot handoffs in the same truck.');
  const desk=async(id,label)=>{
   await page.evaluate(async key=>{const item=walkingLocation.interactions.find(i=>i.id===key);if(!item)throw Error('Missing freight desk '+key);
    walker.x=item.position[0];walker.z=item.position[2]-1;await VoidInteractions.handlers.get(item.action)({item,state,resume:resumeWalking,save});
   },id);
   const labels=await page.locator('[data-talk-choice]').allTextContents();assert(labels.some(text=>text.includes(label)),id+' missing '+label+' in '+JSON.stringify(labels));
   const button=page.locator('[data-talk-choice]').filter({hasText:label});
   if(id==='manifest-low')await button.press('Enter');else await button.click({timeout:10000});
  };
  await desk('high-quay-receiver','Irrigation pump parts');await desk('manifest-high','LOAD CARGO');
  assert.equal(await page.evaluate(()=>state.story.flags.quayCargoRig), 'warehouse-01-freight');
  await reboard();
  const inbound=await page.evaluate(()=>VoidQuayFreight.highlands.gates.map(g=>g.from).reverse());for(const leg of inbound)await gate(leg);
  await gate('quay-west-causeway');await gate('quay-north-outbound');await park();
  await desk('greenhouse-receiver','SIGN FOR DELIVERY');assert(await page.evaluate(()=>state.credits===quayStartCredits+850+1250));
  await desk('greenhouse-receiver','Fresh produce · Greenhouse → Low Quay');await desk('manifest-farm','LOAD CARGO');
  await reboard();await gate('quay-west-causeway');await gate('quay-freight-apron');await park();
  await desk('manifest-low','SIGN FOR DELIVERY');assert(await page.evaluate(()=>state.credits===quayStartCredits+850+1250+1050&&!state.story.flags.quayManifest));
  if(editorJump)assert.equal(await page.evaluate(()=>localStorage.getItem(SAVE_KEY)),originalSave);
  console.log('Syn-7 and Venn dispatched consecutive jobs. Both shipments paid once at the correct destination.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
