/* Guard the actual walking commit boundary, without starting WebGL or the game UI. */
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../void-runner/babylon-integration.js'),'utf8');
const start=source.indexOf('async function enterWalking(id, options = {})');
const end=source.indexOf('function resumeWalking()',start);
assert.ok(start>=0&&end>start);
const enter=source.slice(start,end);
function fixture(){
 const def={id:'neochinatown',district:true,area:'street',quarter:'oldtown',spawn:[1,1.7,2],solids:[]};
 const original={id:'old-room'},state={story:{flags:{}}};
 const events=[],revocations=[],receipts=[];
 const controller=new AbortController();
 const env={def,original,state,events,revocations,receipts,controller,afterPrepare:null,prepareRoom:null,runPreparation:null};
 return Object.assign(env,new Function('env', `
 const {def,original,state,events}=env;
 const VoidExplorationData={locations:{street:def},solAvailable:()=>true};
 const VoidGraphics={busy:false},VoidBabylon={prepareRoom:async(def,task)=>{events.push('prepare');return await env.prepareRoom?.(def,task);},revokeStreetAdmission:()=>env.revocations.push([...events]),commitStreetPreparation:(def,receipt)=>env.receipts.push({def,receipt,location:walkingLocation,walker,events:[...events]})};
 const VoidAudio={event:()=>events.push('door')},VoidShips={hasShip:()=>false};
 let walker=null,walkingLocation=original,mode='walking',preparationGeneration=0,walkRetry=null;
 const clearInput=()=>{},flightUI=()=>{},clearInterval=()=>{};
 const resumeWalking=()=>events.push('resume'),panel=()=>events.push('panel');
 const boundedPrepare=async fn=>{if(env.runPreparation)await env.runPreparation(fn);else await fn({check:()=>{},cancel:()=>events.push('cancel')});await env.afterPrepare?.();};
 ${enter}
 return {enterWalking, supersede:()=>++preparationGeneration, location:()=>walkingLocation, currentWalker:()=>walker, busy:()=>VoidGraphics.busy};
 `)(env));
}
function opts(f,extra={}){return {silent:true,transferOwnsFailure:true,signal:f.controller.signal,onEntered:()=>f.events.push('entered'),...extra};}
function notCommitted(f){assert.equal(f.location(),f.original);assert.equal(f.currentWalker(),null);assert.deepEqual(f.events,['prepare']);assert.equal(f.busy(),false);}
test('walking commit: abort after room preparation skips beforeReveal and preserves caller recovery',async()=>{
 const f=fixture(),reason=Error('cancelled after preparation');
 f.afterPrepare=()=>f.controller.abort(reason);
 await assert.rejects(f.enterWalking('street',opts(f,{beforeReveal:()=>f.events.push('reveal')})),e=>e===reason);
 notCommitted(f);
});
test('walking commit: abort inside asynchronous beforeReveal cannot reveal the destination',async()=>{
 const f=fixture(),reason=Error('cancelled during reveal');
 await assert.rejects(f.enterWalking('street',opts(f,{beforeReveal:async()=>{await Promise.resolve();f.controller.abort(reason);}})),e=>e===reason);
 notCommitted(f);
});
test('walking commit: a valid reveal still commits and calls onEntered once',async()=>{
 const f=fixture();
 await f.enterWalking('street',opts(f,{beforeReveal:async()=>f.events.push('reveal')}));
 assert.equal(f.location(),f.def);assert.equal(f.currentWalker().x,1);assert.deepEqual(f.events,['prepare','reveal','resume','door','entered']);assert.equal(f.busy(),false);
});
test('walking commit: a superseded generation cannot commit after beforeReveal',async()=>{
 const f=fixture();
 await f.enterWalking('street',opts(f,{beforeReveal:async()=>f.supersede()}));
 assert.equal(f.location(),f.original);assert.equal(f.currentWalker(),null);assert.deepEqual(f.events,['prepare']);
});
test('walking commit: a pre-aborted transfer does not prepare a destination',async()=>{
 const f=fixture(),reason=Error('cancelled before preparation');f.controller.abort(reason);
 await assert.rejects(f.enterWalking('street',opts(f)),e=>e===reason);
 assert.deepEqual(f.events,[]);assert.equal(f.location(),f.original);assert.equal(f.busy(),false);
});

