'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {createDestinationApproach,createDestinationApproachCursor}=require('../void-runner/ncz-npc-destination.js');
// Controlled synthetic geometry: exercises the real preflight and cursor,
// not Babylon, traffic reservation, renderer authorization or publication.
function fixture(){
 const scope=Object.freeze({from:'a',to:'b',lane:'gate:foot',link:'gate:gate:foot'});
 const lane={key:scope.lane,kind:'foot',gate:'g',mid:[0,0],rect:[-1,1,-.5,.5],doors:{hi:{id:'door',x:1,z:0}}};
 const gate={axis:'x',shut:false};
 const Q={lane:()=>lane,gate:()=>gate,valid:q=>q==='a'||q==='b',endOf:(g,q)=>q==='a'?'lo':'hi',beyond:()=>({quarter:'b'})};
 const entry={x:1.25,z:0,yaw:0};
 // The production area registry returns a stable authored area object.
 const streetArea=Object.freeze({quarter:'b'});
 const areas={get:()=>streetArea,check:p=>({ok:p.x>1,area:'street'}),areaOf:()=> 'street',groundY:()=>.18};
 const escort={areaOfQuarter:()=> 'street',linkById:()=>({kind:'gate',ends:{street:{ahead:entry}}})};
 const solids=[{id:'door',open:true}];
 const plan=createDestinationApproach({Q,areas,escort,blocked:()=>false,groundAt:p=>p.expected})(scope,solids);
 assert.ok(plan);
 const actor={},state={position:{x:0,y:.035,z:0},current:true,writes:0,valid:true};
 const args={scope,plan,actor,observe:()=>({identity:actor,...state.position}),
  isCurrent:(s,a)=>s===scope&&a===actor&&state.current,
  validateStep:r=>state.valid?(r.point.x>1?.18:.035):null,
  move:r=>{state.writes++;state.position={...r.target};return true;}};
 return {scope,plan,actor,state,args,entry,lane,gate};
}
test('cursor accepts only the exact issued plan, scope and starting actor',()=>{
 const f=fixture();
 assert.ok(createDestinationApproachCursor(f.args));
 assert.equal(createDestinationApproachCursor({...f.args,plan:{...f.plan}}),null);
 assert.equal(createDestinationApproachCursor({...f.args,scope:Object.freeze({...f.scope})}),null);
 assert.equal(createDestinationApproachCursor({...f.args,actor:{}}),null);
 f.state.position.x=.01;assert.equal(createDestinationApproachCursor(f.args),null);
});
test('cursor traverses all samples without skipping or exceeding frame budget',()=>{
 const f=fixture(),c=createDestinationApproachCursor(f.args);
 let i=0;
 while(!c.arrived()&&i++<200){
  const before={...f.state.position},p=c.advance(.016,100);
  assert.ok(p);assert.ok(Math.hypot(p.x-before.x,p.z-before.z)<=.032001);
 }
 assert.equal(c.arrived(),true);assert.equal(f.state.position.x,f.entry.x);
 assert.equal(f.state.position.z,f.entry.z);assert.equal(c.advance(1,2),null);
 assert.equal(c.status(),'at-end');
});
test('large frame is capped and a denied live segment does not advance',()=>{
 const f=fixture(),c=createDestinationApproachCursor(f.args);
 f.state.valid=false;assert.equal(c.advance(10,100),null);assert.equal(f.state.writes,0);
 f.state.valid=true;assert.ok(c.advance(10,100));assert.ok(f.state.position.x<=.100001);
});
test('revocation during segment validation prevents the write',()=>{
 const f=fixture(),c=createDestinationApproachCursor({...f.args,validateStep:()=>{f.state.current=false;return .035;}});
 assert.equal(c.advance(.08,2),null);assert.equal(f.state.writes,0);assert.equal(c.status(),'invalid');
});
test('external displacement invalidates rather than snapping the actor',()=>{
 const f=fixture(),c=createDestinationApproachCursor(f.args);
 f.state.position.x=.01;assert.equal(c.advance(.08,2),null);
 assert.equal(f.state.writes,0);assert.equal(c.status(),'invalid');
});
test('ambiguous movement callback cannot retry or claim arrival',()=>{
 const f=fixture(),c=createDestinationApproachCursor({...f.args,move:r=>{f.args.move(r);return false;}});
 assert.equal(c.advance(.08,2),null);assert.equal(c.status(),'invalid');
 assert.equal(c.advance(.08,2),null);assert.equal(c.arrived(),false);assert.equal(f.state.writes,1);
});
test('callback reentrancy cannot consume another segment',()=>{
 const f=fixture();let c;
 c=createDestinationApproachCursor({...f.args,validateStep:r=>{assert.equal(c.advance(.08,2),null);assert.equal(c.arrived(),false);return f.args.validateStep(r);}});
 assert.ok(c.advance(.08,2));assert.equal(f.state.writes,1);
});
test('arrival is not reported after the exact actor loses ownership',()=>{
 const f=fixture(),c=createDestinationApproachCursor(f.args);
 for(let i=0;i<100&&c.status()==='moving';i++)assert.ok(c.advance(.08,2));
 assert.equal(c.arrived(),true);f.state.current=false;assert.equal(c.arrived(),false);assert.equal(c.status(),'invalid');
});

