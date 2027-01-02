const test=require('node:test'),assert=require('node:assert/strict');
const T=require('../void-runner/road-taxi-rules.js');
function fixture(){
 const cab={id:'cab',phase:'waiting',x:1,z:2,yaw:0},dest={id:'stop'},job={cab,dest,charged:false,released:false};
 const world={quarter:'oldtown',taxis:[cab],job};
 let scope={world,scene:{},session:{},user:{uid:'a'},account:'a',quarter:'oldtown',crossing:false};
 const read=T.createEscortJobView(()=>scope);
 return {cab,dest,job,world,read,scope:()=>scope,change:v=>{scope={...scope,...v};}};
}
test('escort job view preserves exact identity and reports live paid phase',()=>{
 const f=fixture(),v=f.read();assert.ok(v);assert.equal(f.read(),v);assert.equal(v.phase,'waiting');assert.equal(v.charged,false);
 f.job.charged=true;f.cab.phase='to-dest';assert.equal(f.read(),v);assert.equal(v.phase,'to-dest');assert.equal(v.charged,true);
 f.cab.phase='arrived';assert.equal(v.phase,'arrived');assert.equal(v.released,false);
});
test('escort job view revokes exact replaced job even with identical display id',()=>{
 const f=fixture(),a=f.read();f.world.job={...f.job};const b=f.read();assert.ok(b);assert.notEqual(a,b);assert.equal(a.id,b.id);assert.equal(a.released,true);assert.equal(a.charged,false);assert.equal(a.phase,null);assert.equal(a.cab,null);
 f.world.job=f.job;assert.equal(f.read(),null);assert.equal(b.released,true);
});
test('escort job view is read-only with frozen geometry snapshots',()=>{
 const f=fixture(),a=f.read(),c=a.cab,d=a.doors;assert.ok(Object.isFrozen(a));assert.ok(Object.isFrozen(c));assert.ok(Object.isFrozen(d));assert.ok(d.every(Object.isFrozen));
 f.cab.x=9;assert.equal(c.x,1);assert.equal(a.cab.x,9);assert.deepEqual(a.doors,T.doorPoints(f.cab));
});
test('escort job view cannot regain scope after observed scene, campaign or crossing loss',()=>{
 for(const change of [{scene:{}},{session:{}},{user:{uid:'a'}},{account:'b'},{quarter:'port'},{crossing:true}]){
  const f=fixture(),a=f.read(),old=f.scope();f.change(change);assert.equal(a.released,true);f.change(old);assert.equal(f.read(),null);assert.equal(a.cab,null);
 }
});
test('escort job view rejects invalid geometry and released jobs without reviving them',()=>{
 const f=fixture(),a=f.read();f.cab.yaw=NaN;assert.equal(f.read(),null);assert.equal(a.released,true);f.cab.yaw=0;assert.equal(f.read(),null);
 const g=fixture(),b=g.read();g.job.released=true;assert.equal(b.released,true);assert.equal(b.doors.length,0);g.job.released=false;assert.equal(g.read(),null);
});
test('escort job view rejects same job with substituted cab or destination',()=>{
 for(const key of ['cab','dest']){const f=fixture(),a=f.read(),old=f.job[key];f.job[key]={...old};if(key==='cab')f.world.taxis.push(f.job.cab);assert.equal(f.read(),null);assert.equal(a.released,true);f.job[key]=old;assert.equal(f.read(),null);}
});


