const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const source=fs.readFileSync(require.resolve('../void-runner/npc-looks.js'),'utf8');
function deferred(){let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b;});return {promise,resolve,reject};}
function fixture({gate=deferred(),asset='fit-model',empty=false,hair=false}={}){
 let loads=0,clones=0,added=0;
 let onDispose;const scene={uid:'isolated',isDisposed:false,onDisposeObservable:{addOnce(fn){onDispose=fn;}}};
 const piece=()=>({name:'visor',setEnabled(){},dispose(){}});
 const mesh={name:'visor',getTotalVertices:()=>3,clone(){clones++;return {...piece(),clone(){added++;return piece();}};}};
 const root={BABYLON:{},VoidCharacterAppearance:{CATALOG:{looks:{one:{model:asset,base:'female'}}}},VoidAssets:{async loadContainer(def,s){assert.equal(s,scene);loads++;return gate.promise;}}};
 const fit={bodies:{[asset]:{}},reference:{female:asset}},bind=hair?{bodies:{[asset]:{headDims:[]}},parts:{short01:{headDims:[]}}}:{bodies:{}};
 if(hair)root.VoidCharacterFit={FIT_LIMIT:1,headFit:()=>({mismatch:0})};
 const fetch=async url=>({ok:true,json:async()=>String(url).includes('gear-fit')?fit:bind});
 const module={exports:{}};
 new Function('globalThis','module','fetch','document','URL',source)(root,module,fetch,{baseURI:'https://example.invalid/'},URL);
 const node={metadata:{},uniqueId:1,getScene:()=>scene,isDisposed:()=>scene.isDisposed,getChildMeshes:()=>[{name:'body',skeleton:{},parent:{}}]};
 return {api:module.exports,scene,node,gate,asset,look:{id:'own',gear:['gear-visor']},container:{meshes:empty?[]:[mesh],dispose(){}},counts:()=>[loads,clones,added],closeScene(){scene.isDisposed=true;onDispose?.();}};
}
test('strict NPC look readiness waits for actual accessory import while ordinary call returns its id',async()=>{
 const f=fixture();let finished=false;
 const pending=f.api.applyLookReady(f.node,f.asset,f.look).then(x=>{finished=true;return x;});
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(finished,false);assert.deepEqual(f.counts(),[1,0,0]);
 f.gate.resolve(f.container);assert.equal(await pending,true);assert.deepEqual(f.counts(),[1,1,1]);assert.equal(f.node.metadata.npcLookState.pieces,true);
 const g=fixture();assert.equal(g.api.applyLook(g.node,g.asset,g.look),'own');g.gate.resolve(g.container);
 await new Promise(resolve=>setImmediate(resolve));assert.equal(g.node.metadata.npcLookState.pieces,true);
});
test('superseded or disposed NPC look cannot report readiness or attach late pieces',async()=>{
 for(const disposed of [false,true]){
  const f=fixture(),pending=f.api.applyLookReady(f.node,f.asset,f.look);
  await new Promise(resolve=>setImmediate(resolve));
  if(disposed)f.scene.isDisposed=true;else f.api.applyLook(f.node,f.asset,null);
  f.gate.resolve(f.container);assert.equal(await pending,false);assert.equal(f.counts()[2],0);
 }
});
test('strict NPC look readiness propagates load errors, unsupported pieces and empty meshes',async()=>{
 const f=fixture(),pending=f.api.applyLookReady(f.node,f.asset,f.look);
 await new Promise(resolve=>setImmediate(resolve));f.gate.reject(Error('import failure'));
 await assert.rejects(pending,/import failure/);
 const g=fixture({asset:'vr-companion-f'});await assert.rejects(g.api.applyLookReady(g.node,g.asset,g.look),/not permitted/);assert.equal(g.counts()[0],0);
 const h=fixture({empty:true}),p=h.api.applyLookReady(h.node,h.asset,h.look);h.gate.resolve(h.container);await assert.rejects(p,/no mesh/);
});
test('strict NPC look readiness rejects wrong scene and handles synchronous no-piece looks',async()=>{
 const f=fixture();assert.equal(await f.api.applyLookReady(f.node,f.asset,f.look,{scene:{isDisposed:false}}),false);
 assert.equal(await f.api.applyLookReady(f.node,f.asset,{id:'plain'}),true);assert.equal(f.node.metadata.npcLook,'plain');
 assert.equal(await f.api.applyLookReady(f.node,f.asset,null),true);assert.equal(f.node.metadata.npcLook,null);assert.deepEqual(f.counts(),[0,0,0]);
});

