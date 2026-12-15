const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const D=require('../void-runner/ad-screens-data.js'),relay=require('../void-runner/relay-content.json'),Q=require('../void-runner/ncz-quarters.js'),Board=require('../void-runner/warflying-board.js');
const doc=fs.readFileSync(path.join(__dirname,'../docs/void-runner/design-source/12-street-advertisements-owner.md'),'utf8');
const section=(from,to)=>{const a=doc.indexOf(from);return doc.slice(a,to?doc.indexOf(to,a):undefined);};

test('every brand, tagline and announcement is the owner’s, word for word, and none is missing or added',()=>{
  const want=section('## The lines').split('\n').filter(l=>l.startsWith('- ')).map(l=>l.slice(2));
  const have=D.ADS.filter(a=>a.cat!=='warflying'&&!D.CLUB_NAMES[a.cat]).map(a=>a.brand?a.brand+' — '+a.line:a.line);
  assert.deepEqual(have,want);assert.equal(want.length,54);
  assert.ok(have.includes('Second Chances™ — Lost an arm? Upgrade your poor decisions.'),'the trademark sign and the dash are kept');
  // what a voice would say for a brand ad is the whole of his line
  for(const ad of D.ADS.filter(a=>a.brand)){const s=D.slide({type:'ad',ad});assert.equal(s.lines.length,1);assert.equal(s.lines[0].say,ad.brand+' — '+ad.line);assert.equal(s.title,ad.brand);}
});
test('the three pro-WarFlying ads are the owner’s text, in order, with nothing added',()=>{
  const text=section('## Pro-WarFlying advertisements','## The lines'),norm=s=>s.replace(/\s+/g,' ').trim();
  const blocks=text.split(/\n### \d+\. /).slice(1).map(b=>{const [title,...rest]=b.split('\n');return norm(title+' '+rest.join(' ').replace(/(^|\s)- /g,' '));});
  const ads=D.ADS.filter(a=>a.cat==='warflying');assert.equal(ads.length,3);
  ads.forEach((ad,i)=>assert.equal(norm(ad.title+' '+ad.lines.join(' ')),blocks[i]));
  assert.ok(ads[0].lines.includes('Hit SUBMIT SCANS to upload your discoveries.'));
});
test('the game really works the way the pro-WarFlying ads say: an App Store, a WarFlying app, a SUBMIT SCANS button',()=>{
  const device=fs.readFileSync(path.join(__dirname,'../void-runner/personal-device.js'),'utf8'),v1=fs.readFileSync(path.join(__dirname,'../void-runner/device-v1.js'),'utf8');
  assert.ok(/data-wf="send"[^>]*>SUBMIT SCANS<\/button>/.test(device));assert.ok(!device.includes('SEND DATA TO WARFLYING LEADERBOARD'));
  assert.ok(/title:'APP STORE'/.test(v1)&&/STORE_EXTRA=\[\{id:'warflying'/.test(v1));
});
test('The owner’s seven space-station ads are the only Relay ads the street shows; drafts and The Function never appear',()=>{
  assert.equal(Object.keys(D.RELAY).length,7);
  for(const id of Object.keys(D.RELAY)){const s=relay.segments.find(x=>x.id===id);assert.ok(s&&!s.draft&&(s.kind==='ad'||s.kind==='police'),id);}
  const all=Object.keys(D.ZONES).flatMap(z=>Object.values(D.adsFor(z,{relay})).flat());
  assert.ok(!all.some(a=>relay.segments.find(s=>s.id===a.id)?.draft));
  assert.ok(!JSON.stringify(D.ADS).toLowerCase().includes('the function'));assert.ok(!Object.values(D.CATEGORIES).some(c=>c.speaker==='the-function'));
  const thr=D.slide({type:'ad',ad:D.adsFor('port',{relay}).shipgear.find(a=>a.id==='ad-shield-systems')});
  assert.deepEqual(thr.lines.map(l=>l.say),relay.segments.find(s=>s.id==='ad-shield-systems').lines);assert.equal(thr.speaker,'commercial-announcer');
  assert.equal(D.slide({type:'ad',ad:D.adsFor('port',{relay}).police[0]}).speaker,'police-recruiter');
});
test('location table: what plays where',()=>{
  const cats=z=>Object.keys(D.adsFor(z,{relay})).sort();
  assert.deepEqual(cats('oldtown'),['cyber','dating','district','food','housing','tech','warflying']);
  assert.deepEqual(cats('port'),['health','housing','police','shipgear','transport','warflying']);
  assert.ok(!cats('avenue').includes('tech'),'no black-market ads on the Avenue');assert.ok(cats('avenue').includes('government'));
  assert.deepEqual(cats('corporate'),['corporate','government','health','warflying']); // WarFlying ads everywhere (the owner, 6 Dec 2026)
  // no Darknet District advertisement near the Corporate District
  const corp=Object.values(D.adsFor('corporate',{relay})).flat();assert.ok(!corp.some(a=>D.CATEGORIES[a.cat].district||/darknet district/i.test(JSON.stringify(a))));
  for(const z of Object.values(D.ZONES))for(const c of z.cats)assert.ok(D.CATEGORIES[c],c);
});
test('where a screen may stand: none toward the Temple, the corporate zone by the Function Gate, none in the Temple or the Corporate District',()=>{
  const f=Q.gate('function').rect,e=Q.gate('east').rect;
  assert.equal(D.zoneAt('avenue',f[1]+5,-12),'corporate');assert.equal(D.zoneAt('avenue',20,-12),'corporate','the Function Gate taxi stop');
  assert.equal(D.zoneAt('avenue',70,-12),'avenue');assert.equal(D.zoneAt('avenue',e[0]-5,-12),null);assert.equal(D.zoneAt('avenue',134,-12.5),null,'the East Gate taxi stop');
  assert.equal(D.zoneAt('oldtown',61,-80),'oldtown');assert.equal(D.zoneAt('port',25,-96),'port');assert.equal(D.zoneAt('nowhere',0,0),null);
  assert.equal(D.SCENES.temple,null);assert.equal(D.SCENES.corporate,null);assert.equal(D.SCENES.district,'silent');
  for(const p of D.PLACES.filter(p=>!D.QUAYS.includes(p.quarter))){assert.ok(Q.valid(p.quarter));assert.ok(D.zoneAt(p.quarter,p.at[0],p.at[2]),p.id);assert.ok(['wall','kiosk'].includes(p.kind));assert.ok('nsew'.includes(p.faces));}
});
test('rotation: every fifth slot is news or the board, and never two in a row',()=>{
  for(const z of Object.keys(D.ZONES).filter(z=>!D.weightsOf(z)))for(const seed of [1,2,3]){   // the quays' weighted programme: tests/quay-club-ads.test.cjs
   const p=D.programme(z,{relay,seed});assert.ok(p.length>=10);
   p.forEach((s,i)=>assert.equal(s.type,i%5===4?'break':'ad',z+' slot '+i));
   const ads=p.filter(s=>s.type==='ad').map(s=>s.ad.id),all=Object.values(D.adsFor(z,{relay})).flat().map(a=>a.id);
   assert.deepEqual([...ads].sort(),[...all].sort(),'each ad of the zone once per cycle');
   assert.deepEqual(p.filter(s=>s.type==='break').map(s=>s.n),p.filter(s=>s.type==='break').map((_,i)=>i));
  }
  assert.notDeepEqual(D.programme('oldtown',{relay,seed:1}).map(s=>s.ad?.id),D.programme('oldtown',{relay,seed:2}).map(s=>s.ad?.id),'two screens run different orders');
  assert.deepEqual(D.programme('oldtown',{relay,seed:1}),D.programme('oldtown',{relay,seed:1}));
  assert.equal(D.EVERY,5);
});
test('a break is the board or one of the owner’s own news reports; with no news that fits it is always the board',()=>{
  for(let n=0;n<8;n++)assert.deepEqual(D.breakSlot(n,[]),{type:'board'});
  assert.deepEqual(D.newsFor(relay,{}),[],'no story has happened yet for a new player');
  const all=D.newsFor(relay,Object.fromEntries(relay.events.map(e=>[e.id,1])));
  assert.deepEqual(all.map(s=>s.id).sort(),['news-missing-cargo-vessel','news-station-door-repaired','news-warflying-coffee-maker']);
  assert.ok(all.every(s=>s.kind==='news'&&!s.draft));
  const seq=[0,1,2,3,4,5,6].map(n=>D.breakSlot(n,all));assert.deepEqual(seq.map(s=>s.type),['board','news','board','news','board','news','board']);
  assert.deepEqual([seq[1],seq[3],seq[5]].map(s=>s.segment.id),all.map(s=>s.id));
  const one=D.newsFor(relay,{'warflying-coffee-maker':5});assert.deepEqual(one.map(s=>s.id),['news-warflying-coffee-maker']);
  const s=D.slide(seq[1]);assert.equal(s.kind,'news');assert.equal(s.label,'NEWS');assert.equal(s.lines[0].say,null,'a headline is shown, not read');assert.deepEqual(s.lines.slice(1).map(l=>l.say),seq[1].segment.lines);
});
test('the board slide lists five and says only number one, or "a new number one"',()=>{
  const when=new Date(Date.UTC(2026,10,18)),st=Board.standings(0,'YOU',when),s=D.slide({type:'board'},{standings:st});
  assert.equal(s.label,'WARFLYING LEADERSHIP BOARD');assert.equal(s.standings.rows.length,5);assert.equal(s.lines.length,1);assert.equal(s.lines[0].say,st.rows[0].name);assert.ok(Board.isOwnerHandle(s.lines[0].say));
  const top=D.slide({type:'board'},{standings:Board.standings(999,'Pilot',when)});assert.equal(top.lines[0].say,'a new number one');
});
test('eras: an ad with no era always runs; an ad tagged with an era runs only in it; there are no eras yet',()=>{
  assert.equal(D.ERA,null);assert.ok(D.ADS.every(a=>a.era===undefined));
  assert.ok(D.inEra({},null)&&D.inEra({},'x'));assert.ok(!D.inEra({era:'later'},null));assert.ok(D.inEra({era:'later'},'later'));assert.ok(D.inEra({era:['a','b']},'b'));assert.ok(!D.inEra({era:['a','b']},'c'));
});
test('every line a voice could say is the owner’s, and nothing is said for The Function',()=>{
  const lines=D.spokenLines(relay),own=new Set([...D.ADS.flatMap(a=>a.brand?[a.brand+' — '+a.line]:a.lines?[a.title,...a.lines]:[a.line]),...relay.segments.filter(s=>D.RELAY[s.id]).flatMap(s=>s.lines)]);
  assert.ok(lines.length>100);for(const l of lines){assert.ok(own.has(l.text),l.text);assert.notEqual(l.speaker,'the-function');}
});
test('the page loads the board and the screens before the scripts that use them, and the device and the Mission Log show the weekly five',()=>{
  const html=fs.readFileSync(path.join(__dirname,'../void-runner.html'),'utf8'),at=f=>html.indexOf('src="void-runner/'+f+'"');
  for(const f of ['warflying-board.js','ad-screens-data.js','ad-screens.js'])assert.ok(at(f)>0,f);
  assert.ok(at('warflying-board.js')<at('warflying-scan.js'));assert.ok(at('ad-screens-data.js')<at('ad-screens.js')&&at('ad-screens.js')<at('neochinatown.js')&&at('ad-screens.js')<at('relay-screens.js'));
  assert.ok(fs.readFileSync(path.join(__dirname,'../void-runner/personal-device.js'),'utf8').includes('X.standings()'));
});

test('street-level screens hang on the walls, a little smaller, beside the sign and clear of the doors (the owner, 20 Nov 2026)',()=>{
  const M=D.MOUNT;assert.ok(M.w/1.6>=.74&&M.w/1.6<=.8&&M.h/2.4>=.74&&M.h/2.4<=.8,'about 75-80% of the old 1.6 x 2.4 m picture');assert.ok(Math.abs(M.w/M.h-2/3)<1e-9,'the feeds’ 2:3 picture');
  assert.ok(M.bottom>=2.6&&M.bottom<=3,'bottom edge about 2.6-3 m up');assert.ok(M.out<.5,'flat on the wall');
  assert.equal(D.mountOffset({}),0,'the middle of a plain shopfront');
  const o=D.mountOffset({sign:true});assert.ok(Math.abs(o)-M.half>=M.sign-1e-9,'never over the shop sign');
  assert.ok(Math.abs(D.mountOffset({sign:true,doors:[-3.5,3.5]}))<=3.5-M.door-M.half+1e-9,'clear of the flats’ doors at both ends');
  assert.notEqual(D.mountOffset({doors:[0]}),0,'not over a shop door in the middle');assert.equal(D.mountOffset({sign:true,doors:[-2,2]}),null,'nowhere to hang: none');
  // the source: the kerb stands are gone from neochinatown.js and the screens are built by mount()
  const src=fs.readFileSync(path.join(__dirname,'../void-runner/neochinatown.js'),'utf8');assert.ok(!/kiosk-frame/.test(src));assert.match(src,/adScreens\.mount\(m\.at,m\.ry\)/);assert.match(src,/AD\.thin\(idx\.map\(i=>list\[i\]\),AD\.KEEP_SHARE/);
});
test('thinning keeps two thirds, takes the bunched-up ones first and is the same every time',()=>{
  const list=[];for(let i=0;i<30;i++)list.push({x:i*7,y:3.7,z:0,side:0,kind:'kiosk'});list.push({x:3.5,y:3.7,z:0,side:0,kind:'kiosk'},{x:4.5,y:3.7,z:0,side:0,kind:'kiosk'});
  const k=D.thin(list);assert.equal(k.filter(Boolean).length,Math.round(list.length*D.KEEP_SHARE));assert.deepEqual(D.thin(list),k);
  assert.ok(!k[30]||!k[31],'of the two squeezed in, at least one goes');
  const xs=list.filter((c,i)=>k[i]).map(c=>c.x).sort((a,b)=>a-b),gaps=xs.slice(1).map((x,i)=>x-xs[i]);assert.ok(Math.max(...gaps)<=21+1e-9,'no long empty stretch');
  // sides of the street are thinned on their own reckoning: across the road is not "close"
  const two=[{x:0,y:3,z:0,side:0,kind:'kiosk'},{x:0,y:3,z:15,side:1,kind:'kiosk'},{x:2,y:3,z:0,side:0,kind:'kiosk'}];assert.deepEqual(D.thin(two),[true,true,false]);
  assert.ok(D.allowed('oldtown',61,-80,Q.GATES));assert.ok(!D.allowed('outskirts',30,-240,Q.GATES));assert.ok(!D.allowed('avenue',130,-12,Q.GATES),'the Temple end');
  for(const g of Q.GATES){const c=[(g.rect[0]+g.rect[1])/2,(g.rect[2]+g.rect[3])/2];for(const q of Q.IDS)assert.ok(!D.allowed(q,c[0],c[1],Q.GATES),g.name);}
});

test('boards have different voices and every street line has a recording (6 Dec 2026)',()=>{
 const relay=require('../void-runner/relay-content.json'),manifest=require('../void-runner/assets/audio/voice/manifest.json'),reg=require('../tools/audio/npc-voice-registry.json');
 const D=require('../void-runner/ad-screens-data.js'),voiced={...reg.npcs,...reg.broadcast},have=new Set(Object.values(manifest.lines).map(l=>l.speaker+'|'+l.text));
 for(const l of D.spokenLines(relay)){if(l.speaker==='warflying-ad'||l.speaker==='food-ad'||l.speaker==='cyber-ad'||l.speaker==='corporate-ad'||l.speaker==='health-ad'||l.speaker==='government-ad'||l.speaker==='dating-ad'||l.speaker==='tech-ad'||D.CLUB_VOICES[l.speaker])continue; // ElevenLabs David: clips come from tools/audio/warflying-ads-import.cjs (extra/manifest.json)
  assert.ok(voiced[l.speaker]&&voiced[l.speaker].voice,'cast: '+l.speaker);assert.ok(have.has(l.speaker+'|'+l.text),'recorded: '+l.text);if(!l.relay)assert.ok(l.speak&&!/™/.test(l.speak),'read text: '+l.text);}
 const ad=D.ADS[0];assert.equal(D.reader(ad),D.reader(ad),'the same ad always has the same reader');
 const tiers=require('fs').readFileSync(__dirname+'/../void-runner/ad-screens.js','utf8');assert.match(tiers,/low:\{feeds:6/,'every board in a quarter runs its own programme');
});

test('WarFlying ads play everywhere there is a screen, in one voice',()=>{for(const z of Object.values(D.ZONES))assert.ok(z.cats.includes('warflying'));assert.equal(D.reader(D.ADS.find(a=>a.cat==='warflying')),'warflying-ad');});

test('every street ad line has an ElevenLabs recording in its category voice (6 Dec 2026)',()=>{
 const D=require('../void-runner/ad-screens-data.js'),relay=require('../void-runner/relay-content.json'),extra=require('../void-runner/assets/audio/voice/extra/manifest.json'),fs=require('fs'),path=require('path');
 const have=new Set(Object.values(extra.lines).map(l=>l.speaker+'|'+l.text));
 const done=['warflying','food','cyber','corporate','health','government','dating','tech']; // housing and transport are still on the stand-in voices (not yet chosen by the owner)
 for(const l of D.spokenLines(relay).filter(l=>done.includes(l.cat))){assert.ok(/-ad$/.test(l.speaker),'category voice: '+l.speaker);assert.ok(have.has(l.speaker+'|'+l.text),'recorded: '+l.text);}
 for(const l of Object.values(extra.lines).filter(l=>/-ad$/.test(l.speaker)||/^news-(cargo|coffee|door)/.test(l.speaker)))assert.ok(fs.existsSync(path.join(__dirname,'..','void-runner','assets','audio','voice',l.file)),'file: '+l.file);
});

test('voices carry farther and a second board can join while walking past a board (the owner, 7 Dec 2026)',()=>{
 const src=require('fs').readFileSync(__dirname+'/../void-runner/ad-screens.js','utf8');
 const r=/const VOICE_RANGE=\{wall:(\d+),kiosk:(\d+),mount:(\d+),panel:(\d+)\}/.exec(src);assert.ok(r);const [w,k,m,p]=r.slice(1).map(Number);
 assert.ok(w>38&&k>20&&m>20&&p>12,'every kind of board carries farther than before');
 require('../void-runner/ad-screens.js');
 const {screenField,speakerMix,loudness}=global.VoidAdScreens;
 const at=(x,nx=-1,blocked=false)=>screenField({x,nx,nz:0,z:0,kind:'wall'},{x:0,z:0},0,blocked);
 assert.ok(at(3).level>at(7).level&&at(7).level>at(22).level);
 assert.ok(at(3).level>at(3,1).level&&at(3).level>at(3,-1,true).level);
 assert.ok(at(-3).pan<0&&at(3).pan>0);
 assert.equal(at(53).level,0);
 const spots=[2,3,4,5].map(x=>({...at(x),feed:{}}));
 const mix=speakerMix(spots,3,1);
 assert.equal(mix.size,3);assert.equal(speakerMix(spots,2,1).size,2);
 const levels=[...mix.values()].flat().map(p=>p.gain);
 assert.ok(levels[0]>levels[1]&&levels[1]>levels[2]&&levels[2]>0&&levels.reduce((a,b)=>a+b)<.861);
 spots[1].feed=spots[0].feed;
 assert.equal(speakerMix(spots,3,.4).get(spots[0].feed).length,2);
 for(const zone of ['highway','solar'])assert.equal(loudness({area:'neochinatown'},zone),0);
 assert.match(src,/if\(f\.allow&&!was\)wake\(f\)/,'a board that may now be heard speaks its line at once');
});

test('every screen type fades to zero, including distant single-feed streets',()=>{
 require('../void-runner/ad-screens.js');
 const {screenField,speakerMix,VOICE_RANGE}=global.VoidAdScreens;
 for(const [kind,radius] of Object.entries(VOICE_RANGE)){
  const s={x:0,z:0,nx:1,nz:0,y:2,kind,feed:{}};
  let prev=Infinity;
  for(let x=1;x<=radius+3;x++){
   const sample={...s,...screenField(s,{x,z:0},0)};
   const level=speakerMix([sample],3,1).get(s.feed)?.[0].gain||0;
   assert.ok(level<=prev);prev=level;
   if(x===1)assert.ok(level>.6);
   if(x>=radius*.6)assert.ok(level<.035);
   if(x>=radius)assert.equal(level,0);
  }
 }
 const tall={kind:'wall',nx:1,nz:0,y:12,x:0,z:0};
 const at=s=>screenField(s,{x:4,z:0},0).level;
 assert.equal(at(tall),at({...tall,y:20.6,ground:8.6}));
 const off={level:1,feed:{slide:{gain:0}}},on={level:.18,feed:{}};
 assert.ok(speakerMix([off,on],1,1).has(on.feed));
});
