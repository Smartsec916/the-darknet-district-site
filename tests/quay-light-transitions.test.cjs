const {test}=require('node:test');
const assert=require('node:assert/strict');
const rail=require('../void-runner/quay-rail-underpass.js');

test('underpass lights preserve the distance fade and resync only at crossings',()=>{
 const lights=[];
 class Vector3{constructor(x,y,z){Object.assign(this,{x,y,z});}normalize(){return this;}}
 class Light{
  constructor(name,position){Object.assign(this,{position,enabled:true,calls:0});lights.push(this);}
  isEnabled(checkParent){assert.equal(checkParent,false);return this.enabled;}
  setEnabled(value){this.calls++;this.enabled=value;}
 }
 const B={Vector3,PointLight:Light,SpotLight:Light,Color3:{Black:()=>0,FromHexString:x=>x}};
 const handle=rail.lighting(B,{}, {},[rail.pad,rail.city],{transitionsOnly:true});
 assert.equal(lights.length,25);
 const {x,z}=lights[0].position;
 for(const distance of [100,16,15,13,11,0,0,11,13,16,17,100,15,null]){
  const player=distance===null?null:{x:x+distance,z};
  const was=lights.map(l=>[l.enabled,l.calls]);handle.tick(player);
  lights.forEach((l,i)=>{
   const d=player?Math.hypot(player.x-l.position.x,player.z-l.position.z):Infinity;
   const fade=Math.min(1,Math.max(0,(16-d)/5));
   assert.equal(l.intensity,12*fade);assert.equal(l.enabled,fade>0);
   assert.equal(l.calls,was[i][1]+Number(was[i][0]!==l.enabled));
  });
 }
});
