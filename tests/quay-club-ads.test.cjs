// The Hardwired and Plug & Play street ads in Low Quay and High Quay (the owner, 7 Dec 2026: docs/void-runner/design-source/13-nightclub-advertisements-owner.md).
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const D=require('../void-runner/ad-screens-data.js'),relay=require('../void-runner/relay-content.json'),court=require('../void-runner/low-quay-court.js'),LQ=require('../void-runner/low-quay.js');
const extra=require('../void-runner/assets/audio/voice/extra/manifest.json');
const doc=fs.readFileSync(path.join(__dirname,'../docs/void-runner/design-source/13-nightclub-advertisements-owner.md'),'utf8');
const club=D.ADS.filter(a=>a.cat==='hardwired'||a.cat==='plugplay');

test('the 36 scripts are the owner’s, word for word, each in the voice he named',()=>{
 const want=[];for(const m of doc.matchAll(/^\d+\. (HW|PP)-(M1|M2|F1|F2): (.+)$/gm))want.push([m[1]+'-'+m[2],m[3].trim()]);
 for(const m of doc.matchAll(/^Voice: (HW|PP)-(M1|M2|F1|F2)\n(.+)$/gm))want.push([m[1]+'-'+m[2],m[3].trim()]);
 const have=[...D.CLUB_LINES.hardwired.filter(l=>!/long/.test(l[0])),...D.CLUB_LINES.plugplay.filter(l=>!/long/.test(l[0]))].map(([,v,p])=>[v.toUpperCase(),p]);
 const longs=[...D.CLUB_LINES.hardwired,...D.CLUB_LINES.plugplay].filter(l=>/long/.test(l[0])).map(([,v,p])=>[v.toUpperCase(),p]);
 assert.equal(want.length,36);assert.deepEqual([...have,...longs].sort(),[...want].sort());
 assert.equal(club.length,36);assert.equal(club.filter(a=>a.cat==='hardwired').length,18);assert.equal(club.filter(a=>a.cat==='plugplay').length,18);
});
test('the performance tags are directions only: nothing in [brackets] is shown or said',()=>{
 for(const a of club){assert.ok(!/[[\]]/.test(a.lines.join(' ')),a.id);assert.equal(a.lines[0],D.stripTags(a.prompt));assert.ok(/\[/.test(a.prompt),'the prompt keeps its tags for the recorder: '+a.id);}
 assert.equal(club.find(a=>a.id==='hw-01').lines[0],'Hardwired. Big hardware. Small uniforms.');
});
test('Hardwired is the male dancer club and Plug & Play the female one: voices, look and dancers never cross (do not reverse them)',()=>{
 for(const a of club){const v=D.CLUB_VOICES[a.speaker];assert.ok(v,a.id);assert.equal(v.venue,a.cat,a.id);assert.equal(a.venue,a.cat);assert.ok(a.speaker.startsWith(a.cat==='hardwired'?'hw-':'pp-'));}
 // the dancers' own windows: Hardwired's are the west side's, Plug & Play's the east side's (low-quay-court.js), plus each club's own stage cast (low-quay-club.js)
 const side=Object.fromEntries(court.WINDOW_DANCERS.map(d=>[d.id,court.WINDOWS.find(w=>w.slot===d.slot).side]));
 const men=new Set([...Object.keys(side).filter(k=>side[k]==='west'),'ike','rook']),women=new Set([...Object.keys(side).filter(k=>side[k]==='east'),'lil-pinky','peony']);
 for(const [img,cast] of Object.entries(D.CLUB_CAST)){assert.ok(cast.length>0,img);for(const id of cast)assert.ok((img.startsWith('hw-')?men:women).has(id),img+': '+id+' does not dance at that club');}
 // every image of every ad names its cast, and the campaign shows many different dancers
 for(const a of club)for(const f of a.art){const k=f.src.split('/').pop().replace('.webp','');assert.ok(D.CLUB_CAST[k],k);}
 const used=v=>new Set(Object.entries(D.CLUB_CAST).filter(([k])=>k.startsWith(v)).flatMap(([,c])=>c));assert.ok(used('hw-').size>=15);assert.ok(used('pp-').size>=15);
});
test('every ad has its own 2D poster; a long ad has three that change in step with its voice',()=>{
 const seen=new Set();
 for(const a of club){assert.ok(Array.isArray(a.art)&&a.art.length,a.id);
  for(const f of a.art){assert.match(f.src,/^void-runner\/assets\/ads\/clubs\/(hw|pp)-[a-z0-9-]+\.webp$/);assert.ok(!seen.has(f.src),'one image per design: '+f.src);seen.add(f.src);}
  if(/long/.test(a.id)){assert.equal(a.art.length,3,a.id);assert.equal(a.art[0].from,0);assert.ok(a.art[0].from<a.art[1].from&&a.art[1].from<a.art[2].from&&a.art[2].from<1,a.id);
   for(const cue of D.CLUB_CUES[a.id])assert.ok(a.lines[0].includes(cue),a.id+' cue: '+cue);}
  else assert.equal(a.art.length,1);
  const s=D.slide({type:'ad',ad:a});assert.deepEqual(s.art,a.art,'the slide carries the pictures');}
 assert.equal(seen.size,48);
 // the pictures are flat images: nothing on a screen loads a character model, skeleton or animation
 const screens=fs.readFileSync(path.join(__dirname,'../void-runner/ad-screens.js'),'utf8');assert.ok(!/ImportMesh|loadContainer|AnimationGroup|\.glb|\.vrpak/.test(screens));
});
test('only Low Quay and High Quay show them, with distinct nightlife and capital playlists; nowhere else changes',()=>{
 for(const z of Object.keys(D.ZONES)){const cats=Object.keys(D.adsFor(z,{relay}));const quay=z==='lowquay'||z==='highquay';
  assert.equal(cats.includes('hardwired'),quay,z);assert.equal(cats.includes('plugplay'),quay,z);if(!quay)assert.equal(D.weightsOf(z),null,z+' keeps its even rotation');}
 for(const z of ['lowquay','highquay']){const w=D.weightsOf(z);const share=z==='lowquay'?.325:.07;assert.equal(w.hardwired,share);assert.equal(w.plugplay,share);
  if(z==='highquay')assert.ok(w.corporate+w.tech+w.government>.55);
  const n=Object.fromEntries(Object.keys(w).map(k=>[k,0]));let total=0,ids=new Set();
  for(let seed=1;seed<=40;seed++){const p=D.programme(z,{relay,seed});
   p.forEach((s,i)=>{const k=s.type==='ad'&&Object.hasOwn(w,s.ad.cat)?s.ad.cat:'other';n[k]++;total++;if(s.type==='ad')ids.add(s.ad.id);
    if(i&&s.type==='ad'&&p[i-1].type==='ad')assert.notEqual(s.ad.id,p[i-1].ad.id,'no ad twice running');});}
  for(const k of Object.keys(n))assert.ok(Math.abs(n[k]/total-w[k])<.03,z+' '+k+' share '+(n[k]/total).toFixed(3));
  for(const a of club)assert.ok(ids.has(a.id),z+' plays '+a.id);}
});
test('the shares are configurable and an ad can be switched off',()=>{
 try{D.setWeights('lowquay',{hardwired:.5,plugplay:.2});const w=D.weightsOf('lowquay');assert.equal(w.hardwired,.5);assert.ok(Math.abs(w.other-.3)<1e-9);
  D.setOverride('hw-03',{enabled:false});assert.ok(!Object.values(D.adsFor('lowquay',{relay})).flat().some(a=>a.id==='hw-03'));}
 finally{D.setWeights('lowquay',{hardwired:.325,plugplay:.325});D.clearOverride('hw-03');}
 assert.ok(Object.values(D.adsFor('lowquay',{relay})).flat().some(a=>a.id==='hw-03'));
});
test('every ad has its ElevenLabs recording, in the voice documented for its slot',()=>{
 const lines=Object.values(extra.lines);
 for(const a of club){const l=lines.find(l=>l.speaker===a.speaker&&l.text===a.lines[0]);assert.ok(l,'recorded: '+a.id);assert.equal(l.voiceId,D.CLUB_VOICES[a.speaker].voiceId);
  assert.ok(fs.existsSync(path.join(__dirname,'../void-runner/assets/audio/voice',l.file)),l.file);}
 const notes=fs.readFileSync(path.join(__dirname,'../docs/development/AD_SCREENS.md'),'utf8');for(const v of Object.values(D.CLUB_VOICES))assert.ok(notes.includes(v.voiceId),'documented: '+v.code);
});
test('the quays’ screens hang high on building walls: none on, beside or above a dancer passage',()=>{
 const places=D.PLACES.filter(p=>D.QUAYS.includes(p.quarter));assert.equal(places.filter(p=>p.quarter==='lowquay').length,10);assert.equal(places.filter(p=>p.quarter==='highquay').length,10);
 for(const p of places){assert.equal(p.kind,'wall');const h=p.w*1.5;assert.ok(p.at[1]-h/2>=7,p.id+' bottom edge above shop fronts and doors');}
 for(const p of places.filter(p=>p.quarter==='lowquay')){const [x,,z]=p.at,half=p.w/2;
  for(const f of court.WINDOW_FACES){const px0=Math.min(f.x,f.x-f.into*LQ.PASSAGE)-1,px1=Math.max(f.x,f.x-f.into*LQ.PASSAGE)+1;
   const alongZ=p.faces==='e'||p.faces==='w',xs=alongZ?[x,x]:[x-half,x+half],zs=alongZ?[z-half,z+half]:[z,z];
   assert.ok(xs[1]<px0||xs[0]>px1||zs[1]<f.z0-1||zs[0]>f.z1+1,p.id+' is on the '+f.side+' '+f.row+' dancer passage');}}
});
