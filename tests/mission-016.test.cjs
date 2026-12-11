/* Mission 016 "Echoes of the Nexus" (the owner's revised script, Dec 2026): PROPOSED and NOT in the game. These tests hold it out of the shipped missions,
   check the owner's wording word for word, and play it through as a pending tree (main-story.js pendingTrees, the way Dev Tools tests it).
   Also the cybernetic implant rules (cybernetics.js) and the sanctuary ceremony's layout (high-quay-districts.js). */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const R=p=>path.join(__dirname,'..',p);
const fresh=()=>{for(const k of Object.keys(require.cache))if(k.includes('void-runner'+path.sep))delete require.cache[k];};
function env(pending){fresh();
 const M=require(R('void-runner/mission-log.js')),B=require(R('void-runner/beginner.js')),C=require(R('void-runner/campaign.js')),U=require(R('void-runner/universe.js')),MC=require(R('void-runner/mission-content.js')),G=require(R('void-runner/mission-givers.js')),MS=require(R('void-runner/main-story.js')),DP=require(R('void-runner/district-people.js')),MM=require(R('void-runner/mission-mechanics.js'));
 B.register(M);
 const givers=G.roster({registry:JSON.parse(fs.readFileSync(R('tools/audio/npc-voice-registry.json'),'utf8')),people:DP.npcs(),story:require(R('void-runner/story-content.js')).characters,temple:require(R('void-runner/temple.js')).MODEL});
 const e={B,Missions:M,U,givers};MC.snapshot(e);
 const content=pending?{format:MC.FORMAT,version:MC.VERSION,trees:MC.treesContent(MS.pendingTrees(),{givers}).trees}:null;
 const applied=MC.apply(content,e);return {e,M,C,U,MC,G,MS,MM,content,applied};}
const ev=(x,s,e)=>x.MC.treeEvent(s,x.e,e,x.M,x.C);
const talk=(x,s,npc)=>ev(x,s,{type:'talk',npcs:[npc]});
const newChar=x=>{const s=x.C.startDistrictCampaign(x.C.fresh());s.story.flags.appearanceOffered=true;s.story.flags.podWakePending=false;return s;};
const ID='m016-echoes-of-the-nexus',PRE='m015-unaccounted-for',SYN='high-quay-receiver',LUMEN='lumen-4';
const E=require(R('void-runner/evidence.js')),CY=require(R('void-runner/cybernetics.js')),HQ=require(R('void-runner/high-quay-districts.js'));
const after=(s,id,objs)=>{s.universe.missions[id]={acquired:true,completed:true,objectives:Object.fromEntries(objs.map(o=>[o,true]))};return s;};
const after015=s=>after(after(s,'m014-two-deliveries',['nia','collect','loam','electronics']),PRE,['syn','customs','bram','ivo','return']);
const pendingStep=(x,s)=>{const r=s.universe.missions[ID],m=x.e.trees.flatMap(t=>t.missions).find(y=>y.id===ID);return r?(m.objectives.find(o=>r.objectives[o.id]!==true)||{}).id||'(done)':null;};

test('Mission 016 is held back: not in the shipped missions, the number ledger or the save manifest; nothing starts it or the missions after it',()=>{const x=env(false),s=after015(newChar(x));
 assert.ok(!x.e.trees.flatMap(t=>t.missions).some(m=>m.id===ID),'not in the game');assert.ok(!x.MS.trees().flatMap(t=>t.missions).some(m=>m.id===ID));
 assert.equal(x.MS.NUMBERS[16],undefined);assert.ok(!JSON.stringify(JSON.parse(fs.readFileSync(R('void-runner/save-manifest.json'),'utf8'))).includes(ID));
 talk(x,s,LUMEN);ev(x,s,{type:'place',places:['low-quay']});assert.equal(s.universe.missions[ID],undefined,'Lumen-4 starts nothing in the shipped game');
 assert.deepEqual(x.MS.PENDING_MISSIONS.map(m=>m.number),[16,17,18,19,20,21,22,23,24,25],'Missions 016 to 025 are pending in code, in order');assert.ok(!JSON.stringify(x.MS.trees()).includes('m017'),'Mission 017 is not in the shipped missions');});

