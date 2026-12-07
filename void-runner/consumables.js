/* Consumables and vendors: the catalog rules shared by the browser, Node tests and (mirrored in) void_runner_items.py.
   Pure: no DOM, no network. The catalog is one document {format, version, categories, items, vendors, presets}. Items are the game's item registry for things a vendor can sell;
   a consumable item carries effects (visual, camera, audio) and gameplay modifiers. Prices, stock and amounts are re-checked by the server; nothing here is trusted by it. */
(function(root){
 'use strict';
 const node=typeof module!=='undefined'&&module.exports;
 const S=node?require('./consumable-spec.js'):root.VoidConsumableSpec;
 const L=S.limits,ID=/^[a-z][a-z0-9-]{0,39}$/,num=(v,lo,hi)=>typeof v==='number'&&Number.isFinite(v)&&v>=lo&&v<=hi,int=(v,lo,hi)=>Number.isInteger(v)&&v>=lo&&v<=hi;
 const plain=(v,n)=>typeof v==='string'&&v.length<=n&&!/[<>\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(v);
 const hasOnly=(o,keys)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).every(k=>keys.includes(k));
 const EFFECT_KEYS=['id','type','intensity','delay','duration','fadeIn','fadeOut','speed','stacking','params','curve'],MOD_KEYS=['stat','amount','delay','duration','fadeIn','fadeOut','curve'];
 function validCurve(curve){
  if(!hasOnly(curve,['mode','points'])||!['linear','step','smooth'].includes(curve.mode))return false;
  const points=curve.points;
  return Array.isArray(points)&&points.length>=2&&points.length<=32&&points.every((p,i)=>
   Array.isArray(p)&&p.length===2&&p.every(v=>num(v,0,1))&&(!i||p[0]>points[i-1][0]))&&
   points[0][0]===0&&points.at(-1)[0]===1;
 }
 function effectProblems(e,at){const out=[],n=at+': ';
  if(!hasOnly(e,EFFECT_KEYS))return [n+'an effect has unknown fields'];
  if('curve' in e&&!validCurve(e.curve))out.push(n+'use 2–32 ordered curve points with endpoints at 0 and 1');
  const def=S.effects[e.type];if(!def)return [n+'unknown effect "'+e.type+'"'];
  if(typeof e.id!=='string'||!ID.test(e.id))out.push(n+'the effect id uses lowercase letters, numbers and hyphens');
  for(const k of ['intensity','delay','duration','fadeIn','fadeOut','speed']){
   const c=S.common[k],max=k==='intensity'?S.intensityLimits[def.group]:c.max;
   if(!num(e[k],c.min,max))out.push(n+k+' is a number from '+c.min+' to '+max);
  }
  if(num(e.fadeIn,0,1e9)&&num(e.fadeOut,0,1e9)&&num(e.duration,0,1e9)&&e.fadeIn+e.fadeOut>e.duration+1e-9)out.push(n+'fade in plus fade out is longer than the effect');
  if(!S.stacking.includes(e.stacking))out.push(n+'stacking is '+S.stacking.join(', '));
  if(!e.params||typeof e.params!=='object'||Array.isArray(e.params))out.push(n+'parameters are missing');
  else{for(const k of Object.keys(e.params))if(!def.params[k])out.push(n+'unknown parameter "'+k+'"');
   for(const [k,p] of Object.entries(def.params))if(!(p.optional&&!(k in e.params))&&!num(e.params[k],p.min,p.max))out.push(n+p.label+' is a number from '+p.min+' to '+p.max);}
  return out;}
 function modifierProblems(m,at){const n=at+': ';if(!hasOnly(m,MOD_KEYS))return [n+'a modifier has unknown fields'];const d=S.modifiers[m.stat];
  if(!d)return [n+'unknown gameplay modifier "'+m.stat+'"'];if(!d.supported)return [n+d.label+' is not available: '+d.help];
  const out=[];if('curve' in m&&!validCurve(m.curve))out.push(n+'invalid modifier curve');if(!num(m.amount,d.min,d.max))out.push(n+d.label+' is from '+d.min+' to '+d.max);
  if(!num(m.fadeIn??0,0,60)||!num(m.fadeOut??0,0,120)||(m.fadeIn||0)+(m.fadeOut||0)>m.duration)out.push(n+'modifier fades must fit within the duration');
  if(!num(m.delay,0,L.delay))out.push(n+'delay is 0 to '+L.delay);if(!num(m.duration,1,L.duration))out.push(n+'duration is 1 to '+L.duration);return out;}
 const ITEM_KEYS=['id','name','description','category','subcategory','kind','icon','model','animation','price','stack','weight','rarity','status','cooldown','registryId','consumable','image','purchaseSound','useSound','loopSound','expireSound','service','keycard','manufacturer','reaction','encounterAware'];
 function itemProblems(it,cats){const out=[],n=(it&&it.id||'item')+': ';
  if(!hasOnly(it,ITEM_KEYS))return [n+'unknown fields'];
  if(!plain(it.manufacturer||'',60)||!S.reactions.includes(it.reaction||'')||('encounterAware' in it&&typeof it.encounterAware!=='boolean'))out.push(n+'invalid manufacturer or NPC awareness');
  if(it.kind==='keycard'){
   const c=it.keycard,flags=['transferable','droppable','pickup','bearer'];
   if(it.stack!==1||it.category!=='keycards'||it.consumable||!c||!hasOnly(c,['doors','notes','privateNotes','discoverable','rewardMission','duration','expiryClock','gameMinutes',...flags])||
    !Array.isArray(c.doors)||!c.doors.length||c.doors.length>64||new Set(c.doors).size!==c.doors.length||
    c.doors.some(d=>typeof d!=='string'||!d.length)||flags.some(k=>typeof c[k]!=='boolean')||
    (c.rewardMission!==undefined&&(typeof c.rewardMission!=='string'||(c.rewardMission&&!/^[a-z][a-z0-9-]{0,79}$/.test(c.rewardMission))))||(c.discoverable!==undefined&&typeof c.discoverable!=='boolean')||!plain(c.notes||'',600)||!plain(c.privateNotes||'',600)||!int(c.duration??0,0,315360000)||!['real','game','connected'].includes(c.expiryClock??'real')||(c.expiryClock==='connected'&&(c.transferable||c.bearer||!c.duration))||!int(c.gameMinutes??0,0,5256000))out.push(n+'choose authorized doors and valid keycard settings');
  }else if(it.keycard!=null)out.push(n+'only keycards can carry door permissions');
  if(it.kind==='service'){
   const svc=it.service,steps=svc?.steps;
   if(!svc||!hasOnly(svc,['steps','participation','completion'])||!['watch','follow'].includes(svc.participation)||!['timer','confirm'].includes(svc.completion)||!Array.isArray(steps)||!steps.length||steps.length>12)out.push(n+'choose service steps and completion rules');
   else if(steps.some(v=>!hasOnly(v,['seconds','point','line','clip'])||!int(v.seconds,1,180)||!int(v.point??0,0,32)||!plain(v.line||'',300)||!/^[a-z0-9 _-]{0,60}$/i.test(v.clip||''))||steps.reduce((sum,v)=>sum+v.seconds,0)>600)out.push(n+'invalid service step or duration');
  }else if(it.service!=null)out.push(n+'only a service can run a routine');
  if(it.image&&!/^assets\/[a-z0-9_/-]+\.(png|jpe?g|webp)$/i.test(it.image))out.push(n+'choose a game image');
  for(const key of ['purchaseSound','useSound','loopSound','expireSound'])if(it[key]&&!/^assets\/audio\/[a-z0-9_/-]+\.(mp3|ogg|wav|m4a)$/i.test(it[key]))out.push(n+'choose a game audio file for '+key);
  if(typeof it.id!=='string'||!ID.test(it.id))out.push(n+'the item id uses lowercase letters, numbers and hyphens (1 to 40)');
  if(!plain(it.name,L.name)||!it.name)out.push(n+'name is required (up to '+L.name+' characters, no markup)');
  if(!plain(it.description,L.description))out.push(n+'description has markup or is too long');
  if(!cats.has(it.category))out.push(n+'category "'+it.category+'" does not exist');
  if(it.subcategory!=null&&!plain(it.subcategory,40))out.push(n+'subcategory is too long');
  if(!S.kinds.includes(it.kind))out.push(n+'kind is '+S.kinds.join(', '));
  if(it.icon!=null&&!(typeof it.icon==='string'&&it.icon.length<=8&&plain(it.icon,8)))out.push(n+'icon is a short symbol');
  if(it.model!=null&&!(typeof it.model==='string'&&/^assets\/models\/[a-z0-9_\/-]{1,100}\.glb$/.test(it.model)))out.push(n+'model must be a game model under assets/models');
  if(!S.animations.includes(it.animation||'none'))out.push(n+'animation is '+S.animations.join(', '));
  if(!int(it.price,0,L.price))out.push(n+'price is a whole number from 0 to '+L.price);
  if(!int(it.stack,1,L.stack))out.push(n+'stack size is 1 to '+L.stack);
  if(!num(it.weight,0,L.weight))out.push(n+'weight is 0 to '+L.weight);
  if(!S.rarities.includes(it.rarity))out.push(n+'rarity is '+S.rarities.join(', '));
  if(!S.statuses.includes(it.status))out.push(n+'status is '+S.statuses.join(', '));
  if(!int(it.cooldown||0,0,L.cooldown))out.push(n+'cooldown is 0 to '+L.cooldown+' seconds');
  if(it.registryId!=null&&!S.registryItems[it.registryId])out.push(n+'registryId is not an item the game already has');
  if(it.consumable!=null){const c=it.consumable;if(!hasOnly(c,['effects','modifiers','repeat','group','maxStacks','maxSeconds','onUseHealth','onUseStamina']))out.push(n+'consumable has unknown fields');
   else{if(!num(c.onUseHealth??0,-1,1)||!num(c.onUseStamina??0,0,1))out.push(n+'use amounts must fit within one full health or stamina bar');
    if(!S.repeatPolicies.includes(c.repeat??'refresh')||c.group&&!ID.test(c.group)||!int(c.maxStacks??3,1,8)||!int(c.maxSeconds??1800,1,3600))out.push(n+'invalid repeat-use settings');
    const ef=c.effects||[],mo=c.modifiers||[];if(!Array.isArray(ef)||ef.length>L.effects)out.push(n+'at most '+L.effects+' effects');
    else{const ids=new Set();ef.forEach((e,i)=>{out.push(...effectProblems(e,n+'effect '+(i+1)));if(e&&ids.has(e.id))out.push(n+'two effects share the id "'+e.id+'"');ids.add(e&&e.id);});}
    if(!Array.isArray(mo)||mo.length>L.modifiers)out.push(n+'at most '+L.modifiers+' gameplay modifiers');else mo.forEach((m,i)=>out.push(...modifierProblems(m,n+'modifier '+(i+1))));}}
  return out;}
 const ENTRY_KEYS=['item','price','stock','maxStock','restock','available','rules'];
 function sellerRules(r){
  if(r==null)return [];
  if(!hasOnly(r,['opens','closes','rotationDay','minRep','mission','color','message','sound','model','slot','screen']))return ['Unknown vendor setting'];
  const bad=[];if(r.slot&&!Object.hasOwn(S.kioskSlots,r.slot))bad.push('Choose a District kiosk bay');
  if(r.screen&&!/^#[a-f0-9]{6}$/i.test(r.screen))bad.push('Choose a valid kiosk screen color');
  for(const key of ['opens','closes'])if(key in r&&!int(r[key],0,23))bad.push('Hours must be 0–23');
  if('minRep' in r&&!int(r.minRep,-100,100))bad.push('Reputation must be -100 to 100');
  if(r.rotationDay!=null&&!int(r.rotationDay,0,7))bad.push('Rotation day must be 0 (daily) or 1–7');
  if(r.mission&&!ID.test(r.mission))bad.push('Choose a valid mission ID');
  if('message' in r&&!plain(r.message,160))bad.push('Promotional message is too long');
  if(r.color&&!/^#[a-f0-9]{6}$/i.test(r.color))bad.push('Choose a six-digit color');
  if(r.sound&&!/^assets\/audio\/[a-z0-9_/-]+\.(mp3|ogg|wav|m4a)$/i.test(r.sound))bad.push('Choose game audio');
  if(r.model&&!/^assets\/models\/[a-z0-9_/-]+\.glb$/i.test(r.model))bad.push('Choose a game model');
  return bad;
 }
 function entryProblems(en,at,items){const n=at+': ';if(!hasOnly(en,ENTRY_KEYS))return [n+'unknown fields'];const out=[];
  if(!items.has(en.item))out.push(n+'item "'+en.item+'" is not in the catalog');
  if(!int(en.price,0,L.price))out.push(n+'price is a whole number from 0 to '+L.price);
  if(!int(en.maxStock,0,L.stock))out.push(n+'max stock is 0 to '+L.stock);
  if(!int(en.stock,0,L.stock)||(int(en.maxStock,0,L.stock)&&en.stock>en.maxStock))out.push(n+'stock is a whole number from 0 up to max stock');
  const r=en.restock;if(!hasOnly(r,['mode','every','amount'])||!S.restock.includes(r.mode)||!int(r.every,0,L.restockEvery)||!int(r.amount,0,L.stock))out.push(n+'restock needs a mode, an interval and an amount');
  else if(r.mode==='interval'&&(r.every<10||r.amount<1))out.push(n+'an interval restock needs 10 seconds or more and an amount of 1 or more');
  if(typeof en.available!=='boolean')out.push(n+'available is on or off');return out;}
 function problems(c){const out=[];
  if(!hasOnly(c,['format','version','categories','items','vendors','presets']))return ['The catalog has unknown fields.'];
  if(c.format!==S.format||c.version!==S.version)return ['The catalog is not a '+S.format+' version '+S.version+' document.'];
  const cats=new Set();if(!Array.isArray(c.categories)||c.categories.length>L.categories)return ['At most '+L.categories+' categories.'];
  for(const k of c.categories){if(!hasOnly(k,['id','name'])||typeof k.id!=='string'||!ID.test(k.id)||!plain(k.name,40)||!k.name)out.push('A category needs an id and a name.');else if(cats.has(k.id))out.push('Two categories share "'+k.id+'".');else cats.add(k.id);}
  if(!Array.isArray(c.items)||c.items.length>L.items)return out.concat(['At most '+L.items+' items.']);
  const ids=new Set();for(const it of c.items){out.push(...itemProblems(it,cats));if(it&&ids.has(it.id))out.push('Two items share the id "'+it.id+'".');ids.add(it&&it.id);}
  if(!Array.isArray(c.vendors)||c.vendors.length>L.vendors)return out.concat(['At most '+L.vendors+' vendors.']);
  for(const v of c.vendors){if(v){out.push(...sellerRules(v.rules));for(const e of Array.isArray(v.entries)?v.entries:[])if(e)out.push(...sellerRules(e.rules));}}
  const vids=new Set(),known=new Map(S.vendorRegistry.map(v=>[v.entity,v]));
  for(const v of c.vendors){const n=(v&&v.id||'vendor')+': ';if(!hasOnly(v,['id','name','kind','location','entity','entries','rules','enabled'])){out.push(n+'unknown fields');continue;}
   if(typeof v.id!=='string'||!ID.test(v.id))out.push(n+'the vendor id uses lowercase letters, numbers and hyphens');else if(vids.has(v.id))out.push(n+'two vendors share this id');vids.add(v.id);
   if(v.enabled!=null&&typeof v.enabled!=='boolean')out.push(n+'enabled must be true or false');const reg=known.get(v.entity)||(v.kind==='npc'&&/^npc-[a-z][a-z0-9-]{0,35}$/.test(v.entity)?{kind:'npc'}:null);if(!reg)out.push(n+'"'+v.entity+'" is not a seller the game has');else if(reg.kind!==v.kind)out.push(n+'kind does not match the game seller');
   if(!plain(v.name,L.name)||!v.name)out.push(n+'name is required');if(!plain(v.location,60))out.push(n+'location is too long');
   if(!Array.isArray(v.entries)||v.entries.length>L.entries)out.push(n+'at most '+L.entries+' entries');
   else{const seen=new Set();v.entries.forEach((en,i)=>{out.push(...entryProblems(en,n+'entry '+(i+1),ids));if(v.kind==='vending'&&c.items.some(it=>it?.id===en?.item&&marketIds.has(it.id)&&['rare','epic','legendary'].includes(it.rarity)))out.push(n+'premium consumables cannot be sold in vending machines');if(v.kind!=='npc'&&c.items.some(it=>it?.id===en?.item&&it.kind==='service'))out.push(n+'services require an NPC vendor');if(en&&seen.has(en.item))out.push(n+'sells "'+en.item+'" twice');seen.add(en&&en.item);});}}
  const occupied=new Set();for(const reg of S.vendorRegistry.filter(r=>r.kind==='kiosk')){
   const v=c.vendors.find(x=>x?.entity===reg.entity),slot=v?.rules?.slot||reg.entity;
   if(occupied.has(slot))out.push('Two kiosks occupy the same bay');occupied.add(slot);
  }
  const ents=c.vendors.map(v=>v&&v.entity);if(new Set(ents).size!==ents.length)out.push('Two vendors use the same seller.');
  if(!Array.isArray(c.presets)||c.presets.length>L.presets)return out.concat(['At most '+L.presets+' presets.']);
  const pids=new Set();for(const p of c.presets){if(!hasOnly(p,['id','name','effects','modifiers','onUseHealth','onUseStamina'])||typeof p.id!=='string'||!ID.test(p.id)||!plain(p.name,L.name)||!Array.isArray(p.effects)||p.effects.length>L.effects){out.push('A preset needs an id, a name and up to '+L.effects+' effects.');continue;}
   if(!num(p.onUseHealth??0,-1,1)||!num(p.onUseStamina??0,0,1))out.push('Invalid preset use amounts.');
   if('modifiers' in p){if(!Array.isArray(p.modifiers)||p.modifiers.length>L.modifiers)out.push('Invalid preset modifiers.');else p.modifiers.forEach(m=>out.push(...modifierProblems(m,'preset '+p.id)));}
   if(pids.has(p.id))out.push('Two presets share "'+p.id+'".');pids.add(p.id);p.effects.forEach((e,i)=>out.push(...effectProblems(e,'preset '+p.id+' effect '+(i+1))));}
  return out;}
 /* ---------- builders ---------- */
 const clone=o=>JSON.parse(JSON.stringify(o));
 function defaultParams(type){const d=S.effects[type];return d?Object.fromEntries(Object.entries(d.params).map(([k,p])=>[k,p.def])):{};}
 function newEffect(type,id){const c=S.common;return {id:id||type.replace(/[A-Z]/g,m=>'-'+m.toLowerCase()),type,intensity:c.intensity.def,delay:c.delay.def,duration:c.duration.def,fadeIn:c.fadeIn.def,fadeOut:c.fadeOut.def,speed:c.speed.def,stacking:'max',params:defaultParams(type)};}
 function newItem(id,name){return {id,name,description:'',category:'other',subcategory:'',kind:'consumable',icon:'◈',model:null,animation:'drink',price:20,stack:10,weight:0.1,rarity:'common',status:'draft',cooldown:0,consumable:{effects:[],modifiers:[]}};}
 function newVendorEntry(item,price){return {item,price,stock:10,maxStock:10,restock:{mode:'none',every:0,amount:0},available:true};}
 /* The catalog the game starts with (and shows while nothing is published): the two tonics SHOP HERE has always sold, and the vendor that sells them. */
 const marketProducts=[
  {"name":"Grid Fuel","category":"energy","tier":1,"price":15,"seconds":0,"description":"Corporate-approved energy for another corporate-approved day.","stats":{"stamina":0.2},"reaction":"energy"},
  {"name":"Volt Rush","category":"energy","tier":2,"price":40,"seconds":0,"description":"Two shifts of ambition in a single chilled can.","stats":{"stamina":0.4},"reaction":"energy"},
  {"name":"Overclock","category":"energy","tier":3,"price":110,"seconds":300,"description":"Black-market performance enhancement. For when your schedule exceeds your biological specifications.","stats":{"staminaRegen":0.25},"reaction":"energy"},
  {"name":"Redline","category":"energy","tier":4,"price":240,"seconds":480,"description":"Premium endurance technology. Manufactured somewhere that doesn't answer regulatory inquiries.","stats":{"staminaDrain":-0.35},"reaction":"endurance"},
  {"name":"Infinite Circuit","category":"energy","tier":5,"price":500,"seconds":600,"description":"A gold-foil reserve cell for a city that never clocks out.","stats":{"staminaDrain":-0.5,"staminaRegen":0.35},"reaction":"endurance"},
  {"name":"Clear Signal","category":"focus","tier":1,"price":20,"seconds":180,"description":"Wipes the neon haze off the evening. The billboards stay.","stats":{},"fx":["clarity"],"reaction":"focus"},
  {"name":"Synapse","category":"focus","tier":2,"price":55,"seconds":300,"description":"Focus dispensed in a foil sleeve. Peel at the dotted line.","stats":{},"fx":["sharp"],"reaction":"focus"},
  {"name":"Ghost Focus","category":"focus","tier":3,"price":140,"seconds":360,"description":"Courier-grade optic film for steady eyes under bad lights.","stats":{},"fx":["sharp"],"reaction":"focus"},
  {"name":"Zero Noise","category":"focus","tier":4,"price":280,"seconds":480,"description":"Turns a crowded avenue down to a private murmur.","stats":{},"fx":["sharp","quiet"],"reaction":"focus"},
  {"name":"Oracle","category":"focus","tier":5,"price":600,"seconds":600,"description":"Prototype optics for spotting the things everyone walks past.","stats":{"perception":0.25},"fx":["sharp","quiet"],"reaction":"focus"},
  {"name":"Neon Fizz","category":"sensory","tier":1,"price":15,"seconds":180,"description":"A bright little can with more color than its quarterly report.","stats":{},"fx":["fizz"],"reaction":"sensory"},
  {"name":"Dream Soda","category":"sensory","tier":2,"price":35,"seconds":240,"description":"Soft purple foam and the last warm note from a basement club.","stats":{},"fx":["bloom","warm"],"reaction":"relaxed"},
  {"name":"Chromaflux","category":"sensory","tier":3,"price":90,"seconds":300,"description":"Experience the city's colors the way its advertising departments wish you could.","stats":{},"fx":["iridescent"],"reaction":"sensory"},
  {"name":"Velvet Static","category":"sensory","tier":3,"price":120,"seconds":360,"description":"Softens the edges of reality without interrupting the evening.","stats":{},"fx":["bloom","space"],"reaction":"relaxed"},
  {"name":"Afterglow","category":"sensory","tier":4,"price":210,"seconds":480,"description":"The club lights linger long after the last note.","stats":{},"fx":["bloom","trails"],"reaction":"sensory"},
  {"name":"Liquid Midnight","category":"sensory","tier":4,"price":260,"seconds":480,"description":"Designed for neon streets, dark rooms, and music that deserves your full attention.","stats":{},"fx":["midnight","music"],"reaction":"sensory"},
  {"name":"Heaven.exe","category":"sensory","tier":5,"price":550,"seconds":600,"description":"Reality, remastered. Unauthorized distribution only.","stats":{},"fx":["iridescent","bloom","space"],"reaction":"sensory"},
  {"name":"Ghost Frequency","category":"sensory","tier":5,"price":650,"seconds":600,"description":"Experience the city between the signals.","stats":{},"fx":["split","space"],"reaction":"sensory"},
  {"name":"Second Wind","category":"social","tier":1,"price":25,"seconds":0,"description":"A corner-store encore for a pair of tired legs.","stats":{"stamina":0.15},"reaction":"endurance"},
  {"name":"Heartbeat","category":"social","tier":2,"price":60,"seconds":240,"description":"The green pulse on the seal keeps time with the morning shift.","stats":{"staminaRegen":0.1},"reaction":"endurance"},
  {"name":"Night Pulse","category":"social","tier":3,"price":150,"seconds":360,"description":"For nights that aren't supposed to end early.","stats":{"staminaRegen":0.2},"fx":["fizz"],"reaction":"endurance"},
  {"name":"Velvet Rush","category":"social","tier":3,"price":175,"seconds":360,"description":"A smooth violet finish for the walk between clubs.","stats":{"staminaDrain":-0.2},"fx":["bloom","space"],"reaction":"endurance"},
  {"name":"Heatwave","category":"social","tier":4,"price":300,"seconds":480,"description":"A pocketful of summer from an address that no longer exists.","stats":{"staminaRegen":0.35},"fx":["amber","warm"],"reaction":"endurance"},
  {"name":"After Hours","category":"social","tier":4,"price":350,"seconds":600,"description":"Because tomorrow is technically somebody else's problem.","stats":{"staminaDrain":-0.3},"fx":["music","space"],"reaction":"endurance"},
  {"name":"Endless Night","category":"social","tier":5,"price":750,"seconds":720,"description":"Ghost Grade endurance enhancement. Patch recommends clearing your schedule.","stats":{"staminaRegen":0.4,"staminaDrain":-0.4},"fx":["midnight","space"],"reaction":"endurance"},
  {"name":"Repair Shot","category":"recovery","tier":1,"price":30,"seconds":0,"description":"Single-use street medgel. Break the seal and get moving.","stats":{"health":0.15},"reaction":""},
  {"name":"BioPatch","category":"recovery","tier":2,"price":70,"seconds":0,"description":"Clinic-grade repair foam under an easy-peel green tab.","stats":{"health":0.3},"reaction":""},
  {"name":"Regen-X","category":"recovery","tier":3,"price":160,"seconds":0,"description":"Blue-label field repair from the back shelf of a shuttered clinic.","stats":{"health":0.5},"reaction":""},
  {"name":"Phoenix","category":"recovery","tier":4,"price":350,"seconds":0,"description":"The amber reserve that night crews keep for a difficult shift.","stats":{"health":0.75},"reaction":""},
  {"name":"Lazarus","category":"recovery","tier":5,"price":800,"seconds":0,"description":"Experimental recovery technology. The name was not chosen for subtlety.","stats":{"health":1},"reaction":""}
 ];
 const marketIds=new Set(marketProducts.map(p=>p.name.toLowerCase().replace(/[^a-z0-9]+/g,'-')));
 /* The owner, 7 Dec 2026: "Make everything very noticeable. Make consumables that are supposed to be strong be overwhelming". Each style is clearly visible or
    audible on its own; MARKET_STRENGTH scales it by grade (I noticeable … V overwhelming), and the higher grades add the layers in MARKET_LAYERS. */
 const marketEffects={
  clarity:['colorShift',{contrast:1.12,saturation:1.7,exposure:.3}],sharp:['colorShift',{contrast:1.06,saturation:1.45,exposure:.24}],
  fizz:['colorShift',{saturation:2.2,hue:25,channelSplit:.35}],iridescent:['colorShift',{saturation:2.4,hue:70,hueSpeed:40,channelSplit:.4}],
  midnight:['colorShift',{tintHue:245,tintAmount:.6,contrast:1.15,exposure:.04}],
  amber:['colorShift',{tintHue:36,tintAmount:.5,saturation:1.35,exposure:.08}],bloom:['lensGrade',{glow:.8,blur:.35,brightness:.15}],
  trails:['motionTrails',{opacity:.9,length:.85,afterimages:3,decay:1.5,tintHue:300,tintAmount:.5}],split:['chromaticAberration',{separation:.018,radial:.8,pulse:1}],
  warm:['audioFilter',{lowpass:3200}],quiet:['audioFilter',{lowpass:1400}],
  space:['audioEcho',{delay:.32,feedback:.45,reverb:.65,mix:.55}],music:['audioEcho',{delay:.24,feedback:.32,reverb:.45,mix:.4}],
  tunnel:['tunnelVision',{radius:.62,softness:.45,darkness:.32,pulse:.4}],haze:['wavyVision',{amplitude:.014,frequency:7,noise:.5}],
  ghost:['doubleVision',{offsetX:.03,offsetY:.008,opacity:.6,oscillation:1}],figures:['peripheralFigures',{opacity:.65,pace:.6}],
  whispers:['audioWhispers',{level:.6,density:1.2,pitch:.4}],pulse:['audioHeartbeat',{bpm:118,level:.7}],slowpulse:['audioHeartbeat',{bpm:64,level:.6}],
  sway:['cameraMotion',{sway:1.6,swayRate:.25,drift:1,bob:.03,zoomPulse:2}],echoes:['timePerception',{interval:.2,persistence:.7}],
  lights:['particles',{count:140,size:.16,hue:300,drift:.8}],prism:['kaleidoscope',{segments:6,rotation:10,blend:.3}],melt:['fractalWarp',{complexity:3,scale:2,distortion:.5,colorBlend:.4}],
  breathe:['breathingWorld',{amount:.5,rate:.25,scale:1.6}],crumble:['disintegrate',{amount:.22,size:7,speed:.3,fall:.7}],
  focus:['depthFocus',{distance:6,width:4,blur:.8}],pitchdown:['audioPitch',{semitones:-4,wobble:.35}]
 };
 // Contrast stays low and exposure up: the streets are dark at night, so a strong dose overwhelms without blacking the view out.
 // how hard each grade hits: screen effects may go past 1 (the spec allows up to 3), sound stays within 1
 const MARKET_STRENGTH={visual:[0,.9,1.1,1.4,1.8,2.4],audio:[0,.8,.9,1,1,1],fadeIn:[0,2,2,3,4,6]};
 const MARKET_LAYERS={'overclock':['pulse'],'redline':['pulse','tunnel'],'infinite-circuit':['pulse','tunnel','sway'],'heartbeat':['slowpulse'],
  'zero-noise':['tunnel'],'oracle':['focus','figures','whispers'],'afterglow':['lights','breathe'],'liquid-midnight':['breathe','pitchdown'],
  'heaven-exe':['prism','lights','melt','breathe'],'ghost-frequency':['ghost','figures','whispers','echoes','crumble'],'heatwave':['haze'],'after-hours':['sway','ghost','breathe'],
  'endless-night':['tunnel','slowpulse','sway','echoes','crumble']};
 function addMarketProducts(items,vendors){
  const types={energy:['stimulants','⚡','drink','Kinetic Grid'],focus:['stimulants','◉','swallow','Signal Optics'],
   sensory:['beverages','◈','drink','Midnight Bottling'],social:['beverages','♥','drink','After Hours Works'],recovery:['medical','✚','apply','Ward Medical']};
  for(const product of marketProducts){
   const {name,tier,price,seconds,stats,description}=product,id=name.toLowerCase().replace(/[^a-z0-9]+/g,'-');
   const [category,icon,animation,maker]=types[product.category];
   const item={...newItem(id,name),category,icon,animation,description,price,status:'published',rarity:S.rarities[tier-1],
    manufacturer:maker,subcategory:product.category,reaction:seconds?product.reaction:'',encounterAware:!!seconds,
    image:'assets/textures/market/'+id+'.webp',useSound:'assets/audio/market/'+(tier===5?'ghost':product.category)+'.wav',
    expireSound:'assets/audio/market/expire.wav',cooldown:seconds?10:3,stack:tier>3?5:12};
   const c=item.consumable;
   c.repeat='refresh';
   if(stats.health)c.onUseHealth=stats.health;
   if(stats.stamina)c.onUseStamina=stats.stamina;
   for(const [stat,amount] of Object.entries(stats))if(stat!=='health'&&stat!=='stamina')c.modifiers.push({stat,amount,duration:seconds,delay:0});
   for(const style of [...product.fx||[],...MARKET_LAYERS[id]||[]]){
    const [type,params]=marketEffects[style],effect=newEffect(type,style),group=S.effects[type].group==='audio'?'audio':'visual';
    Object.assign(effect,{duration:seconds,intensity:MARKET_STRENGTH[group][tier],fadeIn:MARKET_STRENGTH.fadeIn[tier],fadeOut:5});
    if(type==='colorShift')Object.assign(effect.params,{hueSpeed:0,tintAmount:0,channelSplit:0,saturation:1,contrast:1});
    Object.assign(effect.params,params);c.effects.push(effect);
   }
   items.push(item);
   const seller=tier>=3?'npc-patch':product.category==='focus'?'vend-neurohackers':product.category==='recovery'?'vend-dispensary':'vend-drinks';
   const stock=tier===5?2:tier===4?4:12;
   vendors.find(v=>v.entity===seller).entries.push({...newVendorEntry(id,price),stock,maxStock:stock,restock:{mode:'interval',every:tier*180,amount:1}});
  }
 }
 function seed(){const sprint=newItem('sprint-tonic','Sprint tonic');Object.assign(sprint,{description:'You move faster for 90 seconds.',category:'stimulants',icon:'⚡',price:40,status:'published',stack:5});
  sprint.consumable={effects:[],modifiers:[{stat:'runSpeed',amount:.2,delay:0,duration:90},{stat:'walkSpeed',amount:.2,delay:0,duration:90}]};
  const tint=newItem('street-tint','Street tint');Object.assign(tint,{description:'A light colour wash for 60 seconds.',category:'substances',icon:'◐',price:15,status:'published',stack:5});
  const fx=newEffect('colorShift','tint-wash');Object.assign(fx.params,{hue:25,hueSpeed:0,saturation:1.7,contrast:1.15,channelSplit:.3,tintAmount:0});fx.intensity=1;   // the owner, 7 Dec 2026: very noticeable
 fx.duration=60;fx.fadeIn=2;fx.fadeOut=4;tint.consumable={effects:[fx],modifiers:[]};
  const entries=[newVendorEntry('sprint-tonic',40),newVendorEntry('street-tint',15)];entries.forEach(e=>{e.stock=9999;e.maxStock=9999;});
  const vendors=[{id:'shop-here',name:'SHOP HERE counter',kind:'counter',location:'District store',entity:'shop-here',entries}];
  const initial={'kiosk-entrance':[[sprint,40]],'kiosk-far-1':[[tint,15]],'kiosk-far-2':[[sprint,38],[tint,18]],'vend-drinks':[[sprint,45]],'vend-dispensary':[[sprint,42],[tint,20]],'vend-neurohackers':[[tint,17]]};
  for(const reg of S.vendorRegistry.filter(v=>initial[v.entity])){
   vendors.push({...reg,id:reg.entity,entries:initial[reg.entity].map(([it,price])=>({...newVendorEntry(it.id,price),restock:{mode:'interval',every:600,amount:2}}))});
  }
  const meal=newItem('street-supper','Street supper');
  Object.assign(meal,{description:'A hot meal from a NeoChinatown counter. Restores 1% of maximum health per second for 10 seconds.',category:'food',icon:'♨',animation:'eat',price:12,stack:5,status:'published'});
  meal.consumable.modifiers.push({stat:'healthRecovery',amount:.01,delay:0,duration:10});
  for(const reg of S.vendorRegistry.filter(v=>v.entity.startsWith('food-stand-'))){
   const menu=[meal,sprint].map(it=>({...newVendorEntry(it.id,it.price),stock:40,maxStock:40,restock:{mode:'interval',every:300,amount:4}}));
   vendors.push({...reg,id:reg.entity,entries:menu});
  }
  const courtMeals=[
   ['hq-steam-ledger','hq-sesame-buns','Sesame Steam Buns','Two black sesame buns from Steam Ledger.'],
   ['hq-orchard-grill','hq-pepper-skewers','Greenhouse Pepper Skewers','Charred greenhouse peppers with a tamarind glaze.'],
   ['lq-food-stand-west','low-quay-footlong','Grilled Footlong','A chrome-grill footlong with mustard from Between the Buns.'],
   ['lq-food-stand-east','low-quay-loaded-taco','Fully Loaded Taco','A warm taco with seasoned meat, greens and salsa from Taco Socket.']
  ].map(([entity,id,name,description])=>{
   const item={...clone(meal),id,name,description:description+' Restores 1% of maximum health per second for 10 seconds.'};
   const seller=S.vendorRegistry.find(v=>v.entity===entity);
   const entry={...newVendorEntry(id,item.price),stock:40,maxStock:40,restock:{mode:'interval',every:300,amount:4}};
   vendors.push({...seller,id:entity,entries:[entry]});
   return item;
  });
  const patchItems=[['wirewake','Wirewake','staminaRegen','Sprint reserve recovery',.25,75,45],['hardcase','Hardcase','damageResist','Damage resistance',.2,45,65]].map(([id,name,stat,label,amount,duration,price])=>{
   const item=clone(sprint);
   Object.assign(item,{id,name,price,description:label+' increases by '+Math.round(amount*100)+'% for '+duration+' seconds.'});
   item.consumable.modifiers=[{stat,amount,delay:0,duration}];return item;
  });
  const nightLens=clone(tint);
  Object.assign(nightLens,{id:'hq-amber-lens',name:'Amber Contrast Lens',description:'A disposable optical film that tints your view amber for one minute.',price:28});
  Object.assign(nightLens.consumable.effects[0].params,{tintHue:37,tintAmount:.55,contrast:1.3,saturation:1.3,hue:0,channelSplit:0});
  for(const [entity,items] of [['hq-night-optics',[nightLens,tint]],['hq-shift-supply',[sprint,...patchItems]]]){
   const seller=S.vendorRegistry.find(v=>v.entity===entity);
   vendors.push({...seller,id:entity,entries:items.map(it=>({...newVendorEntry(it.id,it.price),stock:20,maxStock:20,restock:{mode:'interval',every:300,amount:2}}))});
  }
  const patch=S.vendorRegistry.find(v=>v.entity==='npc-patch');
  vendors.push({...patch,id:patch.entity,entries:[...patchItems,tint,sprint].map(it=>({...newVendorEntry(it.id,it.price),stock:10,maxStock:10,restock:{mode:'interval',every:300,amount:1}}))});
  const items=[sprint,tint,nightLens,meal,...courtMeals,...patchItems];
  addMarketProducts(items,vendors);
  return {format:S.format,version:S.version,categories:clone(S.categories),items,vendors,presets:[]};}
 /* ---------- vendor listing math (the server runs the same rules on its own stock record) ---------- */
 function restocked(entry,rec,now){const base={remaining:entry.stock,at:now,base:entry.stock};let r=rec&&rec.base===entry.stock?{...rec}:base;
  if(entry.restock.mode==='interval'&&entry.restock.every>0&&r.remaining<entry.maxStock){const k=Math.floor(Math.max(0,now-r.at)/entry.restock.every);if(k>0){r.remaining=Math.min(entry.maxStock,r.remaining+k*entry.restock.amount);r.at+=k*entry.restock.every;}}
  else if(entry.restock.mode!=='interval')r.at=now;return r;}
 function listing(catalog,vendorId,stock,now){const v=catalog.vendors.find(x=>x.id===vendorId||x.entity===vendorId);if(!v||v.enabled===false)return null;
  const items=new Map(catalog.items.map(i=>[i.id,i]));
  return {vendor:{id:v.id,name:v.name,kind:v.kind,location:v.location,entity:v.entity},entries:v.entries.filter(e=>e.available&&items.get(e.item)&&items.get(e.item).status==='published').map(e=>{const it=items.get(e.item),r=restocked(e,stock&&stock[e.item],now);return {item:it.id,name:it.name,description:it.description,icon:it.icon,category:it.category,rarity:it.rarity,price:e.price,stock:r.remaining,maxStock:e.maxStock};})};}
 /* the effect/modifier definition a player's use of an item runs (published items only; unknown ids give null) */
 function use(catalog,itemId){const it=catalog.items.find(i=>i.id===itemId);if(!it||!it.consumable||it.status==='draft')return null;return {id:it.id,name:it.name,cooldown:it.cooldown||0,animation:it.animation||'none',...(it.consumable.onUseHealth?{onUseHealth:it.consumable.onUseHealth}:{}),...(it.consumable.onUseStamina?{onUseStamina:it.consumable.onUseStamina}:{}),...(it.loopSound?{loopSound:it.loopSound}:{}),...(it.expireSound?{expireSound:it.expireSound}:{}),effects:clone(it.consumable.effects||[]),modifiers:clone(it.consumable.modifiers||[])};}
 function shelfGoods(){
  const categories={recovery:'DISPENSARY',focus:'ELECTRONICS'};
  const colors={energy:'#207a78',focus:'#315c8a',sensory:'#a04d81',social:'#bd6330',recovery:'#328064'};
  return marketProducts.filter(p=>p.tier<=2).map(p=>({name:p.name,price:p.price,category:categories[p.category]||'DRINKS',
   kind:p.category==='focus'||p.category==='recovery'?'box':'can',art:['#263137',colors[p.category],'#eee5cf',p.tier===1?'#afbac1':'#aad689']}));
 }
 const api={shelfGoods,validCurve,problems,itemProblems,effectProblems,modifierProblems,entryProblems,newEffect,newItem,newVendorEntry,defaultParams,seed,restocked,listing,use,clone,ID};
 if(node)module.exports=api;else root.VoidConsumables=api;
})(typeof globalThis!=='undefined'?globalThis:this);
