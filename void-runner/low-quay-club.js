/* PLUG & PLAY, a nightclub at Low Quay (the owner's request, 27 Nov 2026). The name, the sign text PLUG & PLAY and the wall sign's design (chrome letters with a pink
   neon outline, a plug and socket, a reclining figure drawn in neon above) are the owner's; his concept image is docs/development/universe-graphics/plugplay-reference.jpg.
   The ground floor of one quay city block, entered from the alley through an open doorway (the NULL club's way in: a hall in the same scene, no loading).
   Light after the VR area "Play in a Bedroom" (vr-suite-room.js, its rose mood: a magenta key, amber lamps and candles, violet, LED strips and floor washes); coloured
   only, never white. No dancing and no dance floor: curved plum booths round candle-lit tables with diners seated in pairs (the street figures' own sit clips; no
   dialogue, no new behaviours); an octagonal stage set back from the back wall, closed in on every side and over the top by thick bulletproof glass in a bolted steel
   frame with pink edge light, three amber-lit steps at the front, one chrome pole in its centre, empty; quilted panels lit pink behind it; an arched alcove lounge
   with sofas, candles, a diamond-pattern lit panel and pink light bars; exposed ducts and pink ceiling panels; palms in chrome planters.
   Repeated furniture is built once and instanced. The layout and collision are plain data (Node-tested, tests/low-quay.test.cjs). */
