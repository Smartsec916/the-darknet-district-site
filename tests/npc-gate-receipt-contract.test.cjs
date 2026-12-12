'use strict';
// Executable contract only. Not loaded by gameplay. Never mint clearance from
// client input, a timer alone, a scene projection, or the authored NPC id.
const test=require('node:test'),assert=require('node:assert/strict');
function receiptContract(adapter){
 const pending=new Map(),used=new WeakSet();
 const key=s=>JSON.stringify([s.scope,s.actor]);
 const fields=['scope','session','actor','generation','leg','link','from','to','sourceIdentity','sourceController','destinationIdentity','destinationController'];
 const exact=(a,b)=>!!a&&!!b&&fields.every(k=>a[k]===b[k]);
 const valid=s=>!!s&&['scope','actor','link','from','to'].every(k=>typeof s[k]==='string'&&s[k].length>0)&&s.session&&typeof s.session==='object'&&s.from!==s.to&&Number.isSafeInteger(s.generation)&&s.generation>0&&Number.isSafeInteger(s.leg)&&s.leg>=0&&['sourceIdentity','sourceController','destinationIdentity','destinationController'].every(k=>s[k]&&typeof s[k]==='object');
 // This callback represents a future trusted handoff adapter, not existing game code.
 // It must bind the original mounted source actor to the verified destination actor.
 const verified=s=>{try{return adapter.eligible(s)===true&&adapter.sourceComplete(s)===true&&adapter.destinationArrived(s)===true;}catch{return false;}};
 function issue(s,proof){
  if(!valid(s)||!proof||typeof proof!=='object'||used.has(proof))return null;
  const frozen=Object.freeze({...s});let t;
  try{t=adapter.now();if(!Number.isFinite(t)||adapter.ownsProof(frozen,proof)!==true||!verified(frozen))return null;}catch{return null;}
  const k=key(frozen),prior=pending.get(k);
  if(prior){
   // An unconsumed receipt must not strand an actor after expiry. Only a
   // newly owned, currently verified proof may replace the expired record.
   if(t<prior.issued){pending.delete(k);return null;}
   // A reconnect in the same account may replace only a receipt from a session
   // that the trusted adapter no longer considers eligible. A second live
   // session cannot steal the first session's pending record.
   if(t<prior.expires){
    if(prior.state.session===frozen.session)return null;
    try{if(adapter.eligible(prior.state)!==false)return null;}catch{return null;}
   }
   pending.delete(k);
  }
  const token=Object.freeze({});used.add(proof);pending.set(k,{token,state:frozen,issued:t,expires:t+1000});return token;
 }
 function consume(token,want){
  if(!valid(want))return false;
  const k=key(want),r=pending.get(k);if(!r||r.token!==token||r.state.session!==want.session)return false;
  // A genuine token presented against a changed generation, route or controller
  // is permanently invalid, even if the old scene later reappears.
  pending.delete(k);
  let t;try{t=adapter.now();}catch{return false;}
  return exact(r.state,want)&&Number.isFinite(t)&&t>=r.issued&&t<r.expires&&verified(r.state);
 }
 function invalidate(scope,actor,session){const k=key({scope,actor}),r=pending.get(k);return !!r&&r.state.session===session&&pending.delete(k);}
 return {issue,consume,invalidate};
}
function fixture(){
 const state={scope:'pilot-a',session:{},actor:'iris',generation:1,leg:0,link:'gate:north:foot-w',from:'oldtown',to:'avenue',sourceIdentity:{},sourceController:{},destinationIdentity:{},destinationController:{}};
 const proof={},owned=new WeakMap([[proof,state.session]]);let activeSession=state.session,time=0,allowed=true,scanned=true,arrived=true;
 const ledger=receiptContract({now:()=>time,eligible:s=>allowed&&s.session===activeSession,sourceComplete:()=>scanned,destinationArrived:()=>arrived,ownsProof:(s,p)=>owned.get(p)===s.session&&s.sourceIdentity===state.sourceIdentity&&s.sourceController===state.sourceController});
 return {state,proof,ledger,freshProof:()=>{const p={};owned.set(p,activeSession);return p;},reconnect:()=>{activeSession={};return {...state,session:activeSession};},issue:()=>ledger.issue(state,proof),advance:v=>{time+=v;},allow:v=>{allowed=v;},scan:v=>{scanned=v;},arrival:v=>{arrived=v;}};
}
test('receipt requires owned source proof and verified destination arrival; consumes once',()=>{
 const f=fixture();f.scan(false);assert.equal(f.issue(),null);f.scan(true);f.arrival(false);assert.equal(f.issue(),null);f.arrival(true);
 assert.equal(f.ledger.issue(f.state,{}),null);const t=f.issue();assert.ok(t);assert.equal(f.issue(),null);
 assert.equal(f.ledger.consume({},f.state),false);assert.equal(f.ledger.consume(t,f.state),true);assert.equal(f.ledger.consume(t,f.state),false);assert.equal(f.issue(),null);
});
for(const field of ['generation','leg','link','from','to','sourceIdentity','sourceController','destinationIdentity','destinationController']){
 test('receipt fails permanently after changed '+field,()=>{
  const f=fixture(),t=f.issue();assert.ok(t);
  const changed={...f.state,[field]:typeof f.state[field]==='number'?f.state[field]+1:typeof f.state[field]==='string'?'other':{}};
  assert.equal(f.ledger.consume(t,changed),false);assert.equal(f.ledger.consume(t,f.state),false);assert.equal(f.issue(),null);
 });
}
test('foreign account or actor cannot spend original receipt',()=>{
 const f=fixture(),t=f.issue();assert.ok(t);
 for(const change of [{scope:'pilot-b'},{actor:'rook'}])assert.equal(f.ledger.consume(t,{...f.state,...change}),false);
 assert.equal(f.ledger.consume(t,f.state),true);
});
for(const failure of ['expiry','clock rollback','mission preemption','lost source proof','lost destination arrival','explicit invalidation']){
 test('receipt fails closed after '+failure,()=>{
  const f=fixture(),t=f.issue();assert.ok(t);
  if(failure==='expiry')f.advance(1000);
  if(failure==='clock rollback')f.advance(-1);
  if(failure==='mission preemption')f.allow(false);
  if(failure==='lost source proof')f.scan(false);
  if(failure==='lost destination arrival')f.arrival(false);
  if(failure==='explicit invalidation')assert.equal(f.ledger.invalidate(f.state.scope,f.state.actor,f.state.session),true);
  assert.equal(f.ledger.consume(t,f.state),false);
  f.allow(true);f.scan(true);f.arrival(true);assert.equal(f.ledger.consume(t,f.state),false);assert.equal(f.issue(),null);
 });
}

