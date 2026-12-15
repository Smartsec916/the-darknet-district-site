/* LOW QUAY: the main walk, the side-passage windows and the food court (the owner's requests, 27-28 Nov 2026; the city redesign of 28 Nov after his concept map).
   - The MAIN WALK runs straight north from the top of the station stairs, over the footbridge, between the core blocks and into the food court (low-quay.js WALK, ROWS).
     Nothing stands on it: no windows, no stalls, no lamps.
   - The dancer WINDOWS are on the narrower SIDE PASSAGES: on each inner block's face along its passage (west of the walk on the west inner blocks, east on the east),
     a row of shallow lit booths behind tinted glass, softly lit red (BOOTH_LIGHT, owner 28 Nov 2026), curtains half drawn and a dance pole in each booth.
     Each window has a stable SLOT id (lq-window-01 ...) for casting dancers in code; slot ids are never drawn in the game (no text, no map label).
     WINDOW_ANCHORS lists, per window, where a dancer would stand and which way she faces (yaw, radians; 0 = facing +z); the default (WINDOW_YAW) faces out through the
     glass to the passage, changeable per anchor (windowAnchors).
   - The FOOD COURT, centred on the main walk at its north end: an open plaza with shared tables, hanging coloured lanterns and coloured washes; stairs on the west and east
     sides up to an elevated walkway that wraps the west, north and east sides under a canopy (steel frame, translucent panels), railings overlooking the court.
     Exactly two mirrored food stand spots (STANDS), one each side at the foot of the walkway, with independent kitchens and a shared mess kit.
   Pedestrian only; coloured light only. The layout, the walk height and the collision are plain data (Node-tested, tests/low-quay-court.test.cjs, low-quay-city.test.cjs). */
