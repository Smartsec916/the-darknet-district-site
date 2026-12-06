/* The government-announcement street ads, voiced with ElevenLabs "Spector - Awesome bass voice for everything" (voiceId fhEKxEVaYaowRzjwfh6b, chosen by the owner 6 Dec 2026).
   Registers one clip per spoken line in void-runner/assets/audio/voice/extra/manifest.json (speaker 'government-ad', the owner's exact line as shown, file extra/government-NN.ogg),
   for every clip file that is present. NN = the line's number (01..) in the order below. Nothing is generated here; the clips were rendered once with ElevenLabs eleven_v4.
   Usage: node tools/audio/government-ads-import.cjs --list                 print the numbered lines to record
          node tools/audio/government-ads-import.cjs --clips <folder>        convert government-NN.mp3|wav|ogg from the folder into extra/ (needs ffmpeg) and register them */
const fs=require('fs'),path=require('path'),cp=require('child_process');
const root=path.join(__dirname,'..','..'),EXTRA=path.join(root,'void-runner','assets','audio','voice','extra'),MANIFEST=path.join(EXTRA,'manifest.json');
const D=require(path.join(root,'void-runner','ad-screens-data.js')),SPEAKER='government-ad',VOICE_ID='fhEKxEVaYaowRzjwfh6b',VOICE='Spector - Awesome bass voice for everything (ElevenLabs)';
function lines(){const out=[];for(const a of D.ADS.filter(a=>a.cat==='government'))for(const l of D.slide({type:'ad',ad:a}).lines)if(l.say&&!out.some(o=>o.text===l.say))out.push({n:String(out.length+1).padStart(2,'0'),text:l.say,ad:a.id});return out;}
const args=process.argv.slice(2),all=lines();
if(args.includes('--list')){for(const l of all)console.log(l.n+'  '+l.text);process.exit(0);}
const ci=args.indexOf('--clips'),from=ci>=0?args[ci+1]:null;if(!from){console.error('Usage: --list | --clips <folder>');process.exit(1);}
const m=JSON.parse(fs.readFileSync(MANIFEST,'utf8'));let n=0;
for(const l of all){const src=['mp3','wav','ogg','m4a'].map(e=>path.join(from,'government-'+l.n+'.'+e)).find(f=>fs.existsSync(f));if(!src)continue;
 const dest=path.join(EXTRA,'government-'+l.n+'.ogg');cp.execFileSync('ffmpeg',['-y','-v','error','-i',src,'-ac','1','-ar','24000','-c:a','libopus','-b:a','48k',dest]);
 m.lines['government-'+l.n]={speaker:SPEAKER,text:l.text,file:'extra/government-'+l.n+'.ogg',voice:VOICE,voiceId:VOICE_ID,source:'ad-screens-data.js (government ads, '+l.ad+')',note:'The owner\'s words; recorded with ElevenLabs eleven_v4 in the voice the owner chose on 6 Dec 2026.'};n++;}
// keep Zen Zephyr's lines last (tools/audio/zen-import.cjs --check compares the whole file)
const zen=Object.entries(m.lines).filter(([,l])=>l.speaker==='zen-zephyr'),rest=Object.entries(m.lines).filter(([,l])=>l.speaker!=='zen-zephyr');m.lines=Object.fromEntries([...rest,...zen]);
fs.writeFileSync(MANIFEST,JSON.stringify(m,null,1)+'\n');
const have=all.filter(l=>m.lines['government-'+l.n]).length;console.log('Government ads: '+n+' clip(s) imported; '+have+' of '+all.length+' lines now have a recording.');
