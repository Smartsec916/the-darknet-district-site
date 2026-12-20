'use strict';
// The Low Quay nightclubs (void-runner/low-quay-club.js): one design, two venues: PLUG & PLAY east of the main walk and its mirror image west of it (the owner's city
// redesign, 28 Nov 2026). For EACH venue: the way in, the dining floor, the alcove, the kitchen and the backstage are reachable on foot from its side passage; each
// room's approach point is open floor; the glass is closed on the audience side; the dancers' route leads from the stage deck through the rear doorway into backstage.
// Points are written in the club's own design frame (the template) and placed into each venue with V.toWorld, so the two venues are checked against the same design.
const test=require('node:test'),assert=require('node:assert/strict');
const LQ=require('../void-runner/low-quay.js'),CL=require('../void-runner/low-quay-club.js'),PL=require('../void-runner/places.js');
const Crowd=require('../void-runner/crowd.js');
const R=.38,L=LQ.layout(),hits=(solids,x,z,r=R)=>solids.some(s=>Math.abs(x-s.position[0])<s.size[0]/2+r&&Math.abs(z-s.position[2])<s.size[2]/2+r);
const blockedBy=solids=>(x,z)=>Math.abs(x)>L.bounds[0]-R||Math.abs(z)>L.bounds[1]-R||hits(solids,x,z);
// flood fill on a 0.2 m grid over a venue and the passage in front of its door, from the passage
function reach(V,solids=L.solids){const blocked=blockedBy(solids),S=.2,[bx0,bx1,bz0,bz1]=V.block,x0=bx0-4,x1=bx1+4,z0=bz0-2,z1=bz1+2,nx=Math.round((x1-x0)/S),nz=Math.round((z1-z0)/S),seen=new Uint8Array(nx*nz),q=[];
 const id=(i,j)=>j*nx+i,[sx,sz]=V.toWorld(CL.DOOR.x-2,CL.DOOR.z),start=[Math.round((sx-x0)/S),Math.round((sz-z0)/S)];seen[id(...start)]=1;q.push(start);
 while(q.length){const [i,j]=q.pop();for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1]]){const a=i+di,b=j+dj;if(a<0||b<0||a>=nx||b>=nz||seen[id(a,b)])continue;if(blocked(x0+a*S,z0+b*S))continue;seen[id(a,b)]=1;q.push([a,b]);}}
 return (x,z)=>!!seen[id(Math.round((x-x0)/S),Math.round((z-z0)/S))];}
