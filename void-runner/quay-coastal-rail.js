/* Coastal high-speed rail. Remote platforms load independently of the road and
   share one station cross-section, with the concourse six metres above track level. */
(function(root){
 'use strict';
 const tunnels=typeof module!=='undefined'&&module.exports?require('./quay-rail-underpass.js'):root.VoidRailUnderpass;
 const crossing=tunnels.remote;
 const ramps=typeof module!=='undefined'&&module.exports?require('./quay-boarding-ramps.js'):root.VoidBoardingRamps;
 const city='planet-low-quay',green='quay-greenhouse-rail',solar='quay-solar-rail';
 const names=['Low Quay Space Port','Low Quay','Greenhouse','Solar Panel Area','High Quay'];
 const terminal='high-quay-station',security='high-quay-rail-security',stations=[green,solar,terminal],car='quay-coastal-rail-car';
 /* THE CARRIAGE (the owner, 7 Dec 2026: "make it so the player can walk around on it ... add seats and passengers"). One long car, 25 m inside, a bench on each
    side between every pair of window pillars (BENCHES), the aisle between them free to walk. RIDE: seconds from boarding to the departure call, the
    approach call and the arrival (it was 4 / 6 / 10.5 s, too short to walk the car). PASSENGERS: street figures (crowd.js) on about half the benches,
    two more standing by the doors, drawn afresh for every journey; their count follows the graphics quality. */
 const CAR={half:12.5,aisle:1.7};
 // a seated figure's origin sits on the cushion: crowd.js's sitting clip is made for a 0.54 m stool top, the benches' cushions top out at 0.81 m
 const SIT={x:1.55,y:.27};
 const RIDE={depart:4,approach:32,arrive:40};
 /* STOPS ALONG THE LINE (the owner, 8 Dec 2026: "At each stop the player stays on the train"). DWELL: seconds the train waits at a stop between the end of the
    line, doors open, the arrival call and an EXIT AT <STOP> prompt (E); then the departure call and on to the next stop. Tune here. At the end of the line
    (Low Quay going west, High Quay rail security going east) the player still steps off on arrival, as before. */
 const DWELL=30;
 /* Where a leg of the journey is, t seconds after its departure call. 'departing': doors closing, the train still; 'moving' / 'approaching' (the approach call
    is due); then 'end' when this is the end of the line (step off), otherwise 'stopped' at the platform for DWELL and 'onward' when it is time to leave. */
 function phase(t,last){
  if(t<RIDE.depart)return 'departing';
  if(t<RIDE.arrive)return t<RIDE.approach?'moving':'approaching';
  if(last)return 'end';
  return t<RIDE.arrive+DWELL?'stopped':'onward';
 }
 const BENCHES=[];for(const side of [-1,1])for(let z=-11;z<=11;z+=2)BENCHES.push({side,z});
 const PASSENGERS={seated:{low:6,medium:10,high:13,ultra:13},standing:{low:0,medium:2,high:2,ultra:2},
  looks:['npc-casual-f','npc-office-m','npc-student','npc-club-f','npc-courier','npc-casual-m','npc-office-f','npc-elder-f','npc-club-m','npc-veteran','npc-hacker'],
  standingAt:[{x:-1.3,z:11.6,yaw:Math.PI},{x:1.3,z:-11.6,yaw:0}]};
 // who rides this journey: seated on distinct benches (a seated figure faces the aisle), plus standing figures; the same seed always gives the same car
 function riders(seed,quality='medium'){
  let x=(seed>>>0)||1;const r=()=>{x^=x<<13;x>>>=0;x^=x>>>17;x^=x<<5;x>>>=0;return x/4294967296;};
  const free=BENCHES.slice(),out=[],n=Math.min(free.length,PASSENGERS.seated[quality]??PASSENGERS.seated.medium),looks=PASSENGERS.looks;
  for(let i=0;i<n;i++){const b=free.splice(Math.floor(r()*free.length),1)[0];out.push({look:looks[Math.floor(r()*looks.length)],x:b.side*SIT.x,y:SIT.y,z:b.z+(r()-.5)*.3,yaw:-b.side*Math.PI/2,clip:r()<.25?'sit-talk':'sit',seated:true});}
  const m=PASSENGERS.standing[quality]??PASSENGERS.standing.medium;
  for(let i=0;i<m;i++){const at=PASSENGERS.standingAt[i];out.push({look:looks[Math.floor(r()*looks.length)],x:at.x,y:0,z:at.z,yaw:at.yaw,clip:r()<.5?'look':'idle',seated:false});}
  return out;
 }
 const floor=(_,z)=>Math.min(6,Math.max(0,(-8-z)*.5));
 function walkable(x,z,r=0){
  return Math.abs(x)<=4-r&&z>=-8+r&&z<=15-r ||
   Math.abs(x)<=2.4-r&&z>=-24+r&&z<=2;
 }
 function door(id,label,x,y,z,to,spawn,yaw=0){
  return {id,label,position:[x,y,z],range:3,action:'quay-freight-door',to,spawn,yaw};
 }
 function network(north,farms,high){
  const sites=[{id:green,sector:north.sector,p:north.at(farms.arrival+210,43),side:43,y:farms.landY},
   {id:solar,sector:high.island,p:high.at(4020,29),side:29,y:0}];
  const board=(from,to,l)=>({...door('rail-'+from+'-'+to,'BOARD TO '+names[to].toUpperCase(),...ramps.prompt(l),
   to===1?city:stations[to-2],to===1?[17.1,1.68,285]:[0,1.68,6],to===1?Math.PI/2:Math.PI),action:'quay-coastal-board',stop:from,direction:Math.sign(to-from),next:names[to],boardingWaypoint:ramps.waypoint(l)});
  const highArrival={...board(3,4,ramps.east),to:security,spawn:[0,1.68,-9],yaw:0};
  const highReturn=board(4,3,ramps.inbound);
  const cityOutbound={...board(1,2,ramps.outbound),label:'BOARD HIGH QUAY LINE / NEXT: GREENHOUSE'};
  // the leg from stop `from` (1 Low Quay ... 4 High Quay, see names) one stop on in direction dir: the same item that platform's BOARD prompt uses, so the
  // train sets the player down where boarding the next leg would have taken them. null past the end of the line.
  function leg(from,dir){
   const to=from+dir;if(to<1||to>4||Math.abs(dir)!==1)return null;
   if(from===1)return cityOutbound;if(from===4)return highReturn;if(from===3&&to===4)return highArrival;
   return board(from,to,dir<0?ramps.inbound:ramps.east);
  }
  function surface(site){
   return door(site.id+'-entrance','ENTER HIGH-SPEED RAIL',site.p.x,site.y+1.68,site.p.z-2,site.id,[0,7.68,-23]);
  }
  function layout(id){
   const site=sites.find(s=>s.id===id),index=stations.indexOf(id)+2;
   const exit=id===terminal?door('high-quay-station-gate','PASS PEDESTRIAN SECURITY TO HIGH QUAY',0,7.68,-23,'high-quay-city',[0,1.68,-161],0):door(id+'-exit','EXIT TO '+names[index].toUpperCase(),0,7.68,-23,site.sector,[site.p.x,site.y+1.68,site.p.z-5],Math.PI);
   const interactions=[exit,id===terminal?door('high-quay-platform-inspection','ENTER RAIL SECURITY FOR SOLAR PANEL AREA',...ramps.prompt(ramps.inbound),security,[0,1.68,9],Math.PI):board(index,index-1,ramps.inbound)];
   if(index===2)interactions.push(board(index,3,ramps.east));
   if(id===solar)interactions.push(highArrival);
   const lanes=id!==terminal?[ramps.inbound,ramps.east]:[ramps.inbound];
   return {id,name:names[index]+' / High-Speed Rail',planet:id,location:'low-quay',kind:'planet',bounds:[0,0],walkable:(x,z,r)=>walkable(x,z,r)||crossing.walkable(x,z)||lanes.some(l=>Math.abs(z-l.z)<=l.width/2-r&&x*l.dir>=0&&x*l.dir<=Math.abs(l.x)-r),walkFloor:(x,z)=>crossing.height(x,z)||Math.max(floor(x,z),...lanes.map(l=>ramps.height(l,x,z))),
    spawn:[0,1.68,6],yaw:Math.PI,solids:crossing.walls,signs:[],interactions};
  }
  const carriage={id:car,name:'Coastal High-Speed Rail',planet:car,location:'low-quay',kind:'planet',bounds:[CAR.aisle,CAR.half-.35],spawn:[0,1.68,-CAR.half+3],yaw:0,
   solids:PASSENGERS.standingAt.map((p,i)=>({id:'rail-standing-passenger-'+i,position:[p.x,0,p.z],size:[.55,2,.55]})),signs:[],
   // shown only while the train stands at a stop (quay-freight-road.js moves it to the player so E works anywhere in the car)
   interactions:[{id:'rail-exit-at-stop',action:'quay-coastal-exit',label:'EXIT TRAIN',position:[0,1.68,0],range:2,hidden:true}]};
  return {terminal,security,highReturn,sites,stations,car,carriage,cityOutbound,surface,layout,leg};
 }
 // A platform's train, departure board and boarding action all read the same clock.
 function service(stop,dir,now=performance.now()){
  const phase=(now/1000+60+(stop-1)*13+(dir<0?30:0))%60;
  const docked=phase>=16&&phase<40;
  const u=phase<16?1-phase/16:phase<40?0:Math.min(1,(phase-40)/16);
  return {phase,docked,seconds:docked?40-phase:(phase<16?16:76)-phase,offset:dir*(phase<16?-1:1)*175*u*u*(3-2*u)};
 }
 function boardDisplay(B,scene,parent,x,y,z,yaw,title,materials,textures){
  const tex=new B.DynamicTexture('rail-board-'+title,{width:768,height:192},scene,false);
  const mat=new B.StandardMaterial('rail-board',scene);mat.emissiveTexture=tex;mat.disableLighting=true;mat.backFaceCulling=false;
  const panel=B.MeshBuilder.CreatePlane('departures-'+title,{width:5.3,height:1.33,sideOrientation:B.Mesh.DOUBLESIDE},scene);
  panel.parent=parent;panel.position.set(x,y,z);panel.rotation.y=yaw;panel.material=mat;panel.isPickable=false;
  materials.push(mat);textures.push(tex);let previous='';
  const draw=(docked,seconds)=>{
   const count=Math.max(0,Math.ceil(seconds)),status=(docked?'DEPARTS IN  ':'ARRIVES IN  ')+Math.floor(count/60)+':'+String(count%60).padStart(2,'0');
   if(status===previous)return;previous=status;
   const c=tex.getContext();c.fillStyle='#0b1921';c.fillRect(0,0,768,192);c.fillStyle='#82e4db';c.font='bold 44px sans-serif';c.fillText(title,24,64,720);
   c.fillStyle='#ffd678';c.font='bold 65px monospace';c.fillText(status,24,153,720);tex.update();panel.metadata={direction:title,status};
  };
  // Babylon waits for every platform texture before the first simulation tick.
  draw(false,0);
  return draw;
 }
 /* THE STAIRS DOWN (the owner, 7 Dec 2026: "there should be stairs going down into the high speed rail station"; "If they walk in that's most likely where they
    want to go"). The headhouse's floor is a stairwell: steps fall from its open front (-z) under the back wall to a lit landing. In metres from the site's centre
    (x across, z along the road), heights from the ground. The ground over the well is cut away where the terrain allows it (quay-north-farms.js, holes).
    Walking onto the top steps takes the player down (quay-freight-road.js walkIntoRail); E still works from the mouth. trigger: where that happens. */
 const STAIRS={half:2.45,front:-2,back:1.65,steps:16,rise:.2,run:.3,landing:4.1,trigger:{half:2.2,from:-1.55,to:1.6},rearm:4};
 const stairs={
  // the cut in the ground, in road terms (s along the road, side across it)
  hole:site=>({s0:site.p.s+STAIRS.front,s1:site.p.s+STAIRS.back,side0:site.side-STAIRS.half,side1:site.side+STAIRS.half}),
  inMouth(site,x,z){const dx=x-site.p.x,dz=z-site.p.z,t=STAIRS.trigger;return Math.abs(dx)<=t.half&&dz>=t.from&&dz<=t.to;},
  away(site,x,z){return Math.hypot(x-site.p.x,z-(site.p.z+STAIRS.front))>STAIRS.rearm;}};
 function entrance(site,{box,sign,steel,concrete,amber,dark,practical}){
  const {x,z}=site.p,S=STAIRS,w=S.half*2,pitch=Math.atan2(S.rise,S.run);
  for(const n of [-1,1]){box(concrete,x+n*2.7,1.6,z,.35,3.2,4);box(amber,x+n*2.45,1.5,z-1.9,.08,2.9,.08);}
  box(steel,x,3.3,z,6,.35,4.6);box(steel,x,1.5,z+1.8,5.3,3,.3);
  sign('HIGH-SPEED RAIL  ↓',x,2.9,z-2.34,5.1,.8);
  // the steps, each with a lit nosing; the run ends on a landing under the back wall
  const z0=z+S.front+.1,bottom=-S.steps*S.rise,zEnd=z0+S.steps*S.run,deep=bottom-.25;
  box(steel,x,.03,z+S.front-.04,w+.3,.06,.12);
  for(let i=0;i<S.steps;i++){const top=-(i+1)*S.rise,zs=z0+i*S.run;box(concrete,x,(top+deep)/2,zs+S.run/2,w,top-deep,S.run);box(amber,x,top+.012,zs+.04,w-.3,.024,.05);}
  box(concrete,x,bottom-.12,zEnd+S.landing/2,w,.24,S.landing);
  const zFar=zEnd+S.landing,len=zFar-(z+S.front);
  for(const n of [-1,1]){const wx=x+n*(S.half+.1);
   box(concrete,wx,deep/2,z+S.front+len/2,.2,-deep,len);
   // handrail and a run of wall lamps following the steps down
   const rail=Math.hypot(S.steps*S.run,S.steps*S.rise);box(steel,x+n*(S.half-.12),.9-S.steps*S.rise/2,z0+S.steps*S.run/2,.06,.06,rail,0,0,pitch);
   for(let i=2;i<S.steps;i+=4)box(amber,x+n*(S.half-.02),-(i+1)*S.rise+1.75,z0+i*S.run,.05,.09,.55);
   box(amber,x+n*(S.half-.02),bottom+2.2,zEnd+S.landing/2,.05,.09,2.4);}
  box(concrete,x,deep/2,z+S.front-.1,w,-deep,.2);
  box(concrete,x,bottom/2,zFar+.1,w,-bottom+.2,.2);
  // the roof over the lower flight, kept under the ground so it never shows above it
  box(concrete,x,-.34,(z+S.back+zFar)/2,w+.4,.3,zFar-(z+S.back)+.2);
  box(dark,x,-.52,(z+S.back+zFar)/2,w-.4,.04,zFar-(z+S.back)-.4);
  box(amber,x,bottom+2.75,zFar-.05,w-.6,.1,.06);
  sign('PLATFORMS  →',x,bottom+1.85,zFar-.03,3.4,.62);
  // two of the area's warm practical lamps light the flight (absolute heights)
  practical?.(x,site.y-.9,z+.2);practical?.(x,site.y+bottom+2.4,zEnd+S.landing/2);
 }
 function platform(id,{glazing,shaped,box,sign,steel,concrete,amber,glass,dark,line,underpassFinish,trainGroup,stationBoard}){
  const index=stations.indexOf(id)+2;
  tunnels.build(crossing,box,underpassFinish,sign);
  for(const [a,b,c,d] of [crossing.landings[0],crossing.landings[2]]){
   const x=(a+b)/2,z=(c+d)/2;
   box(underpassFinish.concrete,x,-.2,z,b-a,.4,d-c);
   for(const edge of [a,b])box(underpassFinish.steel,edge,.55,z,.1,1.1,d-c);
   box(underpassFinish.wall,x,.5,c,b-a,1,.2);
   sign('PLATFORM UNDERPASS',x,1.6,c+.14,2.55,.45,Math.PI);
  }
  box(concrete,0,-.25,3.5,8,.5,23);
  for(let i=0;i<24;i++){
   const y=(24-i)*.25,z=-19.75+i*.5;
   box(concrete,0,y-.13,z,4.8,.26,.51);
   if(i%4===0)box(amber,0,y+.012,z+.18,4.6,.025,.08);
  }
  box(concrete,0,5.85,-22,4.8,.3,4);
  // Close the step between the stairwell and the platform roof.
  box(concrete,0,7.15,-7.96,4.87,5.26,.28);
  box(dark,0,6.91,-8.15,4.55,3.76,.13);
  for(const n of [-1,1]){
   box(steel,n*2.18,7.1,-8.32,.14,4.82,.28);
   for(let j=0;j<6;j++)box(steel,n*1.03,7.11+j*.24,-8.31,1.89,.085,.28,0,0,.28);
   box(amber,n*1.98,5.96,-8.31,.042,1.38,.08);
  }
  sign(names[index].toUpperCase(),0,6.03,-8.3,3.68,.67);
  // Continuous ledges and light troughs along the stair.
  // Fixed crown channels carry the overhead fixtures. Keep the camera
  // and the ramp route clear of floor-mounted posts.
  for(const [z,y,w] of [[-20.8,9.66,4.76],[-13.2,7.28,4.76],[-4,4.31,7.82],[6,4.31,7.82],[12,4.31,7.82]]){
   if(y===7.28)for(const n of [-1,1])box(steel,n*1.48,8.42,z,.12,2.61,.29);
   box(steel,0,y-.09,z,w,.24,.84);
   box(dark,0,y-.23,z,w*.85,.13,.63);
   for(const n of [-1,1]){
    box(n===1&&z>10?amber:line,n*w*.19,y-.31,z,w*.33,.06,.29);
    for(const k of [.08,.19,.30])box(steel,n*k*w,y-.34,z,.046,.05,.54);
   }
  }
  for(const n of [-1,1]){
   box(steel,n*2.28,4.04,-14,.084,.11,13.48,0,0,Math.atan(.5));
   box(line,n*2.36,3.78,-14,.055,.052,13.42,0,0,Math.atan(.5));
   for(let j=0;j<=6;j++){
    const z=-20+j*2,y=6-j;
    box(steel,n*2.34,y+.92,z,.16,.32,.13);
    box(dark,n*2.35,y+1.86,z,.13,1.28,.29);
    box(amber,n*2.27,y+1.86,z,.04,.52,.12);
   }
   for(let z=-7;z<15;z+=4){
    box(steel,n*3.72,4.1,z,.29,.31,4.05);
    box(dark,n*3.36,4.12,z,.13,.22,4.04);
   }
  }
  for(const n of [-1,1]){
   box(steel,n*2.55,5,-16,.3,10,16);
   box(concrete,n*14,2.4,3,.5,7,43);
   for(let z=-15;z<=22;z+=5){box(steel,n*13.7,2,z,.4,6,.4);box(amber,n*13.48,3.8,z,.1,.18,2.8);}
   box(amber,n*3.83,.02,3.5,.12,.04,23);
   for(let z=-13;z<21;z+=4){
    box(steel,n*9,4.12,z,6,.28,.28,0,n*.16);
    box(dark,n*12.8,3.6,z,.22,.28,4.05);
    box(steel,n*10.8,4.14,z+.65,3.8,.32,.24,0,n*.20);
   }
   for(const offset of [-.8,.8])box(steel,n*6.4+offset,-.72,10,.12,.24,64);
   if(n===1&&index===4)continue;
   const next=names[index+n],lane=n<0?ramps.inbound:ramps.east;
   ramps.draw(lane,box,{steel,amber,dark});
   trainGroup(n);
   box(dark,n*6.4,-.22,4,4.1,.7,23);
   const cx=n*6.4;
   box(steel,cx,.85,4,3.90,1.44,21.8);
   box(dark,cx,2.48,4,3.87,.31,21.8);
   for(const side of [-1,1]){
    box(glazing,cx+side*1.96,1.94,4,.07,.79,21.55);
    for(let z=-6.7;z<15;z+=2.5)box(steel,cx+side*1.96,1.95,z,.13,.92,.17);
    for(let z=-5.8;z<14.6;z+=2.5)box(dark,cx+side*1.23,1.57,z,.15,.61,1.2);
   }
   shaped('streamlined-car-roof',steel,cx,2.32,4,[1,1,1],[[-14.6,.02,.02,-1.15],[-13.3,1.10,.43,-.74],[-11,1.92,.72,-.15],[-9,2,.76],[9,2,.76],[11,1.92,.72,-.15],[13.3,1.1,.43,-.74],[14.6,.02,.02,-1.15]]);
   for(const end of [-1,1]){
    const visor=shaped('cab-visor',glass,cx,2.28,4+end*11.4,[1,1,1],[[-1.15,1.37,.25],[0,1.65,.42],[1.15,1.37,.25]]);
    visor.rotation.x=end*.22;
    for(const side of [-1,1])box(amber,cx+side*.86,1.35,4+end*13.6,.52,.085,.13);
   }
   for(let z=-6;z<=14;z+=2.5){box(dark,cx, .16,z,3.5,.36,1.1);box(steel,cx,2.98,z,.95,.11,.96);}
   box(steel,cx,2.64,4,.32,.18,18.8);
   box(dark,n*4.34,1.35,6,.14,2.55,1.7);box(line,n*4.24,2.63,6,.08,.08,1.7);
   trainGroup(0);
   stationBoard(n,index,(n<0?'LOW QUAY':'HIGH QUAY')+' LINE / '+next.toUpperCase(),n*2.65,3.1,9,n*Math.PI/2);
   sign('BOARD  /  '+next.toUpperCase(),n*2.65,3.3,6,4.7,.75,n*Math.PI/2);
  }
  for(const n of [-1,1]){
   shaped('station-ventilation-trunk',dark,n*8.9,4,4,[1,1,1],[[-14,.40,.35],[14,.40,.35]]);
   for(let z=-8;z<18;z+=4)box(steel,n*8.9,4.13,z,.91,.5,.12);
  }
  box(concrete,0,4.6,5,20,.5,26);
  box(concrete,0,9.9,-16,5.5,.4,17);
  for(const n of [-1,1]){
   box(steel,n*2.86,3.92,9,.085,.84,.085);
   box(steel,n*2.86,3.92,6,.085,.84,.085);
   for(let z=-6;z<=14;z+=4){
    box(steel,n*3.6,3.76,z,.26,.52,.23);
    box(line,n*3.57,3.52,z,.16,.085,2.71);
   }
  }
  for(const side of [-1,1])box(dark,side*5.75,3,16,8.5,7,.5);box(dark,0,7.5,-24.2,5,4,.4);
  sign(names[index].toUpperCase(),0,3.8,15.68,6.4,1);
  sign('STREET EXIT  ↑',0,8.2,-23.93,3.9,.8,Math.PI);
 }
 function carriage(next,{fabric,glazing,shaped,glass,box,sign,steel,concrete,amber,dark,line}){
  const H=CAR.half,L=H*2;
  box(dark,0,-.12,0,4.5,.24,L);box(steel,0,3.3,0,4.5,.2,L);
  for(const n of [-1,1]){
   box(steel,n*2.22,.54,0,.2,1.08,L);box(steel,n*2.22,2.88,0,.2,.75,L);
   box(line,n*1.65,3.18,0,.12,.05,L-1);box(dark,n*3.2,1.6,0,.25,4,L+17);
   for(let z=-H+.5;z<=H-.5;z+=2){box(steel,n*2.22,1.8,z,.22,1.6,.16);box(concrete,n*1.84,.52,z,.64,.22,1.1);}
   for(const b of BENCHES.filter(b=>b.side===n)){const z=b.z;
    shaped('upholstered-seat',fabric,n*1.89,.68,z,[1,1,1],[[-.57,.02,.02],[-.52,.37,.13],[.52,.37,.13],[.57,.02,.02]]);
    box(fabric,n*2.07,1.02,z,.17,.61,1.05,0,-n*.12);
    box(steel,n*1.44,2.70,z,.055,.055,2.03);
    box(steel,n*1.44,2.94,z,.055,.46,.055);
    box(steel,n*1.94,2.95,z,.78,.12,1.94,0,n*.25);
    box(glazing,n*2.2,1.86,z+.91,.035,1.38,1.68);
   }
   for(let z=-H+3.5;z<=H-3.5;z+=6)for(let x=-.65;x<=.65;x+=.16)box(dark,x,3.17,z,.05,.06,5.6);
   box(steel,0,1.65,n*(H+.02),4.5,3.3,.18);
  }
  // the NEXT sign follows the journey on from stop to stop (redraw)
  const board=sign('NEXT  /  '+next.toUpperCase(),0,2.55,H-.12,3.7,.62);
  return {next:name=>board?.redraw?.('NEXT  /  '+name.toUpperCase())};
 }
 /* The passengers (browser only): loaded on demand like Low Quay's diners (low-quay-court.js), dressed like the street's people, never pickable.
    tick(time): load what is missing, now and then one seated passenger talks to the air (sit-talk). */
 function passengers(scene,parent,list){
  const people=list.map((p,i)=>({...p,key:'rail-passenger:'+i,node:null,anim:null,retry:0}));let disposed=false,next=6;
  return {people,tick(time){
   if(disposed)return;
   for(const p of people){
    if(p.node||time<p.retry||!root.VoidAssets||!root.VoidCrowd)continue;
    const key='crowd:'+p.look,n=root.VoidAssets.instance(key,parent);
    if(!n){root.VoidAssets.requestModel(key,{src:'assets/models/crowd/'+p.look+'.glb'},scene);p.retry=time+2;continue;}
    n.position.set(p.x,p.y||0,p.z);n.rotation.y=p.yaw;n.metadata={...n.metadata,railPassenger:p.key};n.getChildMeshes().forEach(m=>{m.isPickable=false;});
    root.VoidCrowd.dress?.(n,p.look,p.key);p.node=n;p.anim=root.VoidCrowd.animate(n,p.look,p.clip==='sit-talk'?'sit':p.clip);
   }
   if(time>=next){next=time+7+((next*7919)%9);const seated=people.filter(p=>p.seated&&p.anim);const p=seated[Math.floor(next)%Math.max(1,seated.length)];p?.anim.playOnce?.('sit-talk','sit');}
  },dispose(){disposed=true;for(const p of people){p.anim?.dispose?.();p.node?.dispose?.();}}};
 }
 const api={network,platform,entrance,STAIRS,stairs,carriage,service,boardDisplay,CAR,RIDE,DWELL,phase,BENCHES,PASSENGERS,SIT,riders,passengers};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.VoidCoastalRail=api;
})(globalThis);
