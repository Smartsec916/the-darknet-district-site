/** Bake content-addressed facial cues from final recordings. RHUBARB and FFMPEG
 * point to local executables. Optional arguments select speakers. No network. */
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto');
const run=require('node:util').promisify(require('node:child_process').execFile);
const game=path.resolve(__dirname,'../../void-runner'),audio=path.join(game,'assets/audio/voice');
const dest=path.join(audio,'lip-sync'),read=f=>JSON.parse(fs.readFileSync(f,'utf8'));
function list(){
 const lines=[];
 for(const file of ['manifest.json','extra/manifest.json','extra/tea-duo.json']){
  const entries=Object.entries(read(path.join(audio,file)).lines);
  const overlay=new Set(entries.map(([,l])=>l.with?.id).filter(Boolean));
  for(const [id,l] of entries)if(!overlay.has(id)&&l.speaker!=='pilot')lines.push(l);
 }
 for(const [file,folder] of [['pixel-neon-dialogue','pixel-neon'],['tacta-iris-dialogue','tacta-iris'],['patch-dialogue','patch'],['market-dialogue','market'],['monk-invitations','monks'],['cherry-dialogue','cherry']])
  for(const exchange of read(path.join(game,file+'.json')).filter(group=>group.recorded!==false))for(const l of exchange.lines)
   lines.push({...l,file:'extra/'+folder+'/'+l.id+'.mp3'});
 const studio=require('../../void-runner/vr-studio-script.js');
 studio.lines.concat(studio.direction.lines).forEach(({w,text},i)=>{
  lines.push({speaker:['studio-director','studio-one','studio-two'][w],text,file:'extra/studio/'+i+'.mp3'});
 });
 return lines;
}
async function bake(line,bytes,tmp,localInput){
 const input=localInput||path.resolve(audio,line.file);let source=input;
 if(!bytes.subarray(0,128).includes(Buffer.from('vorbis'))&&!input.endsWith('.wav')){
  source=path.join(tmp,'voice.wav');await run(process.env.FFMPEG||'ffmpeg',['-v','error','-y','-i',input,'-ac','1','-ar','16000',source]);
 }
 const hint=path.join(tmp,'words.txt');fs.writeFileSync(hint,line.text||'');
 const lang=line.language||(/[\u3400-\u9fff]/u.test(line.text)?'zh':'en');
 const {stdout}=await run(process.env.RHUBARB||'rhubarb',['--threads','1','-r',lang==='en'?'pocketSphinx':'phonetic','-f','json','--dialogFile',hint,source]);
 const {mouthCues,metadata}=JSON.parse(stdout);
 return {lang,duration:metadata.duration,cues:mouthCues.map(c=>[Math.round(c.start*100),c.value])};
}
const dubFile=path.join(audio,'translations-by-hash.json');
function translationHashes(){
 const hashes={};
 for(const file of ['manifest.json','extra/manifest.json','extra/tea-duo.json']){
  const entries=read(path.join(audio,file)).lines;
  for(const line of Object.values(entries)){const dub=entries[line.with?.id];if(!dub)continue;
   const key=crypto.createHash('sha256').update(fs.readFileSync(path.join(audio,dub.file))).digest('hex');
   hashes[key]=line.speaker;}
 }
 return hashes;
}
function current(){
 if(!fs.existsSync(dubFile)||JSON.stringify(read(dubFile))!==JSON.stringify(translationHashes()))return false;
 const banks=new Map();
 for(const line of list()){
  const id=line.speaker,file=path.join(dest,id+'.json');
  if(!banks.has(id))banks.set(id,fs.existsSync(file)?read(file):{});
  const digest=crypto.createHash('sha256').update(fs.readFileSync(path.join(audio,line.file))).digest('hex');
  if(!banks.get(id)[digest]?.cues?.length)return false;
 }
 return true;
}
async function main(){
 if(process.argv.includes('--check')){if(!current())process.exitCode=1;return;}
 fs.mkdirSync(dest,{recursive:true});fs.writeFileSync(dubFile,JSON.stringify(translationHashes())+"\n");const requested=process.argv.slice(2),sources=list(),dubHashes=translationHashes();
 for(let flag=requested.indexOf('--published');flag>=0;flag=requested.indexOf('--published')){
  const [,snapshot]=requested.splice(flag,2),records=[],effects=new Set();
  function visit(value){
   if(!value||typeof value!=='object')return;
   for(const cue of value.soundCues||[])if(cue.src?.startsWith('imported:'))effects.add(cue.src.slice(9));
   if(/^[a-f0-9]{64}$/.test(value.hash||'')&&typeof value.who==='string'&&typeof value.text==='string'&&value.type)records.push(value);
   for(const [key,child] of Object.entries(value))if(key!=='soundCues')visit(child);
  }
  visit(read(snapshot));
  for(const r of records){if(effects.has(r.hash)||dubHashes[r.hash]||r.who==='pilot'||r.who==='v1-translator')continue;
   if(r.who==='milked-fish'&&!/[\u3400-\u9fff]/u.test(r.text))continue;
   sources.push({speaker:r.who,text:r.text,hash:r.hash});}
 }
 const jobs=Map.groupBy(sources.filter(l=>!requested.length||requested.includes(l.speaker)),l=>l.speaker);
 const queue=[...jobs].sort(([a],[b])=>Number(b==='milked-fish')-Number(a==='milked-fish'));
 let failed=0;
 async function worker(){
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'vr-lip-'));
  try{while(queue.length){
   const [speaker,lines]=queue.shift();
   if(!/^[a-z0-9-]+$/.test(speaker))throw Error('Invalid speaker '+speaker);
   const file=path.join(dest,speaker+'.json'),old=fs.existsSync(file)?read(file):{},bank={};
   for(const line of lines){
    try{
     if(line.hash&&old[line.hash]){bank[line.hash]=old[line.hash];continue;}
     let bytes,localInput;
     if(line.hash){
      const cached=process.env.VOICE_CLIP_CACHE&&path.join(process.env.VOICE_CLIP_CACHE,line.hash);
      if(cached&&fs.existsSync(cached))bytes=fs.readFileSync(cached);
      else{
       const response=await fetch('https://the-darknet-district-site.onrender.com/api/void-runner/voice-clip/'+line.hash,{signal:AbortSignal.timeout(20000)});
       if(!response.ok)throw Error('Published voice HTTP '+response.status);
       bytes=Buffer.from(await response.arrayBuffer());
      }
      if(crypto.createHash('sha256').update(bytes).digest('hex')!==line.hash)throw Error('Published voice checksum mismatch');
      localInput=path.join(tmp,'published.audio');fs.writeFileSync(localInput,bytes);
     }else bytes=fs.readFileSync(path.join(audio,line.file));
     const hash=crypto.createHash('sha256').update(bytes).digest('hex');
     bank[hash]=bank[hash]||old[hash]||await bake(line,bytes,tmp,localInput);
    }catch(e){failed++;console.error(speaker,line.file||line.hash,(e.stderr||e.message).slice(-240));}
   }
   if(Object.keys(bank).length){const staged=file+'.'+process.pid+'.tmp';fs.writeFileSync(staged,JSON.stringify({...old,...bank})+'\n');fs.renameSync(staged,file);}
   console.log(speaker,Object.keys(bank).length,'tracks');
  }}finally{for(const n of ['voice.wav','words.txt','published.audio'])if(fs.existsSync(path.join(tmp,n)))fs.unlinkSync(path.join(tmp,n));fs.rmdirSync(tmp);}
 }
 await Promise.all(Array.from({length:4},worker));if(failed)process.exitCode=1;
}
module.exports={list};if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1;});
