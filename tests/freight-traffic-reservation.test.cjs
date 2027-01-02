const test=require('node:test'),assert=require('node:assert/strict');
const T=require('../void-runner/road-taxi-rules.js');
const X=require('../void-runner/crosswalks.js');
const owner=()=>({});
function fixture(x=30,speed=8){
 const w=T.createTraffic(1,1,'oldtown'),t=w.taxis[0],path=[{x,z:-118.5},{x:9,z:-118.5}];
 Object.assign(t,{x,z:-118.5,yaw:-Math.PI/2,speed,phase:'to-dest',loop:false,path,pathLen:T.pathLength(path),s:0});
 return {w,t};
}
test('Freight crossing uses an explicit reservation outside painted crossings',()=>{
 assert.equal(X.at(14.2,-118.5,'oldtown'),null);
 const net=T.network('oldtown');
 assert.ok(net.edges.every(e=>e.pts.every(p=>p.x>14.2+T.SPEC.taxiR)));
 const {w,t}=fixture(),o=owner();
 assert.equal(T.reserveFreightCrossing(w,o,100),null);
 T.stepWorld(w,.01,null,[],100);
 const token=T.reserveFreightCrossing(w,o,100);assert.ok(token);
 assert.equal(T.reserveFreightCrossing(w,owner(),100),null);
 assert.equal(T.freightCrossingClear(w,token,o,100),false);
 assert.equal(T.freightCrossingClear(w,token,owner(),100),false);
 for(let i=1;i<=120;i++)T.stepWorld(w,.05,null,[],100+i*50);
 assert.ok(t.x>14.2+T.SPEC.taxiR);assert.ok(t.speed<.05);
 assert.equal(T.freightCrossingClear(w,token,o,6100),true);
 assert.equal(T.freightCrossingClear(w,token,o,6400),false);
 assert.equal(T.releaseFreightCrossing(w,token,o,{x:14.2,z:-118.5}),false);
 assert.equal(T.releaseFreightCrossing(w,token,owner(),{x:11,z:-118.5}),false);
 assert.equal(T.releaseFreightCrossing(w,token,o,{x:15.1,z:-120}),true);
 for(let i=1;i<=120;i++)T.stepWorld(w,.05,null,[],6100+i*50);
 assert.ok(t.x<14.2);
});
test('reservation fails closed for an occupied crossing, stale feed, replaced taxi or wrong world',()=>{
 const {w,t}=fixture(14,0),o=owner();
 t.phase='parked';T.stepWorld(w,.05,null,[],100);
 const token=T.reserveFreightCrossing(w,o,100);assert.ok(token);
 T.stepWorld(w,.05,null,[],150);assert.equal(T.freightCrossingClear(w,token,o,150),false);
 t.x=30;T.stepWorld(w,.05,null,[],200);assert.equal(T.freightCrossingClear(w,token,o,200),true);
 assert.equal(T.freightCrossingClear(T.createTraffic(1,1,'oldtown'),token,o,200),false);
 t.x=14;assert.equal(T.freightCrossingClear(w,token,o,200),false);
 t.x=30;w.taxis=[{...t}];assert.equal(T.freightCrossingClear(w,token,o,200),false);
 T.stepWorld(w,.05,null,[]);assert.equal(T.freightCrossingClear(w,token,o,200),false);
 T.stepWorld(w,.05,null,[],150);assert.equal(T.freightCrossingClear(w,token,o,150),false);
 assert.equal(T.reserveFreightCrossing(w,owner(),200),null);
});

test('invalidating live traffic retains ownership until safe release',()=>{
 const {w}=fixture(35,0),o=owner();
 T.stepWorld(w,.05,null,[],100);
 const token=T.reserveFreightCrossing(w,o,100);assert.ok(token);
 T.stepWorld(w,.05,null,[],150);assert.equal(T.freightCrossingClear(w,token,o,150),true);
 T.invalidateFreightTrafficFeed(w);
 assert.equal(T.freightCrossingClear(w,token,o,150),false);
 assert.equal(T.reserveFreightCrossing(w,owner(),150),null);
 T.stepWorld(w,.05,null,[],200);
 assert.equal(T.reserveFreightCrossing(w,owner(),200),null);
 assert.equal(T.freightCrossingClear(w,token,o,200),true);
 assert.equal(T.releaseFreightCrossing(w,token,o,{x:14.2,z:-118.5}),false);
 assert.equal(T.releaseFreightCrossing(w,token,o,{x:15.1,z:-120}),true);
 assert.ok(T.reserveFreightCrossing(w,owner(),200));
});
test('live taxi clock requires current scene-owned roots',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),src=fs.readFileSync(require.resolve('../void-runner/road-taxi.js'),'utf8');
 const start=src.indexOf(' function freightTickTime(){'),end=src.indexOf(' const taxiUpdate=update;',start);
 assert.ok(start>=0&&end>start);
 const engine={scenes:[]},sc={isDisposed:false,getEngine:()=>engine},other={};engine.scenes.push(sc);
 const root={isDisposed:()=>false,getScene:()=>sc},w={quarter:'oldtown',taxis:[{mesh:{root}}]};
 const c={R:{invalidateFreightTrafficFeed(){}},world:w,freightClaim:null,crossing:false,inCity:()=>true,quarterNow:()=> 'oldtown',scene:()=>sc,performance:{now:()=>123}};
 vm.createContext(c);vm.runInContext(src.slice(start,end),c);
 const tick=()=>vm.runInContext('freightTickTime()',c);
 assert.equal(tick(),123);
 root.getScene=()=>other;assert.equal(tick(),undefined);
 root.getScene=()=>sc;engine.scenes.length=0;assert.equal(tick(),undefined);
 engine.scenes.push(sc);root.isDisposed=()=>true;assert.equal(tick(),undefined);
 root.isDisposed=()=>false;c.crossing=true;assert.equal(tick(),undefined);
 c.crossing=false;c.quarterNow=()=> 'avenue';assert.equal(tick(),undefined);
 c.quarterNow=()=> 'oldtown';c.inCity=()=>false;assert.equal(tick(),undefined);
 c.inCity=()=>true;assert.equal(tick(),123);
 c.performance.now=()=>NaN;assert.equal(tick(),undefined);
 c.performance.now=()=>123;assert.equal(tick(),123);
 assert.ok(src.includes('R.stepWorld(world,dt,player,globalThis.VoidCrosswalks?.peds?.()||[],freightTickTime())'));
 // The pending exact exit intent must be cleared before retiring the traffic world.
 assert.ok(src.includes('function teardown(){\n  pendingEscortExit=null;\n  R.retireFreightTrafficWorld(world);'));
});

