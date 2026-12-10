/* Run with node tests/editor-jump-audit-browser.cjs <preview URL>. Isolated test sessions only. */
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({serviceWorkers:'block',viewport:{width:960,height:640}});
  page.setDefaultTimeout(90000);
  await page.route('**/firebase-auth.js',r=>r.fulfill({status:503,body:'offline editor test'}));
    await page.route('**/api/**',r=>r.fulfill({status:404,contentType:'application/json',body:'{}'}));
  await page.goto((process.argv[2]||'http://127.0.0.1:5187')+'/void-runner.html');
  await page.waitForFunction(()=>window.VoidStartup?.started);
  await page.evaluate(async()=>{
   await VoidDevTools.identity(async()=>({values:VoidBalance.defaults,revision:1,preset:'NORMAL'}));
   await VoidDevTools.open('test');await VoidDevTools.loadEditor();
  });
  const before=await page.evaluate(()=>localStorage.getItem(SAVE_KEY));
  await page.locator('#dev-test-kit').uncheck();
  await page.locator('#dev-test-stage').selectOption('mission:m012-first-cargo-delivery');
  await page.locator('[data-dev="test-start"]').click();
  await page.waitForFunction(()=>VoidDevTest.active&&mode==='walking'&&walkingLocation?.area==='interior');
  assert.ok(await page.evaluate(()=>VoidShips.owns(state,'starter')&&state.universe.freeTravel));
  const missions=await page.evaluate(()=>VoidLiveContent.env.trees.flatMap(t=>t.missions).filter(m=>m.number<=14).map(m=>{
   const {state:s,where}=VoidMissionEditor.liveTreeState(m.id);
   return {number:m.number,ship:VoidShips.owns(s,'starter'),where};
  }));
  for(const m of missions)assert.equal(m.ship,m.number>=12,'ship at mission '+m.number);
  assert.equal(new Set(missions.map(m=>m.number)).size,14);
  assert.deepEqual(await page.evaluate(()=>['kestrel','instructions'].map(step=>VoidShips.owns(VoidMissionEditor.liveTreeState('m011-leverage',step).state,'starter'))),[false,true]);
  const next=await page.evaluate(()=>VoidMissionEditor.liveTreeState('m012-first-cargo-delivery').state);
  assert.equal(next.universe.missions['m011-leverage'].completed,true);
  console.log('All 14 mission starts and both sides of the Kestrel handoff passed.');

  console.log("Mission 012 started from the editor.");
  const requested=await page.evaluate(async()=>{
   const w=VoidPlaces.jumpEntry('landing-terminal');
   await VoidMissionEditor.enterTree(w);
   return VoidBabylon.requestPortShip(walkingLocation);
  });
  assert.equal(requested,true,'Request the mission ship at the Port terminal');
  for(const [step,site] of [['loam','farm'],['electronics','high']]){
   const walk=await page.evaluate(async step=>{
    const x=VoidMissionEditor.liveTreeState('m014-two-deliveries',step);
    const start=await VoidDevTest.session({build:()=>x.state,enter:()=>VoidMissionEditor.enterTree(x.where)});
    if(start.error||start.problem)throw Error(start.error||start.problem);
    return x.where.walk;
   },step);
   await page.waitForFunction(walk=>walkingLocation?.id===walk&&VoidVehicle.location===walk&&VoidVehicle.fleet.some(r=>r.key===VoidQuayStoryFreight.rig&&r.built),walk);
   assert.equal(await page.evaluate(()=>VoidQuayFreight.deliverySite()),site);
   console.log('Mission 014 assigned cargo truck at the',site,'delivery bay.');
  }
  const landmarks=await page.evaluate(()=>{
   const out=[];
   for(const n of VoidPlaces.jumpLocations('low-quay')){
    const w=VoidPlaces.jumpEntry(n.id);
    if(!VoidQuayFreight.sectorIds.includes(w.walk))continue;
    const rig=VoidQuayFreight.parkTestRig(w.walk,w.spawn);
    // The test rig is solid: it must never be parked over the jump point (the greenhouse jumps started the tester inside the trailer).
    const inside=!!rig&&rig.solids.some(s=>Math.abs(w.spawn[0]-s.position[0])<s.size[0]/2+.4&&Math.abs(w.spawn[2]-s.position[2])<s.size[2]/2+.4);
    out.push({name:n.id,blocked:inside||VoidExplorer.blocked(w.spawn[0],w.spawn[2],VoidQuayFreight.layout(w.walk)),distance:rig?.distance});
   }
   return out;
  });
  for(const p of landmarks)assert.ok(!p.blocked&&Number.isFinite(p.distance),p.name);
  console.log('Freight landmarks:',landmarks.length,'furthest from a driver door:',landmarks.sort((a,b)=>b.distance-a.distance).slice(0,5));
  for(const [place,scene] of [['temple-dais','temple'],['corp-function-gate','corporate'],['milked-reception','milked']]){
   const landed=await page.evaluate(async place=>{
    const w=VoidPlaces.jumpEntry(place);
    await VoidDevTest.session({build:()=>VoidDevTest.adminBuild(),enter:()=>VoidMissionEditor.enterTree(w)});
    return {scene:walkingLocation===VoidExplorationData.locations[w.walk]?w.walk:null,distance:Math.hypot(walker.x-w.spawn[0],walker.z-w.spawn[2]),blocked:VoidExplorer.blocked(walker.x,walker.z,walkingLocation)};
   },place);
   assert.equal(landed.scene,scene,place);assert.ok(landed.distance<4&&!landed.blocked,place+JSON.stringify(landed));
  }
  for(const id of await page.evaluate(()=>VoidQuayFreight.sectorIds)){
   await page.evaluate(id=>VoidDevTest.action('test-place-low-quay/'+id,document.getElementById('dev-balance')),id);
   await page.waitForFunction(id=>mode==='walking'&&walkingLocation?.id===id&&VoidVehicle.fleet.some(r=>r.built),id);
   const result=await page.evaluate(()=>{
    const fleet=VoidVehicle.fleet.filter(r=>r.built);
    const dist=r=>Math.hypot(walker.x-r.item.position[0],walker.z-r.item.position[2]);
    const near=fleet.sort((a,b)=>dist(a)-dist(b))[0],distance=dist(near);
    const p=near.item.position;walker.x=p[0];walker.z=p[2];
    return {distance,boards:VoidVehicle.enter(near.item),ship:VoidShips.owns(state,'starter')};
   });
   console.log(id,Math.round(result.distance*10)/10,'m to driver door');
   assert.ok(result.distance<12&&result.boards&&result.ship,id);
   await page.evaluate(()=>VoidVehicle.exit());
  }
  assert.equal(await page.evaluate(()=>localStorage.getItem(SAVE_KEY)),before);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
