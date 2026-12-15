// Isolated Studio preview using the real Kestrel and Babylon renderer. No campaign bootstrap.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME});
 try{
  const page=await b.newPage(),errors=[];
  await page.route('**/*',r=>r.request().url()==='https://studio.invalid/'?r.fulfill({contentType:'text/html',body:'<!doctype html><body>'}):r.abort());
  await page.route('https://studio.invalid/meshopt.js',r=>r.fulfill({path:'void-runner/vendor/meshopt_decoder-1.3.0.js',contentType:'text/javascript'}));
  await page.route('https://studio.invalid/kestrel.glb',r=>r.fulfill({path:'void-runner/assets/models/ships/kestrel-low.glb',contentType:'model/gltf-binary'}));
  await page.goto('https://studio.invalid/');
  page.on('pageerror',e=>errors.push(e.message));
  for(const file of ['vendor/babylon-8.26.0.js','vendor/babylonjs-loaders-8.26.0.min.js','cinematic-project.js','cinematic-renderer.js'])
   await page.addScriptTag({path:'void-runner/'+file});
  const values=await page.evaluate(async()=>{
   const B=BABYLON;
   B.MeshoptCompression.Configuration={decoder:{url:'https://studio.invalid/meshopt.js'}};
   let scene;
   window.VoidAssets={loadContainer:(_asset,s)=>{
    scene=s;
    return B.SceneLoader.LoadAssetContainerAsync('https://studio.invalid/','kestrel.glb',s,null,'.glb');
   }};
   const project=VoidCinema.fresh();
   project.place='Kestrel spacecraft';
   Object.assign(project.clips[0],{mode:'Fixed',focus:3,endFocus:8,endZoom:2});
   const view=await VoidCinemaRenderer.create(document.body,project,console.log);
   const values=[];
   for(const t of [0,2,3.8,2]){
    view.seek(t);
    const cam=scene.activeCamera,pipeline=scene.postProcessRenderPipelineManager.supportedPipelines.find(p=>p.name==='cinema-focus');
    values.push([cam.fov,pipeline.depthOfField.focusDistance,...cam.position.asArray()]);
   }
   view.dispose();
   return values;
  });
  assert.deepEqual(errors,[]);
  assert.deepEqual(values[1],values[3]);
  assert.equal(values[1][1],5500);
  assert.ok(values[0][0]>values[1][0]&&values[1][0]>values[2][0]);
  assert.deepEqual(values[0].slice(2),values[2].slice(2));
  console.log(values);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
