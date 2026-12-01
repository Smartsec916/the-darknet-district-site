/* Coastal rail PA. Each announcement comes from the overhead speaker and uses
   the dialogue mixer without taking ownership of a character's conversation. */
(function(root){
 const base=new URL('assets/audio/rail/',document.currentScript.src);
 const stops={'Low Quay Space Port':'space-port','Low Quay':'low-quay','Greenhouse':'greenhouse','Solar Panel Area':'solar','High Quay':'high-quay'};
 const clips=new Map();
 let generation=0,playing=null;
 function stop(){
  generation++;
  if(playing){playing.stop();playing=null;}
 }
 async function say(phase,name,position){
  const slug=stops[name];
  if(!slug)return;
  const place=typeof walkingLocation==='undefined'?null:walkingLocation;
  if(!place)return;
  const audio=root.VoidAudio;
  const text=phase==='departure'?'This train will depart shortly. Stand clear of the doors.':
   phase==='approach'?'We will shortly arrive at '+name+'.':'We have arrived at '+name+'.';
  if(typeof announce==='function')announce(text);
  stop();
  if(!audio?.settings.enabled||!audio.settings.voiceEnabled||!audio.settings.voice)return;
  const bus=audio.bus('voice');if(!bus)return;
  const key=phase==='departure'?phase:phase+'-'+slug,token=generation;
  try{
   if(!clips.has(key))clips.set(key,fetch(new URL(key+'.ogg',base)).then(r=>{
    if(!r.ok)throw Error('Rail recording HTTP '+r.status);return r.arrayBuffer();
   }).then(bytes=>bus.context.decodeAudioData(bytes)).catch(e=>{clips.delete(key);throw e;}));
   const buffer=await clips.get(key);
   if(token!==generation||walkingLocation!==place||!audio.settings.voiceEnabled)return;
   const output=audio.worldOutput(bus.node,position);if(!output)return;
   const voice=bus.context.createBufferSource();voice.buffer=buffer;
   const filter=bus.context.createBiquadFilter();filter.type='highpass';filter.frequency.value=230;
   voice.connect(filter).connect(output.node);playing=voice;
   voice.onended=()=>{if(playing===voice)playing=null;voice.disconnect();filter.disconnect();output.dispose();};
   voice.start();
  }catch(e){console.warn('[rail PA]',e.message);}
 }
 root.VoidRailPA={say,stop};
})(globalThis);
