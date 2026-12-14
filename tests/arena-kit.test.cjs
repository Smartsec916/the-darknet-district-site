const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const {parseGlb,accessor,ready}=require('../tools/assets/glb-lib.cjs');
const pit=require('../void-runner/modules.js').TYPES['fight-pit'];

test('the Underground fabrication fits the existing pit and leaves the south gate and centre open',async()=>{
 await ready;
 const file=fs.readFileSync('void-runner/assets/models/district/arena.glb');
 assert.ok(file.length<1024*1024);
 const kit=parseGlb(file),[mesh]=kit.json.meshes;
 assert.equal(kit.json.meshes.length,1);
 assert.equal(mesh.primitives.length,1);
 assert.ok(!kit.json.images?.length);
 const [part]=mesh.primitives;
 const p=accessor(kit,part.attributes.POSITION);
 assert.equal(accessor(kit,part.attributes.COLOR_0).def.count,p.def.count);
 assert.ok(accessor(kit,part.indices).def.count<=18500*3);
 const south=pit.furn.find(f=>f[5]==='fence-s2'),gate=south[0];
 const zones=new Set();
 for(let i=0;i<p.values.length;i+=3){
  const x=-p.values[i],y=p.values[i+1],z=p.values[i+2];
  assert.ok(Math.max(Math.abs(x),Math.abs(z))<4&&y>=-.001&&y<=pit.ceil);
  if(y<2.2){
   assert.ok(Math.abs(x)>=gate-.001||z>south[3]+.1,'gate obstruction '+[x,y,z]);
   assert.ok(Math.max(Math.abs(x),Math.abs(z))>1.16,'ring obstruction '+[x,y,z]);
  }
  if(y>2.7&&Math.abs(x)<2)zones.add('truss');
  if(x<-3.1&&z>0&&y<1)zones.add('terrace');
  if(x>2.8&&z>1.4&&y<2.1)zones.add('counter');
 }
 assert.equal(zones.size,3);
});
