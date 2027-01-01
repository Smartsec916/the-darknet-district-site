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
