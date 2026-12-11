/* CYBERNETIC IMPLANTS (the owner's Mission 016 request, Dec 2026; docs/development/CYBERNETICS.md). Pure rules, read by the browser and by Node tests.
   STATUS: APPROVED WITH REVISIONS (the owner, Dec 2026): the seven introductory implants, their prices, effects and limitations, the 100-credit removal fee,
   the once-only complimentary Vital Monitor, and the conventional / AI-enabled classes.
   An implant is permanent personal equipment: it sits in a body slot and adds to the SAME modifiers the consumables use (consumable-spec.js modifiers,
   read through VoidConsumableGame.modifier; cybernetics-game.js adds the implants there), so the limits that already cap a consumable cap an implant too.
   This is not a second progression system: no levels, no points, no new statistics apart from hackSpeed (the seconds an access point takes).
   What a player has is kept in their own save: story.flags.cyber, a short string such as "op1,mr1" (code + tier), which the save server already accepts.
   `kind` records the approved class (conventional / AI-enabled). Nothing reads it to restrict a player: there are no faction reputation penalties, refused
   fittings or closed locations here, and none may be added without the owner's approval. */
(function(root){
 'use strict';
 const SLOTS={ocular:{name:'Eyes',max:1},aural:{name:'Ears',max:1},cortex:{name:'Neural',max:1},torso:{name:'Body',max:2},motor:{name:'Arms and hands',max:1},port:{name:'Interface port',max:1}};
 /* GRADES (the owner, Dec 2026). Only Basic has implants so far. The other three are named here so a later clinic can offer them; an implant has a grade only once
    that grade is written into its `grades` with approved numbers, so nothing unfinished can be sold. where: the owner's direction for where each is found. */
 const GRADES={
  1:{id:'basic',name:'Basic',about:'Affordable, modest improvements.',where:'High Quay and ordinary clinics.'},
  2:{id:'advanced',name:'Advanced',about:'Specialized commercial enhancements.',where:'Cantor (planned).'},
  3:{id:'military',name:'Military',about:'High-performance combat and operational technology.',where:'Planned: progression requirements, limited availability, meaningful cost.'},
  4:{id:'experimental',name:'Experimental',about:'Rare technology with powerful benefits and potential drawbacks.',where:'Planned: progression requirements, limited availability, meaningful cost.'}};
 /* CLASSES (APPROVED, the owner, Dec 2026). Conventional: mechanical prosthetics, artificial limbs and eyes, physical enhancements, non-AI medical equipment,
    human-operated mechanical and electronic systems. AI-enabled: intelligent neural processors, resonance interfaces, AI-assisted targeting, advanced intelligent
    sensory processing, localized intelligent assistants. */
 const KINDS={conventional:'Conventional',ai:'AI-enabled'};
 /* How each faction regards each class (APPROVED lore): the Natural Order's objection is to artificial intelligence, not to technology. This table is for
    future NPC reactions, merchants and equipment availability. NOTHING HERE RESTRICTS A PLAYER: no reputation penalty, no refused fitting, no closed location.
    The owner has not approved any of those for this chapter; do not add one without his approval. */
 const STANCE={'natural-order':{conventional:'accepted',ai:'objectionable'},communion:{conventional:'accepted',ai:'accepted'}};
 const REMOVAL_FEE=100;
 /* The introductory implants (APPROVED, the owner, Dec 2026: prices, effects and limitations are his table).
    grades[n]: price, stats (added to the game's existing modifiers), limits (the trade-off, same units), detail and limit (what the clinic shows).
    requires: another implant that must be fitted first. fitted:false: listed but not sold, because it has no working benefit in the game yet. */
 const CATALOG=[
  {id:'optical-processor',code:'op',name:'Optical Processor',slot:'ocular',kind:'ai',fitted:true,does:'Improved environmental scanning and object identification.',grades:{1:{price:1200,stats:{perception:.1},limits:{},detail:'Interaction prompts appear from 10% farther away.',limit:'Occupies the eye slot.'}}},
  {id:'neural-interface',code:'ni',name:'Neural Interface',slot:'cortex',kind:'ai',fitted:true,does:'Improved hacking and device interaction.',grades:{1:{price:1800,stats:{hackSpeed:.15},limits:{},detail:'Access points are hacked 15% faster.',limit:'Occupies the neural slot.'}}},
  {id:'metabolic-regulator',code:'mr',name:'Metabolic Regulator',slot:'torso',kind:'conventional',fitted:true,does:'Reduced stamina consumption.',grades:{1:{price:900,stats:{staminaDrain:-.1},limits:{staminaRegen:-.05},detail:'Sprinting drains the reserve 10% slower.',limit:'The reserve refills 5% slower.'}}},
  {id:'auditory-processor',code:'ap',name:'Auditory Processor',slot:'aural',kind:'ai',fitted:false,does:'Enhanced detection of nearby sounds.',grades:{1:{price:1000,stats:{},limits:{},detail:'Unavailable: the game has no sound-detection display for it to improve yet.',limit:'Occupies the ear slot.'}}},
  {id:'motor-controller',code:'mc',name:'Motor Controller',slot:'motor',kind:'conventional',fitted:true,does:'Improved weapon handling.',grades:{1:{price:1500,stats:{recoilReduction:.1,reloadSpeed:.05},limits:{},detail:'10% less recoil and 5% faster reloads with the sidearm.',limit:'Occupies the arms and hands slot.'}}},
  {id:'vital-monitor',code:'vm',name:'Vital Monitor',slot:'torso',kind:'conventional',fitted:true,basic:true,does:'Additional health and condition information.',grades:{1:{price:300,stats:{},limits:{},detail:'Displays your exact health and sprint reserve while on foot.',limit:'Information only.'}}},
  {id:'resonance-interface',code:'ri',name:'Resonance Interface',slot:'port',kind:'ai',fitted:false,requires:['neural-interface'],does:'Compatibility with specialized Communion technology.',grades:{1:{price:2500,stats:{},limits:{},detail:'Unavailable: there is no compatible Communion equipment in the game yet.',limit:'Needs a Neural Interface.'}}}];
 const byId=new Map(CATALOG.map(c=>[c.id,c])),byCode=new Map(CATALOG.map(c=>[c.code,c]));
 const gradeOf=(c,tier)=>(c&&c.grades&&c.grades[tier])||null;
 const flags=s=>(s&&s.story&&s.story.flags)||{};
 const setFlag=(s,k,v)=>{s.story=s.story||{};s.story.flags=s.story.flags||{};if(v===''||v==null||v===false)delete s.story.flags[k];else s.story.flags[k]=v;};
 function read(text){const out=[];for(const part of String(text||'').split(',')){const m=/^([a-z]{2})([1-4])$/.exec(part),c=m&&byCode.get(m[1]);if(c&&!out.some(x=>x.id===c.id))out.push({id:c.id,tier:Number(m[2])});}return out;}
 const write=list=>list.map(x=>byId.get(x.id).code+x.tier).join(',');
 const installed=s=>read(flags(s).cyber);
 const has=(s,id)=>installed(s).some(x=>x.id===id);
 const tierOf=(s,id)=>(installed(s).find(x=>x.id===id)||{}).tier||0;
 const assessed=s=>flags(s).cyberAssessed===true;
 function assess(s){setFlag(s,'cyberAssessed',true);return true;}
 const priceOf=(id,tier=1)=>{const g=gradeOf(byId.get(id),tier);return g?g.price:null;};
 const slotUse=(s,slot)=>installed(s).filter(x=>byId.get(x.id).slot===slot).length;
 /* Why this player cannot have this implant fitted now (null when they can). offered: the tiers the fitter works with (the High Quay clinic: [1]). */
 function problem(s,id,tier=1,opts={}){const c=byId.get(id),offered=opts.offered||[1];
  if(!c||!gradeOf(c,tier))return 'The clinic does not know that implant.';
  if(!c.fitted)return 'The clinic cannot fit this one yet.';
  if(!offered.includes(tier))return 'This clinic does not fit that grade.';
  const mine=tierOf(s,id);if(mine>=tier)return 'You already have it.';
  for(const r of c.requires||[])if(!has(s,r))return 'Needs a '+byId.get(r).name+' first.';
  if(!mine&&slotUse(s,c.slot)>=SLOTS[c.slot].max)return 'No free '+SLOTS[c.slot].name.toLowerCase()+' slot. Have one removed first.';
  const cost=costOf(s,id,tier,opts);if(cost>(Number(s&&s.credits)||0))return 'You need '+cost+' credits.';
  return null;}
 // What it costs this player: the price, less what they paid for a lower grade of the same implant; nothing if it is their complimentary basic implant.
 function costOf(s,id,tier=1,opts={}){const c=byId.get(id);if(!c)return 0;if(opts.free&&freeOk(s,id,tier))return 0;const mine=tierOf(s,id);return Math.max(0,priceOf(id,tier)-(mine?priceOf(id,mine):0));}
 // The complimentary basic implant (APPROVED: one per player, the Vital Monitor; it stays on offer at the clinic until that player claims it, however long they wait).
 const freeOk=(s,id,tier=1)=>{const c=byId.get(id);return !!(c&&c.basic&&tier===1&&flags(s).cyberFree!==true);};
 function install(s,id,tier=1,opts={}){const why=problem(s,id,tier,opts);if(why)return {ok:false,problem:why};
  const cost=costOf(s,id,tier,opts),free=!!(opts.free&&freeOk(s,id,tier)),list=installed(s).filter(x=>x.id!==id);list.push({id,tier});
  s.credits=(Number(s.credits)||0)-cost;if(free)setFlag(s,'cyberFree',true);setFlag(s,'cyber',write(list));return {ok:true,cost,free};}
 function removeProblem(s,id){if(!has(s,id))return 'You do not have that implant.';const dep=installed(s).find(x=>(byId.get(x.id).requires||[]).includes(id));if(dep)return 'Your '+byId.get(dep.id).name+' depends on it. Have that removed first.';
  if(REMOVAL_FEE>(Number(s&&s.credits)||0))return 'Removal costs '+REMOVAL_FEE+' credits.';return null;}
 // Removal: a clinic fee, no refund (APPROVED).
 function remove(s,id){const why=removeProblem(s,id);if(why)return {ok:false,problem:why};s.credits-=REMOVAL_FEE;setFlag(s,'cyber',write(installed(s).filter(x=>x.id!==id)));return {ok:true,cost:REMOVAL_FEE};}
 // The sum the implants add to one of the game's modifiers (before the game's own cap).
 function modifier(s,stat){let sum=0;for(const x of installed(s)){const g=gradeOf(byId.get(x.id),x.tier);if(!g)continue;sum+=(g.stats[stat]||0)+(g.limits[stat]||0);}return Math.round(sum*1000)/1000;}
 const STATS=[...new Set(CATALOG.flatMap(c=>Object.values(c.grades).flatMap(g=>[...Object.keys(g.stats),...Object.keys(g.limits)])))];
 const list=()=>JSON.parse(JSON.stringify(CATALOG)).map(c=>({...c,requires:c.requires||[],...c.grades[1]}));   // the Basic grade's price, stats and text are also given at the top level
 /* How a faction regards an implant: 'accepted' or 'objectionable' (null for a faction with no stated view). Information for NPCs and merchants; it restricts nothing. */
 const stance=(faction,id)=>{const c=byId.get(id),f=STANCE[faction];return c&&f?f[c.kind]:null;};
 /* The compatibility assessment as text (what Halcyon-12's terminal shows). Every player is compatible with every introductory implant. */
 function report(s){return CATALOG.map(c=>({id:c.id,name:c.name,slot:SLOTS[c.slot].name,kind:KINDS[c.kind],price:c.grades[1].price,fitted:c.fitted,does:c.does,detail:c.grades[1].detail,limit:c.grades[1].limit,have:tierOf(s,c.id),problem:problem(s,c.id,1),free:freeOk(s,c.id,1)}));}
 const api={SLOTS,GRADES,KINDS,STANCE,stance,REMOVAL_FEE,CATALOG:list(),STATS,list,get:id=>list().find(c=>c.id===id)||null,read,write,installed,has,tierOf,assessed,assess,priceOf,costOf,freeOk,problem,install,removeProblem,remove,modifier,report,slotUse};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.VoidCybernetics=api;
})(typeof globalThis!=='undefined'?globalThis:this);
