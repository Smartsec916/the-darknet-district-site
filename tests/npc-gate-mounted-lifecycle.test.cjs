'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const source=readFileSync(require.resolve('../void-runner/npc-made.js'),'utf8');
function part(a,b){const i=source.indexOf(a),j=source.indexOf(b,i);assert.ok(i>=0&&j>i);return source.slice(i,j);}
const spawnGuardSource=part('  function gateSpawnBlocked(id){','  function arrive(id,c,P)');
const pinSource=part('  function gatePinned(p){','  function step(p,dt,cam)');
const syncSource=part('  function sync(){','  function tick(dt){');
function fixture(kind){
 const session={},user={},destinationOwner={},sourceOwner={},c={model:'old'};let enabled=true,dead=false,enableHook=()=>{},retireAllowed=true,restoreAllowed=false;const node={isEnabled:()=>enabled,isDisposed:()=>dead,setEnabled(v){enabled=v;enableHook(v);}},p={id:'iris',c,node,going:false},people=new Map([['iris',p]]),items=new Map([['iris',{}]]),L={interactions:[items.get('iris')]},retired=new Map(),retiring=new Set();
 let pinned=true,currentSession=session,currentUser=user,disposed=false,scene='street',removed=0,arrived=0;
 const root={VoidGateTransit:{actorGatePinned:(id,n)=>pinned&&id==='iris'&&n===node},VoidApartments:{districtPair:kind==='residence'?{iris:true}:{}}};
 const cs=kind==='deleted'?{}:{iris:kind==='changed'?{model:'new'}:c};
 const deps={sourceLedger:null,root,people,items,retired,retiring,sourceOwnership:{canRetire:s=>retireAllowed&&s.actor==='iris'&&s.identity===node&&s.destinationOwner===destinationOwner,canRestore:s=>restoreAllowed&&s.sourceOwner===sourceOwner&&s.destinationOwner===destinationOwner},destroyMountedActor:p=>{if(p.node===node)dead=true;},HERE:new Set(['avenue']),wl:()=>L,cache:()=>null,chars:()=>cs,camNow:()=>null,present:()=>kind!=='schedule',atHome:()=>kind==='home',inView:()=>false,leave:id=>{removed++;people.delete(id);},residentOuting:()=>({area:'flat'}),planOf:()=>({area:kind==='area'?'port':'avenue',mode:'stay',x:2,z:3}),areaOfPlan:p=>p.area,away:new Set(),seenAt:()=>false,has:()=>true,ask:()=>{},arrive:(id,c,P)=>{arrived++;people.set(id,{id,c,node:{isEnabled:()=>true}});},itemFor:id=>items.get(id),nameCards:()=>{},where:{get scene(){return scene;}},mountedSession:session,mountedUser:user,sessionNow:()=>currentSession,userNow:()=>currentUser};
 const {sync,gatePinned,retireSource,restoreSource,sourceSuppressed}=new Function(...Object.keys(deps),'let disposed=false;'+spawnGuardSource+pinSource+syncSource+'\nreturn {sync,gatePinned,retireSource,restoreSource,sourceSuppressed};')(...Object.values(deps));
 return {sync,p,node,people,L,gatePinned,sourceSuppressed,destinationOwner,sourceOwner,retire:(id='iris',identity=node,owner=destinationOwner)=>retireSource(id,identity,owner),restore:(ticket,owner=sourceOwner)=>restoreSource(ticket,owner),allowRestore:()=>{restoreAllowed=true;},denyRetire:()=>{retireAllowed=false;},hook:f=>{enableHook=f;},dead:()=>dead,release:()=>{pinned=false;},switchSession:()=>{currentSession={};},switchUser:()=>{currentUser={};},otherScene:()=>{scene='interior';},removed:()=>removed,arrived:()=>arrived};
}
for(const kind of ['deleted','schedule','home','area','changed','residence'])test('active mounted checkpoint pin defers '+kind+' synchronization',()=>{
 const f=fixture(kind);f.sync();assert.equal(f.people.get('iris'),f.p);assert.equal(f.removed(),0);assert.equal(f.arrived(),0);assert.equal(f.L.interactions.length,0);
 f.release();f.sync();assert.equal(f.removed(),1);
 if(kind==='changed'){assert.equal(f.arrived(),1);assert.notEqual(f.people.get('iris'),f.p);}
 else assert.equal(f.people.has('iris'),false);
});
test('mounted pin does not carry across account, session, scene or replacement identity',()=>{
 for(const change of ['switchSession','switchUser','otherScene']){
  const f=fixture('deleted');assert.equal(f.gatePinned(f.p),true);assert.equal(f.gatePinned({...f.p,node:{}}),false);
  f[change]();assert.equal(f.gatePinned(f.p),false);f.sync();assert.equal(f.removed(),1);
 }
});

