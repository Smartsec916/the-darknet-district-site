/* What the District's residents do with their time (the owner, 15 Nov 2026): the people who used to stand in one place all day now go and play the arcade
   machines (the ones without a game too), walk into the store and look around, and go to the bar to order a drink or oxygen, then come back to where they
   hang out. About half of the people at the bar wear a clear oxygen mask while they are there.
   - Who: the ambient crew figures the District already places (neochinatown.js: crew-hall-*, crew-vr-watch, crew-bar*). Nothing is added or removed; while a
     resident is at their own spot the game animates them exactly as before.
   - When: by the clock, like Dax (dax.js): every player sees the same person in the same place. Each resident runs the same eight-minute round, offset from
     the others, so they do not all leave together.
   - Where: District plan metres. A walk goes out to the hallway's centre line, along it, and in (the route Dax uses).
   Pure rules (who, where, when) run in Node (tests/district-life.test.cjs). */
(function(root){
 'use strict';
 const SPEED=1.25,ROUND=480;
 const CN=typeof module!=='undefined'&&module.exports?require('./npc-corner.js'):root.VoidNPCCorner;
 // Store-local coordinates, alongside the middle survival case. Iris approaches
 // from the staff side and Tacta from the sales floor, leaving the counter aisle open.
 const STORE_VISIT={tacta:[15.55,47.2],iris:[15.55,48.3]};
 /* Each resident's own spot (where neochinatown.js stands them) and what they look toward there. */
 const HOMES={
  'crew-hall-talk1':{at:[-2.0,40.3],face:[-1.9,41.5],door:40.3},'crew-hall-talk2':{at:[-1.9,41.5],face:[-2.0,40.3],door:41.5},'crew-hall-talk3':{at:[2.0,38.4],face:[0,39.5],door:38.4},
  'crew-hall-watch1':{at:[2.05,57.2],face:[0,56],door:57.2},'crew-vr-watch':{at:[-5.4,33],face:[-9,33.5],door:33,via:[[-3.4,33]]},
  'crew-bar1':{at:[7,36.6],face:[7,38.5],door:33.5,via:[[3.4,33.5],[7,34.6]]},'crew-bar2':{at:[14.5,30],face:[12,32],door:33.5,via:[[3.4,33.5],[12,32.2]]}
 };
 const WHO=Object.keys(HOMES);
 /* Places to go. kind: what is done there (which clips are tried, most wanted first). via: the way in from the hallway's centre line at z = door. */
 const CLIPS={arcade:['interact','watch','idle'],store:['look','watch','idle'],bar:['drink','talk','idle'],oxygen:['idle','talk']};
 const cab=i=>({kind:'arcade',label:'The arcade',at:[-8.75,58.6+i*1.7],face:[-9.9,58.6+i*1.7],door:62,via:[[-3.4,62],[-6.2,62],[-6.2,58.6+i*1.7]]});
 const PLACES=[
  cab(0),cab(2),cab(3),cab(4),
  {kind:'store',label:'The Darknet District store',at:[7.4,44.6],face:[7.4,42.6],door:45.6,via:[[3.4,45.6],[7.4,45.6]]},
  {kind:'store',label:'The Darknet District store',at:[11.2,45.7],face:[11.2,48],door:45.6,via:[[3.4,45.6]]},
  {kind:'store',label:'The Darknet District store',at:[13.6,45.6],face:[15.8,45.6],door:45.6,via:[[3.4,45.6]]},
  {kind:'store',label:'The Darknet District store',at:[9.3,45.7],face:[9.3,48],door:45.6,via:[[3.4,45.6]]},
  {kind:'bar',label:'The bar and oxygen lounge',at:[8.4,36.5],face:[8.4,38.5],door:33.5,via:[[3.4,33.5],[8.4,34.6]]},
  {kind:'bar',label:'The bar and oxygen lounge',at:[9.8,36.5],face:[9.8,38.5],door:33.5,via:[[3.4,33.5],[9.8,34.6]]},
  {kind:'bar',label:'The bar and oxygen lounge',at:[11.4,36.5],face:[11.4,38.5],door:33.5,via:[[3.4,33.5],[11.4,34.6]]},
  {kind:'bar',label:'The bar and oxygen lounge',at:[12.9,36.5],face:[12.9,38.5],door:33.5,via:[[3.4,33.5],[12.9,34.6]]}
 ];
 function rnd(a,b){let h=(Math.imul(a|0,374761393)+Math.imul(b|0,668265263))|0;h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967296;}
 const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 function route(a,b){const av=a.via||[],bv=b.via||[];let same=0;while(same<av.length&&same<bv.length&&dist(av[same],bv[same])<.05)same++;
  let p;
  // Two places behind the same door (two arcade machines, two shelves, two places at the bar): straight from one to the other along the way they share, instead of
  // out to the hallway's centre line and back in through the same door (which was a walk to the middle, an about-face and a walk back: 3 Dec 2026).
  if(same&&Math.abs(a.door-b.door)<.05)p=[a.at.slice(),...av.slice(same).reverse().map(v=>v.slice()),...bv.slice(same).map(v=>v.slice()),b.at.slice()];
  else{p=[a.at.slice()];for(const v of av.slice().reverse())p.push(v.slice());p.push([0,a.door]);if(Math.abs(a.door-b.door)>.05)p.push([0,b.door]);for(const v of bv)p.push(v.slice());p.push(b.at.slice());}
  // Natural cornering (npc-corner.js, the owner, 3 Dec 2026): out of a room and along the hallway on a curve, not two right angles. The ends never move.
  return CN.round(p.filter((q,i)=>i===0||dist(q,p[i-1])>.05),{radius:.75});}
 const length=p=>p.reduce((s,q,i)=>i?s+dist(q,p[i-1]):0,0);
 function along(p,d){for(let i=1;i<p.length;i++){const L=dist(p[i],p[i-1]);if(d<=L||i===p.length-1){const k=L?Math.min(1,d/L):1;return {x:p[i-1][0]+(p[i][0]-p[i-1][0])*k,z:p[i-1][1]+(p[i][1]-p[i-1][1])*k,dx:p[i][0]-p[i-1][0],dz:p[i][1]-p[i-1][1]};}d-=L;}return {x:p[0][0],z:p[0][1],dx:0,dz:1};}
 /* One resident's round `n` (a whole number): at home, to a first place, to a second, home again. Two residents are never sent to the same first place or
    the same second place in one round (the places are dealt out, not drawn). */
 function round(id,n){
  const k=WHO.indexOf(id),home=HOMES[id],N=PLACES.length,first=(Math.floor(rnd(n,11)*N)+k*5)%N;let second=(Math.floor(rnd(n,23)*N)+k*5+5)%N;if(second===first)second=(second+1)%N;
  const steps=[];let t=0;
  /* Two residents' rounds are offset, so one can be sent to a machine, shelf or place at the bar while another is still at it. The one later in WHO then gets a spot
     a step to the side (decided here for the whole stay, so nobody shuffles sideways when the other arrives or leaves), and watches instead of using it. */
  const clock=at=>n*ROUND+at-k*ROUND/WHO.length;
  const spotAt=(index,from,seconds)=>{const p=PLACES[index];let taken=false;
   for(let o=0;o<k&&!taken;o++)for(let u=0;u<=seconds&&!taken;u+=4){const q=stepAt(WHO[o],clock(from+u)).s;taken=q.kind==='stay'&&q.place===index;}
   if(!taken)return p;const fx=p.face[0]-p.at[0],fz=p.face[1]-p.at[1],L=Math.hypot(fx,fz)||1,side=k%2?1:-1;
   return {...p,at:[p.at[0]-fz/L*.8*side-fx/L*.25,p.at[1]+fx/L*.8*side-fz/L*.25],beside:true};};
  const stay=(place,index,seconds,hold)=>{steps.push({kind:hold?'home':'stay',place:index,spot:hold?null:place.at,beside:!!place.beside,start:t,end:t+seconds,mask:!hold&&!place.beside&&place.kind==='bar'&&rnd(n,400+k*7+index)<.5});t+=seconds;};
  const walk=(a,b,to)=>{const path=route(a,b),time=length(path)/SPEED;steps.push({kind:'walk',to,start:t,end:t+time,path});t+=time;};
  const homeFor=50+rnd(n,31+k)*60,forA=60+rnd(n,47+k)*40,forB=50+rnd(n,59+k)*35;
  // (the arrival times used to look for someone already there are close estimates: the walk to a spot beside a place is a step longer or shorter than to the place)
  const A=spotAt(first,homeFor+length(route(home,PLACES[first]))/SPEED,forA),toB=homeFor+length(route(home,A))/SPEED+forA,B=spotAt(second,toB+length(route(A,PLACES[second]))/SPEED,forB);
  stay(home,-1,homeFor,true);walk(home,A,first);stay(A,first,forA);walk(A,B,second);stay(B,second,forB);walk(B,home,-1);
  steps.push({kind:'home',place:-1,start:t,end:Math.max(t,ROUND)+1});return steps;}
 const cache=new Map();
 /* Where a resident is at a moment (seconds since 1970): {home} when they are at their own spot (the game animates them as before), or
    {x, z, yaw (plan), kind:'walk'|'stay', what:'arcade'|'store'|'bar'|null, clips, mask, label}. */
 function stepAt(id,seconds){
  const k=WHO.indexOf(id);if(k<0)return null;const shifted=seconds+k*ROUND/WHO.length,n=Math.floor(shifted/ROUND),t=shifted-n*ROUND,key=id+'|'+n;
  let steps=cache.get(key);if(!steps){steps=round(id,n);cache.set(key,steps);if(cache.size>40)cache.delete(cache.keys().next().value);}
  return {s:steps.find(q=>t>=q.start&&t<q.end)||steps[steps.length-1],t};}
 /* ---- HANGING OUT (the owner, 3 Dec 2026: "some NPCs inside the Darknet District stand in hallways without doing anything or interacting with anyone ... The goal
    is to make their presence feel intentional"). While a resident would only be standing at their own spot, they sometimes go and spend a while somewhere in the
    hallway instead: on one of the two benches, or at a spot by the wall; when two or three of them are there together they face each other and talk in turns.
    - WHEN: the clock is cut into HANG-second windows. In each window one place (a NOOK) is "where people are"; every resident who is at their own spot for the whole
      window decides for themselves (JOIN chance) whether to go. So groups of one, two or three form by themselves, differently each time, and every player sees the
      same thing (it is the clock, like the rest of this file). Nobody is pulled out of the arcade, the store or the bar for it.
    - WHERE: NOOKS are against the walls, inside a wall segment and at least a metre from every doorway (the hallway's doors are at z 31.5-36.5 and 46.5-52.5 west,
      30.5-35.5, 44.5-49.5 and 60.5-64.5 east), and no slot is nearer the middle than 1.1 m: the centre line everybody walks along stays free.
      A slot with `sit` is a place on a bench (the figure's sit clip puts the hips 0.36 m behind its origin); the others are standing places. A standing slot right
      at the wall, looking into the hallway, is the nearest thing to leaning the figures can do: they have no lean clip.
    - WHAT: alone, a resident sits or stands and looks about. Together, one talks (talk / sit-talk) while the others listen, and the turn passes on every few
      seconds; now and then a listener laughs or shrugs if their figure can. They check their device by themselves as before (npc-device.js does that for residents).
    Limits: no one avoids anyone (as in the rest of this file); sitting down and standing up are not animated (the figure is seated when it arrives). */
 const HANG=90,JOIN=.55,TURN=6.5,LEAD=1.5;   // LEAD: a moment at their own spot before setting off (time to turn round after arriving from somewhere else)
 const NOOKS=[
  {id:'bench-east',door:54,slots:[{at:[1.99,53.5],face:[0,53.6],sit:true},{at:[1.99,54.5],face:[0,54.4],sit:true},{at:[1.15,54],face:[2.4,54]}]},
  {id:'bench-west',door:55.5,slots:[{at:[-1.99,55],face:[0,55.1],sit:true},{at:[-1.99,56],face:[0,55.9],sit:true},{at:[-1.15,55.5],face:[-2.4,55.5]}]},
  {id:'wall-east',door:42.3,slots:[{at:[2.42,41.6],face:[1.3,42.2]},{at:[2.42,43],face:[1.3,42.4]},{at:[1.3,42.3],face:[2.42,42.3]}]},
  {id:'wall-west',door:67.2,slots:[{at:[-2.42,66.5],face:[-1.3,67.1]},{at:[-2.42,67.9],face:[-1.3,67.3]},{at:[-1.3,67.2],face:[-2.42,67.2]}]}
 ];
 const atHome=(id,seconds)=>stepAt(id,seconds).s.kind==='home';
 const freeFor=(id,w)=>[0,HANG/3,2*HANG/3,HANG-.01].every(d=>atHome(id,w*HANG+d));
 /* The way from a resident's own spot to a place in the hallway. From a room (the bar, the VR glass): the usual way, out to the centre line and along it. From a spot
    in the hallway on the same side: along that side, 1.25 m out from the middle (clear of the benches and crates, which reach 1.8 m), not across to the centre and back. */
 function hallWay(home,spot){
  const side=Math.sign(home.at[0]);
  if((home.via||[]).length||Math.abs(home.at[0])>2.8||side!==Math.sign(spot.at[0]))return route(home,spot);
  const lane=Math.abs(spot.at[0]-side*1.25)<.2?spot.at[0]:side*1.25,p=[home.at.slice(),[lane,home.at[1]],[lane,spot.at[1]],spot.at.slice()];
  return CN.round(p.filter((q,i)=>i===0||dist(q,p[i-1])>.05),{radius:.6});}
 const hangCache=new Map();
 /* Window w: {nook, who:[ids in slot order], plan:{id -> {slot, out (path), back (path), tOut, tBack}}}; a resident too far away to have 20 seconds there stays home. */
 function gathering(w){
  let g=hangCache.get(w);if(g)return g;
  const nook=NOOKS[Math.floor(rnd(w,900)*NOOKS.length)],who=[],plan={};
  for(const [k,id] of WHO.entries()){
   if(who.length>=nook.slots.length||rnd(w,700+k*13)>=JOIN||!freeFor(id,w))continue;
   const slot=nook.slots[who.length],spot={at:slot.at,face:slot.face,door:nook.door,via:[]},out=hallWay(HOMES[id],spot),back=out.slice().reverse(),tOut=length(out)/SPEED,tBack=tOut;
   if(HANG-LEAD-tOut-tBack<20)continue;
   plan[id]={slot,out,back,tOut,tBack};who.push(id);
  }
  g={nook,who,plan};hangCache.set(w,g);if(hangCache.size>12)hangCache.delete(hangCache.keys().next().value);return g;}
 /* A resident who is hanging out at this moment: the same shape at() returns, or null (at their own spot, as before). */
 function hang(id,seconds){
  const w=Math.floor(seconds/HANG),g=gathering(w),p=g.plan[id];if(!p)return null;const t=seconds-w*HANG-LEAD,k=WHO.indexOf(id);if(t<0)return null;
  if(t<p.tOut){const a=along(p.out,t*SPEED);return {home:false,kind:'walk',x:a.x,z:a.z,yaw:Math.atan2(a.dx,a.dz),what:null,clips:['walk'],mask:false,label:null,hang:g.nook.id};}
  if(t>=HANG-LEAD-p.tBack){const a=along(p.back,(t-(HANG-LEAD-p.tBack))*SPEED);return {home:false,kind:'walk',x:a.x,z:a.z,yaw:Math.atan2(a.dx,a.dz),what:null,clips:['walk'],mask:false,label:null,hang:g.nook.id};}
  // who is really there now (the others may still be on their way, or already leaving)
  const there=g.who.filter(o=>{const q=g.plan[o];return t>=q.tOut&&t<HANG-LEAD-q.tBack;}),sit=!!p.slot.sit,turn=Math.floor(t/TURN),speaker=there.length>1?there[(turn+w)%there.length]:null;
  let face=p.slot.face,clips;
  if(speaker===id)clips=sit?['sit-talk','sit']:['talk','idle'];
  else if(speaker){const r=rnd(w*31+turn,40+k);clips=sit?['sit']:r<.18?['laugh','idle']:r<.3?['shrug','idle']:['idle'];face=g.plan[speaker].slot.at;}   // a listener looks at whoever is talking
  else clips=sit?['sit']:rnd(w*31+turn,60+k)<.5?['look','watch','idle']:['idle'];
  if(speaker===id){const others=there.filter(o=>o!==id),c=[0,0];for(const o of others){c[0]+=g.plan[o].slot.at[0]/others.length;c[1]+=g.plan[o].slot.at[1]/others.length;}if(!sit)face=c;}
  return {home:false,kind:'stay',x:p.slot.at[0],z:p.slot.at[1],yaw:sit?Math.atan2(p.slot.face[0]-p.slot.at[0],p.slot.face[1]-p.slot.at[1]):Math.atan2(face[0]-p.slot.at[0],face[1]-p.slot.at[1]),what:'hang',clips,mask:false,label:null,hang:g.nook.id,sit,with:there.filter(o=>o!==id),talking:speaker===id};}
 function at(id,seconds){
  const st=stepAt(id,seconds);if(!st)return null;const {s,t}=st;
  if(s.kind==='home')return hang(id,seconds)||{home:true,label:null};
  if(s.kind==='stay'){const p=PLACES[s.place],x=s.spot[0],z=s.spot[1];
   return {home:false,kind:'stay',x,z,yaw:Math.atan2(p.face[0]-x,p.face[1]-z),what:p.kind,clips:s.beside?['watch','look','idle']:CLIPS[s.mask?'oxygen':p.kind],mask:s.mask,label:p.label,beside:s.beside};}
  const a=along(s.path,(t-s.start)*SPEED);return {home:false,kind:'walk',x:a.x,z:a.z,yaw:Math.atan2(a.dx,a.dz),what:null,clips:['walk'],mask:false,label:s.to<0?null:PLACES[s.to].label};}
 /* Residents whose own spot is at the bar: about half of them wear a mask there too (fixed per person, so it does not flicker). */
 const homeMask=id=>id==='crew-bar1';
 // Arrival is expressed in campaign minutes after midnight. Duration is measured
 // in seconds of active play, like the other District resident activities.
 function tactaVisits(day){
  const windows=[8,12,17];
  if(rnd(day,2101)<.5)windows.push(21);
  return windows.map((hour,index)=>({
   arrival:hour*60+Math.floor(120*rnd(day,2110+index)),
   seconds:180+Math.floor(241*rnd(day,2120+index))
  }));
 }
 function tactaRoute(home,N,crosswalks,escort,apartments,slot=0,destination=STORE_VISIT.tacta){
  if(home?.quarter!=='oldtown'||!home.front)return null;
  const vec=([x,z])=>({x,z});
  const street=[home.front];
  function approach(destination){
   const segment=escort.walkRoute(vec(street.at(-1)),vec(destination),'oldtown');
   if(!segment)return false;
   for(const point of segment)street.push([point.x,point.z]);
   return true;
  }
  function cross(id,from){
   const ends=crosswalks.get(id).ends;
   if(!approach(ends[from]))return false;
   street.push(ends[1-from]);
   return true;
  }
  // Port Customs interrupts the north pavement. Use the opposite pavement
  // until Main Street, then cross Main Street at the District alley.
  if(home.street==='road'&&home.side==='n'&&home.x<40.5){
   if(!cross('ar-customs',1)||!cross('ar-main',0))return null;
  }
  if(home.front[0]<54&&!cross('ot-alley',0))return null;
  if(!approach(N.toWorld(0,17)))return null;
  const checkpoint=N.toWorld(0,23),hallway=N.toWorld(0,27.5);
  street.push(checkpoint);
  const solids=N.layout('interior').solids.filter(s=>s.position[1]-s.size[1]/2<1.6&&s.position[1]+s.size[1]/2>.1);
  const store=N.toWorld(...destination);
  const interior=escort.gridRoute(vec(hallway),vec(store),solids,{grid:.25,radius:.3});
  if(!interior?.length||dist([interior.at(-1).x,interior.at(-1).z],store)>.12)return null;
  const result={street,interior:[checkpoint,hallway,...interior.map(p=>[p.x,p.z])]};
  return apartmentPath(result,home,apartments,escort,slot);
 }
 function apartmentPath(result,home,apartments,escort,slot){
  const vec=([x,z])=>({x,z});
  if(apartments){
   const geo=apartments.geo(home.style),spot=apartments.residenceSpot(home.style,0),unit=geo.HALL.slots[slot];
   const flat=apartments.layout('flat',home.style),exit=flat.interactions.find(i=>i.action==='apt-exit');
   if(!unit||!spot||!exit)return null;
   const [ox,oz]=apartments.ORIGIN;
   const room=escort.gridRoute({x:ox+spot[0],z:oz+spot[1]},{x:exit.position[0],z:exit.position[2]},flat.solids,{grid:.18,radius:.22});
   if(!room?.length)return null;
   result.flat=[spot,...room.map(p=>[p.x-ox,p.z-oz])];
   result.hall=[[unit.x,unit.z*.78],[unit.x,0],[geo.hallExit[0],geo.hallExit[2]]];
  }
  return result;
 }
 const PATCH_SHIFT=(typeof module!=='undefined'&&module.exports?require('./apartments.js'):root.VoidApartments).PATCH_SHIFT;
 function patchRoute(home,shift,escort,apartments,crosswalks,slot){
  if(!home?.front||home.quarter!=='oldtown')return null;
  const street=[home.front],way=(p)=>({x:p[0],z:p[1]});
  function approach(dest){
   const section=escort.walkRoute(way(street.at(-1)),way(dest),'oldtown');
   if(!section?.length||Math.hypot(section.at(-1).x-dest[0],section.at(-1).z-dest[1])>.12)return false;
   for(const p of section)street.push([p.x,p.z]);
   return true;
  }
  if(home.street==='road'&&home.side==='n'&&home.x<40.5){
   const ends=crosswalks.get('ar-customs').ends;
   if(!approach(ends[1]))return null;
   street.push(ends[0]);
   const main=crosswalks.get('ar-main').ends;
   if(!approach(main[0]))return null;
   // Stay on the west side of Main Street, where the vendor's alley opens.
   street.push(main[1]);
  }
  if(!approach([52.4,-79.2])||!approach([shift.x,shift.z]))return null;
  return apartmentPath({street},home,apartments,escort,slot);
 }
 function patchAt(minute,paths,shift=PATCH_SHIFT,rate=12){
  if(!paths||!Number.isFinite(minute))return null;
  const day=Math.floor(minute/1440),walk=paths.flat||[],hall=paths.hall||[],street=paths.street;
  const sections=[['flat',walk],['hall',hall],['street',street]],seconds=sections.map(([,p])=>length(p)/SPEED);
  const travel=seconds.reduce((sum,t)=>sum+t,0);
  for(const d of [day-1,day,day+1]){
   const jitter=i=>Math.round((rnd(d+1024,i)-.5)*6);
   for(const [slot,a,b] of [[0,shift.open,shift.breakStart],[1,shift.breakEnd,shift.close]]){
    const from=d*1440+a+jitter(slot*2),to=d*1440+b+(b<=a?1440:0)+jitter(slot*2+1);
    const elapsed=(minute-from)*60/rate,remaining=(to-minute)*60/rate;
    if(elapsed < -travel||remaining < -travel)continue;
    const key=d+'-'+slot;
    if(elapsed>=0&&remaining>0)return {area:'street',phase:'sell',key,x:shift.x,z:shift.z,yaw:shift.yaw};
    const returning=remaining<=0;
    let t=returning?travel+remaining:elapsed+travel;
    for(const [i,[area,path]] of sections.entries()){
     if(t<=seconds[i]||i===2){
      const p=along(path,Math.max(0,t)*SPEED);
      return {area,phase:'walk',key,returning,x:p.x,z:p.z,yaw:Math.atan2(p.dx,p.dz)+(returning?Math.PI:0)};
     }
     t-=seconds[i];
    }
   }
  }
  return null;
 }
 const visitDays=new Map(),routeTimes=new WeakMap();
 function tactaAt(day,minute,paths,rate,visitMinutes){
  if(!routeTimes.has(paths))routeTimes.set(paths,['flat','hall','street','interior'].map(area=>length(paths[area]||[])/SPEED));
  const [flatTime,hallTime,streetTime,interiorTime]=routeTimes.get(paths),scanTime=4;
  const travel=flatTime+hallTime+streetTime+scanTime+interiorTime;
  // Late visits can extend past midnight. Look back one day so a reload
  // between goodbye and the apartment door resumes her return journey.
  for(const visitDay of [day-1,day]){
   if(visitDay<1)continue;
   if(!visitDays.has(visitDay)){
    if(visitDays.size>=4)visitDays.delete(visitDays.keys().next().value);
    visitDays.set(visitDay,tactaVisits(visitDay));
   }
   for(const [index,visit] of visitDays.get(visitDay).entries()){
    const duration=visitMinutes==null?visit.seconds:visitMinutes*60;
    const elapsed=((day-visitDay)*1440+minute-visit.arrival)*60/rate;
    if(elapsed < -travel || elapsed>=duration+travel)continue;
    const key=visitDay+'-'+index;
    if(elapsed>=0&&elapsed<duration){
     const [x,z]=paths.interior.at(-1);
     return {area:'interior',phase:'visit',x,z,yaw:Math.PI,key,elapsed,remaining:duration-elapsed};
    }
    const returning=elapsed>=duration;
    let t=returning?travel-(elapsed-duration):elapsed+travel;
    for(const [area,span] of [['flat',flatTime],['hall',hallTime]]){
     if(t<span){
      const p=along(paths[area],t*SPEED);
      return {area,phase:'walk',x:p.x,z:p.z,key,returning,yaw:Math.atan2(p.dx,p.dz)+(returning?Math.PI:0)};
     }
     t-=span;
    }
    const area=t<streetTime?'street':'interior';
    if(t>=streetTime&&t<streetTime+scanTime){
     const [x,z]=paths.street.at(-1);
     return {area:'checkpoint',phase:'scan',x,z,key,returning};
    }
    const p=along(paths[area],(area==='street'?t:t-streetTime-scanTime)*SPEED);
    return {area,phase:'walk',x:p.x,z:p.z,yaw:Math.atan2(p.dx,p.dz)+(returning?Math.PI:0),key,returning};
   }
  }
  return null;
 }
 function visitDialogue(key,seconds,recordings,walkSeconds=0){
  const [day,visit]=key.split('-').map(Number),used=new Set(),timeline=[];
  function select(stage){
   const pool=recordings.filter(e=>e.stage===stage&&!used.has(e.id));
   return pool[Math.floor(rnd(day,visit*100+used.size)*pool.length)];
  }
  const duration=e=>e.lines.reduce((n,l)=>n+l.seconds+.75,0);
  function add(exchange,start){
   used.add(exchange.id);
   for(const line of exchange.lines){
    timeline.push({line,start,end:start+line.seconds});
    start+=line.seconds+.75;
   }
   return start;
  }
  const hello=select('arrival'),bye=select('goodbye');
  if(!hello||!bye)return timeline;
  const goodbyeAt=seconds-duration(bye)-walkSeconds-2;
  let t=add(hello,Math.max(8,walkSeconds+1));
  while(t<goodbyeAt){
   t+=14+10*rnd(day,used.size+visit);
   const next=select('visit');
   if(!next||t+duration(next)+2>goodbyeAt)break;
   t=add(next,t);
  }
  if(timeline.at(-1).end<goodbyeAt)add(bye,goodbyeAt);
  return timeline;
 }
 // The same route clock is sampled in the flat, hallway and both city scenes.
 function sableRoute(A,N,F,C,E){
  const home=A.sable.residence,bar=PLACES.find(p=>p.kind==='bar'),shop=PLACES.find(p=>p.kind==='store');
  const path=tactaRoute(A.door(home.door),N,C,E,A,home.slot,bar.at);
  if(!path)return null;
  const [west,east]=C.get('ot-alley').ends;
  const cut=path.street.findIndex(p=>dist(p,west)<.1);
  if(cut<0)return null;
  const food=F.front(F.STANDS.oldtown),floor=[35,-58.5];
  const steps=[];
  const walk=(area,path)=>steps.push({area,path,phase:'walk',seconds:length(path)/SPEED});
  const stop=(area,at,phase,seconds,clip,yaw=0)=>steps.push({area,path:[at],phase,seconds,clip,yaw});
  const back=p=>p.slice().reverse();
  stop('flat',path.flat[0],'home',180,'idle');
  walk('flat',path.flat);walk('hall',path.hall);
  walk('street',[...path.street.slice(0,cut+1),floor]);
  for(const clip of ['dance-egocentric','dance-stage','dance-knees'])stop('street',floor,'dance',45,clip);
  const toFood=[floor,west,east,[east[0],food[1]],food];
  walk('street',toFood);stop('street',food,'food',35,'talk',Math.PI/2);
  walk('street',[food,[east[0],food[1]],east,...path.street.slice(cut+2)]);
  walk('interior',path.interior);
  stop('interior',path.interior.at(-1),'order',20,'talk',Math.atan2(bar.face[0]-bar.at[0],bar.face[1]-bar.at[1])+Math.PI);
  const browse=route(bar,shop).map(p=>N.toWorld(...p));
  walk('interior',browse);
  stop('interior',browse.at(-1),'browse',65,'watch',Math.atan2(shop.face[0]-shop.at[0],shop.face[1]-shop.at[1])+Math.PI);
  walk('interior',[...back(browse),...back(path.interior)]);
  walk('street',back(path.street));walk('hall',back(path.hall));walk('flat',back(path.flat));
  return steps;
 }
 function sableAt(steps,seconds){
  if(!steps||!Number.isFinite(seconds))return null;
  const total=steps.reduce((sum,s)=>sum+s.seconds,0);
  let t=((seconds%total)+total)%total;
  for(const [key,s] of steps.entries()){
   if(t>=s.seconds){t-=s.seconds;continue;}
   const p=along(s.path,t*SPEED);
   return {key,phase:s.phase,area:s.area,x:p.x,z:p.z,yaw:s.yaw??Math.atan2(p.dx,p.dz),clip:s.clip};
  }
 }
 const pure={sableRoute,sableAt,SPEED,ROUND,HOMES,WHO,PLACES,CLIPS,NOOKS,HANG,gathering,hang,hallWay,stepAt,route,length,along,round,at,homeMask,tactaVisits,tactaRoute,tactaAt,visitDialogue,PATCH_SHIFT,patchRoute,patchAt};
 if(typeof module!=='undefined'&&module.exports){module.exports=pure;return;}
 if(typeof document==='undefined')return;

 // ---- browser ----
 const figs=new Map();let sceneRef=null,observer=null,maskMat=null,tubeMat=null,lastScan=0;
 const now=()=>Date.now()/1000+(root.VoidDistrictLife?.offset||0);
 const interior=()=>{try{return typeof walkingLocation!=='undefined'&&walkingLocation?.id==='neochinatown'&&walkingLocation.area==='interior';}catch{return false;}};
 function mats(scene){const B=root.BABYLON;if(maskMat&&maskMat.getScene()===scene)return;maskMat=new B.StandardMaterial('life-oxygen-mask',scene);maskMat.diffuseColor=new B.Color3(.55,.8,.9);maskMat.emissiveColor=new B.Color3(.02,.05,.06);maskMat.specularColor=new B.Color3(.3,.35,.4);maskMat.alpha=.36;maskMat.backFaceCulling=false;
  tubeMat=new B.StandardMaterial('life-oxygen-tube',scene);tubeMat.diffuseColor=new B.Color3(.7,.85,.9);tubeMat.emissiveColor=new B.Color3(.03,.05,.06);tubeMat.alpha=.6;}
 /* A clear oxygen mask over the nose and mouth with a tube down to the chest: placed on the standing figure's face, then tied to the head so it follows it. */
 function mask(f,on){
  if(!on){if(f.mask){f.mask.dispose();f.mask=null;}return;}if(f.mask&&!f.mask.isDisposed())return;
  const B=root.BABYLON,scene=f.node.getScene(),head=f.node.getDescendants(false).find(t=>/(^|[:_\- ])Head$/.test(t.name)&&t.getAbsolutePosition);if(!head)return;mats(scene);
  f.node.computeWorldMatrix(true);head.computeWorldMatrix(true);const hp=head.getAbsolutePosition(),fwd=B.Vector3.TransformNormal(new B.Vector3(0,0,1),f.node.getWorldMatrix()).normalize(),top=(()=>{try{return f.node.getHierarchyBoundingVectors(true).max.y;}catch{return hp.y+.2;}})();
  const faceY=Math.min(top-.16,Math.max(hp.y+.055,top-.23)),root_=new B.TransformNode('life-oxygen',scene);
  const cup=B.MeshBuilder.CreateSphere('life-oxygen-cup',{diameter:.085,segments:10,slice:.6},scene);cup.material=maskMat;cup.parent=root_;cup.rotation.x=Math.PI/2;cup.scaling.set(.95,.75,1.05);
  const rim=B.MeshBuilder.CreateTorus('life-oxygen-rim',{diameter:.072,thickness:.006,tessellation:14},scene);rim.material=tubeMat;rim.parent=root_;rim.rotation.x=Math.PI/2;rim.position.z=-.012;rim.scaling.set(1,1,1.05);
  const tube=B.MeshBuilder.CreateCylinder('life-oxygen-hose',{diameter:.011,height:.2,tessellation:6},scene);tube.material=tubeMat;tube.parent=root_;tube.position.set(0,-.125,-.022);tube.rotation.x=.28;
  for(const m of root_.getChildMeshes()){m.isPickable=false;m.metadata={oxygenMask:true};}
  root_.position.set(hp.x+fwd.x*.1,faceY,hp.z+fwd.z*.1);root_.rotation.y=Math.atan2(fwd.x,fwd.z);root_.setParent(head);f.mask=root_;}
 function release(f){if(f.driven){f.driven=false;f.node.metadata.life=false;f.node.position.x=f.home.x;f.node.position.z=f.home.z;f.node.rotation.y=f.home.ry;f.clip=null;}}
 function drop(){for(const f of figs.values()){try{mask(f,false);if(!f.node.isDisposed())release(f);}catch{}}figs.clear();if(observer&&sceneRef)try{sceneRef.onBeforeRenderObservable.remove(observer);}catch{}observer=null;sceneRef=null;}
 function scan(scene){
  for(const id of WHO){const f=figs.get(id);if(f&&!f.node.isDisposed())continue;if(f)figs.delete(id);
   const node=scene.transformNodes.find(t=>t.metadata?.character===id&&t.metadata?.crowd&&!t.isDisposed())||scene.meshes.find(t=>t.metadata?.character===id&&t.metadata?.crowd&&!t.isDisposed());if(!node)continue;
   const ctrl=root.VoidCrowd?.controller?.(node);if(!ctrl)continue;figs.set(id,{id,node,ctrl,look:node.metadata.crowd,home:{x:node.position.x,z:node.position.z,ry:node.rotation.y},driven:false,clip:null,mask:null});}}
 function step(){
  const scene=sceneRef;if(!scene||scene.isDisposed||!interior()){drop();return;}
  const t=now(),ms=performance.now();if(ms-lastScan>1500){lastScan=ms;scan(scene);}
  for(const f of figs.values()){if(f.node.isDisposed())continue;const s=at(f.id,t);
   if(!s||s.home){
    if(f.driven){f.node.position.x=f.home.x;f.node.position.z=f.home.z;let d=f.home.ry-f.node.rotation.y;d=Math.atan2(Math.sin(d),Math.cos(d));   // just back: turn to face the usual way, then hand over to the scene's own idle
     if(Math.abs(d)>.06){f.node.rotation.y+=d*.14;if(f.clip!=='idle'){f.clip='idle';try{f.ctrl.play('idle');}catch{}}mask(f,homeMask(f.id));continue;}}
    release(f);mask(f,homeMask(f.id));continue;}
   if(!f.driven){f.driven=true;f.node.metadata.life=true;}
   f.node.position.x=s.x;f.node.position.z=s.z;let d=s.yaw-f.node.rotation.y;d=Math.atan2(Math.sin(d),Math.cos(d));f.node.rotation.y+=d*.14;
   const have=root.VoidCrowd.clips[f.look]||[],clip=s.clips.find(c=>have.includes(c))||'idle';if(clip!==f.clip){f.clip=clip;try{f.ctrl.play(clip);}catch{}}
   mask(f,s.kind==='stay'&&s.mask);}}
 setInterval(()=>{const scene=root.VoidBabylon?.scene;if(sceneRef&&(scene!==sceneRef||!interior()))drop();
  if(!sceneRef&&scene&&interior()&&root.VoidCrowd?.controller){sceneRef=scene;lastScan=0;observer=scene.onBeforeRenderObservable.add(step);}},1000);
 let visitMemory,activeVisitLine=null;
 function visitGesture(speaker){
  const audio=root.VoidAudio?.voiceStatus,line=activeVisitLine;
  if(!audio?.active||line?.speaker!==speaker||audio.text!==line.text)return 'idle';
  if(/laugh|giggl/i.test(line.delivery||''))return 'laugh';
  if(/sarcast|dry|deadpan/i.test(line.delivery||''))return 'shrug';
  return 'talk';
 }
 // Distances are in Store metres. Ease into contact and release before either NPC walks away.
 function greetingPose(visit){
  const beats=[['hug',visit.elapsed-12,.78],['hands',visit.elapsed-32,.61],['kiss',20-visit.remaining,.93]];
  for(const [kind,t,step] of beats){
   if(t<=0||t>=7)continue;
   const fraction=Math.min(1,t/2,(7-t)/2),weight=fraction*fraction*(3-2*fraction);
   return {kind,weight,step:step*weight};
  }
  return null;
 }
 function contactArms(node){
  const joints=node.getChildTransformNodes(false);
  const arms=['Left','Right'].map(side=>['Arm','ForeArm','Hand'].map(part=>joints.find(j=>j.name.endsWith(':'+side+part))));
  return arms.flat().every(j=>j?.rotationQuaternion)?arms:null;
 }
 function storeContact(holder){
  const scene=holder.getScene(),saved=new Map();
  let intent=null,source=null,pair=null;
  const before=scene.onBeforeAnimationsObservable.add(()=>{
   for(const [joint,q] of saved)if(!joint.isDisposed())joint.rotationQuaternion.copyFrom(q);
   saved.clear();
  });
  const after=scene.onAfterAnimationsObservable.add(()=>{
   if(!intent||!source||source.isDisposed())return;
   const [a,b]=pair,point=j=>j.computeWorldMatrix(true).getTranslation();
   const delta=point(a[0][0]).add(point(a[1][0])).subtract(point(b[0][0])).subtract(point(b[1][0])).scale(.5);
   if(delta.length()>1.25)return;
   for(const [index,own,other] of [[0,a,b],[1,b,a]]){
    for(const [side,arm] of own.entries()){
     if(intent.kind==='hands'&&side!==index)continue;
     const opposite=other[1-side],shoulder=point(arm[0]),mate=point(opposite[0]);
     const goal=shoulder.add(mate).scale(.5);
     if(intent.kind==='hug')goal.copyFrom(mate).addInPlace(delta.scale(index===0?-.14:.14));
     goal.y-=intent.kind==='hands'?.25:intent.kind==='kiss'?.2:.08;
     for(const joint of arm.slice(0,2))saved.set(joint,joint.rotationQuaternion.clone());
     root.VoidCrowd.reachHand(arm,goal,index===0?0:Math.PI);
     for(const joint of arm.slice(0,2))root.BABYLON.Quaternion.SlerpToRef(saved.get(joint),joint.rotationQuaternion,intent.weight,joint.rotationQuaternion);
    }
   }
  });
  holder.onDisposeObservable.addOnce(()=>{
   scene.onBeforeAnimationsObservable.remove(before);scene.onAfterAnimationsObservable.remove(after);
  });
  return pose=>{
   intent=null;
   if(!pose)return;
   if(!source||source.isDisposed()||!pair||pair[0][0][0].isDisposed()){
    source=scene.transformNodes.find(n=>n.metadata?.made==='tacta')||scene.meshes.find(n=>n.metadata?.made==='tacta');
    const a=contactArms(holder),b=source&&contactArms(source);
    pair=a&&b?[a,b]:null;
   }
   if(pair)intent=pose;
   return !!intent;
  };
 }
 function shopVisit(iris){
  let progress=0,clip='',recordings=[],duo=null,lastLine=null,currentStage='',sharedKey='',sharedScript=[],lastTick=null,contactStep=0;
  root.VoidVoiceClips?.tactaExchanges?.then(lines=>{recordings=lines;});
  const path=[iris.home,[STORE_VISIT.iris[0],iris.home[1]],STORE_VISIT.iris];
  const metres=length(path),contact=storeContact(iris.holder);
  let focus=null,guestHead=null;
  iris.visitLook=()=>{
   if(!focus)return null;
   if(!guestHead||guestHead.isDisposed()){
    guestHead=iris.holder.getScene().transformNodes.find(n=>n.name==='crowd:npc-tacta-mixamorig:Head');
   }
   return guestHead?.getAbsolutePosition()||{x:focus.x,y:1.6,z:focus.z};
  };
  return {get away(){return progress>0;},tick(dt,staffBusy){
   if(!iris.ready||staffBusy){contact(null);focus=null;return;}
   const v=root.VoidMadeNPCs?.tactaOuting?.();
   const visiting=v?.phase==='visit'&&root.VoidMadeNPCs?.live?.visible?.('tacta');
   const walking=typeof mode!=='undefined'&&mode==='walking';
   const available=walking&&!root.VoidWarFlyingScanner?.installed;
   const shared=Number.isFinite(root.VoidRemotePlayers?.serverNow?.());
   const goal=visiting&&available?(shared?Math.min(metres,v.elapsed*SPEED,v.remaining*SPEED):metres):0;
   const now=performance.now(),step=shared&&lastTick!==null?Math.min(1,(now-lastTick)/1000):dt;
   const next=shared&&lastTick===null?goal:progress<goal?Math.min(goal,progress+step*SPEED):Math.max(goal,progress-step*SPEED);
   lastTick=now;
   const moving=next!==progress,hadVisit=progress>0;
   const pose=next===metres&&visiting&&available?greetingPose(v):null;
   const touching=contact(pose);
   focus=next===metres&&visiting&&available?v:null;
   if(moving||next>0){
    const pose=along(path,next),h=iris.holder,dir=next<progress?-1:1;
    h.position.x=pose.x;h.position.z=pose.z;
    const yaw=next===0?Math.PI:moving?Math.atan2(dir*pose.dx,dir*pose.dz):Math.PI;
    h.rotation.y+=Math.atan2(Math.sin(yaw-h.rotation.y),Math.cos(yaw-h.rotation.y))*Math.min(1,dt*6);
   }
   const offset=touching?pose.step:0,stepping=Math.abs(offset-contactStep)>.04*dt;
   if(touching)iris.holder.position.z-=offset;
   if((hadVisit||next>0)&&typeof walkingLocation!=='undefined'){
    const prompt=walkingLocation?.interactions?.find(i=>i.id==='district-iris');
    if(prompt){
     const [x,z]=root.VoidNeoChinatown.toWorld(...(next>0?
      [iris.holder.position.x,iris.holder.position.z]:[12.5,46.2]));
     prompt.position[0]=x;prompt.position[2]=z;
    }
   }
   contactStep=offset;
   progress=next;
   const wanted=moving||stepping?'walk':progress?visitGesture('iris'):'idle';
   if((hadVisit||progress)&&clip!==wanted){iris.play(wanted);clip=wanted;}
   const camera=iris.holder.getScene().activeCamera?.globalPosition;
   const nearby=!!camera&&visiting&&Math.hypot(camera.x-v.x,camera.z-v.z)<9;
   const audio=root.VoidAudio,status=audio?.voiceStatus;
   const own=lastLine&&status?.id===lastLine.speaker&&status.text===lastLine.text;
   const inside=available&&nearby&&progress===metres;
   const stage=visiting?(v.remaining<32?'goodbye':v.elapsed<45?'arrival':'visit'):'';
   if(!inside){
    if(own&&status.active)audio.cancel();
    return;
   }
   function say(line){
    lastLine=line;activeVisitLine=line;
    const {speaker,text}=line;
    if(typeof announce==='function')announce((speaker==='iris'?'Iris':'Tacta')+' · '+text);
    const source=speaker==='iris'?iris.holder.getAbsolutePosition():v;
    if(typeof walker!=='undefined'&&walker)audio?.speakNearby(speaker,text,source,walker);
   }
   if(shared){
    if(sharedKey!==v.key&&recordings.length){
     sharedScript=visitDialogue(v.key,v.elapsed+v.remaining,recordings,metres/SPEED);
     sharedKey=v.key;
    }
    const cue=sharedScript.find(c=>v.elapsed>=c.start&&v.elapsed<c.end);
    if(cue&&v.elapsed-cue.start<1.5&&cue.line!==lastLine&&!status?.active&&!document.hidden)say(cue.line);
    return;
   }
   if(visitMemory?.key!==v.key){
    visitMemory={key:v.key,used:new Set(),duo:null,stage:''};
   }
   duo=visitMemory.duo;currentStage=visitMemory.stage;
   const script=round=>{
    const pool=recordings.filter(e=>e.stage===stage&&!visitMemory.used.has(e.id));
    const [day,index]=v.key.split('-').map(Number);
    const exchange=pool[Math.floor(rnd(day,100*index+round)*pool.length)];
    if(!exchange)return [];
    visitMemory.used.add(exchange.id);
    return exchange.lines;
   };
   if(stage!==currentStage&&!duo?.waiting&&!duo?.queue?.length){duo=null;currentStage=stage;}
   const r=root.VoidAdvancedInteractions?.roomDuoStep(duo,{inside,present:inside&&recordings.length>0,
    blocked:!walking||document.hidden||!!(status?.active&&!own),playing:!!(own&&status.active),
    now:performance.now(),members:['tacta','iris'],script:()=>script(0),cooldownMs:0,
    refill:stage==='visit'?{gap:()=>16000,script,max:8}:null});
   if(!r)return;
   duo=r.state;visitMemory.duo=duo;visitMemory.stage=currentStage;
   if(r.cancel&&own&&status.active)audio.cancel();
   if(r.line)say(r.line);
  }};
 }
 root.VoidDistrictLife={...pure,shopVisit,visitGesture,offset:0,get driven(){return [...figs.values()].filter(f=>f.driven).map(f=>f.id);},get masked(){return [...figs.values()].filter(f=>f.mask&&!f.mask.isDisposed()).map(f=>f.id);},get figures(){return [...figs.keys()];}};
})(typeof globalThis!=='undefined'?globalThis:this);
