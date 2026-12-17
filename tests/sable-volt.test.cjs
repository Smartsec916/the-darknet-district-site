const test=require('node:test'),assert=require('node:assert/strict');
const S=require('../void-runner/sable-volt.js'),story=require('../void-runner/story.js');
const defaults=require('../void-runner/balance.js').defaults;

test('Sable’s Old Town conversation recordings use her assigned voice, R2 and matching mouth cues',()=>{
 const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
 const voice=path.resolve(__dirname,'../void-runner/assets/audio/voice');
 const entries=Object.values(require(path.join(voice,'extra/manifest.json')).lines);
 const tracks=require(path.join(voice,'lip-sync/sable-volt.json'));
 const {stageVoice}=require('../tools/assets/game-asset-policy.cjs');
 for(const text of Object.values(S.socialLines).flat()){
  const clip=entries.find(c=>c.speaker==='sable-volt'&&c.text===text);
  assert.ok(clip,text);assert.equal(clip.voiceId,'fWTJgtqoqr3AyAozLR5l');assert.equal(clip.r2,true);
  assert.ok(stageVoice('void-runner/assets/audio/voice/'+clip.file));const bytes=fs.readFileSync(path.join(voice,clip.file));
  const track=tracks[crypto.createHash('sha256').update(bytes).digest('hex')];
  assert.ok(track?.cues.some(([,cue])=>cue!=='X'),text);
 }
});

test('Sable uses the authored tiers and observes Dev Tools overrides',()=>{
 for(const [visits,percent] of [[1,10],[2,20],[3,20],[4,35],[6,35],[7,50],[10,50],[11,65],[30,65]]){
  assert.equal(S.chance(visits,defaults),percent/100);
 }
 assert.equal(S.chance(7,{sableFlirt7:100}),1);
 const pools=S.socialLines;
 assert.equal(new Set(Object.values(pools).flat()).size,110);
 assert.ok(pools.greeting.includes("Don't think we've properly met. I'm Sable Volt."));
 assert.ok(!Object.values(pools).flat().some(text=>text.includes('Stable Volt')));
});

test('TALK resumes the same roll across immediate reopening and save restoration',()=>{
 let flags=story.fresh().flags,rolls=0;
 const roll=()=>{rolls++;return .15;};
 const greeting=S.begin(flags,0,defaults,roll);
 assert.equal(S.canFlirt(flags),false);
 assert.equal(S.begin(flags,180000,defaults,roll),greeting,'opening and closing alone never advances the conversation');
 flags.sableExchanged=true;
 flags=story.restore({flags}).flags;
 assert.equal(S.begin(flags,239999,defaults,roll),greeting);
 assert.equal(rolls,1);
 S.begin(flags,300000,defaults,roll);
 assert.equal(flags.sableConversations,2);
 assert.equal(rolls,2);
 assert.equal(S.canFlirt(flags),true);
 flags.sableFlirted=true;
 S.preferFriends(flags);
 flags=story.restore({flags}).flags;
 assert.equal(flags.sableFlirted,false);
 flags.sableExchanged=true;
 S.begin(flags,400000,defaults,roll);
 assert.equal(rolls,2);
 assert.equal(S.canFlirt(flags),false);
 const other=story.fresh().flags;
 S.begin(other,0,defaults,()=>0);
 assert.equal(S.canFlirt(other),true);
});

test('flirty farewells address the selected character and cover neutral or older saves',()=>{
 for(const gender of ['male','female',undefined]){
  const flags={},heard=new Set(Array.from({length:12},()=>S.nextLine(flags,'flirtyGoodbye',gender)));
  assert.equal(heard.has('See you later, handsome.'),gender==='male');
  assert.equal(heard.has('See you later, beautiful.'),gender==='female');
  assert.equal(heard.size,gender?8:7);
 }
});
