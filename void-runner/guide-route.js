/* GUIDE ROUTE (pure rules: browser and Node tests; no DOM, no clock). The ONE place that decides where the yellow mission arrow points on foot and how it moves
   (the owner, 17 Nov 2026: "The mission arrow sometimes switches directions ... if it's pointing at a doorway and you walk slightly past the marker point the arrow
   points backwards for a bit ... look for other cases when this might happen so it's programming is set optimal for future missions").
   Every mission, old and future, goes through it: world-integration.js (and anything else) only says WHERE THE GOAL IS (trackedWalkWaypoint); the route, the
   next waypoint, the smoothing and the fading are decided here. Tunables: TUNE, below (docs/development/MISSION_EDITOR.md, "The guide arrow").

   Why it flipped: the arrow used to aim at ONE point, the middle of the District's security vestibule, until the scan swapped the street in. The checkpoint starts as
   soon as the player is within 1.2 m of that middle, and the player keeps walking while the doors seal, so they passed the point and the arrow turned 180 degrees
   for the whole scan; then it aimed straight at NULL through the vestibule's side wall. The arrow also aimed at where the point was ON SCREEN, and a point half a
   metre below the eyes and closer than about 2 m projects below the arrow's ring, so it turned to point down (backwards) just before the point was reached.

   How it works now:
   - The walkable world is a few REGIONS (rooms, the vestibule, NULL's entry and hall, Milked's lobbies, each gate lane, each street of each quarter) joined by
     PORTALS (doorways, door pairs, street junctions). A route is the cheapest chain of portals from the player's region to the goal's region (Dijkstra; tiny graph), then the goal.
   - A portal is a GATE, not a point: it is passed when the player is within passRadius of it OR has crossed its plane in the travel direction (planeMargin), within
     its width (+ planeSlack). Where the next leg turns away from straight through a door (out onto a street, out of a room into the hallway), an APRON point a little beyond
     it comes first, so the arrow points out of the door, not along the wall beside it.
   - Hysteresis: the route never goes back to an earlier waypoint unless the player is more than `backtrack` metres back through it. Re-planning keeps the waypoint
     the player is heading for (by id), and a route already in use wins ties (preferBonus), so equal lanes (the North Gate's two walkers' lanes) never alternate.
   - The arrow's WORLD direction is smoothed (damped, time-based, shortest arc: it never spins the long way round). It snaps, with a quick fade in, only on a new
     goal (a step change, STOP TRACKING then tracking again), a teleport, or a scene / area / quarter change. A moving goal (a person walking) is followed, smoothed.
   - Near the goal (horizontal distance under nearFade) the arrow fades, and under nearHide it is hidden, so it never jitters over a point you stand on, above or below.
   Saves: nothing is saved; a reload starts a fresh follower, which picks up the route from where the player stands. */
