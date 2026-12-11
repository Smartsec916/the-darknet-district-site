/* Faith and Profit, Missions 017 to 025 (PROPOSED, pending the owner's review; faith-missions.js). They are NOT in the game: these tests hold them out of
   the shipped missions and play the whole chapter through as pending content (the way Dev Tools tests it), with every decision tried.
   Also: the trade and salvage rules (trade-goods.js) and the new people and places (faith-places.js). */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const R=p=>path.join(__dirname,'..',p);
const fresh=()=>{for(const k of Object.keys(require.cache))if(k.includes('void-runner'+path.sep))delete require.cache[k];};
function env(pending){fresh();
 const M=require(R('void-runner/mission-log.js')),B=require(R('void-runner/beginner.js')),C=require(R('void-runner/campaign.js')),U=require(R('void-runner/universe.js')),MC=require(R('void-runner/mission-content.js')),G=require(R('void-runner/mission-givers.js')),MS=require(R('void-runner/main-story.js')),DP=require(R('void-runner/district-people.js')),MM=require(R('void-runner/mission-mechanics.js')),FM=require(R('void-runner/faith-missions.js'));
 B.register(M);
 const givers=G.roster({registry:JSON.parse(fs.readFileSync(R('tools/audio/npc-voice-registry.json'),'utf8')),people:DP.npcs(),story:require(R('void-runner/story-content.js')).characters,temple:require(R('void-runner/temple.js')).MODEL});
 const e={B,Missions:M,U,givers};MC.snapshot(e);
 const content=pending?{format:MC.FORMAT,version:MC.VERSION,trees:MC.treesContent(MS.pendingTrees(),{givers}).trees}:null;
 MC.apply(content,e);return {e,M,C,U,MC,G,MS,MM,FM,content};}
const ev=(x,s,e)=>x.MC.treeEvent(s,x.e,e,x.M,x.C);
const newChar=x=>{const s=x.C.startDistrictCampaign(x.C.fresh());s.story.flags.appearanceOffered=true;s.story.flags.podWakePending=false;return s;};
const done=(s,id,objs)=>{s.universe.missions[id]={acquired:true,completed:true,objectives:Object.fromEntries(objs.map(o=>[o,true]))};return s;};
const after016=s=>done(done(done(s,'m014-two-deliveries',['nia','collect','loam','electronics']),'m015-unaccounted-for',['syn','customs','bram','ivo','return']),'m016-echoes-of-the-nexus',['ceremony','sela','marek','ines','halcyon','return']);
const T=require(R('void-runner/trade-goods.js')),FP=require(R('void-runner/faith-places.js')),E=require(R('void-runner/evidence.js'));
const mission=(x,id)=>x.e.trees.flatMap(t=>t.missions).find(m=>m.id===id);
const stepNow=(x,s,id)=>{const r=s.universe.missions[id],m=mission(x,id);return r&&!r.completed?m.objectives.find(o=>r.objectives[o.id]!==true):null;};
/* Play one mission to its end the way the game would report each thing: talk, flight stage, "copy to V1" (the scanner, the desks, the terminals and
   the decisions all arrive as these), report, and calls once their delay has passed. `choose` answers the decisions. */
