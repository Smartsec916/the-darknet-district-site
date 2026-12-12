/* Mission audit, Missions 001 to 025 (12 Dec 2026; docs/development/MISSION_AUDIT_001_025.md). One test for each fault the browser walk found:
   the sanctuary benches' prompt, the guide for flight steps that name a place and for the desk step after one, Mission 011's hand-over arrow, the walk to
   Haven's Reach, the Map's yellow mark on the way home, and the two Dev Tools test-session faults (the clock stood still; earlier missions' evidence was missing). */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const R=p=>path.join(__dirname,'..',p),src=p=>fs.readFileSync(R(p),'utf8');
function env(pending){for(const k of Object.keys(require.cache))if(k.includes('void-runner'+path.sep))delete require.cache[k];
 const M=require(R('void-runner/mission-log.js')),B=require(R('void-runner/beginner.js')),C=require(R('void-runner/campaign.js')),U=require(R('void-runner/universe.js')),MC=require(R('void-runner/mission-content.js')),G=require(R('void-runner/mission-givers.js')),MS=require(R('void-runner/main-story.js')),DP=require(R('void-runner/district-people.js'));
 B.register(M);const givers=G.roster({registry:JSON.parse(src('tools/audio/npc-voice-registry.json')),people:DP.npcs(),story:require(R('void-runner/story-content.js')).characters,temple:require(R('void-runner/temple.js')).MODEL});
 const e={B,Missions:M,U,givers};MC.snapshot(e);MC.apply(pending?{format:MC.FORMAT,version:MC.VERSION,trees:MC.treesContent(MS.pendingTrees(),{givers}).trees}:null,e);return {e,M,C,U,MC};}
const mission=(x,id)=>x.e.trees.flatMap(t=>t.missions).find(m=>m.id===id);
/* A save standing at `step` of mission `id`, at `location`: the missions before it done, its earlier steps ticked. */
function at(x,id,step,location){const s=x.C.startDistrictCampaign(x.C.fresh());s.story.flags.podWakePending=false;s.story.flags.appearanceOffered=true;
 for(const m of x.e.trees.flatMap(t=>t.missions)){if(m.id===id)break;s.universe.missions[m.id]={acquired:true,completed:true,objectives:Object.fromEntries(m.objectives.map(o=>[o.id,true]))};}
 const m=mission(x,id),k=m.objectives.findIndex(o=>o.id===step);assert.ok(k>=0,id+' has the step '+step);
 s.universe.missions[id]={acquired:true,completed:false,objectives:Object.fromEntries(m.objectives.slice(0,k).map(o=>[o.id,true]))};s.location=location;x.M.sync(s,x.C);x.M.track(s,id,x.C);return s;}
const guide=(x,s,inside)=>x.M.guidance(s,x.M.tracked(s,x.C),inside);