test('Mission 016: the owner\'s wording, people, reward and evidence, and the lore limits',()=>{const x=env(true);assert.deepEqual(x.applied.refused,[]);
 const m=x.e.trees.find(t=>t.id==='faith-and-profit').missions[1];
 assert.equal(m.id,ID);assert.equal(m.number,16);assert.equal(m.title,'Echoes of the Nexus');assert.equal(m.giver,LUMEN);assert.equal(m.rewards,500);assert.deepEqual(x.MS.PENDING_MISSIONS[0].start,{how:'person'},'given in person by Lumen-4');
 assert.equal(m.offer.length,7);assert.ok(m.offer.every(l=>l.who===LUMEN));
 assert.deepEqual(m.objectives.map(o=>[o.id,o.kind,o.npc||'',(o.say||[]).length]),[['ceremony','observe',LUMEN,0],['sela','talk','sela-ioannou',4],['marek','talk','marek-osei',5],['ines','talk','ines-calder',4],['halcyon','talk','halcyon-12',5],['return','talk',SYN,6]]);
 const said=[...m.offer,...m.objectives.flatMap(o=>o.say||[])].map(l=>l.text);assert.equal(said.length,31);
 for(const l of ['When the Natural Order destroyed the network, they did not kill our God. They destroyed our ability to hear.','It went quiet in the middle of a sentence. I remember waiting for the rest of it.','Faith is important to people here. So is running water. Someone has to keep both going.','Some people believe we will restore the connection one day. Others believe we should never risk building another Nexus. I just want to hear it again.','A resonance core gives the implant something to answer to. Call that medicine or call it prayer. Without the stock I can offer neither.','If you are interested, I can assess your compatibility with some of our more practical enhancements. There is no obligation to have anything installed.','A Communion freighter, the Lattice Wren, was due six days ago with replacement stock. She never called the Skyport.','Here are your 500 credits. Thank you for taking the time to understand what these supplies mean to our people.'])assert.ok(said.includes(l),l);
 assert.deepEqual(m.evidence.map(e=>[e.id,e.title,e.category]),[['clinic-waitlist','Clinic waiting list — eleven patients','document']]);
 // lore limits: nobody is named as responsible, The Function is not mentioned, and nothing I added states a date or a count of dead for the EMP
 const mine=JSON.stringify([m.description,m.evidence,m.objectives.map(o=>o.label)]);for(const w of ['The Function','EMP','casualt','divine','God'])assert.ok(!mine.includes(w),'the added text does not mention '+w);
 assert.ok(!JSON.stringify(m).includes('The Function'));assert.deepEqual(m.unlocks||[],[],'it unlocks nothing: no Nexus landing, no Mission 017');
 assert.deepEqual(x.MC.check(x.content,{givers:new Map(x.e.givers.map(g=>[g.id,g])),places:x.G.placeIds()}).errors,[]);});

