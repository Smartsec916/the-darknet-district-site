/* THE STANDARD ROBOT in a real browser (docs/development/ROBOTS.md): the Corporate District's security robots wear the registered robot model, stand 2 m tall on the ground,
   animate on their own (idle when still, walk on patrol), share one geometry, material and set of textures, turn their heads, still challenge the player, and leave nothing
   behind when the place is left. Screenshots go to SHOTS (default docs/development/robots/).
   SITE_TEST_URL=http://127.0.0.1:5187 CHROMIUM_PATH=/opt/pw-browsers/chromium node tests/robot-guard-browser.cjs [low|medium|high] */
'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const base=process.env.SITE_TEST_URL||'http://127.0.0.1:5187',tier=['low','medium','high'].includes(process.argv[2])?process.argv[2]:'medium',shots=process.env.SHOTS||'docs/development/robots';
fs.mkdirSync(shots,{recursive:true});
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--enable-webgl','--ignore-gpu-blocklist','--no-sandbox']});
 const page=await b.newPage({viewport:{width:1280,height:720},serviceWorkers:'block'});page.setDefaultTimeout(300000);const errs=[];page.on('pageerror',e=>errs.push(e.message));page.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|net::ERR/.test(m.text()))errs.push('console: '+m.text());});
 const origin=new URL(base).origin;await page.route(u=>/^https:/.test(u.href)&&u.origin!==origin,r=>r.abort());await page.route('**/api/**',r=>r.fulfill({status:503,body:'{}'}));
 await page.addInitScript(q=>localStorage.setItem('void-runner-graphics-v1',JSON.stringify({quality:q,v:2,chosen:true})),tier);
 await page.goto(base+'/void-runner.html');await page.waitForFunction(()=>window.VoidStartup?.started);
 await page.evaluate(()=>Object.assign(VoidPreparation.limits,{scene:600000,assets:600000,optional:300000,total:1200000,module:600000,artwork:300000,area:600000}));
 await page.click('[data-action=menu-new]');const c=page.locator('[data-action=menu-new-confirm]');if(await c.count())await c.click();
 await page.waitForSelector('#character-creator.on');await page.waitForFunction(()=>!document.querySelector('[data-cc=confirm]').disabled);await page.locator('[data-cc=confirm]').click();
 await page.waitForFunction(()=>mode==='pod-waking'&&walker&&VoidAssets.pending===0);await page.waitForSelector('#pod-wake:not([hidden])');await page.keyboard.press('KeyE');await page.waitForFunction(()=>mode==='walking');
 const at=(x,z,yaw=0,pitch=0)=>page.evaluate(([x,z,yaw,pitch])=>{Object.assign(walker,{x,z,yaw,pitch});},[x,z,yaw,pitch]);
 const shot=async(name,wait=1200)=>{await page.waitForTimeout(wait);await page.screenshot({path:shots+'/'+name+'.png'});};
 const faceRobot=(i,dist=3.2,side=0)=>page.evaluate(([i,dist,side])=>{const r=VoidBabylon.zone.robots[i],p=r.root.getAbsolutePosition(),y=r.root.rotation.y+side;const x=p.x+Math.sin(y)*dist,z=p.z+Math.cos(y)*dist;Object.assign(walker,{x,z,yaw:Math.atan2(p.x-x,p.z-z),pitch:.02});return [x,z];},[i,dist,side]);

 // 1. the Corporate District: every security robot wears the standard model
 const hideKeys=async()=>{if(await page.evaluate(()=>!!globalThis.VoidKeyMapUI?.open))await page.keyboard.press('KeyK');};
 await page.evaluate(()=>{window.__sec=[];addEventListener('corporate-security',e=>window.__sec.push(e.detail));});
 await page.evaluate(()=>enterWalking('corporate',{silent:true}));await page.waitForFunction(()=>walkingLocation?.id==='corporate'&&mode==='walking');
 await hideKeys();
 await page.waitForFunction(()=>VoidBabylon.zone?.robots?.length&&VoidBabylon.zone.robots.every(r=>r.model),null,{timeout:300000});
 // the first frames: a robot is in its idle stance (hands by its hips), never caught lowering its arms from the bind pose
 await page.waitForTimeout(1500);
 const arms=await page.evaluate(()=>VoidBabylon.zone.robots.filter(r=>!r.def.path).map(r=>{const g=r.model.metadata.animationGroups.find(g=>g.name.endsWith('-idle')),t=r.model.getDescendants(false).find(t=>t.name.endsWith('mixamorig:LeftArm'));
  const k=g.targetedAnimations.find(a=>a.target===t&&a.animation.targetProperty==='rotationQuaternion').animation.evaluate(g.from);return +Math.abs(BABYLON.Quaternion.Dot(k,t.rotationQuaternion)).toFixed(3);}));
 for(const a of arms)assert.ok(a>.985,'a posted robot holds its idle arm pose, not a part-way blend from the bind pose: '+JSON.stringify(arms));
 // every robot carries the registry's rifle in its right hand, off one shared copy of the rifle model
 await page.waitForFunction(()=>VoidBabylon.zone.robots.every(r=>r.held),null,{timeout:120000});
 const guns=await page.evaluate(()=>VoidBabylon.zone.robots.map(r=>{const ms=r.held.getChildMeshes().filter(m=>m.getTotalVertices());return {hand:r.held.parent?.name.endsWith('mixamorig:RightHand'),geo:ms[0]?.geometry?.uniqueId,n:ms.length,pick:ms.some(m=>m.isPickable)};}));
 for(const g of guns){assert.equal(g.hand,true,'the rifle hangs on the right hand');assert.ok(g.n>=1);assert.equal(g.pick,false);assert.equal(g.geo,guns[0].geo,'one rifle geometry for all robots');}
 const info=await page.evaluate(()=>{const std=VoidCrowd.robots.standard,rs=VoidBabylon.zone.robots;
  return {std,count:rs.length,robots:rs.map(r=>{const ms=r.model.getChildMeshes().filter(m=>m.getTotalVertices()&&m.skeleton);for(const m of ms){m.refreshBoundingInfo({applySkeleton:true});m.computeWorldMatrix(true);}
   const lo=Math.min(...ms.map(m=>m.getBoundingInfo().boundingBox.minimumWorld.y)),hi=Math.max(...ms.map(m=>m.getBoundingInfo().boundingBox.maximumWorld.y));
   return {id:r.id,look:r.modelLook,built:r.shell.isEnabled(),clip:r.anim.clip,feet:+lo.toFixed(2),top:+hi.toFixed(2),patrol:!!r.def.path,geometry:ms[0].geometry?.uniqueId,material:ms[0].material?.uniqueId,skeleton:ms[0].skeleton?.uniqueId,pbr:ms[0].material?.getClassName(),emissive:!!ms[0].material?.emissiveTexture,groups:r.model.metadata.animationGroups.length};})};});
 assert.ok(info.count>=3,'robots exist: '+info.count);
 for(const r of info.robots){assert.equal(r.look,info.std,r.id+' wears the standard robot');assert.equal(r.built,false,r.id+': the box robot is switched off');assert.ok(Math.abs(r.feet)<.08,r.id+' stands on the ground: '+r.feet);assert.ok(r.top>1.85&&r.top<2.15,r.id+' is about 2 m: '+r.top);assert.equal(r.pbr,'PBRMaterial');assert.equal(r.emissive,true,'the lights glow');assert.equal(r.groups,26,'its 13 clips');}
 assert.equal(new Set(info.robots.map(r=>r.geometry)).size,1,'one geometry for all robots');assert.equal(new Set(info.robots.map(r=>r.material)).size,1,'one material for all robots');assert.equal(new Set(info.robots.map(r=>r.skeleton)).size,info.count,'a skeleton each');
 // 2. they animate independently: a patrolling robot walks, a posted one idles
 await at(0,-14,0,.02);await page.waitForTimeout(2500);
 const clips=await page.evaluate(()=>VoidBabylon.zone.robots.map(r=>({id:r.id,patrol:!!r.def.path,clip:r.anim.clip,active:r.anim.active})));
 const near=await page.evaluate(()=>VoidBabylon.zone.robots.map(r=>{const p=r.root.getAbsolutePosition();return Math.hypot(p.x-walker.x,p.z-walker.z);}));
 assert.ok(clips.some(c=>!c.patrol&&c.clip==='idle'),'a posted robot idles: '+JSON.stringify(clips));
 const posted=info.robots.findIndex(r=>!r.patrol),patrol=info.robots.findIndex(r=>r.patrol);
 await faceRobot(posted,3.4);await shot('01-corporate-robot-front',1800);await faceRobot(posted,3.2,2.4);await shot('02-corporate-robot-back',900);await faceRobot(posted,1.7,.3);await page.evaluate(()=>{walker.pitch=-.12;});await shot('03-corporate-robot-close',900);
 if(patrol>=0){for(let i=0;i<12;i++){await faceRobot(patrol,4.2,1.2);await page.waitForTimeout(250);}const w=await page.evaluate(i=>({clip:VoidBabylon.zone.robots[i].anim.clip,speed:VoidBabylon.zone.robots[i].speed}),patrol);assert.equal(w.clip,'walk','a robot on patrol walks: '+JSON.stringify(w));await faceRobot(patrol,4.2,1.2);await shot('04-corporate-robot-patrol',300);}
 // 3. far robots stop animating (distance LOD); near ones run
 const lod=await page.evaluate(async()=>{const r=VoidBabylon.zone.robots[0],p=r.root.getAbsolutePosition();Object.assign(walker,{x:p.x+200,z:p.z});await new Promise(f=>setTimeout(f,900));const far=r.anim.active;Object.assign(walker,{x:p.x+40,z:p.z});await new Promise(f=>setTimeout(f,900));const mid=[r.anim.active,r.anim.held];Object.assign(walker,{x:p.x+4,z:p.z});await new Promise(f=>setTimeout(f,900));return {far,mid,near:[r.anim.active,r.anim.held]};});
 assert.equal(lod.far,false,'frozen when far');assert.deepEqual(lod.mid,[true,true],'held between frames at middle distance');assert.equal(lod.near[0],true);
 // 4. the challenge still works, and the head turns toward the player
 const ent=await page.evaluate(()=>{const e=VoidCorporate.ENTRANCES.find(e=>VoidBabylon.zone.robots.some(r=>r.id===e.guard));return e&&{x:e.x,z:e.z,guard:e.guard};});
 if(ent){await at(ent.x,ent.z-4,0,.05);await page.waitForFunction(()=>window.__sec.some(e=>e.type==='challenge'),null,{timeout:60000}).catch(()=>{});
  const ch=await page.evaluate(()=>window.__sec.find(e=>e.type==='challenge')||null);assert.ok(ch,'the guard challenges the player at a protected entrance');await shot('05-corporate-robot-challenge',800);}
 // 5. leaving releases them
 const before=await page.evaluate(()=>VoidCrowd.figures().size);assert.ok(before>=info.count);
 await page.evaluate(()=>{delete state.story.flags.area;return enterWalking(VoidDistrictArea.KEY.street,{silent:true,quarter:'avenue'});});await page.waitForFunction(()=>mode==='walking'&&walkingLocation?.area==='street');await hideKeys();
 const left=await page.evaluate(()=>({nodes:VoidBabylon.scene.transformNodes.filter(n=>/^robot-(built-)?guard-/.test(n.name)).length}));assert.equal(left.nodes,0,'no Corporate robot is left behind');
 // 6. the Function Gate on the Avenue: its two guards are the same robot
 const gate=await page.evaluate(async()=>{for(let i=0;i<120;i++){const n=VoidBabylon.scene.transformNodes.filter(n=>n.metadata?.gateGuard==='function');if(n.length&&n.every(x=>x.getChildMeshes().some(m=>m.skeleton)))return n.map(x=>{const p=x.getAbsolutePosition();return [p.x,p.z,x.rotation.y];});await new Promise(f=>setTimeout(f,1000));}return null;});
 if(gate){const [gx,gz,gy]=gate[0];await page.evaluate(([gx,gz,gy])=>{const x=gx+Math.sin(gy)*3.6,z=gz+Math.cos(gy)*3.6;Object.assign(walker,{x,z,yaw:Math.atan2(gx-x,gz-z),pitch:.02});},[gx,gz,gy]);await shot('06-function-gate-robot',2500);}
 console.log(JSON.stringify({tier,info,clips,lod,gate:gate&&gate.length,errs},null,1));
 assert.ok(gate&&gate.length>=1,'the Function Gate guards wear the model');assert.deepEqual(errs,[],'no page errors');
 await b.close();console.log('robot guard browser check passed ('+tier+')');})().catch(e=>{console.error(e);process.exit(1);});
