const test=require('node:test'),assert=require('node:assert/strict');
const {readFileSync}=require('node:fs'),{join}=require('node:path');
const {parseGlb,accessor,ready}=require('../tools/assets/glb-lib.cjs');
const story=require('../void-runner/quay-story-freight.js');

test('M014 freight leaves cab, edge rails and the other delivery clear',async()=>{
 await ready;
 for(const [id,min,max] of [['quay-wafer',4.5,9.2],['quay-loam',9.8,14.2]]){
  const bytes=readFileSync(join(__dirname,'../void-runner/assets/models/low-quay',id+'.glb'));
  assert(bytes.length<500000);
  const model=parseGlb(bytes);
  assert.equal(model.json.meshes.length,1);
  assert.ok(!model.json.images?.length);
  const [{primitives}]=model.json.meshes;
  assert.equal(primitives.length,1);
  const [part]=primitives,p=accessor(model,part.attributes.POSITION);
  assert.equal(accessor(model,part.attributes.COLOR_0).def.count,p.def.count);
  assert.ok(accessor(model,part.indices).def.count<=10500*3);
  let low=Infinity;
  for(let i=0;i<p.values.length;i+=3){
   const x=p.values[i],y=p.values[i+1],z=-p.values[i+2];
   assert.ok(Math.abs(x)<1.19&&z>=min&&z<=max&&y<2.9);
   low=Math.min(y,low);
  }
  assert.ok(Math.abs(low-1.26)<.002);
 }
});

test('M014 keeps fallback loads until ready and respects Venn, Syn-7 and repeat dispatch',t=>{
 const all=[],listeners=new Set(),requests=[],ready=new Map(),disposed=[];
 class Node{
  constructor(name){this.name=name;this.position={set:(x,y,z)=>Object.assign(this.position,{x,y,z})};this.rotation={};this.enabled=true;this.onDisposeObservable={addOnce:f=>disposed.push(f)};all.push(this);}
  setEnabled(v){this.enabled=v;}
  getChildMeshes(){return all.filter(m=>m.parent===this);}
  isDisposed(){return false;}
  dispose(){}
  drawText(){}
 }
 const build=name=>new Node(name);
 const b={TransformNode:Node,PBRMaterial:Node,Color3:Node,DynamicTexture:Node,MeshBuilder:{CreatePlane:build,CreateBox:build,CreateCylinder:build}};
 const assets={container:k=>ready.get(k),onLoaded:f=>{listeners.add(f);return()=>listeners.delete(f);},
  requestModel:k=>requests.push(k),instance:(k,p)=>{const n=build(k);n.parent=p;return n;}};
 for(const key of ['BABYLON','VoidAssets']){
  const original=Object.getOwnPropertyDescriptor(globalThis,key);
  t.after(()=>{if(original)Object.defineProperty(globalThis,key,original);else delete globalThis[key];});
 }
 Object.assign(globalThis,{BABYLON:b,VoidAssets:assets});
 const paint=story.cargo({},build('deck')),node=k=>all.find(m=>m.name===k);
 const load=k=>{ready.set(k,{materials:[],meshes:[{getTotalVertices:()=>3}]});for(const f of listeners)f(k,true);};
 paint('empty');assert.deepEqual(requests,[]);
 paint('loading');assert.deepEqual(requests,['quay:quay-wafer']);
 paint('full');paint('driving');
 assert.equal(requests.length,2);assert.equal(node('sealed-loam-canister').enabled,true);
 load(requests[0]);assert.equal(node('gallium-wafer-case').enabled,false);
 assert.ok(-4.5+node('electronics-half').position.z < -4.75);
 paint('electronics');load(requests[1]);
 assert.equal(node(requests[1]).parent.enabled,false);assert.equal(node(requests[0]).parent.enabled,true);
 assert.equal(all.filter(n=>n.name==='keep-alive'&&n.enabled).length,6);
 paint('done');assert.equal(node(requests[0]).parent.enabled,false);
 paint('manifest');assert.equal(node('quay-manifest-pallets').enabled,true);
 assert.equal(node(requests[0]).parent.enabled,false);assert.equal(node(requests[1]).parent.enabled,false);
 // A failed stream leaves the handling label and fallback models in place.
 ready.clear();
 const alt=story.cargo({},build('spare'));
 alt('full');
 for(const id of requests.slice(2))for(const f of listeners)f(id,false);
 for(const name of ['gallium-wafer-case','sealed-loam-canister','keep-alive']){
  const part=all.filter(m=>m.name===name).at(-1);
  assert.ok(part.enabled&&part.parent.enabled);
 }
 for(const f of disposed)f();
 assert.equal(listeners.size,0);
});

test('West Quay truck preserves axle centres, tread radius, lamp materials and steering pivots',async()=>{
 await ready;
 const bytes=readFileSync(join(__dirname,'../void-runner/assets/models/vehicles/low-quay-freight-rig.glb'));
 assert.ok(bytes.length<600000);
 const glb=parseGlb(bytes),{nodes,meshes,materials}=glb.json,node=k=>nodes.find(n=>n.name===k);
 const close=(x,y)=>assert.ok(Math.abs(x-y)<.001);
 for(const [side,x] of [['L',1.125],['R',-1.125]]){
  const front=node('steer_F'+side);
  assert.ok(front.children.includes(nodes.indexOf(node('wheel_F'+side))));
  for(const [name,z] of [['F',2.55],['R',-2.55],['R2',-3.67]]){
   const hub=node('wheel_'+name+side),pivot=name==='F'?front:hub;
   const [a,h,b]=pivot.translation;
   close(a,x);close(h,.55);close(b,z);
   const tire=meshes[hub.mesh].primitives.find(p=>materials[p.material].name==='rubber');
   const {min,max}=accessor(glb,tire.attributes.POSITION).def;
   close(min[1],-.55);close(max[1],.55);
  }
 }
 for(const mat of materials)if(!mat.name.startsWith('lamp_'))assert.ok(!mat.emissiveFactor?.some(n=>n>0));
 const mesh=meshes[node('body').mesh];
 assert.ok(mesh.primitives.reduce((n,p)=>n+accessor(glb,p.indices).def.count,0)<=6500*3);
});
