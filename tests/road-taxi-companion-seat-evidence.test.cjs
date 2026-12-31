const test=require('node:test'),assert=require('node:assert/strict');
const T=require('../void-runner/road-taxi-rules.js');
function fixture(){
 const w=T.createTraffic(2,1,'oldtown'),cab=w.taxis[0];
 cab.phase='to-dest';const job=w.job={cab,phase:'to-dest',charged:true,released:false};
 const scope=Object.freeze({quarter:w.quarter,account:'test-account',session:{},scene:{}});
 const owner=Object.freeze({actor:{},escort:{},root:{},job,cab});
 return {w,cab,job,scope,owner};
}
test('companion seat evidence is exclusive and bound to exact world scope and actor',()=>{
 const {w,cab,scope,owner}=fixture(),other=Object.freeze({...owner,actor:{},escort:{},root:{}});
 const t=T.claimCompanionSeat(w,scope,owner,()=>true);assert.ok(t);assert.ok(Object.isFrozen(t));
 assert.equal(T.claimCompanionSeat(w,scope,other,()=>true),null);
 assert.equal(T.companionSeatEvidence(w,{...t},scope,owner),null);
 assert.equal(T.companionSeatEvidence(w,t,Object.freeze({...scope}),owner),null);
 assert.equal(T.companionSeatEvidence(w,t,scope,other),null);
 assert.equal(T.companionSeatEvidence(T.createTraffic(1,2,'oldtown'),t,scope,owner),null);
 assert.deepEqual(T.companionSeatEvidence(w,t,scope,owner),T.companionSeat(cab));
 cab.x+=3;assert.deepEqual(T.companionSeatEvidence(w,t,scope,owner),T.companionSeat(cab));
 assert.equal(T.releaseCompanionSeat(w,t,scope,other),false);
 assert.equal(T.releaseCompanionSeat(w,t,scope,owner),true);
 assert.equal(T.companionSeatEvidence(w,t,scope,owner),null);
 assert.ok(T.claimCompanionSeat(w,scope,other,()=>true));
});
test('seat evidence rejects replacement jobs, invalid phases and lost mounted attestation',()=>{
 const {w,job,scope,owner}=fixture();let current=true;
 job.charged=false;assert.equal(T.claimCompanionSeat(w,scope,owner,()=>true),null);job.charged=true;
 assert.equal(T.claimCompanionSeat(w,scope,owner,()=>false),null);
 const t=T.claimCompanionSeat(w,scope,owner,()=>current);assert.ok(t);
 w.job={...job};assert.equal(T.companionSeatEvidence(w,t,scope,owner),null);
 w.job=job;assert.equal(T.companionSeatEvidence(w,t,scope,owner),null);
 assert.equal(T.claimCompanionSeat(w,scope,owner,()=>true),null);
 assert.equal(T.releaseCompanionSeat(w,t,scope,owner),true);
 const u=T.claimCompanionSeat(w,scope,owner,()=>current);assert.ok(u);current=false;
 assert.equal(T.companionSeatEvidence(w,u,scope,owner),null);current=true;
 assert.equal(T.companionSeatEvidence(w,u,scope,owner),null);
 assert.equal(T.releaseCompanionSeat(w,u,scope,owner),true);
 const v=T.claimCompanionSeat(w,scope,owner,()=>true);assert.ok(v);
 T.retireFreightTrafficWorld(w);assert.equal(T.companionSeatEvidence(w,v,scope,owner),null);
 assert.equal(T.releaseCompanionSeat(w,v,scope,owner),true);
});
test('seat evidence fails closed on interrupted attestation and changed physical coordinates',()=>{
 const {w,cab,job,scope,owner}=fixture();
 assert.equal(T.claimCompanionSeat(w,scope,owner,()=>{cab.x++;return true;}),null);
 assert.equal(T.claimCompanionSeat(w,scope,owner,()=>{w.job={...job};return true;}),null);
 w.job=job;let t,interrupt=false;
 t=T.claimCompanionSeat(w,scope,owner,()=>{if(interrupt)assert.equal(T.releaseCompanionSeat(w,t,scope,owner),false);return true;});
 assert.ok(t);interrupt=true;assert.equal(T.companionSeatEvidence(w,t,scope,owner),null);
 interrupt=false;assert.equal(T.companionSeatEvidence(w,t,scope,owner),null);
 assert.equal(T.releaseCompanionSeat(w,t,scope,owner),true);
 assert.equal(T.claimCompanionSeat(w,scope,owner,()=>{throw Error('disposed');}),null);
});
test('ordinary taxi release revokes evidence without changing the fare or exact cleanup',()=>{
 const {w,cab,job,scope,owner}=fixture();
 job.fare=24;const t=T.claimCompanionSeat(w,scope,owner,()=>true);assert.ok(t);
 T.release(w,cab);assert.equal(job.released,true);assert.equal(job.fare,24);
 job.released=false;cab.phase=job.phase;
 assert.equal(T.companionSeatEvidence(w,t,scope,owner),null);
 assert.equal(T.releaseCompanionSeat(w,t,scope,owner),true);
});