test('Freight reservation waits for all three taxis and survives an occupied crossing',()=>{
 const w=T.createTraffic(3,1,'oldtown'),[westbound,eastbound,parked]=w.taxis,o=owner();
 const moving=(t,x,to)=>{
  const path=[{x,z:-118.5},{x:to,z:-118.5}];
  Object.assign(t,{x,z:-118.5,yaw:Math.sign(to-x)*Math.PI/2,speed:8,phase:'to-dest',loop:false,path,pathLen:T.pathLength(path),s:0});
 };
 // Synthetic opposing approaches: the authored network does not reach this crossing.
 moving(westbound,33,8);moving(eastbound,-6,25);
 Object.assign(parked,{x:14.2,z:-118.5,speed:0,phase:'parked'});
 T.stepWorld(w,.05,null,[],100);
 const token=T.reserveFreightCrossing(w,o,100);assert.ok(token);
 const tick=(now)=>{T.stepWorld(w,.05,null,[],now);
  assert.ok(westbound.x>14.2+T.SPEC.taxiR);
  assert.ok(eastbound.x<14.2-T.SPEC.taxiR);
 };
 for(let i=1;i<=120;i++){tick(100+i*50);assert.equal(T.freightCrossingClear(w,token,o,100+i*50),false);}
 assert.ok(westbound.speed<.05&&eastbound.speed<.05);
 assert.equal(T.reserveFreightCrossing(w,owner(),6100),null);
 // Move the fixture's stationary obstruction off the crossing: the old observation is invalid.
 Object.assign(parked,{x:60,z:-90});
 assert.equal(T.freightCrossingClear(w,token,o,6100),false);
 tick(6150);assert.equal(T.freightCrossingClear(w,token,o,6150),false);
 for(let i=1;i<=120;i++)tick(6150+i*50);
 assert.ok(westbound.speed<.05&&eastbound.speed<.05);
 assert.equal(T.freightCrossingClear(w,token,o,12150),true);
 T.invalidateFreightTrafficFeed(w);
 assert.equal(T.freightCrossingClear(w,token,o,12150),false);
 assert.equal(T.reserveFreightCrossing(w,owner(),12150),null);
 tick(12200);assert.equal(T.freightCrossingClear(w,token,o,12200),true);
 assert.equal(T.releaseFreightCrossing(w,token,o,{x:14.2,z:-118.5}),false);
 assert.equal(T.releaseFreightCrossing(w,token,o,{x:15.1,z:-120}),true);
 assert.ok(T.reserveFreightCrossing(w,owner(),12200));
});

test('retired traffic worlds cannot move or issue new clearance and retain exact-owner safe release',()=>{
 const {w,t}=fixture(35,0),o=owner();
 T.stepWorld(w,.05,null,[],100);
 const token=T.reserveFreightCrossing(w,o,100);assert.ok(token);
 T.stepWorld(w,.05,null,[],150);assert.equal(T.freightCrossingClear(w,token,o,150),true);
 T.retireFreightTrafficWorld(w);
 const before=[t.x,t.z,t.yaw,t.speed,t.s];
 T.stepWorld(w,.05,null,[],200);
 T.invalidateFreightTrafficFeed(w);T.stepWorld(w,.05,null,[],250);
 assert.deepEqual([t.x,t.z,t.yaw,t.speed,t.s],before);
 assert.equal(T.freightCrossingClear(w,token,o,250),false);
 assert.equal(T.reserveFreightCrossing(w,owner(),250),null);
 // Canonical arrival is not the verified south pavement release point.
 assert.equal(T.releaseFreightCrossing(w,token,o,{x:15.1,z:-119.7}),false);
 assert.equal(T.releaseFreightCrossing(w,token,owner(),{x:15.1,z:-120}),false);
 assert.equal(T.releaseFreightCrossing(w,token,o,{x:15.1,z:-120}),true);
 T.retireFreightTrafficWorld(w);T.stepWorld(w,.05,null,[],300);
 assert.equal(T.reserveFreightCrossing(w,o,300),null);
 assert.deepEqual([t.x,t.z,t.yaw,t.speed,t.s],before);
});

test('retired Freight claim transfers only to a pristine exact-quarter replacement before traffic moves',()=>{
 const {w:old}=fixture(35,0),{w:next,t:nextTaxi}=fixture(35,0),o=owner();
 T.stepWorld(old,.05,null,[],100);
 const token=T.reserveFreightCrossing(old,o,100);assert.ok(token);
 assert.equal(T.transferFreightCrossing(old,next,token,o),false);
 T.retireFreightTrafficWorld(old);
 assert.equal(T.transferFreightCrossing(old,next,token,owner()),false);
 assert.equal(T.transferFreightCrossing(old,next,{},o),false);
 assert.equal(T.transferFreightCrossing(old,T.createTraffic(1,1,'avenue'),token,o),false);
 const {w:stepped}=fixture(35,0);
 T.stepWorld(stepped,.05,null,[]); // No timestamp is still a traffic step.
 assert.equal(T.transferFreightCrossing(old,stepped,token,o),false);
 const {w:retired}=fixture(35,0);T.retireFreightTrafficWorld(retired);
 assert.equal(T.transferFreightCrossing(old,retired,token,o),false);
 assert.equal(T.transferFreightCrossing(old,next,token,o),true);
 assert.equal(T.transferFreightCrossing(old,fixture(35,0).w,token,o),false);
 assert.equal(T.releaseFreightCrossing(old,token,o,{x:15.1,z:-120}),false);
 assert.equal(T.freightCrossingClear(next,token,o,100),false);
 T.stepWorld(next,.05,null,[],150);
 assert.equal(T.reserveFreightCrossing(next,owner(),150),null);
 assert.equal(T.freightCrossingClear(next,token,o,150),true);
 assert.equal(T.freightCrossingClear(next,token,owner(),150),false);
 assert.equal(T.releaseFreightCrossing(next,token,o,{x:15.1,z:-119.7}),false);
 T.retireFreightTrafficWorld(next);
 const {w:third}=fixture(35,0);
 assert.equal(T.transferFreightCrossing(next,third,token,o),true);
 assert.equal(T.releaseFreightCrossing(next,token,o,{x:15.1,z:-120}),false);
 assert.equal(T.freightCrossingClear(third,token,o,150),false);
 T.stepWorld(third,.05,null,[],200);
 assert.equal(T.freightCrossingClear(third,token,o,200),true);
 assert.equal(T.releaseFreightCrossing(third,token,o,{x:15.1,z:-120}),true);
 assert.ok(T.reserveFreightCrossing(third,owner(),200));
});

