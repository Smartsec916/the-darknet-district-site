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
 const transitions=[];
 for(const [start,end,step] of [[385,449,1],[449,385,-1]]){
  for(let z=start;z!==end+step;z+=step){
   const far=await pose(-7,z);
   if(transitions.at(-1)?.far!==far)transitions.push({z,far});
  }
 }
 assert.deepEqual(transitions.map(t=>t.far),[false,true,false]);
 const shots=[['walkway-facade',19,448,cx,cz],['facade-switch',-7,transitions[1].z,cx,cz],['far-stalls',-7,365,scene.stand.x,scene.stand.z],['v1-max',19,448,cx,cz]];
 const results=[];
 for(const [name,x,z,tx,tz] of shots){
  await pose(x,z,tx,tz);
  if(name==='v1-max'){
   assert.ok(await page.evaluate(()=>VoidDeviceCamera.start(VoidDeviceV1.restore({}))));
   for(let i=0;i<5;i++){await page.mouse.wheel(0,-125);await page.waitForTimeout(180);}
  }
  const {state,pictures}=await page.evaluate(()=>{
   const s=VoidBabylon.scene,e=s.getEngine(),canvas=e.getRenderingCanvas();
   const facade=s.meshes.filter(m=>m.name.startsWith('lq-distant-')),stalls=s.transformNodes.filter(n=>n.name.startsWith('lq-stall-far-'));
   const state={facade:facade.map(m=>m.isVisible),stalls:stalls.map(n=>n.isEnabled(false)),zoom:VoidZoom.now()};
   function original(full){
    facade.forEach((m,i)=>{m.isVisible=!full&&state.facade[i];m.parent.isVisible=!m.isVisible;});
    stalls.forEach((n,i)=>{const far=!full&&state.stalls[i];n.setEnabled(far);s.getTransformNodeByName(n.name.replace('stall-far-','stall-near-')).setEnabled(!far);});
   }
   function shot(){s.render(false,true);return canvas.toDataURL('image/png').split(',')[1];}
   // Both renders occur in the same browser task, so walkers and the player stay at the same pose.
   try{const branch=shot();original(true);return {state,pictures:{branch,full:shot()}};}finally{original(false);}
  });
  if(name==='v1-max'){assert.equal(state.zoom,.5);assert.ok(state.facade.every(far=>!far));await page.evaluate(()=>VoidDeviceCamera.stop());}
  if(name==='far-stalls')assert.ok(state.stalls.every(Boolean));
  if(name==='walkway-facade'||name==='facade-switch')assert.ok(state.facade.every(Boolean));
  for(const [kind,data] of Object.entries(pictures))fs.writeFileSync(path.join(dir,name+'-'+kind+'.png'),Buffer.from(data,'base64'));
  results.push({name,...state});
 }
 fs.writeFileSync(path.join(dir,'visual.json'),JSON.stringify({scene,transitions,results},null,2));
};
