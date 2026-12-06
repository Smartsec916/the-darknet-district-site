'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {createDestinationMount}=require('../void-runner/ncz-npc-destination.js');
function fixture(){
 const sourceScene={},sourceIdentity={},scene={},parent={getScene:()=>scene},session={};
 const scope={account:'pilot',session,actor:'iris',generation:1,leg:0,link:'north-link',lane:'north:foot-w',from:'oldtown',to:'avenue',sourceScene,sourceIdentity};
 const baseline=[{id:'door',position:[1,2,3],size:[1,2,3],open:false}];
 let active=true,resourcesDisposed=0,gatesDisposed=0,opts,ticks=0,override=null,failBuild=false,failTick=false,failDispose=false,failObserve=false,resourceFailure=null,onResourceDispose=()=>{},onTick=()=>{};
 const Q={valid:q=>['oldtown','avenue','port'].includes(q)?q:null,lane:k=>k===scope.lane?{kind:'foot',gate:'north'}:null,gate:()=>({id:'north'}),endOf:(g,q)=>q==='oldtown'?'lo':q==='avenue'?'hi':null,beyond:(g,q)=>({quarter:q==='oldtown'?'avenue':'oldtown'}),solids:()=>baseline};
 const makeScene=()=>override||{scene,parent,dispose(){resourcesDisposed++;onResourceDispose();if(resourceFailure==='throw')throw Error('scene disposal');if(resourceFailure==='false')return false;}};
 const buildGate=o=>{opts=o;if(failBuild)throw Error('build');return {quarter:o.quarter,dispose(){gatesDisposed++;if(failDispose)throw Error('dispose');},tick(){if(failTick)throw Error('tick');ticks++;onTick();},actorPosition(id){if(failObserve)throw Error('observe');const node=o.actorPeople().get(id)?.node;return node?{...node.position,quarter:o.quarter,identity:node}:null;}};};
 const mount=createDestinationMount({Q,makeScene,buildGate,isCurrent:s=>active&&s.session===session&&s.generation===1});
 const actor=()=>({getScene:()=>scene,isEnabled:()=>true,isDisposed:()=>false,position:{x:2,z:3}});
 return {scope,mount,scene,sourceScene,sourceIdentity,baseline,actor,opts:()=>opts,counts:()=>[gatesDisposed,resourcesDisposed,ticks],invalidate:()=>{active=false;},override:r=>{override=r;},failBuild:()=>{failBuild=true;},failTick:()=>{failTick=true;},failDispose:()=>{failDispose=true;},failObserve:()=>{failObserve=true;},failResources:v=>{resourceFailure=v;},onResourceDispose:f=>{onResourceDispose=f;},onTick:f=>{onTick=f;},reactivate:()=>{active=true;}};
}
test('destination owns cloned collision solids and sealed local gate context',()=>{
 const f=fixture(),m=f.mount.open(f.scope);assert.ok(m);
 const o=f.opts();assert.equal(o.scene,f.scene);assert.equal(o.quarter,'avenue');
 assert.deepEqual(o.doorContext.traffic(),{walker:null,riding:false});assert.equal(o.doorContext.initialSecured(),true);
 const solids=o.doorContext.solids();assert.notEqual(solids,f.baseline);solids[0].open=true;solids[0].position[0]=99;assert.equal(f.baseline[0].open,false);assert.equal(f.baseline[0].position[0],1);
 assert.equal(m.observe(),null);assert.equal(m.close(),true);assert.deepEqual(f.counts(),[1,1,0]);
});
test('mount only observes exact enabled destination node; no source actor reuse',()=>{
 const f=fixture(),m=f.mount.open(f.scope),a=f.actor();
 assert.equal(m.attach(f.sourceIdentity),false);assert.equal(m.attach({...a,getScene:()=>f.sourceScene}),false);
 assert.equal(m.attach({...a,isEnabled:()=>false}),false);assert.equal(m.attach(a),true);assert.equal(m.attach(f.actor()),false);
 assert.equal(m.observe().identity,a);assert.equal(m.observe().quarter,'avenue');
 a.isDisposed=()=>true;assert.equal(m.observe(),null);m.close();assert.equal(f.opts().actorPeople().size,0);
});
test('wrong route, stale scope and source scene are rejected without source disposal',()=>{
 const f=fixture();assert.equal(f.mount.open({...f.scope,to:'port'}),null);assert.equal(f.mount.open({...f.scope,session:{}}),null);
 let destroyed=0;f.override({scene:f.sourceScene,parent:{getScene:()=>f.sourceScene},dispose(){destroyed++;}});
 assert.equal(f.mount.open(f.scope),null);assert.equal(destroyed,0);assert.equal(f.opts(),undefined);
});
test('only one mount is reserved; close is idempotent and old handles stay inert',()=>{
 const f=fixture(),a=f.mount.open(f.scope);assert.ok(a);assert.equal(f.mount.open(f.scope),null);assert.equal(a.close(),true);assert.equal(a.close(),true);
 const b=f.mount.open(f.scope);assert.ok(b);assert.equal(a.tick(1,1),false);assert.equal(a.attach(f.actor()),false);assert.equal(a.observe(),null);
 assert.equal(b.tick(1,1),true);b.close();assert.deepEqual(f.counts(),[2,2,1]);
});
test('session invalidation closes resources before any further observation or ticking',()=>{
 const f=fixture(),m=f.mount.open(f.scope);assert.equal(m.attach(f.actor()),true);f.invalidate();
 assert.equal(m.observe(),null);assert.equal(m.tick(1,1),false);assert.deepEqual(f.counts(),[1,1,0]);assert.equal(f.mount.open(f.scope),null);
});
test('gate construction failure disposes only isolated resources',()=>{
 const f=fixture();f.failBuild();assert.equal(f.mount.open(f.scope),null);assert.deepEqual(f.counts(),[0,1,0]);
});
test('tick failure tears down; invalid time cannot drive gate',()=>{
 const f=fixture(),m=f.mount.open(f.scope);assert.equal(m.tick(-1,1),false);assert.equal(m.tick(NaN,1),false);
 f.failTick();assert.equal(m.tick(1,1),false);assert.deepEqual(f.counts(),[1,1,0]);assert.equal(m.tick(1,1),false);
});
test('gate disposal error still cleans isolated scene and releases reservation',()=>{
 const f=fixture(),m=f.mount.open(f.scope);f.failDispose();assert.equal(m.close(),false);assert.equal(m.close(),false);assert.deepEqual(f.counts(),[1,1,0]);assert.ok(f.mount.open(f.scope));
});
test('observation error invalidates mount and cleans up',()=>{
 const f=fixture(),m=f.mount.open(f.scope);assert.ok(m.attach(f.actor()));f.failObserve();assert.equal(m.observe(),null);assert.deepEqual(f.counts(),[1,1,0]);
});