test('actual taxi teardown and ensure preserve an opt-in Freight claim before replacement traffic steps',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),src=fs.readFileSync(require.resolve('../void-runner/road-taxi.js'),'utf8');
 const start=src.indexOf(' let freightClaim=null;'),end=src.indexOf(' function context(){',start);
 assert.ok(start>=0&&end>start);
 const engine={scenes:[]},sc={isDisposed:false,getEngine:()=>engine};engine.scenes.push(sc);
 const user={uid:'test-account'},session={},g={VoidAccount:{user},VoidGraphics:{quality:'low'}};
 const c={R:T,globalThis:g,state:session,world:null,own:[],signTex:null,mats:null,van:null,visual:{},exitDoor:null,crossing:false,walkingLocation:{interactions:[]},inCity:()=>true,scene:()=>sc,quarterNow:()=> 'oldtown',makeMats:()=>({own:[]}),buildCab:()=>({root:{dispose(){},isDisposed:()=>false,getScene:()=>sc}}),disposeCab:()=>{},performance:{now:()=>c.now},now:100};
 vm.createContext(c);vm.runInContext(src.slice(start,end),c);
 const clockStart=src.indexOf(' function freightTickTime(){'),clockEnd=src.indexOf(' const taxiUpdate=update;',clockStart);
 assert.ok(clockStart>=0&&clockEnd>clockStart);vm.runInContext(src.slice(clockStart,clockEnd),c);
 const api=vm.runInContext('({ensure,teardown,reserveFreight,freightClear,releaseFreight,freightTickTime})',c);
 const park=w=>{for(const t of w.taxis)Object.assign(t,{x:35,z:-118.5,phase:'parked',speed:0});};
 const tick=now=>{c.now=now;park(c.world);T.stepWorld(c.world,.05,null,[],api.freightTickTime());};
 assert.equal(api.ensure(),true);tick(100);const o=owner(),handle=api.reserveFreight(o);assert.ok(handle);
 tick(150);assert.equal(api.freightClear(handle,o),true);
 // Temporary scene/mesh loss invalidates the observation even if the same root returns before a tick.
 const taxiRoot=c.world.taxis[0].mesh.root,originalScene=taxiRoot.getScene;
 taxiRoot.getScene=()=>({});assert.equal(api.freightClear(handle,o),false);
 taxiRoot.getScene=originalScene;assert.equal(api.freightClear(handle,o),false);
 assert.equal(api.reserveFreight(owner()),null);
 tick(150.5);assert.equal(api.freightClear(handle,o),true);
 // A same-world account switch must invalidate existing evidence and cannot stamp a new tick.
 g.VoidAccount.user={uid:'test-account'};
 assert.equal(api.freightClear(handle,o),false);
 g.VoidAccount.user=user;assert.equal(api.freightClear(handle,o),false);
 tick(151);assert.equal(api.freightClear(handle,o),true);
 g.VoidAccount.user={uid:'other-account'};c.now=152;
 assert.equal(api.freightTickTime(),undefined);tick(152);
 assert.equal(api.releaseFreight(handle,o,{x:15.1,z:-120}),false);
 g.VoidAccount.user=user;assert.equal(api.freightClear(handle,o),false);
 tick(153);assert.equal(api.freightClear(handle,o),true);
 // Campaign substitution must similarly retain the claim but invalidate the observation.
 c.state={};c.now=154;assert.equal(api.freightTickTime(),undefined);tick(154);
 c.state=session;assert.equal(api.freightClear(handle,o),false);
 assert.equal(api.reserveFreight(owner()),null);
 tick(155);assert.equal(api.freightClear(handle,o),true);
 const old=c.world;api.teardown();assert.equal(api.freightClear(handle,o),false);
 g.VoidAccount.user={uid:'test-account'};assert.equal(api.ensure(),false);assert.equal(c.world,null);
 g.VoidAccount.user=user;c.state={};assert.equal(api.ensure(),false);assert.equal(c.world,null);
 c.state=session;
 // Unrelated quarters may run ordinary taxis, but must not inherit the retained Old Town claim.
 c.quarterNow=()=> 'avenue';assert.equal(api.ensure(),true);const avenue=c.world;
 assert.equal(avenue.quarter,'avenue');T.stepWorld(avenue,.05,null,[],175);
 assert.equal(api.freightClear(handle,o),false);
 assert.equal(T.reserveFreightCrossing(avenue,owner(),175),null);
 c.quarterNow=()=> 'far-south';assert.equal(api.ensure(),true);const south=c.world;
 assert.equal(south.quarter,'far-south');assert.notEqual(south,avenue);
 T.stepWorld(south,.05,null,[],180);assert.equal(api.freightClear(handle,o),false);
 // Returning with a substituted account must not consume the retained claim.
 c.quarterNow=()=> 'oldtown';g.VoidAccount.user={uid:'other-account'};
 assert.equal(api.ensure(),false);assert.equal(c.world,null);
 assert.equal(api.releaseFreight(handle,o,{x:15.1,z:-120}),false);
 g.VoidAccount.user=user;assert.equal(api.ensure(),true);assert.notEqual(c.world,old);
 assert.equal(api.freightClear(handle,o),false);
 for(const stale of [154,155]){
  tick(stale);assert.equal(api.freightClear(handle,o),false);
  assert.equal(T.reserveFreightCrossing(c.world,owner(),stale),null);
 }
 tick(200);assert.equal(api.freightClear(handle,o),true);
 assert.equal(T.reserveFreightCrossing(c.world,owner(),200),null);
 assert.equal(api.releaseFreight(handle,owner(),{x:15.1,z:-120}),false);
 assert.equal(api.releaseFreight(handle,o,{x:15.1,z:-119.7}),false);
 api.teardown();assert.equal(api.ensure(),true);
 // Even an unstepped replacement retired by the actual taxi controller must preserve the clock.
 api.teardown();assert.equal(api.ensure(),true);
 for(const stale of [199,200]){
  tick(stale);assert.equal(api.freightClear(handle,o),false);
  assert.equal(T.reserveFreightCrossing(c.world,owner(),stale),null);
 }
 tick(250);assert.equal(api.freightClear(handle,o),true);
 assert.equal(api.releaseFreight(handle,o,{x:15.1,z:-120}),true);
 assert.ok(api.reserveFreight(owner()));
});

