// Source-local crowd observations. Full destination publication still requires all other actor producers.
const test=require('node:test'),assert=require('node:assert/strict'),N=require('../void-runner/ncz-nightlife.js');
const node=(scene,x,z,enabled=true)=>({
 position:{x:999,z:999},world:{x,z},enabled,dead:false,
 isDisposed(){return this.dead;},getScene(){return scene;},isEnabled(){return this.enabled;},
 computeWorldMatrix(force){assert.equal(force,true);},getAbsolutePosition(){return this.world;}
});
test('nightlife observation reads actual world positions for stationary and culled actors, not plans or local transforms',()=>{
 const scene={isDisposed:false},fixed=node(scene,61,-58.5),culled=node(scene,63,-88,false),departed=node(scene,65,-58.5,false);
 const list=[{fixed:true,node:fixed,x:1,z:2},{node:culled,hidden:true,state:'cross'},{node:departed,away:3},{node:null}];
 const result=N.mountedPedestrianPositions(scene,list);
 assert.deepEqual(result,[{x:61,z:-58.5},{x:63,z:-88}]);
 assert.ok(Object.isFrozen(result)&&result.every(Object.isFrozen));
 fixed.world.x=52;assert.equal(result[0].x,61);
 assert.deepEqual(N.mountedPedestrianPositions(scene,[]),[]);
});
test('nightlife observation distinguishes absent actors from invalid, disposed or foreign roots',()=>{
 const scene={isDisposed:false},foreign={isDisposed:false},good=node(scene,61,-58.5);
 for(const invalid of [node(foreign,61,-58.5),node(scene,NaN,-58.5),{...node(scene,61,-58.5),dead:true},{},good]){
  assert.equal(N.mountedPedestrianPositions(scene,[{node:good},{node:invalid}]),null);
 }
 assert.equal(N.mountedPedestrianPositions(scene,[{node:good,away:1}]),null);
 assert.equal(N.mountedPedestrianPositions({isDisposed:true},[]),null);
 assert.equal(N.mountedPedestrianPositions(scene,null),null);
});
test('nightlife observation refuses a collection changed during root sampling',()=>{
 const scene={isDisposed:false},a=node(scene,61,-58.5),b=node(scene,62,-58.5),p={node:a};
 a.computeWorldMatrix=()=>{p.node=b;};
 assert.equal(N.mountedPedestrianPositions(scene,[p]),null);
 p.node=a;const list=[p];a.computeWorldMatrix=()=>{list.push({node:b});};
 assert.equal(N.mountedPedestrianPositions(scene,list),null);
 a.computeWorldMatrix=()=>{scene.isDisposed=true;};
 assert.equal(N.mountedPedestrianPositions(scene,[p]),null);
});
