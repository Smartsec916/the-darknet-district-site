/* Cargo manifest terminals (the owner, 12 Dec 2026: Mission 015). A terminal is a desk or console in the world that lists consignments; the player
   opens one, reads it, and can save a record to their device as evidence when a mission asks for it.
   The rules are pure (Node and browser; tests/cargo-manifests.test.cjs). The window itself is the game's ordinary conversation window with a list
   (talk-choice.js), so it looks and behaves like every other terminal and counter in the game.

   A RECORD: {consignment, cargo, quantity, unit, expectedKg, scannedKg, origin, destination, operator, broker, authorization, customs, inspection,
              history:[{when, event}], state}
     Every field but `consignment` is optional: a record with gaps is an incomplete record, and the gaps are shown as "not recorded".
     state: 'legitimate' | 'incomplete' | 'suspicious' | 'falsified'. The WRITER's note about what the record really is. It is never shown to the
     player and nothing in the game reads it to reach a conclusion for them: the terminal shows the figures (and the arithmetic between two weights),
     and what they mean is for the player to work out.
   WHERE RECORDS COME FROM: the standing records below (ordinary traffic at that desk), plus any evidence item a mission defines with `terminal` and
   `record` (mission-mechanics.js): it is listed at that terminal while its mission is running, and afterwards for a player who saved it.
   A TERMINAL IN THE WORLD: an interaction {action:'manifest-terminal', terminal:'<id>'} in a scene's layout.
   For later use (freight, smuggling, customs, trading, stolen cargo): rows(), assess() and STATES are the whole public surface a new feature needs. */