for(const revoked of [false,true])test(revoked?'Freight cursor cannot resume a revoked actor after traffic clearance recovers':'bounded Freight approach pauses on stale traffic evidence and retains crossing ownership',()=>{
 const {createDestinationApproach,createDestinationApproachCursor}=require('../void-runner/ncz-npc-destination.js');
 const scope=Object.freeze({from:'industrial',to:'oldtown',lane:'freight-entry:foot',link:'gate:freight-entry:foot'});
 // Synthetic geometry and actor; actual cursor and taxi reservation rules.
 const lane={key:scope.lane,kind:'foot',gate:'freight',mid:[9,-118.5],rect:[5,13,-119,-118],doors:{hi:{id:'door',x:13,z:-118.5}}};
 const gate={axis:'x',shut:false};
 const Q={lane:()=>lane,gate:()=>gate,valid:q=>q===scope.from||q===scope.to,endOf:(g,q)=>q===scope.from?'lo':'hi',beyond:()=>({quarter:scope.to})};
 const entry={x:15.1,z:-119.7,yaw:0};
 const area=Object.freeze({quarter:scope.to,floors:[{x0:9,x1:16,z0:-121,z1:-118}],no:[],obstacles:[],posts:[],roads:[]});
 const areas={get:()=>area,check:p=>({ok:p.z<=entry.z,area:'street',kind:'road'}),areaOf:()=> 'street',groundY:()=>.18};
 const escort={areaOfQuarter:()=> 'street',linkById:()=>({kind:'gate',ends:{street:{ahead:entry}}})};
 const solids=[{id:'door',open:true}];
 const w=T.createTraffic(1,1,'oldtown'),t=w.taxis[0],actor={},rival={};
 Object.assign(t,{x:35,z:-118.5,yaw:-Math.PI/2,speed:0,phase:'parked'});
 let now=100;
 const tick=()=>T.stepWorld(w,.05,null,[],now);
 tick();const token=T.reserveFreightCrossing(w,actor,now);assert.ok(token);
 now=150;tick();
 const clear=()=>T.freightCrossingClear(w,token,actor,now);
 const plan=createDestinationApproach({Q,areas,escort,blocked:()=>false,groundAt:p=>p.expected,crossingClear:clear})(scope,solids);
 assert.ok(plan);
 let pos={x:plan.samples[0].x,y:plan.samples[0].y,z:plan.samples[0].z},writes=0,current=true;
 const cursor=createDestinationApproachCursor({scope,plan,actor,observe:()=>({identity:actor,...pos}),
  isCurrent:(s,a)=>current&&s===scope&&a===actor,
  validateStep:r=>clear()?r.toSample.y:null,
  move:r=>{writes++;pos={...r.target};return true;}});
 assert.ok(cursor);
 for(let i=0;i<300&&pos.x<=13.2;i++)assert.ok(cursor.advance(.08,2));
 assert.ok(pos.x>13.2&&pos.x<14.2);
 const stopped={...pos},count=writes;
 now+=1000;
 assert.equal(clear(),false);
 assert.equal(cursor.advance(.08,2),null);
 assert.deepEqual(pos,stopped);assert.equal(writes,count);
 assert.equal(cursor.status(),'moving');assert.equal(cursor.arrived(),false);
 assert.equal(T.releaseFreightCrossing(w,token,actor,pos),false);
 tick();assert.equal(T.reserveFreightCrossing(w,rival,now),null);
 assert.equal(clear(),true);
 if(revoked){
  // A new traffic tick is not a new actor/mount authorization. Simulate
  // permanent scope revocation while the exact actor still occupies the road.
  current=false;
  assert.equal(cursor.advance(.08,2),null);
  assert.equal(cursor.status(),'invalid');assert.equal(cursor.arrived(),false);
  assert.deepEqual(pos,stopped);assert.equal(writes,count);
  // Even if the caller's scope appears current again, the old cursor is terminal.
  current=true;now+=50;tick();assert.equal(clear(),true);
  assert.equal(cursor.advance(.08,2),null);assert.equal(cursor.arrived(),false);
  assert.deepEqual(pos,stopped);assert.equal(writes,count);
  assert.equal(T.reserveFreightCrossing(w,rival,now),null);
  assert.equal(T.releaseFreightCrossing(w,token,rival,{x:15.1,z:-120}),false);
  assert.equal(T.releaseFreightCrossing(w,token,actor,pos),false);
  // Simulated independently verified safe cleanup, not a renderer attestation.
  pos={x:15.1,y:.18,z:-120};
  assert.equal(T.releaseFreightCrossing(w,token,actor,pos),true);
  assert.ok(T.reserveFreightCrossing(w,rival,now));
  return;
 }
 assert.ok(cursor.advance(.08,2));
 assert.equal(writes,count+1);
 for(let i=0;i<300&&!cursor.arrived();i++)assert.ok(cursor.advance(.08,2));
 assert.equal(cursor.arrived(),true);
 assert.deepEqual(pos,{x:entry.x,y:.18,z:entry.z});
 // Canonical arrival is not sufficient evidence of safe crossing release.
 assert.equal(T.releaseFreightCrossing(w,token,actor,pos),false);
 assert.equal(T.reserveFreightCrossing(w,rival,now),null);
 // Simulate independent physical movement to safe pavement in this fixture only.
 pos={x:15.1,y:.18,z:-120};
 assert.equal(T.releaseFreightCrossing(w,token,actor,pos),true);
 assert.ok(T.reserveFreightCrossing(w,rival,now));
});

for(const chained of [false,true])test(chained?'Freight handoff preserves clock watermark through an unstepped intermediate world':'Freight handoff rejects regressed and duplicate clock observations',()=>{
 const {w:old}=fixture(35,0),{w:next}=fixture(35,0),o=owner();
 T.stepWorld(old,.05,null,[],100);
 const token=T.reserveFreightCrossing(old,o,100);assert.ok(token);
 T.stepWorld(old,.05,null,[],500);assert.equal(T.freightCrossingClear(old,token,o,500),true);
 T.retireFreightTrafficWorld(old);
 assert.equal(T.transferFreightCrossing(old,next,token,o),true);
 let active=next;
 if(chained){
  T.retireFreightTrafficWorld(next);
  active=fixture(35,0).w;
  assert.equal(T.transferFreightCrossing(next,active,token,o),true);
 }
 assert.equal(T.freightCrossingClear(active,token,o,500),false);
 for(const now of [499,500]){
  T.stepWorld(active,.05,null,[],now);
  assert.equal(T.freightCrossingClear(active,token,o,now),false);
  assert.equal(T.reserveFreightCrossing(active,owner(),now),null);
 }
 T.stepWorld(active,.05,null,[],501);
 assert.equal(T.freightCrossingClear(active,token,o,501),true);
 assert.equal(T.releaseFreightCrossing(active,token,o,{x:15.1,z:-119.7}),false);
 assert.equal(T.releaseFreightCrossing(active,token,o,{x:15.1,z:-120}),true);
 assert.ok(T.reserveFreightCrossing(active,owner(),501));
});

