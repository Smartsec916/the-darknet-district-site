/* Isolated destination gate mount foundation. Not loaded by gameplay.
   Owns local gate solids and one actor registry; no crossing permission. */
(function(root){
 'use strict';
 function createDestinationMount({Q,buildGate,makeScene,isCurrent}){
  if(!Q||typeof buildGate!=='function'||typeof makeScene!=='function'||typeof isCurrent!=='function')throw new TypeError('Missing destination mount dependencies');
  let slot=null;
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
   return true;
  }
  function open(request){
   if(slot||!route(request))return null;
   const scope=Object.freeze(Object.fromEntries(['account','session','actor','generation','leg','link','lane','from','to','sourceScene','sourceIdentity'].map(k=>[k,request[k]])));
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
    return Object.freeze({
     attach(node){
      if(!live(rec)||rec.node||!usable(node))return false;
      rec.node=node;rec.people.set(scope.actor,{node});return true;
     },
     observe(){
      if(!live(rec)||!usable(rec.node))return null;
      try{
       const p=gate.actorPosition(scope.actor);
       return p?.identity===rec.node&&p.quarter===scope.to&&Number.isFinite(p.x)&&Number.isFinite(p.z)?
        Object.freeze({x:p.x,z:p.z,quarter:p.quarter,identity:p.identity}):null;
      }catch{close(rec);return null;}
     },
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