function play(x,s,m,choose={}){const said=[];let at=Date.now(),guard=0;
 const src=x.FM.MISSIONS.find(y=>y.id===m.id);
 if(!s.universe.missions[m.id]){if(src.start.how==='person')said.push(...(ev(x,s,{type:'talk',npcs:[m.giver]}).lines||[]));else ev(x,s,{type:'place',places:['high-quay'],at});}
 assert.ok(s.universe.missions[m.id]&&s.universe.missions[m.id].acquired,m.id+' starts');
 for(;;){const o=stepNow(x,s,m.id);if(!o)break;assert.ok(++guard<60,m.id+' stuck at '+o.id);const key=m.id+'/'+o.id;at+=120000;let r;
  if(o.kind==='talk')r=ev(x,s,{type:'talk',npcs:[o.npc],at});
  else if(o.kind==='flight')r=ev(x,s,{type:'flight',stage:o.stage,place:o.place,at});
  else if(o.kind==='collect'){if(x.FM.DECISIONS[o.evidence]){const d=x.FM.decide(s,o.evidence,choose[o.evidence]);assert.ok(d.ok,'decision '+o.evidence);}r=ev(x,s,{type:'collect',step:key,at});}
  else if(o.kind==='report')r=ev(x,s,{type:'report',step:key,at});
  else if(o.kind==='call'){s.story.flags['td_'+m.id.slice(0,40)+'_'+o.id.slice(0,18)]=0;   // the game counts a call's delay down; here it has passed
   r=ev(x,s,{type:'place',places:['high-quay'],at});if(stepNow(x,s,m.id)===o)r=ev(x,s,{type:'heard',mission:m.id,at});}
  else assert.fail('unplanned step kind '+o.kind);
  if(r&&r.lines)said.push(...r.lines);}
 return said;}

test('Missions 017 to 025 are held back: not in the shipped missions or the save manifest, and a save after Mission 016 starts none of them in the live game',()=>{const x=env(false),s=after016(newChar(x));
 const shipped=JSON.stringify(x.MS.trees());for(const m of x.FM.MISSIONS)assert.ok(!shipped.includes(m.id),m.id+' is not shipped');
 const manifest=fs.readFileSync(R('void-runner/save-manifest.json'),'utf8');for(const m of x.FM.MISSIONS)assert.ok(!manifest.includes(m.id));
 for(const n of ['high-quay-receiver','greenhouse-receiver','oren-slate','admin'])ev(x,s,{type:'talk',npcs:[n]});ev(x,s,{type:'place',places:['high-quay']});
 assert.equal(Object.keys(s.universe.missions).filter(k=>/^m01[7-9]|^m02/.test(k)).length,0);});

test('The pending chapter passes the game\'s own checker, in order 016 to 025, with complete dialogue and no forbidden claims',()=>{const x=env(true);
 assert.deepEqual(x.MC.check(x.content,{givers:new Map(x.e.givers.map(g=>[g.id,g])),places:x.G.placeIds()}).errors,[]);
 assert.deepEqual(x.FM.MISSIONS.map(m=>[m.number,m.title]),[[17,'Silent Freight'],[18,'The Human Element'],[19,'Neutral Ground'],[20,'Manufactured Scarcity'],[21,'Unholy Profits'],[22,'Eyes in the Void'],[23,'No Innocent Cargo'],[24,'Divided Loyalties'],[25,'Beyond Neutrality']]);
 const who=new Set(x.e.givers.map(g=>g.id));
 for(const m of x.FM.MISSIONS){assert.ok(m.rewards>0);for(const o of m.objectives){assert.ok(o.label&&o.label.length>20,m.id+'/'+o.id+' tells the player what to do');if(['talk','call','report'].includes(o.kind))assert.ok(o.say.length>=2,m.id+'/'+o.id+' has dialogue');for(const l of o.say||[])assert.ok(l.who==='You'||who.has(l.who),'speaker '+l.who);}
  for(const e of m.evidence)assert.ok(e.id.length<=16&&(e.text||e.record),e.id);}
 const all=JSON.stringify([x.FM.MISSIONS,x.FM.DECISIONS,x.FM.BEATS]);
 // the owner's limits: The Function is spoken of only by Admin and Syn-7 and is never given a person, an office or a voice; nobody is named as the attacker;
 // the divine intelligence is not confirmed; the Nexus is not opened
 assert.ok(!/who:"the-function"/.test(all));for(const m of x.FM.MISSIONS)for(const u of m.unlocks)assert.ok(!(u.kind==='location'&&u.id==='nexus'),'no Nexus landing');
 for(const bad of [/the Order (did|attacked|destroyed) (it|her|them)/i,/the Communion (did|attacked) /i,/The Function (did this|is responsible|ordered)/i,/the divine intelligence (is real|exists|spoke)/i])assert.ok(!bad.test(all.replace(/Then The Function did not do this/,'')),String(bad));
 assert.match(all,/Then The Function did not do this\. Someone who works within it did/);});

