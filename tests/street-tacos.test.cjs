const test=require('node:test');
const assert=require('node:assert/strict');
const engine=require('../void-runner/chance-encounter.js');
const draft=require('../void-runner/chance-encounter-street-tacos.json');
const manifest=require('../void-runner/assets/audio/voice/extra/manifest.json');
const castVoices=require('../tools/audio/revoice-engines.json').characters;

test('the four apartment position playlists resolve to their saved host and paired clips',()=>{
 for(const host of ['sugar','spice'])for(const [i,label,hostClip,playerClip] of [[0,'Top','PgF','PgM'],[1,'Bottom','CowgirlF','CowgirlM']]){
  const key=engine.positionSection(host,i),entry=engine.positionForSection(draft,key);
  assert.equal(key,'pose_'+host+'_'+i);
  assert.equal(entry.host,host);
  const pose=entry.node.gathering.positions[entry.index];
  assert.deepEqual([pose.name,pose.hostMotion,pose.playerMotion],[label,hostClip,playerClip]);
  const line={id:key+'_01',speaker:host,text:'Timing check',delay:1.25};
  assert.deepEqual(engine.dialogueSections({...draft,dialogue:[line]})[key],[line]);
 }
 assert.equal(engine.positionForSection(draft,'opening'),undefined);
});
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

test('Sugar and Spice leave their own apartment, walk to Taco Socket, then go to the player wherever the player is',()=>{
 const fs=require('node:fs'),path=require('node:path');
 const game=fs.readFileSync(path.join(__dirname,'../void-runner/chance-encounter-game.js'),'utf8');
 const A=require('../void-runner/apartments.js'),Q=require('../void-runner/low-quay.js'),E=require('../void-runner/npc-escort.js'),court=require('../void-runner/low-quay-court.js');
 // their home is the door the encounter's own visit step leads back to: one setting, the editor's
 const visit=draft.nodes.find(node=>node.visit).visit,door=A.door(visit.door);
 assert.ok(door,'the visit door exists');assert.equal(door.scene,draft.playtest.scene,'in the scene the encounter plays in');
 assert.match(game,/const visit=graph\.nodes\.find\(node=>node\.visit\)\?\.visit,door=visit&&root\.VoidApartments\?\.door\?\.\(visit\.door\)/);
 assert.match(game,/run\.departureDoor=graph\.cast\?\.length&&!preview&&!cherryPreview\?castHomeDoor\(graph\):null;[\s\S]*?await spawnCast\(run,spots\);[\s\S]*?if\(run\.departureDoor\)await leaveHome\(run,run\.departureDoor\);/);
 assert.match(game,/if\(run\.departureDoor&&!positions\)parent\.setEnabled\(false\);[\s\S]*?instantiateModelsToScene/,'the cast stays out of sight while the home departure loads');
 assert.match(game,/visitorPassage\?\.\(door\.id\)/,'the street door slides open for them');
 // if anything about leaving home fails they are placed where the editor put them: the encounter never fails because of it
 assert.match(game,/the cast could not leave home; placed as the editor has them:[^\n]*restore\(\)/);
 assert.match(game,/if\(error\?\.name==='AbortError'\)throw error;/);
 // then: look round at the player and walk to them, re-planning as the player moves, without waiting for the player to come back
 assert.match(game,/\}else if\(run\.fromHome\)\{\n     await castMeetsPlayer\(run\);/);
 assert.match(game,/if\(!run\.fromHome\)await until\(\(\)=>typeof walker!=='undefined'&&walker&&/);
 assert.match(game,/await walkCast\(run,figures\.map\(\(_,k\)=>spot\(k\)\),null,k=>spot\(k\)\);/,'each of them follows to a spot of her own');
 // No Strings keeps its own follow exactly as it was (the first figure, to the meeting spot)
 assert.match(game,/await walkCast\(run,\[meetingSpot\(p\)\],null,true\);/);
 assert.match(game,/target=each\?followPlayer\(k,start\):meetingSpot\(start\)/);
 // the walk: out of the door onto clear pavement, to the counter of Taco Socket, and from there to the meeting point; every route is clear and ends on its target
 const solids=Q.solids(),n=door.n,blocked=(x,z)=>solids.some(s=>!s.door&&!s.open&&Math.abs(x-s.position[0])<s.size[0]/2+.3&&Math.abs(z-s.position[2])<s.size[2]/2+.3);
 const stand=court.STANDS.find(st=>st.name==='Taco Socket');assert.ok(stand,'Taco Socket is a stand of the court');
 const side=Math.sign(door.front[0]-stand.x)||-1,counter=draft.cast.map((_,i)=>E.freeSpot({x:stand.x+side*3.1,z:stand.z+(i-.5)*2.8},solids,.32));
 assert.ok(Math.hypot(counter[0].x-counter[1].x,counter[0].z-counter[1].z)>1.2,'side by side at the counter, not in one place');
 for(const [i,actor] of draft.cast.entries()){
  const from={x:door.front[0]+(i-.5)*.9-n[0]*(.5+i*.35),z:door.front[1]-n[1]*(.5+i*.35)};
  assert.equal(blocked(from.x,from.z),false,actor.id+' steps out onto clear pavement');
  assert.equal(blocked(counter[i].x,counter[i].z),false,actor.id+' stands clear at the counter');
  assert.ok(Math.hypot(counter[i].x-stand.x,counter[i].z-stand.z)<4,'at Taco Socket');
  for(const [a,b] of [[from,counter[i]],[counter[i],E.freeSpot({x:-10,z:446},solids,.32)],[from,{x:actor.x,z:actor.z}]]){
   const route=E.gridRoute(a,b,solids,{radius:.32,grid:.5,pad:14});
   assert.ok(route?.length,actor.id+' has a route');assert.ok(Math.hypot(route.at(-1).x-b.x,route.at(-1).z-b.z)<.6);
  }
 }
});
