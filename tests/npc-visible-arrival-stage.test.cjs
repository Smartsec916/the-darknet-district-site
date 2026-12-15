'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'..','void-runner/npc-made.js'),'utf8');
function fixture(){
 const a=source.indexOf('  const stagedVisibleArrivals=new Map()'),b=source.indexOf('  function sync()',a);
 assert.ok(a>=0&&b>a);
 const scene={isDisposed:false},session={},owner=Object.freeze({actor:'monk',account:'pilot',session,generation:4,leg:1,quarter:'avenue',x:10,z:20}),gates={quarter:'avenue'};
 const character={model:'monk',name:'Monk'},people=new Map(),driver={},here=new Set(['avenue']),plan={area:'avenue',entry:{x:10,z:20}};
 let row=owner,retained=owner,active=true,preempt=false,loaded=true,asked=0,clones=0,disposeFails=false,cloneHook=()=>{},lookHook=()=>{},released=0;
 const nodes=[];
 const root={VoidBabylon:{district:{gates}},VoidLiveContent:{scheduledTravelPlan:()=>preempt?null:plan},VoidNPCEscort:{mayEnter:()=>({ok:true})},
  VoidCrowd:{animate:()=>({has:c=>c==='idle',setActive(){},dispose(){}})}};
 const X={scheduledScenePlan:(id,p)=>p};
 const A={instance(){clones++;let enabled=true,dead=false;const n={metadata:{},position:{set(x,y,z){Object.assign(this,{x,y,z});}},rotation:{},
  getChildMeshes:()=>[],getScene:()=>scene,isEnabled:()=>enabled,setEnabled:v=>{enabled=v;},isDisposed:()=>dead,
  dispose(){if(!disposeFails)dead=true;}};nodes.push(n);cloneHook();return n;}};
 const args={root,scene,parent:{},cfg:{blend:.1},where:{scene:'street',quarter:'avenue'},sourceGeneration:5,ownedDriver:driver,
  sourceLedger:{read:()=>row,releaseDisposedRebound:o=>{if(o!==row||!o.identity.isDisposed())return false;row=null;released++;return true;}},
  destinationRegistry:{retainedOwner:()=>retained},mountedAccount:'pilot',mountedSession:session,people,HERE:here,
  chars:()=>({monk:character}),NPX:()=>X,gateSourcePolicy:()=>active?driver:null,sourceSuppressed:()=>false,present:()=>true,atHome:()=>false,convo:()=>false,
  Ar:{areaOf:()=> 'avenue'},modelOf:()=>({clips:['idle']}),has:()=>loaded,ask:()=>{asked++;},A,yAt:()=>.18,
  NPL:()=>({applyLook(){lookHook();}}),destroyMountedActor:p=>{p.anim?.dispose();p.node.dispose();}};
 const impl=new Function(...Object.keys(args),source.slice(a,b)+'return {stageVisibleArrival,discardVisibleArrivals};')(...Object.values(args));
 return {...impl,owner,people,nodes,clones:()=>clones,asked:()=>asked,released:()=>released,
  preempt:v=>{preempt=v;},active:v=>{active=v;},loaded:v=>{loaded=v;},failDispose:v=>{disposeFails=v;},
  onClone:f=>{cloneHook=f;},onLook:f=>{lookHook=f;},rebind:n=>{row={...owner,identity:n};retained=null;},
  row:()=>row};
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
