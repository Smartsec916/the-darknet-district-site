// Read-only audit. Prices are projections, never runtime overrides.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const C=require('../../void-runner/campaign'),M=require('../../void-runner/main-story');
const J=require('../../void-runner/quay-freight-jobs'),P=require('../../void-runner/progression');
const ships=require('../../void-runner/ships').ships, R=require('../../void-runner/rook-cargo-jobs');
const G=C.rookGen,registry=require('../../void-runner/rook-freight-registry.json');
const catalog=require('./catalog-snapshot.json'),model=require('./profiles.json');
const target=path.resolve(__dirname,'../../docs/development/ECONOMY_MATRIX.md');
function simulate(){
 const start=C.startDistrictCampaign(C.fresh()).credits;
 const prices=new Map();
 for(const [vendor,entries] of catalog.vendors)for(const [id,price,on] of entries){
  assert.ok(catalog.items.some(i=>i[0]===id));
  if(on)prices.set(vendor+'/'+id,price);
 }
 const missions=M.trees().flatMap(t=>t.missions).sort((a,b)=>a.number-b.number);
 const names=Object.keys(model.profiles),money=Object.fromEntries(names.map(n=>[n,start]));
 const rows=missions.map(m=>{
  const unlock=(m.unlocks||[]).filter(u=>u.kind==='credits').reduce((v,u)=>v+u.amount,0);
  const award=(m.rewards||0)+unlock;
  for(const [name,basket] of Object.entries(model.profiles)){
   money[name]+=award;
   for(const sku of basket[m.number]||[]){
    assert.ok(prices.has(sku),'Unlisted basket item '+sku);
    money[name]-=prices.get(sku);assert.ok(money[name]>=0,'Infeasible basket '+sku);
   }
  }
  return [m.number,m.title,award,award,...names.map(n=>money[n])];
 });
 // Use the real receipt logic, with a test rig. No account or persisted save.
 const scenario={credits:money.Completionist,story:{flags:{}},universe:{missions:{'m014-two-deliveries':{completed:true}}}};
 let site='high';
 for(const key of model.completionistRuns){
  const j=J.routes[key];assert.equal(j.from,site);
  const contact=Object.keys(J.contacts).find(id=>J.offers(site,0,id,scenario).includes(key));
  for(const action of ['accept','load','deliver'])assert.ok(J.change(scenario,action==='deliver'?j.to:site,action,key,{key:'test',park:'bay'},()=>true,contact));
  site=j.to;
 }
 return {start,names,rows,prices,money,after:scenario.credits};
}
function report(){
 const {start,names,rows,prices,money,after}=simulate();
 const parts=['# Economy and progression matrix · first pass',
 'Regenerate with `node tools/economy/report.cjs`. This is a scenario model, not measured time or a live save. No runtime pricing changes. Source files are main-story.js, campaign.js, progression.js, ships.js, quay-freight-jobs.js and Rook’s two separate job paths. Public items catalog v'+catalog.version+' and public balance were sampled on 14 December. The published live-content response v9 contained characters and interactions. Reconcile Mission Editor overrides, additional sinks and availability against account play before revising prices.',
 '## Mission cash flow',
 'Start with '+start+' CR in the District. Credit each shipped completion and credit unlock once. M011 pays during the meeting. Count neither reputation nor the ship grant as cash. Figures are conditional on finishing each mission. Profiles deduct the optional vendor baskets in tools/economy/profiles.json at each checkpoint. No assumed random earnings, mandatory fees, transfers or loot. Other income and costs remain unmeasured.'];
 function table(headers,rs){
  parts.push([headers,headers.map(()=> '---'),...rs].map(row=>'| '+row.join(' | ')+' |').join('\n'));
 }
 table(['Mission','Title','Current','Proposed',...names],rows);
 parts.push('Completionist then delivers '+model.completionistRuns.join(' → ')+' using three repeatable manifests and ends with '+after+' CR. This is one route sample. Other optional content is excluded pending its audit. The frequent spender revisits Patch after Leverage. The basket assumes vendor access and sufficient time for inventory use.',
 '## Regional checkpoints',
 'Balances below are pre-spend mission-only values at the indicated boundary. The Outskirts is a detour. The two factions do not have fixed arrival balances in this model. Do not add post-M014 earnings to first arrival.');
 const at=n=>rows.find(r=>r[0]===n)[4];
 table(['Region','Milestone','Arrival CR','Optional work or spend'],[
 ['Darknet District','Pod start',start,'Shop Here, kiosks and Admin'],
 ['NeoChinatown','After M001',at(1),'Food stands, Patch, optional investigations'],
 ['Outskirts','Detour','Depends on visit','Food stand, no separate guaranteed reward counted'],
 ['Meridian','Before M012 handoff',at(11),'Rook unlocks after delivery'],
 ['Low Quay','Before M013 handoff',at(12),'Warehouse and optional freight'],
 ['High Quay / Greenhouse','During M014',at(13),'After both drops receivers offer jobs'],
 ['Communion / Natural Order','Discovered and eligible','Variable','Check faction gates and supply collection'],
 ['Other stops','Discovery dependent','Variable','Separate legacy, repeat and account work']]);
 parts.push('## Repeatable road freight',
 'Gross CR/hour at assumed end-to-end times. Include pickup, parking and return travel when measuring these in game. Estimates exclude downtime and failures.');
 table(['Job','Current','Proposed',...model.minutesPerJob.map(m=>m+' min')],Object.entries(J.routes).map(([id,j])=>[id,j.pay,j.pay,...model.minutesPerJob.map(m=>Math.round(j.pay*60/m))]));
 parts.push('## Rook · deterministic comparison',
 'Sample 100 seeds per run with two hold slots and a hypothetical unlocked destination pool. These are local procedural offers. Account freight instead uses void_runner_freight.py with destination, surface, difficulty, quantity and a random component. Its default payment limits are '+registry.config.minReward+'–'+registry.config.maxReward+' CR. Story gates and editor settings can narrow the pool. The legacy restricted job is absent from the default District and server lists. An illicit profit comparison using that job would overstate actual access.');
 const samples=[];
 for(const number of [1,5,9])for(const kind of R.districtBoard){
  const pay=Array.from({length:100},(_,i)=>G.board({number,kinds:[kind],pool:registry.config.destinations,seed:'audit'+i,capacity:2})[0]?.payment);
  assert.ok(pay.every(Number.isFinite));
  samples.push([number,kind,G.basePay(number,kind),Math.min(...pay),Math.round(pay.reduce((a,b)=>a+b,0)/pay.length),Math.max(...pay)]);
 }
 table(['Run','Kind','Base','Min','Mean','Max'],samples);
 parts.push('## Affordability and access',
 'The first two missions leave '+at(2)+' CR before optional spending. Admin’s basic listing is '+catalog.balance.pistolPrice+' CR. Verify alternate acquisition and optional jobs before assuming a player can afford it. M011 raises the cash balance to '+at(11)+' CR. Review access gates separately from nominal affordability. Do not change the owner-set payout. Reserved and premium items are excluded.');
 const items=[...Object.entries(catalog.balance),...Object.entries(P.modules).filter(([,m])=>m.available!==false).map(([id,m])=>[id,m.price]),...Object.entries(ships).filter(([,s])=>!s.premium).map(([id,s])=>[id,s.price]),...Object.entries(C.upgrades).flatMap(([id,u])=>u.prices.map((p,i)=>[id+' '+(i+1),p]))];
 table(['Listing','Current','Proposed','First frugal cash threshold'],items.map(([id,p])=>[id,p,p,p<=start?'Start':rows.find(r=>r[4]>=p)?.[0]??'Extra work']));
 const basket=Object.values(C.upgrades).flatMap(u=>u.prices).reduce((a,b)=>a+b,0);
 parts.push('Stress case only. All legacy tier prices sum to '+basket+' CR. At the end of M014 the '+names.join(', ')+' baskets would need '+names.map(n=>Math.max(0,Math.ceil((basket-money[n])/J.routes.highLow.pay))).join(', ')+' additional 850 CR loads respectively to cover that sum. This is not a required purchase path.',
 '## Public Items & Vendors',
 'Reference price and actual available offers. A listing is not proof of reachable stock. All proposed prices retain the current vendor override. Check access, resale and discounts before allowing arbitrage.');
 table(['Item','Base','Proposed base','Available offers · current and proposed'],catalog.items.map(([id,p])=>[id,p,p,[...prices].filter(([sku])=>sku.endsWith('/'+id)).map(([sku,price])=>sku.split('/')[0]+' '+price).join(', ')||'No listing']));
 parts.push('## Decision and open measurements',
 'Keep current prices. Published overrides already vary within a district. The Outskirts food stand currently matches the four other NeoChinatown stands. The WarFlying app is free, its legacy 600 CR module is still sold, and Admin’s 900 CR Scrambler is a ship fitting. Do not count WarFlying points as credits. Audit the redundant listing before any refund or migration.',
 'Quay manifest rules previously accepted an empty truck identifier before loading. A direct rules call paid 850 CR. The normal UI checks the bay. Regress rejected IDs, failed-save rollback and duplicate receipts separately from server trust.',
 'Still missing measured end-to-end play times, stock, services, choice costs, repair, resale, travel, combat, encounter, side, faction and bounty receipts, losses, fines and eventual replacement costs. Compare lawful and illicit net per hour as 60 × (mean received − direct costs − expected losses) / mean cycle minutes only after measuring opportunities and failures. Keep unknowns out of the guaranteed column. No inventory, balance or save migration.');
 return parts.join('\n\n')+'\n';
}
if(require.main===module){
 const text=report();
 if(process.argv.includes('--check'))assert.equal(fs.readFileSync(target,'utf8').replace(/\r\n/g,'\n'),text);
 else fs.writeFileSync(target,text);
}
module.exports={simulate,report};
