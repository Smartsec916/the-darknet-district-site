const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const G=require('../void-runner/guide-route'),M=require('../void-runner/modules'),A=require('../void-runner/character-appearance');
require('../void-runner/wardrobe-layers');
test('wardrobe slots stay independent for every live look and reject overlapping pieces',()=>{
 for(const [id,l] of Object.entries(A.CATALOG.looks)){
  if(!l.street)continue;
  const a=A.defaults(id);
  assert.deepEqual(A.options(a).layers.sort(),Object.keys(globalThis.VoidWardrobeLayers).sort());
  for(const wear of ['wear-aegis','wear-rider'])for(const hair of ['locks-knot','locks-sweep']){
   const combo={...a,accessories:[wear,hair]};
   assert.ok(A.validate(combo));
   assert.deepEqual(A.normalize(combo),combo);
  }
  for(const accessories of [['wear-aegis','wear-rider'],['locks-sweep','locks-knot']])assert.ok(!A.validate({...a,accessories}));
 }
});
test('Blackrock access panel keeps a cue at the lobby threshold while a corner still hides the goal marker',()=>{
 const src=fs.readFileSync(require.resolve('../void-runner/main-story'),'utf8');
 const loc=Function('return '+src.match(/const FACILITY_LOC=(.*);/)[1])();
 const L=M.layout({loc,id:'facility',mission:'m009-ghost-in-the-network'},null,{offset:[0,0]});
 const graph=G.graphFor('facility',null,L),[x,,z]=L.interactions.find(i=>i.ap==='facility/servers.s1').position;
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
