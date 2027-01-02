'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'..','void-runner/npc-made.js'),'utf8');
function fixture({nativeScene=null,makeNode=null,sourceGeneration=5,readCompletedMountGeneration=null}={}){
 const a=source.indexOf('  const stagedVisibleArrivals=new Map()'),b=source.indexOf('  function sync()',a);
 assert.ok(a>=0&&b>a);
 const scene=nativeScene||{isDisposed:false},session={},owner=Object.freeze({actor:'monk',account:'pilot',session,generation:4,leg:1,quarter:'avenue',x:10,z:20}),gates={quarter:'avenue'};
 const character={model:'monk',name:'Monk'},people=new Map(),retired=new Map(),driver={},here=new Set(['avenue']),plan={area:'avenue',entry:{x:10,z:20},why:'schedule',key:'sched:1',mode:'stay',x:15,z:24,yaw:1,actions:['idle']};
 let row=owner,retained=owner,active=true,preempt=false,loaded=true,asked=0,clones=0,disposeFails=false,disableFails=false,cloneHook=()=>{},lookHook=()=>{},released=0,adoptions=0,pending=false,adoptHook=()=>{},enableHook=()=>{};
 const nodes=[];
 const root={VoidBabylon:{district:{gates}},VoidLiveContent:{scheduledTravelPlan:()=>preempt?null:plan},VoidNPCEscort:{mayEnter:()=>({ok:true})},
  VoidCrowd:{animate:()=>({has:c=>c==='idle',setActive(){},dispose(){}})}};
 const X={scheduledScenePlan:(id,p)=>p};
 const A={instance(){clones++;
  if(makeNode){
   const n=makeNode(scene),setEnabled=n.setEnabled.bind(n),dispose=n.dispose.bind(n);
   n.setEnabled=v=>{if(!v&&disableFails)throw Error('renderer disable failed');setEnabled(v);if(v)enableHook();};
   n.dispose=(...args)=>{if(!disposeFails)return dispose(...args);};
   nodes.push(n);cloneHook();return n;
  }
  let enabled=true,dead=false;const mesh={isVisible:true,visibility:1,setEnabled(v){this.enabled=v;},enabled:true};
  const n={metadata:{},position:{set(x,y,z){Object.assign(this,{x,y,z});}},rotation:{},
  getChildMeshes:()=>[mesh],getScene:()=>scene,isEnabled:()=>enabled,setEnabled:v=>{if(!v&&disableFails)throw Error('renderer disable failed');enabled=v;if(v)enableHook();},isDisposed:()=>dead,
  dispose(){if(!disposeFails)dead=true;}};nodes.push(n);cloneHook();return n;}};
 const args={root,scene,parent:{},cfg:{blend:.1},where:{scene:'street',quarter:'avenue'},sourceGeneration,readCompletedMountGeneration,ownedDriver:driver,
  sourceLedger:{read:()=>row,releaseDisposedRebound:o=>{if(o!==row||!o.identity.isDisposed())return false;row=null;released++;return true;}},
  destinationRegistry:{retainedOwner:()=>retained,adoptVisibleArrival:(o,c,valid)=>{adoptions++;if(o!==row||o!==retained||!valid()||pending)return null;row=Object.freeze({...o,identity:c.identity,controller:c.controller});retained=null;adoptHook();return row;}},mountedAccount:'pilot',mountedSession:session,people,retired,HERE:here,SEAT_BACK_STREET:.1,
  chars:()=>({monk:character}),NPX:()=>X,gateSourcePolicy:()=>active?driver:null,sourceSuppressed:()=>false,present:()=>true,atHome:()=>false,convo:()=>false,
  Ar:{areaOf:()=> 'avenue'},modelOf:()=>({clips:['idle']}),has:()=>loaded,ask:()=>{asked++;},A,yAt:()=>.18,
  NPL:()=>({applyLook(){lookHook();}}),destroyMountedActor:p=>{p.anim?.dispose();p.node.dispose();}};
 const impl=new Function(...Object.keys(args),source.slice(a,b)+'return {stageVisibleArrival,discardVisibleArrivals,cleanupPublishedVisibleArrivals};')(...Object.values(args));
 return {...impl,owner,people,retired,plan,nodes,clones:()=>clones,asked:()=>asked,released:()=>released,
  preempt:v=>{preempt=v;},active:v=>{active=v;},loaded:v=>{loaded=v;},failDispose:v=>{disposeFails=v;},failDisable:v=>{disableFails=v;},
  onClone:f=>{cloneHook=f;},onLook:f=>{lookHook=f;},rebind:n=>{row={...owner,identity:n};retained=null;},
  row:()=>row,adoptions:()=>adoptions,pending:v=>{pending=v;},onAdopt:f=>{adoptHook=f;},onEnable:f=>{enableHook=f;},replaceRow:o=>{row=o;}};
}
test('explicit visible arrival stages exact disabled model outside live people and prevents a duplicate',()=>{
 const f=fixture(),s=f.stageVisibleArrival(f.owner,()=>true);
 assert.ok(s);assert.ok(Object.isFrozen(s.candidate));assert.equal(s.candidate.identity.isEnabled(),false);
 assert.equal(s.candidate.identity.position.x,10);assert.equal(s.candidate.identity.position.z,20);
 assert.equal(s.candidate.leg,1);assert.equal(f.people.size,0);assert.equal(f.clones(),1);
 assert.equal(f.stageVisibleArrival(f.owner,()=>true),null);assert.equal(s.current(),true);
 assert.equal(s.discard(),true);assert.equal(s.candidate.identity.isDisposed(),true);assert.equal(f.row(),f.owner);
});
test('mission preemption and unapproved renderer deny staging before clone; unloaded asset requests preparation only',()=>{
 const f=fixture();f.preempt(true);assert.equal(f.stageVisibleArrival(f.owner,()=>true),null);
 f.preempt(false);assert.equal(f.stageVisibleArrival(f.owner,()=>false),null);assert.equal(f.clones(),0);
 f.loaded(false);assert.equal(f.stageVisibleArrival(f.owner,()=>true),null);assert.equal(f.asked(),1);assert.equal(f.clones(),0);
});
test('scope changes during clone or look preparation destroy the staged model without publishing',()=>{
 for(const hook of ['onClone','onLook']){const f=fixture();f[hook](()=>f.active(false));
  assert.equal(f.stageVisibleArrival(f.owner,()=>true),null);assert.equal(f.nodes[0].isDisposed(),true);
  assert.equal(f.people.size,0);assert.equal(f.row(),f.owner);}
});
test('unconfirmed stage disposal retains exact clone for retry and blocks another stage',()=>{
 const f=fixture();f.failDispose(true);const s=f.stageVisibleArrival(f.owner,()=>true);
 assert.ok(s);assert.equal(s.discard(),false);assert.equal(f.stageVisibleArrival(f.owner,()=>true),null);
 f.failDispose(false);assert.equal(f.discardVisibleArrivals(),1);assert.equal(f.nodes[0].isDisposed(),true);
 assert.equal(f.row(),f.owner);assert.ok(f.stageVisibleArrival(f.owner,()=>true));
});
test('disposing a staged clone after an exact rebind releases only that rebound owner',()=>{
 const f=fixture(),s=f.stageVisibleArrival(f.owner,()=>true);assert.ok(s);f.rebind(s.candidate.identity);
 assert.equal(s.current(),false);assert.equal(s.discard(),true);assert.equal(f.released(),1);assert.equal(f.row(),null);
});

