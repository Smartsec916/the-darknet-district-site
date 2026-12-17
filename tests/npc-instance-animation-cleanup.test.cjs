// Exact per-instance animation/skeleton registry evidence, not GPU or complete instance disposal proof.
const test=require('node:test'),assert=require('node:assert/strict'),A=require('../void-runner/asset-pipeline.js');
function setup(mode='normal'){
 const scene={animationGroups:[],skeletons:[]};let onDispose,stops=0;
 function entry(key,kind){const item={name:'same-name',stop(){stops++;},dispose(){
  if(mode===kind+'-throw')throw Error('dispose');
  if(mode!==kind+'-retain'){const i=scene[key].indexOf(item);if(i>=0)scene[key].splice(i,1);}
 }};scene[key].push(item);return item;}
 const group=entry('animationGroups','group'),skeleton=entry('skeletons','skeleton');
 const unrelatedGroup=entry('animationGroups','other'),unrelatedSkeleton=entry('skeletons','other');
 const owner={getScene:()=>scene,onDisposeObservable:{addOnce(fn){onDispose=fn;}}};
 if(mode==='missing')delete scene.skeletons;
 if(mode==='unregistered')scene.animationGroups.shift();
 const dispose=A.ownInstance({rootNodes:[],animationGroups:[group],skeletons:[skeleton]},owner);
 return {scene,owner,group,skeleton,unrelatedGroup,unrelatedSkeleton,dispose,fire:()=>onDispose(),stops:()=>stops};
}
test('needs disposal and exact identity absence, not absence of names',()=>{
 const s=setup();assert.equal(A.instanceAnimationCleanupVerified(s.owner),false);s.fire();
 assert.equal(A.instanceAnimationCleanupVerified(s.owner),true);
 assert.deepEqual(s.scene.animationGroups,[s.unrelatedGroup]);assert.deepEqual(s.scene.skeletons,[s.unrelatedSkeleton]);
 s.dispose();assert.equal(s.stops(),1);assert.equal(A.instanceAnimationCleanupVerified(s.owner),true);
});
test('a callback returning with an animation or skeleton still registered is not proof',()=>{
 for(const mode of ['group-retain','skeleton-retain']){
  const s=setup(mode);s.fire();assert.equal(A.instanceAnimationCleanupVerified(s.owner),false);
  const key=mode.startsWith('group')?'animationGroups':'skeletons',item=mode.startsWith('group')?s.group:s.skeleton;
  s.scene[key].splice(s.scene[key].indexOf(item),1);assert.equal(A.instanceAnimationCleanupVerified(s.owner),true);
 }
});
test('a throwing resource disposal denies evidence without changing exception semantics',()=>{
 for(const mode of ['group-throw','skeleton-throw']){const s=setup(mode);assert.throws(s.fire,/dispose/);assert.equal(A.instanceAnimationCleanupVerified(s.owner),false);}
});
test('missing or unregistered initial evidence fails closed',()=>{
 const s=setup('unregistered');s.fire();assert.equal(A.instanceAnimationCleanupVerified(s.owner),false);
 const m=setup('missing');m.scene.skeletons=[m.skeleton];m.fire();assert.equal(A.instanceAnimationCleanupVerified(m.owner),false);
 assert.equal(A.instanceAnimationCleanupVerified({}),false);
});
test('replacing a registry cannot conceal exact retained resources',()=>{
 const s=setup('group-retain'),original=s.scene.animationGroups;s.fire();s.scene.animationGroups=[];
 assert.equal(A.instanceAnimationCleanupVerified(s.owner),false);original.splice(original.indexOf(s.group),1);
 assert.equal(A.instanceAnimationCleanupVerified(s.owner),true);
 s.scene.animationGroups=[s.group];assert.equal(A.instanceAnimationCleanupVerified(s.owner),false);
});
test('a throwing registry query denies cleanup evidence',()=>{
 const s=setup();s.fire();Object.defineProperty(s.scene,'skeletons',{get(){throw Error('registry');}});
 assert.equal(A.instanceAnimationCleanupVerified(s.owner),false);
});
test('a second ownership registration cannot erase the first retained group',()=>{
 const s=setup('group-retain');s.fire();
 const second=A.ownInstance({rootNodes:[],animationGroups:[],skeletons:[]},s.owner);second();
 assert.equal(A.instanceAnimationCleanupVerified(s.owner),false);
 s.scene.animationGroups.splice(s.scene.animationGroups.indexOf(s.group),1);
 assert.equal(A.instanceAnimationCleanupVerified(s.owner),true);
});
