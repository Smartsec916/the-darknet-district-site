'use strict';
// The Low Quay city redesign (the owner's concept map, 28 Nov 2026; void-runner/low-quay.js ROWS, CANAL, BRIDGES, STORES; low-quay-court.js; low-quay-club.js VENUES).
// Regressions around what must work: the main walk from the stairs' top over the footbridge into the courtyard is wide and unobstructed; both nightclubs are reached
// on foot; the core blocks mirror across the walk; the side passages are staggered row to row; the dancer windows' slot ids are unique, stable and never on the main walk;
// the two food stand spots and the two Unidentified Store alcoves are mirrored (the alcoves open and walkable); the canal rings the core and keeps everyone out of the water.
const test=require('node:test'),assert=require('node:assert/strict');
const LQ=require('../void-runner/low-quay.js'),CO=require('../void-runner/low-quay-court.js'),CL=require('../void-runner/low-quay-club.js');
const R=.38,L=LQ.layout(),hit=(x,z,r=R)=>L.solids.some(s=>Math.abs(x-s.position[0])<s.size[0]/2+r&&Math.abs(z-s.position[2])<s.size[2]/2+r);
const blocked=(x,z)=>Math.abs(x)>L.bounds[0]-R||Math.abs(z)>L.bounds[1]-R||hit(x,z);
const {AXIS,WALK,ROWS,PASSAGE,CANAL,BRIDGES,STORES,CORE_BLOCKS,mirrorX}=LQ,near=(a,b)=>Math.abs(a-b)<1e-9;
// one flood over the whole city level from the top of the station stairs (0.25 m grid), following the walk height (a step of more than a riser is not walked)
const S=.25,X0=-L.bounds[0],X1=L.bounds[0],Z0=LQ.STAIRS[1]+.4,Z1=L.bounds[1],nx=Math.round((X1-X0)/S)+1,nz=Math.round((Z1-Z0)/S)+1,seen=new Uint8Array(nx*nz);
{const id=(i,j)=>j*nx+i,q=[[Math.round((AXIS-X0)/S),0]];seen[id(...q[0])]=1;
 while(q.length){const [i,j]=q.pop(),h=LQ.groundHeight(Z0+j*S,X0+i*S);for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1]]){const a=i+di,b=j+dj;if(a<0||b<0||a>=nx||b>=nz||seen[id(a,b)])continue;const xx=X0+a*S,zz=Z0+b*S;if(blocked(xx,zz)||Math.abs(LQ.groundHeight(zz,xx)-h)>.3)continue;seen[id(a,b)]=1;q.push([a,b]);}}}
const can=(x,z)=>!!seen[Math.round((z-Z0)/S)*nx+Math.round((x-X0)/S)];

