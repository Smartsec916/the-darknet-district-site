const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const C=require('../void-runner/consumables.js'),E=require('../void-runner/consumable-renderer.js');
const market=require('../void-runner/market-dialogue.json');
test('all thirty market products have packaging and sounds, and premium stock stays with Patch',()=>{
 const c=C.seed(),products=c.items.filter(i=>i.manufacturer);
 assert.equal(products.length,30);assert.deepEqual(C.problems(c),[]);
 for(const item of products){
  assert.ok(fs.existsSync('void-runner/'+item.image));assert.ok(fs.existsSync('void-runner/'+item.useSound));
  const vendors=c.vendors.filter(v=>v.entries.some(e=>e.item===item.id));
  assert.equal(vendors.length,1);
  assert.equal(vendors[0].kind,['common','uncommon'].includes(item.rarity)?'vending':'npc');
 }
 const vending=c.vendors.find(v=>v.kind==='vending');vending.entries.push(C.newVendorEntry('oracle',600));
 assert.ok(C.problems(c).some(p=>p.includes('premium consumables')));
 const d=C.use(c,'endless-night'),active=[{startedAt:10,until:730,definition:d}];
 assert.ok(E.sample(active,60,{audio:0,visual:0}).modifiers.staminaRegen>0);
 assert.equal(E.sample(active,60,{audio:0,visual:0}).effects.size,0);
 assert.equal(E.sample(active,731).effects.size,0);
});

test('market stamina survives movement and beneficial doses never shorten a sprint',()=>{
 const explorer=require('../void-runner/exploration-controller.js');
 const world={bounds:[500,500],solids:[],interactions:[]},input={x:0,z:1,run:true};
 const player=()=>({x:0,y:1.68,z:0,yaw:0,stamina:.1}),oldGame=global.VoidConsumableGame,oldBalance=global.VoidBalance;
 function sprint(item,seconds){
  const p=player(),d=item?C.use(C.seed(),item):null;
  p.stamina+=d?.onUseStamina||0;
  global.VoidConsumableGame={modifier:k=>d?.modifiers.find(m=>m.stat===k)?.amount||0};
  for(let i=0;i<seconds*60;i++)explorer.step(p,input,1/60,world);
  return p;
 }
 try{
  for(const fatigue of [0,1]){
   global.VoidBalance={values:{footSprintFatigue:fatigue}};
   const before=sprint(null,1),restored=sprint('grid-fuel',1);
   assert.ok(Math.abs(restored.stamina-before.stamina-.20)<.00001);
   const normal=sprint(null,30).z,protectedSprint=sprint('redline',30).z;
   if(fatigue)assert.ok(protectedSprint>normal);else assert.equal(protectedSprint,normal);
  }
 }finally{global.VoidConsumableGame=oldGame;global.VoidBalance=oldBalance;}
});

test('Patch walks along the real Old Town route, pitches once and walks back after a decline',()=>{
 const escort=require('../void-runner/npc-escort.js'),post={x:49.8,z:-79.9,yaw:1.57,phase:'sell'},w={x:52.4,z:-79.2};
 let menu,spoken;
 const ctx={document:{querySelector:()=>null},setInterval(){},state:{story:{flags:{}}},mode:'walking',speech:null,
  VoidNPCEscort:escort,VoidEncounterGame:{active:true},VoidNPCServices:{stocked:()=>true},
  save(){},resumeWalking(){ctx.speech=null;},talkChoice(lines,choices){menu=choices;ctx.speech={};},
  talk(_,lines,close){spoken=lines[0].text;close();}};
 vm.runInNewContext(fs.readFileSync('void-runner/market-social.js','utf8'),ctx);
 const m=ctx.VoidMarketSocial;m.install(market);assert.equal(m.step(post,w,.1),post);
 ctx.VoidEncounterGame.active=false;let last=post;
 assert.equal(m.step(post,{x:61,z:-79},.1),post,'opposite sidewalk');
 for(let i=0;i<150&&!menu;i++){const p=m.step(post,w,.1);assert.ok(Math.hypot(last.x-p.x,last.z-p.z)<=.136);last=p;}
 assert.ok(menu);assert.ok(Math.hypot(last.x-w.x,last.z-w.z)<2);
 menu.find(c=>c.leave).run();assert.ok(market.find(b=>b.stage==='decline').lines.some(l=>l.text===spoken));
 for(let i=0;i<150&&m.position;i++){const p=m.step(post,w,.1);assert.ok(Math.hypot(last.x-p.x,last.z-p.z)<=.136);last=p;}
 assert.equal(m.position,null);assert.equal(m.step(post,w,.1),post);
});
