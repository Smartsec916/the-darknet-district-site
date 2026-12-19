'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const O=require('../void-runner/ncz-npc-ownership.js');
function fixture(policy=true){
 const session={},registry={retainSettled(){},observe(){},dispose(){},retainedOwner(){}};
 let live=true,hook=()=>{},calls=0,scope=null,early;
 const life=O.createStreetOwnershipLifecycle({createDestinationRegistry:()=>registry,
  ...(policy?{authorizeCompletedMount:s=>{scope=s;calls++;hook();return live;}}:{})});
 function mount(options={}){
  let disposed=false,fail=false;
  const made={isGateSourceDisposed:()=>disposed,disposedGateSourcesPending:()=>false,reconcileDisposedGateSources(){}};
  return life.mountPair('pilot',session,o=>{early=o;return {made,fail(){fail=true;},dispose(){if(fail)throw Error('cleanup failed');disposed=true;}};},{sourceGeneration:99,...options});
 }
 return {life,session,registry,mount,early:()=>early,calls:()=>calls,scope:()=>scope,deny:()=>{live=false;},allow:()=>{live=true;},hook:f=>{hook=f;}};
}
test('completed mount authorization is opt-in and exact-pair scoped',()=>{
 const f=fixture(),p=f.mount(),ev={};
 assert.equal(f.early().sourceGeneration,null);
 assert.equal(f.life.authorizeMountedPair({...p},ev),null);
 assert.equal(f.calls(),0);
 const g=f.life.authorizeMountedPair(p,ev);assert.ok(g);
 assert.equal(g.generation,1);assert.equal(g.current(),true);
 assert.equal(f.scope().pair,p);assert.equal(f.scope().mount,p.made);
 assert.equal(f.scope().account,'pilot');assert.equal(f.scope().session,f.session);
 assert.equal(f.scope().destinationRegistry,f.registry);assert.equal(f.scope().evidence,ev);
 assert.equal(f.life.authorizeMountedPair(p,{}),null);
 p.dispose();assert.equal(g.current(),false);
 const next=f.mount();assert.equal(f.life.authorizeMountedPair(next,ev),null);
 const h=f.life.authorizeMountedPair(next,{});assert.equal(h.generation,2);
 assert.equal(g.current(),false);next.dispose();assert.equal(h.current(),false);
});
test('completed mount authority is absent without renderer policy',()=>{
 const f=fixture(false),p=f.mount();assert.equal(f.life.authorizeMountedPair(p,{}),null);p.dispose();
});
test('policy denial or exception cannot be revived for the same mount',()=>{
 for(const kind of ['deny','throw']){
  const f=fixture(),p=f.mount(),g=f.life.authorizeMountedPair(p,{});assert.ok(g);
  if(kind==='deny')f.deny();else f.hook(()=>{throw Error('evidence lost');});
  assert.equal(g.current(),false);f.allow();f.hook(()=>{});
  assert.equal(g.current(),false);assert.equal(f.life.authorizeMountedPair(p,{}),null);p.dispose();
 }
});
test('failed initial attestation never issues a positive generation',()=>{
 const f=fixture(),p=f.mount();f.deny();
 assert.equal(f.life.authorizeMountedPair(p,{}),null);
 f.allow();assert.equal(f.life.authorizeMountedPair(p,{}),null);
 p.dispose();const n=f.mount(),g=f.life.authorizeMountedPair(n,{});
 assert.equal(g.generation,1);g.revoke();assert.equal(g.current(),false);n.dispose();
});
test('disposal during policy check invalidates the exact grant before replacement',()=>{
 const f=fixture(),p=f.mount();f.hook(()=>p.dispose());
 assert.equal(f.life.authorizeMountedPair(p,{}),null);
 f.hook(()=>{});const next=f.mount(),g=f.life.authorizeMountedPair(next,{});
 assert.ok(g);assert.equal(g.current(),true);next.dispose();
});
test('failed disposal revokes travel even while the mount remains leased',()=>{
 const f=fixture(),p=f.mount(),g=f.life.authorizeMountedPair(p,{});assert.ok(g);p.fail();
 assert.throws(()=>p.dispose(),/cleanup failed/);
 assert.equal(g.current(),false);assert.equal(f.life.authorizeMountedPair(p,{}),null);
 assert.throws(()=>f.mount(),/already active/);
});
test('reentrant policy cannot issue a second grant',()=>{
 const f=fixture(),p=f.mount();f.hook(()=>assert.equal(f.life.authorizeMountedPair(p,{}),null));
 const g=f.life.authorizeMountedPair(p,{});assert.ok(g);
 f.hook(()=>assert.equal(g.current(),false));assert.equal(g.current(),true);p.dispose();
});