// Renderer integration contract: a partial step across a surface boundary
// carries both immutable sample classes and the exact observed prior point.
test('cursor passes both surface classes for every bounded boundary step',()=>{
 const f=fixture(),requests=[],writes=[];
 const c=createDestinationApproachCursor({...f.args,
  validateStep:r=>{requests.push(r);return f.args.validateStep(r);},
  move:r=>{writes.push(r);return f.args.move(r);}
 });
 for(let i=0;i<200&&!c.arrived();i++)assert.ok(c.advance(.016,2));
 assert.equal(c.arrived(),true);
 const boundary=requests.filter(r=>r.fromSample.kind!==r.toSample.kind);
 assert.ok(boundary.length>1);
 for(const r of boundary){
  assert.equal(r.fromSample.kind,'lane');assert.equal(r.toSample.kind,'walk');
  assert.equal(r.scope,f.scope);assert.equal(r.actor,f.actor);
  assert.ok(Object.isFrozen(r)&&Object.isFrozen(r.from)&&Object.isFrozen(r.point));
  assert.ok(Object.isFrozen(r.fromSample)&&Object.isFrozen(r.toSample));
  assert.ok(Math.hypot(r.point.x-r.from.x,r.point.z-r.from.z)<=.032001);
 }
 assert.equal(requests.length,writes.length);
 for(let i=0;i<writes.length;i++){
  assert.equal(writes[i].from,requests[i].from);
  assert.equal(writes[i].point,requests[i].point);
  if(i)assert.equal(writes[i].from,writes[i-1].target);
 }
});
test('cursor denies a height outside the sampled envelope without writing or skipping',()=>{
 const f=fixture();let height=.3;
 const c=createDestinationApproachCursor({...f.args,validateStep:()=>height});
 for(const bad of [.3,-.1,NaN,Infinity,null,Promise.resolve(.035)]){
  height=bad;assert.equal(c.advance(.016,2),null);
  assert.equal(f.state.writes,0);assert.equal(c.status(),'moving');
 }
 height=.035;assert.ok(c.advance(.016,2));
 assert.equal(f.state.writes,1);assert.ok(f.state.position.x<=.032001);
});
test('cursor refuses to publish arrival if the final write replaces the observed actor',()=>{
 const f=fixture();let identity=f.actor;
 const c=createDestinationApproachCursor({...f.args,
  observe:()=>({identity,...f.state.position}),
  move:r=>{const ok=f.args.move(r);if(r.target.x===f.entry.x)identity={};return ok;}
 });
 for(let i=0;i<200&&c.status()==='moving';i++)c.advance(.016,2);
 assert.equal(c.status(),'invalid');assert.equal(c.arrived(),false);
 const count=f.state.writes;
 assert.equal(c.advance(.016,2),null);assert.equal(f.state.writes,count);
});


