const test=require('node:test'),assert=require('node:assert/strict');
const D=require('../void-runner/music-director.js'),S=require('../void-runner/music-score.js'),U=require('../void-runner/universe.js');
const walk=(location,x,z,extra={})=>({mode:'walking',location,walker:{x,z},layoutKind:location==='earth'?'city':'station',...extra});
// NeoChinatown's District has its own plan (neochinatown.js); these helpers place a District spot in the world.
const N=require('../void-runner/neochinatown.js'),inDistrict=(x,z,extra)=>{const [wx,wz]=N.toWorld(x,z);return walk('earth',wx,wz,extra);};
test('Quay music follows the highway, trail and both shores in either direction',()=>{
 const F=require('../void-runner/quay-freight-road.js'),H=F.highlands,d=D.create();
 const at=(s,b)=>({mode:'walking',location:'low-quay',place:H.island,walker:H.at(s,b)});
 const drive='west-quay-drive',quiet='quay-lakeside';
 assert.equal(settle(d,at(3930,0)).style,drive);
 assert.equal(D.step(d,at(3930,62),.2).style,drive);
 for(const [s,b] of [[3930,62],[3960,163],[3960,210],[3960,257],[3947,400]])assert.equal(settle(d,at(s,b)).style,quiet);
 assert.equal(settle(d,at(4112,39.5)).style,drive);
 for(const place of [F.LOT,F.HUB,F.returning.east,F.returning.west])assert.equal(D.zoneStyle({...at(0,0),place}),drive);
 for(const place of [H.warehouse,'high-quay-city','high-quay-station','high-quay-rail-security'])assert.equal(D.zoneStyle({...at(0,0),place}),'high-quay-tech');
 for(const system of ['stale','communion','natural-order'])assert.match(S.files[D.zoneStyle({mode:'play',system})],/deep-space-transit\.ogg$/);
});
function settle(d,c,seconds=3){let r;for(let t=0;t<seconds;t+=.1)r=D.step(d,c,.1);return r;}

