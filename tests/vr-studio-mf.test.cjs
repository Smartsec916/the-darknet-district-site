const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const S=require('../void-runner/vr-studio.js'),E=require('../void-runner/vr-suite-environments.js');

test('hand beats and gaze vary independently and stop during walks',()=>{
 const pair=S.idle.createPair({seed:39});
 let different=0,eyes=0;
 for(let i=0;i<2400;i++){
  const {one,two}=pair.tick(1/30,{speaker:Math.floor(i/120)%3});
  if(Math.abs(one.gesture-two.gesture)>.25)different++;
  if(Math.abs(one.eyeX-two.eyeX)>.05)eyes++;
  for(const a of [one,two]){
   assert.ok(Math.abs(a.eyeX)<=1&&Math.abs(a.eyeY)<=1);
   if(a.walk>.05)assert.equal(a.gesture,0);
  }
 }
 assert.ok(different>60&&eyes>300);
});

const {VR_STUDIO_MODELS,VR_STUDIO_ARCHIVE,VR_MF_REFERENCE}=process.env;
test('private Set_ rigs follow all manifest checkpoints and restore their original transforms',{
 skip:!(VR_STUDIO_MODELS&&VR_STUDIO_ARCHIVE&&VR_MF_REFERENCE)&&'requires local studio packs, archive and placement JSON'
},async t=>{
 const B=require('../void-runner/vendor/babylon-8.26.0.js'),V=B.Vector3;
 // The bundled UMD loader expects a package name in Node.
 const Module=require('node:module'),original=Module._load;
 try{
  Module._load=function(id,...args){return id==='babylonjs'?B:original.call(this,id,...args);};
  require('../void-runner/vendor/babylonjs-loaders-8.26.0.min.js');
 }finally{Module._load=original;}
 const {unscramble}=require('../tools/assets/build-pages.cjs');
 const engine=new B.NullEngine(),scene=new B.Scene(engine),room=new B.TransformNode('studio',scene);
 global.walker={x:2,y:1.6,z:-1,yaw:0,pitch:0};
 global.walkingLocation=E.plan('studio');
 t.after(()=>{scene.dispose();engine.dispose();delete global.walker;delete global.walkingLocation;});
 const nodes=[null],bodies=[null],hips=[],check=[];
 for(const c of E.studioCast){
  const bytes=unscramble(fs.readFileSync(path.join(VR_STUDIO_MODELS,c.name+'.vrpak')));
  const o=await B.SceneLoader.ImportMeshAsync('','',new Uint8Array(bytes),scene,undefined,'.glb');
  const n=new B.TransformNode(c.name,scene);
  n.parent=room;o.meshes[0].parent=n;n.scaling.setAll(c.scale);
  n.position.set(c.x,0,c.z);n.rotation.y=c.yaw;n.position.y-=n.getHierarchyBoundingVectors(true).min.y;
  nodes.push(n);bodies.push(S.skeleton(B,n,nodes.length-1));
  hips.push(o.transformNodes.find(j=>j.name==='Set_Root'));
  const pos=n.position.clone(),materials=o.meshes.map(m=>m.material);
  const channels=S.rig(B,n,false,bodies.at(-1));
  for(const key of ['blink','gazeX','gazeY','smile','brow'])assert.ok(channels.some(t=>t.name===key),key);
  check.push(()=>{
   assert.equal(n.parent,room);assert.ok(n.position.equals(pos));assert.equal(n.rotation.y,c.yaw);
   assert.ok(n.scaling.equals(new V(c.scale,c.scale,c.scale)));
   o.meshes.forEach((m,i)=>assert.equal(m.material,materials[i]));
  });
 }
 const player=S.stagePlayer({B,scene,parent:room},nodes,bodies);
 const list=await S.pairedTakes(B,new Blob([fs.readFileSync(VR_STUDIO_ARCHIVE)]));
 const ref=JSON.parse(fs.readFileSync(VR_MF_REFERENCE,'utf8'));
 assert.equal(list.length,20);
 for(const take of list){
  assert.ok(take.manual&&take.installedCast);
  const set=ref.sets.find(s=>s.set===take.title);
  assert.equal(take.repeatShort,false);
  if(take.mismatch||take.title==='De')assert.equal(take.loop,false);
  for(const repeat of take.mismatch?[false,true]:[false]){
   take.repeatShort=repeat;
   player.start(take,'watch');
   let now=0;
   for(const r of set.expectedRootX){
    player.tick(r.clockSeconds-now);now=r.clockSeconds;
    assert.equal(nodes[1].parent,nodes[2].parent);
    for(const n of nodes.slice(1))assert.equal(n.position.length()+n.rotation.length(),0);
    const actual=V.Distance(...hips.map(h=>h.computeWorldMatrix(true).getTranslation()))/take.unit;
    if(!take.mismatch||repeat)assert.ok(Math.abs(actual-r.distance)<=2,take.title+' '+r.percent);
   }
   player.suspend(true);player.tick(1);player.suspend(false);
   for(let j=0;j<600;j++)player.tick((60-now)/600);
   const expected=take.poseAt(60),matrix=nodes[1].parent.computeWorldMatrix(true);
   hips.forEach((h,i)=>assert.ok(V.Distance(h.computeWorldMatrix(true).getTranslation(),
    V.TransformCoordinates(expected[i*18],matrix))<1e-4,take.title));
   player.stop();check.forEach(fn=>fn());
  }
 }
});
