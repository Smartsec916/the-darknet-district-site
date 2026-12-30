'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const Native=require('../void-runner/vendor/babylon-8.26.0.js');
const QT=require('../void-runner/ncz-quarters.js'),T=require('../void-runner/road-taxi-rules.js');
const source=fs.readFileSync(require.resolve('../void-runner/neochinatown.js'),'utf8');

// Exercise the actual authored sidewalk emission and quarter culling in an
// isolated fixture. This is not a full city build or a movement authorization.
function pavement(B,scene,QT,parent){
 const slice=(start,end)=>{const a=source.indexOf(start),b=source.indexOf(end,a);assert.ok(a>=0&&b>a);return source.slice(a,b);};
 const edges=slice('    const edges=[','    const shopSigns=');
 const slab=slice('    const slab=','    // Night facades:');
 const loop=slice('    for(const e of edges){const ei=edges.indexOf(e);',"      if(e.street==='pad')continue;");
 const culling=slice('const inCore=(x,z)=>','    const B=root.BABYLON');
 const floors=[],paving={};
 const run=new Function('B','scene','QT','parent','paving','floors',
  'const QK="oldtown",free=false,target=parent,MK={LANE:[0,0,0,0],ALLEY:[0,0,0,0]};'+culling+
  'const add=(mesh,m,p)=>{if(dropped(mesh.name,p)){mesh.dispose();return mesh;}mesh.position.set(...p);mesh.parent=parent;mesh.isPickable=false;floors.push(mesh);return mesh;};'+
  edges+slab+loop+'}}');
 run(B,scene,QT,parent,paving,floors);return floors;
}

test('Old Town freight arrival and safe release stand on authored physical pavement',()=>{
 const engine=new Native.NullEngine(),scene=new Native.Scene(engine);
 try{
  const parent=new Native.TransformNode('isolated Old Town pavement fixture',scene);
  const floors=pavement(Native,scene,QT,parent);
  assert.ok(floors.length>0);
  const hit=(x,z)=>floors.map(mesh=>{mesh.computeWorldMatrix(true);return new Native.Ray(new Native.Vector3(x,1,z),new Native.Vector3(0,-1,0),2).intersectsMesh(mesh);}).filter(h=>h.hit);
  for(const z of [-119.7,-119.9,-120,-120.9]){
   const matches=hit(15.1,z);assert.ok(matches.length>0,'missing authored pavement at '+z);
   assert.ok(matches.every(h=>Math.abs(h.pickedPoint.y-.18)<1e-5));
  }
  assert.equal(hit(15.1,-118.5).length,0,'road centre is not pavement');
  assert.equal(hit(15.1,-121.1).length,0,'outside the south curb is not pavement');
  // A planned arrival point is not a traffic release point, even on pavement.
  const w=T.createTraffic(1,1,'oldtown'),taxi=w.taxis[0],owner={};
  Object.assign(taxi,{x:35,z:-118.5,speed:0,phase:'parked'});
  T.stepWorld(w,.05,null,[],100);
  const token=T.reserveFreightCrossing(w,owner,100);assert.ok(token);
  assert.equal(T.releaseFreightCrossing(w,token,owner,{x:15.1,z:-119.7}),false);
  assert.equal(T.releaseFreightCrossing(w,token,owner,{x:15.1,z:-120}),true);
 }finally{scene.dispose();engine.dispose();}
});
