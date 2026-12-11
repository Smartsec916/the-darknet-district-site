/* Mission 015 "Unaccounted For" (the owner's approved wording, 12 Dec 2026) and the reusable investigation mechanics it introduced:
   the evidence store (evidence.js), cargo manifest terminals (cargo-manifests.js), interviews that hand over evidence (gives), steps that need
   evidence first (holds), a copy step done at a terminal (terminal), and the Evidence app's place on the device. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const R=p=>path.join(__dirname,'..',p);
const fresh=()=>{for(const k of Object.keys(require.cache))if(k.includes('void-runner'+path.sep))delete require.cache[k];};
function env(){fresh();
 const M=require(R('void-runner/mission-log.js')),B=require(R('void-runner/beginner.js')),C=require(R('void-runner/campaign.js')),U=require(R('void-runner/universe.js')),MC=require(R('void-runner/mission-content.js')),G=require(R('void-runner/mission-givers.js')),MS=require(R('void-runner/main-story.js')),DP=require(R('void-runner/district-people.js')),MM=require(R('void-runner/mission-mechanics.js'));
 B.register(M);
 const givers=G.roster({registry:JSON.parse(fs.readFileSync(R('tools/audio/npc-voice-registry.json'),'utf8')),people:DP.npcs(),story:require(R('void-runner/story-content.js')).characters,temple:require(R('void-runner/temple.js')).MODEL});
 const e={B,Missions:M,U,givers};MC.snapshot(e);MC.apply(null,e);return {e,M,C,U,MC,G,MS,MM};}
const ev=(x,s,e)=>x.MC.treeEvent(s,x.e,e,x.M,x.C);
const talk=(x,s,npc)=>ev(x,s,{type:'talk',npcs:[npc]});
const newChar=x=>{const s=x.C.startDistrictCampaign(x.C.fresh());s.story.flags.appearanceOffered=true;s.story.flags.podWakePending=false;return s;};
const ID='m015-unaccounted-for',PRE='m014-two-deliveries',SYN='high-quay-receiver',IVO='warehouse-receiver',BRAM='bram-okoro';
const E=require(R('void-runner/evidence.js')),CM=require(R('void-runner/cargo-manifests.js'));
const after014=(x,s)=>{s.universe.missions[PRE]={acquired:true,completed:true,objectives:{nia:true,collect:true,loam:true,electronics:true}};return s;};
const pending=(x,s)=>{const r=s.universe.missions[ID],m=x.e.trees.flatMap(t=>t.missions).find(y=>y.id===ID);return r?(m.objectives.find(o=>r.objectives[o.id]!==true)||{}).id||'(done)':null;};

test('Mission 015: the owner\'s wording, giver, reward and evidence; nothing of Missions 016 to 025 is in the game',()=>{const x=env(),t=x.e.trees.find(t=>t.id==='faith-and-profit'),m=t.missions[0];
 assert.deepEqual(t.missions.map(y=>y.id),[ID],'only Mission 015');assert.equal(Math.max(...Object.keys(x.MS.NUMBERS).map(Number)),15);
 assert.equal(m.number,15);assert.equal(m.title,'Unaccounted For');assert.equal(m.giver,SYN);assert.equal(m.rewards,600);
 assert.deepEqual(m.start,{how:'notification',channel:'messages',from:SYN,header:'SYN-7 // HIGH QUAY RECEIVING',text:"A consignment bearing my authorization never reached my receiving floor. Someone appears to have signed on my behalf. Come see me when you're in High Quay. I have some paid investigative work for you.",when:{kind:'after-mission',mission:PRE}});
 assert.deepEqual(m.objectives.map(o=>[o.id,o.kind,o.npc||'',(o.say||[]).length]),[['syn','talk',SYN,3],['customs','collect','',0],['bram','talk',BRAM,3],['ivo','talk',IVO,3],['return','talk',SYN,5]]);
 const said=m.objectives.flatMap(o=>o.say||[]).map(l=>l.text);
 for(const l of ['Twelve cases of interface-grade stock left Low Quay nine days ago. According to my ledger, I received them. According to my shelves, I did not. Someone has been rather generous with my authorization.','I told the shift lead. He told me the sheet was right and my eyes were tired.',"What's strange is that the broker already had the cargo clearance before the truck arrived. Usually, that's something we process here.",'Speaking of credits, here are your 600. Your assistance is appreciated.'])assert.ok(said.includes(l),l);
 assert.deepEqual(m.evidence.map(e=>[e.id,e.title,e.category]),[['hq2291-customs','Customs record — HQ-2291','manifest'],['bram-statement','Witness statement — Bram Okoro','statement'],['w01-dispatch','Warehouse 01 dispatch sheet','document']]);
 // the lore limits (the owner, 12 Dec 2026): the mission names nobody as responsible
 const all=JSON.stringify(m);for(const w of ['Natural Order','The Function','Function','Nexus'])assert.ok(!all.includes(w),'Mission 015 does not mention '+w);
 assert.deepEqual(x.MC.check({format:x.MC.FORMAT,version:x.MC.VERSION,trees:x.MC.treesContent(x.MS.trees(),{givers:x.e.givers}).trees},{givers:new Map(x.e.givers.map(g=>[g.id,g])),places:x.G.placeIds()}).errors,[]);});

test('Mission 015 starts only after Mission 014, by Syn-7\'s message; Syn-7 keeps the freight desk between the mission\'s conversations',()=>{const x=env(),s=newChar(x);
 ev(x,s,{type:'place',places:['low-quay']});talk(x,s,SYN);assert.equal(s.universe.missions[ID],undefined,'not before Mission 014');
 after014(x,s);const r=ev(x,s,{type:'place',places:['low-quay']});assert.ok(s.universe.missions[ID]&&s.universe.missions[ID].acquired,'it starts');
 const msg=(r.messages||[]).find(m=>m.mission===ID||/consignment bearing my authorization/.test(m.text||''));assert.ok(msg,'the opening message is delivered');assert.equal(msg.channel,'messages');
 const again=ev(x,s,{type:'place',places:['low-quay']});assert.ok(!(again.messages||[]).some(m=>/consignment bearing my authorization/.test(m.text||'')),'the message is sent once');
 assert.equal(pending(x,s),'syn');assert.ok(x.MC.treeWants(s,x.e,[SYN]),'Syn-7 has the mission to talk about');
 talk(x,s,SYN);assert.equal(pending(x,s),'customs');assert.ok(!x.MC.treeWants(s,x.e,[SYN]),'afterwards Syn-7 is free for repeat freight');
 const jobs=require(R('void-runner/quay-freight-jobs.js'));assert.ok(jobs.offers('high',0,SYN,s).length>0,'Syn-7 still offers freight during Mission 015');});

test('Mission 015 played through: terminal record, two interviews, three items of evidence, a reload in the middle, and 600 credits once',()=>{const x=env();let s=after014(x,newChar(x));
 ev(x,s,{type:'place',places:['low-quay']});const c0=s.credits;
 assert.equal(talk(x,s,SYN).lines.length,3);assert.deepEqual(E.list(s),[]);
 // talking to the witnesses before the record is saved moves nothing on (the steps go in order)
 talk(x,s,BRAM);talk(x,s,IVO);assert.equal(pending(x,s),'customs');assert.deepEqual(E.list(s),[]);
 // the terminal: only its own step's event saves the record
 const now=x.MC.mechanicsNow(s,x.e).find(y=>y.mission===ID);assert.equal(now.kind,'collect');assert.equal(now.o.terminal,'hq-skyport-cargo');
 ev(x,s,{type:'collect',step:ID+'/bram'});assert.deepEqual(E.list(s),[]);
 let r=ev(x,s,{type:'collect',step:now.key,at:Date.UTC(2026,11,12,10,30)});assert.deepEqual(E.list(s),['hq2291-customs']);assert.ok(r.notes.some(n=>/EVIDENCE SAVED · CUSTOMS RECORD — HQ-2291/.test(n)),'the notice');
 assert.equal(E.acquiredAt(s,'hq2291-customs'),Date.UTC(2026,11,12,10,30),'when it was acquired is kept');
 s=x.C.restore(JSON.stringify(s));assert.deepEqual(E.list(s),['hq2291-customs'],'evidence survives a reload');
 r=talk(x,s,BRAM);assert.equal(r.lines.length,3);assert.ok(r.notes.some(n=>/WITNESS STATEMENT — BRAM OKORO/.test(n)));assert.deepEqual(r.gained,['bram-statement']);
 r=talk(x,s,IVO);assert.equal(r.lines.length,3);assert.deepEqual(E.list(s),['hq2291-customs','bram-statement','w01-dispatch'],'three items');
 s=x.C.restore(JSON.stringify(s));assert.equal(pending(x,s),'return');assert.equal(E.unread(s),3);
 r=talk(x,s,SYN);assert.equal(r.lines.length,5);assert.ok(r.completed);assert.equal(r.reward,600);assert.equal(s.credits,c0+600);
 const paid=s.credits;talk(x,s,SYN);talk(x,s,SYN);s=x.C.restore(JSON.stringify(s));talk(x,s,SYN);ev(x,s,{type:'place',places:['low-quay']});assert.equal(s.credits,paid,'the reward is never paid twice');
 assert.ok(s.universe.missions[ID].completed);assert.deepEqual(E.list(s),['hq2291-customs','bram-statement','w01-dispatch'],'the evidence is kept after the mission');
 // nothing follows yet: Mission 016 is not in the game
 assert.equal(Object.keys(s.universe.missions).filter(k=>/^m016/.test(k)).length,0);});

test('a step that needs evidence does not complete without it (holds); an interview hands each item over once (gives)',()=>{const x=env(),s=after014(x,newChar(x));
 ev(x,s,{type:'place',places:['low-quay']});const rec=s.universe.missions[ID];Object.assign(rec.objectives,{syn:true,customs:true,bram:true,ivo:true});   // every step marked done but with no evidence held
 const r=talk(x,s,SYN);assert.ok(!r.completed);assert.equal(rec.objectives.return,undefined);assert.deepEqual(r.missing,['hq2291-customs','bram-statement','w01-dispatch']);assert.ok(r.notes.some(n=>/^EVIDENCE NEEDED/.test(n)));
 for(const id of r.missing)assert.ok(x.MM.addEvidence(s,id));assert.equal(x.MM.addEvidence(s,'bram-statement'),false,'never twice');assert.ok(talk(x,s,SYN).completed);});

test('evidence store: order, time, read marks, categories, room for many items, and old saves',()=>{const s={story:{flags:{evidence:'tea-talk,br-proposal'}}};
 assert.deepEqual(E.list(s),['tea-talk','br-proposal'],'a save from before the app is read as it is');assert.equal(E.acquiredAt(s,'tea-talk'),null);assert.equal(E.when(null),'Before records were kept');
 assert.ok(E.add(s,'new-one',Date.UTC(2026,11,12,9,5)));assert.equal(E.add(s,'new-one'),false);assert.equal(E.add(s,'Bad Id'),false);
 assert.equal(E.isRead(s,'new-one'),false);assert.ok(E.markRead(s,'new-one'));assert.ok(E.isRead(s,'new-one'));assert.equal(E.markRead(s,'new-one'),false);assert.equal(E.acquiredAt(s,'new-one'),Date.UTC(2026,11,12,9,5));
 for(let i=0;i<60;i++)assert.ok(E.add(s,'item-number-'+String(i).padStart(3,'0')),'item '+i);assert.equal(E.list(s).length,63);
 for(const [k,v] of Object.entries(s.story.flags)){assert.equal(typeof v,'string');assert.ok(v.length<=200,k+' fits a story flag');assert.match(k,/^evidence(At)?[2-6]?$/);}
 assert.equal(E.CATEGORIES.length,10);assert.deepEqual(E.CATEGORIES.map(c=>c[1]),['Documents','Cargo manifests','Witness statements','Audio recordings','Photographs','Surveillance records','Flight recorders','Communications logs','Financial records','Recovered intelligence']);
 assert.equal(E.categoryOf({kind:'recording'}),'surveillance');assert.equal(E.categoryOf({kind:'document',category:'statement'}),'statement');
 const defs={'new-one':{id:'new-one',title:'T',text:'x',mission:'m1',category:'financial',source:'S',where:'W',faction:'F'}},list=E.entries(s,defs,{m1:{title:'M',number:7}});
 assert.equal(list.length,1,'an item whose mission is gone is left out');assert.deepEqual({...list[0],order:0},{id:'new-one',title:'T',text:'x',kind:'document',category:'financial',source:'S',where:'W',faction:'F',record:null,terminal:'',mission:'m1',missionTitle:'M',missionNumber:7,at:Date.UTC(2026,11,12,9,5),read:true,order:0});
 assert.ok(E.holdsAll(s,['tea-talk','new-one']));assert.deepEqual(E.missing(s,['tea-talk','nope']),['nope']);});

test('cargo manifest terminals: records of every state, arithmetic without a verdict, what is on file for a player',()=>{
 const m=require(R('void-runner/main-story.js')).trees().find(t=>t.id==='faith-and-profit').missions[0],rec=m.evidence[0].record;
 assert.deepEqual(CM.problems(rec),[]);assert.deepEqual(CM.rows(rec).map(r=>r[0]+': '+r[1]),['Consignment: HQ-2291','Origin: Low Quay','Destination: High Quay','Declared cargo: 12 cases','Expected weight: 286 kg','Scanned weight: 214 kg','Weight discrepancy: −72 kg','Customs status: Cleared','Receiving authorization: SYN-7']);
 assert.deepEqual(CM.assess(rec),{discrepancyKg:-72,missing:['cargo']});
 assert.ok(!/falsified|suspicious|legitimate|incomplete/i.test(CM.text(rec)),'the writer\'s note on a record is never shown');
 assert.deepEqual(CM.STATES,['legitimate','incomplete','suspicious','falsified']);for(const st of CM.STATES)assert.deepEqual(CM.problems({consignment:'X-1',state:st}),[]);
 assert.ok(CM.problems({consignment:'X-1',state:'guilty'}).length);assert.ok(CM.problems({consignment:'X-1',culprit:'someone'}).length,'unknown fields are refused');assert.ok(CM.problems({}).length);
 assert.ok(CM.rows({consignment:'X-2',origin:'A'}).some(r=>r[2]==='gap'),'an incomplete record shows its gaps');
 for(const [t,list] of Object.entries(CM.STANDING)){assert.ok(CM.known(t));for(const r of list)assert.deepEqual(CM.problems(r),[],r.consignment);}
 const T='hq-skyport-cargo',mine={evidence:'hq2291-customs',record:rec,title:'x'};
 assert.ok(!CM.listing(T,[{...mine,active:false,held:false}]).some(e=>e.evidence),'not on file before its step');
 assert.ok(CM.listing(T,[{...mine,active:true,held:false}]).some(e=>e.evidence==='hq2291-customs'&&e.active));assert.ok(CM.listing(T,[{...mine,active:false,held:true}]).some(e=>e.held),'still on file once saved');
 assert.equal(CM.TERMINALS[T].interaction,'skyport-cargo');const port=require(R('void-runner/high-quay-port.js'));assert.ok(JSON.stringify(port).includes('manifest-terminal')||fs.readFileSync(R('void-runner/high-quay-port.js'),'utf8').includes("action:'manifest-terminal',terminal:'hq-skyport-cargo'"));});

test('the Mission Editor\'s checks know the investigation fields, and the server repeats them',()=>{const x=env(),MM=x.MM,m={evidence:[{id:'a-rec',title:'A',terminal:'hq-skyport-cargo',record:{consignment:'A-1'}},{id:'a-note',title:'N',text:'n',category:'statement'}]};
 const ctx={evidence:new Set(['a-rec','a-note'])},P=o=>MM.stepProblems(m,o,ctx);
 assert.deepEqual(MM.evidenceProblems(m),[]);assert.ok(MM.evidenceProblems({evidence:[{id:'x',title:'X',text:'t',category:'gossip'}]}).length);assert.ok(MM.evidenceProblems({evidence:[{id:'x',title:'X',record:{consignment:'A'}}]}).length,'a record needs its terminal');
 assert.deepEqual(P({kind:'talk',npc:'rook',gives:['a-note']}),[]);assert.ok(P({kind:'go',gives:['a-note']}).length);assert.ok(P({kind:'talk',gives:['other']}).length);
 assert.deepEqual(P({kind:'talk',npc:'rook',holds:['a-rec','a-note']}),[]);assert.ok(P({kind:'talk',holds:['unknown-item']}).length);assert.ok(P({kind:'talk',holds:[]}).length);
 assert.deepEqual(P({kind:'collect',evidence:'a-rec',terminal:'hq-skyport-cargo'}),[]);assert.ok(P({kind:'collect',evidence:'a-note',terminal:'hq-skyport-cargo'}).length);assert.ok(P({kind:'collect',evidence:'a-rec',terminal:'nowhere'}).length);assert.ok(P({kind:'talk',terminal:'hq-skyport-cargo'}).length);
 const py=fs.readFileSync(R('void_runner_live_content.py'),'utf8');for(const w of ["'gives', 'holds', 'terminal'","'category', 'source', 'where', 'faction', 'terminal', 'record'","CARGO_TERMINALS = ('hq-skyport-cargo', 'crosspoint-records')","def cargo_record_problems"])assert.ok(py.includes(w),w);
 assert.deepEqual(py.match(/EVIDENCE_CATEGORIES = \(([^)]*)\)/)[1].split(',').map(t=>t.trim().replace(/'/g,'')),E.CATEGORY_IDS);assert.deepEqual(Object.keys(CM.TERMINALS),['hq-skyport-cargo','crosspoint-records']);
 const sent=x.MC.treesContent(x.MS.trees(),{givers:x.e.givers}).trees.find(t=>t.id==='faith-and-profit').missions[0],by=id=>sent.objectives.find(o=>o.id===id);
 assert.equal(by('customs').terminal,'hq-skyport-cargo');assert.deepEqual(by('bram').gives,['bram-statement']);assert.deepEqual(by('ivo').gives,['w01-dispatch']);assert.deepEqual(by('return').holds,['hq2291-customs','bram-statement','w01-dispatch']);assert.deepEqual(sent.evidence,x.MS.trees().find(t=>t.id==='faith-and-profit').missions[0].evidence,'the Mission Editor\'s export keeps the investigation fields');
 const ed=fs.readFileSync(R('void-runner/mission-mechanics-editor.js'),'utf8');for(const w of ['data-me-step-terminal','data-me-step-gives','data-me-step-holds','data-me-evidence-category','data-me-evidence-record'])assert.ok(ed.includes(w),'the editor offers '+w);
 // guidance: the arrow leads to the terminal, and two landings on one surface need no flight
 const def=x.M.definitions['m015-unaccounted-for'],step=def.objectives.find(o=>o.id==='customs');assert.equal(step.interaction,'skyport-cargo');assert.ok(x.U.sameWorld('high-quay','low-quay'));assert.ok(!x.U.sameWorld('high-quay','meridian'));
 const D=require(R('void-runner/device-v1.js'));assert.ok(D.APPS.evidence);assert.ok(!D.restore({}).apps.includes('evidence'),'no app before the first item');assert.ok(D.restore({evidence:'a-rec'}).apps.includes('evidence'),'the app arrives with the first item');assert.ok(D.STEP_APPS.includes('evidence'));});
