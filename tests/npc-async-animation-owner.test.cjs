'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const source=name=>fs.readFileSync(path.join(__dirname,'..','void-runner',name),'utf8');
const slice=(s,start,end)=>{const a=s.indexOf(start),b=s.indexOf(end,a+start.length);assert.ok(a>=0&&b>a);return s.slice(a,b);};
const deferred=()=>{let resolve;const promise=new Promise(r=>{resolve=r;});return {promise,resolve};};
function pathsFixture(L){return new Function('AL',slice(source('npc-paths.js'),'function applyAnims(','/* Models whose licence')+'return applyAnims;')(()=>L);}
function libraryFixture({load,importWorkshop}){
 const body=slice(source('anim-library.js'),'async function apply(','/* Another model file').replace("import('./rig-workshop.mjs')","importWorkshop()");
 return new Function('root','load','compatible','studioRig','importWorkshop',body+'return apply;')({BABYLON:{}},load,()=>false,()=>false,importWorkshop);
}
function rigFixture({sourceLoad,target}){
 const body=slice(source('rig-workshop.mjs'),'export async function bindSharedMotions(','const blobOf=').replace('export async','async').replace(/import\.meta\.url/g,'"file:///fixture.mjs"');
 const sceneRigs=new WeakMap(),node={isDisposed:()=>false,metadata:null};sceneRigs.set(node,target);
 const bind=new Function('adultMotions','sceneRigs',body+'return bindSharedMotions;')(sourceLoad,sceneRigs);
 return {node,bind};
}
test('NPC animation requests refuse stale ownership before registering or loading a library',async()=>{
 let calls=0;const apply=pathsFixture({register(){calls++;},apply(){calls++;return [];},clip(){return null;}});
 assert.deepEqual(await apply({},'npc-test',['npc-other/idle'],{isCurrent:()=>false}),[]);assert.equal(calls,0);
});
test('NPC animation request forwards exact actor guard and keeps legacy caller options',async()=>{
 const options=[],apply=pathsFixture({apply(n,l,o){options.push(o);return ['idle'];},clip(){return null;}}),guard=()=>true;
 assert.deepEqual(await apply({},'npc-test',['idle'],{isCurrent:guard}),['idle']);assert.equal(options[0].isCurrent,guard);
 await apply({},'npc-test',['idle']);assert.equal(Object.hasOwn(options[1],'isCurrent'),false);
});
test('stale or throwing animation ownership stops before library load',async()=>{
 let calls=0;const apply=libraryFixture({load(){calls++;return null;}}),node={getScene:()=>({}),isDisposed:()=>false};
 assert.deepEqual(await apply(node,'npc-test',{library:'actorcore',isCurrent:()=>false}),[]);
 assert.deepEqual(await apply(node,'npc-test',{library:'actorcore',isCurrent:()=>{throw Error('stale');}}),[]);assert.equal(calls,0);
});
test('ownership lost during ordinary animation library load prevents rig access',async()=>{
 let current=true,reads=0;const loading=deferred(),node={getScene:()=>({}),isDisposed:()=>false,getDescendants(){reads++;return [];}};
 const apply=libraryFixture({load:()=>loading.promise});const pending=apply(node,'npc-test',{library:'actorcore',isCurrent:()=>current});
 current=false;loading.resolve({rest:{}});assert.deepEqual(await pending,[]);assert.equal(reads,0);
});
test('legacy library use still reaches rig validation after load',async()=>{
 let reads=0;const node={getScene:()=>({}),isDisposed:()=>false,getDescendants(){reads++;return [];}};
 const apply=libraryFixture({load:async()=>({rest:{}})});assert.deepEqual(await apply(node,'npc-test',{library:'actorcore'}),[]);assert.equal(reads,1);
});
test('ownership lost while importing shared binder prevents its invocation',async()=>{
 let current=true,calls=0;const loading=deferred(),apply=libraryFixture({importWorkshop:()=>loading.promise});
 const pending=apply({},'npc-test',{library:'crowd:npc-other',only:['idle'],isCurrent:()=>current});
 current=false;loading.resolve({bindSharedMotions(){calls++;return [];}});assert.deepEqual(await pending,[]);assert.equal(calls,0);
});
test('shared binder receives the exact guard after successful import',async()=>{
 let options;const guard=()=>true,apply=libraryFixture({importWorkshop:async()=>({bindSharedMotions(...args){options=args[5];return [];}})});
 assert.deepEqual(await apply({},'npc-test',{library:'crowd:npc-other',isCurrent:guard}),[]);assert.equal(options.isCurrent,guard);
});
test('shared retargeting does not publish metadata after ownership is lost during donor load',async()=>{
 let current=true;const donor=deferred(),f=rigFixture({sourceLoad:()=>donor.promise,target:Promise.resolve({})});
 const pending=f.bind(f.node,'npc-test',[],null,null,{isCurrent:()=>current});
 current=false;donor.resolve({doc:{json:{animations:[]}}});assert.deepEqual(await pending,[]);assert.equal(f.node.metadata,null);
});
test('shared retargeting rechecks ownership after the target rig resolves',async()=>{
 let current=true;const target=deferred(),f=rigFixture({sourceLoad:async()=>({doc:{json:{animations:[]}}}),target:target.promise});
 const pending=f.bind(f.node,'npc-test',[],null,null,{isCurrent:()=>current});
 await Promise.resolve();await Promise.resolve();current=false;target.resolve({});assert.deepEqual(await pending,[]);assert.equal(f.node.metadata,null);
});
test('ordinary NPC arrival shares exact ownership guard with animation and prop work',()=>{
 const s=source('npc-made.js');assert.match(s,/const isCurrent=\(\)=>!disposed&&people\.get\(id\)===p&&p\.node===n&&mountedSession===sessionNow\(\)&&mountedUser===userNow\(\)/);
 assert.match(s,/applyAnims\(n,c\.model,an,\{isCurrent\}\)/);assert.match(s,/installDeferredProps\(p,isCurrent\)/);
});