test('failed gear fit disposes every allocated template and the owned container before rejecting',async()=>{
 for(const cleanupFails of [false,true]){
  const f=fixture(),disposed=[];
  f.container.meshes=[
   {name:'first',getTotalVertices:()=>3,clone:()=>({setEnabled(){},dispose(){disposed.push('first');if(cleanupFails)throw Error('dispose failure');}})},
   {name:'second',getTotalVertices:()=>3,clone:()=>({setEnabled(){throw Error('fit failure');},dispose(){disposed.push('second');}})}
  ];
  f.container.dispose=()=>disposed.push('container');
  const p=f.api.applyLookReady(f.node,f.asset,f.look);
  f.gate.resolve(f.container);
  await assert.rejects(p,cleanupFails?/fit failure; NPC template cleanup failed/:/fit failure/);
  assert.deepEqual(disposed,['first','second','container']);
  assert.equal(f.node.metadata.npcLookState.pieces,undefined);
 }
});
test('empty gear template releases its owned container and cannot report readiness',async()=>{
 const f=fixture({empty:true});let disposed=0;f.container.dispose=()=>disposed++;
 const p=f.api.applyLookReady(f.node,f.asset,f.look);f.gate.resolve(f.container);
 await assert.rejects(p,/no mesh/);assert.equal(disposed,1);
 assert.equal(f.node.metadata.npcLookState.pieces,undefined);
});
test('missing hairstyle geometry releases the imported container before rejecting',async()=>{
 const f=fixture({hair:true,empty:true});let disposed=0;f.container.dispose=()=>disposed++;
 const p=f.api.applyLookReady(f.node,f.asset,{id:'hair',hair:'short01'});
 f.gate.resolve(f.container);await assert.rejects(p,/hair part has no mesh/);assert.equal(disposed,1);
 assert.equal(f.node.metadata.npcLookState.pieces,undefined);
});

test('scene template drain awaits late imports and stops accessory attachment before scene disposal',async()=>{
 const f=fixture();let disposed=0,finished=false;f.container.dispose=()=>disposed++;
 const ready=f.api.applyLookReady(f.node,f.asset,f.look);
 await new Promise(resolve=>setImmediate(resolve));
 assert.deepEqual(f.counts(),[1,0,0]);
 const drain=f.api.disposeSceneTemplates(f.scene);
 assert.equal(f.api.disposeSceneTemplates(f.scene),drain);
 drain.then(()=>{finished=true;});
 await new Promise(resolve=>setImmediate(resolve));assert.equal(finished,false);
 assert.equal(await f.api.applyLookReady(f.node,f.asset,f.look),false);
 f.gate.resolve(f.container);
 assert.equal(await ready,false);await drain;
 assert.equal(disposed,1);assert.deepEqual(f.counts(),[1,1,0]);
 f.closeScene();await f.api.disposeSceneTemplates(f.scene);assert.equal(disposed,1);
});
test('scene disposal observable and explicit drain share one cleanup operation',async()=>{
 const f=fixture();let disposed=0;f.container.dispose=()=>disposed++;
 const p=f.api.applyLookReady(f.node,f.asset,f.look);
 await new Promise(resolve=>setImmediate(resolve));f.closeScene();
 const drain=f.api.disposeSceneTemplates(f.scene);
 f.gate.resolve(f.container);assert.equal(await p,false);await drain;assert.equal(disposed,1);
});
test('template cleanup error is visible to owner and never becomes a successful second drain',async()=>{
 const f=fixture();let attempts=0;f.container.dispose=()=>{attempts++;throw Error('container disposal failure');};
 const p=f.api.applyLookReady(f.node,f.asset,f.look);
 f.gate.resolve(f.container);assert.equal(await p,true);
 const drain=f.api.disposeSceneTemplates(f.scene);
 await assert.rejects(drain,/NPC scene template cleanup not confirmed/);
 assert.equal(f.api.disposeSceneTemplates(f.scene),drain);
 await assert.rejects(drain,/NPC scene template cleanup not confirmed/);assert.equal(attempts,1);
});
test('already failed template fit with failed cleanup remains quarantined at scene drain',async()=>{
 const f=fixture({empty:true});f.container.dispose=()=>{throw Error('container disposal failure');};
 const p=f.api.applyLookReady(f.node,f.asset,f.look);f.gate.resolve(f.container);
 await assert.rejects(p,/NPC template cleanup failed/);
 await assert.rejects(f.api.disposeSceneTemplates(f.scene),/NPC scene template cleanup not confirmed/);
});
test('draining a scene with no templates prevents later accessory imports',async()=>{
 const f=fixture();await f.api.disposeSceneTemplates(f.scene);
 assert.equal(await f.api.applyLookReady(f.node,f.asset,f.look),false);
 assert.deepEqual(f.counts(),[0,0,0]);
});
