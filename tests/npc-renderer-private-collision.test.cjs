'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const D=require('../void-runner/ncz-npc-destination.js'),E=require('../void-runner/exploration-controller.js');
const source=fs.readFileSync(require.resolve('../void-runner/babylon-renderer.js'),'utf8');
const a=source.indexOf('  function createStreetPrivateCollisionDependencies(');
const b=source.indexOf('  // Prepare optional static geometry dependencies',a);
assert.ok(a>=0&&b>a);
const copy=s=>({...s,position:[...s.position],size:[...s.size]});
function fixture(){
 const state={},user={uid:'pilot'},engine={},scene={},record={committed:true,quarter:'oldtown'},handle={},def={};
 const door={id:'gate-north-foot-hi',gate:'north',door:true,open:false,position:[1,1,0],size:[.3,2,2]};
 const wall={id:'gate-north-wall',gate:'north',position:[1,1,3],size:[.3,2,2]};
 const authored=[door,wall],privateSolids=authored.map(copy),context={quarter:'avenue',solids:privateSolids};
 const obstacles=[],calls=[];
 let live=true,layoutHook=()=>{},pointHook=()=>{},sweepHook=()=>{};
 const city={layout(area,q){assert.equal(this,city);calls.push([area,q]);layoutHook();return {area,quarter:q,bounds:[10,10],solids:[...authored,...obstacles].map(copy)};}};
 const Q={valid:q=>['avenue','oldtown'].includes(q)?q:null,inQuarter:(q,x,z)=>q==='avenue'&&x>=0&&x<=8&&Math.abs(z)<=8,solids:()=>authored.map(copy)};
 const explorer={blocked(x,z,l){assert.equal(this,explorer);const r=E.blocked(x,z,l);pointHook();return r;},blockedSegment(a,b,l){assert.equal(this,explorer);const r=E.blockedSegment(a,b,l);sweepHook();return r;}};
 const root={VoidAccount:{user},VoidNpcDestination:{...D},VoidNeoChinatown:city,VoidQuarters:Q,VoidExplorer:explorer};
 const make=new Function('root','state','engine','scene','streetPreparationLive',source.slice(a,b)+'return createStreetPrivateCollisionDependencies;')(root,state,engine,scene,(r,h,d)=>r===record&&h===handle&&d===def&&live);
 return {root,state,user,record,context,privateSolids,authored,obstacles,calls,city,Q,explorer,make:()=>make(record,handle,def),lose:()=>{live=false;},restore:()=>{live=true;},onLayout:fn=>{layoutHook=fn;},onPoint:fn=>{pointHook=fn;},onSweep:fn=>{sweepHook=fn;}};
}
const start={x:.97,z:0},end={x:1.03,z:0};
test('renderer private collision assembles real point and swept adapters against destination layout only',()=>{
 const f=fixture(),d=f.make();assert.ok(Object.isFrozen(d));assert.ok(Object.isFrozen(d.blocked));
 assert.equal(d.blocked(1,0,f.context),true);
 f.privateSolids[0].open=true;
 assert.equal(d.blocked(1,0,f.context),false);
 assert.equal(d.blocked.clearanceCurrent(f.context),true);
 assert.equal(d.blocked.segment(start,end,f.context),false);
 assert.equal(d.blocked.clearanceCurrent(f.context),true);
 assert.equal(d.blocked.clearanceCurrent(f.context),false);
 assert.equal(f.authored[0].open,false);
 assert.ok(f.calls.length>0);assert.ok(f.calls.every(([area,q])=>area==='street'&&q==='avenue'));
 assert.equal(d.blocked(1,0,{...f.context,quarter:'oldtown'}),true);
});
test('renderer private collision checks current non-gate geometry at the physical write boundary',()=>{
 const f=fixture(),d=f.make();f.privateSolids[0].open=true;
 assert.equal(d.blocked.segment(start,end,f.context),false);
 f.obstacles.push({id:'new-prop',position:[1,1,0],size:[1,1,1]});
 assert.equal(d.blocked.clearanceCurrent(f.context),false);
 assert.equal(d.blocked.segment(start,end,f.context),true);
 f.obstacles.pop();
 assert.equal(d.blocked.segment(start,end,f.context),false);
 assert.equal(d.blocked.clearanceCurrent(f.context),true);
});
test('renderer private collision refuses uncommitted mount or absent swept provider',()=>{
 const f=fixture();f.record.committed=false;assert.equal(f.make(),null);
 f.record.committed=true;delete f.explorer.blockedSegment;assert.equal(f.make(),null);
});
test('renderer private collision revokes exact dependencies on observed provider replacement',()=>{
 for(const replace of [
  f=>{const v=f.city.layout;f.city.layout=()=>null;return ()=>{f.city.layout=v;};},
  f=>{const v=f.explorer.blockedSegment;f.explorer.blockedSegment=()=>false;return ()=>{f.explorer.blockedSegment=v;};},
  f=>{const v=f.Q.solids;f.Q.solids=()=>[];return ()=>{f.Q.solids=v;};},
  f=>{const v=f.root.VoidAccount.user;f.root.VoidAccount.user={uid:'pilot'};return ()=>{f.root.VoidAccount.user=v;};}
 ]){
  const f=fixture(),d=f.make();f.privateSolids[0].open=true;
  assert.equal(d.blocked.segment(start,end,f.context),false);
  const restore=replace(f);assert.equal(d.blocked.clearanceCurrent(f.context),false);
  restore();assert.equal(d.blocked.segment(start,end,f.context),true);
 }
});
test('renderer private collision denies scope loss inside layout, point or sweep callbacks',()=>{
 for(const kind of ['layout','point','sweep']){
  const f=fixture(),d=f.make();f.privateSolids[0].open=true;
  if(kind==='layout')f.onLayout(()=>f.lose());
  if(kind==='point')f.onPoint(()=>f.lose());
  if(kind==='sweep')f.onSweep(()=>f.lose());
  const point=kind==='point';
  assert.equal(point?d.blocked(1,0,f.context):d.blocked.segment(start,end,f.context),true);
  assert.equal(d.blocked.clearanceCurrent(f.context),false);
  f.restore();f.onLayout(()=>{});f.onPoint(()=>{});f.onSweep(()=>{});
  assert.equal(d.blocked.segment(start,end,f.context),true);
 }
});