test('The whole chapter plays through from Mission 017 to Mission 025, pays once, survives reloads, and every decision leads to the same ending',()=>{
 const totals=[];
 for(const [c23,c24] of [['returned','both'],['warned','order'],['reported','communion'],['delivered','fish'],['returned','admin']]){
  const x=env(true);let s=after016(newChar(x));s.credits=1000;const c0=s.credits,rep0={...(s.progression.reputation||{})};let lines=0;
  for(const m of x.FM.MISSIONS){const before=s.credits,said=play(x,s,mission(x,m.id),{'d23-choice':c23,'d24-choice':c24});lines+=said.length;assert.ok(s.universe.missions[m.id].completed,m.id+' completes');
   const extra=m.id===x.FM.ID.m23&&c23==='delivered'?700:m.id===x.FM.ID.m24&&c24==='fish'?600:0;assert.equal(s.credits-before,m.rewards+extra,m.id+' pays '+m.rewards);
   s=x.C.restore(JSON.stringify(s));assert.ok(s.universe.missions[m.id].completed,m.id+' survives a reload');
   const paid=s.credits;ev(x,s,{type:'talk',npcs:[m.giver]});ev(x,s,{type:'place',places:['high-quay']});
   const next=x.FM.MISSIONS[x.FM.MISSIONS.indexOf(m)+1];if(!next||next.start.how==='person')assert.equal(s.credits,paid,m.id+' is never paid twice');}
  assert.equal(s.story.flags.fp23,c23);assert.equal(s.story.flags.fp24,c24);assert.equal(s.story.flags.mf_scarcity,true);assert.equal(s.story.flags.mf_scarcityEased,true);
  // standing only ever rises (the owner: no automatic reputation penalties in this chapter)
  for(const f of ['communion','natural-order'])assert.ok((s.progression.reputation[f]|0)>=(rep0[f]|0),f+' standing did not fall');
  for(const id of ['stale-outer-lane','stale-graveyard','crosspoint','stale-relay-09','holdfast','vigil'])assert.ok(s.universe.discoveredLocations.includes(id),id+' is on the chart');
  assert.ok(!s.universe.discoveredLocations.some(id=>/nexus/i.test(id)),'the chapter never puts the Nexus on the chart');
  // desk, notice, decision and consequence steps are earned in the world: the engine must not hand them over as a page to copy
  for(const m of x.FM.MISSIONS)for(const o of m.objectives)if(o.kind==='collect'&&!o.terminal)assert.ok(FP.isEvidence(o.evidence)||require(R('void-runner/ship-scan.js')).isEvidence(o.evidence),m.id+'/'+o.id+' is earned in the world');
  for(const id of ['wren-recorder','harvest-papers','gw-harvest','gw-wren','bay14','fish-trace','tap-memory','hq2307','seen-case'])assert.ok(E.has(s,id),'evidence kept: '+id);
  assert.ok(Object.keys(s.story.flags).length<=256,'flags within the save limit');for(const [k,v] of Object.entries(s.story.flags))assert.ok(typeof v==='boolean'||(typeof v==='string'&&v.length<=200)||Number.isSafeInteger(v),'flag '+k);
  totals.push(s.credits-c0);assert.ok(lines>100,'the chapter is fully written ('+lines+' lines heard)');}
 assert.deepEqual(totals,[9300,9300,9300,10600,9300]);});   // the chapter pays 9,300 credits in all; the two paid options add their own fee

