/* CYBERNETIC IMPLANTS (the owner's Mission 016 request, Dec 2026; docs/development/CYBERNETICS.md). Pure rules, read by the browser and by Node tests.
   STATUS: PROPOSED. The implants, their numbers, prices and limitations below are a proposal for the owner's review and reach players only through
   Mission 016, which is not in the game until he approves it.
   An implant is permanent personal equipment: it sits in a body slot and adds to the SAME modifiers the consumables use (consumable-spec.js modifiers,
   read through VoidConsumableGame.modifier; cybernetics-game.js adds the implants there), so the limits that already cap a consumable cap an implant too.
   This is not a second progression system: no levels, no points, no new statistics apart from hackSpeed (the seconds an access point takes).
   What a player has is kept in their own save: story.flags.cyber, a short string such as "op1,mr1" (code + tier), which the save server already accepts.
   `kind` records the PROPOSED classification (conventional / ai-enabled) as plain data for later use. Nothing reads it to restrict anybody:
   there are no faction restrictions, religious prohibitions or reputation penalties here, and none may be added without the owner's approval. */
(function(root){
 'use strict';
 const SLOTS={ocular:{name:'Eyes',max:1},aural:{name:'Ears',max:1},cortex:{name:'Neural',max:1},torso:{name:'Body',max:2},motor:{name:'Arms and hands',max:1},port:{name:'Interface port',max:1}};
 // Quality tiers. Only tier 1 is fitted at the High Quay clinic; the others are here so a later clinic, faction or black-market fitter can offer them.
 const TIERS={1:{name:'Basic',effect:1,price:1},2:{name:'Standard',effect:1.5,price:2.5},3:{name:'Clinical',effect:2,price:6}};
 const KINDS={conventional:'Conventional',ai:'AI-enabled'};
 const REMOVAL_FEE=100;
 /* stats: added to the game's existing modifiers at tier 1 (a tier multiplies them). limits: the trade-off, same units. requires: another implant that must be fitted first.
    fitted:false means the clinic lists it but cannot fit it yet, because the game has nothing for it to change so far (it would be paying for nothing). */
 const CATALOG=[
  {id:'optical-processor',code:'op',name:'Optical Processor',slot:'ocular',kind:'ai',price:1200,fitted:true,does:'Improved environmental scanning and object identification.',detail:'Interaction prompts appear from 10% farther away.',stats:{perception:.1},limits:{},limit:'Takes the only eye slot.'},
  {id:'neural-interface',code:'ni',name:'Neural Interface',slot:'cortex',kind:'ai',price:1800,fitted:true,does:'Improved hacking and device interaction.',detail:'Access points are hacked 15% faster.',stats:{hackSpeed:.15},limits:{},limit:'Takes the only neural slot. Needed before a Resonance Interface can be fitted.'},
  {id:'metabolic-regulator',code:'mr',name:'Metabolic Regulator',slot:'torso',kind:'conventional',price:900,fitted:true,does:'Reduced stamina consumption.',detail:'Sprinting drains the reserve 10% slower.',stats:{staminaDrain:-.1},limits:{staminaRegen:-.05},limit:'The reserve refills 5% slower.'},
  {id:'auditory-processor',code:'ap',name:'Auditory Processor',slot:'aural',kind:'ai',price:1000,fitted:false,does:'Enhanced detection of nearby sounds.',detail:'Not fitted yet: the game has no sound-detection display for it to improve.',stats:{},limits:{},limit:'Takes the only ear slot.'},
  {id:'motor-controller',code:'mc',name:'Motor Controller',slot:'motor',kind:'conventional',price:1500,fitted:true,does:'Improved weapon handling.',detail:'10% less recoil and 5% faster reloads with the sidearm.',stats:{recoilReduction:.1,reloadSpeed:.05},limits:{jumpHeight:-.05},limit:'Jumps are 5% lower (the arm housings add weight).'},
  {id:'vital-monitor',code:'vm',name:'Vital Monitor',slot:'torso',kind:'conventional',price:300,fitted:true,basic:true,does:'Additional health and condition information.',detail:'Your V1 shows your exact health, sprint reserve and fitted implants.',stats:{},limits:{},limit:'Information only. It changes no statistic.'},
  {id:'resonance-interface',code:'ri',name:'Resonance Interface',slot:'port',kind:'ai',price:2500,fitted:false,requires:['neural-interface'],does:'Compatibility with specialized Communion technology.',detail:'Not fitted yet: there is no Communion equipment in the game for it to connect to.',stats:{},limits:{},limit:'Needs a Neural Interface.'}];
 const byId=new Map(CATALOG.map(c=>[c.id,c])),byCode=new Map(CATALOG.map(c=>[c.code,c]));
 const flags=s=>(s&&s.story&&s.story.flags)||{};
 const setFlag=(s,k,v)=>{s.story=s.story||{};s.story.flags=s.story.flags||{};if(v===''||v==null||v===false)delete s.story.flags[k];else s.story.flags[k]=v;};
 function read(text){const out=[];for(const part of String(text||'').split(',')){const m=/^([a-z]{2})([1-3])$/.exec(part),c=m&&byCode.get(m[1]);if(c&&!out.some(x=>x.id===c.id))out.push({id:c.id,tier:Number(m[2])});}return out;}
 const write=list=>list.map(x=>byId.get(x.id).code+x.tier).join(',');
 const installed=s=>read(flags(s).cyber);
 const has=(s,id)=>installed(s).some(x=>x.id===id);
 const tierOf=(s,id)=>(installed(s).find(x=>x.id===id)||{}).tier||0;
 const assessed=s=>flags(s).cyberAssessed===true;
 function assess(s){setFlag(s,'cyberAssessed',true);return true;}
 const priceOf=(id,tier=1)=>{const c=byId.get(id),t=TIERS[tier];return c&&t?Math.round(c.price*t.price):null;};
 const slotUse=(s,slot)=>installed(s).filter(x=>byId.get(x.id).slot===slot).length;
 /* Why this player cannot have this implant fitted now (null when they can). offered: the tiers the fitter works with (the High Quay clinic: [1]). */
 function problem(s,id,tier=1,opts={}){const c=byId.get(id),offered=opts.offered||[1];
  if(!c||!TIERS[tier])return 'The clinic does not know that implant.';
  if(!c.fitted)return 'The clinic cannot fit this one yet.';
  if(!offered.includes(tier))return 'This clinic does not fit that grade.';
  const mine=tierOf(s,id);if(mine>=tier)return 'You already have it.';
  for(const r of c.requires||[])if(!has(s,r))return 'Needs a '+byId.get(r).name+' first.';
  if(!mine&&slotUse(s,c.slot)>=SLOTS[c.slot].max)return 'No free '+SLOTS[c.slot].name.toLowerCase()+' slot. Have one removed first.';
  const cost=costOf(s,id,tier,opts);if(cost>(Number(s&&s.credits)||0))return 'You need '+cost+' credits.';
  return null;}
 // What it costs this player: the price, less what they paid for a lower grade of the same implant; nothing if it is their complimentary basic implant.
 function costOf(s,id,tier=1,opts={}){const c=byId.get(id);if(!c)return 0;if(opts.free&&freeOk(s,id,tier))return 0;const mine=tierOf(s,id);return Math.max(0,priceOf(id,tier)-(mine?priceOf(id,mine):0));}
 // The complimentary basic implant (PROPOSED: one per player, a basic-grade implant marked basic, offered once at the first assessment).
 const freeOk=(s,id,tier=1)=>{const c=byId.get(id);return !!(c&&c.basic&&tier===1&&flags(s).cyberFree!==true);};
 function install(s,id,tier=1,opts={}){const why=problem(s,id,tier,opts);if(why)return {ok:false,problem:why};
  const cost=costOf(s,id,tier,opts),free=!!(opts.free&&freeOk(s,id,tier)),list=installed(s).filter(x=>x.id!==id);list.push({id,tier});
  s.credits=(Number(s.credits)||0)-cost;if(free)setFlag(s,'cyberFree',true);setFlag(s,'cyber',write(list));return {ok:true,cost,free};}
 function removeProblem(s,id){if(!has(s,id))return 'You do not have that implant.';const dep=installed(s).find(x=>(byId.get(x.id).requires||[]).includes(id));if(dep)return 'Your '+byId.get(dep.id).name+' depends on it. Have that removed first.';
  if(REMOVAL_FEE>(Number(s&&s.credits)||0))return 'Removal costs '+REMOVAL_FEE+' credits.';return null;}
 // Removal: a clinic fee, no refund (PROPOSED).
 function remove(s,id){const why=removeProblem(s,id);if(why)return {ok:false,problem:why};s.credits-=REMOVAL_FEE;setFlag(s,'cyber',write(installed(s).filter(x=>x.id!==id)));return {ok:true,cost:REMOVAL_FEE};}
 // The sum the implants add to one of the game's modifiers (before the game's own cap).
 function modifier(s,stat){let sum=0;for(const x of installed(s)){const c=byId.get(x.id),e=TIERS[x.tier].effect;if(c.stats[stat])sum+=c.stats[stat]*e;if(c.limits[stat])sum+=c.limits[stat];}return Math.round(sum*1000)/1000;}
 const STATS=[...new Set(CATALOG.flatMap(c=>[...Object.keys(c.stats),...Object.keys(c.limits)]))];
 const list=()=>CATALOG.map(c=>({...c,stats:{...c.stats},limits:{...c.limits},requires:[...(c.requires||[])]}));
 /* The compatibility assessment as text (what Halcyon-12's terminal shows). Every player is compatible with every introductory implant: PROPOSED. */
 function report(s){return CATALOG.map(c=>({id:c.id,name:c.name,slot:SLOTS[c.slot].name,kind:KINDS[c.kind],price:c.price,fitted:c.fitted,does:c.does,detail:c.detail,limit:c.limit,have:tierOf(s,c.id),problem:problem(s,c.id,1),free:freeOk(s,c.id,1)}));}
 const api={SLOTS,TIERS,KINDS,REMOVAL_FEE,CATALOG:list(),STATS,list,get:id=>list().find(c=>c.id===id)||null,read,write,installed,has,tierOf,assessed,assess,priceOf,costOf,freeOk,problem,install,removeProblem,remove,modifier,report,slotUse};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.VoidCybernetics=api;
})(typeof globalThis!=='undefined'?globalThis:this);
