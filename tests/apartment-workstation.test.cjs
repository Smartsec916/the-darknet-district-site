const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const B=require('../void-runner/vendor/babylon-8.26.0.js'),A=require('../void-runner/apartments.js');
const src=fs.readFileSync('void-runner/apartment-build.js','utf8');

for(const quality of ['low','medium','high'])test('Apartment 105 workstation, practical lights and disposal on '+quality,async()=>{
 const engine=new B.NullEngine(),scene=new B.Scene(engine);
 try{
  const ctx=new Proxy({},{get:(o,k)=>o[k]||(()=>ctx)});
  engine.createCanvas=()=>({getContext:()=>ctx});
  const scope={BABYLON:B,VoidApartments:{...A},VoidAssets:{},console};
  vm.runInNewContext(src,scope);
  for(const outcome of ['ready','empty','late','offline']){
   let deliver,disposed=false;
   scope.VoidAssets.loadContainer=({src})=>src.endsWith('/workstation.glb')?new Promise(resolve=>{deliver=resolve}):Promise.reject();
   const old=scene.imageProcessingConfiguration.contrast;
   const room=scope.VoidApartments.build({scene,parent:null,quality,def:{part:'flat',style:'luxury'}});
   const task=scene.getLightByName('apt-light-desk');
   assert.ok(task.intensity>0);
   for(const key of ['wall','floor','door','tile']){
    const m=scene.getMaterialByName('apt-'+key);
    assert.equal(m.emissiveColor.toHexString(),'#000000');
    assert.ok(!m.emissiveTexture);
   }
   const base=task.intensity;
   room.lights(false);assert.equal(task.intensity,0);
   room.lights(true);assert.equal(task.intensity,base);
   const count=room.stats().meshes;
   if(outcome==='late')room.dispose();
   const make=()=>B.MeshBuilder.CreateBox('test',{size:.1},scene);
   const model={meshes:[],materials:[],instantiateModelsToScene:()=>({rootNodes:outcome==='empty'?[]:[make()]}),dispose(){disposed=true}};
   deliver(outcome==='offline'?Promise.reject(Error('offline')):model);
   await new Promise(ok=>setImmediate(ok));
   if(outcome!=='late'){
    if(outcome==='ready')assert.ok(room.stats().meshes<count);
    else assert.equal(room.stats().meshes,count);
    room.dispose();
   }
   assert.equal(scene.imageProcessingConfiguration.contrast,old);
   assert.equal(scene.getLightByName('apt-light-desk'),null);
   assert.equal(disposed,outcome!=='offline');
  }
 }finally{engine.dispose()}
});
