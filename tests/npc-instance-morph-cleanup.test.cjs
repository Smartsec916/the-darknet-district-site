// Exact clone morph-manager registry evidence; not GPU texture or complete instance release proof.
const test=require('node:test'),assert=require('node:assert/strict'),A=require('../void-runner/asset-pipeline.js');
function setup(mode='normal'){
 const scene={meshes:[],morphTargetManagers:[],animationGroups:[],skeletons:[]};let fire,disposed=0;
 function manager(kind){const item={name:'same-name',getScene:()=>scene,dispose(){
  if(kind==='own'){disposed++;if(mode==='throw')throw Error('dispose');if(mode==='retain')return;}
  const i=scene.morphTargetManagers.indexOf(item);if(i>=0)scene.morphTargetManagers.splice(i,1);
 }};scene.morphTargetManagers.push(item);return item;}
 const own=manager('own'),unrelated=manager('other'),mesh={morphTargetManager:own,isDisposed:()=>false};
 const other={morphTargetManager:unrelated,isDisposed:()=>false};scene.meshes.push(mesh,other);
 const root={getChildMeshes:()=>[mesh]},owner={getScene:()=>scene,onDisposeObservable:{addOnce(fn){fire=fn;}}};
 let shared=null;
 if(mode==='shared'){shared={morphTargetManager:own,isDisposed:()=>false};scene.meshes.push(shared);}
 if(mode==='instance'){mesh.isAnInstance=true;}
 if(mode==='missing')delete scene.morphTargetManagers;
 if(mode==='unregistered')scene.morphTargetManagers.shift();
 if(mode==='missing-mesh')scene.meshes.shift();
 if(mode==='missing-children')delete root.getChildMeshes;
 const dispose=A.ownInstance({rootNodes:[root],animationGroups:[],skeletons:[]},owner);
 return {scene,owner,own,unrelated,shared,mesh,fire:()=>fire(),dispose,count:()=>disposed};
}
test('owned manager is verified only after exact disposal; same-name manager survives',()=>{
 const s=setup();assert.equal(A.instanceMorphCleanupVerified(s.owner),false);s.fire();
 assert.equal(A.instanceMorphCleanupVerified(s.owner),true);assert.deepEqual(s.scene.morphTargetManagers,[s.unrelated]);
 s.dispose();assert.equal(s.count(),1);
});
test('live external mesh retains the shared manager; loss of shared evidence fails closed',()=>{
 const s=setup('shared');s.fire();assert.equal(s.count(),0);
 assert.equal(A.instanceMorphCleanupVerified(s.owner),true);
 s.scene.morphTargetManagers.splice(s.scene.morphTargetManagers.indexOf(s.own),1);
 assert.equal(A.instanceMorphCleanupVerified(s.owner),false);
});
test('retained or throwing owned manager denies verification',()=>{
 const s=setup('retain');s.fire();assert.equal(A.instanceMorphCleanupVerified(s.owner),false);
 const t=setup('throw');assert.throws(t.fire,/dispose/);assert.equal(A.instanceMorphCleanupVerified(t.owner),false);
});
test('replacement registry cannot hide an original retained manager',()=>{
 const s=setup('retain'),original=s.scene.morphTargetManagers;s.fire();s.scene.morphTargetManagers=[];
 assert.equal(A.instanceMorphCleanupVerified(s.owner),false);original.splice(original.indexOf(s.own),1);
 assert.equal(A.instanceMorphCleanupVerified(s.owner),true);s.scene.morphTargetManagers=[s.own];
 assert.equal(A.instanceMorphCleanupVerified(s.owner),false);
});
test('missing registration, mesh membership, or enumeration cannot certify cleanup',()=>{
 for(const mode of ['missing','unregistered','missing-mesh','missing-children']){
  const s=setup(mode);if(mode==='missing')s.scene.morphTargetManagers=[s.own,s.unrelated];s.fire();
  assert.equal(A.instanceMorphCleanupVerified(s.owner),false);
 }
});
test('instanced mesh managers are not claimed by clone disposal',()=>{
 const s=setup('instance');s.fire();assert.equal(s.count(),0);
 assert.equal(s.scene.morphTargetManagers.includes(s.own),true);
 assert.equal(A.instanceMorphCleanupVerified(s.owner),true);
});
test('known empty model can verify; missing or throwing current registry cannot',()=>{
 const scene={meshes:[],morphTargetManagers:[],animationGroups:[],skeletons:[]};
 const owner={getScene:()=>scene,onDisposeObservable:{addOnce(){}}};
 A.ownInstance({rootNodes:[],animationGroups:[],skeletons:[]},owner)();
 assert.equal(A.instanceMorphCleanupVerified(owner),true);
 Object.defineProperty(scene,'morphTargetManagers',{get(){throw Error('registry');}});
 assert.equal(A.instanceMorphCleanupVerified(owner),false);
 assert.equal(A.instanceMorphCleanupVerified({}),false);
});
test('repeat registration cannot erase an earlier retained clone manager',()=>{
 const s=setup('retain');s.fire();
 A.ownInstance({rootNodes:[],animationGroups:[],skeletons:[]},s.owner)();
 assert.equal(A.instanceMorphCleanupVerified(s.owner),false);
 s.scene.morphTargetManagers.splice(s.scene.morphTargetManagers.indexOf(s.own),1);
 assert.equal(A.instanceMorphCleanupVerified(s.owner),true);
});
