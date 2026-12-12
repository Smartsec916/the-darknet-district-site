// The armed people of a mission come down before the place's shared models are released (the owner's report, 11 Dec 2026: Mission 006, "Escape to the street":
// riding the elevator down showed only the skyline). The security robot and its rifle are copies of shared models; a copy drawn after its model was released broke
// that frame, the game went to recovery, and the lobby was never built.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
test('the asset pipeline tells its listeners before it lets the loaded models go',()=>{
 const s=read('void-runner/asset-pipeline.js'),start=s.indexOf('function release()'),end=s.indexOf('function container(id)',start);
 assert.ok(start>=0&&end>start,'locate the shared release function, not the private provider accessor');
 const body=s.slice(start,end);
 assert.ok(body.indexOf('for(const l of releasing)')>=0&&body.indexOf('for(const l of releasing)')<body.indexOf('container.dispose()'),'listeners run before the containers are disposed');
 assert.match(s,/onLoaded,onRelease,/,'onRelease is part of VoidAssets');
});
test('the armed people are cleared on that signal',()=>{
 assert.match(read('void-runner/zone-integration.js'),/VoidAssets\?\.onRelease\?\.\(\(\)=>clearEnemies\(\)\)/);
});

test('shared location release leaves the private guard pool and its subscriptions intact',async()=>{
 const A=require('../void-runner/asset-pipeline.js');
 const scene={isDisposed:false,meshes:[],transformNodes:[],animationGroups:[],skeletons:[],morphTargetManagers:[]};
 const model={scene,disposals:0,dispose(){this.disposals++;}};
 const pool=A.createSceneModelProvider(scene,{load:async()=>model}),events=[];
 const off=pool.onLoaded(id=>events.push('private:'+id));
 const offShared=A.onRelease(()=>events.push('shared'));
 try{
  assert.equal(await pool.requestModel('guard',{src:'assets/models/crowd/guard.glb',scale:1,yaw:0}),true);
  A.release();
  assert.deepEqual(events,['private:guard','shared']);
  assert.equal(pool.container('guard'),model);
  assert.equal(model.disposals,0);
  assert.equal(off.isSubscribed(),true);
  off();
  assert.equal(pool.dispose(),true);
  assert.equal(model.disposals,1);
 }finally{offShared();off();pool.dispose();}
});