(function(root){
 'use strict';
 const TUNE={
  passRadius:1.6,     // m: a doorway counts as passed this close to its centre
  doorRadius:.5,      // m: ... a narrow room door of a location built from modules (1.04 m clear)
  planeMargin:.15,    // m: ... or this far through its plane, in the travel direction
  planeSlack:.8,      // m: beyond a doorway's half width, crossing its plane still counts
  apron:1.8,          // m: how far beyond a door its apron is
  apronRadius:.9,     // m: an apron counts as reached this close
  apronTurn:.6,       // rad (about 35 degrees): a door gets an apron when the next leg turns more than this from straight through it
  backtrack:2,        // m: how far back through a passed doorway before the route returns to it
  turnTime:.06,      // fast handoff around solid corners and narrow doors
  smoothTime:.2,      // s: the arrow settles on a new direction in about this long (95%)
  snapFade:.18,       // s: fade-in after a snap
  nearHide:1.5,       // m: closer than this to the goal (horizontally) the arrow is hidden
  nearFade:2.6,       // m: from here down to nearHide it fades out
  hold:.35,           // m: closer than this to a waypoint the direction is held, not recomputed
  teleport:4,         // m: a jump this big in one update is a teleport (snap)
  moveTime:.35,       // s: a moving goal is followed with this lag (95%)
  moveSnap:6,         // m: a goal that jumps further than this is snapped to
  preferBonus:4,      // m: a portal on the route already in use costs this much less
  bayPenalty:40,      // m: walkers use a gate's vehicle bay only if they are standing in it
  throughPenalty:30,  // m: each street door of a building with two (Milked's front and rear doors): a walk from street to street never cuts through it
  keep:8              // m: a waypoint in use stays in use across a region edge until passed, or this far away
 };
 const TAU=Math.PI*2;
 const wrap=a=>((a+Math.PI)%TAU+TAU)%TAU-Math.PI;
 // Damped, time-based, shortest-arc approach of `target` (radians). time: about 95% of the way after this many seconds.
 function smoothAngle(cur,target,dt,time=TUNE.smoothTime){if(!Number.isFinite(cur))return wrap(target);if(!(dt>0))return wrap(cur);const k=1-Math.exp(-dt*3/Math.max(1e-3,time));return wrap(cur+wrap(target-cur)*k);}
 const bearing=(from,to)=>Math.atan2(to.x-from.x,to.z-from.z);   // world yaw, the walker's convention (0 = +z, PI/2 = +x)
 const inRect=([x0,x1,z0,z1],x,z)=>x>=x0&&x<=x1&&z>=z0&&z<=z1;

 /* ---- the graph ---- region: {id, rects?, test?(x,z), outdoor?}; portal: {id, a, b, x, z, nx, nz (unit, from a into b), half, penalty?} */
 function graph(regions,portals,quarterAt,near,cross){
  const neighbours=new Map();
  for(const p of portals)for(const id of [p.a,p.b]){if(!neighbours.has(id))neighbours.set(id,[]);neighbours.get(id).push(p);}
  return {regions,portals,neighbours,quarterAt:quarterAt||null,near:near||null,cross:cross||null};}
 function regionAt(G,x,z,hint){if(!G||!Number.isFinite(x)||!Number.isFinite(z))return null;for(const r of G.regions){if(hint==='underground'&&r.quarter!=='underground'||hint&&hint!=='underground'&&r.quarter==='underground')continue;if(r.test?r.test(x,z):r.rects&&r.rects.some(q=>inRect(q,x,z)))return r.id;}
  if(hint==='underground'){for(const p of G.portals)if(p.transition&&p.inside&&Math.abs(x-p.inside.x)<=p.half+.38&&Math.abs(z-p.inside.z)<=p.half+.38)return p.b;}
  if(G.near){const n=G.near(x,z,hint);if(n)return n;}   // a doorstep or a kerb just off a street's rect
  if(G.quarterAt){const q=G.quarterAt(x,z,hint);if(q)return 'q:'+q;}return null;}

 // NeoChinatown's street and every building in it that has doors (one coordinate space: world metres). deps: {N: VoidNeoChinatown, QT: VoidQuarters, NC: VoidNightclub, MK: VoidMilked}.
 function neochinatown(d){const N=d.N,QT=d.QT,NC=d.NC,MK=d.MK,regions=[],portals=[];
  if(N&&N.toWorld){const L=(x,z)=>N.toWorld(x,z),lrect=([x0,x1,z0,z1])=>{const [ax,az]=L(x0,z0),[bx,bz]=L(x1,z1);return [Math.min(ax,bx),Math.max(ax,bx),Math.min(az,bz),Math.max(az,bz)];};
   // The District's own plan (neochinatown.js walls): local metres, door at (0,20); the half turn maps local +x to world -x and local +z to world -z.
   for(const [id,r] of [['district-vestibule',[-3,3,20,26]],['district-hall',[-3,3,26,70.5]],['district-pods',[-17,17,70.5,78.3]],['district-vr',[-17,-3,28,44]],['district-vend',[-7,-3,46.5,52.5]],
    ['district-arcade',[-10.5,-3,57.5,66.5]],['district-bar',[3,17,28,42]],['district-shop',[3,17,43,53]],['district-meeting',[3,15,56,69]]])regions.push({id,rects:[lrect(r)]});
   const lp=(id,a,b,lx,lz,nx,nz,half)=>{const [x,z]=L(lx,lz);portals.push({id,a,b,x,z,nx:-nx,nz:-nz,half});};
   lp('district-door','q:oldtown','district-vestibule',0,20,0,1,3);lp('district-inner-door','district-vestibule','district-hall',0,26,0,1,3);
   // the hallway's openings (the gaps between the hall-west / hall-east wall pieces), and the pod room at the end
   lp('district-vr-door','district-hall','district-vr',-3,34,-1,0,2.5);lp('district-vend-door','district-hall','district-vend',-3,49.5,-1,0,3);lp('district-arcade-door','district-hall','district-arcade',-3,62,-1,0,2.5);
   lp('district-bar-door','district-hall','district-bar',3,33,1,0,2.5);lp('district-shop-door','district-hall','district-shop',3,47,1,0,2.5);lp('district-meeting-door','district-hall','district-meeting',3,62.5,1,0,2);
   lp('district-pods-door','district-hall','district-pods',0,70.5,0,1,3);}
  if(NC&&NC.ENTRY&&NC.HALL){const E=NC.ENTRY;regions.push({id:'null-entry',rects:[E.rect]},{id:'null-hall',rects:[NC.HALL]});
   portals.push({id:'null-door',a:'q:oldtown',b:'null-entry',x:E.doors.outer.x,z:E.doors.outer.z,nx:-1,nz:0,half:E.doors.outer.half},{id:'null-inner-door',a:'null-entry',b:'null-hall',x:E.doors.inner.x,z:E.doors.inner.z,nx:-1,nz:0,half:E.doors.inner.half});}
  if(MK&&MK.DOOR&&MK.FOOTPRINT){const front=QT?QT.quarterAt(MK.DOOR.x,MK.DOOR.z+2):null,rear=QT?QT.quarterAt(MK.REAR.x,MK.REAR.z-2):null;
   // Inside (Mission 003, 17 Nov 2026: the arrow to Eva at reception and on to Fish's office): reception, the studio hallway, the staff corridor and Fish's office are
   // regions of their own, joined by the door beside the desk, the STAFF ONLY door at the hallway's far end and the office door, so the arrow never points through a wall.
   // The rest of the building (studios, dressing rooms, the rear corridor) stays one region ('milked'), as before.
   const room=id=>((MK.ROOMS||[]).find(r=>r.id===id)||{}).rect,rooms=[['milked-reception','reception'],['milked-hall','hallway'],['milked-office','office'],['milked-staff','staff-corridor']].filter(([,r])=>room(r));
   regions.push({id:'milked-vestibule',rects:[MK.VESTIBULE]},{id:'milked-lobby',rects:[MK.LOBBY]},...rooms.map(([id,r])=>({id,rects:[room(r)]})),{id:'milked',rects:[MK.FOOTPRINT]});
   const north=(MK.DOORS||[]).find(x=>x.id==='milked-lobby-north')||{x:MK.REAR.x,z:MK.REAR.z+2.6,half:.7},inside=rooms.length===4;
   const hz=MK.HALL?(MK.HALL[2]+MK.HALL[3])/2:0,office=room('office');
   portals.push({id:'milked-door',a:'q:'+(front||'far-south'),b:'milked-vestibule',x:MK.DOOR.x,z:MK.DOOR.z,nx:0,nz:-1,half:MK.DOOR.half||1,penalty:TUNE.throughPenalty},{id:'milked-inner-door',a:'milked-vestibule',b:inside?'milked-reception':'milked',x:MK.INNER.x,z:MK.INNER.z,nx:0,nz:-1,half:MK.INNER.half||1},
    {id:'milked-rear-door',a:'q:'+(rear||'far-south'),b:'milked-lobby',x:MK.REAR.x,z:MK.REAR.z,nx:0,nz:1,half:MK.REAR.half||.7,penalty:TUNE.throughPenalty},{id:'milked-lobby-door',a:'milked-lobby',b:inside?'milked-staff':'milked',x:north.x,z:north.z,nx:0,nz:1,half:north.half||.7});
   if(inside)portals.push({id:'milked-side-door',a:'milked-reception',b:'milked-hall',x:MK.HALL[0],z:hz,nx:1,nz:0,half:.65},{id:'milked-staff-door',a:'milked-hall',b:'milked-staff',x:MK.HALL[1],z:hz,nx:1,nz:0,half:.65},
    {id:'milked-office-door',a:'milked-staff',b:'milked-office',x:office[0]+1.25,z:office[2],nx:0,nz:1,half:.65},{id:'milked-lobby-west',a:'milked-lobby',b:'milked',x:(MK.LOBBY_W||{}).x||MK.LOBBY[0],z:(MK.LOBBY_W||{}).z||MK.LOBBY[2]+1,nx:-1,nz:0,half:.65});}
  if(QT&&QT.LANES){for(const l of QT.LANES){const g=QT.gate(l.gate);if(!g)continue;regions.push({id:'lane:'+l.key,rects:[l.rect]});
    for(const end of ['lo','hi']){const e=g.ends[end],door=l.doors&&l.doors[end];if(!e||!door)continue;const into=end==='lo'?1:-1;   // from the quarter at this end, into the lane
     portals.push({id:l.key+':'+end,a:e.quarter?'q:'+e.quarter:'scene:'+e.scene,b:'lane:'+l.key,x:door.x,z:door.z,nx:g.axis==='x'?into:0,nz:g.axis==='z'?into:0,half:door.half||1,penalty:l.kind==='bay'?TUNE.bayPenalty:0});}}}
  // The tunnels under the city (ncz-underground.js, 20 Nov 2026): one region per module, a portal at every door and tunnel seam, and the steel door at the foot of each alley
  // stairwell joining the yard above (its street region) to the checkpoint below, so the arrow leads down the stairs and through the network room by room.
  if(d.UG&&d.UG.ready&&d.UG.ready()){regions.push(...d.UG.regions());portals.push(...d.UG.portals());}
  // The streets of each quarter (ncz-quarters.js) are regions too, joined where they meet (a junction is a gate across the shared edge), so a route turns at
  // street corners instead of cutting across buildings or back through a gate. A door onto a street joins the street just outside it.
  const streets=[];if(QT&&QT.QUARTERS){const same=(r,q)=>!!q&&r.every((v,i)=>Math.abs(v-q[i])<.01);
   for(const q of QT.IDS||Object.keys(QT.QUARTERS))(QT.QUARTERS[q].streets||[]).forEach((r,i)=>{if(!(NC&&(same(r,NC.RECT)||same(r,NC.HALL))))streets.push({id:'s:'+q+':'+i,rects:[r],quarter:q});});
   streets.push({id:'yard:oldtown-33',quarter:'oldtown',rects:[[78,96,-116.5,-97]]});
   for(let i=0;i<streets.length;i++)for(let j=i+1;j<streets.length;j++){const A=streets[i],B=streets[j];if(A.quarter!==B.quarter)continue;const a=A.rects[0],c=B.rects[0],x0=Math.max(a[0],c[0]),x1=Math.min(a[1],c[1]),z0=Math.max(a[2],c[2]),z1=Math.min(a[3],c[3]);
    if(x1<x0-.05||z1<z0-.05)continue;const w=Math.max(0,x1-x0),h=Math.max(0,z1-z0),alongX=w<h,ca=[(a[0]+a[1])/2,(a[2]+a[3])/2],cb=[(c[0]+c[1])/2,(c[2]+c[3])/2],sx=Math.sign(cb[0]-ca[0])||1,sz=Math.sign(cb[1]-ca[1])||1;
    portals.push({id:'junction:'+A.id+':'+B.id,a:A.id,b:B.id,x:(x0+x1)/2,z:(z0+z1)/2,nx:alongX?sx:0,nz:alongX?0:sz,half:(alongX?h:w)/2,area:w>.05&&h>.05?[x0,x1,z0,z1]:null});}
   const street=(x,z)=>(streets.find(r=>inRect(r.rects[0],x,z))||{}).id;
   for(const p of portals)for(const [k,dir] of [['a',-1],['b',1]]){const id=p[k];if(typeof id!=='string'||!id.startsWith('q:'))continue;const hit=street(p.x+p.nx*dir,p.z+p.nz*dir);if(hit)p[k]=hit;}}
  const near=(x,z,hint)=>{let best=null;for(const r of streets){const q=r.rects[0],d=Math.hypot(Math.max(q[0]-x,0,x-q[1]),Math.max(q[2]-z,0,z-q[3]))+(hint&&r.quarter!==hint?.5:0);if(d<=3&&(!best||d<best.d))best={d,id:r.id};}return best&&best.id;};
  // Over the road by a crosswalk (crosswalks.js, 20 Nov 2026): a leg from one pavement to the other goes to the near kerb of the best crossing, over it, then on.
  const XW=d.XW,cross=XW&&XW.crossing?(a,b,prefer,first)=>{const pick=XW.crossing(a,b,{onRoad:first?'prefer':false,prefer:prefer?new Set([...prefer].filter(id=>id.startsWith('xw:')).map(id=>id.split(':')[1])):null});if(!pick)return null;
   const c=pick.c,X=c.axis==='x',dir=pick.from<0?1:-1,nx=X?dir:0,nz=X?0:dir,half=c.w/2,id='xw:'+c.id+':'+(dir>0?'+':'-'),kerb=(v,e)=>({x:X?v:e.x,z:X?e.z:v});
   const out=[];if(pick.entry)out.push({id:id+':in',kind:'door',x:kerb(dir>0?c.band[0]:c.band[1],pick.entry).x,y:1.7,z:kerb(dir>0?c.band[0]:c.band[1],pick.entry).z,nx,nz,half,r:TUNE.passRadius,crosswalk:c.id});
   out.push({id:id+':out',kind:'door',x:kerb(dir>0?c.band[1]:c.band[0],pick.exit).x,y:1.7,z:kerb(dir>0?c.band[1]:c.band[0],pick.exit).z,nx,nz,half,r:TUNE.passRadius,crosswalk:c.id});return out;}:null;
  return graph([...regions,...streets],portals,QT?(x,z,hint)=>QT.quarterAt(x,z,hint):null,near,cross);}
 // The older stations (hangar, Meridian, Kepler...): a hangar (z < 3), a corridor (3..19) and the concourse beyond, joined by doors on the centre line.
 function station(){const band=(lo,hi)=>(x,z)=>z>=lo&&z<hi;
  return graph([{id:'st-hangar',test:band(-1e9,3)},{id:'st-corridor',test:band(3,19)},{id:'st-concourse',test:band(19,1e9)}],
   [{id:'st-door-3',a:'st-hangar',b:'st-corridor',x:0,z:3,nx:0,nz:1,half:2},{id:'st-door-19',a:'st-corridor',b:'st-concourse',x:0,z:19,nx:0,nz:1,half:2}],null);}

 // The Corporate District (corporate.js STREETS, world metres; Awakening QA 20 Nov 2026 / the owner 21 Nov 2026: the arrow pointed straight at Mission 009's maintenance
 // door through the blocks): every street, alley and the back alley is a region, the open middle (the boulevard and its two plazas, no walls between them) is one, and
 // a junction joins two that touch or overlap, so the arrow follows the streets like NeoChinatown's. Only the arrow: the area itself is unchanged.
 function corporate(CO){if(!CO||!Array.isArray(CO.STREETS))return null;const MID=['boulevard','north-plaza','south-plaza'],regions=[],portals=[];
  const mid=CO.STREETS.filter(x=>MID.includes(x.id)).map(x=>x.rect);if(mid.length)regions.push({id:'corp:central',rects:mid});
  for(const x of CO.STREETS)if(!MID.includes(x.id))regions.push({id:'corp:'+x.id,rects:[x.rect]});
  for(let i=0;i<regions.length;i++)for(let j=i+1;j<regions.length;j++)for(const a of regions[i].rects)for(const c of regions[j].rects){const x0=Math.max(a[0],c[0]),x1=Math.min(a[1],c[1]),z0=Math.max(a[2],c[2]),z1=Math.min(a[3],c[3]);
   if(x1<x0-.05||z1<z0-.05)continue;const w=Math.max(0,x1-x0),h=Math.max(0,z1-z0);if(w<1&&h<1)continue;   // a corner touch is no way through
   const alongX=w<h,ca=[(a[0]+a[1])/2,(a[2]+a[3])/2],cb=[(c[0]+c[1])/2,(c[2]+c[3])/2],sx=Math.sign(cb[0]-ca[0])||1,sz=Math.sign(cb[1]-ca[1])||1;
   portals.push({id:'junction:'+regions[i].id+':'+regions[j].id,a:regions[i].id,b:regions[j].id,x:(x0+x1)/2,z:(z0+z1)/2,nx:alongX?sx:0,nz:alongX?0:sz,half:(alongX?h:w)/2,area:w>.05&&h>.05?[x0,x1,z0,z1]:null});}
  const near=(x,z)=>{let best=null;for(const r of regions)for(const q of r.rects){const d=Math.hypot(Math.max(q[0]-x,0,x-q[1]),Math.max(q[2]-z,0,z-q[3]));if(d<=3&&(!best||d<best.d))best={d,id:r.id};}return best&&best.id;};   // a doorstep just off a street
  return graph(regions,portals,null,near);}
 // A location built from modules (modules.js layout: the cluster the player walks in, one floor): every module is a region, every doorway between two of them a
 // portal, so the arrow goes from room to room through the doors (an office floor's hallway, the server room's door) instead of through a wall (QA, 19 Nov 2026).
 function modular(cl,solids){if(!cl||!Array.isArray(cl.mods))return null;const half=1.04/2,regions=cl.mods.map(m=>{const hw=m.w*2/2,hd=m.d*2/2;return {id:'mod:'+m.id,rects:[[m.cx-hw,m.cx+hw,m.cz-hd,m.cz+hd]]};}),portals=[],ids=new Set(cl.mods.map(m=>m.id)),modOf=r=>String(r||'').split('.')[0];
  // A room door is 1.04 m wide: it counts as passed within `doorRadius` of its middle (or through its plane), not 1.6 m away beside the jamb (night QA 20 Nov 2026: in the
  // gang checkpoint the arrow turned to the far door while the player still stood beside the near one, and pointed into the wall). A seam between two tunnel tubes
  // has no door: the whole 2 m tube is the opening.
  for(const d of cl.doors||[]){if(d.kind!=='snap'||d.locked||!d.n)continue;const a=modOf(d.side),b=modOf(d.side===d.a?d.b:d.a);if(!ids.has(a)||!ids.has(b)||a===b)continue;portals.push({id:'door:'+d.id,a:'mod:'+a,b:'mod:'+b,x:d.x,z:d.z,nx:d.n[0],nz:d.n[1],half:d.seam?1:half,r:d.seam?TUNE.passRadius:TUNE.doorRadius});}
  const G=graph(regions,portals,null,null);
  // Round the furniture (night QA 20 Nov 2026: in an office floor the arrow pointed from one door to the next straight through the desks; in the gang checkpoint into
  // its fence): a leg that runs into something solid gets the corners of a short walk round it (npc-escort.js gridRoute, the room's own solids) as waypoints.
  const S=(solids||[]).filter(s=>s&&!s.door&&!s.open&&Array.isArray(s.position)&&Array.isArray(s.size)),R=.34,WALK=.42;
  if(S.length){const hit=(x,z)=>S.some(s=>Math.abs(x-s.position[0])<s.size[0]/2+R&&Math.abs(z-s.position[2])<s.size[2]/2+R);
   const blocked=(a,b)=>{const m=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.2);for(let t=1;t<m;t++)if(hit(a.x+(b.x-a.x)*t/m,a.z+(b.z-a.z)*t/m))return true;return false;};
   const memo=new Map(),E=()=>{try{return typeof module!=='undefined'&&module.exports?require('./npc-escort.js'):root.VoidNPCEscort;}catch{return null;}};
   G.cross=(a,b)=>{if(!blocked(a,b))return null;const k=Math.round(a.x*2)+','+Math.round(a.z*2)+'>'+b.x.toFixed(2)+','+b.z.toFixed(2);if(memo.has(k))return memo.get(k);
    const e=E(),pts=e&&e.gridRoute?e.gridRoute({x:a.x,z:a.z},{x:b.x,z:b.z},S,{grid:.25,radius:R,pad:3,round:false}):null;let prev=a;
    // each corner kept clear of the walker's own collision radius (.38 m, exploration-controller.js; Awakening QA 20 Nov 2026: a corner 0.37 m from a cubicle wall stopped the
    // player dead in Mission 006's office): nudged up to 0.24 m to the nearest spot clear by WALK
    const clr=(x,z)=>!S.some(s=>Math.abs(x-s.position[0])<s.size[0]/2+WALK&&Math.abs(z-s.position[2])<s.size[2]/2+WALK),nudge=q=>{if(clr(q.x,q.z))return q;for(const d of [.08,.16,.24])for(const [ox,oz] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]])if(clr(q.x+ox*d,q.z+oz*d))return {x:q.x+ox*d,z:q.z+oz*d};return q;};
    const out=pts&&pts.length>1?pts.slice(0,-1).map(nudge).map(q=>{const dx=q.x-prev.x,dz=q.z-prev.z,l=Math.hypot(dx,dz)||1;prev=q;return {id:'via:'+q.x.toFixed(2)+','+q.z.toFixed(2),kind:'apron',x:q.x,y:1.7,z:q.z,nx:dx/l,nz:dz/l,half:.3,r:.6};}):null;
    if(memo.size>500)memo.clear();memo.set(k,out);return out;};}
  return G;}
 /* The route from `from` {x,z,quarter?} to `goal` {x,y?,z}: waypoints [{id, kind:'door'|'apron'|'goal', x, y, z, nx, nz, half, r, door?}], the goal last.
    opt.prefer: a Set of waypoint ids already in use (they win ties). */
 function plan(G,from,goal,opt={}){const out=planDoors(G,from,goal,opt);if(!G||!G.cross)return out;
  // a leg that goes from one pavement to the other (the player's own walk to the first waypoint included) is routed over the best crosswalk (crosswalks.js)
  const res=[];let prev={x:from.x,z:from.z};for(const w of out){const xw=G.cross(prev,w,opt.prefer||null,!res.length);if(xw)res.push(...xw);res.push(w);prev=w;}return res;}
 function planDoors(G,from,goal,opt={}){const end={id:'goal',kind:'goal',x:goal.x,y:Number.isFinite(goal.y)?goal.y:1.7,z:goal.z};if(!G)return [end];
  const start=regionAt(G,from.x,from.z,from.quarter),target=regionAt(G,goal.x,goal.z,goal.quarter);if(!start||!target||start===target)return [end];
  const prefer=opt.prefer||null,best=new Map(),open=[{region:start,x:from.x,z:from.z,cost:0,path:[]}];let found=null;
  while(open.length){let k=0;for(let i=1;i<open.length;i++)if(open[i].cost<open[k].cost)k=i;const c=open.splice(k,1)[0];if(found&&c.cost>=found.total)break;
   if(c.region===target){const total=c.cost+Math.hypot(goal.x-c.x,goal.z-c.z);if(!found||total<found.total)found={total,path:c.path};continue;}
   for(const p of (G.neighbours?.get(c.region)||G.portals)){
    if(p.transition&&start.startsWith('ug:')===target.startsWith('ug:'))continue;
    const dir=p.a===c.region?1:p.b===c.region?-1:0;if(!dir||c.path.some(s=>s.p===p))continue;const id=p.id+(dir>0?'>':'<');
    let cost=c.cost+Math.hypot(p.x-c.x,p.z-c.z)+(p.penalty||0);if(prefer&&prefer.has(id))cost=Math.max(c.cost,cost-TUNE.preferBonus);
    if(best.has(id)&&best.get(id)<=cost)continue;best.set(id,cost);open.push({region:dir>0?p.b:p.a,x:p.x,z:p.z,cost,path:[...c.path,{p,dir,id,into:dir>0?p.b:p.a}]});}}
  if(!found)return [];
  const doors=found.path.map(s=>{const p=s.p,pos=s.dir<0&&p.inside?p.inside:p;return {id:s.id,kind:'door',x:pos.x,y:1.7,z:pos.z,transition:!!p.transition,nx:p.nx*s.dir,nz:p.nz*s.dir,half:p.half,r:p.r||TUNE.passRadius};}),out=[];
  // Two streets that OVERLAP (a T or a cross: the back alleys' bays, yards and lanes; night QA 20 Nov 2026) meet in an AREA, not through a wall: such a junction is
  // passed once the player is inside the overlap (passed()), it has no apron, and going back is measured against the next leg (behind()). Before, its normal was
  // the axis the rects happened to overlap less on: the route could be "north into the alley, then south", so an apron sent the player back the way they came
  // and the arrow swung back and forth, or the junction counted as passed from the far side at once and the arrow cut through a building.
  doors.forEach((d,i)=>{const a=found.path[i].p.area;if(!a)return;const n=doors[i+1]||end,dx=n.x-d.x,dz=n.z-d.z,l=Math.hypot(dx,dz)||1;d.area=a;d.ahead=[dx/l,dz/l];});
  // An APRON a little beyond a door wherever the next leg turns away from straight through it (out onto a street, from a room into a corridor), so the arrow
  // first points out through the door, never along the wall beside it.
  doors.forEach((d,i)=>{out.push(d);const n=doors[i+1]||end,dx=n.x-d.x,dz=n.z-d.z,l=Math.hypot(dx,dz)||1;
   const apron=d.id.startsWith('ug-door:')?.70:TUNE.apron;
   if(!d.transition&&!d.area&&!d.id.startsWith('district-shop-door')&&(!opt.steer||d.id.startsWith('district-door<')||d.id.startsWith('milked'))&&(dx*d.nx+dz*d.nz)/l<Math.cos(TUNE.apronTurn))out.push({id:d.id+'+',kind:'apron',x:d.x+d.nx*apron,y:1.7,z:d.z+d.nz*apron,nx:d.nx,nz:d.nz,half:d.half,r:Math.min(TUNE.apronRadius,apron*.55),door:d});});
  out.push(end);return out;}
 // Signed distance through a waypoint's plane (travel direction positive) and the distance along it.
 // An apron is reached at its own point; going back is measured from its door (the route returns only when the player is back through the DOOR).
 function side(w,p,ref=w){const dx=p.x-ref.x,dz=p.z-ref.z;return {s:dx*w.nx+dz*w.nz,lat:Math.abs(-dx*w.nz+dz*w.nx)};}
 // An overlap junction (w.area): passed once well inside the overlap (up to 1 m in from its edges), never by its plane; behind once more than `backtrack` outside
 // it on the side away from the next leg.
 const inArea=(a,p,m)=>p.x>=a[0]+m[0]&&p.x<=a[1]-m[0]&&p.z>=a[2]+m[1]&&p.z<=a[3]-m[1],areaIn=a=>[Math.min(1,Math.max(0,(a[1]-a[0])/2-.3)),Math.min(1,Math.max(0,(a[3]-a[2])/2-.3))];
 function passed(w,p){if(!w||w.kind==='goal'||w.transition)return false;if(Math.hypot(p.x-w.x,p.z-w.z)<w.r)return true;if(w.area)return inArea(w.area,p,areaIn(w.area));const {s,lat}=side(w,p);return s>TUNE.planeMargin&&lat<=w.half+TUNE.planeSlack;}
 function behind(w,p){if(!w||w.kind==='goal')return false;const d=w.door||w;if(d.area)return !inArea(d.area,p,[-TUNE.backtrack,-TUNE.backtrack])&&((p.x-d.x)*d.ahead[0]+(p.z-d.z)*d.ahead[1])<0;const {s,lat}=side(w,p,w.door||w);return s<-TUNE.backtrack&&lat<=w.half+TUNE.planeSlack+TUNE.backtrack;}
 // Which waypoint of `route` to head for, given the one in use (`cur`, an id) and the player `p`.
 function advance(route,cur,p){let i=cur?route.findIndex(w=>w.id===cur):-1;if(i<0)i=0;while(i>0&&behind(route[i-1],p))i--;while(i<route.length-1&&passed(route[i],p))i++;return i;}
 // How visible the arrow is for a horizontal distance to the goal (1: fully).
 const nearAlpha=d=>Math.max(0,Math.min(1,(d-TUNE.nearHide)/Math.max(1e-3,TUNE.nearFade-TUNE.nearHide)));

 // Refine the next walkable leg against the currently loaded world's collision boxes. Keep the
 // chosen corners until reached, the target changes, or the player leaves the segment.
 function localLeg(){
  let cached=null;
  return function(from,to,solids){
   if(!solids?.length)return [];
   if(cached?.points===null&&cached.solids===solids&&cached.id===to.id&&Math.hypot(from.x-cached.start.x,from.z-cached.start.z)<4&&Math.hypot(to.x-cached.end.x,to.z-cached.end.z)<2)return null;
   if(cached?.points&&cached.solids===solids&&cached.id===to.id&&Math.hypot(cached.end.x-to.x,cached.end.z-to.z)<.22){
    const points=cached.points;
    while(points?.length&&!points[0].approach&&Math.hypot(points[0].x-from.x,points[0].z-from.z)<.16)cached.start=points.shift();
    const next=points?.[0]||to,dx=next.x-cached.start.x,dz=next.z-cached.start.z;
    const k=Math.max(0,Math.min(1,((from.x-cached.start.x)*dx+(from.z-cached.start.z)*dz)/(dx*dx+dz*dz||1)));
    if(Math.hypot(from.x-cached.start.x-k*dx,from.z-cached.start.z-k*dz)<.25)return points;
   }
   const radius=.39,margin=5;
   const minX=Math.min(from.x,to.x)-margin,maxX=Math.max(from.x,to.x)+margin,minZ=Math.min(from.z,to.z)-margin,maxZ=Math.max(from.z,to.z)+margin;
   const nearby=solids.filter(s=>s&&!s.open&&!s.door&&s.position&&s.size&&!/^(?:district-(?:inner-)?door|gate-.*-(?:hi|lo)|null-(?:inner-|outer-)?door)$/.test(s.id)&&
    s.position[0]+s.size[0]/2>=minX&&s.position[0]-s.size[0]/2<=maxX&&s.position[2]+s.size[2]/2>=minZ&&s.position[2]-s.size[2]/2<=maxZ);
   const blocked=(x,z)=>nearby.some(s=>Math.abs(x-s.position[0])<s.size[0]/2+radius&&Math.abs(z-s.position[2])<s.size[2]/2+radius);
   let points=[];
   const steps=Math.ceil(Math.hypot(to.x-from.x,to.z-from.z)/.12);
   for(let i=1;i<=steps;i++){
    if(!blocked(from.x+(to.x-from.x)*i/steps,from.z+(to.z-from.z)*i/steps))continue;
    const escort=node?require('./npc-escort.js'):root.VoidNPCEscort;
    const aim=(to.kind==='goal'||to.transition)&&blocked(to.x,to.z)?escort?.freeSpot(to,nearby,.40):to;
    const path=aim&&escort?.gridRoute(from,aim,nearby,{grid:steps>100?.5:.125,radius:.39,pad:margin,round:false});
    points=path?path.filter(q=>Math.hypot(q.x-to.x,q.z-to.z)>.08).map(q=>({...q,id:'clear:'+q.x+','+q.z,kind:'corner'})):null;
    if(points?.length&&aim!==to){const end=points[points.length-1];end.approach=true;end.transition=to.transition;end.id=to.id;}
    break;
   }
   cached={start:from,end:to,id:to.id,solids,points};return points;
  };
 }
 /* One player's arrow. update({graph, scene, area, quarter, player:{x,z}, goal:{x,y,z}, key, dt}) ->
    {waypoint, index, route, bearing (smoothed world yaw), raw (unsmoothed), alpha, length (route metres), final, snapped}; null when there is no goal. */
 // A shortest path among rectangular walls bends at their exposed corners. Start
 // with the walls on the direct leg; add other walls only if they block a candidate
 // path. Cache the resulting corridor until the player leaves it or a door changes.
 function walkingField(loc){
  const radius=.38,clearance=.045,dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  const bounds=loc.bounds,inside=p=>Math.abs(p.x)<=bounds[0]-radius&&Math.abs(p.z)<=bounds[1]-radius;
  const ground=p=>inside(p)||!!loc.walkable?.(p.x,p.z,radius);
  const sites=loc.id==='vesper'?(node?require('./vesper-sites.js'):root.VoidVesperSites):null;
  const siteOf=p=>sites?.level===0?sites.siteAt(p.x,p.z):null;
  const onPad=(p,site)=>site&&sites.inRect(site.area,p.x,p.z,radius);
  const boxes=loc.solids.filter(s=>s.position&&s.size).map(s=>({s,x0:s.position[0]-s.size[0]/2-radius,x1:s.position[0]+s.size[0]/2+radius,
   z0:s.position[2]-s.size[2]/2-radius,z1:s.position[2]+s.size[2]/2+radius}));
  const within=(p,b)=>p.x>b.x0&&p.x<b.x1&&p.z>b.z0&&p.z<b.z1;
  function hits(p,q,b){
   if(b.s.open||Math.max(p.x,q.x)<=b.x0||Math.min(p.x,q.x)>=b.x1||Math.max(p.z,q.z)<=b.z0||Math.min(p.z,q.z)>=b.z1)return false;
   const dx=q.x-p.x,dz=q.z-p.z;
   let a=0,c=1;
   if(dx){const u=(b.x0-p.x)/dx,v=(b.x1-p.x)/dx;a=Math.max(a,Math.min(u,v));c=Math.min(c,Math.max(u,v));}
   if(dz){const u=(b.z0-p.z)/dz,v=(b.z1-p.z)/dz;a=Math.max(a,Math.min(u,v));c=Math.min(c,Math.max(u,v));}
   return a<c;
  }
  function floorClear(p,q){
   if(inside(p)&&inside(q))return true;
   const site=siteOf(p);if(onPad(p,site)&&onPad(q,site))return true;
   if(!loc.walkable||!ground(q))return false;
   const steps=Math.ceil(dist(p,q)/.22);
   for(let i=1;i<steps;i++)if(!ground({x:p.x+(q.x-p.x)*i/steps,z:p.z+(q.z-p.z)*i/steps}))return false;
   return true;
  }
  const clear=(p,q)=>floorClear(p,q)&&!boxes.some(b=>hits(p,q,b));
  function shortest(p,q,walls,extra){
   const nodes=[p,q,...extra];
   for(const b of walls)for(const x of [b.x0-clearance,b.x1+clearance])for(const z of [b.z0-clearance,b.z1+clearance]){
    const v={x,z};if(ground(v)&&!walls.some(w=>within(v,w)))nodes.push(v);
   }
   const n=nodes.length,cost=new Float64Array(n).fill(Infinity),rank=new Float64Array(n).fill(Infinity),parent=new Int32Array(n),closed=new Uint8Array(n);
   cost[0]=0;rank[0]=dist(p,q);
   for(;;){let u=-1,best=Infinity;
    for(let i=0;i<n;i++)if(!closed[i]&&rank[i]<best){u=i;best=rank[i];}
    if(u===-1)return null;
    if(u===1){const path=[];for(let i=u;i!==0;i=parent[i])path.push(nodes[i]);return path.reverse();}
    closed[u]=1;const a=nodes[u];
    for(let i=1;i<n;i++){if(closed[i])continue;const v=nodes[i],d=cost[u]+dist(a,v);
     if(d>=cost[i]||walls.some(b=>hits(a,v,b))||!floorClear(a,v))continue;
     cost[i]=d;rank[i]=d+dist(v,q);parent[i]=u;
    }
   }
  }
  function search(p,q,extra){
   if(!ground(q)||boxes.some(b=>!b.s.open&&within(q,b)))return null;
   const obstacles=new Set();let path=[q];
   for(;;){let a=p;const before=obstacles.size;
    for(const v of path){for(const b of boxes)if(hits(a,v,b))obstacles.add(b);a=v;}
    if(obstacles.size===before&&path.every((v,i)=>floorClear(i?path[i-1]:p,v)))return path;
    path=shortest(p,q,[...obstacles],extra);if(!path)return null;
   }
  }
  const doors=boxes.filter(b=>'open' in b.s),states=doors.map(b=>b.s.open);
  let revision=0;
  function geometryChanged(){for(let i=0;i<doors.length;i++){const open=doors[i].s.open;if(open!==states[i]){states[i]=open;revision++;}}return revision;}
  function tracker(){
  let cache=null,roadLeg=null;
  function roadTarget(p,q){
   if(loc.id!=='vesper'||inside(p)&&inside(q))return null;
   const site=siteOf(p);
   if(site&&onPad(q,site))return null;
   if(roadLeg&&dist(roadLeg.goal,q)<.25&&(site&&site===roadLeg.site||dist(roadLeg.start,p)<14)&&dist(p,roadLeg.to)>1)return roadLeg;
   const road=node?require('./vesper-world.js'):root.VoidVesperWorld;
   if(!road)return null;
   const line=road.centreline(),u=road.nearest(p.x,p.z,true),v=road.nearest(q.x,q.z,true);
   if(!u||!v)return null;
   const yard=line.findIndex(a=>a.s>=road.usableYard()-12),start=inside(p)?yard:u.i,end=inside(q)?yard:v.i;
   const direction=Math.sign(end-start);
   let i=start+direction*Math.min(18,Math.abs(end-start));
   // Commit to the exit of a roadside site. Re-selecting a centreline point
   // inside it can undo a necessary detour around its warehouse walls.
   if(site)while(i!==end&&sites.inRect(site.area,line[i].x,line[i].z))i+=direction;
   const to=inside(p)&&dist(p,line[yard])>22?line[yard]:i===end&&(!inside(q)||dist(p,line[yard])<18)?q:line[i];
   roadLeg={site,start:p,goal:{x:q.x,z:q.z},to,extra:[line[u.i],line[i],line[v.i]].filter(a=>dist(a,p)<60)};return roadLeg;
  }
  function aim(p,goal){
   const road=roadTarget(p,goal),q=road?.to||goal;
   const version=geometryChanged();
   if(!cache||cache.version!==version||dist(cache.q,q)>.18||!cache.path&&dist(cache.from,p)>=4)
    cache={version,q:{x:q.x,z:q.z},from:p,verified:p,path:search(p,q,road?.extra||[])};
   let path=cache.path;if(!path)return null;
   // On deviation, retest from the actual player position. Only discard a corner
   // when the following leg is visible with the player's full collision radius.
   let i=0;while(i+1<path.length&&clear(p,path[i+1]))i++;
   if(i){path.splice(0,i);cache.verified=p;}
   const v0=path[0],a=cache.verified,dx=v0.x-a.x,dz=v0.z-a.z;
   const fraction=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz||1)));
   const off=Math.hypot(p.x-a.x-fraction*dx,p.z-a.z-fraction*dz);
   // A player moving along an already verified segment can reuse the proof.
   // For small lateral movements verify the upcoming stride; larger deviations
   // validate the entire remainder, including Vesper's curved walkable ground.
   if(off>1e-7){const d=dist(p,v0),lead=off>.25?1:Math.min(1,.65/(d||1));
    if(!clear(p,{x:p.x+(v0.x-p.x)*lead,z:p.z+(v0.z-p.z)*lead})){
     cache.path=path=search(p,q,road?.extra||[]);cache.from=cache.verified=p;if(!path)return null;
    }else if(lead===1)cache.verified=p;
   }
   let v=path[0];
   // Anticipate a corner over a walking stride. Limit the turn by the swept
   // movement immediately ahead, especially alongside a fence or a bench.
   const near=dist(p,v);
   if(path.length>1&&near<1.2){
    const after=path[1],len=dist(v,after),span=Math.min(1,(1.2-near)/Math.max(.001,len));
    let lo=0,hi=span;
    for(let j=0;j<8;j++){const part=(lo+hi)/2,x=v.x+(after.x-v.x)*part,z=v.z+(after.z-v.z)*part;
     const lead=Math.min(1,.12/(Math.hypot(x-p.x,z-p.z)||1));
     if(clear(p,{x:p.x+(x-p.x)*lead,z:p.z+(z-p.z)*lead}))lo=part;else hi=part;
    }
    v={x:v.x+(after.x-v.x)*lo,z:v.z+(after.z-v.z)*lo};
   }
   return {x:v.x,z:v.z,corner:path.length>1||q!==goal};
  }
  return {aim,clear};
  }
  return {tracker};
 }
 function follower(){let walk=null,geometry=null,steer=localLeg(),planned=null,prev=null,key=null,cur=null,ang=NaN,fade=1,last=null,goal=null,where=null,ids=[],out=null,goalRegion=null;
  function reset(){walk=geometry=null;steer=localLeg();planned=null;key=cur=prev=null;ang=NaN;last=null;goal=null;ids=[];out=null;goalRegion=null;}
  function update(o){if(!o||!o.goal||!o.player||!Number.isFinite(o.player.x)||!Number.isFinite(o.goal.x)){reset();return null;}
   const dt=Math.max(0,Math.min(.25,Number(o.dt)||0)),p={x:o.player.x,z:o.player.z},k=String(o.key??'goal'),w=String(o.scene||'')+'|'+String(o.area||'')+'|'+String(o.quarter||'');let snap=false;
   if(k!==key){key=k;cur=prev=null;ids=[];goal=null;snap=true;}
   if(w!==where){if(where!==null)snap=true;where=w;}
   if(last&&Math.hypot(p.x-last.x,p.z-last.z)>TUNE.teleport)snap=true;last=p;
   const g=o.goal,gy=Number.isFinite(g.y)?g.y:1.7;
   if(!goal||snap||Math.hypot(g.x-goal.x,g.z-goal.z)>TUNE.moveSnap)goal={x:g.x,y:gy,z:g.z};else{const f=1-Math.exp(-dt*3/TUNE.moveTime);goal={x:goal.x+(g.x-goal.x)*f,y:goal.y+(gy-goal.y)*f,z:goal.z+(g.z-goal.z)*f};}
   goal.quarter=o.goal.quarter;
   const G=o.graph,from={...p,quarter:o.quarter||null},start=regionAt(G,p.x,p.z,from.quarter),dest=regionAt(G,goal.x,goal.z,goal.quarter);
   // Most frames stay on the same leg. A region edge, changed lock graph or appreciable
   // deviation re-plans immediately. The final position of a moving actor stays live.
   if(planned&&planned.graph!==G){cur=prev=null;ids=[];steer=localLeg();snap=true;}
   const reuse=!snap&&planned&&planned.graph===G&&planned.start===start&&planned.dest===dest&&
    Math.hypot(p.x-planned.x,p.z-planned.z)<.6&&Math.hypot(goal.x-planned.gx,goal.z-planned.gz)<.5;
   let route;
   if(reuse){route=planned.route.slice();if(route.length)route[route.length-1]={...route[route.length-1],...goal};}
   else{route=plan(G,from,goal,{prefer:new Set(ids),steer:!!o.solids?.length});planned={graph:G,start,dest,x:p.x,z:p.z,gx:goal.x,gz:goal.z,route};}
   // Stepping over a region's edge can drop the waypoint in use from a fresh plan (just out of a door, the street plan no longer has that door's apron): keep
   // the rest of the route in use (advance() moves along it) while that waypoint is within `keep` metres, so the arrow never skips ahead and swings.
   if(!route.length)route=[{...goal,id:'goal',kind:'goal'}];
   if(cur&&prev&&(!snap||!prev.some(w=>w.transition))&&!route.some(x=>x.id===cur)){const j=prev.findIndex(x=>x.id===cur),w=prev[j];if(w&&w.kind!=='goal'&&(!o.solids?.length||w.id.startsWith('milked')||w.kind==='apron')&&Math.hypot(w.x-p.x,w.z-p.z)<TUNE.keep)route=[...prev.slice(j,-1),route[route.length-1]];}
   // The goal in use while a fresh plan has doors before it because the goal moved into another street (a person walking round a corner) or the player jumped (a
   // teleport): the plan is from where the player stands, so start from its first waypoint (night QA 20 Nov 2026: the arrow pointed at Reverie through the buildings).
   const moved=dest!==goalRegion;goalRegion=dest;
   let i=advance(route,cur==='goal'&&route.length>1&&(moved||snap)?null:cur,p),t=route[i];cur=t.id;ids=route.map(x=>x.id);prev=route;
   if(snap)steer=localLeg();
   if(o.solids?.length&&t.kind==='door'&&!t.id.startsWith('milked')&&!t.transition&&!t.crosswalk&&route[i+1]){
    const next=route[i+1],side=(p.x-t.x)*t.nx+(p.z-t.z)*t.nz;
    const beyond=(next.x-t.x)*t.nx+(next.z-t.z)*t.nz;
    const f=side<0&&beyond>0?-side/(beyond-side):0;
    const limit=Math.max(0,t.half-.4),along=(p.x+(next.x-p.x)*f-t.x)*(-t.nz)+(p.z+(next.z-p.z)*f-t.z)*t.nx;
    const shift=Math.max(-limit,Math.min(limit,along));
    t={...t,x:t.x-t.nz*shift,z:t.z+t.nx*shift};route[i]=t;
   }
   const nextGate=route.slice(i).find(v=>v.transition||v.crosswalk);
   const leg=goal.quarter&&o.quarter&&goal.quarter!==o.quarter?t:(nextGate||route[route.length-1]);
   if(geometry!==G?.field){geometry=G?.field;walk=geometry?.tracker();}
   const nav=walk?.aim(p,leg);
   if(nav){const j=route.indexOf(leg);route=route.slice(j);i=0;t=leg;
    if(nav.corner){t={x:nav.x,z:nav.z,id:'clear:'+nav.x+','+nav.z,kind:'corner'};route=[t,...route];}}
   const corners=nav?[]:steer(p,t,o.solids);
   if(corners?.length){route=[...route.slice(0,i),...corners,...route.slice(corners[corners.length-1].approach?i+1:i)];t=route[i];}
   const d=Math.hypot(t.x-p.x,t.z-p.z),raw=nav||(!o.quarter&&t.kind==='corner')||d>TUNE.hold?bearing(p,t):(Number.isFinite(ang)?ang:bearing(p,t));
   if(snap||!Number.isFinite(ang)){ang=wrap(raw);fade=0;}else{
    // Underground stairs and cross-quarter gates need the wider settling arc to clear their rails.
    const turn=o.quarter!=='underground'&&(!o.quarter||o.quarter===goal.quarter)&&o.solids?.length&&(t.kind==='corner'||out?.waypoint.kind==='corner'||t.id!==out?.waypoint.id||Math.abs(wrap(raw-ang))>.18);
    ang=smoothAngle(ang,raw,dt,turn?TUNE.turnTime:TUNE.smoothTime);
   }fade=snap?0:Math.min(1,fade+(TUNE.snapFade>0?dt/TUNE.snapFade:1));
   if(nav&&Math.abs(wrap(ang-raw))>1e-8){const lead=Math.min(d,.55);
    if(!walk.clear(p,{x:p.x+lead*Math.sin(ang),z:p.z+lead*Math.cos(ang)}))ang=raw;}
   let length=d;for(let j=i+1;j<route.length;j++)length+=Math.hypot(route[j].x-route[j-1].x,route[j].z-route[j-1].z);
   const gd=Math.hypot(goal.x-p.x,goal.z-p.z);
   out={waypoint:t,index:i,route,bearing:ang,raw,alpha:Math.min(fade,i===route.length-1?nearAlpha(length):1),length,goalDistance:gd,final:i===route.length-1,snapped:snap,key};return out;}
  return {update,reset,get last(){return out;}};}

 const node=typeof module!=='undefined'&&module.exports;
 // The graph for a walking scene (cached; the gate list can grow: ncz-quarters.js define()). kind: 'station' for the older stations' corridor; null: straight to the goal.
 const cache=new Map(),fields=new WeakMap();
 const corpDep=()=>{try{return node?require('./corporate.js'):root.VoidCorporate;}catch{return null;}};
 function deps(){if(node)return {N:require('./neochinatown.js'),QT:require('./ncz-quarters.js'),NC:require('./ncz-nightclub.js'),MK:require('./milked.js'),XW:require('./crosswalks.js'),UG:require('./ncz-underground.js')};return {N:root.VoidNeoChinatown,QT:root.VoidQuarters,NC:root.VoidNightclub,MK:root.VoidMilked,XW:root.VoidCrosswalks,UG:root.VoidUnderground};}
 function graphFor(scene,kind,loc){
  const base=sceneGraph(scene,kind,loc);
  if(!loc?.bounds||!loc.solids||loc.modular||loc.apartment)return base;
  let cached=fields.get(loc);if(!cached||cached.base!==base||cached.solids!==loc.solids||cached.count!==loc.solids.length){cached={base,solids:loc.solids,count:loc.solids.length,g:{...(base||graph([],[])),field:walkingField(loc)}};fields.set(loc,cached);}
  return cached.g;
 }
 function sceneGraph(scene,kind,loc){
  if(loc&&loc.modular&&loc.cluster){const k='mod:'+(loc.inst||'')+':'+loc.cluster.id+':'+JSON.stringify(loc.cluster.mods.map(m=>[m.id,m.cx,m.cz,m.w,m.d]))+':'+(loc.cluster.doors||[]).filter(d=>d.locked).map(d=>d.id).join('|');if(!cache.has(k))cache.set(k,modular(loc.cluster,loc.solids));return cache.get(k);}
  if(loc&&loc.apartment)return null;   // an apartment's hallway or rooms (one room or a straight corridor): straight to the goal (their id is 'neochinatown' too)
  if(kind==='station'&&!['corporate','temple'].includes(scene)){if(!cache.has('station'))cache.set('station',station());return cache.get('station');}
  if(scene==='corporate'){if(!cache.get('corporate')){const g=corporate(corpDep());if(g)cache.set('corporate',g);return g;}return cache.get('corporate');}
  if(scene!=='neochinatown'&&scene!=='milked')return null;const D=deps(),n=(D.QT&&D.QT.LANES||[]).length,c=cache.get('ncz');if(c&&c.lanes===n)return c.g;const g=neochinatown(D);cache.set('ncz',{g,lanes:n});return g;}
 /* THE MISSION YELLOW (the owner, 20 Nov 2026: "I want any hints during mission to match the yellow arrow. Yellow is the mission and hints color."). The arrow's fill
    (world-integration.js), its distance text and outline. Everything that is a mission hint uses these: the goal and target markers, the hint line, the tracked-mission
    line, the V1's highlighted app and call-bar cue. In CSS: var(--mission-yellow) / --mission-yellow-rgb / --mission-yellow-text / --mission-yellow-ink
    (set on the page root by world-integration.js). Non-mission UI keeps its own colours. */
 const COLOR={rgb:'255,214,120',hex:'#ffd678',text:'#ffe7a8',ink:'#1a1206'};
 const ENCOUNTER_COLOR={rgb:'46,230,207',hex:'#2ee6cf',text:'#8effee',ink:'#082e31'};
 const api={COLOR,ENCOUNTER_COLOR,TUNE,wrap,smoothAngle,bearing,graph,regionAt,neochinatown,station,corporate,modular,graphFor,plan,passed,behind,advance,nearAlpha,follower};
 if(node)module.exports=api;else root.VoidGuideRoute=api;
})(typeof globalThis!=='undefined'?globalThis:this);
