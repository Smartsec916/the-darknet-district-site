'use strict';
// Test-only contract prototype. No production scanner, doors or player state
// are touched. The runtime must supply genuine actor-scoped observations.
const test=require('node:test'),assert=require('node:assert/strict');
const fields=['scope','npc','generation','leg','link','from','to','instance','lane'];
const same=(a,b)=>fields.every(k=>a[k]===b[k]);
function gatePrototype(read,now){
 const lanes=new Map(),receipts=new Map();
 const laneKey=q=>JSON.stringify([q.instance,q.lane]);
 const actorKey=q=>JSON.stringify([q.scope,q.npc]);
 const active=new Map();
 const snapshot=q=>{try{return read(q)||null;}catch{return null;}};
 function cancel(q){
  const k=actorKey(q),s=active.get(k);if(!s||!same(s.q,q))return false;
  if(lanes.get(laneKey(q))===s)lanes.delete(laneKey(q));
  if(s.receipt)receipts.delete(s.receipt);active.delete(k);return true;
 }
 function begin(q){
  if(active.has(actorKey(q))||lanes.has(laneKey(q)))return false;
  const p=snapshot(q);
  if(!p||p.allowed!==true||p.playerBusy!==false||p.atSource!==true)return false;
  const s={q:{...q},phase:'ENTRY',sealedAt:null,receipt:null};
  active.set(actorKey(q),s);lanes.set(laneKey(q),s);return true;
 }
 function step(q){
  const s=active.get(actorKey(q));if(!s||!same(s.q,q)||s.receipt)return null;
  const p=snapshot(q);
  if(!p||p.allowed!==true||p.playerBusy!==false){cancel(q);return null;}
  if(s.phase==='ENTRY'&&p.atCentre===true&&p.doorsClosed===true){s.phase='SCAN';s.sealedAt=now();return null;}
  if(s.phase==='SCAN'){
   if(p.atCentre!==true||p.doorsClosed!==true){cancel(q);return null;}
   if(now()-s.sealedAt>=1500&&p.scanComplete===true)s.phase='EXIT';
   return null;
  }
  if(s.phase!=='EXIT'||p.exitOpen!==true||p.atDestination!==true)return null;
  const receipt=Object.freeze({});s.receipt=receipt;receipts.set(receipt,s);
  // Retain the lane until completion is consumed or explicitly recovered.
  return receipt;
 }
 function consume(receipt,q){
  const s=receipts.get(receipt);if(!s||!same(s.q,q))return false;
  const p=snapshot(q);
  if(!p||p.allowed!==true||p.playerBusy!==false||p.atDestination!==true){cancel(q);return false;}
  return cancel(q);
 }
 return {begin,step,cancel,consume};
}
const A={scope:'p1',npc:'n1',generation:1,leg:0,link:'ab',from:'a',to:'b',instance:'world1',lane:'foot'};
function fixture(){
 let clock=0;const observations=new Map(),key=q=>JSON.stringify([q.scope,q.npc]);
 const put=(q,p)=>observations.set(key(q),{allowed:true,playerBusy:false,...p});
 const api=gatePrototype(q=>observations.get(key(q)),()=>clock);
 const seal=q=>{put(q,{atCentre:true,doorsClosed:true});api.step(q);};
 const scan=q=>{clock+=1500;put(q,{atCentre:true,doorsClosed:true,scanComplete:true});api.step(q);};
 const exit=q=>{put(q,{exitOpen:true,atDestination:true});return api.step(q);};
 return {api,put,seal,scan,exit,advance:ms=>{clock+=ms;}};
}
test('actor gate fixture requires sealed scan and observed exit; receipt is exact and one-use',()=>{
 const f=fixture();f.put(A,{atSource:true});assert.equal(f.api.begin(A),true);
 assert.equal(f.exit(A),null,'projection is not clearance');f.seal(A);
 f.advance(1499);f.put(A,{atCentre:true,doorsClosed:true,scanComplete:true});assert.equal(f.api.step(A),null);
 f.advance(1);assert.equal(f.api.step(A),null);const receipt=f.exit(A);assert.ok(receipt);
 assert.equal(f.api.consume({},A),false);assert.equal(f.api.consume(receipt,{...A,generation:2}),false);
 assert.equal(f.api.consume(receipt,{...A,scope:'p2'}),false);assert.equal(f.api.consume(receipt,A),true);
 assert.equal(f.api.consume(receipt,A),false);
});
test('actor gate fixture serializes a shared lane, allows distinct instances and releases on cancellation',()=>{
 const f=fixture(),B={...A,scope:'p2',npc:'n2'},C={...B,instance:'world2'};
 for(const q of [A,B,C])f.put(q,{atSource:true});
 assert.equal(f.api.begin(A),true);assert.equal(f.api.begin(B),false);assert.equal(f.api.begin(C),true);
 assert.equal(f.api.cancel(A),true);assert.equal(f.api.begin(B),false,'same actor already crossing elsewhere');
 assert.equal(f.api.cancel(C),true);assert.equal(f.api.begin(B),true);
 f.seal(B);f.put(B,{atCentre:true,doorsClosed:false});assert.equal(f.api.step(B),null);
 f.put(A,{atSource:true});assert.equal(f.api.begin(A),true);
});
test('actor gate fixture fails closed on player occupancy, cancellation and lost eligibility',()=>{
 const f=fixture();f.put(A,{atSource:true,playerBusy:true});assert.equal(f.api.begin(A),false);
 f.put(A,{atSource:true});assert.equal(f.api.begin(A),true);f.seal(A);f.scan(A);const receipt=f.exit(A);assert.ok(receipt);
 assert.equal(f.api.cancel(A),true);assert.equal(f.api.consume(receipt,A),false);
 const B={...A,generation:2};f.put(B,{atSource:true});assert.equal(f.api.begin(B),true);f.seal(B);f.scan(B);
 const next=f.exit(B);assert.ok(next);f.put(B,{atDestination:true,allowed:false});assert.equal(f.api.consume(next,B),false);
 f.put(B,{atDestination:true});assert.equal(f.api.consume(next,B),false);
});