test('retained Freight claim denies stale simulation steps before moving taxis or advancing a paid job',()=>{
 const {w,t}=fixture(50,8),o=owner();
 T.stepWorld(w,.05,null,[],100);
 const token=T.reserveFreightCrossing(w,o,100);assert.ok(token);
 w.job={cab:t,phase:'to-dest',charged:true,released:false};
 T.stepWorld(w,.05,null,[],150);
 const snapshot=()=>[t.x,t.z,t.s,t.speed,t.yaw,t.phase,w.job.phase,w.job.charged,w.job.released];
 const baseline=snapshot();
 for(const [dt,now] of [[.05,150],[.05,149],[.05,undefined],[.05,NaN],[.05,Infinity],[NaN,151],[0,151],[-.05,151]]){
  T.stepWorld(w,dt,null,[],now);
  assert.deepEqual(snapshot(),baseline);
  assert.equal(T.freightCrossingClear(w,token,o,150),false);
  assert.equal(T.reserveFreightCrossing(w,owner(),150),null);
 }
 T.stepWorld(w,.05,null,[],151);
 assert.notDeepEqual(snapshot(),baseline);
 assert.equal(w.job.charged,true);
 assert.equal(T.releaseFreightCrossing(w,token,o,{x:15.1,z:-120}),true);
 const released=snapshot();
 T.stepWorld(w,.05,null,[]);
 assert.notDeepEqual(snapshot(),released);
});

for(const interrupted of [false,true])test(interrupted?'interrupted paid Old Town taxi ride refunds once while retaining Freight ownership':'paid Old Town taxi ride completes without consuming the independent Freight claim',()=>{
 const w=T.createTraffic(1,1,'oldtown'),s={location:'earth',credits:100,story:{flags:{}}},o=owner();
 let now=100;
 const tick=()=>T.stepWorld(w,.1,null,[],now+=100);
 tick();
 const token=T.reserveFreightCrossing(w,o,now);assert.ok(token);
 const called=T.hail(w,s,{x:46,z:-116},'main');
 assert.equal(called.ok,true);
 assert.ok(called.fare>0);
 assert.equal(s.credits,100);
 for(let i=0;i<2000&&w.job.phase!=='waiting';i++)tick();
 assert.equal(w.job.phase,'waiting');
 const boarded=T.board(w,s);assert.equal(boarded.ok,true);
 assert.equal(boarded.paid,called.fare);
 assert.equal(s.credits,100-called.fare);
 assert.equal(s.story.flags[T.FLAG],'main:'+called.fare);
 tick();
 const job=w.job,cab=job.cab;
 const snapshot=()=>[cab.x,cab.z,cab.s,cab.speed,cab.phase,job.phase,job.charged,job.released,s.credits,s.story.flags[T.FLAG]];
 const paidSnapshot=snapshot();
 for(const stamp of [now,now-1,undefined]){
  T.stepWorld(w,.1,null,[],stamp);
  assert.deepEqual(snapshot(),paidSnapshot);
  assert.equal(T.reserveFreightCrossing(w,owner(),now),null);
 }
 tick();
 assert.notDeepEqual(snapshot(),paidSnapshot);
 assert.equal(s.credits,100-called.fare);
 assert.equal(s.story.flags[T.FLAG],'main:'+called.fare);
 if(interrupted){
  T.retireFreightTrafficWorld(w);
  assert.equal(T.recover(s),called.fare);
  assert.equal(T.recover(s),0);
  assert.equal(s.credits,100);
  assert.equal(s.story.flags[T.FLAG],undefined);
  assert.equal(T.releaseFreightCrossing(w,token,owner(),{x:15.1,z:-120}),false);
 }else{
  for(let i=0;i<2000&&w.job.phase!=='arrived';i++)tick();
  assert.equal(w.job.phase,'arrived');
  assert.equal(T.exitRide(w,s).ok,true);
  assert.equal(s.credits,100-called.fare);
  assert.equal(s.story.flags[T.FLAG],undefined);
  assert.equal(T.recover(s),0);
  assert.equal(T.reserveFreightCrossing(w,owner(),now),null);
 }
 assert.equal(T.releaseFreightCrossing(w,token,o,{x:14.2,z:-118.5}),false);
 assert.equal(T.releaseFreightCrossing(w,token,o,{x:15.1,z:-120}),true);
});