test('staged clone adopts same-leg ownership only after retained cleanup, and never publishes itself',()=>{
 const f=fixture(),s=f.stageVisibleArrival(f.owner,()=>true);assert.ok(s);
 f.pending(true);assert.equal(s.adopt(),null);assert.equal(s.current(),true);assert.equal(f.row(),f.owner);
 f.pending(false);const next=s.adopt();assert.ok(next);assert.equal(next,f.row());assert.equal(next.leg,f.owner.leg);
 assert.equal(next.identity,s.candidate.identity);assert.equal(next.controller,s.candidate.controller);
 assert.equal(s.current(),false);assert.equal(s.reboundCurrent(),true);assert.equal(next.identity.isEnabled(),false);
 assert.equal(f.people.size,0);assert.equal(f.clones(),1);assert.equal(f.adoptions(),2);
 assert.equal(s.adopt(),next);assert.equal(f.adoptions(),2);
 assert.equal(s.discard(),true);assert.equal(f.released(),1);
});
test('post-rebind mission preemption disposes the exact disabled clone and releases its row',()=>{
 const f=fixture(),s=f.stageVisibleArrival(f.owner,()=>true);assert.ok(s);
 f.onAdopt(()=>f.preempt(true));assert.equal(s.adopt(),null);
 assert.equal(s.candidate.identity.isDisposed(),true);assert.equal(f.row(),null);
 assert.equal(f.released(),1);assert.equal(f.people.size,0);
});
test('reentrant adoption callback cannot run a second ownership transaction',()=>{
 const f=fixture(),s=f.stageVisibleArrival(f.owner,()=>true);assert.ok(s);
 f.onAdopt(()=>assert.equal(s.adopt(),null));assert.ok(s.adopt());
 assert.equal(f.adoptions(),1);assert.equal(s.reboundCurrent(),true);assert.equal(f.people.size,0);
});
test('post-rebind scope loss retains a failed disposal obligation for later cleanup',()=>{
 const f=fixture(),s=f.stageVisibleArrival(f.owner,()=>true);assert.ok(s);
 f.failDispose(true);f.onAdopt(()=>f.active(false));assert.equal(s.adopt(),null);
 assert.equal(f.row().identity,s.candidate.identity);assert.equal(s.reboundCurrent(),false);
 assert.equal(s.candidate.identity.isEnabled(),false);assert.equal(f.people.size,0);
 f.active(true);f.failDispose(false);assert.equal(f.discardVisibleArrivals(),1);assert.equal(f.row(),null);
});

