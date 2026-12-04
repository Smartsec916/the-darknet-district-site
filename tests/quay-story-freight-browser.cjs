/* Local game host. Optional QUAY_NIA_PACK supplies the private model before the sealed Pages build. */
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch({channel:'msedge',headless:true,args:['--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:960,height:640},serviceWorkers:'block'});page.setDefaultTimeout(120000);
  page.on('pageerror',e=>console.error('Game error',e.message));
  if(process.env.QUAY_NIA_PACK)await page.route('**/plugplay-nia.vrpak*',r=>r.fulfill({path:process.env.QUAY_NIA_PACK}));
  await page.goto((process.env.SITE_TEST_URL||'http://127.0.0.1:5187')+'/void-runner.html');await page.waitForFunction(()=>window.VoidStartup?.started);
  await page.evaluate(async()=>{
   C.startDistrictCampaign(state);C.grantShip(state);state.location='low-quay';state.story.flags.podWakePending=false;
   state.universe.missions['m013-west-quay-delivery']={acquired:true,completed:true,objectives:{load:true,handoff:true}};
   await enterWalking('planet-low-quay',{silent:true});window.quayStartCredits=state.credits;
  });console.log('Entered Low Quay');
  const talk=async id=>page.evaluate(async who=>{const item=walkingLocation.interactions.find(i=>i.character===who);if(!item)throw Error('Missing '+who);walker.x=item.position[0];walker.z=item.position[2]-1;await VoidInteractions.handlers.get(item.action)({item,state,resume:resumeWalking,save});},id);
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
  console.log('014 paid once after both on-foot handoffs in the same truck.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