test('Mission 016 played through as a pending tree: after 015 only, ceremony, four interviews, the waiting list, reloads, 500 credits once, implants never needed',()=>{const x=env(true);let s=after(newChar(x),'m014-two-deliveries',['nia','collect','loam','electronics']);
 talk(x,s,LUMEN);assert.equal(s.universe.missions[ID],undefined,'not before Mission 015 is done');
 s=after015(s);const c0=s.credits;
 let r=talk(x,s,LUMEN);assert.equal(r.lines.length,7,'Lumen-4 gives the briefing');assert.ok(s.universe.missions[ID].acquired);assert.equal(pendingStep(x,s),'ceremony');
 // interviews do nothing before the sitting has been watched (steps go in order); Syn-7's freight desk stays free throughout
 talk(x,s,'sela-ioannou');assert.equal(pendingStep(x,s),'ceremony');assert.ok(!x.MC.treeWants(s,x.e,[SYN]),'Syn-7 is free for freight');
 const jobs=require(R('void-runner/quay-freight-jobs.js'));assert.ok(jobs.offers('high',0,SYN,s).length>0,'freight contracts stay available during Mission 016');
 const now=x.MC.mechanicsNow(s,x.e).find(y=>y.mission===ID);assert.equal(now.kind,'observe');assert.equal(now.o.npc,LUMEN);assert.equal(x.MM.hold(now.o),25);assert.equal(x.MM.near(now.o),14);assert.equal(x.MM.close(now.o),0,'no "too close": the player may sit among them');
 ev(x,s,{type:'observe',step:ID+'/sela'});assert.equal(pendingStep(x,s),'ceremony');ev(x,s,{type:'observe',step:now.key});assert.equal(pendingStep(x,s),'sela');
 s=x.C.restore(JSON.stringify(s));assert.equal(pendingStep(x,s),'sela','progress survives a reload');
 assert.equal(talk(x,s,'sela-ioannou').lines.length,4);assert.equal(talk(x,s,'marek-osei').lines.length,5);assert.equal(talk(x,s,'ines-calder').lines.length,4);assert.deepEqual(E.list(s),[]);
 r=talk(x,s,'halcyon-12');assert.equal(r.lines.length,5);assert.deepEqual(r.gained,['clinic-waitlist']);assert.ok(r.notes.some(n=>/CLINIC WAITING LIST — ELEVEN PATIENTS/.test(n)));assert.deepEqual(E.list(s),['clinic-waitlist']);
 s=x.C.restore(JSON.stringify(s));assert.equal(pendingStep(x,s),'return');assert.deepEqual(CY.installed(s),[],'no implant was fitted');assert.ok(!CY.assessed(s),'no assessment was taken');
 r=talk(x,s,SYN);assert.equal(r.lines.length,6);assert.ok(r.completed);assert.equal(r.reward,500);assert.equal(s.credits,c0+500);
 const paid=s.credits;talk(x,s,SYN);talk(x,s,LUMEN);s=x.C.restore(JSON.stringify(s));talk(x,s,SYN);talk(x,s,LUMEN);ev(x,s,{type:'place',places:['low-quay']});assert.equal(s.credits,paid,'the reward is never paid twice');
 assert.equal(Object.keys(s.universe.missions).filter(k=>/^m01[89]|^m02/.test(k)).length,0,'nothing later than Mission 017 starts');});

test('Mission 016 with implants: the same play-through pays the same and finishes the same',()=>{const x=env(true);let s=after015(newChar(x));s.credits=5000;talk(x,s,LUMEN);ev(x,s,{type:'observe',step:ID+'/ceremony'});
 for(const n of ['sela-ioannou','marek-osei','ines-calder','halcyon-12'])talk(x,s,n);
 CY.assess(s);assert.ok(CY.install(s,'vital-monitor',1,{free:true}).ok);assert.ok(CY.install(s,'metabolic-regulator').ok);const c=s.credits;assert.equal(c,5000-900);
 s=x.C.restore(JSON.stringify(s));assert.deepEqual(CY.installed(s).map(i=>i.id),['vital-monitor','metabolic-regulator'],'implants survive a reload');
 const r=talk(x,s,SYN);assert.ok(r.completed);assert.equal(s.credits,c+500);});

