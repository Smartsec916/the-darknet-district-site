/* The Hardwired and Plug & Play street ads (Low Quay and High Quay; the owner's 36 scripts, 7 Dec 2026), voiced with ElevenLabs eleven_v4 in the six
   library voices listed in ad-screens-data.js CLUB_VOICES (voice ids recorded there and in docs/development/AD_SCREENS.md). The performance tags in the
   owner's scripts ([confident], [short pause] ...) were sent to ElevenLabs as directions and are not spoken; the line shown and registered is the script
   without them (VoidAdData.stripTags).
   Registers one clip per ad in void-runner/assets/audio/voice/extra/manifest.json (speaker = the ad's voice slot, e.g. 'hw-m1'; text = the spoken line;
   file extra/club-<ad id>.ogg), for every clip file that is present. Nothing is generated here: the clips were rendered once and are reused.
   Usage: node tools/audio/quay-clubs-ads-import.cjs --list             print each ad's id, voice slot, ElevenLabs prompt and spoken line
          node tools/audio/quay-clubs-ads-import.cjs --clips <folder>   convert <ad id>.mp3|wav|ogg from the folder into extra/ (needs ffmpeg; loudness
                                                                         normalised to -18 LUFS so no club voice is louder than the other street voices) */
const fs=require('fs'),path=require('path'),cp=require('child_process');
const root=path.join(__dirname,'..','..'),EXTRA=path.join(root,'void-runner','assets','audio','voice','extra'),MANIFEST=path.join(EXTRA,'manifest.json');
const D=require(path.join(root,'void-runner','ad-screens-data.js'));
const ads=D.ADS.filter(a=>a.cat==='hardwired'||a.cat==='plugplay');
const args=process.argv.slice(2);
if(args.includes('--list')){for(const a of ads)console.log(a.id+'  '+a.speaker+'  '+a.prompt+'\n        → '+a.lines[0]);process.exit(0);}
const ci=args.indexOf('--clips'),from=ci>=0?args[ci+1]:null;if(!from){console.error('Usage: --list | --clips <folder>');process.exit(1);}
const m=JSON.parse(fs.readFileSync(MANIFEST,'utf8'));let n=0;
for(const a of ads){const src=['mp3','wav','ogg','m4a'].map(e=>path.join(from,a.id+'.'+e)).find(f=>fs.existsSync(f));if(!src)continue;
 const key='club-'+a.id,dest=path.join(EXTRA,key+'.ogg'),v=D.CLUB_VOICES[a.speaker];
 cp.execFileSync('ffmpeg',['-y','-v','error','-i',src,'-af','loudnorm=I=-18:TP=-2:LRA=9','-ac','1','-ar','24000','-c:a','libopus','-b:a','48k',dest]);
 m.lines[key]={speaker:a.speaker,text:a.lines[0],file:'extra/'+key+'.ogg',voice:v.voice+' (ElevenLabs)',voiceId:v.voiceId,source:'ad-screens-data.js (CLUB_LINES, '+a.id+')',
  prompt:a.prompt,note:'The owner\'s script (7 Dec 2026); recorded once with ElevenLabs eleven_v4, the tags as performance directions only.'};n++;}
// keep Zen Zephyr's lines last (tools/audio/zen-import.cjs --check compares the whole file)
const zen=Object.entries(m.lines).filter(([,l])=>l.speaker==='zen-zephyr'),rest=Object.entries(m.lines).filter(([,l])=>l.speaker!=='zen-zephyr');m.lines=Object.fromEntries([...rest,...zen]);
fs.writeFileSync(MANIFEST,JSON.stringify(m,null,1)+'\n');
const have=ads.filter(a=>m.lines['club-'+a.id]).length;console.log('Club ads: '+n+' clip(s) imported; '+have+' of '+ads.length+' ads now have a recording.');
