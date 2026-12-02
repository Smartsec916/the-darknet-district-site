/* Classic worker so the pinned Emscripten build loads in desktop and headset browsers. */
importScripts('vendor/phonemes/engine.js');
let engine;
async function unpack(name){
 const response=await fetch(new URL('vendor/phonemes/'+name,self.location.href));
 if(!response.ok)throw Error('Missing editor recognizer resource '+name);
 const bytes=new Uint8Array(await response.arrayBuffer());
 if(bytes[0]!==31||bytes[1]!==139)return bytes.buffer;
 return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}
async function init(){
 const [wasm,data]=await Promise.all([unpack('engine.wasm.gz'),unpack('acoustic.gz')]);
 const m=await createLipSyncEngineModule({wasmBinary:wasm,getPreloadedPackage:()=>data,print(){},printErr(){}});
 const path='/wasm/res',size=m.lengthBytesUTF8(path)+1,ptr=m._malloc(size);
 try{m.stringToUTF8(path,ptr,size);if(m._lipsyncengine_init(ptr)!==0)throw Error('Could not initialize phonetic recognizer');}finally{m._free(ptr);}
 return m;
}
self.onmessage=async({data:pcm})=>{
 try{
  const m=await (engine??=init()),ptr=m._malloc(pcm.byteLength);
  let result;
  try{m.HEAP16.set(pcm,ptr/2);result=m._lipsyncengine_analyze_pcm16(ptr,pcm.length,16000,0);
   if(!result)throw Error('Phonetic analysis failed');
   const {mouthCues}=JSON.parse(m.UTF8ToString(result));
   if(!Array.isArray(mouthCues)||!mouthCues.length)throw Error('No phoneme timing returned');
   let i=0,sequence='';
   for(let t=0;t<pcm.length;t+=800){const now=(t+400)/16000;while(i<mouthCues.length&&mouthCues[i].end<=now)i++;
    const cue=mouthCues[i];sequence+=cue&&cue.start<=now?cue.value:'X';}
   self.postMessage({sequence});
  }finally{if(result)m._lipsyncengine_free(result);m._free(ptr);}
 }catch(e){self.postMessage({error:e.message});}
};