test('renderer attestation cannot reenter adoption before the ownership transaction is locked',()=>{
 const f=fixture();let s=null,attempts=0;
 s=f.stageVisibleArrival(f.owner,()=>{
  if(s&&attempts===0){attempts++;assert.equal(s.adopt(),null);}
  return true;
 });
 assert.ok(s);assert.ok(s.adopt());assert.equal(attempts,1);assert.equal(f.adoptions(),1);
 assert.equal(s.reboundCurrent(),true);assert.equal(f.people.size,0);
});

test('pending adoption cannot resume while a mission owns the destination, and retries the same disabled clone after clearance',()=>{
 const f=fixture(),s=f.stageVisibleArrival(f.owner,()=>true);assert.ok(s);
 f.pending(true);assert.equal(s.adopt(),null);assert.equal(f.adoptions(),1);
 f.pending(false);f.preempt(true);assert.equal(s.adopt(),null);assert.equal(f.adoptions(),1);
 assert.equal(f.row(),f.owner);assert.equal(s.candidate.identity.isEnabled(),false);assert.equal(f.people.size,0);
 f.preempt(false);const next=s.adopt();assert.ok(next);assert.equal(next.identity,s.candidate.identity);
 assert.equal(next.leg,f.owner.leg);assert.equal(f.clones(),1);assert.equal(f.adoptions(),2);
 assert.equal(s.reboundCurrent(),true);assert.equal(f.people.size,0);assert.equal(s.discard(),true);
});
test('renderer attestation cannot stage a clone whose entry position changed during attestation',()=>{
 const f=fixture();
 const s=f.stageVisibleArrival(f.owner,(_owner,candidate)=>{
  if(candidate)candidate.identity.position.x+=1;
  return true;
 });
 assert.equal(s,null);assert.equal(f.clones(),1);assert.equal(f.nodes[0].isDisposed(),true);
 assert.equal(f.people.size,0);assert.equal(f.row(),f.owner);assert.equal(f.adoptions(),0);
});
test('a rebound clone moved by the ownership callback is retired before it can enter live people',()=>{
 const f=fixture(),s=f.stageVisibleArrival(f.owner,()=>true);assert.ok(s);
 f.onAdopt(()=>{s.candidate.identity.position.z+=1;});
 assert.equal(s.adopt(),null);assert.equal(s.candidate.identity.isDisposed(),true);
 assert.equal(f.row(),null);assert.equal(f.released(),1);assert.equal(f.people.size,0);
});