// Controlled dual-scene geometry fixtures: validate exact physical membership
// and stable query identity, not a Babylon or live traffic integration test.
function dualGroundFixture(scope=Object.freeze({from:'a',to:'b',lane:'gate:foot',link:'gate:gate:foot'})){
 const engine={scenes:[]};
 const makeScene=()=>({isDisposed:false,getEngine:()=>engine,meshes:[]});
 const gateScene=makeScene(),streetScene=makeScene();engine.scenes.push(gateScene,streetScene);
 const makeFloor=(scene,y)=>{
  const mesh={getScene:()=>scene,isDisposed:()=>false,isEnabled:()=>true,
   computeWorldMatrix(){},hit:()=>({hit:true,pickedMesh:mesh,pickedPoint:{y}})};
  scene.meshes.push(mesh);return mesh;
 };
 const laneFloor=makeFloor(gateScene,.035),streetFloor=makeFloor(streetScene,.18);
 const B={Vector3:class{constructor(x,y,z){Object.assign(this,{x,y,z});}},
  Ray:class{constructor(origin){this.origin=origin;}intersectsMesh(mesh){return mesh.hit(this.origin);}}};
 const gate={quarter:'b',laneFloor},street={quarter:'b',streetFloors:Object.freeze([streetFloor])};
 const args={B,scope,gateScene,streetScene,gate,street,isCurrent:()=>true};
 const ground=require('../void-runner/ncz-npc-destination.js').createDestinationGround;
 const probe={scope,point:{x:1,z:2},kind:'walk'};
 return {args,ground,probe,engine,gateScene,streetScene,streetFloor,laneFloor,street};
}
test('dual-scene ground refuses an engine-detached gate or street before and during the ray',()=>{
 for(const which of ['gateScene','streetScene']){
  const f=dualGroundFixture(),ground=f.ground(f.args),remove=()=>{f.engine.scenes=f.engine.scenes.filter(s=>s!==f[which]);};
  assert.equal(ground(f.probe),.18);
  remove();assert.equal(ground(f.probe),null);
  f.engine.scenes.push(f[which]);assert.equal(ground(f.probe),.18);
  const original=f.streetFloor.hit;f.streetFloor.hit=()=>{remove();return original();};
  assert.equal(ground(f.probe),null);
 }
});
test('dual-scene ground refuses duplicate physical floor membership',()=>{
 const f=dualGroundFixture();
 f.street.streetFloors=Object.freeze([f.streetFloor,f.streetFloor]);
 assert.equal(f.ground(f.args)(f.probe),null);
});
test('dual-scene ground refuses a query replaced during ownership check or ray',()=>{
 for(const mutate of [p=>{p.point.x+=.1;},p=>{p.point={...p.point};},p=>{p.kind='lane';}]){
  const f=dualGroundFixture(),original=f.streetFloor.hit,ground=f.ground(f.args);
  assert.equal(ground(f.probe),.18);
  f.streetFloor.hit=()=>{mutate(f.probe);return original();};
  assert.equal(ground(f.probe),null);
  const next=dualGroundFixture();
  let checks=0;
  const check=next.ground({...next.args,isCurrent:()=>{if(++checks===1)mutate(next.probe);return true;}});
  assert.equal(check(next.probe),null);
 }
});
test('dual-scene ground preserves exact lane and street hits and rejects invalid scope',()=>{
 const f=dualGroundFixture(),ground=f.ground(f.args);
 assert.equal(ground(f.probe),.18);
 assert.equal(ground({...f.probe,kind:'lane'}),.035);
 assert.equal(ground({...f.probe,scope:{...f.probe.scope}}),null);
 assert.equal(ground({...f.probe,point:{x:NaN,z:2}}),null);
});

 // Compose the issued bounded cursor with exact dual-scene ground evidence.
 // Synthetic ray geometry only; no live traffic or renderer authorization.
 for(const detached of ['gateScene','streetScene'])test('cursor pauses on late '+detached+' detachment during a physical boundary step',()=>{
  const f=fixture(),g=dualGroundFixture(f.scope);
  const ground=g.ground(g.args),surface=p=>p.x>1?'walk':'lane';
  const originalLane=g.laneFloor.hit,originalStreet=g.streetFloor.hit;
  g.laneFloor.hit=p=>p.x<=1?originalLane():{hit:false};
  g.streetFloor.hit=p=>p.x>1?originalStreet():{hit:false};
  let inject=false,detachedOnce=false,deniedRequest=null,lastRequest=null;
  const streetHit=g.streetFloor.hit;
  g.streetFloor.hit=p=>{
   const hit=streetHit(p);
   if(inject&&hit.hit&&!detachedOnce){
    detachedOnce=true;g.engine.scenes=g.engine.scenes.filter(s=>s!==g[detached]);
   }
   return hit;
  };
  const c=createDestinationApproachCursor({...f.args,validateStep:r=>{
   lastRequest=r;
   const start=ground({scope:r.scope,point:r.from,kind:surface(r.from)});
   if(start===null||Math.abs(start-r.from.y)>1e-6)return null;
   return ground({scope:r.scope,point:r.point,kind:surface(r.point)});
  }});
  assert.ok(c);
  for(let i=0;i<200&&f.state.position.x<=1;i++){
   const before={...f.state.position},count=f.state.writes;
   inject=true;
   const result=c.advance(.016,2);
   if(detachedOnce){
    deniedRequest=lastRequest;
    assert.equal(result,null);assert.equal(f.state.writes,count);
    assert.deepEqual(f.state.position,before);break;
   }
   assert.ok(result);
  }
  assert.equal(detachedOnce,true);
  assert.ok(deniedRequest&&deniedRequest.from.x<=1&&deniedRequest.point.x>1);
  assert.equal(c.status(),'moving');assert.equal(c.arrived(),false);
  const count=f.state.writes;
  assert.equal(c.advance(.016,2),null);assert.equal(f.state.writes,count);
  g.engine.scenes.push(g[detached]);inject=false;
  assert.ok(c.advance(.016,2));assert.equal(f.state.writes,count+1);
  assert.deepEqual(lastRequest.point,deniedRequest.point);
  assert.equal(lastRequest.from,deniedRequest.from);
  for(let i=0;i<200&&!c.arrived();i++)assert.ok(c.advance(.016,2));
  assert.equal(c.arrived(),true);assert.equal(f.state.position.x,f.entry.x);
 });

test('cursor rejects a starting position changed by the final scope check',()=>{
 const f=fixture();let checks=0;
 const c=createDestinationApproachCursor({...f.args,isCurrent:()=>{if(++checks===2)f.state.position.x=.02;return true;}});
 assert.equal(c,null);assert.equal(f.state.writes,0);
});
test('cursor refuses a stale write when final scope check displaces its actor',()=>{
 const f=fixture();let armed=false,checks=0;
 const c=createDestinationApproachCursor({...f.args,validateStep:r=>{armed=true;return f.args.validateStep(r);},
  isCurrent:()=>{if(armed&&++checks===2)f.state.position.x=.02;return true;}});
 assert.ok(c);assert.equal(c.advance(.08,2),null);assert.equal(f.state.writes,0);
 assert.equal(f.state.position.x,.02);assert.equal(c.status(),'invalid');
 assert.equal(c.advance(.08,2),null);assert.equal(f.state.writes,0);
});
test('cursor denies arrival when the final scope check displaces its actor',()=>{
 const f=fixture();let armed=false,checks=0;
 const c=createDestinationApproachCursor({...f.args,isCurrent:()=>{if(armed&&++checks===2)f.state.position.x+=.02;return true;}});
 for(let i=0;i<200&&c.status()==='moving';i++)assert.ok(c.advance(.016,2));
 assert.equal(c.arrived(),true);armed=true;
 assert.equal(c.arrived(),false);assert.equal(c.status(),'invalid');assert.equal(c.arrived(),false);
});

