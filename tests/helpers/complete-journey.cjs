const assert=require('node:assert/strict');
const campaign=require('../../void-runner/campaign.js');

module.exports=function completeJourney(state){
 const visited=new Set([state.location]);
 let leg=campaign.complete(state);
 while(leg?.connection){
  assert.equal(leg.reward,0,'arrival in open space pays no docking reward');
  assert.ok(!visited.has(state.location),'connection must advance the journey');
  visited.add(state.location);
  leg=campaign.complete(state);
 }
 return leg;
};
