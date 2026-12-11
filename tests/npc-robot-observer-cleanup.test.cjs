// Independent exact render-observer evidence; not full robot disposal proof.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const source=fs.readFileSync(require.resolve('../void-runner/corporate-actors.js'),'utf8');
function observable(mode='normal'){
 const list=[];let queryThrows=false;
 return {list,get observers(){if(queryThrows)throw Error('membership');return mode==='missing'?undefined:list;},denyQuery(){queryThrows=true;},
  add(callback){const observer={callback};if(mode!=='unregistered')list.push(observer);return observer;},
  remove(observer){if(mode==='throw')throw Error('remove');if(mode==='retain')return true;const i=list.indexOf(observer);if(i<0)return false;list.splice(i,1);return true;}};
}
function setup(beforeMode,afterMode){
 const before=observable(beforeMode),after=observable(afterMode);
 const root={VoidAssets:{instance(){},container:()=>null,requestModel(){},onLoaded(){return ()=>{};}},
  VoidCrowd:{robotModel:()=>({id:'test',def:{}}),animate(){}}};
 const m={exports:{}};new Function('module','globalThis',source)(m,root);
 const scene={onBeforeRenderObservable:before,onAfterAnimationsObservable:after};
 const wear=m.exports.wear({root:{}},{B:{},scene,shell:{},look:'test'});
 return {wear,before,after,scene};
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