test('publication requires exact adopted owner and initializes normal routine at entry, not destination',()=>{
 const f=fixture(),s=f.stageVisibleArrival(f.owner,()=>true);assert.ok(s);
 assert.equal(s.publish(),null);f.pending(true);assert.equal(s.adopt(),null);assert.equal(s.publish(),null);
 f.pending(false);const o=s.adopt();assert.ok(o);assert.equal(s.publish(),o);
 const p=f.people.get('monk');assert.ok(p);assert.equal(p.node,s.candidate.identity);
 assert.equal(p.node.isEnabled(),true);assert.equal(p.s.mode,'plan-go');assert.equal(p.s.x,10);assert.equal(p.s.z,20);
 assert.equal(p.s.yaw,1);assert.equal(p.node.rotation.y,1);assert.equal(p.plan.x,15);assert.equal(p.key,f.plan.key);
 assert.equal(p.plan===f.plan,false);assert.equal(f.clones(),1);assert.equal(f.adoptions(),2);
 assert.equal(s.publish(),null);assert.equal(s.discard(),false);assert.equal(f.discardVisibleArrivals(),0);
 assert.equal(f.cleanupPublishedVisibleArrivals(),0);assert.equal(f.row(),o);
 f.people.delete('monk');assert.equal(f.cleanupPublishedVisibleArrivals(),1);assert.equal(f.row(),null);
 assert.equal(p.node.isDisposed(),true);assert.equal(f.released(),1);
});
test('renderer must attest enabled boundary and mission can preempt publication inside enable callback',()=>{
 for(const mode of ['renderer','mission']){
  const f=fixture(),s=f.stageVisibleArrival(f.owner,(_o,_c,enabled)=>mode!=='renderer'||!enabled);
  assert.ok(s);assert.ok(s.adopt());if(mode==='mission')f.onEnable(()=>f.preempt(true));
  assert.equal(s.publish(),null);assert.equal(f.people.size,0);assert.equal(s.candidate.identity.isDisposed(),true);
  assert.equal(f.row(),null);assert.equal(f.released(),1);
 }
});
test('publication lock precedes renderer attestation and prevents reentrant adoption or publication',()=>{
 const f=fixture();let s,trigger=false,attempts=0;
 s=f.stageVisibleArrival(f.owner,()=>{if(trigger&&attempts===0){attempts++;assert.equal(s.publish(),null);assert.equal(s.adopt(),null);}return true;});
 assert.ok(s);assert.ok(s.adopt());trigger=true;assert.ok(s.publish());assert.equal(attempts,1);
 assert.equal(f.people.size,1);assert.equal(f.adoptions(),1);
});
test('throwing enable and unconfirmed disposal leave a disabled cleanup obligation, not a live person',()=>{
 const f=fixture(),s=f.stageVisibleArrival(f.owner,()=>true);assert.ok(s);assert.ok(s.adopt());
 f.failDispose(true);f.onEnable(()=>{throw Error('renderer failed');});
 assert.equal(s.publish(),null);assert.equal(f.people.size,0);assert.equal(s.candidate.identity.isEnabled(),false);
 assert.equal(f.row().identity,s.candidate.identity);assert.equal(f.discardVisibleArrivals(),0);
 f.failDispose(false);assert.equal(f.discardVisibleArrivals(),1);assert.equal(f.row(),null);
});
test('changed authored route at the same entry invalidates staged publication',()=>{
 const f=fixture(),s=f.stageVisibleArrival(f.owner,()=>true);assert.ok(s);assert.ok(s.adopt());
 f.plan.x+=1;assert.equal(s.publish(),null);assert.equal(f.people.size,0);assert.equal(f.row(),null);
});
test('published cleanup respects exact retired actor, retryable disposal and successor ledger row',()=>{
 const f=fixture(),s=f.stageVisibleArrival(f.owner,()=>true);assert.ok(s);assert.ok(s.adopt());const o=s.publish();assert.ok(o);
 const p=f.people.get('monk');f.people.delete('monk');f.retired.set('monk',{person:p});
 assert.equal(f.cleanupPublishedVisibleArrivals(),0);assert.equal(p.node.isDisposed(),false);assert.equal(f.row(),o);
 f.retired.delete('monk');f.failDispose(true);assert.equal(f.cleanupPublishedVisibleArrivals(),0);assert.equal(f.row(),o);
 assert.equal(p.node.isEnabled(),false);
 const successor={...o,identity:{}};f.replaceRow(successor);f.failDispose(false);
 assert.equal(f.cleanupPublishedVisibleArrivals(),1);assert.equal(f.row(),successor);assert.equal(f.released(),0);
});
test('published exact rebound cleanup retries after disposal until the ledger can release',()=>{
 const f=fixture(),s=f.stageVisibleArrival(f.owner,()=>true);assert.ok(s);assert.ok(s.adopt());const o=s.publish();assert.ok(o);
 f.people.delete('monk');f.failDispose(true);assert.equal(f.cleanupPublishedVisibleArrivals(),0);assert.equal(f.row(),o);
 f.failDispose(false);assert.equal(f.cleanupPublishedVisibleArrivals(),1);assert.equal(f.row(),null);assert.equal(f.released(),1);
});