test('exact source retirement disables and removes the original actor and suppresses local respawn',()=>{
 const f=fixture('ordinary'),t=f.retire();assert.ok(t);assert.equal(f.node.isEnabled(),false);assert.equal(f.people.has('iris'),false);assert.equal(f.L.interactions.length,0);assert.equal(f.sourceSuppressed('iris'),true);f.release();f.sync();assert.equal(f.arrived(),0);assert.equal(f.retire(),null);
});
test('retirement rejects foreign identity, owner, lost pin and denied ownership',()=>{
 for(const kind of ['identity','owner','pin','policy']){const f=fixture('ordinary');if(kind==='pin')f.release();if(kind==='policy')f.denyRetire();assert.equal(f.retire('iris',kind==='identity'?{}:f.node,kind==='owner'?{}:f.destinationOwner),null);assert.equal(f.people.get('iris'),f.p);assert.equal(f.node.isEnabled(),true);}
});
test('lost ownership while disabling restores exact original source and leaves no tombstone',()=>{
 const f=fixture('ordinary');f.hook(v=>{if(!v)f.denyRetire();});assert.equal(f.retire(),null);assert.equal(f.people.get('iris'),f.p);assert.equal(f.node.isEnabled(),true);assert.equal(f.sourceSuppressed('iris'),false);
});
test('retirement guards reentrant retirement and sync while the node is disabled',()=>{
 const f=fixture('ordinary');f.hook(v=>{if(!v){assert.equal(f.retire(),null);f.sync();assert.equal(f.people.get('iris'),f.p);assert.equal(f.arrived(),0);}});assert.ok(f.retire());assert.equal(f.people.has('iris'),false);
});
test('rollback requires the exact ticket and restored source owner and remounts the same node',()=>{
 const f=fixture('ordinary'),t=f.retire();assert.ok(t);assert.equal(f.restore(t),false);f.allowRestore();assert.equal(f.restore({}),false);assert.equal(f.restore(t,{}),false);assert.equal(f.restore(t),true);assert.equal(f.people.get('iris'),f.p);assert.equal(f.node.isEnabled(),true);assert.equal(f.sourceSuppressed('iris'),false);assert.equal(f.restore(t),false);f.sync();assert.equal(f.arrived(),0);
});
test('stale account or session cannot restore retired source; stale scene cleanup disposes it',()=>{
 for(const change of ['switchSession','switchUser','otherScene']){const f=fixture('ordinary'),t=f.retire();assert.ok(t);f.allowRestore();f[change]();assert.equal(f.restore(t),false);f.sync();assert.equal(f.dead(),true);assert.equal(f.sourceSuppressed('iris'),false);}
});
test('rollback never overwrites a replacement mounted node',()=>{
 const f=fixture('ordinary'),t=f.retire(),replacement={id:'iris',node:{}};assert.ok(t);f.allowRestore();f.people.set('iris',replacement);assert.equal(f.restore(t),false);assert.equal(f.people.get('iris'),replacement);assert.equal(f.node.isEnabled(),false);
});
