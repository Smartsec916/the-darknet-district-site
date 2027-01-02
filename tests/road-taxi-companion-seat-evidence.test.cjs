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

test('rendered taxi turning cannot be mistaken for confirmed physical companion occupancy',()=>{
 const fs=require('node:fs'),path=require('node:path');
 const source=fs.readFileSync(path.join(__dirname,'../void-runner/road-taxi.js'),'utf8');
 const start=source.indexOf(' function paint(dt,time)'),end=source.indexOf(' function status()',start);
 assert.ok(start>=0&&end>start);
 const {w,cab,scope,owner}=fixture();
 cab.x=10;cab.z=20;cab.yaw=Math.PI/2;cab.speed=3;
 cab.mesh={root:{position:{set(x,y,z){Object.assign(this,{x,y,z});}},rotation:{y:0},
  isDisposed:()=>false,setEnabled(){}},doorOpen:0,door:{position:{}},wheels:[]};
 // Use the actual renderer paint routine with controlled roots, not a Babylon scene.
 const visual={[cab.id]:0};
 const paint=new Function('world','visual','yawDelta',source.slice(start,end)+';return paint;')(
  w,visual,(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a)));
 // The other ambient cabs have no meshes and are skipped by paint.
 const rendered=()=>T.companionSeat({x:cab.mesh.root.position.x,z:cab.mesh.root.position.z,yaw:cab.mesh.root.rotation.y});
 const attest=(_scope,_owner,p)=>{
  const q=rendered();
  return Math.hypot(p.x-q.x,p.z-q.z)<1e-9;
 };
 paint(.016,0);
 assert.ok(Math.abs(cab.mesh.root.rotation.y-Math.PI*.04)<1e-9);
 assert.equal(T.claimCompanionSeat(w,scope,owner,attest),null);
 paint(.2,0);
 const token=T.claimCompanionSeat(w,scope,owner,attest);
 assert.ok(token);
 cab.yaw=0;paint(.016,0);
 assert.equal(T.companionSeatEvidence(w,token,scope,owner),null);
 paint(.2,0);
 assert.equal(T.companionSeatEvidence(w,token,scope,owner),null);
 assert.equal(T.claimCompanionSeat(w,scope,owner,attest),null);
 assert.equal(T.releaseCompanionSeat(w,token,scope,owner),true);
 assert.ok(T.claimCompanionSeat(w,scope,owner,attest));
});


