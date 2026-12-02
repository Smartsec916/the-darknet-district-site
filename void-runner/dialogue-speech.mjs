/* Editor-only original-audio analysis. Playback reads the resulting sequence. */
export const version='rhubarb-phonetic-1';
const jobs=new Map(),ready=new Map(),states=new Map();
let queue=Promise.resolve(),worker,idle;
const url=hash=>new URL('speech-cache/'+version+'/'+hash,import.meta.url).href;
function state(hash,status,detail=''){
 states.set(hash,{status,detail});
 if(states.size>500)states.delete(states.keys().next().value);
 dispatchEvent(new CustomEvent('void-dialogue-speech',{detail:{hash,status,detail}}));
}
function accept(hash,sequence){
 if(!/^[A-HX]+$/.test(sequence)||!sequence.length)throw Error('Invalid phonetic timing');
 ready.set(hash,sequence);if(ready.size>256)ready.delete(ready.keys().next().value);
 globalThis.VoidImportedSpeech?.remember(hash,sequence);state(hash,'Lip Sync Ready');return sequence;
}
export async function adopt(hash,sequence){
 accept(hash,sequence);try{await (await caches.open(version)).put(url(hash),new Response(sequence));}catch{}
 return sequence;
}
export async function cached(hash){
 if(ready.has(hash))return ready.get(hash);
 try{const hit=await (await caches.open(version)).match(url(hash));if(hit)return accept(hash,await hit.text());}catch{}
 return null;
}
function reset(){worker?.terminate();worker=null;clearTimeout(idle);}
function analyze(pcm){return new Promise((resolve,reject)=>{
 clearTimeout(idle);
 worker??=new Worker(new URL('./dialogue-phonemes-worker.js',import.meta.url));
 const fail=message=>{clearTimeout(timer);reset();reject(Error(message));};
 const timer=setTimeout(()=>fail('Phonetic recognition timed out'),120000);
 worker.onerror=e=>fail(e.message||'Could not load phonetic recognizer');
 worker.onmessage=({data})=>{if(data.error)return fail(data.error);clearTimeout(timer);idle=setTimeout(reset,15000);resolve(data.sequence);};
 worker.postMessage(pcm,[pcm.buffer]);
});}
async function pcm16(audio){
 const ctx=new OfflineAudioContext(1,Math.max(1,Math.ceil(audio.duration*16000)),16000);
 const source=ctx.createBufferSource();source.buffer=audio;source.connect(ctx.destination);source.start();
 const mono=(await ctx.startRendering()).getChannelData(0);
 return Int16Array.from(mono,n=>Math.round(Math.max(-1,Math.min(1,n))*(n<0?32768:32767)));
}
export function ensure(hash,decoded){
 if(!/^[0-9a-f]{64}$/.test(hash))return Promise.reject(Error('Missing audio checksum'));
 if(jobs.has(hash))return jobs.get(hash);
 const job=(async()=>{
  const hit=await cached(hash);if(hit)return hit;
  state(hash,'Generating Lip Sync');
  const run=async()=>{
   const again=await cached(hash);if(again)return again;
   const audio=await decoded();const restored=await cached(hash);if(restored)return restored;const pcm=await pcm16(audio);let sequence;
   for(let n=0;n<2;n++){try{sequence=await analyze(pcm.slice());break;}catch(e){if(n)throw e;}}
   return adopt(hash,sequence);
  };
  const next=queue.then(()=>navigator.locks?navigator.locks.request(version+hash,run):run());queue=next.catch(()=>{});return next;
 })().catch(e=>{state(hash,'Generation Failed',e.message);throw e;}).finally(()=>jobs.delete(hash));
 jobs.set(hash,job);return job;
}
export function status(hash){return states.get(hash)?.status||'Lip Sync Missing';}