test('a successor ledger row installed during activation survives failed publication unchanged',()=>{
 const f=fixture(),s=f.stageVisibleArrival(f.owner,()=>true);assert.ok(s);
 const o=s.adopt();assert.ok(o);
 const successor=Object.freeze({...o,leg:o.leg+1,identity:{}});
 f.onEnable(()=>f.replaceRow(successor));
 assert.equal(s.publish(),null);assert.equal(f.people.size,0);
 assert.equal(s.candidate.identity.isDisposed(),true);assert.equal(s.candidate.identity.isEnabled(),false);
 assert.equal(f.row(),successor);assert.equal(f.released(),0);
 assert.equal(f.discardVisibleArrivals(),0);assert.equal(f.cleanupPublishedVisibleArrivals(),0);
 assert.equal(f.row(),successor);
});
test('renderer cancellation at enabled attestation cannot republish a disposed staged actor',()=>{
 const f=fixture();let s=null,cancellations=0;
 s=f.stageVisibleArrival(f.owner,(_owner,_candidate,enabled)=>{
  if(enabled){cancellations++;assert.equal(s.discard(),true);}
  return true;
 });
 assert.ok(s);assert.ok(s.adopt());
 assert.equal(s.publish(),null);assert.equal(cancellations,1);assert.equal(f.people.size,0);
 assert.equal(s.candidate.identity.isDisposed(),true);assert.equal(s.candidate.identity.isEnabled(),false);
 assert.equal(f.row(),null);assert.equal(f.released(),1);assert.equal(s.publish(),null);
 assert.equal(f.discardVisibleArrivals(),0);assert.equal(f.cleanupPublishedVisibleArrivals(),0);
});

test('rejected activation retains exact cleanup obligation through repeated disable and disposal failures',()=>{
 const f=fixture(),s=f.stageVisibleArrival(f.owner,(_o,_c,enabled)=>!enabled);
 assert.ok(s);const o=s.adopt();assert.ok(o);
 f.onEnable(()=>{f.failDisable(true);f.failDispose(true);});
 assert.equal(s.publish(),null);assert.equal(f.people.size,0);
 assert.equal(f.row(),o);assert.equal(f.released(),0);
 assert.equal(s.candidate.identity.isDisposed(),false);
 // Physical visibility is not assured until renderer quarantine is integrated.
 assert.equal(f.discardVisibleArrivals(),0);assert.equal(f.discardVisibleArrivals(),0);
 assert.equal(f.stageVisibleArrival(f.owner,()=>true),null);assert.equal(f.clones(),1);
 assert.equal(f.row(),o);assert.equal(f.released(),0);
 f.failDisable(false);f.failDispose(false);
 assert.equal(f.discardVisibleArrivals(),1);assert.equal(s.candidate.identity.isDisposed(),true);
 assert.equal(s.candidate.identity.isEnabled(),false);assert.equal(f.row(),null);assert.equal(f.released(),1);
 assert.equal(f.discardVisibleArrivals(),0);
});
test('recovery from rejected activation with uncertain disposal never releases a successor row',()=>{
 const f=fixture(),s=f.stageVisibleArrival(f.owner,(_o,_c,enabled)=>!enabled);
 assert.ok(s);const o=s.adopt();assert.ok(o);
 f.onEnable(()=>{f.failDisable(true);f.failDispose(true);});
 assert.equal(s.publish(),null);assert.equal(f.row(),o);
 const successor=Object.freeze({...o,leg:o.leg+1,identity:{}});
 f.replaceRow(successor);assert.equal(f.discardVisibleArrivals(),0);
 assert.equal(f.people.size,0);assert.equal(f.released(),0);assert.equal(f.row(),successor);
 f.failDisable(false);f.failDispose(false);
 assert.equal(f.discardVisibleArrivals(),1);assert.equal(s.candidate.identity.isDisposed(),true);
 assert.equal(f.row(),successor);assert.equal(f.released(),0);assert.equal(f.discardVisibleArrivals(),0);
});


