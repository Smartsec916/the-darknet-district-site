const test=require('node:test'),assert=require('node:assert/strict');
const A=require('../void-runner/asset-pipeline.js');
const scene=()=>({isDisposed:false,meshes:[],transformNodes:[],animationGroups:[],skeletons:[],morphTargetManagers:[],textures:[],addTexture(t){this.textures.push(t);}});
const def={src:'assets/models/crowd/guard.glb',scale:1,yaw:0};
const deferred=()=>{let resolve,reject;const promise=new Promise((r,j)=>{resolve=r;reject=j;});return {promise,resolve,reject};};
const model=(s)=>({scene:s,disposed:0,dispose(){this.disposed++;}});
test('private guard pools deduplicate their own request but never share models across scenes',async()=>{
 const s=scene(),other=scene(),c=model(s),d=model(other),calls=[];
 const load=async(spec,target,task,id)=>{calls.push([id,target]);return target===s?c:d;};
 const p=A.createSceneModelProvider(s,{load}),q=A.createSceneModelProvider(other,{load});
 const first=p.requestModel('guard',def);
 assert.equal(first,p.requestModel('guard',{...def}));
 assert.equal(await p.requestModel('guard',{...def,src:'different.glb'}),false);
 assert.equal(await p.requestModel('other',def,other),false);
 assert.equal(await first,true);assert.equal(await q.requestModel('guard',def),true);
 assert.equal(calls.length,2);assert.equal(p.container('guard'),c);assert.equal(q.container('guard'),d);
 assert.equal(A.container('guard'),null);
 assert.equal(p.dispose(),true);assert.equal(c.disposed,1);assert.equal(d.disposed,0);
 assert.equal(p.dispose(),true);assert.equal(c.disposed,1);assert.equal(q.dispose(),true);assert.equal(d.disposed,1);
});
test('close before importer starts does not launch a request',async()=>{
 const s=scene();let calls=0;const p=A.createSceneModelProvider(s,{load:async()=>{calls++;return model(s);}});
 const pending=p.requestModel('guard',def);assert.equal(p.dispose(),false);
 assert.equal(await pending,false);assert.equal(calls,0);assert.equal(p.dispose(),true);
});
test('close waits for late private imports and suppresses publication',async()=>{
 const s=scene(),wait=deferred(),c=model(s),events=[];
 const p=A.createSceneModelProvider(s,{load:()=>wait.promise}),off=p.onLoaded(id=>events.push(id));
 const pending=p.requestModel('guard',def);await Promise.resolve();
 off();assert.equal(p.dispose(),false);wait.resolve(c);assert.equal(await pending,false);
 assert.equal(p.container('guard'),null);assert.deepEqual(events,[]);assert.equal(c.disposed,0);
 assert.equal(p.dispose(),true);assert.equal(c.disposed,1);assert.equal(await p.requestModel('second',def),false);
});
test('a retained private subscription prevents drain until it is explicitly released',async()=>{
 const s=scene(),c=model(s),events=[],p=A.createSceneModelProvider(s,{load:async()=>c});
 const off=p.onLoaded(id=>events.push(id));assert.equal(await p.requestModel('guard',def),true);
 assert.deepEqual(events,['guard']);assert.equal(off.isSubscribed(),true);assert.equal(p.dispose(),false);
 assert.equal(c.disposed,0);assert.equal(p.onLoaded(()=>{}).isSubscribed(),false);
 off();assert.equal(off.isSubscribed(),false);assert.equal(p.dispose(),true);
});
test('a foreign container is not adopted or disposed and failure stays quarantined',async()=>{
 const s=scene(),foreign=model(scene()),p=A.createSceneModelProvider(s,{load:async()=>foreign});
 assert.equal(await p.requestModel('guard',def),false);assert.equal(p.container('guard'),null);
 assert.equal(p.failed.has('guard'),true);assert.equal(p.dispose(),false);assert.equal(foreign.disposed,0);
});
test('a rejected import and a throwing container disposal never report a clean drain',async()=>{
 const s=scene(),c=model(s);c.dispose=()=>{throw Error('failed to release');};
 const p=A.createSceneModelProvider(s,{load:async(spec,target,task,id)=>{if(id==='bad')throw Error('partial import');return c;}});
 assert.equal(await p.requestModel('bad',def),false);assert.equal(await p.requestModel('guard',def),true);
 assert.equal(p.dispose(),false);assert.equal(p.dispose(),false);
 assert.equal(p.failed.has('bad'),true);assert.equal(p.failed.has('guard'),true);
});
test('reusing a container under another private ID is rejected without double disposal',async()=>{
 const s=scene(),c=model(s),p=A.createSceneModelProvider(s,{load:async()=>c});
 assert.equal(await p.requestModel('guard',def),true);assert.equal(await p.requestModel('other',def),false);
 assert.equal(p.dispose(),false);assert.equal(c.disposed,1);assert.equal(p.dispose(),false);assert.equal(c.disposed,1);
});
test('private clone uses existing animation and morph evidence; live or foreign parents cannot release models',async()=>{
 const previous=globalThis.BABYLON;
 class Node{
  constructor(name,s){this.name=name;this.s=s;this.dead=false;this.children=[];this.callbacks=[];s.transformNodes.push(this);
   this.onDisposeObservable={addOnce:f=>this.callbacks.push(f)};this.rotation={y:0};this.scaling={setAll:()=>{}};}
  getScene(){return this.s;} isDisposed(){return this.dead;} getChildMeshes(){return [];}
  set parent(p){this.p=p;p?.children.push(this);} get parent(){return this.p;}
  dispose(){if(this.dead)return;this.dead=true;for(const c of this.children)c.dispose();for(const f of this.callbacks)f();this.s.transformNodes.splice(this.s.transformNodes.indexOf(this),1);}
 }
 globalThis.BABYLON={TransformNode:Node};
 try{
  const s=scene(),c=model(s),p=A.createSceneModelProvider(s,{load:async()=>c});
  let group,skeleton,textureDisposals=0;
  const texture={getScene:()=>s,dispose(){textureDisposals++;s.textures.splice(s.textures.indexOf(this),1);}};
  c.textures=[texture];
  c.dispose=function(){this.disposed++;texture.dispose();};
  c.instantiateModelsToScene=()=>{
   group={name:'idle',stop(){},dispose(){s.animationGroups.splice(s.animationGroups.indexOf(this),1);}};
   skeleton={dispose(){s.skeletons.splice(s.skeletons.indexOf(this),1);}};
   s.animationGroups.push(group);s.skeletons.push(skeleton);
   return {rootNodes:[new Node('rig',s)],animationGroups:[group],skeletons:[skeleton]};
  };
  assert.equal(await p.requestModel('guard',def),true);
  assert.equal(p.instance('guard',new Node('foreign',scene())),null);
  const parent=new Node('parent',s),node=p.instance('guard',parent);
  assert.equal(node.getScene(),s);assert.equal(node.parent,parent);assert.equal(node.metadata.animationGroups[0],group);
  assert.deepEqual(s.textures,[texture]);
  const sibling=p.instance('guard',parent);
  assert.ok(sibling);assert.deepEqual(s.textures,[texture]);
  sibling.dispose(false,false);assert.equal(textureDisposals,0);
  assert.equal(p.dispose(),false);assert.equal(c.disposed,0);
  node.dispose(false,false);assert.equal(p.instanceAnimationCleanupVerified(node),true);assert.equal(p.instanceMorphCleanupVerified(node),true);
  assert.equal(s.animationGroups.length,0);assert.equal(s.skeletons.length,0);
  assert.equal(p.dispose(),true);assert.equal(c.disposed,1);assert.equal(textureDisposals,1);assert.deepEqual(s.textures,[]);
 }finally{if(previous===undefined)delete globalThis.BABYLON;else globalThis.BABYLON=previous;}
});