for(const interrupted of [false,true])test(interrupted?'taxi checkpoint return failure refunds once without releasing retained Freight claim':'paid taxi round trip through Customs preserves Freight ownership across quarter replacement',async()=>{
 const fs=require('node:fs'),vm=require('node:vm'),Q=require('../void-runner/ncz-quarters.js');
 const src=fs.readFileSync(require.resolve('../void-runner/road-taxi.js'),'utf8');
 const engine={scenes:[]},newScene=()=>{const sc={isDisposed:false,getEngine:()=>engine};engine.scenes.push(sc);return sc;};
 const user={uid:'test-account'},session={location:'earth',credits:100,story:{flags:{}}},g={VoidAccount:{user},VoidGraphics:{quality:'low'}};
 const c={R:T,Q,globalThis:g,state:session,world:null,own:[],signTex:null,mats:null,van:null,visual:{},exitDoor:null,crossing:false,walkingLocation:{interactions:[]},inCity:()=>true,scene:()=>c.sc,quarterNow:()=>c.quarter,quarter:'oldtown',sc:newScene(),makeMats:()=>({own:[]}),buildCab:()=>({root:{dispose(){},isDisposed:()=>false,getScene:()=>c.sc}}),disposeCab:()=>{},performance:{now:()=>c.now},now:100,mode:'walking',look:{yaw:0,pitch:0},walker:{},clearInput(){},walkingKeys:new Set(),paint(){},save(){},hud(){},gates:()=>({doors:{secure(){}}}),announce(){},console};
 vm.createContext(c);
 const extract=(a,b)=>{const start=src.indexOf(a),end=src.indexOf(b,start);assert.ok(start>=0&&end>start);return src.slice(start,end);};
 vm.runInContext(extract(' let freightClaim=null;',' function context(){'),c);
 vm.runInContext(extract(' function placeRider(){',' function hail(destId){'),c);
 vm.runInContext(extract(' const riderIn=',' async function returnFrom('),c);
 vm.runInContext(extract(' function freightTickTime(){',' const taxiUpdate=update;'),c);
 const api=vm.runInContext('({ensure,cross,reserveFreight,freightClear,releaseFreight,freightTickTime})',c);
 let rides=0,afterCalls=0;
 g.VoidGateTransit={ride:async req=>{
  rides++;assert.equal(req.lane,'customs:bay');assert.equal(req.from,c.quarter);
  assert.equal(c.crossing,true);assert.equal(api.freightClear(handle,o),false);
  if(interrupted&&rides===2)return false;
  c.quarter=req.to.quarter;c.sc=newScene();
  await req.after();afterCalls++;return true;
 }};
 assert.equal(api.ensure(),true);
 const tick=()=>{c.now+=100;T.stepWorld(c.world,.1,null,[],api.freightTickTime());};
 tick();const o=owner(),handle=api.reserveFreight(o);assert.ok(handle);
 const ride=async (at,dest)=>{
  const called=T.hail(c.world,session,at,dest);assert.equal(called.ok,true);assert.ok(called.fare>0);
  for(let i=0;i<2000&&c.world.job.phase!=='waiting';i++)tick();
  assert.equal(c.world.job.phase,'waiting');assert.equal(T.board(c.world,session).ok,true);c.mode='road-taxi';
  for(let i=0;i<2000&&c.world.job.phase!=='in-bay';i++)tick();
  assert.equal(c.world.job.phase,'in-bay');return called.fare;
 };
 const outFare=await ride({x:46,z:-116},'passage'),old=c.world,oldTick=c.now;
 assert.equal(session.credits,100-outFare);assert.equal(api.freightClear(handle,o),true);
 await api.cross();assert.equal(c.quarter,'port');assert.notEqual(c.world,old);assert.equal(c.world.job.charged,true);
 assert.equal(session.story.flags[T.FLAG],'passage:'+outFare);assert.equal(api.freightClear(handle,o),false);
 const finish=()=>{for(let i=0;i<2000&&c.world.job.phase!=='arrived';i++)tick();assert.equal(T.exitRide(c.world,session).ok,true);c.mode='walking';};
 finish();assert.equal(session.credits,100-outFare);assert.equal(session.story.flags[T.FLAG],undefined);
 const backFare=await ride({x:42,z:-101},'main');assert.equal(session.credits,100-outFare-backFare);
 const portNow=c.now;
 await api.cross();assert.equal(rides,2);assert.equal(c.crossing,false);
 if(interrupted){
  assert.equal(afterCalls,1);assert.equal(c.quarter,'port');assert.equal(c.mode,'walking');
  assert.equal(session.credits,100-outFare);assert.equal(session.story.flags[T.FLAG],undefined);assert.equal(T.recover(session),0);
  assert.equal(api.freightClear(handle,o),false);assert.equal(api.releaseFreight(handle,owner(),{x:15.1,z:-120}),false);
 }else{
  assert.equal(afterCalls,2);assert.equal(c.quarter,'oldtown');assert.notEqual(c.world,old);assert.equal(c.world.job.charged,true);
  assert.equal(session.story.flags[T.FLAG],'main:'+backFare);assert.equal(api.freightClear(handle,o),false);
  c.now=oldTick;T.stepWorld(c.world,.1,null,[],api.freightTickTime());assert.equal(api.freightClear(handle,o),false);
  assert.equal(api.reserveFreight(owner()),null);c.now=portNow;tick();assert.equal(api.freightClear(handle,o),true);
  finish();assert.equal(session.credits,100-outFare-backFare);assert.equal(session.story.flags[T.FLAG],undefined);assert.equal(T.recover(session),0);
 }
 assert.equal(api.releaseFreight(handle,o,{x:15.1,z:-119.7}),false);
 assert.equal(api.releaseFreight(handle,o,{x:15.1,z:-120}),true);
});