test('cancelled disabled clone cannot be adopted or published while disposal is unresolved',()=>{
 const f=fixture(),s=f.stageVisibleArrival(f.owner,()=>true);assert.ok(s);
 f.failDispose(true);assert.equal(s.discard(),false);
 assert.equal(s.current(),false);assert.equal(s.adopt(),null);assert.equal(s.publish(),null);
 assert.equal(f.adoptions(),0);assert.equal(f.people.size,0);assert.equal(f.row(),f.owner);
 f.failDispose(false);assert.equal(f.discardVisibleArrivals(true),1);
 assert.equal(s.candidate.identity.isDisposed(),true);assert.equal(f.row(),f.owner);
});
test('mounted cleanup retries only rejected clones, not valid staging or pending adoption',()=>{
 const f=fixture(),s=f.stageVisibleArrival(f.owner,()=>true);assert.ok(s);
 f.pending(true);assert.equal(s.adopt(),null);assert.equal(f.discardVisibleArrivals(true),0);
 assert.equal(s.current(),true);assert.equal(s.candidate.identity.isDisposed(),false);
 f.pending(false);const o=s.adopt();assert.ok(o);assert.equal(f.discardVisibleArrivals(true),0);
 f.failDispose(true);assert.equal(s.discard(),false);assert.equal(s.reboundCurrent(),false);
 assert.equal(s.publish(),null);assert.equal(f.row(),o);assert.equal(f.people.size,0);
 f.failDispose(false);assert.equal(f.discardVisibleArrivals(true),1);assert.equal(f.row(),null);
});
test('rejected enabled clone hides its own meshes when root disable fails without claiming disposal',()=>{
 const f=fixture(),s=f.stageVisibleArrival(f.owner,(_o,_c,enabled)=>!enabled);assert.ok(s);const o=s.adopt();assert.ok(o);
 const mesh=s.candidate.identity.getChildMeshes(false)[0];assert.equal(mesh.isVisible,true);
 f.onEnable(()=>{f.failDisable(true);f.failDispose(true);});
 assert.equal(s.publish(),null);assert.equal(s.candidate.identity.isEnabled(),true);
 assert.equal(mesh.isVisible,false);assert.equal(mesh.visibility,0);assert.equal(mesh.enabled,false);
 assert.equal(f.people.size,0);assert.equal(f.row(),o);assert.equal(f.released(),0);
 assert.equal(f.discardVisibleArrivals(true),0);
 f.failDisable(false);f.failDispose(false);assert.equal(f.discardVisibleArrivals(true),1);
 assert.equal(f.row(),null);assert.equal(f.released(),1);
});


test('detached published arrival hides its own meshes when disable and disposal fail without releasing ownership',()=>{
 const f=fixture(),s=f.stageVisibleArrival(f.owner,()=>true);assert.ok(s);assert.ok(s.adopt());const o=s.publish();assert.ok(o);
 const p=f.people.get('monk'),mesh=p.node.getChildMeshes(false)[0];
 f.failDisable(true);f.failDispose(true);
 assert.equal(f.cleanupPublishedVisibleArrivals(),0);assert.equal(mesh.isVisible,true);
 f.people.delete('monk');f.retired.set('monk',{person:p});
 assert.equal(f.cleanupPublishedVisibleArrivals(),0);assert.equal(mesh.isVisible,true);
 f.retired.delete('monk');
 assert.equal(f.cleanupPublishedVisibleArrivals(),0);assert.equal(p.node.isEnabled(),true);
 assert.equal(mesh.isVisible,false);assert.equal(mesh.visibility,0);assert.equal(mesh.enabled,false);
 assert.equal(f.row(),o);assert.equal(f.released(),0);
 assert.equal(f.cleanupPublishedVisibleArrivals(),0);assert.equal(f.row(),o);
 f.failDisable(false);f.failDispose(false);
 assert.equal(f.cleanupPublishedVisibleArrivals(),1);assert.equal(p.node.isDisposed(),true);
 assert.equal(f.row(),null);assert.equal(f.released(),1);
});