for(const failure of ['throw','false'])test('failed scene disposal quarantines destination slot: '+failure,()=>{
 const f=fixture(),m=f.mount.open(f.scope);assert.ok(m.attach(f.actor()));
 f.failResources(failure);assert.equal(m.close(),false);assert.equal(m.close(),false);
 assert.equal(m.observe(),null);assert.equal(m.tick(.08,1),false);
 assert.equal(f.mount.open(f.scope),null);assert.deepEqual(f.counts(),[1,1,0]);
});
test('reentrant close cannot acknowledge an unfinished scene disposal',()=>{
 const f=fixture(),m=f.mount.open(f.scope);let nested;
 f.onResourceDispose(()=>{nested=m.close();assert.equal(f.mount.open(f.scope),null);});
 assert.equal(m.close(),true);assert.equal(nested,false);assert.deepEqual(f.counts(),[1,1,0]);
 f.onResourceDispose(()=>{});const next=f.mount.open(f.scope);assert.ok(next);assert.equal(next.close(),true);
});
test('failed scene disposal after scope invalidation does not admit a replacement account or actor',()=>{
 const f=fixture(),m=f.mount.open(f.scope);assert.ok(m.attach(f.actor()));f.failResources('throw');f.invalidate();
 assert.equal(m.observe(),null);assert.equal(m.close(),false);assert.deepEqual(f.counts(),[1,1,0]);
 f.reactivate();assert.equal(f.mount.open({...f.scope,account:'other',actor:'another'}),null);
});