for(const retained of [false,true])test(retained?'same-quarter taxi scene replacement preserves a paid ride and retained Freight ownership':'same-quarter taxi scene replacement preserves an ordinary paid ride',()=>{
 const fs=require('node:fs'),src=fs.readFileSync(require.resolve('../void-runner/road-taxi.js'),'utf8');
 const engine={scenes:[]},newScene=()=>{const sc={isDisposed:false,getEngine:()=>engine};engine.scenes.push(sc);return sc;};
 const user={uid:'test-account'},session={location:'earth',credits:100,story:{flags:{}}},g={VoidAccount:{user},VoidGraphics:{quality:'low'}};
 const c={R:T,globalThis:g,state:session,world:null,own:[],signTex:null,mats:null,van:null,visual:{},exitDoor:null,crossing:false,walkingLocation:{interactions:[]},inCity:()=>true,scene:()=>c.sc,quarterNow:()=> 'oldtown',sc:newScene(),makeMats:()=>({own:[]}),buildCab:sc=>({root:{disposed:false,dispose(){this.disposed=true;},isDisposed(){return this.disposed;},getScene:()=>sc}}),disposeCab:mesh=>mesh?.root?.dispose(),performance:{now:()=>c.now},now:100,mode:'walking',walker:{x:46,z:-116},update(){},upgrade:false,shutters(){},placeRider(){},syncBoard(){},paint(){},status:()=>null,setHudHidden(){},chip:{},announce(){},save(){},hud(){},navigator:{},prevA:false,look:{yaw:0}};
 const extract=(a,b)=>{const start=src.indexOf(a),end=src.indexOf(b,start);assert.ok(start>=0&&end>start);return src.slice(start,end);};
 // Include the actual sticky-exit helper and exact job view used by update, not a no-op stub.
 const body=extract(' let freightClaim=null;',' function context(){')+extract(' let pendingEscortExit=null;',' function paint(')+extract(' const escortJob=R.createEscortJobView(',' globalThis.VoidRoadTaxi=')+extract(' function freightTickTime(){',' const taxiDraw=draw;');
 const api=Function(...Object.keys(c),body+'\nreturn {ensure,reserveFreight,freightClear,releaseFreight,tick:dt=>update(dt),getWorld:()=>world,setMode:v=>{mode=v;}};')(...Object.values(c));
 const tick=()=>{c.now+=100;api.tick(.1);};
 assert.equal(api.ensure(),true);tick();const w=api.getWorld(),o=owner(),handle=retained?api.reserveFreight(o):null;
 if(retained)assert.ok(handle);
 const called=T.hail(w,session,{x:46,z:-116},'main');assert.equal(called.ok,true);assert.ok(called.fare>0);
 for(let i=0;i<2000&&w.job.phase!=='waiting';i++)tick();
 assert.equal(w.job.phase,'waiting');assert.equal(T.board(w,session).ok,true);api.setMode('road-taxi');tick();
 const job=w.job,cab=job.cab,oldRoots=w.taxis.map(t=>t.mesh.root),oldScene=c.sc,stamp=c.now;
 const position=[cab.x,cab.z,cab.s,cab.speed];
 assert.equal(session.credits,100-called.fare);assert.equal(session.story.flags[T.FLAG],'main:'+called.fare);
 if(retained)assert.equal(api.freightClear(handle,o),true);
 // Same quarter and live old scene, so disposal-only visual checks do not find the stale roots.
 c.sc=newScene();api.tick(.1);
 assert.equal(api.getWorld(),w);assert.equal(w.job,job);assert.equal(job.cab,cab);
 assert.ok(oldRoots.every(root=>root.isDisposed()));assert.equal(oldScene.isDisposed,false);
 assert.ok(w.taxis.every(t=>t.mesh.root.getScene()===c.sc&&!t.mesh.root.isDisposed()));
 assert.equal(session.credits,100-called.fare);assert.equal(session.story.flags[T.FLAG],'main:'+called.fare);
 if(retained){
  assert.equal(c.now,stamp);assert.deepEqual([cab.x,cab.z,cab.s,cab.speed],position);
  assert.equal(api.freightClear(handle,o),false);assert.equal(api.reserveFreight(owner()),null);
 }
 tick();
 if(retained){assert.equal(api.freightClear(handle,o),true);assert.equal(api.releaseFreight(handle,owner(),{x:15.1,z:-120}),false);}
 for(let i=0;i<2000&&w.job.phase!=='arrived';i++)tick();
 assert.equal(w.job.phase,'arrived');assert.equal(T.exitRide(w,session).ok,true);
 assert.equal(session.credits,100-called.fare);assert.equal(session.story.flags[T.FLAG],undefined);assert.equal(T.recover(session),0);
 if(retained){assert.equal(api.reserveFreight(owner()),null);assert.equal(api.releaseFreight(handle,o,{x:15.1,z:-119.7}),false);assert.equal(api.releaseFreight(handle,o,{x:15.1,z:-120}),true);}
});


test('bound destination traffic accepts only explicit scoped frames and rejects the legacy clock',()=>{
 const {w,t}=fixture(50,8),o=owner(),scope=Object.freeze({quarter:'oldtown',account:'a',session:{},scene:{isDisposed:false}});
 const feed=X.createScopedPedestrians(scope,s=>s===scope),bound=T.bindScopedTraffic(w,scope,feed);
 assert.ok(bound);assert.equal(T.bindScopedTraffic(w,scope,feed),null);
 const pos=()=>[t.x,t.z,t.s,t.speed],start=pos();
 T.stepWorld(w,.05,null,[],100);assert.deepEqual(pos(),start);
 assert.equal(bound.step(.05,null,100),false);assert.deepEqual(pos(),start);
 assert.equal(feed.publishFrame(scope,100,[]),true);
 assert.equal(bound.step(.05,null,100),false);assert.deepEqual(pos(),start);
 assert.equal(feed.publishFrame(scope,101,[]),true);
 assert.equal(bound.step(.05,null,101),true);assert.notDeepEqual(pos(),start);
 const token=T.reserveFreightCrossing(w,o,101);assert.ok(token);
 assert.equal(feed.publishFrame(scope,102,[]),true);
 assert.equal(bound.step(.05,null,102),true);
 assert.equal(T.freightCrossingClear(w,token,o,102),true);
 const stopped=pos();T.stepWorld(w,.05,null,[],103);
 assert.deepEqual(pos(),stopped);assert.equal(T.freightCrossingClear(w,token,o,102),false);
 assert.equal(bound.step(.05,null,103),false);assert.deepEqual(pos(),stopped);
 assert.equal(feed.publishFrame(scope,104,[]),true);
 assert.equal(bound.step(.05,null,104),true);assert.equal(T.freightCrossingClear(w,token,o,104),true);
 assert.equal(feed.mark(scope,'late',64,-58.5,104),true);
 assert.equal(T.freightCrossingClear(w,token,o,104),false);
 assert.equal(T.reserveFreightCrossing(w,owner(),104),null);
 assert.equal(T.releaseFreightCrossing(w,token,o,{x:15.1,z:-120}),true);
});

test('bound destination traffic keeps a paid trip and exact claim through missing frames and producer revocation',()=>{
 const w=T.createTraffic(1,1,'oldtown'),s={location:'earth',credits:100,story:{flags:{}}},o=owner();
 const scope=Object.freeze({quarter:'oldtown',account:'a',session:s,scene:{isDisposed:false}});
 let current=true,now=0;
 const feed=X.createScopedPedestrians(scope,()=>current),bound=T.bindScopedTraffic(w,scope,feed);assert.ok(bound);
 const tick=()=>{now+=100;assert.equal(feed.publishFrame(scope,now,[]),true,'publish '+now);assert.equal(bound.step(.1,null,now),true,'step '+now);};
 tick();const token=T.reserveFreightCrossing(w,o,now);assert.ok(token);
 const called=T.hail(w,s,{x:46,z:-116},'main');assert.equal(called.ok,true);
 for(let i=0;i<2000&&w.job.phase!=='waiting';i++)tick();
 assert.equal(w.job.phase,'waiting');assert.equal(T.board(w,s).ok,true);tick();
 const job=w.job,cab=job.cab,snapshot=()=>[cab.x,cab.z,cab.s,cab.speed,job.phase,s.credits,s.story.flags[T.FLAG]];
 const paid=snapshot();now+=100;assert.equal(bound.step(.1,null,now),false);
 assert.deepEqual(snapshot(),paid);assert.equal(T.freightCrossingClear(w,token,o,now),false);
 tick();assert.notDeepEqual(snapshot(),paid);assert.equal(s.credits,100-called.fare);
 for(let i=0;i<2000&&job.phase!=='arrived';i++)tick();
 assert.equal(job.phase,'arrived');assert.equal(T.exitRide(w,s).ok,true);
 assert.equal(s.credits,100-called.fare);assert.equal(T.recover(s),0);
 // Exit changes live cab state, so a new observation is needed before clearance.
 tick();
 assert.equal(T.freightCrossingClear(w,token,o,now),true,'fresh clearance after paid exit');
 current=false;assert.equal(T.freightCrossingClear(w,token,o,now),false);
 current=true;now+=100;assert.equal(feed.publishFrame(scope,now,[]),false);
 assert.equal(bound.step(.1,null,now),false);assert.equal(T.reserveFreightCrossing(w,owner(),now),null);
 assert.equal(T.releaseFreightCrossing(w,token,owner(),{x:15.1,z:-120}),false);
 assert.equal(T.releaseFreightCrossing(w,token,o,{x:14.2,z:-118.5}),false);
 assert.equal(T.releaseFreightCrossing(w,token,o,{x:15.1,z:-120}),true);
});

