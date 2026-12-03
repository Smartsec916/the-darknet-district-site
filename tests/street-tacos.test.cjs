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

test('Sugar and Spice start from their own apartment door, on a clear walk to where the editor placed them and to the meeting point',()=>{
 const fs=require('node:fs'),path=require('node:path');
 const game=fs.readFileSync(path.join(__dirname,'../void-runner/chance-encounter-game.js'),'utf8');
 const A=require('../void-runner/apartments.js'),Q=require('../void-runner/low-quay.js'),E=require('../void-runner/npc-escort.js');
 // their home is the door the encounter's own visit step leads back to: one setting, the editor's
 const visit=draft.nodes.find(node=>node.visit).visit,door=A.door(visit.door);
 assert.ok(door,'the visit door exists');assert.equal(door.scene,draft.playtest.scene,'in the scene the encounter plays in');
 assert.match(game,/const visit=graph\.nodes\.find\(node=>node\.visit\)\?\.visit,door=visit&&root\.VoidApartments\?\.door\?\.\(visit\.door\)/);
 assert.match(game,/const home=graph\.cast\?\.length&&!preview\?castHomeDoor\(graph\):null;\n   if\(home\)await leaveHome\(run,home\);/);
 assert.match(game,/visitorPassage\?\.\(door\.id\)/,'the street door slides open for them');
 // if anything about leaving home fails they are placed where the editor put them: the encounter never fails because of it
 assert.match(game,/the cast could not leave home; placed as the editor has them:[^\n]*restore\(\)/);
 assert.match(game,/if\(error\?\.name==='AbortError'\)throw error;/);
 // the walk from the pavement in front of the door is clear and ends exactly on each target
 const solids=Q.solids(),n=door.n,blocked=(x,z)=>solids.some(s=>!s.door&&!s.open&&Math.abs(x-s.position[0])<s.size[0]/2+.3&&Math.abs(z-s.position[2])<s.size[2]/2+.3);
 for(const [i,actor] of draft.cast.entries()){
  const from={x:door.front[0]+(i-.5)*.9-n[0]*(.5+i*.35),z:door.front[1]-n[1]*(.5+i*.35)};
  assert.equal(blocked(from.x,from.z),false,actor.id+' steps out onto clear pavement');
  for(const to of [{x:actor.x,z:actor.z},{x:draft.playtest.x,z:draft.playtest.z}]){
   const route=E.gridRoute(from,to,solids,{radius:.32,grid:.5,pad:14});
   assert.ok(route?.length,actor.id+' has a route');assert.ok(Math.hypot(route.at(-1).x-to.x,route.at(-1).z-to.z)<.01);
  }
 }
});
