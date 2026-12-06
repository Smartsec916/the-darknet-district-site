'use strict';
// Low Quay (Stale System): the pure rules in void-runner/low-quay.js (berth terminals, the stair walk height, the layout).
const test=require('node:test'),assert=require('node:assert/strict');
const LQ=require('../void-runner/low-quay.js');
const blocked=(x,z,loc)=>loc.solids.some(s=>Math.abs(x-s.position[0])<s.size[0]/2+.38&&Math.abs(z-s.position[2])<s.size[2]/2+.38);

test('berth terminal: no ship, same berth, and calling the ship to another berth',()=>{
 assert.equal(LQ.plan({shipAccess:'none',at:1,target:3}).kind,'none');
 assert.equal(LQ.plan({shipAccess:'granted',at:1,target:1}).kind,'here');
 const move=LQ.plan({shipAccess:'granted',at:1,target:2});
 assert.deepEqual([move.kind,move.from,move.to,move.swap],['move',1,2,null]);
 // a berth held by a parked craft: the craft swaps to the berth the ship leaves
 assert.equal(LQ.plan({shipAccess:'granted',at:1,target:4,craftAt:[0,4,5]}).swap,4);
 for(const bad of [-1,6,1.5,'2',undefined])assert.equal(LQ.plan({shipAccess:'granted',at:1,target:bad}).kind,'none');
});

test('six berths, one terminal each, each terminal reachable on foot',()=>{
 assert.equal(LQ.BERTHS.length,6);assert.equal(LQ.TERMINAL_AT.length,6);
 const L=LQ.layout(),terms=L.interactions.filter(i=>i.action==='quay-terminal');
 assert.deepEqual(terms.map(t=>t.berth),[0,1,2,3,4,5]);
 for(const t of terms)assert.ok(!blocked(t.position[0],t.position[2],L),'terminal '+t.id+' stands clear');
 assert.ok(!blocked(L.spawn[0],L.spawn[2],L),'spawn is clear');
});

test('the stairs: walk height is 0 in the station, the city level on the quay, a straight ramp between',()=>{
 const [a,b]=LQ.STAIRS,Y=LQ.CITY_Y;
 assert.equal(LQ.groundHeight(-423),0);assert.equal(LQ.groundHeight(a),0);assert.equal(LQ.groundHeight(b),Y);assert.equal(LQ.groundHeight(400),Y);
 assert.ok(Math.abs(LQ.groundHeight((a+b)/2)-Y/2)<1e-9);
 let prev=-1;for(let z=a-2;z<=b+2;z+=.5){const h=LQ.groundHeight(z);assert.ok(h>=prev);prev=h;}
 // a gentle enough climb to walk: under 30 degrees
 assert.ok(Math.atan2(Y,b-a)<Math.PI/6);
});

test('the train stops and the stairwell are on open floor; the quay edge beside the stairwell is closed',()=>{
 const L=LQ.layout();
 for(const t of L.interactions.filter(i=>i.action==='quay-train'))assert.ok(!blocked(t.position[0],t.position[2],L),t.id);
 // the ride ends at x 0 on each platform
 assert.ok(!blocked(0,-353,L));assert.ok(!blocked(0,275,L));
 // up the stairs: open from the platform to the quay
 for(let z=290;z<=330;z+=1)assert.ok(!blocked(-8,z,L),'stairwell z '+z);
 // beside the stairwell, at its height, there is no floor: closed
 for(const x of [-30,10,40])assert.ok(blocked(x,309,L),'edge x '+x);
 // everything lies inside the bounds
 for(const s of L.solids)assert.ok(Math.abs(s.position[2])<=L.bounds[1]+40);
});
test('the Low Quay Map App uses the rail prompts and both clubs\' actual doorways',()=>{
 const quay=require('../void-runner/low-quay.js');
 const CL=require('../void-runner/low-quay-club.js'),DOOR=CL.east.DOOR;
 const space=require('../void-runner/area-map.js').register(quay.mapSpace);
 const map=space.model();
 assert.equal(quay.layout().mapSpace,space.id);
 assert.equal(space.publicMap,true);
 const at=id=>{const p=map.pois.find(p=>p.id===id);return [p.x,p.z];};
 for(const stop of quay.interactions().filter(p=>p.action==='quay-train'))assert.deepEqual(at(stop.id),[stop.position[0],stop.position[2]]);
 assert.deepEqual(at('low-quay-plug-play'),[DOOR.x,DOOR.z]);
 assert.deepEqual(at('low-quay-nightclub-west'),[CL.west.DOOR.x,CL.west.DOOR.z]);
 assert.equal(map.buildings.filter(b=>b.featured).length,2,'both nightclubs');
 // the window slot ids and the store ids are never map labels (the owner: hidden in game)
 assert.ok(!map.pois.some(p=>/lq-window|^low-quay-store-/.test(p.id)));
 assert.ok(map.pois.some(p=>p.id==='low-quay-freight-store'));
 assert.deepEqual(map.rail.map(([a,b])=>[a[1],b[1]]),quay.TRACKS.map(()=>[at('quay-train-pad')[1],at('quay-train-city')[1]]));
});

test('canal rails finish at both ends of every deck and leave the entire bridge mouth clear',()=>{
 const {BRIDGES,canalRailSpans}=require('../void-runner/low-quay.js');
 for(const [id,[x0,x1,z0,z1]] of Object.entries(BRIDGES)){
  const [a,b]=id==='south'?[z0,z1]:[x0,x1],spans=canalRailSpans(a,b);
  assert.equal(spans[0][0],a);assert.equal(spans.at(-1)[1],b);
  const gap=id==='south'?[x0,x1]:[z0,z1];
  const bank=canalRailSpans(gap[0]-9.5,gap[1]+9.5,[gap]);
  assert.ok(bank.every(([s,t])=>t-s<=4&&(t<=gap[0]||s>=gap[1])));
  assert.ok(bank.some(([,t])=>t===gap[0])&&bank.some(([s])=>s===gap[1]));
 }
});
