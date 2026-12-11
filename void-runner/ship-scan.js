/* SHIP SCANNING: what is out there in open space, and the rules for finding it (Faith and Profit, Missions 017 to 022; permanent, reusable gameplay).
   Pure rules: the browser (ship-scan-game.js) and the tests read the same module. It extends the ship's one sensor set (sensors.js: radar on, or GO DARK);
   WarFlying (the passive V1 app) is a different thing and is not touched here.
   A SITE is a universe.js location of type 'site' (a point in open space with no dock). Its contents are plain data, the same for every player:
    SITES[locationId]={flag,events:{first,all:[{of:[contact ids],gives}]},contacts:[...]}        (or daily:true for a field that is dealt again every UTC day)
    contact={id,kind:'debris'|'wreck'|'derelict'|'pod'|'relay'|'buoy',
             pos:[x,y,z]      metres from the point the ship arrives at: x to the right, y up, z ahead of the arriving ship,
             model            a drawing hint (a ship class for a wreck or derelict; 'plates'|'bell'|'frame'|'pod'|'pod-split'|'relay'|'buoy'), size (optional),
             unknown          what an unresolved contact is called (UNKNOWN when left out),
             name,detail      shown only once the contact is resolved,
             powered          it radiates: a passive listen can hear it,
             quiet            it is only ever found by a passive listen from close by (never by an active sweep),
             needs:[ids]      contacts that must be resolved before this one can be picked out (optional),
             gives            an evidence id earned by resolving it (optional),
             action:{id,label,range,gives,cargo:{id,units},once,bit,radarFlag}  what can be done at it (optional). gives: an evidence id. cargo: a trade-goods.js good
                              for the hold. bit: its place in the site's saved bitmask. radarFlag: a story flag set when the action is done with the radar ON.}
   THE RULES (TUNE below; every range is for the standard sensor profile and scales with the ship's own profile):
    - ACTIVE SWEEP (radar on): finds contacts inside sweepRange as UNIDENTIFIED CONTACT (range and bearing only). Sweeping again inside resolveRange of a
      contact RESOLVES it (name and detail). One sweep moves a contact one stage at most. It never finds a `quiet` contact.
    - PASSIVE LISTEN (radar off, GO DARK): hears only `powered` contacts, inside passiveRange (a `quiet` one inside quietRange), and resolves them inside
      resolveRange. It raises no emissions.
    - AN ACTION needs its contact resolved, the ship inside action.range and no faster than slowSpeed, and a hold of holdSeconds.
   WHAT IS SAVED (story.flags, a handful of keys): one integer bitmask per site of the once-actions the player has done (SITES[id].flag: ssLane, ssRelay), the
   Graveyard's day and that day's taken pods (gyDay, gyTaken), and any radarFlag (r09Seen). Which contacts are found or resolved is per visit and is not saved.
   EVIDENCE never goes in the hold: an evidence id is handed to the mission engine by ship-scan-game.js when a running `collect` step asks for it. An action that
   only gives evidence is not marked done until a step has taken it, so a pilot who explores early loses nothing.
   Distances are kept to a minute's flying or less between neighbours: ships here are slow (a Kestrel tops out at 24 m/s).
   LOAD ORDER: after trade-goods.js, whose cargo rules are the global VoidTradeGoods (VoidTrade is the player-to-player trading window, trade-window.js).
   The rules are also handed on as VoidShipScan.Trade. */
