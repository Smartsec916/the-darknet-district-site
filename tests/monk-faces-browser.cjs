// Run with node tests/monk-faces-browser.cjs. BROWSER_EXECUTABLE can select a local Chrome.
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),path=require('node:path');
const assets=path.resolve(__dirname,'../void-runner');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE,args:['--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:800,height:500}});
  await page.route('https://face.test/**',route=>{
   const file=new URL(route.request().url()).pathname.slice(1);
   if(file)return route.fulfill({path:path.join(assets,file)});
   return route.fulfill({contentType:'text/html',body:'<style>*{margin:0}canvas{width:800px;height:500px}</style><canvas></canvas><script src="/vendor/babylon-8.26.0.js"></script><script src="/vendor/babylonjs-loaders-8.26.0.min.js"></script><script src="/npc-lip-sync.js"></script>'});
  });
  await page.goto('https://face.test');
  for(const model of ['grey','tech','elder']){
   await page.evaluate(async id=>{
    const B=BABYLON,engine=window.engine??=new B.Engine(document.querySelector('canvas'),true);
    window.scene?.dispose();
    const s=window.scene=new B.Scene(engine);s.useRightHandedSystem=true;s.clearColor=new B.Color4(.18,.18,.18,1);
    const cam=new B.FreeCamera('portrait',new B.Vector3(0,1.53,2),s);
    cam.setTarget(new B.Vector3(0,1.53,0));cam.mode=B.Camera.ORTHOGRAPHIC_CAMERA;
    cam.orthoLeft=-.27;cam.orthoRight=.27;cam.orthoTop=.16875;cam.orthoBottom=-.16875;
    new B.HemisphericLight('fill',new B.Vector3(0,1,1),s);
    const asset=await B.SceneLoader.LoadAssetContainerAsync('/assets/models/crowd/','npc-monk-'+id+'.glb',s);
    asset.addAllToScene();asset.animationGroups.forEach(g=>g.stop());window.actor=asset.meshes[0];
    await s.whenReadyAsync();engine.stopRenderLoop();engine.runRenderLoop(()=>s.render());
   },model);
   const capture=async()=>{await page.evaluate(async()=>{scene.render();await scene.whenReadyAsync();scene.render();await new Promise(requestAnimationFrame);});return page.locator('canvas').screenshot();};const rest=await capture();
   await page.evaluate(async()=>{
    const bank=await (await fetch('/assets/audio/voice/lip-sync/wandering-monk.json')).json();
    const [hash,track]=Object.entries(bank).find(([,t])=>t.cues.some(c=>c[1]==='D'));
    const source=new EventTarget();source.context={currentTime:track.cues.find(c=>c[1]==='D')[0]/100+.05};
    window.stopVoice=VoidLipSync.start({node:actor,speaker:'wandering-monk',hash,source,at:0});
   });
   await page.waitForFunction(()=>VoidLipSync.inspect(actor).targets.some(x=>x.t.influence>.5));
   assert(!(await capture()).equals(rest),model+' moves during speech');
   await page.evaluate(()=>{stopVoice();scene.render();});
   assert((await capture()).equals(rest),model+' returns to its original neutral frame');
   console.log(model+' mouth movement and neutral reset passed');
  }
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