test('Babylon scene quarantine hides only the rejected clone and retains its exact cleanup obligation',()=>{
 const B=require('../void-runner/vendor/babylon-8.26.0.js'),engine=new B.NullEngine(),scene=new B.Scene(engine);
 let f=null;
 try{
  const unrelated=B.MeshBuilder.CreateBox('unrelated actor',{},scene);
  f=fixture({nativeScene:scene,makeNode(s){
   const n=new B.TransformNode('staged NPC',s);
   const body=B.MeshBuilder.CreateBox('NPC body',{},s);body.parent=n;
   const prop=B.MeshBuilder.CreateBox('NPC nested prop',{},s);prop.parent=body;
   return n;
  }});
  const arrival=f.stageVisibleArrival(f.owner,(_o,_c,enabled)=>!enabled);
  assert.ok(arrival);const owner=arrival.adopt();assert.ok(owner);
  const node=arrival.candidate.identity,meshes=node.getChildMeshes(false);
  assert.equal(meshes.length,2);assert.equal(node.isEnabled(),false);
  f.onEnable(()=>{f.failDisable(true);f.failDispose(true);});
  assert.equal(arrival.publish(),null);
  assert.equal(node.isEnabled(),true);assert.equal(node.isDisposed(),false);
  for(const m of meshes){
   assert.equal(m.isVisible,false);assert.equal(m.visibility,0);assert.equal(m.isEnabled(),false);
   assert.equal(m.isDisposed(),false);assert.ok(scene.meshes.includes(m));
  }
  assert.equal(unrelated.isVisible,true);assert.equal(unrelated.isEnabled(),true);
  assert.equal(f.people.size,0);assert.equal(f.row(),owner);assert.equal(f.released(),0);
  assert.equal(f.discardVisibleArrivals(true),0);
  f.failDisable(false);f.failDispose(false);
  assert.equal(f.discardVisibleArrivals(true),1);
  assert.equal(node.isDisposed(),true);assert.equal(f.row(),null);assert.equal(f.released(),1);
  for(const m of meshes){assert.equal(m.isDisposed(),true);assert.equal(scene.meshes.includes(m),false);}
  assert.equal(unrelated.isDisposed(),false);assert.equal(unrelated.isEnabled(),true);
 }finally{if(f){f.failDisable(false);f.failDispose(false);}engine.dispose();}
});