// Actual job view + guarded escort + rendered reservation + normal fare completion.
// Physical roots and the release callback are test doubles, not renderer authorization.
function arrivedFixture(){
 const E=require('../void-runner/npc-escort.js'),world=T.createTraffic(1,3,'port'),cab=world.taxis[0];
 const job=world.job={cab,dest:T.stops('port')[0],phase:'arrived',charged:true,released:false,fare:24};
 cab.phase='arrived';
 const scope=Object.freeze({quarter:world.quarter,account:'test-account',session:{},scene:{}});
 const user={uid:scope.account},read=T.createEscortJobView(()=>({...scope,user,world,crossing:false}));
 const physical=()=>({getScene:()=>scope.scene,isDisposed:()=>false,isEnabled:()=>true,
  position:{x:cab.x,y:0,z:cab.z},rotation:{x:0,y:cab.yaw,z:0},scaling:{x:1,y:1,z:1}});
 const cabRoot=physical(),root=physical();cab.mesh={root:cabRoot};
 const escort={x:cab.x,z:cab.z,yaw:0,ride:'in-cab',rideArrived:true};
 const owner=Object.freeze({actor:{},escort,root,job,cab,cabRoot});
 const token=T.reserveCompanionSeat(world,scope,owner);assert.ok(token);
 const seat=T.reservedCompanionSeat(world,token,scope,owner);assert.ok(seat);Object.assign(root.position,seat);
 assert.ok(T.confirmCompanionSeat(world,token,scope,owner,(_s,o,p)=>['x','y','z'].every(k=>o.root.position[k]===p[k])));
 const save={credits:76,story:{flags:{[T.FLAG]:job.dest.id+':24'}}};
 return {E,world,cab,job,scope,read,root,escort,owner,token,save};
}
test('exact logical job and sticky pre-exit intent retain the paid fare until physical release',()=>{
 const f=arrivedFixture(),view=f.read();assert.ok(view);
 let releases=0,admissions=0,clear=false;
 const input=()=>({job:f.read(),exitCabJob:view,riding:true,crossing:false,can:true,requireCabAdmission:true,
  admitCab:()=>{admissions++;return false;},releaseCab:(j,s)=>{
   assert.equal(j,view);assert.equal(s,f.escort);releases++;
   if(!clear)return false;
   // Test-only physical placement, then the real reservation release.
   const door=j.doors[0];Object.assign(f.root.position,{x:door.x,y:0,z:door.z});
   return T.releaseCompanionSeat(f.world,f.token,f.scope,f.owner);
  }});
 for(let i=0;i<2;i++){
  assert.equal(f.read(),view);assert.equal(T.exitRide(f.world,f.save).ok,false);
  assert.equal(f.E.rideAlong(f.escort,input()).seatVerified,false);assert.equal(f.escort.ride,'in-cab');
  assert.equal(T.hasCompanionSeatClaim(f.world),true);assert.equal(f.save.story.flags[T.FLAG],f.job.dest.id+':24');
 }
 clear=true;
 assert.equal(f.E.rideAlong(f.escort,input()).ev,'ride-out');assert.equal(f.escort.ride,null);
 assert.equal(T.hasCompanionSeatClaim(f.world),false);assert.equal(view.released,false);
 assert.equal(f.E.rideAlong(f.escort,input()).busy,true);assert.equal(releases,3);assert.equal(admissions,0);
 assert.equal(T.exitRide(f.world,f.save).ok,true);assert.equal(view.released,true);assert.equal(f.read(),null);
 assert.equal(f.save.story.flags[T.FLAG],undefined);assert.equal(f.save.credits,76);
 assert.equal(T.exitRide(f.world,f.save).ok,false);
});
test('exact logical job revocation during pre-exit cannot clear retained passenger state',()=>{
 const f=arrivedFixture(),view=f.read();let calls=0;
 const input={job:view,exitCabJob:view,riding:true,crossing:false,can:true,requireCabAdmission:true,
  releaseCab:()=>{calls++;f.world.job={...f.job};return true;}};
 assert.equal(f.E.rideAlong(f.escort,input).seatVerified,false);assert.equal(calls,1);
 assert.equal(f.escort.ride,'in-cab');assert.equal(view.released,true);
 const next=f.read();assert.ok(next);assert.notEqual(next,view);assert.equal(next.id,view.id);
 assert.equal(T.hasCompanionSeatClaim(f.world),true);assert.equal(T.exitRide(f.world,f.save).ok,false);
 assert.equal(f.save.story.flags[T.FLAG],f.job.dest.id+':24');
 assert.equal(f.E.rideAlong(f.escort,{...input,job:next,verifyCab:()=>false}).seatVerified,false);
 assert.equal(calls,1);assert.equal(f.escort.ride,'in-cab');
});

