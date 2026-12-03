/* Recorded foam-hit reactions: decoded once, positional, bounded, and never queued. */
(function(root){
'use strict';
const CLIPS=[{id:'eww',text:'Eww!'},{id:'ahhh',text:'Ahhh!'},{id:'ohhh',text:'Ohhh!'},{id:'oh-my-god',text:'Oh My God!'}];
// Short voiced inhalations: breath noise excites two vowel resonances.
function breath(ctx,duration,pitch,formant,double){
 const rate=ctx.sampleRate,buffer=ctx.createBuffer(1,Math.ceil(rate*duration),rate),out=buffer.getChannelData(0);
 let phase=0,prev=0,low=0,mid=0;
 for(let i=0;i<out.length;i++){
  const t=i/out.length,noise=Math.random()*2-1,air=noise-prev*.75;prev=noise;
  phase+=2*Math.PI*pitch*(.8+.5*Math.sin(t*2.8))/rate;
  const input=.56*air+.24*Math.sin(phase)+.1*Math.sin(2*phase);
  const freq=2*Math.sin(Math.PI*(formant+300*t)/rate);low+=freq*mid;mid+=freq*(input-low-.32*mid);
  const envelope=Math.pow(Math.sin(Math.PI*Math.pow(t,.67)),1.6)*(double?1-.7*Math.exp(-((t-.4)**2)/.005):1);
  out[i]=Math.tanh(mid+air*.12)*envelope*.78;
 }
 return buffer;
}
function create(volume){let context=null,loading=null,bag=[],lastClip=-1,lastGlobal=-Infinity;let gasps=[],gaspQueue=[],lastGasp=-1,gaspAt=-Infinity;const buffers=new Map(),active=new Set(),lastNPC=new Map();const stats={played:0,suppressed:0,failed:0,last:null};
 function load(ctx){if(loading)return loading;context=ctx;gasps=[[.32,255,970,false],[.53,191,720,true],[.42,228,1200,false],[.61,167,880,false]].map(v=>breath(ctx,...v));loading=Promise.all(CLIPS.map(async clip=>{try{const response=await fetch('assets/audio/'+clip.id+'.wav');if(!response.ok)throw Error('audio '+response.status);const original=await ctx.decodeAudioData(await response.arrayBuffer());let first=original.length,last=0,peak=0;for(let c=0;c<original.numberOfChannels;c++){const d=original.getChannelData(c);for(let i=0;i<d.length;i++){const v=Math.abs(d[i]);peak=Math.max(peak,v);if(v>.012){first=Math.min(first,i);last=Math.max(last,i);}}}if(!peak||last<=first)throw Error('silent clip');first=Math.max(0,first-Math.floor(original.sampleRate*.025));last=Math.min(original.length,last+Math.ceil(original.sampleRate*.06));const trimmed=ctx.createBuffer(original.numberOfChannels,last-first,original.sampleRate),gain=Math.min(2,.85/peak);for(let c=0;c<original.numberOfChannels;c++){const src=original.getChannelData(c),dest=trimmed.getChannelData(c);for(let i=0;i<dest.length;i++)dest[i]=src[first+i]*gain;}buffers.set(clip.id,trimmed);}catch{stats.failed++;}})).then(()=>buffers.size);return loading;}
 function choose(){if(!bag.length){bag=[0,1,2,3];for(let i=bag.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]];}if(bag[bag.length-1]===lastClip)[bag[0],bag[3]]=[bag[3],bag[0]];}lastClip=bag.pop();return CLIPS[lastClip];}
 function play(npc,listener,yaw,notice=false){const now=context?.currentTime||0;if(!context||context.state!=='running'||volume()<=0||(notice?!gasps.length:buffers.size!==4)||active.size>=(notice?1:3)||(notice?now-gaspAt<1.2:now-lastGlobal<.18||now-(lastNPC.get(npc.id)??-Infinity)<1.1)){stats.suppressed++;return null;}const p=npc.view.node.position,dx=p.x-listener.x,dz=p.z-listener.z,distance=Math.hypot(dx,dz);if(distance>35)return null;let clip,buffer;
 if(notice){if(!gaspQueue.length){gaspQueue=[0,1,2,3];for(let j=3;j>0;j--){const k=Math.floor(Math.random()*(j+1));[gaspQueue[k],gaspQueue[j]]=[gaspQueue[j],gaspQueue[k]];}if(gaspQueue[3]===lastGasp)[gaspQueue[0],gaspQueue[3]]=[gaspQueue[3],gaspQueue[0]];}
 lastGasp=gaspQueue.pop();buffer=gasps[lastGasp];}else{clip=choose();buffer=buffers.get(clip.id);}
 const source=context.createBufferSource(),gain=context.createGain(),pan=context.createStereoPanner();source.buffer=buffer;source.playbackRate.value=1+((npc.style||0)%5-2)*.025;const length=source.buffer.duration/source.playbackRate.value,level=volume()*.85/(1+distance*.07);gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(level,now+.012);gain.gain.setValueAtTime(level,now+Math.max(.02,length-.04));gain.gain.linearRampToValueAtTime(0,now+length);pan.pan.value=Math.max(-.85,Math.min(.85,(dx*Math.cos(yaw)-dz*Math.sin(yaw))/Math.max(1,distance)));source.connect(gain);gain.connect(pan);pan.connect(context.destination);const entry={source,gain,pan};active.add(entry);source.onended=()=>{active.delete(entry);source.disconnect();gain.disconnect();pan.disconnect();};source.start();if(notice){gaspAt=now;return true;}lastGlobal=now;lastNPC.set(npc.id,now);stats.played++;stats.last=clip.id;return clip.text;}
 function stop(){for(const entry of active){try{entry.source.stop();}catch{}entry.source.disconnect();entry.gain.disconnect();entry.pan.disconnect();}active.clear();lastNPC.clear();lastGlobal=-Infinity;}
 return {load,play,notice:(n,p,y)=>play(n,p,y,true),stop,get status(){return {...stats,ready:buffers.size===4,loaded:buffers.size,active:active.size,clips:CLIPS.map(c=>({...c,duration:buffers.get(c.id)?.duration||0}))};}};
}
root.HotelReactions={create,CLIPS};
})(globalThis);
