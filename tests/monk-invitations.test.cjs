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
