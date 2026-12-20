const test=require('node:test'),assert=require('node:assert/strict');
const monks=require('../void-runner/monk-invitations.js'),seller=require('../void-runner/warflying-sellers.js');
const numbers={1:'awakening',2:'eyes',3:'corporate',4:'investment'};
const fresh=()=>({story:{flags:{}},universe:{missions:{awakening:{acquired:true,completed:true},eyes:{acquired:true,completed:true},corporate:{acquired:true,completed:false,objectives:{}}}}});
test('only acquisition of a different main mission releases the first seller suppression',()=>{
 let s=fresh();assert.equal(monks.suppressed(s,numbers),false);assert(monks.firstApproach(s,numbers));
 s.story.flags.warflyingSellerDeclinedCount=2;s.universe.missions.corporate.objectives.step1=true;
 s.universe.trackedMission='eyes';s=structuredClone(s);assert(monks.suppressed(s,numbers));assert(!monks.suppressed(fresh(),numbers));
 s.universe.missions.corporate.completed=true;assert(monks.suppressed(s,numbers));
 s.universe.missions.investment={acquired:true};assert(!monks.suppressed(s,numbers));assert(!monks.firstApproach(s,numbers));
});
test('pre-existing first city offer uses the seller’s saved progression marker',()=>{
 const s=fresh();global.VoidWarFlyingSellers=seller;try{s.story.flags.warflyingCityFirstOfferCount=2;assert(monks.suppressed(s,numbers));s.universe.missions.corporate.completed=true;assert(!monks.suppressed(s,numbers));}finally{delete global.VoidWarFlyingSellers;}
});

test('a conversation holds only the selected wandering monk until goodbye',async()=>{
 const vm=require('node:vm'),fs=require('node:fs'),callbacks=[];
 const game={state:fresh(),mode:'walking',speech:null,walkingLocation:{interactions:[]},
  VoidVoiceClips:{monkLines:Promise.resolve([{stage:'passing',lines:[{text:'Hello'}]}])},
  setInterval(fn){callbacks.push(fn);},clearInterval(){},VoidInteractions:{register(_,fn){game.open=fn;}},
  VoidMainStory:{NUMBERS:numbers},talkChoice(lines){game.speech={lines};},resumeWalking(){}};
 vm.runInNewContext(fs.readFileSync(require.resolve('../void-runner/monk-invitations.js'),'utf8'),game);
 callbacks.forEach(fn=>fn());await Promise.resolve();
 const monk=id=>({id,monk:true,monkNear:true,node:{position:{x:1,z:1}}});
 const first=monk(1),other=monk(2),tick=p=>game.VoidMonkInvitations.tick(p,{x:0,z:0},.1);
 assert.equal(tick(first),false);
 game.open({item:first.monkPrompt});
 assert.equal(tick(first),true);assert.equal(tick(other),false);
 game.speech=null;assert.equal(tick(first),false);
});