// Contract coverage only: the actual completed-mount reader is bound to
// the existing explicit visible-arrival renderer attestation. This does
// not activate ordinary street travel or replace the renderer's geometry proof.
function completedArrivalAuthority(session){
 const O=require('../void-runner/ncz-npc-ownership.js');
 const registry={retainSettled(){},observe(){},dispose(){},retainedOwner(){}};
 const life=O.createStreetOwnershipLifecycle({createDestinationRegistry:()=>registry,authorizeCompletedMount:()=>true});
 function mount(){
  let disposed=false,options;
  const made={isGateSourceDisposed:()=>disposed,disposedGateSourcesPending:()=>false,reconcileDisposedGateSources(){}};
  const pair=life.mountPair('pilot',session,o=>{options=o;return {made,dispose(){disposed=true;}};});
  const grant=life.authorizeMountedPair(pair,{});assert.ok(grant);
  const current=()=>options.readCompletedMountGeneration()===grant.generation;
  return {pair,grant,current};
 }
 return {mount};
}
test('completed arrival grant revoked before staging cannot clone a retained actor',()=>{
 const f=fixture(),m=completedArrivalAuthority(f.owner.session).mount();
 try{
  assert.equal(m.current(),true);m.grant.revoke();assert.equal(m.current(),false);
  assert.equal(f.stageVisibleArrival(f.owner,m.current),null);
  assert.equal(f.clones(),0);assert.equal(f.adoptions(),0);assert.equal(f.row(),f.owner);
 }finally{m.pair.dispose();}
});
test('completed arrival grant revoked at enable never publishes its adopted actor',()=>{
 const f=fixture(),m=completedArrivalAuthority(f.owner.session).mount();
 try{
  const s=f.stageVisibleArrival(f.owner,m.current);assert.ok(s);assert.ok(s.adopt());
  f.onEnable(()=>m.grant.revoke());
  assert.equal(s.publish(),null);assert.equal(m.current(),false);assert.equal(f.people.size,0);
  assert.equal(s.candidate.identity.isDisposed(),true);assert.equal(f.row(),null);assert.equal(f.released(),1);
 }finally{m.pair.dispose();}
});
test('replacement completed mount cannot adopt a clone staged under the old grant',()=>{
 const f=fixture(),l=completedArrivalAuthority(f.owner.session),m=l.mount();
 let next;
 try{
  const s=f.stageVisibleArrival(f.owner,m.current);assert.ok(s);
  m.pair.dispose();next=l.mount();assert.ok(next.grant.generation>m.grant.generation);
  assert.equal(next.current(),true);assert.equal(m.current(),false);
  assert.equal(s.adopt(),null);assert.equal(f.adoptions(),0);assert.equal(f.row(),f.owner);
  assert.equal(s.discard(),true);assert.equal(s.candidate.identity.isDisposed(),true);assert.equal(f.people.size,0);
 }finally{(next||m).pair.dispose();}
});

test('late grant stages and publishes exact owner without changing itinerary generation',()=>{
 const f=fixture({sourceGeneration:null,readCompletedMountGeneration:()=>9});
 const s=f.stageVisibleArrival(f.owner,()=>true);assert.ok(s);
 assert.equal(s.candidate.generation,4);
 const next=s.adopt();assert.ok(next);assert.equal(next.generation,4);
 assert.equal(s.publish(),next);assert.equal(f.people.size,1);
});
test('late arrival without a positive grant fails before allocation',()=>{
 for(const read of [null,()=>null,()=>0,()=>{throw Error('revoked');}]){
  const f=fixture({sourceGeneration:null,readCompletedMountGeneration:read});
  assert.equal(f.stageVisibleArrival(f.owner,()=>true),null);
  assert.equal(f.clones(),0);assert.equal(f.adoptions(),0);
 }
});
test('replacement mount during clone preparation never stages that clone',()=>{
 let generation=9;const f=fixture({sourceGeneration:null,readCompletedMountGeneration:()=>generation});
 f.onClone(()=>{generation=10;});
 assert.equal(f.stageVisibleArrival(f.owner,()=>true),null);
 assert.ok(f.nodes[0]);assert.equal(f.nodes[0].isDisposed(),true);assert.equal(f.people.size,0);assert.equal(f.row(),f.owner);
});
test('observed replacement permanently denies adoption even if old grant is returned',()=>{
 let generation=9;const f=fixture({sourceGeneration:null,readCompletedMountGeneration:()=>generation});
 const s=f.stageVisibleArrival(f.owner,()=>true);assert.ok(s);
 generation=10;assert.equal(s.current(),false);
 generation=9;assert.equal(s.adopt(),null);assert.equal(f.adoptions(),0);
 assert.equal(s.discard(),true);assert.equal(f.row(),f.owner);
});
test('late grant revocation during enable rolls back exact adopted actor',()=>{
 let generation=9;const f=fixture({sourceGeneration:null,readCompletedMountGeneration:()=>generation});
 const s=f.stageVisibleArrival(f.owner,()=>true);assert.ok(s);assert.ok(s.adopt());
 f.onEnable(()=>{generation=null;});
 assert.equal(s.publish(),null);assert.equal(f.people.size,0);
 assert.equal(s.candidate.identity.isDisposed(),true);assert.equal(f.row(),null);assert.equal(f.released(),1);
});
