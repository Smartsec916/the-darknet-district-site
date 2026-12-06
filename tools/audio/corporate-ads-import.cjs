/* The corporate-propaganda street ads, voiced with ElevenLabs "Jerry B. - Professional AI Assistant" (voiceId rSCy45jxNeuvjsxuOKbl, chosen by the owner 6 Dec 2026).
   Registers one clip per spoken line in void-runner/assets/audio/voice/extra/manifest.json (speaker 'corporate-ad', the owner's exact line as shown, file extra/corporate-NN.ogg),
   for every clip file that is present. NN = the line's number (01..) in the order below. Nothing is generated here; the clips were rendered once with ElevenLabs eleven_v4.
   Usage: node tools/audio/corporate-ads-import.cjs --list                 print the numbered lines to record
          node tools/audio/corporate-ads-import.cjs --clips <folder>        convert corporate-NN.mp3|wav|ogg from the folder into extra/ (needs ffmpeg) and register them */
const fs=require('fs'),path=require('path'),cp=require('child_process');
const root=path.join(__dirname,'..','..'),EXTRA=path.join(root,'void-runner','assets','audio','voice','extra'),MANIFEST=path.join(EXTRA,'manifest.json');
const D=require(path.join(root,'void-runner','ad-screens-data.js')),SPEAKER='corporate-ad',VOICE_ID='rSCy45jxNeuvjsxuOKbl',VOICE='Jerry B. - Professional AI Assistant (ElevenLabs)';
function lines(){const out=[];for(const a of D.ADS.filter(a=>a.cat==='corporate'))for(const l of D.slide({type:'ad',ad:a}).lines)if(l.say&&!out.some(o=>o.text===l.say))out.push({n:String(out.length+1).padStart(2,'0'),text:l.say,ad:a.id});return out;}
const args=process.argv.slice(2),all=lines();
if(args.includes('--list')){for(const l of all)console.log(l.n+'  '+l.text);process.exit(0);}
const ci=args.indexOf('--clips'),from=ci>=0?args[ci+1]:null;if(!from){console.error('Usage: --list | --clips <folder>');process.exit(1);}
const m=JSON.parse(fs.readFileSync(MANIFEST,'utf8'));let n=0;
for(const l of all){const src=['mp3','wav','ogg','m4a'].map(e=>path.join(from,'corporate-'+l.n+'.'+e)).find(f=>fs.existsSync(f));if(!src)continue;
 const dest=path.join(EXTRA,'corporate-'+l.n+'.ogg');cp.execFileSync('ffmpeg',['-y','-v','error','-i',src,'-ac','1','-ar','24000','-c:a','libopus','-b:a','48k',dest]);
 m.lines['corporate-'+l.n]={speaker:SPEAKER,text:l.text,file:'extra/corporate-'+l.n+'.ogg',voice:VOICE,voiceId:VOICE_ID,source:'ad-screens-data.js (corporate ads, '+l.ad+')',note:'The owner\'s words; recorded with ElevenLabs eleven_v4 in the voice the owner chose on 6 Dec 2026.'};n++;}
// keep Zen Zephyr's lines last (tools/audio/zen-import.cjs --check compares the whole file)
const zen=Object.entries(m.lines).filter(([,l])=>l.speaker==='zen-zephyr'),rest=Object.entries(m.lines).filter(([,l])=>l.speaker!=='zen-zephyr');m.lines=Object.fromEntries([...rest,...zen]);
fs.writeFileSync(MANIFEST,JSON.stringify(m,null,1)+'\n');
const have=all.filter(l=>m.lines['corporate-'+l.n]).length;console.log('Corporate ads: '+n+' clip(s) imported; '+have+' of '+all.length+' lines now have a recording.');