test('the main walk: from the top of the station stairs, over the footbridge, straight into the courtyard, wide and never blocked',()=>{
 const z0=LQ.STAIRS[1],z1=CO.PLAZA.z0+3;assert.deepEqual([WALK.x0,WALK.x1],[-14,0],'as wide as the stairs');assert.equal((WALK.x0+WALK.x1)/2,AXIS);
 // no solid anywhere over the walk's full width, from the stairs' top into the court (the footbridge included)
 for(const s of L.solids){const [x,,z]=s.position,[w,,d]=s.size;assert.ok(!(x+w/2>WALK.x0&&x-w/2<WALK.x1&&z+d/2>z0&&z-d/2<z1),s.id+' stands on the main walk');}
 // walked in 5 cm steps along five lines across its width, level all the way (no step, no ramp)
 for(const x of [WALK.x0+R+.01,-10,AXIS,-4,WALK.x1-R-.01])for(let z=z0+.4;z<=z1;z+=.05){assert.ok(!blocked(x,z),'blocked at '+x.toFixed(2)+','+z.toFixed(2));assert.equal(LQ.groundHeight(z,x),LQ.CITY_Y);}
 const [bx0,bx1,bz0,bz1]=BRIDGES.south;assert.ok(bx0<=WALK.x0&&bx1>=WALK.x1&&bz0>=z0&&bz1<=CO.PLAZA.z0,'the footbridge carries the walk\'s full width');
 assert.ok(can(AXIS,CO.PLAZA.z0+3),'the court is reached from the stairs');
 // the court is centred on the walk, with a flight each side and the walkway on three sides
 assert.ok(near((CO.PLAZA.x0+CO.PLAZA.x1)/2,AXIS)&&near((CO.W_BAND[0]+CO.E_BAND[1])/2,AXIS));
});
test('both nightclubs are reached on foot from the stairs, every room marker included',()=>{
 for(const V of CL.VENUES){for(const [k,a] of Object.entries(V.APPROACH))assert.ok(can(a.x,a.z),V.id+' '+k+' at '+a.x+','+a.z);
  assert.ok(can(V.SPAWN.x,V.SPAWN.z),V.id+' just inside the door');}
});
test('the core blocks mirror across the main walk (footprints, heights and the openings between them)',()=>{
 assert.equal(CORE_BLOCKS.length%2,0);
 for(const b of CORE_BLOCKS){const m=[mirrorX(b[1]),mirrorX(b[0]),b[2],b[3],b[4]];assert.ok(CORE_BLOCKS.some(c=>c.every((v,i)=>near(v,m[i]))),'mirror of '+b);assert.ok(b[1]<=WALK.x0||b[0]>=WALK.x1,'off the walk '+b);}
 // the walk's two faces are mirror images, and so is the open ground: sampled across the core, a point is blocked exactly when its mirror is
 for(let z=CANAL.inner[2]+.5;z<CANAL.inner[3];z+=1.5)for(let x=AXIS;x<CANAL.inner[1];x+=.75)assert.equal(blocked(x,z)||hit(x,z,.05),blocked(mirrorX(x),z)||hit(mirrorX(x),z,.05),'asymmetric at '+x+','+z);
});
test('the side passages are narrower than the walk and staggered from row to row',()=>{
 assert.ok(PASSAGE<WALK.x1-WALK.x0);
 const pass=ROWS.map(r=>[WALK.x1+r.inner,WALK.x1+r.inner+PASSAGE]);
 for(let i=1;i<pass.length;i++){const [a0,a1]=pass[i-1],[b0,b1]=pass[i];assert.ok(a1<=b0||b1<=a0,'rows '+ROWS[i-1].id+' and '+ROWS[i].id+' do not line up');}
 assert.ok(new Set(pass.map(p=>p[0])).size===pass.length,'every row\'s passage is in its own place');
 // each passage is open from its row's south edge to its north edge, on both sides
 for(const [i,r] of ROWS.entries())for(const x of [(pass[i][0]+pass[i][1])/2,mirrorX((pass[i][0]+pass[i][1])/2)])for(let z=r.z0;z<=r.z1;z+=.5)assert.ok(can(x,z),r.id+' passage at '+x+','+z);
});
// Stable slot ids for casting dancers by window (the owner): never renumbered by accident. A layout change that moves a window must update this table on purpose.
const SLOTS=[['west','south',-22,340.25],['west','south',-22,344.75],['west','south',-22,349.25],['west','south',-22,353.75],['west','middle',-28,366],['west','middle',-28,370.5],['west','middle',-28,375],['west','middle',-28,379.5],['west','middle',-28,384],
 ['west','north',-24,396.25],['west','north',-24,400.75],['west','north',-24,405.25],['west','north',-24,409.75],['east','south',8,340.25],['east','south',8,344.75],['east','south',8,349.25],['east','south',8,353.75],
 ['east','middle',14,366],['east','middle',14,370.5],['east','middle',14,375],['east','middle',14,379.5],['east','middle',14,384],['east','north',10,396.25],['east','north',10,400.75],['east','north',10,405.25],['east','north',10,409.75]];
