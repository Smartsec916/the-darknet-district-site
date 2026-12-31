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

test('paid cross-quarter taxi journey requires independently attested successor seat evidence at each checkpoint',()=>{
 const s={location:'earth',credits:100,story:{flags:{}}},player={x:40,z:-97,riding:false};
 let world=T.createTraffic(2,3,'port');
 const called=T.hail(world,s,player,'avenue');assert.equal(called.ok,true);assert.ok(called.fare>0);
 const actor={},escort={},session={};
 let mounted=null;
 function claim(w){
  const scope=Object.freeze({quarter:w.quarter,account:'test-account',session,scene:{}});
  const owner=Object.freeze({actor,escort,root:{},job:w.job,cab:w.job.cab});
  const next={scope,owner,token:null};
  mounted=next;
  next.token=T.claimCompanionSeat(w,scope,owner,()=>mounted===next);
  assert.ok(next.token);
  return next;
 }
 function ride(w,until){
  for(let i=0;i<4000;i++){
   T.stepWorld(w,0.1,player);
   const cab=w.job.cab;
   if(!player.riding&&cab.phase==='waiting'){
    const door=T.doorPoints(cab)[0];player.x=door.x;player.z=door.z;
    assert.equal(T.board(w,s).ok,true);assert.equal(T.board(w,s).ok,false);
    player.riding=true;claim(w);
   }
   if(player.riding){
    const seat=T.seatPoint(cab);player.x=seat.x;player.z=seat.z;
    assert.deepEqual(T.companionSeatEvidence(w,mounted.token,mounted.scope,mounted.owner),T.companionSeat(cab));
    assert.equal(s.credits,100-called.fare);
    assert.equal(s.story.flags.roadTaxiTrip,'avenue:'+called.fare);
   }
   if(cab.phase===until)return;
  }
  assert.fail('taxi failed to reach '+until+' in '+w.quarter);
 }
 for(const [gate,quarter] of [['customs','oldtown'],['north','avenue']]){
  ride(world,'in-bay');
  assert.equal(world.job.via.gate,gate);
  assert.equal(T.exitRide(world,s).ok,false);
  const old=mounted,trip=T.carry(world.job),previous=world;
  assert.equal(trip.fare,called.fare);
  T.retireFreightTrafficWorld(previous);
  assert.equal(T.companionSeatEvidence(previous,old.token,old.scope,old.owner),null);
  world=T.createTraffic(2,3,quarter);assert.ok(T.resume(world,trip));
  assert.equal(world.job.charged,true);
  assert.notEqual(world.job.cab,old.owner.cab);
  assert.equal(T.companionSeatEvidence(world,old.token,old.scope,old.owner),null);
  const next=claim(world);
  assert.equal(T.releaseCompanionSeat(world,old.token,old.scope,old.owner),false);
  assert.equal(T.releaseCompanionSeat(previous,old.token,old.scope,old.owner),true);
  assert.deepEqual(T.companionSeatEvidence(world,next.token,next.scope,next.owner),T.companionSeat(world.job.cab));
 }
 ride(world,'arrived');
 assert.equal(T.exitRide(world,s).ok,true);
 assert.equal(s.credits,100-called.fare);
 assert.equal(s.story.flags.roadTaxiTrip,undefined);
 assert.equal(T.companionSeatEvidence(world,mounted.token,mounted.scope,mounted.owner),null);
 assert.equal(T.releaseCompanionSeat(world,mounted.token,mounted.scope,mounted.owner),true);
});
