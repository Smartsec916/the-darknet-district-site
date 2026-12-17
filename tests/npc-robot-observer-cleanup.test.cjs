// Independent exact render-observer evidence; not full robot disposal proof.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const source=fs.readFileSync(require.resolve('../void-runner/corporate-actors.js'),'utf8');
function observable(mode='normal'){
 const list=[],pending=[];let queryThrows=false,removeCalls=0;
 return {list,pending,get removeCalls(){return removeCalls;},flush(){for(const observer of pending.splice(0)){const i=list.indexOf(observer);if(i>=0)list.splice(i,1);}},get observers(){if(queryThrows)throw Error('membership');return mode==='missing'?undefined:list;},denyQuery(){queryThrows=true;},
  add(callback){const observer={callback};if(mode!=='unregistered')list.push(observer);return observer;},
  remove(observer){removeCalls++;if(mode==='deferred'){pending.push(observer);return true;}if(mode==='throw')throw Error('remove');if(mode==='retain')return true;const i=list.indexOf(observer);if(i<0)return false;list.splice(i,1);return true;}};
}
function setup(beforeMode,afterMode,isolated=false){
 const before=observable(beforeMode),after=observable(afterMode);
 let requests=0,containerQueries=0,loaded;
 const root={VoidAssets:{instance(){},container(){containerQueries++;return null;},requestModel(){requests++;},onLoaded(fn){loaded=fn;return ()=>{};}},
  VoidCrowd:{robotModel:()=>({id:'test',def:{}}),animate(){}}};
 const m={exports:{}};new Function('module','globalThis',source)(m,root);
 const scene={onBeforeRenderObservable:before,onAfterAnimationsObservable:after};
 const wear=m.exports.wear({root:{}},{B:{},scene,shell:{},look:'test',...(isolated?{useSharedModel:false,assetProvider:{...root.VoidAssets,ownsScene:s=>s===scene}}:{})});
 return {wear,before,after,scene,requests:()=>requests,containerQueries:()=>containerQueries,notifyLoaded:id=>loaded(id)};
}
test('observer evidence needs disposal and exact removal without disturbing unrelated observers',()=>{
 const {wear,before,after}=setup(),other=before.add(before.list[0].callback);
 assert.equal(wear.observerCleanupVerified(),false);wear.dispose();
 assert.equal(wear.observerCleanupVerified(),true);assert.equal(before.list.length,1);assert.equal(before.list[0],other);assert.equal(after.list.length,0);
 wear.dispose();assert.equal(wear.observerCleanupVerified(),true);
});
test('successful removal callback with retained observer denies verification until it is actually absent',()=>{
 for(const modes of [['retain','normal'],['normal','retain']]){
  const {wear,before,after}=setup(...modes);wear.dispose();assert.equal(wear.observerCleanupVerified(),false);
  (modes[0]==='retain'?before:after).list.length=0;assert.equal(wear.observerCleanupVerified(),true);
 }
});
test('throwing observer removal cannot claim cleanup',()=>{
 for(const modes of [['throw','normal'],['normal','throw']]){
  const {wear}=setup(...modes);assert.throws(()=>wear.dispose(),/remove/);assert.equal(wear.observerCleanupVerified(),false);
 }
});
test('missing or unregistered initial observer evidence fails closed',()=>{
 for(const modes of [['missing','normal'],['normal','missing'],['unregistered','normal'],['normal','unregistered']]){
  const {wear}=setup(...modes);wear.dispose();assert.equal(wear.observerCleanupVerified(),false);
 }
});
test('throwing membership query denies cleanup evidence',()=>{
 const {wear,before}=setup();wear.dispose();before.denyQuery();assert.equal(wear.observerCleanupVerified(),false);
});
test('exact original observable is removed even if scene property is replaced',()=>{
 const {wear,before,scene}=setup();const replacement=observable();const other=replacement.add(()=>{});
 scene.onBeforeRenderObservable=replacement;wear.dispose();assert.equal(before.list.length,0);assert.equal(replacement.list[0],other);assert.equal(wear.observerCleanupVerified(),true);
});

test('isolated pre-close waits for exact deferred observer removal without disposing the model',()=>{
 const {wear,before,after,requests}=setup('deferred','deferred',true);
 const observer=before.list[0],other=before.add(()=>{}),initial=requests();
 assert.equal(wear.prepareObserverCleanup(),false);
 assert.equal(wear.prepareObserverCleanup(),false);
 assert.equal(before.removeCalls,1);assert.equal(after.removeCalls,1);
 observer.callback();assert.equal(requests(),initial);
 before.flush();assert.equal(wear.prepareObserverCleanup(),false);
 after.flush();assert.equal(wear.prepareObserverCleanup(),true);
 assert.equal(wear.observerCleanupVerified(),false);
 assert.equal(before.list.length,1);assert.equal(before.list[0],other);
 wear.dispose();assert.equal(wear.observerCleanupVerified(),true);
 assert.equal(before.removeCalls,1);assert.equal(after.removeCalls,1);
});
test('ordinary robots cannot use the private observer pre-close path',()=>{
 const {wear,before,after}=setup('deferred','deferred');
 assert.equal(wear.prepareObserverCleanup(),false);
 assert.equal(before.removeCalls,0);assert.equal(after.removeCalls,0);
 wear.dispose();assert.equal(wear.observerCleanupVerified(),false);
 before.flush();after.flush();assert.equal(wear.observerCleanupVerified(),true);
});
test('private pre-close failure stays unverified and never retries uncertain removal',()=>{
 const {wear,before,after}=setup('throw','deferred',true);
 assert.equal(wear.prepareObserverCleanup(),false);
 assert.equal(wear.prepareObserverCleanup(),false);
 assert.equal(before.removeCalls,1);assert.equal(after.removeCalls,1);
 after.flush();before.list.length=0;
 assert.equal(wear.prepareObserverCleanup(),false);
 wear.dispose();assert.equal(wear.observerCleanupVerified(),false);
});

