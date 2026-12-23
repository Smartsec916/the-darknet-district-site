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