test('cursor rejects a preflight whose exact route changed before construction',()=>{
 const f=fixture();f.gate.shut=true;
 assert.equal(createDestinationApproachCursor(f.args),null);
 assert.equal(f.state.writes,0);
});
test('cursor terminally invalidates a revised entry even when the actor remains current',()=>{
 const f=fixture(),c=createDestinationApproachCursor(f.args);
 assert.ok(c.advance(.016,2));const before={...f.state.position},writes=f.state.writes;
 f.entry.x+=.1;
 assert.equal(c.advance(.016,2),null);assert.equal(c.status(),'invalid');
 f.entry.x-=.1;
 assert.equal(c.advance(.016,2),null);assert.equal(c.arrived(),false);
 assert.deepEqual(f.state.position,before);assert.equal(f.state.writes,writes);
});
test('cursor refuses a write when the lane is revoked inside step validation',()=>{
 const f=fixture(),c=createDestinationApproachCursor({...f.args,validateStep:r=>{
  f.lane.kind='vehicle';return f.args.validateStep(r);
 }});
 assert.ok(c);assert.equal(c.advance(.016,2),null);assert.equal(c.status(),'invalid');
 assert.equal(f.state.writes,0);assert.equal(f.state.position.x,0);
});
test('cursor rejects a completed route revoked before arrival observation',()=>{
 const f=fixture(),c=createDestinationApproachCursor(f.args);
 for(let i=0;i<200&&c.status()==='moving';i++)assert.ok(c.advance(.016,2));
 assert.equal(c.arrived(),true);f.gate.shut=true;
 assert.equal(c.arrived(),false);assert.equal(c.status(),'invalid');
 f.gate.shut=false;assert.equal(c.arrived(),false);
});

test('plan-bound step ground classifies fractional boundary points by actual position',()=>{
 const f=fixture(),g=dualGroundFixture(f.scope),requests=[],queries=[];
 const lane=g.laneFloor.hit,street=g.streetFloor.hit;
 g.laneFloor.hit=p=>p.x<=1?lane():{hit:false};
 g.streetFloor.hit=p=>p.x>1?street():{hit:false};
 const ground=g.ground(g.args);
 const stepGround=require('../void-runner/ncz-npc-destination.js').createDestinationApproachStepGround;
 const validate=stepGround({...f.args,groundAt:q=>{queries.push(q);return ground(q);}});
 const c=createDestinationApproachCursor({...f.args,validateStep:r=>{requests.push(r);return validate(r);}});
 for(let i=0;i<200&&!c.arrived();i++)assert.ok(c.advance(.016,2));
 assert.equal(c.arrived(),true);
 assert.ok(requests.some(r=>r.fromSample.kind==='lane'&&r.toSample.kind==='walk'&&r.point.x<1));
 assert.ok(queries.some(q=>q.point.x<1&&q.kind==='lane'));
 assert.ok(queries.some(q=>q.point.x>1&&q.kind==='walk'));
 assert.equal(queries.length,requests.length*3);
 for(const q of queries)assert.equal(q.kind,q.point.x<=1?'lane':'walk');
 assert.equal(f.state.position.x,f.entry.x);
});
test('plan-bound step ground rejects missing intermediate physical support and retries without moving',()=>{
 const f=fixture(),g=dualGroundFixture(f.scope),ground=g.ground(g.args);
 const stepGround=require('../void-runner/ncz-npc-destination.js').createDestinationApproachStepGround;
 let gap=true;
 const validate=stepGround({...f.args,groundAt:q=>gap&&q.point.x>.01&&q.point.x<.02?null:ground(q)});
 const c=createDestinationApproachCursor({...f.args,validateStep:validate});
 assert.equal(c.advance(.016,2),null);assert.equal(f.state.writes,0);assert.equal(c.status(),'moving');
 gap=false;assert.ok(c.advance(.016,2));assert.equal(f.state.writes,1);
});
test('plan-bound step ground refuses copied, foreign and expired requests',()=>{
 const f=fixture(),other=fixture(),g=dualGroundFixture(f.scope),ground=g.ground(g.args);
 const stepGround=require('../void-runner/ncz-npc-destination.js').createDestinationApproachStepGround;
 const validate=stepGround({...f.args,groundAt:ground}),foreign=stepGround({...other.args,groundAt:ground});
 let saved;
 const c=createDestinationApproachCursor({...f.args,validateStep:r=>{
  saved=r;assert.equal(validate({...r}),null);assert.equal(foreign(r),null);return validate(r);
 }});
 assert.ok(c.advance(.016,2));assert.equal(validate(saved),null);
 assert.equal(f.state.writes,1);
});
test('plan-bound step ground denies route revocation and physical scene loss during sampling',()=>{
 for(const revoke of ['route','scene']){
  const f=fixture(),g=dualGroundFixture(f.scope),ground=g.ground(g.args);
  const stepGround=require('../void-runner/ncz-npc-destination.js').createDestinationApproachStepGround;
  let calls=0;
  const validate=stepGround({...f.args,groundAt:q=>{
   if(++calls===2){if(revoke==='route')f.gate.shut=true;else g.engine.scenes.pop();}
   return ground(q);
  }});
  const c=createDestinationApproachCursor({...f.args,validateStep:validate});
  assert.equal(c.advance(.016,2),null);assert.equal(f.state.writes,0);
  assert.equal(c.status(),revoke==='route'?'invalid':'moving');
 }
});

