const test=require('node:test'),assert=require('node:assert/strict');
const {distanceSwitch}=require('../void-runner/low-quay-city.js');
const {factor}=require('../void-runner/zoom-detail.js');

test('the facade uses its nearest edge and restores immediately on camera zoom',()=>{
 const changes=[],update=distanceSwitch([10,30,100,140],'high',far=>changes.push(far));
 for(const [x,z,zoom] of [[20,130,1],[82,120,1],[86,120,1],[82,120,1],[82,120,3],[82,120,3],[86,120,1],[77,120,1]])update({x,z},factor(zoom));
 assert.deepEqual(changes,[false,true,false,true,false]);
});

test('higher graphics presets keep full geometry farther from the same corner',()=>{
 const states=['low','medium','high','ultra'].map(quality=>{
  let far;distanceSwitch([0,10,0,10],quality,value=>{far=value;})({x:46,z:46},1);return far;
 });
 assert.deepEqual(states,[true,true,false,false]);
 let far;distanceSwitch([0,10,0,10],'high',value=>{far=value;})({x:80,z:10},1,1800);
 assert.equal(far,false);
});