function renderedReservationFixture(){
 const {w,cab,job,scope,owner:base}=fixture();
 const physical=()=>({getScene:()=>scope.scene,isDisposed:()=>false,isEnabled:()=>true,
  position:{x:5,y:0,z:8},rotation:{x:0,y:0,z:0},scaling:{x:1,y:1,z:1}});
 const cabRoot=physical(),root=physical();
 cab.mesh={root:cabRoot};cab.x=5;cab.z=8;cab.yaw=Math.PI/2;
 return {w,cab,job,scope,cabRoot,root,owner:Object.freeze({...base,root,cabRoot})};
}
test('rendered reservation is exclusive before placement and proves the painted seat only after confirmation',()=>{
 const {w,cab,cabRoot,root,scope,owner}=renderedReservationFixture();
 const other=Object.freeze({...owner,actor:{}});
 const token=T.reserveCompanionSeat(w,scope,owner);assert.ok(token);
 assert.equal(T.reserveCompanionSeat(w,scope,other),null);
 assert.equal(T.claimCompanionSeat(w,scope,other,()=>true),null);
 assert.equal(T.companionSeatEvidence(w,token,scope,owner),null);
 assert.equal(T.reservedCompanionSeat(w,token,scope,other),null);
 const seat=T.reservedCompanionSeat(w,token,scope,owner);
 assert.deepEqual(seat,T.companionSeat({x:5,z:8,yaw:0}));
 assert.notDeepEqual(seat,T.companionSeat(cab));
 const attest=(_s,o,p)=>['x','y','z'].every(k=>o.root.position[k]===p[k]);
 Object.assign(root.position,seat);
 assert.deepEqual(T.confirmCompanionSeat(w,token,scope,owner,attest),seat);
 assert.equal(T.reservedCompanionSeat(w,token,scope,owner),null);
 assert.equal(T.confirmCompanionSeat(w,token,scope,owner,attest),null);
 assert.deepEqual(T.companionSeatEvidence(w,token,scope,owner),seat);
 cabRoot.rotation.y=Math.PI/4;
 const moved=T.companionSeat({x:5,z:8,yaw:Math.PI/4});
 Object.assign(root.position,moved);
 assert.deepEqual(T.companionSeatEvidence(w,token,scope,owner),moved);
 cab.mesh={root:{...cabRoot}};
 assert.equal(T.companionSeatEvidence(w,token,scope,owner),null);
 cab.mesh={root:cabRoot};
 assert.equal(T.companionSeatEvidence(w,token,scope,owner),null);
 assert.equal(T.releaseCompanionSeat(w,token,scope,other),false);
 assert.equal(T.releaseCompanionSeat(w,token,scope,owner),true);
});
test('failed rendered confirmation retains exact reservation until explicit release',()=>{
 const {w,job,scope,owner}=renderedReservationFixture();job.fare=16;
 const token=T.reserveCompanionSeat(w,scope,owner);assert.ok(token);
 assert.equal(T.confirmCompanionSeat(w,token,scope,owner,()=>false),null);
 assert.equal(T.companionSeatEvidence(w,token,scope,owner),null);
 assert.equal(T.confirmCompanionSeat(w,token,scope,owner,()=>true),null);
 assert.equal(T.reserveCompanionSeat(w,scope,owner),null);
 assert.equal(T.releaseCompanionSeat(w,token,scope,owner),true);
 assert.equal(job.fare,16);assert.equal(job.charged,true);assert.equal(job.released,false);
 assert.ok(T.reserveCompanionSeat(w,scope,owner));
});
test('rendered reservation rejects scene mismatch, model replacement and interrupted confirmation',()=>{
 const {w,cab,cabRoot,scope,owner}=renderedReservationFixture();
 const foreign=Object.freeze({...owner,cabRoot:{...cabRoot,getScene:()=>({})}});
 cab.mesh={root:foreign.cabRoot};
 assert.equal(T.reserveCompanionSeat(w,scope,foreign),null);
 cab.mesh={root:cabRoot};
 let token=T.reserveCompanionSeat(w,scope,owner);assert.ok(token);
 cab.mesh={root:{...cabRoot}};
 assert.equal(T.reservedCompanionSeat(w,token,scope,owner),null);
 cab.mesh={root:cabRoot};
 assert.equal(T.reservedCompanionSeat(w,token,scope,owner),null);
 assert.equal(T.releaseCompanionSeat(w,token,scope,owner),true);
 token=T.reserveCompanionSeat(w,scope,owner);assert.ok(token);
 assert.equal(T.confirmCompanionSeat(w,token,scope,owner,()=>{
  assert.equal(T.releaseCompanionSeat(w,token,scope,owner),false);return true;
 }),null);
 assert.equal(T.companionSeatEvidence(w,token,scope,owner),null);
 assert.equal(T.reserveCompanionSeat(w,scope,owner),null);
 assert.equal(T.releaseCompanionSeat(w,token,scope,owner),true);
});