test('the sanctuary benches are ordinary interactions: [x, y, z] and a range, so "SIT" shows at the bench and nowhere else',()=>{
 const sc=src('void-runner/sanctuary-ceremony.js'),line=sc.split('\n').find(l=>l.includes("action:'sanctuary-seat'"));
 assert.match(line,/position:\[s\.x,1,s\.z-\.5\],range:1\.5/);assert.doesNotMatch(line,/position:\{|radius:/);
 // what the prompt code does with each shape (exploration-controller.js select): an object position has no distance, and so was offered from anywhere
 const E=require(R('void-runner/exploration-controller.js')),seat=(position,extra)=>({id:'sanctuary-seat-1',label:'SIT',action:'sanctuary-seat',position,...extra});
 const loc=item=>({id:'high-quay-city',bounds:[400,400],solids:[],interactions:[item]}),far={x:150,z:-150,yaw:0,pitch:0},near={x:-33.85,z:62,yaw:0,pitch:0};
 const pick=(p,item)=>{const r=E.select(p,loc(item));return r?r.id:null;};
 assert.equal(pick(far,seat([-33.85,1,62.6],{range:1.5})),null,'not from across the town');
 assert.equal(pick(near,seat([-33.85,1,62.6],{range:1.5})),'sanctuary-seat-1','at the bench');
 assert.equal(pick(far,seat({x:-33.85,y:1,z:62.6},{radius:1.5})),'sanctuary-seat-1','the fault: the old shape was offered from across the town');
 // every interaction High Quay's own files place is an array too (the form the prompt and the guide read)
 for(const f of ['high-quay.js','high-quay-port.js','faith-places.js','sanctuary-ceremony.js'])assert.doesNotMatch(src('void-runner/'+f),/interactions\.push\(\{[^}]*position:\{/,f);});

test('a flight step that names a place is guided to that place, on foot and in flight (Missions 017, 019 to 022)',()=>{const x=env(true);
 // Mission 019, first step: fly to Crosspoint. It had no guide at all.
 let s=at(x,'m019-neutral-ground','fly','high-quay');
 assert.deepEqual(guide(x,s,true),{kind:'ship',label:'YOUR SHIP / HANGAR',interaction:'board'},'on foot: the arrow to the ship');
 assert.equal(guide(x,s,false).destination,x.U.nextHop('high-quay','crosspoint'),'in flight: the marker toward Crosspoint');
 // Mission 017, the way home: it pointed at the lane the player was already in.
 s=at(x,'m017-silent-freight','return','stale-outer-lane');
 const g=guide(x,s,false);assert.equal(g.destination,x.U.nextHop('stale-outer-lane','high-quay'));assert.notEqual(g.destination,'stale-outer-lane');
 // ... and the lane itself is still where the scanning steps are
 s=at(x,'m017-silent-freight','sweep','stale-outer-lane');assert.equal(guide(x,s,false).destination,'stale-outer-lane');
 for(const [id,step,from,to] of [['m019-neutral-ground','return','crosspoint','high-quay'],['m020-manufactured-scarcity','fly','high-quay','crosspoint'],['m020-manufactured-scarcity','return','crosspoint','high-quay'],['m021-unholy-profits','return','earth','high-quay'],['m022-eyes-in-the-void','return','stale-relay-09','high-quay']]){
  s=at(x,id,step,from);assert.equal(guide(x,s,false).destination,x.U.nextHop(from,to),id+' / '+step+' in flight');assert.equal(guide(x,s,true).kind,'ship',id+' / '+step+' on foot');}});

test('a step done at a desk after a flight is where that flight went: no arrow back to the ship (Mission 017, declaring the hold)',()=>{const x=env(true);
 const s=at(x,'m017-silent-freight','declare','high-quay'),g=guide(x,s,true);
 assert.equal(g.kind,'local');assert.match(g.label,/^Declare your hold at the Skyport cargo desk/);assert.notEqual(g.interaction,'board');
 // flown somewhere else instead: back to the ship, toward High Quay
 const away=at(x,'m017-silent-freight','declare','crosspoint');assert.equal(guide(x,away,true).kind,'ship');assert.equal(guide(x,away,false).destination,x.U.nextHop('crosspoint','high-quay'));});

test('the shipped flights are guided as before (Mission 012 to Meridian, Mission 013 to Low Quay)',()=>{const x=env(false);
 let s=at(x,'m012-first-cargo-delivery','jump','erebus-arrival');assert.equal(guide(x,s,false).destination,x.U.nextHop('erebus-arrival','meridian'));
 s=at(x,'m012-first-cargo-delivery','dock','erebus-arrival');assert.equal(guide(x,s,false).destination,x.U.nextHop('erebus-arrival','meridian'));
 s=at(x,'m012-first-cargo-delivery','meet-rook','meridian');assert.equal(guide(x,s,true).interaction,'rook');
 s=at(x,'m013-west-quay-delivery','handoff','meridian');assert.equal(guide(x,s,true).kind,'ship');assert.equal(guide(x,s,false).destination,x.U.nextHop('meridian','low-quay'));});

test('Mission 011: the hand-over in person is guided to the meeting room, not to Admin\'s counter (where it is refused)',()=>{const x=env(false);
 const s=at(x,'m011-leverage','deliver','earth'),g=guide(x,s,true);
 assert.equal(g.kind,'local');assert.equal(g.place,'district-meeting');assert.equal(g.interaction,undefined,'no arrow to where Admin usually stands');
 const back=at(x,'m011-leverage','return','earth');assert.equal(guide(x,back,true).interaction,'admin','"Return to Admin" still leads to him');});

test('the Quays: the walk to another Quay scene is searched through every door (Haven\'s Reach is seven doors from High Quay)',()=>{
 const mg=src('void-runner/mission-guide.js'),q=mg.slice(mg.indexOf(' function quayDoor(g){'),mg.indexOf(' let portBoard=null;'));
 const cap=Number(/for\(let depth=0;depth<(\d+)&&edge\.length;depth\+\+\)/.exec(q)[1]);assert.ok(cap>=12,'deep enough for the longest walk between two Quay scenes (was 6)');
 assert.match(q,/const seen=new Set\(\[wl\.id\]\)/,'each scene is visited once, so the search still ends');});

test('the V1 Map\'s yellow mark: in flight, a "return and dock" step marks its destination like a jump step',()=>{
 const mg=src('void-runner/mission-guide.js'),f=mg.slice(mg.indexOf(' function clickTargets('),mg.indexOf(' let marked=new Set();'));
 assert.match(f,/step\.kind==='flight'&&\(step\.stage==='jump'\|\|\(step\.stage==='dock'&&step\.place&&flying\)\)\?'map':null/);
 assert.match(f,/const destination=step\.place\|\|\(step\.stage==='launch'\?'erebus-arrival':null\);\s*return value\('data-nav',destination\)/);});

test('Dev Tools test sessions: the in-game clock runs, so a mission that starts or goes on after in-game time can be tested',()=>{
 assert.match(src('void-runner/dev-test.js'),/globalThis\.VoidDevTest=\{[^\n]*get active\(\)\{return active;\},get clock\(\)\{return active;\}/);
 const lc=src('void-runner/live-content.js');assert.match(lc,/root\.VoidDevTest\?\.active&&!root\.VoidDevTest\?\.clock\)return null/,'the clock asks the test session');
 assert.match(src('void-runner/dev-test.js'),/const campaignSave=save;save=function\(\)\{if\(active\)return false;/,'and a test session still saves nothing');
 // the session says so for a mission that starts by itself after in-game time
 assert.match(src('void-runner/mission-editor.js'),/w\.kind==='game-time'\)\{[^}]*notes\.push\('It starts by itself after about '/);});

test('Dev Tools test sessions: the missions before the tested one leave their evidence (Mission 011 needs what 005, 006 and 008 copied)',()=>{const x=env(false);
 const MM=require(R('void-runner/mission-mechanics.js')),E=require(R('void-runner/evidence.js'));
 assert.deepEqual(MM.earned(mission(x,'m005-behind-closed-doors')),['br-proposal']);assert.ok(MM.earned(mission(x,'m006-hostile-takeover')).includes('br-induction'));assert.ok(MM.earned(mission(x,'m008-private-network')).includes('br04-record'));
 assert.deepEqual(MM.earned(mission(x,'m006-hostile-takeover'),4),[],'only the steps done so far (play from a step)');assert.deepEqual(MM.earned(null),[]);
 // as the test session builds it: every earlier mission ticked off, then what each earned
 const s=x.C.startDistrictCampaign(x.C.fresh()),need=mission(x,'m011-leverage').objectives.find(o=>o.id==='deliver').evidence;
 for(const m of x.e.trees.flatMap(t=>t.missions)){if(m.id==='m011-leverage')break;for(const id of MM.earned(m))MM.addEvidence(s,id);}
 assert.deepEqual(E.missing(s,need).filter(id=>['br-proposal','br-induction','br04-record'].includes(id)),[],'the three copied documents are on the V1');
 const ed=src('void-runner/mission-editor.js');assert.match(ed,/for\(const id of ids\)M\.complete\(s,p\.id,id,C\);\r?\n[^\n]*\r?\n\s*\{const MMx=root\.VoidMissionMechanics;if\(MMx&&MMx\.earned\)for\(const e of MMx\.earned\(p\)\)MMx\.addEvidence\(s,e\);\}/);
 assert.match(ed,/MMx\.earned\(m,k\)/,'and the steps before the one played from');});

test('Dev Tools test sessions: a mission that starts on leaving the Sleeping Pod opens in the pod (Awakening could not start)',()=>{
 const dt=src('void-runner/dev-test.js'),f=dt.slice(dt.indexOf(' async function enterPlace(w){'),dt.indexOf(' async function jump('));
 assert.match(f,/await enterWalking\(w\.walk,options\);[^]*if\(inside&&state\.story\.flags\.podWakePending===true&&typeof showPodWake==='function'\)await showPodWake\(\);/);
 assert.match(src('void-runner/world-integration.js'),/\nasync function showPodWake\(\)\{\r?\n if\(mode!=='walking'\|\|walkingLocation\?\.area!=='interior'\|\|state\.story\.flags\.podWakePending!==true\)return;/,'the pod\'s own wake card: it does nothing outside the pod');
 assert.match(src('void-runner/mission-editor.js'),/if\(w&&w\.kind==='pod-exit'\)\{s\.story\.flags\.podWakePending=true;where=\{walk:'darknet-district'\};\}/);});

test('a required choice wears the mission yellow: Admin\'s introduction (Mission 001) and declaring the hold (Mission 017)',()=>{
 assert.match(src('void-runner/live-content.js'),/\{label:'Receive Admin’s introduction',run:\(\)=>finishTalk\(npcs\)\},\s*\{label:'Leave',leave:true,run:resumeWalking\}\],'Admin',\{menu:true,cancel:resumeWalking,guideMission:first\.id,guideOnly:\[0\]\}\)/);
 const fp=src('void-runner/faith-places.js');
 assert.match(fp,/const due=choices\[0\]&&choices\[0\]\.declare\?wantedBy\('hold-declared'\):null;/);assert.match(fp,/\.\.\.\(due\?\{guideMission:due,guideOnly:\[0\]\}:\{\}\)/);
 assert.match(fp,/label:'DECLARE YOUR HOLD AND SELL SALVAGE',declare:true,/);
 // the guide marks exactly the listed choices of a mission's list (mission-guide.js clickTargets)
 assert.match(src('void-runner/mission-guide.js'),/if\(missionSpeech\?\.guideMission&&Array\.isArray\(missionSpeech\.guideOnly\)\)return all\('#screen \[data-talk-choice\]'\)\.filter\(el=>missionSpeech\.guideOnly\.includes\(Number\(el\.dataset\.talkChoice\)\)\);/);});
