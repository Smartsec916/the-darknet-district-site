const test=require('node:test'),assert=require('node:assert/strict');
const {service}=require('../void-runner/quay-coastal-rail.js');
test('coastal countdown reaches the platform when its train is aligned and releases boarding on departure',()=>{
 for(const stop of [1,2,3,4])for(const direction of [-1,1]){
  for(let time=0;time<60000;time+=500){
   const train=service(stop,direction,time);
   assert.ok(train.seconds>0&&train.seconds<=36);
   if(train.docked)assert.equal(Math.abs(train.offset),0);
   const next=service(stop,direction,time+train.seconds*1000);
   assert.equal(next.docked,!train.docked);
   assert.deepEqual(service(stop,direction,time+60000),train);
  }
 }
});

