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

test('guarded restored passenger requires fresh exact occupancy proof before marking arrival',()=>{
 const st={...make(),ride:'in-cab',rideArrived:false},paid=job({phase:'arrived',charged:true});let calls=0;
 for(const verifyCab of [undefined,()=>1,()=>false,()=>{throw Error('lost seat');}]){
  assert.deepEqual(E.rideAlong(st,input(paid,{riding:true,verifyCab})),{busy:true,ev:null,seatVerified:false});
  assert.equal(st.ride,'in-cab');assert.equal(st.rideArrived,false);assert.equal(st.speed,0);
 }
 assert.deepEqual(E.rideAlong(st,input(paid,{riding:true,verifyCab:(j,s)=>{assert.equal(j,paid);assert.equal(s,st);calls++;return true;}})),{busy:true,ev:null,seatVerified:true});
 assert.equal(st.rideArrived,true);assert.equal(calls,1);
});
test('guarded resumed occupancy rejects unpaid, replaced or revoked jobs',()=>{
 const st={...make(),ride:'in-cab',rideArrived:false};let calls=0;
 const unpaid=job({phase:'arrived'});assert.equal(E.rideAlong(st,input(unpaid,{verifyCab:()=>{calls++;return true;}})).seatVerified,false);assert.equal(calls,0);
 const paid=job({phase:'arrived',charged:true}),i=input(paid,{verifyCab:()=>{paid.released=true;return true;}});
 assert.equal(E.rideAlong(st,i).seatVerified,false);assert.equal(st.rideArrived,false);
 const other=job({phase:'arrived',charged:true}),j=input(other,{verifyCab:()=>{j.job=job({phase:'arrived',charged:true});return true;}});
 assert.equal(E.rideAlong(st,j).seatVerified,false);assert.equal(st.rideArrived,false);
});
test('guarded passenger retains seated ownership across a gap or failed release',()=>{
 const st={...make(),ride:'in-cab',rideArrived:true};let calls=0;
 assert.deepEqual(E.rideAlong(st,input(null,{crossing:true,releaseCab:()=>{calls++;return true;}})),{busy:true,ev:null,seatVerified:false});assert.equal(calls,0);
 for(const releaseCab of [undefined,()=>false,()=>1,()=>{throw Error('unsafe exit');}]){
  assert.deepEqual(E.rideAlong(st,input(null,{releaseCab})),{busy:true,ev:null,seatVerified:false});assert.equal(st.ride,'in-cab');
 }
 assert.deepEqual(E.rideAlong(st,input(null,{releaseCab:(j,s)=>{assert.equal(j,null);assert.equal(s,st);return true;}})),{busy:false,ev:'ride-out'});assert.equal(st.ride,null);
});
test('unguarded restored passenger and exit remain backward compatible',()=>{
 const st={...make(),ride:'in-cab',rideArrived:false},paid=job({phase:'arrived',charged:true});
 assert.deepEqual(E.rideAlong(st,input(paid,{requireCabAdmission:false})),{busy:true,ev:null});assert.equal(st.rideArrived,true);
 assert.deepEqual(E.rideAlong(st,input(null,{requireCabAdmission:false})),{busy:false,ev:'ride-out'});assert.equal(st.ride,null);
});

test('guarded admission rechecks the exact paid job and passenger state after reservation',()=>{
 for(const mutate of [
  (j,i)=>{j.released=true;},(j,i)=>{i.job={...j};},(j,i)=>{j.charged=false;},
  (j,i)=>{i.crossing=true;},(j,i)=>{i.riding=false;},(j,i)=>{j.phase='rejoin';},
  (j,i)=>{j.far=true;},(j,i)=>{i.can=false;}
 ]){
  const st={...make(),ride:'to-cab'},paid=job({phase:'to-dest',charged:true});let calls=0;
  const i=input(paid,{riding:true,admitCab:()=>{calls++;mutate(paid,i);return true;}});
  assert.deepEqual(E.rideAlong(st,i),{busy:true,ev:null});
  assert.equal(st.ride,'to-cab');assert.equal(st.clip,'idle');assert.equal(st.speed,0);assert.equal(calls,1);
 }
});
test('guarded admission does not overwrite passenger state changed during callback',()=>{
 const st={...make(),ride:'to-cab'},paid=job({phase:'to-dest',charged:true});
 const i=input(paid,{riding:true,admitCab:()=>{st.ride=null;st.clip='walk';return true;}});
 assert.deepEqual(E.rideAlong(st,i),{busy:true,ev:null});assert.equal(st.ride,null);assert.equal(st.clip,'walk');
});
test('guarded admission never requests a reservation during checkpoint crossing',()=>{
 const st={...make(),ride:'to-cab'},paid=job({phase:'to-dest',charged:true});let calls=0;
 assert.deepEqual(E.rideAlong(st,input(paid,{riding:true,crossing:true,admitCab:()=>{calls++;return true;}})),{busy:true,ev:null});
 assert.equal(st.ride,'to-cab');assert.equal(calls,0);
});

