/* The owner's three news stories, each in its own ElevenLabs voice (chosen 6 Dec 2026). The board keeps the owner's English words; the recording is in the language named.
   story 1 "Missing cargo vessel found in its own hangar": voice Phc1KhVrCoW3CD0K7bUS (Victoria - Warm Female Narrator), spoken in Russian
   story 2 "Six-hour WarFlying hunt ends at a coffee maker": voice QzTKubutNn9TjrB7Xb2Q (Jerry B. - New York Italian Mobster), English
   story 3 "Station celebrates a working door": voice 8uceOSflAGVvQuMt4HPh (Shasha - Clear, Friendly, Posh & Poised), spoken in Mandarin
   Usage: node tools/audio/news-voices-import.cjs --list | --clips <folder>   (folder holds nS-L.mp3: story S, line L, in the order of the story's lines; needs ffmpeg) */
const fs=require('fs'),path=require('path'),cp=require('child_process');
const root=path.join(__dirname,'..','..'),EXTRA=path.join(root,'void-runner','assets','audio','voice','extra'),MANIFEST=path.join(EXTRA,'manifest.json');
const D=require(path.join(root,'void-runner','ad-screens-data.js')),relay=require(path.join(root,'void-runner','relay-content.json'));
const STORIES=[{n:1,id:'news-missing-cargo-vessel',voiceId:'Phc1KhVrCoW3CD0K7bUS',voice:'Victoria - Warm Female Narrator (ElevenLabs)',lang:'Russian',code:'ru'},
 {n:2,id:'news-warflying-coffee-maker',voiceId:'QzTKubutNn9TjrB7Xb2Q',voice:'Jerry B. - New York Italian Mobster (ElevenLabs)',lang:'English',code:'en'},
 {n:3,id:'news-station-door-repaired',voiceId:'8uceOSflAGVvQuMt4HPh',voice:'Shasha - Clear, Friendly, Posh & Poised (ElevenLabs)',lang:'Mandarin',code:'zh'}];
const args=process.argv.slice(2);
if(args.includes('--list')){for(const s of STORIES){const seg=relay.segments.find(x=>x.id===s.id);console.log(s.n+'  '+s.id+'  ('+s.lang+')');seg.lines.forEach((t,i)=>console.log('   '+s.n+'-'+(i+1)+'  '+t));}process.exit(0);}
const ci=args.indexOf('--clips'),from=ci>=0?args[ci+1]:null;if(!from){console.error('Usage: --list | --clips <folder>');process.exit(1);}
const m=JSON.parse(fs.readFileSync(MANIFEST,'utf8'));let n=0;
for(const s of STORIES){const seg=relay.segments.find(x=>x.id===s.id),speaker=D.NEWS_VOICE[s.id];
 seg.lines.forEach((text,i)=>{const src=['mp3','wav','ogg','m4a'].map(e=>path.join(from,'n'+s.n+'-'+(i+1)+'.'+e)).find(f=>fs.existsSync(f));if(!src)return;
  const id='news-'+s.n+'-'+String(i+1).padStart(2,'0'),dest=path.join(EXTRA,id+'.ogg');cp.execFileSync('ffmpeg',['-y','-v','error','-i',src,'-ac','1','-ar','24000','-c:a','libopus','-b:a','48k',dest]);
  m.lines[id]={speaker,text,file:'extra/'+id+'.ogg',voice:s.voice,voiceId:s.voiceId,language:s.code,source:'relay-content.json ('+s.id+')',note:'The owner\'s words, recorded with ElevenLabs eleven_v4 in '+s.lang+'; the board shows the English.'};n++;});}
const zen=Object.entries(m.lines).filter(([,l])=>l.speaker==='zen-zephyr'),rest=Object.entries(m.lines).filter(([,l])=>l.speaker!=='zen-zephyr');m.lines=Object.fromEntries([...rest,...zen]);
fs.writeFileSync(MANIFEST,JSON.stringify(m,null,1)+'\n');console.log('News: '+n+' clip(s) imported.');