test('the dancer windows: unique stable slot ids lq-window-01..26, all on the side passages, none on the main walk; ids never drawn',()=>{
 const ids=CO.WINDOWS.map(w=>w.slot);assert.equal(new Set(ids).size,ids.length,'unique');assert.deepEqual(ids,[...ids].sort(),'sorted');
 assert.deepEqual(CO.WINDOWS.map(w=>[w.side,w.row,w.x,w.z]),SLOTS);assert.deepEqual(ids,SLOTS.map((_,i)=>'lq-window-'+String(i+1).padStart(2,'0')));
 assert.deepEqual(CO.WINDOW_ANCHORS.map(a=>a.id),ids,'each anchor carries its window\'s slot id');
 for(const w of CO.WINDOWS){const r=ROWS.find(r=>r.id===w.row),edge=w.side==='east'?WALK.x1+r.inner:mirrorX(WALK.x1+r.inner);assert.equal(w.x,edge,w.slot+' is on its side passage');
  assert.ok(w.x<WALK.x0-PASSAGE||w.x>WALK.x1+PASSAGE,w.slot+' is off the main walk');
  const [px]=[w.x-w.into*PASSAGE/2];assert.ok(can(px,w.z),w.slot+' is seen from the passage in front of it');}
 // west and east mirror each other, slot for slot
 for(let i=0;i<13;i++){const a=CO.WINDOWS[i],b=CO.WINDOWS[i+13];assert.ok(near(mirrorX(a.x),b.x)&&a.z===b.z&&a.row===b.row);}
 // hidden in game: nothing in the court's or the city's drawing code writes text from a window, and the map has no window label
 const source=require('node:fs').readFileSync('void-runner/low-quay-court.js','utf8');
 const windows=source.slice(source.indexOf('const frameM='),source.indexOf('// ---------- the food court ----------'));
 assert.ok(windows.length>0);assert.doesNotMatch(windows,/fillText|strokeText/);
});
test('exactly two food stand spots, mirrored, one each side of the courtyard; two Unidentified Store alcoves, mirrored, open and empty',()=>{
 assert.equal(CO.STANDS.length,2);const [w,e]=CO.STANDS;assert.equal(w.side,'west');assert.equal(e.side,'east');
 assert.ok(near(mirrorX(w.x),e.x)&&w.z===e.z&&near(w.yaw,-e.yaw));assert.ok(w.x<AXIS&&e.x>AXIS&&w.x>CO.PLAZA.x0&&e.x<CO.PLAZA.x1,'inside the court, either side');
 for(const s of CO.STANDS)assert.ok(can(s.x+Math.sin(s.yaw)*2,s.z+Math.cos(s.yaw)*2),s.id+' is reached from the court');
 assert.equal(STORES.length,2);const [sw,se]=STORES;assert.ok(STORES.every(s=>s.name==='Unidentified Store'));
 assert.ok(near(mirrorX(sw.rect[1]),se.rect[0])&&near(mirrorX(sw.rect[0]),se.rect[1])&&sw.rect[2]===se.rect[2]&&sw.rect[3]===se.rect[3]);
 for(const s of STORES){const [a0,a1,c0,c1]=s.rect,x=(a0+a1)/2;
  for(let z=c0-1;z<c1-R-.05;z+=.1)assert.ok(!blocked(x,z),s.id+' walkable to its back wall at '+z.toFixed(2));assert.ok(blocked(x,c1+.1),s.id+' has a back wall');
  assert.ok(can(x,c0+1),s.id+' reached from the stairs');assert.ok(!L.solids.some(o=>Math.abs(o.position[0]-x)<(a1-a0)/2&&o.position[2]>c0&&o.position[2]<c1),s.id+' is empty');}
});
test('the canal rings the core on all four sides, crossed only by its three bridges, and nobody reaches the water',()=>{
 const [ox0,ox1,oz0,oz1]=CANAL.outer,[ix0,ix1,iz0,iz1]=CANAL.inner,inWater=(x,z)=>x>ox0&&x<ox1&&z>oz0&&z<oz1&&!(x>ix0&&x<ix1&&z>iz0&&z<iz1);
 assert.ok(near((ox0+ox1)/2,AXIS)&&near((ix0+ix1)/2,AXIS),'centred on the walk');
 for(const c of CORE_BLOCKS)assert.ok(c[0]>=ix0&&c[1]<=ix1&&c[2]>=iz0&&c[3]<=iz1,'core block inside the ring '+c);
 const onBridge=(x,z)=>Object.values(BRIDGES).some(([a,b,c,d])=>x>=a&&x<=b&&z>=c&&z<=d);
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++)if(seen[j*nx+i]){const x=X0+i*S,z=Z0+j*S;if(inWater(x,z))assert.ok(onBridge(x,z),'in the water at '+x+','+z);}
 for(const [k,[a,b,c,d]] of Object.entries(BRIDGES))assert.ok(can((a+b)/2,(c+d)/2),k+' bridge crossed');
 assert.ok(can(ox0-3,400)&&can(ox1+3,400),'the West Quay and the east bank are reached over their bridges');
 assert.ok(BRIDGES.west[2]===BRIDGES.east[2]&&near(mirrorX(BRIDGES.west[1]),BRIDGES.east[0]),'the west and east bridges mirror');
});
test('the wider city opens nothing south of the stairs: the pad, line and station keep their old edges',()=>{
 for(const [x,z] of [[70,-400],[-70,-400],[80,0],[-80,200],[0,-458],[30,-470],[70,310],[-70,310]])assert.ok(blocked(x,z),'closed at '+x+','+z);
 assert.ok(!blocked(0,-423)&&!blocked(0,275),'the pad and the city platform stay open');
});

