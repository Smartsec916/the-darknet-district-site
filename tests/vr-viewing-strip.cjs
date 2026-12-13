// Start from the pod, leave through its interactive hatch and dismiss the first-visit key map.
module.exports=async function reachViewingStrip(page){
 // The pod now opens through its actual hatch. Move to the VR room only after the exit animation.
 await page.evaluate(()=>Object.assign(walker,{yaw:VoidDistrictArea.POD_VIEW.hatch,pitch:0}));
 const exit=await page.waitForFunction(()=>{
  for(let y=8;y<innerHeight;y+=20)for(let x=8;x<innerWidth;x+=20){
   const hit=VoidNeoChinatown.podPick(x,y);
   if(hit?.kind==='exit'&&hit.distance<4)return [x,y];
  }
 },null,{polling:400,timeout:30000});
 await page.mouse.click(...await exit.jsonValue());
 await page.waitForFunction(()=>mode==='walking'&&!state.story.flags.podWakePending);
 await page.waitForFunction(()=>VoidKeyMapUI.open||state.story.flags.keymapSeen,null,{timeout:8000});
 if(await page.evaluate(()=>VoidKeyMapUI.open)){
  await page.keyboard.press('k');
  await page.waitForFunction(()=>!VoidKeyMapUI.open);
 }
 await page.evaluate(()=>{
  const [x,z]=VoidNeoChinatown.toWorld(-5.91,36);
  Object.assign(walker,{x,z,yaw:Math.PI/2,pitch:.2});
 });
 await page.waitForFunction(()=>{
  const prompt=document.getElementById('walking-interact');
  return mode==='walking'&&!prompt.disabled&&prompt.textContent.includes('ACCESS VR EXPERIENCES');
 },null,{timeout:15000});
};
