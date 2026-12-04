/* Isolated destination gate mount foundation. Not loaded by gameplay.
   Owns local gate solids, one actor registry and scoped source-proof admission. */
(function(root){
 'use strict';
 function createDestinationMount({Q,buildGate,makeScene,isCurrent,blocked,consumeSourceEvidence}){
  if(!Q||typeof buildGate!=='function'||typeof makeScene!=='function'||typeof isCurrent!=='function')throw new TypeError('Missing destination mount dependencies');
  let slot=null;const usedSourceProofs=new WeakSet();
  const object=v=>!!v&&typeof v==='object';
  function route(s){
   try{
    if(!s||!['account','actor','link','lane'].every(k=>typeof s[k]==='string'&&s[k].trim())||
     !object(s.session)||!object(s.sourceScene)||!object(s.sourceIdentity)||
     !Number.isSafeInteger(s.generation)||s.generation<1||!Number.isSafeInteger(s.leg)||s.leg<0||
     !Q.valid(s.from)||!Q.valid(s.to)||s.from===s.to)return false;
    const l=Q.lane(s.lane),g=l&&Q.gate(l.gate);
    return !!(l?.kind==='foot'&&g&&!g.shut&&Q.endOf(g,s.from)&&Q.beyond(g,s.from)?.quarter===s.to);
   }catch{return false;}
  }
  function allowed(s){try{return isCurrent(s)===true;}catch{return false;}}
  function close(rec){
   if(rec.closed)return rec.cleanupOK;
   rec.closed=true;rec.people.clear();rec.cleanupOK=true;
   // Keep the reservation until both cleanup attempts finish.
   try{rec.gate?.dispose();}catch{rec.cleanupOK=false;}
   try{rec.resources?.dispose();}catch{rec.cleanupOK=false;}
   if(slot===rec)slot=null;
   return rec.cleanupOK;
  }
  function live(rec){
   if(rec.closed||slot!==rec)return false;
   if(!allowed(rec.scope)){close(rec);return false;}
   return !rec.closed&&slot===rec;
  }
  function open(request){
   if(slot||!route(request))return null;
   const scope=Object.freeze(Object.fromEntries(['account','session','actor','generation','leg','link','lane','from','to','sourceScene','sourceIdentity','sourceController','sourceLease'].map(k=>[k,request[k]])));
   const rec={scope,people:new Map(),closed:false,cleanupOK:true,gate:null,resources:null,node:null};
   slot=rec;
   try{
    if(!allowed(scope))throw new Error('Stale destination scope');
    const resources=makeScene(scope);
    // A trusted factory must clean up its own invalid return; never dispose a source scene.
    if(!resources||!object(resources.scene)||resources.scene===scope.sourceScene||
     resources.parent?.getScene?.()!==resources.scene||typeof resources.dispose!=='function')throw new Error('Non-isolated destination scene');
    rec.resources=resources;
    if(!allowed(scope))throw new Error('Stale destination scope');
    const solids=Q.solids(scope.to).map(s=>({...s,position:[...s.position],size:[...s.size]}));
    if(!solids.length||new Set(solids.map(s=>s.id)).size!==solids.length)throw new Error('Invalid destination solids');
    const gate=buildGate({B:resources.B,scene:resources.scene,parent:resources.parent,quality:resources.quality,quarter:scope.to,
     actorPeople:()=>rec.people,doorContext:{solids:()=>solids,traffic:()=>({walker:null,riding:false}),initialSecured:()=>true}});
    rec.gate=gate;
    if(!gate||typeof gate.dispose!=='function'||typeof gate.tick!=='function'||typeof gate.actorPosition!=='function'||gate.quarter!==scope.to||!allowed(scope))throw new Error('Invalid destination gate mount');
    const usable=node=>{try{return object(node)&&node!==scope.sourceIdentity&&node.getScene?.()===resources.scene&&node.isDisposed?.()!==true&&node.isEnabled?.()===true;}catch{return false;}};
    // A trusted driver must own source proof. Admission releases only the
    // isolated exit; it never commits a crossing or changes the player scene.
    const lane=Q.lane(scope.lane),layout=Q.gate(lane.gate),end=Q.endOf(layout,scope.to);
    const exit=lane.doors?.[end],axis=layout.axis,sign=end==='lo'?-1:1;
    const goal=exit&&{x:exit.x+(axis==='x'?sign*1.1:0),z:exit.z+(axis==='z'?sign*1.1:0)};
    const eps=.0001,near=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)<=eps;
    let movement=null,invalidMotion=false,stepping=false,authorized=false,authorizationAttempted=false,authorizing=false;
    function observe(){
     if(!live(rec)||!usable(rec.node))return null;
     try{
      const p=gate.actorPosition(scope.actor);
      // Observing the mounted actor may synchronously invalidate this scene.
      // Never return physical evidence from a mount that closed during the read.
      if(!live(rec)||!usable(rec.node))return null;
      return p?.identity===rec.node&&p.quarter===scope.to&&Number.isFinite(p.x)&&Number.isFinite(p.z)?
       Object.freeze({x:p.x,z:p.z,quarter:p.quarter,identity:p.identity}):null;
     }catch{close(rec);return null;}
    }
    function checkedPosition(){
     const p=observe();
     if(!p||!movement||!near(p,movement.last)){invalidMotion=true;return null;}
     return p;
    }
    function exitOpen(){
     if(!exit||gate.doors?.secured!==false||!Array.isArray(gate.doors.list))return false;
     const sensors=gate.doors.list.filter(s=>s?.id===exit.id),matches=solids.filter(s=>s.id===exit.id);
     return sensors.length===1&&matches.length===1&&sensors[0].can===true&&Number.isFinite(sensors[0].open)&&sensors[0].open>=.8&&matches[0].open===true;
    }
    function authorizeExit(proof){
     if(authorizationAttempted||authorizing)return false;
     authorizing=true;
     try{
      if(!live(rec)||invalidMotion||!movement||!goal||typeof consumeSourceEvidence!=='function'||!object(proof)||usedSourceProofs.has(proof))return false;
      if(!object(scope.sourceController)||!object(scope.sourceLease)||
       !['actor','lane','from','to','sourceIdentity','sourceController','sourceLease'].every(k=>proof[k]===scope[k])||
       !['account','session','generation','leg','link'].every(k=>proof.sourceScope?.[k]===scope[k])||
       !Number.isFinite(proof.completedAt)||!Number.isFinite(proof.scanStartedAt)||proof.completedAt-proof.scanStartedAt<1500)return false;
      if(!checkedPosition()||gate.doors?.secured!==true||gate.doors.closed?.()!==true||gate.actorOwnsLane?.(scope.actor,rec.node,scope.lane)!==true)return false;
      // Mark before the callback: even reentrant or failed transfers cannot replay.
      authorizationAttempted=true;usedSourceProofs.add(proof);
      if(consumeSourceEvidence(scope,proof)!==proof||!checkedPosition()||gate.doors.secured!==true||gate.doors.closed()!==true||gate.actorOwnsLane(scope.actor,rec.node,scope.lane)!==true){close(rec);return false;}
      gate.doors.secure(false);
      if(!live(rec)||gate.doors.secured!==false||gate.doors.release(exit.id,6)!==true||!checkedPosition()){close(rec);return false;}
      authorized=true;return true;
     }catch{close(rec);return false;}finally{authorizing=false;}
    }
    function observeArrival(){
     if(!authorized||invalidMotion||!movement?.arrived)return null;
     const p=checkedPosition();return p&&near(p,goal)?p:null;
    }
    // A local arrival receipt is an opaque, single-use handle. It does not
    // change actor ownership or advance the itinerary; a trusted driver must
    // commit that separately. Revalidate the exact mounted actor on consume.
    let receipt=null,receiptIssued=false,receipting=false;
    function issueArrivalReceipt(){
     if(receiptIssued||receipting||stepping)return null;
     receipting=true;
     try{
      if(!observeArrival())return null;
      receiptIssued=true;receipt=Object.freeze({});return receipt;
     }finally{receipting=false;}
    }
    function consumeArrivalReceipt(token){
     if(receipting||stepping||!receipt||token!==receipt)return null;
     receipt=null;receipting=true;
     try{return observeArrival();}finally{receipting=false;}
    }
    function stepExit(dt,speed){
     if(!authorized||stepping||invalidMotion||!goal||!['x','z'].includes(axis)||!['lo','hi'].includes(end)||typeof blocked!=='function'||!Number.isFinite(dt)||dt<=0||!Number.isFinite(speed)||speed<=0)return null;
     stepping=true;
     try{
      const p=checkedPosition();if(!p||movement.arrived)return null;
      if(!exitOpen())return null;
      const dx=goal.x-p.x,dz=goal.z-p.z,dist=Math.hypot(dx,dz),step=Math.min(dist,Math.min(speed,2)*Math.min(dt,.08),.12);
      if(!(step>0))return null;
      const next={x:p.x+dx/dist*step,z:p.z+dz/dist*step};
      // Check the local collision map, then recheck identity, scope and door
      // before committing a bounded step. No caller-supplied target position.
      if(blocked(next.x,next.z,{quarter:scope.to,solids})!==false)return null;
      const before=checkedPosition();if(!before||!exitOpen())return null;
      rec.node.position.x=next.x;rec.node.position.z=next.z;
      const after=observe();if(!after||!near(after,next)){invalidMotion=true;return null;}
      movement.last=after;movement.arrived=near(after,goal);
      return after;
     }catch{invalidMotion=true;close(rec);return null;}finally{stepping=false;}
    }
    return Object.freeze({
     attach(node){
      if(!live(rec)||rec.node||!usable(node))return false;
      rec.node=node;rec.people.set(scope.actor,{node});
      const p=node.position;
      if(p&&goal&&Array.isArray(lane.mid)&&lane.mid.length===2&&near(p,{x:lane.mid[0],z:lane.mid[1]}))movement={last:{x:p.x,z:p.z},arrived:false};
      return true;
     },
     observe,authorizeExit,stepExit,observeArrival,issueArrivalReceipt,consumeArrivalReceipt,
     tick(dt,time){
      if(!live(rec)||!Number.isFinite(dt)||dt<0||!Number.isFinite(time))return false;
      try{gate.tick(dt,time);return true;}catch{close(rec);return false;}
     },
     close:()=>close(rec)
    });
   }catch{close(rec);return null;}
  }
  return Object.freeze({open});
 }
 const api={createDestinationMount};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.VoidNpcDestination=api;
})(typeof globalThis!=='undefined'?globalThis:this);