test('manual begin and attach cannot masquerade as a completed pair',()=>{
 const session={},registry={retainSettled(){},observe(){},dispose(){},retainedOwner(){}};
 let calls=0,disposed=false;
 const life=O.createStreetOwnershipLifecycle({createDestinationRegistry:()=>registry,
  authorizeCompletedMount:()=>{calls++;return true;}});
 const lease=life.begin('pilot',session);
 const made={isGateSourceDisposed:()=>disposed,disposedGateSourcesPending:()=>false,reconcileDisposedGateSources(){}};
 assert.equal(life.attach(lease,made),true);
 assert.equal(life.authorizeMountedPair(null,{}),null);
 assert.equal(calls,0);
 disposed=true;assert.equal(life.retire(lease,made),true);life.sweep();
});
test('a pair whose mounted scheduler changes cannot receive or retain authority',()=>{
 const f=fixture(),p=f.mount(),made=p.made;
 p.made={...made};
 assert.equal(f.life.authorizeMountedPair(p,{}),null);
 p.made=made;
 const g=f.life.authorizeMountedPair(p,{});assert.ok(g);
 f.hook(()=>{p.made={...made};});
 assert.equal(g.current(),false);
 p.made=made;f.hook(()=>{});
 assert.equal(g.current(),false);p.dispose();
});
test('observed scheduler replacement before a policy check permanently revokes the grant',()=>{
 const f=fixture(),p=f.mount(),made=p.made,g=f.life.authorizeMountedPair(p,{});
 assert.ok(g);p.made={...made};
 assert.equal(g.current(),false);
 p.made=made;assert.equal(g.current(),false);p.dispose();
});

test('mount-local reader is null before grant and after revocation or replacement',()=>{
 const f=fixture(),p=f.mount(),read=f.early().readCompletedMountGeneration;
 assert.equal(typeof read,'function');assert.equal(read(),null);
 const g=f.life.authorizeMountedPair(p,{});assert.equal(read(),g.generation);
 g.revoke();assert.equal(read(),null);p.dispose();
 const q=f.mount(),next=f.early().readCompletedMountGeneration;
 assert.equal(next(),null);const h=f.life.authorizeMountedPair(q,{});
 assert.equal(next(),h.generation);assert.equal(read(),null);
 q.dispose();assert.equal(next(),null);
});
test('caller cannot substitute the mount-local generation reader',()=>{
 const f=fixture(),p=f.mount({readCompletedMountGeneration:()=>99}),read=f.early().readCompletedMountGeneration;
 assert.equal(read(),null);const g=f.life.authorizeMountedPair(p,{});
 assert.equal(read(),g.generation);p.dispose();
});
test('mount-local reader checks current policy on every read and fails closed on reentry',()=>{
 const f=fixture(),p=f.mount(),read=f.early().readCompletedMountGeneration;
 f.hook(()=>assert.equal(read(),null));
 const g=f.life.authorizeMountedPair(p,{});assert.ok(g);assert.equal(read(),g.generation);
 f.hook(()=>{});f.deny();assert.equal(read(),null);f.allow();assert.equal(read(),null);p.dispose();
});
test('failed teardown and observed scheduler substitution revoke the mount-local reader',()=>{
 const f=fixture(),p=f.mount(),read=f.early().readCompletedMountGeneration;
 assert.ok(f.life.authorizeMountedPair(p,{}));p.fail();
 assert.throws(()=>p.dispose(),/cleanup failed/);assert.equal(read(),null);
 const a=fixture(),q=a.mount(),made=q.made,other=a.early().readCompletedMountGeneration;
 assert.ok(a.life.authorizeMountedPair(q,{}));q.made={...made};
 assert.equal(other(),null);q.made=made;assert.equal(other(),null);q.dispose();
});