test('scope invalidated inside a destination tick cannot acknowledge a successful frame',()=>{
 const f=fixture(),m=f.mount.open(f.scope);assert.ok(m);assert.ok(m.attach(f.actor()));
 f.onTick(()=>f.invalidate());assert.equal(m.tick(.08,1),false);
 assert.deepEqual(f.counts(),[1,1,1]);assert.equal(m.observe(),null);
});
test('destination tick cannot acknowledge an already closed mount after a reentrant teardown',()=>{
 const f=fixture(),m=f.mount.open(f.scope);assert.ok(m);
 f.onTick(()=>assert.equal(m.close(),true));assert.equal(m.tick(.08,1),false);
 assert.deepEqual(f.counts(),[1,1,1]);assert.equal(m.tick(.08,2),false);
});

test('destination attachment cannot publish an actor after a node callback closes its scene',()=>{
 const f=fixture(),m=f.mount.open(f.scope),a=f.actor();
 a.isEnabled=()=>{m.close();return true;};
 assert.equal(m.attach(a),false);assert.equal(f.opts().actorPeople().size,0);
 assert.deepEqual(f.counts(),[1,1,0]);assert.equal(m.observe(),null);
});
test('nested destination attachment cannot replace the actor being attached',()=>{
 const f=fixture(),m=f.mount.open(f.scope),a=f.actor(),b=f.actor();let attempted=false,nested;
 a.isEnabled=()=>{if(!attempted){attempted=true;nested=m.attach(b);}return true;};
 assert.equal(m.attach(a),true);assert.equal(nested,false);
 assert.equal(m.observe().identity,a);assert.equal(f.opts().actorPeople().size,1);
 m.close();
});
test('destination attachment rejects scope invalidation while reading actor position',()=>{
 const f=fixture(),m=f.mount.open(f.scope),a=f.actor();
 Object.defineProperty(a,'position',{get(){f.invalidate();return {x:2,z:3};}});
 assert.equal(m.attach(a),false);assert.equal(f.opts().actorPeople().size,0);
 assert.deepEqual(f.counts(),[1,1,0]);
});

test('destination observation cannot return evidence after the final node usability check closes the scene',()=>{
 const f=fixture(),m=f.mount.open(f.scope),a=f.actor();assert.ok(m.attach(a));let reads=0;
 a.isEnabled=()=>{if(++reads===2)m.close();return true;};
 assert.equal(m.observe(),null);assert.deepEqual(f.counts(),[1,1,0]);
});
test('destination observation rejects scope invalidated by the final node usability check',()=>{
 const f=fixture(),m=f.mount.open(f.scope),a=f.actor();assert.ok(m.attach(a));let reads=0;
 a.isEnabled=()=>{if(++reads===2)f.invalidate();return true;};
 assert.equal(m.observe(),null);assert.deepEqual(f.counts(),[1,1,0]);
});
test('nested destination observation cannot emit competing evidence',()=>{
 const f=fixture(),m=f.mount.open(f.scope),a=f.actor();assert.ok(m.attach(a));let entered=false,nested;
 a.isEnabled=()=>{if(!entered){entered=true;nested=m.observe();}return true;};
 assert.equal(m.observe().identity,a);assert.equal(nested,null);assert.equal(m.close(),true);
});
