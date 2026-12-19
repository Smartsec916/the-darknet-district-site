const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const G=require('../void-runner/guide-route'),M=require('../void-runner/modules'),A=require('../void-runner/character-appearance');
require('../void-runner/wardrobe-layers');
test('wardrobe slots stay independent for every live look and reject overlapping pieces',()=>{
 for(const [id,l] of Object.entries(A.CATALOG.looks)){
  if(!l.street)continue;
  const a=A.defaults(id);
  assert.deepEqual(A.options(a).layers.filter(k=>!A.CATALOG.accessories[k].source).sort(),Object.keys(globalThis.VoidWardrobeLayers).sort());
  for(const wear of ['wear-aegis','wear-rider'])for(const hair of ['locks-knot','locks-sweep']){
   const combo={...a,accessories:[wear,hair]};
   assert.ok(A.validate(combo));
   assert.deepEqual(A.normalize(combo),combo);
  }
  for(const accessories of [['wear-aegis','wear-rider'],['locks-sweep','locks-knot']])assert.ok(!A.validate({...a,accessories}));
 }
});
test('every original is available in both slots on every figure',()=>{
 const sources=Object.entries(A.CATALOG.looks).filter(([,l])=>l.street&&l.variant==='orig');
 assert.equal(sources.length,22);
 for(const [id,l] of sources){
  const [vertices,count,runs]=globalThis.VoidWardrobeCuts[l.model];
  assert.ok(vertices>0);
  assert.equal(Buffer.from(runs,'base64').reduce((n,b)=>n+(b>>2)+1,0),count);
  for(const [source] of sources)for(const slot of ['wear','locks']){
   const item=slot+'-'+source;
   assert.equal(A.CATALOG.accessories[item].source,source);
   assert.equal(A.CATALOG.accessories[item].slot,slot);
   assert.ok(A.validate({...A.defaults(id),accessories:[item]}));
   assert.ok(!A.validate({...A.defaults(id),accessories:[item,slot==='wear'?'wear-rider':'locks-knot']}));
  }
 }
});
test('Blackrock access panel keeps a cue at the lobby threshold while a corner still hides the goal marker',()=>{
 const src=fs.readFileSync(require.resolve('../void-runner/main-story'),'utf8');
 const loc=Function('return '+src.match(/const FACILITY_LOC=(.*);/)[1])();
 const L=M.layout({loc,id:'facility',mission:'m009-ghost-in-the-network'},null,{offset:[0,0]});
 const graph=G.graphFor('facility',null,L),[x,,z]=L.interactions.find(i=>i.ap==='facility/servers.s1').position;
 const door=L.cluster.doors.find(d=>d.panelDoor);
 assert.ok(door);
 assert.equal(M.doorWanted(door,{x,z:z+.4},[],2.2),false);
 assert.equal(M.doorWanted(door,{x:door.x,z:z+.6},[],2.2,undefined,true),false);
 for(const dz of [-1,1])assert.equal(M.doorWanted(door,{x:door.x,z:door.z+dz},[],2.2),true);
 assert.equal(M.doorWanted(door,{x:door.x,z:door.z},[],2.2,undefined,true),true);
 assert.equal(M.doorWanted({...door,panelDoor:false},{x,z:z+.4},[],2.2),true);
 for(const fps of [30,60,120]){
  const f=G.follower();
  for(let j=0;j<=2*fps;j++){
   const o=f.update({player:{x:21,z:28+2*j/fps},goal:{x,z},graph,solids:L.solids,dt:1/fps});
   if(j>=fps&&!o.final)assert.ok(o.alpha>.5);
  }
 }
});
test('rendered heading catches up at a right turn past a two metre obstacle',()=>{
 const f=G.follower(),solids=[{position:[0,1,0],size:[2,2,2]}];
 for(let i=0;i<=30;i++)f.update({player:{x:-3+1.56*i/30,z:-1.44*i/30},solids,goal:{x:3,z:0},dt:1/60});
 assert.ok(Math.abs(f.last.bearing-Math.PI/2)<5*Math.PI/180);
});