(function(root){
 'use strict';
 const node=typeof module!=='undefined'&&module.exports,LQ=node?require('./low-quay.js'):root.VoidLowQuay;   // low-quay.js loads first (its ROWS, AXIS and WALK are the city plan)
 const {AXIS,ROWS,mirrorX}=LQ,P=Math.PI;
 // Metres, Low Quay's own space, measured from the quay city's ground (CITY_Y above the tarmac).
 const PLAZA={x0:AXIS-24,x1:AXIS+24,z0:416,z1:455.5},U=4.5,BAND=4;   // the plaza, centred on the walk; the walkway is U above it, bands BAND wide on the west, north and east
 const WALK={x0:LQ.WALK.x0,x1:LQ.WALK.x1,z0:LQ.STAIRS[1],z1:PLAZA.z0};
 const ALLEY=WALK;   // the older name for the walk
 const BOOTH={depth:2.6,height:3.6,width:3,pitch:4.5};   // each window booth is set BOOTH.depth into its block's ground floor
 // The faces carrying windows: each inner block's face on its side passage. into: the direction (x) from the face into the block (the booth's depth).
 const WINDOW_FACES=[...ROWS.map(r=>({side:'west',row:r.id,x:mirrorX(WALK.x1+r.inner),into:1,z0:r.z0,z1:r.z1})),...ROWS.map(r=>({side:'east',row:r.id,x:WALK.x1+r.inner,into:-1,z0:r.z0,z1:r.z1}))];
 // The booths' light (owner, 28 Nov 2026: red, dim and sensual): one colour for the set, a default and not a rule. BOOTH_LIGHT.windows overrides it per window
 // (window index or slot id -> '#rrggbb'). It drives only the booths' own lit back wall, curtain glow, light strip and floor glow; no other Low Quay light reads it. The key colour is never white.
 // BOOTH_LIGHT.fill (owner, 28 Nov 2026: "a small amount of white light in each dancing room behind the glass"): a faint white ceiling lamp and floor pool inside
 // every booth, under the red. amount 0..1 (0 turns it off); a default, not a rule. Glow only: no real light is added.
 const BOOTH_LIGHT={color:'#8a0f2a',windows:{},fill:{color:'#ffffff',amount:.38}};
 /* WINDOWS, in slot order: the west side's faces from south to north, then the east side's from south to north; along each face from south to north.
    SLOT ids: lq-window-01 .. lq-window-26 (west 01-13: south row 01-04, middle 05-09, north 10-13; east 14-26: south 14-17, middle 18-22, north 23-26).
    They are stable: tests/low-quay-city.test.cjs pins every slot to its side, row and position, so a later layout change that would renumber them fails loudly. */
 const WINDOWS=[];WINDOW_FACES.forEach((f,fi)=>{const n=Math.floor((f.z1-f.z0-1)/BOOTH.pitch),start=f.z0+(f.z1-f.z0-n*BOOTH.pitch)/2+BOOTH.pitch/2;
  for(let i=0;i<n;i++)WINDOWS.push({slot:'lq-window-'+String(WINDOWS.length+1).padStart(2,'0'),side:f.side,row:f.row,face:fi,x:f.x,into:f.into,z:start+i*BOOTH.pitch});});
 const boothColor=i=>BOOTH_LIGHT.windows[i]||BOOTH_LIGHT.windows[WINDOWS[i]?.slot]||BOOTH_LIGHT.color;
 // The facing is a default, not a rule (owner, 27 Nov 2026): WINDOW_YAW faces out through the glass to the passage (-x on the west side, +x on the east);
 // windowAnchors(yaw) builds the same anchors with another facing: one value, {west,east}, or a function of (index, window). The tint is the booth's coloured light.
 const WINDOW_YAW={west:-P/2,east:P/2};
 const windowAnchors=(yaw=WINDOW_YAW)=>WINDOWS.map((w,i)=>{const y=typeof yaw==='function'?yaw(i,w):typeof yaw==='number'?yaw:yaw[w.side];
  return {id:w.slot,slot:w.slot,side:w.side,row:w.row,x:w.x+w.into*BOOTH.depth*.55,z:w.z,yaw:y,faces:y===WINDOW_YAW[w.side]?'out to the side passage':'custom',floor:'quay level (CITY_Y)',tint:boothColor(i)};});
 const WINDOW_ANCHORS=windowAnchors();
 const WINDOW_DANCERS=[
  {slot:'lq-window-01',id:'shine',name:'Shine',phase:0},
  {slot:'lq-window-02',id:'cobalt',name:'Cobalt',phase:.17},
  {slot:'lq-window-03',id:'six',name:'Six',phase:.24},
  {slot:'lq-window-04',id:'copper',name:'Copper',phase:.58},
  {slot:'lq-window-05',id:'slate',name:'Slate',phase:.42},
  {slot:'lq-window-14',id:'mia',name:'Mia',phase:.47},
  {slot:'lq-window-16',id:'fuchsia',name:'Fuchsia',phase:.65},
  {slot:'lq-window-18',id:'velvet',name:'Velvet',phase:.83},
  {slot:'lq-window-20',id:'east-glow',name:'Glow',phase:.10},
  {slot:'lq-window-06',id:'drift',name:'Drift',phase:0.708},
  {slot:'lq-window-07',id:'rivet',name:'Rivet',phase:0.326},
  {slot:'lq-window-08',id:'jet',name:'Jet',phase:0.944},
  {slot:'lq-window-09',id:'alloy',name:'Alloy',phase:0.562},
  {slot:'lq-window-10',id:'flint',name:'Flint',phase:0.180},
  {slot:'lq-window-11',id:'voltage',name:'Voltage',phase:0.798},
  {slot:'lq-window-12',id:'indigo',name:'Indigo',phase:0.416},
  {slot:'lq-window-13',id:'onyx',name:'Onyx',phase:0.034},
  {slot:'lq-window-15',id:'dahlia',name:'Dahlia',phase:0.271},
  {slot:'lq-window-17',id:'lumen',name:'Lumen',phase:0.507},
  {slot:'lq-window-19',id:'cherry',name:'Cherry',phase:0.743},
  {slot:'lq-window-21',id:'zinnia',name:'Zinnia',phase:0.979},
  {slot:'lq-window-23',id:'prism',name:'Prism',phase:0.215},
  {slot:'lq-window-24',id:'orchid',name:'Orchid',phase:0.833},
  {slot:'lq-window-25',id:'rouge',name:'Rouge',phase:0.451},
  {slot:'lq-window-26',id:'satin',name:'Satin',phase:0.069},
  {slot:'lq-window-22',id:'east-chrome',name:'Chrome',phase:.36}
 ];
 const POLE_ROUTINE='low-quay-pole-routine';
 const STAIR={z0:417,z1:429};                                 // the two flights (west and east bands) rise from z0 to z1
 const W_BAND=[PLAZA.x0-BAND,PLAZA.x0],E_BAND=[PLAZA.x1,PLAZA.x1+BAND],N_BAND=[PLAZA.z1,PLAZA.z1+BAND+1];   // the north band ends at the canal path
 // Exactly two food stand spots, mirrored across the walk, one each side at the foot of the walkway, facing into the court (the owner decides what goes there).
 // The named counters retain the original placeholder bays and collision footprints.
 const BAR={x:AXIS,z:N_BAND[1]-1.45,width:5.4,depth:.84};
 const barInteraction=()=>({id:'lq-upper-bar',action:'lq-bar-pour',label:'POUR A DRINK',position:[BAR.x,U+1.7,BAR.z-1.05],range:1.45});
 const STANDS=[
  {id:'lq-food-stand-west',side:'west',x:PLAZA.x0+1.1,z:440,yaw:P/2,name:'Between the Buns',
   cook:'npc-cook-old',prepX:-.68,item:'low-quay-footlong',dish:'Grilled Footlong',price:12,color:'#45a9ff',
   slogans:['Size Matters.','More Meat Between Your Buns.','Footlong Satisfaction.','Grab It With Both Hands.']},
  {id:'lq-food-stand-east',side:'east',x:mirrorX(PLAZA.x0+1.1),z:440,yaw:-P/2,name:'Taco Socket',
   cook:'npc-cook-f',prepX:.57,item:'low-quay-loaded-taco',dish:'Fully Loaded Taco',price:12,color:'#ff4cae',
   slogans:['Get Stuffed.','Hot, Juicy & Fully Loaded.','Eat Outside the Box.']}
 ];
 // Printed previews stay separate from the order terminal and its catalog.
 // Each date has a matching dish and line of copy on opposite sides of the stall.
 const previews={
  west:[
   ['Deep Freight','Triple beef, hot slaw, smoked salt',21,'More meat. Less talk.'],
   ['The Big Stack','Onion smash patties, pickle coins, gravy',18,'Two buns. Endless possibilities.'],
   ['Double Trouble','Two smoked links, cider onions, mustard',19,'Go ahead. Make it a double.'],
   ['Extra Meat','Black pepper brisket, beef jus, chives',16,'Nobody leaves hungry.'],
   ['The Heavyweight','Pepper steak, fried egg, bourbon butter',20,'Get a grip. Both hands.'],
   ['The Thick Cut','Carved pork belly, pickled plum, sesame',15,'Size matters when you’re hungry.'],
   ['The Big Bite','Garlic chicken, hot honey, pepper slaw',13,'Hot, heavy and made to order.'],
   ['The Dirty Double','Two short ribs, stout gravy, sour onions',20,'Save a clean shirt for the train.'],
   ['Hot Between the Buns','Griddled cheese, smoked peppers, chilli',12,'Grill marks in all the right places.']
  ],
  east:[
   ['Shore Leave','Crisp fish, pink slaw, tamarind',13,'Good things come wrapped.'],
   ['The Hot & Ready','Chilli chicken, lime cream, fresh mint',12,'Always hot. Never boring.'],
   ['Extra Juicy','Braised pork, pineapple, red onion',14,'Things get messy after midnight.'],
   ['Three’s a Feast','Three soft tacos, each with a new salsa',19,'Sugar or Spice? Why choose?'],
   ['After Dark Nachos','Black beans, white queso, smoked corn',11,'One bite and you’re coming back.'],
   ['Extra Sauce','Seared mushrooms, double mole, pepitas',12,'Ask for the good napkins.'],
   ['Last Ferry','Grilled shrimp, mango, pickled chilli',15,'Catch the next one.'],
   ['Night Swim','Corn tortilla, river fish, blue lime salt',13,'Go on. Get your fingers wet.'],
   ['Off the Clock','Slow beef, burnt sugar, pepper jam',14,'Stay for the second shift.']
  ]
 };
 function printedSpecial(side,day){
  const list=previews[side];
  return list[(Number.isSafeInteger(day)&&day>0?day-1:0)%list.length];
 }
 const approach=s=>[s.x+Math.sin(s.yaw)*1.6,1.7,s.z];
 const interactions=()=>STANDS.map(s=>({id:s.id,vendor:s.id,action:'catalog-vendor',label:'ORDER • '+s.name.toUpperCase(),position:approach(s),range:1.4}));
 const models=()=>({});
 const STALLS=STANDS;
 // Shared tables in two mirrored pairs of columns, leaving the walk's own width clear down the middle of the court.
 const TABLES=[];for(const z of [426,434,442])for(const d of [8,14])TABLES.push({x:AXIS-d,z},{x:AXIS+d,z});
 const inBand=(x,z)=>(x>=W_BAND[0]&&x<W_BAND[1]&&z>=PLAZA.z0&&z<N_BAND[1])||(x>=E_BAND[0]&&x<E_BAND[1]&&z>=PLAZA.z0&&z<N_BAND[1])||(z>=N_BAND[0]&&z<N_BAND[1]&&x>=W_BAND[0]&&x<E_BAND[1]);
 // Walk height above the quay ground: 0 in the court and the alleys, U on the walkway, a straight ramp on the two flights.
 function heightAt(x,z){if(!inBand(x,z))return 0;if(z>=N_BAND[0])return U;return z<=STAIR.z0?0:z>=STAIR.z1?U:U*(z-STAIR.z0)/(STAIR.z1-STAIR.z0);}
 const inCourt=(x,z)=>x>=W_BAND[0]&&x<E_BAND[1]&&z>=PLAZA.z0-2&&z<N_BAND[1];
 // A positive opening faces east. Inner booths open onto the main walk, outer booths onto their vendor aisle.
 function boothOpening(t){return Math.sign(t.x-AXIS)*(Math.abs(t.x-AXIS)>10?1:-1);}
 const boothArc=Array.from({length:25},(_,i)=>{
  const a=(70+220*i/24)*P/180;
  return {x:2.35*Math.cos(a),z:3.1*Math.sin(a)};
 });
 function solids(){const S=[],W=(id,x0,x1,z0,z1,h=1.1)=>S.push({id:'court-'+id,position:[(x0+x1)/2,h/2,(z0+z1)/2],size:[x1-x0,h,z1-z0]});
  // railings on the walkway's inner edge (open at the foot of each flight), and on the north band's outer edge over the canal path (the bands' west and east outer
  // sides are the blocks beside the court)
  W('rail-w',PLAZA.x0-.3,PLAZA.x0,STAIR.z0+.6,PLAZA.z1);W('rail-e',PLAZA.x1,PLAZA.x1+.3,STAIR.z0+.6,PLAZA.z1);W('rail-n',PLAZA.x0-.3,PLAZA.x1+.3,PLAZA.z1,PLAZA.z1+.3);
  W('out-n',W_BAND[0],E_BAND[1],N_BAND[1],N_BAND[1]+.3);
  S.push({id:'court-upper-bar',position:[BAR.x,U+.55,BAR.z],size:[BAR.width,1.1,BAR.depth]});
  STANDS.forEach((s,i)=>{const along=Math.abs(Math.sin(s.yaw))>.5;W('stall-'+i,s.x-(along?.8:4.8),s.x+(along?.8:4.8),s.z-(along?4.8:.8),s.z+(along?4.8:.8),1.2);});
  TABLES.forEach((t,i)=>W('table-'+i,t.x-.5,t.x+.5,t.z-1.6,t.z+1.6,.8));
  TABLES.forEach((t,i)=>{
   const sign=boothOpening(t);
   for(let j=1;j<boothArc.length;j++){
    const a=boothArc[j-1],b=boothArc[j],x=t.x+sign*a.x,end=t.x+sign*b.x;
    W('divider-'+i+'-'+j,Math.min(x,end)-.065,Math.max(x,end)+.065,t.z+Math.min(a.z,b.z)-.065,t.z+Math.max(a.z,b.z)+.065,1.36);
   }
  });
  return S;}

 /* ---- EATING IN, SHARING A TABLE, STANDING ABOUT (the owner, 3 Dec 2026: "many NPCs in Low Quay simply walk to assigned locations, briefly perform an activity, and
    immediately leave. Make Low Quay feel more populated, social, and lived-in"). The rules here are pure (tests/low-quay-social.test.cjs); stagePatrons below moves people.
    - SEATS: every stool of the twelve shared tables (the table kit: three a side, 0.85 m either side of the middle, at -1.1 / 0 / 1.1 along it). One person a stool:
      Seating hands a stool to one owner and to nobody else until it is given back. The six diners who are always there hold theirs.
    - seatPath: the way from a booth's open side to a stool. A stool on the open side is straight in; one on the far side is reached round the end of the table,
      between it and the booth's curved wall (the gap is checked against the court's collision boxes in the test). Corners are rounded by npc-corner.js.
    - HANGOUTS: four places off the walk's middle and clear of the tables and stands where up to three people stand facing each other.
    - GATES: where a patron comes into the court and leaves it (on the walk, a few metres south of the plaza).
    - patronChoice: what a patron does on arriving: eat in, take away, or just stand about with whoever is there (no purchase needed). */
 const SEATS=[];TABLES.forEach((t,ti)=>{for(const side of [-1,1])[-1.1,0,1.1].forEach((sz,k)=>SEATS.push({id:'lq-seat-'+ti+(side<0?'w':'e')+k,table:ti,side,x:t.x+side*.85,z:t.z+sz,yaw:side>0?-P/2:P/2}));});
 const seatById=id=>SEATS.find(q=>q.id===id)||null;
 function seatPath(seat){const t=TABLES[seat.table],o=boothOpening(t),sz=seat.z-t.z;
  if(seat.side===o)return [[t.x+o*1.6,seat.z],[seat.x,seat.z]];
  const e=sz<0?-1:1;return [[t.x+o*1.6,t.z+e*1.1],[t.x+o*1.05,t.z+e*1.98],[seat.x,t.z+e*1.98],[seat.x,seat.z]];}
 const HANGOUTS=[[-24,419.6],[10,419.6],[-18,450.6],[4,450.6]].map(([x,z],i)=>({id:'lq-hang-'+i,x,z,slots:[[x-.75,z-.4],[x+.75,z-.4],[x,z+.8]].map(([sx,sz])=>({x:sx,z:sz,yaw:Math.atan2(x-sx,z+.1-sz)}))}));
 const GATES=[{x:AXIS-3,z:409},{x:AXIS+3,z:409}];
 function Seating(){const held=new Map();return {
  claim(id,who){if(!seatById(id)||held.has(id))return false;held.set(id,who);return true;},
  release(id,who){if(held.get(id)===who)held.delete(id);},owner:id=>held.get(id)||null,
  free:()=>SEATS.filter(q=>!held.has(q.id)),at:table=>SEATS.filter(q=>q.table===table&&held.has(q.id)).map(q=>({seat:q,who:held.get(q.id)})),
  /* A stool for someone arriving: with company (a table that has people and a free stool) when `social`, otherwise at a table of their own if there is one. r1, r2: 0..1. */
  pick(social,r1,r2){const free=this.free();if(!free.length)return null;const busy=free.filter(q=>this.at(q.table).length>0),empty=free.filter(q=>this.at(q.table).length===0);
   const pool=social&&busy.length?busy:empty.length?empty:free,tables=[...new Set(pool.map(q=>q.table))],table=tables[Math.floor(r1*tables.length)%tables.length],own=pool.filter(q=>q.table===table);
   // beside or across from someone already there rather than at the far end of the table
   const there=this.at(table).map(o=>o.seat),near=there.length?own.slice().sort((a,b)=>Math.min(...there.map(o=>Math.hypot(a.x-o.x,a.z-o.z)))-Math.min(...there.map(o=>Math.hypot(b.x-o.x,b.z-o.z)))).slice(0,2):own;
   return near[Math.floor(r2*near.length)%near.length];}};}
 const PATRON={speed:1.3,order:[5,9],dine:[55,170],hang:[25,75],away:[12,45],count:{low:4,medium:6,high:8,ultra:8},
  // ordinary street people (crowd.js street figures: each can walk, talk, sit down, sit and talk); never a named resident
  looks:['npc-casual-f','npc-office-m','npc-student','npc-club-f','npc-courier','npc-casual-m','npc-office-f','npc-elder-f','npc-club-m','npc-veteran','npc-hacker']};
 const patronChoice=r=>r<.42?'dine':r<.62?'takeaway':'hang';
 const span=([a,b],r)=>a+(b-a)*r;
 // Keep a two-person greeting clear of the grill if the player is ordering.
 // Other approaches still use the direction the player is looking.
 function greetingYaw(stand,{x,z,yaw=0}){
  const dx=x-stand.x,dz=z-stand.z,c=Math.cos(stand.yaw),s=Math.sin(stand.yaw);
  const front=dx*s+dz*c,along=dx*c-dz*s;
  return front>0&&front<3.15&&Math.abs(along)<4.8&&Math.cos(yaw-stand.yaw)<-.3?stand.yaw:yaw;
 }
 // Shared turn across the plaza and both clubs. Never resume a punchline
 // after the player walked away, changed rooms or started a conversation.
 const overheard={
  'table-0':[
   ['Fourteen hours on the packing line. I’m seeing pears when I blink.','I thought the Order allowed sorters.','It does. Our foreman likes the sound of his own rules.'],
   ['You still keeping that battered paper atlas?','Last time the link went down I got six trucks home with it.'],
   ['I miss the songs after service in Garro.','Even the one with nine verses?','Especially that one. My dad sang the low part.'],
   ['I woke up with somebody’s number written on my arm.','That’s your locker code. You called it twice.'],
   ['He said he cooks.','He puts the hot sauce in before he heats the noodles.']],
  'table-7':[
   ['They cut my study credits on the last day of term.','Did you pass?','Just. My grandmother taught me the long way.'],
   ['I still say a prayer when the clinic lights come on.','I thought you’d stopped going.','I stopped paying the upgrades. I haven’t lost my faith.'],
   ['Two minutes to fit my new wrist. Three weeks learning to play piano again.','You played before?','That was the sales pitch.'],
   ['My date brought her husband.','Oh, good. You’ve been dying to meet him.'],
   ['We said one drink, no shop talk.','How’d that go?','We’re starting a union.']],
  'table-9':[
   ['He’s in the Order, I’m Communion. We’ve agreed on one thing.','What?','Neither mother gets to pick the wedding music.'],
   ['Cael Veyran borrowed my field lens again.','The surveyor?','He gave it back with a sketch of every spore on the glass.'],
   ['They keep talking about winning.','I’d settle for getting my brother home.'],
   ['Night ferry’s running late again.','Good. Means I’m early for work.'],
   ['I had to comp a whole table last night.','Was it the birthday cake?','It was the second birthday cake.']],
  east:[
   ['She left me a voice note at four.','And?','Eleven seconds of bass. Think it went well.'],
   ['Tell me you didn’t wear your work badge on stage.','I got three new clients.'],
   ['You still seeing the sound tech?','We’re taking a break. Apparently I don’t listen.']],
  west:[
   ['How much did you tip him?','Enough that my bank asked if I was still at the bar.'],
   ['Ike keeps asking for his jacket back.','Give it back.','He looks better without it.'],
   ['They cut our break to ten minutes.','Takes twelve just to get out of these boots.']],
  walk:[
   ['I told her I’d meet her under the pink sign.','That narrows it down to the entire block.'],
   ['Did we ever pay for breakfast?','You paid. I apologized. We’re square.'],
   ['My ex is working the door tonight.','Which door?','That’s what I’m trying to find out.']]
 };
 // One response per finished radio story, scoped to people in earshot.
 // No queue across rooms. A pair must hear the opening as well as the end.
 const reactions={
  'station-door-repaired':[
   ['The door got a news bulletin. Did the fitter get paid?','She got a sticker. I saw it on her trolley.'],
   ['My uncle in Garro would have fixed that door with a file.','Could he have filed the twelve work orders too?']],
  'missing-cargo-vessel-found':[
   ['Own hangar. I want to see the face of whoever signed that search order.','I want to see who bills us for it.'],
   ['Bet they let the routing service expire.','Mine went out in Cantor. Spent half my shift looking for a stairwell.']],
  'warflying-coffee-maker':[
   ['Six hours to find a coffee pot.','Did they at least get a cup?'],
   ['That coffee maker got more airtime than our pay dispute.','Has it got a better agent?']],
  'tessaly-corridor-comms-disruption':[
   ['My sister works that corridor. I hate waiting for the call.','Give me her shift code. We can check the arrivals board.'],
   ['Watch them blame a whole system for that outage.','They haven’t even said what broke yet.']],
  'nexus-humanitarian-crisis':[
   ['They said the Order did it. I spent that week hauling grain for relief.','I know. My mum signed for it.'],
   ['We need the Nexus back. The clinic still needs help.','I agree. I still want somebody on shift who can work without it.']]
 };
 function audience({chance=.38,radius=6,cooldown=95,random=Math.random}={}){
  const recent=new Map();
  let listening=null,quietUntil=0;
  return (report,nearby,now,blocked=false)=>{
   if(blocked||!report||!Object.hasOwn(reactions,report.event)){listening=null;return;}
   if(report!==listening?.report){
    if(report.finished||now-report.started>1||now<quietUntil)return;
    const pair=nearby.find(p=>p.ready&&p.distance<=radius);
    if(pair)listening={report,index:pair.index};
    return;
   }
   const pair=nearby.find(p=>p.index===listening.index);
   if(!pair?.ready||pair.distance>radius){listening=null;return;}
   if(!report.finished)return;
   listening=null;
   if(!report.audible||now-report.end>1||random()>=chance)return;
   const options=reactions[report.event];
   const last=recent.get(report.event);
   const index=last==null?Math.floor(random()*options.length):(last+1)%options.length;
   recent.set(report.event,index);quietUntil=now+cooldown;
   return {index:pair.index,lines:options[index]};
  };
 }
 let turn=null,after=0;
 const cycle=new Map();
 function gossip(key,place,pair,opening,reply){
  const now=performance.now()/1000;
  if(!pair.every(p=>p?.node&&!p.node.isDisposed?.())||typeof mode==='undefined'||mode!=='walking'||
    root.VoidEncounterGame?.active||root.VoidCinematicPresentation?.active||root.VoidPersonalDevice?.isOpen||
    root.VoidLiveContent?.nearBlocked?.()||root.VoidConversationUI?.isOpen||(typeof speech!=='undefined'&&speech)){
   turn=null;return;
  }
  if(root.VoidRelay?.air&&!root.VoidRelay.air.finished){turn=null;return;}
  if(now<after||root.VoidAudio?.voiceStatus?.active||root.VoidVoice?.speaking?.length)return;
  if(turn&&now>turn.until)turn=null;
  if(turn&&(turn.key!==key||turn.node!==pair[0].node))return;
  if(!turn){
   const options=opening?[opening,...overheard[place]]:overheard[place];
   const n=cycle.get(key)??(opening?0:Math.floor(Math.random()*options.length));
   if(!reply)cycle.set(key,(n+1)%options.length);
   turn={key,node:pair[0].node,lines:reply||options[n],i:0};
  }
  const p=pair[turn.i%2],line=turn.lines[turn.i++];
  (p.anim||p.ctrl)?.playOnce?.('sit-talk','sit');
  if(typeof announce==='function')announce(p.name+': '+line);
  root.VoidAudio?.speak(p.name,line,false,false,true,undefined,p.node);
  after=now+Math.max(3.3,1.3+line.length/13);
  if(turn.i===turn.lines.length){turn=null;after+=12+Math.random()*10;return 'finished';}
  turn.until=after+4;
  return 'speaking';
 }
 const api={printedSpecial,audience,gossip,overheard,greetingYaw,SEATS,seatById,seatPath,HANGOUTS,GATES,Seating,PATRON,patronChoice,span,BAR,barInteraction,WALK,ALLEY,BOOTH,WINDOW_FACES,BOOTH_LIGHT,boothColor,WINDOWS,WINDOW_YAW,windowAnchors,WINDOW_ANCHORS,WINDOW_DANCERS,POLE_ROUTINE,PLAZA,U,BAND,STAIR,W_BAND,E_BAND,N_BAND,STANDS,STALLS,TABLES,boothOpening,boothArc,inBand,heightAt,inCourt,solids,interactions,models};
 if(node){module.exports=api;return;}

 function stageDiners({scene,parent,Y},seating){
  const pairs=[
   [0,['hacker-01','Venn','You always steal the last fry.'],['fixer-01','Sola','You always leave it for me.']],
   [7,['regular-01','Kit','Is this seat taken tomorrow too?'],['cyborg-01','Lio','Depends. Are you asking me back?']],
   [9,['outlaw-01','Rell','Did you see the lights down by the docks?'],['vesper-trader','Paz','From the night ferry. Best view in the Quay.']]
  ].map(([index,...guests])=>({index,table:TABLES[index],turn:0,next:0,guests:guests.map(([look,name,line])=>({look,name,line,retry:0}))}));
  const listen=audience();
  for(const pair of pairs)pair.guests.forEach((g,i)=>seating?.claim('lq-seat-'+pair.index+(i?'e':'w')+'1','diner:'+g.name));   // the middle stool each side: nobody else is ever given it

  return {tick(time,walker){
   if(!walker)return;
   const air=root.VoidRelay?.air,now=performance.now()/1000;
   let reply;
   if(air&&(!air.finished||now-air.end<1)){
    for(const p of pairs){
     p.distance=Math.hypot(p.table.x-walker.x,p.table.z-walker.z);
     p.ready=time>=p.next&&p.guests.every(g=>g.anim&&g.node&&!g.node.isDisposed?.());
    }
    reply=listen(air,pairs,now,typeof mode==='undefined'||mode!=='walking'||!!turn||now<after||
     root.VoidEncounterGame?.active||root.VoidCinematicPresentation?.active||root.VoidPersonalDevice?.isOpen||
     root.VoidConversationUI?.isOpen||root.VoidLiveContent?.nearBlocked?.()||(typeof speech!=='undefined'&&speech));
   }
   for(const pair of pairs){
    const t=pair.table,distance=Math.hypot(t.x-walker.x,t.z-walker.z);
    pair.guests.forEach((guest,i)=>{
     if(!guest.node&&distance<40&&time>=guest.retry){
      const key='crowd:'+guest.look,n=root.VoidAssets.instance(key,parent);
      if(!n){root.VoidAssets.requestModel(key,{src:'assets/models/crowd/'+guest.look+'.glb'},scene);guest.retry=time+2;return;}
      n.position.set(t.x+(i?.85:-.85),Y,t.z);n.rotation.y=i?-P/2:P/2;
      n.metadata={...n.metadata,courtDiner:guest.name};
      n.getChildMeshes().forEach(m=>{m.isPickable=false;});
      guest.node=n;guest.anim=root.VoidCrowd.animate(n,guest.look,'sit');
     }
     guest.anim?.setActive(distance<40);
    });
    if(distance>6||time<pair.next||!pair.guests.every(g=>g.anim)||reply&&reply.index!==pair.index)continue;
    if(typeof mode==='undefined'||mode!=='walking'||root.VoidConversationUI?.isOpen||root.VoidAudio?.voiceStatus?.active)continue;
    const table='table-'+pair.index;
    if(gossip(table,table,pair.guests,pair.guests.map(g=>g.line),reply?.lines)==='finished')pair.next=time+95;
   }
  },dispose(){for(const pair of pairs)for(const g of pair.guests){g.anim?.dispose();g.node?.dispose(false,false);}}};
 }

 /* PATRONS: ordinary people who come to the food court, order, and (most of them) stay: they take a free stool, eat, talk with whoever shares the table, and leave
    when they have finished; some take their food away; some come only to stand about with other people at one of the HANGOUTS. Each one's times and choices are
    drawn afresh every visit, so no two are in step. Rules and places: SEATS, Seating, seatPath, HANGOUTS, GATES, PATRON above.
    - Who: street figures the game already has (PATRON.looks), dressed by crowd.js like the people of the streets; 4, 6 or 8 of them by graphics quality. They are
      scenery: no name, no line to speak, nothing to click. The named visitors and the six diners are unchanged and separate.
    - Walking: the court's own collision boxes through npc-escort.js gridRoute (curved corners), the last steps into a booth by seatPath. Someone about to walk into
      another person slows for a moment and lets them by.
    - Each player's game runs its own patrons, like the rest of Low Quay's people: nothing is sent to or needed from the multiplayer hub.
    - Cost: nothing runs while the player is more than 150 m from the court; figures further than 45 m are not animated. */
 function stagePatrons({scene,parent,Y},seating,others){
  const Q=root.VoidLowQuay,CN=root.VoidNPCCorner,solids=Q.solids(),R=Math.random,centre={x:AXIS,z:(PLAZA.z0+PLAZA.z1)/2};
  const count=PATRON.count[root.VoidGraphics?.quality]||PATRON.count.medium,spots=new Map();   // hangout slot -> patron
  const patrons=Array.from({length:count},(_,i)=>({i,key:'patron:'+i,look:PATRON.looks[(i*5+3)%PATRON.looks.length],state:'away',timer:1+i*4+R()*6,visit:0,at:{x:GATES[i%2].x,z:GATES[i%2].z},yaw:0,route:null,seat:null,spot:null,retry:0,clip:''}));
  let last=null,disposed=false;
  const set=(p,clip)=>{if(p.clip===clip||!p.anim)return;p.clip=clip;try{p.anim.play(p.anim.has(clip)?clip:'idle');}catch{}};
  const once=(p,clip,after)=>{if(!p.anim)return;p.clip=after;try{if(p.anim.has(clip))p.anim.playOnce(clip,after);else p.anim.play(after);}catch{}};
  const go=(p,to)=>{const r=root.VoidNPCEscort.gridRoute(p.at,to,solids,{grid:.5,radius:.35,pad:18});p.route=r&&r.length?r:null;return !!p.route;};
  const along=(p,pts)=>{p.route=CN.round([[p.at.x,p.at.z],...pts],{radius:.5}).slice(1).map(([x,z])=>({x,z}));};
  const leave=p=>{p.state=go(p,GATES[Math.floor(R()*GATES.length)])?'leave':'gone';};
  const freeSpot=()=>{const open=[];for(const h of HANGOUTS)h.slots.forEach((slot,k)=>{if(!spots.has(h.id+k))open.push({h,k,slot,busy:h.slots.some((_,j)=>spots.has(h.id+j))});});const busy=open.filter(o=>o.busy),pool=busy.length&&R()<.7?busy:open;return pool[Math.floor(R()*pool.length)]||null;};   // mostly where somebody already is
  function begin(p){   // a new visit: come in at a gate and decide what for
   p.visit++;const g=GATES[Math.floor(R()*GATES.length)];p.at.x=g.x+(R()-.5);p.at.z=g.z+(R()-.5);p.node.setEnabled(true);
   try{root.VoidCrowd.dress?.(p.node,p.look,'lq-patron-'+p.i+'-'+p.visit);}catch{}   // another outfit of the same figure each visit
   p.plan=patronChoice(R());
   if(p.plan==='hang'){const f=freeSpot();if(f&&go(p,f.slot)){p.spot=f;spots.set(f.h.id+f.k,p);p.state='toHang';return;}p.plan='takeaway';}
   toStand(p);}
  // A place at the counter of one's own: four along each stand, either side of the middle (the middle is where the named visitors order). Held from setting off
  // until the order is done, so two people never stand in the same spot.
  const QUEUE=[-.95,.95,-1.9,1.9],counter=new Map();
  const quit=p=>{if(p.queue){counter.delete(p.queue);p.queue=null;}};
  function toStand(p){const first=Math.floor(R()*STANDS.length);
   for(let n=0;n<STANDS.length;n++){const st=STANDS[(first+n)%STANDS.length],a=approach(st),k=QUEUE.findIndex((_,j)=>!counter.has(st.id+j));if(k<0)continue;
    if(go(p,{x:a[0]+Math.sin(st.yaw)*(.15+R()*.35),z:a[2]+QUEUE[k]})){p.stand=st;p.queue=st.id+k;counter.set(p.queue,p);p.state='toStand';return;}}
   p.state='gone';}
  function arrive(p,time){
   if(p.state==='toStand'){p.state='order';p.timer=span(PATRON.order,R());p.yaw=p.stand.yaw+Math.PI;set(p,'talk');}
   else if(p.state==='toTable'){along(p,seatPath(p.seat).slice(1));p.state='toSeat';}
   else if(p.state==='toSeat'){p.state='sit';p.timer=span(PATRON.dine,R());p.yaw=p.seat.yaw;p.at.x=p.seat.x;p.at.z=p.seat.z;p.nextTalk=time+3+R()*6;once(p,'sit-enter','sit');}
   else if(p.state==='fromSeat'){seating.release(p.seat.id,p.key);p.seat=null;if(R()<.25){const f=freeSpot();if(f&&go(p,f.slot)){p.spot=f;spots.set(f.h.id+f.k,p);p.state='toHang';return;}}leave(p);}
   else if(p.state==='toHang'){p.state='hang';p.timer=span(PATRON.hang,R());p.yaw=p.spot.slot.yaw;p.nextTalk=time+2+R()*4;set(p,'idle');}
   else if(p.state==='leave')p.state='gone';
  }
  function think(p,dt,time){
   p.timer-=dt;
   if(p.state==='order'){if(p.timer<2)set(p,'idle');if(p.timer>0)return;quit(p);
    const seat=p.plan==='dine'?seating.pick(R()<.55,R(),R()):null,mouth=seat&&seatPath(seat)[0];
    if(seat&&seating.claim(seat.id,p.key)&&go(p,{x:mouth[0],z:mouth[1]})){p.seat=seat;p.state='toTable';}else{if(seat)seating.release(seat.id,p.key);leave(p);}}
   else if(p.state==='sit'){
    // sharing the table: whoever's turn it is says something (sit-talk); the others listen. A different pause each time, so tables are never in step.
    const mates=seating.at(p.seat.table).filter(o=>o.who!==p.key);
    if(mates.length&&time>=p.nextTalk){p.nextTalk=time+5+R()*9*(mates.length+1);once(p,'sit-talk','sit');}
    if(p.timer<=0){p.state='rise';p.timer=p.anim?.has('sit-exit')?1.1:.2;once(p,'sit-exit','idle');}}
   else if(p.state==='rise'){if(p.timer>0)return;along(p,seatPath(p.seat).slice(0,-1).reverse());p.state='fromSeat';}
   else if(p.state==='hang'){
    const h=p.spot.h,there=h.slots.map((_,k)=>spots.get(h.id+k)).filter(q=>q&&q!==p&&q.state==='hang');
    if(there.length){const c=there.reduce((a,q)=>({x:a.x+q.at.x/there.length,z:a.z+q.at.z/there.length}),{x:0,z:0});p.yaw=Math.atan2(c.x-p.at.x,c.z-p.at.z);
     if(time>=p.nextTalk){p.nextTalk=time+4+R()*8*(there.length+1);once(p,'talk','idle');}}
    else if(time>=p.nextTalk){p.nextTalk=time+6+R()*10;if(p.anim?.has('look'))once(p,'look','idle');}
    if(p.timer<=0){spots.delete(h.id+p.spot.k);p.spot=null;if(R()<.35){p.plan=R()<.6?'dine':'takeaway';toStand(p);}else leave(p);}}
   else if(p.state==='gone'){quit(p);p.node.setEnabled(false);p.state='away';p.timer=span(PATRON.away,R());if(p.seat){seating.release(p.seat.id,p.key);p.seat=null;}if(p.spot){spots.delete(p.spot.h.id+p.spot.k);p.spot=null;}}
   else if(p.state==='away'&&p.timer<=0)begin(p);
  }
  return {
   get people(){return patrons.map(p=>({i:p.i,look:p.look,state:p.state,x:p.at.x,z:p.at.z,seat:p.seat?.id||null,spot:p.spot?p.spot.h.id:null,loaded:!!p.node,clip:p.clip}));},
   tick(time,player){
    if(disposed||!player||!root.VoidAssets||!root.VoidNPCEscort||!CN)return;
    const elapsed=last===null?0:Math.max(0,time-last),dt=Math.min(.1,elapsed);last=time;
    if(Math.hypot(centre.x-player.x,centre.z-player.z)>150)return;
    const around=[...patrons,...(others?.()||[])];
    for(const p of patrons){
     if(!p.node){if(time<p.retry)continue;const key='crowd:'+p.look,n=root.VoidAssets.instance(key,parent);
      if(!n){root.VoidAssets.requestModel(key,{src:'assets/models/crowd/'+p.look+'.glb'},scene);p.retry=time+2;continue;}
      n.metadata={...n.metadata,courtPatron:p.i};n.getChildMeshes().forEach(m=>{m.isPickable=false;});n.setEnabled(false);p.node=n;p.anim=root.VoidCrowd.animate(n,p.look,'idle');p.clip='idle';}
     if(p.route){
      // someone right in front (another patron or a visitor): slow down and let them by, never for long
      let pace=1;const t0=p.route[0],hx=t0.x-p.at.x,hz=t0.z-p.at.z,hl=Math.hypot(hx,hz)||1;
      for(const q of around){if(q===p||q.state==='away'||q.state==='sit')continue;const qx=(q.at?.x??q.x)-p.at.x,qz=(q.at?.z??q.z)-p.at.z,d=Math.hypot(qx,qz);if(d<.85&&d>.01&&(qx*hx+qz*hz)/(d*hl)>.5&&(q.i===undefined||q.i<p.i||!q.route)){pace=.25;break;}}
      p.yield=pace<1?(p.yield||0)+dt:0;if(p.yield>1.5)pace=1;
      let step=PATRON.speed*pace*dt;
      while(p.route&&step>0){const t=p.route[0],dx=t.x-p.at.x,dz=t.z-p.at.z,d=Math.hypot(dx,dz);
       if(d<=step){p.at.x=t.x;p.at.z=t.z;step-=d;p.route.shift();if(!p.route.length){p.route=null;arrive(p,time);}}
       else{p.at.x+=dx*step/d;p.at.z+=dz*step/d;p.yaw=Math.atan2(dx,dz);step=0;}}
      if(p.route){set(p,'walk');p.anim?.setWalkRate?.(elapsed?(PATRON.speed*pace*dt-step)/(elapsed*1.55):0);}
     }else think(p,dt,time);
     if(!p.node.isEnabled())continue;
     p.node.position.set(p.at.x,Q.groundHeight(p.at.z,p.at.x),p.at.z);p.node.rotation.y=CN.ease(p.node.rotation.y,p.yaw,dt,p.state==='sit'?12:7);
     p.anim?.setActive(Math.hypot(p.at.x-player.x,p.at.z-player.z)<45);
    }
   },
   dispose(){disposed=true;for(const p of patrons){try{p.anim?.dispose();p.node?.dispose(false,false);}catch{}}}
  };
 }
 function stageCooks({B,scene,parent,Y,quality}){
  const crew=STANDS.map(stand=>({stand,nextLoad:0,nextReach:0}));
  return {
   tick(time,walker){
    if(!walker)return;
    for(const cook of crew){
     const s=cook.stand,near=Math.hypot(walker.x-s.x,walker.z-s.z)<55;
     if(!cook.node&&near&&time>=cook.nextLoad){
      const key='crowd:'+s.cook,node=root.VoidAssets.instance(key,parent);
      if(!node){root.VoidAssets.requestModel(key,{src:'assets/models/crowd/'+s.cook+'.glb'},scene,'foreground');cook.nextLoad=time+1;continue;}
      const sin=Math.sin(s.yaw),cos=Math.cos(s.yaw),back=-.32;
      node.position.set(s.x+s.prepX*cos+back*sin,Y+.06,s.z-s.prepX*sin+back*cos);
      node.rotation.y=s.yaw;node.metadata={...node.metadata,npc:true,foodVendor:s.id};
      node.getChildMeshes().forEach(m=>{m.isPickable=false;});
      if(B?.PointLight){
       const key=new B.PointLight(s.id+'-pass',new B.Vector3(s.x+s.prepX*cos+.53*sin,Y+2.35,s.z-s.prepX*sin+.53*cos),scene);
       key.parent=parent;key.range=3.1;key.diffuse=B.Color3.FromHexString(s.side==='west'?'#c4dfff':'#ffd4b8');
       key.intensity=quality==='low'?2.4:6.1;key.renderPriority=4;
       key.includedOnlyMeshes=node.getChildMeshes().filter(m=>m.getTotalVertices());
       for(const m of key.includedOnlyMeshes)m._resyncLightSources?.();
       node.onDisposeObservable.addOnce(()=>key.dispose());
      }
      cook.node=node;cook.anim=root.VoidCrowd.animate(node,s.cook,'idle');
      cook.nextReach=time+(s.side==='east'?.3:1.4);
     }
     if(cook.anim){
      cook.anim.setActive(near);
      if(near&&time>=cook.nextReach){
       const duration=cook.anim.playOnce('interact','idle');
       cook.nextReach=time+duration+(s.side==='east'?1.1:1.8);
      }
     }
    }
   },
   dispose(){for(const cook of crew){cook.anim?.dispose();cook.node?.dispose(false,false);}}
  };
 }
 function stageWindowDancers({B,scene,parent,Y,clubEnclosed}){
  const seats=WINDOW_DANCERS.map(dancer=>({dancer,anchor:WINDOW_ANCHORS.find(a=>a.slot===dancer.slot),retryAt:0}));
  let disposed=false,loading=0;
  async function load(seat){
   const {dancer,anchor}=seat;
   seat.loading=true;loading++;
   let container,actor;
   try{
    const src='assets/models/low-quay/dancers/'+dancer.id+'.vrpak';
    container=await root.VoidAssets.loadContainer({src},scene,undefined,src);
    if(disposed||scene.isDisposed){container.dispose();return;}
    const group=container.animationGroups.find(g=>g.name===POLE_ROUTINE);
    if(!group)throw Error('Missing '+POLE_ROUTINE);
    actor=new B.TransformNode('lq-window-dancer-'+dancer.id,scene);
    actor.parent=parent;actor.position.set(anchor.x,Y+.06,anchor.z);actor.rotation.y=anchor.yaw+Math.PI;
    actor.metadata={npc:true,character:dancer.id,name:dancer.name,slot:anchor.slot};
    for(const g of container.animationGroups)g.stop();
    for(const modelRoot of container.rootNodes)modelRoot.parent=actor;
    for(const mesh of container.meshes)mesh.isPickable=false;
    container.addAllToScene();
    group.start(true);group.goToFrame(group.from+(group.to-group.from)*dancer.phase);
    seat.model={actor,container,group,hidden:false,paused:false};
   }catch(error){
    container?.dispose();actor?.dispose();
    // The asset loader's own retries can both fail during a slow scene load.
    // Keep this booth eligible while other dancers continue loading.
    seat.retryAt=performance.now()+4000;
    if(!disposed)console.warn('[Low Quay booth]',dancer.name,error.message);
   }finally{seat.loading=false;loading--;}
  }
  return {
   tick(walker){
    if(disposed||!walker||!root.VoidAssets)return;
    const distance=seat=>Math.hypot(walker.x-seat.anchor.x,walker.z-seat.anchor.z);
    const cam=scene.activeCamera;
    const eye=cam?.name==='presentation-camera'&&!cam.cameraRigMode&&!cam.isRigCamera?cam.globalPosition:null;
    const behindWall=!!eye&&!!clubEnclosed?.();
    for(const seat of seats){
     if(seat.model&&distance(seat)>80){
      seat.model.container.dispose();seat.model.actor.dispose();seat.model=null;
     }else if(seat.model){
      // The back, sides, ceiling and floor are opaque. Keep streaming at
      // the usual distance, but suspend rigs behind the solid back wall.
      const m=seat.model,side=seat.anchor.side==='east'?1:-1;
      const hidden=!!eye&&(seat.anchor.x-eye.x)*side>BOOTH.depth;
      if(hidden!==m.hidden){
       m.hidden=hidden;m.actor.setEnabled(!hidden);
      }
      const paused=hidden||behindWall;
      if(paused!==m.paused){
       m.paused=paused;
       if(paused)m.group.pause();else m.group.restart();
      }
     }
    }
    if(loading>=2)return;
    const now=performance.now();
    const waiting=seats.filter(seat=>seat.anchor&&!seat.model&&!seat.loading&&seat.retryAt<=now&&distance(seat)<55);
    waiting.sort((a,b)=>distance(a)-distance(b));
    for(const seat of waiting.slice(0,2-loading))load(seat);
   },
   dispose(){
    disposed=true;
    for(const {model} of seats){model?.container.dispose();model?.actor.dispose();}
   }
  };
 }

 let visitorChat=null;
 const residents=[
  ['inez','Inez','Corporate','The board could have scheduled that meeting anywhere. I picked the place with the good tacos.'],
  ['vale','Vale','Corporate','Tie comes off as soon as the rail doors close.'],
  ['mox','Mox','Punk','Kite keeps trying to get the DJ to play his demo.'],
  ['kite','Kite','Punk','See the stitching on this jacket? Mox did that by hand.'],
  ['nella','Nella','Worker','Somebody changed all the loading bay numbers again. I need dinner.'],
  ['bram','Bram','Worker','The west docks run all night. Luckily, so does that grill.'],
  ['opal','Opal','Android','I can remember every set the club has ever played. I still like surprises.'],
  ['flux','Flux','Android','Opal says I count the beat out loud. Occupational hazard.'],
  ['maude','Maude','Older','They put up a new sign every year. The grill still smells exactly the same.'],
  ['orrin','Orrin','Older','I met Maude on this platform. We both missed our train.']
 ];
 const compliments=[
  ['You make overtime look almost appealing.','Then let me buy you dinner off the clock.'],
  ['New jacket? Turn around. I want the full effect.','Only if you come dancing with me.'],
  ['Best thing about this shift is who I get to leave with.','Keep talking like that and I might trade shifts again.'],
  ['Your lights change when you look at me.','I was wondering when you would notice.'],
  ['Still the best-looking person on the platform.','And you still know exactly what to say.']
 ];
 // Keep the threshold and both ride cameras free. Walk back along the
 // same path on arrival, retaining each visitor's original ramp offset.
 function passengerPath(actor,ramps){
  const x=actor.at.x,turn=5.58,side=actor.indexInCrowd%2?1:-1;
  const berthX=6+side*.41,berthZ=-7.22+Math.floor(actor.indexInCrowd/2)*1.24;
  const length=turn-x+Math.hypot(berthX-turn,berthZ-actor.seat);
  const distance=actor.crossing*length;
  if(distance<turn-x)return {x:x+distance,y:x+distance>=ramps.city.x?.67:ramps.height(ramps.city,x+distance,actor.at.z),z:actor.seat,yaw:P/2,length};
  const f=(distance-turn+x)/(length-turn+x);
  return {x:turn+(berthX-turn)*f,y:.67,z:actor.seat+(berthZ-actor.seat)*f,yaw:actor.crossing===1?-side*P/2:Math.atan2(berthX-turn,berthZ-actor.seat),length};
 }
 function stageVisitors({B,scene,parent,Y}){
  const Q=root.VoidLowQuay,clubs=root.VoidLowQuayClub.VENUES;
  const visitors=[
   {id:'lq-visitor-indie',name:'Indie',window:'lq-window-20',firstClub:0,firstStand:1,line:'Taco Socket first. Then I’m going to see who’s on at Hardwired.'},
   {id:'lq-visitor-sable',name:'Sable',window:'lq-window-01',firstClub:1,firstStand:0,line:'There’s always something going on in the side passages. Have you seen the window shows yet?'}
  ];
  residents.forEach(([id,name,style,line],i)=>visitors.push({id:'lq-visitor-'+id,name,style,line,
   window:'lq-window-'+String(1+(i*7)%26).padStart(2,'0'),firstClub:i%2,firstStand:1-i%2,indexInCrowd:i}));
  const point=(position,extra)=>({x:position[0],z:position[2],...extra});
  const solids=Q.solids();
  let last=null,disposed=false;
  for(const actor of visitors){
   const booth=WINDOWS.find(w=>w.slot===actor.window);
   const watch={x:booth.x-booth.into*2.7,z:booth.z,yaw:booth.into*Math.PI/2,dwell:7,activity:'watching'};
   const clubStops=i=>{
    const club=clubs[i],entrance=point(club.doorTarget);
    return [entrance,{...club.APPROACH.floor,dwell:10,activity:'visiting '+club.name},entrance];
   };
   const foodStops=[actor.firstStand,1-actor.firstStand].map(i=>{
    const stand=STANDS[i];
    return point(approach(stand),{yaw:stand.yaw+Math.PI,dwell:6,activity:'ordering',order:'One '+stand.dish+', please.'});
   });
   // After ordering they do not walk straight off (the owner, 3 Dec 2026): a while eating beside the stand, at one of three spots clear of the counter, so two
   // people who ordered at the same stand end up standing together. (Their own figures have no sitting animation; the patrons are the ones who take stools.)
   const n=visitors.indexOf(actor),eatStops=[actor.firstStand,1-actor.firstStand].map(i=>{const stand=STANDS[i],a=approach(stand);
    return {x:a[0]+Math.sin(stand.yaw)*(2.3+(n%3)*.5),z:a[2]+((n%3)-1)*1.25+3.1*(n%2?1:-1),yaw:stand.yaw+Math.PI,dwell:16+(n%4)*5,activity:'eating',social:true};});
   actor.stops=[watch,...clubStops(actor.firstClub),foodStops[0],eatStops[0],...clubStops(1-actor.firstClub),foodStops[1],eatStops[1]];
   actor.at={x:watch.x,z:watch.z};actor.yaw=watch.yaw;actor.wait=watch.dwell;actor.index=0;
   if(actor.style){
    const i=actor.indexInCrowd,pair=Math.floor(i/2),side=i%2?1:-1;
    const door=Q.APARTMENT_DOORS[(i*5)%Q.APARTMENT_DOORS.length];
    const home={x:door.front[0],z:door.front[1],door,dwell:15+i,activity:'home'};
    const meet={x:Q.AXIS+side*.9,z:419+pair*2.6,yaw:-side*Math.PI/2,dwell:12,activity:'meeting',social:true};
    const stairs={x:Q.AXIS+side,z:Q.STAIRS[1]+1};
    actor.stops=[watch,foodStops[0],eatStops[0],meet,...clubStops(actor.firstClub),home,
     stairs,{...Q.ramps.waypoint(Q.ramps.city,(i%5-2)*.29),activity:'boarding',dwell:.5},stairs];
    if(actor.style==='Worker'){
     const w=Q.WAREHOUSES[i%Q.WAREHOUSES.length],bridge={x:-59,z:360};
     actor.stops.push(bridge,{x:w.x1+1,z:w.dock},{x:w.x1-3,z:w.dock,activity:'working',dwell:28},bridge);
    }
    actor.index=i<2?actor.stops.indexOf(meet):i%actor.stops.length;
    const first=actor.stops[actor.index];actor.at={x:first.x,z:first.z};actor.wait=3+i*.7;
   }
  }
  async function load(actor){
   actor.loading=true;
   let container;
   try{
    const src='assets/models/low-quay/visitors/'+actor.id+'.vrpak';
    container=await root.VoidAssets.loadContainer({src},scene,undefined,src);
    if(disposed||scene.isDisposed){container.dispose();return;}
    const clips=Object.fromEntries(['Walking','idle','watch','talk'].map(name=>[name,container.animationGroups.find(g=>g.name===name)]));
    if(Object.values(clips).some(clip=>!clip))throw Error('Visitor animation set incomplete');
    actor.node=new B.TransformNode(actor.id,scene);actor.node.parent=parent;
    actor.node.metadata={npc:true,character:actor.id,name:actor.name};
    for(const child of container.rootNodes)child.parent=actor.node;
    for(const mesh of container.meshes)mesh.isPickable=false;
    container.addAllToScene();
    for(const [name,clip] of Object.entries(clips)){
     clip.start(true);clip.weight=name==='watch'?1:0;
    }
    actor.container=container;actor.clips=clips;actor.pose='watch';
    actor.interaction={id:actor.id,action:'low-quay-visitor-talk',name:actor.name,label:'TALK • '+actor.name.toUpperCase(),line:actor.line,position:[actor.at.x,1.7,actor.at.z],range:2.2};
    actor.interactions=typeof walkingLocation!=='undefined'?walkingLocation?.interactions:null;
    actor.interactions?.push(actor.interaction);
   }catch(error){container?.dispose();actor.node?.dispose();actor.node=null;actor.retryAt=performance.now()+8000;if(!disposed)console.warn('[Low Quay visitor]',actor.name,error.message);}
   finally{actor.loading=false;}
  }
  return {
   get people(){return visitors.filter(v=>v.node&&!v.insideHome&&!v.riding).map(v=>({x:v.at.x,z:v.at.z,state:v.route?'walking':'standing',activity:v.node.metadata?.activity||'',name:v.name,route:v.route}));},
   tick(time,player){
    if(disposed||!player||!root.VoidAssets||!root.VoidNPCEscort)return;
    const elapsed=last===null?0:Math.max(0,time-last),dt=Math.min(.1,elapsed);last=time;
    for(const actor of visitors){
     if(!actor.node){
      if(Math.hypot(actor.at.x-player.x,actor.at.z-player.z)<145&&!actor.loading&&
       visitors.filter(v=>v.loading).length<2&&performance.now()>=(actor.retryAt||0))load(actor);
      continue;
     }
     const startX=actor.at.x,startZ=actor.at.z;
     let moving=false;
     const stopped=visitorChat===actor.id;
     const here=actor.stops[actor.index],train=Q.live?.passengerTrain?.();
     if(actor.riding){
      actor.node.position.z=(train?.z??275)+actor.berthZ;
      actor.node.metadata.activity='riding the high-speed rail';
      if(train?.stop==='pad')actor.reachedPad=true;
      if(train?.stop==='city'&&actor.reachedPad&&Q.live.boardingWindow()){
       actor.riding=false;actor.reachedPad=false;actor.wait=0;
       Object.assign(actor.at,Q.ramps.waypoint(Q.ramps.city,actor.seat+275-Q.ramps.city.z));
       actor.crossing=1;actor.alighting=true;
      }else continue;
     }
     if(!stopped&&!actor.route&&here.activity==='boarding'&&actor.wait>0&&actor.wait<=.55){
      if(train?.stop!=='city'||!Q.live.boardingWindow())continue;
      actor.seat=actor.at.z-275;actor.crossing=0;actor.wait=0;
      actor.pathLength=passengerPath(actor,Q.ramps).length;
      actor.interaction.range=0;
     }
     if(actor.crossing!==undefined){
      actor.crossing=Math.max(0,Math.min(1,actor.crossing+(actor.alighting?-1:1)*dt*2.75/actor.pathLength));
      const point=passengerPath(actor,Q.ramps);
      actor.node.position.set(point.x,point.y,train.z+point.z);
      actor.node.rotation.y=point.yaw+(actor.alighting?P:0);
      for(const [name,clip] of Object.entries(actor.clips))clip.weight=name==='Walking'?1:0;
      actor.pose='Walking';actor.node.metadata.activity=actor.alighting?'leaving the high-speed rail':'boarding the high-speed rail';
      if(actor.alighting&&actor.crossing===0){
       delete actor.crossing;delete actor.alighting;actor.interaction.range=2.2;
      }else if(!actor.alighting&&actor.crossing===1){
       actor.berthZ=point.z;delete actor.crossing;actor.riding=true;actor.pose='idle';
       for(const [name,clip] of Object.entries(actor.clips))clip.weight=name==='idle'?1:0;
      }
      continue;
     }
     if(!stopped&&actor.insideHome){
      actor.wait-=dt;
      if(actor.wait>0)continue;
      actor.insideHome=false;actor.node.setEnabled(true);actor.interaction.range=2.2;
      actor.threshold=1;actor.leavingHome=true;
     }
     if(!stopped&&actor.threshold!==undefined){
      const d=here.door;
      Q.live?.aptDoors?.visitorPassage(d.id);
      actor.threshold+=dt*(actor.leavingHome?-1:1);
      const k=Math.max(0,Math.min(1,actor.threshold));
      actor.node.position.set(here.x+(d.x-here.x)*k,Y,here.z+(d.z-here.z)*k);
      actor.node.rotation.y=Math.atan2(d.x-here.x,d.z-here.z)+(actor.leavingHome?Math.PI:0);
      actor.node.metadata.activity=actor.leavingHome?'leaving apartment':'entering apartment';
      actor.pose='Walking';for(const [name,clip] of Object.entries(actor.clips))clip.weight=name==='Walking'?1:0;
      if(k>0&&k<1)continue;
      delete actor.threshold;
      if(!actor.leavingHome){actor.insideHome=true;actor.interaction.range=0;actor.node.setEnabled(false);continue;}
      actor.leavingHome=false;
     }
     if(!stopped&&actor.wait>0)actor.wait=Math.max(0,actor.wait-dt);
     else if(!stopped){
      if(!actor.route){
       const next=(actor.index+1)%actor.stops.length,stop=actor.stops[next];
       actor.route=root.VoidNPCEscort.gridRoute(actor.at,stop,solids,{grid:.5,radius:.35,pad:18});
       if(actor.route?.length)actor.index=next;
       else{actor.route=null;actor.wait=2;}
      }
      const target=actor.route?.[0];
      if(target){
       const dx=target.x-actor.at.x,dz=target.z-actor.at.z,distance=Math.hypot(dx,dz),step=1.35*dt;
       if(distance<=step){
        Object.assign(actor.at,target);actor.route.shift();
        if(!actor.route.length){
         const stop=actor.stops[actor.index];actor.route=null;actor.wait=(stop.dwell||0)>=5?stop.dwell*(.7+Math.random()*1.1):stop.dwell||0;actor.chatted=false;   // a different length of stay every time
         if(Number.isFinite(stop.yaw))actor.yaw=stop.yaw;
         if(stop.activity==='home'){actor.threshold=0;actor.leavingHome=false;}
         if(stop.order&&Math.hypot(player.x-actor.at.x,player.z-actor.at.z)<6&&typeof mode!=='undefined'&&mode==='walking'&&!root.VoidConversationUI?.isOpen){
          if(typeof announce==='function')announce(actor.name+': '+stop.order);
          if(!root.VoidAudio?.voiceStatus?.active)root.VoidAudio?.speak(actor.name,stop.order,false,false,true,undefined,actor.node);
         }
        }
       }else{actor.at.x+=dx*step/distance;actor.at.z+=dz*step/distance;actor.yaw=Math.atan2(dx,dz);moving=true;}
      }
     }
     actor.node.position.set(actor.at.x,Q.groundHeight(actor.at.z,actor.at.x),actor.at.z);
     if(stopped)actor.yaw=Math.atan2(player.x-actor.at.x,player.z-actor.at.z);
     const turn=actor.yaw-actor.node.rotation.y;
     actor.node.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*Math.min(1,8*dt);
     const stop=actor.stops[actor.index];
     let chatting=false,listening=false;
     // Two visitors who are standing about within a couple of steps of each other turn to one another and talk, in turns, and stay a little longer for it (once).
     if(!moving&&!stopped&&actor.wait>0&&stop.social&&!(actor.style&&stop.activity==='meeting')){
      const other=visitors.find(v=>v!==actor&&v.node&&!v.route&&v.wait>0&&!v.insideHome&&!v.riding&&v.stops[v.index].social&&Math.hypot(v.at.x-actor.at.x,v.at.z-actor.at.z)<2.6);
      if(other){chatting=true;actor.yaw=Math.atan2(other.at.x-actor.at.x,other.at.z-actor.at.z);listening=(Math.floor(time/6)+(visitors.indexOf(actor)<visitors.indexOf(other)?0:1))%2===1;
       if(!actor.chatted){actor.chatted=true;actor.wait+=8+Math.random()*10;}}
     }
     if(actor.style&&!moving&&!stopped&&actor.wait>0&&stop.activity==='meeting'){
      const mate=visitors.find(v=>v.indexInCrowd===(actor.indexInCrowd^1));
      if(mate?.node&&Math.hypot(mate.at.x-actor.at.x,mate.at.z-actor.at.z)<2.5){
       chatting=true;actor.yaw=Math.atan2(mate.at.x-actor.at.x,mate.at.z-actor.at.z);
       if(!(actor.indexInCrowd%2)&&Math.hypot(player.x-actor.at.x,player.z-actor.at.z)<7&&time>(actor.flirtAfter||0)){
        const key=actor.indexInCrowd/2;
        if(gossip('walk-'+key,'walk',[actor,mate],compliments[key])==='finished')actor.flirtAfter=time+100;
       }
      }else if(actor.wait<2&&!actor.waitedForMate){actor.wait=mate?.node&&actor.style==='Older'?150:32;actor.waitedForMate=true;}
     }else actor.waitedForMate=false;
     // Use the full talk take for a short opening, then let the shared dialogue gestures carry the line.
     if(!stopped)actor.intro=null;
     else{
      if(actor.intro==null)actor.intro=1.4+Math.random()*1.8;
      actor.intro-=dt;
     }
     const pose=moving?'Walking':stopped?(actor.intro>0?'talk':'idle'):
      (chatting&&!listening)||actor.wait>3&&stop.order?'talk':stop.activity==='watching'?'watch':'idle';
     actor.node.metadata.activity=moving?'walking':chatting?(stop.activity==='meeting'?'flirting':'chatting'):stop.activity||'standing';
     if(moving&&elapsed)actor.clips.Walking.speedRatio=Math.hypot(actor.at.x-startX,actor.at.z-startZ)/(elapsed*1.55);
     if(pose!==actor.pose){
      actor.pose=pose;
      actor.fade={elapsed:0,from:Object.fromEntries(Object.entries(actor.clips).map(([name,clip])=>[name,clip.weight]))};
     }
     if(actor.fade){
      const f=actor.fade,t=Math.min(1,(f.elapsed+=dt)/.24),mix=t*t*(3-2*t);
      for(const [name,clip] of Object.entries(actor.clips))clip.weight=f.from[name]*(1-mix)+(name===pose?mix:0);
      if(t===1)actor.fade=null;
     }
     actor.interaction.position[0]=actor.at.x;actor.interaction.position[2]=actor.at.z;
    }
   },
   dispose(){
    disposed=true;
    visitorChat=null;
    for(const actor of visitors){
     const index=actor.interactions?.indexOf(actor.interaction)??-1;
     if(index>=0)actor.interactions.splice(index,1);
     actor.container?.dispose();actor.node?.dispose();
    }
   }
  };
 }
 setTimeout(()=>{
  if(typeof VoidInteractions!=='undefined')VoidInteractions.register('low-quay-visitor-talk',({item,resume})=>{
   if(typeof talk==='function'){
    visitorChat=item.id;
    talk('',[{who:item.name,npc:item.id,text:item.line,ambient:true,dismissAfterSpeech:true}],()=>{visitorChat=null;resume();},'CLOSE');
   }
   else resume();
  });
 },300);

 // ================= browser: the build (called from low-quay-city.js with its helpers; the quay ground is at Y) =================
 api.build=function(c){
  const {B,scene,parent,K,place,mat,glow,tex,sprite,owned,steel,dark,concD,conc,amber,Y,quality}=c,low=quality==='low',mid=(a,b)=>(a+b)/2;
  const S=K();
  // ---------- the side-passage windows: one built booth per booth colour (boothColor), placed along each window face ----------
  const {depth:bd,height:bh,width:bw,pitch}=BOOTH,turn=w=>w.into>0?0:P;   // the booth is built facing -x with its depth along +x; the east side's turned round
  const frameM=mat('court-frame','#1a1418',{spec:.4,pow:60}),wallM=mat('court-booth-wall','#120c12',{spec:.1}),glassM=new B.StandardMaterial('lq-court-glass',scene);
  glassM.diffuseColor=B.Color3.FromHexString('#120a14');glassM.alpha=.32;glassM.specularColor=new B.Color3(.7,.5,.7);glassM.specularPower=140;glassM.backFaceCulling=false;owned.push(glassM);
  const colours=[...new Set(WINDOWS.map((w,i)=>boothColor(i)))],boothKits=colours.map((hex,k)=>{const t=tex('court-booth-'+k,256,256,(g,w,h)=>{const gr=g.createRadialGradient(w*.5,h*.62,8,w*.5,h*.6,w*.7);gr.addColorStop(0,hex);gr.addColorStop(.45,hex+'aa');gr.addColorStop(1,'#12060e');g.fillStyle=gr;g.fillRect(0,0,w,h);});
    const back=new B.StandardMaterial('lq-court-boothback-'+k,scene);back.diffuseColor=B.Color3.Black();back.emissiveTexture=t;back.disableLighting=true;back.specularColor=B.Color3.Black();t.level=1.8;owned.push(back);
    const cur=tex('court-curtain-'+k,128,256,(g,w,h)=>{g.clearRect(0,0,w,h);for(let x=0;x<w;x+=8){const a=.35+.3*Math.sin(x*.4);g.fillStyle='rgba(60,12,40,'+a.toFixed(2)+')';g.fillRect(x,0,8,h);}},true);
    const curM=new B.StandardMaterial('lq-court-curtain-'+k,scene);curM.diffuseTexture=cur;curM.useAlphaFromDiffuseTexture=true;curM.emissiveColor=B.Color3.FromHexString(hex).scale(.45);curM.specularColor=B.Color3.Black();curM.backFaceCulling=false;owned.push(curM);
    const strip=glow('court-strip-'+k,hex,1.1),floorGlow=sprite('court-floor-'+k,tex('court-floorglow-'+k,128,128,(g,w,h)=>{const gr=g.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,hex+'88');gr.addColorStop(1,hex+'00');g.fillStyle=gr;g.fillRect(0,0,w,h);},true),true);
    const k2=K();
    k2.box(wallM,.1,bh,bw,bd-.05,bh/2,0);k2.plane(back,bw-.1,bh-.4,bd-.11,bh/2,0,-P/2);                                  // the lit back wall (faces the alley, -x)
    for(const s of [-1,1])k2.box(wallM,bd,bh,.1,bd/2,bh/2,s*bw/2);k2.box(wallM,bd,.1,bw,bd/2,bh-.05,0);k2.box(mat('court-booth-floor','#1a0e14',{spec:.5,pow:80}),bd,.06,bw,bd/2,.03,0);
    k2.box(glassM,.04,bh-.75,bw-.1,.06,.25+(bh-.75)/2,0);for(const s of [-1,1])k2.plane(curM,.9,bh-.8,.35,.3+(bh-.8)/2,s*(bw/2-.5),-P/2);   // the glass, the curtains drawn to the sides
    k2.box(strip,.05,.04,bw-.2,.12,bh-.42,0);k2.box(frameM,.2,.25,bw,.05,.12,0);k2.plane(floorGlow,2.4,2.4,bd*.5,.08,0,0,P/2);
    const F=BOOTH_LIGHT.fill||{},fa=Math.max(0,Math.min(1,+F.amount||0));
    if(fa>0){const fh=F.color||'#ffffff',lamp=glow('court-fill-lamp-'+k,fh,.8+fa),pool=sprite('court-fill-pool-'+k,tex('court-fillpool-'+k,128,128,(g,w,h)=>{const gr=g.createRadialGradient(64,64,0,64,64,64),[r,gg,b]=[1,3,5].map(q=>parseInt(fh.slice(q,q+2),16));gr.addColorStop(0,'rgba('+r+','+gg+','+b+','+(fa*1.4).toFixed(2)+')');gr.addColorStop(1,'rgba('+r+','+gg+','+b+',0)');g.fillStyle=gr;g.fillRect(0,0,w,h);},true),true);
     const beam=sprite('court-fill-beam-'+k,tex('court-fillbeam-'+k,128,256,(g,w,h)=>{const [r,gg,b]=[1,3,5].map(q=>parseInt(fh.slice(q,q+2),16));for(let y=0;y<h;y++){const t=y/h,half=w*(.12+.38*t),a=fa*.55*(1-t*.55);const gr=g.createLinearGradient(w/2-half,0,w/2+half,0);gr.addColorStop(0,'rgba('+r+','+gg+','+b+',0)');gr.addColorStop(.5,'rgba('+r+','+gg+','+b+','+a.toFixed(3)+')');gr.addColorStop(1,'rgba('+r+','+gg+','+b+',0)');g.fillStyle=gr;g.fillRect(0,y,w,1);}},true),true);
     k2.box(lamp,.5,.03,.5,bd*.76,bh-.12,0);k2.plane(pool,1.6,1.6,bd*.55,.09,0,0,P/2);k2.plane(beam,1.8,bh-.2,bd*.76,(bh-.2)/2,0,-P/2);}   // the ceiling lamp sits behind the pole mount
    return k2.done('court-booth-'+k);});
  const shaft=mat('court-pole-shaft','#a3a4af',{spec:.88,pow:125,em:'#493038'});
  const collars=mat('court-pole-collars','#57515d',{spec:.54,pow:80,em:'#27161f'});
  const pole=K(),base=.06,ceiling=bh-.1,foot=.05,cap=.05,tessellation=low?10:18;
  pole.cyl(collars,.13,foot,0,base+foot/2,0,tessellation);
  pole.cyl(collars,.10,cap,0,ceiling-cap/2,0,tessellation);
  pole.cyl(shaft,.0225,ceiling-cap-base-foot,0,mid(base+foot,ceiling-cap),0,tessellation);
  const poleKit=pole.done('court-dance-pole');
  for(const {x,z} of WINDOW_ANCHORS)place(poleKit,x,Y,z);
  const pier=K();pier.box(frameM,bd+.1,bh+.4,pitch-bw,(bd+.1)/2-.05,(bh+.4)/2,0);const pierKit=pier.done('court-pier');
  const cx=f=>f.x+f.into*((bd+.1)/2-.05);   // the centre of the booth row's frame, set into the block
  for(const f of WINDOW_FACES)S.box(frameM,bd+.1,.4,f.z1-f.z0,cx(f),Y+bh+.2,mid(f.z0,f.z1));   // the lintel over the row
  WINDOWS.forEach((w,i)=>{place(boothKits[colours.indexOf(boothColor(i))],w.x,Y,w.z,turn(w));place(pierKit,w.x,Y,w.z+pitch/2,turn(w));if(i===0||WINDOWS[i-1].face!==w.face)place(pierKit,w.x,Y,w.z-pitch/2,turn(w));});
  // the face ends beyond the first and last window of each block
  WINDOW_FACES.forEach((f,fi)=>{const a=f.z0,b=f.z1,ws=WINDOWS.filter(w=>w.face===fi),lo=ws[0].z-pitch/2,hi=ws[ws.length-1].z+pitch/2;if(lo-a>.05)S.box(frameM,bd+.1,bh+.4,lo-a,cx(f),Y+(bh+.4)/2,mid(a,lo));if(b-hi>.05)S.box(frameM,bd+.1,bh+.4,b-hi,cx(f),Y+(bh+.4)/2,mid(hi,b));});
  // ---------- the food court ----------
  const {x0,x1,z0,z1}=PLAZA,yU=Y+U,plinth=mat('court-plinth','#2a2228',{spec:.15}),deck=mat('court-deck','#3a3438',{spec:.4,pow:60});
  // the walkway: a plinth from the ground to the deck (stalls stand at its foot), the deck on top; the flights rise as a stepped ramp
  const band=(a0,a1,b0,b1)=>{S.box(plinth,a1-a0,U-.05,b1-b0,mid(a0,a1),Y+(U-.05)/2,mid(b0,b1));S.box(deck,a1-a0,.1,b1-b0,mid(a0,a1),yU-.05,mid(b0,b1));};
  for(const [a0,a1] of [W_BAND,E_BAND]){band(a0,a1,STAIR.z1,N_BAND[0]);const n=18,run=(STAIR.z1-STAIR.z0)/n;for(let i=0;i<n;i++){const h=U*(i+1)/n;S.box(plinth,a1-a0,h,run,mid(a0,a1),Y+h/2,STAIR.z0+run*(i+.5));if(i%3===2)S.box(amber,a1-a0,.03,.05,mid(a0,a1),Y+h+.015,STAIR.z0+run*i+.03);}
   S.box(plinth,a1-a0,.02,STAIR.z0-z0+.1,mid(a0,a1),Y+.01,mid(z0,STAIR.z0));}
  band(W_BAND[0],E_BAND[1],N_BAND[0],N_BAND[1]);
  const upperBar=new B.TransformNode('quay-upper-bar',scene);upperBar.parent=parent;owned.push(upperBar);
  import('./district-service-bar.mjs').then(m=>m.mountBar(B,scene,upperBar,'low-quay',BAR.x,yU,BAR.z)).catch(e=>console.warn('[Low Quay bar]',e));
  root.VoidInteractions?.register('lq-bar-pour',()=>{if(typeof announce==='function')announce('The tap fills your glass with chilled soda.');});
  // railings on the inner edge (posts, a top rail, a glass infill) and along the flights
  const rk=K();rk.box(steel,.08,1.05,.08,0,.52,0);rk.box(steel,.06,.06,3,0,1.05,1.5);rk.box(glassM,.03,.8,2.9,0,.5,1.5);const railKit=rk.done('court-rail');
  for(let z=STAIR.z1;z<z1-.5;z+=3){place(railKit,x0-.15,yU,z);place(railKit,x1+.15,yU,z);place(railKit,W_BAND[0]+.15,yU,z);place(railKit,E_BAND[1]-.15,yU,z);}   // inner and outer edges
  for(let x=x0;x<x1;x+=3)place(railKit,x,yU,z1+.15,P/2);
  for(const xx of [x0-.15,x1+.15]){const len=Math.hypot(STAIR.z1-STAIR.z0-.6,U*(1-.6/(STAIR.z1-STAIR.z0)));const r=S.box(steel,.06,.06,len,xx,Y+U*(.5+.3/(STAIR.z1-STAIR.z0))+1.05,mid(STAIR.z0+.6,STAIR.z1),0,-Math.atan2(U*(1-.6/(STAIR.z1-STAIR.z0)),STAIR.z1-STAIR.z0-.6));}
  // the canopy: posts on both edges of each band, a frame, translucent panels, coloured lamps beneath
  const panelM=new B.StandardMaterial('lq-court-panel',scene);panelM.diffuseColor=B.Color3.FromHexString('#2a1a3a');panelM.alpha=.5;panelM.emissiveColor=B.Color3.Black();panelM.specularColor=new B.Color3(.5,.4,.6);panelM.backFaceCulling=false;owned.push(panelM);
  const lampCols=[glow('court-lamp-a','#ff5a2a',1.2),glow('court-lamp-b','#ff3fa6',1.2),glow('court-lamp-c','#9a4dff',1.1),glow('court-lamp-d','#ffae5c',1.2)];
  const ck=K();ck.box(steel,.14,3.2,.14,-BAND/2+.2,1.6,0);ck.box(steel,.14,3.4,.14,BAND/2-.2,1.7,0);ck.box(steel,BAND+.3,.12,.14,0,3.3,0,0,0,.06);ck.box(panelM,BAND+.6,.04,3.1,0,3.42,0,0,0,.06);const canopy=ck.done('court-canopy');
  const perimeterColors=root.VoidLowQuay.SIDE_LIGHT;
  const perimeter=[perimeterColors.west,perimeterColors.east].map((side,i)=>glow('court-perimeter-'+i,side.neon,1.2));
  // Continue the first-storey accent along the court-facing edge of each raised walkway.
  for(const [i,edge] of [x0,x1].entries()){
   const inside=edge+(i===0 ? .025 : -.025),length=z1-STAIR.z1;
   // Low skirting follows the court floor beneath both stairs and the north deck.
   const skirtingY=Y+.12;
   S.box(perimeter[i],.055,.055,z1-STAIR.z0,inside,skirtingY,mid(STAIR.z0,z1));
   S.box(perimeter[i],Math.abs(edge-AXIS),.055,.055,mid(edge,AXIS),skirtingY,z1-.025);
   const rise=U/18,tread=(STAIR.z1-STAIR.z0)/18;
   for(let step=0;step<18;step++){
    S.box(perimeter[i],.055,.065,tread,inside,Y+rise*(step+1)-.15,STAIR.z0+tread*(step+.5));
   }
   S.box(perimeter[i],.055,.065,length,inside,yU-.15,STAIR.z1+length/2);
   S.box(perimeter[i],Math.abs(edge-AXIS),.065,.055,mid(edge,AXIS),yU-.15,z1-.025);
  }
  const lamps=perimeter.map((m,k)=>{const lk=K();lk.box(steel,.02,.5,.02,0,3.05,0);lk.cyl(m,.16,.28,0,2.7,0,12);return lk.done('court-canopy-lamp-'+k);});
  for(let z=STAIR.z1+1;z<N_BAND[0];z+=3){place(canopy,mid(...W_BAND),yU,z,P);place(canopy,mid(...E_BAND),yU,z);place(lamps[0],mid(...W_BAND),yU,z);place(lamps[1],mid(...E_BAND),yU,z);}
  for(let x=W_BAND[0]+1.5;x<E_BAND[1]-1;x+=3){place(canopy,x,yU,mid(...N_BAND),-P/2);place(lamps[x<AXIS?0:1],x,yU,mid(...N_BAND));}
  // Both service windows face the court. The equipment and signs stay within the existing bays.
  function enamelSign(key,w,h,draw){
   const m=new B.PBRMaterial('court-'+key,scene);
   m.albedoColor=B.Color3.Black();m.metallic=0;m.roughness=1;
   m.emissiveTexture=tex(key,w,h,draw);m.emissiveColor=B.Color3.White();
   m.emissiveIntensity=low?.52:.62;m.disableLighting=true;
   owned.push(m);return m;
  }
  function tacoMark(g){
   const fill=(path,paint)=>{g.fillStyle=paint;g.fill(new Path2D(path));};
   // Side view of a tortilla folded in half. Both lips taper into the
   // same pinched ends, leaving a curved opening along the upper edge.
   g.translate(126,139);g.rotate(-.14);g.translate(-126,-139);
   const farLip='M12 169 C22 119 52 72 96 60 C112 55 119 62 132 55 C166 40 211 69 229 110 Q240 131 243 155';
   fill(farLip+' Q229 181 192 189 Q108 213 31 194 Q16 191 12 169Z','#cb9365');
   fill(farLip+' Q231 152 223 138 C196 82 152 69 120 77 C73 78 35 124 12 169Z','#ffe7bc');
   const rose=g.createLinearGradient(0,69,8,159);
   rose.addColorStop(0,'#ffc4d4');rose.addColorStop(.47,'#e797b1');rose.addColorStop(.8,'#b96889');rose.addColorStop(1,'#f8bed0');
   fill('M15 168 C35 125 65 88 99 77 C117 71 124 76 139 68 C167 58 207 83 227 121 Q239 142 242 155 Q232 151 221 133 C199 110 178 99 155 97 C132 97 122 110 102 107 C66 107 39 141 15 168Z',rose);
   fill('M47 120 Q51 103 61 103 Q68 91 76 97 Q80 87 89 91 L95 99 Q66 108 47 120Z','#739451');
   fill('M177 82 Q186 72 196 85 L200 96Z','#cd684c');
   const tortilla=g.createLinearGradient(0,93,7,202);
   tortilla.addColorStop(0,'#ffedcd');tortilla.addColorStop(.55,'#edcc9d');tortilla.addColorStop(1,'#c38c5e');
   const nearLip='M14 169 C42 137 64 107 99 104 C121 105 132 93 153 93 C185 90 210 109 226 131 Q237 145 242 154';
   fill(nearLip+' Q245 184 220 191 C177 203 87 209 40 197 Q16 193 14 169Z',tortilla);
   g.strokeStyle='#fff0d4';g.lineWidth=4;g.lineCap='round';g.stroke(new Path2D(nearLip));
   fill('M218 187 Q231 176 234 157 Q244 175 229 186Z','#ba8058');
   for(const [x,y,r] of [[38,169,3],[64,149,5],[84,177,4],[98,126,3],[126,157,5],[139,181,3],[162,116,4],[178,160,3],[203,139,4],[212,174,3]]){
    g.fillStyle='#cd9d70';g.beginPath();g.ellipse(x,y,r*1.55,r*.68,-.35,0,P*2);g.fill();
   }
  }
  function grillMark(g){
   g.translate(128,128);g.rotate(-.52);
   function bunHalf(y){
    const crust=g.createRadialGradient(-17,y-8,4,0,y,84);
    crust.addColorStop(0,'#ffdf9f');crust.addColorStop(.74,'#eabd80');crust.addColorStop(1,'#bf8054');
    g.fillStyle=crust;g.beginPath();g.ellipse(0,y,93,33,0,0,P*2);g.fill();
    g.fillStyle='#ffdfad';
    for(const x of [-46,-17,15,48]){g.beginPath();g.ellipse(x,y-11+3*Math.cos(x),3.6,1.5,-.32,0,P*2);g.fill();}
   }
   bunHalf(-23);
   g.fillStyle='#ad462e';g.beginPath();g.roundRect(-105,-17,210,36,18);g.fill();
   bunHalf(25);
   g.strokeStyle='#ffbf52';g.lineWidth=5;g.lineCap='round';g.beginPath();
   g.moveTo(-87,2);for(let i=0;i<6;i++){const x=-87+i*29;g.bezierCurveTo(x+9,-16,x+19,17,x+29,2);}g.stroke();
  }
  // Each printed spread occupies a physical, gasketed menu cabinet. The
  // catalog remains authoritative. Only the centre dish is on this shift.
  const prints=[];
  const dayOfService=()=>typeof state==='object'&&state&&root.VoidClock?.now?.(state)?.day||1;
  let nextPrint=0;
  function updatePrint(time,walker){
   if(time<nextPrint||!walker||Math.abs(walker.z-440)>78)return;
   const day=dayOfService();
   const entry=prints.find(p=>p.day!==day);
   nextPrint=time+(entry ? .2 : 2);
   if(entry){
    entry.day=day;
    const g=entry.texture.getContext();
    g.save();entry.draw(g,1408,608);g.restore();entry.texture.update();
   }
  }
  function spread(st,poster){
   const west=st.side==='west',accent=west?'#75dafa':'#ff82ae',paper='#fff0ce';
   const draw=(g,w,h)=>{
    const day=dayOfService(),special=printedSpecial(st.side,day);
    const rows=west?[
     ['The Long Haul','Smoked link, charred onions, mustard',12],
     ['The Midnight Melt','Beef, sharp cheddar, pepper relish',15],
     ['Dockside Double','Twin patties, pickles, black garlic',18],
     special
    ]:[
     ['Sweet Heat','Roast squash, mango, smoked chilli',11],
     ['The Messy One','Pulled beef, crema, lime pickle',14],
     ['Double Stuffed','Two tortillas, black beans, brisket',16],
     special
    ];
    const extras=west?[
     ['The Full Package','Footlong, skin-on fries, cola',18],
     ['After Hours Combo','Midnight Melt, hot rings, malt',21],
     ['Cut Loose','Garlic fries  4    /    extra meat  5',null],
     ['Cold start','Black cherry cola  3    /    malt  5',null]
    ]:[
     ['Sugar & Spice','Two Sweet Heat tacos, hibiscus ice',22],
     ['Late Night Special','Loaded taco, nachos, soda',18],
     ['Forbidden Salsa','Chilli oil  2    /    salsa verde  3',null],
     ['Cool it down','Lime soda  3    /    hibiscus ice  4',null]
    ];
     const text=(v,x,y,font,color=paper,limit=900,align='left')=>{
      g.font=font;g.fillStyle=color;g.textAlign=align;g.fillText(v,x,y,limit);
     };
     g.fillStyle=west?'#07182a':'#28101c';g.fillRect(0,0,w,h);
     g.strokeStyle=accent;g.lineWidth=4;g.strokeRect(12,12,w-24,h-24);
     g.fillStyle=west?'#143d59':'#661637';g.fillRect(25,25,347,h-50);
     text(st.name.toUpperCase(),198,87,'900 38px Arial',paper,305,'center');
     g.save();g.translate(51,112);g.scale(1.15,1.15);
     if(west)grillMark(g);else tacoMark(g);g.restore();
     text(poster?'NIGHT SHIFT':'★  DAY  '+String(day).padStart(2,'0'),198,433,'bold 34px Arial',accent,312,'center');
     text(west?'BAY  01':'BAY  02',198,507,'bold 62px monospace',paper,315,'center');
     text('LOW QUAY   /   STALE',198,553,'bold 23px monospace',paper,312,'center');
     text(poster?'COMBOS  +  EXTRAS':'HOUSE SPECIALS',409,79,'900 57px Arial',accent,664);
     text('CREDITS',1351,74,'bold 27px monospace',paper,170,'right');
     (poster?extras:rows).forEach(([title,details,price],j)=>{
      const y=146+j*103;
      g.fillStyle=west?'#284357':'#643048';g.fillRect(410,y-47,941,2);
      text(!poster&&j===3?'★  '+title:title,410,y,'bold 46px Arial',!poster&&j===3?accent:paper,744);
      text(details,412,y+39,'34px Arial','#d6d6dc',912);
      if(price)text(price+' CR',1350,y+8,'bold 43px monospace',accent,180,'right');
     });
     text('PREVIEW   /   OFF SHIFT',409,562,'bold 27px monospace',accent,358);
     text(poster?(west?'Size matters on a split shift.':'Extra sauce? Just ask.'):special[3],1354,562,'italic bold 34px Georgia',paper,535,'right');
   };
   const panel=enamelSign(st.id+(poster?'-specials':'-menu'),1408,608,draw);
   if(!poster)prints.push({texture:panel.emissiveTexture,draw,day:dayOfService()});
   return panel;
  }
  // Install a complete replacement only when the packed geometry is ready.
  // The lightweight service shells and the signs work even on a failed request.
  const deliveries=[];
  function appliance(key,locations,fallback,printed,priority){
   const assets=root.VoidAssets,id='quay:'+key;
   if(fallback.length)for(const p of locations)place(fallback,p.x,Y,p.z,p.yaw||0);
   if(!assets?.requestModel||!assets.onLoaded||!assets.container)return;
   function install(){
    if(parent.isDisposed()||scene.isDisposed)return;
    const container=assets.container(id),source=container?.meshes.find(m=>m.getTotalVertices()>0);
    if(!source)return;
    if(!source.material?.metadata?.court){
     const m=new B.PBRMaterial(id+'-finish',scene);
     m.metadata={court:true};m.metallic=.14;m.roughness=.59;m.albedoColor=B.Color3.White().scale(low?.88:1.14);
     m.usePhysicalLightFalloff=false;m.maxSimultaneousLights=8;
     m.emissiveColor=B.Color3.Black();container.materials.push(m);
     source.material=m;source.useVertexColors=true;source.hasVertexAlpha=false;
    }
    const nodes=[];
    for(const p of locations){
     const node=assets.instance(id,parent);
     if(!node){for(const n of nodes)n.dispose();return;}
     node.position.set(p.x,Y,p.z);node.rotation.y=p.yaw||0;
     node.getChildMeshes().forEach(m=>{m.isPickable=false;});
     nodes.push(node);
    }
    // Keep fallback ownership with the court. The pad visibility pass can
    // re-enable instances, so hide them independently of their enabled flag.
    if(printed)for(const p of locations)place(printed,p.x,Y,p.z,p.yaw);
    for(const m of fallback)for(const i of m.instances)i.isVisible=false;
   }
   if(assets.container(id)){install();return;}
   deliveries.push(()=>{
    if(assets.container(id)){install();return;}
    const stop=assets.onLoaded((k,ok)=>{if(k===id){stop();if(ok)install();}});
    parent.onDisposeObservable.addOnce(stop);
    assets.requestModel(id,{src:'assets/models/low-quay/'+key+'.glb'},scene,priority);
   });
  }
  for(const st of STANDS){
   const west=st.side==='west',s=K(),shell=K();
   const skin=mat(st.id+'-skin',west?'#112334':'#38172a',{spec:.095});
   const light=glow(st.id+'-worklamp',west?'#aadfff':'#ffe7b2',1.08);
   const neon=glow(st.id+'-neon',st.color,1.22);
   const nameplate=enamelSign(st.id+'-brand',1280,288,(g,w,h)=>{
    g.fillStyle=west?'#0c2d47':'#5c1638';g.fillRect(0,0,w,h);
    g.save();g.translate(18,14);
    if(west)grillMark(g);else tacoMark(g);g.restore();
    g.textAlign='center';g.fillStyle=west?'#cdf6ff':'#ffeed6';
    g.font=west?'900 108px Arial':'italic bold 146px Georgia';
    g.fillText(west?st.name.toUpperCase():st.name,755,151,975);
    g.fillStyle=west?'#83d5ff':'#ff9dba';g.font='bold 47px Arial';
    g.fillText(west?'Built for big appetites.':'Come hungry. Leave satisfied.',756,232,959);
   });
   const offer=enamelSign(st.id+'-order',1024,212,(g,w,h)=>{
    g.fillStyle=west?'#11314a':'#541b34';g.fillRect(0,0,w,h);
    g.fillStyle=west?'#73dfff':'#ff91b4';g.font='bold 37px monospace';
    g.fillText('NOW SERVING   /   ORDER HERE',32,60);
    g.fillStyle='#fff4db';g.font='bold 80px Arial';g.fillText(st.dish,30,158,694);
    g.textAlign='right';g.fillText(st.price+' CR',994,158,234);
   });
   s.plane(nameplate,2.985,.665,0,2.956,.67,P);
   const sleeves=K(),stamp=mat(st.id+'-wrap','#ffffff',{spec:.12});
   stamp.diffuseTexture=tex(st.id+'-print',192,192,g=>{
    g.fillStyle=west?'#11314a':'#781238';g.fillRect(0,0,192,192);
    g.textAlign='center';g.fillStyle='#fff2c9';g.font='900 112px Arial';g.fillText(west?'BB':'TS',96,133,171);
   });
   for(const side of [-1,1])for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++)
    sleeves.plane(stamp,.073,.073,side*3.16+j*.94+k*.224,1.107,.597,P);
   s.plane(offer,2.46,.51,0,.54,.79,P);
   s.box(light,2.89,.041,.07,0,2.423,.56);
   s.box(neon,3.09,.046,.075,0,2.554,.662);
   for(const side of [-1,1]){
    const x=3.16*side;
    s.plane(spread(st,side<0),2.65,1.145,x,1.97,.471,P);
    s.box(neon,2.96,.037,.07,x,2.671,.655);
    // Printed takeaway sleeves share a single label material per stand.
    s.box(light,2.45,.027,.04,x,1.365,.369);
    s.box(neon,2.22,.031,.03,x,.925,.766);
    shell.box(skin,2.78,1.24,.16,x,1.96,.36);
   }
   shell.box(skin,9.54,1,.64,0,.50,.39);
   // Reuse just two shell materials for the worktop and the recessed
   // grill. They remain usable if a request times out on the approach.
   const iron=mat('counter-iron','#24262a',{spec:.13,pow:20}),grill=west?-.68:.57;
   shell.box(iron,9.58,.071,.83,0,.974,.3);
   shell.box(skin,1.41,.083,.61,grill,1.051,.296);
   for(let i=-6;i<=6;i++)shell.box(iron,.03,.024,.55,grill+i*.099,1.104,.296);
   for(const sign of [-1,1]){
    shell.box(iron,.044,.078,.58,grill+sign*.68,1.124,.296);
    shell.box(iron,.82,.036,.29,sign*.83,1.026,-.035);
    shell.box(iron,2.83,.082,.145,sign*3.16,1.058,.42);
   }
   for(let i=0;i<8;i++)shell.box(iron,2.64,.04,.048,0,1.74+i*.071,-.592);
   shell.box(skin,9.54,2.56,.12,0,1.28,-.67);
   shell.box(skin,9.56,.16,1.34,0,2.57,-.028);
   shell.box(skin,3.11,.75,.36,0,2.95,.45);
   for(const x of [-4.64,-1.55,1.55,4.64])shell.box(iron,.12,1.7,.13,x,1.8,.55);
   place(s.done('court-brand-'+st.side),st.x,Y,st.z,st.yaw);
   appliance(west?'buns':'socket',[st],shell.done('court-stall-'+st.side),sleeves.done('court-print-'+st.side),'foreground');
  }
  // shared tables: a long table with six stools
  const tk=K();tk.box(mat('court-table','#2a1e1a',{spec:.3}),1,.06,3.2,0,.76,0);for(const sz of [-1.3,1.3])tk.box(steel,.8,.72,.06,0,.37,sz);for(const sx of [-.85,.85])for(const sz of [-1.1,0,1.1]){tk.cyl(mat('court-seat','#382733',{spec:.25}),.29,.11,sx,.48,sz,12);tk.cyl(steel,.03,.46,sx,.23,sz,6);}const tableKit=tk.done('court-table');
  const dividers=STANDS.map(st=>{
   const kit=K(),shell=mat('court-divider','#17212a',{spec:.38}),lip=glow(st.id+'-booth-strip',st.color,.8);
   for(let i=1;i<boothArc.length;i++){
    const a=boothArc[i-1],b=boothArc[i],dx=b.x-a.x,dz=b.z-a.z;
    const x=(a.x+b.x)/2,z=(a.z+b.z)/2,len=Math.hypot(dx,dz)+.015,yaw=Math.atan2(-dz,dx);
    kit.box(shell,len,1.32,.13,x,.66,z,yaw);
    kit.box(lip,len,.025,.15,x,1.29,z,yaw);
    kit.box(shell,len,.04,.17,x,1.34,z,yaw);
   }
   return kit.done('court-divider-'+st.side);
  });
  appliance('mess',TABLES,tableKit);
  TABLES.forEach(t=>{
   place(dividers[t.x<AXIS?0:1],t.x,Y,t.z,boothOpening(t)>0?0:P);
  });
  // Quayside pavers are neutral in daylight. Dark damp patches lower the
  // roughness. Only fixtures supply the blue and rose reflections.
  let seed=107;
  const sample=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const stains=Array.from({length:22},()=>[sample()*512,sample()*512,14+sample()*87,6+sample()*27]);
  function paving(rough){
   return tex('salt-pavers-'+rough,512,512,(g,w,h)=>{
    g.fillStyle=rough?'#00fa00':'#282830';g.fillRect(0,0,w,h);
    for(let j=0;j<8;j++)for(let k=-1;k<4;k++){
     const x=k*128+(j%2)*64,y=j*64,v=103+Math.floor(sample()*28);
     g.fillStyle=rough?'#00dc00':'#a6a59d';g.fillRect(x+1,y+1,126,62);
     g.fillStyle=rough?'#00cc00':'rgb('+v+','+v+','+(v+6)+')';g.fillRect(x+2,y+2,125,61);
     if(k===1&&j%4===0){
      for(let l=0;l<13;l++){g.fillStyle=rough?'#00e600':'#303136';g.fillRect(x+8+l*9,y+7,5,49);}
     }
    }
    for(const [x,y,a,b] of stains)for(const dx of [-512,0,512])for(const dy of [-512,0,512]){
     g.save();g.translate(x+dx,y+dy);g.scale(a,b);
     const t=g.createRadialGradient(0,0,.28,0,0,1);
     t.addColorStop(0,rough?'rgba(0,75,0,.91)':'rgba(12,14,19,.30)');t.addColorStop(1,'rgba(0,0,0,0)');
     g.fillStyle=t;g.fillRect(-1,-1,2,2);g.restore();
    }
    for(let j=0;j<12000;j++){g.fillStyle=j%2?'rgba(255,255,255,.14)':'rgba(0,0,0,.12)';g.fillRect(sample()*w,sample()*h,2,1);}
   });
  }
  const pavingM=new B.PBRMaterial('lq-paving',scene);owned.push(pavingM);
  pavingM.albedoTexture=paving(false);pavingM.metallicTexture=paving(true);pavingM.metallicTexture.gammaSpace=false;
  for(const t of [pavingM.albedoTexture,pavingM.metallicTexture]){t.wrapU=t.wrapV=B.Texture.WRAP_ADDRESSMODE;t.uScale=9;t.vScale=8;t.anisotropicFilteringLevel=4;}
  pavingM.metallic=0;pavingM.roughness=1;pavingM.useRoughnessFromMetallicTextureAlpha=false;
  pavingM.useRoughnessFromMetallicTextureGreen=true;pavingM.usePhysicalLightFalloff=false;pavingM.maxSimultaneousLights=8;
  const pavingMesh=B.MeshBuilder.CreateGround('lq-salt-court',{width:x1-x0,height:z1-z0},scene);
  pavingMesh.position.set(AXIS,Y+.012,mid(z0,z1));pavingMesh.parent=parent;pavingMesh.material=pavingM;pavingMesh.isPickable=false;
  // Repeated utility bays under the gallery, clear of the two service windows.
  const vaults=[];
  for(let x=x0+2;x<x1;x+=4){
   vaults.push({x,z:z1,yaw:P});
   S.box(x<AXIS?perimeter[0]:perimeter[1],1.44,.038,.05,x,Y+3.36,z1-.136);
  }
  for(const [x,yaw] of [[x0,P/2],[x1,-P/2]])for(const z of [431,447,451])vaults.push({x,z,yaw});
  appliance('pier',vaults,[]);
  // Soft foot shadows share a single material and draw with the static kit.
  const contact=mat('court-contact','#000000',{alpha:.77,spec:0});
  contact.diffuseTexture=tex('court-shadow',128,128,(g,w,h)=>{
   const grad=g.createRadialGradient(64,64,2,64,64,64);
   grad.addColorStop(0,'#000');grad.addColorStop(.52,'rgba(0,0,0,.72)');grad.addColorStop(1,'transparent');
   g.fillStyle=grad;g.fillRect(0,0,w,h);
  },true);
  contact.useAlphaFromDiffuseTexture=true;contact.disableLighting=true;
  for(const {x,z} of TABLES){
   S.plane(contact,2.25,5,x,Y+.022,z,0,P/2);
   for(const dx of [-.85,.85])for(const dz of [-1.1,0,1.1])
    S.plane(contact,.86,.86,x+dx,Y+.024,z+dz,0,P/2);
  }
  // hanging lanterns on cables across the court (one built lantern per colour, instanced)
  const lan=lampCols.map((m,k)=>{const l=K();l.cyl(m,.22,.42,0,0,0,10);l.cyl(dark,.24,.05,0,.23,0,10);l.cyl(dark,.24,.05,0,-.23,0,10);return l.done('court-lantern-'+k);});
  for(let r=0;r<5;r++){const z=PLAZA.z0+6+r*7.4;S.box(dark,x1-x0,.02,.02,mid(x0,x1),Y+5.2,z);for(let x=x0+2;x<x1-1;x+=3.2){const sag=Math.sin((x-x0)/(x1-x0)*P);place(lan[(r+Math.round(x))%4&3],x,Y+4.95-sag*.9,z);}}
  // steam over the cookers: soft sprites that rise and fade in a loop
  const steamTex=tex('court-steam',64,64,(g,w,h)=>{const gr=g.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(200,170,190,.32)');gr.addColorStop(1,'rgba(200,170,190,0)');g.fillStyle=gr;g.fillRect(0,0,w,h);},true),steamM=sprite('court-steam',steamTex,false);steamM.alpha=.8;
  const puffs=[];if(!low)STALLS.forEach((st,i)=>{const cx=st.x+Math.cos(st.yaw)*st.prepX+Math.sin(st.yaw)*.15,cz=st.z-Math.sin(st.yaw)*st.prepX+Math.cos(st.yaw)*.15;for(let k=0;k<3;k++){const p=B.MeshBuilder.CreatePlane('lq-court-steam',{size:.9},scene);p.material=steamM;p.billboardMode=B.Mesh.BILLBOARDMODE_ALL;p.parent=parent;p.isPickable=false;owned.push(p);puffs.push({p,x:cx,z:cz,ph:k/3+i*.13});}});
  S.done('court-static').forEach(m=>{m.isVisible=true;});   // the merged static parts are drawn (kits are hidden instancing sources)
  const cherry=root.VoidCherryByte?.create(c,api);
  const seating=Seating(),diners=stageDiners(c,seating),cooks=stageCooks(c),dancers=stageWindowDancers(c),visitors=stageVisitors(c),patrons=stagePatrons(c,seating,()=>visitors.people);
  // api.live: the court that is running now (who sits where, where the patrons and visitors are): for checks and tests
  return api.live={seating,get patrons(){return patrons.people;},get visitors(){return visitors.people;},tick(time,walker){
   updatePrint(time,walker);
   // Stream a single kit per frame on the city approach, outside the pad's loading budget.
   if(deliveries.length&&walker?.z>195)deliveries.shift()();
   cherry?.tick(time,walker);diners.tick(time,walker);cooks.tick(time,walker);dancers.tick(walker);visitors.tick(time,walker);patrons.tick(time,walker);const t=time||0;for(const f of puffs){const u=(t*.25+f.ph)%1;f.p.position.set(f.x+Math.sin(u*6+f.ph*9)*.15,Y+1.24+u*1.13,f.z);f.p.scaling.setAll(.6+u*1.6);f.p.visibility=Math.sin(u*P)*.53;}},dispose(){cherry?.dispose();diners.dispose();cooks.dispose();visitors.dispose();dancers.dispose();patrons.dispose();}};
 };
 root.VoidLowQuayCourt=api;
})(globalThis);
