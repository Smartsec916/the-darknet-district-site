const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const {parseGlb,accessor,ready}=require('../tools/assets/glb-lib.cjs');
const {TYPES}=require('../void-runner/modules.js');

for(const [asset,type,max] of [['contractor','shop-back',12000],['service-bay','maint-corridor',6000]]){
 test(asset+' leaves the live display, entrances and central aisle unobstructed',async()=>{
  await ready;
  const bytes=fs.readFileSync('void-runner/assets/models/district/'+asset+'.glb');
  assert.ok(bytes.length<512*1024);
  const kit=parseGlb(bytes),room=TYPES[type];
  assert.equal(kit.json.meshes.length,1);
  const [mesh]=kit.json.meshes;
  assert.equal(mesh.primitives.length,1);
  const [part]=mesh.primitives,p=accessor(kit,part.attributes.POSITION);
  assert.equal(accessor(kit,part.attributes.COLOR_0).def.count,p.def.count);
  assert.ok(accessor(kit,part.indices).def.count<=max*3);
  assert.ok(!kit.json.images?.length);
  for(let i=0;i<p.values.length;i+=3){
   const x=-p.values[i],y=p.values[i+1],z=p.values[i+2];
   assert.ok(y>=-.001&&y<=room.ceil);
   if(type==='shop-back'){
    const matched=room.furn.some(([a,b,c,d])=>x>=a-.00301&&x<=b+.00301&&z>=c-.00301&&z<=d+.00301);
    const dolly=x>=2.29&&x<2.71&&z>-.93&&z<-.47;
    assert.ok(matched||dolly,'out of bounds '+[x,y,z]);
    if(z<0&&Math.abs(x-1.8)<.26&&Math.abs(y-1.12)<.155)assert.ok(z<-2.763);
   }else{
    assert.ok(Math.abs(x)>.255&&Math.abs(x)<.91&&Math.abs(z)<2.91);
    if(x<0&&Math.abs(y-1.625)<.026&&z>=-2.2&&z<=-2)assert.ok(x<-.716);
   }
  }
 });
}