(function(root){
 'use strict';
 /* TWO VENUES FROM ONE DESIGN (the owner's city redesign, 28 Nov 2026). Every constant below is the club's design in its own frame, the TEMPLATE: metres, x east, z north,
    the floor at the quay level, the club filling x 26..44, z 358..384 with its door in its west (-x) wall (where Plug & Play first stood). VENUES places that one design
    in the city twice: PLUG & PLAY (east of the main walk, moved by SHIFT) and its mirror image across the walk's centre line AXIS (west, door in its east wall,
    blue light; named HARDWIRED by the owner (29 Nov 2026), Ike on stage). Collision, walk heights, room markers, waypoints, diners and lights are all mapped from
    the same data, and the browser build draws the same code under a mirrored frame, so the two clubs cannot drift apart. Use a venue's world-space fields (CL.east,
    CL.west) for anything placed in the scene; the top-level constants are the template. */
 const CLUB={x0:26,x1:44,z0:358,z1:384},WALL=.6,H=5,DOOR={x:26,z:371,half:1.15,h:3.1};
 const STAGE={x:35.9,z:371,apothem:3.2,h:.6,glass:3.6,t:.14,steps:3,stepDepth:.46,stepWidth:3.4,rear:{half:.6,h:2.3}};   // octagon: flats face the four walls; the back flat is 1.3 m off the back wall (BACK.x)
 // The rear flat (facing the back wall) has a doorway in its glass (rear.half either side of the centre, rear.h above the deck): the owner's dancers leave the stage
 // through it and the back door into backstage (owner, 27 Nov 2026: "two dancers take turns onstage and the outgoing dancer exits through the rear door into backstage").
 // Between the glass and the back door the deck comes down in STAGE.steps risers (heightAt). The front and side glass stay solid.
 // Back of house (the owner): a SIDE wall north of the stage closes off the club's north-east corner; two doors in it, clearly apart. The nearer the dining floor
 // (west) is the KITCHEN's; the other is the BACKSTAGE's. A serving hatch and the owner's wall sign sit between them. The backstage is a dressing and storage room
 // (north-east) joined to a corridor behind the stage's back wall; the stage's back door stands open onto it: a walkable route (steps down from the deck, through the
 // rear glass doorway and the back door) joins the stage and the corridor, for the owner's dancers. Who else may use it is the owner's decision (see AI_HANDOFF.md):
 // the collision cannot tell a player from an NPC, so today a player in the corridor can also walk it. Plain walkable doorways in the same hall (no loading).
 const SIDE={z:377.9,t:.3,x0:33,kitchenDoor:[34.3,35.4],backDoor:[39.3,40.3],hatch:[36,37.6,1,1.8],doorH:2.4};
 const BACK={x:40.4,t:.3,z0:364.8,z1:377.9,door:{z:371,half:.6,h:2.4},room:{x0:39.2,z1:383.4},split:38.9};
 const BACK_PROPS={mirror:[42.95,43.4,365.6,368.4],chair:[42.05,42.55,366.75,367.25],rail:[42.4,43.05,368.9,371.6],lockers:[42.95,43.4,372.2,375.6],crates:[41.4,42.7,382.1,383.4],trunk:[39.5,40.6,382.6,383.4]};
 // The kitchen: stainless counters, a range with a hood, a prep island, a serving hatch shelf, a sink, fridges, shelves; the cooking is done by industrial robot arms
 // (the owner: mechanical, not humanoid): three counter-mounted arms (spatula at the range, ladle at the island, gripper at the hatch) and a gantry arm on a rail.
 const KITCHEN={x0:33.3,x1:38.9,z0:378.2,z1:383.4,counter:[33.3,38.9,382.75,383.4],range:[38.2,38.9,379.1,381.7],island:[35.3,37.1,379.9,380.9],fridge:[33.3,34,379.4,381.9],pass:[35.8,37.8,378.2,378.6]};
 const ARMS=[{id:'spatula',x:37.7,z:383.05,y:.92,yaw:Math.PI*.75,phase:0},{id:'ladle',x:37,z:380.4,y:.92,yaw:Math.PI/2,phase:1.7},{id:'gripper',x:37.4,z:378.4,y:.92,yaw:-Math.PI/2,phase:3.1}];
 const GANTRY={x0:33.8,x1:38.4,z:382.1,y:3.2,phase:.9};
 const ALCOVE={x0:35.4,x1:43.4,z0:358.6,z1:364.4,wall:.4,arch:[36.4,39.6],archTop:4};   // the lounge in the south-east corner, through an arch
 // Booths: a curved banquette round a small table, open toward the stage (+x). [table x, z]
 const BOOTHS=[[29.2,362.2],[29.2,366.2],[29.2,375.8],[29.2,379.8],[32.9,362.4]];
 const BOOTH_R=1,BOOTH_ARC=[70,290];   // seat radius (m) and the arc it covers, in degrees from +x
 // Root-to-pelvis setback and floor lift (metres) measured in the seated clips.
 // The animated hips belong on the cushion. The model origin is near the feet.
 const seatFit={
  'npc-club-f':[.296,.08], 'npc-club-m':[.381,.065],
  'npc-casual-f':[.364,.045], 'npc-hacker':[.282,.095],
  'npc-cyber-pvc':[.267,.11], 'npc-casual-m':[.379,.055],
  'npc-student':[.319,.055], 'npc-lookout':[.242,.095]
 };
 const seatAt=(b,deg)=>{const a=deg*Math.PI/180,[x,z]=BOOTHS[b];return [x+Math.cos(a)*BOOTH_R,z+Math.sin(a)*BOOTH_R,Math.atan2(-Math.cos(a),-Math.sin(a))];};
 function fitDiner([x,z,yaw,look,clip]){
  const [setback,lift]=seatFit[look];
  // Leave room for the tucked heels in sit and the forward lean in sit-talk.
  const forward=setback+(clip==='sit' ? .13 : .09);
  return [x+Math.sin(yaw)*forward,z+Math.cos(yaw)*forward,yaw,look,clip,lift];
 }
 const SOFAS=[{x0:36,x1:42.6,z0:358.6,z1:359.5},{x0:42.5,x1:43.4,z0:359.5,z1:363.6}],LOUNGE_TABLES=[[38.1,361.2],[41,361.5]];
 const PLANTERS=[[27.2,364.2],[27.2,377.8],[32,366.3],[32,375.7],[35.9,363.4]];
 // Current cast: generic CC0-made street figures using their crowd.js sit / sit-talk clips. [x,z,yaw,look,clip]
 const DINERS=[[...seatAt(0,160),'npc-club-f','sit-talk'],[...seatAt(0,220),'npc-club-m','sit'],[...seatAt(2,150),'npc-casual-f','sit'],[...seatAt(2,205),'npc-hacker','sit-talk'],
  [...seatAt(4,165),'npc-cyber-pvc','sit-talk'],[...seatAt(4,215),'npc-casual-m','sit'],[...seatAt(1,145),'npc-student','sit'],[...seatAt(1,205),'npc-lookout','sit-talk'],
  [38.9,359.25,0,'npc-club-f','sit-talk'],[40.3,359.25,0,'npc-club-m','sit']].map(fitDiner);
 const NIA={id:'nia',name:'Nia',x:27.85,z:369.5,yaw:.5,action:'plugplay-nia'};
 const LOOKS=[...new Set(DINERS.map(d=>d[3]))];
 const SPAWN={x:28.2,z:371,yaw:Math.PI/2};   // just inside the door, facing the stage (the venue's Dev Tools jump and draft play)
 /* Each room's approach point (places.js rooms: enter.spawn / yaw and target): open floor with walking clearance, reached on foot from the street door
    (tests/low-quay-club.test.cjs checks each one; the browser check in PR #627 entered each through the Mission Editor's draft-play path). yaw: 0 faces +z (north), PI/2 faces +x (the stage).
    floor: the aisle between the booths; stage: the audience viewing spot in front of the steps and the front glass, facing the pole; alcove: inside the arch;
    kitchen: between the fridges and the prep island; backstage: the open middle of the dressing room. */
 const APPROACH={floor:{x:30.5,z:364.3,yaw:Math.PI*.6},stage:{x:30.4,z:371,yaw:Math.PI/2},alcove:{x:38,z:362.9,yaw:Math.PI},kitchen:{x:34.65,z:380.4,yaw:Math.PI/2},backstage:{x:41.2,z:380.4,yaw:Math.PI}};
 /* The dancers' route (the owner's design: two dancers take turns; the outgoing one leaves through the rear door into backstage). Waypoints [x,z,y above the floor],
    from the pole to the dressing room; the incoming dancer walks it the other way. 'wait' is a spot in the corridor by the mirror for the next dancer. No dancer,
    model or clip is chosen here (the owner adds them). Every leg is checked against the collision in tests/low-quay-club.test.cjs. */
 const STAGE_WAYPOINTS={pole:[36.6,371,.6],deckRear:[38.4,371,.6],rearGlass:[39.06,371,.6],stepUpper:[39.32,371,.4],stepLower:[39.75,371,.2],backDoor:[40.55,371,0],corridor:[41.35,371,0],corridorNorth:[41.35,376.6,0],dressing:[41.2,380.4,0],wait:[41.35,367,0]};
 const DANCER_ROUTE=['pole','deckRear','rearGlass','stepUpper','stepLower','backDoor','corridor','corridorNorth','dressing'];
 // Walk height inside the club, above its floor: the stage deck, and the risers down from the rear glass doorway to the back door. 0 elsewhere.
 function heightLocal(x,z){const dx=x-STAGE.x,dz=z-STAGE.z,a=STAGE.apothem,d=a*Math.SQRT2;
  if(Math.abs(dx)<=a&&Math.abs(dz)<=a&&Math.abs(dx+dz)<=d&&Math.abs(dx-dz)<=d)return STAGE.h;
  const g0=STAGE.x+a,gap=BACK.x-g0;if(Math.abs(dz)<=STAGE.rear.half&&x>g0&&x<BACK.x){const i=Math.min(STAGE.steps-1,Math.floor((x-g0)/(gap/STAGE.steps)));return STAGE.h*(STAGE.steps-1-i)/STAGE.steps;}
  return 0;}
 const insideLocal=(x,z,m=0)=>x>CLUB.x0+WALL-m&&x<CLUB.x1-WALL+m&&z>CLUB.z0+WALL-m&&z<CLUB.z1-WALL+m;
 function solidsLocal(){const S=[],W=(id,x0,x1,z0,z1,h=H)=>S.push({id:'club-'+id,position:[(x0+x1)/2,h/2,(z0+z1)/2],size:[x1-x0,h,z1-z0]});
  W('wall-s',CLUB.x0,CLUB.x1,CLUB.z0,CLUB.z0+WALL);W('wall-n',CLUB.x0,CLUB.x1,CLUB.z1-WALL,CLUB.z1);W('wall-e',CLUB.x1-WALL,CLUB.x1,CLUB.z0,CLUB.z1);
  W('wall-w-s',CLUB.x0,CLUB.x0+WALL,CLUB.z0,DOOR.z-DOOR.half);W('wall-w-n',CLUB.x0,CLUB.x0+WALL,DOOR.z+DOOR.half,CLUB.z1);
  // The stage: collision follows the glass and its steel frame (thin boxes along each flat, a chain of small boxes along each diagonal), not one box over all of it.
  // The audience-side glass (front, sides, diagonals) is closed; the rear flat leaves its doorway open. The front steps (audience side, ending at the glass) stay solid.
  const a=STAGE.apothem,hf=a*Math.tan(Math.PI/8),T=STAGE.t+.06,cx=STAGE.x,cz=STAGE.z,gh=STAGE.h+STAGE.glass,rd=STAGE.rear;
  W('stage-steps',cx-a-STAGE.steps*STAGE.stepDepth,cx-a,cz-STAGE.stepWidth/2,cz+STAGE.stepWidth/2,STAGE.h);
  W('glass-front',cx-a-T/2,cx-a+T/2,cz-hf-.1,cz+hf+.1,gh);W('glass-s',cx-hf-.1,cx+hf+.1,cz-a-T/2,cz-a+T/2,gh);W('glass-n',cx-hf-.1,cx+hf+.1,cz+a-T/2,cz+a+T/2,gh);
  W('glass-rear-s',cx+a-T/2,cx+a+T/2,cz-hf-.1,cz-rd.half,gh);W('glass-rear-n',cx+a-T/2,cx+a+T/2,cz+rd.half,cz+hf+.1,gh);
  for(const [sx,sz] of [[1,1],[1,-1],[-1,1],[-1,-1]]){const ax=cx+sx*a,az=cz+sz*hf,bx=cx+sx*hf,bz=cz+sz*a,n=9;for(let i=0;i<=n;i++){const x=ax+(bx-ax)*i/n,z=az+(bz-az)*i/n;W('glass-d'+(sx>0?'e':'w')+(sz>0?'n':'s')+i,x-.13,x+.13,z-.13,z+.13,gh);}}
  // between the rear glass and the back wall: closed either side of the dancers' steps (the channel from the rear glass doorway to the back door stays open)
  W('stage-back-s',cx+a,BACK.x,BACK.z0,cz-rd.half,3);W('stage-back-n',cx+a,BACK.x,cz+rd.half,cz+a+.8,3);
  const bd=BACK.door,E=CLUB.x1-WALL,N=CLUB.z1-WALL,sz0=SIDE.z,sz1=SIDE.z+SIDE.t,[kd0,kd1]=SIDE.kitchenDoor,[bd0,bd1]=SIDE.backDoor;
  W('back-wall-s',BACK.x,BACK.x+BACK.t,BACK.z0,bd.z-bd.half);W('back-wall-n',BACK.x,BACK.x+BACK.t,bd.z+bd.half,BACK.z1);W('back-door-leaf',BACK.x+BACK.t,BACK.x+BACK.t+.08,bd.z+bd.half,bd.z+bd.half+bd.half*2,bd.h);   // the back door stands open, flat against the corridor wall
  W('side-w',SIDE.x0,kd0,sz0,sz1);W('side-mid',kd1,bd0,sz0,sz1);W('side-e',bd1,BACK.x,sz0,sz1);
  W('kitchen-wall-w',SIDE.x0,KITCHEN.x0,sz1,N);W('kitchen-split',BACK.split,BACK.room.x0,sz1,N);
  for(const [k,[a0,a1,b0,b1]] of Object.entries(BACK_PROPS))W('back-'+k,a0,a1,b0,b1,2);
  for(const k of ['counter','range','island','fridge','pass']){const [a0,a1,b0,b1]=KITCHEN[k];W('kitchen-'+k,a0,a1,b0,b1,k==='fridge'?2.1:1);}
  W('arch-w',ALCOVE.x0,ALCOVE.arch[0],ALCOVE.z1,ALCOVE.z1+ALCOVE.wall);W('arch-e',ALCOVE.arch[1],ALCOVE.x1,ALCOVE.z1,ALCOVE.z1+ALCOVE.wall);
  BOOTHS.forEach(([x,z],i)=>W('booth-'+i,x-1.42,x+.5,z-1.42,z+1.42,1.1));SOFAS.forEach((s,i)=>W('sofa-'+i,s.x0,s.x1,s.z0,s.z1,1));LOUNGE_TABLES.forEach(([x,z],i)=>W('lounge-table-'+i,x-.4,x+.4,z-.4,z+.4,.7));
  PLANTERS.forEach(([x,z],i)=>W('planter-'+i,x-.32,x+.32,z-.32,z+.32,.8));
  return S;}
 // ---- the venues: the template placed in the city (AXIS and the club blocks: low-quay.js ROWS; tests/low-quay-city.test.cjs checks they agree) ----
 const AXIS=-7,SHIFT={dx:-8,dz:4};
 // The club's light pool (low-quay.js moves Low Quay's six point lights here when the player is inside): [x,y above the floor,z] in the template, colour, intensity, range.
 // Plug & Play's rose mood after the VR bedroom (vr-suite-room.js): stage magenta, two amber over the dining floor, pink alcove, orange kitchen, violet backstage.
 const LIGHTS=[[[35.9,3.9,371],'#ff2d96',2.4,12],[[29.6,3.2,364],'#ffa25a',1.5,10],[[29.6,3.2,377.5],'#ffa25a',1.5,10],[[39.4,2.6,361.6],'#ff3fa6',1.4,8],[[36.1,2.8,380.8],'#ff7a3a',1.6,8],[[41.8,2.6,374],'#b44dff',1.3,9]];
 // The west club's blue: every saturated colour of the design is turned to the blue family (pinks and reds to blue, ambers to azure, violets to indigo), keeping its
 // saturation and lightness; near-greys stay. Never white: a colour this produces is never brighter or less saturated than the one it replaces.
 const hsl=([r,g,b])=>{const mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2,d=mx-mn;if(!d)return [0,0,l];const s=d/(1-Math.abs(2*l-1));let h=mx===r?((g-b)/d)%6:mx===g?(b-r)/d+2:(r-g)/d+4;h*=60;if(h<0)h+=360;return [h,s,l];};
 const rgb=([h,s,l])=>{const c=(1-Math.abs(2*l-1))*s,x=c*(1-Math.abs((h/60)%2-1)),m=l-c/2,[r,g,b]=h<60?[c,x,0]:h<120?[x,c,0]:h<180?[0,c,x]:h<240?[0,x,c]:h<300?[x,0,c]:[c,0,x];return [r+m,g+m,b+m];};
 const blueHue=h=>h>=280||h<20?218:h<75?198:h>=235?252:h;
 const tintRGB=([r,g,b])=>{const [h,s,l]=hsl([r,g,b]);return s<.18?[r,g,b]:rgb([blueHue(h),s,l]);};
 const hex2=n=>Math.round(Math.max(0,Math.min(1,n))*255).toString(16).padStart(2,'0');
 const tintBlue=hex=>{if(typeof hex!=='string'||!/^#[0-9a-f]{6}/i.test(hex))return hex;const c=[1,3,5].map(k=>parseInt(hex.slice(k,k+2),16)/255);return '#'+tintRGB(c).map(hex2).join('')+hex.slice(7);};
 function venue(key,o){const m=o.mirror,X=x=>m?2*AXIS-(x+SHIFT.dx):x+SHIFT.dx,Zw=z=>z+SHIFT.dz,lx=x=>m?2*AXIS-x-SHIFT.dx:x-SHIFT.dx,lz=z=>z-SHIFT.dz;
  const pt=(x,z)=>[X(x),Zw(z)],yaw=y=>m?-y:y,rect=([a,b,c,d])=>{const p=X(a),q=X(b);return [Math.min(p,q),Math.max(p,q),Zw(c),Zw(d)];},tint=o.tint==='blue'?tintBlue:h=>h;
  const ap=a=>({x:X(a.x),z:Zw(a.z),yaw:yaw(a.yaw)}),[bx0,bx1,bz0,bz1]=rect([CLUB.x0,CLUB.x1,CLUB.z0,CLUB.z1]);
  return {key,...o,tone:o.tint,mirror:m,toWorld:pt,toLocal:(x,z)=>[lx(x),lz(z)],yaw,rect,tint,
   CLUB:{x0:bx0,x1:bx1,z0:bz0,z1:bz1},block:[bx0,bx1,bz0,bz1],DOOR:{...DOOR,x:X(DOOR.x),z:Zw(DOOR.z),faces:m?'+x':'-x'},
   SPAWN:ap(SPAWN),APPROACH:Object.fromEntries(Object.entries(APPROACH).map(([k,a])=>[k,ap(a)])),STAGE:{...STAGE,x:X(STAGE.x),z:Zw(STAGE.z)},
   STAGE_WAYPOINTS:Object.fromEntries(Object.entries(STAGE_WAYPOINTS).map(([k,[x,z,y]])=>[k,[X(x),Zw(z),y]])),
   DINERS:DINERS.map(([x,z,yw,look,clip])=>[X(x),Zw(z),yaw(yw),look,clip]),NIA:{...NIA,x:X(NIA.x),z:Zw(NIA.z),yaw:yaw(NIA.yaw)},
   ARMS:ARMS.map(a=>({...a,x:X(a.x),z:Zw(a.z),yaw:yaw(a.yaw)})),
   rooms:{floor:[rect([CLUB.x0-1.5,CLUB.x1,CLUB.z0,CLUB.z1])],stage:[rect([STAGE.x-STAGE.apothem-STAGE.steps*STAGE.stepDepth-1.4,STAGE.x+STAGE.apothem,STAGE.z-STAGE.apothem-.6,STAGE.z+STAGE.apothem+.6])],
    alcove:[rect([ALCOVE.x0,ALCOVE.x1,ALCOVE.z0,ALCOVE.z1])],kitchen:[rect([KITCHEN.x0,KITCHEN.x1,KITCHEN.z0,KITCHEN.z1])],
    backstage:[rect([BACK.x+BACK.t,CLUB.x1-WALL,BACK.z0,BACK.z1]),rect([BACK.room.x0,CLUB.x1-WALL,BACK.z1,CLUB.z1-WALL])]},
   doorTarget:[X(CLUB.x0-1.6),1.7,Zw(DOOR.z)],
   inside:(x,z,mg=0)=>insideLocal(lx(x),lz(z),mg),heightAt:(x,z)=>heightLocal(lx(x),lz(z)),
   solids:()=>solidsLocal().map(s=>({...s,id:key==='east'?s.id:s.id.replace(/^club-/,'club-'+key+'-'),position:[X(s.position[0]),s.position[1],Zw(s.position[2])],size:s.size.slice()})),
   lights:()=>LIGHTS.map(([[x,y,z],hex,i,range])=>({x:X(x),y,z:Zw(z),hex:tint(hex),i,range}))};}
 // east: Plug & Play (the owner's name and sign, his pink). west: its mirror image, blue; name and ids PROPOSED (no brand); Ike on stage; the same
 // seated diners mirrored (the same generic crowd figures and clips as Plug & Play's; no licensed models). brand: draws the owner's PLUG & PLAY signs. rehearsal: the
 // localhost Plug & Play rehearsal (?plugplay-rehearsal=1) runs in this venue only.
 const VENUES=[venue('east',{id:'low-quay-plug-and-play',name:'Plug & Play',sign:'PLUG & PLAY',mirror:false,brand:true,rehearsal:true,diners:true,tint:'pink'}),
  venue('west',{id:'low-quay-nightclub-west',name:'Hardwired',sign:'HARDWIRED',mirror:true,brand:false,rehearsal:false,diners:true,tint:'blue'})];   // named by the owner, 29 Nov 2026 (the id stays)
 const [east,west]=VENUES,venueAt=(x,z,mg=0)=>VENUES.find(v=>v.inside(x,z,mg))||null;
 // world-space helpers over both venues (low-quay.js): inside either club, its walk height (0 outside), every solid, and whether a city block is a club's
 const inside=(x,z,mg=0)=>!!venueAt(x,z,mg),heightAt=(x,z)=>{const v=venueAt(x,z);return v?v.heightAt(x,z):0;},solids=()=>VENUES.flatMap(v=>v.solids());
 const isClubBlock=b=>VENUES.some(v=>v.block.every((n,i)=>n===b[i]));
 const ikeModel={src:'assets/models/crowd/hardwired-ike.vrpak'},ikeKey='hardwired-ike';
 const ROBOT_PIECES=['base','upper','fore','spatula','ladle','gripper','carriage','rail'];
 const models=()=>({...Object.fromEntries(LOOKS.map(l=>['crowd:'+l,{src:'assets/models/crowd/'+l+'.glb'}])),...Object.fromEntries(ROBOT_PIECES.map(p=>['lowquay:robot-'+p,{src:'assets/models/low-quay/robot-'+p+'.glb',scale:1}]))});
 const api={prepareArrival:(scene,task)=>root.VoidPreparation.prepareModel(ikeKey,ikeModel,scene,task),AXIS,SHIFT,LIGHTS,VENUES,east,west,venueAt,tintBlue,local:{diningStaff,inside:insideLocal,heightAt:heightLocal,solids:solidsLocal},SPAWN,APPROACH,STAGE_WAYPOINTS,DANCER_ROUTE,heightAt,CLUB,WALL,H,DOOR,STAGE,SIDE,BACK,BACK_PROPS,KITCHEN,ARMS,GANTRY,ALCOVE,BOOTHS,BOOTH_R,BOOTH_ARC,SOFAS,LOUNGE_TABLES,PLANTERS,DINERS,LOOKS,NIA,seatAt,inside,isClubBlock,solids,models};
 if(typeof module!=='undefined'&&module.exports){module.exports=api;return;}

 // ================= browser: the build (called from low-quay-city.js with its helpers; the floor is at Y) =================
 function rehearsalsEnabled(){
  return ['localhost','127.0.0.1','[::1]'].includes(root.location?.hostname)
   && new URLSearchParams(root.location.search).get('plugplay-rehearsal')==='1';
 }
 function diningStaff(c,preview){
  const {B,scene,parent,Y,owned,mat}=c,assets=root.VoidAssets;
  const dancers=[],hosts=[],givers=[],containers=[];
  let disposed=false,previous=null,onStage=0,phase='entrance';
  const walking=1.05,top=STAGE.h+.02,floor=preview ? .05 : .02;
  const rear=STAGE.x+STAGE.apothem,entry=[STAGE.x+.09,top,STAGE.z-.5];
  const route=[[41.25,floor,STAGE.z],[40.14,floor,STAGE.z],[rear,top,STAGE.z],[37.1,top,STAGE.z],entry];
  const exitRoute=route.slice(0,-1).reverse(),pole=[STAGE.x,top,STAGE.z];
  const exitYaw=Math.atan2(exitRoute[0][0]-entry[0],exitRoute[0][2]-entry[2]);
  const waits=[[41.6,floor,369.95],[41.6,floor,372.05]];
  // Separate the outbound aisles around the planter and the three pickup spots.
  const hostRoutes=[
   [[36.7,376.76,'Serving',0],[34,376.68],[30.96,376.68],[30.96,366.2,'Greeting',-Math.PI/2],
    [30.16,362.2,'Serving',-Math.PI/2,0],[30.96,366.2],[30.96,376.68],[34,376.68]],
   [[37.4,377.43,'Serving',0],[34.1,377.43],[30.14,377.43],[30.14,379.8,'Greeting',-Math.PI/2],
    [30.14,375.8,'Serving',-Math.PI/2,2],[30.14,377.43],[34.1,377.43]],
   [[30.12,366.2,'Serving',-Math.PI/2,1],[30.14,374.8],[34.72,374.8],[35.94,376.72,'Serving',0],
    [34.72,374.8],[30.14,374.8]]
  ];
  const dishes=new Map();
  const state={dancers,hosts,givers,dishes,get onStage(){return onStage;},get phase(){return phase;}};
  const dishMats=[mat('rehearsal-tray','#29242c',{spec:.5}),mat('rehearsal-food','#b5754d',{}),mat('rehearsal-drink','#a54c2d',{spec:.7})];
  function order(name){
   const tray=new B.TransformNode('plugplay-order-'+name,scene);tray.parent=parent;owned.push(tray);
   const parts=[[.23,.015,0,0,0],[.095,.036,-.047,.023,0],[.04,.105,.10,.056,.06],[.04,.09,.09,.049,-.06]];
   for(const [i,[radius,height,x,y,z]] of parts.entries()){
    const item=B.MeshBuilder.CreateCylinder('plugplay-service-prop',{diameter:2*radius,height,tessellation:16},scene);
    item.parent=tray;item.position.set(x,y,z);item.material=dishMats[Math.min(i,2)];item.isPickable=false;
   }
   return tray;
  }
  function deliver(index){
   if(dishes.has(index))return;
   const tray=order('booth-'+index),[x,z]=BOOTHS[index];
   tray.position.set(x+.15,Y+.748,z+.035);dishes.set(index,tray);
  }
  const place=(actor,[x,y,z])=>actor.holder.position.set(x,Y+y,z);
  function play(actor,name,loop=false,blendSpeed=.14){
   actor.clip?.stop();
   const clip=actor.clips.get(name);
   clip.enableBlending=!!actor.clip;clip.blendingSpeed=blendSpeed;
   clip.start(loop,1);
   actor.clip=clip;
   return Math.max(.1,(clip.to-clip.from)/(clip.targetedAnimations[0]?.animation.framePerSecond||60));
  }
  function turnDelta(from,to){return Math.atan2(Math.sin(to-from),Math.cos(to-from));}
  function walk(actor,to,dt,others=[],arrive=false){
   const p=actor.holder.position,dx=to[0]-p.x,dz=to[2]-p.z,dist=Math.hypot(dx,dz);
   if(dist<.018){place(actor,to);return true;}
   const wanted=Math.atan2(dx,dz),delta=turnDelta(actor.holder.rotation.y,wanted);
   actor.holder.rotation.y+=Math.sign(delta)*Math.min(Math.abs(delta),9*dt);
   const pace=arrive?Math.max(.28,Math.min(1,dist/.65)):1;
   const amount=Math.min(dist,walking*pace*dt),t=amount/dist,x=p.x+dx*t,z=p.z+dz*t;
   if(others.some(other=>other!==actor&&Math.hypot(other.holder.position.x-x,other.holder.position.z-z)<.64
     &&Math.hypot(other.holder.position.x-x,other.holder.position.z-z)<Math.hypot(other.holder.position.x-p.x,other.holder.position.z-p.z))){
    if(actor.clips.has('Waiting')&&actor.clip!==actor.clips.get('Waiting'))play(actor,'Waiting',true);
    return false;
   }
   const gait=actor.carrying&&actor.clips.has('CarryWalk')?'CarryWalk':'Walking';
   if(actor.clip!==actor.clips.get(gait))play(actor,gait,true);
   actor.clip.speedRatio=pace;
   p.set(x,p.y+(Y+to[1]-p.y)*t,z);
   return false;
  }
  function create(id,container,names,shared=false){
   if(!shared)containers.push(container);
   if(disposed){if(!shared)container.dispose();return null;}
   const actor={id,holder:new B.TransformNode('plugplay-'+id,scene)};
   actor.holder.parent=parent;
   const prefix='plugplay-'+id+'-';
   const instance=container.instantiateModelsToScene(name=>prefix+name,false);
   for(const mesh of instance.rootNodes)mesh.parent=actor.holder;
   assets.ownInstance(instance,actor.holder);
   actor.clips=new Map(names.map(name=>[name,instance.animationGroups.find(g=>g.name===name||g.name===prefix+name)]));
   if(names.some(name=>!actor.clips.get(name))){actor.holder.dispose();throw Error('Missing rehearsal animation for '+id);}
   actor.holder.setEnabled(false);
   return actor;
  }
  async function loadPair(ids,list,names,setup){
   const results=await Promise.allSettled(ids.map(async id=>{
    const container=await assets.loadContainer({src:'../work/pole-preview/'+id+'.glb'},scene,undefined,'plugplay:'+id);
    return create(id,container,names);
   }));
   const loaded=results.flatMap(result=>result.status==='fulfilled'&&result.value?[result.value]:[]);
   if(disposed||loaded.length!==ids.length){
    for(const actor of loaded)actor.holder.dispose();
    if(!disposed)console.warn('[Plug & Play rehearsal]',results.find(r=>r.status==='rejected')?.reason);
    return;
   }
   loaded.forEach((actor,i)=>{setup(actor,i);actor.holder.setEnabled(true);});
   list.push(...loaded);
  }
  if(preview&&assets?.loadContainer){
   loadPair([NIA.id],givers,['Waiting'],actor=>{
    place(actor,[NIA.x,floor,NIA.z]);actor.holder.rotation.y=NIA.yaw;play(actor,'Waiting',true);
   });
   loadPair(['eza'],dancers,['Walking','Waiting','PoleDance'],(actor,i)=>{
    place(actor,waits[i]);actor.holder.rotation.y=-Math.PI/2;actor.path=0;play(actor,'Waiting',true);
   });
   loadPair(['lyra','raze'],hosts,['Walking','CarryWalk','Waiting','Greeting','Serving'],(actor,i)=>{
    actor.stops=hostRoutes[i];actor.path=i?3:0;actor.remaining=0;
    actor.hand=actor.holder.getChildTransformNodes().find(node=>node.name.endsWith('mixamorig:LeftHand'));
    actor.tray=order(actor.id);actor.tray.setEnabled(false);
    const [x,z]=actor.stops[actor.path];place(actor,[x,floor,z]);play(actor,'Waiting',true);
   });
  }
  // Live service uses sealed cast members. Only the rehearsal reads local GLBs.
  const requestedStaff=new Set(),retry=new Map();
  async function staff(id,index,time){
   if(requestedStaff.has(id)||time<(retry.get(id)||0))return;
   requestedStaff.add(id);
   const nia=id==='nia',key=nia?'quay-story:plugplay-nia':'plugplay-'+id;
   try{
    const cached=nia&&assets.container?.(key);
    const data=cached||await assets.loadContainer({src:'assets/models/crowd/plugplay-'+id+'.vrpak'},scene,undefined,key);
    const actor=create(id,data,nia?['Walking','Waiting']:['Walking','CarryWalk','Waiting','Greeting','Serving'],!!cached);
    if(!actor)return;
    actor.stops=hostRoutes[index];
    actor.path=index===1?4:0;actor.remaining=0;
    const joints=actor.holder.getChildTransformNodes();
    actor.hand=joints.find(n=>n.name.endsWith('mixamorig:LeftHand'));
    actor.rightHand=joints.find(n=>n.name.endsWith('mixamorig:RightHand'));
    actor.tray=order(id);actor.tray.setEnabled(false);
    const [x,z]=actor.stops[actor.path];place(actor,[x,.02,z]);
    actor.holder.setEnabled(true);play(actor,'Waiting',true);
    if(nia){
     root.VoidLipSync?.bind(actor.holder,'nia');
     const keyLight=new B.PointLight('plugplay-nia-key',new B.Vector3(.95,2.84,1.65),scene);
     keyLight.parent=actor.holder;keyLight.includedOnlyMeshes=actor.holder.getChildMeshes();
     keyLight.renderPriority=3;keyLight.range=7;keyLight.intensity=27;
     keyLight.diffuse=B.Color3.FromHexString('#ffc5bc');keyLight.specular=keyLight.diffuse.scale(.48);
     for(const part of keyLight.includedOnlyMeshes)part._resyncLightSources?.();
     const aim=root.VoidQuayStoryFreight.limbPose(actor.holder);
     // Keep her existing walk, bending the arms only while handling an order.
     const observer=scene.onAfterAnimationsObservable.add(()=>{
      if(!actor.carrying&&!actor.reaching)return;
      const reach=actor.reaching?Math.sin(Math.PI*Math.max(0,actor.remaining)/2):0;
      for(const [side,sign] of [['Left',1],['Right',-1]]){
       aim(side+'Arm',side+'ForeArm',sign*.23,-1,.25+reach);
       aim(side+'ForeArm',side+'Hand',-sign*.27,.15-reach*.4,1);
      }
     });
     actor.holder.onDisposeObservable.addOnce(()=>scene.onAfterAnimationsObservable.remove(observer));
     givers.push(actor);
    }else hosts.push(actor);
   }catch(error){
    requestedStaff.delete(id);retry.set(id,time+10);console.warn('[Plug & Play]',id,error);
   }
  }
  // Enter through the central aisle. Return through it before resuming a tray run.
  function welcome(actor,x,z,dt){
   const p=actor.holder.position,inside=insideLocal(x,z);
   if(!inside)actor.met=false;
   if(inside&&!actor.met&&x<31.3&&Math.abs(z-DOOR.z)<2.8){
    actor.met=true;actor.greeting=true;actor.wait=0;
    actor.remaining=0;actor.table=undefined;actor.stocking=actor.reaching=false;
   }
   if(actor.greeting){
    const distance=Math.hypot(x-p.x,z-p.z);
    if(!inside||x>31.5||Math.abs(z-DOOR.z)>3||actor.wait>=8){
     actor.greeting=false;actor.returning=true;
    }else if(distance<=1.65||actor.wait>0){
     actor.wait+=dt;
     actor.holder.rotation.y=Math.atan2(x-p.x,z-p.z);
     if(actor.clip!==actor.clips.get('Waiting'))play(actor,'Waiting',true);
     return true;
    }else{
     const waypoint=p.x>34.75?[34.72,floor,374.8]:p.x>30.35?[30.14,floor,374.8]:
      Math.abs(p.z-DOOR.z)>2?[30.3,floor,DOOR.z]:[x,floor,z];
     walk(actor,waypoint,dt);return true;
    }
   }
   if(actor.returning){
    if(walk(actor,[30.18,floor,DOOR.z],dt)){
     actor.path=actor.carrying?0:1;actor.returning=false;
    }
    return true;
   }
   return false;
  }
  // The dance uses a pole-centred rig while each walk uses a foot-level origin.
  // Move between the two origins and turn during the pose blend.
  function stageBlend(actor,to,yaw){
   const from=actor.holder.position.clone(),turn=actor.holder.rotation.y;
   actor.blend={from,to:new B.Vector3(to[0],Y+to[1],to[2]),turn,
    angle:turnDelta(turn,yaw),elapsed:0,duration:.78};
  }
  function advanceStageBlend(actor,dt){
   const blend=actor.blend;
   if(!blend)return false;
   blend.elapsed+=dt;
   const t=Math.min(1,blend.elapsed/blend.duration),ease=t*t*(3-2*t);
   B.Vector3.LerpToRef(blend.from,blend.to,ease,actor.holder.position);
   actor.holder.rotation.y=blend.turn+blend.angle*ease;
   if(phase==='exit')actor.clip.speedRatio=.35+.65*ease;
   if(t===1)actor.blend=null;
   return true;
  }
  function dance(dt){
   const actor=dancers[onStage];
   if(!actor)return;
   if(phase==='dance')actor.remaining-=dt;
   if(advanceStageBlend(actor,dt))return;
   if(phase==='dance'){
    if(actor.remaining>0)return;
    play(actor,'Walking',true,.045);actor.clip.speedRatio=.35;
    stageBlend(actor,entry,exitYaw);actor.path=0;phase='exit';
    return;
   }
   const entering=phase==='entrance';
   const path=entering?route:[...exitRoute,waits[onStage]];
   if(!walk(actor,path[actor.path],dt,[],entering&&actor.path===path.length-1))return;
   if(++actor.path<path.length)return;
   actor.path=0;
   if(phase==='exit'){
    play(actor,'Waiting',true);
    onStage=(onStage+1)%dancers.length;phase='entrance';
   }else{
    stageBlend(actor,pole,0);
    actor.remaining=play(actor,'PoleDance',false,.045);phase='dance';
   }
  }
  function serve(actor,dt){
   if(actor.remaining>0){
    actor.remaining-=dt;
    if(actor.table!==undefined&&actor.remaining<=actor.handoffAt){
     deliver(actor.table);actor.table=undefined;actor.carrying=false;
    }
    if(actor.remaining<=0&&actor.stocking){actor.stocking=false;actor.carrying=true;}
    return;
   }
   actor.reaching=false;
   const [x,z,activity,yaw,table]=actor.stops[actor.path];
   if(!walk(actor,[x,floor,z],dt,hosts))return;
   actor.path=(actor.path+1)%actor.stops.length;
   if(activity){
    actor.holder.rotation.y=yaw;
    if(actor.id==='nia'){play(actor,'Waiting',true);actor.reaching=true;actor.remaining=2;}
    else actor.remaining=play(actor,activity);
    actor.table=table;actor.handoffAt=actor.remaining*.48;
    actor.stocking=activity==='Serving'&&table===undefined;
   }
  }
  function updateTray(actor){
   actor.tray.setEnabled(!!actor.carrying&&!!actor.hand);
   if(!actor.tray.isEnabled())return;
   actor.holder.computeWorldMatrix(true);
   actor.hand.computeWorldMatrix(true);
   const grip=actor.hand.getAbsolutePosition().clone();
   if(actor.rightHand){
    actor.rightHand.computeWorldMatrix(true);
    grip.addInPlace(actor.rightHand.getAbsolutePosition()).scaleInPlace(.5);
   }
   const hand=B.Vector3.TransformCoordinates(grip,parent.getWorldMatrix().clone().invert());
   actor.tray.position.set(hand.x,hand.y+.045,hand.z);
  }
  // Read both hands after the skeleton has advanced, including the service pose.
  const trays=scene.onBeforeRenderObservable.add(()=>{
   for(const actor of hosts)updateTray(actor);
   if(!preview&&givers[0])updateTray(givers[0]);
  });
  owned.push({dispose(){
   disposed=true;scene.onBeforeRenderObservable.remove(trays);
   for(const actor of [...dancers,...hosts,...givers])actor.holder.dispose();
   for(const container of containers)container.dispose();
   if(api.state?.service===state)api.state=null;
  }});
  return {state,tick(time,walker){
   const dt=previous===null?0:Math.max(0,Math.min(.1,time-previous));previous=time;
   if(!dt||disposed)return;
   if(!preview){
    if(!walker||!east.inside(walker.x,walker.z,28)){
     if(givers[0])givers[0].met=false;
     return;
    }
    if(requestedStaff.size<3){staff('nia',2,time);staff('lyra',0,time);staff('raze',1,time);}
    const actor=givers[0];
    const speaking=actor&&typeof speech!=='undefined'&&speech?.scene!=='transmission'&&
     speech?.lines?.some(line=>line.who===NIA.id||line.actor===actor.holder);
    if(speaking){
     const [x,z]=east.toLocal(walker.x,walker.z),p=actor.holder.position;
     actor.holder.rotation.y=Math.atan2(x-p.x,z-p.z);
     if(actor.clip!==actor.clips.get('Waiting'))play(actor,'Waiting',true);
    }
    if(typeof mode!=='undefined'&&mode!=='walking')return;
    if(actor&&!speaking){
     const [x,z]=east.toLocal(walker.x,walker.z);
     if(!welcome(actor,x,z,dt))serve(actor,dt);
     const p=actor.holder.position,item=typeof walkingLocation!=='undefined'&&walkingLocation?.interactions?.find(i=>i.id===NIA.action);
     if(item){item.position[0]=p.x+SHIFT.dx;item.position[2]=p.z+SHIFT.dz;}
    }
   }
   if(preview&&givers.length&&typeof walkingLocation!=='undefined'&&walkingLocation?.id==='planet-low-quay'){
    const interactions=walkingLocation.interactions;
    if(interactions&&!interactions.some(item=>item.id===NIA.action))
     interactions.push({id:NIA.action,action:NIA.action,character:NIA.id,label:'TALK TO '+NIA.name.toUpperCase(),position:[east.NIA.x,1.7,east.NIA.z],range:2.35});
   }
   dance(dt);for(const actor of hosts)serve(actor,dt);
  }};
 }
 /* The build draws the template in the venue's frame: low-quay-city.js passes `parent` (a node placed, and for the west venue mirrored, by the venue's frame), and K and
    place bound to it, so every coordinate below is the template's. For a tinted venue the materials, colours and painted textures are recoloured (tintBlue) under their
    own cache keys, so the two clubs share no material. */
 function recolour(g,w,h,tint){if(!g.getImageData)return;const img=g.getImageData(0,0,w,h),d=img.data,cache=new Map();
  for(let i=0;i<d.length;i+=4){if(d[i+3]===0)continue;const k=(d[i]<<16)|(d[i+1]<<8)|d[i+2];let o=cache.get(k);if(!o){o=tintRGB([d[i]/255,d[i+1]/255,d[i+2]/255]).map(v=>Math.round(v*255));cache.set(k,o);}d[i]=o[0];d[i+1]=o[1];d[i+2]=o[2];}g.putImageData(img,0,0);}
 function stagePerformer({B,scene,parent,Y,owned},venue){
  let active=0, target=0, phase='dance',elapsed=0,lastTime=null;
  // The walkable pole waypoint clears the pole collision by 70 cm.
  // The animation origin is the pole itself, including every return.
  const route=DANCER_ROUTE.map(key=>key==='pole'?[STAGE.x,STAGE.z,STAGE.h]:STAGE_WAYPOINTS[key]);
  const cast=venue===east?[['lil-pinky','Lil Pinky'],['peony','Peony']]:[['ike','Ike'],['rook','Rook']];
  const performers=cast.map(([id,name],index)=>{
  const nodeName=(venue===east?'plugplay-':'hardwired-')+id;
  const src=id==='ike'?ikeModel.src:'assets/models/low-quay/dancers/'+id+'.vrpak';
  const routine=id==='ike'?'PoleDance':'low-quay-pole-routine';
  const assets=root.VoidAssets;
  let loading=false,retryAt=0,disposed=false,holder=null,container=null,clip=null,walk=null,motion=null;
  owned.push({dispose(){
   disposed=true;holder?.dispose();container?.dispose();
  }});
  async function load(){
   loading=true;
   try{
    const model=id==='ike'?assets.container(ikeKey):await assets.loadContainer({src},scene,undefined,nodeName);
    if(disposed){if(id!=='ike')model.dispose();return;}
    if(id!=='ike')container=model;   // The arrival cache owns Ike's container.
    holder=new B.TransformNode(nodeName,scene);
    holder.metadata={npc:true,character:id,name,venue:venue.id};
    holder.parent=parent;
    holder.position.set(route[0][0],Y+route[0][2]+.02,route[0][1]);
    holder.scaling.x=venue.mirror?-1:1;
    holder.setEnabled(false);
    const actor=model.instantiateModelsToScene(part=>nodeName+'-'+part,false);
    for(const mesh of actor.rootNodes)mesh.parent=holder;
    assets.ownInstance(actor,holder);
    clip=actor.animationGroups.find(group=>group.name===nodeName+'-'+routine||group.name===routine);
    walk=actor.animationGroups.find(group=>/(?:Walking|Walk)$/i.test(group.name));
    if(!clip)throw Error(name+' is missing '+routine);
   }catch(error){
    holder?.dispose();container?.dispose();holder=null;container=null;clip=null;walk=null;
    retryAt=performance.now()+8000;
    if(!disposed)console.warn('['+venue.name+'] '+name+' unavailable:',error.message);
   }finally{loading=false;}
  }
  return {get ready(){return !!walk&&!!clip;},tick(walker,dt){
   if(disposed||!walker)return;
   const near=venue.inside(walker.x,walker.z,12);
   if(near&&!holder&&!loading&&assets&&performance.now()>=retryAt&&(id!=='ike'||assets.container(ikeKey)))load();
   if(!holder||!clip)return;
   const visible=near&&active===index;
   holder.setEnabled(visible);
   if(!visible){motion?.pause();return;}
   const next=phase==='dance'?clip:walk;
   if(motion!==next){motion?.stop();next.enableBlending=true;next.blendingSpeed=.06;motion=next;}
   if(!motion.isPlaying)motion.play(true);
   if(phase==='dance'){
    holder.rotation.y*=Math.exp(-6*dt);
    if(!performers.every(p=>p.ready))return;
    elapsed+=dt;
    if(elapsed>=40){phase='exit';target=1;}
    return;
   }
   const [x,z,h]=route[target],p=holder.position;
   const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz),t=d?Math.min(1,dt*1.35/d):1;
   if(d>.001){const angle=Math.atan2(dx,dz)-holder.rotation.y;
    holder.rotation.y+=Math.max(-5*dt,Math.min(5*dt,Math.atan2(Math.sin(angle),Math.cos(angle))));}
   p.set(p.x+t*dx,p.y+t*(Y+.02+h-p.y),p.z+t*dz);
   if(t<1)return;
   if(phase==='exit'&&target===route.length-1){
    holder.setEnabled(false);motion.pause();active=1-active;
    performers[active].backstage();phase='entrance';target=route.length-2;
   }else if(phase==='entrance'&&target===0){phase='dance';elapsed=0;}
   else target+=phase==='exit'?1:-1;
  },backstage(){const [x,z,h]=route[route.length-1];holder.position.set(x,Y+.02+h,z);}};
  });
  return function tick(time,walker){
   const dt=lastTime===null?0:Math.min(.1,Math.max(0,time-lastTime));lastTime=time;
   performers.forEach(p=>p.tick(walker,dt));
  };
 }
 api.build=function(c){
  const V=c.venue||east,pre=V.key==='east'?'':V.key+'-',tinted=V.tone==='blue',tint=V.tint;
  const {B,scene,parent,K,place,owned,steel,Y,quality}=c,low=quality==='low',C=h=>B.Color3.FromHexString(tint(h)),P=Math.PI;
  const mat=(k,h,o={})=>c.mat(pre+k,tint(h),o.em?{...o,em:tint(o.em)}:o),glow=(k,h,kk)=>c.glow(pre+k,tint(h),kk),sprite=(k,t,...r)=>c.sprite(pre+k,t,...r);
  const tex=(n,w,h,draw,alpha)=>c.tex(pre+n,w,h,tinted&&!['club-hardwired-panel','club-door-sign'].includes(n)?(g,ww,hh)=>{draw(g,ww,hh);recolour(g,ww,hh,tint);}:draw,alpha);
  const plaster=mat('club-plaster','#3a2238',{spec:.08}),floorM=mat('club-floor','#0e0b10',{spec:.7,pow:110}),velvet=mat('club-velvet','#5a1a4a',{spec:.3,pow:40}),plum=mat('club-plum','#2c1236',{spec:.3,pow:40});
  const chrome=mat('club-chrome','#9a8aa6',{spec:1,pow:160}),black=mat('club-black','#0a080c',{spec:.45,pow:70}),duct=mat('club-duct','#2a2230',{spec:.6,pow:60});
  const mag=glow('club-mag','#ff259f',1.84),pink=glow('club-pink','#ff43ae',1.48),vio=glow('club-vio','#9a4dff',1.1),amb=glow('club-amb','#ffae5c',1.2),candle=glow('club-candle','#ffa040',1.6);
  const glassM=new B.StandardMaterial('lq-club-glass',scene);glassM.diffuseColor=C('#1a1020');glassM.alpha=.12;glassM.specularColor=new B.Color3(1,.8,.95);glassM.specularPower=180;glassM.emissiveColor=B.Color3.Black();glassM.backFaceCulling=false;glassM.maxSimultaneousLights=8;owned.push(glassM);
  const T=(key,w,h,draw,alpha=false)=>tex('club-'+key,w,h,draw,alpha);
  const washOf=(key,rgb,a)=>sprite('club-'+key,T(key,128,128,(g,w,h)=>{const gr=g.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,'rgba('+rgb+','+a+')');gr.addColorStop(1,'rgba('+rgb+',0)');g.fillStyle=gr;g.fillRect(0,0,w,h);},true),true);
  const wMag=washOf('wash-mag','255,45,150',.45),wAmb=washOf('wash-amb','255,160,80',.42),wVio=washOf('wash-vio','175,60,235',.38);
  const flat=(m,w,h,x,y,z,ry=0,rx=0)=>{const p=B.MeshBuilder.CreatePlane('lq-club-flat',{width:w,height:h},scene);p.material=m;p.position.set(x,y,z);p.rotation.set(rx,ry,0);p.parent=parent;p.isPickable=false;owned.push(p);return p;};
  const glowTex=(key,w,h,draw)=>{const t=T(key,w,h,draw,true),m=new B.StandardMaterial('lq-club-'+key,scene);m.diffuseColor=B.Color3.Black();m.emissiveTexture=t;m.opacityTexture=t;m.disableLighting=true;m.specularColor=B.Color3.Black();owned.push(m);return m;};
  const preview=V.rehearsal&&rehearsalsEnabled(),service=V===east?diningStaff(c,preview):null,localStaff=preview?service:null;
  const tickPerformer=localStaff?null:stagePerformer(c,V);
  const S=K(),{x0,x1,z0,z1}=CLUB,cx=(x0+x1)/2,cz=(z0+z1)/2,fl=Y+.02;
  // ---- shell: walls (doorway open), black ceiling, polished floor ----
  S.box(plaster,x1-x0,H,WALL,cx,Y+H/2,z0+WALL/2);S.box(plaster,x1-x0,H,WALL,cx,Y+H/2,z1-WALL/2);S.box(plaster,WALL,H,z1-z0,x1-WALL/2,Y+H/2,cz);
  const wN=DOOR.z-DOOR.half-z0,wS=z1-DOOR.z-DOOR.half;S.box(plaster,WALL,H,wN,x0+WALL/2,Y+H/2,z0+wN/2);S.box(plaster,WALL,H,wS,x0+WALL/2,Y+H/2,z1-wS/2);S.box(plaster,WALL,H-DOOR.h,DOOR.half*2,x0+WALL/2,Y+DOOR.h+(H-DOOR.h)/2,DOOR.z);
  S.box(black,x1-x0,.2,z1-z0,cx,Y+H-.1,cz);S.box(floorM,x1-x0-2*WALL,.03,z1-z0-2*WALL,cx,Y+.015,cz);
  // Sweep the reveal from the wall to a flared canopy. Both jambs tuck back
  // against the building at foot level so the pavement stays clear.
  function entryContour(width,height,radius,depth){
   const half=width/2,steps=tinted?1:8,points=[];
   function point(z,h){
    const rise=Math.min(1,h/height);
    points.push(new B.Vector3(x0-depth*(.12+.88*rise*rise),Y+h,DOOR.z+z));
   }
   point(-half,.015);
   for(let i=0;i<=steps;i++){
    const a=P-i*P/(2*steps);
    point(-half+radius+radius*Math.cos(a),height-radius+radius*Math.sin(a));
   }
   for(let i=0;i<=steps;i++){
    const a=P/2-i*P/(2*steps);
    point(half-radius+radius*Math.cos(a),height-radius+radius*Math.sin(a));
   }
   point(half,.015);
   return points;
  }
  const mouth=entryContour(2.54,3.22,.12,-.04);
  const soffit=entryContour(5.45,3.30,.52,1.59);
  const bead=entryContour(5.52,3.335,.54,1.62);
  const brow=entryContour(6.04,4.05,.76,1.94);
  const rim=entryContour(6.10,4.09,.78,1.88);
  const canopyBack=entryContour(6.26,4.21,.84,-.04);
  const enamel=mat('entry-enamel',tinted?'#313337':'#452838',{spec:.85,pow:128});
  const seam=tinted?pink:c.glow('plugplay-entry-rose','#ffafd5',1.12);
  for(const [material,a,b] of [[duct,mouth,soffit],[seam,soffit,bead],[enamel,bead,brow],[chrome,brow,rim],[black,rim,canopyBack]]){
   const trim=B.MeshBuilder.CreateRibbon('lq-entry-'+V.key,{pathArray:[a,b],sideOrientation:B.Mesh.DOUBLESIDE},scene);
   trim.material=material;trim.parent=parent;trim.isPickable=false;owned.push(trim);
  }
  // ---- ceiling: three exposed ducts with a pink rim, hangers, recessed pink panels ----
  for(const x of [28.6,31.3,41.65]){S.cyl(duct,.23,z1-z0-1.4,x,Y+4.49,cz,14,P/2);S.box(pink,.04,.03,z1-z0-1.6,x+.19,Y+4.35,cz);for(let z=z0+2;z<z1-1;z+=3.5)S.box(steel,.05,.5,.05,x,Y+4.7,z);}
  for(const [x,z] of [[30.5,361],[30.5,368],[30.5,374],[30.5,381],[34.3,364],[34.3,378]])S.box(mag,1.4,.02,.6,x,Y+H-.21,z);
  S.box(vio,.05,.04,z1-z0-1.4,x0+WALL+.1,Y+H-.32,cz);S.box(vio,x1-x0-1.4,.04,.05,cx,Y+H-.32,z1-WALL-.1);
  // ---- the stage: an octagonal platform, three amber-edged steps, the chrome pole, glass all round and over the top ----
  const {x:sx,z:sz,apothem:a,h:sh,glass:gh,t}=STAGE,R=a/Math.cos(P/8),side=2*a*Math.tan(P/8);
  const oct=(m,r,hh,y)=>{const o=B.MeshBuilder.CreateCylinder('lq-club-oct',{diameter:2*r,height:hh,tessellation:8},scene);o.rotation.y=P/8;o.position.set(sx,y,sz);o.material=m;o.parent=parent;o.isPickable=false;owned.push(o);return o;};
  oct(black,R,sh,Y+sh/2);const insert=oct(plum,R-.25,.02,Y+sh+.01);
  // Stream the structural kit as the player reaches the approach. The
  // octagon, glass, pole, stair edges and all route points are independent.
  const sockets=K();
  for(let i=0;i<8;i++){
   const a=i*P/4;
   sockets.cyl(tinted?vio:pink,.106,.013,sx+2.49*Math.cos(a),Y+3.769,sz+2.49*Math.sin(a),12);
  }
  const lens=sockets.done('lq-stage-sockets');
  let requested=false,kitchenRequested=false;
  function fitStage(walker){
   if(!walker||localStaff)return;
   if(!kitchenRequested&&V.inside(walker.x,walker.z,7)){
    kitchenRequested=true;
    fitKit('galley',[[36.1,380.8]],()=>{
     for(const m of basicKitchen)m.setEnabled(false);
    });
   }
   if(requested||!V.inside(walker.x,walker.z,28))return;
   fitKit(tinted?'wire':'petal',[[sx,sz]],()=>{insert.setEnabled(false);for(const m of lens)m.isVisible=true;});
   fitKit(tinted?'rivet':'velour',BOOTHS,()=>{
    for(const m of booth)for(const i of m.instances)i.isVisible=false;
   });
   requested=true;
  }
  function fitKit(key,anchors,ready){
   const assets=root.VoidAssets,id='quay:'+key;
   if(!assets?.requestModel||!assets.onLoaded||!assets.container)return;
   function install(){
    if(parent.isDisposed()||scene.isDisposed)return;
    const container=assets.container(id),source=container?.meshes.find(m=>m.getTotalVertices()>0);
    if(!source)return;
    if(!source.material?.metadata?.stageKit){
     const m=new B.PBRMaterial(id+'-finish',scene);
     m.metadata={stageKit:true};m.metallic=key==='galley'?.58:tinted?.43:.31;
     m.roughness=key==='galley'?.47:tinted?.46:.39;
     m.usePhysicalLightFalloff=false;m.maxSimultaneousLights=8;
     m.emissiveColor=B.Color3.Black();container.materials.push(m);
     source.material=m;source.useVertexColors=true;source.hasVertexAlpha=false;
    }
    const batch=[];
    for(const [x,z] of anchors){
     const node=assets.instance(id,parent);
     if(!node){for(const n of batch)n.dispose();return;}
     node.position.set(x,Y,z);batch.push(node);
     for(const mesh of node.getChildMeshes())mesh.isPickable=false;
    }
    ready();
   }
   if(assets.container(id)){install();return;}
   const stop=assets.onLoaded((k,ok)=>{if(k===id){stop();if(ok)install();}});
   parent.onDisposeObservable.addOnce(stop);
   assets.requestModel(id,{src:'assets/models/low-quay/'+key+'.glb'},scene);
  }


  for(let i=0;i<STAGE.steps;i++){const d=(i+1)*STAGE.stepDepth,hh=sh*(STAGE.steps-i)/STAGE.steps;const stair=sx-a-d+STAGE.stepDepth/2;
   S.box(black,STAGE.stepDepth,hh,STAGE.stepWidth,stair,Y+hh/2,sz);
   S.box(duct,STAGE.stepDepth-.03,.016,STAGE.stepWidth-.08,stair,Y+hh+.008,sz);
   for(const sign of [-1,1])S.box(chrome,.25,.027,.038,stair,Y+hh+.015,sz+sign*1.63);
   for(const u of [-.16,-.095,.12])S.box(black,.029,.012,3.14,stair+u,Y+hh+.021,sz);S.box(amb,.03,.03,STAGE.stepWidth,sx-a-d+.015,Y+hh-.02,sz);}
  if(!localStaff){const g0=sx+a,tw=(BACK.x-g0)/STAGE.steps,w=STAGE.rear.half*2;for(let i=0;i<STAGE.steps-1;i++){const hh=sh*(STAGE.steps-1-i)/STAGE.steps;S.box(black,tw,hh,w,g0+i*tw+tw/2,Y+hh/2,sz);S.box(amb,.03,.03,w,g0+(i+1)*tw-.015,Y+hh-.02,sz);}}   // the rear steps down to the back door (heightAt) (the local rehearsal draws its own ramp instead)
  S.cyl(chrome,.045,gh,sx,Y+sh+gh/2,sz,18);S.cyl(chrome,.16,.06,sx,Y+sh+.03,sz,20);
  const paneAt=(w,h,x,y,z,ry)=>{const pane=B.MeshBuilder.CreateBox('lq-club-pane',{width:w,height:h,depth:t},scene);pane.material=glassM;pane.position.set(x,y,z);pane.rotation.y=ry;pane.parent=parent;pane.isPickable=false;owned.push(pane);return pane;};
  const rd=STAGE.rear;
  for(let k=0;k<8;k++){const f=k*P/4,px=sx+Math.cos(f)*a,pz=sz+Math.sin(f)*a,ry=P/2-f;
   if(k===0&&localStaff){   // main's local rehearsal (rehearsal()): its own opening and ramp, unchanged
    const door=1.06,wing=(side-.08-door)/2;
    for(const sign of [-1,1]){paneAt(wing,gh-.1,px,Y+sh+gh/2,pz+sign*(door+wing)/2,ry);S.box(steel,.14,2.4,.05,px,Y+sh+1.2,pz+sign*door/2);}
    paneAt(door,gh-2.4,px,Y+sh+(gh+2.4)/2,pz,ry);S.box(steel,.14,.08,door,px,Y+sh+2.4,pz);
    const run=40.14-px,rise=sh+.02-.05;S.box(black,Math.hypot(run,rise),.08,door-.1,px+run/2,Y+(.05+sh+.02)/2-.045,pz,0,0,-Math.atan2(rise,run));
   }else if(k===0){   // the rear flat: glass either side of the dancers' doorway and a transom over it, in a steel door frame
    const sw=side/2-rd.half-.04;for(const s of [-1,1])paneAt(sw,gh-.1,px,Y+sh+gh/2,pz+s*(rd.half+.02+sw/2),ry);paneAt(rd.half*2,gh-rd.h-.1,px,Y+sh+rd.h+(gh-rd.h)/2,pz,ry);
    for(const s of [-1,1])S.box(steel,.16,gh,.08,px,Y+sh+gh/2,pz+s*(rd.half+.04));S.box(steel,.16,.1,rd.half*2+.16,px,Y+sh+rd.h+.05,pz);S.box(pink,.03,.03,rd.half*2,px-.1,Y+sh+rd.h-.03,pz);
   }else paneAt(side-.08,gh-.1,px,Y+sh+gh/2,pz,ry);
   for(const y of (k===0?[Y+sh+gh-.04]:[Y+sh+.04,Y+sh+gh-.04])){const e=S.box(pink,side-.1,.035,.035,px+Math.cos(f)*(t/2+.02),y,pz+Math.sin(f)*(t/2+.02),ry);}
   const v=f+P/8,vx=sx+Math.cos(v)*R,vz=sz+Math.sin(v)*R;S.box(steel,.14,gh+.1,.14,vx,Y+sh+gh/2,vz);for(const y of [.4,1.4,2.4,3.3])S.cyl(chrome,.035,.05,vx+Math.cos(v)*.08,Y+sh+y,vz+Math.sin(v)*.08,8,P/2,0);}
  oct(glassM,R,.08,Y+sh+gh+.04);oct(steel,R+.12,.12,Y+sh+gh+.12).scaling.set(1,1,1);
  for(const dz of [-1.3,1.3]){S.cyl(black,.16,.22,sx-.6,Y+sh+gh-.12,sz+dz,12);S.cyl(vio,.1,.02,sx-.6,Y+sh+gh-.24,sz+dz,12);}
  const poolTex=glowTex('pole-glow',128,128,(g,w,h)=>{const gr=g.createRadialGradient(64,64,4,64,64,64);gr.addColorStop(0,'rgba(255,60,170,.85)');gr.addColorStop(.5,'rgba(255,45,150,.35)');gr.addColorStop(1,'rgba(255,45,150,0)');g.fillStyle=gr;g.fillRect(0,0,w,h);});
  poolTex.alphaMode=B.Engine.ALPHA_ADD;poolTex.disableDepthWrite=true;flat(poolTex,3.4,3.4,sx,Y+sh+.03,sz,0,P/2);
  // quilted panels on the back wall behind the stage, lit pink from below
  const quilt=mat('acoustic','#f3edef',{spec:.13,pow:27});
  quilt.diffuseTexture=T('quilt',512,512,(g,w,h)=>{
   g.fillStyle=tinted?'#363942':'#57374a';g.fillRect(0,0,w,h);
   const nx=tinted?8:6,dy=h/nx;
   for(let row=-1;row<=nx;row++)for(let col=-1;col<=nx;col++){
    const x=col*dy,y=row*dy;
    g.save();g.translate(x,y);
    if(!tinted)g.rotate(Math.PI/4);
    const grd=g.createLinearGradient(0,-dy*.49,0,dy*.49);
    grd.addColorStop(0,tinted?'#818790':'#966779');
    grd.addColorStop(.46,tinted?'#494f55':'#76445b');grd.addColorStop(1,'#1a151e');
    g.fillStyle=grd;
    const e=dy*(tinted?.47:.34);
    g.fillRect(-e,-e,e*2,e*2);
    g.fillStyle='#261d26';
    if(tinted)for(let j=-2;j<=2;j++)g.fillRect(-e*.68,j*e*.3,1.36*e,3);
    else{g.beginPath();g.arc(0,0,3,0,P*2);g.fill();}
    g.restore();
   }
  });
  quilt.diffuseTexture.wrapU=quilt.diffuseTexture.wrapV=B.Texture.WRAP_ADDRESSMODE;
  quilt.diffuseTexture.uScale=1.5;quilt.diffuseTexture.vScale=1.25;
  // ---- the back wall behind the stage (quilted either side of the open back door), the side wall with the kitchen and backstage doors and the serving hatch ----
  const bd=BACK.door,E=x1-WALL,N=z1-WALL,bxw=BACK.x+BACK.t/2,lw=bd.z-bd.half-BACK.z0,rw=BACK.z1-bd.z-bd.half,mid=(a,b)=>(a+b)/2;
  S.box(plaster,BACK.t,H,lw,bxw,Y+H/2,BACK.z0+lw/2);S.box(plaster,BACK.t,H,rw,bxw,Y+H/2,BACK.z1-rw/2);S.box(plaster,BACK.t,H-bd.h,bd.half*2,bxw,Y+bd.h+(H-bd.h)/2,bd.z);
  flat(quilt,lw-.2,4.2,BACK.x-.01,Y+2.25,BACK.z0+lw/2,P/2);flat(quilt,rw-.2,4.2,BACK.x-.01,Y+2.25,BACK.z1-rw/2,P/2);   // facing the stage (-x)
  for(const s of [-1,1])S.box(chrome,BACK.t+.04,bd.h,.06,bxw,Y+bd.h/2,bd.z+s*(bd.half+.03));S.box(chrome,BACK.t+.04,.06,bd.half*2+.12,bxw,Y+bd.h+.03,bd.z);S.box(pink,.03,.03,bd.half*2,BACK.x-.02,Y+bd.h+.08,bd.z);
  if(localStaff)S.box(black,.05,bd.h-.04,bd.half*2-.04,BACK.x+BACK.t+.45,Y+bd.h/2,bd.z+bd.half+.1,-1.25);else S.box(black,.05,bd.h-.04,bd.half*2-.04,BACK.x+BACK.t+.04,Y+bd.h/2,bd.z+bd.half*2);   // the back door, open flat against the corridor wall (no bar across the doorway: the dancers' way off the stage)
  const sz0=SIDE.z,szc=SIDE.z+SIDE.t/2,dh=SIDE.doorH,[kd0,kd1]=SIDE.kitchenDoor,[bd0,bd1]=SIDE.backDoor,[h0,h1,hy0,hy1]=SIDE.hatch;
  const sideSeg=(a,b)=>S.box(plaster,b-a,H,SIDE.t,mid(a,b),Y+H/2,szc);sideSeg(SIDE.x0,kd0);sideSeg(kd1,h0);sideSeg(h1,bd0);sideSeg(bd1,BACK.x);
  for(const [a,b] of [[kd0,kd1],[bd0,bd1]]){S.box(plaster,b-a,H-dh,SIDE.t,mid(a,b),Y+dh+(H-dh)/2,szc);for(const x of [a-.03,b+.03])S.box(chrome,.06,dh,SIDE.t+.06,x,Y+dh/2,szc);S.box(pink,b-a,.03,.03,mid(a,b),Y+dh+.06,sz0-.02);}
  S.box(plaster,h1-h0,hy0,SIDE.t,mid(h0,h1),Y+hy0/2,szc);S.box(plaster,h1-h0,H-hy1,SIDE.t,mid(h0,h1),Y+hy1+(H-hy1)/2,szc);S.box(chrome,h1-h0+.2,.05,SIDE.t+.5,mid(h0,h1),Y+hy0,szc);S.box(amb,h1-h0,.02,.02,mid(h0,h1),Y+hy1-.03,sz0-.02);
  // a swinging service door to the kitchen, standing half open; the backstage doorway open
  S.box(mat('club-steel-door','#4a4650',{spec:.8,pow:90}),kd1-kd0-.06,dh-.05,.05,kd0+.35*Math.cos(-.9)+.02,Y+dh/2,sz0+SIDE.t+.35,0-.9);
  // ---- the backstage: corridor behind the stage and the dressing / storage room, dark walls, coloured bulbs and a violet lamp ----
  const back=mat('club-backstage','#16101a',{spec:.08}),cz2=mid(BACK.z0,BACK.z1),bx2=mid(BACK.x+BACK.t,E),rm=BACK.room;
  S.box(back,.04,H,N-BACK.z0,E-.02,Y+H/2,mid(BACK.z0,N));S.box(mat('club-back-floor','#141016',{spec:.3}),E-BACK.x-BACK.t,.03,N-BACK.z0,bx2,Y+.035,mid(BACK.z0,N));S.box(mat('club-back-floor','#141016',{}),BACK.x+BACK.t-rm.x0,.03,N-SIDE.z-SIDE.t,mid(rm.x0,BACK.x+BACK.t),Y+.035,mid(SIDE.z+SIDE.t,N));
  S.box(black,E-BACK.split,.1,N-BACK.z0,mid(BACK.split,E),Y+3.2,mid(BACK.z0,N));S.box(plaster,BACK.split-BACK.split+.3,H,N-SIDE.z-SIDE.t,BACK.split+.15,Y+H/2,mid(SIDE.z+SIDE.t,N));
  const BP=BACK_PROPS;
  {const [a0,a1,b0,b1]=BP.mirror;S.box(mat('club-dresser','#2a1a22',{spec:.3}),a1-a0,.78,b1-b0,mid(a0,a1),Y+.39,mid(b0,b1));S.box(mat('club-mirror','#1a1826',{spec:1,pow:200,em:'#0c0a14'}),.03,1.1,b1-b0-.4,E-.04,Y+1.5,mid(b0,b1));
   const bulb=glow('club-bulb','#ffb070',1.3),bulb2=glow('club-bulb2','#ff5fb0',1.3);for(let k=0;k<7;k++){const zz=b0+.25+k*(b1-b0-.5)/6;S.cyl(k%2?bulb2:bulb,.04,.06,E-.07,Y+2.1,zz,8,0,P/2);}for(let k=0;k<4;k++){const yy=1.05+k*.32;for(const zz of [b0+.22,b1-.22])S.cyl(k%2?bulb:bulb2,.04,.06,E-.07,Y+yy,zz,8,0,P/2);}}
  {const [a0,a1,b0,b1]=BP.chair;S.box(velvet,a1-a0,.06,b1-b0,mid(a0,a1),Y+.46,mid(b0,b1));S.box(velvet,.06,.5,b1-b0,a0+.03,Y+.74,mid(b0,b1));for(const dx of [.04,a1-a0-.04])for(const dz of [.04,b1-b0-.04])S.box(steel,.03,.46,.03,a0+dx,Y+.23,b0+dz);}
  {const [a0,a1,b0,b1]=BP.rail;for(const z of [b0+.05,b1-.05])S.box(chrome,.04,1.7,.04,mid(a0,a1),Y+.85,z);S.box(chrome,.04,.04,b1-b0,mid(a0,a1),Y+1.68,mid(b0,b1));
   const cloth=[mat('club-cloth-a','#5a1040',{spec:.3}),mat('club-cloth-b','#2a1a4a',{spec:.5,pow:60}),mat('club-cloth-c','#7a2a5a',{spec:.2}),mat('club-cloth-d','#111018',{spec:.6,pow:80})];
   for(let k=0;k<9;k++){const z=b0+.25+k*(b1-b0-.5)/8,hh=.75+(k%3)*.12;S.box(cloth[k%4],.42,hh,.06,mid(a0,a1),Y+1.62-hh/2,z);}}
  {const [a0,a1,b0,b1]=BP.lockers,lk=mat('club-locker','#2c2a36',{spec:.5,pow:60});for(let k=0;k<4;k++){const w=(b1-b0)/4,z=b0+w*(k+.5);S.box(lk,a1-a0,2,w-.03,mid(a0,a1),Y+1,z);S.box(steel,.02,.12,.03,a0-.01,Y+1.1,z+w*.3);S.box(black,.02,.05,w-.15,a0-.01,Y+1.8,z);}}
  {const [a0,a1,b0,b1]=BP.crates,cr=mat('club-crate','#3a2c22',{spec:.1});S.box(cr,a1-a0,.6,b1-b0,mid(a0,a1),Y+.3,mid(b0,b1));S.box(cr,.6,.5,.6,a0+.35,Y+.85,b0+.4);S.box(mat('club-case','#18141e',{spec:.6,pow:80}),.5,.35,.7,a1-.3,Y+.78,b1-.5);}
  {const [a0,a1,b0,b1]=BP.trunk;S.box(mat('club-trunk','#3a1a2a',{spec:.4}),a1-a0,.62,b1-b0,mid(a0,a1),Y+.31,mid(b0,b1));S.box(chrome,a1-a0+.02,.04,b1-b0+.02,mid(a0,a1),Y+.5,mid(b0,b1));}
  S.box(vio,.12,.12,.3,E-.08,Y+2.7,BACK.z1-1.4);S.box(mag,.1,.1,.3,bx2,Y+3.12,BACK.z0+1.2);S.box(vio,.3,.1,.1,mid(rm.x0,E),Y+3.1,N-.1);
  flat(wVio,3,3,E-.05,Y+1.9,BACK.z1-1.6,P/2);flat(wVio,2.6,4,bx2,Y+.05,BACK.z1-2.4,0,P/2);flat(wAmb,2.6,3,bx2,Y+.05,mid(BP.mirror[2],BP.mirror[3]),0,P/2);flat(wMag,2.4,2.4,bx2,Y+.05,BACK.z0+1.4,0,P/2);flat(wVio,3.6,3.6,mid(rm.x0,E),Y+.05,mid(SIDE.z,N),0,P/2);
  // ---- the kitchen: stainless counters and shelves, a range with a hood and glowing burners, the prep island, fridges, a sink; amber and red light ----
  const KC=KITCHEN,ss=mat('club-stainless','#8a8890',{spec:1,pow:140}),ssD=mat('club-stainless-dark','#4a4a52',{spec:.9,pow:120}),tileK=c.mat('galley-tile','#d3d5d5',{spec:.17,pow:47});
  if(!tileK.diffuseTexture){
   const t=c.tex('galley-tile',512,512,(g,w,h)=>{
    g.fillStyle='#232221';g.fillRect(0,0,w,h);
    for(let row=0;row<12;row++)for(let col=-1;col<6;col++){
     const x=(col+.5*(row%2))*w/6,y=row*h/12;
     g.fillStyle=['#555957','#676765','#585954','#605f5b'][(row*row+col*17+73)%4];
     g.fillRect(x,y,83,40);g.fillStyle='#868783';g.fillRect(x,y,83,1);
     for(let i=0;i<54;i++){
      g.fillStyle=i%2?'#11171832':'#bab5a91e';
      g.fillRect(x+(i*463+row*79)%82,y+(i*i*61+row*29)%39,1+i%3,1);
     }
    }
   });
   t.wrapU=t.wrapV=B.Texture.WRAP_ADDRESSMODE;t.uScale=3;t.vScale=2.75;
   tileK.diffuseTexture=t;
  }
  S.box(tileK,.034,2.49,KC.range[3]-KC.range[2]+.2,KC.x1-.018,Y+1.76,mid(KC.range[2],KC.range[3]));
  S.box(duct,KC.x1-KC.x0-.37,.08,.27,mid(KC.x0,KC.x1),Y+3.491,mid(KC.z0,N));
  S.box(tileK,.04,H,KC.z1-KC.z0,KC.x0+.02,Y+H/2,mid(KC.z0,N));S.box(tileK,KC.x1-KC.x0,H,.04,mid(KC.x0,KC.x1),Y+H/2,N-.02);S.box(mat('club-kitchen-floor','#1a1414',{spec:.5,pow:80}),KC.x1-KC.x0,.03,N-KC.z0,mid(KC.x0,KC.x1),Y+.035,mid(KC.z0,N));
  S.box(black,KC.x1-KC.x0,.1,N-KC.z0,mid(KC.x0,KC.x1),Y+3.6,mid(KC.z0,N));
  // Retain usable solid counters if the galley is offline. The work
  // lights, robot arms, upper rails and shelves are shared by both fits.
  const fallback=K();
  const ctr=([a0,a1,b0,b1],h=.9)=>{fallback.box(ssD,a1-a0,h-.04,b1-b0,mid(a0,a1),Y+(h-.04)/2,mid(b0,b1));fallback.box(ss,a1-a0+.02,.04,b1-b0+.02,mid(a0,a1),Y+h-.02,mid(b0,b1));};
  ctr(KC.counter);ctr(KC.island);ctr(KC.pass);
  {const [a0,a1,b0,b1]=KC.counter;fallback.box(black,.5,.04,.4,34.4,Y+.905,mid(b0,b1));fallback.cyl(chrome,.02,.35,34.4,Y+1.08,b1-.08,8);   // the sink
   for(const y of [1.7,2.2,2.7]){S.box(ss,a1-a0-.4,.03,.32,mid(a0,a1),Y+y,b1-.16);}for(let k=0;k<9;k++){const x=a0+.5+k*.55;S.cyl(k%3?ssD:ss,.12+(k%2)*.04,.16+(k%3)*.05,x,Y+1.79+(k%3)*.02,b1-.17,12);S.cyl(ss,.09,.12,x+.2,Y+2.3,b1-.16,10);}}
  {const [a0,a1,b0,b1]=KC.range;fallback.box(black,a1-a0,.88,b1-b0,mid(a0,a1),Y+.44,mid(b0,b1));fallback.box(ssD,a1-a0+.02,.04,b1-b0+.02,mid(a0,a1),Y+.9,mid(b0,b1));
   const burner=glow('club-burner','#ff3a10',1.2);for(const z of [b0+.6,b0+1.3,b0+2]){S.cyl(burner,.13,.015,mid(a0,a1),Y+.925,z,16);fallback.cyl(ss,.16,.12,mid(a0,a1)-.02,Y+.99,z,14);}
   fallback.box(ss,a1-a0+.3,.5,b1-b0+.2,mid(a0,a1)-.1,Y+2.45,mid(b0,b1));S.box(amb,.03,.02,b1-b0,a0-.24,Y+2.2,mid(b0,b1));fallback.box(ssD,.4,1.2,.4,mid(a0,a1),Y+3.05,mid(b0,b1));flat(wAmb,1.6,3,mid(a0,a1)-.3,Y+.95,mid(b0,b1),0,P/2);}
  {const [a0,a1,b0,b1]=KC.fridge;for(const z of [mid(b0,b1)-.62,mid(b0,b1)+.62]){fallback.box(ss,a1-a0,2.05,1.2,mid(a0,a1),Y+1.025,z);fallback.box(chrome,.03,.6,.04,a1+.02,Y+1.2,z+.4);S.box(glow('club-fridge-led','#ff5a2a',1),.02,.04,.2,a1+.036,Y+1.85,z-.3);}}
  const basicKitchen=fallback.done('club-static-galley');
  for(const m of basicKitchen)m.isVisible=true;
  flat(wAmb,3,3,mid(KC.x0,KC.x1),Y+.05,mid(KC.z0,N),0,P/2);flat(washOf('wash-red','255,60,30',.4),3,3,KC.x1-.6,Y+.05,mid(KC.range[2],KC.range[3]),0,P/2);
  S.box(c.glow('galley-work-lamp','#ffe8c4',1),KC.x1-KC.x0-.46,.025,.166,mid(KC.x0,KC.x1),Y+3.442,mid(KC.z0,N));
  // ---- the robot arms (Blender pieces, low-quay/robot-*.glb, stacked on joint nodes; code turns the joints) and the gantry over the back counter ----
  const robots=[],piece=(id,par)=>{try{return root.VoidAssets?.instance?.('lowquay:robot-'+id,par)||null;}catch{return null;}};
  const node=(name,par,x=0,y=0,z=0)=>{const n=new B.TransformNode('lq-robot-'+name,scene);n.parent=par;n.position.set(x,y,z);return n;};
  function arm(par,tool){const turn=node('turn',par),shoulder=node('shoulder',turn,0,.52,0),elbow=node('elbow',shoulder,0,.62,0),wrist=node('wrist',elbow,0,.52,0);
   const parts=[piece('base',turn),piece('upper',shoulder),piece('fore',elbow),piece(tool,wrist)];return {turn,shoulder,elbow,wrist,ok:parts.every(Boolean)};}
  for(const A of ARMS){const at=node('arm-'+A.id,parent,A.x,Y+A.y,A.z);at.rotation.y=A.yaw;const a=arm(at,A.id);if(a.ok)robots.push({...A,...a});else at.dispose();}
  let gantry=null;{const g=node('gantry',parent,0,Y+GANTRY.y,GANTRY.z);for(let x=GANTRY.x0+.5;x<GANTRY.x1;x+=1){const r=piece('rail',g);if(r)r.position.x=x;}S.box(steel,.06,Y+H-Y-GANTRY.y-.24,.06,GANTRY.x0+.2,Y+GANTRY.y+.9,GANTRY.z);S.box(steel,.06,H-GANTRY.y-.24,.06,GANTRY.x1-.2,Y+GANTRY.y+.9,GANTRY.z);
   const cart=node('cart',g,mid(GANTRY.x0,GANTRY.x1),0,0),car=piece('carriage',cart),hang=node('hang',cart,0,-.32,0);hang.rotation.x=P;const a=arm(hang,'gripper');if(car&&a.ok)gantry={g,cart,...a};}
  const pose=(r,t,ph,kind)=>{const u=t+ph;
   if(kind==='spatula'){r.turn.rotation.y=.25*Math.sin(u*.7);r.shoulder.rotation.x=.55+.12*Math.sin(u*1.3);r.elbow.rotation.x=1.05+.18*Math.sin(u*1.3+.6);const flip=(u%3.2)<.5?Math.sin((u%3.2)/.5*P)*1.2:0;r.wrist.rotation.x=.4+flip;}
   else if(kind==='ladle'){r.turn.rotation.y=.18*Math.sin(u*1.6);r.shoulder.rotation.x=.7+.06*Math.cos(u*1.6);r.elbow.rotation.x=1.1+.1*Math.sin(u*1.6);r.wrist.rotation.x=.5;r.wrist.rotation.y=u*2.2;}
   else{const c=(u%6)/6,lift=Math.sin(c*P*2);r.turn.rotation.y=c<.5?-.9+c*3.6:.9-(c-.5)*3.6;r.shoulder.rotation.x=.45+.25*lift;r.elbow.rotation.x=1.2-.3*lift;r.wrist.rotation.x=.6;}};
  const robotTick=time=>{
    const t=time||0;for(const r of robots)pose(r,t,r.phase,r.id);
    if(gantry){const u=t*.35+GANTRY.phase,s=(Math.sin(u)+1)/2;gantry.cart.position.x=GANTRY.x0+.4+s*(GANTRY.x1-GANTRY.x0-.8);pose(gantry,t,GANTRY.phase,'gripper');gantry.turn.rotation.y*=.5;}};
  // ---- the owner's wall sign on the back wall left of the stage: PLUG & PLAY in chrome with a pink neon outline, a plug and socket, the reclining neon figure above ----
  if(V.brand){const sign=glowTex('wall-sign',1024,680,(g,w,h)=>{g.clearRect(0,0,w,h);g.lineJoin='round';g.lineCap='round';
   // the reclining figure: one continuous neon line, lying along the top of the lettering, head to the left, a knee raised
   g.save();g.translate(150,40);g.strokeStyle='#ff4fb8';g.shadowColor='#ff2d96';g.shadowBlur=22;g.lineWidth=7;g.beginPath();
   g.moveTo(60,150);g.bezierCurveTo(40,120,44,70,78,52);g.bezierCurveTo(108,36,140,54,138,86);g.bezierCurveTo(136,108,124,118,112,124);   // head and hair
   g.bezierCurveTo(140,124,170,140,190,150);g.bezierCurveTo(240,168,300,160,350,150);g.bezierCurveTo(400,140,440,120,470,90);g.bezierCurveTo(490,70,510,64,520,88);   // shoulder, back, hip, raised knee
   g.bezierCurveTo(530,112,560,140,620,150);g.lineTo(700,152);g.stroke();
   g.beginPath();g.moveTo(112,124);g.bezierCurveTo(100,150,96,170,120,178);g.bezierCurveTo(180,186,260,186,330,182);g.bezierCurveTo(420,178,520,176,620,170);g.lineTo(700,166);g.stroke();g.restore();
   // the lettering: chrome with a pink outline
   root.VoidAdScreens.clubSign(g,false,12,294,1000,234);
   g.fillStyle='#acf8ff';g.font='bold 38px monospace';g.fillText('LOW QUAY    /    EAST',249,615);
  });
  flat(sign,3.6,2.4,mid(SIDE.hatch[1],SIDE.backDoor[0])-.05,Y+3.35,SIDE.z-.03,0);   // on the side wall, between the hatch and the backstage door, facing the floor
  }else{
   const stamp=glowTex('hardwired-panel',1024,480,(g,w,h)=>{
    g.translate(w,0);g.scale(-1,1);
    g.fillStyle='#101218';g.fillRect(0,0,w,h);g.strokeStyle='#ff7529';g.lineWidth=8;g.strokeRect(12,12,w-24,h-24);
    root.VoidAdScreens.clubSign(g,true,16,72,992,220);g.textAlign='center';g.fillStyle='#ffd2b5';
    g.font='bold 40px monospace';g.fillText('LOW QUAY   /   WEST',512,372);
    for(let i=0;i<13;i++){g.fillStyle=i===6?'#ffe1c4':'#e43586';g.fillRect(145+57*i,65,35,39);}
   });
   flat(stamp,3.14,1.47,mid(SIDE.hatch[1],SIDE.backDoor[0])-.05,Y+3.34,SIDE.z-.03,0);
  }
  // ---- booths: a curved plum banquette round a black table with a glowing candle ----
  const bk=K(),[a0,a1]=BOOTH_ARC,NB=8,step=(a1-a0)/NB;
  for(let i=0;i<NB;i++){const d=(a0+step*(i+.5))*P/180,ry=P/2-d,w=2*1.0*Math.sin(step*P/360)+.06;bk.box(velvet,w,.42,.6,Math.cos(d)*1.0,.21,Math.sin(d)*1.0,ry);const wb=2*1.33*Math.sin(step*P/360)+.06;bk.box(velvet,wb,.62,.22,Math.cos(d)*1.33,.72,Math.sin(d)*1.33,ry);bk.box(pink,wb,.02,.02,Math.cos(d)*1.46,.06,Math.sin(d)*1.46,ry);}
  bk.cyl(black,.48,.04,0,.72,0,24);bk.cyl(chrome,.49,.012,0,.705,0,24);bk.cyl(chrome,.05,.7,0,.35,0,8);bk.cyl(black,.28,.03,0,.015,0,16);
  bk.cyl(mat('club-candle-glass','#5a3a2a',{spec:.9,pow:120}),.07,.11,.12,.8,.05,12);bk.cyl(candle,.035,.05,.12,.8,.05,8);bk.cyl(mat('club-drink','#3a1a2a',{spec:.9,pow:120}),.035,.1,-.18,.79,-.12,8);
  const booth=bk.done('club-booth');BOOTHS.forEach(([x,z])=>place(booth,x,Y,z));
  if(!low)BOOTHS.forEach(([x,z])=>flat(wAmb,2.2,2.2,x,Y+.025,z,0,P/2));
  // ---- palms in chrome planters, lit from below ----
  const frond=mat('frond','#d3cca9',{spec:.17});
  frond.diffuseTexture=c.tex(pre+'club-frond',128,256,(g,w,h)=>{g.clearRect(0,0,w,h);g.strokeStyle='#4a6a2a';g.lineWidth=4;g.beginPath();g.moveTo(w/2,h);g.quadraticCurveTo(w/2+8,h/2,w/2,6);g.stroke();
   for(let i=0;i<22;i++){const y=h-12-i*11,l=46*Math.sin((i+2)/24*Math.PI);g.strokeStyle=i%2?'#6a8a32':'#58782a';g.lineWidth=3;for(const s of [-1,1]){g.beginPath();g.moveTo(w/2,y);g.quadraticCurveTo(w/2+s*l*.6,y-4,w/2+s*l,y+10);g.stroke();}}},true);
  frond.transparencyMode=B.Material.MATERIAL_ALPHATEST;frond.backFaceCulling=false;
  const pk=K();pk.cyl(chrome,.3,.7,0,.35,0,20);pk.cyl(black,.27,.02,0,.7,0,16);pk.box(amb,.5,.02,.02,0,.04,-.31);for(let i=0;i<6;i++){const a=i/6*P*2;pk.plane(frond,.9,1.7,Math.sin(a)*.28,1.35,Math.cos(a)*.28,a,-.45);}
  const palm=pk.done('club-palm');PLANTERS.forEach(([x,z])=>{place(palm,x,Y,z);flat(wAmb,1.6,1.6,x,Y+.03,z,0,P/2);});
  // ---- the alcove lounge: an arched opening with pink trim, a lower violet ceiling, sofas, candle tables, a diamond-pattern lit panel, pink light bars ----
  const AL=ALCOVE,[ax0,ax1]=AL.arch,acx=(ax0+ax1)/2,ar=(ax1-ax0)/2,aspring=AL.archTop-ar,wz=AL.z1+AL.wall/2;
  S.box(plaster,ax0-AL.x0,H,AL.wall,(AL.x0+ax0)/2,Y+H/2,wz);S.box(plaster,AL.x1-ax1,H,AL.wall,(ax1+AL.x1)/2,Y+H/2,wz);S.box(plaster,ax1-ax0,H-AL.archTop,AL.wall,acx,Y+AL.archTop+(H-AL.archTop)/2,wz);
  for(let i=0;i<6;i++){const u=(i+.5)/6,dx=ar*u,hh=AL.archTop-(aspring+Math.sqrt(Math.max(0,ar*ar-dx*dx)));if(hh>.02)for(const s of [-1,1])S.box(plaster,ar/6+.01,hh,AL.wall,acx+s*dx,Y+AL.archTop-hh/2,wz);}
  for(const s of [-1,1])for(const zz of [AL.z1-.02,AL.z1+AL.wall+.02])S.box(pink,.04,aspring,.04,acx+s*ar,Y+aspring/2,zz);
  for(let i=0;i<14;i++){const t0=P*i/14,t1=P*(i+1)/14,ta=(t0+t1)/2,len=ar*(t1-t0)+.02;for(const zz of [AL.z1-.02,AL.z1+AL.wall+.02])S.box(pink,len,.04,.04,acx+Math.cos(ta)*ar,Y+aspring+Math.sin(ta)*ar,zz,0,0,ta+P/2);}
  S.box(plum,AL.x1-AL.x0,.1,AL.z1-AL.z0,(AL.x0+AL.x1)/2,Y+3.6,(AL.z0+AL.z1)/2);S.box(pink,AL.x1-AL.x0-.3,.03,.03,(AL.x0+AL.x1)/2,Y+3.5,AL.z1-.15);
  for(const s of SOFAS){const w=s.x1-s.x0,d=s.z1-s.z0,bx=(s.x0+s.x1)/2,bz=(s.z0+s.z1)/2,along=w>d;S.box(velvet,w,.44,d,bx,Y+.22,bz);
   if(along){S.box(velvet,w,.6,.24,bx,Y+.74,s.z0+.12);for(let x=s.x0+.6;x<s.x1-.3;x+=1.1)S.box(plum,.7,.4,.18,x,Y+.66,s.z0+.32,0,-.25);}else{S.box(velvet,.24,.6,d,s.x1-.12,Y+.74,bz);for(let z=s.z0+.5;z<s.z1-.3;z+=1.1)S.box(plum,.18,.4,.7,s.x1-.32,Y+.66,z,0,0,.25);}}
  const lt=K();lt.cyl(black,.4,.04,0,.6,0,20);lt.cyl(chrome,.05,.58,0,.3,0,8);lt.cyl(candle,.035,.06,0,.66,0,8);lt.cyl(mat('club-candle-glass','#5a3a2a',{}),.07,.11,0,.66,0,12);const loungeTable=lt.done('club-lounge-table');LOUNGE_TABLES.forEach(([x,z])=>place(loungeTable,x,Y,z));
  const diamond=mat('diamond','#daafb5',{spec:.21});
  diamond.diffuseTexture=T('diamond',256,256,(g,w,h)=>{g.fillStyle='#16060f';g.fillRect(0,0,w,h);for(let y=0;y<4;y++)for(let x=0;x<4;x++){const px=x*64+32,py=y*64+32,gr=g.createLinearGradient(px-32,py-32,px+32,py+32);gr.addColorStop(0,'#ff4fb0');gr.addColorStop(.5,'#5a1040');gr.addColorStop(1,'#c02a80');g.fillStyle=gr;g.beginPath();g.moveTo(px,py-29);g.lineTo(px+29,py);g.lineTo(px,py+29);g.lineTo(px-29,py);g.closePath();g.fill();}});
  diamond.diffuseTexture.wrapU=diamond.diffuseTexture.wrapV=B.Texture.WRAP_ADDRESSMODE;
  flat(diamond,3.4,2.2,x1-WALL-.02,Y+2.2,361.7,P/2);
  for(const x of [36.4,39.6])S.box(pink,.1,1.8,.04,x,Y+2.2,AL.z0+.02);for(const z of [359.9,363.4])S.box(pink,.04,1.8,.1,AL.x1-.02,Y+2.2,z);
  flat(wVio,7.6,5,(AL.x0+AL.x1)/2,Y+.03,(AL.z0+AL.z1)/2,0,P/2);flat(wMag,5,3,(AL.x0+AL.x1)/2,Y+1.8,AL.z0+.05,P);
  // Service fixtures over the seating and the dressing corridor.
  for(const z of [365.7,370.5,375.3]){
   S.box(duct,1.47,.12,.39,42.13,Y+3.11,z);
   S.box(amb,1.12,.032,.18,42.13,Y+3.04,z);
  }
  for(const [x,z] of BOOTHS){
   S.cyl(duct,.025,1.04,x,Y+3.897,z,8);
   S.cyl(black,.292,.302,x,Y+3.29,z,16,0,0,.13);
   S.cyl(amb,.254,.022,x,Y+3.13,z,16);
   S.cyl(candle,.036,.062,x+.12,Y+.899,z+.05,8);
  }
  // ---- floor washes round the stage and on the back wall; the doorway's glow on the alley ----
  flat(wMag,9,10,sx,Y+.03,sz,0,P/2);flat(wMag,6,4,BACK.x-.05,Y+.7,sz,P/2);flat(wMag,5,5,31,Y+.03,371,0,P/2);flat(wMag,4,3,x0-1.6,Y+.03,DOOR.z,0,P/2);
  const downlight=glow('entry-downlight','#fffdf7',.92);
  for(const offset of [-1.12,1.12]){
   S.cyl(duct,.105,.045,x0-1.36,Y+3.245,DOOR.z+offset,16);
   S.cyl(downlight,.079,.016,x0-1.36,Y+3.22,DOOR.z+offset,16);
  }
  const thresholdWash=washOf('threshold-white','255,252,246',.29);
  flat(thresholdWash,3.8,4.7,x0-1.1,Y+.045,DOOR.z,0,P/2);
  // ---- the venue's name sign over the door, on the alley (PLUG & PLAY; HARDWIRED on the west club) ----
  const out=glowTex('door-sign',1024,256,(g,w,h)=>{g.clearRect(0,0,w,h);
   g.save();if(V.mirror){g.translate(w,0);g.scale(-1,1);}
   root.VoidAdScreens.clubSign(g,V.mirror,0,0,w,h);
   g.restore();
  });
  flat(out,3.65,.72,x0-1.96,Y+3.69,DOOR.z,P/2);
  // ---- the diners (they arrive when their models do; seated from the first frame) ----
  const seated=[];let tries=0,chatAt=0;
  function boothChat(time,me){
   if(!me||time<chatAt||!seated[0]||!seated[1])return;
   chatAt=time+.5;
   const [x,z]=DINERS[0],r=V.CLUB;
   if(me.x<r.x0||me.x>r.x1||me.z<r.z0||me.z>r.z1||Math.hypot(x-me.x,z-me.z)>5)return;
   const pair=seated.slice(0,2).map((p,i)=>({node:p.node,ctrl:p.ctrl,name:i?'Guest':'Regular'}));
   if(root.VoidLowQuayCourt?.gossip(V.key,V.key,pair)==='finished')chatAt=time+105;
  }
  function seatAll(){if(!V.diners||!root.VoidAssets?.instance)return;DINERS.forEach(([x,z,yaw,look,clip,lift],i)=>{if(seated[i])return;let n=null;try{n=root.VoidAssets.instance('crowd:'+look,parent);}catch{n=null;}if(!n)return;
   n.position.set(x,Y+lift,z);n.rotation.y=yaw;try{root.VoidCrowd?.dress?.(n,look,'lq-club-'+i);}catch{}let ctrl=null;try{ctrl=root.VoidCrowd?.animate?.(n,look,clip);}catch{}seated[i]={node:n,ctrl};});}
  seatAll();
  S.done('club-static').forEach(m=>{m.isVisible=true;});   // the club's own static parts, merged per material and drawn (kits are hidden instancing sources)
  const st={venue:V.key,seated,robots,gantry:()=>gantry,parent,Y,service:service?.state,rehearsal:localStaff?.state};(api.states||(api.states={}))[V.key]=st;if(V.key==='east')api.state=st;   // for the browser checks (tests/*-browser, screenshots; parent and Y let a check stand a test figure on the route)
  return {tick(time,walker){fitStage(walker);tickPerformer?.(time,walker);if(seated.filter(Boolean).length<DINERS.length&&(tries++%30)===0)seatAll();boothChat(time,walker);robotTick(time);service?.tick(time,walker);}};
 };
 // Low Quay registers Nia’s interaction after the walking interaction registry is ready.
 root.VoidLowQuayClub=api;
})(globalThis);
