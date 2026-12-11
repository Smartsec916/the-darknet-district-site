/* TRADE GOODS, SALVAGE AND THE SMALL MARKETS OF THE STALE SYSTEM (Faith and Profit, Missions 017 to 025; PROPOSED, for the owner's review:
   docs/development/TRADE_AND_SALVAGE.md). Pure rules: the browser and the tests read the same module.
   One hold, the one the game already has: state.progression.cargo = [{id,units}], at most 3 stacks of at most 3 units, and never more units than the
   ship's cargo capacity (2 or 3 today). Nothing here adds a second inventory. Evidence is never cargo: it lives on the V1 and cannot be sold or lost here.
   - SALVAGE (hull scrap, wiring looms, coolant cells, machine parts) is recovered in flight (ship-scan.js) and sold by declaring it at a cargo desk.
   - COMMODITIES are bought and sold at three desks. Each desk has things it makes (cheap there) and things it wants (dear there). Prices move a little
     each real day on one shared clock (the same for every player) and a story shortage can push one up while it lasts.
   Limits that stop easy money: a desk always buys for less than it sells; the hold is tiny; each pilot can sell at most DAILY_UNITS units a real day.
   Resonance cores are deliberately NOT a trade good: the owner has approved the idea but no price ("Do not assign arbitrary prices"). */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;root.VoidTradeGoods=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const STACKS=3,STACK_UNITS=3,DAILY_UNITS=12,SPREAD=.08,DAY=86400000;
 const GOODS={
  'hull-scrap':{name:'Hull scrap',base:30,salvage:true,about:'Cut plating and frames. Any yard will melt it down.'},
  'wiring-looms':{name:'Wiring looms',base:45,salvage:true,about:'Pulled harness and connectors. Worth more than it looks.'},
  'coolant-cells':{name:'Coolant cells',base:60,salvage:true,about:'Sealed cells from a dead drive loop.'},
  'machine-parts':{name:'Machine parts',base:80,salvage:true,trade:true,about:'Pumps, bearings and actuators. Every settlement is short of them.'},
  'grain':{name:'Grain',base:40,trade:true,essential:true,about:'Milled and bagged in Garro. Bread for both faiths.'},
  'produce':{name:'Fresh produce',base:55,trade:true,essential:true,about:'Crated greens and roots. It does not keep.'},
  'seed-stock':{name:'Seed stock',base:70,trade:true,about:'Open-pollinated seed, saved and labelled by hand.'},
  'water-filters':{name:'Water filters',base:65,trade:true,essential:true,about:'Cartridges for settlement and ship plants.'},
  'medical-supplies':{name:'Medical supplies',base:110,trade:true,essential:true,about:'Dressings, antibiotics and sterile kits.'}};
 /* makes: cheap here. wants: dear here. A desk trades only what it lists (salvage is bought at any desk with `salvage`). */
 const MARKETS={
  'hq-skyport-cargo':{name:'High Quay Skyport cargo desk',place:'high-quay',salvage:true,makes:['water-filters','medical-supplies'],wants:['grain','produce','machine-parts'],also:['seed-stock']},
  'havens-reach':{name:"Haven's Reach produce exchange",place:'havens-reach',salvage:false,makes:['grain','produce','seed-stock'],wants:['machine-parts','water-filters','medical-supplies'],also:[]},
  'crosspoint':{name:'Crosspoint Station exchange floor',place:'crosspoint',salvage:true,makes:['machine-parts'],wants:[],also:['grain','produce','seed-stock','water-filters','medical-supplies']}};
 /* A story shortage: while its flag is set (and its end flag is not), the good costs more at that desk. Set and cleared by missions (story.flags mf_*). */
 const SHORTAGES=[{flag:'mf_scarcity',until:'mf_scarcityEased',market:'hq-skyport-cargo',good:'grain',factor:1.6},{flag:'mf_scarcity',until:'mf_scarcityEased',market:'havens-reach',good:'medical-supplies',factor:1.6},
  {flag:'mf_scarcity',until:'mf_scarcityEased',market:'crosspoint',good:'grain',factor:1.35},{flag:'mf_scarcity',until:'mf_scarcityEased',market:'crosspoint',good:'medical-supplies',factor:1.35}];
 const hash=(a,b)=>{let h=2166136261;for(const ch of String(a)+'|'+String(b)){h^=ch.charCodeAt(0);h=Math.imul(h,16777619);}h^=h>>>13;h=Math.imul(h,0x5bd1e995);return (h^h>>>15)>>>0;};
 const dayOf=now=>Math.floor((Number(now)||0)/DAY);
 const flags=s=>(s&&s.story&&s.story.flags)||{};
 const cargo=s=>{if(!s.progression)s.progression={};if(!Array.isArray(s.progression.cargo))s.progression.cargo=[];return s.progression.cargo;};
 const used=s=>((s&&s.progression&&s.progression.cargo)||[]).reduce((n,c)=>n+(c.units|0),0);
 const count=(s,id)=>((s&&s.progression&&s.progression.cargo)||[]).filter(c=>c.id===id).reduce((n,c)=>n+(c.units|0),0);
 /* How many units of `id` still fit: the ship's capacity, less what is aboard (extra = a contract's cargo units), within the stack limits. */
 function room(s,id,capacity,extra){const list=(s&&s.progression&&s.progression.cargo)||[],free=Math.max(0,(capacity|0)-used(s)-(extra|0)),inStacks=list.filter(c=>c.id===id).reduce((n,c)=>n+(STACK_UNITS-c.units),0)+(STACKS-list.length)*STACK_UNITS;return Math.max(0,Math.min(free,inStacks));}
 function add(s,id,units,capacity,extra){if(!GOODS[id])return {ok:false,reason:'unknown',added:0};units=Math.max(0,units|0);const fit=Math.min(units,room(s,id,capacity,extra));if(fit<1)return {ok:false,reason:'full',added:0};
  const list=cargo(s);let left=fit;for(const c of list){if(c.id!==id||left<1)continue;const n=Math.min(left,STACK_UNITS-c.units);c.units+=n;left-=n;}
  while(left>0&&list.length<STACKS){const n=Math.min(left,STACK_UNITS);list.push({id,units:n});left-=n;}return {ok:true,added:fit,short:units-fit};}
 function take(s,id,units){const list=cargo(s);let left=Math.max(0,units|0),taken=0;for(let i=list.length-1;i>=0&&left>0;i--){const c=list[i];if(c.id!==id)continue;const n=Math.min(left,c.units);c.units-=n;left-=n;taken+=n;if(c.units<1)list.splice(i,1);}return taken;}
 function shortage(s,market,good){const f=flags(s);let k=1;for(const x of SHORTAGES)if(x.market===market&&x.good===good&&f[x.flag]&&!f[x.until])k=Math.max(k,x.factor);return k;}
 /* The day's middle price of a good at a desk; null when the desk does not deal in it. */
 function mid(market,good,now,s){const M=MARKETS[market],G=GOODS[good];if(!M||!G)return null;const lists=M.makes.includes(good)?.8:M.wants.includes(good)?1.25:M.also.includes(good)?1:(G.salvage&&M.salvage)?(G.trade?1:.9):null;if(lists===null)return null;
  const wobble=1+((hash(market+good,dayOf(now))%1601)-800)/10000;return G.base*lists*wobble*shortage(s,market,good);}
 const buyPrice=(market,good,now,s)=>{const G=GOODS[good],M=MARKETS[market];if(!G||!M||!G.trade||!(M.makes.includes(good)||M.wants.includes(good)||M.also.includes(good)))return null;const m=mid(market,good,now,s);return m===null?null:Math.ceil(m*(1+SPREAD));};
 const sellPrice=(market,good,now,s)=>{const m=mid(market,good,now,s);return m===null?null:Math.max(1,Math.floor(m*(1-SPREAD)));};
 function soldToday(s,now){const f=flags(s);return f.trDay===dayOf(now)?(f.trSold|0):0;}
 function noteSold(s,now,units){if(!s.story)s.story={};if(!s.story.flags)s.story.flags={};const f=s.story.flags,d=dayOf(now);if(f.trDay!==d){f.trDay=d;f.trSold=0;}f.trSold=(f.trSold|0)+units;}
 function board(market,now,s){const M=MARKETS[market];if(!M)return null;return {market,name:M.name,left:Math.max(0,DAILY_UNITS-soldToday(s,now)),rows:Object.keys(GOODS).map(id=>({id,name:GOODS[id].name,buy:buyPrice(market,id,now,s),sell:sellPrice(market,id,now,s),held:count(s,id),short:shortage(s,market,id)>1,tone:M.makes.includes(id)?'made here':M.wants.includes(id)?'wanted here':''})).filter(r=>r.buy!==null||r.sell!==null)};}
 function buy(s,market,good,units,now,capacity,extra){const p=buyPrice(market,good,now,s);units=Math.max(0,units|0);if(p===null)return {ok:false,reason:'not-sold-here'};if(units<1)return {ok:false,reason:'none'};
  const fit=Math.min(units,room(s,good,capacity,extra));if(fit<1)return {ok:false,reason:'full'};const afford=Math.min(fit,Math.floor((s.credits|0)/p));if(afford<1)return {ok:false,reason:'credits'};
  const r=add(s,good,afford,capacity,extra);if(!r.ok)return {ok:false,reason:r.reason};s.credits-=p*r.added;return {ok:true,units:r.added,each:p,cost:p*r.added};}
 function sell(s,market,good,units,now){const p=sellPrice(market,good,now,s);units=Math.max(0,units|0);if(p===null)return {ok:false,reason:'not-bought-here'};const have=count(s,good),left=DAILY_UNITS-soldToday(s,now),n=Math.min(units,have,left);
  if(have<1)return {ok:false,reason:'none'};if(left<1)return {ok:false,reason:'daily'};if(n<1)return {ok:false,reason:'none'};
  const taken=take(s,good,n);s.credits=Math.min(1e8,(s.credits|0)+p*taken);noteSold(s,now,taken);return {ok:true,units:taken,each:p,paid:p*taken};}
 /* Declaring salvage at a cargo desk: everything recovered is listed, and the desk buys it (within the day's limit). The declaration itself always
    succeeds, with or without salvage aboard: an empty hold is declared as empty. */
 function declare(s,market,now){const M=MARKETS[market];if(!M||!M.salvage)return {ok:false,reason:'no-desk'};const lines=[];let total=0;
  for(const id of Object.keys(GOODS)){if(!GOODS[id].salvage)continue;const have=count(s,id);if(have<1)continue;const r=sell(s,market,id,have,now);if(r.ok){lines.push({id,name:GOODS[id].name,units:r.units,each:r.each,paid:r.paid});total+=r.paid;}else lines.push({id,name:GOODS[id].name,units:0,held:have,reason:r.reason});}
  return {ok:true,lines,total,empty:!lines.length};}
 return {GOODS,MARKETS,SHORTAGES,STACKS,STACK_UNITS,DAILY_UNITS,SPREAD,dayOf,used,count,room,add,take,mid,buyPrice,sellPrice,board,buy,sell,declare,soldToday,shortage};
});