test('bound destination traffic aborts reentrant producer access without a second simulation step',()=>{
 const {w,t}=fixture(50,8),scope=Object.freeze({quarter:'oldtown',account:'a',session:{},scene:{isDisposed:false}});
 let reenter=false,bound,nested;
 const feed=X.createScopedPedestrians(scope,()=>{
  if(reenter){nested=bound.step(.05,null,200);T.stepWorld(w,.05,null,[],200);}
  return true;
 });
 bound=T.bindScopedTraffic(w,scope,feed);assert.ok(bound);
 assert.equal(feed.publishFrame(scope,100,[]),true);assert.equal(bound.step(.05,null,100),true);
 const o=owner(),token=T.reserveFreightCrossing(w,o,100);assert.ok(token);
 assert.equal(feed.publishFrame(scope,200,[]),true);
 const pos=[t.x,t.z,t.s,t.speed];reenter=true;
 assert.equal(bound.step(.05,null,200),false);assert.equal(nested,false);
 assert.deepEqual([t.x,t.z,t.s,t.speed],pos);
 reenter=false;assert.equal(T.freightCrossingClear(w,token,o,200),false);
 assert.equal(bound.step(.05,null,200),false);
 assert.equal(feed.publishFrame(scope,201,[]),true);assert.equal(bound.step(.05,null,201),true);
 assert.equal(T.freightCrossingClear(w,token,o,201),true);
});


test('bound destination traffic revalidates the exact frame after player observation access',()=>{
 for(const action of ['close','mark','publish']){
  const {w,t}=fixture(50,8),scope=Object.freeze({quarter:'oldtown',account:'a',session:{},scene:{isDisposed:false}});
  const feed=X.createScopedPedestrians(scope,()=>true),bound=T.bindScopedTraffic(w,scope,feed),o=owner();
  assert.ok(bound);assert.equal(feed.publishFrame(scope,100,[]),true);assert.equal(bound.step(.05,null,100),true);
  const token=T.reserveFreightCrossing(w,o,100);assert.ok(token);
  assert.equal(feed.publishFrame(scope,200,[]),true);
  const pos=()=>[t.x,t.z,t.s,t.speed],start=pos();
  let altered=false;
  const player={get x(){
   if(action==='close')altered=feed.close(scope);
   else if(action==='mark')altered=feed.mark(scope,'late',60,-58.5,200);
   else altered=feed.publishFrame(scope,201,[]);
   return 1000;
  },z:1000};
  const admitted=bound.step(.05,player,200);
  assert.equal(altered,true);assert.equal(admitted,false);assert.deepEqual(pos(),start);
  assert.equal(T.freightCrossingClear(w,token,o,200),false);
  assert.equal(T.reserveFreightCrossing(w,owner(),200),null);
  if(action!=='close'){
   assert.equal(feed.publishFrame(scope,202,[]),true);
   assert.equal(bound.step(.05,null,202),true);
   assert.equal(T.freightCrossingClear(w,token,o,202),true);
  }
  assert.equal(T.releaseFreightCrossing(w,token,owner(),{x:15.1,z:-120}),false);
  assert.equal(T.releaseFreightCrossing(w,token,o,{x:15.1,z:-120}),true);
 }
});


test('bound destination traffic uses opaque completed-frame identity for reserve and clearance',()=>{
 const {w}=fixture(50,8),o=owner(),scope=Object.freeze({quarter:'oldtown',account:'a',session:{},scene:{isDisposed:false}});
 let current=true;
 const feed=X.createScopedPedestrians(scope,()=>current),bound=T.bindScopedTraffic(w,scope,feed);
 assert.ok(bound);assert.equal(bound.completedFrame(),null);
 assert.equal(bound.reserve({},o),null);
 const tick=t=>{assert.equal(feed.publishFrame(scope,t,[]),true);assert.equal(bound.step(.05,null,t),true);const f=bound.completedFrame();assert.ok(f);assert.ok(Object.isFrozen(f));return f;};
 const f1=tick(100);
 assert.equal(bound.completedFrame(),f1);
 const other=T.createTraffic(1,1,'oldtown'),otherFeed=X.createScopedPedestrians(scope,()=>true),otherBound=T.bindScopedTraffic(other,scope,otherFeed);
 assert.ok(otherBound);assert.equal(otherFeed.publishFrame(scope,100,[]),true);assert.equal(otherBound.step(.05,null,100),true);
 assert.equal(bound.reserve(otherBound.completedFrame(),o),null);
 assert.equal(bound.reserve({...f1},o),null);
 const claim=bound.reserve(f1,o);assert.ok(claim);
 assert.equal(bound.clear(f1,claim,o),false);
 const f2=tick(200);
 assert.notEqual(f2,f1);assert.equal(bound.reserve(f1,owner()),null);
 assert.equal(bound.clear(f1,claim,o),false);
 assert.equal(bound.clear(f2,claim,owner()),false);
 assert.equal(bound.clear(f2,claim,o),true);
 assert.equal(feed.mark(scope,'late',64,-58.5,200),true);
 assert.equal(bound.completedFrame(),null);assert.equal(bound.clear(f2,claim,o),false);
 const f3=tick(201);assert.equal(bound.clear(f3,claim,o),true);
 current=false;assert.equal(bound.completedFrame(),null);assert.equal(bound.clear(f3,claim,o),false);
 assert.equal(T.releaseFreightCrossing(w,claim,owner(),{x:15.1,z:-120}),false);
 assert.equal(T.releaseFreightCrossing(w,claim,o,{x:15.1,z:-120}),true);
});
