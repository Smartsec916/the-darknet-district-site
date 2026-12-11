/* One metre-space plan drives exterior shells, walkable walls and collisions. */
(function(root){
 const palettes={crosspoint:['#6f6a5f','#8a7f63'],meridian:['#56616a','#6981a0'],kepler:['#879497','#688ca6'],rusthaven:['#645959','#544a6d'],foundry:['#595955','#88654b'],'sol-belt':['#879497','#607f99'],vesper:['#655f56','#627c79'],vigil:['#c9d3da','#7fb6d6'],holdfast:['#5b544c','#b0703a']};
 const appearances={
  mara:{coat:'#596449',hair:'#c4c7c5',skin:'#b88d74',style:'short'},
  elias:{coat:'#68503c',hair:'#90938d',skin:'#b7957c',style:'beard',archive:true},
  rook:{coat:'#2e3039',hair:'#181c22',skin:'#b28c77',style:'undercut',eye:'#ffb750'},
  iona:{coat:'#414656',hair:'#8b579d',skin:'#6e4736',style:'braids'},
  sol:{coat:'#3b757a',hair:'#343633',skin:'#c69f82',style:'glasses'},
  nyx:{coat:'#303544',hair:'#e1e1db',skin:'#b09b90',style:'undercut',eye:'#a7d4e2'},
  admin:{coat:'#1c1e21',hair:'#c9cbcc',skin:'#b98f78',style:'beard',eye:'#e0a03a'},
  iris:{coat:'#26232c',hair:'#eceaf0',skin:'#ddd6d2',style:'undercut',eye:'#5fe0ff'},
  elara:{coat:'#d6dde2',hair:'#2b2a30',skin:'#c69e80',style:'glasses',eye:'#7fe6ff'},
  marcus:{coat:'#5a4630',hair:'#4a4038',skin:'#a5785c',style:'beard'},
  kess:{coat:'#e1e6ea',hair:'#8d8f92',skin:'#b48f73',style:'glasses',eye:'#7fe6ff'},
  mercer:{coat:'#6b5a3a',hair:'#5a4a36',skin:'#9c6f52',style:'beard'}
 };
 // Every station is built on Meridian's plan (the owner, 2026-10-23): hangar, pressure door, corridor with the living area and
 // store, then the bar and seating hall. Each keeps its own name, colours, bar, contacts and crowd.
 const meridianClass=['meridian','kepler','rusthaven','foundry','sol-belt','vigil','holdfast','crosspoint'];
 const stationNames={kepler:['KEPLER EXCHANGE','KEPLER / EXCHANGE','THE LOADING BAY'],rusthaven:['RUSTHAVEN PORT','RUSTHAVEN / PORT','LOW FREQUENCY'],foundry:['THE FOUNDRY','THE / FOUNDRY','AFTERBURN'],
  'sol-belt':['TESSALY BELT ANCHORAGE','BELT / ANCHORAGE','BELT CANTEEN'],vigil:['THE VIGIL','THE / VIGIL','REFECTORY'],holdfast:['HOLDFAST','HOLDFAST / OUTPOST','MESS HALL'],crosspoint:['CROSSPOINT STATION','CROSSPOINT / EXCHANGE','CROSSPOINT COMMONS']};
 // The name on each station's hull, seen from outside.
 const labels={meridian:'MERIDIAN',kepler:'KEPLER',rusthaven:'RUSTHAVEN',foundry:'FOUNDRY','sol-belt':'ANCHORAGE',vigil:'VIGIL',holdfast:'HOLDFAST',crosspoint:'CROSSPOINT'};
 const contacts={kepler:['sol'],rusthaven:['iona'],vigil:['elara'],holdfast:['marcus']};
 function meridianLike(id,ship){
  const d=(typeof module!=='undefined'?require('./meridian-interior.js'):root.VoidMeridianInterior).layout(ship);if(id==='meridian')return d;
  const [name,door,bar]=stationNames[id];d.id=id;d.name=name;d.color=palettes[id][0];
  d.interactions=d.interactions.filter(i=>i.id!=='rook'&&i.id!=='nyx');
  for(const character of contacts[id]||[])d.interactions.push(character==='sol'
   // Dr. Sol waits at the near end of the bar, where clinic deliveries are handed over.
   ?{id:'sol',action:'talk',character:'sol',label:'TALK / DR. SOL',position:[-7.2,1.7,43.4],visualPosition:[-8.4,1.7,43.1],range:3}
   :{id:character,action:'talk',character,label:'TALK / '+({elara:'DR. ELARA VOSS',marcus:'MARCUS VALE'}[character]||character.toUpperCase()),position:[-5.6,1.7,44],range:3});
  for(const s of d.signs){if(s.id==='crew-pressure-door-sign')s.text=door;if(s.id==='lounge')s.text=bar.replace(/^THE /,'');}
  return d;
 }
 function layout(id,ship='starter'){
  if(meridianClass.includes(id))return meridianLike(id,ship);
  const shell=[],solids=[];const add=(name,size,position,kind='hull',collision=true)=>{const part={id:name,size,position,kind};shell.push(part);if(collision)solids.push(part);};
  // Hangar [-18,18] x [-26,4], corridor [-4,4] x [4,18], commerce [-18,18] x [18,34].
  for(const side of [-1,1]){
   add('hangar-wall',[.6,9,30],[side*18,4.5,-11]);
   add('hangar-door-jamb',[8,9,.6],[side*14,4.5,-26]);
   add('hangar-corridor-wall',[14,9,.6],[side*11,4.5,4]);
   add('corridor-wall',[.6,5,14],[side*4,2.5,11]);
   add('commerce-entry-wall',[14,6,.6],[side*11,3,18]);
   // Observation windows: genuine open apertures with sill/lintel and glass.
   add('window-sill',[.6,1.1,16],[side*18,.55,26]);
   add('window-lintel',[.6,2,16],[side*18,5,26]);
   add('observation-glass',[.12,2.9,16],[side*18,2.55,26],'glass');
  }
  add('hangar-header',[20,2,.6],[0,8,-26]);
  add('commerce-back',[36,6,.6],[0,3,34]);
  add('hangar-floor',[36,.4,30],[0,-.2,-11],'floor',false);add('hangar-roof',[36,.4,30],[0,9,-11],'hull',false);
  add('corridor-floor',[8,.4,14],[0,-.2,11],'floor',false);add('corridor-roof',[8,.4,14],[0,5,11],'hull',false);
  add('commerce-floor',[36,.4,16],[0,-.2,26],'floor',false);add('commerce-roof',[36,.4,16],[0,6,26],'hull',false);
  add('bar-counter',[7,1.15,1.2],[11,.575,29],'counter');
  add('shop-counter',[6,1.15,1.2],[-11,.575,29],'counter');
  // Nonwalkable strips outside the narrow corridor are collision volumes, not visual walls.
  solids.push({id:'outside-left',size:[14,20,13],position:[-11,0,11]},{id:'outside-right',size:[14,20,13],position:[11,0,11]}, {id:'ship',size:[7,4,11],position:[-7,2,-9]});
  const interactions=[{id:'board',action:'board',label:'BOARD YOUR SHIP',position:[-2,1.7,-14],range:3.5},{id:'services',action:'services',label:'SHIP OUTFITTER · BUY EQUIPMENT',position:[-10,1.7,26],range:3},{id:'jobs',action:'jobs',label:'MISSION TERMINAL',position:[-4,1.7,31],range:3}];
  const people=id==='meridian'?['rook','nyx']:id==='kepler'?['sol']:id==='rusthaven'?['iona']:id==='vigil'?['elara']:id==='holdfast'?['marcus']:id==='vesper'?['mara','elias']:[];
  const names={elara:'DR. ELARA VOSS',marcus:'MARCUS VALE'};
  people.forEach((character,i)=>interactions.push({id:character,action:'talk',character,label:(character==='elias'?'PLAY ARCHIVE / ':'TALK / ')+(names[character]||character.toUpperCase()),position:id==='vesper'?[i?5:0,1.7,i?-10:-12]:[i?13:8,1.7,i?31:25],range:3}));
  if(['servo-orbital','vantor-relay','vesper-relay'].includes(id)){
   const hangar=shell.filter(p=>p.id.startsWith('hangar'));
   const bulkhead={id:'rear-bulkhead',size:[8,9,.6],position:[0,4.5,4],kind:'hull'};
   return {id,name:id.toUpperCase(),kind:'station',bounds:[18,26],spawn:[0,1.7,-17],ship,color:'#697c87',
    shell:[...hangar,bulkhead],solids:[...hangar.filter(p=>solids.includes(p)),bulkhead,solids.find(p=>p.id==='ship')],
    interactions:[interactions[0]],signs:[]};
  }
  return {id,name:id.toUpperCase(),kind:'station',bounds:[18,34],spawn:[0,1.7,-17],ship,color:(palettes[id]||palettes.meridian)[0],shell,solids,interactions,signs:[{id:'hangar',position:[0,6,3.5],text:'HANGAR  /  CONCOURSE →',color:'#9fcbba'},{id:'concourse',position:[0,4,33.5],text:id==='meridian'?'THE DEAD CHANNEL / OUTFITTER':id==='vigil'?'THE VIGIL / RECEIVING':id==='holdfast'?'HOLDFAST / SUPPLY YARD':id.toUpperCase()+' / CREW SERVICES',color:'#a4c3b6'}]};
 }
 /* Docking and departure (docking.js, docking-flight.js). Speeds in m/s, accelerations in m/s2, rotation in rad/s, distances in metres, times in seconds.
    `defaults` apply everywhere; a station or a ship overrides only what differs. A hull's own flight figures (ships.js) also scale thrust and turning.
      approachSpeed          the fastest it closes on the station            finalSpeed       the speed through the mouth and onto the pad
      finalDistance          how far outside the mouth the final speed starts departureSpeed   the limit inside and just outside the hangar
      maxAcceleration / maxDeceleration   thrust limits                       maxRotationSpeed how fast it may turn itself
      alignmentTolerance     how straight (radians) before the clamps close   thrusterIntensity how bright the manoeuvring jets are
      safeDepartureDistance  how far past the mouth before the main engine    cameraSmoothing  the view's lag, seconds
      transitionSeconds      how long the clamps take                         startDistance    where the approach begins, from the pad */
 const docking={defaults:{approachSpeed:34,finalSpeed:5,finalDistance:9,departureSpeed:7,maxAcceleration:9,maxDeceleration:11,maxRotationSpeed:.6,alignmentTolerance:.012,thrusterIntensity:1,safeDepartureDistance:15,cameraSmoothing:.35,transitionSeconds:1.2,startDistance:130},
  stations:{meridian:{},kepler:{},rusthaven:{thrusterIntensity:1.15,transitionSeconds:1.35},foundry:{departureSpeed:6,thrusterIntensity:1.2},'sol-belt':{approachSpeed:30,startDistance:120},
   vigil:{approachSpeed:30,finalSpeed:4,alignmentTolerance:.008,thrusterIntensity:.7,transitionSeconds:1.5},holdfast:{approachSpeed:38,thrusterIntensity:1.25,transitionSeconds:1},crosspoint:{}},
  ships:{starter:{},ship2:{thrusterIntensity:.9},ship3:{thrusterIntensity:.75,cameraSmoothing:.28}}};
 const api={layout,palettes,appearances,meridianClass,labels,docking};if(typeof module!=='undefined')module.exports=api;else root.VoidStationLayouts=api;
})(globalThis);