function rendererExitFixture(f,read=f.read){
 const fs=require('node:fs'),path=require('node:path');
 const source=fs.readFileSync(path.join(__dirname,'../void-runner/road-taxi.js'),'utf8');
 const start=source.indexOf(' function exit(){'),end=source.indexOf(' function paint(',start);
 assert.ok(start>=0&&end>start);
 const messages=[],walker={x:7,z:9,y:1.56,yaw:0,pitch:.2};
 let saves=0,huds=0,clears=0,keys=0;
 const make=new Function('R','world','state','walker','save','hud','clearInput','walkingKeys','announce','walkingLocation','globalThis','escortJob',
  'let mode="road-taxi";'+source.slice(start,end)+';return {exit,mode:()=>mode,exitIntent:()=>typeof currentEscortExit==="function"?currentEscortExit():null};');
 const runtime=make(T,f.world,f.save,walker,()=>saves++,()=>huds++,()=>clears++,{clear:()=>keys++},m=>messages.push(m),{}, {VoidExplorer:{blocked:()=>false}},read);
 return {runtime,messages,walker,counts:()=>[saves,huds,clears,keys]};
}
test('renderer reports a blocked companion exit without moving player or completing fare',()=>{
 const f=arrivedFixture(),{runtime,messages,walker,counts}=rendererExitFixture(f),view=f.read();
 assert.equal(runtime.exitIntent(),null);
 const before={...walker};
 for(let i=0;i<2;i++){
  runtime.exit();
  assert.equal(runtime.mode(),'road-taxi');assert.deepEqual(walker,before);
  assert.equal(f.save.story.flags[T.FLAG],f.job.dest.id+':24');assert.equal(f.save.credits,76);
  assert.equal(T.hasCompanionSeatClaim(f.world),true);assert.equal(f.job.released,false);
  assert.equal(messages[i],'The companion has not safely exited the taxi.');
  assert.deepEqual(counts(),[0,0,0,0]);
  assert.equal(runtime.exitIntent(),view);
 }
 // Test-only placement and explicit release, not renderer authorization.
 const landing=T.doorPoints(f.cab)[0];Object.assign(f.root.position,{x:landing.x,y:0,z:landing.z});
 assert.equal(T.releaseCompanionSeat(f.world,f.token,f.scope,f.owner),true);
 assert.equal(runtime.exitIntent(),view); // release is not the end of the player's paid trip
 runtime.exit();assert.equal(runtime.mode(),'walking');assert.equal(f.job.released,true);
 assert.equal(runtime.exitIntent(),null);
 assert.equal(f.save.story.flags[T.FLAG],undefined);assert.equal(f.save.credits,76);
 assert.deepEqual(counts(),[1,1,1,1]);assert.equal(messages.at(-1),'You step out.');
});

test('renderer pre-exit intent cannot be inherited by a same-display-ID job or revived after payment loss',()=>{
 for(const change of ['replacement','payment','phase']){
  const f=arrivedFixture(),{runtime}=rendererExitFixture(f),view=f.read();
  runtime.exit();assert.equal(runtime.exitIntent(),view);
  if(change==='replacement'){f.world.job={...f.job};const next=f.read();assert.ok(next);assert.notEqual(next,view);assert.equal(next.id,view.id);}
  if(change==='payment')f.job.charged=false;
  if(change==='phase')f.cab.phase='to-dest';
  assert.equal(runtime.exitIntent(),null);
  assert.equal(T.hasCompanionSeatClaim(f.world),true);
  f.world.job=f.job;f.job.charged=true;f.cab.phase='arrived';
  assert.equal(runtime.exitIntent(),null);
 }
});


test('taxi renders the current frame before gamepad exit and leaves checkpoint crossing order intact',()=>{
 const source=require('node:fs').readFileSync(require.resolve('../void-runner/road-taxi.js'),'utf8');
 const start=source.indexOf(' const taxiUpdate=update;'),end=source.indexOf(' const taxiDraw=draw;',start);
 assert.ok(start>=0&&end>start);
 const build=new Function('scope','with(scope){'+source.slice(start,end)+';return update;}');
 const run=(phase,pressed,prevA=false)=>{
  const events=[],sc={},cab={x:1,z:2,yaw:0,phase:'to-dest',mesh:{root:{isDisposed:()=>false,getScene:()=>sc}}};
  const job={cab,charged:true,released:false},world={job,taxis:[cab]};
  const c={world,state:{story:{flags:{}}},R:{FLAG:'taxi',stepWorld(){events.push('step');cab.x=3;cab.phase=phase;}},
   update(){events.push('base');},currentEscortExit(){},mode:'road-taxi',crossing:false,scene:()=>sc,inCity:()=>true,ensure:()=>true,
   upgrade:false,globalThis:{},walker:{x:1,z:2},freightTickTime:()=>0,shutters(){events.push('shutters');},
   cross(){events.push('cross');},placeRider(){events.push('rider');},navigator:{getGamepads:()=>[{connected:true,buttons:[{pressed}],axes:[]}]},
   prevA,look:{yaw:0},performance:{now:()=>1000},paint(dt,time){assert.equal(dt,.05);assert.equal(time,1);assert.equal(cab.x,3);events.push('paint');},
   exit(){events.push('exit');c.mode='walking';},syncBoard(){events.push('board:'+c.mode);},status:()=>null,setHudHidden(){},chip:{}};
  build(c)(.05);return events;
 };
 assert.deepEqual(run('arrived',true),['base','step','shutters','rider','paint','exit','board:walking']);
 assert.deepEqual(run('arrived',true,true),['base','step','shutters','rider','paint','board:road-taxi']);
 assert.deepEqual(run('to-dest',true),['base','step','shutters','rider','paint','board:road-taxi']);
 assert.deepEqual(run('arrived',false),['base','step','shutters','rider','paint','board:road-taxi']);
 assert.deepEqual(run('in-bay',true),['base','step','shutters','cross']);
});
