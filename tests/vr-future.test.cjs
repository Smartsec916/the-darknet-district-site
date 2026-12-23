const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto');
const {lines,deck}=require('../void-runner/vr-future.js');
const data=require('../void-runner/vr-future-lines.js');
test('Every cue is reachable and has a distinct recording in the right voice',()=>{
 const manifest=require('../tools/audio/future-takes.json');
 assert.equal(lines.size,305);
 assert.equal(manifest.length,lines.size);
 assert.deepEqual(new Set([...Object.values(data.pools),...data.banter,...data.sync].flat()),new Set(lines.keys()));
 assert.equal(new Set(manifest.map(t=>t.generation_id)).size,lines.size);
 for(const {id,who,text,prompt} of lines.values()){
  const take=manifest.find(t=>t.file==='extra/future/'+id+'.mp3');
  assert.ok(require('../tools/assets/game-asset-policy.cjs').stageVoice('void-runner/assets/audio/voice/'+take.file));
  assert.equal(take.text,text);
  assert.equal([take.tag,text].filter(Boolean).join(' '),prompt);
  assert.doesNotMatch(text,/\[|\]|\bNyx\b/);
  assert.equal(take.voice_id,who==='l'?'1RgOAZT1cscKjTFOVVW6':'qFjcP4hHD9WIdODvuJOJ');
  assert.equal(take.speaker,who==='l'?'future-luma':'future-cleo');
  assert.equal(crypto.createHash('sha256').update(fs.readFileSync('void-runner/assets/audio/voice/'+take.file)).digest('hex'),take.sha256);
 }
});
test('Shuffle whole exchanges and exhaust the pool before repeating',()=>{
 const draw=deck(()=>.31);
 for(const [key,pool] of Object.entries({...data.pools,banter:data.banter,sync:data.sync})){
  const round=pool.map(()=>draw(key));
  assert.deepEqual(new Set(round),new Set(pool));
  if(pool.length>1)assert.notEqual(round.at(-1),draw(key));
 }
});
test('Only direct future visits get LUMA and no guest at entry',()=>{
 let suite;
 globalThis.VoidVR={register:e=>suite=e};
 globalThis.VoidVRKit={spot:id=>({id:'vr-'+id})};
 require('../void-runner/vr-suite.js');
 const opts={environment:'future'},has=o=>suite.layout(o).interactions.some(i=>i.id==='vr-luma');
 assert.ok(has(opts)&&has(suite.fromShare(suite.shareOpts(opts))));
 assert.ok(!suite.layout(opts).interactions.some(i=>i.id==='vr-cleo'));
 for(const selection of [{companion:'ava'},{companions:['ava','eva']},{choice:'f'},{environment:'chamber'}])assert.ok(!has({...opts,...selection}));
});