test('every location in the game has its own musical identity',()=>{
  for(const id of Object.keys(U.locations))assert(S.styles[D.zoneStyle({mode:'dock',location:id})],'style for '+id);
  const picked=new Set(Object.keys(U.locations).map(id=>D.zoneStyle({mode:'dock',location:id})));
  assert(picked.has('communion')&&picked.has('natural-order')&&picked.has('vesper')&&picked.has('meridian'));
  assert.notEqual(D.zoneStyle({mode:'dock',location:'vigil'}),D.zoneStyle({mode:'dock',location:'holdfast'}));
});
test('every style is playable: valid key, harmony and known layer types',()=>{
  const types=new Set(['pad','strings','choir','keys','drone','cluster','bass','arp','motif','swell','metal','kick','snare','clap','hat','tom']);
  for(const [id,s] of Object.entries(S.styles)){
    assert(S.modes[s.mode],id+' mode');assert(s.bpm>=40&&s.bpm<=140,id+' tempo');assert(s.prog.length>0&&s.mood,id+' harmony and description');
    for(const l of S.layersFor(s,2,1)){assert(types.has(l.type),id+' layer '+l.type);if(l.pattern)assert.equal(l.pattern.length,16,id+' '+l.type+' pattern');}
  }
});
test('the tunnel entrance changes score in both directions',()=>{
 const d=D.create(),street=walk('earth',0,-40);
 assert.equal(settle(d,street).style,'neochinatown');
 for(const take of ['ncz-underground','ncz-underground-2','ncz-underground-3','ncz-underground-4','ncz-underground']){
  assert.equal(settle(d,{...street,under:true}).style,take);
  assert.equal(settle(d,{...street,under:true}).style,take);
  assert.equal(settle(d,street).style,'neochinatown');
 }
});
test('District zones are distinguished by where the player stands',()=>{
  assert.equal(D.zoneStyle(walk('earth',0,-40)),'neochinatown');
  assert.equal(D.zoneStyle(inDistrict(1,23)),'district-entry');
  assert.equal(D.zoneStyle(inDistrict(0,32)),'district-hall');
  assert.equal(D.zoneStyle(inDistrict(10,47)),'district-store');
  assert.equal(D.zoneStyle(inDistrict(-9,40)),'district-vr','the VR play area');
  assert.equal(D.zoneStyle(inDistrict(-8.9,62)),'district-arcade','the arcade cabinets');
  assert.equal(D.zoneStyle(inDistrict(10,37.2)),'district-bar','the bar and oxygen lounge');
  assert.equal(D.zoneStyle(inDistrict(0,73)),'district-rest','the sleeping pods');
  assert.equal(D.zoneStyle(inDistrict(30,68)),'district-terrace');
});
test('walking between District zones waits a moment so the music never flickers',()=>{
  const d=D.create();settle(d,inDistrict(0,32));assert.equal(d.style,'district-hall');
  D.step(d,inDistrict(10,47),.5);assert.equal(d.style,'district-hall','still holding');
  D.step(d,inDistrict(0,32),.5);D.step(d,inDistrict(10,47),.5);assert.equal(d.style,'district-hall','a brief step in and out never switches');
  settle(d,inDistrict(10,47),2);assert.equal(d.style,'district-store');
});
test('big context changes switch at once',()=>{
  const d=D.create();settle(d,walk('meridian',0,0));assert.equal(D.step(d,{mode:'play',location:'meridian',phase:'align'},.1).style,'space');
  assert.equal(D.step(d,{mode:'play',location:'meridian',phase:'warp'},.1).style,'warp');
  assert.equal(D.step(d,{mode:'menu'},.1).style,'theme');
});
test('faction space has its own colour and combat keeps its cooldown',()=>{
  const d=D.create();assert.equal(D.step(d,{mode:'play',system:'communion',phase:'align'},.1).style,'space-cantor');
  assert.equal(D.step(d,{mode:'play',system:'natural-order',phase:'align'},.1).style,'space-garrow');
  assert.equal(D.step(d,{mode:'play',system:'erebus',phase:'align',combat:true},.1).intensity,2);
  const after=D.step(d,{mode:'play',system:'erebus',phase:'align'},1);assert.equal(after.intensity,1,'post-combat cooldown');
  assert.equal(settle(d,{mode:'play',system:'erebus',phase:'align'},D.config.combatCooldown+1).intensity,0,'then calm again');
});
test('watching a faction battle adds tension, never player-combat music',()=>{
  const r=D.step(D.create(),{mode:'play',system:'communion',phase:'align',battle:true},.1);
  assert.equal(r.tension,1);assert(r.intensity<2);
});
test('bar music comes from in-world speakers and fades with distance',()=>{
  const near=D.speaker(walk('meridian',0,58)),mid=D.speaker(walk('meridian',0,45)),far=D.speaker(walk('meridian',0,10));
  assert.equal(near.style,'dead-channel');assert.equal(near.level,1);assert(mid.level>0&&mid.level<1);assert.equal(far,null);
  assert.equal(D.speaker(inDistrict(10,38)),null,'the District bar is a room with its own music now, not a speaker');
  assert.equal(D.zoneStyle(inDistrict(10,46.5)),'district-store','the bar music stays out of Admin and Iris’s store');
  assert.equal(D.speaker({mode:'play',location:'meridian'}),null,'no bar speakers in flight');
});
test('the area soundtrack: the street, the alley, Milked, the Corporate District and the temple each have their own music',()=>{
  assert.equal(D.zoneStyle(walk('earth',0,-40)),'neochinatown');
  assert.equal(D.zoneStyle(walk('earth',100,-58)),'alley','the alley behind the District');
  assert.equal(D.zoneStyle(walk('earth',88,-182)),'milked','inside Milked (milked.js FOOTPRINT; it moved to Far South on 16 Nov 2026)');assert.equal(D.zoneStyle(walk('earth',88,-171)),'neochinatown','its side street is the city');assert.equal(D.zoneStyle(walk('earth',88,-82)),'neochinatown','nothing of it is left at its old site');assert.equal(D.zoneStyle(walk('earth',230,-10)),'neochinatown','nothing is left at the old site');
  assert.equal(D.zoneStyle({...walk('earth',0,0),place:'corporate'}),'corporate');
  assert.equal(D.zoneStyle({...walk('earth',0,0),place:'temple'}),'temple');
  const d=D.create();settle(d,walk('earth',0,-40));D.step(d,walk('earth',100,-58),.5);assert.equal(d.style,'neochinatown','the alley mouth holds a moment, like a doorway');settle(d,walk('earth',100,-58),2);assert.equal(d.style,'alley');
});
test('every area of the soundtrack has a recording on disk, and so does every neighbour it fetches ahead',()=>{
  const fs=require('node:fs'),path=require('node:path'),S=require('../void-runner/music-score.js'),root=path.join(__dirname,'..');
  const areas=['theme','neochinatown','alley','district-hall','district-entry','district-store','district-vr','district-arcade','district-bar','nightclub','corporate','temple','milked','space'];
  for(const id of areas){assert.ok(S.styles[id],id+' is a style');assert.ok(S.files[id],id+' has a recording');}
  // The owner, 15 Nov 2026: the hallway's music plays throughout the District at one level; only the arcade keeps its own.
  const hall=['district-hall','district-entry','district-store','district-vr','district-bar','district-rest'];for(const id of hall){assert.equal(S.files[id],S.files['district-hall'],id+' plays the hallway recording');assert.equal(S.styles[id].gain,S.styles['district-hall'].gain,id+' at the hallway level');}
  assert.notEqual(S.files['district-arcade'],S.files['district-hall'],'the arcade keeps its own music');
  assert.equal(new Set(areas.filter(id=>!hall.includes(id)||id==='district-hall').map(id=>S.files[id])).size,areas.length-4,'every other area has its own track');
  for(const [id,f] of Object.entries(S.files)){assert.ok(S.styles[id],id);const st=require('../void-runner/asset-manifest.json')[f]||fs.statSync(path.join(root,f));assert.ok(st.size>200000&&st.size<(S.seamless[id]?3000000:1500000),f+' is a compressed loop of sensible size');}
  for(const [id,list] of Object.entries(D.neighbours)){assert.ok(S.styles[id],id);for(const n of list)assert.ok(S.files[n],id+' -> '+n);}
  assert.equal(S.files['district-terrace'],S.files['district-hall'],'the terrace hears the hall through the wall');
});
test('dialogue ducks the music without stopping it',()=>{
  const r=D.step(D.create(),{...inDistrict(10,46),mode:'dialogue',dialogue:true},.1);assert.equal(r.duck,D.config.dialogueDuck);assert(r.style);
});
test('the VOID//RUNNER motif and harmony resolve to real notes in every style',()=>{
  for(const s of Object.values(S.styles)){const notes=S.motif.map(i=>S.midi(s,i));assert(notes.every(n=>n>=24&&n<=96));assert.equal(S.triad(s,S.chord(s,0)).length,3);}
});
test('the Temple plays the owner\'s commissioned chant: looped seamlessly, loaded only there, ducked while Zen Zephyr talks',()=>{
  const fs=require('node:fs'),path=require('node:path'),S=require('../void-runner/music-score.js'),root=path.join(__dirname,'..');
  assert.equal(S.files.temple,'void-runner/assets/audio/score/temple-chant.ogg');assert.ok(fs.statSync(path.join(root,S.files.temple)).size>2000000,'the full 288 s recording');
  assert.ok(!fs.existsSync(path.join(root,'void-runner/assets/audio/score/temple.ogg')),'the old temple loop is gone');assert.ok(!Object.values(S.files).includes('void-runner/assets/audio/score/temple.ogg'));
  assert.ok(S.seamless.temple.fadeIn>=2&&S.seamless.temple.fadeIn<=3);
  for(const [id,list] of Object.entries(D.neighbours))if(id!=='temple')assert.ok(!list.includes('temple'),id+' does not fetch the Temple\'s music ahead');
  const e=fs.readFileSync(path.join(root,'void-runner/music-engine.js'),'utf8');assert.match(e,/src\.loop=true/);assert.match(e,/g\.connect\(bus\)/,'on the music bus (volume, mute, crossfade, duck)');assert.match(e,/inst\.audio\.src=null/,'released when it has faded out');
  const at=(extra)=>D.step(D.create(),{...walk('earth',0,0),place:'temple',...extra},.1).duck;
  assert.equal(at({}),0);assert.equal(at({conversation:true}),D.config.templeTalkDuck);assert.equal(at({dialogue:true}),D.config.templeTalkDuck);
  assert.ok(1-D.config.templeTalkDuck>=.35&&1-D.config.templeTalkDuck<=.4,'to about 35-40%');
  assert.equal(D.step(D.create(),{...walk('earth',0,0),conversation:true},.1).duck,0,'elsewhere an open walking conversation does not change the mix');
  assert.match(fs.readFileSync(path.join(root,'void-runner/music-integration.js'),'utf8'),/conversation:onFoot&&!!globalThis\.VoidConversationUI\?\.isOpen/);
});
test('Low Quay crossfades between the arrival and city recordings after reaching the top of the station stairs',()=>{
  const top=require('../void-runner/low-quay.js').STAIRS[1];
  const at=z=>({...walk('low-quay',-7,z),place:'planet-low-quay'});
  const director=D.create();
  assert.equal(D.step(director,at(top-.01),.1).style,'low-quay-arrival');
  assert.equal(D.step(director,at(top),.1).style,'low-quay-arrival');
  assert.equal(D.step(director,at(top),D.config.zoneHold).style,'low-quay-city');
  assert.equal(D.step(director,at(top-.01),D.config.zoneHold).style,'low-quay-arrival');
  for(const id of ['low-quay-arrival','low-quay-city']){
    assert.equal(S.files[id],'void-runner/assets/audio/score/'+id+'.ogg');
    assert.equal(S.seamless[id].rate,32000);
  }
});

test('conversation ducking also works away from Low Quay',()=>{
 for(const location of ['earth','meridian','kepler']){
  const c={mode:'walking',location,conversation:true,voiceActive:true};
  assert.equal(D.step(D.create(),c,.1).duck,D.config.dialogueDuck);
  assert.equal(D.step(D.create(),{...c,conversation:false},.1).duck,0);
 }
});