test('write-bound ground recheck accepts only the live exact transaction and expires immediately',()=>{
 const f=fixture(),g=dualGroundFixture(f.scope),ground=g.ground(g.args);
 const stepGround=require('../void-runner/ncz-npc-destination.js').createDestinationApproachStepGround;
 const validate=stepGround({...f.args,groundAt:ground});
 let request,transaction;
 const c=createDestinationApproachCursor({...f.args,validateStep:r=>{request=r;return validate(r);},move:t=>{
  transaction=t;
  assert.equal(validate(request),null);
  assert.equal(validate({...t}),null);
  assert.equal(validate(t),t.target.y);
  return f.args.move(t);
 }});
 assert.ok(c.advance(.016,2));assert.equal(f.state.writes,1);
 assert.equal(validate(transaction),null);
});
test('write-bound ground recheck rejects a newly missing midpoint before the physical write',()=>{
 const f=fixture(),g=dualGroundFixture(f.scope),ground=g.ground(g.args);
 const stepGround=require('../void-runner/ncz-npc-destination.js').createDestinationApproachStepGround;
 let inWrite=false,rechecked=false;
 const validate=stepGround({...f.args,groundAt:q=>{
  if(inWrite){rechecked=true;if(q.point.x>.01&&q.point.x<.02)return null;}
  return ground(q);
 }});
 const c=createDestinationApproachCursor({...f.args,validateStep:validate,move:t=>{
  inWrite=true;
  if(validate(t)!==t.target.y)return false;
  return f.args.move(t);
 }});
 assert.equal(c.advance(.016,2),null);assert.equal(rechecked,true);
 assert.equal(f.state.writes,0);assert.equal(c.status(),'invalid');
 inWrite=false;assert.equal(c.advance(.016,2),null);assert.equal(f.state.writes,0);
});
test('write-bound ground recheck rejects a changed target height even inside tolerance',()=>{
 const f=fixture(),g=dualGroundFixture(f.scope),ground=g.ground(g.args);
 const stepGround=require('../void-runner/ncz-npc-destination.js').createDestinationApproachStepGround;
 let inWrite=false,rechecked=false;
 const validate=stepGround({...f.args,groundAt:q=>{
  const y=ground(q);
  if(inWrite&&q.point.x>.03){rechecked=true;return y+.01;}
  return y;
 }});
 const c=createDestinationApproachCursor({...f.args,validateStep:validate,move:t=>{
  inWrite=true;
  if(validate(t)!==t.target.y)return false;
  return f.args.move(t);
 }});
 assert.equal(c.advance(.016,2),null);assert.equal(rechecked,true);
 assert.equal(f.state.writes,0);assert.equal(c.status(),'invalid');
});

test('cursor denies a write if the last position observation revokes exact ownership',()=>{
 const f=fixture();let armed=false,observations=0;
 const c=createDestinationApproachCursor({...f.args,
  validateStep:r=>{armed=true;return f.args.validateStep(r);},
  observe:()=>{const p=f.args.observe();if(armed&&++observations===2)f.state.current=false;return p;}
 });
 assert.ok(c);assert.equal(c.advance(.08,2),null);assert.equal(f.state.writes,0);
 assert.equal(c.status(),'invalid');f.state.current=true;
 assert.equal(c.advance(.08,2),null);assert.equal(f.state.writes,0);
});
test('cursor denies a write if the last position observation revokes the canonical route',()=>{
 const f=fixture();let armed=false,observations=0;
 const c=createDestinationApproachCursor({...f.args,
  validateStep:r=>{armed=true;return f.args.validateStep(r);},
  observe:()=>{const p=f.args.observe();if(armed&&++observations===2)f.gate.shut=true;return p;}
 });
 assert.ok(c);assert.equal(c.advance(.08,2),null);assert.equal(f.state.writes,0);
 assert.equal(c.status(),'invalid');f.gate.shut=false;
 assert.equal(c.advance(.08,2),null);assert.equal(f.state.writes,0);
});
test('cursor denies arrival if the final position observation revokes ownership',()=>{
 const f=fixture();let armed=false,observations=0;
 const c=createDestinationApproachCursor({...f.args,
  observe:()=>{const p=f.args.observe();if(armed&&++observations===2)f.state.current=false;return p;}
 });
 for(let i=0;i<200&&c.status()==='moving';i++)assert.ok(c.advance(.016,2));
 assert.equal(c.arrived(),true);armed=true;
 assert.equal(c.arrived(),false);assert.equal(c.status(),'invalid');
 f.state.current=true;assert.equal(c.arrived(),false);
});


