const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const {parseGlb,accessor,ready}=require('../tools/assets/glb-lib.cjs');
const floor=require('../void-runner/modules.js').TYPES['office-floor'];

test('the Veyra kit fits the three furniture footprints without covering the working displays',async()=>{
 await ready;
 const kit=parseGlb(fs.readFileSync('void-runner/assets/models/district/office.glb'));
 assert.equal(kit.json.meshes.length,1);
 const [part]=kit.json.meshes[0].primitives;
 assert.equal(kit.json.meshes[0].primitives.length,1);
 const p=accessor(kit,part.attributes.POSITION),c=accessor(kit,part.attributes.COLOR_0);
 assert.equal(c.def.count,p.def.count);
 const furniture=floor.furn.filter(f=>['mgr-desk','meet-table','copier'].includes(f[5]));
 const present=new Set();
 for(let i=0;i<p.values.length;i+=3){
  // The game's left-handed GLTF transform reverses X.
  const x=-p.values[i],y=p.values[i+1],z=p.values[i+2];
  const group=furniture.find(([l,r,b,f,h,id])=>{
   // The copier tray sits under the existing exposed sheet.
   const tray=id==='copier'&&y>.56&&y<.6;
   return x>=l-.001&&x<=r+.001&&z>=b-.001&&z<=f+(tray ? .2 : .001);
  });
  assert.ok(group&&y>=-.001,'out of bounds at '+[x,y,z]);
  const id=group[5];present.add(id);
  if(id==='mgr-desk'&&y>=.95&&y<=1.286&&Math.abs(x-4.5)<.28)assert.ok(z>3.528);
  if(id==='copier')assert.ok(y<1.051);
 }
 assert.equal(present.size,3);
});
