/* The Darknet District's VR arcade (the owner's brief, 2026-10-27): a reusable simulation framework.
   - Experiences register with VoidVR.register({id,title,description,status,station,options,layout(opts),build(ctx)}).
     Each is a walkable location (the game's own first-person controller, collision and E-interactions), built only
     when launched and disposed on exit.
   - Launch: the terminal's opaque menu → the booth's NPC steps aside → you take the station → the world dissolves into
     digital fragments (a screen-space effect that also hides loading) → the simulation assembles around you.
   - Isolation: nothing inside counts. Saving is paused for the session, and ammunition, credits and inventory are put
     back on exit. A reload during VR resumes at the terminal (story.flags.vrReturn).
   - Exit: the EXIT VR chip, Backspace, Esc (VR menu) or the controller's View button. You return to the terminal. */
(function(){
 const registry=new Map(),order=[];
 let lastToggle=0,session=null,busy=false,overlay=null,menu=null,chip=null,pauseMenu=null,saveBlocked=false;
 const esc=s=>escapeText(String(s??''));
 const N=()=>globalThis.VoidNeoChinatown;
 // Terminal and booth positions, in the District's own plan (neochinatown.js turns them into the world).
 const TERMINAL=[-6.2,36],BOOTHS=[{z:32.4,name:'NEON STRIKE'},{z:39.6,name:'SKYLINE SOCIAL'}];
 function register(exp){if(!registry.has(exp.id))order.push(exp.id);registry.set(exp.id,exp);}
 // ---- Isolation: what a session may never change ----
 function snapshot(){return {ground:{...groundState},power:{...weaponBank}};}
 function restore(runtime){state=VoidSimulationEffects.end()||state;Object.assign(groundState,runtime.ground);Object.assign(weaponBank,runtime.power);}
 const baseSave=save;save=function(...a){if(saveBlocked)return false;return baseSave.apply(this,a);};
 // ---- Room ambience and recorded sound layers. ----
 const audio={ctx:null,master:null,layers:[],timers:new Set(),nodes:new Set(),generation:0};
 function later(fn,ms){const generation=audio.generation,t=setTimeout(()=>{audio.timers.delete(t);if(generation===audio.generation&&audio.master)fn();},ms);audio.timers.add(t);return t;}
 function audioNode(ctx,name){const n=ctx[name]();audio.nodes.add(n);if(name==='createOscillator'||name==='createBufferSource')n.addEventListener('ended',()=>{audio.nodes.delete(n);n.disconnect();},{once:true});return n;}
 function endAudio(source,...nodes){source.addEventListener('ended',()=>{for(const n of nodes){n.disconnect();audio.nodes.delete(n);}},{once:true});}
 let flySample=null;
 async function loadChamberFly(c){
  if(flySample)return;
  try{
   const response=await fetch(MUSIC_DIR+'chamber-fly.mp3');
   if(response.ok)flySample=await c.decodeAudioData(await response.arrayBuffer());
  }catch{} // Keep the quiet synthesized fallback offline.
 }
 // A short, world-space pass. Keep the VR audio context's listener at its default
 // origin and transform the fly into the current camera frame (Web Audio faces -Z).
 function chamberFly(c){
  const scene=globalThis.VoidBabylon?.scene,cam=scene?.activeCamera,origin=cam?.globalPosition;
  if(!origin||document.hidden||globalThis.VoidAudio?.voiceStatus?.active)return;
  const x=origin.x,y=origin.y,z=origin.z,angle=Math.random()*Math.PI*2;
  const cos=Math.cos(angle),sin=Math.sin(angle),side=Math.random()<.5?-1:1;
  const sample=flySample,length=1.6+Math.random()*.68,t=c.currentTime,hz=176+Math.random()*33;
  const wings=audioNode(c,sample?'createBufferSource':'createOscillator'),gain=audioNode(c,'createGain'),pan=audioNode(c,'createPanner');
  if(sample){wings.buffer=sample;wings.playbackRate.value=.92+Math.random()*.15;}
  else wings.type='triangle';
  pan.panningModel='HRTF';pan.distanceModel='inverse';pan.refDistance=.48;pan.rolloffFactor=1.2;
  wings.connect(gain);gain.connect(pan);pan.connect(audio.master);
  gain.gain.setValueAtTime(0,t);
  for(let i=1;i<=48;i++){
   const u=i/48,at=t+length*u;
   if(!sample)wings.frequency.linearRampToValueAtTime(hz*(1.07-.14*u+.044*Math.sin(17*u)+.033*Math.random()),at);
   gain.gain.linearRampToValueAtTime((sample ? .11 : .009)*Math.sin(Math.PI*u),at);
  }
  function move(){
   const u=(c.currentTime-t)/length,view=scene.activeCamera?.getViewMatrix()?.m;
   if(!view||u>=1||document.hidden||globalThis.VoidAudio?.voiceStatus?.active){
    gain.gain.cancelScheduledValues(c.currentTime);gain.gain.setTargetAtTime(0,c.currentTime,.025);return;
   }
   const along=4.6*(u-.5),across=side*(.56+.095*Math.sin(12*u));
   const px=x+cos*along-sin*across,py=y-.14+.21*Math.sin(u*9),pz=z+sin*along+cos*across;
   for(let i=0;i<3;i++){
    const value=px*view[i]+py*view[i+4]+pz*view[i+8]+view[i+12];
    [pan.positionX,pan.positionY,pan.positionZ][i].setTargetAtTime(i===2?-value:value,c.currentTime,.014);
   }
   later(move,25);
  }
  move();endAudio(wings,gain,pan);wings.start(t);wings.stop(t+length);
 }
 function audioStart(spec){audioStop();if(globalThis.VoidAudio?.settings?.enabled===false)return;
  try{const A=globalThis.AudioContext||globalThis.webkitAudioContext;audio.ctx=audio.ctx||new A();const c=audio.ctx;c.resume?.();
   audio.master=audioNode(c,'createGain');audio.master.gain.value=0;audio.master.connect(c.destination);audio.master.gain.linearRampToValueAtTime(.55*(globalThis.VoidAudio?.settings?.volume??1),c.currentTime+2.5);
   if(spec.studio||spec.classroom||spec.chamber){
    // Keep the score below the cast. Route only music through this gain, including the synth pad.
    const bus=audio.musicBus=audioNode(c,'createGain');bus.connect(audio.master);
    const bed=spec.classroom ? .12 : .115,underVoice=spec.classroom ? .025 : .032;
    bus.gain.value=bed;
    let ducked=false;
    const followVoice=()=>{
     const speaking=!!globalThis.VoidAudio?.voiceStatus?.active;
     if(speaking!==ducked){
      ducked=speaking;
      bus.gain.setTargetAtTime(speaking ? underVoice:bed,c.currentTime,speaking ? .04:.45);
     }
     later(followVoice,80);
    };
    followVoice();
   }
   const noise=()=>{const b=c.createBuffer(1,c.sampleRate*2,c.sampleRate),d=b.getChannelData(0);let last=0;for(let i=0;i<d.length;i++){const w=Math.random()*2-1;last=(last+.02*w)/1.02;d[i]=w*.5+last*3;}const s=audioNode(c,'createBufferSource');s.buffer=b;s.loop=true;s.start();return s;};
   const filtered=(type,freq,q,gain)=>{const s=noise(),f=audioNode(c,'createBiquadFilter'),g=audioNode(c,'createGain');f.type=type;f.frequency.value=freq;f.Q.value=q;g.gain.value=gain;s.connect(f);f.connect(g);g.connect(audio.master);audio.layers.push({stop:()=>s.stop(),gain:g});return g;};
   const lfo=(param,rate,depth,base)=>{const o=audioNode(c,'createOscillator'),g=audioNode(c,'createGain');o.frequency.value=rate;g.gain.value=depth;o.connect(g);g.connect(param);param.value=base;o.start();audio.layers.push({stop:()=>o.stop()});};
   const named={};
   if(spec.wind){const g=filtered('bandpass',420,.6,spec.wind);lfo(g.gain,.07,spec.wind*.6,spec.wind);named.wind=g;}
   if(spec.leaves){const g=filtered('highpass',3200,.4,spec.leaves);lfo(g.gain,.13,spec.leaves*.8,spec.leaves*.4);named.leaves=g;}
   if(spec.water)named.water=filtered('bandpass',900,.35,0);
   if(spec.waves){const g=filtered('lowpass',520,.3,spec.waves);lfo(g.gain,.11,spec.waves*.85,spec.waves);named.waves=g;}
   if(spec.hum){const o=audioNode(c,'createOscillator'),g=audioNode(c,'createGain');o.type='sawtooth';o.frequency.value=55;const f=audioNode(c,'createBiquadFilter');f.type='lowpass';f.frequency.value=180;g.gain.value=spec.hum;o.connect(f);f.connect(g);g.connect(audio.master);o.start();audio.layers.push({stop:()=>o.stop()});}
   if(spec.pad)named.pad=pad(spec.pad);
   const chirp=(base,len)=>{const o=audioNode(c,'createOscillator'),g=audioNode(c,'createGain'),t=c.currentTime;o.type='sine';o.frequency.setValueAtTime(base,t);o.frequency.exponentialRampToValueAtTime(base*(1.3+Math.random()*.6),t+len*.5);o.frequency.exponentialRampToValueAtTime(base*.9,t+len);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.05*(named.birdLevel??1),t+.01);g.gain.exponentialRampToValueAtTime(.0005,t+len);o.connect(g);g.connect(audio.master);o.start(t);o.stop(t+len+.05);endAudio(o,g);};
   const schedule=(fn,min,max)=>{const tick=()=>{fn();later(tick,min+Math.random()*(max-min));};later(tick,min);};
   if(spec.chamber){
    loadChamberFly(c);
    function flyVisit(){
     chamberFly(c);
     later(flyVisit,48000+Math.random()*64000);
    }
    later(flyVisit,20000+Math.random()*26000);
    // Low hearth noise, irregular pops, settling beams and a distant parish bell.
    const fire=filtered('lowpass',680,.55,.018);
    lfo(fire.gain,.39,.006,.018);
    function sound(hz,end,level,length,type='sine'){
     const tone=audioNode(c,'createOscillator'),gain=audioNode(c,'createGain'),t=c.currentTime;
     tone.type=type;tone.frequency.setValueAtTime(hz,t);tone.frequency.exponentialRampToValueAtTime(end,t+length);
     gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(level,t+.009);gain.gain.exponentialRampToValueAtTime(.00001,t+length);
     tone.connect(gain);gain.connect(audio.master);tone.start();tone.stop(t+length);endAudio(tone,gain);
    }
    schedule(()=>sound(800+Math.random()*1500,180,.013,.045,'triangle'),340,1550);
    schedule(()=>sound(175+Math.random()*60,115,.014,.64,'triangle'),10500,24600);
    schedule(()=>{for(const f of [392,784,1181])sound(f,f,.006,3.6);},29000,63000);
   }
   if(spec.birds)schedule(()=>{const n=2+Math.floor(Math.random()*4),base=2400+Math.random()*2200;for(let i=0;i<n;i++)later(()=>chirp(base*(1+Math.random()*.15),.09+Math.random()*.08),i*120);},1500,5200);
   if(spec.gulls)schedule(()=>{for(let i=0;i<3;i++)later(()=>chirp(1100+Math.random()*300,.35),i*260);},6000,14000);
   audio.named=named;if(spec.music)setMusic(spec.music,spec.musicLevel);
  }catch(e){console.warn('[VOID VR audio]',e.message);}}
 // A slow chord pad: the suite's music presets.
 const padChords={lounge:[220,277.2,329.6,415.3],velvet:[196,246.9,293.7,369.9],midnight:[174.6,220,261.6,329.6]};
 function pad(preset){const c=audio.ctx,g=audioNode(c,'createGain'),f=audioNode(c,'createBiquadFilter');f.type='lowpass';f.frequency.value=900;g.gain.value=.05;f.connect(g);g.connect(audio.musicBus||audio.master);const osc=(padChords[preset]||padChords.lounge).flatMap(fr=>[0,4].map(d=>{const o=audioNode(c,'createOscillator');o.type='triangle';o.frequency.value=fr;o.detune.value=d;o.connect(f);o.start();return o;}));audio.layers.push({stop:()=>{osc.forEach(o=>o.stop());for(const n of [g,f]){n.disconnect();audio.nodes.delete(n);}},pad:true});return {gain:g,osc};}
 /* Recorded music for a simulation (the owner, 16 Nov 2026): one looped recording under the generated ambience, void-runner/assets/audio/vr/<id>.ogg or .mp3 (LICENSES.md there).
    Fetched when the simulation starts, faded in, faded over when it changes, gone with the rest of the simulation's sound. */
 const MUSIC_DIR='void-runner/assets/audio/vr/',PAD_MUSIC={dusk:'chamber-dusk',wink:'vr-wink',lounge:'vr-lounge',velvet:'vr-sensual',medieval:'vr-siege',bard:'vr-kings-bard'},musicBuffers=new Map();let musicNow=null;
 const siegeSongs=['vr-kings-bard','vr-well','vr-ladder','vr-armor','vr-truce','vr-prayer'];
 let lastBardSong=null;
 async function fetchRoomMusic(id){
  const file=MUSIC_DIR+id+(id===PAD_MUSIC.dusk?'.mp3':'.ogg');
  if(id!==PAD_MUSIC.medieval&&!siegeSongs.includes(id))return fetch(file);
  const {assetUrl}=await import(new URL('void-runner/asset-url.js',document.baseURI).href);
  return fetch(await assetUrl(file));
 }
 function setMusic(id,level=.34){
  if(!audio.ctx||!audio.master)return;if(musicNow&&(musicNow.playlist||musicNow.id)===id)return;const c=audio.ctx;
  if(musicNow){const old=musicNow;musicNow=null;try{old.gain.gain.cancelScheduledValues(c.currentTime);old.gain.gain.setTargetAtTime(0,c.currentTime,.5);}catch{}later(()=>{try{old.src?.stop();}catch{}},2500);}
  if(!id)return;const g=audioNode(c,'createGain'),cur={id,gain:g,src:null},generation=audio.generation;g.gain.value=0;g.connect(audio.musicBus||audio.master);musicNow=cur;
  if(id===siegeSongs[0]){
   // Keep one decoded song at a time. A missing track must not break the cycle.
   const live=()=>generation===audio.generation&&musicNow===cur;
   const remaining=[],failed=new Set();
   const play=async()=>{
    if(!live()||failed.size===siegeSongs.length)return;
    if(!remaining.length)remaining.push(...siegeSongs.filter(song=>!failed.has(song)));
    // Draw without replacement. Keep the previous song out of the first draw of a new round.
    const choices=remaining.length>1?remaining.filter(song=>song!==lastBardSong):remaining;
    const track=choices[Math.floor(Math.random()*choices.length)];
    remaining.splice(remaining.indexOf(track),1);
    try{
     const response=await fetchRoomMusic(track);
     if(!response.ok)throw Error(String(response.status));
     const data=await response.arrayBuffer();
     if(!live())return;
     const buffer=await c.decodeAudioData(data);
     if(!live())return;
     const src=audioNode(c,'createBufferSource');
     cur.src=src;cur.id=track;src.buffer=buffer;src.connect(g);
     src.onended=()=>{if(live()){cur.src=null;play();}};
     src.start();lastBardSong=track;failed.clear();g.gain.setTargetAtTime(level,c.currentTime,.25);
    }catch(error){console.warn('[VOID VR music]',track,error.message);failed.add(track);play();}
   };
   cur.playlist=id;
   audio.layers.push({stop:()=>cur.src?.stop(),music:true});
   play();return;
  }
  const start=b=>{if(generation!==audio.generation||musicNow!==cur||!b)return;const s=audioNode(c,'createBufferSource');s.buffer=b;s.loop=true;s.connect(g);s.start();cur.src=s;g.gain.setTargetAtTime(level,c.currentTime,1.2);audio.layers.push({stop:()=>{try{s.stop();}catch{}},music:true});};
  const key=id,have=musicBuffers.get(key);if(have&&have.ctx===c){start(have.buffer);return;}
  fetchRoomMusic(id).then(r=>r.ok?r.arrayBuffer():Promise.reject(Error(String(r.status)))).then(b=>c.decodeAudioData(b)).then(buffer=>{musicBuffers.set(key,{ctx:c,buffer});start(buffer);}).catch(e=>console.warn('[VOID VR music]',id,e.message));}
 // The suite's music setting: Lounge and Velvet are recordings; Midnight is the generated chord pad it always was; Off is silence.
 function setPad(preset){if(!audio.ctx)return;for(const l of audio.layers.filter(l=>l.pad)){l.stop();l.dead=true;}audio.layers=audio.layers.filter(l=>!l.dead);const rec=PAD_MUSIC[preset];setMusic(rec||null,preset==='dusk' ? .58 : .4);if(preset&&preset!=='off'&&!rec)audio.named.pad=pad(preset);}
 function audioLevel(name,v,ramp=.4){const g=audio.named?.[name],node=g?.gain instanceof AudioParam?g:g?.gain;if(node&&audio.ctx)node.gain.linearRampToValueAtTime(v,audio.ctx.currentTime+ramp);}
 // Short, cached, mono Foley clips. Each layer has a start, decay, pitch sweep and gain.
 // Negative frequencies select filtered noise (air, wood, stone).
 const siegeClips=new Map();
 const siegeLayers={
  swing:[[0,.29,-380,-3900,.42],[.035,.19,470,115,.075]],
  bow:[[0,.15,335,86,.27],[0,.085,-8500,-1100,.32],[.04,.21,-530,-3400,.2]],
  swordBlock:[[0,.065,-9600,-1200,.65],[0,.24,174,88,.33],[.004,.53,961,952,.17],[.004,.39,1471,1453,.13],[.006,.27,2530,2511,.09]],
  arrowBlock:[[0,.04,-11200,-740,.6],[0,.18,245,103,.36],[.012,.22,621,507,.14],[.04,.14,339,202,.11]],
  wound:[[0,.13,-2700,-190,.53],[0,.25,146,48,.38],[.04,.14,260,75,.12]],
  death:[[0,.48,-2600,-180,.52],[0,.72,130,43,.37],[.11,.47,293,277,.13],[.36,.79,196,147,.18],[.53,.62,98,74,.23]],
  heartbeat:[[0,.16,99,49,.35],[.2,.15,87,50,.26]],
  launch:[[0,.18,140,47,.41],[0,.16,-6500,-390,.45],[.08,.49,-390,-1700,.33]],
  rubble:[[0,.48,104,37,.37],[0,.63,-3900,-180,.56],[.09,.25,-5600,-390,.32],[.22,.33,-3900,-570,.29]],
  strike:[[0,.08,-7400,-430,.53],[.01,.2,202,65,.29],[.01,.26,722,694,.1]]
 };
 function siegeSound(id){
  const c=audio.ctx,layers=siegeLayers[id];
  if(!c||!audio.master||!layers||globalThis.VoidAudio?.settings?.enabled===false)return;
  let buffer=siegeClips.get(id);
  if(!buffer){
   const rate=c.sampleRate;
   buffer=c.createBuffer(1,Math.ceil(rate*Math.max(...layers.map(([at,len])=>at+len))),rate);
   const samples=buffer.getChannelData(0);
   for(const [at,len,from,to,level] of layers){
    let phase=0,filtered=0;
    for(let j=0;j<rate*len;j++){
     const t=j/(rate*len),freq=from+(to-from)*t;
     phase+=2*Math.PI*freq/rate;
     const wave=from>0?Math.sin(phase):(filtered+=(Math.random()*2-1-filtered)*(1-Math.exp(2*Math.PI*freq/rate)));
     const env=id==='swing'?Math.sin(Math.PI*t)**2:Math.min(1,j/(rate*.002))*(1-t)**3;
     samples[Math.floor(at*rate)+j]+=wave*level*env;
    }
   }
   siegeClips.set(id,buffer);
  }
  const source=audioNode(c,'createBufferSource');
  source.buffer=buffer;source.playbackRate.value=.96+Math.random()*.08;
  source.connect(audio.master);source.start();
 }
 function sfx(freq,len,type='square',vol=.06){if(!audio.ctx||!audio.master)return;const c=audio.ctx,o=audioNode(c,'createOscillator'),g=audioNode(c,'createGain'),t=c.currentTime;o.type=type;o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(Math.max(40,freq*.4),t+len);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0005,t+len);o.connect(g);g.connect(audio.master);o.start(t);o.stop(t+len+.02);endAudio(o,g);}
 function audioStop(){audio.generation++;musicNow=null;for(const t of audio.timers)clearTimeout(t);audio.timers.clear();for(const l of audio.layers)try{l.stop();}catch{}audio.layers=[];try{audio.master?.disconnect();}catch{}audio.master=null;audio.musicBus=null;audio.named={};for(const n of audio.nodes)try{n.disconnect();}catch{}audio.nodes.clear();}
 // ---- Digital transition: the frame breaks into glowing cells, a data void, then the new world assembles ----
 function makeOverlay(){overlay=document.createElement('canvas');overlay.id='vr-transition';overlay.width=innerWidth;overlay.height=innerHeight;document.body.append(overlay);return overlay;}
 function transition(dir,title,wait){return new Promise(resolve=>{
  const o=overlay||makeOverlay(),g=o.getContext('2d'),W2=o.width=innerWidth,H2=o.height=innerHeight,cell=Math.max(18,Math.round(W2/56)),cols=Math.ceil(W2/cell),rows=Math.ceil(H2/cell);
  const snap=document.createElement('canvas');snap.width=W2;snap.height=H2;const copy=()=>{try{snap.getContext('2d').drawImage(canvas,0,0,W2,H2);}catch{}};copy();
  const delays=Array.from({length:cols*rows},(_,i)=>{const x=i%cols,y=Math.floor(i/cols),d=Math.hypot(x/cols-.5,y/rows-.5);return d*.9+Math.random()*.35;});
  const streams=Array.from({length:Math.ceil(cols/2)},(_,i)=>({x:i*cell*2+Math.random()*cell,y:Math.random()*H2,v:120+Math.random()*260}));
  let start=performance.now(),waitDone=!wait,minHold=dir==='hold'?600:0;if(wait)Promise.resolve(wait).then(()=>waitDone=true,()=>waitDone=true);
  const reduced=typeof reducedMotion!=='undefined'&&reducedMotion,dur=reduced?.45:1.25;
  function frame(now){const t=(now-start)/1000;g.fillStyle='#02060a';g.fillRect(0,0,W2,H2);
   // The void: a cyan grid, falling data and a scan line.
   g.strokeStyle='rgba(95,242,255,.12)';g.lineWidth=1;for(let x=0;x<W2;x+=cell*2){g.beginPath();g.moveTo(x,0);g.lineTo(x,H2);g.stroke();}for(let y=0;y<H2;y+=cell*2){g.beginPath();g.moveTo(0,y);g.lineTo(W2,y);g.stroke();}
   g.font=Math.round(cell*.62)+'px Consolas,monospace';for(const s of streams){s.y=(s.y+s.v/60)%(H2+60);for(let k=0;k<8;k++){g.fillStyle='rgba(95,242,255,'+(.5-k*.06)+')';g.fillText(Math.random()<.5?'0':'1',s.x,s.y-k*cell*.7);}}
   const scan=(t*.8%1)*H2;g.fillStyle='rgba(95,242,255,.25)';g.fillRect(0,scan,W2,2);
   if(dir==='in')copy();
   if(dir!=='hold'&&!reduced){for(let i=0;i<delays.length;i++){const x=(i%cols)*cell,y=Math.floor(i/cols)*cell;let k=Math.min(1,Math.max(0,(t-delays[i]*dur*.7)/(dur*.35)));if(dir==='in')k=1-k;
     if(k>=1)continue;const s=1-k,lift=k*cell*1.6;g.globalAlpha=1-k*.85;g.drawImage(snap,x,y,cell,cell,x+cell*(1-s)/2,y+cell*(1-s)/2-lift,cell*s,cell*s);g.globalAlpha=1;if(k>0){g.strokeStyle='rgba(95,242,255,'+(1-k)+')';g.strokeRect(x+cell*(1-s)/2,y+cell*(1-s)/2-lift,cell*s,cell*s);}}}
   else if(dir!=='hold'){const a=dir==='in'?Math.min(1,t/dur):1-Math.min(1,t/dur);g.globalAlpha=a;g.drawImage(snap,0,0);g.globalAlpha=1;}
   g.fillStyle='#5ff2ff';g.font='bold 15px Consolas,monospace';g.textAlign='center';g.fillText(dir==='in'?'SIMULATION ONLINE':dir==='hold'?'INITIALIZING · '+title:'DISCONNECTING · '+title,W2/2,H2-48,W2-40);g.textAlign='left';
   const done=dir==='hold'?waitDone&&t*1000>=minHold:t>=dur+(reduced?0:.25);
   if(!done&&t<45)requestAnimationFrame(frame);else{if(dir==='in'){o.remove();overlay=null;}resolve(waitDone);}}
  requestAnimationFrame(frame);});}
 // ---- Terminal menu (opaque) ----
 function openMenu(){if(busy||session||menu)return;mode='vr-menu';clearInput();walkingKeys?.clear?.();document.exitPointerLock?.();
  menu=document.createElement('section');menu.id='vr-menu';menu.setAttribute('role','dialog');menu.setAttribute('aria-label','VR experiences');document.body.append(menu);shareNote='';renderMenu();refreshList();clearInterval(listTimer);listTimer=setInterval(()=>{if(!menu){clearInterval(listTimer);listTimer=0;return;}refreshList();},4000);}
 let menuPage={view:'list'};
 // ---- Shared sessions (other players in the same simulation). The hub decides everything: who may enter, what is listed. See docs/development/VR_SESSIONS.md. ----
 let shareType='solo',publicList=[],listTimer=0,shareNote='';
 const RP=()=>globalThis.VoidRemotePlayers,online=()=>!!RP()?.vrAvailable;
 const codeText=c=>c?String(c).replace(/^(.{4})(.{4})$/,'$1-$2'):'';
 function experienceTitle(exp,opts){
  const room=exp.picker?.destinations?.find(d=>d.id===(opts?.environment||'apartment'));
  return room&&room.group===exp.picker.homeGroup?exp.title+' · '+room.label:room?.label||exp.title;
 }
 function listedTitle(s){
  let opts;
  try{opts=JSON.parse(s.opts||'{}');}catch{}
  return experienceTitle(registry.get(s.exp),opts);
 }
 function sessionRows(){const rows=publicList.filter(s=>registry.get(s.exp)?.shared&&registry.get(s.exp).status==='ready');
  return rows.length?rows.map(s=>s.teams?'<li><span><b>Castle Siege</b> · '+esc(s.host)+'</span>'+['attack','defend'].map((side,i)=>'<button type="button" data-vr="join:'+esc(s.id)+':'+side+'" '+(s.teams[i]>=2?'disabled':'')+'>'+side.toUpperCase()+' '+s.teams[i]+'/2</button>').join('')+'</li>':'<li><span><b>'+esc(listedTitle(s))+'</b> · host '+esc(s.host||'a player')+' · '+(+s.count||0)+'/'+(+s.cap||0)+' players</span>'+(s.count<s.cap?'<button type="button" data-vr="join:'+esc(s.id)+'">JOIN</button>':'<em>FULL</em>')+'</li>').join(''):'<li><span>No public session is open right now. Open one below and others can join you.</span></li>';}
 function shareBar(){
  if(!online())return '<div class="vr-share"><b>SHARED SESSIONS</b><p>You are playing solo, so every simulation starts on your own. Sign in with a District handle and a saved character to play with others.</p></div>';
  const pick=(id,label)=>'<button type="button" data-vr="share:'+id+'" aria-pressed="'+(shareType===id)+'">'+label+'</button>';
  return '<div class="vr-share"><b>SHARED SESSIONS</b><ul id="vr-sessions">'+sessionRows()+'</ul><div class="vr-share-row"><button type="button" data-vr="quick">QUICK JOIN</button><label for="vr-code">Private code</label><input id="vr-code" maxlength="9" autocomplete="off" spellcheck="false" placeholder="ABCD-EFGH"><select id="vr-side" aria-label="Castle Siege team"><option value="">Any side</option><option value="attack">Attack</option><option value="defend">Defend</option></select><button type="button" data-vr="code">JOIN WITH CODE</button></div>'
   +'<div class="vr-share-row"><span>When you launch:</span>'+pick('solo','ON MY OWN')+pick('public','PUBLIC SESSION')+pick('private','PRIVATE SESSION')+'</div><p>'+(shareType==='public'?'Public: listed here, anyone in the District may join.':shareType==='private'?'Private: never listed. Only players you give the code to can enter.':'On your own: nobody can join.')+(shareNote?' <strong>'+esc(shareNote)+'</strong>':'')+'</p></div>';}
 async function refreshList(){if(!menu||menuPage.view!=='list'||!online())return;const list=await RP().vrList();if(!list||!menu||menuPage.view!=='list')return;publicList=list;const el=menu.querySelector('#vr-sessions'),html=sessionRows();if(el&&el.dataset.sig!==html){el.dataset.sig=html;el.innerHTML=html;}}   // redrawn only when something changed, so a button is never replaced under the cursor
 async function joinShared(target){if(busy||session)return false;const rp=RP();if(!online()){shareNote='You are not online.';renderMenu();return false;}
  let s;try{s=await rp.vrJoin(target);}catch(e){shareNote=e.message;renderMenu();return false;}
  const exp=s&&registry.get(s.exp);let opts={};try{opts=JSON.parse(s.opts||'{}');}catch{}if(exp?.fromShare)opts=exp.fromShare(opts);
  if(s?.siege)opts.environment=s.siege.slots.indexOf(rp.me)<2?'siege-attacker':'siege';
  if(!exp||!exp.shared||exp.status!=='ready'||(exp.validate&&!exp.validate(opts))){rp.vrLeave();shareNote='That session cannot be opened in this version of the game.';renderMenu();return false;}
  shareNote='';return launch(exp.id,opts,{joined:s});}
 // Experiences marked listed:false (the Combat Simulator, for now) keep their code but are not offered.
 const listed=()=>order.map(id=>registry.get(id)).filter(e=>e.listed!==false);
 function arcadeCards(){
  const cards=[];
  for(const e of listed()){
   if(!menuPage.group)cards.push(e);
   const seen=new Set();
   for(let d of e.picker?.destinations||[]){
    if(menuPage.group){
     if(e.id!==menuPage.id||d.group?.id!==menuPage.group.id)continue;
    }else if(d.group){
     if(d.group===e.picker.homeGroup||seen.has(d.group.id))continue;
     seen.add(d.group.id);d=d.group;
    }
    cards.push({...e,id:e.id+':'+d.id,title:d.label,description:d.description,preview:d.preview,picker:d.launchOptions?null:e.picker});
   }
  }
  return cards;
 }
 function renderMenu(){if(!menu)return;const exps=arcadeCards();
  menu.dataset.view=menuPage.view;
  if(menuPage.view!=='pick')menu.scrollTop=0;
  if(menuPage.view==='pick')return renderPicker();
  if(menuPage.view==='list'||menuPage.group)menu.innerHTML=(menuPage.group?
   '<div class="vr-head"><b>'+esc(menuPage.group.label.toUpperCase())+'</b><span>'+esc(menuPage.group.description)+'</span><button type="button" data-vr="back">← BACK</button><button type="button" data-vr="close">CLOSE</button></div>':'<div class="vr-head"><b>DARKNET DISTRICT · VR ARCADE</b><span>Choose a simulation. Nothing inside counts out here: no credits, ammunition or injuries carry over.</span><button type="button" data-vr="close">CLOSE · ESC</button></div>'+shareBar())+'<div class="vr-grid">'+
   exps.map(e=>'<article class="vr-card'+(e.status!=='ready'?' vr-soon':'')+'">'+(e.preview?'<img alt="" src="'+esc(e.preview)+'">':'<div class="vr-preview" style="background:'+esc(e.tint||'#0b2a31')+'"></div>')+'<h2>'+esc(e.title)+'</h2><p>'+esc(e.description)+'</p>'+
    (e.status==='ready'?'<button type="button" data-vr="pick:'+esc(e.id)+'">'+(e.options||e.picker?'CHOOSE →':!e.shared||!online()||shareType==='solo'?'LAUNCH →':shareType==='public'?'OPEN PUBLIC SESSION →':'OPEN PRIVATE SESSION →')+'</button>':'<p class="vr-tag">IN DEVELOPMENT · NOT YET PLAYABLE</p>')+'</article>').join('')+'</div>';
  else{const e=registry.get(menuPage.id),opt=e.options;
   menu.innerHTML='<div class="vr-head"><b>'+esc(e.title.toUpperCase())+'</b><span>'+esc(opt.prompt)+'</span><button type="button" data-vr="back">← BACK</button></div><div class="vr-grid">'+
    opt.choices.map(c=>'<article class="vr-card">'+(c.preview?'<img alt="" src="'+esc(c.preview)+'">':'')+'<h2>'+esc(c.label)+'</h2><p>'+esc(c.description||'')+'</p><button type="button" data-vr="launch:'+esc(e.id)+':'+esc(c.id)+'">LAUNCH →</button></article>').join('')+'</div>';}
  menu.querySelector('button')?.focus();}
 // A step-by-step picker (apartment: category, then a companion gallery). Each step's choices come
 // from the experience; a final step is chosen, then confirmed. Unusable choices show why and can't be picked.
 // A choice with `previews` shows them side by side (a gallery, a room for two); with initial() a final step starts
 // from the last choice.
 function lastPickerStep(e){return e.picker.steps.length-(menuPage.destination?2:1);}
 function renderPicker(){const e=registry.get(menuPage.id),steps=e.picker.steps,i=menuPage.step,step=steps[i],last=i===lastPickerStep(e),choices=step.choices(menuPage.picks);
  if(menuPage.selected===null&&step.initial)menuPage.selected=step.initial(menuPage.picks)||'';
  const picked=[].concat(menuPage.selected||[]).filter(id=>choices.some(c=>c.id===id&&c.usable!==false)),sel=picked.length?picked:null,on=id=>picked.includes(id);
  const card=c=>'<article class="vr-card vr-choice'+(c.usable===false?' vr-soon':'')+(on(c.id)?' vr-selected':'')+'" data-choice="'+esc(c.id)+'">'+
   (c.previews?.length?'<div class="vr-preview vr-mosaic" style="background:'+esc(c.tint||'#0b2a31')+'">'+c.previews.map(p=>'<img alt="" src="'+esc(p)+'" onerror="this.remove()">').join('')+'</div>':
    c.preview?'<img alt="" src="'+esc(c.preview)+'" onerror="this.replaceWith(Object.assign(document.createElement(\'div\'),{className:\'vr-preview\'}))">':'<div class="vr-preview" style="background:'+esc(c.tint||'#0b2a31')+'"></div>')+
   '<h2>'+esc(c.label)+(on(c.id)?' <span class="vr-check">✓ SELECTED</span>':'')+'</h2><p>'+esc(c.description||'')+'</p>'+
   (c.usable===false?'<p class="vr-tag">'+esc(c.reason||'Not available.')+'</p>':'<button type="button" data-vr="choose:'+esc(c.id)+'">'+(last?(on(c.id)?'SELECTED':'SELECT'):'NEXT →')+'</button>')+'</article>';
  menu.innerHTML='<div class="vr-head"><b>'+esc((menuPage.destination?.label||e.title).toUpperCase())+' · '+esc(step.title||'')+'</b><span>'+esc(step.prompt)+'</span><button type="button" data-vr="back">← BACK</button><button type="button" data-vr="close">CLOSE</button></div>'+
   (choices.length?'<div class="vr-grid">'+choices.map(card).join('')+'</div>':'<p class="vr-empty">No companions are available in this category yet.</p>')+
   (last?'<div class="vr-confirm"><button type="button" data-vr="confirm"'+(sel?'':' disabled')+'>'+(sel?(step.confirmLabel?esc(step.confirmLabel)+' · ':'ENTER VR WITH ')+esc(picked.map(id=>(choices.find(c=>c.id===id)||{}).label||'').join(' & ')).toUpperCase()+' →':'SELECT A COMPANION')+'</button></div>':'');
  (menu.querySelector('[data-vr="confirm"]:not([disabled])')||menu.querySelector('.vr-selected button')||menu.querySelector('[data-vr^="choose:"]')||menu.querySelector('button'))?.focus();}
 function openPicker(e,destination=null){menuPage={view:'pick',id:e.id,destination,step:0,picks:[],selected:null};renderMenu();Promise.resolve(e.picker.prepare?.()).then(()=>{if(menu&&menuPage.view==='pick')renderMenu();});}
 function menuBack(){
  const {view,id,destination}=menuPage;
  if(view==='list')return closeMenu();
  if(view==='pick'&&menuPage.step>0){
   menuPage.step--;menuPage.picks.pop();menuPage.selected=null;
  }else menuPage=destination?.group?{view:'group',id,group:destination.group}:{view:'list'};
  renderMenu();
 }
 function closeMenu(){if(!menu)return;menu.remove();menu=null;menuPage={view:'list'};if(mode==='vr-menu')resumeWalking();}
 document.addEventListener('click',e=>{const b=e.target.closest('[data-vr]');if(!b)return;const a=b.dataset.vr;e.stopPropagation();
  if(a==='close')return closeMenu();
  if(a.startsWith('share:')){shareType=['public','private'].includes(a.slice(6))?a.slice(6):'solo';shareNote='';return renderMenu();}
  if(a.startsWith('join:'))return joinShared({id:a.split(':')[1],side:a.split(':')[2]});
  if(a==='code'){const v=(menu?.querySelector('#vr-code')?.value||'').trim();if(v)joinShared({code:v,side:menu.querySelector('#vr-side')?.value});return;}
  if(a==='quick'){RP()?.vrList().then(list=>{const s=(list||[]).find(x=>x.count<x.cap&&registry.get(x.exp)?.shared&&registry.get(x.exp).status==='ready');if(s)joinShared({id:s.id});else{shareNote='No public session is open. Choose PUBLIC SESSION and launch one: others can then join you.';renderMenu();}});return;}
  if(a==='back')return menuBack();
  if(a.startsWith('pick:')){const [,expId,roomId]=a.split(':');const exp=registry.get(expId);if(!exp||exp.listed===false)return;
   const group=roomId?exp.picker?.destinations?.find(d=>d.group?.id===roomId)?.group:exp.picker?.homeGroup;
   if(group){menuPage={view:'group',id:exp.id,group};return renderMenu();}
   const destination=exp.picker?.destinations?.find(d=>d.id===roomId);if(roomId&&!destination)return;
   if(destination?.launchOptions)return launch(exp.id,{...destination.launchOptions});
   if(exp.picker)return openPicker(exp,destination);if(exp.options){menuPage={view:'options',id:exp.id};return renderMenu();}return launch(exp.id,{});}
  if(a.startsWith('choose:')&&menuPage.view==='pick'){const id=a.slice(7),e=registry.get(menuPage.id),step=e.picker.steps[menuPage.step],c=step.choices(menuPage.picks).find(x=>x.id===id);if(!c||c.usable===false)return;
   if(menuPage.step<lastPickerStep(e)){menuPage.picks.push(id);menuPage.step++;menuPage.selected=null;}else menuPage.selected=step.select?step.select(menuPage.selected,id):id;return renderMenu();}
  if(a==='confirm'&&menuPage.view==='pick'&&[].concat(menuPage.selected||[]).length){const e=registry.get(menuPage.id);const picks=[...menuPage.picks,menuPage.selected];if(menuPage.destination)picks.push(menuPage.destination.id);return launch(e.id,e.picker.options(picks));}
  if(a.startsWith('launch:')){const [,id,choice]=a.split(':');return launch(id,{choice});}
  if(a==='exit')return exit();if(a==='resume')return closePause();
  if(a.startsWith('opt:')){const [,key,val]=a.split(':');session?.world?.setOption?.(key,val);session.settings[key]=val;return renderPause();}},true);
 // ---- Launch ----
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 async function launch(id,opts,share){
  const exp=registry.get(id);if(!exp||exp.status!=='ready'||busy||session||!walker||walkingLocation?.id!=='neochinatown')return false;if(exp.listed===false&&!opts?.allowHidden)return false;
  // A picked option that can't load (missing or incompatible model) is refused here, before anything changes.
  if(exp.validate&&!exp.validate(opts||{})){announce('That choice is not available right now.');return false;}
  busy=true;
  // Tell the hub before anything changes on screen. Playing alone is a private session of one, so the player is not left standing in the District for others.
  let hubSession=share?.joined||null,type=share?.joined?(share.joined.private?'private':'public'):exp.shared?shareType:'solo';
  if(id==='suite'&&globalThis.VoidVRCompanions?.party(opts).some(e=>e.localDraft)){type='solo';hubSession=null;}
  if(!hubSession&&online()){try{hubSession=await RP().vrCreate(id,exp.shared&&type!=='solo'?(exp.shareOpts?exp.shareOpts(opts):opts):{},type!=='public');}catch(e){type='solo';if(exp.shared&&shareType!=='solo')announce(e.message+' Starting on your own.');}}
  if(!hubSession)type='solo';
  menu?.remove();menu=null;menuPage={view:'list'};mode='vr-transition';clearInput();walkingKeys?.clear?.();document.exitPointerLock?.();
  const booth=exp.station??1,b=BOOTHS[booth],n=N();
  // The booth's player steps aside; you take the station and face the rig.
  n?.booths?.stepAside(booth);
  const from={x:walker.x,z:walker.z,yaw:walker.yaw},[bx,bz]=n.toWorld(-12.6,b.z);
  for(let i=0;i<=36;i++){const k=i/36,e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;walker.x=from.x+(bx-from.x)*e;walker.z=from.z+(bz-from.z)*e;walker.yaw=from.yaw+((Math.atan2(bx-from.x,bz-from.z)-from.yaw+Math.PI*3)%(Math.PI*2)-Math.PI)*Math.min(1,e*1.6);await wait(30);}
  const raw=snapshot();state.story.flags.vrReturn=true;baseSave();const simulation=VoidSimulationEffects.begin(state);state=simulation.state;saveBlocked=true;
  const title=experienceTitle(exp,opts);
  session={id,exp,title,opts,raw,booth,share:type,settings:{...exp.defaults,...exp.visitDefaults?.(opts)},world:null,ammo:{ammo:12,reserve:999}};
  // A simulation that needs a sidearm lends one (the snapshot puts the real kit back on exit).
  if(exp.weapon&&!state.progression.personal.weapon)state.progression.personal.weapon='ward-pistol';
  try{audioStart({});
  await transition('out',title.toUpperCase());
  const def=exp.layout(opts);def.vr=id;def.kind='vr';
  const loading=VoidBabylon.prepareRoom(def);let ok=true;
  try{await transition('hold',title.toUpperCase(),loading);await loading;}catch(e){ok=false;console.error('[VOID VR load]',e);}
  if(!ok){await recover('That simulation could not load. You are back at the terminal.');return false;}
  walker={x:def.spawn[0],y:def.spawn[1],z:def.spawn[2],yaw:def.yaw||0,pitch:0};walkingLocation=def;resumeWalking();document.body.classList.add('vr-session');
  audioStart(exp.ambience?.(opts)||{});for(const [key,val] of Object.entries(session.settings))session.world?.setOption?.(key,val);session.world?.onEnter?.();showChip();
  await transition('in',title.toUpperCase());busy=false;
  announce(session?.world?.field?.openingMessage || title+' · Esc for the VR menu · Backspace to exit');return true;
  }catch(error){console.error('[VOID VR session]',error);await recover('That simulation could not load. You are back at the terminal.');return false;}
 }
 // ---- Exit: back to the terminal, everything as it was ----
 async function exit(){
  if(!session||busy)return false;busy=true;closePause(true);hideChip();mode='vr-transition';clearInput();walkingKeys?.clear?.();document.exitPointerLock?.();
  const title=session.title.toUpperCase();try{session.world?.onExit?.();await transition('out',title);}finally{audioStop();try{await back();}finally{busy=false;}}return true;}
 async function back(){RP()?.vrLeave?.();document.body.classList.remove('vr-session');const s=session;restore(s.raw);session=null;saveBlocked=false;delete state.story.flags.vrReturn;walkingLocation=walker=null;
  const loading=enterWalking(globalThis.VoidDistrictArea?VoidDistrictArea.keyFor(state):'sacramento');await transition('hold','THE DARKNET DISTRICT',loading);atTerminal();baseSave();await transition('in','THE DARKNET DISTRICT');}
 async function recover(message){RP()?.vrLeave?.();document.body.classList.remove('vr-session');audioStop();hideChip();const s=session;if(s){restore(s.raw);session=null;}saveBlocked=false;delete state.story.flags.vrReturn;walkingLocation=walker=null;
  try{await enterWalking(globalThis.VoidDistrictArea?VoidDistrictArea.keyFor(state):'sacramento');atTerminal();baseSave();}catch{}overlay?.remove();overlay=null;busy=false;announce(message);}
 function atTerminal(){const n=N();if(!walker||!n)return;const [x,z]=n.toWorld(TERMINAL[0]+1.2,TERMINAL[1]);walker.x=x;walker.z=z;const [bx,bz]=n.toWorld(-12.6,36);walker.yaw=Math.atan2(bx-x,bz-z);walker.pitch=0;resumeWalking();}
 // A reload during VR: the save is the one from before the session, so put the player back at the terminal.
 const vrEnter=enterWalking;enterWalking=async function(id,options){const r=await vrEnter(id,options);if(!session&&!busy&&state?.story?.flags?.vrReturn&&walkingLocation?.id==='neochinatown'){delete state.story.flags.vrReturn;atTerminal();baseSave();announce('You take off the VR headset at the arcade terminal.');}return r;};
 // ---- In-session UI: the EXIT VR chip and the VR menu (Esc) ----
 function showChip(){hideChip();chip=document.createElement('div');chip.id='vr-chip';chip.innerHTML='<span>VR · '+esc(session.title.toUpperCase())+'</span><span id="vr-share-info"></span><button type="button" data-vr="exit">EXIT VR · BACKSPACE</button>';document.body.append(chip);
  const info=chip.querySelector('#vr-share-info'),mine=chip,tick=()=>{if(chip!==mine||!session)return;const s=RP()?.vrSession,t=session.share;info.textContent=t==='solo'||!s?'ON YOUR OWN':t==='public'?'PUBLIC SESSION · '+s.count+'/'+s.cap+' PLAYERS':'PRIVATE SESSION · CODE '+(s.code?codeText(s.code):'(ask the host)')+' · '+s.count+'/'+s.cap+' PLAYERS';setTimeout(tick,1000);};tick();}
 function hideChip(){chip?.remove();chip=null;}
 function openPause(){if(!session||busy||pauseMenu)return;session.returnMode=mode;mode='vr-pause';clearInput();walkingKeys?.clear?.();document.exitPointerLock?.();pauseMenu=document.createElement('section');pauseMenu.id='vr-menu';pauseMenu.className='vr-pause';document.body.append(pauseMenu);renderPause();}
 function renderPause(){if(!pauseMenu)return;const s=session.exp.settings,opts=(typeof s==='function'?s(session.opts):s)||[];
  pauseMenu.innerHTML='<div class="vr-head"><b>VR · '+esc(session.title.toUpperCase())+'</b><span>Simulation controls. Nothing here affects the real world.</span><button type="button" data-vr="resume">RESUME · ESC</button></div>'+
   opts.map(o=>'<div class="vr-setting"><h2>'+esc(o.label)+'</h2><div>'+o.values.map(([v,l])=>'<button type="button" data-vr="opt:'+esc(o.key)+':'+esc(v)+'"'+(session.settings[o.key]===v?' aria-pressed="true"':'')+'>'+esc(l)+'</button>').join('')+'</div></div>').join('')+
   '<div class="vr-setting"><button type="button" class="vr-exit" data-vr="exit">EXIT VR → BACK TO THE TERMINAL</button></div>';pauseMenu.querySelector('button')?.focus();}
 function closePause(silent){if(!pauseMenu)return;pauseMenu.remove();pauseMenu=null;if(!silent&&session)resumeWalking();}
 // Esc in a simulation releases the mouse; the browser's release opens the VR menu instead of the game menu.
 const vrGameMenu=openGameMenu;openGameMenu=function(...a){if(mode==='vr-chalkboard')return;if(session&&!busy){if(performance.now()-lastToggle>=150){lastToggle=performance.now();openPause();}return;}return vrGameMenu.apply(this,a);};
 addEventListener('keydown',e=>{if(/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;
  if(e.code==='Escape'&&document.querySelector('#vr-chalkboard[open]')){e.preventDefault();e.stopImmediatePropagation();document.querySelector('#vr-chalkboard button').click();return;}
  if(menu&&e.code==='Escape'){e.preventDefault();e.stopPropagation();return menuBack();}
  if(!session)return;
  if(e.code==='Escape'&&session.world?.studio?.state.paused){
   e.preventDefault();e.stopImmediatePropagation();lastToggle=performance.now();
   const buttons=document.querySelectorAll('.vr-companion-menu .vr-choice');
   buttons[buttons.length-1]?.click();return;
  }
  if(e.code==='Backspace'&&!busy){e.preventDefault();e.stopPropagation();return exit();}
  // One press, one toggle (a key press can reach here twice: directly and through the game menu's Esc handling).
  if(e.code==='Escape'&&mode!=='vr-chalkboard'){e.preventDefault();e.stopPropagation();if(performance.now()-lastToggle<150)return;lastToggle=performance.now();return pauseMenu?closePause():openPause();}
 },true);
 // A world's own overlay (the range's scoreboard), drawn over the view.
 const vrDraw=draw;draw=function(){vrDraw();if(session&&!busy&&['walking','vr-seated'].includes(mode))try{session.world?.overlay?.(ctx,W,H);}catch{}};
 let prevView=false;
 const vrUpdate=update;update=function(dt){vrUpdate(dt);
  let pad=null;try{pad=[...(navigator.getGamepads?.()||[])].find(p=>p&&p.connected!==false);}catch{}const view=!!pad?.buttons?.[8]?.pressed;if(view&&!prevView&&session&&!busy)exit();prevView=view;
  if(session){trackedWalkWaypoint=null;if(mode==='walking')session.world?.update?.(dt);}};
 // Pistol inside a simulation: simulated ammunition, never the real magazine, and the world decides what was hit.
 if(typeof pistolHandlingAction==='function'){
  const realHandling=pistolHandlingAction;
  pistolHandlingAction=function(action){
   if(!session?.world?.guardField)return realHandling.apply(this,arguments);
   if(action==='aim'&&!busy&&mode==='walking')session.world.guardField();
  };
 }
 const realPistol=pistolAction;pistolAction=function(action){if(!session)return realPistol.apply(this,arguments);
  if(session.world?.useFieldTool){if(action==='fire'&&!busy&&mode==='walking')session.world.useFieldTool();return;}
  const before=session.ammo.ammo;realPistol(action,session.ammo,{ammunitionChanged(){},mark(){}});
  if(action==='fire'&&session.ammo.ammo<before){const dir={x:Math.sin(walker.yaw)*Math.cos(walker.pitch),y:-Math.sin(walker.pitch),z:Math.cos(walker.yaw)*Math.cos(walker.pitch)};session.world?.onFire?.({x:walker.x,y:walker.y,z:walker.z},dir);sfx(880,.12,'square',.05);}};
 // A bow fires on release, including if the pointer left the canvas.
 const releaseBow=e=>{
  if(e.button===0)session?.world?.field?.release?.(!busy&&mode==='walking');
 };
 addEventListener('mouseup',releaseBow,true);
 // Pointer lock can consume the initial mousedown. Start a bow draw on
 // pointerdown too. Repeated fire notifications never reset the draw.
 addEventListener('pointerdown',e=>{
  if(e.button===0&&e.target===canvas&&!busy&&mode==='walking'&&VoidInputState.current.movement)
   session?.world?.field?.drawBow?.();
 },true);
 addEventListener('pointerup',releaseBow,true);
 const cancelBow=()=>session?.world?.field?.release?.(false);
 addEventListener('blur',cancelBow);
 addEventListener('pointercancel',cancelBow);
 document.addEventListener('pointerlockchange',()=>{if(!document.pointerLockElement)cancelBow();});
 const realReload=finishPistolReload;finishPistolReload=function(){if(!session)return realReload.apply(this,arguments);return realReload(session.ammo,{ammunitionChanged(){},mark(){}});};
 VoidInteractions.register('district-vr',()=>openMenu());
 VoidInteractions.register('vr-act',({item})=>{session?.world?.interact?.(item);});
 // ---- Seats: sit (lower view, mouse to look), stand with E, Space or any movement key ----
 function sit(seat){if(!session)return;session.seat={...seat,before:{x:walker.x,z:walker.z,y:walker.y}};mode='vr-seated';clearInput();walkingKeys?.clear?.();walker.x=seat.x;walker.z=seat.z;walker.y=seat.eye||1.15;walker.yaw=seat.yaw;walker.pitch=seat.pitch||0;announce((seat.text||'You sit down.')+' E or Space to stand.');}
 function stand(){if(!session?.seat)return;const b=session.seat.before;walker.x=b.x;walker.z=b.z;walker.y=1.7;session.seat=null;session.world?.onStand?.();if(globalThis.VoidConversationUI?.continueWalking())return;resumeWalking();}
 addEventListener('mousemove',e=>{if(mode!=='vr-seated'||!VoidInputState.current.camera||document.pointerLockElement!==canvas)return;walker.yaw+=e.movementX*.003;walker.pitch=Math.max(-1.2,Math.min(1.2,walker.pitch+e.movementY*.003));});
 addEventListener('keydown',e=>{
  if(mode!=='vr-seated')return;
  const policy=VoidInputState.current,walkKey=['KeyW','KeyA','KeyS','KeyD'].includes(e.code);
  if(policy.name==='conversation'&&policy.camera&&walkKey){stand();return;}
  if(policy.shortcuts==='seat'&&(walkKey||['KeyE','Space','Enter'].includes(e.code))){e.preventDefault();e.stopPropagation();stand();}
 },true);
 // ---- Called by the renderer (prepareRoom) to build a world, and each frame through the room's tick ----
 async function buildWorld(def,ctx){const exp=registry.get(def.vr);const world=await exp.build({...ctx,opts:session?.opts||{},settings:session?.settings||{},api});if(session)session.world=world;return world;}
 /* Brightness inside a simulation (found 16 Nov 2026). On Medium and High the renderer's sharpen pass has multiplied the finished picture by 0.3 since 12 Nov
    (babylon-renderer.js: sharpen.colorAmount = .3; Babylon's default is 1), so everything is drawn at about a third of the brightness it is lit for. The District and
    the city have been judged and tuned by the owner in that state, so it is left alone there (his decision to change). The simulations were built bright before that
    date and looked like night: while a simulation is running the picture is given back its full brightness, and the 0.3 returns on leaving. */
 setInterval(()=>{try{const p=globalThis.VoidBabylon?.scene?.postProcessRenderPipelineManager?.supportedPipelines?.find(x=>x.name==='void-look');if(p?.sharpen&& !globalThis.VoidCharacterCreator?.isOpen){const want=session||globalThis.VoidStationKit?.aboard||globalThis.VoidVantor?.active?1:(globalThis.VoidBabylon.scene.metadata?.courtColorAmount??.3);if(p.sharpen.colorAmount!==want)p.sharpen.colorAmount=want;}}catch{}},150);
 const audioSet=(key,val)=>{if(audio.named)audio.named[key]=val;};
 const api={register,launch,exit,openMenu,sit,stand,sfx,siegeSound,audioLevel,audioSet,setPad,setMusic,get music(){return musicNow?musicNow.id:null;},transition,buildWorld,get active(){return !!session;},get debug(){return {session:!!session,busy,pauseMenu:!!pauseMenu,menu:!!menu,overlay:!!overlay,page:{...menuPage},audio:{nodes:audio.nodes.size,timers:audio.timers.size}};},listed,get busy(){return busy;},get session(){return session;},registry,order};
 globalThis.VoidVR=api;
})();
