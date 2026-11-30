const test=require('node:test');
const assert=require('node:assert/strict');
const engine=require('../void-runner/chance-encounter.js');
const draft=require('../void-runner/chance-encounter-street-tacos.json');
const manifest=require('../void-runner/assets/audio/voice/extra/manifest.json');
const castVoices=require('../tools/audio/revoice-engines.json').characters;

test('Street Tacos ships the approved take for every caption and keeps delivery tags off screen',()=>{
 const files=require('node:fs');
 const path=require('node:path');
 const ids={sugar:'gZL79pBTvaNfNPOCXh6n',spice:'B4wUDSZmHFnxqY60nxXm'};
 assert.equal(draft.dialogue.length,84);
 const entries=Object.values(manifest.lines).filter(line=>line.source==='chance-encounter-street-tacos.json');
 const spectators=Object.values(draft.nodes.find(n=>n.gathering).gathering.spectator.playlists).flatMap(p=>[...p.flirt,...p.comedy]);
 assert.equal(spectators.length,24);
 assert.equal(entries.length,108);
 const unique=new Set();
 for(const row of [...draft.dialogue,...spectators]){
  const take=entries.find(line=>line.speaker===row.speaker&&line.text===row.text);
  assert.ok(take,'Missing take for '+row.id);
  assert.equal(take.speaker,row.speaker);
  assert.equal(take.text,row.text);
  assert.equal(take.delivery||'',row.tags||'');
  assert.doesNotMatch(row.text,/\[[^\]]+\]/);
  assert.equal(take.voiceId,ids[row.speaker]);
  assert.equal(take.voiceId,castVoices[row.speaker].voiceId);
  unique.add(take.file);
  const audio=files.readFileSync(path.join(__dirname,'../void-runner/assets/audio/voice',take.file));
  assert.equal(audio.toString('ascii',0,4),'OggS');
 }
 assert.equal(unique.size,108);
});

test('Street Tacos can be published in Low Quay with independent random exchanges',()=>{
 assert.equal(draft.name,'Street Tacos');
 assert.equal(draft.playtest.scene,'planet-low-quay');
 assert.equal(draft.enabled,true);
 assert.deepEqual(engine.validate(draft),[]);
 assert.deepEqual(engine.castProblems(draft,true),[]);
 for(const [id,count] of [['opening',10],['invite',3],['decline',2]]){
  const node=draft.nodes.find(n=>n.id===id);
  assert.equal(node.exchanges.length,count);
  for(let i=0;i<count;i++){
   const chosen=engine.castExchange(draft,node,()=>(i+.5)/count);
   assert.deepEqual(chosen.map(row=>row.id),node.exchanges[i]);
   assert.deepEqual(new Set(chosen.map(row=>row.speaker)),new Set(['sugar','spice']));
  }
 }
 const invalid=structuredClone(draft);
 invalid.nodes[0].exchanges=[['missing']];
 assert.ok(engine.validate(invalid).some(error=>error.includes('valid dialogue actions')));
});