const S_RISER=CL.STAGE.h/CL.STAGE.steps;
for(const V of CL.VENUES){
 const can=reach(V),W=(x,z)=>V.toWorld(x,z),canT=(x,z)=>can(...W(x,z)),hitT=(x,z,r)=>hits(L.solids,...W(x,z),r);
 test(V.id+': the club replaces its block; its doorway is open from its side passage',()=>{
  const [cx,cz]=W(35,371);assert.ok(!L.solids.some(s=>/^block-/.test(s.id)&&Math.abs(s.position[0]-cx)<1&&Math.abs(s.position[2]-cz)<1),'the block box is gone');
  assert.ok(canT(27.5,371),'inside the doorway');assert.ok(V.inside(...W(30,371))&&!V.inside(...W(24,371)));assert.equal(CL.venueAt(...W(30,371)),V);
  // the door opens onto the venue's side passage (east venue: its west wall; west venue: its east wall)
  const row=LQ.ROWS.find(r=>V.DOOR.z>r.z0&&V.DOOR.z<r.z1),pa=LQ.WALK.x1+row.inner,pass=V.mirror?[LQ.mirrorX(pa+LQ.PASSAGE),LQ.mirrorX(pa)]:[pa,pa+LQ.PASSAGE];
  assert.ok(V.DOOR.x===pass[0]+(V.mirror?0:LQ.PASSAGE)||V.DOOR.x===pass[1]-(V.mirror?LQ.PASSAGE:0),'the door is on the side passage '+pass);
  assert.ok(can((pass[0]+pass[1])/2,V.DOOR.z),'the passage in front of the door is reached');
 });
 test(V.id+': dining floor, alcove, kitchen and backstage are reachable on foot',()=>{
  for(const [x,z,what] of [[30.4,371,'dining aisle'],[30.9,364.2,'between booths'],[39.5,363,'the alcove'],[34.65,380.5,'the kitchen'],[37.5,379.25,'between the island and the hatch'],[40.4,381,'the backstage room'],[41.6,370,'the corridor behind the stage']])
   assert.ok(canT(x,z),what+' at '+W(x,z));
 });
 test(V.id+': the space behind the glass outside the dancers\' steps is never reached; the kitchen and backstage doors are separate',()=>{
  for(const [x,z] of [[39.8,366],[39.8,374.5],[39.8,369.6],[39.8,372.4]])assert.ok(!canT(x,z),'off-limits '+W(x,z));
  const [,k1]=CL.SIDE.kitchenDoor,[b0]=CL.SIDE.backDoor;assert.ok(k1<b0-1,'the kitchen door is nearer the dining floor and clear of the backstage door');
 });
 test(V.id+': the audience-side glass is solid: the deck is reached only through the rear doorway, and every front, side and diagonal facet blocks',()=>{
  const S=CL.STAGE,a=S.apothem;
  // close the back door: with it shut nothing on the floor reaches the deck, so the front and side glass have no gap
  const [dx,dz]=W(CL.BACK.x+CL.BACK.t/2,CL.BACK.door.z),closed=reach(V,[...L.solids,{id:'test-shut',position:[dx,1,dz],size:[CL.BACK.t,2,CL.BACK.door.half*2+.1]}]);
  for(const [x,z] of [[S.x,S.z],[S.x+2,S.z+1],[S.x-2,S.z-1.5],[S.x,S.z+2.6],[S.x,S.z-2.6]])assert.ok(!closed(...W(x,z)),'the deck at '+W(x,z)+' is sealed from the audience');
  assert.ok(closed(...W(30.4,371)),'the audience floor is still open');
  // each facet except the rear one: points along the facet's normal through the glass are separated by glass
  for(let k=1;k<8;k++){const f=k*Math.PI/4,c=Math.cos(f),sn=Math.sin(f);
   for(const off of [-.8,0,.8]){const tx=-sn*off,tz=c*off;let blockedSeg=false;for(let d=a-.6;d<=a+.6;d+=.02)if(hitT(S.x+c*d+tx,S.z+sn*d+tz,.05))blockedSeg=true;assert.ok(blockedSeg,'facet '+k+' offset '+off+' is glass');}}
  // the rear facet is open only at its doorway
  const rearOpen=z=>{for(let x=S.x+a-.5;x<=S.x+a+.5;x+=.02)if(hitT(x,z,.05))return false;return true;};
  assert.ok(rearOpen(S.z),'the rear doorway is open');assert.ok(!rearOpen(S.z+S.rear.half+.3)&&!rearOpen(S.z-S.rear.half-.3),'glass either side of the rear doorway');
 });
 test(V.id+': each room marker is its own approach point: open floor with walking clearance, reached from the street door, inside its own room',()=>{
  const at=(x,z)=>PL.deepest({scene:'planet-low-quay',x,z}),seen=new Set();
  for(const room of ['floor','stage','alcove','kitchen','backstage']){
   const n=PL.node(V.id+'-'+room),A=V.APPROACH[room],[x,,z]=n.enter.spawn;
   assert.deepEqual([x,z,n.enter.yaw],[A.x,A.z,A.yaw],room+' enters at its approach point');assert.deepEqual(PL.target(n.id),[A.x,1.7,A.z],room+' target');
   assert.deepEqual([A.x,A.z],W(CL.APPROACH[room].x,CL.APPROACH[room].z),room+' is the design\'s point placed in this venue');
   assert.equal(n.enter.location,'low-quay');assert.ok(Number.isFinite(A.yaw));
   assert.ok(!hits(L.solids,x,z,R+.1),room+' marker has walking clearance');
   assert.ok(can(x,z),room+' marker reached on foot from the street door');
   assert.equal(at(x,z),n.id,room+' marker stands inside its own room');
   assert.equal(V.heightAt(x,z),0,room+' marker is on the floor');
   seen.add(x+','+z);}
  assert.equal(seen.size,5,'five different points, not one shared spawn');
  // the stage marker: an audience viewing spot in front of the front glass, facing the pole
  const A=V.APPROACH.stage,S=V.STAGE,dir=V.mirror?-1:1;assert.ok(dir*(S.x-A.x)>CL.STAGE.apothem+CL.STAGE.steps*CL.STAGE.stepDepth&&Math.abs(A.z-S.z)<.5);
  assert.ok(Math.abs(Math.atan2(S.x-A.x,S.z-A.z)-A.yaw)<.05,'faces the pole');
 });
 test(V.id+': the dancers\' route from the pole to the dressing room is clear of collision, the heights change one riser at a time, and it reaches backstage',()=>{
  const WP=V.STAGE_WAYPOINTS,route=CL.DANCER_ROUTE.map(k=>WP[k]);assert.ok(route.every(Boolean));
  for(const [k,[x,z,y]] of Object.entries(WP)){assert.ok(!hits(L.solids,x,z),k+' is clear');assert.ok(Math.abs(V.heightAt(x,z)-y)<1e-9,k+' height '+y);assert.ok(can(x,z),k+' is connected');}
  let last=V.heightAt(route[0][0],route[0][1]);
  for(let i=1;i<route.length;i++){const [x0,z0]=route[i-1],[x1,z1]=route[i],n=Math.ceil(Math.hypot(x1-x0,z1-z0)/.04);
   for(let j=0;j<=n;j++){const x=x0+(x1-x0)*j/n,z=z0+(z1-z0)*j/n;assert.ok(!hits(L.solids,x,z),'leg '+CL.DANCER_ROUTE[i]+' clear at '+x.toFixed(2)+','+z.toFixed(2));
    const h=V.heightAt(x,z);assert.ok(Math.abs(h-last)<=S_RISER+1e-9,'no drop of more than a riser at '+x.toFixed(2));last=h;}}
  assert.equal(PL.deepest({scene:'planet-low-quay',x:WP.dressing[0],z:WP.dressing[1]}),V.id+'-backstage');
  assert.equal(PL.deepest({scene:'planet-low-quay',x:WP.pole[0],z:WP.pole[1]}),V.id+'-stage');
  assert.equal(LQ.groundHeight(WP.pole[1],WP.pole[0]),LQ.CITY_Y+CL.STAGE.h,'the scene\'s walk height follows the deck');
  assert.equal(LQ.groundHeight(WP.corridor[1],WP.corridor[0]),LQ.CITY_Y);
 });
 test(V.id+': every diner sits inside the club, and the robot arms stand on the kitchen counters',()=>{
  for(const [x,z] of V.DINERS)assert.ok(V.inside(x,z),'diner at '+x+','+z);
  const [kx0,kx1,kz0,kz1]=V.rooms.kitchen[0];for(const a of V.ARMS)assert.ok(a.x>kx0&&a.x<kx1&&a.z>kz0&&a.z<kz1,a.id);
 });
}
test('the two venues are one design mirrored across the main walk: solids, rooms and markers reflect exactly; ids differ',()=>{
 const [E,Wv]=CL.VENUES,m=x=>2*LQ.AXIS-x;assert.equal(CL.AXIS,LQ.AXIS,'the club and the city share the walk\'s centre line');
 assert.ok(LQ.CORE_BLOCKS.some(b=>b.slice(0,4).every((n,i)=>n===E.block[i]))&&LQ.CORE_BLOCKS.some(b=>b.slice(0,4).every((n,i)=>n===Wv.block[i])),'each club is a core block');
 const se=E.solids(),sw=Wv.solids();assert.equal(se.length,sw.length);
 se.forEach((s,i)=>{const t=sw[i];assert.ok(Math.abs(m(s.position[0])-t.position[0])<1e-9&&s.position[2]===t.position[2]&&s.size.every((v,k)=>v===t.size[k]),s.id+' mirrors '+t.id);});
 assert.equal(new Set([...se,...sw].map(s=>s.id)).size,se.length*2,'solid ids are unique');
 for(const k of Object.keys(CL.APPROACH)){const a=E.APPROACH[k],b=Wv.APPROACH[k];assert.ok(Math.abs(m(a.x)-b.x)<1e-9&&a.z===b.z&&Math.abs(a.yaw+b.yaw)<1e-12,k);}
 assert.equal(Wv.DOOR.z,E.DOOR.z);assert.ok(Math.abs(m(E.DOOR.x)-Wv.DOOR.x)<1e-9);
 assert.notEqual(E.id,Wv.id);
});
test('Plug & Play keeps its pink and its brand; the west club is HARDWIRED, blue, with no dancers or rehearsal; no white light in either',()=>{
 const [E,Wv]=CL.VENUES,rgb=h=>[1,3,5].map(k=>parseInt(h.slice(k,k+2),16)),white=h=>{const c=rgb(h);return Math.min(...c)>200;};
 assert.equal(E.id,'low-quay-plug-and-play');assert.equal(E.tone,'pink');assert.equal(Wv.tone,'blue','the build recolours the west club\'s painted textures by this name');assert.ok(E.brand&&E.rehearsal);assert.ok(!Wv.brand&&!Wv.rehearsal);assert.equal(Wv.name,'Hardwired','the owner named it (29 Nov 2026)');assert.equal(Wv.sign,'HARDWIRED');assert.equal(E.sign,'PLUG & PLAY');assert.ok(!Wv.proposed);
 const le=E.lights(),lw=Wv.lights();assert.equal(le.length,lw.length);
 assert.ok(le.some(l=>{const [r,,b]=rgb(l.hex);return r>200&&b>100;}),'Plug & Play keeps its magenta key');
 for(const l of lw){const [r,g,b]=rgb(l.hex);assert.ok(b>r&&b>=g,'west club light '+l.hex+' is blue');}
 for(const l of [...le,...lw])assert.ok(!white(l.hex),'never white: '+l.hex);
 // the tint keeps darks dark and turns every saturated colour of the design blue
 for(const h of ['#ff2d96','#ff4fb0','#9a4dff','#ffae5c','#ffa040','#5a1a4a']){const [r,g,b]=rgb(CL.tintBlue(h));assert.ok(b>r,h+' -> '+CL.tintBlue(h));}
});
test('each diner has a registered crowd model and its configured animation clip',()=>{
 const models=CL.models();
 for(const [,,,look,clip] of CL.DINERS){
  assert.ok(models['crowd:'+look],'missing diner model '+look);
  assert.ok(Crowd.clips[look]?.includes(clip),look+' is missing animation '+clip);
 }
});

