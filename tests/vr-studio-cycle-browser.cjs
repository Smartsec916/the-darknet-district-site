// Run from the project root with the VR_STUDIO_MODELS directory and optional VR_STUDIO_ARCHIVE.
// The isolated browser loads actual room geometry and packs, with no remote traffic.
const assert=require('node:assert/strict');
const assets=process.env.VR_TEST_GAME_ROOT||'void-runner';
const fs=require('node:fs');

const {chromium}=require('playwright'),{unscramble}=require('../tools/assets/build-pages.cjs');
(async()=>{
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
try{
const p=await browser.newPage({viewport:{width:600,height:400}});
const errors=[];
p.on('pageerror',e=>errors.push(e.message));
p.on('console',m=>{if(m.type()==='error'||m.text().startsWith('QA'))console.log(m.text().slice(0,900))});
await p.route('**/*',r=>{
const path=new URL(r.request().url()).pathname;
if(path==='/')return r.fulfill({contentType:'text/html',body:'<canvas width="600" height="400"></canvas>'});
if(path==='/meshopt_decoder.js')return r.fulfill({path:assets+'/vendor/meshopt_decoder-1.3.0.js'});
if(/^\/assets\/models\/studio\/[\w-]+\.vrpak$/.test(path))return r.fulfill({body:unscramble(fs.readFileSync(process.env.VR_STUDIO_MODELS+'/'+path.split('/').pop()))});
if(path.startsWith('/assets/')&&fs.existsSync(assets+path))return r.fulfill({path:assets+path});
console.log('miss',path);return r.abort();
});
await p.goto('http://localhost/');
for(const file of ['vendor/babylon-8.26.0','vendor/babylonjs-loaders-8.26.0.min','vr-suite-room','vr-suite-environments','vr-studio-script','vr-studio-idle','vr-studio'])await p.addScriptTag({content:fs.readFileSync('void-runner/'+file+'.js','utf8')});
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
Math.random=S.idle.rng(203);const game=S.mount(k,(prompt,options)=>window.opts=options,()=>{},()=>{});
const actors=[1,2].map(i=>scene.getTransformNodeByName('studio-cast-'+i));
const clock=dt=>ticks.forEach(fn=>fn(dt,performance.now()/1000));
const select=name=>{const o=opts.find(r=>r[0]===name);if(!o)throw Error(name+' '+opts.map(r=>r[0]));window.opts=[];o[1]()};

const op=scene.getTransformNodeByName('studio-camera-operator'),camRig=scene.getTransformNodeByName('studio-tripod');
const home=op.position.clone(),yaw=op.rotation.y;
const joint=(n,key)=>n.getDescendants().find(j=>j.name.endsWith('Set_'+key));
const position=n=>n.computeWorldMatrix(true).getTranslation();
const mesh=camRig.getChildMeshes().find(m=>m.getTotalVertices()>0);
const verts=mesh.getVerticesData('position'),matrix=mesh.computeWorldMatrix(true);
function gap(side){
 const hand=position(joint(op,side+'Index'));
 let d=Infinity;
 for(let i=0;i<verts.length;i+=3){const pt=V.TransformCoordinates(V.FromArray(verts,i),matrix);if(V.Distance(hand,pt)<d){d=V.Distance(hand,pt);}}
 return d;
}
const surface=S.bedSurface(parent),checked=new Set();
function contact(n){
 let floor=Infinity,bed=Infinity;
 for(const m of n.getChildMeshes()){
  if(!m.skeleton)continue;
  const a=m.getPositionData(true,true),mat=m.computeWorldMatrix(true).m;
  for(let j=0;j<a.length;j+=3){
   const y=mat[1]*a[j]+mat[5]*a[j+1]+mat[9]*a[j+2]+mat[13];
   floor=Math.min(floor,y);
   if(y>1.1)continue;
   const x=mat[0]*a[j]+mat[4]*a[j+1]+mat[8]*a[j+2]+mat[12],z=mat[2]*a[j]+mat[6]*a[j+1]+mat[10]*a[j+2]+mat[14];
   if(Math.hypot(x-1.76,z-1.72)<.225)bed=Math.min(bed,y-.51);
   if(z>2.3&&y-surface(x,z)<bed){bed=y-surface(x,z);}
  }
 }
 return [+floor.toFixed(3),+bed.toFixed(3)];
}
let worstHand=0,worstSeat=0,worstFloor=0,cycles=0,rolling=false,drift=0,sep=10,angle=0,seconds=0;
const seen=new Set(),states=new Set(),heights=[],timings=[];
// Measure lateral separation in each walker's own frame, including turns.
const gait=[op,...actors].map(n=>({n,steps:0,widths:[],knees:[],slip:[],turns:[],yaw:n.rotation.y}));
for(let i=0;i<12600;i++){
 const t=performance.now();clock(1/30);timings.push(performance.now()-t);
 const {recording,discussion,operator}=game.blocking;
 for(const [index,g] of gait.entries()){
  const diff=g.n.rotation.y-g.yaw;
  const rate=Math.abs(Math.atan2(Math.sin(diff),Math.cos(diff)))*30;
  g.turns.push(rate);g.yaw=g.n.rotation.y;
  const moving=index?game.idle.actors[index-1].walk>.92:operator==='walking';
  g.steps=moving?g.steps+1:0;
  if(g.steps<14||recording)continue;
  // At least one foot should stay put through most of each stride.
  const feet=['LFoot','RFoot'].map(key=>position(joint(g.n,key)));
  if(g.steps>14&&g.feet)g.slip.push(Math.min(...feet.map((p,j)=>Math.hypot(p.x-g.feet[j].x,p.z-g.feet[j].z))));
  g.feet=feet;
  const right=new V(Math.cos(g.n.rotation.y),0,-Math.sin(g.n.rotation.y));
  const gapAt=key=>V.Dot(position(joint(g.n,'R'+key)).subtract(position(joint(g.n,'L'+key))),right);
  g.widths.push(gapAt('Foot'));g.knees.push(gapAt('Knee'));
 }
 if(recording){
  drift=Math.max(drift,V.Distance(home,op.position));
  angle=Math.max(angle,Math.abs(Math.sin(op.rotation.y-yaw)));
  if(!rolling)worstHand=Math.max(worstHand,gap('L'),gap('R'));
  seconds+=1/30;
 }
 if(!recording&&rolling)cycles++;
 rolling=recording;
 sep=Math.min(sep,V.Distance(...actors.map(a=>a.position)));
 if(i%120===0||i===1){scene.render();if(i===1)await scene.whenReadyAsync();}
 if(i%120===0&&(!checked.has(discussion)||discussion.startsWith('bed'))&&game.idle.actors.every(a=>!a.target&&a.walk<.001&&game.idle.state.now-a.settledAt>1.5)){
  for(const a of game.idle.actors){
   const [floor,gap]=contact(actors[a.index-1]);
   if(a.sit&&Math.abs(gap)>.015)console.log('QA seat',discussion,gap);
   if(a.sit)worstSeat=Math.max(worstSeat,Math.abs(gap));
   if(!a.seat?.bed)worstFloor=Math.max(worstFloor,Math.abs(floor));
  }
  checked.add(discussion);
 }
 if(i%30===0){
  const pair=game.idle.actors;
  if(pair.every(a=>!a.target)&&!seen.has(discussion)){
   console.log('QA',i/30,discussion,operator,JSON.stringify(pair.map(a=>[a.state,a.x,a.z])));
   seen.add(discussion);
  }
  for(const a of pair){
   states.add(a.state);
   if(a.sit&&a.seat?.bed)heights.push(position(joint(actors[a.index-1],'Root')).y);
  }
 }
}
for(const {n,widths,knees,slip,turns} of gait){
 console.log('QA peak',n.name,Math.max(...turns));
 if(!(Math.max(...turns)<=3.31))throw Error('Abrupt heading change: '+n.name);
 const planted=slip.filter(d=>d<.005).length/slip.length;
 console.log('QA planted',n.name,planted);
 if(!(planted>(n===op?.7:.94)))throw Error('Excessive foot sliding: '+n.name);
 console.log('QA gait',n.name,widths.length,Math.min(...widths),Math.max(...widths),Math.min(...knees),Math.max(...knees));
 if(widths.length<30||widths.some(w=>!(w>.09&&w<.18))||knees.some(w=>!(w>.09&&w<.22)))throw Error('Walking stance: '+n.name);
}
timings.sort((a,b)=>a-b);
console.log('QA results',JSON.stringify({cycles,worstHand,worstSeat,worstFloor,seconds,drift,angle,sep,heights:heights.slice(-6),states:[...states],p95:timings[Math.floor(timings.length*.95)]}));
Object.assign(window,{game,select,clock,op,home,gap,scene});
if(checked.size<6||cycles<2||drift>.001||angle>.01||sep<.77||!heights.length||worstHand>.026||worstSeat>.035||worstFloor>.015)throw Error('blocking failed');

});
if(process.env.VR_STUDIO_ARCHIVE){
 const choice=p.waitForEvent('filechooser');
 await p.evaluate(()=>{
  for(let i=0;i<1800&&game.state.phase!=='idle';i++)clock(1/30);
  game.open();
  for(let i=0;i<1200&&!window.opts?.length;i++)clock(1/30);
  select('Paired takes');select('Import M/F ZIP');
 });
 await (await choice).setFiles(process.env.VR_STUDIO_ARCHIVE);
 await p.waitForFunction(()=>window.opts?.some(r=>r[0]==='Bodyguard'));
 await p.evaluate(()=>{
  select('Bodyguard');select('Watch');
  for(let i=0;i<450;i++){
   clock(1/30);
   if(game.blocking.recording&&BABYLON.Vector3.Distance(home,op.position)>.001)throw Error('paired drift');
  }
  scene.render();
  if(!game.blocking.recording||Math.max(gap('L'),gap('R'))>.026)throw Error('paired startup');
  game.open();select('Restart take');
  for(let i=0;i<60;i++)clock(1/30);
  game.open();select('Leave set');
  clock(1/30);
  if(game.blocking.recording)throw Error('paired exit');
  console.log('QA paired start, restart and exit passed');
 });
}
assert.deepEqual(errors,[]);
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