test('guarded pre-exit holds the arrived paid job until exact physical release succeeds',()=>{
 const st={...make(),ride:'in-cab',rideArrived:true,route:[1],routeFor:'cab'},paid=job({phase:'arrived',charged:true});let releases=0,admits=0;
 const i=input(paid,{riding:true,exitCabJob:paid,verifyCab:()=>false,admitCab:()=>{admits++;return true;},releaseCab:()=>{releases++;return false;}});
 assert.deepEqual(E.rideAlong(st,i),{busy:true,ev:null,seatVerified:false});assert.equal(st.ride,'in-cab');assert.equal(releases,1);
 i.releaseCab=(j,s)=>{assert.equal(j,paid);assert.equal(s,st);releases++;return true;};
 assert.deepEqual(E.rideAlong(st,i),{busy:true,ev:'ride-out',seatVerified:false});assert.equal(st.ride,null);assert.equal(st.clip,'idle');assert.equal(st.route,null);assert.equal(st.rideOut,true);
 assert.equal(paid.released,false);assert.equal(paid.charged,true);
 assert.deepEqual(E.rideAlong(st,i),{busy:true,ev:null,seatVerified:false});assert.equal(releases,2);assert.equal(admits,0);
 assert.deepEqual(E.rideAlong(st,input(null)),{busy:false,ev:null});
});
test('guarded pre-exit cannot use an unpaid, moving, replaced, or crossing job',()=>{
 for(const extra of [{phase:'to-dest'},{charged:false},{crossing:true},{riding:false},{replace:true}]){
  const st={...make(),ride:'in-cab'},paid=job({phase:'arrived',charged:true,...extra});let calls=0;
  const i=input(paid,{riding:extra.riding!==false,crossing:extra.crossing===true,exitCabJob:extra.replace?{...paid}:paid,verifyCab:()=>true,releaseCab:()=>{calls++;return true;}});
  E.rideAlong(st,i);assert.equal(calls,0);assert.equal(st.ride,'in-cab');
 }
});
test('guarded pre-exit rechecks authority, refuses ambiguous release and blocks reentrant release',()=>{
 for(const mutate of [(j,i)=>{j.released=true;},(j,i)=>{i.job={...j};},(j,i)=>{i.crossing=true;},(j,i)=>{j.charged=false;},(j,i)=>{i.exitCabJob=null;},()=>{}]){
  const st={...make(),ride:'in-cab'},paid=job({phase:'arrived',charged:true});
  const i=input(paid,{riding:true,exitCabJob:paid,releaseCab:()=>{mutate(paid,i);return i.exitCabJob===paid&&i.job===paid&&paid.charged&&!paid.released&&!i.crossing?1:true;}});
  assert.deepEqual(E.rideAlong(st,i),{busy:true,ev:null,seatVerified:false});assert.equal(st.ride,'in-cab');
 }
 const st={...make(),ride:'in-cab'},paid=job({phase:'arrived',charged:true});let calls=0;
 const i=input(paid,{riding:true,exitCabJob:paid,releaseCab:()=>{calls++;assert.deepEqual(E.rideAlong(st,i),{busy:true,ev:null,seatVerified:false});return true;}});
 assert.equal(E.rideAlong(st,i).ev,'ride-out');assert.equal(calls,1);
});

test('guarded pre-exit excludes reentry through different or legacy job inputs',()=>{
 const paid=job({phase:'arrived',charged:true}),st={...make(),ride:'in-cab',rideArrived:true};let nested=0,results=[];
 const i=input(paid,{riding:true,exitCabJob:paid,releaseCab:()=>{
  results.push(E.rideAlong(st,input(null,{releaseCab:()=>{nested++;return true;}})));
  results.push(E.rideAlong(st,input(null,{requireCabAdmission:false})));
  results.push(E.rideAlong(st,input({...paid},{riding:true,verifyCab:()=>{nested++;return true;}})));
  return true;
 }});
 assert.deepEqual(E.rideAlong(st,i),{busy:true,ev:'ride-out',seatVerified:false});
 assert.equal(nested,0);assert.equal(st.ride,null);assert.equal(paid.charged,true);
 assert.deepEqual(results,Array(3).fill({busy:true,ev:null,seatVerified:false}));
});
test('guarded post-trip physical release excludes reentry and permits a later retry',()=>{
 const st={...make(),ride:'in-cab',rideArrived:true},paid=job({phase:'arrived',charged:true});let nested=0,seen;
 const i=input(null,{releaseCab:()=>{
  seen=E.rideAlong(st,input(paid,{riding:true,exitCabJob:paid,releaseCab:()=>{nested++;return true;}}));
  return false;
 }});
 assert.deepEqual(E.rideAlong(st,i),{busy:true,ev:null,seatVerified:false});
 assert.deepEqual(seen,{busy:true,ev:null,seatVerified:false});assert.equal(nested,0);assert.equal(st.ride,'in-cab');
 i.releaseCab=()=>{throw Error('physical release interrupted');};
 assert.deepEqual(E.rideAlong(st,i),{busy:true,ev:null,seatVerified:false});assert.equal(st.ride,'in-cab');
 i.releaseCab=()=>true;
 assert.deepEqual(E.rideAlong(st,i),{busy:false,ev:'ride-out'});assert.equal(st.ride,null);
});