test('rendered seat can be reserved before actor enablement but not confirmed while hidden',()=>{
 const {w,scope,owner,root}=renderedReservationFixture();
 let enabled=false;root.isEnabled=()=>enabled;
 let token=T.reserveCompanionSeat(w,scope,owner);assert.ok(token);
 assert.ok(T.reservedCompanionSeat(w,token,scope,owner));
 assert.equal(T.confirmCompanionSeat(w,token,scope,owner,()=>true),null);
 enabled=true;
 assert.equal(T.companionSeatEvidence(w,token,scope,owner),null);
 assert.equal(T.reserveCompanionSeat(w,scope,owner),null);
 assert.equal(T.releaseCompanionSeat(w,token,scope,owner),true);
 token=T.reserveCompanionSeat(w,scope,owner);assert.ok(token);
 assert.ok(T.confirmCompanionSeat(w,token,scope,owner,()=>true));
 enabled=false;
 assert.equal(T.companionSeatEvidence(w,token,scope,owner),null);
 enabled=true;
 assert.equal(T.companionSeatEvidence(w,token,scope,owner),null);
 assert.equal(T.releaseCompanionSeat(w,token,scope,owner),true);
});
test('rendered evidence rechecks actor enablement after attestation and retains exact invalid claim',()=>{
 const {w,scope,owner,root}=renderedReservationFixture();
 let enabled=true;root.isEnabled=()=>enabled;
 const token=T.reserveCompanionSeat(w,scope,owner);assert.ok(token);
 assert.equal(T.confirmCompanionSeat(w,token,scope,owner,()=>{enabled=false;return true;}),null);
 enabled=true;
 assert.equal(T.companionSeatEvidence(w,token,scope,owner),null);
 assert.equal(T.reserveCompanionSeat(w,scope,owner),null);
 assert.equal(T.releaseCompanionSeat(w,token,scope,owner),true);
});


test('paid taxi job, guarded escort and rendered reservation share an exclusive admission and checked release contract',()=>{
 const E=require('../void-runner/npc-escort.js'),{selectCabReleaseLanding}=require('../void-runner/npc-made.js');
 const world=T.createTraffic(2,3,'port'),save={location:'earth',credits:100,story:{flags:{}}},player={x:40,z:-97,riding:false};
 const called=T.hail(world,save,player,'avenue');assert.equal(called.ok,true);
 const job=world.job,cab=job.cab;
 // Actual rules-owned job at the pickup boundary; scene, root and collision evidence are test doubles.
 cab.phase=job.phase='waiting';
 const scope=Object.freeze({quarter:world.quarter,account:'test-account',session:{},scene:{}});
 const physical=()=>({getScene:()=>scope.scene,isDisposed:()=>false,isEnabled:()=>true,
  position:{x:cab.x,y:0,z:cab.z},rotation:{x:0,y:cab.yaw,z:0},scaling:{x:1,y:1,z:1}});
 const cabRoot=physical();cab.mesh={root:cabRoot};
 const make=()=>{const root=physical(),escort={x:player.x,z:player.z,yaw:0,ride:'to-cab',clip:'idle'};
  return {root,escort,owner:Object.freeze({actor:{},escort,root,job,cab,cabRoot}),token:null};};
 const a=make(),b=make(),attest=(_s,o,p)=>['x','y','z'].every(k=>o.root.position[k]===p[k]);
 let admissions=0;
 const admit=person=>(j,st)=>{
  assert.equal(j,job);assert.equal(st,person.escort);admissions++;
  person.token=T.reserveCompanionSeat(world,scope,person.owner);
  if(!person.token)return false;
  assert.equal(T.companionSeatEvidence(world,person.token,scope,person.owner),null);
  const seat=T.reservedCompanionSeat(world,person.token,scope,person.owner);assert.ok(seat);
  Object.assign(person.root.position,seat);
  return !!T.confirmCompanionSeat(world,person.token,scope,person.owner,attest);
 };
 const input=(person,extra={})=>({job,me:player,dt:.1,can:true,riding:true,requireCabAdmission:true,admitCab:admit(person),...extra});
 assert.equal(E.rideAlong(a.escort,input(a)).ev,null);assert.equal(a.escort.ride,'to-cab');assert.equal(admissions,0);
 assert.equal(T.board(world,save).ok,true);assert.equal(T.board(world,save).ok,false);assert.equal(save.credits,100-called.fare);
 assert.equal(E.rideAlong(a.escort,input(a)).ev,'in-cab');
 assert.equal(E.rideAlong(b.escort,input(b)).ev,null);assert.equal(b.escort.ride,'to-cab');assert.equal(b.token,null);
 assert.equal(admissions,2);
 cab.phase=job.phase='arrived';
 assert.equal(E.rideAlong(a.escort,input(a,{verifyCab:()=>!!T.companionSeatEvidence(world,a.token,scope,a.owner)})).seatVerified,true);
 assert.equal(a.escort.rideArrived,true);
 const doors=T.doorPoints(cab);
 // Normal departure must wait for the exact rendered reservation to be safely released.
 assert.equal(T.exitRide(world,save).ok,false);assert.equal(save.credits,100-called.fare);
 assert.equal(job.released,false);assert.ok(T.companionSeatEvidence(world,a.token,scope,a.owner));
 assert.equal(save.story.flags.roadTaxiTrip,'avenue:'+called.fare);
 let open=false,placements=0;
 const releaseCab=()=>{
  const p=selectCabReleaseLanding(doors,{player,clear:()=>open,ground:()=>true,sweep:()=>true,current:()=>true});
  if(!p)return false;
  Object.assign(a.root.position,{x:p.landing.x,y:0,z:p.landing.z});placements++;
  return T.releaseCompanionSeat(world,a.token,scope,a.owner);
 };
 // The test adapter attempts physical release while the paid job is still held at arrival.
 assert.equal(releaseCab(),false);assert.equal(T.exitRide(world,save).ok,false);
 assert.equal(a.escort.ride,'in-cab');assert.equal(placements,0);
 assert.equal(T.releaseCompanionSeat(world,a.token,scope,b.owner),false);
 open=true;
 const released=releaseCab();assert.equal(released,true);
 assert.equal(T.exitRide(world,save).ok,true);
 assert.equal(T.companionSeatEvidence(world,a.token,scope,a.owner),null);
 const after={job:null,riding:false,releaseCab:()=>released};
 assert.equal(E.rideAlong(a.escort,input(a,after)).ev,'ride-out');
 assert.equal(a.escort.ride,null);assert.equal(placements,1);
 assert.equal(T.releaseCompanionSeat(world,a.token,scope,a.owner),false);
 assert.equal(save.story.flags.roadTaxiTrip,undefined);
});


