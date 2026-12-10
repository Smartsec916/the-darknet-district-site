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