// Integration contract for the future renderer-owned physical write. These
// fixtures compose the real cursor, dual-scene ground sampler and swept
// collision adapter. Traffic and actor writes are simulated, not live grants.
function combinedApproachFixture(){
 const f=fixture(),g=dualGroundFixture(f.scope);
 const {createDestinationApproachStepGround,createDestinationCollision}=require('../void-runner/ncz-npc-destination.js');
 const {blocked,blockedSegment}=require('../void-runner/exploration-controller.js');
 const laneHit=g.laneFloor.hit,streetHit=g.streetFloor.hit;
 g.laneFloor.hit=p=>p.x<=1?laneHit():{hit:false};
 g.streetFloor.hit=p=>p.x>1?streetHit():{hit:false};
 const ground=g.ground(g.args);
 const door={id:'door',gate:'g',door:true,open:false,position:[1,1,0],size:[.3,2,2]};
 const copy=s=>({...s,position:[...s.position],size:[...s.size]});
 const live=[{...copy(door),open:true}],layout={area:'street',quarter:'b',bounds:[10,10],solids:[copy(door)]};
 const Q={valid:q=>q==='b',inQuarter:(q,x,z)=>q==='b'&&Math.abs(x)<8&&Math.abs(z)<8,solids:()=>[copy(door)]};
 const collision=createDestinationCollision({Q,layoutFor:()=>layout,collision:blocked,sweep:blockedSegment});
 const context={quarter:'b',solids:live};
 const controls={traffic:true,ground:true,beforeWrite:null};
 const validateGround=createDestinationApproachStepGround({...f.args,groundAt:q=>controls.ground?ground(q):null});
 const cursor=createDestinationApproachCursor({...f.args,
  validateStep:r=>{
   if(!controls.traffic||collision.segment(r.from,r.point,context)!==false)return null;
   return validateGround(r);
  },
  move:t=>{
   controls.beforeWrite?.(t);
   if(!controls.traffic||validateGround(t)!==t.target.y||!collision.clearanceCurrent(context))return false;
   return f.args.move(t);
  }
 });
 assert.ok(cursor);
 return {f,g,live,layout,controls,cursor,collision,context};
}
test('composed cursor, ground and sweep pause then traverse exact lane-to-street approach',()=>{
 const {f,live,controls,cursor}=combinedApproachFixture();
 controls.traffic=false;assert.equal(cursor.advance(.08,2),null);assert.equal(f.state.writes,0);
 controls.traffic=true;
 for(let i=0;i<4;i++)assert.ok(cursor.advance(.08,2));
 const before={...f.state.position},writes=f.state.writes;
 live[0].open=false;
 assert.equal(cursor.advance(.08,2),null);
 assert.deepEqual(f.state.position,before);assert.equal(f.state.writes,writes);assert.equal(cursor.status(),'moving');
 live[0].open=true;
 for(let i=0;i<200&&!cursor.arrived();i++){
  const p={...f.state.position},next=cursor.advance(.08,2);
  assert.ok(next);assert.ok(Math.hypot(next.x-p.x,next.z-p.z)<=.100001);
  assert.equal(next.y,next.x<=1?.035:.18);
 }
 assert.equal(cursor.arrived(),true);
 assert.equal(f.state.position.x,f.entry.x);assert.equal(f.state.position.y,.18);
});
test('composed write refuses changed authored collision after initial clearance',()=>{
 const {f,layout,controls,cursor}=combinedApproachFixture();
 controls.beforeWrite=t=>layout.solids.push({id:'new-obstacle',position:[t.target.x,1,t.target.z],size:[.2,2,.2]});
 assert.equal(cursor.advance(.08,2),null);assert.equal(f.state.writes,0);
 assert.equal(cursor.status(),'invalid');assert.equal(cursor.arrived(),false);
 controls.beforeWrite=null;layout.solids.pop();
 assert.equal(cursor.advance(.08,2),null);assert.equal(f.state.writes,0);
});
test('composed write refuses lost physical ground or traffic after initial validation',()=>{
 for(const lost of ['ground','traffic']){
  const {f,controls,cursor}=combinedApproachFixture();
  controls.beforeWrite=()=>{controls[lost]=false;};
  assert.equal(cursor.advance(.08,2),null);assert.equal(f.state.writes,0);
  assert.equal(cursor.status(),'invalid');assert.equal(cursor.arrived(),false);
  controls.beforeWrite=null;controls[lost]=true;
  assert.equal(cursor.advance(.08,2),null);assert.equal(f.state.writes,0);
 }
});