test('optional model upgrade defers for pending, confirmed and invalid retained companion seats',()=>{
 const fs=require('node:fs'),source=fs.readFileSync(require.resolve('../void-runner/road-taxi.js'),'utf8');
 const start=source.indexOf('if(upgrade'),end=source.indexOf('\n',start);
 assert.ok(start>=0&&end>start);
 for(const phase of ['pending','confirmed','invalid']){
  const {w,cab,scope,owner,root}=renderedReservationFixture();
  const token=T.reserveCompanionSeat(w,scope,owner);assert.ok(token);
  if(phase!=='pending'){
   const p=T.reservedCompanionSeat(w,token,scope,owner);Object.assign(root.position,p);
   const confirmed=T.confirmCompanionSeat(w,token,scope,owner,()=>phase==='confirmed');
   assert.equal(!!confirmed,phase==='confirmed');
  }
  const old=cab.mesh;let disposed=0;
  const attempt=new Function('R','world','upgrade','van','disposeCab',source.slice(start,end)+'\nreturn upgrade;');
  const disposeCab=()=>{disposed++;};
  assert.equal(attempt(T,w,true,null,disposeCab),true);
  assert.equal(disposed,0);assert.equal(cab.mesh,old);
  assert.equal(T.releaseCompanionSeat(w,token,scope,Object.freeze({...owner})),false);
  assert.equal(attempt(T,w,true,null,disposeCab),true);assert.equal(disposed,0);
  assert.equal(T.releaseCompanionSeat(w,token,scope,owner),true);
  assert.equal(attempt(T,w,true,null,disposeCab),false);
  assert.equal(disposed,w.taxis.length);assert.equal(cab.mesh,null);
 }
 const w=T.createTraffic(1,4,'oldtown');let disposed=0;
 const attempt=new Function('R','world','upgrade','van','disposeCab',source.slice(start,end)+'\nreturn upgrade;');
 assert.equal(attempt(T,w,true,{model:true},()=>disposed++),false);assert.equal(disposed,0);
});

