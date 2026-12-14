'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const court=require('../void-runner/low-quay-court.js');
test('both kitchens cycle off-shift print without changing their order terminals',()=>{
 const prior=structuredClone(court.STANDS),names=new Set();
 for(const stand of court.STANDS){
  for(let day=1;day<=9;day++){
   const preview=court.printedSpecial(stand.side,day);
   const [dish,description,price,line]=preview;
   assert.ok(!names.has(dish)&&description&&line);names.add(dish);
   assert.ok(Number.isInteger(price)&&price>0);
   assert.deepEqual(court.printedSpecial(stand.side,day+9),preview);
  }
 }
 assert.deepEqual(court.STANDS,prior);
 assert.deepEqual(court.STANDS.map(s=>[s.item,s.price]),[['low-quay-footlong',12],['low-quay-loaded-taco',12]]);
});