// Actual physical-node write adapter with controlled scene and traffic
// fixtures. No live Babylon renderer, admission or settlement is asserted.
function physicalActorFixture(api){
 const f=fixture(),scene={isDisposed:false},parent={getScene:()=>scene};
 const state={writes:0,current:true,traffic:true,ground:true,onClear:null,onTraffic:null,clearCalls:0};
 const node={parent,getScene:()=>scene,isDisposed:()=>false,isEnabled:()=>true,
  position:{x:0,y:.035,z:0,copyFromFloats(x,y,z){state.writes++;Object.assign(this,{x,y,z});}}};
 const solids=[{id:'door',open:true}];
 const blocked=()=>false;
 blocked.segment=()=>!solids[0].open;
 blocked.clearanceCurrent=()=>{state.clearCalls++;state.onClear?.();return solids[0].open;};
 const args={scope:f.scope,plan:f.plan,actor:node,
  observe:()=>({identity:node,quarter:f.scope.to,x:node.position.x,z:node.position.z}),
  isCurrent:(s,a)=>s===f.scope&&a===node&&state.current,
  groundAt:q=>state.ground?q.expected:null,
  trafficClear:t=>{state.onTraffic?.(t);return state.traffic;},
  blocked,solids};
 return {f,scene,parent,node,state,solids,blocked,args,create:()=>api.createDestinationApproachActor(args)};
}
test('physical approach actor pauses, resumes and writes actual x/y/z to the canonical endpoint',()=>{
 const p=physicalActorFixture(require('../void-runner/ncz-npc-destination.js')),c=p.create();
 assert.ok(c);
 p.state.traffic=false;assert.equal(c.advance(.08,2),null);assert.equal(p.state.writes,0);
 p.state.traffic=true;p.solids[0].open=false;assert.equal(c.advance(.08,2),null);assert.equal(p.state.writes,0);
 p.solids[0].open=true;
 for(let i=0;i<200&&!c.arrived();i++){
  const x=p.node.position.x,next=c.advance(.08,2);
  assert.ok(next);assert.ok(Math.abs(p.node.position.x-x)<=.100001);
  assert.equal(p.node.position.y,p.node.position.x<=1?.035:.18);
 }
 assert.equal(c.arrived(),true);assert.equal(p.node.position.x,p.f.entry.x);assert.equal(p.node.position.z,p.f.entry.z);
 assert.equal(p.node.position.y,.18);assert.ok(p.state.writes>0);
});
test('physical approach actor denies loss of live traffic or ground in the write transaction',()=>{
 for(const revoked of ['traffic','ground']){
  const p=physicalActorFixture(require('../void-runner/ncz-npc-destination.js')),c=p.create();
  assert.ok(c);
  p.state.onTraffic=t=>{if(t.target)p.state[revoked]=false;};
  assert.equal(c.advance(.08,2),null);assert.equal(p.state.writes,0);
  assert.equal(c.status(),'invalid');assert.equal(c.arrived(),false);
  p.state[revoked]=true;p.state.onTraffic=null;
  assert.equal(c.advance(.08,2),null);assert.equal(p.state.writes,0);
 }
});
test('physical approach actor denies a moved node, changed solids or substituted writer at final clearance',()=>{
 for(const revoke of ['position','solids','writer','parent']){
  const p=physicalActorFixture(require('../void-runner/ncz-npc-destination.js')),c=p.create();
  assert.ok(c);
  p.state.onClear=()=>{
   if(p.state.clearCalls!==2)return;
   if(revoke==='position')p.node.position.x=.02;
   if(revoke==='solids')p.solids.push({id:'late-obstacle',open:false});
   if(revoke==='writer')p.node.position.copyFromFloats=()=>{throw Error('replacement called');};
   if(revoke==='parent')p.node.parent={getScene:()=>p.scene};
  };
  assert.equal(c.advance(.08,2),null);assert.equal(p.state.writes,0);
  assert.equal(c.status(),'invalid');assert.equal(c.arrived(),false);
 }
});
test('physical approach actor requires exact starting node and swept provider',()=>{
 const api=require('../void-runner/ncz-npc-destination.js');
 const a=physicalActorFixture(api);a.node.position.y=.2;assert.equal(a.create(),null);
 const b=physicalActorFixture(api);delete b.blocked.segment;assert.equal(b.create(),null);
 const c=physicalActorFixture(api);c.args.observe=()=>({identity:{},quarter:c.f.scope.to,x:0,z:0});assert.equal(c.create(),null);
 const d=physicalActorFixture(api);d.node.position.copyFromFloats=null;assert.equal(d.create(),null);
});