test('same-scene cab recovery preserves valid peer roots and their shared resources',()=>{
 const fs=require('node:fs'),source=fs.readFileSync(require.resolve('../void-runner/road-taxi.js'),'utf8');
 const start=source.indexOf('  const sc=scene();',source.indexOf('if(upgrade'));
 const end=source.indexOf('  const riding=mode',start);
 assert.ok(start>=0&&end>start);
 const recover=new Function('world','scene','R','mats','matsScene','own','signTex','makeMats','disposeCab','buildCab',source.slice(start,end)+'\nreturn {mats,matsScene,own};');
 for(const kind of ['valid','missing','disposed','foreign','all-invalid','foreign-resources']){
  const sc={isDisposed:false},foreign={isDisposed:false};
  const physical=(owner,disposed=false)=>({getScene:()=>owner,isDisposed:()=>disposed});
  const peer={root:physical(sc)},other={root:physical(sc)};
  const w={taxis:[{id:1,mesh:peer},{id:2,mesh:other}],job:{charged:true,released:false}};
  if(kind==='missing')w.taxis[1].mesh=null;
  if(kind==='disposed'||kind==='all-invalid')other.root=physical(sc,true);
  if(kind==='foreign'||kind==='foreign-resources')other.root=physical(foreign);
  if(kind==='all-invalid')peer.root=physical(sc,true);
  const oldOther=w.taxis[1].mesh,job=w.job,shared={own:[]};
  let sharedDisposed=0,invalidated=0,made=0;const dropped=[],built=[];
  shared.own=[{dispose(){sharedDisposed++;}}];
  const next=recover(w,()=>sc,{invalidateFreightTrafficFeed(world){assert.equal(world,w);invalidated++;}},shared,
   kind==='foreign-resources'?foreign:sc,shared.own,null,
   owner=>{assert.equal(owner,sc);made++;return {own:[]};},
   cab=>{dropped.push(cab);},(owner,id)=>{assert.equal(owner,sc);built.push(id);return {root:physical(sc)};});
  assert.equal(w.job,job);
  if(kind==='valid'){
   assert.equal(w.taxis[0].mesh,peer);assert.equal(w.taxis[1].mesh,other);
   assert.equal(invalidated,0);assert.equal(built.length,0);assert.equal(sharedDisposed,0);
  }else if(kind==='all-invalid'||kind==='foreign-resources'){
   assert.equal(invalidated,1);assert.deepEqual(built,[1,2]);assert.deepEqual(dropped,[peer,oldOther]);
   assert.equal(made,1);assert.equal(sharedDisposed,1);assert.equal(next.matsScene,sc);
  }else{
   assert.equal(invalidated,1);assert.equal(w.taxis[0].mesh,peer);
   assert.deepEqual(built,[2]);assert.deepEqual(dropped,[oldOther]);
   assert.equal(made,0);assert.equal(sharedDisposed,0);assert.equal(next.mats,shared);assert.equal(next.matsScene,sc);
   assert.equal(w.taxis[1].mesh.root.getScene(),sc);
  }
 }
});