// A new physical crossing may recover from a receipt abandoned by a disposed
// destination scene. Old tokens must not invalidate the replacement.
test('expired unconsumed receipt permits only fresh owned proof and cannot spend its replacement',()=>{
 const f=fixture(),old=f.issue(),fresh=f.freshProof();assert.ok(old);
 assert.equal(f.ledger.issue(f.state,fresh),null);
 f.advance(1000);assert.equal(f.ledger.issue(f.state,{}),null);
 assert.equal(f.issue(),null);f.arrival(false);assert.equal(f.ledger.issue(f.state,fresh),null);
 f.arrival(true);const next=f.ledger.issue(f.state,fresh);assert.ok(next);
 assert.equal(f.ledger.consume(old,f.state),false);assert.equal(f.ledger.consume(next,f.state),true);
 assert.equal(f.ledger.issue(f.state,fresh),null);
});
test('clock rollback during replacement invalidates old receipt and refuses new issuance',()=>{
 const f=fixture(),old=f.issue(),fresh=f.freshProof();assert.ok(old);
 f.advance(-1);assert.equal(f.ledger.issue(f.state,fresh),null);
 f.advance(1);assert.equal(f.ledger.consume(old,f.state),false);
 const next=f.ledger.issue(f.state,fresh);assert.ok(next);assert.equal(f.ledger.consume(next,f.state),true);
});

// Same account and authored actor are not enough: a reconnect is a new
// trusted session. Late messages from the old session must be harmless.
test('foreign session cannot spend or invalidate a current session receipt',()=>{
 const f=fixture(),t=f.issue(),foreign={...f.state,session:{}};assert.ok(t);
 assert.equal(f.ledger.consume(t,foreign),false);
 assert.equal(f.ledger.invalidate(foreign.scope,foreign.actor,foreign.session),false);
 assert.equal(f.ledger.invalidate(f.state.scope,f.state.actor),false);
 assert.equal(f.ledger.consume(t,f.state),true);
});
test('reconnect requires new owned proof and rejects late old-session cleanup',()=>{
 const f=fixture(),old=f.issue(),nextState=f.reconnect();assert.ok(old);
 assert.equal(f.ledger.issue(nextState,f.proof),null);
 const fresh=f.freshProof();assert.equal(f.ledger.issue(f.state,fresh),null);
 const next=f.ledger.issue(nextState,fresh);assert.ok(next);
 assert.equal(f.ledger.consume(old,f.state),false);
 assert.equal(f.ledger.invalidate(f.state.scope,f.state.actor,f.state.session),false);
 assert.equal(f.ledger.consume(next,nextState),true);
});
test('receipt issuance rejects missing and primitive session identities',()=>{
 const f=fixture();for(const session of [undefined,null,'pilot-a',1])assert.equal(f.ledger.issue({...f.state,session},f.proof),null);
 assert.ok(f.issue());
});
