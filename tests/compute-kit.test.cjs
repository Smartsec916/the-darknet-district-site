const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const {parseGlb,accessor,ready}=require('../tools/assets/glb-lib.cjs');
const room=require('../void-runner/modules.js').TYPES['server-room'];

test('Data centre keeps both aisles, monitor glass and the core tag clear',async()=>{
 await ready;
 const bytes=fs.readFileSync('void-runner/assets/models/district/compute.glb');
 assert.ok(bytes.length<640*1024);
 const kit=parseGlb(bytes);
 assert.equal(kit.json.meshes.length,1);
 assert.ok(!kit.json.images?.length);
 const [mesh]=kit.json.meshes;
 assert.equal(mesh.primitives.length,1);
 const [part]=mesh.primitives,p=accessor(kit,part.attributes.POSITION);
 assert.equal(accessor(kit,part.attributes.COLOR_0).def.count,p.def.count);
 assert.ok(accessor(kit,part.indices).def.count<=15000*3);
 const {rack,core,rows}=room.plan;
 const fx=rows[core.row][0],fz=rack.z0+(core.i+.5)*rack.w;
 const seen=new Set();
 for(let i=0;i<p.values.length;i+=3){
  const x=-p.values[i],y=p.values[i+1],z=p.values[i+2];
  assert.ok(y>=-.001&&y<=room.ceil);
  const found=room.furn.find(([a,b,c,d,h,name])=>{
   // Handle throws and overhead loom bends sit within the existing collision clearance.
   const pad=name.startsWith('rack-row') ? .112 : .045;
   return x>=a-pad&&x<=b+pad&&z>=c-pad&&z<=d+pad;
  });
  assert.ok(found,'unexpected protrusion '+[x,y,z]);
  seen.add(found[5]);
  if(Math.abs(y-1.92)<.039&&Math.abs(z-fz)<.15)assert.ok(x>=fx-.011||x<fx-1);
  if(Math.abs(y-1.12)<.161&&[1.75,2.45].some(mx=>Math.abs(x-mx)<.285)&&z<-3.3)assert.ok(z< -3.7305);
 }
 assert.deepEqual([...seen].sort(),['console','crac','rack-row-0','rack-row-1','rack-row-2']);
});
