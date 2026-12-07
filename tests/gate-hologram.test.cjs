// The building-sized Lil Pinky hologram over the North Gate (the owner, 7 Dec 2026; void-runner/gate-hologram.js).
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const H=require('../void-runner/gate-hologram.js'),Q=require('../void-runner/ncz-quarters.js');
const pinky=H.HOLOGRAMS.find(h=>h.id==='north-gate-lil-pinky');
test('Lil Pinky stands over the North Gate, between Old Town and The Avenue, and is built in both',()=>{
 const g=Q.GATES.find(g=>g.id==='north');assert.equal(pinky.gate,'north');assert.deepEqual(new Set(pinky.quarters),new Set([g.ends.lo.quarter,g.ends.hi.quarter]));
 assert.deepEqual(new Set(pinky.quarters),new Set(['oldtown','avenue']));
 const [x,z]=pinky.at,[x0,x1,z0,z1]=g.rect;assert.ok(x>x0&&x<x1&&z>z0&&z<z1,'over the gate itself');
 assert.ok(g.bridge,'on the bridge building over the gate');assert.ok(pinky.roof>=25,'on its roof (ncz-gates.js: top 25)');});
test('she is building-sized, stands on the projector, and turns to face the viewer from either side',()=>{
 const p=H.plan(pinky);assert.ok(pinky.height>=20,'building-sized');assert.ok(Math.abs(p.headY-p.feetY-pinky.height)<1e-9);assert.ok(p.feetY>pinky.roof&&p.feetY<pinky.roof+2);
 const src=fs.readFileSync(path.join(__dirname,'../void-runner/gate-hologram.js'),'utf8');assert.match(src,/BILLBOARDMODE_Y/);assert.match(src,/backFaceCulling=false/);});
test('the picture is a flat frame sheet with a code-made hologram look; nothing loads a model',()=>{
 const src=fs.readFileSync(path.join(__dirname,'../void-runner/gate-hologram.js'),'utf8');assert.ok(!/ImportMesh|loadContainer|AnimationGroup|\.glb|\.vrpak|crowd:/.test(src));
 assert.match(pinky.sheet.src,/^assets\/ads\/holo\/[a-z0-9-]+\.webp$/);assert.equal(pinky.sheet.frames<=pinky.sheet.cols*pinky.sheet.rows,true);
 for(const w of ['scan','sweep','flick','glitch','opacity'])assert.ok(src.includes(w),w);
 assert.ok(pinky.opacity>0&&pinky.opacity<.8,'slightly more transparent than the first pass (the owner, 7 Dec 2026)');});
test('the sheet is a licensed render: kept out of the public repository, loaded before the gates, and the game still runs without it',()=>{
 const ig=fs.readFileSync(path.join(__dirname,'../.gitignore'),'utf8');assert.match(ig,/^\/void-runner\/assets\/ads\/holo\/\r?$/m);
 const html=fs.readFileSync(path.join(__dirname,'../void-runner.html'),'utf8');assert.ok(html.indexOf('void-runner/gate-hologram.js')>0&&html.indexOf('void-runner/gate-hologram.js')<html.indexOf('void-runner/ncz-gates.js'));
 const gates=fs.readFileSync(path.join(__dirname,'../void-runner/ncz-gates.js'),'utf8');assert.match(gates,/VoidGateHologram\?\.build/);assert.match(gates,/holo\?\.dispose\(\)/);assert.match(gates,/holo\?\.tick\(dt\)/);
 const g=H.build({});assert.equal(g.list.length,0);g.tick(.1);g.dispose();});