// Opt-in mount integration. The private actor and mount are real module
// instances; gate, ground, traffic and arrival proof are controlled fixtures.
function canonicalMountFixture(api){
 const scene={isDisposed:false},parent={getScene:()=>scene},sourceScene={},sourceIdentity={},sourceController={},sourceLease={},session={};
 const request={account:'pilot',session,actor:'iris',generation:1,leg:0,link:'gate:gate:foot',lane:'gate:foot',from:'a',to:'b',sourceScene,sourceIdentity,sourceController,sourceLease};
 const lane={key:request.lane,kind:'foot',gate:'g',mid:[0,0],rect:[-1,1,-.5,.5],doors:{hi:{id:'door',x:1,z:0}}},gateDef={axis:'x',shut:false};
 const Q={lane:()=>lane,gate:()=>gateDef,valid:q=>q==='a'||q==='b',endOf:(g,q)=>q==='a'?'lo':'hi',beyond:()=>({quarter:'b'}),
  solids:()=>[{id:'door',open:false,position:[1,1,0],size:[.3,2,2]}]};
 const entry={x:1.25,z:0,yaw:0},area={quarter:'b'};
 const areas={get:()=>area,check:p=>({ok:p.x>1,area:'street'}),areaOf:()=> 'street',groundY:()=>.18};
 const escort={areaOfQuarter:()=> 'street',linkById:()=>({kind:'gate',ends:{street:{ahead:entry}}})};
 let current=true,owner=null,ready=false,arrival=true,traffic=true,writes=0,requests=0,onArrival=null;
 const node={parent,getScene:()=>scene,isDisposed:()=>false,isEnabled:()=>true,position:{x:0,y:.035,z:0,copyFromFloats(x,y,z){writes++;Object.assign(this,{x,y,z});}}};
 const blocked=()=>false;blocked.segment=()=>false;blocked.clearanceCurrent=()=>true;
 const proof={actor:request.actor,lane:request.lane,from:request.from,to:request.to,sourceIdentity,sourceController,sourceLease,sourceScope:request,completedAt:2000,scanStartedAt:0};
 const mount=api.createDestinationMount({Q,makeScene:()=>({scene,parent,dispose(){scene.isDisposed=true;}}),
  isCurrent:()=>current,isOwnerCurrent:o=>o===owner,blocked,consumeSourceEvidence:(s,p)=>p===proof?p:null,
  buildGate:o=>{const solids=o.doorContext.solids(),sensor={id:'door',can:true,open:0};
   const doors={secured:true,list:[sensor],closed:()=>true,secure(v){this.secured=v;},release(){sensor.open=1;solids[0].open=true;return true;}};
   return {quarter:'b',doors,dispose(){},tick(){},actorOwnsLane:()=>true,actorPosition:id=>o.actorPeople().get(id)?.node===node?{x:node.position.x,z:node.position.z,quarter:'b',identity:node}:null};},
  prepareCanonicalApproach:c=>{
   requests++;if(!ready)return null;
   assert.equal(c.actor,node);assert.equal(c.resources.scene,scene);
   const plan=api.createDestinationApproach({Q,areas,escort,blocked,groundAt:q=>q.expected})(c.scope,c.solids);
   return {plan,groundAt:q=>q.expected,trafficClear:()=>traffic,arrivalCurrent:e=>{onArrival?.();return arrival&&e.point.x===entry.x&&e.point.y===.18;}};
  }
 });
 const m=mount.open(request);assert.ok(m);assert.equal(m.attach(node),true);assert.equal(m.authorizeExit(proof),true);
 return {m,node,entry,request,ready:()=>ready=true,traffic:v=>traffic=v,arrival:v=>arrival=v,writes:()=>writes,requests:()=>requests,onArrival:f=>onArrival=f,
  promote:p=>{owner={account:request.account,session,actor:request.actor,generation:1,leg:1,quarter:'b',identity:node,controller:m,x:p.x,z:p.z};current=false;return m.promoteOwner(owner);}};
}
test('opt-in destination mount waits for canonical preflight, then writes real three-dimensional approach and consumes canonical receipt',()=>{
 const p=canonicalMountFixture(require('../void-runner/ncz-npc-destination.js'));
 assert.equal(p.m.stepExit(.08,2),null);assert.equal(p.node.position.x,0);assert.equal(p.writes(),0);assert.equal(p.m.issueArrivalReceipt(),null);
 p.ready();p.traffic(false);assert.equal(p.m.stepExit(.08,2),null);assert.equal(p.writes(),0);
 p.traffic(true);
 for(let i=0;i<100&&!p.m.observeArrival();i++){assert.ok(p.m.stepExit(.08,2));}
 assert.equal(p.node.position.x,p.entry.x);assert.equal(p.node.position.y,.18);assert.ok(p.writes()>0);assert.equal(p.requests(),2);
 const receipt=p.m.issueArrivalReceipt();assert.ok(receipt);
 const arrival=p.m.consumeArrivalReceipt(receipt);assert.ok(arrival);assert.equal(arrival.y,.18);assert.equal(arrival.x,p.entry.x);
 assert.equal(p.promote(arrival),true);assert.equal(p.m.consumeArrivalReceipt(receipt),null);
});
test('canonical mount cannot issue or consume arrival on stale renderer evidence',()=>{
 for(const mode of ['denied','moved','consume']){
  const p=canonicalMountFixture(require('../void-runner/ncz-npc-destination.js'));p.ready();
  for(let i=0;i<100&&!p.m.observeArrival();i++)assert.ok(p.m.stepExit(.08,2));
  assert.equal(p.node.position.x,p.entry.x);
  if(mode==='consume'){
   const receipt=p.m.issueArrivalReceipt();assert.ok(receipt);p.arrival(false);
   assert.equal(p.m.consumeArrivalReceipt(receipt),null);
  }else{
   if(mode==='denied')p.arrival(false);else p.onArrival(()=>{p.node.position.y+=.01;});
   assert.equal(p.m.issueArrivalReceipt(),null);
  }
 }
});
test('canonical mount denies ownership promotion after final physical height changes',()=>{
 const p=canonicalMountFixture(require('../void-runner/ncz-npc-destination.js'));p.ready();
 for(let i=0;i<100&&!p.m.observeArrival();i++)assert.ok(p.m.stepExit(.08,2));
 const receipt=p.m.issueArrivalReceipt();assert.ok(receipt);const arrival=p.m.consumeArrivalReceipt(receipt);assert.ok(arrival);
 p.node.position.y+=.01;assert.equal(p.promote(arrival),false);
});

for(const stage of ['sweep','clearance'])test('physical approach actor refuses traffic revoked during final '+stage,()=>{
 const p=physicalActorFixture(require('../void-runner/ncz-npc-destination.js'));
 let sweeps=0;
 if(stage==='sweep'){
  const original=p.blocked.segment;
  p.blocked.segment=(...args)=>{const result=original(...args);if(++sweeps===2)p.state.traffic=false;return result;};
 }else p.state.onClear=()=>{if(p.state.clearCalls===2)p.state.traffic=false;};
 const c=p.create();assert.ok(c);
 assert.equal(c.advance(.08,2),null,stage);
 assert.equal(p.state.writes,0,stage);
 assert.equal(c.status(),'invalid',stage);assert.equal(c.arrived(),false,stage);
 p.state.traffic=true;
 assert.equal(c.advance(.08,2),null,stage);assert.equal(p.state.writes,0,stage);
});