(function(root){
 'use strict';
 const node=typeof module!=='undefined'&&module.exports;
 const ID=/^[a-z][a-z0-9-]{0,39}$/,TAGS=/<[^>]*>|[\u0000-\u0008\u000b\u000c\u000e-\u001f]/,STATES=['legitimate','incomplete','suspicious','falsified'];
 const TEXT=['consignment','cargo','unit','origin','destination','operator','broker','authorization','customs','inspection'],KEYS=[...TEXT,'quantity','expectedKg','scannedKg','history','state'];
 const LIMIT={text:80,history:8,kg:1000000,quantity:100000};
 const plain=(v,max)=>typeof v==='string'&&v.trim().length>0&&v.length<=max&&!TAGS.test(v);
 /* The desks and consoles that exist. name: the window's title. scene and interaction: where it stands (the layout's interaction id), for guidance. */
 const TERMINALS={
  'hq-skyport-cargo':{name:'High Quay Skyport · Cargo Desk',scene:'planet-high-quay',interaction:'skyport-cargo',location:'high-quay',where:'High Quay Skyport, cargo desk',hold:true},
  'crosspoint-records':{name:'Crosspoint Station · Records',scene:'hangar',interaction:'xp-records',location:'crosspoint',where:'Crosspoint Station, records terminal',hold:true}   // faith-places.js
 };
 /* Ordinary traffic on file at each terminal. */
 const STANDING={
  'hq-skyport-cargo':[
   {consignment:'HQ-2288',cargo:'Greenhouse produce, chilled',quantity:40,unit:'crates',expectedKg:800,scannedKg:800,origin:'Low Quay',destination:'High Quay',operator:'Warehouse 01 road freight',authorization:'SYN-7',customs:'Cleared',inspection:'Seals intact',state:'legitimate'},
   {consignment:'HQ-2290',cargo:'Cybernetic service parts',quantity:6,unit:'pallets',expectedKg:540,scannedKg:540,origin:'Cantor',destination:'High Quay',operator:'Communion freighter',authorization:'SYN-7',customs:'Cleared',inspection:'Opened and counted',state:'legitimate'},
   {consignment:'HQ-2293',cargo:'Pump parts',quantity:18,unit:'crates',expectedKg:410,origin:'High Quay',destination:'Low Quay',operator:'Warehouse 01 road freight',customs:'Pending',state:'incomplete'}
  ],
  'crosspoint-records':[
   {consignment:'XP-5102',cargo:'Water filter cartridges',quantity:30,unit:'cases',expectedKg:360,scannedKg:360,origin:'High Quay',destination:"Haven's Reach",operator:'Brandt Haulage',authorization:'CROSSPOINT EXCHANGE',customs:'Cleared',inspection:'Opened and counted',state:'legitimate'},
   {consignment:'XP-5107',cargo:'Seed stock, labelled',quantity:14,unit:'sacks',expectedKg:350,scannedKg:350,origin:"Haven's Reach",destination:'Low Quay',operator:'Brandt Haulage',authorization:'CROSSPOINT EXCHANGE',customs:'Cleared',inspection:'Seals intact',state:'legitimate'},
   {consignment:'XP-5111',cargo:'Bearing sets',quantity:9,unit:'crates',expectedKg:270,origin:'Crosspoint',destination:'High Quay',operator:'Rhee Provisions',customs:'Pending',state:'incomplete'}
  ]
 };
 /* What is wrong with a record as data (for the Mission Editor and the tests). */
 function problems(r){const out=[];if(!r||typeof r!=='object'||Array.isArray(r))return ['a cargo record must be a set of fields.'];
  for(const k of Object.keys(r))if(!KEYS.includes(k))out.push('unknown cargo record field "'+k+'".');
  if(!plain(r.consignment,24))out.push('a cargo record needs its consignment number (24 characters at most).');
  for(const k of TEXT)if(k!=='consignment'&&r[k]!=null&&!plain(r[k],LIMIT.text))out.push('cargo record "'+k+'" must be plain text ('+LIMIT.text+' characters at most).');
  if(r.quantity!=null&&!(Number.isInteger(r.quantity)&&r.quantity>=0&&r.quantity<=LIMIT.quantity))out.push('cargo record quantity must be a whole number.');
  for(const k of ['expectedKg','scannedKg'])if(r[k]!=null&&!(typeof r[k]==='number'&&Number.isFinite(r[k])&&r[k]>=0&&r[k]<=LIMIT.kg))out.push('cargo record weights are kilograms, zero or more.');
  if(r.history!=null&&(!Array.isArray(r.history)||r.history.length>LIMIT.history||r.history.some(h=>!h||typeof h!=='object'||Object.keys(h).some(k=>k!=='when'&&k!=='event')||!plain(h.when,40)||!plain(h.event,LIMIT.text))))out.push('cargo record history is a short list of {when, event}.');
  if(r.state!=null&&!STATES.includes(r.state))out.push('cargo record state is one of '+STATES.join(', ')+'.');
  return out;}
 const kg=n=>(Math.round(n*10)/10)+' kg';
 /* What the figures on a record add up to. Arithmetic and gaps only: no verdict. {discrepancyKg:number|null, missing:[field names]} */
 function assess(r){const both=typeof r.expectedKg==='number'&&typeof r.scannedKg==='number';
  return {discrepancyKg:both?Math.round((r.scannedKg-r.expectedKg)*10)/10:null,missing:['cargo','quantity','expectedKg','scannedKg','origin','destination','authorization','customs'].filter(k=>r[k]==null)};}
 /* The record as the terminal shows it: [[label, value, mark]], mark 'gap' for a field left empty and 'differs' for a weight difference that is not zero. */
 function rows(r){const a=assess(r),gap='not recorded',f=(label,v)=>[label,v==null?gap:String(v),v==null?'gap':''],out=[];
  out.push(['Consignment',r.consignment,'']);if(r.cargo!=null)out.push(['Cargo',r.cargo,'']);
  out.push(f('Origin',r.origin),f('Destination',r.destination));
  out.push(['Declared cargo',r.quantity==null?gap:r.quantity+(r.unit?' '+r.unit:''),r.quantity==null?'gap':'']);
  out.push(['Expected weight',r.expectedKg==null?gap:kg(r.expectedKg),r.expectedKg==null?'gap':''],['Scanned weight',r.scannedKg==null?gap:kg(r.scannedKg),r.scannedKg==null?'gap':'']);
  if(a.discrepancyKg!=null)out.push(['Weight discrepancy',(a.discrepancyKg>0?'+':a.discrepancyKg<0?'−':'')+kg(Math.abs(a.discrepancyKg)),a.discrepancyKg?'differs':'']);
  if(r.operator!=null)out.push(['Freight operator',r.operator,'']);if(r.broker!=null)out.push(['Broker',r.broker,'']);
  out.push(f('Customs status',r.customs));if(r.inspection!=null)out.push(['Inspection',r.inspection,'']);
  out.push(f('Receiving authorization',r.authorization));
  for(const h of r.history||[])out.push(['History · '+h.when,h.event,'']);
  return out;}
 /* The record as plain text (an evidence item's page, and the conversation window). */
 const text=r=>rows(r).map(([l,v])=>l+': '+v).join('\n');
 /* One line for the list. */
 const summary=r=>r.consignment+' · '+(r.origin||'?')+' → '+(r.destination||'?')+' · '+(r.customs||'no customs status');
 /* The records on file at a terminal for this player: standing traffic first, then mission records ({id, record, evidence, title}).
    mission: [{evidence, record, title, active, held}] from the missions (mission-mechanics-game.js): one is on file while its step is running or once it is held. */
 function listing(terminal,mission){const out=(STANDING[terminal]||[]).map(record=>({record,evidence:null}));
  for(const m of mission||[])if(m&&m.record&&(m.active||m.held))out.push({record:m.record,evidence:m.evidence,title:m.title,active:!!m.active,held:!!m.held});
  return out.sort((a,b)=>String(a.record.consignment).localeCompare(String(b.record.consignment)));}
 const api={ID,STATES,KEYS,LIMIT,TERMINALS,STANDING,problems,assess,rows,text,summary,listing,known:id=>Object.prototype.hasOwnProperty.call(TERMINALS,id)};
 if(node){module.exports=api;return;}
 root.VoidCargoManifests=api;
 if(typeof window==='undefined')return;
 // ---------------------------------------------------------------- the window (browser)
 const st=()=>{try{return typeof state!=='undefined'?state:null;}catch{return null;}};
 const back=()=>{try{resumeWalking();}catch{}};
 const hold=()=>{const s=st(),P=root.VoidHighQuayPort,ship=root.VoidProgression?.tuning?.ships?.[s?.activeShip||'starter'],m=P?.manifest?P.manifest(s,ship?.cargo):null;
  if(!m||s?.story?.flags?.shipAccess==='none')return 'No ship is registered to you. Hand cargo goes through the customs lanes.';
  return ['Hold: '+m.used+(m.capacity!=null?' of '+m.capacity:'')+' cargo spaces in use.',...(m.hold.length?m.hold.map(c=>c.units+' × '+c.id.replace(/-/g,' ')):['Nothing is stowed.']),m.job?'A contract is open on your ship. Its cargo is released at the delivery point.':'No bonded freight is waiting for your ship.'].join('\n');};
 /* Open a terminal. The mission side (which records a mission has on file here, and saving one) is asked of VoidMissionTerminals when it is loaded. */
 function open(terminal){const T=TERMINALS[terminal];if(!T||typeof root.talkChoice!=='function'){back();return false;}
  try{if(document.pointerLockElement)document.exitPointerLock();}catch{}
  const MT=root.VoidMissionTerminals,list=listing(terminal,MT?MT.records(terminal):[]),wanted=list.map((e,i)=>e.active&&!e.held?i:-1).filter(i=>i>=0),mission=MT?.mission?.(terminal)||null;
  const choices=list.map(e=>({label:summary(e.record)+(e.held?' · SAVED':''),run:()=>show(terminal,e)}));
  if(T.hold)choices.push({label:'YOUR HOLD',run:()=>root.talkChoice([{who:T.name,text:hold(),silent:true}],[{label:'BACK TO THE LIST',run:()=>open(terminal)},{label:'LOG OFF',leave:true,run:back}],'CARGO MANIFESTS',{menu:true,cancel:back})});
  choices.push({label:'LOG OFF',leave:true,run:back});
  return root.talkChoice([{who:T.name,text:list.length?'Consignments on file: '+list.length+'. Select one to read it.':'No consignments on file.',silent:true}],choices,'CARGO MANIFESTS',{menu:true,cancel:back,...(wanted.length&&mission?{guideMission:mission,guideOnly:wanted}:{})});}
 function show(terminal,e){const T=TERMINALS[terminal],MT=root.VoidMissionTerminals,can=!!(e.evidence&&e.active&&!e.held&&MT);
  const choices=[...(can?[{label:'SAVE TO V1',run:()=>{MT.save(terminal,e.evidence);back();}}]:[]),{label:'BACK TO THE LIST',run:()=>open(terminal)},{label:'LOG OFF',leave:true,run:back}];
  return root.talkChoice([{who:T.name,text:text(e.record),silent:true}],choices,'CARGO MANIFESTS',{menu:true,cancel:back,...(can?{guideMission:MT.mission(terminal),guideOnly:[0]}:{})});}
 api.open=open;
 const wait=setInterval(()=>{if(typeof VoidInteractions==='undefined'||!VoidInteractions.register)return;clearInterval(wait);
  VoidInteractions.register('manifest-terminal',({item})=>{if(!open(item.terminal))back();});},300);
})(globalThis);