test('private pre-close rejects a late model-loaded notification before accessing the container',()=>{
 const {wear,before,after,containerQueries,notifyLoaded}=setup('deferred','deferred',true);
 const initial=containerQueries();notifyLoaded('test');assert.equal(containerQueries(),initial+1);
 assert.equal(wear.prepareObserverCleanup(),false);
 const stopped=containerQueries();notifyLoaded('test');assert.equal(containerQueries(),stopped);
 before.flush();after.flush();assert.equal(wear.prepareObserverCleanup(),true);
 notifyLoaded('test');assert.equal(containerQueries(),stopped);
 wear.dispose();notifyLoaded('test');assert.equal(containerQueries(),stopped);
 assert.equal(wear.observerCleanupVerified(),true);
});

test('private renderer observer evidence retains exact registration identities, never shared observers',()=>{
 const {wear,before,after}=setup('deferred','deferred',true),record=wear.privateObserverEvidence();
 assert.equal(Object.isFrozen(record),true);
 assert.equal(record.length,2);
 assert.equal(record[0].observer,before.list[0]);
 assert.equal(record[1].observer,after.list[0]);
 assert.equal(record[0].list,before.list);
 assert.equal(Object.isFrozen(record[0]),true);
 assert.equal(setup().wear.privateObserverEvidence(),null);
 assert.equal(wear.prepareObserverCleanup(),false);
 before.flush();after.flush();wear.dispose();
 assert.equal(wear.privateObserverEvidence(),record);
 assert.equal(before.list.includes(record[0].observer),false);
});
test('renderer verifies actual private guard observers before whole-scene disposal and fails closed',()=>{
 const {createRendererSceneDisposalEvidence}=require('../void-runner/ncz-npc-destination.js');
 for(const fault of ['none','retained','foreign','missing','late','removed','reclassified','replaced']){
  const {wear,before,after,scene}=setup('deferred','deferred',true);
  const evidence=wear.privateObserverEvidence(),sourceBefore=observable(),sourceAfter=observable();
  const engine={scenes:[]},sourceScene={isDisposed:false,getEngine:()=>engine,transformNodes:[],onBeforeRenderObservable:sourceBefore,onAfterAnimationsObservable:sourceAfter};
  engine.scenes.push(sourceScene);const unrelated=sourceBefore.add(()=>{});
  let disposed=false,callback;
  Object.assign(scene,{isDisposed:false,getEngine:()=>engine,transformNodes:[],onDisposeObservable:{observers:[],addOnce(fn){callback=fn;const o={};this.observers.push(o);return o;}}});
  const parent={getScene:()=>scene,isDisposed:()=>disposed};scene.transformNodes.push(parent);
  const scope=Object.freeze({sourceScene,to:'avenue'}),resources=Object.freeze({scene,parent});
  const gate={quarter:'avenue',guards:[{kind:'robot',node:{},robot:fault==='missing'?{}:wear,tried:1}]};
  const context={scope,resources,gate,factoryStarted:true,privateGuardObservers:true,gateAttempted:true,gateOK:true};
  const audit=createRendererSceneDisposalEvidence({engine,sourceScene});
  assert.equal(audit.register(context),true);
  wear.prepareObserverCleanup();before.flush();if(!['retained','removed','reclassified','replaced'].includes(fault))after.flush();wear.dispose();
  if(fault==='removed')gate.guards.pop();
  if(fault==='reclassified')gate.guards[0].kind='human';
  if(fault==='replaced')gate.guards[0]={kind:'robot',node:null,robot:null,tried:0};
  if(fault==='foreign')sourceBefore.list.push(evidence[0].observer);
  if(fault==='late'){scene.isDisposed=true;}
  assert.equal(audit.confirmGuardObservers(context),fault==='none');
  assert.equal(audit.confirmGuardObservers(context),false);
  // Even clearing every destination observer afterwards cannot repair failed historical proof.
  after.flush();before.list.length=0;after.list.length=0;
  if(fault==='foreign')sourceBefore.list.pop();
  scene.isDisposed=true;disposed=true;scene.transformNodes.length=0;callback(scene);scene.onDisposeObservable.observers.length=0;
  assert.equal(audit.confirm(context),fault==='none');
  assert.equal(sourceBefore.list[0],unrelated);
 }
});