test('selective cab recovery preserves occupied peer evidence and retains invalid owner claims',()=>{
 const fs=require('node:fs'),source=fs.readFileSync(require.resolve('../void-runner/road-taxi.js'),'utf8');
 const start=source.indexOf('  const sc=scene();',source.indexOf('if(upgrade')),end=source.indexOf('  const riding=mode',start);
 assert.ok(start>=0&&end>start);
 const recover=new Function('world','scene','R','mats','matsScene','own','signTex','makeMats','disposeCab','buildCab',source.slice(start,end)+'\nreturn {mats,matsScene,own};');
 for(const phase of ['pending','confirmed'])for(const affected of ['ambient','occupied']){
  const {w,cab,scope,owner,root,cabRoot,job}=renderedReservationFixture(),peer=w.taxis.find(t=>t!==cab);
  const physical=()=>({getScene:()=>scope.scene,isDisposed:()=>false,isEnabled:()=>true,position:{x:5,y:0,z:8},rotation:{x:0,y:0,z:0},scaling:{x:1,y:1,z:1}});
  peer.mesh={root:physical()};
  const token=T.reserveCompanionSeat(w,scope,owner);assert.ok(token);
  const position=T.reservedCompanionSeat(w,token,scope,owner);assert.ok(position);
  if(phase==='confirmed'){
   Object.assign(root.position,position);
   assert.ok(T.confirmCompanionSeat(w,token,scope,owner,(_s,o,p)=>['x','y','z'].every(k=>o.root.position[k]===p[k])));
  }
  const bad=affected==='ambient'?peer:cab,good=affected==='ambient'?cab:peer,goodMesh=good.mesh,oldBad=bad.mesh;
  oldBad.root.isDisposed=()=>true;
  const shared={own:[]},built=[],dropped=[];
  recover(w,()=>scope.scene,T,shared,scope.scene,shared.own,null,()=>{assert.fail('unexpected full rebuild');},
   mesh=>dropped.push(mesh),(_sc,id)=>{built.push(id);return {root:physical()};});
  assert.deepEqual(built,[bad.id]);assert.deepEqual(dropped,[oldBad]);assert.equal(good.mesh,goodMesh);
  assert.equal(w.job,job);assert.equal(job.charged,true);assert.equal(job.released,false);assert.equal(T.hasCompanionSeatClaim(w),true);
  const evidence=phase==='pending'?T.reservedCompanionSeat:T.companionSeatEvidence;
  if(affected==='ambient'){
   assert.equal(cab.mesh.root,cabRoot);assert.deepEqual(evidence(w,token,scope,owner),position);
  }else{
   assert.notEqual(cab.mesh.root,cabRoot);assert.equal(evidence(w,token,scope,owner),null);
   cabRoot.isDisposed=()=>false;cab.mesh=oldBad;assert.equal(evidence(w,token,scope,owner),null);
  }
  const other=Object.freeze({...owner,actor:{}});
  assert.equal(T.reserveCompanionSeat(w,scope,other),null);assert.equal(T.releaseCompanionSeat(w,token,scope,other),false);
  assert.equal(T.releaseCompanionSeat(w,token,scope,owner),true);assert.equal(T.hasCompanionSeatClaim(w),false);
 }
});

test('normal taxi departure waits for pending, confirmed and invalid rendered passenger claims',()=>{
 for(const phase of ['pending','confirmed','invalid']){
  const {w,cab,job,scope,owner,root}=renderedReservationFixture();
  job.phase=cab.phase='arrived';job.fare=24;
  const save={credits:76,story:{flags:{[T.FLAG]:'avenue:24'}}};
  const token=T.reserveCompanionSeat(w,scope,owner);assert.ok(token);
  if(phase!=='pending'){
   const p=T.reservedCompanionSeat(w,token,scope,owner);Object.assign(root.position,p);
   assert.equal(!!T.confirmCompanionSeat(w,token,scope,owner,()=>phase==='confirmed'),phase==='confirmed');
  }
  for(let i=0;i<2;i++){
   assert.equal(T.exitRide(w,save).ok,false);
   assert.equal(w.job,job);assert.equal(job.released,false);assert.equal(cab.phase,'arrived');
   assert.equal(job.exitSeat,undefined);assert.equal(save.story.flags[T.FLAG],'avenue:24');assert.equal(save.credits,76);
  }
  assert.equal(T.releaseCompanionSeat(w,token,scope,Object.freeze({...owner})),false);
  assert.equal(T.exitRide(w,save).ok,false);
  assert.equal(T.releaseCompanionSeat(w,token,scope,owner),true);
  assert.equal(T.exitRide(w,save).ok,true);assert.equal(job.released,true);
  assert.equal(save.story.flags[T.FLAG],undefined);assert.equal(save.credits,76);
 }
});

