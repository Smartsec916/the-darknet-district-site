/* Studio 1's local performance audio. All timing uses the dancer's own clock. */
(function(root){
 const supported=new Set(['dance-femalemasturbation','dance-girlmasturbate']);
 const sequence=[0,1,2,4];
 function create(){
  const buffers=new Map(),pending=new Set(),retry=new Map(),controller=new AbortController();
  let until=null,clip=null,index=0,ending=false,playing=null,route=null,gain=null,closed=false;
  function stop(){
   if(playing){playing.onended=null;try{playing.stop();}catch{}playing.disconnect();playing=null;}
  }
  function reset(){stop();route?.dispose();route=null;gain?.disconnect();gain=null;clip=null;until=null;ending=false;index=0;}
  function warm(ctx){
   for(let i=0;i<5;i++){
    if(buffers.has(i)||pending.has(i)||(retry.get(i)||0)>performance.now())continue;
    pending.add(i);
    fetch('void-runner/assets/audio/milked-studio-1/nyx-'+i+'.mp3',{signal:controller.signal}).then(r=>{if(!r.ok)throw Error(r.status);return r.arrayBuffer();})
     .then(bytes=>ctx.decodeAudioData(bytes)).then(buf=>{if(!closed)buffers.set(i,buf);})
     .catch(()=>retry.set(i,performance.now()+10000)).finally(()=>pending.delete(i));
   }
  }
  function play(id,offset,ctx){
   const buf=buffers.get(id);if(!buf||offset>=buf.duration)return false;
   const src=ctx.createBufferSource();src.buffer=buf;src.connect(gain);
   src.onended=()=>{src.disconnect();if(playing===src)playing=null;};src.start(0,offset);playing=src;return true;
  }
  return {update(clock,p){
   const audio=root.VoidAudio,end=p?.requestUntil||p?.rot?.until;
   if(closed||!p?.node||!audio?.settings?.enabled||!audio.settings.voiceEnabled){if(route)reset();return;}
   const bus=audio.bus('voice');if(!bus||bus.context.state!=='running'){if(route)reset();return;}
   warm(bus.context);
   if(!supported.has(p.clip)||!Number.isFinite(end)||end<=clock){if(route)reset();return;}
   if(clip!==p.clip||until!==end){
    reset();route=audio.worldOutput(bus.node,p.node);if(!route)return;
    gain=bus.context.createGain();gain.gain.value=.24;gain.connect(route.node);clip=p.clip;until=end;
   }
   const remaining=end-clock;
   if(remaining<=4.5){
    if(!ending){stop();ending=true;}
    if(!playing)play(3,4.5-remaining,bus.context);
   }else if(!playing&&play(sequence[index],0,bus.context))index=(index+1)%sequence.length;
  },dispose(){closed=true;controller.abort();reset();buffers.clear();}};
 }
 const api={create};if(typeof module==='object'&&module.exports)module.exports=api;else root.VoidMilkedStudioAudio=api;
})(globalThis);
