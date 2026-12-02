const test=require('node:test'),assert=require('node:assert/strict'),crypto=require('node:crypto'),fs=require('node:fs'),path=require('node:path');
const duo=require('../void-runner/tea-duo'),graph=require('../void-runner/chance-encounter-tea-duo.json');
const manifest=require('../void-runner/assets/audio/voice/extra/tea-duo.json').lines;
test('the published room keeps every original recording and its speaker-specific mouth timing',()=>{
 for(const speaker of duo.MEMBERS){
  const rows=graph.dialogue.filter(r=>r.speaker===speaker),tracks=require('../void-runner/assets/audio/voice/lip-sync/'+speaker+'.json');
  assert.equal(rows.length,125);
  for(const row of rows){
   const original=manifest[row.id];assert.equal(original.text,row.text);assert.equal(original.speaker,speaker);
   const audio=fs.readFileSync(path.join(__dirname,'../void-runner/assets/audio/voice',original.file));
   const hash=crypto.createHash('sha256').update(audio).digest('hex');assert.equal(hash,original.hash);assert.ok(tracks[hash].cues.length>1);
  }
 }
});
test('the published default playlists preserve the seeded visit including both answers',()=>{
 const playlists={nomi:{},se7en:{}};for(const row of graph.dialogue)(playlists[row.speaker][row.pool]??=[]).push({...duo.LINES[row.speaker][row.pool].find(l=>l.id===row.id),...row});
 for(let seed=0;seed<50;seed++)for(const accepted of [true,false]){
  const visits=[{}, {settings:graph.settings,playlists}].map(extra=>duo.visit(duo.mulberry32(seed),null,{near:()=>true,accepted:()=>accepted,...extra}));
  assert.deepEqual(visits[0].steps,visits[1].steps);
  for(const step of visits[0].steps)assert.deepEqual(visits[0].resolve(step),visits[1].resolve(step));
 }
});