(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('./trade-goods.js'):root.VoidTradeGoods);if(typeof module==='object'&&module.exports)module.exports=api;root.VoidShipScan=api;})(typeof globalThis!=='undefined'?globalThis:this,function(Trade){
 'use strict';
 const UNKNOWN='UNIDENTIFIED CONTACT',DAY=86400000;
 const TUNE={sweepSeconds:2.5,cooldown:6,pulseSeconds:4,pulseGain:1.5,sweepRange:900,passiveRange:500,quietRange:200,resolveRange:250,actionRange:45,slowSpeed:10,holdSeconds:2.5,standard:{range:280,passiveRange:75}};
 const act=(id,label,more)=>({id,label,range:TUNE.actionRange,once:true,...more});
 const SITES={
  'stale-outer-lane':{flag:'ssLane',events:{first:'lane-sweep',all:[{of:['lane-debris-a','lane-debris-b'],gives:'lane-debris'}]},contacts:[
   {id:'lane-debris-a',kind:'debris',pos:[210,15,325],model:'plates',name:'Hull plating',detail:'Hull plating and a cargo door. Communion registry paint. No power, no heat.'},
   {id:'lane-debris-b',kind:'debris',pos:[-280,-20,190],model:'bell',name:'Drive bell',detail:'A drive bell, cold, sheared at the mounts. Whatever it came from was under thrust when it was hit.'},
   {id:'lattice-wren',kind:'wreck',pos:[75,-5,625],model:'communion-warden',size:5,name:'LATTICE WREN',detail:'Communion freighter Lattice Wren. Hold two is open to space. Reactor cold. No life signs.',gives:'wren-found',
    action:act('wren-recorder','RECOVER FLIGHT RECORDER',{gives:'wren-recorder',bit:0})},
   {id:'wren-pod-1',kind:'pod',pos:[150,10,668],model:'pod',needs:['lattice-wren'],name:'Cargo pod',detail:'A sealed cargo pod, tumbling. Machine parts by the manifest tag.',
    action:act('wren-pod-1','RECOVER CARGO POD',{cargo:{id:'machine-parts',units:1},bit:1})},
   {id:'wren-pod-2',kind:'pod',pos:[5,-22,712],model:'pod-split',needs:['lattice-wren'],name:'Cargo pod',detail:'A split cargo pod. Mostly frame, some of it worth cutting.',
    action:act('wren-pod-2','RECOVER CARGO POD',{cargo:{id:'hull-scrap',units:1},bit:2})},
   {id:'second-harvest',kind:'derelict',pos:[-450,30,1300],model:'order-hauler',size:5.5,name:'SECOND HARVEST',detail:'Natural Order grain carrier Second Harvest. Adrift, holds open, grain frozen in a trail behind her. Her recorder bay is empty.',gives:'harvest-found'}]},
  'stale-relay-09':{flag:'ssRelay',events:{},contacts:[
   {id:'relay-09',kind:'relay',pos:[0,0,420],model:'relay',powered:true,name:'RELAY 09',detail:'Stale traffic repeater, registered to Skyport control. A second antenna array is bolted to the mast. It is not on the registry drawing.',gives:'relay-survey',
    action:act('relay-log','COPY THE TRAFFIC LOG',{gives:'relay-log',bit:0,radarFlag:'r09Seen'})},
   {id:'relay-tap',kind:'buoy',pos:[150,25,490],model:'buoy',powered:true,quiet:true,name:'Unregistered receiver',detail:'A receiver the size of a cargo pod, painted to match the dark. It hears every transponder that passes the relay and sends the list on a narrow beam, out of the system.',gives:'tap-found',
    action:act('tap-memory','PULL THE MEMORY CORE',{gives:'tap-memory',bit:1})}]},
  /* The Graveyard is dealt again every UTC day (graveyard(day) below): the same field for every player that day. Only the old wreck is always there. */
  'stale-graveyard':{daily:true,dayFlag:'gyDay',flag:'gyTaken',events:{},contacts:[
   {id:'orchard-queen',kind:'wreck',pos:[-110,20,560],model:'order-hauler',size:7,name:'ORCHARD QUEEN',detail:'A bulk hauler, older than the pulse. Stripped to the ribs years ago. Nobody remembers whose she was.'}]}};
 /* The Graveyard's loose pieces. The debris lines are scenery (PROPOSED wording, for the owner's review); a pod's line names what the tag says is in it. */
 const GY={count:8,podCount:4,centre:[0,0,550],deal:['hull-scrap','hull-scrap','hull-scrap','wiring-looms','wiring-looms','coolant-cells','coolant-cells','machine-parts'],   // scrap is common, machine parts are the rare find
  debris:[['Hull section','A hull section, scorched along one edge. No markings left to read.','plates'],['Radiator panel','A radiator panel, folded double. Cold for years.','plates'],
   ['Cargo frame','An empty cargo frame. The clamps are still locked on nothing.','frame'],['Antenna mast','An antenna mast, snapped at the base, turning slowly.','frame'],
   ['Fuel tank','A ruptured fuel tank. Whatever it held boiled off long ago.','bell'],['Engine cowling','An engine cowling with the engine gone. Somebody got here first.','bell']],
  pods:{'hull-scrap':['pod-split','A split cargo pod. Mostly frame, some of it worth cutting.'],'wiring-looms':['pod-split','A cargo pod with one side torn open. Wiring looms, still on their reels.'],
   'coolant-cells':['pod','A sealed cargo pod, frosted over. Coolant cells by the manifest tag.'],'machine-parts':['pod','A sealed cargo pod, tumbling. Machine parts by the manifest tag.']}};
 const hash=(a,b)=>{let h=2166136261;for(const ch of String(a)+'|'+String(b)){h^=ch.charCodeAt(0);h=Math.imul(h,16777619);}h^=h>>>13;h=Math.imul(h,0x5bd1e995);return (h^h>>>15)>>>0;};
 const dayOf=now=>Math.floor((Number(now)||0)/DAY);
 function graveyard(day){const goods=GY.deal,order=[...Array(GY.count).keys()].sort((a,b)=>hash('gy-order'+a,day)-hash('gy-order'+b,day)),out=[];let pod=0,scrap=0;
  for(let slot=0;slot<GY.count;slot++){const r=n=>hash('gy'+slot+n,day)%1000/1000,angle=(slot+r('a')*.7)*Math.PI*2/GY.count,radius=180+r('r')*340,
    pos=[Math.round(GY.centre[0]+Math.cos(angle)*radius),Math.round((r('y')-.5)*120),Math.round(GY.centre[2]+Math.sin(angle)*radius)];
   if(order.indexOf(slot)<GY.podCount){const good=goods[(hash('gy-good'+slot,day)>>>8)%goods.length],bit=pod++;out.push({id:'gy-pod-'+bit,kind:'pod',pos,model:GY.pods[good][0],name:'Cargo pod',detail:GY.pods[good][1],action:act('gy-pod-'+bit,'RECOVER CARGO POD',{cargo:{id:good,units:1},bit})});}
   else{const d=GY.debris[(hash('gy-scrap',day)+scrap)%GY.debris.length];out.push({id:'gy-debris-'+scrap++,kind:'debris',pos,model:d[2],name:d[0],detail:d[1]});}}
  return out;}
 const has=id=>Object.hasOwn(SITES,id);
 /* Every evidence id the scanner can hand over. A mission step that asks for one of these is completed in flight, never by reading a document on foot. */
 const EVIDENCE=new Set(Object.values(SITES).flatMap(x=>[x.events&&x.events.first,...((x.events&&x.events.all)||[]).map(e=>e.gives),...x.contacts.flatMap(c=>[c.gives,c.action&&c.action.gives])]).filter(Boolean));
 const isEvidence=id=>EVIDENCE.has(id);
 /* The site as it stands now: its id, the day it was dealt (daily fields) and every contact. null for a place with nothing to scan. */
 function site(id,now){if(!has(id))return null;const def=SITES[id],day=def.daily?dayOf(now):null;return {id,flag:def.flag,dayFlag:def.dayFlag||null,daily:!!def.daily,day,events:def.events||{},contacts:def.daily?[...def.contacts,...graveyard(day)]:def.contacts};}
 /* One visit's memory: what this pilot has found so far. Not saved. */
 const fresh=at=>({site:at.id,day:at.day,known:{},swept:false,sweeps:0});
 const ranges=profile=>{const p=profile||TUNE.standard,a=(p.range||TUNE.standard.range)/TUNE.standard.range,q=(p.passiveRange||TUNE.standard.passiveRange)/TUNE.standard.passiveRange;return {sweep:TUNE.sweepRange*a,passive:TUNE.passiveRange*q,quiet:TUNE.quietRange*q,resolve:TUNE.resolveRange};};
 const distance=(contact,ship)=>Math.hypot(contact.pos[0]-((ship&&ship.x)||0),contact.pos[1]-((ship&&ship.y)||0),contact.pos[2]-((ship&&ship.z)||0));
 const stateOf=(session,id)=>session.known[id]||'hidden';
 /* A sweep (mode 'active') or a listen (mode 'passive') from where the ship is (ship: {x,y,z} in the site's own metres, the arrival point at 0,0,0).
    Returns what changed: {mode,first,detected:[ids],resolved:[ids]}. */
 function sweep(session,at,ship,mode,profile){const R=ranges(profile),passive=mode==='passive',out={mode:passive?'passive':'active',first:!session.swept,detected:[],resolved:[]};session.swept=true;session.sweeps++;
  for(const c of at.contacts){if(passive?!c.powered:c.quiet)continue;if((c.needs||[]).some(id=>stateOf(session,id)!=='resolved'))continue;
   const d=distance(c,ship),now=stateOf(session,c.id);if(now==='resolved')continue;
   if(now==='detected'){if(d<=R.resolve){session.known[c.id]='resolved';out.resolved.push(c.id);}}
   else if(d<=(passive?(c.quiet?R.quiet:R.passive):R.sweep)){session.known[c.id]='detected';out.detected.push(c.id);}}
  return out;}
 const flags=s=>{if(!s.story)s.story={};if(!s.story.flags)s.story.flags={};return s.story.flags;};
 const read=s=>(s&&s.story&&s.story.flags)||{};
 /* The saved bitmask of once-actions done at a site (a daily field counts only the day it was dealt). */
 function taken(s,at){const f=read(s);if(at.daily&&f[at.dayFlag]!==at.day)return 0;const n=f[at.flag];return Number.isSafeInteger(n)&&n>0?n:0;}
 const bitOf=a=>a&&a.once&&Number.isInteger(a.bit)&&a.bit>=0&&a.bit<30?1<<a.bit:0;
 const done=(s,at,contact)=>!!(contact&&contact.action&&(taken(s,at)&bitOf(contact.action)));
 function mark(s,at,action){const b=bitOf(action);if(!b)return false;const f=flags(s);if(at.daily&&f[at.dayFlag]!==at.day){f[at.dayFlag]=at.day;f[at.flag]=0;}f[at.flag]=(taken(s,at)|b);return true;}
 /* What the pilot can see: every contact with its state, range, and (once resolved) its name, detail and action. An unresolved contact gives away nothing else. */
 function view(session,at,ship,s){return at.contacts.map(c=>{const st=stateOf(session,c.id),base={id:c.id,state:st,range:distance(c,ship)};
   if(st!=='resolved')return {...base,kind:st==='detected'?'contact':null,name:st==='detected'?(c.unknown||UNKNOWN):null,detail:null,done:false,action:null};
   return {...base,kind:c.kind,name:c.name,detail:c.detail,done:done(s,at,c),action:c.action?{id:c.action.id,label:c.action.label,range:c.action.range}:null};});}
 /* The evidence this visit has earned so far (the first sweep, each resolved contact, each completed set). The game offers each to a running mission step. */
 function offers(session,at){const out=[];if(session.swept&&at.events.first)out.push(at.events.first);for(const c of at.contacts)if(c.gives&&stateOf(session,c.id)==='resolved')out.push(c.gives);
  for(const e of at.events.all||[])if(e.of.every(id=>stateOf(session,id)==='resolved'))out.push(e.gives);return out;}
 /* May the action at this contact be done now? ctx: {range or ship, speed, wanted(evidenceId) -> a running mission step asks for it}. */
 function canAct(s,session,at,id,ctx){const c=at.contacts.find(x=>x.id===id),a=c&&c.action,x=ctx||{};if(!a)return {ok:false,reason:'none'};if(stateOf(session,id)!=='resolved')return {ok:false,reason:'unresolved'};
  const wants=!!(a.gives&&x.wanted&&x.wanted(a.gives)),was=done(s,at,c);
  if(was&&!wants)return {ok:false,reason:'done',action:a};if(!a.cargo&&!wants)return {ok:false,reason:'unwanted',action:a};
  const d=Number.isFinite(x.range)?x.range:distance(c,x.ship);if(d>a.range*(x.holding?1.5:1))return {ok:false,reason:'far',action:a};if((x.speed||0)>TUNE.slowSpeed)return {ok:false,reason:'fast',action:a};
  return {ok:true,action:a,wants,was};}
 /* Does the action. Order matters: the hold is checked, then the "taken" bit is written, then the cargo goes aboard; the caller saves at once.
    ctx adds {dark, capacity, extra (a contract's cargo units)}. Returns {ok,reason,evidence,cargo:{id,units},flag}. A full hold changes nothing. */
 function perform(s,session,at,id,ctx){const can=canAct(s,session,at,id,ctx),x=ctx||{};if(!can.ok)return {ok:false,reason:can.reason};const a=can.action,load=a.cargo&&!can.was?a.cargo:null;
  if(load&&Trade.room(s,load.id,x.capacity,x.extra)<load.units)return {ok:false,reason:'full'};
  mark(s,at,a);let cargo=null;if(load){const r=Trade.add(s,load.id,load.units,x.capacity,x.extra);if(r.ok)cargo={id:load.id,units:r.added};}
  let flag=null;if(a.radarFlag&&!x.dark){flags(s)[a.radarFlag]=true;flag=a.radarFlag;}
  return {ok:true,evidence:can.wants?a.gives:null,cargo,flag};}
 return {Trade,UNKNOWN,TUNE,SITES,GY,EVIDENCE,isEvidence,dayOf,graveyard,has,site,fresh,ranges,distance,stateOf,sweep,view,offers,taken,done,mark,canAct,act:perform};
});
