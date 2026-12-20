const {test}=require('node:test'),assert=require('node:assert/strict');
const F=require('../void-runner/quay-freight-road.js'),E=require('../void-runner/exploration-controller.js');
test('the dock meets the lake loop, carries the walker above water and stops at its edges',()=>{
 const h=F.highlands,d=h.dock,room=F.layout(h.island),start=h.at(d.s,d.start);
 const player={...start,yaw:0,eye:1.68};
 for(let i=0;i<160;i++)E.step(player,{x:0,z:1},.1,room);
 const pos=h.relative(player.x,player.z);
 assert.ok(pos.side>d.end-1&&pos.side<d.end);
 assert.equal(player.y,d.top+1.68);
 const edge=h.at(d.s+d.width/2+1,d.end-3);
 assert.ok(E.blocked(edge.x,edge.z,room));
 assert.ok(h.dock.target(player.x,player.z,0));
 assert.equal(h.dock.target(player.x,player.z,Math.PI),null);
 assert.equal(h.dock.target(start.x,start.z,0),null);
});
