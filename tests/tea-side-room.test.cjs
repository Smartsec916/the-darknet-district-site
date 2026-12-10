// The underground tea room's side room (the owner, 10 Dec 2026, on a marked-up map of the room: "Make the tea room a little bigger, and have the mission meeting be on the
// added side"): the room keeps its place and its seats, a raised tatami side room with two low tables opens off its east wall, and Mission 004's two associates meet there.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const R=f=>path.join(__dirname,'..',f),read=f=>fs.readFileSync(R(f),'utf8');
const M=require(R('void-runner/modules.js')),U=require(R('void-runner/ncz-underground.js')),MS=require(R('void-runner/main-story.js')),MM=require(R('void-runner/mission-mechanics.js')),C=require(R('void-runner/crowd.js'));
const T=M.TYPES['tea-under'],tea=U.MODS.find(m=>m.id==='tea'),world=(x,z)=>U.localToWorld(tea,x+T.ox,z).map(v=>+v.toFixed(2));   // the room's own metres -> the world
const solids=()=>U.walking().solids.filter(s=>s.open!==true),inBox=(s,x,z,m=0)=>Math.abs(x-s.position[0])<s.size[0]/2+m&&Math.abs(z-s.position[2])<s.size[2]/2+m;
const free=(x,z,m=.25)=>!solids().some(s=>!s.door&&inBox(s,x,z,m));

test('the room is two cells wider and everything that was in it stands where it stood',()=>{
 assert.deepEqual([T.w,T.d,T.ox],[5,3,-2]);assert.deepEqual(U.SIZE['tea-under'],[5,3]);
 assert.deepEqual(U.placeById('under-tea-room').rects,[[-9.73,-3.73,-106.5,-96.5]],'the same west, east and south sides; 4 m more to the north');
 assert.deepEqual(U.placeById('under-tea-room').at,[-6.73,-103.5],'its middle is still the middle of the room itself');
 const host=U.spots().find(s=>s.id==='under-tea-room/host');assert.deepEqual([host.x,host.z,host.yaw],[-7.83,-103.4,1.5708]);
 const seat=id=>U.seatsAll().find(s=>s.id==='under-tea-room-'+id);assert.deepEqual([seat('cushion-a-s').x,seat('cushion-a-s').z],[-4.43,-105.5]);assert.deepEqual([seat('cushion-c-e').x,seat('cushion-c-e').z],[-5.13,-100.95]);
 // both doors where they were: the front door on the trunk, the hidden back door on the sleeping room
 const doors=U.walking().solids.filter(s=>s.door&&/tea\./.test(s.door)).map(s=>[s.position[0],s.position[2]]).sort((a,b)=>a[0]-b[0]);assert.deepEqual(doors,[[-9.73,-103.5],[-3.73,-103.5]]);
 assert.deepEqual(M.problems({id:'t',door:'x',...M.template('tea-under')}),[],'the preview template still fits together');
 for(const m of U.MODS)if(m.id!=='tea'){const [a,b,c,d]=U.footprint(m),[x0,x1,z0,z1]=U.footprint(tea);assert.ok(b<=x0+1e-6||a>=x1-1e-6||d<=z0+1e-6||c>=z1-1e-6,m.id+' does not overlap the tea room');}});

test('the side room: through the open half of the sliding doors, a strip of floor, the raised tatami with two tables and five cushions to sit on',()=>{
 const f=id=>T.furn.find(q=>q[5]===id).map((v,i)=>i<2?+(v-T.ox).toFixed(3):v),W=T.plan.wing,[O0,O1]=W.open,[D0,D1]=W.door;
 assert.deepEqual([f('wall-e-s')[3],f('wall-e-n')[2]],[O0,O1],'the old east wall ends either side of the opening');assert.deepEqual(f('wing-door').slice(2,4),[D0,D1]);assert.equal(D1,O1,'the shut leaf is the north one');assert.ok(D0-O0>=1.4,'at least 1.4 m to walk in through');
 assert.ok(f('wing-door')[4]>=2&&f('wall-e-n')[4]>=3,'full height');
 const mid=(O0+D0)/2;for(const x of [2.5,3,3.3,3.52])assert.ok(free(...world(x,mid)),'walkable through the opening at x '+x);assert.ok(!free(...world(3.03,(D0+D1)/2),0),'the shut leaf is solid');
 for(let z=-2.6;z<=1.2;z+=.2)assert.ok(free(...world(3.52,z)),'the strip of floor at z '+z.toFixed(1));
 assert.ok(!free(...world(5,-.5),0)&&!free(...world(6.3,0),0)&&!free(...world(4.5,2.2),0),'the raised floor is furniture (one sits from the strip); beyond the side room is solid');
 // its seats: in the tea room, on the tatami, a walkable place on the strip to sit down from, the floor poses
 const seats=U.seatsAll().filter(s=>/^under-tea-room-cushion-[de]-/.test(s.id));assert.deepEqual(seats.map(s=>s.id.slice(23)).sort(),['d-s','d-w','e-n','e-s','e-w']);
 const dais=f('dais-e');for(const s of seats){assert.equal(s.place,'under-tea-room');assert.equal(U.placeAt(s.x,s.z),'under-tea-room');assert.equal(s.h,.27);assert.deepEqual(s.poses,['kneel','cross','knees']);assert.ok(free(s.stand[0],s.stand[1]),s.id+' stand point');}
 for(const q of T.sits.filter(q=>/^cushion-[de]-/.test(q[0]))){const x=q[1]-T.ox;assert.ok(x-.27>=dais[0]&&x+.27<=dais[1]&&q[2]-.27>=dais[2]&&q[2]+.27<=dais[3],q[0]+' lies on the raised floor');}
 // no two cushions overlap (the tables stand far enough apart), none pokes into a wall
 const b=read('void-runner/module-build.js');assert.match(b,/lowTable\(a,b,z0,z1,\.18,'swn'\)/,'cushions on the south, west and north of each table');
 const cush=W.tables.flatMap(([x0,x1,z0,z1])=>[[(x0+x1)/2,z0-.35],[(x0+x1)/2,z1+.35],[x0-.35,(z0+z1)/2]]);for(let i=0;i<cush.length;i++)for(let j=i+1;j<cush.length;j++)assert.ok(Math.abs(cush[i][0]-cush[j][0])>=.54||Math.abs(cush[i][1]-cush[j][1])>=.54,'cushions '+i+' and '+j+' apart');});