test('renderer private collision refuses scope revocation in the final topology callback',()=>{
 for(const mode of ['point','sweep','clearance']){
  const f=fixture(),original=f.Q.solids;let count=0,trigger=Infinity;
  f.Q.solids=function(q){const result=original.call(this,q);if(++count===trigger)f.lose();return result;};
  const d=f.make();f.privateSolids[0].open=true;
  if(mode==='clearance'){
   assert.equal(d.blocked.segment(start,end,f.context),false);
   trigger=count+1;
   assert.equal(d.blocked.clearanceCurrent(f.context),false);
  }else{
   trigger=2;
   assert.equal(mode==='point'?d.blocked(1,0,f.context):d.blocked.segment(start,end,f.context),true);
   assert.equal(d.blocked.clearanceCurrent(f.context),false);
  }
  f.restore();assert.equal(d.blocked.segment(start,end,f.context),true);
 }
});
test('renderer private collision refuses provider substitution during clearance consumption',()=>{
 const f=fixture(),original=f.Q.solids,layout=f.city.layout;let substitute=false;
 f.Q.solids=function(q){const result=original.call(this,q);if(substitute)f.city.layout=()=>null;return result;};
 const d=f.make();f.privateSolids[0].open=true;
 assert.equal(d.blocked.segment(start,end,f.context),false);
 substitute=true;assert.equal(d.blocked.clearanceCurrent(f.context),false);
 f.city.layout=layout;substitute=false;
 assert.equal(d.blocked.segment(start,end,f.context),true);
});

for(const mode of ['point','sweep'])test('renderer permanently revokes owner lost inside already-blocked '+mode,()=>{
 const f=fixture(),d=f.make(),owner=f.root.VoidAccount.user;
 const replace=()=>{f.root.VoidAccount.user={uid:'pilot'};};
 if(mode==='point')f.onPoint(replace);else f.onSweep(replace);
 // The closed gate denies this check even without the owner change.
 assert.equal(mode==='point'?d.blocked(1,0,f.context):d.blocked.segment(start,end,f.context),true);
 f.onPoint(()=>{});f.onSweep(()=>{});f.root.VoidAccount.user=owner;
 f.privateSolids[0].open=true;
 assert.equal(d.blocked.segment(start,end,f.context),true);
 assert.equal(d.blocked.clearanceCurrent(f.context),false);
});
test('renderer permanently revokes owner lost inside denied clearance topology',()=>{
 const f=fixture(),owner=f.root.VoidAccount.user,original=f.Q.solids;let deny=false;
 f.Q.solids=function(q){if(deny){f.root.VoidAccount.user={uid:'pilot'};return [];}return original(q);};
 const d=f.make();f.privateSolids[0].open=true;
 assert.equal(d.blocked.segment(start,end,f.context),false);
 deny=true;assert.equal(d.blocked.clearanceCurrent(f.context),false);
 deny=false;f.root.VoidAccount.user=owner;
 assert.equal(d.blocked.segment(start,end,f.context),true);
});
test('renderer permanently revokes owner lost when a collision callback throws',()=>{
 const f=fixture(),d=f.make(),owner=f.root.VoidAccount.user;
 f.privateSolids[0].open=true;
 f.onSweep(()=>{f.root.VoidAccount.user={uid:'pilot'};throw new Error('sweep aborted');});
 assert.equal(d.blocked.segment(start,end,f.context),true);
 f.onSweep(()=>{});f.root.VoidAccount.user=owner;
 assert.equal(d.blocked.segment(start,end,f.context),true);
 assert.equal(d.blocked.clearanceCurrent(f.context),false);
});
