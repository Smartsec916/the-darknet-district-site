/* Local ownership/itinerary transaction foundation; the street mount lifecycle
   is injected by the gameplay renderer. Automatic travel and destination activation remain opt-in. */
(function(root){
 'use strict';
 const object=v=>!!v&&typeof v==='object';
 const id=v=>typeof v==='string'&&!!v.trim();
 const fields=['account','session','actor','generation','leg','quarter','identity','controller'];
 function createOwnershipLedger(){
  const rows=new Map(),locked=new Set(),spent=new WeakSet(),committed=new WeakMap(),destinationReservations=new Map(),visibleRebounds=new WeakSet();
  const key=(a,n)=>JSON.stringify([a,n]);
  function valid(r){return !!r&&['account','actor','quarter'].every(k=>id(r[k]))&&['session','identity','controller'].every(k=>object(r[k]))&&Number.isSafeInteger(r.generation)&&r.generation>0&&Number.isSafeInteger(r.leg)&&r.leg>=0;}
  function read(account,actor){return rows.get(key(account,actor))||null;}
  function register(r){
   if(!valid(r))return null;
   const k=key(r.account,r.actor);if(locked.has(k)||rows.has(k)||destinationReservations.has(k))return null;
   const row=Object.freeze(Object.fromEntries(fields.map(f=>[f,r[f]])));rows.set(k,row);return row;
  }
  // Reserve before creating any isolated destination resources. The trusted
  // mount owns the release closure until cleanup is confirmed; logical owner
  // invalidation alone must not free a potentially still-mounted actor.
  function reserveDestination(scope){
   if(!scope||!id(scope.account)||!id(scope.actor)||!object(scope.sourceLease))return null;
   const k=key(scope.account,scope.actor),row=rows.get(k);
   if(!row||locked.has(k)||destinationReservations.has(k)||
    !['account','actor','session','generation','leg'].every(f=>row[f]===scope[f])||
    row.quarter!==scope.from||row.identity!==scope.sourceIdentity||row.controller!==scope.sourceController||
    !id(scope.to)||scope.to===scope.from)return null;
   return addReservation(k,scope);
  }
  function addReservation(k,scope){
   const token=Object.freeze({...scope});
   let set=destinationReservations.get(k);
   if(!set)destinationReservations.set(k,set=new Set());
   set.add(token);
   return ()=>{
    if(destinationReservations.get(k)!==set||!set.delete(token))return false;
    if(!set.size)destinationReservations.delete(k);
    return true;
   };
  }
  function matchesProof(scope,p){
   return !!scope&&!!p?.sourceScope&&['account','session','generation','leg','link'].every(f=>scope[f]===p.sourceScope[f])&&
    ['actor','from','to','sourceIdentity','sourceController','sourceLease'].every(f=>scope[f]===p[f]);
  }
  function matchesOwner(scope,o){
   return !!scope&&['account','session','actor','generation','leg'].every(f=>scope[f]===o[f])&&
    scope.from===o.quarter&&scope.sourceIdentity===o.identity&&scope.sourceController===o.controller&&
    object(scope.sourceLease)&&id(scope.link)&&id(scope.to)&&scope.to!==scope.from;
  }
  // Exact record identity is the compare-and-swap guard. No callback can
  // register, invalidate or transfer this actor while verification is running.
  function invalidate(expected){
   if(!valid(expected))return false;
   const k=key(expected.account,expected.actor);
   return !locked.has(k)&&rows.get(k)===expected&&rows.delete(k);
  }
  // Release only an exact, disposed initial source. An existing destination
  // reservation or in-flight transaction must remain a cleanup obligation.
  function releaseDisposedInitial(expected){
   if(!valid(expected)||expected.leg!==0)return false;
   const k=key(expected.account,expected.actor);
   if(locked.has(k)||rows.get(k)!==expected||destinationReservations.has(k))return false;
   locked.add(k);
   try{
    return expected.identity.isDisposed?.()===true&&rows.get(k)===expected&&
     !destinationReservations.has(k)&&rows.delete(k);
   }catch{return false;}finally{locked.delete(k);}
  }
  // Visible same-leg replacements are not initial spawns.
  function releaseDisposedRebound(expected){
   if(!valid(expected)||!visibleRebounds.has(expected))return false;
   const k=key(expected.account,expected.actor);
   const available=()=>rows.get(k)===expected&&!destinationReservations.has(k);
   if(locked.has(k)||!available())return false;
   locked.add(k);
   try{return expected.identity.isDisposed?.()===true&&available()&&rows.delete(k);}
   catch{return false;}finally{locked.delete(k);}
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
   const admissionKey=valid(expected)?key(expected.account,expected.actor):null;
   const incoming=[...(destinationReservations.get(admissionKey)||[])].find(s=>matchesProof(s,proof));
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
   // The settled handle may admit exactly one successor while its own
   // destination is still mounted. Both cleanup obligations stay independent.
   // A third leg must wait until the oldest physical mount is disposed.
   // The actual scheduler must additionally verify the fresh source lease.
   function reserveOnwardDestination(request,scopeCurrent){
    if(status!=='settled'||!incoming||!object(request))return null;
    const scope=Object.freeze({...request}),o=result.owner,k=key(o.account,o.actor);
    const available=()=>{const set=destinationReservations.get(k);return set?.size===1&&set.has(incoming)&&rows.get(k)===o&&!locked.has(k);};
    if(!matchesOwner(scope,o)||scope.sourceLease===proof.sourceLease||!available()||
       !continuationCurrent(scopeCurrent)||!available())return null;
    return addReservation(k,scope);
   }
   // A promoted owner can outlive its original street mount. Release only
   // through the exact settled transaction, after its physical destination
   // and any onward reservation have both been cleaned up. Never infer this
   // from a missing source scene or a caller-provided disposal receipt.
   function releaseDisposedOwner(){
    if(status!=='settled'||!committed.has(result))return false;
    const o=result.owner,k=key(o.account,o.actor);
    const available=()=>rows.get(k)===o&&!destinationReservations.has(k);
    if(locked.has(k)||!available())return false;
    locked.add(k);
    try{
     return o.identity.isDisposed?.()===true&&available()&&rows.delete(k);
    }catch{return false;}finally{locked.delete(k);}
   }
   // Stage an exact, disabled visible actor; publish only after the original
   // private scene and all its reservations are gone. Rebinding does not
   // advance the itinerary a second time. The renderer attests current scope.
   function visibleRebind(candidate,scopeCurrent,publish){
    if(status!=='settled'||!incoming||!committed.has(result)||!candidate||
     !Object.isFrozen(candidate)||typeof scopeCurrent!=='function')return publish?null:false;
    const o=result.owner,k=key(o.account,o.actor),n=candidate.identity,g=candidate.controller,scene=candidate.scene;
    const available=()=>{
     const set=destinationReservations.get(k);
     return rows.get(k)===o&&(publish?!set:!set||set.size===1&&set.has(incoming));
    };
    const validCandidate=()=>{
     const oldScene=o.identity.getScene?.();
     return object(oldScene)&&object(scene)&&scene!==oldScene&&scene.isDisposed===false&&
      object(scene.getEngine?.())&&scene.getEngine()===oldScene.getEngine?.()&&
      ['account','session','actor','generation','leg','quarter'].every(f=>candidate[f]===o[f])&&
      object(n)&&n!==o.identity&&object(g)&&g!==o.controller&&g.quarter===o.quarter&&
      n.getScene?.()===scene&&n.isDisposed?.()===false&&n.isEnabled?.()===false&&
      Number.isFinite(o.x)&&Number.isFinite(o.z)&&n.position?.x===o.x&&n.position?.z===o.z&&
      (publish?oldScene.isDisposed===true&&o.identity.isDisposed?.()===true:
       destinationReservations.has(k)||oldScene.isDisposed===true&&o.identity.isDisposed?.()===true);
    };
    if(locked.has(k)||!available())return publish?null:false;
    locked.add(k);
    try{
     if(!validCandidate()||scopeCurrent(o,candidate)!==true||!available()||
      !validCandidate()||scopeCurrent(o,candidate)!==true||!validCandidate()||!available())return publish?null:false;
     if(!publish)return true;
     const next=Object.freeze({...o,identity:n,controller:g});
     rows.set(k,next);visibleRebounds.add(next);
     return next;
    }catch{return publish?null:false;}finally{locked.delete(k);}
   }
   return Object.freeze({result,get status(){return status;},step,continuationCurrent,reserveOnwardDestination,releaseDisposedOwner,
    canPrepareVisibleRebind:(candidate,scopeCurrent)=>visibleRebind(candidate,scopeCurrent,false),
    rebindDisposedOwner:(candidate,scopeCurrent)=>visibleRebind(candidate,scopeCurrent,true)});
  }
  return Object.freeze({read,register,invalidate,releaseDisposedInitial,releaseDisposedRebound,reserveDestination,transfer,settlementCurrent,beginRetirementSettlement,transferAndPromote:(expected,args)=>transfer(expected,args,true),transferAndRetire:(expected,args)=>transfer(expected,args,true,true)});
 }
 // Opt-in source-only coordinator; trusted scheduler wiring and destination
 // settlement are separate prerequisites. No actor movement is started here.
 function createSourceLeaseCoordinator({getTransit,isCurrent,isRetiredCurrent,settlementCurrent}={}){
  let active=null,claiming=false,checking=false;
  const live=r=>{
   if(!r||active!==r||checking)return false;
   checking=true;
   try{return getTransit()===r.transit&&isCurrent(r.owner,r.candidate)===true&&active===r&&getTransit()===r.transit;}
   catch{return false;}finally{checking=false;}
  };
  const matches=(r,q)=>!!r&&!!q&&q.actor===r.owner.actor&&q.identity===r.owner.identity&&
   q.lane===r.candidate.lane&&q.from===r.candidate.from&&q.to===r.candidate.to;
  function release(r){
   if(active!==r)return false;
   active=null;
   try{if(r.token)r.transit.releaseActorGateClaim(r.token);}catch{}
   return true;
  }
  function claim(owner,candidate){
   if(active||claiming||checking||!owner||!candidate||!Object.isFrozen(owner)||!Object.isFrozen(candidate)||
    !id(owner.account)||!object(owner.session)||!id(owner.actor)||!object(owner.identity)||!object(owner.controller)||
    !Number.isSafeInteger(owner.generation)||owner.generation<1||!Number.isSafeInteger(owner.leg)||owner.leg<0||
    owner.leg===Number.MAX_SAFE_INTEGER||candidate.actor!==owner.actor||candidate.identity!==owner.identity||
    candidate.from!==owner.quarter||!id(candidate.to)||candidate.to===candidate.from||!id(candidate.lane)||!id(candidate.via)||
    candidate.position?.identity!==owner.identity||candidate.position.quarter!==owner.quarter||!Object.isFrozen(candidate.position)||
    !Number.isFinite(candidate.position.x)||!Number.isFinite(candidate.position.z)||
    typeof candidate.entryPolicyCurrent!=='function'||typeof candidate.scanPolicyCurrent!=='function')return null;
   claiming=true;
   let r=null;
   try{
    const transit=getTransit();if(!transit||typeof transit.claimActorGate!=='function')return null;
    const scope=Object.freeze({account:owner.account,session:owner.session,generation:owner.generation,leg:owner.leg,link:candidate.via});
    r={owner,candidate,transit,scope,token:null,evidence:null};active=r;
    if(!live(r)){release(r);return null;}
    const token=transit.claimActorGate({actor:candidate.actor,lane:candidate.lane,from:candidate.from,to:candidate.to,position:candidate.position});
    if(!token||token!==r.token||!live(r)){release(r);return null;}
    return token;
   }catch{if(r)release(r);return null;}finally{claiming=false;}
  }
  function actorHandoffContext(q){
   const r=active;
   if(!matches(r,q)||q.sourceController!==r.owner.controller||!object(q.sourceLease)||
    (r.token!==q.sourceLease&&(!claiming||r.token!==null))||!live(r))return null;
   if(!r.token)r.token=q.sourceLease;
   return r.scope;
  }
  function actorEntryAllowed(q){
   const r=active;
   try{return matches(r,q)&&q.sourceController===r.owner.controller&&q.sourceLease===r.token&&
    r.token!==null&&live(r)&&r.candidate.entryPolicyCurrent(q)===true&&live(r);}
   catch{return false;}
  }
  function actorScanAllowed(q){
   const r=active;
   try{return matches(r,q)&&r.token!==null&&live(r)&&r.candidate.scanPolicyCurrent()===true&&live(r);}
   catch{return false;}
  }
  function sourceLeaseFor(q){
   const r=active;
   if(!r||!q||q.actor!==r.owner.actor||q.identity!==r.owner.identity||q.controller!==r.owner.controller||
    q.quarter!==r.owner.quarter||q.session!==r.owner.session||q.user!==r.owner.account||!live(r))return null;
   return r.token;
  }
  function onActorSourceScanComplete(proof){
   const r=active;
   if(claiming||!r||!proof||r.evidence||!r.token||proof.actor!==r.owner.actor||proof.sourceIdentity!==r.owner.identity||
    proof.sourceController!==r.owner.controller||proof.sourceLease!==r.token||proof.lane!==r.candidate.lane||
    proof.from!==r.candidate.from||proof.to!==r.candidate.to||!proof.sourceScope||
    !Object.keys(r.scope).every(k=>proof.sourceScope[k]===r.scope[k])||!live(r))return false;
   try{
    if(r.transit.reserveActorSourceEvidence(r.token,proof)!==proof)return false;
    if(!live(r)){release(r);return false;}
    r.evidence=proof;return true;
   }catch{release(r);return false;}
  }
  function reservedEvidence(){
   const r=active;
   try{return r?.evidence&&live(r)&&r.transit.actorSourceReservationCurrent(r.token,r.evidence)===true&&live(r)?r.evidence:null;}
   catch{return null;}
  }
  // Post-retirement scope must not reuse mounted-source liveness. Bind the
  // exact coordinator evidence to the trusted ledger and separate live policy.
  // This is evidence-only, never a fresh movement lease.
  function actorRetiredSettlementAllowed(authorization){
   const r=active,p=authorization?.proof,result=authorization?.result,o=result?.owner;
   if(claiming||checking||!r||!r.evidence||p!==r.evidence||!object(authorization.receipt)||
      result?.status!=='committed'||!object(result.retirement)||!o||
      !['account','session','actor','generation'].every(k=>o[k]===r.owner[k])||
      o.leg!==r.owner.leg+1||o.quarter!==r.candidate.to||!object(o.identity)||o.identity===r.owner.identity||
      !object(o.controller)||o.controller===r.owner.controller||
      typeof isRetiredCurrent!=='function'||typeof settlementCurrent!=='function')return false;
   checking=true;
   try{
    const current=()=>active===r&&getTransit()===r.transit&&isRetiredCurrent(r.owner,r.candidate,o)===true&&active===r&&getTransit()===r.transit;
    const exact=Object.freeze({proof:p,receipt:authorization.receipt,result});
    return current()&&settlementCurrent(exact)===true&&current()&&settlementCurrent(exact)===true&&current();
   }catch{return false;}finally{checking=false;}
  }
  // A controller may revoke a pre-scan lease itself (mission priority,
  // timeout or lost physical identity). Only exact, confirmed absence permits
  // dropping this coordinator record; reserved evidence needs explicit recovery.
  function reconcileAbandonedClaim(){
   const r=active;
   if(claiming||checking||!r?.token||r.evidence)return false;
   checking=true;
   try{
    if(getTransit()!==r.transit||typeof r.transit.actorSourceClaimTracked!=='function'||
       r.transit.actorSourceClaimTracked(r.token)!==false||active!==r||getTransit()!==r.transit||
       r.transit.actorSourceClaimTracked(r.token)!==false||active!==r||getTransit()!==r.transit)return false;
    active=null;return true;
   }catch{return false;}finally{checking=false;}
  }
  return Object.freeze({claim,actorHandoffContext,actorEntryAllowed,actorScanAllowed,sourceLeaseFor,onActorSourceScanComplete,reservedEvidence,actorRetiredSettlementAllowed,reconcileAbandonedClaim,
   cancel(token){
    const r=active;
    if(claiming||checking||!r||!token||r.token!==token)return false;
    // Do not drop the coordinator needed to verify a committed pending settlement.
    try{if(r.transit.actorSourceSettlementPending?.(token)===true)return false;}catch{return false;}
    return active===r&&release(r);
   }});
 }
 // Opt-in mounted scheduler driver: the same ledger and coordinator own
 // every checkpoint callback and the source retirement/rollback guards.
 function createMountedSourceOwnership({ledger,getTransit,scopeCurrent}={}){
  if(typeof ledger?.read!=='function'||typeof ledger.settlementCurrent!=='function'||typeof getTransit!=='function'||typeof scopeCurrent!=='function')return null;
  let active=null,checking=false,claiming=false,settling=false;
  const scope=()=>scopeCurrent()===true;
  const row=o=>!!o&&ledger.read(o.account,o.actor)===o;
  const owns=(o,c)=>active?.owner===o&&active?.candidate===c;
  const current=(o,c)=>owns(o,c)&&scope()&&row(o)&&c.sourcePolicyCurrent()===true&&owns(o,c)&&scope()&&row(o);
  const retiredCurrent=(o,c,n)=>owns(o,c)&&scope()&&row(n)&&c.retiredPolicyCurrent(o,n)===true&&owns(o,c)&&scope()&&row(n);
  function verified(a){
   if(checking)return false;
   checking=true;
   try{return !!active?.evidence&&a?.proof===active.evidence&&scope()&&ledger.settlementCurrent(a)===true&&scope()&&a.proof===active?.evidence;}
   catch{return false;}finally{checking=false;}
  }
  const coordinator=createSourceLeaseCoordinator({getTransit,isCurrent:current,isRetiredCurrent:retiredCurrent,settlementCurrent:verified});
  function claim(owner,candidate){
   if(active||checking||claiming||settling||!owner||typeof candidate?.sourcePolicyCurrent!=='function'||typeof candidate.retiredPolicyCurrent!=='function')return null;
   claiming=true;
   try{
    if(!scope()||!row(owner))return null;
    const r={owner,candidate,token:null,evidence:null,destinationOwner:null};active=r;
    const token=coordinator.claim(owner,candidate);
    if(!token){active=null;return null;}
    r.token=token;return token;
   }catch{active=null;return null;}finally{claiming=false;}
  }
  function scanned(proof){
   const r=active;
   if(checking||claiming||!r?.token||r.evidence)return false;
   if(coordinator.onActorSourceScanComplete(proof)!==true||active!==r)return false;
   r.evidence=proof;return true;
  }
  // A destination model is selected only after the exact source evidence
  // has been reserved. This is a descriptor, not an activation or exit grant.
  let resolvingPreparation=false,settlementAdmission=null;
  function preparationFor(r,request,settlementCheck=false){
   const o=r?.owner,p=r?.evidence,c=r?.candidate;
   if(!p||!request||r.settlement||r.settlementUncertain||
      typeof c?.destinationPreparation!=='function')return null;
   const exact=()=>active===r&&!r.settlement&&!r.settlementUncertain&&
    (!settling||(settlementCheck&&settlementAdmission===r&&!!r.preparation))&&current(o,c)&&
    ['account','session','actor','generation','leg'].every(k=>request[k]===o[k])&&
    request.link===c.via&&request.lane===c.lane&&request.from===o.quarter&&request.to===c.to&&
    request.sourceIdentity===o.identity&&request.sourceController===o.controller&&
    request.sourceLease===r.token&&object(request.sourceScene)&&
    o.identity.getScene?.()===request.sourceScene&&coordinator.reservedEvidence()===p&&
    active===r&&current(o,c)&&!r.settlement&&!r.settlementUncertain;
   if(!exact())return null;
   const chosen=c.destinationPreparation();
   const actor=chosen?.actor,model=chosen?.model,src=chosen?.src,clip=chosen?.clip;
   if(actor!==o.actor||clip!=='idle'||![model,src].every(v=>typeof v==='string'&&v.trim()&&v===v.trim())||!exact())return null;
   // Once selected for this lease, the authored asset must stay identical
   // throughout asynchronous preparation. A different path is not a fallback.
   if(r.preparation)return ['actor','model','src','clip'].every(k=>r.preparation[k]===chosen[k])?r.preparation:null;
   return r.preparation=Object.freeze({actor,model,src,clip});
  }
  function resolveDestinationPreparation(request){
   if(resolvingPreparation||checking||claiming||settling)return null;
   resolvingPreparation=true;
   try{return preparationFor(active,request);}catch{return null;}finally{resolvingPreparation=false;}
  }
  // The trusted scheduler derives admission from its own reserved scan, not
  // caller-selected coordinates, actors or sessions. The mount copies this
  // frozen scope and checks it again before/after every asynchronous stage.
  function reservedDestinationScope(){
   const r=active,o=r?.owner,c=r?.candidate;
   if(resolvingPreparation||checking||claiming||settling||!r?.evidence)return null;
   resolvingPreparation=true;
   try{
    const request=Object.freeze({account:o.account,session:o.session,actor:o.actor,generation:o.generation,leg:o.leg,
     link:c.via,lane:c.lane,from:o.quarter,to:c.to,sourceScene:o.identity.getScene?.(),
     sourceIdentity:o.identity,sourceController:o.controller,sourceLease:r.token});
    return preparationFor(r,request)?request:null;
   }catch{return null;}finally{resolvingPreparation=false;}
  }
  function destinationScopeCurrent(request){
   if(!settling)return resolveDestinationPreparation(request)!==null;
   // Receipt consumption during the synchronous ledger transaction still
   // requires the original pinned source scope until ownership changes.
   // Never permit fresh model resolution, mounting or activation here.
   if(resolvingPreparation||checking||claiming||!settlementAdmission)return false;
   resolvingPreparation=true;
   try{return preparationFor(settlementAdmission,request,true)!==null;}
   catch{return false;}finally{resolvingPreparation=false;}
  }
  // The ledger has already installed the exact successor before retirement.
  // Source visibility is checked by the mounted actor itself; this predicate
  // must also work immediately after the original mesh is disabled.
  function retirementGuard(q,restore){
   if(checking||claiming)return false;
   const r=active,o=r?.owner,n=q?.destinationOwner;
   if(!r?.evidence||!q||!n||q.actor!==o.actor||q.identity!==o.identity||
      q.quarter!==o.quarter||q.session!==o.session||q.user?.uid!==o.account||
      !['account','session','actor','generation'].every(k=>n[k]===o[k])||
      n.leg!==o.leg+1||n.quarter!==r.candidate.to||n.identity===o.identity||n.controller===o.controller||
      (r.destinationOwner&&r.destinationOwner!==n))return false;
   checking=true;
   try{
    const expected=restore?o:n;
    if(restore&&(r.destinationOwner!==n||q.sourceOwner!==o))return false;
    if(!scope()||active!==r||!row(expected)||q.user.uid!==o.account)return false;
    if(!restore)r.destinationOwner=n;
    return true;
   }catch{return false;}finally{checking=false;}
  }
  // Retain the exact ledger handoff before polling; pending or ambiguous
  // recovery never frees the source driver or authorizes an onward leg.
  function beginSettlement(actor,{receipt,mount,destinationIdentity,sourceActors}={}){
   const r=active;
   if(settling||checking||claiming||!r?.evidence||r.owner.actor!==actor||
      r.settlement||r.settlementUncertain||!object(receipt)||!object(mount)||!object(destinationIdentity)||
      typeof ledger.beginRetirementSettlement!=='function')return null;
   settling=true;
   try{
    const transit=getTransit();
    if(!scope()||!row(r.owner)||coordinator.reservedEvidence()!==r.evidence||
       active!==r||getTransit()!==transit||!scope()||!row(r.owner))return null;
    r.settlementTransit=transit;
    settlementAdmission=r;
    const handle=ledger.beginRetirementSettlement(r.owner,{source:transit,proof:r.evidence,receipt,mount,destinationIdentity,sourceActors});
    if(!handle){if(!row(r.owner))r.settlementUncertain=true;return null;}
    r.settlement=handle;
    return handle;
   }catch{r.settlementUncertain=true;return null;}finally{settlementAdmission=null;settling=false;}
  }
  function stepSettlement(handle=active?.settlement){
   const r=active;
   if(settling||checking||claiming||!handle||r?.settlement!==handle)return null;
   if(handle.status!=='pending')return handle.status;
   settling=true;
   try{
    if(!scope()||getTransit()!==r.settlementTransit||active!==r)return handle.status;
    return handle.step();
   }catch{return handle.status;}finally{settling=false;}
  }
  function finishSettlement(handle){
   const r=active;
   if(settling||checking||claiming||!handle||r?.settlement!==handle||handle.status!=='settled')return false;
   settling=true;
   try{
    if(getTransit()!==r.settlementTransit||!handle.continuationCurrent(o=>scope()&&row(o))||
       active!==r||getTransit()!==r.settlementTransit||!scope())return false;
    if(coordinator.cancel(r.token)!==true)return false;
    active=null;return true;
   }catch{return false;}finally{settling=false;}
  }
  return Object.freeze({...coordinator,claim,onActorSourceScanComplete:scanned,resolveDestinationPreparation,reservedDestinationScope,destinationScopeCurrent,beginSettlement,stepSettlement,finishSettlement,
   settlement:()=>active?.settlement||null,
   hasOutstandingSourceWork:()=>!!active||checking||claiming||settling||resolvingPreparation,
   canAcquire(){
    if(active||checking||claiming||settling)return false;
    checking=true;
    try{return scope()&&!active;}catch{return false;}finally{checking=false;}
   },
   actorSettlementVerified:verified,canRetire:q=>retirementGuard(q,false),canRestore:q=>retirementGuard(q,true),
   // Disposal can invalidate the original live scope; cleanup must not
   // require renewed movement authorization or discard an active lease.
   releaseDisposedInitial(owner){
    if(active||checking||claiming||settling)return false;
    checking=true;
    try{return ledger.releaseDisposedInitial?.(owner)===true;}
    catch{return false;}finally{checking=false;}
   },
   reconcileAbandonedClaim(){
    const r=active;
    if(checking||claiming||settling||!r?.token||r.evidence)return false;
    checking=true;
    try{
     if(coordinator.reconcileAbandonedClaim()!==true||active!==r)return false;
     active=null;return true;
    }finally{checking=false;}
   },
   cancel(token){if(checking||claiming||settling||!active||active.token!==token||active.settlement||active.settlementUncertain)return false;
    if(coordinator.cancel(token)!==true)return false;active=null;return true;}});
 }

 // Runtime owner for a sequence of street mounts. One shared ledger spans
 // replacements, including a previous login's unresolved cleanup. A mount
 // lease is opaque and exact; acquisition remains off until settlement and
 // destination activation are integrated by a trusted gameplay caller.
 function createStreetOwnershipLifecycle({createDestinationRegistry,authorizeDestinationMount,authorizeCompletedMount}={}){
  const ledger=createOwnershipLedger(),retained=new Set(),registries=new WeakMap(),usedEvidence=new WeakSet();
  let slot=null,busy=false,lastGeneration=0;
  const validMount=m=>object(m)&&typeof m.isGateSourceDisposed==='function'&&
   typeof m.disposedGateSourcesPending==='function'&&typeof m.reconcileDisposedGateSources==='function';
  function beginMount(account,session,rendererSceneEvidence){
   if(busy||slot||!id(account)||!object(session))return null;
   busy=true;
   try{
    // The renderer owns one registry per exact account and campaign object.
    // A street replacement must not discard a destination's retained owner.
    let destinationRegistry=null;
    if(typeof createDestinationRegistry==='function'){
     try{
      let scoped=registries.get(session);
      if(!scoped){scoped=new Map();registries.set(session,scoped);}
      if(!scoped.has(account)){
       const registry=createDestinationRegistry(Object.freeze({account,session,ledger}));
       if(!['retainSettled','observe','dispose','retainedOwner'].every(k=>typeof registry?.[k]==='function'))
        throw Error('Invalid NPC destination registry');
       scoped.set(account,registry);
      }
      destinationRegistry=scoped.get(account);
     }catch{} // Ordinary street gameplay remains available; travel stays disabled.
    }
    // Only a policy supplied by the trusted scene owner at construction can
    // opt in. A public begin or caller-supplied generation cannot do so.
    // Do not start another automatic transfer while old source cleanup is
    // uncertain. Evidence and generation are single-use even if start fails.
    let sourceGeneration=null;
    try{
     if(destinationRegistry&&retained.size===0&&typeof authorizeDestinationMount==='function'&&
        object(rendererSceneEvidence)&&!usedEvidence.has(rendererSceneEvidence)&&
        typeof rendererSceneEvidence.register==='function'&&typeof rendererSceneEvidence.confirm==='function'&&
        lastGeneration<Number.MAX_SAFE_INTEGER&&
        authorizeDestinationMount(Object.freeze({account,session,destinationRegistry,rendererSceneEvidence}))===true){
      usedEvidence.add(rendererSceneEvidence);
      sourceGeneration=++lastGeneration;
     }
    }catch{} // No positive generation on absent, denied or failed authority.
    // A mount-local reader exposes only the lifecycle's checked late generation.
    // The start factory cannot substitute another mount's reader via options.
    let record=null;
    const readCompletedMountGeneration=()=>{
     const grant=record?.late?.grant;
     return grant?.current()===true?grant.generation:null;
    };
    const lease=Object.freeze({account,session,options:Object.freeze({sourceLedger:ledger,sourceGeneration,destinationRegistry,readCompletedMountGeneration})});
    record={lease,mount:null,pair:null,late:null,closing:false};slot=record;return lease;
   }finally{busy=false;}
  }
  function begin(account,session){return beginMount(account,session,null);}
  function attach(lease,mount){
   if(busy||!slot||slot.lease!==lease||slot.mount||!validMount(mount)||retained.has(mount))return false;
   busy=true;
   try{
    if(mount.isGateSourceDisposed()!==false)return false;
    slot.mount=mount;return true;
   }catch{return false;}finally{busy=false;}
  }
  function abort(lease){
   if(busy||!slot||slot.lease!==lease||slot.mount)return false;
   slot=null;return true;
  }
  // The scene owner disposes the exact scheduler first. Do not restart it,
  // discard an uncertain owner or accept disposal of a different mount.
  function retire(lease,mount){
   if(busy||!slot||slot.lease!==lease||slot.mount!==mount||!validMount(mount))return false;
   busy=true;
   try{
    if(mount.isGateSourceDisposed()!==true)return false;
    if(slot.late)slot.late.revoked=true;
    retained.add(mount);slot=null;return true;
   }catch{return false;}finally{busy=false;}
  }
  function sweep(){
   if(busy)return 0;
   busy=true;let released=0;
   try{
    for(const mount of retained){
     try{
      if(mount.isGateSourceDisposed()!==true)continue;
      mount.reconcileDisposedGateSources();
      if(mount.isGateSourceDisposed()===true&&mount.disposedGateSourcesPending()===false){
       retained.delete(mount);released++;
      }
     }catch{}
    }
    return released;
   }finally{busy=false;}
  }
  // The production renderer does not install an authorization policy yet.
  // When it does, the mounted scheduler must still have an explicitly staged
  // destination pump before it can acquire any source actor.
  function mountPair(account,session,start,options){
   if(typeof start!=='function')throw Error('Invalid NPC street pair factory');
   const evidence=options?.rendererSceneEvidence??null;
   const lease=beginMount(account,session,evidence);
   if(!lease)throw Error('NPC street ownership already active or invalid');
   let pair=null;
   try{
    pair=start({...options,rendererSceneEvidence:evidence,...lease.options});
    if(!pair?.made){abort(lease);return pair;}
    const mount=pair.made,dispose=pair.dispose;
    if(typeof dispose!=='function'||!attach(lease,mount))throw Error('NPC street ownership attachment failed');
    slot.pair=pair;
    let retired=false;
    pair.dispose=function(){
     if(retired)return;
     if(slot?.lease===lease){slot.closing=true;if(slot.late)slot.late.revoked=true;}
     try{return dispose.apply(this,arguments);}
     finally{if(retire(lease,mount)){retired=true;sweep();}}
    };
    return pair;
   }catch(error){
    try{pair?.dispose?.();}catch{}
    if(pair?.made&&retire(lease,pair.made))sweep();else abort(lease);
    throw error;
   }
  }
  // Optional second-phase authority for a completed renderer mount. The
  // trusted policy is injected by its owner, never by the calling pair.
  // This grant is deliberately separate from the legacy start generation:
  // the scheduler must explicitly consume current() before enabling travel.
  // Geometry teardown must revoke the exact mount before any dependent cleanup.
  // This closes admission without disposing the scheduler or settling its leases.
  function revokeMountedPair(pair){
   const record=slot;
   if(!record||!object(pair)||record.pair!==pair)return false;
   record.closing=true;
   if(record.late)record.late.revoked=true;
   return true;
  }
  function authorizeMountedPair(pair,evidence){
   const record=slot;
   if(busy||!record||!object(pair)||record.pair!==pair||!record.mount||pair.made!==record.mount||record.closing||record.late||
      record.lease.options.sourceGeneration!==null||!record.lease.options.destinationRegistry||
      retained.size||typeof authorizeCompletedMount!=='function'||!object(evidence)||
      usedEvidence.has(evidence)||lastGeneration>=Number.MAX_SAFE_INTEGER)return null;
   usedEvidence.add(evidence);
   const late={revoked:false,checking:false};
   record.late=late;
   const scope=Object.freeze({account:record.lease.account,session:record.lease.session,
    destinationRegistry:record.lease.options.destinationRegistry,pair,mount:record.mount,evidence});
   const same=()=>slot===record&&record.pair===pair&&pair.made===record.mount&&record.late===late&&!record.closing&&!late.revoked&&retained.size===0;
   function check(){
    if(late.checking)return false;
    late.checking=true;
    try{
     if(!same()||record.mount.isGateSourceDisposed()!==false||!same()||
        authorizeCompletedMount(scope)!==true||!same()||
        record.mount.isGateSourceDisposed()!==false||!same()){
      late.revoked=true;return false;
     }
     return true;
    }catch{late.revoked=true;return false;}finally{late.checking=false;}
   }
   if(!check())return null;
   const generation=++lastGeneration;
   const grant=Object.freeze({generation,current:check,revoke(){late.revoked=true;}});
   late.grant=grant;
   return grant;
  }
  return Object.freeze({begin,attach,abort,retire,sweep,mountPair,authorizeMountedPair,revokeMountedPair,retainedCount:()=>retained.size});
 }
 const api={createOwnershipLedger,createSourceLeaseCoordinator,createMountedSourceOwnership,createStreetOwnershipLifecycle};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.VoidNpcOwnership=api;
})(typeof globalThis!=='undefined'?globalThis:this);
