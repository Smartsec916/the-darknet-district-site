/* Natural cornering for every walking NPC (void-runner/npc-corner.js; the owner, 3 Dec 2026). */
'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const C=require('../void-runner/npc-corner.js'),E=require('../void-runner/npc-escort.js');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const L=[{x:0,z:0},{x:0,z:10},{x:10,z:10}];
test('a right-angle corner becomes a curve: no single change of heading is sharp, and the ends do not move',()=>{
 const r=C.round(L);
 assert.deepEqual(r[0],L[0]);assert.deepEqual(r[r.length-1],L[2]);
 assert(Math.abs(C.sharpest(L)-Math.PI/2)<1e-9);assert(C.sharpest(r)<.45,'at most about 25 degrees a step, was 90');
 assert(C.length(r)<C.length(L),'the inside of the corner is cut');assert(C.length(r)>C.length(L)-1,'only slightly');
 for(const p of r)assert(p.x>=-1e-9&&p.z<=10+1e-9&&p.x<=10&&p.z>=0,'the curve stays inside the corner');
});
test('the same shape comes back as went in, and short routes and gentle bends are left alone',()=>{
 const arr=C.round([[0,0],[0,10],[10,10]]);assert(Array.isArray(arr[0]));assert.deepEqual(arr[0],[0,0]);assert.deepEqual(arr[arr.length-1],[10,10]);
 assert.deepEqual(C.round([{x:0,z:0},{x:1,z:1}]),[{x:0,z:0},{x:1,z:1}]);
 const gentle=[{x:0,z:0},{x:0,z:5},{x:.5,z:10}];assert.deepEqual(C.round(gentle),gentle);
 const back=[{x:0,z:0},{x:0,z:5},{x:0,z:0}];assert.deepEqual(C.round(back),back,'a turn straight back is not a corner to cut');
});
test('a curve never passes through anything: it shrinks, and with no clear curve the corner stays as it was',()=>{
 const post=(x,z)=>Math.hypot(x-.35,z-9.65)<.3;      // something standing just inside the corner
 const r=C.round(L,{hit:post});
 for(let i=1;i<r.length;i++)for(let s=0;s<=20;s++)assert(!post(r[i-1].x+(r[i].x-r[i-1].x)*s/20,r[i-1].z+(r[i].z-r[i-1].z)*s/20),'clear of the post');
 assert(r.length>3,'a smaller curve was found');
 assert.deepEqual(C.round(L,{hit:(x,z)=>x>.01&&x<9.99&&z<9.99}),L,'everything inside the corner is blocked: the walkable sharp corner is kept');
});
test('two corners on one short leg do not overlap, and the last stretch into the end point is straight',()=>{
 const z=[{x:0,z:0},{x:0,z:4},{x:1,z:4},{x:1,z:8}],r=C.round(z);
 for(let i=1;i<r.length;i++)assert(r[i].z>=r[i-1].z-1e-9,'never doubles back');
 const n=r.length,dx=r[n-1].x-r[n-2].x;assert(Math.abs(dx)<1e-9,'arrives along the last leg');assert(r[n-1].z-r[n-2].z>2);
});
test('the body eases toward its heading: never a snap, never past the target, the short way round',()=>{
 let yaw=0;const steps=[];for(let i=0;i<30;i++){const y=C.ease(yaw,Math.PI/2,1/30);steps.push(y-yaw);yaw=y;}
 assert(Math.max(...steps)<.4);assert(yaw>Math.PI/2*.99&&yaw<=Math.PI/2+1e-9);
 assert(C.ease(3,-3,1/60)>3,'from 3 to -3 radians goes on through pi, not back through zero');
 assert.equal(C.ease(1,2,0),1);assert.equal(C.ease(1,2,10),2,'a long frame lands on the target, not beyond it');
});
test('the shared pathfinder hands out rounded routes that still clear every obstacle and still end exactly at the goal',()=>{
 const solids=[{position:[5,1,5],size:[6,2,6]}],a={x:0,z:5},b={x:10,z:5};
 const sharp=E.gridRoute(a,b,solids,{round:false}),soft=E.gridRoute(a,b,solids);
 assert(sharp&&soft);assert(C.sharpest([a,...sharp])>1,'the plain route has a hard corner');assert(C.sharpest([a,...soft])<.4,'the rounded one does not');
 const end=soft[soft.length-1];assert(Math.hypot(end.x-b.x,end.z-b.z)<1e-9);
 const pts=[a,...soft];for(let i=1;i<pts.length;i++)for(let s=0;s<=10;s++){const x=pts[i-1].x+(pts[i].x-pts[i-1].x)*s/10,z=pts[i-1].z+(pts[i].z-pts[i-1].z)*s/10;assert(!(x>2.05&&x<7.95&&z>2.05&&z<7.95),'through the block at '+x.toFixed(2)+','+z.toFixed(2));}
});
test('the mission arrow keeps its plain route; the page loads the cornering before the pathfinder',()=>{
 const g=read('void-runner/guide-route.js');assert.equal((g.match(/gridRoute\(/g)||[]).length,(g.match(/round:false/g)||[]).length);
 const html=read('void-runner.html');assert(html.indexOf('void-runner/npc-corner.js')>0&&html.indexOf('void-runner/npc-corner.js')<html.indexOf('void-runner/npc-escort.js'));
 assert.equal(html,read('static/void-runner.html'));
});
