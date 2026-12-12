// Exact asset subscription evidence; this is not model or scene disposal proof.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const source=name=>fs.readFileSync(require.resolve('../void-runner/'+name),'utf8');
const load=(name,root={})=>{const m={exports:{}};new Function('module','globalThis',source(name))(m,root);return m.exports;};
function setup(mode='normal'){
 const assets=load('asset-pipeline.js'),base=assets.onLoaded;let handle;
 const A={...assets,container:()=>null,requestModel:()=>{},onLoaded(fn){
  handle=base(fn);if(mode==='missing')return ()=>handle();
  if(mode==='refuse')return Object.assign(()=>false,{isSubscribed:handle.isSubscribed});
  if(mode==='throw')return Object.assign(()=>{throw Error('unsubscribe');},{isSubscribed:handle.isSubscribed});
  if(mode==='query-throw')return Object.assign(()=>handle(),{isSubscribed(){throw Error('query');}});
  return handle;
 }};
 const observable={add:fn=>fn,remove:()=>true};
 const root={VoidAssets:A,VoidCrowd:{robotModel:()=>({id:'test',def:{}}),animate:()=>{}}};
 const actor=load('corporate-actors.js',root);
 const wear=actor.wear({root:{}},{B:{},scene:{onBeforeRenderObservable:observable,onAfterAnimationsObservable:observable},shell:{},look:'test'});
 return {wear,get handle(){return handle;}};
}
test('asset unsubscribe handle verifies exact listener membership without removing another listener',()=>{
 const a=load('asset-pipeline.js'),one=()=>{},two=()=>{},off=a.onLoaded(one),other=a.onLoaded(two);
 assert.equal(off.isSubscribed(),true);assert.equal(other.isSubscribed(),true);
 assert.equal(off(),true);assert.equal(off.isSubscribed(),false);assert.equal(off(),false);assert.equal(other.isSubscribed(),true);
 other();assert.equal(other.isSubscribed(),false);
});
test('membership reflects re-registration of the same callback identity',()=>{
 const a=load('asset-pipeline.js'),listener=()=>{},off=a.onLoaded(listener);
 off();const again=a.onLoaded(listener);assert.equal(off.isSubscribed(),true);assert.equal(again.isSubscribed(),true);
 again();assert.equal(off.isSubscribed(),false);
});
test('robot subscription evidence requires disposal and independent removal',()=>{
 const {wear,handle}=setup();assert.equal(wear.assetSubscriptionCleanupVerified(),false);assert.equal(handle.isSubscribed(),true);
 wear.dispose();assert.equal(handle.isSubscribed(),false);assert.equal(wear.assetSubscriptionCleanupVerified(),true);
 wear.dispose();assert.equal(wear.assetSubscriptionCleanupVerified(),true);
});
test('robot subscription evidence rejects refused or throwing removal',()=>{
 for(const mode of ['refuse','throw']){const {wear,handle}=setup(mode);wear.dispose();assert.equal(handle.isSubscribed(),true);assert.equal(wear.assetSubscriptionCleanupVerified(),false);handle();}
});
test('robot subscription evidence fails closed on missing or throwing membership queries',()=>{
 for(const mode of ['missing','query-throw']){const {wear}=setup(mode);wear.dispose();assert.equal(wear.assetSubscriptionCleanupVerified(),false);}
});
test('robot fallback without the asset subsystem cannot claim subscription cleanup proof',()=>{
 const actor=load('corporate-actors.js'),wear=actor.wear({},{});
 wear.dispose();assert.equal(wear.assetSubscriptionCleanupVerified(),false);
});

test('isolated robot accepts only the live private provider for its own scene',async()=>{
 const assets=load('asset-pipeline.js'),scene={isDisposed:false},other={isDisposed:false},requests=[];
 const observable={add:fn=>fn,remove:()=>true};scene.onBeforeRenderObservable=observable;scene.onAfterAnimationsObservable=observable;
 const provider=assets.createSceneModelProvider(scene,{load:async(spec,target,task,id)=>{requests.push([id,target]);return {scene:target,dispose(){}};}});
 const foreign=assets.createSceneModelProvider(other,{load:async()=>{throw Error('foreign load');}});
 let sharedReads=0;
 const root={get VoidAssets(){sharedReads++;throw Error('shared cache access');},VoidCrowd:{robotModel:()=>({id:'guard',def:{src:'guard.glb'}}),animate:()=>{}}};
 const actor=load('corporate-actors.js',root),wear=p=>actor.wear({root:{}},{B:{},scene,shell:{},useSharedModel:false,assetProvider:p});
 const missing=wear(undefined),wrong=wear(foreign),throwing=wear({ownsScene(){throw Error('untrusted');}});
 for(const w of [missing,wrong,throwing]){w.dispose();assert.equal(w.assetSubscriptionCleanupVerified(),false);}
 assert.equal(sharedReads,0);assert.deepEqual(requests,[]);
 const privateWear=wear(provider);
 assert.equal(provider.ownsScene(scene),true);assert.equal(provider.ownsScene(other),false);
 // Dispose the robot before the pending import publishes, so no test mesh is needed.
 privateWear.dispose();assert.equal(privateWear.assetSubscriptionCleanupVerified(),true);
 assert.equal(await provider.requestModel('guard',{src:'guard.glb'}),true);
 assert.deepEqual(requests,[['guard',scene]]);
 assert.equal(provider.dispose(),true);assert.equal(provider.ownsScene(scene),false);
 const closed=wear(provider);closed.dispose();assert.equal(closed.assetSubscriptionCleanupVerified(),false);
 assert.equal(foreign.dispose(),true);assert.equal(sharedReads,0);
});
test('ordinary robot ignores a private provider and preserves shared cache contract',()=>{
 let calls=0;const A={container:()=>null,requestModel(){calls++;},onLoaded(){return ()=>{};},instance(){}};
 const root={VoidAssets:A,VoidCrowd:{robotModel:()=>({id:'guard',def:{}}),animate:()=>{}}};
 const actor=load('corporate-actors.js',root),observable={add:fn=>fn,remove:()=>true};
 const w=actor.wear({root:{}},{B:{},scene:{onBeforeRenderObservable:observable,onAfterAnimationsObservable:observable},shell:{},assetProvider:{ownsScene(){throw Error('private provider must not be read');}}});
 assert.equal(calls,1);w.dispose();
});