test('a private drained container tolerates the older Babylon scene disposal callback without releasing again',async()=>{
 const s=scene(),c=model(s),p=A.createSceneModelProvider(s,{load:async()=>c});
 // Babylon's detached AssetContainer registers a scene callback that
 // dynamically invokes its dispose method, even after explicit drain.
 const sceneDispose=()=>c.dispose();
 assert.equal(await p.requestModel('guard',def),true);
 assert.equal(p.dispose(),true);assert.equal(c.disposed,1);
 sceneDispose();sceneDispose();
 assert.equal(c.disposed,1);assert.equal(p.dispose(),true);
});
test('a failed private drain cannot be retried by a later scene disposal callback',async()=>{
 const s=scene(),c=model(s);let releases=0;
 c.dispose=()=>{releases++;throw Error('partial disposal');};
 const p=A.createSceneModelProvider(s,{load:async()=>c});
 assert.equal(await p.requestModel('guard',def),true);
 assert.equal(p.dispose(),false);assert.equal(releases,1);
 assert.equal(c.dispose(),false);assert.equal(releases,1);
 assert.equal(p.dispose(),false);assert.equal(p.failed.has('guard'),true);
});

test('private registration rejects foreign and multiply claimed textures before clone or disposal',async()=>{
 const s=scene(),other=scene(),parent={getScene:()=>s,isDisposed:()=>false};
 const valid={getScene:()=>s,dispose(){}},foreign={getScene:()=>other,dispose(){}};
 const c=model(s);c.textures=[valid,foreign];c.instantiateModelsToScene=()=>{throw Error('unexpected clone');};
 const p=A.createSceneModelProvider(s,{load:async()=>c});
 assert.equal(await p.requestModel('guard',def),true);
 assert.equal(p.instance('guard',parent),null);assert.deepEqual(s.textures,[]);
 assert.equal(p.failed.has('guard'),true);assert.equal(p.instance('guard',parent),null);assert.equal(p.dispose(),false);assert.equal(c.disposed,0);
 const a=model(s),b=model(s);a.textures=b.textures=[valid];
 const q=A.createSceneModelProvider(s,{load:async(spec,target,task,id)=>id==='a'?a:b});
 assert.equal(await q.requestModel('a',def),true);assert.equal(await q.requestModel('b',def),true);
 assert.equal(q.instance('a',parent),null);assert.deepEqual(s.textures,[]);assert.equal(q.failed.has('a'),true);
 assert.equal(q.instance('b',parent),null);assert.equal(q.dispose(),false);assert.equal(a.disposed+b.disposed,0);
});
test('unconfirmed private texture registration prevents model mount and drain',async()=>{
 const s=scene(),c=model(s),parent={getScene:()=>s,isDisposed:()=>false};
 c.textures=[{getScene:()=>s,dispose(){}}];s.addTexture=()=>{};
 let clones=0;c.instantiateModelsToScene=()=>{clones++;};
 const p=A.createSceneModelProvider(s,{load:async()=>c});
 assert.equal(await p.requestModel('guard',def),true);
 assert.equal(p.instance('guard',parent),null);assert.equal(clones,0);
 assert.equal(p.failed.has('guard'),true);assert.equal(p.dispose(),false);assert.equal(c.disposed,0);
});

 // The strict renderer-owned guard pool must observe original detached texture
 // disposal even when the container was never instantiated in the scene.
 function observedTexture(s){
  const observers=[];
  const observable={observers,addOnce(callback){const token={callback};observers.push(token);return token;}};
  return {getScene:()=>s,onDisposeObservable:observable,dispose(){
   for(const token of observers.splice(0))token.callback(this);
   const index=s.textures.indexOf(this);if(index>=0)s.textures.splice(index,1);
  }};
 }
 test('strict private texture audit accepts observed detached disposal exactly once',async()=>{
  const s=scene(),c=model(s),t=observedTexture(s);c.textures=[t];
  c.dispose=function(){this.disposed++;t.dispose();this.textures.length=0;};
  const p=A.createSceneModelProvider(s,{load:async()=>c,verifyTextureDisposal:true});
  assert.equal(await p.requestModel('guard',def),true);
  assert.equal(s.textures.length,0);assert.equal(p.dispose(),true);
  assert.equal(p.dispose(),true);assert.equal(c.disposed,1);
 });
 test('strict private texture audit quarantines a false container drain even if the original list is emptied',async()=>{
  const s=scene(),c=model(s),t=observedTexture(s);c.textures=[t];
  c.dispose=function(){this.disposed++;this.textures.length=0;};
  const p=A.createSceneModelProvider(s,{load:async()=>c,verifyTextureDisposal:true});
  assert.equal(await p.requestModel('guard',def),true);
  assert.equal(p.dispose(),false);assert.equal(p.dispose(),false);
  assert.equal(c.disposed,1);assert.equal(p.failed.has('guard'),true);
 });
 test('strict private texture audit rejects original list substitution before container disposal',async()=>{
  const s=scene(),c=model(s),t=observedTexture(s);c.textures=[t];
  const p=A.createSceneModelProvider(s,{load:async()=>c,verifyTextureDisposal:true});
  assert.equal(await p.requestModel('guard',def),true);
  c.textures=[observedTexture(s)];
  assert.equal(p.dispose(),false);assert.equal(c.disposed,0);
 });
 test('strict private texture audit rejects removed original observer before disposal',async()=>{
  const s=scene(),c=model(s),t=observedTexture(s);c.textures=[t];
  const p=A.createSceneModelProvider(s,{load:async()=>c,verifyTextureDisposal:true});
  assert.equal(await p.requestModel('guard',def),true);
  t.onDisposeObservable.observers.length=0;
  assert.equal(p.dispose(),false);assert.equal(c.disposed,0);
 });
 test('strict private texture audit refuses foreign and multiply claimed original wrappers',async()=>{
  const s=scene(),c=model(s),foreign=observedTexture(scene());c.textures=[foreign];
  const p=A.createSceneModelProvider(s,{load:async()=>c,verifyTextureDisposal:true});
  assert.equal(await p.requestModel('guard',def),false);assert.equal(p.dispose(),false);assert.equal(c.disposed,0);
  const a=model(s),b=model(s),shared=observedTexture(s);a.textures=[shared];b.textures=[shared];
  const q=A.createSceneModelProvider(s,{load:async(spec,target,task,id)=>id==='a'?a:b,verifyTextureDisposal:true});
  assert.equal(await q.requestModel('a',def),true);assert.equal(await q.requestModel('b',def),false);
  assert.equal(q.dispose(),false);assert.equal(a.disposed+b.disposed,0);
 });
 test('strict private texture audit observes a late detached import before closing the pool',async()=>{
  const s=scene(),c=model(s),t=observedTexture(s),wait=deferred();c.textures=[t];
  c.dispose=function(){this.disposed++;t.dispose();};
  const p=A.createSceneModelProvider(s,{load:()=>wait.promise,verifyTextureDisposal:true});
  const pending=p.requestModel('guard',def);await Promise.resolve();
  assert.equal(p.dispose(),false);wait.resolve(c);assert.equal(await pending,false);
  assert.equal(p.dispose(),true);assert.equal(c.disposed,1);
 });

 // Strict audit must fail before clone creation or scene registration, not
 // only at disposal. Legacy pools continue to use their existing checks.
 for(const [label,mutate] of [
  ['substituted original list',(c,t,s)=>{c.textures=[observedTexture(s)];}],
  ['removed original observer',(c,t)=>{t.onDisposeObservable.observers.length=0;}],
  ['already disposed original',(c,t)=>{t.dispose();}],
  ['appended unexpected texture',(c,t,s)=>{c.textures.push(observedTexture(s));}],
 ]){
  test('strict private texture audit rejects '+label+' before mount',async()=>{
   const s=scene(),c=model(s),t=observedTexture(s),parent={getScene:()=>s,isDisposed:()=>false};
   c.textures=[t];let clones=0;c.instantiateModelsToScene=()=>{clones++;throw Error('unexpected clone');};
   const p=A.createSceneModelProvider(s,{load:async()=>c,verifyTextureDisposal:true});
   assert.equal(await p.requestModel('guard',def),true);
   mutate(c,t,s);
   assert.equal(p.instance('guard',parent),null);assert.equal(clones,0);
   assert.deepEqual(s.textures,[]);assert.equal(p.failed.has('guard'),true);
   assert.equal(p.dispose(),false);assert.equal(c.disposed,0);
  });
 }
 test('strict private texture audit permits unchanged originals to reach clone creation',async()=>{
  const s=scene(),c=model(s),t=observedTexture(s),parent={getScene:()=>s,isDisposed:()=>false};
  c.textures=[t];let clones=0;c.instantiateModelsToScene=()=>{clones++;throw Error('controlled clone marker');};
  const p=A.createSceneModelProvider(s,{load:async()=>c,verifyTextureDisposal:true});
  assert.equal(await p.requestModel('guard',def),true);
  assert.equal(p.instance('guard',parent),null);assert.equal(clones,1);
  assert.deepEqual(s.textures,[t]);assert.equal(p.failed.has('guard'),false);
 });

 // Strict original mesh/node/material auditing is independent of texture auditing.
 const originalKeys=['meshes','transformNodes','materials'];
 function originalScene(){const s=scene();s.materials=[];return s;}
 function originalAsset(s,key){
  const observers=[],observable={observers,addOnce(callback){const token={callback};observers.push(token);return token;}};
  return {getScene:()=>s,onDisposeObservable:observable,dispose(){
   for(const token of observers.splice(0))token.callback(this);
   const index=s[key].indexOf(this);if(index>=0)s[key].splice(index,1);
  }};
 }
 function originalContainer(s){
  const c=model(s);for(const key of originalKeys)c[key]=[originalAsset(s,key)];
  c.skeletons=[];c.animationGroups=[];
  c.dispose=function(){this.disposed++;for(const key of originalKeys)for(const a of this[key])a.dispose();};
  return c;
 }
 const strictOriginal=(s,c)=>A.createSceneModelProvider(s,{load:async()=>c,verifyOriginalAssetDisposal:true});
 test('strict original audit observes detached originals and drains exactly once',async()=>{
  const s=originalScene(),c=originalContainer(s);s.materials.push(c.materials[0]);
  const p=strictOriginal(s,c);assert.equal(await p.requestModel('guard',def),true);
  assert.equal(p.dispose(),true);assert.equal(s.materials.length,0);
  assert.equal(p.dispose(),true);assert.equal(c.disposed,1);
 });
 test('strict original audit rejects disposal that only clears detached lists',async()=>{
  const s=originalScene(),c=originalContainer(s);
  c.dispose=function(){this.disposed++;for(const key of originalKeys)this[key].length=0;};
  const p=strictOriginal(s,c);assert.equal(await p.requestModel('guard',def),true);
  assert.equal(p.dispose(),false);assert.equal(p.dispose(),false);assert.equal(c.disposed,1);
  assert.equal(p.failed.has('guard'),true);
 });
 test('strict original audit rejects disposal events with a retained registry identity',async()=>{
  const s=originalScene(),c=originalContainer(s),retained=c.meshes[0];s.meshes.push(retained);
  retained.dispose=function(){for(const token of this.onDisposeObservable.observers.splice(0))token.callback(this);};
  const p=strictOriginal(s,c);assert.equal(await p.requestModel('guard',def),true);
  assert.equal(p.dispose(),false);assert.equal(s.meshes.includes(retained),true);
  assert.equal(p.failed.has('guard'),true);
 });
 for(const [label,mutate] of [
  ['replaced mesh list',(c,s)=>{c.meshes=[originalAsset(s,'meshes')];}],
  ['removed material observer',c=>{c.materials[0].onDisposeObservable.observers.length=0;}],
  ['disposed original node',c=>{c.transformNodes[0].dispose();}],
  ['appended unexpected material',(c,s)=>{c.materials.push(originalAsset(s,'materials'));}],
 ]){
  test('strict original audit rejects '+label+' before mount',async()=>{
   const s=originalScene(),c=originalContainer(s),parent={getScene:()=>s,isDisposed:()=>false};
   let clones=0;c.instantiateModelsToScene=()=>{clones++;throw Error('controlled clone marker');};
   const p=strictOriginal(s,c);assert.equal(await p.requestModel('guard',def),true);mutate(c,s);
   assert.equal(p.instance('guard',parent),null);assert.equal(clones,0);
   assert.equal(p.failed.has('guard'),true);assert.equal(p.dispose(),false);assert.equal(c.disposed,0);
  });
 }
 test('strict original audit rejects foreign and multiply claimed originals',async()=>{
  const s=originalScene(),c=originalContainer(s);c.meshes=[originalAsset(originalScene(),'meshes')];
  const p=strictOriginal(s,c);assert.equal(await p.requestModel('guard',def),false);
  assert.equal(p.dispose(),false);assert.equal(c.disposed,0);
  const a=originalContainer(s),b=originalContainer(s);b.materials=[a.materials[0]];
  const q=A.createSceneModelProvider(s,{load:async(spec,target,task,id)=>id==='a'?a:b,verifyOriginalAssetDisposal:true});
  assert.equal(await q.requestModel('a',def),true);assert.equal(await q.requestModel('b',def),false);
  assert.equal(q.dispose(),false);assert.equal(a.disposed+b.disposed,0);
 });
 test('strict original audit permits unchanged originals to reach clone creation',async()=>{
  const s=originalScene(),c=originalContainer(s),parent={getScene:()=>s,isDisposed:()=>false};
  let clones=0;c.instantiateModelsToScene=()=>{clones++;throw Error('controlled clone marker');};
  const p=strictOriginal(s,c);assert.equal(await p.requestModel('guard',def),true);
  assert.equal(p.instance('guard',parent),null);assert.equal(clones,1);assert.equal(p.failed.has('guard'),false);
 });

 // Strict original rig auditing must prove invocation, completion and registry
 // removal for each original, including rigs that were never mounted.
 function rigContainer(s){
  const c=originalContainer(s);
  for(const key of ['skeletons','animationGroups']){
   c[key]=[{getScene:()=>s,dispose(){const i=s[key].indexOf(this);if(i>=0)s[key].splice(i,1);}}];
  }
  const dispose=c.dispose;
  c.dispose=function(){dispose.call(this);for(const key of ['skeletons','animationGroups'])for(const rig of this[key])rig.dispose();};
  return c;
 }
 test('strict original rig audit observes both detached rig categories exactly once',async()=>{
  const s=originalScene(),c=rigContainer(s),p=strictOriginal(s,c);
  s.skeletons.push(c.skeletons[0]);assert.equal(await p.requestModel('guard',def),true);
  assert.equal(p.dispose(),true);assert.equal(p.dispose(),true);assert.equal(c.disposed,1);assert.equal(s.skeletons.length,0);
 });
 for(const [label,mutate] of [
  ['omitted disposal',c=>{c.dispose=function(){this.disposed++;for(const key of originalKeys)for(const a of this[key])a.dispose();};}],
  ['duplicate disposal',c=>{const d=c.dispose;c.dispose=function(){d.call(this);this.skeletons[0].dispose();};}],
  ['replaced disposal method',c=>{c.skeletons[0].dispose=()=>{};}],
  ['retained registry identity',(c,s)=>{s.skeletons.push(c.skeletons[0]);const d=c.dispose;c.dispose=function(){d.call(this);s.skeletons.push(this.skeletons[0]);};}],
  ['changed original list',c=>{c.animationGroups=[];}],
  ['premature disposal',c=>{c.skeletons[0].dispose();}],
 ]){
  test('strict original rig audit rejects '+label,async()=>{
   const s=originalScene(),c=rigContainer(s),p=strictOriginal(s,c);
   assert.equal(await p.requestModel('guard',def),true);mutate(c,s);
   assert.equal(p.dispose(),false);assert.equal(p.dispose(),false);assert.equal(p.failed.has('guard'),true);
  });
 }
 test('strict original rig audit rejects a foreign rig owner',async()=>{
  const s=originalScene(),c=rigContainer(s),p=strictOriginal(s,c);c.skeletons[0].getScene=()=>originalScene();
  assert.equal(await p.requestModel('guard',def),false);assert.equal(p.dispose(),false);assert.equal(c.disposed,0);
 });
 test('strict original rig audit rejects a duplicate rig owner',async()=>{
  const s=originalScene(),a=rigContainer(s),b=rigContainer(s);b.skeletons=[a.skeletons[0]];
  const p=A.createSceneModelProvider(s,{load:async(spec,target,task,id)=>id==='a'?a:b,verifyOriginalAssetDisposal:true});
  assert.equal(await p.requestModel('a',def),true);assert.equal(await p.requestModel('b',def),false);assert.equal(p.dispose(),false);
 });
 test('strict original rig audit permits independent outer disposal observer after mount',async()=>{
  const s=originalScene(),c=rigContainer(s),p=strictOriginal(s,c);
  assert.equal(await p.requestModel('guard',def),true);
  const rig=c.skeletons[0],d=rig.dispose;let observations=0;
  rig.dispose=function(...args){const result=d.apply(this,args);observations++;return result;};
  assert.equal(p.dispose(),true);assert.equal(observations,1);
 });

 // Cache evidence is read-only and must survive the entire private scene
 // lifecycle. A disappearing wrapper alone cannot prove the engine cache drained.
 function cacheFixture(){
  const s=scene(),source=scene(),baseline={},owned={},cache=[baseline],engine={scenes:[source],getLoadedTexturesCache(){return cache;}};
  s.getEngine=()=>engine;source.getEngine=()=>engine;
  const shared=observedTexture(source);shared.getInternalTexture=()=>baseline;source.textures.push(shared);
  const c=model(s),texture=observedTexture(s);texture.getInternalTexture=()=>owned;c.textures=[texture];
  c.dispose=function(){this.disposed++;texture.dispose();};
  const p=A.createSceneModelProvider(s,{verifyTextureDisposal:true,verifyTextureCacheDisposal:true,load:async()=>{cache.push(owned);return c;}});
  return {s,source,baseline,owned,cache,engine,shared,c,texture,p};
 }
 const drainCachePool=async f=>{assert.equal(await f.p.requestModel('guard',def),true);assert.equal(f.p.dispose(),true);f.s.isDisposed=true;};
 test('private engine cache proof requires actual scene disposal and observed handle removal',async()=>{
  const f=cacheFixture();
  assert.equal(f.p.confirmTextureCacheDisposal(),false);
  assert.equal(await f.p.requestModel('guard',def),true);
  assert.equal(f.p.dispose(),true);
  f.cache.splice(f.cache.indexOf(f.owned),1);
  assert.equal(f.p.confirmTextureCacheDisposal(),false);
  f.s.isDisposed=true;
  assert.equal(f.p.confirmTextureCacheDisposal(),true);
  assert.deepEqual(f.cache,[f.baseline]);assert.equal(f.c.disposed,1);
 });
 test('private engine cache proof denies a retained detached handle without evicting it',async()=>{
  const f=cacheFixture();await drainCachePool(f);
  assert.equal(f.p.confirmTextureCacheDisposal(),false);
  assert.deepEqual(f.cache,[f.baseline,f.owned]);
  f.cache.pop();assert.equal(f.p.confirmTextureCacheDisposal(),true);
 });
 test('private engine cache proof preserves a still referenced baseline source handle',async()=>{
  const f=cacheFixture();await drainCachePool(f);f.cache.length=0;
  assert.equal(f.p.confirmTextureCacheDisposal(),false);
  f.cache.push(f.baseline);assert.equal(f.p.confirmTextureCacheDisposal(),true);
 });
 test('private engine cache proof permits a truly shared surviving foreign handle',async()=>{
  const f=cacheFixture();await drainCachePool(f);
  const foreign=observedTexture(f.source);foreign.getInternalTexture=()=>f.owned;f.source.textures.push(foreign);
  assert.equal(f.p.confirmTextureCacheDisposal(),true);
  f.source.textures.pop();assert.equal(f.p.confirmTextureCacheDisposal(),false);
 });
 test('private engine cache proof allows unrelated source retirement without false retention',async()=>{
  const f=cacheFixture();await drainCachePool(f);f.source.isDisposed=true;f.engine.scenes.length=0;f.cache.length=0;
  assert.equal(f.p.confirmTextureCacheDisposal(),true);
 });
 test('private engine cache proof refuses replacement cache reader or missing foreign registry',async()=>{
  const f=cacheFixture();await drainCachePool(f);f.cache.pop();
  const reader=f.engine.getLoadedTexturesCache;f.engine.getLoadedTexturesCache=()=>[];
  assert.equal(f.p.confirmTextureCacheDisposal(),false);
  f.engine.getLoadedTexturesCache=reader;f.source.textures=null;
  assert.equal(f.p.confirmTextureCacheDisposal(),false);
 });
 test('private engine cache proof observes a handle that becomes cached after import',async()=>{
  const f=cacheFixture();assert.equal(await f.p.requestModel('guard',def),true);
  const late={};f.texture.getInternalTexture=()=>late;f.cache.push(late);
  assert.equal(f.p.dispose(),true);f.s.isDisposed=true;
  f.cache.splice(f.cache.indexOf(f.owned),1);
  assert.equal(f.p.confirmTextureCacheDisposal(),false);
  f.cache.pop();assert.equal(f.p.confirmTextureCacheDisposal(),true);
 });
 test('private engine cache proof cannot authorize an unverified or failed pool',async()=>{
  const f=cacheFixture(),legacy=A.createSceneModelProvider(f.s,{load:async()=>f.c});
  assert.equal(legacy.confirmTextureCacheDisposal(),false);
  assert.equal(await f.p.requestModel('guard',def),true);
  f.c.dispose=()=>false;
  assert.equal(f.p.dispose(),false);f.s.isDisposed=true;f.cache.length=0;
  assert.equal(f.p.confirmTextureCacheDisposal(),false);
 });
