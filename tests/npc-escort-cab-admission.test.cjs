const test=require('node:test'),assert=require('node:assert/strict');
const E=require('../void-runner/npc-escort.js');
const make=()=>({x:1,z:0,yaw:0,ride:null,clip:'idle'});
const job=(extra={})=>({id:'cab-1:avenue',phase:'waiting',charged:false,far:false,released:false,cab:{x:0,z:0},doors:[{x:1,z:0},{x:-1,z:0}],...extra});
const input=(j,extra={})=>({job:j,me:{x:0,z:0},dt:.1,can:true,riding:false,requireCabAdmission:true,...extra});
test('opt-in admission holds the approaching NPC at the door until the ride is paid',()=>{
 const st=make();let calls=0;const admitCab=()=>{calls++;return true;};
 assert.deepEqual(E.rideAlong(st,input(job(),{admitCab})),{busy:true,ev:'to-cab'});
 assert.equal(st.ride,'to-cab');assert.equal(st.clip,'idle');assert.equal(st.speed,0);assert.equal(calls,0);
 assert.deepEqual(E.rideAlong(st,input(job({phase:'to-dest'}),{riding:true,admitCab})),{busy:true,ev:null});
 assert.equal(st.ride,'to-cab');assert.equal(calls,0);
 const paid=job({phase:'to-dest',charged:true});
 assert.deepEqual(E.rideAlong(st,input(paid,{riding:true,admitCab:(j,s)=>{assert.equal(j,paid);assert.equal(s,st);calls++;return true;}})),{busy:true,ev:'in-cab'});
 assert.equal(st.ride,'in-cab');assert.equal(calls,1);
});
test('opt-in admission refuses missing, ambiguous, throwing and denied reservations',()=>{
 for(const admitCab of [undefined,()=>1,()=>false,()=>{throw Error('lost reservation');}]){
  const st=make();const paid=job({phase:'to-dest',charged:true});
  assert.deepEqual(E.rideAlong(st,input(paid,{riding:true,admitCab})),{busy:true,ev:null});
  assert.equal(st.ride,'to-cab');assert.equal(st.clip,'idle');assert.equal(st.speed,0);
  assert.deepEqual(E.rideAlong(st,input(null)),{busy:false,ev:null});assert.equal(st.ride,null);
 }
});
test('opt-in admission publishes only the actor granted a shared reservation',()=>{
 const a=make(),b=make(),paid=job({phase:'to-dest',charged:true});let reserved=null;
 const admitCab=(_j,st)=>{if(reserved&&reserved!==st)return false;reserved=st;return true;};
 assert.equal(E.rideAlong(a,input(paid,{riding:true,admitCab})).ev,'in-cab');
 assert.equal(E.rideAlong(b,input(paid,{riding:true,admitCab})).ev,null);
 assert.equal(a.ride,'in-cab');assert.equal(b.ride,'to-cab');
 assert.equal(E.rideAlong(b,input(paid,{riding:true,admitCab})).ev,null);
 assert.equal(b.ride,'to-cab');assert.equal(paid.charged,true);
});
test('legacy unguarded approach keeps its original boarding behavior',()=>{
 const st=make();assert.deepEqual(E.rideAlong(st,input(job(),{requireCabAdmission:false})),{busy:true,ev:'in-cab'});
 assert.equal(st.ride,'in-cab');assert.equal(st.clip,'sit');
});
