/* Local ownership/itinerary transaction foundation; not loaded by gameplay.
   The opt-in retirement transaction does not settle checkpoint recovery or activate gameplay. */
(function(root){
 'use strict';
 const object=v=>!!v&&typeof v==='object';
 const id=v=>typeof v==='string'&&!!v.trim();
 const fields=['account','session','actor','generation','leg','quarter','identity','controller'];
 function createOwnershipLedger(){
  const rows=new Map(),locked=new Set(),spent=new WeakSet(),committed=new WeakMap();
  const key=(a,n)=>JSON.stringify([a,n]);
  function valid(r){return !!r&&['account','actor','quarter'].every(k=>id(r[k]))&&['session','identity','controller'].every(k=>object(r[k]))&&Number.isSafeInteger(r.generation)&&r.generation>0&&Number.isSafeInteger(r.leg)&&r.leg>=0;}
  function read(account,actor){return rows.get(key(account,actor))||null;}
  function register(r){
   if(!valid(r))return null;
   const k=key(r.account,r.actor);if(locked.has(k)||rows.has(k))return null;
   const row=Object.freeze(Object.fromEntries(fields.map(f=>[f,r[f]])));rows.set(k,row);return row;
  }
  // Exact record identity is the compare-and-swap guard. No callback can
  // register, invalidate or transfer this actor while verification is running.
  function invalidate(expected){
   if(!valid(expected))return false;
   const k=key(expected.account,expected.actor);
   return !locked.has(k)&&rows.get(k)===expected&&rows.delete(k);
  }
  function transfer(expected,{proof,receipt,source,mount,destinationIdentity,sourceActors}={},promote=false,retire=false){
   if(!valid(expected))return null;
   const k=key(expected.account,expected.actor);
   if(locked.has(k)||rows.get(k)!==expected||!object(proof)||!object(receipt)||spent.has(receipt)||!object(destinationIdentity)||destinationIdentity===expected.identity||!object(mount)||mount===expected.controller)return null;
   if(retire&&(!sourceActors||typeof sourceActors.retireSource!=='function'||typeof sourceActors.restoreSource!=='function'||typeof mount.observe!=='function'||typeof mount.close!=='function'))return null;
   locked.add(k);
   try{
    const p=proof,s=p.sourceScope;
    if(!s||!['account','session','generation','leg'].every(f=>s[f]===expected[f])||!id(s.link)||p.actor!==expected.actor||p.from!==expected.quarter||!id(p.to)||p.to===p.from||p.sourceIdentity!==expected.identity||p.sourceController!==expected.controller||!object(p.sourceLease)||expected.leg===Number.MAX_SAFE_INTEGER)return null;
    if(retire&&(sourceActors.people?.get(expected.actor)?.node!==expected.identity||expected.identity.isEnabled?.()!==true))return null;
    if(source?.actorSourceReservationCurrent(p.sourceLease,p)!==true)return null;
    // Consume only through the trusted mount; an arbitrary position is not proof.
    // An attempted genuine receipt never becomes reusable on a later failure.
    spent.add(receipt);
    const arrival=mount?.consumeArrivalReceipt(receipt);
    if(!arrival||arrival.identity!==destinationIdentity||arrival.quarter!==p.to||!Number.isFinite(arrival.x)||!Number.isFinite(arrival.z))return null;
    if(source.actorSourceReservationCurrent(p.sourceLease,p)!==true||rows.get(k)!==expected)return null;
    const confirmed=mount.observeArrival();
    if(!confirmed||confirmed.identity!==arrival.identity||confirmed.quarter!==arrival.quarter||confirmed.x!==arrival.x||confirmed.z!==arrival.z)return null;
    const next=Object.freeze({...expected,quarter:p.to,identity:destinationIdentity,controller:mount,leg:expected.leg+1,x:arrival.x,z:arrival.z});
    if(promote&&typeof mount.promoteOwner!=='function')return null;
    if(source.actorSourceReservationCurrent(p.sourceLease,p)!==true)return null;
    rows.set(k,next);
    if(promote){
     let ok=false;
     try{ok=mount.promoteOwner(next)===true;}catch{}
     if(!ok){
      rows.set(k,expected);
      try{mount.close?.();}catch{}
      return null;
     }
    }
    if(retire){
     // The promoted mount now has owner-scoped liveness. Keep the same
     // actor lock while retiring the exact physical source and checking both registries.
     let ticket=null,ok=false;
     try{
      ticket=sourceActors.retireSource(expected.actor,expected.identity,next);
      const observed=mount.observe();
      ok=object(ticket)&&!sourceActors.people.has(expected.actor)&&expected.identity.isEnabled?.()===false&&
       observed?.identity===next.identity&&observed.quarter===next.quarter;
     }catch{}
     if(ok){
      const result=Object.freeze({status:'committed',owner:next,retirement:ticket});
      committed.set(result,{expected,proof,receipt,sourceActors,mount});
      return result;
     }
     // Revoke the provisional owner first. Do not reactivate the old actor
     // unless the destination is confirmed closed. Surface ambiguous recovery.
     rows.set(k,expected);
     let closed=false,restored=false;
     try{closed=mount.close()===true&&mount.observe()===null;}catch{}
     if(closed){
      try{
       if(ticket)sourceActors.restoreSource(ticket,expected);
       restored=sourceActors.people.get(expected.actor)?.node===expected.identity&&expected.identity.isEnabled?.()===true;
      }catch{}
     }
     if(!closed||!restored)return Object.freeze({status:'recovery-required',owner:expected,retirement:ticket});
     return null;
    }
    return next;
   }catch{return null;}finally{locked.delete(k);}
  }
  // Trusted verifier for checkpoint settlement; only exact successful local
  // transactions qualify, never a caller-supplied lookalike receipt or result.
  function settlementCurrent({proof,receipt,result}={}){
   try{
    const r=committed.get(result),o=result?.owner;
    if(!r||r.proof!==proof||r.receipt!==receipt||read(o.account,o.actor)!==o||
       locked.has(key(o.account,o.actor))||r.sourceActors.people.has(o.actor)||
       r.expected.identity.isEnabled?.()!==false||r.expected.identity.isDisposed?.()!==false)return false;
    const p=r.mount.observe();
    return p?.identity===o.identity&&p.quarter===o.quarter&&read(o.account,o.actor)===o&&
      !r.sourceActors.people.has(o.actor)&&r.expected.identity.isEnabled?.()===false&&r.expected.identity.isDisposed?.()===false;
   }catch{return false;}
  }
  // One local retirement transaction and its bounded source settlement. The
  // caller must use the trusted checkpoint verifier and retain this handle;
  // pending or recovery-required never authorizes itinerary advancement.
  function beginRetirementSettlement(expected,args={}){
   const {source,proof,receipt}=args;
   if(!proof||!receipt||typeof source?.beginActorSourceSettlement!=='function'||typeof source?.settleActorSourceRecovery!=='function')return null;
   const result=transfer(expected,args,true,true);
   if(!result)return null;
   let status=result.status==='committed'?'pending':'recovery-required',stepping=false;
   function step(){
    if(status!=='pending'||stepping)return status;
    stepping=true;
    try{
     if(source.beginActorSourceSettlement(proof.sourceLease,proof,receipt,result)!==true)status='recovery-required';
     else if(source.settleActorSourceRecovery(proof.sourceLease,proof,receipt,result)===true)status='settled';
    }catch{status='recovery-required';}finally{stepping=false;}
    return status;
   }
   // No frame polling, release or itinerary update between retirement and
   // entering the evidence-only settlement phase.
   step();
   // Historical settlement is not current itinerary authority. The scheduler
   // must supply a read-only current-scope predicate and use this check just
   // before synchronous continuation; this does not advance or claim a leg.
   let checkingContinuation=false;
   function continuationCurrent(scopeCurrent){
    if(status!=='settled'||checkingContinuation||typeof scopeCurrent!=='function')return false;
    const o=result.owner,k=key(o.account,o.actor),r=committed.get(result);
    const current=()=>rows.get(k)===o&&!locked.has(k);
    if(!r||!current())return false;
    checkingContinuation=true;
    try{
     if(scopeCurrent(o)!==true||!current())return false;
     const p=r.mount.observe();
     return p?.identity===o.identity&&p.quarter===o.quarter&&Number.isFinite(p.x)&&Number.isFinite(p.z)&&
      current()&&scopeCurrent(o)===true&&current();
    }catch{return false;}finally{checkingContinuation=false;}
   }
   return Object.freeze({result,get status(){return status;},step,continuationCurrent});
  }
  return Object.freeze({read,register,invalidate,transfer,settlementCurrent,beginRetirementSettlement,transferAndPromote:(expected,args)=>transfer(expected,args,true),transferAndRetire:(expected,args)=>transfer(expected,args,true,true)});
 }
 const api={createOwnershipLedger};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.VoidNpcOwnership=api;
})(typeof globalThis!=='undefined'?globalThis:this);