test('Mission 004: the two associates kneel at the side room\'s far table, facing each other; the player can listen from a seat nearby',()=>{
 const cast=MS.M004.cast,a1=cast.find(c=>c.id==='tea-associate-1'),a2=cast.find(c=>c.id==='tea-associate-2'),seat=id=>U.seatsAll().find(s=>s.id==='under-tea-room-'+id);
 assert.deepEqual(MM.castProblems(MS.M004),[]);
 for(const [c,id] of [[a1,'cushion-e-n'],[a2,'cushion-e-s']]){const s=seat(id);assert.deepEqual([c.x,c.z],[s.x,s.z],c.id+' on '+id);assert.ok(Math.abs(c.yaw-s.yaw)<.002,'facing the table');assert.equal(c.y,+(U.Y+s.h).toFixed(2),'on the cushion\'s top');
  assert.equal(c.clip,'floor-kneel');assert.ok(C.clips[c.model].includes('floor-kneel'),c.model+' has the pose');assert.equal(c.place,'under-tea-room');assert.equal(U.placeAt(c.x,c.z),'under-tea-room');assert.deepEqual([c.from,c.until],['travel','overhear']);}
 assert.ok(Math.abs(Math.abs(a1.yaw-a2.yaw)-Math.PI)<.01,'facing each other');assert.ok(Math.abs(Math.hypot(a1.x-a2.x,a1.z-a2.z)-1.5)<.01,'across the table');
 // the listening steps measure from Associate 1: seats and standing room between "too close" and "too far"
 const over=MS.M004.objectives.find(o=>o.id==='overhear'),near=MM.near(over),close=MM.close(over),d=p=>Math.hypot(p.x-a1.x,p.z-a1.z);
 const good=U.seatsAll().filter(s=>s.place==='under-tea-room'&&![a1,a2].some(c=>c.x===s.x&&c.z===s.z)&&d(s)>close&&d(s)<=near).map(s=>s.id.slice(15));
 for(const id of ['cushion-d-w','cushion-d-s','cushion-c-e','cushion-c-n'])assert.ok(good.includes(id),'one can listen from '+id);
 const [sx,sz]=world(3.52,-1.8);assert.ok(free(sx,sz)&&d({x:sx,z:sz})>close&&d({x:sx,z:sz})<=near,'or standing on the strip of floor');
 // a seated speaker keeps the pose while talking (the standing talk / idle clips are for standing cast)
 assert.match(read('void-runner/mission-mechanics-game.js'),/if\(\/\^floor-\/\.test\(c\.clip\|\|''\)\)continue;/);});

test('when they leave, they walk out through the opening and the front door on clear floor',()=>{
 const g=read('void-runner/mission-mechanics-game.js'),m=/x\.pos\.z>-100\.5\?(\[\[x\.pos\.x,[^\]]+\](?:,\[[^\]]+\])+\])/.exec(g);assert.ok(m,'the side room\'s way out');
 for(const a of MS.M004.cast){const route=JSON.parse(m[1].replace('x.pos.x',String(a.x)));assert.ok(a.z>-100.5);let from=[a.x,a.z];
  route.forEach((to,i)=>{const n=Math.ceil(Math.hypot(to[0]-from[0],to[1]-from[1])/.1);for(let k=i?0:Math.ceil(n*.9);k<=n;k++){const x=from[0]+(to[0]-from[0])*k/n,z=from[1]+(to[1]-from[1])*k/n;
    assert.ok(!solids().some(s=>!s.door&&!/dais-e$/.test(s.id)&&inBox(s,x,z,.12)),a.id+' leg '+i+' at '+x.toFixed(2)+','+z.toFixed(2));}from=to;});
  assert.deepEqual(route.at(-1),[-2.73,-99.8],'round the tunnel corner, as before');}});

test('a published copy of the mission that still has them in front of the tea station moves with the room; one the owner placed stays',()=>{
 const old=[{id:'tea-associate-1',name:'Associate 1',model:'npc-office-m',place:'under-tea-room',x:-6.55,z:-104.2,y:-3,yaw:1.57,clip:'talk',from:'travel',until:'overhear'},{id:'tea-associate-2',name:'Associate 2',model:'npc-executive',place:'under-tea-room',x:-5.25,z:-104.2,y:-3,yaw:-1.57,clip:'listen',from:'travel',until:'overhear'}];
 const tree=cast=>({id:MS.TREE_ID,missions:[{...JSON.parse(JSON.stringify(MS.M004)),cast:JSON.parse(JSON.stringify(cast))}]});
 const a=tree(old);assert.equal(MS.refreshTeaInstruction(a),2);assert.deepEqual(a.missions[0].cast,MS.M004.cast);assert.equal(MS.refreshTeaInstruction(a),0,'once');
 const moved=JSON.parse(JSON.stringify(old));moved[0].x=-6.9;moved[1].clip='drink';const b=tree(moved);assert.equal(MS.refreshTeaInstruction(b),0);assert.deepEqual(b.missions[0].cast,moved,'the owner\'s own placement is kept');});
