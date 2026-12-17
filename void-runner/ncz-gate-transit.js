/* Passing a checkpoint (docs/development/NEOCHINATOWN_QUARTERS.md, CHECKPOINTS.md). The rules and rectangles are ncz-quarters.js; the buildings and doors are
   ncz-gates.js. This file is what happens when someone stands in a lane.

   A lane is a room with a door at each end. The exchange of one quarter for the next happens in the MIDDLE of the room and only while every door of the
   quarter's gates is shut:
     IDLE -> ENTRY_DOOR_OPEN (someone is in the lane) -> ENTRY_DOOR_CLOSING (they reached the middle: the doors are told to close) -> SECURED (the door sensors
     report every door shut) -> SCAN (the beams sweep the room, live) -> EXCHANGE (the picture is held while the next quarter replaces this one; the beams keep
     sweeping across it) -> READY -> EXIT_DOOR_OPEN (the beams finish, the far door opens) -> COMPLETE.     Anything that goes wrong ends in RECOVERY: the
     player is put back and the door behind them opens. Nobody is trapped.
   A checkpoint INSIDE a quarter (both ends in the same quarter) runs the same sequence without the exchange.
   The scan is a picture only: nothing is searched, nothing is taken, everyone passes (contraband is not decided).
   Nothing on screen says anything about loading; there is no bar and no text. A screen reader is told "Security scan".
   Cabs use the same exchange through ride(): road-taxi.js drives the cab into a bay and hands over.
   create(deps) has no browser dependencies and is unit-tested with fakes (tests/ncz-gate-transit.test.cjs); the wiring at the bottom connects it to the game. */