test('walking preparation revokes outgoing admission before renderer preparation',async()=>{
 const f=fixture();
 await f.enterWalking('street',opts(f));
 assert.deepEqual(f.revocations,[[]]);assert.equal(f.location(),f.def);
});
test('a pre-aborted walking request leaves outgoing admission untouched',async()=>{
 const f=fixture(),reason=Error('cancelled before preparation');f.controller.abort(reason);
 await assert.rejects(f.enterWalking('street',opts(f)),e=>e===reason);
 assert.deepEqual(f.revocations,[]);assert.equal(f.location(),f.original);
});

// Use the production preparation controller for the actual asynchronous abort
// boundary; the renderer itself remains an injected dependency, not WebGL.
const Preparation=require('../void-runner/preparation.js');
test('walking preparation forwards an in-flight abort to the actual preparation task',async()=>{
 const f=fixture();let activeTask,started,finish;
 const entered=new Promise(resolve=>{started=resolve;});
 const pending=new Promise(resolve=>{finish=resolve;});
 f.runPreparation=fn=>Preparation.run(fn);
 f.prepareRoom=async(def,task)=>{activeTask=task;started();await pending;};
 const work=f.enterWalking('street',opts(f,{beforeReveal:()=>f.events.push('reveal')}));
 await entered;
 try {
  assert.equal(activeTask.signal.aborted,false);
  assert.deepEqual(f.revocations,[[]]);
  f.controller.abort(Error('transfer interrupted during room preparation'));
  assert.equal(activeTask.signal.aborted,true);
 } finally {finish();}
 await assert.rejects(work,/Preparation cancelled/);
 notCommitted(f);
 assert.equal(Preparation.current,null);
});
test('walking preparation detaches transfer abort after successful task completion',async()=>{
 const f=fixture();let activeTask;
 f.runPreparation=fn=>Preparation.run(fn);
 f.prepareRoom=async(def,task)=>{activeTask=task;};
 await f.enterWalking('street',opts(f));
 assert.equal(f.location(),f.def);
 assert.equal(Preparation.current,null);
 assert.equal(activeTask.signal.aborted,false);
 f.controller.abort(Error('transfer ended after walking commit'));
 assert.equal(activeTask.signal.aborted,false);
 assert.deepEqual(f.events,['prepare','resume','door','entered']);
});
test('walking preparation already cancelled by its task does not revoke the outgoing mount',async()=>{
 const f=fixture();
 f.runPreparation=fn=>Preparation.run(task=>{task.cancel();return fn(task);});
 await assert.rejects(f.enterWalking('street',opts(f)),/Preparation cancelled/);
 assert.deepEqual(f.events,[]);
 assert.deepEqual(f.revocations,[]);
 assert.equal(f.location(),f.original);
 assert.equal(f.currentWalker(),null);
 assert.equal(f.busy(),false);
 assert.equal(Preparation.current,null);
});

test('walking receipt is presented only after actual location commit and before reveal',async()=>{
 const f=fixture(),receipt=Object.freeze({});
 f.prepareRoom=()=>receipt;
 await f.enterWalking('street',opts(f,{beforeReveal:()=>{assert.equal(f.receipts.length,0);assert.equal(f.location(),f.original);}}));
 assert.equal(f.receipts.length,1);
 assert.equal(f.receipts[0].def,f.def);
 assert.equal(f.receipts[0].receipt,receipt);
 assert.equal(f.receipts[0].location,f.def);
 assert.equal(f.receipts[0].walker,f.currentWalker());
 assert.deepEqual(f.receipts[0].events,['prepare']);
});
test('walking receipt is not presented after a cancelled or superseded preparation',async()=>{
 for(const action of ['abort','supersede']){
  const f=fixture(),receipt=Object.freeze({});
  f.prepareRoom=()=>receipt;
  const work=f.enterWalking('street',opts(f,{beforeReveal:()=>action==='abort'?f.controller.abort(Error('cancelled')):f.supersede()}));
  if(action==='abort')await assert.rejects(work,/cancelled/);else await work;
  assert.equal(f.receipts.length,0);
  assert.equal(f.location(),f.original);
 }
});
