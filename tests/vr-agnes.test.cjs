const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto');
const Agnes=require('../void-runner/vr-agnes.js'),takes=require('../tools/audio/agnes-takes.json');
test('All chamber dialogue has a distinct, matching Ruby recording and clean subtitle',()=>{
 const draw=Agnes.deck();
 assert.equal(takes.length,97);
 assert.equal(new Set(takes.map(t=>t.sha256)).size,97);
 for(const [key,group] of Object.entries(Agnes.lines)){
  const bag=group.map(()=>draw(key));
  assert.equal(new Set(bag.map(l=>l.id)).size,group.length);
  if(group.length>1)assert.notEqual(bag.at(-1).id,draw(key).id);
  for(const {id,text,raw} of bag){
   const take=takes.find(t=>t.file==='extra/agnes/'+id+'.mp3');
   assert.equal(take.text,text);
   assert.equal([take.tag,text].filter(Boolean).join(' '),raw);
   assert.doesNotMatch(text,/[\[\]]/);
   assert.equal(take.voice_id,'jUPSOpRcPt8GMPsWx5fy');
   assert.equal(crypto.createHash('sha256').update(fs.readFileSync('void-runner/assets/audio/voice/'+take.file)).digest('hex'),take.sha256);
  }
 }
});
test('Agnes only hosts direct chamber visits including shared visits',()=>{
 let suite;
 globalThis.VoidVR={register:e=>suite=e};
 globalThis.VoidVRKit={spot:id=>({id:'vr-'+id})};
 require('../void-runner/vr-suite.js');
 const opts={environment:'chamber'},has=o=>suite.layout(o).interactions.some(i=>i.id==='vr-agnes');
 assert.ok(has(opts)&&has(suite.fromShare(suite.shareOpts(opts))));
 for(const selection of [{companion:'ava'},{companions:['ava','eva']},{choice:'f'},{environment:'future'}])assert.ok(!has({...opts,...selection}));
 assert.equal(suite.visitDefaults(opts).music,'dusk');
 assert.deepEqual(suite.settings(opts).find(o=>o.key==='music').values.map(([key])=>key),['off','dusk','medieval']);
 assert.ok(suite.ambience(opts).chamber);
});
test('Agnes cues react to the content and acting directions',()=>{
 assert.equal(Agnes.gesture('[giggles] Oh, stop it.','compliment'),'laugh');
 assert.equal(Agnes.gesture('My heart races','plague'),'heart');
 assert.equal(Agnes.gesture('If the priest asks','ankle'),'nervous');
 assert.equal(Agnes.gesture('The rats have been quiet','plague'),'rats');
});
test('The chamber pot stays on bare floor with a clear path to the bed',()=>{
 const sets=require('../void-runner/vr-suite-environments.js');
 const {blocked}=require('../void-runner/exploration-controller.js');
 const room=sets.plan('chamber');
 const pot=room.solids.find(s=>s.id==='vr-chamber-pot');
 assert.ok(pot);
 assert.equal(pot.position[1]-pot.size[1]/2,0);
 assert.ok(pot.position[0]+pot.size[0]/2 < -2.01);
 assert.ok(blocked(pot.position[0],pot.position[2],room));
 for(let z=1;z<3.6;z+=.1)assert.equal(blocked(-3.15,z,room),false);
 for(const {id} of sets.choices.filter(c=>c.id!=='chamber'))assert.ok(!sets.plan(id).solids.some(s=>s.id===pot.id));
});
test('Every rat route connects different holes and clears chamber furniture',()=>{
 const {plan,ratRoute}=require('../void-runner/vr-suite-environments.js');
 const room=plan('chamber'),furniture=room.solids.filter(s=>Math.max(...s.size)<10);
 for(let from=0;from<4;from++)for(let to=0;to<4;to++)if(from!==to){
  for(const rnd of [0,.5,1]){
   const path=ratRoute(from,to,()=>rnd);
   assert.notDeepEqual(path[0],path.at(-1));
   for(let i=1;i<path.length;i++){
    const [x,z]=path[i-1],[u,v]=path[i];
    for(let j=0;j<=10;j++)for(const {position:[a,,b],size:[w,,d]} of furniture){
     assert.ok(Math.abs(x+(u-x)*j/10-a)>w/2+.2||Math.abs(z+(v-z)*j/10-b)>d/2+.2,from+' to '+to);
    }
   }
  }
 }
});