test('both food counters have accessible order prompts, map pins and catalog stock',()=>{
 const rules=require('../void-runner/consumables.js'),catalog=rules.seed();
 for(const stall of CO.STANDS){
  const prompt=LQ.interactions().find(p=>p.id===stall.id);
  assert.equal(prompt.action,'catalog-vendor');assert.equal(prompt.vendor,stall.id);
  assert.ok(can(prompt.position[0],prompt.position[2]));
  assert.equal(LQ.mapSpace.model().pois.find(p=>p.id===stall.id).name,stall.name);
  assert.deepEqual(rules.listing(catalog,stall.id,{},0).entries.map(e=>[e.item,e.price]),[[stall.item,stall.price]]);
 }
});

test('Low Quay apartment addresses are reachable, mirrored and clear of the reserved storefronts',()=>{
 const A=require('../void-runner/apartments.js'),doors=LQ.APARTMENT_DOORS;
 assert.equal(doors.length,18);
 assert.equal(new Set(doors.map(d=>d.id)).size,18);
 for(const side of ['west','east'])assert.equal(doors.filter(d=>d.side===side&&d.n[0]!==0).length,6);
 for(const d of doors){
  assert.ok(can(...d.front),d.id+' pedestrian approach');
  assert.ok(!LQ.STORES.some(({rect:[x0,x1,z0,z1]})=>d.x>=x0-1&&d.x<=x1+1&&d.z>=z0-1&&d.z<=z1+1));
  assert.equal(A.door(d.id).scene,'planet-low-quay');
  assert.equal(A.nearestDoor(...d.front,3,'city','low-quay')?.id,d.id);
  assert.ok(A.propertyRecord(d,null).units.length>0);
  assert.ok(LQ.mapSpace.model().pois.some(p=>p.id===d.id));
  assert.ok(doors.some(p=>p.side!==d.side&&near(p.x,mirrorX(d.x))&&p.z===d.z));
 }
});
