'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const C=require('../void-runner/crowd.js');
const A=require('../void-runner/asset-pipeline.js');
const {createIsolatedSceneFactory}=require('../void-runner/ncz-npc-destination.js');
const source=fs.readFileSync(require.resolve('../void-runner/ncz-gates.js'),'utf8');
const helper=source.slice(source.indexOf(' function privateHumanGuardInstance('),source.indexOf(' function build({'));
const spawn=source.slice(source.indexOf('  function spawnGuard(p){'),source.indexOf('  for(const g of Q.gatesOf(quarter))buildGate(g);'));
const looks=['npc-security','fixer-01','communion-tech'];
function fixture({isolated=true,human=true,owns=true,ready=[],failed=[],throws=false,prefer=2}={}){
 const scene={isDisposed:false},parent={},calls=[],available=new Set(ready),failures=new Map(failed.map(l=>['crowd:'+l,'failed']));
 const node=()=>({position:{set(...v){calls.push(['position',...v]);}},rotation:{},metadata:{},getChildMeshes:()=>[]});
 const provider={ownsScene(s){calls.push(['owns',s]);if(throws)throw Error('provider ownership');return owns&&s===scene;},container(id){calls.push(['container',id]);return available.has(id)?{}:null;},instance(id,p){calls.push(['private-instance',id,p]);return node();},requestModel(id,def,s){calls.push(['request',id,def,s]);return Promise.resolve(true);},failed:failures};
 const instance=(id,p)=>{calls.push(['shared-instance',id,p]);return node();};
 const crowd={...C,animate(n,look,clip,options){calls.push(['animate',n,look,clip,options]);return {has:()=>true};},dress(n,look,key,variant){calls.push(['dress',n,look,key,variant]);}};
 const root={VoidCrowd:crowd};
 const fn=new Function('root','scene','parent','instance','isolatedGuardModels','isolatedHumanGuardModels','guardModelProvider','LOOKS','UNIFORM','own','B',helper+'\n'+spawn+'\nreturn spawnGuard;')(root,scene,parent,instance,isolated,human,provider,looks,{},[],{});
 return {fn,scene,parent,calls,provider,available,p:{gate:'east',i:prefer,kind:'private',x:1,z:2,yaw:.3,node:null},failures};
}
test('registered human look descriptors use the same crowd asset registry',()=>{
 for(const l of looks)assert.deepEqual(C.modelDefinition(l),{src:'assets/models/crowd/'+l+'.glb',background:true});
 for(const invalid of ['__proto__','toString','missing-model',null])assert.equal(C.modelDefinition(invalid),null);
});
test('isolated human guard requires explicit opt-in and exact private ownership; never uses shared cache',()=>{
 for(const opts of [{human:false},{owns:false}]){
  const f=fixture(opts);f.fn(f.p);assert.equal(f.p.node,null);assert.equal(f.calls.some(c=>c[0]==='shared-instance'||c[0]==='request'),false);
 }
 const f=fixture({throws:true});assert.throws(()=>f.fn(f.p),/provider ownership/);assert.equal(f.calls.some(c=>c[0]==='shared-instance'),false);
});
test('isolated human guard polls the deterministic preferred look and mounts only from the private provider',()=>{
 const f=fixture();f.fn(f.p);f.fn(f.p);assert.equal(f.p.node,null);
 const requests=f.calls.filter(c=>c[0]==='request');
 assert.equal(requests.length,2);assert.ok(requests.every(c=>c[1]==='crowd:npc-security'&&c[3]===f.scene));assert.deepEqual(requests[0][2],C.modelDefinition('npc-security'));
 f.available.add('crowd:npc-security');f.fn(f.p);
 assert.equal(f.p.node.metadata.crowd,'npc-security');assert.equal(f.p.node.metadata.gateGuard,'east');assert.equal(f.p.node.rotation.y,.3);
 assert.equal(f.calls.filter(c=>c[0]==='private-instance').length,1);assert.equal(f.calls.some(c=>c[0]==='shared-instance'),false);
 assert.equal(f.calls.find(c=>c[0]==='animate')[4].isolated,true);assert.equal(f.calls.find(c=>c[0]==='dress')[4],'navy');
});
test('failed private look moves to the existing next look, not the shared instance callback',()=>{
 const f=fixture({failed:['npc-security'],ready:['crowd:fixer-01']});f.fn(f.p);
 assert.equal(f.p.node.metadata.crowd,'fixer-01');assert.equal(f.calls.find(c=>c[0]==='private-instance')[1],'crowd:fixer-01');
 assert.equal(f.calls.some(c=>c[0]==='request'||c[0]==='shared-instance'),false);
 const ordinary=fixture({isolated:false,owns:false});ordinary.fn(ordinary.p);
 assert.equal(ordinary.p.node.metadata.crowd,'npc-security');assert.equal(ordinary.calls.find(c=>c[0]==='animate')[4].isolated,false);
 assert.equal(ordinary.calls.some(c=>c[0]==='owns'||c[0]==='request'),false);
});
test('factory human guard opt-in cannot bypass the strict private pool prerequisite',()=>{
 const options={B:{Scene:function(){},TransformNode:function(){}},engine:{}};
 assert.throws(()=>createIsolatedSceneFactory({...options,privateHumanGuardModels:true}),/require private guard models/);
 assert.throws(()=>createIsolatedSceneFactory({...options,privateGuardModels:true,privateHumanGuardModels:true}),/strict gate cleanup/);
 assert.equal(typeof createIsolatedSceneFactory({...options,privateGuardModels:true,privateHumanGuardModels:true,requireGateCleanup:true,assets:A}).makeScene,'function');
});
