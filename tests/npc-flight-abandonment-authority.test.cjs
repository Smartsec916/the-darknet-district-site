/* Exercise actual campaign adapter boundaries without starting WebGL. */
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../void-runner/babylon-integration.js'),'utf8');
function part(start,end){const a=source.indexOf(start),b=source.indexOf(end,a);assert.ok(a>=0&&b>a);return source.slice(a,b);}
const launchSource=part('const migrationLaunch = launch;','const migrationEscortImpact');
const resetSource=part('const migrationJourney = newJourney;','function interactWalking()');
function fixture({owned=true,hasRoute=true,pending=null}={}){
 const env={owned,hasRoute,pending,events:[],owner:{},location:{id:'street'},walker:{x:1}};
 return Object.assign(env,new Function('env',`
 let launch=()=>env.events.push('launch'),newJourney=()=>env.events.push('reset');
 let walkingLocation=env.location,walker=env.walker,escortShip={},preparationGeneration=4,preparingLaunch=env.pending;
 let ambientTraffic,walkingKeys=new Set(['w']);
 const VoidFlightSession={active:env.owner,owns:o=>env.owned&&o===env.owner};
 const VoidBabylon={revokeStreetAdmission:()=>env.events.push(['revoke',walkingLocation,walker,preparationGeneration])};
 const VoidTraffic={create:()=>({})},document={exitPointerLock:()=>{}},C={flight:()=>env.hasRoute},state={},trialGear=false;
 const dock=()=>env.events.push('dock'),announce=()=>{};
 const VoidGraphics={},preparationPanel=()=>env.events.push('panel'),performance={now:()=>0},setInterval=()=>1,clearInterval=()=>{};
 const boundedPrepare=async()=>{env.events.push('prepare');env.owned=false;};
 ${launchSource}
 ${resetSource}
 return {launch,newJourney,scope:()=>[walkingLocation,walker,preparationGeneration]};
 `)(env));
}
test('accepted flight departure revokes exact walking scope before preparation',async()=>{
 const f=fixture();await f.launch();
 assert.deepEqual(f.events,[['revoke',f.location,f.walker,4],'panel','prepare']);assert.deepEqual(f.scope(),[null,null,5]);
});
test('unowned flight departure cannot revoke current walking scope',()=>{
 const f=fixture({owned:false});f.launch();assert.deepEqual(f.events,[]);assert.deepEqual(f.scope(),[f.location,f.walker,4]);
});
test('queued departure that loses its session cannot revoke current walking scope',async()=>{
 let done;const pending=new Promise(resolve=>{done=resolve;});const f=fixture({pending});const request=f.launch();f.owned=false;done();await request;
 assert.deepEqual(f.events,[]);assert.deepEqual(f.scope(),[f.location,f.walker,4]);
});
test('route refusal still revokes before existing dock fallback abandons walking',()=>{
 const f=fixture({hasRoute:false});f.launch();assert.deepEqual(f.events,[['revoke',f.location,f.walker,4],'dock']);assert.deepEqual(f.scope(),[null,null,4]);
});
test('new campaign revokes old mount before clearing walking scope and resetting',()=>{
 const f=fixture();f.newJourney();assert.deepEqual(f.events,[['revoke',f.location,f.walker,4],'reset']);assert.deepEqual(f.scope(),[null,null,5]);
});
