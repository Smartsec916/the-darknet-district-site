// Screen-space review aid. Supply actual game PNGs from matching graphics
// settings, excluding overlays, loading screens and spaceflight views.
'use strict';
const fs=require('node:fs');
function measure({width,height,data}){
  const bins=new Uint32Array(256);
  let samples=0;
  // Exclude the top and bottom HUD and the screen edges.
  for(let y=Math.ceil(height*.2);y<height*.8;y+=3){
    for(let x=Math.ceil(width*.15);x<width*.85;x+=3){
      const i=(y*width+x)*4;
      if(!data[i+3])continue;
      bins[Math.round(.2126*data[i]+.7152*data[i+1]+.0722*data[i+2])]++;
      samples++;
    }
  }
  if(!samples)throw Error('No opaque samples');
  function percentile(f){
    let sum=0;
    for(let i=0;i<bins.length;i++)if((sum+=bins[i])>f*samples)return i;
  }
  return {median:percentile(.5),p90:percentile(.9)};
}
function review(reference,frame){
  // Small compression and rasterization differences are common. Flag both
  // missing midtones and absent highlights for inspection at the camera.
  return frame.median+1<reference.median||frame.p90+2<reference.p90;
}
if(require.main===module){
  const [base,...files]=process.argv.slice(2);
  if(!files.length)throw Error('Supply the reference PNG first, followed by ground-level game views.');
  const {PNG}=require(require.resolve('pngjs',{paths:['work/fidelity',process.cwd()]}));
  const scan=f=>measure(PNG.sync.read(fs.readFileSync(f)));
  const target=scan(base);
  const views=files.map(path=>{
    const readings=scan(path);
    return {path,...readings,inspect:review(target,readings)};
  });
  console.log(JSON.stringify({base,target,views},null,2));
}
module.exports={measure,review};
