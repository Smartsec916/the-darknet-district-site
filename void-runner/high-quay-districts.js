/* High Quay's Communion quarter (Faith and Profit, Phase 2; docs/development/FAITH_AND_PROFIT.md): five street-level places built onto the city's
   existing blocks, and the people found at them. Sanctuary, cybernetics clinic, administration, industrial greenhouse, and the housing where arrivals
   from the Nexus live. Each place opens onto the street under a canopy on the south face of its block (the same side the food counters use).
   Data and layout are pure (tests read them); art() draws with the coastal scenes' shared kit (quay-freight-art.js).
   People's lines and the notice texts are new writing for this chapter and are listed for the owner's review in docs/void-runner/FAITH_AND_PROFIT_LORE.md. */
(function(root){
 'use strict';
 // The block grid, as high-quay.js lays it out (kept in step by tests/high-quay-districts.test.cjs).
 const block=seed=>{const row=Math.floor(seed/6)-3,col=seed%6-3;return {x:col*56+28,z:row*56+28,w:34+seed*7%9,d:34+seed*5%8};};
 const DEPTH=4.8,COLUMN_SIDE=4.1,COLUMN_BACK=1.15;   // the sanctuary's two smaller columns: either side of the main one, behind the line of benches
 const places=[
  ['sanctuary','Communion Sanctuary',26,14,'COMMUNION SANCTUARY','Open at all hours. The carrier tone heard here is a local signal. It is not the Nexus network. Sit as long as you like.'],
  ['clinic','Cybernetics Clinic',33,12,'CYBERNETICS CLINIC · FITTING AND REPAIR','Fitting, repair and recalibration. Dock injuries are seen without an appointment. Ask at the counter before any work is done.'],
  ['administration','High Quay Administration',27,16,'HIGH QUAY ADMINISTRATION','Permits, manifests and resettlement. Stale is neutral ground: every cargo is declared here, whoever ships it.'],
  ['greenhouse','Industrial Greenhouse',24,20,'INDUSTRIAL GREENHOUSE 02','Automated growing racks under local control. Produce goes to the High Quay market and to outbound freight.'],
  ['housing-west','Nexus Arrivals Housing',30,18,'NEXUS ARRIVALS HOUSING · WEST','Housing for people who left the Nexus. The notice wall holds the names of people looking for family. Add a name at the administration desk.'],
  ['housing-east','Nexus Arrivals Housing',31,18,'NEXUS ARRIVALS HOUSING · EAST','Meals are served at the counter twice a day. Work papers are issued by High Quay Administration.']
 ].map(([id,name,seed,width,title,notice])=>{const b=block(seed);return {id:'hq-'+id,kind:id.replace(/-(west|east)$/,''),name,seed,width,title,notice,x:b.x,z:b.z-b.d/2};});
 const at=id=>places.find(p=>p.id==='hq-'+id);
 /* The people. Same row shape as high-quay.js residents (id, name, role, model, variant, x, z, line); positions are given relative to a place's
    street front (dx along the street, dz out from the wall) so a place can move without stranding them. Models are ones already in the game. */
 const people=[
  ['lumen-4','Lumen-4','Sanctuary keeper','communion-tech','sanctuary',-4.6,5.6,'The sanctuary is open to anyone. Sit, listen to the carrier tone, and leave when you like. Nobody here will ask what you believe.'],
  ['teodor-hale','Teodor Hale','Congregant','npc-casual-m','sanctuary',4.8,5.9,'I was raised to hear the network as a voice. Since the Nexus went quiet, I come here and I am not sure what I am listening for.'],
  ['halcyon-12','Halcyon-12','Fitting technician','cyborg-01','clinic',-3.6,5.6,'Most of my work is ordinary. A loader\'s wrist, a pilot\'s eye. The meaning people attach to it afterwards is theirs, not mine.'],
  ['bram-okoro','Bram Okoro','Dock loader','communion-worker','clinic',4.2,5.8,'This arm lifts twice what the old one did, and it does not ache in the cold. That is all the faith I need from it.'],
  ['wynn-adaro','Wynn Adaro','Resettlement registrar','npc-office-f','administration',-5.2,5.6,'Arrivals from the Nexus register with me. Housing first, then work papers. We are behind, and the ships keep coming.'],
  ['rhett-garland','Rhett Garland','Grain broker','order-farmhand','administration',5.6,5.8,'I sell grain to people who pray to machines. My brother will not speak to me about it. His children eat because of it.'],
  ['tally-3','Tally-3','Grow-systems operator','communion-worker','greenhouse',-6.5,5.6,'Forty racks and one operator. The growers up the coast would call that a sin. We sell to the same market, and their tomatoes are better.'],
  ['sela-ioannou','Sela Ioannou','Nexus arrival','npc-elder-f','housing-west',-4.4,5.6,'At home the house knew when I was hungry. Here I have to remember to buy bread. I am learning. It is slower than people think.'],
  ['marek-osei','Marek Osei','Nexus arrival, repair worker','vesper-mechanic','housing-west',5,5.9,'I fixed relay housings on the Nexus. Here I fix door locks. Work is work. I would rather build than wait for a signal.'],
  ['ines-calder','Ines Calder','Nexus arrival','npc-outskirts-f','housing-east',-3.8,5.7,'They say the network is gone. I think it is quiet. I leave my receiver on at night in case it is only quiet.']
 ].map(([id,name,role,model,place,dx,dz,line])=>{const p=at(place);return {id,name,role,model,variant:'orig',x:p.x+dx,z:p.z-dz,line,place:p.id};});
 const wall=(id,x,z,w,d,h=4)=>({id,position:[x,h/2,z],size:[w,h,d]});
 /* What stands in the way at each place. Everything sits within DEPTH of the wall; the street beyond stays clear. */
 function solids(){
  const out=[];
  for(const p of places){
   const {x,z,width:w,id,kind}=p,mid=z-DEPTH/2;
   for(const n of [-1,1])out.push(wall(id+'-pylon-'+n,x+n*(w/2-.3),z-DEPTH+.3,.6,.6));
   if(kind==='sanctuary'){out.push(wall(id+'-column',x,mid,1,1));for(const n of [-1,1])out.push(wall(id+'-column-'+n,x+n*COLUMN_SIDE,z-COLUMN_BACK,.7,.7));for(const n of [-1,1])for(const k of [0,1])out.push(wall(id+'-bench-'+n+k,x+n*(2.8+k*2.6),mid,1.8,.6,1));}
   if(kind==='clinic'){out.push(wall(id+'-counter',x-2.4,z-1.2,4.4,1),wall(id+'-chair',x+3.2,z-1.6,1,2.1,1.4));}
   if(kind==='administration'){out.push(wall(id+'-desk',x,z-1.8,9,1));for(const n of [-1,1])out.push(wall(id+'-rail-'+n,x+n*2.2,z-3.7,.12,1.8,1.1));}
   if(kind==='greenhouse'){for(const dx of [-7,-3.5,3.5,7])out.push(wall(id+'-rack-'+dx,x+dx,z-2,2.4,2.6));out.push(wall(id+'-tank',x,z-1.6,1.6,1.6));}
   if(kind==='housing'){out.push(wall(id+'-counter',x-5,z-1.2,5,1),wall(id+'-crates',x+5.5,z-1.5,3.2,2.2));}
  }
  return out;
 }
 /* The notice at each place: on a post beside the east pylon, read from the street. */
 const noticeAt=p=>[p.x+p.width/2+1.3,1.65,p.z-3];
 function interactions(){return places.map(p=>({id:p.id,action:'hq-notice',place:p.id,label:'READ THE NOTICE · '+p.name.toUpperCase(),position:noticeAt(p),range:2}));}
 function art({B,scene,world,box,sign,practical,material,steel,concrete,glass,dark,amber}){
  const signal=material('hq-quarter-signal','#8fd4ee',.4,0,'#8fd4ee'),white=material('hq-quarter-clinic-light','#cfd9dc',.5,0,'#dfe9ec'),grow=material('hq-quarter-grow-light','#c58fc0',.5,0,'#d79ad0');
  const leaf=material('hq-quarter-leaf','#3f6a3c',.85,0),panel=material('hq-quarter-panel','#3d464e',.7,.2),cloth=material('hq-quarter-awning','#6a4636',.95,0),paper=material('hq-quarter-paper','#b9b39f',.9,0,'#57544a');
  const warm=material('hq-quarter-warm-light','#d8a45f',.5,0,'#e0a04e');
  const cyl=(m,x,y,z,dia,h)=>{const c=B.MeshBuilder.CreateCylinder('hq-quarter-tank',{diameter:dia,height:h,tessellation:18},scene);c.material=m;c.parent=world;c.position.set(x,y,z);c.isPickable=false;return c;};
  for(const p of places){
   const {x,z,width:w,kind}=p,mid=z-DEPTH/2,front=z-DEPTH;
   // the shared frame: a back panel on the building, a canopy, two pylons, the name on the canopy's edge and the notice post
   box(panel,x,2.3,z-.45,w,4.6,.2);   // stands proud of the block's own lobby glazing (high-quay.js), which it covers
   box(dark,x,4.75,mid,w+.6,.3,DEPTH+.5);box(steel,x,4.5,front,w+.6,.2,.3);
   for(const n of [-1,1]){box(steel,x+n*(w/2-.3),2.3,front+.3,.6,4.6,.6);box(amber,x+n*(w/2-.3),.4,front+.3,.66,.1,.66);}
   sign(p.title,x,4.05,front-.2,Math.min(w-1,9.5),.62);
   const [nx,,nz]=noticeAt(p);box(steel,nx,.9,nz+.9,.12,1.8,.12);box(dark,nx,1.75,nz+.9,.9,.6,.08);box(paper,nx,1.75,nz+.85,.74,.46,.02);
   for(const n of [-1,1])practical(x+n*w*.25,3.9,mid);
   if(kind==='sanctuary'){
    // tall fins up the building with a thin line of signal light between them; a single dark column to sit around
    for(let dx=-w/2+1;dx<=w/2-1;dx+=2){box(steel,x+dx,7.5,z-.85,.3,15,.6);box(signal,x+dx+1,7.5,z-.6,.05,13,.05);}
    box(dark,x,1.7,mid,.9,3.4,.9);box(signal,x,2.9,mid,.94,.06,.94);box(signal,x,.12,mid,2.2,.04,2.2);
    // two smaller columns to either side (Lumen-4, Mission 016: "each of these sanctuary columns contains an independent intelligence")
    for(const n of [-1,1]){box(dark,x+n*COLUMN_SIDE,1.3,z-COLUMN_BACK,.55,2.6,.55);box(signal,x+n*COLUMN_SIDE,2.2,z-COLUMN_BACK,.59,.05,.59);box(signal,x+n*COLUMN_SIDE,.1,z-COLUMN_BACK,1.1,.04,1.1);}
    for(const n of [-1,1])for(const k of [0,1]){box(steel,x+n*(2.8+k*2.6),.42,mid,1.8,.12,.6);for(const e of [-.75,.75])box(dark,x+n*(2.8+k*2.6)+e,.2,mid,.1,.4,.5);}
   }
   if(kind==='clinic'){
    box(glass,x,2.5,z-.62,w-1,3.2,.1);box(white,x,4.2,z-.75,w-2,.12,.2);
    box(steel,x-2.4,.55,z-1.2,4.4,1.1,1);box(white,x-2.4,1.12,z-1.2,4.2,.04,.9);box(glass,x-2.4,1.75,z-1.7,4.2,1.2,.08);
    box(dark,x+3.2,.45,z-1.6,.9,.5,2);box(dark,x+3.2,.95,z-.85,.9,1.1,.3);box(steel,x+3.9,1.4,z-1.6,.08,2.8,.08);box(white,x+3.9,2.7,z-1.9,.3,.08,.7);
    // fitted parts under glass: forearm, hand, eye housings
    for(const [dx,ww] of [[-4.2,.7],[-3.3,.4],[-2.4,.26],[-1.5,.5],[-.6,.3]]){box(steel,x+dx,1.32,z-1.15,ww,.14,.2);box(signal,x+dx,1.4,z-1.15,.06,.03,.06);}
   }
   if(kind==='administration'){
    for(let dx=-w/2+2;dx<=w/2-2;dx+=4)box(concrete,x+dx,2.3,z-.82,.5,4.6,.5);
    box(steel,x,.55,z-1.8,9,1.1,1);box(glass,x,1.8,z-2.28,9,1.4,.08);for(const dx of [-3,0,3])box(white,x+dx,1.14,z-1.8,1.2,.03,.5);
    for(const n of [-1,1]){box(steel,x+n*2.2,1,z-3.7,.06,.06,1.8);for(const e of [-.9,.9])box(steel,x+n*2.2,.5,z-3.7+e,.06,1,.06);}
    sign('PERMITS · MANIFESTS · RESETTLEMENT',x,3.6,z-1.1,8.4,.5);
    box(dark,x-6.6,1.9,z-.6,2.2,1.6,.08);for(let i=0;i<8;i++)box(paper,x-7.4+(i%4)*.52,2.25-Math.floor(i/4)*.62,z-.66,.4,.5,.02);
   }
   if(kind==='greenhouse'){
    // a glass lean-to: ribs every two metres, glazing above head height, racks of crop under growing light
    for(let dx=-w/2;dx<=w/2;dx+=2)box(steel,x+dx,3.9,front+.05,.08,1.1,.08);
    for(const dx of [-7,-3.5,3.5,7]){for(const [ex,ez] of [[-1.15,-1.25],[1.15,-1.25],[-1.15,1.25],[1.15,1.25]])box(steel,x+dx+ex,1.45,z-2+ez,.1,2.9,.1);box(dark,x+dx,2.92,z-2,2.4,.1,2.6);
     for(const y of [.35,1.2,2.05]){box(dark,x+dx,y,z-2,2.3,.08,2.5);box(leaf,x+dx,y+.2,z-2,2.1,.3,2.3);for(const ez of [-.8,0,.8])box(grow,x+dx,y+.78,z-2+ez,2.2,.04,.1);}}
    cyl(steel,x,1.3,z-1.6,1.5,2.6);box(steel,x,3.3,z-1.6,w-2,.14,.14);
   }
   if(kind==='housing'){
    box(cloth,x,4.45,front-.9,w,.08,1.9);for(let dx=-w/2+1;dx<w/2;dx+=3)box(warm,x+dx,4.25,mid,.16,.1,.16);
    box(steel,x-5,.55,z-1.2,5,1.1,1);for(const dx of [-6.4,-5,-3.6]){cyl(steel,x+dx,1.32,z-1.2,.6,.42);}
    for(const [dx,dy,s] of [[5,0,1.1],[6.2,0,1],[5.5,1.05,.9],[4.4,0,.8]])box(dark,x+dx,dy+s/2,z-1.5,s,s,s);
    // the notice wall: rows of names on paper
    box(dark,x+.6,2.05,z-.58,6.2,2.3,.06);sign('NOTICE WALL · LOOKING FOR FAMILY',x+.6,3.55,z-.62,5.6,.44);for(let i=0;i<21;i++)box(paper,x-1.8+(i%7)*.8+(i*7%3)*.05,2.75-Math.floor(i/7)*.68,z-.63,.42+(i*5%3)*.06,.44,.02);
    for(const dx of [-1.2,1.2])box(steel,x+dx,.42,z-3.4,2,.12,.5);
   }
  }
 }
 /* THE SANCTUARY, ALWAYS IN USE (owner's decision, "Finalize Mission 016": APPROVED). Not a mission set piece: people come and go all day whether or not
    anybody is on Mission 016, and the mission's "stay and watch" step simply watches what is already there.
    - Eight worshippers have a place each (three benches, the main column, the two side columns, two standing back); some show implants, some do not.
      Between three and eight are in at any time. Who is in is worked out from the real clock in eight-minute turns, with no saved state and no
      per-player copy: every player who looks at the sanctuary at the same moment works out the same people in the same places, which is how the
      rest of the shared street life agrees between players (district-life.js). Nobody is spawned for a mission.
    - Arrivals walk in from the street during the last minute before their turn; leavers walk out during the first minute after it.
    - About one turn in four is a SITTING: at least six people, the columns' light rises and falls more deeply and the carrier tone is a little fuller.
      Still silent: no spoken prayer and no further practice is shown (owner: "The ceremony should remain silent for now").
    - The west bench is never given to a worshipper: it is the player's seat (two places).
    Each person: id, model, dx along the street and dz out from the wall (metres from the sanctuary's centre), facing, clip at the place, shows implants. */
 const SANCTUARY={watch:['lumen-4'],turn:480,walk:60,street:7.4,aisle:4.7,speed:1.3,tone:{hz:[98,147,196.4],gain:.03,sitting:.05},pulse:{seconds:9,low:.75,high:1.1,sittingLow:.55,sittingHigh:1.25},
  seats:[[-5.85,2.4,0],[-4.95,2.4,0]],people:[
  ['sitter-west','communion-tech',-2.8,2.4,0,'sit',true],['sitter-east','regular-01',2.8,2.4,0,'sit',false],['sitter-far-east','cyborg-01',5.4,2.4,0,'sit',true],
  ['at-the-column','cyborg-01',0,3.55,0,'interact',true],['west-column','communion-worker',-4.1,3.5,0,'watch',true],['east-column','vesper-pilot',4.1,3.5,0,'watch',false],
  ['standing-back','vesper-trader',-6.3,4.3,0,'watch',false],['standing-back-east','vesper-mechanic',6.3,4.3,0,'watch',false]]};
 const mix=(a,b)=>{let h=(Math.imul(a|0,0x9E3779B1)^Math.imul((b|0)+0x7F4A7C15,0x85EBCA6B))>>>0;h^=h>>>15;h=Math.imul(h,0x2C1B3C6D)>>>0;h^=h>>>12;h=Math.imul(h,0x297A2D39)>>>0;return (h^h>>>15)>>>0;};
 const sittingTurn=n=>mix(n,977)%4===0;
 function turnOf(n){const count=Math.max(sittingTurn(n)?6:3,3+mix(n,31)%6),order=SANCTUARY.people.map((_,i)=>i).sort((a,b)=>mix(n,100+a)-mix(n,100+b)||a-b);return new Set(order.slice(0,count));}
 /* The sanctuary at a moment (now: real milliseconds, Date.now()). people: everyone in sight, each with where they are, which way they face, what they are doing
    ('walk', or their clip at their place) and whether they are at their place (`at`). */
 function sanctuary(now){const p=at('sanctuary'),S=SANCTUARY,t=Math.max(0,Number(now)||0)/1000,n=Math.floor(t/S.turn),into=t-n*S.turn,cur=turnOf(n),prev=turnOf(n-1),next=turnOf(n+1),people=[];
  S.people.forEach(([id,model,dx,dz,yaw,clip,implants],i)=>{const side=i%2?1:-1,path=[[side*10.5,S.street],[dx,S.aisle],[dx,dz]],legs=[Math.hypot(path[1][0]-path[0][0],path[1][1]-path[0][1]),Math.hypot(path[2][0]-path[1][0],path[2][1]-path[1][1])],total=legs[0]+legs[1],need=total/S.speed,late=mix(n,300+i)%Math.max(1,Math.floor(S.walk-need));
   let walked=null,leaving=false;   // metres along the path from the street; null = at the place
   if(!cur.has(i)){
    if(prev.has(i)&&into<late+need){leaving=true;walked=into<late?total:total-(into-late)*S.speed;}
    else if(next.has(i)){const start=S.turn-S.walk+mix(n+1,300+i)%Math.max(1,Math.floor(S.walk-need));if(into<start)return;walked=Math.min(total,(into-start)*S.speed);}
    else return;}
   const out={id:'sanctuary-'+id,model,implants,clip,at:walked===null||walked>=total};
   if(out.at){out.x=p.x+dx;out.z=p.z-dz;out.yaw=yaw;}
   else{const k=walked<legs[0]?0:1,f=k?(walked-legs[0])/legs[1]:walked/legs[0],a=path[k],b=path[k+1],x=a[0]+(b[0]-a[0])*f,z=a[1]+(b[1]-a[1])*f,dirX=(b[0]-a[0])*(leaving?-1:1),dirZ=-(b[1]-a[1])*(leaving?-1:1);
    out.x=p.x+x;out.z=p.z-z;out.yaw=Math.atan2(dirX,dirZ);out.clip='walk';out.leaving=leaving;}
   people.push(out);});
  const sitting=sittingTurn(n);
  return {place:p.id,centre:[p.x,p.z-DEPTH/2],watch:[...S.watch],turn:n,into,sitting,tone:{hz:[...S.tone.hz],gain:sitting?S.tone.sitting:S.tone.gain},pulse:{seconds:S.pulse.seconds,low:sitting?S.pulse.sittingLow:S.pulse.low,high:sitting?S.pulse.sittingHigh:S.pulse.high},
   people,present:people.filter(x=>x.at).length,seats:S.seats.map(([dx,dz,yaw],i)=>({id:'sanctuary-seat-'+(i+1),x:p.x+dx,z:p.z-dz,yaw}))};}
 sanctuary.turnSeconds=SANCTUARY.turn;sanctuary.cast=()=>SANCTUARY.people.map(([id,model,dx,dz,yaw,clip,implants])=>({id:'sanctuary-'+id,model,dx,dz,clip,implants}));
 const api={places,people,solids,interactions,noticeAt,art,block,DEPTH,sanctuary};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.VoidHighQuayDistricts=api;
 if(typeof window==='undefined'||typeof module!=='undefined'&&module.exports)return;
 const wait=setInterval(()=>{
  if(typeof VoidInteractions==='undefined'||!VoidInteractions.register||typeof talk!=='function')return;clearInterval(wait);
  VoidInteractions.register('hq-notice',({item,resume})=>{const p=places.find(q=>q.id===item.place);if(p)talk('',[{who:p.name,text:p.notice,unvoiced:true}],resume,'BACK','Notice');else resume();});
 },300);
})(globalThis);
