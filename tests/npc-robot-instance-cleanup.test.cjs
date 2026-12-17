// Independent returned model/weapon identity evidence. Not full controller, shared material or GPU cleanup proof.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const source=fs.readFileSync(require.resolve('../void-runner/corporate-actors.js'),'utf8');
function setup(options={}){
 const scene={meshes:[],transformNodes:[]};
 function observable(){const observers=[];return {observers,add(fn){const o={fn};observers.push(o);return o;},remove(o){const i=observers.indexOf(o);if(i>=0)observers.splice(i,1);}};}
 scene.onBeforeRenderObservable=observable();scene.onAfterAnimationsObservable=observable();
 let loaded=options.late!==true,notify,model,gun;
 const unrelated={name:'same-name'};scene.meshes.push(unrelated);
 function make(kind){
  const mesh={name:'same-name'},hand={name:'mixamorig:RightHand'},owned=[mesh,hand],owner={name:'same-name',metadata:{animationGroups:[]},position:{set(){}},scaling:{set(){}},
   getDescendants:()=>owned.slice(),getChildMeshes:()=>[mesh],done:false,
   dispose(){if(kind==='model'&&gun)gun.dispose();this.done=true;
    for(const [key,item] of [['meshes',mesh],['transformNodes',hand],['transformNodes',owner]]){
     if(options.retain===kind&&item===mesh)continue;
     const list=scene[key],i=list.indexOf(item);if(i>=0)list.splice(i,1);
    }}};
  scene.meshes.push(mesh);scene.transformNodes.push(hand,owner);
  if(options.unregistered===kind)scene.meshes.pop();
  return owner;
 }
 const A={container:id=>id==='model'||loaded,instance(id){if(options.fail===id)throw Error('attach');return id==='model'?(model=make(id)):(gun=make(id));},
  onLoaded(fn){notify=fn;return ()=>{};},requestModel(){},instanceAnimationCleanupVerified(owner){if(options.throwEvidence)throw Error('query');return owner.done&&options.animationRetain!== (owner===model?'model':'gun');},instanceMorphCleanupVerified(owner){if(options.throwMorph)throw Error('morph query');return owner.done&&options.morphRetain!==(owner===model?'model':'gun');}};
 if(options.missingMorph)delete A.instanceMorphCleanupVerified;
 const C={robotModel:()=>({id:'model',held:{id:'gun',hand:'RightHand',pos:[],quat:[],scale:[]}}),animate:()=>({dispose(){}})};
 const m={exports:{}};new Function('module','globalThis',source)(m,{VoidAssets:A,VoidCrowd:C});
 const wear=m.exports.wear({root:{},unarmed:options.unarmed},{B:{Quaternion:class{}},scene,shell:{setEnabled(){}}});
 return {wear,scene,A,unrelated,get model(){return model;},get gun(){return gun;},loadGun(){loaded=true;notify('gun');}};
}
test('both returned instances require disposal, exact identity absence and animation evidence',()=>{
 const s=setup();assert.equal(s.wear.instanceCleanupVerified?.(),false);s.wear.dispose();
 assert.equal(s.wear.instanceCleanupVerified?.(),true);assert.deepEqual(s.scene.meshes,[s.unrelated]);assert.equal(s.scene.transformNodes.length,0);
});
test('retained model or weapon mesh independently denies verification',()=>{
 for(const kind of ['model','gun']){const s=setup({retain:kind});s.wear.dispose();assert.equal(s.wear.instanceCleanupVerified?.(),false);}
});
test('animation evidence for model and weapon is required',()=>{
 for(const kind of ['model','gun']){const s=setup({animationRetain:kind});s.wear.dispose();assert.equal(s.wear.instanceCleanupVerified?.(),false);}
 const s=setup({throwEvidence:true});s.wear.dispose();assert.equal(s.wear.instanceCleanupVerified?.(),false);
});
test('missing initial membership or failed creation cannot be certified',()=>{
 for(const kind of ['model','gun']){const s=setup({unregistered:kind});s.wear.dispose();assert.equal(s.wear.instanceCleanupVerified?.(),false);}
 for(const kind of ['model','gun']){const s=setup({fail:kind});s.wear.dispose();assert.equal(s.wear.instanceCleanupVerified?.(),false);}
});
test('a replaced scene registry cannot conceal retained identities',()=>{
 const s=setup(),original=s.scene.meshes;s.scene.meshes=[];s.wear.dispose();assert.equal(s.wear.instanceCleanupVerified?.(),false);
 original.splice(1);assert.equal(s.wear.instanceCleanupVerified?.(),true);
 s.scene.meshes=[s.model.getChildMeshes()[0]];assert.equal(s.wear.instanceCleanupVerified?.(),false);
});
test('late weapon attachment is tracked, while unarmed model needs no fictitious weapon',()=>{
 const s=setup({late:true,retain:'gun'});assert.equal(s.gun,undefined);s.loadGun();assert.ok(s.gun);s.wear.dispose();assert.equal(s.wear.instanceCleanupVerified?.(),false);
 const u=setup({unarmed:true});assert.equal(u.gun,undefined);u.wear.dispose();assert.equal(u.wear.instanceCleanupVerified?.(),true);
});

test('retained morph manager evidence independently denies model or weapon cleanup',()=>{
 for(const kind of ['model','gun']){const s=setup({morphRetain:kind});s.wear.dispose();assert.equal(s.wear.instanceCleanupVerified?.(),false);}
});
test('missing or throwing morph evidence cannot certify instance cleanup',()=>{
 for(const options of [{missingMorph:true},{throwMorph:true}]){const s=setup(options);s.wear.dispose();assert.equal(s.wear.instanceCleanupVerified?.(),false);}
});