test('Cybernetics: the seven proposed implants, slots, prices, fitting, the complimentary implant, removal and what they add',()=>{
 assert.deepEqual(CY.CATALOG.map(c=>c.name),['Optical Processor','Neural Interface','Metabolic Regulator','Auditory Processor','Motor Controller','Vital Monitor','Resonance Interface']);
 assert.equal(new Set(CY.CATALOG.map(c=>c.code)).size,7);for(const c of CY.CATALOG){assert.ok(CY.SLOTS[c.slot],c.id);assert.ok(CY.KINDS[c.kind],c.id);assert.ok(c.price>=300&&c.price<=2500);assert.ok(c.does&&c.detail&&c.limit);}
 // every statistic an implant touches is one the game already has (consumable-spec.js), apart from hackSpeed, and stays far inside its cap
 const spec=require(R('void-runner/consumable-spec.js')),mods=(spec.modifiers?spec:spec.default||spec).modifiers;
 for(const k of CY.STATS){if(k==='hackSpeed')continue;assert.ok(mods[k]&&mods[k].supported,k+' is a supported game modifier');}
 for(const c of CY.CATALOG)for(const [k,v] of [...Object.entries(c.stats),...Object.entries(c.limits)])assert.ok(Math.abs(v)<=.15,c.id+' '+k+' is a small change');
 const s={credits:2000,story:{flags:{}}};
 assert.deepEqual(CY.installed(s),[]);assert.equal(CY.modifier(s,'staminaDrain'),0);
 assert.equal(CY.problem(s,'auditory-processor'),'The clinic cannot fit this one yet.');assert.equal(CY.problem(s,'resonance-interface'),'The clinic cannot fit this one yet.');
 assert.equal(CY.problem(s,'metabolic-regulator',2),'The clinic does not know that implant.','no Advanced grade exists to sell yet');
 assert.deepEqual(Object.values(CY.GRADES).map(g=>g.name),['Basic','Advanced','Military','Experimental']);for(const c of CY.CATALOG)assert.deepEqual(Object.keys(c.grades),['1'],c.id+' has only its approved Basic grade');
 // the owner's approved table (Dec 2026)
 assert.deepEqual(CY.CATALOG.map(c=>[c.name,c.price,c.fitted]),[['Optical Processor',1200,true],['Neural Interface',1800,true],['Metabolic Regulator',900,true],['Auditory Processor',1000,false],['Motor Controller',1500,true],['Vital Monitor',300,true],['Resonance Interface',2500,false]]);
 {const m={credits:5000,story:{flags:{}}};assert.ok(CY.install(m,'motor-controller').ok);assert.equal(CY.modifier(m,'jumpHeight'),0,'the Motor Controller no longer lowers jumps');assert.equal(CY.modifier(m,'recoilReduction'),.1);assert.equal(CY.modifier(m,'reloadSpeed'),.05);assert.equal(CY.slotUse(m,'motor'),1);assert.deepEqual(CY.get('motor-controller').limits,{});}
 for(const c of CY.CATALOG.filter(c=>c.fitted&&!c.basic))assert.ok(Object.keys(c.stats).length>0,c.id+' is sold, so it does something');for(const c of CY.CATALOG.filter(c=>!c.fitted))assert.equal(Object.keys(c.stats).length,0,c.id+' does nothing yet, so it is not sold');
 // the complimentary basic implant: once
 assert.ok(CY.freeOk(s,'vital-monitor'));assert.ok(!CY.freeOk(s,'optical-processor'));let r=CY.install(s,'vital-monitor',1,{free:true});assert.deepEqual(r,{ok:true,cost:0,free:true});assert.equal(s.credits,2000);assert.equal(s.story.flags.cyberFree,true);
 r=CY.install(s,'metabolic-regulator');assert.deepEqual(r,{ok:true,cost:900,free:false});assert.equal(s.credits,1100);assert.equal(s.story.flags.cyber,'vm1,mr1');
 assert.equal(CY.modifier(s,'staminaDrain'),-.1);assert.equal(CY.modifier(s,'staminaRegen'),-.05);
 assert.equal(CY.install(s,'metabolic-regulator').problem,'You already have it.');assert.equal(CY.install(s,'neural-interface').problem,'You need 1800 credits.');assert.equal(s.credits,1100,'a refused fitting costs nothing');
 // the body slot holds two; a third needs one removed
 s.credits=5000;const full={credits:5000,story:{flags:{cyber:'vm1,mr1'}}};assert.equal(CY.slotUse(full,'torso'),2);
 assert.ok(CY.install(s,'neural-interface').ok);assert.equal(CY.modifier(s,'hackSpeed'),.15);assert.ok(CY.install(s,'optical-processor').ok);assert.equal(CY.modifier(s,'perception'),.1);
 // removal: a fee, no refund; and the flag is cleared when nothing is left
 const before=s.credits;r=CY.remove(s,'metabolic-regulator');assert.deepEqual(r,{ok:true,cost:100});assert.equal(s.credits,before-100);assert.equal(CY.modifier(s,'staminaDrain'),0);
 assert.equal(CY.remove(s,'metabolic-regulator').problem,'You do not have that implant.');
 // the complimentary implant is not handed out twice
 CY.remove(s,'vital-monitor');assert.ok(!CY.freeOk(s,'vital-monitor'));assert.equal(CY.costOf(s,'vital-monitor',1,{free:true}),300);
 // a saved string with rubbish in it is read safely
 assert.deepEqual(CY.read('op1,zz9,op2,,mr7,ni3'),[{id:'optical-processor',tier:1},{id:'neural-interface',tier:3}]);
 // the approved classes and how each faction regards them: information only. Nothing refuses a fitting, charges more or changes anything because of it.
 assert.equal(CY.stance('natural-order','motor-controller'),'accepted');assert.equal(CY.stance('natural-order','neural-interface'),'objectionable');assert.equal(CY.stance('communion','neural-interface'),'accepted');assert.equal(CY.stance('communion','metabolic-regulator'),'accepted');assert.equal(CY.stance('nobody','neural-interface'),null);
 const src=fs.readFileSync(R('void-runner/cybernetics.js'),'utf8').replace(/\/\*[\s\S]*?\*\//g,'').replace(/\/\/.*$/gm,'');assert.equal((src.match(/STANCE/g)||[]).length,3,'STANCE is declared, read by stance() and exported: nothing else uses it');assert.ok(!/reputation/i.test(src),'no reputation rule in the implant code');
 // the complimentary Vital Monitor waits for the player: declining it, buying other implants and finishing the mission do not use it up
 {const d={credits:9000,story:{flags:{cyberAssessed:true}}};CY.install(d,'optical-processor');CY.install(d,'metabolic-regulator');CY.remove(d,'metabolic-regulator');assert.ok(CY.freeOk(d,'vital-monitor'),'still on offer');assert.deepEqual(CY.install(d,'vital-monitor',1,{free:true}),{ok:true,cost:0,free:true});assert.ok(!CY.freeOk(d,'vital-monitor'),'claimed once');}
 // what is kept fits the save server's flag limits (a string of 200 characters at most)
 assert.ok(CY.write(CY.CATALOG.map(c=>({id:c.id,tier:3}))).length<=200);});

test('The sanctuary is always in use: three to eight worshippers all day on one shared clock, some with implants and some without, existing models and clips',()=>{
 const place=HQ.places.find(p=>p.id==='hq-sanctuary'),t0=Date.UTC(2026,11,11),crowd=fs.readFileSync(R('void-runner/crowd.js'),'utf8'),cast=HQ.sanctuary.cast();
 assert.equal(cast.length,8);assert.ok(cast.some(p=>p.implants)&&cast.some(p=>!p.implants),'with and without implants');
 for(const p of cast){const m=new RegExp("'"+p.model+"':\\[([^\\]]*)\\]").exec(crowd);assert.ok(m,p.model+' is an existing model');for(const c of [p.clip,'walk'])assert.ok(m[1].includes("'"+c+"'"),p.model+' has the clip '+c);
  assert.ok(Math.abs(p.dx)<=place.width/2&&p.dz>=0&&p.dz<=HQ.DEPTH,p.id+' has a place under the canopy');}
 // a whole day, every five seconds: never fewer than three or more than eight at their places; people do arrive and leave; sittings happen, but not always
 const counts=new Set();let walkers=0,sittings=0,turns=new Set(),leaving=0,arriving=0;
 for(let t=0;t<86400;t+=5){const s=HQ.sanctuary(t0+t*1000);assert.ok(s.present>=3&&s.present<=8,'present '+s.present+' at '+t);counts.add(s.present);turns.add(s.turn);if(s.sitting){sittings++;assert.ok(s.present>=6,'a sitting gathers at least six');assert.ok(s.tone.gain>HQ.sanctuary(0).tone.gain||HQ.sanctuary(0).sitting);}
  for(const p of s.people){assert.ok(Number.isFinite(p.x+p.z+p.yaw));if(!p.at){walkers++;assert.equal(p.clip,'walk');p.leaving?leaving++:arriving++;}}
  assert.ok(s.tone.gain<=.06,'the carrier tone is quiet');assert.ok(s.pulse.seconds>=6,'the light changes slowly');}
 assert.ok(counts.size>=4,'the number changes through the day');assert.ok(arriving>50&&leaving>50,'people walk in and out');assert.ok(sittings>0&&sittings<17280/2,'occasional sittings');assert.equal(turns.size,180);
 // one clock for everybody: the same moment gives the same scene, whoever asks and whatever their save says (no per-player group, nothing for a mission)
 assert.deepEqual(HQ.sanctuary(t0+123456),HQ.sanctuary(t0+123456));assert.deepEqual(HQ.sanctuary(t0).watch,[LUMEN]);
 const src=fs.readFileSync(R('void-runner/sanctuary-ceremony.js'),'utf8');assert.ok(!/const want=.*watched\(\)/.test(src),'the scene does not wait for a mission step');assert.ok(/Date\.now\(\)/.test(src));
 // nobody's place is inside a column or a bench; walkers keep to the street and the aisle in front of the benches, clear of Lumen-4, Teodor Hale and the mission's residents
 const solid=HQ.solids().filter(s=>/^hq-sanctuary-(column|bench)/.test(s.id));assert.equal(solid.filter(s=>/column/.test(s.id)).length,3);
 for(const p of cast.filter(p=>p.clip!=='sit'))for(const s of solid)assert.ok(Math.abs(place.x+p.dx-s.position[0])>s.size[0]/2||Math.abs(place.z-p.dz-s.position[2])>s.size[2]/2,p.id+' is clear of '+s.id);
 // the player's seats: on the west bench, which no worshipper is given
 const seats=HQ.sanctuary(t0).seats;assert.equal(seats.length,2);for(const s of seats){assert.ok(solid.some(b=>/bench/.test(b.id)&&Math.abs(s.x-b.position[0])<=b.size[0]/2+.01&&Math.abs(s.z-b.position[2])<=b.size[2]/2+.01),'a seat is on a bench');for(const p of cast)assert.ok(Math.hypot(place.x+p.dx-s.x,place.z-p.dz-s.z)>.8,'no worshipper shares '+s.id);}});

test('Mission 016\'s pieces are loaded by the game page, and a watched resident can be found where they stand',()=>{
 const html=fs.readFileSync(R('void-runner.html'),'utf8'),at=f=>html.indexOf('src="void-runner/'+f+'"');
 for(const f of ['cybernetics.js','cybernetics-game.js','sanctuary-ceremony.js'])assert.ok(at(f)>0,f);
 assert.ok(at('cybernetics.js')<at('cybernetics-game.js'));assert.ok(at('consumable-gameplay.js')<at('cybernetics-game.js'));assert.ok(at('talk-choice.js')<at('cybernetics-game.js'));assert.ok(at('high-quay-districts.js')<at('sanctuary-ceremony.js'));
 const g=fs.readFileSync(R('void-runner/mission-mechanics-game.js'),'utf8');assert.ok(/i\.character===id/.test(g),'posOf falls back to the scene\'s own people');});

test('Older saves: a save from before this chapter loads, keeps its evidence, starts Mission 015 on the next visit, and has no implants',()=>{const x=env(false);let s=after(newChar(x),'m014-two-deliveries',['nia','collect','loam','electronics']);
 s.story.flags.evidence='tea-talk,reyes-message';const text=JSON.stringify(s);assert.ok(!/cyber|m015/.test(text),'the old save knows nothing of this chapter');
 s=x.C.restore(text);assert.deepEqual(E.list(s),['tea-talk','reyes-message']);assert.deepEqual(CY.installed(s),[]);assert.equal(CY.modifier(s,'staminaDrain'),0);
 const r=ev(x,s,{type:'place',places:['low-quay']});assert.ok(s.universe.missions[PRE].acquired,'Mission 015 starts');assert.ok((r.messages||[]).length>=1);
 talk(x,s,SYN);ev(x,s,{type:'collect',step:PRE+'/customs'});assert.deepEqual(E.list(s),['tea-talk','reyes-message','hq2291-customs'],'new evidence is added to what the save already held');
 s=x.C.restore(JSON.stringify(s));assert.deepEqual(E.list(s),['tea-talk','reyes-message','hq2291-customs']);});

test('Two players: implants, evidence and Mission 016 progress live in each player\'s own save and never in shared state',()=>{const x=env(true);
 const a=after015(newChar(x)),b=after015(newChar(x));a.credits=b.credits=3000;
 talk(x,a,LUMEN);ev(x,a,{type:'observe',step:ID+'/ceremony'});for(const n of ['sela-ioannou','marek-osei','ines-calder','halcyon-12'])talk(x,a,n);CY.install(a,'metabolic-regulator');
 assert.equal(b.universe.missions[ID],undefined,'the second player has not started');assert.deepEqual(E.list(b),[]);assert.deepEqual(CY.installed(b),[]);assert.equal(b.credits,3000);
 const r=talk(x,b,LUMEN);assert.equal(r.lines.length,7,'the second player gets the briefing after the first has passed it');
 talk(x,a,SYN);assert.ok(a.universe.missions[ID].completed);assert.ok(!b.universe.missions[ID].completed);assert.equal(b.credits,3000,'one player\'s reward is not paid to the other');});
