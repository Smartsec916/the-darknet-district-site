'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const M=require('../void-runner/npc-made.js');
const source=fs.readFileSync(require.resolve('../void-runner/npc-made.js'),'utf8');
const actor=(scene,id,x,z,enabled=true)=>{
 const node={metadata:{made:id},position:{x:999,z:999},world:{x,z},dead:false,enabled,
  isDisposed(){return this.dead;},getScene(){return scene;},isEnabled(){return this.enabled;},
  computeWorldMatrix(force){assert.equal(force,true);},getAbsolutePosition(){return this.world;}};
 return {id,node};
};
function fixture(){
 const scene={isDisposed:false},self={},session={},user={uid:'pilot'},where={scene:'street',quarter:'oldtown'};
 const location={id:'neochinatown',area:'street',quarter:'oldtown'},district={quarter:'oldtown',streetPair:{made:self}};
 const root={VoidBabylon:{district}},people=new Map(),retiring=new Set(),retired=new Map(),stagingVisibleArrivals=new Set(),stagedVisibleArrivals=new Map(),publishedVisibleArrivals=new Map();
 let active=true,loc=location;
 const a=source.indexOf('  let namedObservationBusy='),b=source.indexOf('  const liveFn=',a);
 assert.ok(a>=0&&b>a);
 const deps={scene,self,where,root,people,retiring,retired,stagingVisibleArrivals,stagedVisibleArrivals,publishedVisibleArrivals,mountedAccount:user.uid,mountedUser:user,mountedSession:session,wl:()=>loc,retirementScopeCurrent:()=>active&&where.scene==='street',mountedNamedPedestrianPositions:M.mountedNamedPedestrianPositions};
 const read=new Function(...Object.keys(deps),source.slice(a,b)+'return pedestrianPositions;')(...Object.values(deps));
 return {scene,self,user,where,location,district,root,people,retiring,retired,stagingVisibleArrivals,stagedVisibleArrivals,publishedVisibleArrivals,read,active:v=>active=v,locationTo:v=>loc=v};
}
test('named physical observations include culled and stationary roots and on-foot cab approaches',()=>{
 const f=fixture(),a=actor(f.scene,'a',20,-5),b=actor(f.scene,'b',21,-6,false),c=actor(f.scene,'c',22,-7);c.esc={st:{ride:'to-cab'}};
 assert.deepEqual(f.read(),[]);
 for(const p of [a,b,c])f.people.set(p.id,p);
 const out=f.read();assert.deepEqual(out,[{x:20,z:-5},{x:21,z:-6},{x:22,z:-7}]);assert.ok(Object.isFrozen(out)&&out.every(Object.isFrozen));
 a.node.world.x=25;assert.equal(out[0].x,20);
});
test('named observation refuses unknown roots and unproven onboard or transition states',()=>{
 const f=fixture(),a=actor(f.scene,'a',20,-5);f.people.set('a',a);
 for(const ride of ['in-cab','unknown']){a.esc={st:{ride}};assert.equal(f.read(),null);}
 a.esc=null;
 for(const x of [f.retiring,f.retired,f.stagingVisibleArrivals,f.stagedVisibleArrivals]){
  if(x instanceof Set)x.add('a');else x.set('a',{person:a});
  assert.equal(f.read(),null);x.clear();
 }
 f.publishedVisibleArrivals.set('a',{person:a});assert.deepEqual(f.read(),[{x:20,z:-5}]);
 f.publishedVisibleArrivals.set('a',{person:{}});assert.equal(f.read(),null);f.publishedVisibleArrivals.clear();
 for(const p of [actor({},'a',20,-5),actor(f.scene,'a',NaN,-5),{id:'a',node:null}]){
  f.people.set('a',p);assert.equal(f.read(),null);
 }
 f.people.set('a',a);a.node.dead=true;assert.equal(f.read(),null);
});
test('named observation is scoped to the exact mounted account, quarter, location and controller',()=>{
 for(const mutate of [f=>f.active(false),f=>f.user.uid='other',f=>f.where.quarter='avenue',f=>f.location.area='interior',f=>f.district.streetPair.made={},f=>f.root.VoidBabylon.district={},f=>f.scene.isDisposed=true]){
  const f=fixture();assert.deepEqual(f.read(),[]);mutate(f);assert.equal(f.read(),null);
 }
});
test('named observation aborts changed ownership and reentrant sampling',()=>{
 for(const mutate of [(f,p)=>f.people.delete(p.id),(f,p)=>p.node=actor(f.scene,p.id,30,-5).node,(f,p)=>p.esc={st:{ride:'in-cab'}},f=>f.locationTo({...f.location}),f=>f.active(false),f=>{assert.equal(f.read(),null);}]){
  const f=fixture(),p=actor(f.scene,'a',20,-5);f.people.set('a',p);
  p.node.computeWorldMatrix=()=>mutate(f,p);assert.equal(f.read(),null);
 }
});
