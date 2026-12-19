'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),B=require('../void-runner/vendor/babylon-8.26.0.js');
const Q=require('../void-runner/ncz-quarters.js');
const source=fs.readFileSync(require.resolve('../void-runner/ncz-gates.js'),'utf8');

// Execute the actual gate frame, lane-floor creation and material merge, without
// unrelated textures/guards. This proves only the isolated lane floor geometry,
// never ordinary street ground, actor ownership or traversal authorization.
const start=source.indexOf('  function gateFrame(g)'),end=source.indexOf('  const doorList=',start);
const floorLine=source.split('\n').find(l=>l.includes("flat('lane-floor',"));
const mergeLine=source.split('\n').find(l=>l.includes('for(const [m,list] of merge)'));
assert.ok(start>=0&&end>start&&floorLine&&mergeLine);
const buildFloors=new Function('B','scene','parent','Q','quarter','floorM',
 'const nodes=[],merge=new Map();\n'+source.slice(start,end)+
 '\nfor(const g of Q.gatesOf(quarter)){if(!Q.sidesOf(g,quarter).length)continue;'+
 'const F=gateFrame(g),{s,mid,flat}=F,D=s.u1-s.u0;'+
 'for(const l of Q.lanesOf(g.id)){const [a,b]=g.lanes.find(x=>x.id===l.id).v;'+floorLine+'}}\n'+
 mergeLine+'\nreturn nodes.filter(n=>n.material===floorM&&n.name==="gate-static");');
const routes=Q.LANES.filter(l=>{const g=Q.gate(l.gate);return l.kind==='foot'&&!g.shut&&g.ends.lo?.quarter&&g.ends.hi?.quarter&&g.ends.lo.quarter!==g.ends.hi.quarter;})
 .flatMap(l=>['lo','hi'].map(end=>({l,end,g:Q.gate(l.gate)})));
test('native lane-floor matrix covers all inter-quarter foot directions',()=>assert.equal(routes.length,16));
for(const quarter of new Set(routes.map(r=>r.g.ends[r.end].quarter))){
 test('native merged non-pickable gate floor and absent connector ground: '+quarter,()=>{
  const engine=new B.NullEngine(),scene=new B.Scene(engine);
  try{
   const parent=new B.TransformNode('isolated gate floor root',scene),mat=new B.StandardMaterial('exact gate floor',scene);
   const meshes=buildFloors(B,scene,parent,Q,quarter,mat);
   assert.equal(meshes.length,1);
   const floor=meshes[0];floor.computeWorldMatrix(true);
   assert.equal(floor.getScene(),scene);assert.equal(floor.isPickable,false);assert.equal(floor.isDisposed(),false);
   const hitAt=(mesh,x,z)=>new B.Ray(new B.Vector3(x,1,z),new B.Vector3(0,-1,0),2).intersectsMesh(mesh);
   for(const {l,end,g} of routes.filter(r=>r.g.ends[r.end].quarter===quarter)){
    const axis=g.axis,sign=end==='lo'?-1:1,edge=axis==='x'?l.rect[end==='lo'?0:1]:l.rect[end==='lo'?2:3];
    const mid={x:l.mid[0],z:l.mid[1]},inside={...mid,[axis]:edge-sign*.05},outside={...mid,[axis]:edge+sign*.15};
    for(let i=0;i<=8;i++){
     const p={x:mid.x+(inside.x-mid.x)*i/8,z:mid.z+(inside.z-mid.z)*i/8},hit=hitAt(floor,p.x,p.z);
     assert.ok(hit.hit,l.key+' '+end+' missing exact gate-floor triangle at '+JSON.stringify(p));
     assert.equal(hit.pickedMesh,floor);assert.ok(Math.abs(hit.pickedPoint.y-.035)<1e-4);
    }
    // A lane floor may not supply evidence for a point beyond its authored edge.
    // A separate mesh can exist there without becoming the exact gate floor.
    const decoy=B.MeshBuilder.CreateGround('unrelated surface',{width:.1,height:.1},scene);
    decoy.position.set(outside.x,.18,outside.z);decoy.computeWorldMatrix(true);
    assert.ok(hitAt(decoy,outside.x,outside.z).hit);
    assert.equal(hitAt(floor,outside.x,outside.z).hit,false,l.key+' '+end+' isolated floor extended beyond lane');
    decoy.dispose();
   }
  }finally{scene.dispose();engine.dispose();}
 });
}