test('confirmed rendered seat refresh positions before attestation on a moved painted cab',()=>{
 const {w,cabRoot,root,scope,owner}=renderedReservationFixture();
 const token=T.reserveCompanionSeat(w,scope,owner);assert.ok(token);
 const place=(_s,_o,p)=>{Object.assign(root.position,p);return true;};
 const attest=(_s,_o,p)=>['x','y','z','yaw'].every(k=>root.position[k]===p[k]);
 place(scope,owner,T.reservedCompanionSeat(w,token,scope,owner));
 assert.ok(T.confirmCompanionSeat(w,token,scope,owner,attest));
 cabRoot.position.x+=3;cabRoot.rotation.y=Math.PI/3;
 let calls=0;
 assert.equal(T.refreshCompanionSeat(w,token,scope,Object.freeze({...owner}),()=>{calls++;return true;}),null);
 assert.equal(calls,0);
 const moved=T.refreshCompanionSeat(w,token,scope,owner,(s,o,p)=>{calls++;assert.equal(s,scope);assert.equal(o,owner);assert.ok(Object.isFrozen(p));return place(s,o,p);});
 assert.deepEqual(moved,T.companionSeat({x:cabRoot.position.x,z:cabRoot.position.z,yaw:cabRoot.rotation.y}));
 assert.equal(calls,1);assert.deepEqual(T.companionSeatEvidence(w,token,scope,owner),moved);
 assert.equal(T.releaseCompanionSeat(w,token,scope,owner),true);
});
test('rendered refresh retains claims on movement races, revocation, reentry and failed placement',()=>{
 for(const failure of ['cab-moved','job-replaced','release-reentry','read-reentry','throw','denied','unattested','async']){
  const {w,cabRoot,root,scope,owner,job}=renderedReservationFixture();
  const token=T.reserveCompanionSeat(w,scope,owner);assert.ok(token);
  Object.assign(root.position,T.reservedCompanionSeat(w,token,scope,owner));
  assert.ok(T.confirmCompanionSeat(w,token,scope,owner,(_s,_o,p)=>['x','y','z'].every(k=>root.position[k]===p[k])));
  cabRoot.position.x++;
  assert.equal(T.refreshCompanionSeat(w,token,scope,owner,(_s,_o,p)=>{
   if(failure!=='unattested')Object.assign(root.position,p);
   if(failure==='cab-moved')cabRoot.position.x++;
   if(failure==='job-replaced')w.job={...job};
   if(failure==='release-reentry')assert.equal(T.releaseCompanionSeat(w,token,scope,owner),false);
   if(failure==='read-reentry')assert.equal(T.companionSeatEvidence(w,token,scope,owner),null);
   if(failure==='throw')throw Error('placement');
   if(failure==='async')return Promise.resolve(true);
   return failure!=='denied';
  }),null);
  w.job=job;
  assert.equal(T.hasCompanionSeatClaim(w),true);
  assert.equal(T.refreshCompanionSeat(w,token,scope,owner,()=>{assert.fail('invalid claim cannot place');}),null);
  assert.equal(T.companionSeatEvidence(w,token,scope,owner),null);
  assert.equal(T.reserveCompanionSeat(w,scope,owner),null);
  assert.equal(job.charged,true);assert.equal(job.released,false);
  assert.equal(T.releaseCompanionSeat(w,token,scope,owner),true);
 }
});
test('rendered refresh rejects pending and legacy claims without invoking placement',()=>{
 const {w,scope,owner}=renderedReservationFixture();
 const never=()=>{assert.fail('not a confirmed rendered claim');};
 let token=T.reserveCompanionSeat(w,scope,owner);assert.ok(token);
 assert.equal(T.refreshCompanionSeat(w,token,scope,owner,never),null);
 assert.ok(T.reservedCompanionSeat(w,token,scope,owner));
 assert.equal(T.releaseCompanionSeat(w,token,scope,owner),true);
 token=T.claimCompanionSeat(w,scope,owner,()=>true);assert.ok(token);
 assert.equal(T.refreshCompanionSeat(w,token,scope,owner,never),null);
 assert.ok(T.companionSeatEvidence(w,token,scope,owner));
 assert.equal(T.releaseCompanionSeat(w,token,scope,owner),true);
});
