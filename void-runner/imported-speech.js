/* Imported dialogue has no transcript-aligned master. Bake compact acoustic
 * poses when audio is assigned. 20 ASCII categories/second fit in the existing
 * immutable audio response and are independent of playback or body animation. */
(function(root){
 const tracks=new Map();
 function remember(hash,sequence){
  if(!/^[a-f0-9]{64}$/.test(hash)||typeof sequence!=='string'||!/^[A-HX]{1,820}$/.test(sequence))return;
  tracks.set(hash,sequence);if(tracks.size>240)tracks.delete(tracks.keys().next().value);
 }
 function bake(buffer){
  const samples=buffer.getChannelData(0),rate=buffer.sampleRate,step=Math.max(1,Math.floor(rate/11025)),fs=rate/step;
  const bands=[350,650,1000,1500,2200,3200].map(f=>2*Math.cos(2*Math.PI*f/fs));
  const frames=[];let max=0;
  for(let t=0;t<buffer.duration;t+=.05){
   let power=0,cross=0,last=0,count=0;const a=new Float64Array(6),b=new Float64Array(6);
   for(let i=Math.floor(t*rate),end=Math.min(samples.length,Math.floor((t+.05)*rate));i<end;i+=step){
    const x=samples[i];power+=x*x;cross+=Number(x*last<0);last=x;count++;
    for(let k=0;k<6;k++){const s=x+bands[k]*a[k]-b[k];b[k]=a[k];a[k]=s;}
   }
   const e=a.map((v,k)=>v*v+b[k]*b[k]-bands[k]*v*b[k]),rms=Math.sqrt(power/Math.max(1,count));
   max=Math.max(max,rms);frames.push({e,rms,z:cross/Math.max(1,count)});
  }
  return frames.map(({e,rms,z})=>{
   if(rms<Math.max(.002,max*.038))return 'X';
   if(z>.34)return 'B';if(z>.23&&rms<max*.42)return 'G';
   if(rms<max*.16)return 'A';
   if(e[0]+e[1]>(e[3]+e[4])*2)return e[0]>e[1]?'F':'E';
   if(e[4]>e[1]*1.4)return 'C';
   return rms>max*.52?'D':'H';
  }).join('');
 }
 function track(sequence,duration){if(!sequence)return null;const cues=[];for(let i=0;i<sequence.length;i++)if(!i||sequence[i]!==sequence[i-1])cues.push([i*5,sequence[i]]);return {duration,cues};}
 const api={bake,remember,sequence:hash=>tracks.get(hash),track};
 if(typeof module==='object'&&module.exports)module.exports=api;else root.VoidImportedSpeech=api;
})(globalThis);
