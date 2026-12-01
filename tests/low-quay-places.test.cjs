'use strict';
// PLUG & PLAY's own place id (owner-approved, 27 Nov 2026): registered in the place registry (mission editor pickers, triggers, photo locations) under
// Stale System > Low Quay, with rooms; the Dev Tools jump lists it and lands inside; the cloud save accepts the id as a place.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const P=require('../void-runner/places.js'),CL=require('../void-runner/low-quay-club.js'),LQ=require('../void-runner/low-quay.js');
test('low-quay-plug-and-play is a venue under Low Quay in the Stale System, with its rooms',()=>{
 const v=P.node('low-quay-plug-and-play');assert.ok(v);assert.equal(v.name,'Plug & Play');assert.equal(v.level,'venue');
 assert.deepEqual(P.path('low-quay-plug-and-play'),['stale-system','low-quay','low-quay-plug-and-play']);
 assert.equal(P.node('stale-system').system,'stale');assert.equal(P.node('low-quay').location,'low-quay');
 assert.ok(P.options().some(o=>o.id==='low-quay-plug-and-play'&&o.selectable),'pickable in the mission editor');
 for(const id of ['floor','stage','alcove','kitchen','backstage'])assert.equal(P.node('low-quay-plug-and-play-'+id).parent,'low-quay-plug-and-play');
 // a point in the scene resolves to the right room, in both venues (points in the club's design frame, placed by each venue)
 for(const V of CL.VENUES){const at=(x,z)=>P.deepest({scene:'planet-low-quay',x:V.toWorld(x,z)[0],z:V.toWorld(x,z)[1]});
  assert.equal(at(30.5,364.3),V.id+'-floor');assert.equal(at(30.4,371),V.id+'-stage','the audience viewing spot belongs to the stage room');assert.equal(at(35,381),V.id+'-kitchen');assert.equal(at(41,381),V.id+'-backstage');
  assert.equal(at(39.5,362),V.id+'-alcove');}
 assert.equal(P.deepest({scene:'planet-low-quay',x:0,z:-423}),null,'the pad is not in a club');
 assert.ok(P.chain('low-quay-plug-and-play-kitchen').includes('Plug & Play · Low Quay · Stale System'));
});
test('entering it: draft play and the Dev Tools jump land inside the club (the venue and each room at its own point), on open floor',()=>{
 const L=LQ.layout();
 for(const V of CL.VENUES){const v=P.node(V.id);assert.equal(v.level,'venue');assert.equal(v.parent,'low-quay');assert.equal(v.enter.location,'low-quay');const [x,,z]=v.enter.spawn;assert.ok(V.inside(x,z));
  assert.ok(!L.solids.some(s=>Math.abs(x-s.position[0])<s.size[0]/2+.38&&Math.abs(z-s.position[2])<s.size[2]/2+.38),V.id+' spawn is free');
  for(const id of ['floor','stage','alcove','kitchen','backstage'])assert.equal(P.node(V.id+'-'+id).parent,V.id);}
 assert.equal(P.node('low-quay-nightclub-west').name,'Hardwired');assert.ok(!P.node('low-quay-nightclub-west').proposed,'the owner named the west club Hardwired (29 Nov 2026)');
 const jumps=new Set(P.jumpLocations('low-quay').map(n=>n.id));
 for(const v of CL.VENUES)for(const id of [v.id,...P.NODES.filter(n=>n.parent===v.id).map(n=>n.id)])assert.ok(jumps.has(id),id+' is a jump destination');
});
test('the id fits the save formats (photo and trigger place ids) and no location id changed',()=>{
 for(const id of [...CL.VENUES.flatMap(V=>[V.id,...['floor','stage','alcove','kitchen','backstage'].map(r=>V.id+'-'+r)]),...LQ.STORES.map(s=>s.id),...P.jumpLocations('low-quay').map(n=>n.id)])assert.match(id,/^[a-z0-9][a-z0-9:>-]{0,63}$/,id);   // void_runner_api.py place pattern
 const man=JSON.parse(fs.readFileSync('void-runner/save-manifest.json','utf8'));assert.ok(man.locations.includes('low-quay'));assert.ok(man.systems.includes('stale'));
});