(function(root){
 'use strict';
 const STATES=['IDLE','ENTRY_DOOR_OPEN','ENTRY_DOOR_CLOSING','SECURED','SCAN','EXCHANGE','READY','EXIT_DOOR_OPEN','COMPLETE','RECOVERY'],SEAL_MS=9000,SCAN_MS=1500,CLEAR_MS=650;
 // The mounted scheduler may supply a complete trusted policy bundle. Keep
 // unscoped legacy observations unchanged until such a bundle actually exists.
 // A captured callback must never authorize a replacement mount or session.
 function createMountedGatePolicyBridge(getMounted){
  const keys=['actorHandoffContext','actorEntryAllowed','actorScanAllowed','onActorSourceScanComplete','actorSettlementVerified','actorRetiredSettlementAllowed'];
  const bridge={};
  const policyOf=mount=>{const p=mount?.gateSourcePolicy?.();return p&&keys.every(k=>typeof p[k]==='function')?p:null;};
  for(const key of keys)Object.defineProperty(bridge,key,{enumerable:true,get(){
   try{
    const mount=getMounted(),policy=policyOf(mount),fn=policy?.[key];
    if(!policy||getMounted()!==mount||policyOf(mount)!==policy)return undefined;
    return (...args)=>{
     try{
      const current=()=>getMounted()===mount&&policyOf(mount)===policy&&policy[key]===fn;
      if(!current())return false;
      const result=fn.apply(policy,args);
      return current()?result:false;
     }catch{return false;}
    };
   }catch{return undefined;}
  }});
  return Object.freeze(bridge);
 }
 function create(d){
  const Q=d.Q;let busy=false,coolUntil=0,phase='IDLE',armed=true,walkingIn=null,lastLane=null,lastSwapMs=null,entered=null;const history=[],deferred=[];let actorClaim=null,actorSeal=null,pendingActorRecovery=null,activeActorRecovery=null,actorSourceEvidence=null,actorSourceReservation=null,sourceChecking=false;
  const sleep=d.sleep||(ms=>new Promise(r=>setTimeout(r,ms))),now=d.now||(()=>Date.now()),speed=()=>d.reducedMotion?.()?0.4:1;
  const set=p=>{if(phase!==p){phase=p;history.push(p);if(history.length>40)history.shift();d.onState?.(p);}};
  // Social arrivals are provisional until the scanner has cleared and the exit door has opened.
  function deferExchange(lane,fn){if(!busy||phase!=='EXCHANGE'||lastLane!==lane||typeof fn!=='function')return false;deferred.push(fn);return true;}
  function complete(){set('COMPLETE');for(const fn of deferred.splice(0)){try{fn();}catch(e){try{d.warn?.(e);}catch{}}}}
  const gates=()=>{try{return d.gates?.()||null;}catch{return null;}};
  const here=()=>{const l=d.location();return l&&l.id==='neochinatown'&&l.area==='street'?(Q.valid(l.quarter)||null):null;};
  /* Read-only observations for a mounted NPC's own gate transaction. Never calls the player exchange or changes a door.
     The caller must supply the actual mounted actor position and independently check NPC access, mission priority and scan ownership.
     Cross-quarter foot lanes only; the other side is not observable until that scene is mounted. This is not a clearance receipt. */
  // The physical door must have one unambiguous local sensor and solid.
  function actorDoorOpen(g,solids,id){
   if(!Array.isArray(g?.doors?.list)||!Array.isArray(solids))return false;
   const sensors=g.doors.list.filter(x=>x?.id===id),matches=solids.filter(x=>x?.id===id);
   const sensor=sensors[0];
   return sensors.length===1&&matches.length===1&&sensor.can===true&&Number.isFinite(sensor.open)&&sensor.open>=.8&&matches[0].open===true;
  }
  function observeActorGate(q){
   try{
    const quarter=here(),pos=q?.position,finite=p=>Number.isFinite(p?.x)&&Number.isFinite(p?.z);
    if(!quarter||!finite(pos)||pos.quarter!==quarter||!Q.valid(q.from)||!Q.valid(q.to)||q.from===q.to)return null;
    const lane=Q.lane(q.lane),gate=lane&&Q.gate(lane.gate);
    if(!gate||gate.shut||lane.kind!=='foot'||!Q.gatesOf(quarter).includes(gate))return null;
    const entry=Q.endOf(gate,q.from),exit=entry&&Q.other(entry);
    if(!entry||gate.ends[exit]?.quarter!==q.to||(quarter!==q.from&&quarter!==q.to))return null;
    const g=gates(),loc=d.location(),solids=loc?.solids;
    if(!g||g.quarter!==quarter||!Array.isArray(g.doors?.list)||!Array.isArray(solids)||typeof g.doors.closed!=='function')return null;
    const doorOpen=end=>Q.openable(lane,end,quarter)&&actorDoorOpen(g,solids,lane.doors[end].id);
    // Both end observations must be just outside the registered door and aligned with its opening.
    const outside=end=>{const door=lane.doors[end],along=gate.axis==='z'?pos.z-door.z:pos.x-door.x,across=gate.axis==='z'?pos.x-door.x:pos.z-door.z,out=end==='lo'?-along:along;
     return out>=.6&&out<=2.5&&Math.abs(across)<=door.half-.15;};
    // The narrow approach between the outside wait point and lane floor is still part of the real doorway.
    const entryDoor=lane.doors[entry],entryAlong=gate.axis==='z'?pos.z-entryDoor.z:pos.x-entryDoor.x,entryAcross=gate.axis==='z'?pos.x-entryDoor.x:pos.z-entryDoor.z;
    const atEntryThreshold=quarter===q.from&&Math.abs(entryAlong)<=.6&&Math.abs(entryAcross)<=entryDoor.half-.15;
    const me=d.walker(),nearGate=finite(me)&&Q.gatesOf(quarter).some(({rect:[x0,x1,z0,z1]})=>me.x>=x0-2.5&&me.x<=x1+2.5&&me.z>=z0-2.5&&me.z<=z1+2.5);
    const scanner=g.scanners?.get?.(lane.key);
    return {lane:lane.key,from:q.from,to:q.to,quarter,playerBusy:busy||d.mode()!=='walking'||!!d.graphicsBusy?.()||!finite(me)||nearGate,
     atSource:quarter===q.from&&outside(entry),atEntryThreshold,atCentre:Q.atCentre(lane,pos),atDestination:quarter===q.to&&outside(exit),
     doorsClosed:g.doors.closed()===true,entryOpen:quarter===q.from&&doorOpen(entry),exitOpen:quarter===q.to&&doorOpen(exit),
     scannerActive:typeof scanner?.on==='boolean'?scanner.on:null};
   }catch{return null;}
  }
  /* Advisory reservation for the current mounted gate controller only. The shared doors seal globally,
     so there can be only one actor reservation in this controller. It neither commands doors nor authorizes crossing.
     Player traffic takes precedence, and a stale scene, missing sensor or expired lease drops the claim.
     A future NPC scan transaction must separately acquire and release physical door authority. */
  const ACTOR_CLAIM_MS=10000,ACTOR_ENTRY_MS=10000,ACTOR_ENTRY_RENEW_MS=500;
  function allScannersIdle(g){
   try{return typeof g?.scanners?.values==='function'&&[...g.scanners.values()].every(s=>s?.on===false);}catch{return false;}
  }
  function claimObservation(request,g){
   const o=observeActorGate(request);
   return o&&!o.playerBusy&&o.scannerActive===false&&allScannersIdle(g)&&g?.doors?.secured===false&&o.quarter===request.from&&
    (o.atSource||o.atEntryThreshold||Q.laneAt(request.position,o.quarter)?.key===o.lane)&&
    (!o.atEntryThreshold||o.entryOpen)?o:null;
  }
  // Identity is the actual mounted node, not the authored NPC id. No absent-sensor fallback.
  function physicalActor(g,actor){
   try{const p=g?.actorPosition?.(actor);return p?.identity&&Number.isFinite(p.x)&&Number.isFinite(p.z)?p:null;}catch{return null;}
  }
  function sameActor(g,record){
   const p=physicalActor(g,record.actor);
   return p?.identity===record.identity&&p.quarter===record.quarter?p:null;
  }
  // Source context is supplied by the trusted itinerary driver, never the request.
  // Capture at initial lease acquisition; a later generation must acquire anew.
  const scopeKeys=['account','session','generation','leg','link'];
  function readSourceScope(c){
   try{
    const q=c.request,raw=d.actorHandoffContext(Object.freeze({actor:q.actor,identity:c.identity,sourceController:c.g,sourceLease:c.token,lane:q.lane,from:q.from,to:q.to}));
    if(!raw||typeof raw.account!=='string'||!raw.account.trim()||!raw.session||typeof raw.session!=='object'||
     !Number.isSafeInteger(raw.generation)||raw.generation<1||!Number.isSafeInteger(raw.leg)||raw.leg<0||
     typeof raw.link!=='string'||!raw.link.trim())return null;
    return Object.freeze(Object.fromEntries(scopeKeys.map(k=>[k,raw[k]])));
   }catch{return null;}
  }
  function sourceScopeCurrent(c){
   if(d.actorHandoffContext===undefined)return c.sourceScope===null;
   const current=readSourceScope(c);
   return !!(c.sourceScope&&current&&scopeKeys.every(k=>current[k]===c.sourceScope[k]));
  }
  // A scoped source scan is short-lived evidence, not permission to cross.
  // Keep at most one record and invalidate it if the physical source is lost.
  const ACTOR_SOURCE_EVIDENCE_MS=1000;
  function sourceRecordValid(r,maxAge){
   let valid=false;
   try{
    const c=r.claim,q=c.request,g=gates(),t=now();
    if(g===c.g&&g.scanners.get(q.lane)===r.scanner&&here()===q.from&&Number.isFinite(t)&&t>=r.evidence.completedAt&&
     t-r.evidence.completedAt<maxAge&&!busy&&g.doors.secured===false&&sourceScopeCurrent(c)){
     const p=sameActor(g,{actor:q.actor,identity:c.identity,quarter:q.from}),o=p&&observeActorGate({...q,position:p});
     valid=!!(o?.atCentre&&!o.playerBusy&&Math.hypot(p.x-c.entryProof.position.x,p.z-c.entryProof.position.z)<=ENTRY_ACK_EPS&&
      allScannersIdle(g)&&g.actorOwnsLane?.(q.actor,c.identity,q.lane)===true&&
      d.actorScanAllowed?.(Object.freeze({actor:q.actor,identity:c.identity,lane:q.lane,from:q.from,to:q.to}))===true);
    }
   }catch{}
   if(!valid)return false;
   // The policy callback may synchronously invalidate the scope or mounted actor.
   try{
    const c=r.claim,q=c.request,g=gates(),p=sameActor(g,{actor:q.actor,identity:c.identity,quarter:q.from}),o=p&&observeActorGate({...q,position:p}),t=now();
    return !!(g===c.g&&here()===q.from&&g.scanners.get(q.lane)===r.scanner&&g.doors.secured===false&&
     o?.atCentre&&!o.playerBusy&&Math.hypot(p.x-c.entryProof.position.x,p.z-c.entryProof.position.z)<=ENTRY_ACK_EPS&&
     allScannersIdle(g)&&g.actorOwnsLane?.(q.actor,c.identity,q.lane)===true&&sourceScopeCurrent(c)&&
     Number.isFinite(t)&&t>=r.evidence.completedAt&&t-r.evidence.completedAt<maxAge);
   }catch{return false;}
  }
  function pruneActorSourceEvidence(){
   if(sourceChecking)return;
   const r=actorSourceEvidence;if(!r)return;
   sourceChecking=true;
   try{if(!sourceRecordValid(r,ACTOR_SOURCE_EVIDENCE_MS)&&actorSourceEvidence===r)actorSourceEvidence=null;}
   finally{sourceChecking=false;}
  }
  function peekActorSourceEvidence(token){
   if(sourceChecking)return null;
   pruneActorSourceEvidence();
   return token&&actorSourceEvidence?.claim.token===token?actorSourceEvidence.evidence:null;
  }
  // Transfer source evidence exactly once to a trusted itinerary driver.
  // This is not destination clearance; physical source recovery remains pinned.
  function takeActorSourceEvidence(token,evidence){
   const current=peekActorSourceEvidence(token);
   if(!current||current!==evidence)return null;
   actorSourceEvidence=null;
   return current;
  }
  // Opt-in bounded reservation for a future trusted itinerary driver.
  // Hold the original physical recovery, not the shared door or scanner.
  const ACTOR_SOURCE_RESERVATION_MS=15000;
  function reservationMatches(r){
   const p=pendingActorRecovery,c=r.claim,q=c.request;
   return !!(p&&p.g===c.g&&p.actor===q.actor&&p.identity===c.identity&&p.quarter===q.from&&p.lane===q.lane);
  }
  function pruneActorSourceReservation(){
   if(sourceChecking)return false;
   const r=actorSourceReservation;if(!r)return false;
   sourceChecking=true;
   try{
    // A committed retirement is no longer a live source. Keep its bounded
    // settlement reservation across normal frame polling, without renewing it.
    if(r.settlement){
     if(!sourceSettlementScopeCurrent(r)&&actorSourceReservation===r)actorSourceReservation=null;
     return false;
    }
    const valid=reservationMatches(r)&&sourceRecordValid(r,ACTOR_SOURCE_RESERVATION_MS)&&reservationMatches(r);
    if(!valid&&actorSourceReservation===r)actorSourceReservation=null;
    return valid&&actorSourceReservation===r;
   }finally{sourceChecking=false;}
  }
  function reserveActorSourceEvidence(token,evidence){
   if(sourceChecking||actorSourceReservation)return null;
   const current=peekActorSourceEvidence(token),r=actorSourceEvidence;
   if(!current||current!==evidence||!r||!reservationMatches(r))return null;
   actorSourceEvidence=null;actorSourceReservation=r;
   return current;
  }
  function actorSourceReservationCurrent(token,evidence){
   const r=actorSourceReservation;
   if(!r||r.claim.token!==token||r.evidence!==evidence)return false;
   return pruneActorSourceReservation()&&actorSourceReservation===r;
  }
  // A future trusted driver must enter this phase synchronously after the
  // ledger commits retirement, before any ordinary frame/liveness polling.
  // This holds recovery evidence only: no door, scanner or crossing authority.
  function retiredSettlementPolicyCurrent(r,authorization){
   if(d.actorRetiredSettlementAllowed===undefined)return sourceScopeCurrent(r.claim);
   try{return !!authorization&&typeof d.actorRetiredSettlementAllowed==='function'&&
    d.actorRetiredSettlementAllowed(Object.freeze({proof:r.evidence,receipt:authorization.receipt,result:authorization.result}))===true;}
   catch{return false;}
  }
  function sourceSettlementScopeCurrent(r,authorization=r.settlement){
   try{
    const c=r.claim,q=c.request,g=gates(),t=now();
    return actorSourceReservation===r&&reservationMatches(r)&&recoveryScope(g,pendingActorRecovery)&&
     g.scanners.get(q.lane)===r.scanner&&Number.isFinite(t)&&t>=r.evidence.completedAt&&
     t-r.evidence.completedAt<ACTOR_SOURCE_RESERVATION_MS&&
     g.actorPosition?.(q.actor)===null&&c.identity.isEnabled?.()===false&&c.identity.isDisposed?.()===false&&
     retiredSettlementPolicyCurrent(r,authorization)&&
     actorSourceReservation===r&&reservationMatches(r)&&gates()===g&&
     g.actorPosition?.(q.actor)===null&&c.identity.isEnabled?.()===false&&c.identity.isDisposed?.()===false;
   }catch{return false;}
  }
  function beginActorSourceSettlement(token,evidence,receipt,result){
   if(sourceChecking||typeof d.actorSettlementVerified!=='function')return false;
   const r=actorSourceReservation;
   if(!r||r.claim.token!==token||r.evidence!==evidence||!receipt||result?.status!=='committed'||!result.retirement||
      (r.settlement&&(r.settlement.receipt!==receipt||r.settlement.result!==result)))return false;
   sourceChecking=true;
   try{
    const authorization=Object.freeze({receipt,result});
    if(!sourceSettlementScopeCurrent(r,authorization)||d.actorSettlementVerified(Object.freeze({proof:evidence,receipt,result}))!==true||
       !sourceSettlementScopeCurrent(r,authorization))return false;
    r.settlement=authorization;return true;
   }catch{return false;}finally{sourceChecking=false;}
  }
  // Opt-in trusted settlement of a retired source. A missing actor alone is
  // never clearance. The exact live reservation, proof, receipt and committed
  // ledger result must survive all callbacks and physical safety checks.
  function settleActorSourceRecovery(token,evidence,receipt,result){
   if(sourceChecking||typeof d.actorSettlementVerified!=='function')return false;
   const r=actorSourceReservation,p=pendingActorRecovery;
   if(!r||!p||r.claim.token!==token||r.evidence!==evidence||!receipt||result?.status!=='committed'||!result.retirement)return false;
   if(r.settlement&&(r.settlement.receipt!==receipt||r.settlement.result!==result))return false;
   const c=r.claim,q=c.request,s=c.sourceScope,o=result.owner;
   if(!s||!o||o.account!==s.account||o.session!==s.session||o.generation!==s.generation||o.leg!==s.leg+1||
      o.actor!==q.actor||o.quarter!==q.to||!o.identity||o.identity===c.identity||!o.controller||o.controller===c.g)return false;
   const authorization=Object.freeze({receipt,result});
   function safe(){
    const g=gates(),t=now();
    if(actorSourceReservation!==r||pendingActorRecovery!==p||!reservationMatches(r)||!recoveryScope(g,p)||
       busy||actorClaim||actorSeal||activeActorRecovery||g.scanners.get(q.lane)!==r.scanner||
       !Number.isFinite(t)||t<evidence.completedAt||t-evidence.completedAt>=ACTOR_SOURCE_RESERVATION_MS||
       g.doors.secured!==false||!allScannersIdle(g)||!sourceSettlementScopeCurrent(r,authorization))return false;
    const observed=observeActorGate({...q,position:{...c.entryProof.position,quarter:q.from}});
    return observed?.atCentre===true&&!observed.playerBusy&&g.actorLaneOccupied?.()===false&&
      g.actorPosition?.(q.actor)===null&&c.identity.isEnabled?.()===false&&c.identity.isDisposed?.()===false;
   }
   sourceChecking=true;
   try{
    if(!safe()||(d.actorRetiredSettlementAllowed===undefined&&d.actorScanAllowed?.(Object.freeze({actor:q.actor,identity:c.identity,lane:q.lane,from:q.from,to:q.to}))!==true)||
       !safe()||d.actorSettlementVerified(Object.freeze({proof:evidence,receipt,result}))!==true||!safe())return false;
    actorSourceReservation=null;pendingActorRecovery=null;return true;
   }catch{return false;}finally{sourceChecking=false;}
  }
  function recoveryScope(g,r){return !!r&&g===r.g&&here()===r.quarter&&g?.quarter===r.quarter;}
  function sourceCleared(g,r){
   if(!recoveryScope(g,r))return false;
   const p=sameActor(g,r),lane=Q.lane(r.lane),gate=lane&&Q.gate(lane.gate),end=gate&&Q.endOf(gate,r.quarter),door=end&&lane.doors[end];
   if(!p||!door||door.id!==r.door||Q.laneAt(p,r.quarter))return false;
   const along=gate.axis==='z'?p.z-door.z:p.x-door.x;
   return (end==='lo'?-along:along)>=.6;
  }
  function rememberRecovery(c,g){
   if(!c||c.g!==g)return;
   const q=c.request,lane=Q.lane(q.lane),gate=lane&&Q.gate(lane.gate),end=gate&&Q.endOf(gate,q.from);
   if(!end||!Q.openable(lane,end,q.from))return;
   const r={g,actor:q.actor,identity:c.identity,quarter:q.from,lane:q.lane,door:lane.doors[end].id};
   if(!recoveryScope(g,r)||sourceCleared(g,r))return;
   const p=sameActor(g,r);
   if(c.entryRequested||Q.laneAt(q.position,q.from)?.key===q.lane||(p&&Q.laneAt(p,q.from)?.key===q.lane))pendingActorRecovery=r;
  }
  function revokeActorClaim(g){rememberRecovery(actorClaim,g);actorClaim=null;}
  function pruneActorGateClaim(){
   const g=gates();
   if(pendingActorRecovery&&(!recoveryScope(g,pendingActorRecovery)||sourceCleared(g,pendingActorRecovery)))pendingActorRecovery=null;
   if(actorClaim){
    const p=physicalActor(g,actorClaim.request.actor);
    if(!sourceScopeCurrent(actorClaim)||now()>=actorClaim.expires||(actorClaim.entryRequested&&now()>=actorClaim.entryUntil)||g!==actorClaim.g||p?.identity!==actorClaim.identity||p?.quarter!==actorClaim.request.from||!claimObservation(actorClaim.request,actorClaim.g))revokeActorClaim(g);
   }
  }
  // Pin only the original node in the current physical controller. A cleared
  // actor remains pinned through the scanner delay until the player transaction ends.
  function actorGatePinned(actor,identity){
   if(!identity||typeof actor!=='string')return false;
   pruneActorGateClaim();const g=gates();
   const matches=r=>recoveryScope(g,r)&&r.actor===actor&&r.identity===identity;
   return !!((busy&&matches(activeActorRecovery))||matches(pendingActorRecovery)||
    (actorClaim&&actorClaim.g===g&&here()===actorClaim.request.from&&actorClaim.request.actor===actor&&actorClaim.identity===identity)||
    (actorSeal&&actorSeal.claim.g===g&&here()===actorSeal.claim.request.from&&actorSeal.claim.request.actor===actor&&actorSeal.claim.identity===identity));
  }
  function claimActorGate(request){
   pruneActorGateClaim();
   if(actorClaim||actorSeal||pendingActorRecovery||typeof request?.actor!=='string'||!request.actor.trim())return null;
   const g=gates(),o=claimObservation(request,g),p=physicalActor(g,request.actor);
   if(!o?.atSource||!p||p.quarter!==o.from||Math.hypot(p.x-request.position.x,p.z-request.position.z)>.03)return null;
   const token=Object.freeze({});
   const claim={token,g,identity:p.identity,entryRequested:false,entryProof:{position:{x:p.x,z:p.z},valid:true,moves:0,proposal:null},expires:now()+ACTOR_CLAIM_MS,request:{actor:request.actor,lane:o.lane,from:o.from,to:o.to,position:{...request.position}},sourceScope:null};
   if(d.actorHandoffContext!==undefined){claim.sourceScope=readSourceScope(claim);if(!claim.sourceScope)return null;}
   actorSourceEvidence=null;actorClaim=claim;
   return token;
  }
  // Advisory observations alone are not proof of a physical walk. Only an exact,
  // fresh, collision-checked movement proposal acknowledged by the same node counts.
  // Invalid proof is permanent for this lease; normal cancellation/recovery still works.
  const ENTRY_ACK_MS=250,ENTRY_ACK_EPS=1e-5;
  function acknowledgeEntry(c,p,o){
   const proof=c.entryProof;
   if(!proof?.valid)return;
   const near=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)<=ENTRY_ACK_EPS;
   const proposal=proof.proposal,t=now();
   if(near(p,proof.position)){
    if(proposal&&(!Number.isFinite(t)||t<proposal.at||t-proposal.at>ENTRY_ACK_MS||!o.entryOpen))proof.proposal=null;
    return;
   }
   let clear=false;
   try{clear=typeof d.actorBlocked==='function'&&d.actorBlocked(p.x,p.z)===false;}catch{}
   if(!c.entryRequested||!proposal||!Number.isFinite(t)||t<proposal.at||t-proposal.at>ENTRY_ACK_MS||!o.entryOpen||!near(p,proposal)||!clear){
    proof.valid=false;proof.proposal=null;return;
   }
   proof.position={x:p.x,z:p.z};proof.moves++;proof.proposal=null;
  }
  function refreshActorGateClaim(token,position){
   pruneActorGateClaim();
   if(!actorClaim||actorClaim.token!==token)return null;
   const previous=claimObservation(actorClaim.request,actorClaim.g),request={...actorClaim.request,position},o=claimObservation(request,actorClaim.g);
   // An observation inside the lane is not evidence of having passed a solid door.
   // Keep the advisory lease over small real doorway steps, but revoke on any unverified entry or retreat.
   const p=physicalActor(actorClaim.g,request.actor);
   if(!previous||!o||!p||p.identity!==actorClaim.identity||p.quarter!==request.from||Math.hypot(p.x-position.x,p.z-position.z)>.03||(previous.atSource!==o.atSource&&!o.entryOpen)){revokeActorClaim(gates());return null;}
   acknowledgeEntry(actorClaim,p,o);
   actorClaim.request={...request,position:{...position}};actorClaim.expires=now()+ACTOR_CLAIM_MS;
   return o;
  }
  // A short request to the existing physical entry door actuator, not a scan or permission to cross.
  // The mounted driver must continue to wait for the raw sensor AND collision opening before walking.
  // Do not wire a driver until doorway occupancy, preemption and retreat are handled independently.
  function requestActorGateEntry(token,position){
   const o=refreshActorGateClaim(token,position);
   if(!o||!actorClaim||gates()!==actorClaim.g||o.atCentre)return false;
   const lane=Q.lane(o.lane),gate=lane&&Q.gate(lane.gate),end=gate&&Q.endOf(gate,o.from);
   if(!end||!Q.openable(lane,end,o.from))return false;
   const along=(gate.axis==='z'?position.z-lane.mid[1]:position.x-lane.mid[0])*(end==='lo'?-1:1);
   if(along<=0||(!o.atSource&&(!actorClaim.entryRequested||!(o.atEntryThreshold||Q.laneAt(position,o.from)?.key===o.lane))))return false;
   const t=now();
   if(actorClaim.entryRequested&&t<actorClaim.entryRenewAfter)return true;
   try{const ok=actorClaim.g.doors.release(lane.doors[end].id,1.5)===true;if(ok){if(!actorClaim.entryRequested)actorClaim.entryUntil=t+ACTOR_ENTRY_MS;actorClaim.entryRequested=true;actorClaim.entryRenewAfter=t+ACTOR_ENTRY_RENEW_MS;}return ok;}catch{return false;}
  }
  // Source-side movement proposal only. The mounted itinerary driver must acquire its own
  // lease, request the real door, apply these collision-checked steps, and time out separately.
  // Never scans, changes quarter, transfers the player, or authorizes destination arrival.
  function actorEntryStep(token,position,dt,walkSpeed){
   if(!actorClaim||actorClaim.token!==token||!actorClaim.entryRequested)return null;
   const o=refreshActorGateClaim(token,position);
   if(!o||!actorClaim)return null;
   const p=sameActor(actorClaim.g,{actor:actorClaim.request.actor,identity:actorClaim.identity,quarter:o.from});
   const lane=Q.lane(o.lane);
   if(!p||!lane)return null;
   const idle={x:p.x,z:p.z,clip:'idle'};
   if(o.atCentre||!o.entryOpen||typeof d.actorBlocked!=='function'||!Number.isFinite(dt)||dt<=0||!Number.isFinite(walkSpeed)||walkSpeed<=0)return idle;
   const dx=lane.mid[0]-p.x,dz=lane.mid[1]-p.z,dist=Math.hypot(dx,dz);
   const step=Math.min(dist,Math.min(walkSpeed,2)*Math.min(dt,.08),.12);
   if(step<.001)return idle;
   const x=p.x+dx/dist*step,z=p.z+dz/dist*step;
   try{if(d.actorBlocked(x,z)!==false)return idle;}catch{return idle;}
   const w=d.walker();
   if(!Number.isFinite(w?.x)||!Number.isFinite(w?.z))return idle;
   if(Math.hypot(x-w.x,z-w.z)<.75)return idle;
   if(actorClaim.entryProof?.valid)actorClaim.entryProof.proposal={x,z,at:now()};
   return {x,z,yaw:Math.atan2(dx,dz),clip:'walk'};
  }
  // Source scan preflight only: no scan ownership, door command, crossing receipt or transfer.
  // Require acknowledged source movement and a trusted mission/session predicate.
  // A future driver still needs independent scanner authority and destination lifecycle.
  function actorScanPreflight(token){
   try{
    const c=actorClaim,g=gates(),t=now();
    if(!c||c.token!==token||!c.entryRequested||g!==c.g||!sourceScopeCurrent(c)||pendingActorRecovery||activeActorRecovery||
     !Number.isFinite(t)||!Number.isFinite(c.entryUntil)||t>=c.expires||t>=c.entryUntil)return false;
    const q=c.request,p=physicalActor(g,q.actor);
    if(!p||p.identity!==c.identity||p.quarter!==q.from||Math.hypot(p.x-q.position.x,p.z-q.position.z)>.03)return false;
    const proof=c.entryProof;
    if(!proof?.valid||proof.moves<1||Math.hypot(p.x-proof.position.x,p.z-proof.position.z)>ENTRY_ACK_EPS)return false;
    const o=claimObservation({...q,position:p},g);
    if(!o?.atCentre||g.actorOwnsLane?.(q.actor,c.identity,o.lane)!==true)return false;
    return d.actorScanAllowed?.(Object.freeze({actor:q.actor,identity:c.identity,lane:o.lane,from:o.from,to:o.to}))===true;
   }catch{return false;}
  }
  // Independent NPC source-seal and timed scanner authority. No crossing receipt:
  // the browser driver has no eligibility policy and never requests either action.
  // Even a full source scan ends in physical retreat until destination lifecycle
  // and one-use crossing authority exist. Never exchange the player's scene.
  const ACTOR_SEAL_MS=9000;
  function actorSealValid(s){
   try{
    const c=s.claim,q=c.request,g=gates(),t=now();
    if(actorSeal!==s||g!==c.g||busy||!sourceScopeCurrent(c)||!Number.isFinite(t)||t<s.started||t>=s.until||
     g.doors.secured!==true)return false;
    if(s.scanToken){
     if(!Number.isFinite(s.scanStarted)||t<s.scanStarted||g.doors.closed()!==true||
      g.ownsActorScan?.(q.lane,s.scanToken)!==true)return false;
    }else if(!allScannersIdle(g))return false;
    const p=physicalActor(g,q.actor),proof=c.entryProof;
    if(!p||p.identity!==c.identity||p.quarter!==q.from||!proof?.valid||
     Math.hypot(p.x-proof.position.x,p.z-proof.position.z)>ENTRY_ACK_EPS)return false;
    const o=observeActorGate({...q,position:p});
    return !!(o?.atCentre&&!o.playerBusy&&g.actorOwnsLane?.(q.actor,c.identity,q.lane)===true&&
     d.actorScanAllowed?.(Object.freeze({actor:q.actor,identity:c.identity,lane:q.lane,from:q.from,to:q.to}))===true);
   }catch{return false;}
  }
  function endActorSourceSeal(s){
   if(actorSeal!==s)return false;
   const c=s.claim,g=gates();
   s.phase='RECOVERY';
   // Stop only this transaction's scanner on the original controller before
   // dropping stale scope. Never command doors on a detached controller.
   if(s.scanToken){
    try{s.scanStopped=c.g.endActorScan(c.request.lane,s.scanToken)===true;}catch{return false;}
    s.scanToken=null;
   }
   if(g!==c.g||here()!==c.request.from){actorSeal=null;return true;}
   if(!allScannersIdle(g))return false;
   try{g.doors.secure(false);if(g.doors.secured!==false)return false;}catch{return false;}
   actorSeal=null;rememberRecovery(c,g);return true;
  }
  function beginActorSourceSeal(token){
   if(actorSeal||!actorScanPreflight(token))return false;
   const c=actorClaim,t=now();
   if(!c||c.token!==token||!Number.isFinite(t))return false;
   const s={claim:c,started:t,until:t+ACTOR_SEAL_MS,phase:'SEALING'};
   actorClaim=null;actorSeal=s;
   try{c.g.doors.secure(true);}catch{endActorSourceSeal(s);return false;}
   if(!actorSealValid(s)){endActorSourceSeal(s);return false;}
   return true;
  }
  // Explicit request by the exact source lease. Do not auto-start on a closed door.
  function beginActorSourceScan(token){
   const s=actorSeal;
   if(!s||s.claim.token!==token||s.phase!=='SEALED'||s.scanToken)return false;
   try{
    const g=s.claim.g,t=now(),lane=s.claim.request.lane;
    if(!actorSealValid(s)||g.doors.closed()!==true||t+SCAN_MS>=s.until||
     typeof g.beginActorScan!=='function'||typeof g.ownsActorScan!=='function'||typeof g.endActorScan!=='function'){
     endActorSourceSeal(s);return false;
    }
    const scanToken=g.beginActorScan(lane);
    if(!scanToken){endActorSourceSeal(s);return false;}
    s.scanToken=scanToken;s.scanner=g.scanners.get(lane);s.scanStarted=t;s.phase='SCANNING';
    if(!actorSealValid(s)){endActorSourceSeal(s);return false;}
    return true;
   }catch{endActorSourceSeal(s);return false;}
  }
  function tickActorSourceSeal(){
   const s=actorSeal;if(!s)return;
   if(s.phase==='RECOVERY'||!actorSealValid(s)){endActorSourceSeal(s);return;}
   if(s.phase==='SCANNING'){
    // Completion is source-side evidence only, never clearance to cross.
    // Finish existing physical recovery first. A failed cleanup must not
    // produce evidence later when a stale controller finally recovers.
    const completedAt=now();
    if(completedAt-s.scanStarted>=SCAN_MS){
     const c=s.claim,q=c.request,g=c.g;
     const evidence=Object.freeze({actor:q.actor,sourceIdentity:c.identity,sourceController:g,sourceLease:c.token,
      lane:q.lane,from:q.from,to:q.to,scanStartedAt:s.scanStarted,completedAt,...(c.sourceScope?{sourceScope:c.sourceScope}:{})});
     if(endActorSourceSeal(s)&&s.scanStopped===true&&typeof d.onActorSourceScanComplete==='function'){
      try{
       const p=sameActor(g,{actor:q.actor,identity:c.identity,quarter:q.from});
       const o=p&&observeActorGate({...q,position:p});
       if(Number.isFinite(completedAt)&&completedAt<s.until&&gates()===g&&g.scanners.get(q.lane)===s.scanner&&sourceScopeCurrent(c)&&o?.atCentre&&!o.playerBusy&&
        Math.hypot(p.x-c.entryProof.position.x,p.z-c.entryProof.position.z)<=ENTRY_ACK_EPS&&
        allScannersIdle(g)&&g.actorOwnsLane?.(q.actor,c.identity,q.lane)===true&&
        d.actorScanAllowed?.(Object.freeze({actor:q.actor,identity:c.identity,lane:q.lane,from:q.from,to:q.to}))===true){
        if(c.sourceScope)actorSourceEvidence={claim:c,evidence,scanner:s.scanner};
        d.onActorSourceScanComplete(evidence);
       }
      }catch(e){if(actorSourceEvidence?.claim===c)actorSourceEvidence=null;try{d.warn?.(e);}catch{}}
     }
    }
    return;
   }
   try{s.phase=s.claim.g.doors.closed()===true?'SEALED':'SEALING';}catch{endActorSourceSeal(s);}
  }
  // Bounded source-side frame driver for an explicitly scoped itinerary lease.
  // Apply only the returned proposal to the exact mounted node. Source evidence
  // is not destination clearance. No browser caller until the full lifecycle exists.
  let sourceDriving=false;
  function advanceActorSource(token,dt,walkSpeed,expectedIdentity){
   if(sourceDriving||!token||!Number.isFinite(dt)||dt<=0||!Number.isFinite(walkSpeed)||walkSpeed<=0||
    !['actorHandoffContext','actorEntryAllowed','actorScanAllowed','onActorSourceScanComplete','actorSettlementVerified'].every(k=>typeof d[k]==='function'))return null;
   if(expectedIdentity!==undefined){
    const c=[actorClaim,actorSeal?.claim,actorSourceReservation?.claim,actorSourceEvidence?.claim].find(c=>c?.token===token);
    if(!c||c.identity!==expectedIdentity)return null;
   }
   sourceDriving=true;
   const cancel=()=>{if(actorClaim?.token===token||actorSeal?.claim.token===token)releaseActorGateClaim(token);return null;};
   const status=(phase,identity,movement=null)=>Object.freeze({phase,identity,movement:movement&&Object.freeze({...movement})});
   try{
    if(actorSeal?.claim.token===token){
     const s=actorSeal;
     if(!actorSealValid(s)||actorSeal!==s)return cancel();
     if(s.phase==='SEALED')return beginActorSourceScan(token)?status('scanning',s.claim.identity):cancel();
     if(s.phase==='SEALING'||s.phase==='SCANNING')return status(s.phase.toLowerCase(),s.claim.identity);
     return cancel();
    }
    if(actorSourceReservation?.claim.token===token){
     const r=actorSourceReservation;
     if(r.settlement){pruneActorSourceReservation();return actorSourceReservation===r?status('settlement-pending',r.claim.identity):null;}
     return actorSourceReservationCurrent(token,r.evidence)?status('handoff-pending',r.claim.identity):null;
    }
    if(actorSourceEvidence?.claim.token===token){
     const r=actorSourceEvidence;
     return peekActorSourceEvidence(token)===r.evidence?status('handoff-pending',r.claim.identity):null;
    }
    pruneActorGateClaim();
    const c=actorClaim;
    if(!c||c.token!==token||!c.sourceScope)return null;
    const q=c.request,p=sameActor(c.g,{actor:q.actor,identity:c.identity,quarter:q.from});
    const current=()=>{
     if(!p||actorClaim!==c||gates()!==c.g||!sourceScopeCurrent(c))return false;
     const last=sameActor(c.g,{actor:q.actor,identity:c.identity,quarter:q.from});
     return !!(last&&last.x===p.x&&last.z===p.z&&actorClaim===c&&gates()===c.g&&claimObservation({...q,position:last},c.g));
    };
    const permitted=()=>current()&&d.actorEntryAllowed(Object.freeze({actor:q.actor,identity:c.identity,sourceLease:token,
     sourceController:c.g,sourceScope:c.sourceScope,lane:q.lane,from:q.from,to:q.to,position:Object.freeze({x:p.x,z:p.z,quarter:p.quarter})}))===true&&current();
    if(!permitted())return cancel();
    const o=refreshActorGateClaim(token,p);
    if(!o||actorClaim!==c)return cancel();
    if(o.atCentre)return beginActorSourceSeal(token)?status('sealing',c.identity):cancel();
    if(!requestActorGateEntry(token,p)||actorClaim!==c)return cancel();
    const movement=actorEntryStep(token,p,dt,walkSpeed);
    if(!movement||!permitted())return cancel();
    return status('entry',c.identity,movement);
   }catch{return cancel();}finally{sourceDriving=false;}
  }
  // A committed settlement owns its bounded recovery evidence until clearance or expiry.
  // Passive exact-token observation. Do not prune or mutate while a
  // controller callback is running; null means its state is indeterminate.
  function actorSourceClaimTracked(token){
   if(!token||sourceDriving||sourceChecking)return null;
   return [actorClaim,actorSeal?.claim,actorSourceEvidence?.claim,actorSourceReservation?.claim].some(c=>c?.token===token);
  }
  function actorSourceSettlementPending(token){return !!token&&actorSourceReservation?.claim.token===token&&!!actorSourceReservation.settlement;}
  function releaseActorGateClaim(token){
   if(!token)return false;if(actorSourceReservation?.claim.token===token){if(sourceChecking||actorSourceSettlementPending(token))return false;actorSourceReservation=null;return true;}if(actorSourceEvidence?.claim.token===token){actorSourceEvidence=null;return true;}
   if(actorSeal?.claim.token===token)return endActorSourceSeal(actorSeal);
   pruneActorGateClaim();
   if(!actorClaim||actorClaim.token!==token)return false;
   revokeActorClaim(gates());return true;
  }
  // Lease expiry/release is independent of physical clearance. Keep unresolved evidence
  // until the same mounted node exits the original source side or its controller unloads.
  function takePreemptedActor(g){
   actorSourceReservation=null;
   pruneActorGateClaim();rememberRecovery(actorClaim,g);
   const r=pendingActorRecovery;
   return recoveryScope(g,r)&&!sourceCleared(g,r)?{...r,until:now()+6000}:null;
  }
  function renewRetreat(g,recovery){
   if(!recovery||now()>=recovery.until||gates()!==g||here()!==recovery.quarter||!allScannersIdle(g))return false;
   const pos=sameActor(g,recovery);
   if(!pos||Q.laneAt(pos,recovery.quarter)?.key!==recovery.lane)return false;
   return g.doors.retreat?.(recovery.door)===true;
  }
  // Bounded proposed movement for the exact preempted mounted actor; no crossing or door authority.
  function actorRetreatStep(actor,position,dt,speed){
   pruneActorGateClaim();
   const g=gates(),playerRecovery=busy&&phase==='ENTRY_DOOR_CLOSING';
   const r=playerRecovery?activeActorRecovery:!busy?pendingActorRecovery:null;
   if(!r||r.actor!==actor||!recoveryScope(g,r))return null;
   if(playerRecovery&&now()>=r.until)return null;
   const p=sameActor(g,r),lane=Q.lane(r.lane),gate=lane&&Q.gate(lane.gate),end=gate&&Q.endOf(gate,r.quarter),door=end&&lane.doors[end];
   if(!p||p.quarter!==r.quarter||!door||door.id!==r.door||!Q.openable(lane,end,r.quarter)||!Number.isFinite(position?.x)||!Number.isFinite(position?.z)||Math.hypot(p.x-position.x,p.z-position.z)>.03)return null;
   const held=actorSourceReservation;
   if(!playerRecovery&&sourceChecking)return {x:p.x,z:p.z,clip:'idle'};
   if(!playerRecovery&&held&&reservationMatches(held)){
    pruneActorSourceReservation();
    // If validation revoked the hold, retry on the next frame with fresh position.
    return {x:p.x,z:p.z,clip:'idle'};
   }
   const idle={x:p.x,z:p.z,clip:'idle'},sign=end==='lo'?-1:1,u=gate.axis==='z'?'z':'x',v=u==='z'?'x':'z';
   const outward=(p[u]-door[u])*sign,across=p[v]-door[v];
   if(Q.laneAt(p,r.quarter)?.key!==r.lane&&(Math.abs(across)>door.half-.1||outward<-.6||outward>1.15))return null;
   if(outward>=.95||!allScannersIdle(g)||typeof d.actorBlocked!=='function')return idle;
   if(!Number.isFinite(dt)||dt<=0||!Number.isFinite(speed)||speed<=0)return idle;
   if(playerRecovery){if(g.doors.secured!==true)return idle;}
   else{
    // With no player transaction, request only the original entrance, never secure or scan.
    // An unresolved physical obstruction remains pinned after the bounded attempt expires.
    const to=gate.ends[Q.other(end)]?.quarter,o=observeActorGate({lane:r.lane,from:r.quarter,to,position:p});
    if(!o||o.playerBusy||g.doors.secured!==false)return idle;
    const t=now();
    if(r.independentUntil===undefined)r.independentUntil=t+6000;
    if(t>=r.independentUntil)return idle;
    if(r.independentRenewAfter===undefined||t>=r.independentRenewAfter){
     r.independentRenewAfter=t+ACTOR_ENTRY_RENEW_MS;
     try{if(g.doors.release(r.door,1.5)!==true)return idle;}catch{return idle;}
    }
   }
   if(!actorDoorOpen(g,d.location()?.solids,door.id))return idle;
   if(!Number.isFinite(dt)||dt<=0||!Number.isFinite(speed)||speed<=0)return idle;
   const target={x:p.x,z:p.z};target[v]=door[v];target[u]=Math.abs(across)>door.half-.45&&outward<-.65?p[u]:door[u]+sign;
   const dx=target.x-p.x,dz=target.z-p.z,dist=Math.hypot(dx,dz),step=Math.min(dist,Math.min(speed,2)*Math.min(dt,.08),.12);
   if(step<.001)return idle;
   const x=p.x+dx/dist*step,z=p.z+dz/dist*step;
   try{if(d.actorBlocked(x,z)!==false)return idle;}catch{return idle;}
   const w=d.walker();
   if(Number.isFinite(w?.x)&&Number.isFinite(w?.z)&&Math.hypot(x-w.x,z-w.z)<.75&&Math.hypot(x-w.x,z-w.z)<=Math.hypot(p.x-w.x,p.z-w.z))return idle;
   return {x,z,yaw:Math.atan2(dx,dz),clip:'walk'};
  }
  // Wait for every door to report shut AND mounted pedestrians to clear the lanes. A sealed door alone is not a clearance receipt.
  // `still`: the player (or cab) is still where they must be; if not, the checkpoint is called off.
  async function seal(g,still,name,entryDoor,recovery=null){
   g.doors.secure(true);let until=now()+SEAL_MS,told=false,last=g.doors.openness?.()??null;
   while(!g.doors.closed()||g.actorLaneOccupied?.()||(recovery&&!sourceCleared(g,recovery))){
    if(gates()!==g)return 'left';
    if(!still()){g.doors.secure(false);return 'left';}
    if(recovery&&!sameActor(g,recovery)){g.doors.secure(false);if(entryDoor)g.doors.release(entryDoor);return 'stuck';}
    renewRetreat(g,recovery);
    const open=g.doors.openness?.()??null;if(open!==null&&last!==null&&open<last-.001){last=open;until=now()+SEAL_MS;}
    if(now()>until){g.doors.secure(false);if(entryDoor)g.doors.release(entryDoor);return 'stuck';}
    if(!told){told=true;d.announce?.(name+': the doors are closing.');}
    await sleep(80);}
   return 'sealed';}
  // Recheck the mounted source after every scan delay, before any scene exchange or exit authorization.
  function scanClear(g,recovery){return gates()===g&&g.doors.closed()===true&&!g.actorLaneOccupied?.()&&(!recovery||sourceCleared(g,recovery));}
  function interruptedScan(g,lane,entry){
   set('RECOVERY');armed=false;
   try{g.scan(lane.key,false);}catch{}
   if(gates()===g){g.doors.secure(false);g.doors.release(lane.doors[entry].id);}
   d.announce?.('The checkpoint is occupied. Step out and try again.');return false;
  }
  /* The exchange itself, for a walker or a cab. opts: {lane (key), to:{quarter|scene}, spawn, yaw, exitDoor (id in the new quarter), after(async, once the new
     place stands), hold:true to keep the exit door open (a cab's shutter)}. The caller has already sealed the doors and run the live scan. */
  async function exchange(o){
   const t0=now();d.freeze?.();d.overlay.show();
   const target=o.to.scene?{key:d.sceneKey(o.to.scene),spawn:o.spawn,yaw:o.yaw}:{key:d.streetKey(),spawn:o.spawn,yaw:o.yaw,quarter:o.to.quarter};
   await d.enterWalking(target.key,{silent:true,spawn:target.spawn,yaw:target.yaw,quarter:target.quarter,gateLane:o.lane});
   const l=d.location();
   if(o.to.scene?l?.id!==d.sceneId(o.to.scene):!(l?.id==='neochinatown'&&l.area==='street'&&l.quarter===o.to.quarter))throw new Error('The next area did not load.');
   lastSwapMs=now()-t0;
   // The new quarter's own copy of this gate: its doors start sealed (ncz-gates.js reads `busy`), and its scanner takes over the sweep.
   let ng=null;if(!o.to.scene){ng=gates();for(let i=0;!ng&&i<150;i++){await sleep(80);ng=gates();}ng?.doors.secure(true);ng?.scan(o.lane,true);}
   set('READY');await o.after?.(ng);await d.overlay.hide();
   if(ng){await sleep(CLEAR_MS*speed());ng.scan(o.lane,false);ng.doors.secure(false);if(o.exitDoor){if(o.hold)ng.doors.hold(o.exitDoor,true);else ng.doors.release(o.exitDoor);}}
   set('EXIT_DOOR_OPEN');return ng;}
  // On foot. Resolves true when the player is through (standing in the next quarter or place, or past an inside checkpoint's scan).
  async function go(){
   if(busy||now()<coolUntil||d.graphicsBusy?.()||d.mode()!=='walking')return false;
   const q=here(),w=d.walker();if(!q||!w)return false;const lane=Q.laneAt(w,q);if(!lane||lane.kind!=='foot')return false;
   const g=gates();if(!g)return false;
   if(!Q.atCentre(lane,w)){d.announce?.('Step into the middle of the checkpoint.');return false;}
   const G=Q.gate(lane.gate),inside=Q.internal(G),entry=inside?(entered&&entered.lane===lane.key?entered.end:'lo'):Q.endOf(G,q),exit=Q.other(entry),to=G.ends[exit];
   if(actorSeal&&!endActorSourceSeal(actorSeal))return false;
   const recovery=takePreemptedActor(g);busy=true;activeActorRecovery=recovery;actorClaim=null;lastLane=lane.key;let from=null,frozen=false,shown=false;
   try{
    set('ENTRY_DOOR_CLOSING');
    const r=await seal(g,()=>d.mode()==='walking'&&!!d.walker()&&Q.laneAt(d.walker(),q)===lane,G.name,lane.doors[entry].id,recovery);
    if(r==='left'){set('IDLE');return false;}
    if(r==='stuck'){set('RECOVERY');armed=false;d.announce?.('The doors could not seal. Step out and walk in again.');return false;}
    set('SECURED');
    // The scan: live, in the room, before anything else happens.
    if(!scanClear(g,recovery))return interruptedScan(g,lane,entry);
    set('SCAN');g.scan(lane.key,true);await sleep(SCAN_MS*speed());
    if(d.mode()!=='walking'||!d.walker()){g.scan(lane.key,false);g.doors.secure(false);set('IDLE');return false;}
    if(!scanClear(g,recovery))return interruptedScan(g,lane,entry);
    if(inside||!to||(!to.quarter&&!to.scene)){   // a checkpoint inside a quarter: scanned, then the far door opens. Nothing is exchanged.
     await sleep(SCAN_MS*.6*speed());if(!scanClear(g,recovery))return interruptedScan(g,lane,entry);g.scan(lane.key,false);g.doors.secure(false);g.doors.release(lane.doors[exit].id);armed=false;set('EXIT_DOOR_OPEN');set('COMPLETE');return true;}
    const w2=d.walker();from={spawn:[w2.x,1.7,w2.z],yaw:w2.yaw,quarter:q};
    set('EXCHANGE');frozen=true;shown=true;
    const arrive=to.scene?d.sceneArrival(to.scene):{spawn:from.spawn,yaw:from.yaw};
    await exchange({lane:lane.key,to,spawn:arrive.spawn,yaw:arrive.yaw,exitDoor:lane.doors[exit].id});shown=false;
    d.save?.();armed=false;complete();return true;
   }catch(error){
    set('RECOVERY');d.warn?.(error);
    if(from){try{await d.enterWalking(d.streetKey(),{silent:true,spawn:from.spawn,yaw:from.yaw,quarter:from.quarter});}catch(e){d.warn?.(e);}}
    try{let back=gates();for(let i=0;!back&&i<60;i++){await sleep(80);back=gates();}back?.scan(lane.key,false);back?.doors.secure(false);back?.doors.release(lane.doors[entry].id);}catch{}
    if(shown)await d.overlay.hide();armed=false;
    d.announce?.(frozen?'The checkpoint could not let you through. The door behind you is open.':'The checkpoint is not available right now.');return false;
   }finally{deferred.length=0;activeActorRecovery=null;busy=false;coolUntil=now()+1500;}
  }
  /* A cab standing in a bay with its passenger. o: {lane (key), from (quarter), to {quarter|scene}, spawn, yaw (the rider's seat, or the far place's
     arrival), after(gates) (road-taxi.js puts the cab and the rider back), still()}. Resolves true when the cab is on the other side with its door ahead open. */
  async function ride(o){
   if(busy)return false;const g=gates(),lane=Q.lane(o.lane);if(!g||!lane)return false;const G=Q.gate(lane.gate),entry=Q.endOf(G,o.from),exit=Q.other(entry);
   const rider=d.walker(),origin={quarter:o.from,spawn:[rider.x,1.7,rider.z],yaw:rider.yaw};
   if(actorSeal&&!endActorSourceSeal(actorSeal))return false;
   const recovery=takePreemptedActor(g);busy=true;activeActorRecovery=recovery;actorClaim=null;lastLane=lane.key;let shown=false;
   try{
    set('ENTRY_DOOR_CLOSING');g.doors.hold(lane.doors[entry].id,false);
    const r=await seal(g,o.still||(()=>true),G.name,null,recovery);if(r!=='sealed'){set('RECOVERY');return false;}
    set('SECURED');if(!scanClear(g,recovery))return interruptedScan(g,lane,entry);
    set('SCAN');g.scan(lane.key,true);await sleep(SCAN_MS*1.2*speed());
    if(!scanClear(g,recovery))return interruptedScan(g,lane,entry);
    set('EXCHANGE');shown=true;
    await exchange({lane:lane.key,to:o.to,spawn:o.spawn,yaw:o.yaw,exitDoor:o.to.scene?null:lane.doors[exit].id,hold:true,after:o.after});shown=false;
    d.save?.();complete();return true;
   }catch(error){
    set('RECOVERY');d.warn?.(error);
    if(shown){
     try{await d.enterWalking(d.streetKey(),{...origin,silent:true});}catch(e){d.warn?.(e);}
     try{await d.overlay.hide();}catch{}
    }
    const back=gates();back?.scan(lane.key,false);back?.doors.secure(false);back?.doors.release(lane.doors[entry].id);
    return false;
   }
   finally{deferred.length=0;activeActorRecovery=null;busy=false;coolUntil=now()+1500;}
  }
  /* Coming back from a place beyond a gate (the Corporate District, the Temple). by: 'foot' (the player appears in the gate's foot lane) or 'cab' (in the bay,
     riding; o.after puts the cab there). The city-side door opens when the scan clears. */
  async function arrive(o){
   if(busy)return false;const G=Q.gate(o.gate);if(!G)return false;const q=['lo','hi'].map(e=>G.ends[e]?.quarter).find(Boolean),side=Q.endOf(G,q);
   const lane=Q.lanesOf(G.id).find(l=>l.kind===(o.by==='cab'?'bay':'foot'));if(!lane)return false;
   if(actorSeal&&!endActorSourceSeal(actorSeal))return false;
   busy=true;actorClaim=null;actorSourceReservation=null;pendingActorRecovery=null;lastLane=lane.key;let shown=false;const back=d.walker()?{spawn:[d.walker().x,1.7,d.walker().z],yaw:d.walker().yaw,key:d.location()?.id}:null;
   try{set('EXCHANGE');shown=true;
    const yaw=Q.yawInto(G.id,q);
    await exchange({lane:lane.key,to:{quarter:q},spawn:o.spawn||[lane.mid[0],1.7,lane.mid[1]],yaw:o.yaw??yaw,exitDoor:lane.doors[side].id,hold:o.by==='cab',after:o.after});shown=false;
    d.save?.();armed=false;complete();return true;
   }catch(error){set('RECOVERY');d.warn?.(error);
    if(back?.key){try{await d.enterWalking(d.sceneKey(back.key),{silent:true,spawn:back.spawn,yaw:back.yaw});}catch(e){d.warn?.(e);}}
    if(shown)try{await d.overlay.hide();}catch{}d.announce?.('The gate is not available right now.');return false;}
   finally{deferred.length=0;activeActorRecovery=null;busy=false;coolUntil=now()+1500;}
  }
  // Every frame: standing in the middle of a foot lane starts the checkpoint by itself. After a pass (or a failure) the player must leave the lane first.
  function tick(){
   tickActorSourceSeal();pruneActorGateClaim();pruneActorSourceEvidence();pruneActorSourceReservation();
   if(busy)return false;if(d.mode()!=='walking'||!d.walker()){walkingIn=null;return false;}const q=here(),w=d.walker();
   if(!q){walkingIn=null;return false;}
   const lane=Q.laneAt(w,q);
   // Someone who APPEARS in a lane (the place has just loaded) has not walked in: wait until they have stepped out once.
   if(walkingIn!==q){walkingIn=q;if(lane)armed=false;}
   if(!lane||lane.kind!=='foot'){armed=true;entered=null;if(phase!=='IDLE')set('IDLE');return false;}
   if(!entered||entered.lane!==lane.key){const dl=Math.hypot(w.x-lane.doors.lo.x,w.z-lane.doors.lo.z),dh=Math.hypot(w.x-lane.doors.hi.x,w.z-lane.doors.hi.z);entered={lane:lane.key,end:dl<=dh?'lo':'hi'};}
   if(phase==='IDLE')set('ENTRY_DOOR_OPEN');
   if(!armed||!Q.atCentre(lane,w))return false;
   return go();
  }
  return {go,ride,arrive,tick,deferExchange,observeActorGate,claimActorGate,refreshActorGateClaim,requestActorGateEntry,actorEntryStep,advanceActorSource,actorScanPreflight,beginActorSourceSeal,beginActorSourceScan,get actorSourceSealState(){return actorSeal?.phase||'IDLE';},releaseActorGateClaim,peekActorSourceEvidence,takeActorSourceEvidence,reserveActorSourceEvidence,actorSourceReservationCurrent,beginActorSourceSettlement,settleActorSourceRecovery,actorSourceClaimTracked,actorSourceSettlementPending,actorGatePinned,actorRetreatStep,STATES,get busy(){return busy;},get state(){return phase;},get armed(){return armed;},get lane(){return lastLane;},get lastSwapMs(){return lastSwapMs;},get history(){return history.slice();}};
 }
 /* Which quarter an entry to the street lands in: the one asked for, else the one the spawn point stands in, else the one the save remembers (the Port when
    it remembers none: that is where the street has always put a player with no position). */
 function resolve(Q,options,s){const o=options||{};if(Q.valid(o.quarter))return o.quarter;if(o.spawn){const t=Q.settle(o.spawn,Q.resumeQuarter(s));if(t)return t.quarter;}return Q.resumeQuarter(s);}
 const api={create,resolve,STATES,SCAN_MS,createMountedGatePolicyBridge};
 if(typeof module==='object'&&module.exports){module.exports=api;return;}
 root.VoidGateTransitRules=api;
 if(typeof document==='undefined'||!root.VoidQuarters||!root.VoidNeoChinatown||!root.VoidDistrictArea||typeof enterWalking==='undefined')return;
 const Q=root.VoidQuarters,N=root.VoidNeoChinatown,KEY=root.VoidDistrictArea.KEY.street;

 // ---- Entering the street: one location record, re-laid for the quarter being entered (its gates' walls and doors, its spawn) ----
 function lay(q){const def=VoidExplorationData.locations[KEY];if(!def)return null;const l=N.layout('street',q);Object.assign(def,{quarter:l.quarter,quarterName:l.quarterName,spawn:l.spawn,yaw:l.yaw,solids:l.solids,interactions:l.interactions});return def;}
 const streetEnter=enterWalking;
 enterWalking=async function(id,options){
  if(id===KEY){const q=resolve(Q,options,typeof state!=='undefined'?state:null);lay(q);if(options&&'quarter' in options){options={...options};delete options.quarter;}
   // a position from before Milked moved, or on a street that is gone, is put somewhere safe in that quarter (ncz-quarters.js settle)
   if(options&&options.spawn){const t=Q.settle(options.spawn,q);if(t&&t.moved){options={...options};if(t.quarter===q)options.spawn=t.spawn;else delete options.spawn;}}}
  // Anywhere that is not this city or one of its two far districts (a station, another world, a simulation): the next arrival here is by ship, at the Port.
  else{try{const d=VoidExplorationData.locations[id];if(d&&d.id!=='neochinatown'&&!d.corporate&&!d.temple&&d.kind!=='vr')Q.remember(state,null);}catch{}}
  const r=await streetEnter(id,options);
  try{if(mode==='walking'&&walkingLocation?.id==='neochinatown'&&walkingLocation.area==='street')Q.remember(state,walkingLocation.quarter);}catch{}
  return r;};
 lay(Q.DEFAULT);

 // ---- The picture held during the exchange: the room as it was, with the scanner's beams still crossing it. No words, no bar. ----
 const css=document.createElement('style');css.textContent=`
#gate-transit{position:fixed;inset:0;z-index:60;opacity:0;transition:opacity .28s ease;pointer-events:all;overflow:hidden;background:#04070a}
#gate-transit[hidden]{display:none}#gate-transit.on{opacity:1}
#gate-transit .gt-scene{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
#gate-transit .gt-tint{position:absolute;inset:0;background:radial-gradient(120% 90% at 50% 55%,rgba(40,255,180,.05),rgba(2,8,8,.34));mix-blend-mode:screen}
#gate-transit .gt-sweep{position:absolute;left:0;right:0;height:16vh;top:-16vh;background:linear-gradient(180deg,rgba(70,255,190,0),rgba(70,255,190,.10) 42%,rgba(200,255,236,.85) 50%,rgba(70,255,190,.10) 58%,rgba(70,255,190,0));mix-blend-mode:screen;animation:gt-down 1.9s cubic-bezier(.45,0,.55,1) infinite alternate}
#gate-transit .gt-sweep.b{animation-duration:2.7s;animation-delay:-.9s;opacity:.6}
#gate-transit .gt-pass{position:absolute;top:0;bottom:0;width:12vw;left:-12vw;background:linear-gradient(90deg,rgba(70,255,190,0),rgba(70,255,190,.08) 40%,rgba(200,255,236,.7) 50%,rgba(70,255,190,.08) 60%,rgba(70,255,190,0));mix-blend-mode:screen;animation:gt-across 2.3s cubic-bezier(.45,0,.55,1) infinite alternate}
#gate-transit .gt-grid{position:absolute;inset:0;background:repeating-linear-gradient(90deg,rgba(90,255,200,.05) 0 1px,transparent 1px 34px);mix-blend-mode:screen;animation:gt-flicker 3.1s steps(6) infinite}
#gate-transit .gt-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
@keyframes gt-down{from{top:-16vh}to{top:100vh}}@keyframes gt-across{from{left:-12vw}to{left:100vw}}@keyframes gt-flicker{50%{opacity:.55}}
@media (prefers-reduced-motion:reduce){#gate-transit{transition:none}#gate-transit .gt-sweep,#gate-transit .gt-pass,#gate-transit .gt-grid{animation:none;display:none}}`;
 document.head.append(css);
 const el=document.createElement('div');el.id='gate-transit';el.hidden=true;el.setAttribute('role','status');el.setAttribute('aria-live','polite');document.body.append(el);
 const still=document.createElement('canvas');still.className='gt-scene';still.setAttribute('aria-hidden','true');
 const overlay={
  show(){const source=document.getElementById('space');still.width=source?.width||innerWidth;still.height=source?.height||innerHeight;
   try{root.VoidBabylon?.scene?.render?.();}catch{}   // draw the game's picture in the same task as a render, so the buffer still holds the frame
   try{const g=still.getContext('2d');g.clearRect(0,0,still.width,still.height);if(source)g.drawImage(source,0,0,still.width,still.height);}catch{}
   el.replaceChildren(still);el.insertAdjacentHTML('beforeend','<div class="gt-tint" aria-hidden="true"></div><div class="gt-grid" aria-hidden="true"></div><div class="gt-sweep" aria-hidden="true"></div><div class="gt-sweep b" aria-hidden="true"></div><div class="gt-pass" aria-hidden="true"></div><span class="gt-sr">Security scan</span>');
   el.hidden=false;void el.offsetWidth;el.classList.add('on');},
  hide(){el.classList.remove('on');return new Promise(r=>setTimeout(()=>{el.hidden=true;el.replaceChildren();r();},300));}};
 const sceneOf={corporate:()=>root.VoidCorporate,temple:()=>root.VoidTemple};
 const mountedPolicies=createMountedGatePolicyBridge(()=>{
  const l=walkingLocation,district=root.VoidBabylon?.district;
  return l?.id==='neochinatown'&&l.area==='street'&&district?.quarter===l.quarter&&
   district.gates?.quarter===l.quarter?district.streetPair?.made:null;
 });
 const ctl=create(Object.defineProperties({Q,
  walker:()=>walker,mode:()=>mode,location:()=>walkingLocation,graphicsBusy:()=>VoidGraphics.busy,
  actorBlocked:(x,z)=>root.VoidExplorer?.blocked?.(x,z,walkingLocation),
  gates:()=>walkingLocation?.id==='neochinatown'&&walkingLocation.area==='street'&&VoidBabylon.district?.quarter===walkingLocation.quarter?VoidBabylon.district.gates:null,
  enterWalking:(key,opts)=>enterWalking(key,opts),streetKey:()=>KEY,sceneKey:s=>s,sceneId:s=>s,
  sceneArrival:s=>{const A=sceneOf[s]?.()?.ARRIVAL;return A?{spawn:A.spawn.slice(),yaw:A.yaw}:{spawn:[0,1.7,0],yaw:0};},
  freeze:()=>{mode='preparing';clearInput();walkingKeys.clear();document.exitPointerLock?.();},
  save:()=>{try{save();}catch{}},announce:m=>announce(m),warn:e=>console.warn('[Checkpoint]',e),
  reducedMotion:()=>root.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
  overlay},Object.getOwnPropertyDescriptors(mountedPolicies)));
 root.VoidGateTransit=ctl;
 (function frame(){try{ctl.tick();}catch(e){console.warn('[Checkpoint]',e);}requestAnimationFrame(frame);})();

 // ---- Old saves: the sky cabs are gone. A fare paid for a flight that never landed comes back once; their records are dropped. ----
 let migrated=null;const upd=update;update=function(dt){upd(dt);
  try{if(typeof state!=='undefined'&&state?.story?.flags&&migrated!==state){migrated=state;const f=state.story.flags;if(f.taxiTrip!==undefined||f.skyCabTrip!==undefined||f.cabReturn!==undefined||typeof f.deviceWaypoint==='string'&&f.deviceWaypoint.startsWith('taxi-')||f[Q.FLAG]!==undefined&&!Q.valid(f[Q.FLAG])){
    const back=Q.migrateSave(state);try{save();hud();}catch{}if(back>0)announce('Sky cabs no longer fly. Your interrupted trip was refunded: '+back+' CR.');}}}catch{}};
})(typeof globalThis!=='undefined'?globalThis:this);