test('Decisions: made once, gains only, and the chapter\'s end reads differently for each',()=>{const FM=require(R('void-runner/faith-missions.js'));
 for(const [id,D] of Object.entries(FM.DECISIONS)){assert.ok(D.options.length>=4);for(const o of D.options){const s={credits:0,story:{flags:{}},progression:{reputation:{}}};assert.deepEqual(FM.decide(s,id,o.id).ok,true);assert.equal(s.story.flags[D.flag],o.id);
   assert.ok(s.credits>=0);for(const v of Object.values(s.progression.reputation))assert.ok(v>0);for(const v of Object.values(s.story.relationships||{}))assert.ok(v>0);
   const c=s.credits;assert.equal(FM.decide(s,id,D.options[0].id).reason,'decided');assert.equal(s.credits,c,'a second choice changes nothing');assert.ok(o.say.length>=1);}}
 const words=FM.DECISIONS['d24-choice'].options.map(o=>FM.beat({story:{flags:{fp24:o.id}}},'b25-word')[0].text);assert.equal(new Set(words).size,5);
 assert.notEqual(FM.beat({story:{flags:{r09Seen:true}}},'b22-note')[0].text,FM.beat({story:{flags:{}}},'b22-note')[0].text);
 assert.ok(!FM.DECISIONS['d24-choice'].options.some(o=>/function/i.test(o.label)),'no contact inside The Function is offered: none is established');});

test('Trade and salvage: one small hold, a desk never buys above its own selling price, a daily limit, story shortages, declaring salvage',()=>{const now=Date.UTC(2026,11,14);
 const s={credits:1000,progression:{cargo:[]},story:{flags:{}}};
 // the existing hold and its limits
 assert.equal(T.add(s,'grain',9,3).added,3);assert.equal(T.add(s,'grain',1,3).ok,false);assert.equal(T.take(s,'grain',3),3);assert.deepEqual(s.progression.cargo,[]);
 assert.equal(T.add(s,'hull-scrap',2,3,2).added,1,'a contract\'s cargo takes hold space too');T.take(s,'hull-scrap',1);
 assert.equal(T.add(s,'resonance-core',1,3).ok,false,'resonance cores are not a trade good (no price is approved)');assert.ok(!Object.keys(T.GOODS).some(g=>/core/.test(g)));
 // a year of prices: no desk can be milked against itself; the best trip profit is small beside mission pay
 let best=0;for(let d=0;d<365;d++){const t=now+d*864e5;for(const g of Object.keys(T.GOODS))for(const a of Object.keys(T.MARKETS)){const bp=T.buyPrice(a,g,t,s),sp=T.sellPrice(a,g,t,s);if(bp!==null)assert.ok(sp<bp,a+' '+g);for(const b of Object.keys(T.MARKETS)){const sp2=T.sellPrice(b,g,t,s);if(bp&&sp2)best=Math.max(best,sp2-bp);}}}
 assert.ok(best>0&&best<=60,'best margin per unit '+best);assert.ok(best*T.DAILY_UNITS<900,'a whole day of trading earns less than one freight run');
 // the same day gives every player the same prices
 assert.deepEqual(T.board('crosspoint',now,{story:{flags:{}}}).rows,T.board('crosspoint',now+3600e3,{credits:5,story:{flags:{}}}).rows);
 // buy low at the settlement, sell at the Skyport, until the day's limit
 let sold=0;for(let i=0;i<8;i++){const b=T.buy(s,'havens-reach','grain',3,now,3);assert.ok(b.ok);const r=T.sell(s,'hq-skyport-cargo','grain',3,now);if(!r.ok){assert.equal(r.reason,'daily');break;}sold+=r.units;}
 assert.equal(sold,T.DAILY_UNITS);assert.equal(T.sell(s,'hq-skyport-cargo','grain',1,now+864e5).ok,true,'a new day, a new allowance');
 // the manufactured shortage of Mission 020, and its end in Mission 025
 const calm={story:{flags:{}}},short={story:{flags:{mf_scarcity:true}}},eased={story:{flags:{mf_scarcity:true,mf_scarcityEased:true}}};
 assert.ok(T.buyPrice('hq-skyport-cargo','grain',now,short)>T.buyPrice('hq-skyport-cargo','grain',now,calm)*1.5);assert.ok(T.buyPrice('havens-reach','medical-supplies',now,short)>T.buyPrice('havens-reach','medical-supplies',now,calm)*1.5);
 assert.equal(T.buyPrice('hq-skyport-cargo','grain',now,eased),T.buyPrice('hq-skyport-cargo','grain',now,calm));assert.ok(T.board('hq-skyport-cargo',now,short).rows.find(r=>r.id==='grain').short);
 // salvage: declared and sold at a cargo desk; an empty hold can still be declared; the settlement has no customs desk
 const p={credits:0,progression:{cargo:[]},story:{flags:{}}};assert.deepEqual(T.declare(p,'hq-skyport-cargo',now),{ok:true,lines:[],total:0,empty:true});
 T.add(p,'hull-scrap',1,3);T.add(p,'machine-parts',1,3);const d=T.declare(p,'hq-skyport-cargo',now);assert.equal(d.lines.length,2);assert.equal(p.credits,d.total);assert.ok(d.total>50&&d.total<200);assert.deepEqual(p.progression.cargo,[]);
 assert.equal(T.declare(p,'hq-skyport-cargo',now).total,0,'nothing is sold twice');assert.equal(T.declare(p,'havens-reach',now).ok,false);});

