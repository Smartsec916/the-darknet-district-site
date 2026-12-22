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
 const events=[],revocations=[];
 const controller=new AbortController();
 const env={def,original,state,events,revocations,controller,afterPrepare:null};
 return Object.assign(env,new Function('env', `
 const {def,original,state,events}=env;
 const VoidExplorationData={locations:{street:def},solAvailable:()=>true};
 const VoidGraphics={busy:false},VoidBabylon={prepareRoom:async()=>{events.push('prepare');},revokeStreetAdmission:()=>env.revocations.push([...events])};
 const VoidAudio={event:()=>events.push('door')},VoidShips={hasShip:()=>false};
 let walker=null,walkingLocation=original,mode='walking',preparationGeneration=0,walkRetry=null;
 const clearInput=()=>{},flightUI=()=>{},clearInterval=()=>{};
 const resumeWalking=()=>events.push('resume'),panel=()=>events.push('panel');
 const boundedPrepare=async fn=>{await fn({check:()=>{},cancel:()=>events.push('cancel')});await env.afterPrepare?.();};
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
