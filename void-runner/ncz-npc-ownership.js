/* Local ownership/itinerary transaction foundation; not loaded by gameplay.
   A trusted scene driver must integrate physical source retirement separately. */
(function(root){
 'use strict';
 const object=v=>!!v&&typeof v==='object';
 const id=v=>typeof v==='string'&&!!v.trim();
 const fields=['account','session','actor','generation','leg','quarter','identity','controller'];
 function createOwnershipLedger(){
  const rows=new Map(),locked=new Set(),spent=new WeakSet();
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
  function transfer(expected,{proof,receipt,source,mount,destinationIdentity}={},promote=false){
   if(!valid(expected))return null;
   const k=key(expected.account,expected.actor);
   if(locked.has(k)||rows.get(k)!==expected||!object(proof)||!object(receipt)||spent.has(receipt)||!object(destinationIdentity)||destinationIdentity===expected.identity||!object(mount)||mount===expected.controller)return null;
   locked.add(k);
   try{
    const p=proof,s=p.sourceScope;
    if(!s||!['account','session','generation','leg'].every(f=>s[f]===expected[f])||!id(s.link)||p.actor!==expected.actor||p.from!==expected.quarter||!id(p.to)||p.to===p.from||p.sourceIdentity!==expected.identity||p.sourceController!==expected.controller||!object(p.sourceLease)||expected.leg===Number.MAX_SAFE_INTEGER)return null;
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
    return next;
   }catch{return null;}finally{locked.delete(k);}
  }
  return Object.freeze({read,register,invalidate,transfer,transferAndPromote:(expected,args)=>transfer(expected,args,true)});
 }
 const api={createOwnershipLedger};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.VoidNpcOwnership=api;
})(typeof globalThis!=='undefined'?globalThis:this);
