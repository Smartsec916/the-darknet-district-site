/* "After you fly to the Stale System, before you land at Low Quay there's a space station graphic that's not supposed to be there" (the owner, 8 Dec 2026).
   The flight scene built a generic station for every destination except Vesper and open-space arrival points, so places on the ground (Low Quay, NeoChinatown,
   Vantor...) showed a station before their descent. Places on the ground get no station; real stations keep theirs. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const U=require('../void-runner/universe.js');
const src=fs.readFileSync(require.resolve('../void-runner/babylon-renderer.js'),'utf8');

test('places on the ground are planetside, stations are not',()=>{
 for(const id of ['low-quay','earth','mars'])assert.equal(U.planetside(id),true,id);
 for(const id of ['meridian','vigil','holdfast'])assert.equal(U.planetside(id),false,id);
});

test('the flight scene builds no space station for a place on the ground',()=>{
 assert.match(src,/\}else if\(VoidUniverse\.openSpace\(id\)\|\|VoidUniverse\.planetside\?\.\(id\)\)\{\s*station=new b\.TransformNode\('open-space-origin',scene\)/);
 for(const id of ['stale-arrival','sol-arrival','stale-outer-lane','stale-graveyard','stale-relay-09'])assert.equal(U.openSpace(id),true,id+' is open space: no station is built there');
 for(const id of ['meridian','crosspoint','low-quay'])assert.equal(U.openSpace(id),false,id);
 assert.match(src,/\}else station = stationModel\(id, spaceRoot,true\);/);
});
