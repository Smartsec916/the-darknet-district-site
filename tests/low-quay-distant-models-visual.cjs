// Called by outdoor-visibility-browser.cjs on High with OUTDOOR_COMPARE=1.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
module.exports=async function compareModels(page,dir){
 const scene=await page.evaluate(()=>({
  block:VoidLowQuayClub.east.block,stand:VoidLowQuayCourt.STANDS[0],
  facade:VoidBabylon.scene.meshes.filter(m=>m.name.startsWith('lq-distant-')).map(m=>({material:m.material.name,full:m.parent.getTotalIndices()/3,far:m.getTotalIndices()/3}))
 }));
 assert.equal(scene.facade.length,3);
 const [x0,x1,z0,z1]=scene.block,cx=(x0+x1)/2,cz=(z0+z1)/2;
 async function pose(x,z,tx=cx,tz=cz){
  return page.evaluate(async ({x,z,yaw})=>{
   if(VoidExplorer.blocked(x,z,walkingLocation))throw Error('Blocked visual test position');
   Object.assign(walker,{x,z,yaw,pitch:.11});
   await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
   return VoidBabylon.scene.meshes.find(m=>m.name.startsWith('lq-distant-')).isVisible;
  },{x,z,yaw:Math.atan2(tx-x,tz-z)});
 }
 // Short counterbalanced trials on the upper walkway distinguish the smaller effect from crowd variation.
 const alternating=await page.evaluate(async()=>{
  const s=VoidBabylon.scene,facade=s.meshes.filter(m=>m.name.startsWith('lq-distant-'));
  const normal=facade.map(m=>m.isVisible),results=[];
  if(!normal.every(Boolean))throw Error('Expected the distant facade on the upper walkway');
  async function trial(full){
   facade.forEach((m,i)=>{m.isVisible=!full&&normal[i];m.parent.isVisible=!m.isVisible;});
   let prev=0,count=0;const samples=[];
   await new Promise(done=>{const obs=s.onAfterRenderObservable.add(()=>{
    const t=performance.now();if(count++>=5)samples.push(t-prev);prev=t;
    if(samples.length===18){s.onAfterRenderObservable.remove(obs);done();}
   });});
   return samples;
  }
  try{for(let i=0;i<8;i++){
   const pair={};for(const key of i%2?['branch','full']:['full','branch'])pair[key]=await trial(key==='full');results.push(pair);
  }}finally{facade.forEach((m,i)=>{m.isVisible=normal[i];m.parent.isVisible=!normal[i];});}
  return results;
 });
 const transitions=[];
 for(const [start,end,step] of [[385,449,1],[449,385,-1]]){
  for(let z=start;z!==end+step;z+=step){
   const far=await pose(-7,z);
   if(transitions.at(-1)?.far!==far)transitions.push({z,far});
  }
 }
 assert.deepEqual(transitions.map(t=>t.far),[false,true,false]);
 const shots=[['isolated-facade',19,448,cx,cz],['isolated-stall',-7,365,scene.stand.x,scene.stand.z],['walkway-facade',19,448,cx,cz],['facade-switch',-7,transitions[1].z,cx,cz],['far-stalls',-7,365,scene.stand.x,scene.stand.z],['v1-max',19,448,cx,cz],['stalls-v1-max',-7,365,scene.stand.x,scene.stand.z]];
 const results=[];
 for(const [name,x,z,tx,tz] of shots){
  await pose(x,z,tx,tz);
  const zoomed=name.endsWith('v1-max');
  if(zoomed){
   assert.ok(await page.evaluate(()=>VoidDeviceCamera.start(VoidDeviceV1.restore({}))));
   for(let i=0;i<5;i++){await page.mouse.wheel(0,-125);await page.waitForTimeout(180);}
  }
  const {state,pictures}=await page.evaluate(name=>{
   const s=VoidBabylon.scene,e=s.getEngine(),canvas=e.getRenderingCanvas();
   const facade=s.meshes.filter(m=>m.name.startsWith('lq-distant-')),stalls=s.transformNodes.filter(n=>n.name.startsWith('lq-stall-far-'));
   const state={facade:facade.map(m=>m.isVisible),stalls:stalls.map(n=>n.isEnabled(false)),zoom:VoidZoom.now()};
   function original(full){
    facade.forEach((m,i)=>{m.isVisible=!full&&state.facade[i];m.parent.isVisible=!m.isVisible;});
    stalls.forEach((n,i)=>{const far=!full&&state.stalls[i];n.setEnabled(far);s.getTransformNodeByName(n.name.replace('stall-far-','stall-near-')).setEnabled(!far);});
   }
   function shot(key){
    const originals=[e.drawElementsType,e.drawArraysType],counts={calls:0,triangles:0};
    for(const [i,k] of ['drawElementsType','drawArraysType'].entries())e[k]=function(mode,start,count,instances){
     counts.calls++;if(mode===0)counts.triangles+=Math.floor(count/3)*(instances??1);
     return originals[i].apply(this,arguments);
    };
    try{s.render(false,true);state[key]=counts;return canvas.toDataURL('image/png').split(',')[1];}
    finally{[e.drawElementsType,e.drawArraysType]=originals;}
   }
   // Isolate the target in two extra shots to inspect the shape even when a city block conceals it.
   const isolated=name.startsWith('isolated-'),cam=s.activeCamera,rotation=cam.rotation.clone(),masks=new Map();
   function mask(m){if(!masks.has(m))masks.set(m,m.layerMask);m.layerMask=0;}
   try{
    if(isolated){
     const building=name==='isolated-facade',target=building?facade[0]:s.meshes.find(m=>m.name==='court-stall-west-far-i');
     const keep=building?/^(lowquay:plugplay-facade|lq-distant-)/:/^court-stall-west/;
     for(const m of s.meshes)if(!keep.test(m.name))mask(m);
     cam.setTarget(target.getBoundingInfo().boundingBox.centerWorld);
    }
    const branch=shot('branch');original(true);const pictures={branch,full:shot('full')};
    if(isolated){for(const m of s.meshes)mask(m);pictures.hidden=shot('hidden');}
    return {state,pictures};
   }finally{for(const [m,mask] of masks)m.layerMask=mask;cam.rotation.copyFrom(rotation);original(false);}
  },name);
  if(name.startsWith('isolated-'))assert.notEqual(pictures.full===pictures.hidden,true,'Target must occupy visible pixels in '+name);
  if(zoomed){
   assert.equal(state.zoom,.5);assert.ok(state.facade.every(far=>!far));
   if(name==='stalls-v1-max')assert.ok(state.stalls.every(far=>!far));
   await page.evaluate(()=>VoidDeviceCamera.stop());
  }
  if(name==='far-stalls')assert.ok(state.stalls.every(Boolean));
  if(name==='walkway-facade'||name==='facade-switch')assert.ok(state.facade.every(Boolean));
  for(const [kind,data] of Object.entries(pictures))fs.writeFileSync(path.join(dir,name+'-'+kind+'.png'),Buffer.from(data,'base64'));
  results.push({name,...state});
 }
 fs.writeFileSync(path.join(dir,'visual.json'),JSON.stringify({scene,transitions,results,alternating},null,2));
};
