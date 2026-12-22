// Run from the project root with the same three private inputs as vr-studio-mf.test.cjs.
// The isolated browser loads actual room geometry and packs, with no remote traffic.
const assert=require('node:assert/strict'),pathLib=require('node:path');
const assets=process.env.VR_TEST_GAME_ROOT||'void-runner';
const fs=require('node:fs');
fs.mkdirSync('work',{recursive:true});
const output=fs.mkdtempSync(pathLib.join('work','studio-review-'));
console.log('Local captures',output);
const {chromium}=require('playwright'),{unscramble}=require('../tools/assets/build-pages.cjs');
(async()=>{
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
try{
const p=await browser.newPage({viewport:{width:600,height:400}});
const errors=[];
p.on('pageerror',e=>errors.push(e.message));
p.on('console',m=>{if(m.type()==='error'||m.text().startsWith('QA'))console.log(m.text().slice(0,200))});
await p.route('**/*',r=>{
const path=new URL(r.request().url()).pathname;
if(path==='/')return r.fulfill({contentType:'text/html',body:'<canvas width="600" height="400"></canvas>'});
if(path==='/meshopt_decoder.js')return r.fulfill({path:assets+'/vendor/meshopt_decoder-1.3.0.js'});
if(/^\/assets\/models\/studio\/[\w-]+\.vrpak$/.test(path))return r.fulfill({body:unscramble(fs.readFileSync(process.env.VR_STUDIO_MODELS+'/'+path.split('/').pop()))});
if(path.startsWith('/assets/')&&fs.existsSync(assets+path))return r.fulfill({path:assets+path});
console.log('miss',path);return r.abort();
});
await p.goto('http://localhost/');
for(const file of ['vendor/babylon-8.26.0','vendor/babylonjs-loaders-8.26.0.min','vr-suite-room','vr-suite-environments','vr-studio-script','vr-studio-cover','vr-studio-idle','vr-studio'])await p.addScriptTag({content:fs.readFileSync('void-runner/'+file+'.js','utf8')});
await p.evaluate(async()=>{
const B=BABYLON,V=B.Vector3,canvas=document.querySelector('canvas'),engine=new B.Engine(canvas,true,{preserveDrawingBuffer:true}),scene=new B.Scene(engine);
const parent=new B.TransformNode('suite',scene),cam=new B.FreeCamera('test',new V(0,1,-2),scene);
cam.minZ=.03;cam.fov=.83;
const ticks=[],k={B,scene,parent,own:x=>x,every:f=>ticks.push(f),base:location.href+'assets/vr/',
mesh(m,mat,pos=[0,0,0],yaw=0){m.material=mat;m.parent=parent;m.position.set(...pos);m.rotation.y=yaw;return m},
paint(name,w,h,draw){const t=new B.DynamicTexture(name,{width:w,height:h},scene,false);draw(t.getContext(),w,h);t.update();return t},
light(opt){new B.HemisphericLight('ambient',V.Up(),scene).intensity=opt.ambient;new B.DirectionalLight('sun',new V(-.3,-1,.4),scene).intensity=opt.sunIntensity;scene.imageProcessingConfiguration.exposure=opt.exposure},
place(container,pos,yaw,scale=1){const n=new B.TransformNode('placed',scene);n.parent=parent;n.position.set(...pos);n.scaling.setAll(scale);n.rotation.y=yaw;container.addAllToScene();for(const m of container.rootNodes)m.parent=n;return n}};
window.VoidAssets={loadContainer:async({src})=>B.SceneLoader.LoadAssetContainerAsync('',new Uint8Array(await (await fetch('/'+src)).arrayBuffer()),scene,null,'.glb')};
window.walker={x:0,y:1.6,z:-3,yaw:0,pitch:0};window.mode='walking';window.walkingLocation={...VoidVRSuiteEnvironments.plan('studio'),interactions:[]};
await VoidVRSuiteEnvironments.build(k,{quality:'low'},'studio');
const S=VoidMovieStudio;
const game=S.mount(k,(prompt,options)=>window.opts=options,()=>{},()=>{});
const actors=[1,2].map(i=>scene.getTransformNodeByName('studio-cast-'+i));
const clock=dt=>ticks.forEach(fn=>fn(dt,performance.now()/1000));
const select=name=>{const o=opts.find(r=>r[0]===name);if(!o)throw Error(name+' '+opts.map(r=>r[0]));window.opts=[];o[1]()};

const load=async()=>{
game.open();for(let i=0;i<1200&&!window.opts?.length;i++)clock(.033);
select('Paired takes');select('I am 18 or older');
select('Import M/F ZIP');
};
const shot=async(x,y,z,tx,ty,tz)=>{
cam.position.set(x,y,z);cam.setTarget(new V(tx,ty,tz));scene.render();await scene.whenReadyAsync();scene.render();return canvas.toDataURL('image/jpeg',.91).split(',')[1]};
console.log('QA ready',scene.meshes.length,actors.map(n=>n.getChildMeshes().length).join());

const height=S.bedSurface(parent);
if(!height)throw Error('missing bed');
const check=standing=>actors.map(n=>{
 let min=Infinity,low=Infinity,cover=Infinity;
 for(const m of n.getChildMeshes()){
  const a=m.getPositionData(true,true);if(!a)continue;
  const mat=m.computeWorldMatrix(true).m;
  for(let j=0;j<a.length;j+=3){
   const y=mat[1]*a[j]+mat[5]*a[j+1]+mat[9]*a[j+2]+mat[13];

   const x=mat[0]*a[j]+mat[4]*a[j+1]+mat[8]*a[j+2]+mat[12],z=mat[2]*a[j]+mat[6]*a[j+1]+mat[10]*a[j+2]+mat[14];
   const d=y-(standing?0:height(x,z));
   if(!m.skeleton)cover=Math.min(cover,d);else{min=Math.min(min,d);low=Math.min(low,y);}
  }
 }
 return [min,low,cover].map(x=>+x.toFixed(4));
});
Object.assign(window,{scene,clock,actors,game,select,load,shot,check});
});
const save=async(name,args)=>{const data=await p.evaluate(a=>shot(...a),args);fs.writeFileSync(pathLib.join(output,name+'.jpg'),Buffer.from(data,'base64'))};
await p.evaluate(()=>{for(let i=0;i<40;i++)clock(.016)});
await save('standing',[0,1.24,-2.8,0,.93,1.4]);

await p.evaluate(()=>{for(const a of game.idle.actors){a.until=200;a.target=null;a.beatAt=a.clock+(a.index===1?1:3);a.still=false;}});
for(let i=0;i<8;i++){
 console.log('idle',await p.evaluate(()=>{for(let j=0;j<60;j++)clock(1/60);return game.idle.actors.map(a=>[a.pose,a.walk.toFixed(1),a.gesture.toFixed(1),a.eyeX.toFixed(2),a.blink,a.sit])}));
 await save('idle'+i,[0,1.24,-2.8,0,.93,1.4]);
}
await p.evaluate(()=>{for(const a of game.idle.actors){a.target={x:a.index===1?-1.76:1.76,z:1.18,sit:true};a.until=200}});
for(let i=0;i<4;i++){
 console.log('seat',await p.evaluate(()=>{for(let j=0;j<24;j++)clock(.016);return actors.map(n=>n.getDescendants().find(m=>m.name==='Set_Root').computeWorldMatrix(true).getTranslation().asArray())}));
 await save('seat'+i,[0,1.1,-2.85,0,.95,1.4]);
}
const choice=p.waitForEvent('filechooser');
await p.evaluate(()=>load());
await (await choice).setFiles(process.env.VR_STUDIO_ARCHIVE);
await p.waitForFunction(()=>window.opts?.some(r=>r[0]==='Bodyguard'));
const takes=JSON.parse(fs.readFileSync(process.env.VR_MF_REFERENCE,'utf8')).sets,rows=[];
for(const [i,t] of takes.entries()){
 const floor=['Bodyguard','Atten'].includes(t.set),dur=Math.max(t.M.durationSeconds,t.F.durationSeconds);
 await p.evaluate(({i,name})=>{if(i){game.open();select('Change scene')}select(name);select('Watch')},{i,name:t.set});
 if(i){
  if(i===5||i===2||i===3){
   for(let j=0;j<4;j++){
    await p.evaluate(()=>{for(let n=0;n<4;n++)clock(.02)});
    await save('transition'+i+'-'+j,[1.2,1.32,-1.6,0,1,2.1]);
   }
  }
  await p.evaluate(()=>{for(let f=0;f<14;f++)clock(.03);game.open();select('Restart take')});
 }
 for(let j=0;j<5;j++){
  const tick=await p.evaluate(({j,dur})=>{
    const dt=(dur/4-(j===4?.00001:0)),n=Math.ceil(dt*30);
    const start=performance.now();
    if(j)for(let k=0;k<n;k++)clock(dt/n);
    return (performance.now()-start)/n;
  },{j,dur});
  await save('sample'+j+'-'+t.set,floor?[1.65,1.1,-1.1,0,.88,1.24]:[j%2?-1:1,1.75,.32,0,1.18,3.2]);
  const gaps=await p.evaluate(f=>check(f),floor);
  rows.push([t.set,j*25,...gaps.flat(),tick.toFixed(3)]);
 }
 console.log(t.set,rows.slice(-5).map(r=>Math.min(r[2],r[5])).join(','),Math.min(...rows.slice(-5).flatMap(r=>[r[4],r[7]])));
 fs.writeFileSync(pathLib.join(output,'checks.csv'),['set,percent,Mgap,Mlow,Mcover,Fgap,Flow,Fcover,tick',...rows].join('\n'));
}
assert.equal(rows.length,100);
for(const row of rows){
 const clearance=Math.min(row[2],row[4],row[5],row[7]);
 assert.ok(Math.abs(clearance)<.01,row.join(','));
}
await p.evaluate(()=>{game.open();select('Leave set');for(let i=0;i<90;i++)clock(1/60)});
await save('return',[0,1.24,-2.8,0,.93,1.4]);
assert.deepEqual(errors,[]);
console.log('Passed 100 shared support checks');
}finally{await browser.close()}
})().catch(e=>{console.log(e.stack.slice(0,800));process.exitCode=1})
