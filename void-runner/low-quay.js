/* LOW QUAY (Stale System; the owner's request, 27 Nov 2026; concept image docs/development/universe-graphics/lowquay-reference.png). Always night.
   A landing pad raised on concrete viaduct piers over dark water, six ship berths with a terminal at each, a small high-speed rail station on the pad, a long viaduct with
   the rail line to a security vestibule and a tunnel, and a mostly pedestrian quay city with a separate freight apron reached only by the train.
   It is a planet-style landing area (the same slot as The Nexus in planets.js): VoidPlanets.layout / build are wrapped for the id 'low-quay', so dock() (homeworld-scenes.js)
   walks into 'planet-low-quay'. Nothing from NeoChinatown (earth) is used. Text on signs is the owner's (LOW QUAY, LOW QUAY LANDING, HIGH-SPEED RAIL); the rest is generic and PROPOSED.
   Repetition is the budget: one pier, one deck segment, one rail segment, one pole, one lamp ... each built once and instanced along the line. Pure data and rules are at the top
   (Node-testable); the Babylon build is below. */
(function(root){
 'use strict';
 const node=typeof module!=='undefined'&&module.exports;
 const tunnels=node?require('./quay-rail-underpass.js'):root.VoidRailUnderpass;
 const ramps=node?require('./quay-boarding-ramps.js'):root.VoidBoardingRamps;
 const RAIL_CAB_ID='lowquay:rail-cab',RAIL_CAB_SRC='assets/models/low-quay/high-speed-rail-cab.glb';
 const ID='low-quay',TERMINAL_ID='lowquay:terminal',TERMINAL_SRC='assets/models/low-quay/quay-terminal.glb';
 // ---- the layout (metres; +z runs from the pad to the city; the water is at WY, the tarmac at 0) ----
 const FACADE_ID='lowquay:plugplay-facade',FACADE_SRC='assets/models/low-quay/plugplay-facade.glb';
 const WY=-9,SEG=24,CX=9,TRACKS=[6,12],CITY_Y=8.6,STAIRS=[300,318];   // the quay city stands on a terrace CITY_Y above the viaduct; the subway station is under it
 const Z={padA:-452,padB:-376,stA:-376,stB:-330,vestA:152,vestB:166,tunB:247,hallA:248,hallB:300,cityB:476};
 const YARD={x0:-144,x1:-73,z0:324,z1:472},EAST_EDGE=90,BOUNDS=[-YARD.x0,476],SPAWN=[0,1.7,-423];
 // Six berths: two rows of three. The player's ship stands where the pad's existing landing spot is (the first berth of the front row, centre column).
 const BERTHS=[[-26,-437],[-4,-437],[18,-437],[-26,-409],[-4,-409],[18,-409]],HOME_BERTH=1,PARKED=[0,4,5];
 const TERMINAL_AT=BERTHS.map(([x,z])=>({x:x+9.7,z:z-6}));
 /* THE QUAY CITY (redesign, the owner's concept map of 28 Nov 2026: docs/development/universe-graphics/lowquay-city-concept.png). North = +z. Pedestrian only.
    - The MAIN WALK runs straight north from the top of the station stairs (x -14..0, the stairs' own width), over the south FOOTBRIDGE, through the core blocks and into the
      food court (low-quay-court.js). Its centre line AXIS (x -7) is the mirror line of the core: every core block and opening on the west is the east one reflected.
    - Three ROWS of core blocks either side of the walk, 4 m cross alleys between the rows. In each row an INNER block on the walk and an OUTER block, with a narrow SIDE
      PASSAGE (4 m) between them; the inner blocks' widths differ row to row, so the side passages are staggered (they never line up from one row to the next).
      The dancer windows are on the inner blocks' faces along the side passages (low-quay-court.js WINDOWS); none on the main walk.
    - The middle row's outer blocks are the two nightclubs: PLUG & PLAY on the east (pink), its mirror image on the west (blue) (low-quay-club.js VENUES), each entered from
      its side passage. The south row's outer blocks each hold one empty recessed alcove, "Unidentified Store" (STORES), opening onto the canal path.
    - The CANAL rings the core on all four sides (CANAL outer/inner rectangles, a 4 m path inside it), with the wide footbridge on the main walk at the south and a bridge on
      the west (to the West Quay strip of blocks) and on the east (to the east bank), both level with the cross alley between the south and middle rows.
    Light strips: thin blue strips at the top of the first storey on the west buildings, pink on the east (low-quay-city.js; emissive, no extra lights). */
 const SIDE_LIGHT={west:{neon:'#3188ff',wash:'#2873ff'},east:{neon:'#ff247c',wash:'#f52a78'}};
 const AXIS=-7,WALK={x0:-14,x1:0},PASSAGE=4,CORE_HALF=43,mirrorX=x=>2*AXIS-x;
 const ROWS=[{id:'south',z0:336,z1:358,inner:8,innerH:26,outerH:34},{id:'middle',z0:362,z1:388,inner:14,innerH:48,outerH:44},{id:'north',z0:392,z1:414,inner:10,innerH:52,outerH:42}];   // inner: the inner block's width from the walk (m)
 const CANAL={outer:[-64,50,322,474.5],inner:[-54,40,332,464.5]},BRIDGES={south:[WALK.x0,WALK.x1,322,332],west:[-64,-54,356,364],east:[40,50,356,364]};
 // Split at deck edges and bridge mouths, including the last partial rail.
 function canalRailSpans(start,end,openings=[]){
  const spans=[];let cursor=start;
  function fill(to){while(cursor<to){const next=Math.min(cursor+4,to);spans.push([cursor,next]);cursor=next;}}
  for(const [lo,hi] of openings.slice().sort((a,b)=>a[0]-b[0])){
   if(hi<=cursor||lo>=end)continue;
   fill(Math.max(cursor,lo));cursor=Math.min(end,Math.max(cursor,hi));
  }
  fill(end);return spans;
 }
 const edgeE=AXIS+CORE_HALF;   // the core's east edge (x 36); the west edge is its mirror (x -50)
 const EAST_CORE=[...ROWS.flatMap(r=>{const xi=WALK.x1+r.inner;return [[WALK.x1,xi,r.z0,r.z1,r.innerH],[xi+PASSAGE,edgeE,r.z0,r.z1,r.outerH]];}),[21,edgeE,416,460.5,56]];   // the last: beside the food court
 const mirrorBlock=([x0,x1,z0,z1,h])=>[mirrorX(x1),mirrorX(x0),z0,z1,h];
 const CORE_BLOCKS=[...EAST_CORE,...EAST_CORE.map(mirrorBlock)];
 // Unidentified Store: one empty recessed alcove in each south outer block, opening south onto the canal path (the owner: "leave it empty"). [x0,x1,z0,z1], walkable.
 const STORES=[{id:'low-quay-store-east',side:'east',rect:[28,32,ROWS[0].z0,ROWS[0].z0+3.5]}].flatMap(s=>[{...s,id:'low-quay-store-west',side:'west',rect:[mirrorX(s.rect[1]),mirrorX(s.rect[0]),s.rect[2],s.rect[3]]},s]).map(s=>({...s,name:'Unidentified Store',h:4}));
 const WAREHOUSES=[[324,352],[368,384],[388,424],[428,472]].map(([z0,z1],i)=>({
  id:'low-quay-warehouse-'+(i+1),name:'Warehouse '+String(i+1).padStart(2,'0'),x0:-90,x1:-70,z0,z1,dock:(z0+z1)/2,h:i%2?9:10
 }));
 const receiver={id:'warehouse-receiver',model:'npc-upload-362b715d3dd4e0a4bfc454fe9bee3b64',
  x:WAREHOUSES[0].x1-3,z:WAREHOUSES[0].dock+1.5};
 const warehouseParts=w=>{
  const {x0,x1,z0,z1,dock,h}=w,parts=[];
  const wall=(x,z,w,d,height=h,y=height/2)=>parts.push({x,z,w,d,h:height,y});
  wall((x0+x1)/2,z0+.25,x1-x0,.5);wall((x0+x1)/2,z1-.25,x1-x0,.5);
  for(const [x,gap,height] of [[x0+.25,2.65,4.5],[x1-.25,1.12,2.84]]){
   wall(x,(z0+dock-gap)/2,.5,dock-gap-z0);
   wall(x,(z1+dock+gap)/2,.5,z1-dock-gap);
   wall(x,dock,.5,gap*2,h-height,height+(h-height)/2);
  }
  return parts;
 };
 // Stock inside each warehouse (the owner, 7 Dec 2026: "There should be pallets of things inside the warehouses"): rows of steel pallet racks across the floor,
 // three levels each, loaded with pallets. The aisle from the freight door to the walkers' door (both on the dock line) stays clear, and so does the receiver's spot.
 // Same list for collision (solids) and drawing (low-quay-city.js). Loads are picked by a fixed hash, so every visit looks the same.
 const RACK={depth:1.1,aisle:3.2,clear:4.3,end:1.4,bay:1.45,levels:[0,1.7,3.4],top:5,loads:['carton','wrap','crate','drum','wrap','carton']};
 const warehouseStock=w=>{const {x0,x1,z0,z1,dock}=w,racks=[],pallets=[];let seed=Math.imul(w.z0+7,2654435761)>>>0;
  const rnd=()=>{seed^=seed<<13;seed>>>=0;seed^=seed>>>17;seed^=seed<<5;seed>>>=0;return seed/4294967296;};
  const ax0=x0+RACK.end,ax1=x1-RACK.end;
  for(const [a,b,dir] of [[z0+.5,dock-RACK.clear,1],[dock+RACK.clear,z1-.5,-1]]){   // fill from the end wall toward the aisle: rack against the wall, then aisle, rack, ...
   for(let z=dir>0?a+RACK.depth/2:b-RACK.depth/2;dir>0?z+RACK.depth/2<=b:z-RACK.depth/2>=a;z+=dir*(RACK.depth+RACK.aisle))racks.push({x0:ax0,x1:ax1,z,depth:RACK.depth});}
  racks.forEach((r,ri)=>{const n=Math.floor((r.x1-r.x0)/RACK.bay);for(let i=0;i<n;i++){const x=r.x0+(i+.5)*(r.x1-r.x0)/n;
   RACK.levels.forEach((y,li)=>{if(rnd()<(li?.28:.16))return;const kind=RACK.loads[Math.floor(rnd()*RACK.loads.length)];pallets.push({x,z:r.z,y,kind,h:kind==='drum'?.95:.75+rnd()*.55,rack:ri});});}});
  return {racks,pallets};};
 const FREIGHT_STORE={id:'low-quay-freight-store',name:'Reserved storefront',x0:-88,x1:-76,z0:354,z1:359,h:3.8};
 const storeParts=()=>{
  const {x0,x1,z0,z1,h}=FREIGHT_STORE;
  return [{x:x0+.15,z:(z0+z1)/2,w:.3,d:z1-z0,h,y:h/2},
   ...[z0+.15,z1-.15].map(z=>({x:(x0+x1)/2,z,w:x1-x0,d:.3,h,y:h/2}))];
 };
 const rigSpots=()=>WAREHOUSES.map(w=>({x:-102,z:w.dock,yaw:-Math.PI/2}));
 const yardBounds=(x,z,r=0)=>x-r>=YARD.x0&&x+r<=YARD.x1&&z-r>=YARD.z0&&z+r<=YARD.z1;
 const BLOCKS=[...CORE_BLOCKS,...WAREHOUSES.map(w=>[w.x0,w.x1,w.z0,w.z1,w.h]),
  [56,90,324,352,30],[56,90,368,400,36],[56,90,404,436,34],[56,90,440,472,40],             // the east bank, outside the canal
  [30,62,300,318,18]];                                                                       // on the station roof, east of the stairwell
 // Original cross-alley addresses and two main-walk addresses on each inner block.
 const APARTMENT_DOORS=ROWS.flatMap((row,i)=>['west','east'].flatMap(side=>{
  const west=side==='west',street=row.id+'-quay',style=['normal','rundown','luxury'][i];
  function address(number,x,z,n,ry){
   return {id:'apt-low-quay-'+number,street,side,quarter:'low-quay',scene:'planet-low-quay',
    style,number,x,z,n,ry,front:[x-n[0]*1.25,z-n[1]*1.25],name:'No. '+number+', Low Quay '+(west?'West':'East')};
  }
  const x=west?WALK.x0:WALK.x1,nx=west?-1:1;
  return [address(101+i*2+Number(west),west?mirrorX(row.inner/2):row.inner/2,row.z0,[0,1],0),
   ...[.25,.75].map((fraction,entrance)=>address(107+i*4+entrance*2+Number(west),x,row.z0+(row.z1-row.z0)*fraction,[nx,0],nx*Math.PI/2))];
 }));
 const CONTAINERS=[[-35,-383],[-28,-383],[-35,-389],[28,-383],[34,-383],[34,-388],[-36,-444],[-36,-450]];
 const TOWERS=[[33,-398],[-36,-440]];
 const solids=()=>{const S=[],W=(id,x0,x1,z0,z1,h=6)=>S.push({id,position:[(x0+x1)/2,h/2,(z0+z1)/2],size:[x1-x0,h,z1-z0]});
  function trackEdge(id,right,start,end,lanes){
   let z=start;
   for(const l of lanes){
    const a=l.z-l.width/2,b=l.z+l.width/2;
    W(id+'-'+a,3.5,right,z,a);W(id+'-sill-'+a,l.x,right,a,b);z=b;
   }
   W(id+'-end',3.5,right,z,end);
  }
  // the pad's sides, the station and the line (the player never reaches the water or the tracks)
  W('pad-w',-64,-40,Z.padA,Z.padB);W('pad-e',40,64,Z.padA,Z.padB);W('st-w',-64,-16,Z.padB,Z.stB);trackEdge('st-tracks',64,Z.padB,Z.stB,[ramps.pad]);
  W('station',-16,-6,-372,-338,7);W('causeway',-64,64,Z.stB,Z.hallA);
  // berth terminals, containers and the floodlight towers
  TERMINAL_AT.forEach((t,i)=>W('terminal-'+i,t.x-.5,t.x+.5,t.z-.5,t.z+.5,1.2));
  CONTAINERS.forEach(([x,z],i)=>W('container-'+i,x-3,x+3,z-1.2,z+1.2,2.6));TOWERS.forEach(([x,z],i)=>W('tower-'+i,x-.8,x+.8,z-.8,z+.8,20));
  // the city hall (arrival station), then the water either side and the canal
  W('hall-w',-18,-16,Z.hallA,Z.hallB,7);W('hall-front',-18,3.5,Z.hallA-1,Z.hallA+1,7);trackEdge('hall-tracks',18.5,Z.hallA,Z.hallB,[ramps.city]);W('hall-e',18.5,19.5,Z.hallA,Z.hallB,7);
  W('hall-back-w',-18,-14,Z.hallB-1,STAIRS[1],7);W('hall-back-e',0,3.5,Z.hallB-1,STAIRS[1],7);W('terrace-w',-30,-18,Z.hallA,Z.hallB);W('hall-mid',3.5,19.5,Z.hallB,STAIRS[1]);
  W('quay-edge-w',-64,-18,STAIRS[0],STAIRS[1]);W('quay-edge-e',19.5,64,STAIRS[0],STAIRS[1]);   // the city level ends at the stairwell: no walking off the terrace edge over the station
  W('water-w',-64,-30,Z.hallA,Z.hallB);W('water-e',19.5,64,Z.hallA,Z.hallB);
  // the station benches in both rail stations (station-benches.js): people sit on them, nobody walks through them
  const SB=node?require('./station-benches.js'):root.VoidStationBenches;if(SB)for(const st of ['low-quay-city','low-quay-pad'])S.push(...SB.solids(st));
  // the wider city (x to +-90) must not open anything south of it: the pad, the line and the station keep the edges they had at x +-64 and z -456
  W('outer-w',-BOUNDS[0],-64,-BOUNDS[1],STAIRS[1]);W('outer-e',64,BOUNDS[0],-BOUNDS[1],STAIRS[1]);W('pad-s',-64,64,-BOUNDS[1],-456);
  // Keep the original city edges where there is no freight apron.
  W('east-city-edge',EAST_EDGE,BOUNDS[0],STAIRS[1],BOUNDS[1]);
  W('south-of-freight-apron',YARD.x0,-90,STAIRS[1],YARD.z0);
  W('north-of-freight-apron',YARD.x0,-90,YARD.z1,BOUNDS[1]);
  // the canal ring round the core (water: no walking), open only at the three bridges
  {const [ox0,ox1,oz0,oz1]=CANAL.outer,[ix0,ix1,iz0,iz1]=CANAL.inner,F=BRIDGES;
   W('canal-s-w',ox0,F.south[0],oz0,iz0);W('canal-s-e',F.south[1],ox1,oz0,iz0);W('canal-n',ox0,ox1,iz1,BOUNDS[1]);
   W('canal-w-s',ox0,ix0,iz0,F.west[2]);W('canal-w-n',ox0,ix0,F.west[3],iz1);W('canal-e-s',ix1,ox1,iz0,F.east[2]);W('canal-e-n',ix1,ox1,F.east[3],iz1);}
  // the nightclubs are the ground floors of two blocks (low-quay-club.js): their walls, doorways, glass and furniture instead of the blocks' boxes
  const CO=court();if(CO)S.push(...CO.solids());   // the food court's railings, stalls and tables (low-quay-court.js)
  const CL=club();BLOCKS.forEach((b,i)=>{if(CL&&CL.isClubBlock(b))return;
   const warehouse=WAREHOUSES.find(w=>w.x0===b[0]&&w.z0===b[2]);
   if(warehouse){warehouseParts(warehouse).filter(p=>p.y-p.h/2<2.8).forEach((p,j)=>S.push({id:warehouse.id+'-wall-'+j,position:[p.x,p.y,p.z],size:[p.w,p.h,p.d]}));
    warehouseStock(warehouse).racks.forEach((r,j)=>S.push({id:warehouse.id+'-rack-'+j,position:[(r.x0+r.x1)/2,RACK.top/2,r.z],size:[r.x1-r.x0+.1,RACK.top,r.depth+.1]}));return;}
   const st=STORES.find(s=>s.rect[0]>=b[0]&&s.rect[1]<=b[1]&&s.rect[2]===b[2]&&s.rect[3]<b[3]);
   if(!st)return W('block-'+i,b[0],b[1],b[2],b[3],b[4]);
   const [a0,a1,,c1]=st.rect;W('block-'+i+'-w',b[0],a0,b[2],b[3],b[4]);W('block-'+i+'-e',a1,b[1],b[2],b[3],b[4]);W('block-'+i+'-back',a0,a1,c1,b[3],b[4]);});   // the store alcove is left open
  storeParts().forEach((p,i)=>S.push({id:FREIGHT_STORE.id+'-wall-'+i,position:[p.x,p.y,p.z],size:[p.w,p.h,p.d]}));
  S.push({id:'west-freight-security-door',position:[-140,2,360],size:[.8,4,8]});
  if(CL)S.push(...CL.solids());
  for(const [prefix,p] of [['st-tracks',tunnels.pad],['hall-tracks',tunnels.city]]){
   for(const solid of S.slice()){
    if(!solid.id.startsWith(prefix))continue;
    const [x,,z]=solid.position,[w,,d]=solid.size;
    S.splice(S.indexOf(solid),1);
    p.cut([x-w/2,x+w/2,z-d/2,z+d/2],p===tunnels.city?[...p.paths,[ramps.outbound.x,18.5,ramps.outbound.z-1.2,ramps.outbound.z+1.2]]:p.paths).forEach(([a,b,c,d],i)=>W(solid.id+'-'+i,a,b,c,d));
   }
   S.push(...p.walls);
  }
  return S;};
 const club=()=>node?require('./low-quay-club.js'):root.VoidLowQuayClub,court=()=>node?require('./low-quay-court.js'):root.VoidLowQuayCourt;
 const freightRoad=()=>node?require('./quay-freight-road.js'):root.VoidQuayFreight;
 const interactions=()=>[
  ...(freightRoad()?[freightRoad().entrance,freightRoad().railway.cityOutbound]:[]),
  {id:'board',label:'BOARD YOUR SHIP',position:[-2,1.7,-432],action:'board',range:3.5,when:{notFlags:{shipAccess:'none'}}},
  {id:'plugplay-nia',character:'nia',label:'TALK TO NIA',position:[club().east.NIA.x,1.7,club().east.NIA.z],action:'plugplay-nia',range:2.35},
  {id:receiver.id,character:receiver.id,label:'SPEAK TO IVO RUSK',position:[receiver.x,1.5,receiver.z],action:'quay-receive',range:2.7},
  ...TERMINAL_AT.map((t,i)=>({id:'quay-terminal-'+i,label:'ACCESS BERTH TERMINAL',position:[t.x-1.3,1.7,t.z],action:'quay-terminal',berth:i,range:2.6})),
  {id:'quay-train-pad',label:'BOARD TO LOW QUAY',position:ramps.prompt(ramps.pad),boardingWaypoint:ramps.waypoint(ramps.pad),action:'quay-train',at:'pad',range:3.2},
  {id:'quay-train-city',label:'BOARD TO LOW QUAY SPACE PORT',position:ramps.prompt(ramps.city),boardingWaypoint:ramps.waypoint(ramps.city),action:'quay-train',at:'city',range:3.2},
  ...(court()?.interactions()||[]),...(court()?[court().barInteraction()]:[]),...(root.VoidApartments?.streetPrompts?.(ID)||[])];
 function layout(){return {id:'planet-'+ID,location:ID,name:'LOW QUAY / STALE',kind:'planet',planet:ID,mapSpace:ID,bounds:BOUNDS.slice(),spawn:SPAWN.slice(),yaw:0,color:'#5fb4c8',ship:'starter',solids:solids(),interactions:interactions(),signs:[]};}
 const MAP_BOUNDS=[YARD.x0-2,EAST_EDGE+2,Z.padA-12,Z.cityB+12];
 function mapModel(){
  const [pad,station]=interactions().filter(p=>p.action==='quay-train');
  const CL=club(),CO=court();
  const point=(id,name,kind,x,z,note)=>({id,name,kind,area:'street',x,z,note});
  const pois=[point('low-quay-landing','Low Quay Landing','transit',SPAWN[0],SPAWN[2]),
   point(pad.id,'Landing Pad Rail Stop','transit',pad.position[0],pad.position[2],'Board here for the city station.'),
   point(station.id,'High-Speed Rail Station','transit',station.position[0],station.position[2],'The city platform is below the quay. Take the stairs to reach the city.'),
   point('low-quay-stairs','Quay Stairs','service',-7,STAIRS[1],'Connects the underground station and the city terrace.')];
  // the nightclubs' doors (each on its side passage); the stores and windows carry no map label
  for(const v of CL?.VENUES||[])pois.push(point(v.key==='east'?'low-quay-plug-play':v.id,v.name,'shop',v.DOOR.x,v.DOOR.z,v.key==='east'?'Enter from the side passage east of the main walk. From the landing pad, take high-speed rail into the city first.':'Enter from the side passage west of the main walk.'));
  for(const s of CO?.STANDS||[])pois.push(point(s.id,s.name,'shop',s.x,s.z,'Food court, '+s.side+' counter.'));
  for(const d of APARTMENT_DOORS)pois.push(point(d.id,d.name,'service',d.x,d.z,'Apartment entrance.'));
  const coastal=node?require('./quay-location-maps.js'):root.VoidQuayLocationMaps;
  pois.push(...(coastal?.points('planet-low-quay')||[]));
  pois.push(point('west-freight-security','West freight security vestibule','transit',-137,360,'West parking and causeway.'));
  const store=FREIGHT_STORE;pois.push(point(store.id,store.name,'shop',store.x1,(store.z0+store.z1)/2,'Empty retail space near the west bridge.'));
  pois.push(point(receiver.id,'Ivo Rusk','service',receiver.x,receiver.z,'Warehouse 01 freight receiver.'));
  for(const w of WAREHOUSES)pois.push(point(w.id,w.name,'service',w.x1,w.dock,'Pedestrian entrance on the canal side. Freight dock on the west side.'));
  const [x0,x1,z0,z1]=MAP_BOUNDS,[ox0,ox1,oz0,oz1]=CANAL.outer,[ix0,ix1,iz0,iz1]=CANAL.inner;
  const passages=ROWS.flatMap(r=>{const a=WALK.x1+r.inner;return [{name:'Side passage',rect:[a,a+PASSAGE,r.z0,r.z1]},{name:'Side passage',rect:[mirrorX(a+PASSAGE),mirrorX(a),r.z0,r.z1]}];});
  const cross=ROWS.slice(1).map((r,i)=>({name:'Cross alley',rect:[ix0,ix1,ROWS[i].z1,r.z0]}));
  return {bounds:{x0,x1,z0,z1},pois,walls:{street:[]},
   streets:[...[tunnels.pad,tunnels.city].flatMap(p=>p.paths.map(rect=>({name:'Track underpass',rect}))),{name:'West Quay freight apron',rect:[YARD.x0,-90,YARD.z0,YARD.z1]},{name:'Low Quay Landing',rect:[-40,40,Z.padA,Z.padB]},
    {name:'Landing platform',rect:[-16,3.5,Z.stA,Z.stB]},
    {name:'City platform',rect:[-16,3.5,Z.hallA,Z.hallB]},
    {name:'Quay stairs',rect:[-14,0,...STAIRS]},
    {name:'Station terrace',rect:[-EAST_EDGE,EAST_EDGE,STAIRS[1],oz0]},
    {name:'Footbridge',rect:BRIDGES.south},{name:'West bridge',rect:BRIDGES.west},{name:'East bridge',rect:BRIDGES.east},
    {name:'Main walk',rect:[WALK.x0,WALK.x1,iz0,CO?CO.PLAZA.z0:416]},
    {name:'Canal path',rect:[ix0,ix1,iz0,ROWS[0].z0]},{name:'Canal path',rect:[ix0,mirrorX(edgeE),iz0,iz1]},{name:'Canal path',rect:[edgeE,ix1,iz0,iz1]},{name:'Canal path',rect:[ix0,ix1,iz1-4,iz1]},
    ...passages,...cross,{name:'Food court',rect:CO?[CO.W_BAND[0],CO.E_BAND[1],ROWS[2].z1,CO.N_BAND[1]]:[-35,21,414,460.5]},
    {name:'West Quay',rect:[-EAST_EDGE,ox0,oz0,Z.cityB]},{name:'East bank',rect:[ox1,EAST_EDGE,oz0,Z.cityB]}],
   buildings:BLOCKS.map(b=>({rect:b.slice(0,4),featured:!!CL?.isClubBlock(b)})),
   rail:TRACKS.map(x=>[[x,pad.position[2]],[x,station.position[2]]])};
 }
 const mapSpace={id:ID,name:'Low Quay',bounds:MAP_BOUNDS,publicMap:true,model:mapModel};
 /* The berth terminals ask for the player's ship (the existing board flow, babylon-integration.js 'board' -> leaveWalking, is unchanged). Pure rule: what a terminal does.
    shipAccess 'none' = the new-campaign state, no ship yet (the same flag that hides BOARD YOUR SHIP at NeoChinatown). Messages are PROPOSED wording. */
 const MESSAGES={none:'No ship is registered to you.',here:'Your ship is already at this berth.',calling:'Calling your ship to this berth.',arrived:'Your ship is at this berth. Board it when ready.'};
 function plan({shipAccess,at,target,craftAt=PARKED}){
  if(shipAccess==='none')return {kind:'none',message:MESSAGES.none};
  if(!Number.isInteger(target)||target<0||target>=BERTHS.length)return {kind:'none',message:MESSAGES.none};
  if(target===at)return {kind:'here',message:MESSAGES.here};
  return {kind:'move',from:at,to:target,swap:craftAt.includes(target)?target:null,message:MESSAGES.calling};}
 // walk height: the stairs from the station to the quay (by z); on the quay, x too: the food court's walkway and its two flights (low-quay-court.js heightAt), and in
 // PLUG & PLAY the stage deck and the steps down from its rear doorway (low-quay-club.js heightAt)
 const groundHeight=(z,x)=>z<=STAIRS[0]?(tunnels.pad.height(x,z)||tunnels.city.height(x,z)||ramps.main.reduce((h,l)=>Math.max(h,ramps.height(l,x,z)||0),0)):z<STAIRS[1]?CITY_Y*(z-STAIRS[0])/(STAIRS[1]-STAIRS[0]):CITY_Y+(x!=null&&court()?court().heightAt(x,z):0)+(x!=null&&club()?club().heightAt(x,z):0);
 const api={ramps,groundHeight,CITY_Y,STAIRS,AXIS,SIDE_LIGHT,WALK,PASSAGE,CORE_HALF,ROWS,CANAL,BRIDGES,canalRailSpans,CORE_BLOCKS,STORES,WAREHOUSES,receiver,FREIGHT_STORE,storeParts,YARD,EAST_EDGE,warehouseParts,warehouseStock,RACK,rigSpots,yardBounds,APARTMENT_DOORS,mirrorX,ID,WY,SEG,CX,TRACKS,Z,BOUNDS,SPAWN,BERTHS,HOME_BERTH,PARKED,TERMINAL_AT,BLOCKS,MESSAGES,TERMINAL_ID,TERMINAL_SRC,solids,interactions,layout,plan,mapSpace,live:null};
 const niaSource='assets/models/crowd/plugplay-nia.vrpak';
 api.models=(location,quality)=>location===ID?{'quay-story:plugplay-nia':{src:niaSource},[TERMINAL_ID]:{src:TERMINAL_SRC,scale:1},...(club()?.models()||{}),...(court()?.models(quality)||{}),...(quality==='low'?{}:{[RAIL_CAB_ID]:{src:RAIL_CAB_SRC},[FACADE_ID]:{src:FACADE_SRC}})}:{};
  // ---- wiring (also in Node, so the tests see the layout) ----
 api.build=build;
 const P=node?require('./planets.js'):root.VoidPlanets;
 if(P){P.worlds[ID]={location:ID,name:'LOW QUAY / STALE',color:'#5fb4c8',solids:[],interactions:[]};
  const layout0=P.layout,build0=P.build;P.layout=id=>id===ID?layout():layout0(id);P.build=(id,c)=>id===ID?build(c):build0(id,c);}
 if(node){module.exports=api;return;}

 // ================= browser: the build =================
 const rnd=seed=>()=>((seed=seed*16807%2147483647)-1)/2147483646;
 function build(ctx){
  const B=root.BABYLON,{scene,quality,shipModel,state}=ctx,world=new B.TransformNode('lq-world',scene),parent=(world.parent=ctx.parent,world),low=quality==='low',high=quality==='high'||quality==='ultra',owned=[],textures=[],lights=[];
  const r=rnd(4177),prev={clear:scene.clearColor.clone(),fogMode:scene.fogMode,fogDensity:scene.fogDensity,fogColor:scene.fogColor.clone()};
  const sun=scene.getLightByName('sun'),ambient=scene.getLightByName('ambient'),saved={sun:sun&&{i:sun.intensity,d:sun.direction.clone(),c:sun.diffuse.clone(),s:sun.specular.clone()},amb:ambient&&{i:ambient.intensity,d:ambient.diffuse.clone(),g:ambient.groundColor.clone()}};
  const ip=scene.imageProcessingConfiguration,look={exposure:ip.exposure,contrast:ip.contrast};
  const C=h=>B.Color3.FromHexString(h);
  const FOG='#080d17';scene.clearColor=new B.Color4(.03,.045,.08,1);scene.fogMode=B.Scene.FOGMODE_EXP2;scene.fogDensity=.0011;scene.fogColor=C(FOG);ip.exposure=1.86;ip.contrast=.942;
  if(sun){sun.direction=new B.Vector3(-.25,-.5,-.82).normalize();sun.diffuse=C('#7f95cc');sun.specular=C('#8fa6d8');sun.intensity=.7;}
  if(ambient){ambient.intensity=1;ambient.diffuse=C('#55638c');ambient.groundColor=C('#2a2018');}
  // ---- materials and textures ----
  const mats={};
  function mat(key,hex,o={}){if(mats[key])return mats[key];const m=new B.StandardMaterial('lq-'+key,scene);m.diffuseColor=C(hex);m.specularColor=B.Color3.White().scale(o.spec??.1);m.specularPower=o.pow||32;if(o.em)m.emissiveColor=C(o.em);if(o.alpha!=null){m.alpha=o.alpha;}m.maxSimultaneousLights=8;if(o.two)m.backFaceCulling=false;owned.push(m);return mats[key]=m;}
  function glow(key,hex,k=1){if(mats[key])return mats[key];const m=new B.StandardMaterial('lq-'+key,scene);m.diffuseColor=B.Color3.Black();m.specularColor=B.Color3.Black();m.emissiveColor=C(hex).scale(k);m.disableLighting=true;owned.push(m);return mats[key]=m;}
  function tex(name,w,h,draw,alpha=false){const t=new B.DynamicTexture('lq-'+name,{width:w,height:h},scene,true);const g=t.getContext();if(alpha)g.clearRect(0,0,w,h);draw(g,w,h);t.hasAlpha=alpha;t.update();textures.push(t);return t;}
  function sprite(key,t,add=true,two=true){if(mats[key])return mats[key];const m=new B.StandardMaterial('lq-'+key,scene);m.diffuseTexture=t;m.emissiveTexture=t;m.useAlphaFromDiffuseTexture=true;m.diffuseColor=B.Color3.Black();m.specularColor=B.Color3.Black();m.disableLighting=true;m.backFaceCulling=!two?true:false;if(add)m.alphaMode=B.Engine.ALPHA_ADD;m.disableDepthWrite=true;m.fogEnabled=false;owned.push(m);return mats[key]=m;}
  const noise=(g,w,h,n,a,col='255,255,255')=>{for(let i=0;i<n;i++){g.fillStyle='rgba('+col+','+(Math.random()*a)+')';g.fillRect(Math.random()*w,Math.random()*h,1+Math.random()*3,1+Math.random()*3);}};
  // ---- kit machinery: parts per material are merged once, then instanced ----
  const kits=[],frames=[],hide=(m,par=parent)=>{m.isVisible=false;m.isPickable=false;m.parent=par;return m;};   // frames: the nightclubs' own transform nodes (low-quay-city.js), kept in step when the world moves
  // done(): a lone part is baked so it keeps its offset in the kit (an instance's position replaces the mesh's own)
  function K(par=parent){const parts=new Map();   // par: the node the kit's merged parts hang from (a nightclub's frame: its instances share the frame's mirror)
  const add=(mk,m)=>{m.material=mk;(parts.get(mk)||parts.set(mk,[]).get(mk)).push(m);return m;};
   return {box(mk,w,h,d,x,y,z,ry=0,rx=0,rz=0){const m=B.MeshBuilder.CreateBox('p',{width:w,height:h,depth:d},scene);m.position.set(x,y,z);m.rotation.set(rx,ry,rz);return add(mk,m);},
    oval(mk,w,h,d,x,y,z,rx=0){const m=B.MeshBuilder.CreateSphere('p',{diameterX:w,diameterY:h,diameterZ:d,segments:12},scene);m.position.set(x,y,z);m.rotation.x=rx;return add(mk,m);},
    cyl(mk,rad,h,x,y,z,t=10,rx=0,rz=0,top){const m=B.MeshBuilder.CreateCylinder('p',{diameterBottom:rad*2,diameterTop:(top??rad)*2,height:h,tessellation:t},scene);m.position.set(x,y,z);m.rotation.set(rx,0,rz);return add(mk,m);},
    plane(mk,w,h,x,y,z,ry=0,rx=0,uv){const m=B.MeshBuilder.CreatePlane('p',{width:w,height:h,sideOrientation:B.Mesh.DOUBLESIDE,frontUVs:uv,backUVs:uv},scene);m.position.set(x,y,z);m.rotation.set(rx,ry,0);return add(mk,m);},
    done(name){const out=[];for(const [mk,list] of parts){const m=list.length>1?B.Mesh.MergeMeshes(list,true,true,undefined,false,false):list[0];if(!m)continue;if(list.length===1)m.bakeCurrentTransformIntoVertices();m.name=name;m.material=mk;out.push(hide(m,par));m.computeWorldMatrix(true);}parts.clear();kits.push(...out);return out;}};}
  const frozen=[];   // Fixed scenery follows the world's height on stairs and ramps (tick).
  const place=(kit,x,y,z,ry=0,sx=1,sy=1,sz=1,par=parent)=>{for(const m of kit){const i=m.createInstance(m.name+'-i');i.position.set(x,y,z);i.rotation.y=ry;i.scaling.set(sx,sy,sz);i.parent=par;i.isPickable=false;i.freezeWorldMatrix();frozen.push(i);}};
  // static (merged once) parts: the pad deck, station, towers, city
  const S=K();
  // ---- materials ----
  const conc=mat('conc','#7a766e',{spec:.06}),concD=mat('concD','#4a4843',{spec:.04}),dark=mat('dark','#17191d',{spec:.2}),steel=mat('steel','#6b7076',{spec:.5,pow:48}),paint=mat('paint','#d9d5c9',{spec:.35});
  const amber=glow('amber','#ffb347',1.15),warm=glow('warm','#ff9a3c',1),cool=glow('cool','#22c6c0',1),blue=glow('blue','#52a8ff',1.1),red=glow('red','#ff3a28',1.2),green=glow('green','#3dff7a',1),yel=glow('yel','#e8b422',.95);
  const hazard=mat('hazard','#d6a018',{spec:.1}),glass=mat('glass','#2a5568',{alpha:.28,two:true,spec:.9,pow:96,em:'#0a1c26'});
  // ---- the pad deck: wet tarmac with the berth bays drawn on it ----
  const PAD={x0:-40,x1:40,z0:Z.padA,z1:Z.padB},padRes=high?2048:1024;
  const padTex=tex('pad',padRes,padRes,(g,w,h)=>{const px=x=>(x-PAD.x0)/(PAD.x1-PAD.x0)*w,pz=z=>(1-(z-PAD.z0)/(PAD.z1-PAD.z0))*h,sx=w/80,sz=h/76;
   g.fillStyle='#545960';g.fillRect(0,0,w,h);noise(g,w,h,w*5,.09);noise(g,w,h,w*2,.07,'0,0,0');
   g.strokeStyle='rgba(0,0,0,.45)';g.lineWidth=2;for(let x=PAD.x0+8;x<PAD.x1;x+=8){g.beginPath();g.moveTo(px(x),0);g.lineTo(px(x),h);g.stroke();}for(let z=PAD.z0+8;z<PAD.z1;z+=8){g.beginPath();g.moveTo(0,pz(z));g.lineTo(w,pz(z));g.stroke();}
   for(let i=0;i<26;i++){const x=Math.random()*w,y=Math.random()*h,rad=30+Math.random()*80,gr=g.createRadialGradient(x,y,0,x,y,rad);gr.addColorStop(0,'rgba(120,150,190,.18)');gr.addColorStop(1,'rgba(120,150,190,0)');g.fillStyle=gr;g.fillRect(x-rad,y-rad,rad*2,rad*2);}
   g.strokeStyle='#d9a920';g.lineWidth=.36*sx;g.strokeRect(px(PAD.x0+.9),pz(PAD.z1-.9),(PAD.x1-PAD.x0-1.8)*sx,(PAD.z1-PAD.z0-1.8)*sz);
   // the repeated bay marking: a ring, four corner brackets and a centre cross, once per berth
   for(const [bx,bz] of BERTHS){g.lineWidth=.3*sx;g.beginPath();g.ellipse(px(bx),pz(bz),7.4*sx,7.4*sz,0,0,7);g.stroke();
    for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){const cx=px(bx+a*8.6),cy=pz(bz+b*8.6);g.beginPath();g.moveTo(cx-a*3*sx,cy);g.lineTo(cx,cy);g.lineTo(cx,cy-b*3*sz);g.stroke();}
    g.lineWidth=.22*sx;g.beginPath();g.moveTo(px(bx-1.4),pz(bz));g.lineTo(px(bx+1.4),pz(bz));g.moveTo(px(bx),pz(bz-1.4));g.lineTo(px(bx),pz(bz+1.4));g.stroke();}
   // taxi lane: dashed centre line between the rows and to the station platform
   g.lineWidth=.2*sx;g.setLineDash([2.2*sx,2.2*sx]);g.beginPath();g.moveTo(px(-36),pz(-423));g.lineTo(px(36),pz(-423));g.moveTo(px(-5),pz(-423));g.lineTo(px(-5),pz(-378));g.stroke();g.setLineDash([]);
   g.fillStyle='rgba(217,169,32,.8)';for(const t of TERMINAL_AT)g.fillRect(px(t.x-1.6),pz(t.z+1.6),3.2*sx,3.2*sz*.18);});
  const padMat=new B.StandardMaterial('lq-pad',scene);padMat.diffuseTexture=padTex;padMat.specularColor=new B.Color3(.55,.58,.64);padMat.specularPower=40;padMat.maxSimultaneousLights=8;owned.push(padMat);
  const pad=B.MeshBuilder.CreateGround('lq-pad',{width:PAD.x1-PAD.x0,height:PAD.z1-PAD.z0},scene);pad.position.set(0,.006,(PAD.z0+PAD.z1)/2);pad.material=padMat;pad.parent=parent;pad.isPickable=false;
  // ---- the water (always night): dark, with a slow ripple bump so the moon and lamps glint ----
  const bump=tex('ripple',256,256,(g,w,h)=>{const img=g.createImageData(w,h),f=(x,y)=>Math.sin(x*.19)+Math.sin(y*.23+x*.07)+Math.sin((x+y)*.11)+Math.sin(x*.41-y*.33)*.5;
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){const dx=f(x+1,y)-f(x-1,y),dy=f(x,y+1)-f(x,y-1),i=(y*w+x)*4;img.data[i]=128+dx*22;img.data[i+1]=128+dy*22;img.data[i+2]=235;img.data[i+3]=255;}g.putImageData(img,0,0);});
  const waterMat=new B.StandardMaterial('lq-water',scene);waterMat.diffuseColor=C('#05101a');waterMat.specularColor=new B.Color3(.9,.95,1);waterMat.specularPower=120;waterMat.emissiveColor=C('#050b14');waterMat.maxSimultaneousLights=8;
  if(!low){waterMat.bumpTexture=bump;bump.uScale=bump.vScale=90;waterMat.bumpTexture.level=.7;}owned.push(waterMat);
  const water=B.MeshBuilder.CreateGround('lq-water',{width:2300,height:2300},scene);water.position.y=WY;water.material=waterMat;water.parent=parent;water.isPickable=false;
  // ---- the sky: a dark dome with cloud, and the moon behind the cloud over the city ----
  const skyTex=tex('sky',1024,512,(g,w,h)=>{g.translate(0,h);g.scale(1,-1);   // drawn zenith-first; the sphere's V runs from the top pole, so the canvas is flipped
   const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#03050b');gr.addColorStop(.3,'#080d1a');gr.addColorStop(.45,'#151d36');gr.addColorStop(.5,'#2a2650');gr.addColorStop(.55,'#151d36');gr.addColorStop(1,'#05070d');g.fillStyle=gr;g.fillRect(0,0,w,h);
   for(let i=0;i<260;i++){const x=Math.random()*w,y=Math.random()*h*.7,rad=30+Math.random()*90,a=.07+Math.random()*.12,gg=g.createRadialGradient(x,y,0,x,y,rad);gg.addColorStop(0,'rgba(70,80,115,'+(a*1.6)+')');gg.addColorStop(1,'rgba(70,80,115,0)');g.save();g.scale(1,.35);g.fillStyle=gg;g.fillRect(x-rad,(y-rad)/.35,rad*2,rad*2/.35);g.restore();}
   g.fillStyle='rgba(255,255,255,.6)';for(let i=0;i<120;i++){g.fillRect(Math.random()*w,Math.random()*h*.45,1,1);}});
  const skyMat=new B.StandardMaterial('lq-sky',scene);skyMat.emissiveTexture=skyTex;skyMat.diffuseColor=B.Color3.Black();skyMat.specularColor=B.Color3.Black();skyMat.disableLighting=true;skyMat.backFaceCulling=false;skyMat.fogEnabled=false;owned.push(skyMat);
  const dome=B.MeshBuilder.CreateSphere('lq-sky',{diameter:2400,segments:16,sideOrientation:B.Mesh.BACKSIDE},scene);dome.material=skyMat;dome.infiniteDistance=true;dome.parent=parent;dome.isPickable=false;dome.alwaysSelectAsActiveMesh=true;
  const moonTex=tex('moon',256,256,(g,w,h)=>{const gl=g.createRadialGradient(128,128,10,128,128,128);gl.addColorStop(0,'rgba(150,175,235,.45)');gl.addColorStop(.35,'rgba(120,140,190,.14)');gl.addColorStop(1,'rgba(120,140,190,0)');g.fillStyle=gl;g.fillRect(0,0,w,h);g.fillStyle='#a9bff0';g.beginPath();g.arc(128,128,17,0,7);g.fill();g.fillStyle='rgba(60,70,95,.5)';g.beginPath();g.arc(121,123,5,0,7);g.arc(134,134,4,0,7);g.fill();},true);
  const moon=B.MeshBuilder.CreatePlane('lq-moon',{size:260},scene);moon.material=sprite('moon',moonTex,false);moon.billboardMode=B.Mesh.BILLBOARDMODE_ALL;moon.position.set(100,165,700);moon.scaling.setAll(.6);moon.infiniteDistance=true;moon.parent=parent;moon.isPickable=false;   // the moon stays inside the sky dome (radius 1200)
  // ---- the distant lit skyline across the water: a few billboards, never geometry ----
  const skylineTex=(name,seed,withSign)=>tex(name,2048,512,(g,w,h)=>{const rr=rnd(seed);g.clearRect(0,0,w,h);const hz=g.createLinearGradient(0,h*.35,0,h);hz.addColorStop(0,'rgba(60,40,110,0)');hz.addColorStop(1,'rgba(150,60,190,.34)');g.fillStyle=hz;g.fillRect(0,h*.35,w,h*.65);
   const NEON=['#ff3fb4','#33d6ff','#9b6bff','#27e1b5','#ff7a3a'];let x=0;while(x<w){const bw=18+rr()*52,c=(x/w),bh=70+rr()*130+Math.max(0,Math.sin(c*Math.PI*1.1)*210)*rr()+(Math.abs(c-.72)<.14?120:0),top=h-bh;
    const gr=g.createLinearGradient(0,top,0,h);gr.addColorStop(0,'#0b0e1d');gr.addColorStop(1,'#16152c');g.fillStyle=gr;g.fillRect(x,top,bw,bh);
    for(let wy=top+6;wy<h-4;wy+=7)for(let wx=x+3;wx<x+bw-3;wx+=6)if(rr()<.42){g.fillStyle=rr()<.55?'rgba(255,205,130,.75)':rr()<.5?'rgba(130,220,255,.7)':'rgba(255,120,200,.65)';g.fillRect(wx,wy,3,3);}
    if(rr()<.3){const nc=NEON[(rr()*5)|0];g.fillStyle=nc;g.fillRect(x+bw*.4,top+10,Math.max(3,bw*.14),bh*.35);g.globalAlpha=.25;g.fillRect(x+bw*.4-4,top+6,Math.max(3,bw*.14)+8,bh*.35+8);g.globalAlpha=1;}
    if(rr()<.12&&bh>200){g.strokeStyle=rr()<.5?'#ffb347':'#ff4fc0';g.lineWidth=3;g.beginPath();g.ellipse(x+bw/2,top+30,bw*.9,6,0,0,7);g.stroke();}
    if(rr()<.2){g.fillStyle='#222';g.fillRect(x+bw/2-1,top-26,2,26);g.fillStyle='#f33';g.fillRect(x+bw/2-1,top-28,2,2);}x+=bw+rr()*4;}
   if(!withSign)return;
   // the owner's lit LOW QUAY sign with the wave mark, on the waterfront
   const sx=w*.74,sy=h-160;g.fillStyle='#10132a';g.fillRect(sx-110,sy-30,260,110);g.fillStyle='#ff9ad2';g.font='bold 44px sans-serif';g.textAlign='center';g.fillText('LOW QUAY',sx+20,sy+14,240);g.fillStyle='#ff3f9e';g.fillRect(sx-70,sy+26,180,44);g.strokeStyle='#ffd0ea';g.lineWidth=4;for(let k=0;k<2;k++){g.beginPath();for(let q=0;q<=60;q++){const xx=sx-50+q*2,yy=sy+40+k*14+Math.sin(q*.3)*4;q?g.lineTo(xx,yy):g.moveTo(xx,yy);}g.stroke();}},true);
  const skyline=skylineTex('skyline',91,true),skyMatB=sprite('skyline',skyline,false,false),skyMatS=sprite('skyline-side',skylineTex('skyline-side',57,false),false,false);
  for(const [x,z,ry,wid] of [[0,760,0,1500],[-820,560,-.97,820],[820,560,.97,820]]){const p=B.MeshBuilder.CreatePlane('lq-skyline',{width:wid,height:wid*.25},scene);p.material=x?skyMatS:skyMatB;p.position.set(x,WY+wid*.125,z);p.rotation.y=ry;p.parent=parent;p.isPickable=false;}
  const reflTex=tex('reflect',1024,256,(g,w,h)=>{g.save();g.translate(0,h);g.scale(w/2048,-h/512*1);g.drawImage(skyline.getContext().canvas,0,0);g.restore();g.globalCompositeOperation='destination-in';const m=g.createLinearGradient(0,h,0,0);m.addColorStop(0,'rgba(0,0,0,.0)');m.addColorStop(.1,'rgba(0,0,0,.55)');m.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=m;g.fillRect(0,0,w,h);g.globalCompositeOperation='source-over';},true);
  if(!low){const p=B.MeshBuilder.CreateGround('lq-reflect',{width:1500,height:300},scene);p.material=sprite('reflect',reflTex,true);p.position.set(0,WY+.06,760-150);p.parent=parent;p.isPickable=false;}
  // pier up-light glow, a gradient quad
  const glowTex=tex('glow',64,128,(g,w,h)=>{const gr=g.createLinearGradient(0,h,0,0);gr.addColorStop(0,'rgba(255,170,70,.95)');gr.addColorStop(.5,'rgba(255,150,60,.28)');gr.addColorStop(1,'rgba(255,140,50,0)');g.fillStyle=gr;g.fillRect(0,0,w,h);},true);
  const glowMat=sprite('glowUp',glowTex,true),streakTex=tex('streak',32,128,(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'rgba(255,170,80,.7)');gr.addColorStop(1,'rgba(255,150,60,0)');g.fillStyle=gr;g.fillRect(w*.3,0,w*.4,h);},true),streakMat=sprite('streak',streakTex,true);
  const poolTex=tex('pool',128,128,(g,w,h)=>{const gr=g.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,'rgba(255,170,70,.42)');gr.addColorStop(1,'rgba(255,140,50,0)');g.fillStyle=gr;g.fillRect(0,0,w,h);},true),poolMat=sprite('pool',poolTex,true);

  // ---- ONE PIER (instanced under the causeway and around the pad edge) ----
  const pk=K();pk.box(conc,4.4,5.6,4.8,0,-5.7,0);pk.box(concD,12.6,1.5,5.6,0,-2.15,0);pk.box(conc,13.2,.4,6.1,0,-1.6,0);pk.box(concD,6.4,1.2,7,0,-9,0);pk.box(conc,5,.4,5.6,0,-8.2,0);
  pk.box(concD,.3,5,4.9,2.3,-5.7,0);pk.box(concD,.3,5,4.9,-2.3,-5.7,0);
  for(const sx of [-1,1])for(const sz of [-1,1])pk.box(amber,.34,.22,.34,sx*2.5,-8,sz*1.6);
  for(const sx of [-1,1])pk.box(amber,.34,.22,.34,sx*5.4,-2.9,0);
  const gk=K();for(const sx of [-1,1]){gk.plane(glowMat,3.2,5.4,sx*2.28,-5.6,0,sx*Math.PI/2);}gk.plane(glowMat,3.4,5.4,0,-5.6,2.45,0);gk.plane(glowMat,3.4,5.4,0,-5.6,-2.45,Math.PI);
  const pier=pk.done('pier'),pierGlow=gk.done('pier-glow');
  const sk=K();sk.plane(streakMat,1.4,10,0,0,0,0,Math.PI/2);const streak=sk.done('streak');
  // banner (the owner's text and wave mark)
  const bannerTex=tex('banner',256,640,(g,w,h)=>{g.clearRect(0,0,w,h);g.fillStyle='#1b2a52';g.beginPath();g.moveTo(8,0);g.lineTo(w-8,0);g.lineTo(w-8,h-120);g.lineTo(w/2,h-8);g.lineTo(8,h-120);g.closePath();g.fill();g.strokeStyle='rgba(180,200,240,.35)';g.lineWidth=5;g.stroke();
   g.fillStyle='#9fc0ff';g.font='bold 74px sans-serif';g.textAlign='center';g.fillText('LOW',w/2,150,w-44);g.fillText('QUAY',w/2,235,w-44);g.strokeStyle='#9fc0ff';g.lineWidth=9;for(let k=0;k<3;k++){g.beginPath();for(let q=0;q<=50;q++){const x=60+q*2.7,y=330+k*40+Math.sin(q*.4)*11;q?g.lineTo(x,y):g.moveTo(x,y);}g.stroke();}},true);
  const bannerMat=new B.StandardMaterial('lq-banner',scene);bannerMat.diffuseTexture=bannerTex;bannerMat.useAlphaFromDiffuseTexture=true;bannerMat.emissiveColor=new B.Color3(.22,.24,.3);bannerMat.specularColor=B.Color3.Black();bannerMat.backFaceCulling=false;owned.push(bannerMat);
  const bk=K();bk.plane(bannerMat,1.7,4.25,0,0,0);const banner=bk.done('banner');
  // ---- ONE DECK SEGMENT, ONE RAIL SEGMENT, ONE POLE, ONE PARAPET (instanced along the line) ----
  const dk=K();dk.box(concD,14,1.4,SEG,0,-.7,0);dk.box(conc,14.4,.35,SEG,0,-1.55,0);dk.cyl(steel,.2,SEG,-6.3,-1.0,0,8,Math.PI/2);dk.cyl(steel,.14,SEG,5.8,-1.05,0,8,Math.PI/2);
  const deck=dk.done('deck');
  const rk=K();for(const tx of [-3,3]){rk.box(dark,2.6,.14,SEG,tx,.07,0);for(const o of [-.72,.72])rk.box(steel,.1,.17,SEG,tx+o,.22,0);}rk.box(blue,.07,.07,SEG,-5.9,.13,0);rk.box(blue,.07,.07,SEG,5.9,.13,0);
  const rail=rk.done('rail');
  const tk=K();tk.box(steel,.26,6.6,.26,6.3,3.3,0);tk.box(steel,3.5,.2,.2,4.55,6.15,0);tk.box(warm,.34,.14,.34,3.0,5.95,0);tk.box(dark,.07,.07,SEG,3,5.75,0);tk.box(dark,.05,.05,SEG,3,6.05,0);
  const pole=tk.done('pole');
  const ek=K();ek.box(concD,.5,1.1,SEG,0,.55,0);ek.box(steel,.14,.08,SEG,0,1.12,0);for(const z of [-9,-3,3,9]){ek.box(steel,.12,.5,.12,0,1.35,z);ek.box(amber,.24,.22,.24,0,1.7,z);}
  const edge=ek.done('edge');
  // ---- the segments along the line ----
  const NSEG=26,segZ=k=>Z.stA+SEG/2+SEG*k;
  for(let k=0;k<NSEG;k++){const z=segZ(k);place(deck,CX,0,z);}
  for(let k=0;k<NSEG+2;k++){const z=segZ(k);place(rail,CX,0,z);place(pole,CX,0,z);place(pole,CX,0,z,Math.PI);}
  for(let k=0;k<=NSEG;k++){const z=Z.stA+SEG*k;place(pier,CX,0,z);place(pierGlow,CX,0,z);if(!low){place(streak,CX-5.4,WY+.08,z);place(streak,CX+5.4,WY+.08,z);}
   if(k%2===0&&k>0&&k<NSEG){place(banner,CX-2.35,-5.4,z+0,Math.PI/2);place(banner,CX+2.35,-5.4,z,-Math.PI/2);}}
  for(let k=0;k<NSEG;k++){const z=segZ(k);if(z<Z.vestA-12||k<2){place(edge,CX-6.75,0,z);place(edge,CX+6.75,0,z,Math.PI);}}
  // the pad's own piers (the same pier), its perimeter railing and lamp posts
  for(const z of [-446,-412,-382])for(const x of [-34,-17,0,17,34]){place(pier,x,0,z,0);if(z===-446||x===-34||x===34)place(pierGlow,x,0,z);}
  for(const x of [-34,0,34]){place(banner,x,-5.4,-448.55,0);}
  const fk=K();fk.box(concD,SEG+3,1.5,1.4,0,-.75,0);const fascia=fk.done('fascia');
  S.box(concD,80.6,1.5,1.2,0,-.75,Z.padA-.1);S.box(concD,1.2,1.5,PAD.z1-PAD.z0,-40.1,-.75,(PAD.z0+PAD.z1)/2);S.box(concD,1.2,1.5,PAD.z1-PAD.z0,40.1,-.75,(PAD.z0+PAD.z1)/2);S.box(conc,81,.5,2,0,-1.55,Z.padA-.1);
  S.box(concD,80,1.4,PAD.z1-PAD.z0,0,-.7,(PAD.z0+PAD.z1)/2-0.001);
  const lamp=K();lamp.box(steel,.1,1.05,.1,0,.52,0);lamp.box(amber,.22,.2,.22,0,1.15,0);const lampKit=lamp.done('lamp');
  const lampSpots=[];for(let x=-38;x<=38;x+=5)lampSpots.push([x,Z.padA+.5]);for(let z=Z.padA+5;z<Z.padB-6;z+=5){lampSpots.push([-39.5,z],[39.5,z]);}for(let x=-39;x<=-17;x+=5)lampSpots.push([x,Z.padB-.5]);for(let x=18;x<=39;x+=5)lampSpots.push([x,Z.padB-.5]);
  for(const [x,z] of lampSpots)place(lampKit,x,0,z);
  S.box(hazard,80,.07,.07,0,1.0,Z.padA+.5);S.box(hazard,.07,.07,PAD.z1-PAD.z0,-39.5,1.0,(PAD.z0+PAD.z1)/2);S.box(hazard,.07,.07,PAD.z1-PAD.z0,39.5,1.0,(PAD.z0+PAD.z1)/2);
  const stationFloor=mat('station-paving','#bfc3c4',{spec:.19,pow:40});
  function surfaceStation(m){
   // The station floor is cut around the stairwells. Project in metres
   // after merging to keep joints aligned along all cut edges.
   if(!stationFloor.diffuseTexture){
    const slab=tex('express-tiles',512,512,(g,w,h)=>{
     const roll=rnd(775);
     for(let i=0;i<4;i++)for(let j=0;j<8;j++){
      const x=i*128,y=j*64,a=97+Math.floor(roll()*15);
      g.fillStyle='rgb('+a+','+(a+4)+','+(a+7)+')';g.fillRect(x,y,128,64);
      g.fillStyle='#494b51';g.fillRect(x,y,2,64);g.fillRect(x,y,128,2);
      g.fillStyle='#919399';g.fillRect(x+2,y+2,1,62);
     }
     for(let i=0;i<14000;i++){
      g.fillStyle=i%3?'rgba(37,32,26,.17)':'rgba(246,228,206,.15)';
      g.fillRect(roll()*w,roll()*h,1+roll()*3,roll()*1.65);
     }
    });
    slab.wrapU=slab.wrapV=B.Texture.WRAP_ADDRESSMODE;
    slab.anisotropicFilteringLevel=4;slab.updateSamplingMode(B.Texture.TRILINEAR_SAMPLINGMODE);
    stationFloor.diffuseTexture=slab;
   }
   m.material=stationFloor;
   const v=m.getVerticesData('position'),n=m.getVerticesData('normal'),uv=m.getVerticesData('uv');
   for(let i=0,j=0;i<v.length;i+=3,j+=2){
    uv[j]=(Math.abs(n[i])>.5?v[i+2]:v[i])/4;
    uv[j+1]=(Math.abs(n[i+1])>.5?v[i+2]:v[i+1])/4;
   }
   m.setVerticesData('uv',uv);
  }
  // ---- the station platform and the line's deck at the pad ----
  for(const [a,b,c,d] of tunnels.pad.cut([-16,3.6,Z.stA,Z.stB],tunnels.pad.holes))S.box(stationFloor,b-a,1.44,d-c,(a+b)/2,-.68,(c+d)/2);
  const [a,b,c,d]=tunnels.pad.landings[1];S.box(concD,b-a,.45,d-c,(a+b)/2,-.225,(c+d)/2);
  S.box(yel,.3,.04,Z.stB-Z.stA,3.1,.06,(Z.stA+Z.stB)/2);S.box(hazard,.1,.12,Z.stB-Z.stA,-15.9,.5,(Z.stA+Z.stB)/2);   // the platform reaches to within a step of the train
  for(const l of ramps.main)ramps.draw(l,(m,x,y,z,w,h,d,ry,rz)=>S.box(m,w,h,d,x,y,z,ry,0,rz),{steel,amber,dark});
  for(let z=Z.stA+3;z<Z.stB;z+=6){place(lampKit,-15.6,0,z);}
  // ---- THE STATION: a small curved-glass hall with a lit interior, a canopy, a mast and the owner's signs ----
  const st=S,stz=(Z.stA+Z.stB)/2-3;
  st.box(concD,11,4.2,34,-10.5,2.1,stz);st.box(dark,11.4,.5,34.4,-10.5,4.45,stz);
  const hall=B.MeshBuilder.CreateCylinder('lq-hall',{diameter:10.4,height:33,tessellation:22,arc:.5,sideOrientation:B.Mesh.DOUBLESIDE},scene);hall.rotation.x=-Math.PI/2;hall.position.set(-10.5,4.7,stz);hall.material=glass;hall.parent=parent;hall.isPickable=false;
  const wTex=tex('stationwin',512,128,(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#c96a24');gr.addColorStop(.35,'#8a4a1c');gr.addColorStop(1,'#2a1a12');g.fillStyle=gr;g.fillRect(0,0,w,h);
   for(let x=20;x<w;x+=90){const lg=g.createRadialGradient(x,6,0,x,6,60);lg.addColorStop(0,'rgba(255,190,110,.55)');lg.addColorStop(1,'rgba(255,170,90,0)');g.fillStyle=lg;g.fillRect(x-60,0,120,70);}
   g.fillStyle='rgba(18,14,16,.85)';g.fillRect(0,h*.72,w,h*.28);g.fillStyle='rgba(60,40,30,.9)';g.fillRect(30,h*.6,150,h*.14);g.fillRect(300,h*.62,120,h*.12);g.fillStyle='rgba(70,140,190,.7)';g.fillRect(40,h*.36,40,h*.16);g.fillRect(330,h*.38,34,h*.14);
   g.fillStyle='rgba(16,14,18,.9)';for(let x=0;x<=w;x+=64)g.fillRect(x,0,5,h);g.fillRect(0,h*.28,w,3);});
  const wMat=new B.StandardMaterial('lq-stwin',scene);wMat.diffuseColor=B.Color3.Black();wMat.emissiveTexture=wTex;wMat.disableLighting=true;wMat.specularColor=B.Color3.Black();owned.push(wMat);
  const wp=(w,h,x,y,z,ry)=>{const p=B.MeshBuilder.CreatePlane('lq-stwin',{width:w,height:h},scene);p.material=wMat;p.position.set(x,y,z);p.rotation.y=ry;p.parent=parent;p.isPickable=false;};
  wp(9.6,2.6,-10.5,1.8,Z.stA+2.95,0);wp(30,2.8,-4.92,2.1,stz,-Math.PI/2);
  const sign=(key,w,h,draw,x,y,z,ry,glowk=1)=>{const t=tex(key,512,Math.round(512*h/w),draw);const m=new B.StandardMaterial('lq-'+key,scene);m.diffuseColor=B.Color3.Black();m.emissiveTexture=t;m.disableLighting=true;m.specularColor=B.Color3.Black();t.level=glowk;owned.push(m);const p=B.MeshBuilder.CreatePlane('lq-'+key,{width:w,height:h},scene);p.material=m;p.position.set(x,y,z);p.rotation.y=ry;p.parent=parent;p.isPickable=false;return p;};
  const underpassFinish=tunnels.finishes(B,scene,owned,textures,amber);
  for(const p of [tunnels.pad,tunnels.city])tunnels.build(p,(m,x,y,z,w,h,d,ry,rz,rx)=>S.box(m,w,h,d,x,y,z,ry,rx,rz),underpassFinish,
   (label,x,y,z,w,h,yaw)=>sign('underpass-'+x+'-'+z,w,h,(g,W,H)=>{g.fillStyle='#172024';g.fillRect(0,0,W,H);g.fillStyle='#ffd08a';g.font='bold 60px sans-serif';g.textAlign='center';g.fillText(label,W/2,H*.74,W-18);},x,y,z,yaw));
  sign('pad-board-here',3.6,.65,(g,w,h)=>{g.fillStyle='#10232a';g.fillRect(0,0,w,h);g.fillStyle='#83e3d2';g.font='bold 64px sans-serif';g.textAlign='center';g.fillText('BOARD  /  LOW QUAY',w/2,h*.72,w-24);},2.6,3.6,ramps.pad.z,Math.PI/2,1);
  sign('sign-landing',6.4,2.0,(g,w,h)=>{g.fillStyle='#0d1624';g.fillRect(0,0,w,h);g.strokeStyle='#ffab3d';g.lineWidth=5;g.strokeRect(6,6,w-12,h-12);g.fillStyle='#ffc266';g.font='bold 92px sans-serif';g.textAlign='center';g.fillText('LOW QUAY',w/2,h*.46,w-44);g.font='bold 78px sans-serif';g.fillText('LANDING',w/2,h*.88,w-44);},-10.5,6.9,Z.stA+3.6,0,1);
  sign('sign-rail',5.2,1.0,(g,w,h)=>{g.fillStyle='#0b2a4e';g.fillRect(0,0,w,h);g.strokeStyle='#58b0ff';g.lineWidth=6;g.strokeRect(5,5,w-10,h-10);g.fillStyle='#8fcaff';g.font='bold 74px sans-serif';g.textAlign='center';g.fillText('HIGH-SPEED RAIL',w/2,h*.7,w-44);},-10.5,3.65,Z.stA+2.93,0,1.05);
  sign('sign-rail-side',5.2,1.0,(g,w,h)=>{g.fillStyle='#0b2a4e';g.fillRect(0,0,w,h);g.strokeStyle='#58b0ff';g.lineWidth=6;g.strokeRect(5,5,w-10,h-10);g.fillStyle='#8fcaff';g.font='bold 74px sans-serif';g.textAlign='center';g.fillText('HIGH-SPEED RAIL',w/2,h*.7,w-44);},-4.8,4.2,stz+8,-Math.PI/2,1.05);
  // mast
  st.cyl(steel,.22,7,-10.5,10.6,stz+8,8);st.box(red,.3,.3,.3,-10.5,14.3,stz+8);st.box(steel,2.4,.12,.12,-10.5,13,stz+8);st.box(steel,.12,.12,1.8,-10.5,12.2,stz+8);
  // canopy over the platform
  st.box(dark,8.6,.35,34,-1.2,4.6,stz);for(const z of [-18,-9,0,9,18])st.box(steel,.3,4.4,.3,2.9,2.2,stz+z);
  st.box(cool,.12,.06,34,2.2,4.38,stz);st.box(cool,.12,.06,34,-3.6,4.38,stz);
  st.box(steel,.16,.34,34,3.02,4.52,stz);
  for(const offset of [-15,-10,-5,0,5,10,15]){
   st.box(steel,8.22,.18,.18,-1.2,4.36,stz+offset);
   st.box(amber,.75,.03,.17,1.28,4.25,stz+offset);
  }
  // ---- THE TRAIN (one hollow car, built once, in two cars with a nose at each end; it is also the ride) ----
  // The detailed module replaces only the seating and overhead shelf.
  // Keep a complete car through slow loads, missing assets and scene changes.
  const expressId='quay:express',expressAssets=root.VoidAssets,expressCars=[];
  function fitExpress(id){
   if(scene.isDisposed||parent.isDisposed())return;
   const c=expressAssets.container(id),source=c?.meshes.find(m=>m.getTotalVertices());
   if(!source)return;
   if(!source.material?.metadata?.express){
    const finish=new B.PBRMaterial(id+'-finish',scene);
    finish.metadata={express:true};finish.roughness=.58;finish.metallic=id===expressId?.17:.42;
    finish.usePhysicalLightFalloff=false;finish.maxSimultaneousLights=8;
    c.materials.push(finish);source.material=finish;source.useVertexColors=true;source.hasVertexAlpha=false;
   }
   if(id!==expressId){
    // The existing crossbeams carry the roof if the upgrade is offline.
    function rib(x,y,z){
     const frame=expressAssets.instance(id,parent);if(!frame)return;
     frame.position.set(x,y,z);
     for(const part of frame.getChildMeshes())part.isPickable=false;
    }
    for(let d=-15;d<=15;d+=5)rib(-1.07,4.37,stz+d);
    for(let z=Z.hallA+4;z<Z.hallB;z+=6)rib(-1.66,4.94,z);
    return;
   }
   for(const {car,backup,lamps} of expressCars){
    const group=new B.TransformNode('express-interior',scene);group.parent=car;
    const targets=[];
    try{
     for(const center of [-9,9])for(const side of [-1,1])for(const end of [-1,1]){
      const unit=expressAssets.instance(expressId,group);
      if(!unit)throw Error('express interior unavailable');
      unit.position.z=center+end*4.85;unit.rotation.y=side<0?Math.PI:0;
      const parts=unit.getChildMeshes().filter(p=>p.getTotalVertices());
      if(!parts.length)throw Error('empty express interior');
      for(const part of parts){part.isPickable=false;part.name='express-seat';targets.push(part);}
     }
    }catch(error){group.dispose();console.warn('[Low Quay rail]',error.message);continue;}
    for(const light of lamps)light.includedOnlyMeshes.push(source,...targets);
    for(const part of backup)part.setEnabled(false);
   }
  }
  function requestExpress(key){
   if(!expressAssets?.requestModel||!expressAssets.onLoaded||!expressAssets.container)return;
   const id='quay:'+key;
   if(expressAssets.container(id)){fitExpress(id);return;}
   const stop=expressAssets.onLoaded((k,ok)=>{if(k===id){stop();if(ok)fitExpress(id);}});
   parent.onDisposeObservable.addOnce(stop);
   expressAssets.requestModel(id,{src:'assets/models/low-quay/'+key+'.glb'},scene);
  }
  const trainDeck=mat('rail-iron-deck','#525e69',{spec:.34,pow:58});
  const tread=tex('rail-rubber',256,256,(g,w,h)=>{
   g.fillStyle='#85888a';g.fillRect(0,0,w,h);
   const grain=rnd(49);
   for(let i=0;i<6800;i++){
    g.fillStyle=i%2?'rgba(10,20,32,.15)':'rgba(218,207,190,.13)';
    g.fillRect(grain()*w,grain()*h,1.45,1.55);
   }
   for(const x of [19,236]){
    g.fillStyle='#424750';g.fillRect(x,0,5,h);
    g.fillStyle='#ad7c39';g.fillRect(x+1,0,2,h);
   }
   g.fillStyle='#424649';g.fillRect(0,0,w,2);g.fillRect(0,0,2,h);
  });
  tread.wrapU=tread.wrapV=B.Texture.WRAP_ADDRESSMODE;tread.uScale=2;tread.vScale=11;
  tread.anisotropicFilteringLevel=4;tread.updateSamplingMode(B.Texture.TRILINEAR_SAMPLINGMODE);trainDeck.diffuseTexture=tread;
  const makeTrain=(x,z)=>{const trainRoot=new B.TransformNode('lq-train',scene);trainRoot.parent=parent;
  const T=K(),bench=K(trainRoot),white=mat('rail-titanium','#788595',{spec:.65,pow:88}),sill=mat('rail-graphite','#202735',{spec:.45,pow:65}),cab=mat('cab','#0e1620',{spec:.9,pow:100,em:'#0a1018'});
  // Both platform exits share a pair of plug doors. Clear the gasket
  // before sliding each leaf along the exterior of the car.
  const doors=x===TRACKS[0]?[-1,1].map(sign=>{
   const slide=new B.TransformNode('express-door-'+sign,scene);slide.parent=trainRoot;
   return {sign,slide,kit:K(slide)};
  }):[];
  const CL=17,CW=3.3,carZ=[-9,9];
  for(const cz of carZ){T.box(white,CW,.2,CL,0,.35,cz);T.box(white,CW,.18,CL,0,3.45,cz);
   T.box(sill,CW-.24,.23,CL-.25,0,.16,cz);
   for(const sx of [-1,1]){
    T.box(sill,.17,.18,CL,sx*(CW/2-.07),3.30,cz);
    for(const dz of [-5.3,-1.7,1.7,5.3]){
     T.box(steel,.32,.22,.68,sx*1.34,.21,cz+dz);
     T.box(steel,.27,.09,.8,sx*.91,3.32,cz+dz);
    }
   }
   for(const sx of [-1,1]){
    function siding(m,w,h,x,y){
     const length=(CL-2.4)/2;
     for(const side of [-1,1])T.box(m,w,h,length,x,y,cz+side*(1.2+length/2));
    }
    siding(white,.12,.85,sx*(CW/2-.06),.88);T.box(white,.12,.85,CL,sx*(CW/2-.06),3.05,cz);siding(blue,.05,.1,sx*(CW/2+.015),.62);
    for(let i=-3;i<=3;i++)if(i!==0)T.box(white,.14,1.55,.22,sx*(CW/2-.07),1.97,cz+i*2.3);
    siding(glass,.04,1.55,sx*(CW/2-.02),1.97);}
   for(const sx of [-1,1])T.box(blue,.085,.028,CL-1,sx*.61,3.34,cz);}
  /* THE INTERIOR (the owner, 7 Dec 2026: "The high speed rail interior needs graphic upgrades"; 8 Dec 2026: this shuttle's interior "has different graphics
     than the rest. Can you make it the same"). Fitted out like the coastal carriage (quay-coastal-rail.js carriage, quay-freight-art.js finishes): dark iron
     deck, girder-steel wall lining and window pillars, long upholstered benches along each wall on concrete plinths facing the aisle, angled steel luggage
     racks, a grab rail each side, a slatted dark ceiling with two pale inlay lines, sodium-amber accents and a dim cool lamp. Doors, screens over them, the
     gangway and the end bulkheads with the route map keep their places. Text on the screens and the map is the owner's place names only. */
  const fabric=mat('rail-bench-fabric','#4f7278',{spec:.05}),lining=mat('rail-girder','#475767',{spec:.36,pow:60}),plinth=mat('rail-plinth','#687078',{spec:.06}),
   deck=trainDeck,redM=mat('rail-red','#a51f1b',{spec:.3}),
   lamp=glow('rail-cool-lamp','#a5c9cc',.55),inlay=glow('rail-inlay','#a5c9bf',.5),sodium=glow('rail-sodium','#ff912e',.7);
  const screenM=sprite('rail-info',tex('rail-info',512,96,(g,w,h)=>{g.fillStyle='#0b1921';g.fillRect(0,0,w,h);g.fillStyle='#ff912e';g.fillRect(0,h-6,w,6);
   g.fillStyle='#82e4db';g.font='bold 30px sans-serif';g.fillText('LOW QUAY',18,40);g.fillStyle='#ffd678';g.font='bold 24px monospace';g.fillText('\u21c4  LOW QUAY LANDING',18,76);}),false,false);
  const mapM=sprite('rail-map',tex('rail-map',384,320,(g,w,h)=>{
   g.fillStyle='#112631';g.fillRect(0,0,w,h);
   g.fillStyle='#6cd5d2';g.fillRect(0,0,w,8);g.font='bold 34px sans-serif';
   g.fillText('HIGH-SPEED RAIL',24,54,336);
   g.fillStyle='#9bc1c1';g.fillRect(39,116,8,139);
   for(const [y,name] of [[116,'LOW QUAY'],[254,'LOW QUAY LANDING']]){
    g.fillStyle='#ffad53';g.beginPath();g.arc(43,y,14,0,Math.PI*2);g.fill();
    g.fillStyle='#ffdfb3';g.font='bold 33px sans-serif';g.fillText(name,74,y+11,291);
   }
  }),false,false);
  mapM.emissiveTexture.level=2.2;screenM.emissiveTexture.level=1.7;
  const FLOOR=.47,half=(CL-2.4)/2;   // the deck's top; each car's wall runs either side of its doors
  for(const cz of carZ){
   T.box(deck,CW-.26,.02,CL-.4,0,FLOOR-.01,cz);
   // ceiling: dark slats, two pale inlay lines, a dim lamp down the middle
   for(let x=-.56;x<=.57;x+=.16)T.box(sill,.05,.06,CL-1.4,x,3.3,cz);
   for(const sx of [-1,1])T.box(inlay,.08,.04,CL-1,sx*.86,3.3,cz);
   T.box(lamp,.22,.02,CL-2,0,3.34,cz);
   for(const sx of [-1,1]){
    const wall=sx*(CW/2-.15);
    for(const side of [-1,1]){const mid=cz+side*(1.2+half/2),from=cz+side*1.2;
     // wall lining under and over the windows, window pillars every 2 m
     T.box(lining,.06,.82,half,wall,.9,mid);T.box(lining,.06,.68,half,wall,3.03,mid);
     for(let d=2.2;d<=8.3;d+=2)T.box(lining,.16,1.6,.3,wall-sx*.02,1.97,cz+side*d);
     // the bench: a concrete plinth, then cushions and backs of woven fabric facing the aisle, a sodium strip under the seat
     bench.box(plinth,.5,.3,half-.3,sx*1.27,FLOOR+.15,mid);bench.box(sodium,.03,.03,half-.5,sx*1.02,FLOOR+.05,mid);
     for(let i=0;i<6;i++){const z=from+side*(.62+i*1.08);
      bench.box(fabric,.52,.13,1.0,sx*1.25,FLOOR+.36,z);bench.cyl(fabric,.065,1.0,sx*1.0,FLOOR+.36,z,10,Math.PI/2);
      bench.box(fabric,.13,.6,1.0,sx*1.47,FLOOR+.72,z,0,0,sx*.12);}
    }
    // angled luggage rack over the windows on brackets, a grab rail with drop handles over the bench edge
    bench.box(lining,.56,.05,CL-1,sx*1.3,2.86,cz,0,0,sx*.25);for(let d=-7.5;d<=7.5;d+=2.5)bench.box(lining,.05,.3,.05,sx*1.5,2.98,cz+d);
    bench.cyl(lining,.022,CL-.8,sx*.86,2.7,cz,8,Math.PI/2);
    for(let d=-7.6;d<=7.6;d+=1.2){if(Math.abs(d)<1.4)continue;bench.box(lining,.02,.2,.02,sx*.86,2.58,cz+d);bench.box(sill,.03,.05,.13,sx*.86,2.46,cz+d);}
    // Form an actual glazed opening through each leaf. Retain the closed
    // boarding seam and the two existing door stanchions.
    const leaf=sx*(CW/2-.1);
    for(const n of [-1,1]){
     const dz=cz+n*.566,D=sx<0&&doors.length?doors[n<0?0:1].kit:T;
     D.box(sodium,.111,2.24,.012,leaf,1.601,cz+n*.008);
     D.box(lining,.092,1.02,1.116,leaf,.98,dz);
     D.box(lining,.092,.26,1.116,leaf,2.605,dz);
     for(const rim of [-1,1])D.box(lining,.092,.985,.168,leaf,1.9825,dz+rim*.474);
     D.box(glass,.016,.985,.78,leaf,1.9825,dz);
     for(const rim of [-1,1]){
      D.box(sill,.104,1.025,.047,leaf,1.9825,dz+rim*.39);
      D.box(sill,.104,.042,.78,leaf,1.9825+rim*.492,dz);
     }
     D.box(steel,.101,.095,1.1,leaf,.586,dz);
     D.box(steel,.107,.026,.99,leaf,1.322,dz);
     D.box(sill,.108,.054,.82,leaf,.786,dz);
     D.box(sodium,.113,.017,.37,leaf,1.417,dz);
     T.box(sill,.18,2.292,.084,sx*1.52,1.605,cz+n*1.16);
     T.cyl(lining,.024,2.85,sx*.78,1.9,cz+n*1.45,8);
    }
    T.box(steel,.33,.035,2.26,leaf,.478,cz);
    T.box(sill,.208,.476,2.35,sx*1.49,2.971,cz);
    T.plane(screenM,1.96,.368,sx*1.378,2.975,cz,sx*Math.PI/2);
    T.plane(screenM,1.96,.368,sx*1.661,2.975,cz,-sx*Math.PI/2);
   }}
  // the gangway between the cars and the bulkhead at each end (cab door with a window, route map, emergency handle)
  for(const sx of [-1,1])T.box(lining,.28,2.9,.34,sx*1.42,1.9,0);T.box(lining,CW-.2,.36,.34,0,3.18,0);for(const dz of [-.13,.13])for(const sx of [-1,1])T.box(sill,.1,2.6,.06,sx*1.26,1.8,dz);
  T.box(steel,1.9,.02,.8,0,.465,0);
  for(const e of [-1,1]){const z=e*17.74;T.box(lining,CW-.2,2.85,.04,0,1.9,z+e*.02);T.box(sill,.95,2.15,.05,0,1.53,z);T.box(glass,.6,.6,.06,0,2.15,z-e*.01);T.box(steel,.05,.2,.05,.34,1.45,z-e*.04);
   const face=z-e*.046;
   for(const side of [-1,1]){
    T.box(steel,.058,2.18,.076,side*.501,1.556,face);
    T.box(sill,.83,.32,.04,side*.982,.686,face);
    for(let i=0;i<3;i++)T.box(lining,.675,.027,.02,side*.982,.6+.079*i,face-e*.026);
    T.box(sill,.049,2.53,.083,side*1.41,1.75,face);
   }
   T.box(sill,2.83,.57,.052,0,3,face);
   T.box(sodium,1.4,.037,.061,0,2.728,face-e*.037);
   T.box(sill,.842,.795,.05,-.975,1.94,face);
   T.plane(mapM,.8,.68,-.975,1.94,face-e*.032,e>0?0:Math.PI);
   T.box(sill,.406,.692,.06,1.05,1.564,face);
   T.box(redM,.31,.58,.053,1.05,1.564,face-e*.04);
   T.box(steel,.188,.039,.05,1.05,1.695,face-e*.097);
   for(const sign of [-1,1])T.box(sill,.046,.665,.045,sign*.318,2.15,face);
  }
  T.box(white,CW,3.3,.3,0,1.9,-17.9);T.box(white,CW,3.3,.3,0,1.9,17.9);
  const tm=T.done('train');
  const backup=bench.done('express-fallback');
  const leaves=doors.flatMap(d=>d.kit.done('express-leaf'));
  for(const part of leaves)part.isVisible=true;
  for(const m of [...tm,...backup]){m.isVisible=true;m.parent=trainRoot;}
  const lamps=[];
  if(x===TRACKS[0]){
   // Local fixtures move with the passenger car. The placards and glazing
   // remain on their own materials. No point lights follow the camera.
   for(const center of carZ)for(const end of [-1,1]){
    const l=new B.PointLight('express-overhead',new B.Vector3(0,3.09,center+end*3.98),scene);
    l.parent=trainRoot;l.diffuse=C(end<0?'#ffe1b2':'#b6dded');l.specular=l.diffuse.scale(.32);
    l.range=8.8;l.renderPriority=4;l.intensity=low?1.24:2.08;
    l.includedOnlyMeshes.push(...tm,...backup,...leaves);lamps.push(l);
   }
  }
  expressCars.push({car:trainRoot,backup,lamps,doors,body:tm.find(m=>m.material===white)});

  for(const sgn of [-1,1]){
   let model=null;
   if(!low)try{model=root.VoidAssets?.instance?.(RAIL_CAB_ID,trainRoot);}catch{}
   if(model){
    model.position.z=sgn*17.99;
    model.rotation.y=sgn<0?Math.PI:0;
    if(!scene.useRightHandedSystem)model.scaling.x=-1;
    for(const mesh of model.getChildMeshes())mesh.isPickable=false;
    continue;
   }
   const nose=B.MeshBuilder.CreateCylinder('lq-nose',{diameterBottom:CW,diameterTop:.35,height:5.08,tessellation:16},scene);
   nose.material=white;nose.rotation.x=sgn*Math.PI/2;nose.position.set(0,1.9,sgn*(17.99+2.54));nose.parent=trainRoot;nose.isPickable=false;
   const visor=B.MeshBuilder.CreateBox('lq-cab',{width:2.15,height:.48,depth:.28},scene);
   visor.material=cab;visor.position.set(0,2.63,sgn*19.65);visor.rotation.x=sgn*.37;visor.parent=trainRoot;visor.isPickable=false;
   const light=B.MeshBuilder.CreateBox('lq-hl',{width:.9,height:.09,depth:.15},scene);
   light.material=blue;light.position.set(0,1.27,sgn*22.2);light.parent=trainRoot;light.isPickable=false;
  }
  trainRoot.position.set(x,.2,z);return trainRoot;};   // the car floor sits above the rail heads
  const trainRoot=makeTrain(TRACKS[0],-353),train2=makeTrain(TRACKS[1],-320);   // the second train, on the other track, runs along the line for life
  requestExpress('express-rib');
  requestExpress('express');
  // ---- floodlight towers (one ring of lamps each), containers, berth craft ----
  const tw=K();tw.box(concD,2.4,1,2.4,0,.5,0);tw.cyl(steel,.55,21,0,11.5,0,12);tw.cyl(dark,3.2,.5,0,22,0,18);tw.cyl(steel,3.3,.16,0,23.1,0,18,0,0,3);
  for(let i=0;i<10;i++){const a=i/10*Math.PI*2;tw.box(amber,.9,.35,.5,Math.sin(a)*3,21.55,Math.cos(a)*3,a);}tw.box(red,.3,.3,.3,0,23.6,0);tw.box(steel,.3,.8,.3,.0,10,.6);
  const tower=tw.done('tower');TOWERS.forEach(([x,z])=>place(tower,x,0,z));
  const ck=K();const cA=mat('contA','#c98a1c',{spec:.1}),cB=mat('contB','#35506a',{spec:.1}),cK=K();
  ck.box(cA,6,2.6,2.4,0,1.3,0);for(let i=-2;i<=2;i++)ck.box(concD,.12,2.5,2.5,i*1.1,1.3,0);ck.box(dark,6.05,.15,2.45,0,2.65,0);const contA=ck.done('containerA');
  cK.box(cB,6,2.6,2.4,0,1.3,0);for(let i=-2;i<=2;i++)cK.box(concD,.12,2.5,2.5,i*1.1,1.3,0);cK.box(dark,6.05,.15,2.45,0,2.65,0);const contB=cK.done('containerB');
  CONTAINERS.forEach(([x,z],i)=>place(i%3===1?contB:contA,x,0,z,0));
  place(contA,-28,2.6,-383,0);place(contB,34,2.6,-383,0);
  const hullA=mat('craftA','#8a8f96',{spec:.5,pow:48}),hullB=mat('craftB','#35405a',{spec:.5,pow:48});
  const craftKits=[];for(const hull of [hullA,hullB]){const body=B.MeshBuilder.CreateSphere('lq-craft',{diameterX:6,diameterY:2.4,diameterZ:12,segments:14},scene);body.position.y=2.5;body.material=hull;
   const wing=B.MeshBuilder.CreateBox('lq-craft',{width:11,height:.3,depth:3.5},scene);wing.position.set(0,2.2,-1.2);wing.material=hull;const fin=B.MeshBuilder.CreateBox('lq-craft',{width:.3,height:2.6,depth:2.6},scene);fin.position.set(0,4,-5);fin.material=hull;
   const cp=B.MeshBuilder.CreateSphere('lq-craft',{diameterX:2.6,diameterY:1.4,diameterZ:3.6,segments:10},scene);cp.position.set(0,3.2,3.6);cp.material=mat('cab','#0e1620',{spec:.9,pow:100,em:'#0a1018'});
   const parts=[body,wing,fin].map(m=>{m.material=hull;return m;});const merged=B.Mesh.MergeMeshes(parts,true,true,undefined,false,false);merged.material=hull;hide(merged);hide(cp);
   const lights=[[-5.3,2.2,-1.2,red],[5.3,2.2,-1.2,green]].map(([x,y,z,m])=>{const b=B.MeshBuilder.CreateBox('lq-craft',{size:.3},scene);b.position.set(x,y,z);b.material=m;return hide(b);});
   const legs=[[-1.8,1,2],[1.8,1,2],[0,1,-3.6]].map(([x,y,z])=>{const l=B.MeshBuilder.CreateCylinder('lq-craft',{diameter:.3,height:2,tessellation:6},scene);l.position.set(x,y,z);l.material=steel;return l;});const lm=B.Mesh.MergeMeshes(legs,true,true,undefined,false,false);lm.material=steel;hide(lm);
   craftKits.push([merged,cp,...lights,lm]);}
  // other pilots' craft at the parked berths: the same ship class as the player's (instances of the loaded model); the simple hull above only if that model is missing
  const parkedShip=()=>{try{const m=shipModel('starter','neutral',parent,{landed:true});if(m){m.scaling.setAll(1.6);return m;}}catch{}return null;};
  const crafts=PARKED.map((bi,n)=>{const [bx,bz]=BERTHS[bi];const real=parkedShip();const kit=craftKits[n%2];const nodes=real?[real]:kit.map(m=>{const i=m.createInstance('lq-craft-i');i.parent=parent;i.isPickable=false;return i;});const place2=(x,z,ry)=>{for(const i of nodes){i.position.set(x,real?1.1:0,z);i.rotation.y=ry;}};place2(bx,bz,[.4,-.3,.9][n]);return {berth:bi,nodes,move:place2};});
  // ---- berth terminals (the Blender model, instanced) ----
  const termNodes=[];const placeTerminal=(t,i)=>{let n=null;try{n=root.VoidAssets?.instance?.(TERMINAL_ID,parent);}catch{n=null;}
   if(!n){n=new B.TransformNode('lq-terminal-stand-in',scene);n.parent=parent;const p=B.MeshBuilder.CreateBox('lq-term',{width:.3,height:1.1,depth:.25},scene);p.material=steel;p.position.y=.55;p.parent=n;const sc=B.MeshBuilder.CreateBox('lq-term',{width:.8,height:.55,depth:.1},scene);sc.material=mat('termScreen','#143c40',{em:'#1c8f86'});sc.position.set(0,1.3,0);sc.rotation.x=-.42;sc.parent=n;}
   n.position.set(t.x,0,t.z);n.rotation.y=-Math.PI/2;termNodes.push(n);};
  TERMINAL_AT.forEach(placeTerminal);
  // the player's ship stands at its berth (none in a new campaign with no ship, as at NeoChinatown)
  let ship=null,at=HOME_BERTH;const flags=()=>state?.story?.flags||{};
  if(flags().shipAccess!=='none'){ship=shipModel('starter','friendly',parent,{landed:true});if(ship){const [bx,bz]=BERTHS[HOME_BERTH];ship.position.set(bx,1.1,bz);ship.scaling.setAll(1.6);ship.rotation.y=.3;}}
  const homeCraft=crafts.find(c=>c.berth===HOME_BERTH);if(homeCraft&&ship)homeCraft.nodes.forEach(n=>n.setEnabled(false));
  // Relocate a pool of practical lights between the pad, station and quay. Low uses the first three in each zone.
  const ZL={pad:[[[33,19,-398],'#ffa640',1.5,75],[[-36,19,-440],'#ffa640',1.3,70],[[1.28,4.1,stz-5],'#ffc088',2.65,18],[[-2,4.1,stz+5],'#65bada',2.45,18],[[-4,9,-423],'#ff9a3c',1,60],[[9,4,-300],'#ff9a3c',.8,45]],
   hall:[[[1,4.77,264],'#ffc881',2.25,18],[[-10,4.7,282],'#ffaf6b',1.95,21],[[1,4.76,276],'#64c5db',2.15,19],[[9,4.76,288],'#77c2eb',1.95,22],[[-8,6,310],'#ff7a22',1,20],[[9,5,200],'#ff7a22',.5,30]],
   // the food court and the main walk's north end (low-quay-court.js)
   court:[[[-28.6,CITY_Y+2.39,440],'#89ceff',3.1,12],[[14.6,CITY_Y+2.39,440],'#ff92bf',3.1,12],(court()?[[AXIS,CITY_Y+court().U+2,court().BAR.z],'#9a43ff',1.5,9]:[[-7,CITY_Y+3.4,453],'#ffae5c',1.4,16]),[[-15,CITY_Y+6.5,430],'#9a4dff',1.1,20],[[3,CITY_Y+6.5,444],'#ff7a3a',1.1,20],[[-7,CITY_Y+3,404],'#b0156e',.9,14]],
   // the city: the stairs' top, the main walk, a side passage each side (blue west, pink east, after the light strips) and the canal on both sides
   city:[[[-7,CITY_Y+3,322],'#ff8a30',1,24],[[AXIS,CITY_Y+5,372],'#c5c5c5',.45,25],[[WALK.x0+.7,CITY_Y+3.2,375],SIDE_LIGHT.west.wash,1.35,20],[[WALK.x1-.7,CITY_Y+3.2,375],SIDE_LIGHT.east.wash,1.35,20],[[-59,CITY_Y+3,400],'#25c9c2',.8,32],[[45,CITY_Y+3,400],'#25c9c2',.8,32]]};
  ZL.receiving=[
   [[-70.1,CITY_Y+3.1,338],'#ffddb1',3,12],
   [[-80,CITY_Y+7.6,338],'#a7cfff',3.35,20],
   ...WAREHOUSES.map(w=>[[w.x0-9,CITY_Y+6,w.dock],'#4d9dff',2,27]),
  ];
  ZL.freight=[
   ...WAREHOUSES.map(w=>[[w.x0-9,CITY_Y+6,w.dock],'#4d9dff',2,27]),
   [[-124,CITY_Y+6,365],'#ffa74b',1.6,40],
   [[-76,CITY_Y+3.2,356.5],'#ffae6b',1.45,13]
  ];
  // the nightclubs (low-quay-club.js VENUES): PLUG & PLAY's rose mood (after the VR bedroom), and its mirror image in blue; stage, dining, alcove, kitchen, backstage
  for(const v of club()?.VENUES||[]){
   const west=v.key==='west';
   ZL['club-'+v.key]=v.lights().map((l,i)=>{
    // Use a front three-quarter key and keep enough warm task light in
    // the two work rooms. The exit and the central spot remain coloured.
    const x=l.x+(i===0?(west?1.6:-1.6):0);
    const tint=i===0?(west?'#85baff':'#ff8faa'):i===5?'#ffd0ad':i===4?'#ffdfbd':l.hex;
    return [[x,CITY_Y+l.y,l.z],tint,l.i*(i===5?2.85:i===4?1.66:west||i===0||i===3?1.24:1),l.range];
   });
   // The two canopy lamps share a pool. Show the stage through the
   // entrance before switching to the six interior positions.
   const sign=west?-1:1,door=v.DOOR,room=ZL['club-'+v.key];
   // Keep the stage and front service light on Low. The rear task
   // fixture gets the third slot when the player enters the kitchen.
   if(low)ZL['club-'+v.key+'-prep']=[room[0],room[4],room[2]];
   ZL['canopy-'+v.key]=[
    [[door.x-1.62*sign,CITY_Y+3.12,door.z],'#ffe1cb',2.1,8],
    room[0],ZL.city[west?2:3],room[1],room[2],ZL.city[1]
   ];
  }
  for(let k=0;k<(low?3:6);k++){const l=new B.PointLight('lq-light',B.Vector3.Zero(),scene);l.parent=parent;lights.push(l);}
  const quayBlend=()=>(scene.meshes.filter(m=>{let p=m.parent;while(p&&p!==world)p=p.parent;if(p!==world||/lq-(skyline|reflect|moon|sky)/.test(m.name)||!(m.position.z>150||/court-steam/.test(m.name)))return false;   /* the skyline, its reflection and the moon stay */if(m.sourceMesh)return true;const mt=m.material;return !!mt&&(mt.alphaMode===B.Engine.ALPHA_ADD||mt.alpha<1||!!mt.opacityTexture||!!mt.useAlphaFromDiffuseTexture);}));
  let zone=null;const zoneOf=(z,x=0)=>{if(z<150)return 'pad';if(z<312)return 'hall';if(x<-62&&x>-91&&z>=324&&z<352)return 'receiving';if(x<-68&&z>=YARD.z0&&z<=YARD.z1)return 'freight';
   const c=club(),v=c?.venueAt(x,z);
   if(v){
    const prep=low&&v.rooms.kitchen.some(([x0,x1,z0,z1])=>x>=x0&&x<=x1&&z>=z0&&z<=z1);
    return 'club-'+v.key+(prep?'-prep':'');
   }
   const entry=c?.VENUES.find(({DOOR:d})=>Math.abs(z-d.z)<6&&Math.abs(x-d.x)<10);
   if(entry)return 'canopy-'+entry.key;
   return court()?.inCourt(x,z)?'court':'city';},setZone=zn=>{if(zn===zone)return;const was=zone;zone=zn;if(was==null||(was==='pad')!==(zn==='pad'))for(const m of quayBlend())m.setEnabled(zn!=='pad');   // from the pad (800 m off) the quay's small placed pieces and glows (shopfronts, units, lamps, washes, steam) are specks: off; its buildings stay
   const inClub=/^club-/.test(zn);const west=zn.startsWith('club-west');if(ambient){ambient.diffuse=C(inClub?(west?'#2a3a6c':'#5a2a5c'):'#55638c');ambient.groundColor=C(inClub?(west?'#0c1430':'#2a0c22'):'#2a2018');ambient.intensity=inClub?.9:1;}if(sun)sun.intensity=inClub?.1:.7;   // indoors at the club: no moonlight, a plum fill
   (ZL[zn]||[]).forEach(([p,hex,i,range],k)=>{const l=lights[k];if(!l)return;l.position.set(...p);l.diffuse=C(hex);l.specular=C(hex).scale(.5);l.intensity=i*(low?1:inClub?1.32:1.65);l.range=range;});};setZone('pad');
  for(const [x,z] of [...TOWERS,[-10.5,stz+6]]){const p=B.MeshBuilder.CreateGround('lq-pool',{width:44,height:44},scene);p.material=poolMat;p.position.set(x,.03,z);p.parent=parent;p.isPickable=false;}
  // ---- security vestibule, tunnel (the rail ride), then the city ----
  // One local lamp serves the closest entrance. Fade to zero ahead of the
  // main walkway so each pool stays close to its doorway.
  const entryLamp=new B.PointLight('lq-door-lamp',B.Vector3.Zero(),scene);
  entryLamp.parent=parent;entryLamp.range=4.75;entryLamp.renderPriority=2;
  entryLamp.diffuse=C('#ffe4c9');entryLamp.specular=C('#b2ac9c');entryLamp.intensity=0;
  const pumps=[{x:16,z:392,n:[0,1]},{x:-30,z:392,n:[0,1]},
   {x:16,z:358,n:[0,-1]},{x:-30,z:358,n:[0,-1]}];
  const fronts=APARTMENT_DOORS.concat(pumps);
  function lightEntry(x,z){
   let nearest,dist=5.45;
   if(zone==='city'&&z>326&&z<416&&x>-36&&x<22)for(const d of fronts){
    const dx=x-d.x,dz=z-d.z;
    if(dx*d.n[0]+dz*d.n[1]>.08)continue;
    // Flatten the pool along a long service hatch. Fade before the
    // next apartment reader so the shared light never jumps at full power.
    const r=pumps.includes(d)?Math.hypot(dx,dz*.52):Math.hypot(dx,dz);
    if(r<dist){nearest=d;dist=r;}
   }
   if(!nearest){entryLamp.intensity=0;return;}
   entryLamp.position.set(nearest.x-nearest.n[0]*.81,CITY_Y+2.68,nearest.z-nearest.n[1]*.81);
   entryLamp.intensity=(low?2.3:6.8)*Math.min(1,(5.45-dist)*(pumps.includes(nearest)?1.17:.6));
  }
  // The desktop sharpen pass attenuates finished colour, including menu
  // ink. Ease in across the two approaches. Leave the pad, VR
  // cameras and any other pipeline alone and release the state on exit.
  let courtPass;
  function restoreCourt(){
   if(!courtPass)return;
   delete scene.metadata.courtColorAmount;
   const {sharpen,amount,last}=courtPass;
   if(sharpen.colorAmount===last)sharpen.colorAmount=amount;
   courtPass=null;
  }
  function courtGrade(x,z){
   if(low)return;
   const pipeline=scene.metadata?.lookPipeline,cam=scene.activeCamera;
   const sharp=pipeline?.sharpenEnabled&&!cam?.isRigCamera&&!cam?.cameraRigMode?pipeline.sharpen:null;
   const courtMix=Math.min(1,(z-407)/14,(466-z)/7,(40-Math.abs(x-AXIS))/12);
   const venue=club()?.venueAt(x,z,10);
   const clubMix=venue?Math.min(.9,(z-358)/6,(392-z)/6,Math.max(
    Math.min(x-venue.CLUB.x0+4,venue.CLUB.x1+4-x)/4,
    Math.min(9-Math.abs(x-venue.DOOR.x),8-Math.abs(z-venue.DOOR.z))/5)):0;
   const endMix=Math.min(.86,(9-Math.abs(Math.abs(x-AXIS)-23))/5,
    (7-Math.abs(Math.abs(z-375)-17))/4);
   const stationMix=Math.min(.71,(21-Math.abs(x-6))/9,(34-Math.min(Math.abs(z+353),Math.abs(z-275)))/10);
   const mix=Math.max(0,courtMix,clubMix,endMix,ride ? .71:stationMix);
   if(courtPass&&(courtPass.sharpen!==sharp||!mix))restoreCourt();
   if(!sharp||!mix)return;
   if(!courtPass)courtPass={sharpen:sharp,amount:sharp.colorAmount,last:sharp.colorAmount};
   if(sharp.colorAmount!==courtPass.last)return;
   const base=courtPass.amount;
   scene.metadata.courtColorAmount=sharp.colorAmount=courtPass.last=base+Math.max(0,.72-base)*mix*mix*(3-2*mix);
  }
  // Last main-camera visibility controls animation clocks only. Keep the
  // models drawable even on the first frame after a fast turn.
  let enclosed=false;
  const city=root.VoidLowQuayCity?.build?root.VoidLowQuayCity.build({B,scene,parent,quality,pumps,clubEnclosed:()=>enclosed,K,place,frames,mat,glow,tex,sprite,owned,textures,hide,C,S,lampKit,pole,rail,deck,pier,pierGlow,edge,streak,banner,conc,concD,dark,steel,amber,warm,cool,blue,red,green,yel,hazard,glass,Z,TRACKS,CX,SEG,WY,BLOCKS,r,CITY_Y,waterMat,STAIRS,FACADE_ID}):null;
  // The optional loading bays share a mesh and vertex-colour occlusion.
  // Keep both doors, every cargo interaction and the stock collision plan
  // usable even when arriving from the station before the kit.
  function freightBays(){
   const assets=root.VoidAssets,id='quay:dispatch';
   if(!assets?.requestModel||!assets.onLoaded||!assets.container)return;
   function install(){
    if(parent.isDisposed()||scene.isDisposed)return;
    const c=assets.container(id);if(!c)return;
    const meshes=c.meshes.filter(m=>m.getTotalVertices());
    if(!meshes.length)return;
    if(!meshes[0].material?.metadata?.freightBay){
     const m=new B.StandardMaterial('quay-service-steel',scene);
     m.metadata={freightBay:true};m.specularPower=37;m.specularColor=C('#45494a');
     m.maxSimultaneousLights=8;c.materials.push(m);
     for(const part of meshes){part.material=m;part.useVertexColors=true;part.hasVertexAlpha=false;}
    }
    for(const w of WAREHOUSES){
     const bay=assets.instance(id,parent);if(!bay)continue;
     bay.position.set((w.x0+w.x1)/2,CITY_Y,w.dock);
     for(const part of bay.getChildMeshes())part.isPickable=false;
    }
   }
   if(assets.container(id)){install();return;}
   const stop=assets.onLoaded((key,ok)=>{if(key===id){stop();if(ok)install();}});
   parent.onDisposeObservable.addOnce(stop);
   assets.requestModel(id,{src:'assets/models/low-quay/dispatch.glb'},scene);
  }
  freightBays();
  let pumpRequested=false;
  function fitPumps(){
   const assets=root.VoidAssets,id='quay:sluice';
   if(pumpRequested||!assets?.requestModel||!assets.onLoaded||!assets.container)return;
   pumpRequested=true;
   function install(){
    if(parent.isDisposed()||scene.isDisposed)return;
    const c=assets.container(id),source=c?.meshes.find(m=>m.getTotalVertices());
    if(!source)return;
    if(!source.material?.metadata?.pump){
     const m=new B.PBRMaterial('tide-pump',scene);
     m.metadata={pump:true};m.roughness=.53;m.metallic=.41;
     m.usePhysicalLightFalloff=false;m.maxSimultaneousLights=8;
     c.materials.push(m);source.material=m;source.useVertexColors=true;source.hasVertexAlpha=false;
    }
    entryLamp.includedOnlyMeshes.push(source);
    for(const d of pumps){
     const node=assets.instance(id,parent);if(!node)continue;
     node.position.set(d.x,CITY_Y,d.z);node.rotation.y=d.n[1]>0?0:Math.PI;
     for(const part of node.getChildMeshes()){
      part.isPickable=false;
      entryLamp.includedOnlyMeshes.push(part);
     }
    }
   }
   if(assets.container(id)){install();return;}
   const stop=assets.onLoaded((k,ok)=>{if(k===id){stop();if(ok)install();}});
   parent.onDisposeObservable.addOnce(stop);
   assets.requestModel(id,{src:'assets/models/low-quay/sluice.glb'},scene);
  }

  let receiverAnchor=null,receiverLoading=false,receiverRetry=0;
  // The actor skins use physical falloff. The wall kit and overhead
  // strips use StandardMaterial, so keep the brighter keys off the room.
  function crewKey(anchor,x,h,z,color,intensity){
   if(!anchor||anchor.isDisposed()||scene.isDisposed)return;
   const crew=anchor.getChildMeshes().filter(m=>m.getTotalVertices());
   if(!crew.length)return;
   const key=new B.PointLight(anchor.name+'-key',new B.Vector3(x,CITY_Y+h,z),scene);
   key.parent=parent;key.includedOnlyMeshes=crew;key.renderPriority=3;
   key.range=7;key.intensity=intensity;key.diffuse=C(color);key.specular=C(color).scale(.48);
   for(const part of crew)part._resyncLightSources?.();
   anchor.onDisposeObservable.addOnce(()=>key.dispose());
  }
  async function showReceiver(){
   if(receiverAnchor||receiverLoading||Date.now()<receiverRetry)return;
   receiverLoading=true;
   let container=null,anchor=null;
   try{
    container=await (root.VoidAssets.takeContainer?.(receiver.id)||root.VoidAssets.loadContainer({src:root.VoidMadeNPCs.fileOf(receiver.model)},scene,undefined,receiver.id));
    if(parent.isDisposed()||scene.isDisposed){container.dispose();return;}
    anchor=new B.TransformNode(receiver.id,scene);anchor.parent=parent;
    anchor.position.set(receiver.x,CITY_Y,receiver.z);anchor.rotation.y=Math.PI/2;
    const actor=container.instantiateModelsToScene(n=>'quay-receiver-'+n,false);
    for(const mesh of actor.rootNodes)mesh.parent=anchor;
    root.VoidAssets.ownInstance(actor,anchor);
    crewKey(anchor,-70.2,2.94,WAREHOUSES[0].dock,'#ffdbac',52);
    root.VoidLipSync?.bind(anchor,receiver.id);
    anchor.onDisposeObservable.addOnce(()=>container.dispose());
    actor.animationGroups.find(g=>g.name.endsWith('-idle'))?.start(true);
    receiverAnchor=anchor;
   }catch(error){
    anchor?.dispose();container?.dispose();receiverRetry=Date.now()+15000;
    console.warn('[Low Quay] Warehouse receiver:',error);
   }finally{receiverLoading=false;}
  }
  const story=root.VoidQuayStoryFreight,nia=club().east.NIA;
  let niaPending=false,niaRetry=0;
  function showNia(){
   if(niaPending||Date.now()<niaRetry||root.VoidLowQuayClub?.state?.rehearsal)return;
   niaPending=true;story.actor(scene,parent,'plugplay-nia',niaSource,nia.x,CITY_Y,nia.z,nia.yaw,/Waiting$/i)
    .then(anchor=>crewKey(anchor,nia.x+.95,2.84,nia.z+1.65,'#ffc5bc',27))
    .catch(()=>{niaPending=false;niaRetry=Date.now()+10000;});
  }
  const rules=root.VoidVehicleRules;
  if(rules)root.VoidVehicle?.configure?.('planet-low-quay',{
   spots:[],extraSpots:()=>rigSpots().flatMap((s,i)=>{
    const base={...s,id:String(i),model:rules.RIG_MODEL,spec:rules.RIG_SPEC};
    if(i!==0||!story.stage(state)||story.stage(state)==='done'){
     const road=freightRoad(),parked=road?road.cityTractor(String(i),s):s;return parked?[{...base,...parked}]:[];
    }
    const park=story.parked(state);if(park&&park.id!==story.city)return [];
    return [{...base,...(park||{}),id:story.rig,decorate:made=>{
     // The existing post and roll-up lamps illuminate the PBR truck separately
     // from the StandardMaterial scenery, which uses a different falloff.
     const bay=WAREHOUSES[0];
     const keys=[[bay.x0-21.58,3.22,bay.dock-7,'#ffbf7b',610],[bay.x0-2.92,4.58,bay.dock,'#8bc8ff',255]].map(([x,y,z,color,power])=>{
      const light=new B.PointLight('quay-load-lamp',new B.Vector3(x,CITY_Y+y,z),scene);
      light.range=21;light.diffuse=C(color);light.renderPriority=6;light.intensity=low?power*.31:power;
      made.root.onDisposeObservable.addOnce(()=>light.dispose());
      return light;
     });
     const focus=group=>{
      const targets=group.getChildMeshes().filter(p=>p.material instanceof B.PBRMaterial);
      for(const light of keys){
       light.includedOnlyMeshes.push(...targets);
       light.setEnabled(light.includedOnlyMeshes.length>0);
      }
     };
     story.deck(scene,made.root,state,made.parts.wheel,focus);
    }}];
   }),
   inBounds:yardBounds,renderOffset:(x,z)=>CITY_Y-groundHeight(z,x)
  });
  const aptDoors=root.VoidApartments?.streetDoorsBuild?.({scene,parent,quality,quarter:ID,elevation:CITY_Y});
  // Keep the shader's light list stable when a player crosses the trigger.
  // A ninth light on the whole scene could displace a zone lamp elsewhere.
  entryLamp.includedOnlyMeshes=parent.getChildMeshes().filter(m=>/^(aptst-|lq-entry|lq-tide)/.test(m.name)||m.material?.name==='lq-residential-masonry');
  for(const m of parent.getChildMeshes())if(m.lightSources?.includes(entryLamp)||entryLamp.includedOnlyMeshes.includes(m))m._resyncLightSources?.();
  // ---- finish: merge the static parts ----
  S.done('static').forEach(m=>{if(m.material===stationFloor||m.material?.name==='lq-hfloor')surfaceStation(m);m.isVisible=true;m.freezeWorldMatrix();frozen.push(m);});
  zone=null;setZone('pad');   // again now that the quay is built (its small pieces start off: the player arrives on the pad)   // kits are hidden sources for instancing; the static merge is drawn itself
  // The train tunnel separates two sets of small props by more than 600 m.
  // Do not submit interiors or animated traffic on the far bank. Keep large
  // structures, silhouettes and special cameras on the normal path.
  // A distant animated guest can cost more vertices than a whole warehouse.
  // Use the solid wall parts built above. Never treat a roll-up or staff door
  // as solid. The side of a wall facing the eye must cover the whole person.
  const town=root.VoidLowQuayCity,screens=town?.warehouseScreens?.(api);
  const wallMesh=frozen.find(m=>m.material?.name==='lq-warehouse-skin');
  // A venue is a closed shell with one street opening. Only skip distant
  // geometry if that entire opening is outside the primary view. Leave VR,
  // mirrors, alternate cameras and the doorway on normal frustum checks.
  let sealedRoom=null;
  const rooms=(club()?.VENUES||[]).map(v=>{
   const w=v.DOOR,wall=scene.meshes.find(m=>m.name==='club-static'&&m.material?.name==='lq-'+(v.mirror?'west-':'')+'club-plaster');
   const portal=[];
   for(const x of [-.85,.85])for(const y of [-.3,w.h+.35])for(const z of [-w.half-.5,w.half+.5])portal.push(new B.Vector3(w.x+x,y,w.z+z));
   return {wall,v,portal};
  });
  function interiorOnly(cam,eye){
   if(!eye||cam.name!=='presentation-camera'||cam.cameraRigMode||cam.isRigCamera||cam.rigCameras?.length||
      scene.activeCameras?.length||scene.clipPlane||scene.clipPlane2||scene.clipPlane3||scene.clipPlane4||
      scene.clipPlane5||scene.clipPlane6||scene.forceWireframe||root.VoidDeviceCamera?.active||
      cam.minZ>.3||Math.abs(parent.position.y+CITY_Y)>.001||eye.y<.6||eye.y>3.1)return null;
   for(const {wall,v,portal} of rooms){
    if(!v.inside(eye.x,eye.z,-.45)||!wall?.isEnabled()||!wall.isVisible||wall.visibility!==1||
       wall.material.alpha!==1||wall.material.disableDepthWrite||wall.material.wireframe)continue;
    if(scene.frustumPlanes?.some(p=>portal.every(c=>p.dotCoordinate(c)<-.25)))return v.CLUB;
   }
   return null;
  }
  // From inside a moving car the two opaque cab walls occlude much of
  // the distant city. Project the nearest face of a padded world box
  // through the eye. Only reject boxes fully behind the inset rectangle.
  let cabEye=null;
  function behindCab(box,eye){
   const lo=box.minimumWorld,hi=box.maximumWorld;
   const sign=lo.z>eye.z?1:-1;
   const distance=sign*(sign>0?lo.z-eye.z:hi.z-eye.z)-3;
   const depth=17.9+sign*(trainRoot.position.z-eye.z);
   if(distance<=depth)return false;
   const k=distance/depth;
   return lo.x-3>eye.x+(4.5-eye.x)*k&&hi.x+3<eye.x+(7.5-eye.x)*k&&
          lo.y-3>eye.y+(.6-eye.y)*k&&hi.y+3<eye.y+(3.6-eye.y)*k;
  }
  function insideShuttle(cam,eye){
   if(!ride||!eye||cam.name!=='presentation-camera'||cam.cameraRigMode||cam.isRigCamera||cam.rigCameras?.length||
      scene.activeCameras?.length||scene.clipPlane||scene.clipPlane2||scene.clipPlane3||scene.clipPlane4||
      scene.clipPlane5||scene.clipPlane6||scene.forceWireframe||root.VoidDeviceCamera?.active||cam.minZ>.5||
      Math.abs(eye.x-6)>.5||Math.abs(eye.z-trainRoot.position.z)>10||eye.y<1||eye.y>3)return null;
   const wall=expressCars[0].body,mat=wall?.material;
   if(!mat||!wall.isEnabled()||!wall.isVisible||wall.visibility!==1||mat.alpha!==1||
      mat.disableDepthWrite||mat.needAlphaBlending()||mat.needAlphaTesting()||mat.wireframe)return null;
   const m=wall.computeWorldMatrix(true).m;
   if(m[0]!==1||m[5]!==1||m[10]!==1||m[1]||m[2]||m[4]||m[6]||m[8]||m[9]||
      m[12]!==6||Math.abs(m[13]-.2)>.001||Math.abs(m[14]-trainRoot.position.z)>.001)return null;
   return eye;
  }
  let yardEye=null;
  const beginYard=scene.onBeforeActiveMeshesEvaluationObservable.add(()=>{
   yardEye=null;
   const cam=scene.activeCamera,eye=cam?.globalPosition;
   cabEye=insideShuttle(cam,eye);
   sealedRoom=interiorOnly(cam,eye);enclosed=!!sealedRoom;
   if(!screens||!town.occlusionPreview?.enabled||!eye||eye.x> -92||eye.z<YARD.z0||eye.z>YARD.z1||cam.name!=='presentation-camera'||cam.cameraRigMode||
      cam.isRigCamera||cam.rigCameras?.length||scene.activeCameras?.length||scene.clipPlane||
      scene.clipPlane2||scene.clipPlane3||scene.clipPlane4||scene.clipPlane5||scene.clipPlane6||
      root.VoidDeviceCamera?.active||root.VoidZoom?.now()<1||cam.minZ>.5)return;
   const mat=wallMesh?.material;
   if(!mat||!wallMesh.isEnabled()||!wallMesh.isVisible||wallMesh.visibility!==1||mat.alpha!==1||
      mat.disableDepthWrite||mat.needAlphaBlending()||mat.needAlphaTesting()||mat.wireframe||scene.forceWireframe)return;
   const v=wallMesh.getWorldMatrix().m;
   if(v[0]!==1||v[5]!==1||v[10]!==1||v[1]||v[2]||v[4]||v[6]||v[8]||v[9]||
      v[12]||v[14]||Math.abs(v[13]+CITY_Y)>.001)return;
   yardEye=eye;
  });
  const endYard=scene.onAfterActiveMeshesEvaluationObservable.add(()=>{yardEye=null;cabEye=null;sealedRoom=null;});
  function clubGuest(mesh){
   if(!mesh.skeleton)return false;
   for(let node=mesh.parent;node&&node!==world;node=node.parent){
    if(/^(lq-club-frame-|lq-visitor-)/.test(node.name))return true;
   }
   return false;
  }
  const restoreVisibility=new Map();
  function distanceFilter(mesh){
   const guest=clubGuest(mesh);
   const exteriorFacade=mesh.name.startsWith(FACADE_ID+'-');
   const stock=mesh.name==='static'&&/^lq-(pallet|rack)-/.test(mesh.material?.name);
   const roomOnly=stock||exteriorFacade||/^(quay:|crowd:|lq-club-flat|lq-club-pane|court-(?!booth|table)|lq-visitor-|lq-window-dancer-)/.test(mesh.name);
   // The pier kits and berthed ships are often in the frustum on
   // return. Test each placed mesh, never its shared instance source.
   const railOnly=/^(ship:|(?:pier|pier-glow|streak|banner|deck|rail|pole|edge|fascia|lamp|tower|tunnel|tunnel-lamp|tunnel-glow)-i$)/.test(mesh.name);
   if(!railOnly&&!roomOnly&&!guest&&!/^(lowquay:robot-|utility-vehicle-|club-static|club-booth|station-bench|court-booth|court-table|quay-receiver-|plugplay-nia-)/.test(mesh.name))return;
   if(restoreVisibility.has(mesh)||!mesh.isInFrustum)return;
   // Vehicle roots use world coordinates independent of the translating city.
   // Only include their own meshes and freight in the closed-room test.
   const independent=!mesh.isDescendantOf(world);
   if(independent){
    if(!/^(utility-vehicle-|quay:quay-(loam|wafer)-)/.test(mesh.name))return;
    let rig=mesh.parent;
    while(rig&&rig.name!=='utility-vehicle')rig=rig.parent;
    if(!rig)return;
   }
   const original=mesh.isInFrustum,own=Object.hasOwn(mesh,'isInFrustum');
   function inView(planes){
    if(railOnly&&!cabEye)return original.call(this,planes);
    const cam=scene.activeCamera;
    if(cam&&!cam.rigCameras?.length&&!cam.isRigCamera&&!scene.clipPlane&&cam.globalPosition){
     if(cabEye&&planes===scene.frustumPlanes&&!this.hasInstances&&!this.hasThinInstances&&
        behindCab(this.getBoundingInfo().boundingBox,cabEye))return false;
     if(railOnly)return original.call(this,planes);
     if(sealedRoom&&planes===scene.frustumPlanes&&!this.hasInstances&&!this.hasThinInstances){
      // The imported east tower contains only exterior panels, glazing
      // and canopy. Its combined bounds overlap the entire venue.
      if(exteriorFacade)return false;
      const {minimumWorld:lo,maximumWorld:hi}=this.getBoundingInfo().boundingBox;
      const {x0,x1,z0,z1}=sealedRoom;
      if(hi.x<x0-4||lo.x>x1+4||hi.z<z0-4||lo.z>z1+4)return false;
     }
     if(!roomOnly&&!guest&&cam.globalPosition.z < -110&&!independent&&this.getBoundingInfo().boundingBox.minimumWorld.z>220)return false;
    }
    if(guest&&yardEye&&planes===scene.frustumPlanes&&!this.hasInstances&&!this.hasThinInstances&&
       town.beyondWarehouse(this.getBoundingInfo().boundingBox,yardEye,screens))return false;
    return original.call(this,planes);
   }
   mesh.isInFrustum=inView;
   restoreVisibility.set(mesh,()=>{if(mesh.isInFrustum!==inView)return;if(own)mesh.isInFrustum=original;else delete mesh.isInFrustum;});
  }
  for(const mesh of world.getChildMeshes())distanceFilter(mesh);
  const arrivals=scene.onNewMeshAddedObservable.add(distanceFilter);
  const departures=scene.onMeshRemovedObservable.add(mesh=>{restoreVisibility.get(mesh)?.();restoreVisibility.delete(mesh);});
  function clearVisibility(){
   scene.onBeforeActiveMeshesEvaluationObservable.remove(beginYard);
   scene.onAfterActiveMeshesEvaluationObservable.remove(endYard);
   scene.onNewMeshAddedObservable.remove(arrivals);
   scene.onMeshRemovedObservable.remove(departures);
   for(const restore of restoreVisibility.values())restore();
   restoreVisibility.clear();
  }
  const ripple={t:0};
  // ---- the ride ----
  let ride=null,craftSwap=null,flight=null;const ease=t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;
  const train1=trainRoot,trainZ={pad:-353,city:275};
  let coastalAtPlatform=false,coastalPhase=null;
  const boardAt=(x,z,yaw,title)=>root.VoidCoastalRail.boardDisplay(B,scene,parent,x,3.15,z,yaw,title,owned,textures);
  const coastalBoard=boardAt(15.7,287,-Math.PI/2,'HIGH QUAY LINE / GREENHOUSE');
  const shuttleBoards={city:boardAt(2.6,269,Math.PI/2,'TO LOW QUAY SPACE PORT'),pad:boardAt(2.6,-365,Math.PI/2,'TO LOW QUAY CITY')};
  let trainStop='pad',departure=0,commuting=null,warnedDeparture=0;
  let lastDoorTime=null,doorOpen=1;
  function moveDoors(now,remaining){
   const first=lastDoorTime==null;
   const dt=first?0:Math.min(.12,Math.max(0,(now-lastDoorTime)/1000));
   lastDoorTime=now;
   const open=!commuting&&(ride?ride.t< -1.45:remaining>1.45);
   const before=doorOpen;
   doorOpen=Math.max(0,Math.min(1,doorOpen+(open?1:-1)*dt/1.16));
   if(commuting||ride&&ride.t>=0)doorOpen=0;
   if(!first&&before===doorOpen)return;
   const smooth=v=>v*v*(3-2*v);
   const push=smooth(Math.min(1,doorOpen*5)),travel=smooth(Math.max(0,(doorOpen-.2)/.8));
   for(const {slide,sign} of expressCars[0].doors)slide.position.set(-.222*push,0,sign*1.126*travel);
  }
  const stopName=stop=>stop==='pad'?'Low Quay Space Port':'Low Quay';
  const speaker=()=>({x:TRACKS[0]+.6,y:2.8,z:train1.position.z+(ride?.dir||0)*9});
  function platformPA(phase,stop){
   const z=trainZ[stop];
   if(typeof walker!=='undefined'&&walker&&Math.hypot(walker.x-2,walker.z-z)<18)
    root.VoidRailPA?.say(phase,stopName(stop),{x:2,y:3,z});
  }
  api.live={
   ride(from){if(ride)return false;const dir=from==='pad'?1:-1,z0=trainZ[from],z1=trainZ[from==='pad'?'city':'pad'];ride={t:-4,dur:17,dir,z0,z1,from,started:performance.now(),last:null};
    root.VoidRailPA?.say('departure',stopName(from),speaker);
    ride.yaw=dir>0?0:Math.PI;if(typeof walker!=='undefined'&&walker){walker.yaw=ride.yaw;walker.pitch=0;}return true;},
   rideState:()=>ride,
   coastalBoarding:()=>coastalAtPlatform,
   boardingWindow:()=>!commuting&&!ride&&doorOpen===1&&departure-performance.now()/1000>4.5,
   passengerTrain:()=>({z:train1.position.z,stop:ride||commuting?null:trainStop}),
   riding:()=>!!ride,
   callShip(target){if(flight)return null;const p=plan({shipAccess:flags().shipAccess,at,target,craftAt:crafts.map(c=>c.berth)});if(p.kind!=='move'||!ship)return p;
    const board=(root.walkingLocation||walkingLocation)?.interactions?.find(i=>i.id==='board'||i.action==='board');ship.computeWorldMatrix(true);
    const inv=ship.getWorldMatrix().clone().invert(),local=board?B.Vector3.TransformCoordinates(new B.Vector3(board.position[0],ship.position.y-.1,board.position[2]),inv):null;
    const [fx,fz]=BERTHS[at],[tx,tz]=BERTHS[target],swap=crafts.find(c=>c.berth===target);
    flight={t:0,dur:3.6,fx,fz,tx,tz,y0:ship.position.y,yaw0:ship.rotation.y,yaw1:ship.rotation.y+(Math.random()-.5)*.5,board,local,target,swap,from:at,fromHome:crafts.find(c=>c.berth===at)};
    if(board)board.position=[tx+2,1.7,tz+5];return p;}};   // the board prompt waits at the new berth (set exactly when the ship lands)
  api.live.berth=()=>at;api.live.aptDoors=aptDoors;
  let apartmentTick=null;
  // the landing-pad platform's benches, and Kiko Bloom, who waits at these stations and sometimes rides the shuttle (station-benches.js, kiko-bloom.js)
  const padBenches=root.VoidStationBenches?.build({B,scene,parent,station:'low-quay-pad',quality,material:{steel}});
  const kiko=root.VoidKikoBloom?.create({B,scene,parent,station:'low-quay-city',train:train1});api.live.kiko=kiko;
  const underpassLights=tunnels.lighting(B,scene,parent,[tunnels.pad,tunnels.city],{transitionsOnly:true});
  function tick(time){
   underpassLights.tick(!ride&&typeof walker!=='undefined'?walker:null);
   const now=performance.now();
   if(waterMat.bumpTexture){bump.uOffset=(time*.004)%1;bump.vOffset=(time*.0025)%1;}
   // the second train, looping, and the berth hop
   const coastal=root.VoidCoastalRail.service(1,1,now),phase=coastal.phase;
   coastalAtPlatform=coastal.docked;train2.position.z=trainZ.city-Math.abs(coastal.offset);
   coastalBoard(coastal.docked,coastal.seconds);
   const servicePhase=phase<12?'transit':phase<16?'approach':phase<36?'arrival':phase<40?'departure':'transit';
   if(servicePhase!==coastalPhase){
    coastalPhase=servicePhase;
    const item=typeof walkingLocation!=='undefined'&&walkingLocation?.id==='planet-low-quay'&&walkingLocation.interactions.find(i=>i.id==='rail-1-2');
    if(item)item.label=coastalAtPlatform?'BOARD HIGH QUAY LINE / NEXT: GREENHOUSE':'WAIT FOR HIGH QUAY LINE';
    if(servicePhase!=='transit'&&typeof walker!=='undefined'&&walker&&Math.hypot(walker.x-16,walker.z-284)<12)
     root.VoidRailPA?.say(servicePhase,'Low Quay',{x:16,y:3,z:284});
   }
   if(typeof walker!=='undefined'&&walker&&typeof mode!=='undefined'&&mode==='walking'&&walkingLocation?.id==='planet-low-quay'){
    freightRoad()?.enterWestGate(walker);
   }
   const wz=typeof walker!=='undefined'&&walker?walker.z:-423,wx=typeof walker!=='undefined'&&walker?walker.x:0,gh=ride?0:groundHeight(wz,wx);courtGrade(wx,wz);setZone(zoneOf(wz,wx));lightEntry(wx,wz);
   if(wz>240&&!pumpRequested)fitPumps();
   if(Math.abs(parent.position.y+gh)>1e-4){parent.position.y=-gh;parent.computeWorldMatrix(true);for(const f of frames)f.computeWorldMatrix(true);for(const f of frozen)f.freezeWorldMatrix();}   // the player's eye height is fixed: the world moves down as he climbs
   if(flight){const f=flight;f.t+=Math.min(.1,(f.last==null?0:(now-f.last)/1000));f.last=now;const k=Math.min(1,f.t/f.dur),e=ease(k),lift=Math.sin(Math.min(1,k*1.0)*Math.PI);
    ship.position.set(f.fx+(f.tx-f.fx)*e,f.y0+lift*5,f.fz+(f.tz-f.fz)*e);ship.rotation.y=f.yaw0+(f.yaw1-f.yaw0)*e;
    if(k>=1){if(f.swap){const [sx,sz]=BERTHS[f.from];f.swap.move(sx,sz,.4);f.swap.berth=f.from;f.swap.nodes.forEach(n=>n.setEnabled(true));}
     at=f.target;ship.position.y=f.y0;ship.computeWorldMatrix(true);if(f.board&&f.local){const w=B.Vector3.TransformCoordinates(f.local,ship.getWorldMatrix());f.board.position=[w.x,1.7,w.z];}else if(f.board)f.board.position=[BERTHS[at][0]+2,1.7,BERTHS[at][1]+5];
     if(typeof announce==='function')announce(MESSAGES.arrived);flight=null;}
    else if(f.swap&&k>.5){f.swap.nodes.forEach(n=>n.setEnabled(false));}}
   const clock=now/1000;
   if(!ride){
    if(!departure)departure=clock+18;
    if(!commuting&&clock>=departure-4&&clock<departure&&warnedDeparture!==departure){warnedDeparture=departure;platformPA('departure',trainStop);}
    if(!commuting&&clock>=departure)commuting={from:trainStop,to:trainStop==='pad'?'city':'pad',start:clock};
    if(commuting){
     const k=Math.min(1,(clock-commuting.start)/17);
     train1.position.z=trainZ[commuting.from]+(trainZ[commuting.to]-trainZ[commuting.from])*ease(k);
     if(k>=.72&&k<1&&!commuting.announced){commuting.announced=true;platformPA('approach',commuting.to);}
     if(k===1){trainStop=commuting.to;platformPA('arrival',trainStop);commuting=null;departure=clock+18;}
    }
   }
   if(ride){const R=ride;commuting=null;trainStop=R.from==='pad'?'city':'pad';departure=clock+18;R.t+=R.last==null?0:(now-R.last)/1000;R.last=now;const k=Math.max(0,Math.min(1,R.t/R.dur)),z=R.z0+(R.z1-R.z0)*ease(k);
    if(R.t>=R.dur-4&&!R.announced){R.announced=true;root.VoidRailPA?.say('approach',stopName(trainStop),speaker);}
    train1.position.z=z;
    if(typeof walker!=='undefined'&&walker){walker.x=TRACKS[0];walker.z=z+R.dir*9;}
    if(k>=1){ride=null;const toCity=R.dir>0;if(typeof walker!=='undefined'&&walker){walker.x=0;walker.z=R.z1;walker.yaw=toCity?0:Math.PI;walker.pitch=0;}platformPA('arrival',trainStop);}}
   moveDoors(now,departure-clock);
   for(const [stop,draw] of Object.entries(shuttleBoards)){
    const docked=!ride&&!commuting&&stop===trainStop;
    const remaining=ride?(ride.dur-ride.t)+(trainStop===stop?0:35):commuting?(17-(clock-commuting.start))+(commuting.to===stop?0:35):departure-clock+(docked?0:17);
    draw(docked,remaining);
   }
   if(Math.hypot(wx-nia.x,wz-nia.z)<30)showNia();
   if(Math.hypot(wx-receiver.x,wz-receiver.z)<55)void showReceiver();
   city?.tick?.(time,{x:wx,z:wz});
   aptDoors?.tick(apartmentTick===null?0:Math.min(.1,Math.max(0,time-apartmentTick)));apartmentTick=time;
   kiko?.tick(time,typeof walker!=='undefined'&&walker&&typeof mode!=='undefined'&&mode==='walking'?walker:null,{ride});
  }
  return {tick,dispose(){for(const car of expressCars)for(const light of car.lamps)light.dispose();entryLamp.dispose();restoreCourt();clearVisibility();kiko?.dispose();padBenches?.dispose();underpassLights.dispose();root.VoidRailPA?.stop();aptDoors?.dispose();city?.dispose();for(const l of lights)l.dispose();for(const t of textures)t.dispose();for(const m of owned)m.dispose(false,true);for(const m of kits)m.dispose();api.live=null;
   scene.clearColor=prev.clear;scene.fogMode=prev.fogMode;scene.fogDensity=prev.fogDensity;scene.fogColor=prev.fogColor;ip.exposure=look.exposure;ip.contrast=look.contrast;
   if(sun&&saved.sun){sun.intensity=saved.sun.i;sun.direction=saved.sun.d;sun.diffuse=saved.sun.c;sun.specular=saved.sun.s;}if(ambient&&saved.amb){ambient.intensity=saved.amb.i;ambient.diffuse=saved.amb.d;ambient.groundColor=saved.amb.g;}}};
 }
 if(typeof document!=='undefined'){const wait=setInterval(()=>{if(typeof VoidInteractions==='undefined'||!VoidInteractions.register||typeof announce==='undefined')return;clearInterval(wait);
  VoidInteractions.register('quay-terminal',({item,resume})=>{const live=api.live;const p=live?live.callShip(item.berth):plan({shipAccess:state?.story?.flags?.shipAccess,at:HOME_BERTH,target:item.berth});announce((p||{message:MESSAGES.calling}).message);resume();});
  VoidInteractions.register('plugplay-nia',({resume})=>resume());
  VoidInteractions.register('quay-receive',({resume})=>{announce('Ivo Rusk · Warehouse 01 receiving');resume();});
  VoidInteractions.register('quay-train',({item,resume})=>{const live=api.live;live?.ride(item.at);resume();});},300);}
 if(node)module.exports=api;else root.VoidLowQuay=api;
})(globalThis);
