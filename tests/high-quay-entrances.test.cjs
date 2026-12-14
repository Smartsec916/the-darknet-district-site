const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
function streets(quality="medium"){
 const ctx={VoidGraphics:{quality},
  VoidCorporateActors:{buildRobot:()=>({root:{position:{}}})},
  VoidMadeNPCs:{fileOf:id=>id},VoidAssets:{loadContainer:()=>new Promise(()=>{})}
 };
 vm.runInNewContext(fs.readFileSync(require.resolve('../void-runner/high-quay.js'),'utf8'),ctx);
 const city=ctx.VoidHighQuay,boxes=[],lights=[];
 const B={Color3:{FromHexString:()=>({toLinearSpace(){}})},MeshBuilder:{CreateCylinder:()=>({position:{set(){}}})}};
 city.art(city.city,{},{
  B,scene:{},world:{onDisposeObservable:{addOnce(){}}},box:(...args)=>boxes.push(args),practical:(...args)=>lights.push(args),
  material:name=>name,sign(){},lamp(){},shaped(){},steel:{},concrete:'concrete',amber:'amber',glass:'glass',dark:'dark'
 });
 return {city,boxes,lights};
}
test('apartment doors and readers are visible from the south, without generic glazing over active frontages',()=>{
 const {city,boxes}=streets();
 for(const d of [...city.addresses,...city.businesses]){
  const blocked=boxes.filter(([m,x,,z])=>m==='recessed-lobby'&&x===d.x&&Math.abs(z-d.z)<1);
  assert.equal(blocked.length,0,d.name);
 }
 for(const d of city.addresses){
  for(const dx of [0,.85]){
   const blocked=boxes.filter(([,x,y,z,w,h,depth])=>Math.abs(x-d.x-dx)<w/2&&Math.abs(y-1.42)<h/2&&z-depth/2<d.z-.08&&z+depth/2>d.z-3);
   assert.equal(blocked.length,0,d.name+' sightline '+dx);
  }
 }
});
test('each crossing light faces a resident and both cable ends land inside tower walls',()=>{
 const {city,boxes,lights}=streets();
 const low=streets('low');
 const spans=boxes.filter(([, , , ,w,h])=>w>30&&h===.048);
 assert.equal(spans.length,2*city.residents.length);
 for(const [,x,,z,w,,,yaw,roll] of spans){
  const length=w/2*Math.cos(roll)*Math.sign(roll);
  const endX=x+length*Math.cos(yaw),endZ=z-length*Math.sin(yaw);
  assert.ok(city.blocks.some(b=>Math.abs(endX-b.x)<b.w/2&&Math.abs(endZ-b.z)<b.d/2));
 }
 for(const p of city.residents){
  const lamp=([x,y,z])=>z<p.z&&y>4&&Math.hypot(x-p.x,z-p.z)<3;
  const key=lights.find(lamp),dim=low.lights.find(lamp);
  assert.ok(key&&dim&&dim[4]>0&&dim[4]<key[4],p.id);
 }
});

for(const [quarter,total] of [['high-quay',3],['low-quay',18]])test(quarter+' uploads every reader, frame and hallway transform before the first slider tick',()=>{
 const B=require('../void-runner/vendor/babylon-8.26.0.js'),A={...require('../void-runner/apartments.js')};
 const engine=new B.NullEngine(),scene=new B.Scene(engine);
 try{
  engine.getCaps().instancedArrays=true;
  const pen=new Proxy({},{get:(o,k)=>o[k]||(()=>pen)});
  engine.createCanvas=()=>({getContext:()=>pen});
  const scope={BABYLON:B,VoidApartments:A,document:{head:{append(){}},body:{append(){}},createElement:()=>({setAttribute(){}})},VoidExplorationData:{locations:{}},setInterval(){},console};
  vm.runInNewContext(fs.readFileSync(require.resolve('../void-runner/apartment-build.js'),'utf8'),scope);
  vm.runInNewContext(fs.readFileSync(require.resolve('../void-runner/apartment-integration.js'),'utf8'),scope);
  const uploaded=new Map();
  const wrap=make=>(...opts)=>{
   const mesh=make(...opts),update=mesh.thinInstanceBufferUpdated;
   mesh.thinInstanceBufferUpdated=function(kind,...args){
    if(kind==='matrix')uploaded.set(mesh.name,mesh.thinInstanceCount);
    return update.call(this,kind,...args);
   };
   return mesh;
  };
  scope.BABYLON=Object.create(B,{MeshBuilder:{value:{CreateBox:wrap(B.MeshBuilder.CreateBox),CreatePlane:wrap(B.MeshBuilder.CreatePlane)}}});
  const kit=A.streetDoorsBuild({scene,parent:new B.TransformNode('street',scene),quality:'medium',quarter,elevation:quarter==='low-quay'?12:0});
  for(const [name,count] of [['ap',total],['ap-scr',total],['jamb',2*total],['head',total]]){
   assert.equal(uploaded.get('aptst-'+name),count,name);
  }
  assert.equal([...uploaded].filter(([name])=>name.startsWith('aptst-view-')).reduce((n,[,v])=>n+v,0),total);
  assert.equal(scene.getMeshByName('aptst-slab-o').isEnabled(),false);
  assert.equal(scene.getMaterialByName('aptst-frame').usePhysicalLightFalloff,quarter==='high-quay');
  kit.dispose();
 }finally{scene.dispose();engine.dispose();}
});
