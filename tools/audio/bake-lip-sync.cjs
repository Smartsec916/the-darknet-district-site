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
 for(const [file,folder] of [['pixel-neon-dialogue','pixel-neon'],['tacta-iris-dialogue','tacta-iris'],['patch-dialogue','patch']])
  for(const exchange of read(path.join(game,file+'.json')))for(const l of exchange.lines)
   lines.push({...l,file:'extra/'+folder+'/'+l.id+'.mp3'});
 return lines;
}
async function bake(line,bytes,tmp){
 const input=path.resolve(audio,line.file);let source=input;
 if(!bytes.subarray(0,128).includes(Buffer.from('vorbis'))&&!input.endsWith('.wav')){
  source=path.join(tmp,'voice.wav');await run(process.env.FFMPEG||'ffmpeg',['-v','error','-y','-i',input,'-ac','1','-ar','16000',source]);
 }
 const hint=path.join(tmp,'words.txt');fs.writeFileSync(hint,line.text||'');
 const lang=line.language||(/[\u3400-\u9fff]/u.test(line.text)?'zh':'en');
 const {stdout}=await run(process.env.RHUBARB||'rhubarb',['--threads','1','-r',lang==='en'?'pocketSphinx':'phonetic','-f','json','--dialogFile',hint,source]);
 const {mouthCues,metadata}=JSON.parse(stdout);
 return {lang,duration:metadata.duration,cues:mouthCues.map(c=>[Math.round(c.start*100),c.value])};
}
async function main(){
 fs.mkdirSync(dest,{recursive:true});const requested=process.argv.slice(2);
 const jobs=Map.groupBy(list().filter(l=>!requested.length||requested.includes(l.speaker)),l=>l.speaker);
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
     const bytes=fs.readFileSync(path.join(audio,line.file));
     const hash=crypto.createHash('sha256').update(bytes).digest('hex');
     bank[hash]=bank[hash]||old[hash]||await bake(line,bytes,tmp);
    }catch(e){failed++;console.error(speaker,line.file,(e.stderr||e.message).slice(-240));}
   }
   if(Object.keys(bank).length){const staged=file+'.'+process.pid+'.tmp';fs.writeFileSync(staged,JSON.stringify({...old,...bank})+'\n');fs.renameSync(staged,file);}
   console.log(speaker,Object.keys(bank).length,'tracks');
  }}finally{for(const n of ['voice.wav','words.txt'])if(fs.existsSync(path.join(tmp,n)))fs.unlinkSync(path.join(tmp,n));fs.rmdirSync(tmp);}
 }
 await Promise.all(Array.from({length:4},worker));if(failed)process.exitCode=1;
}
module.exports={list};if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1;});