test('The new people and places: six people on models the game can load, Haven\'s Reach reached by a footpath, Crosspoint\'s desks, all loaded by the game page',()=>{
 const crowd=fs.readdirSync(R('void-runner/assets/models/crowd'));assert.equal(FP.PEOPLE.length,6);const prepared=require(R('void-runner/crowd.js')).prepared;for(const p of FP.PEOPLE){   /* a body is a public crowd file, or one of the owner's private prepared models with a public stand-in for builds without the private files */
  assert.ok(crowd.includes(p.model+'.glb')||(prepared.some(e=>e.asset===p.model&&e.clips.includes('idle'))&&crowd.includes(FP.STAND_IN[p.model]+'.glb')),p.model);assert.ok(p.line.length>20);}
 assert.deepEqual(FP.PEOPLE.filter(p=>p.scene==='havens-reach').map(p=>p.model).sort(),['npc-order-elder-f','npc-order-mid-m','npc-order-young-f'],"the owner's three Natural Order models stand at Haven's Reach");
 const hr=FP.havensReach();assert.equal(hr.location,'low-quay',"Haven's Reach is on the Quays' own world: no new save location");assert.ok(!require(R('void-runner/universe.js')).locations[hr.id],'its scene id is not a universe location');
 const door=hr.interactions.find(i=>i.id==='hr-road');assert.equal(door.action,'quay-freight-door');assert.equal(door.to,FP.ROAD);assert.equal(door.foot,true);
 for(const p of FP.PEOPLE.filter(p=>p.scene===FP.HR)){assert.ok(Math.abs(p.x)<hr.bounds[0]&&Math.abs(p.z)<hr.bounds[1]);for(const w of hr.solids.filter(w=>w.id!==p.id))assert.ok(Math.abs(p.x-w.position[0])>w.size[0]/2||Math.abs(p.z-w.position[2])>w.size[2]/2,p.id+' is clear of '+w.id);}
 assert.deepEqual(FP.crosspointInteractions().map(i=>i.action).slice(0,2),['trade-desk','manifest-terminal']);
 const CM=require(R('void-runner/cargo-manifests.js'));assert.ok(CM.TERMINALS['crosspoint-records']);assert.equal(CM.TERMINALS['crosspoint-records'].interaction,FP.CROSSPOINT.records.id);
 const html=fs.readFileSync(R('void-runner.html'),'utf8'),at=f=>html.indexOf('src="void-runner/'+f+'"');for(const f of ['trade-goods.js','faith-missions.js','faith-places.js'])assert.ok(at(f)>0,f);
 assert.ok(at('trade-goods.js')<at('faith-places.js'));assert.ok(at('faith-missions.js')<at('faith-places.js'));assert.ok(at('faith-places.js')<at('main-story.js'));assert.ok(at('faith-places.js')<at('mission-givers.js'));assert.ok(at('station-layouts.js')<at('faith-places.js'));assert.ok(at('quay-freight-road.js')<at('faith-places.js'));
 assert.equal(fs.readFileSync(R('static/void-runner.html'),'utf8'),html);});