test('seated poses keep the diners on the cushions and clear of the curved backs',()=>{
 // Rear reach and shoe depth from the animated meshes, relative to each rig origin.
 const bounds={'npc-club-f':[.412,.063],'npc-club-m':[.574,.211],
  'npc-casual-f':[.539,.179],'npc-hacker':[.499,.052],
  'npc-cyber-pvc':[.438,.034],'npc-casual-m':[.596,.211],
  'npc-student':[.54,.143],'npc-lookout':[.414,.04]};
 for(const [x,z,yaw,look,clip,lift] of CL.DINERS){
  assert.ok(lift>0&&lift<.12,look+' seat height');
  const [rear,heel]=bounds[look];
  if(z<360){assert.ok(z-rear>CL.SOFAS[0].z0+.41,look+' clears the lounge pillows');continue;}
  const r=Math.min(...CL.BOOTHS.map(([bx,bz])=>Math.hypot(bx-x,bz-z)));
  assert.ok(r+rear<1.15,look+' clears the backrest');
  assert.ok(r+heel<.71,look+' clears the seat front');
  const hips=r+(clip==='sit' ? .36 : .28);
  assert.ok(hips>.79&&hips<1.04,look+' sits over the cushion');
  assert.ok(CL.BOOTHS.some(([bx,bz])=>Math.hypot(x+r*Math.sin(yaw)-bx,z+r*Math.cos(yaw)-bz)<.001),look+' faces the table');
 }
});
