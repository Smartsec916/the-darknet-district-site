/* One audio owner: persistent categories, procedural beds, spatial SFX and voice. */
(function(root) {
  const cueRoot = root.document?.currentScript?.src;
  const combatCues = {
    pistol: ['ward',.46,1,4400],
    pistolDistant: ['ward',.38,.88,1850],
    pistolReload: ['reload',.37,1,6500],
    laser: ['pulse',.36,1,5600],
    enemyFire: ['pulse',.31,.82,3200],
    asteroidImpact: ['impact',.45,1,4400],
    hull: ['impact',.28,1.3,1850]
  };
  const combatBuffers=new Map();
  const key = 'void-runner-audio-v1',
    defaults = {
      master: .6,
      music: .45,
      effects: .45,
      voice: .8,
      ambient: .5,
      voiceEnabled: true,
      enabled: true
    };
  const content = typeof module !== 'undefined' ? require('./story-content.js') : root.VoidStoryContent,
    profiles = content.voices;
  const musicProfiles = {
    menu: {
      root: 55,
      chord: [1, 1.5, 1.189],
      pulse: .7,
      wave: 'sine',
      ambient: 31
    },
    flight: {
      root: 49,
      chord: [1, 1.5, 2],
      pulse: .45,
      wave: 'sine',
      ambient: 26
    },
    meridian: {
      root: 65.4,
      chord: [1, 1.25, 1.5],
      pulse: 1,
      wave: 'triangle',
      ambient: 40
    },
    rusthaven: {
      root: 46.25,
      chord: [1, 1.189, 1.5],
      pulse: 1.3,
      wave: 'sawtooth',
      ambient: 29
    },
    kepler: {
      root: 55,
      chord: [1, 1.5, 2],
      pulse: 1.15,
      wave: 'triangle',
      ambient: 45
    },
    foundry: {
      root: 36.7,
      chord: [1, 1.5, 2],
      pulse: .8,
      wave: 'sawtooth',
      ambient: 24
    },
    bar: {
      root: 55,
      chord: [1, 1.189, 1.5],
      pulse: .55,
      wave: 'sine',
      ambient: 38
    }
  };
  const effects = {
    pistol: [150,.16,'triangle',.09],
    pistolDistant: [125,.17,'triangle',.06],
    pistolReload: [880,.09,'triangle',.04],
    pistolDry: [720,.035,'triangle',.035],
    flagPickup: [1046.5,.34,'sine',.12],
    pistolHit: [88,.13,'triangle',.06],
    asteroidImpact: [62,.36,'triangle',.13],
    laser: [620, .08, 'sawtooth', .035],
    enemyFire: [390, .12, 'triangle', .035],
    missile: [160, .5, 'sawtooth', .07],
    shield: [260, .15, 'triangle', .04],
    hull: [55, .22, 'square', .035],
    lock: [660, .15, 'sine', .025],
    warning: [150, .2, 'triangle', .025],
    incoming: [220, .32, 'sawtooth', .045],
    charge: [90, .5, 'triangle', .03],
    warp: [260, .7, 'sawtooth', .035],
    exit: [180, .4, 'triangle', .03],
    explosion: [65, .8, 'sawtooth', .15],
    dock: [70, .5, 'triangle', .06],
    door: [120, .16, 'triangle', .02],
    cycle: [380, .06, 'sine', .015],
    dry: [85, .09, 'triangle', .02],
    confirm: [520, .08, 'sine', .015],
    boost: [120, .35, 'sawtooth', .035]
  };

  function clean(raw) {
    const s = {
      ...defaults
    };
    for (const k of ['master', 'music', 'effects', 'voice', 'ambient'])
      if (Number.isFinite(raw?.[k])) s[k] = Math.max(0, Math.min(1, raw[k]));
    for (const k of ['enabled', 'voiceEnabled'])
      if (typeof raw?.[k] === 'boolean') s[k] = raw[k];
    return s;
  }
  let settings = {
    ...defaults
  };
  try {
    const old = JSON.parse(root.localStorage?.getItem(key) || 'null');
    settings = clean(old);
    if (old?.voiceEnabled === false) settings.voice = 0;
    if (settings.master === 0) {
      settings.enabled = false;
      settings.master = defaults.master;
    }
  } catch {}
  let context, buses, engine, engineGain, sub, subGain, bed, ambient, tension, speaking = false,
    speechTimer, token = 0, voiceLine = null, voicePending = false,
    activated = false,
    voiceProvider = null,
    profile = 'menu',
    combat = false,
    danger = false,
    beat = 0,
    voices = [];

  function target(param, value, seconds = .2) {
    param?.setTargetAtTime(value, context.currentTime, seconds);
  }

  // Places with a sound of their own (the nightclub) turn the street's ambience down without touching the player's setting.
  const trims = {ambient: 1};
  let studioMix = {master:1,music:1,effects:1,dialogue:1,ambient:1,cinematic:1,duck:.4};
  function mix() {
    if (!context) return;
    target(buses.master.gain, settings.enabled ? settings.master * studioMix.master : 0, .05);
    target(buses.music.gain, settings.music * studioMix.music * (speaking ? studioMix.duck : 1));
    target(buses.effects.gain, settings.effects * studioMix.effects);
    target(buses.voice.gain, settings.voice * studioMix.dialogue);
    target(buses.ambient.gain, settings.ambient * trims.ambient * studioMix.ambient * (speaking ? studioMix.duck : 1));
  }

  let stopSystemFace=null;
  function cancel() {
    stopSystemFace?.();stopSystemFace=null;
    token++;
    voiceLocation=null;
    speaking = false;
    voiceLine = null;
    voicePending = false;
    clearTimeout(speechTimer);
    try {
      root.speechSynthesis?.cancel();
      voiceProvider?.cancel?.();
    } catch {}
    mix();
  }

  function set(values) {
    if (values.voice !== undefined && values.voice !== settings.voice) cancel();
    settings = clean({
      ...settings,
      ...values
    });
    try {
      root.localStorage?.setItem(key, JSON.stringify(settings));
    } catch {}
    if (!settings.voiceEnabled || !settings.enabled || !settings.voice) cancel();
    mix();
    return settings;
  }

  function ensureContext() {
    if (!settings.enabled || !activated) return;
    try {
      const Audio = root.AudioContext || root.webkitAudioContext;
      if (!Audio) return;
      if (!context) {
        context = new Audio();
        buses = {};
        for (const id of ['master', 'music', 'effects', 'voice', 'ambient']) buses[id] = context.createGain();
        buses.master.connect(context.destination);
        for (const id of ['music', 'effects', 'voice', 'ambient']) buses[id].connect(buses.master);
        mix();
      }
    } catch {
      context = null;
    }
  }

  function unlockMusic() {
    activated = true;
    ensureContext();
    try {
      if (context?.state === 'suspended') context.resume()?.catch(() => {});
    } catch {}
    return context;
  }

  function unlock() {
    unlockMusic();
    loadCombatCues();
  }

  function spatial(position, basis) {
    if (!position) return {
      volume: 1,
      pan: 0
    };
    const distance = Math.hypot(position.x || 0, position.y || 0, position.z || 0),
      right = basis?.r || {
        x: 1,
        y: 0,
        z: 0
      };
    return {
      volume: distance >= 2000 ? 0 : 1 / (1 + (distance / 120) ** 2),
      pan: distance ? Math.max(-.8, Math.min(.8, ((position.x || 0) * right.x + (position.y || 0) * right
        .y + (position.z || 0) * right.z) / distance)) * .8 : 0
    };
  }

  function tone(freq, duration, type = 'sine', volume = .025, position = null, basis = null, category =
    'effects', emitter=null) {
    ensureContext();
    if (!settings.enabled || !context || context.state !== 'running') return;
    try {
      const attenuation = spatial(position, basis);
      if (attenuation.volume < .001) return;
      const o = context.createOscillator(),
        g = context.createGain(),
        pan = context.createStereoPanner?.(),
        now = context.currentTime;
      o.type = type;
      o.frequency.setValueAtTime(freq, now);
      o.frequency.exponentialRampToValueAtTime(Math.max(20, freq * .45), now + duration);
      g.gain.setValueAtTime(.00001, now);
      g.gain.exponentialRampToValueAtTime(Math.max(.00001, volume * attenuation.volume), now + .012);
      g.gain.exponentialRampToValueAtTime(.00001, now + duration);
      o.connect(g);
      const output=emitter&&worldOutput(buses[category],emitter);
      if(output)g.connect(output.node);
      else if (pan) {
        pan.pan.value = attenuation.pan;
        g.connect(pan);
        pan.connect(buses[category]);
      } else g.connect(buses[category]);
      o.onended = () => {
        output?.dispose();
        o.disconnect();
        g.disconnect();
        pan?.disconnect();
      };
      o.start();
      o.stop(now + duration);
    } catch {}
  }
  let noiseBuffer;

  function noise(duration, volume, position, basis, emitter=null) {
    if (!context || context.state !== 'running' || !settings.enabled) return;
    try {
      if (!noiseBuffer) {
        noiseBuffer = context.createBuffer(1, context.sampleRate, context.sampleRate);
        const data = noiseBuffer.getChannelData(0);
        let seed = 7123;
        for (let i = 0; i < data.length; i++) {
          seed = seed * 16807 % 2147483647;
          data[i] = (seed / 2147483647 * 2 - 1) * .6;
        }
      }
      const source = context.createBufferSource(),
        filter = context.createBiquadFilter(),
        gain = context.createGain(),
        pan = context.createStereoPanner?.(),
        s = spatial(position, basis),
        now = context.currentTime;
      source.buffer = noiseBuffer;
      source.loop = true;
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1800, now);
      filter.frequency.exponentialRampToValueAtTime(80, now + duration);
      gain.gain.setValueAtTime(Math.max(.00001, volume * s.volume), now);
      gain.gain.exponentialRampToValueAtTime(.00001, now + duration);
      source.connect(filter);
      filter.connect(gain);
      const output=emitter&&worldOutput(buses.effects,emitter);
      if(output)gain.connect(output.node);
      else if (pan) {
        pan.pan.value = s.pan;
        gain.connect(pan);
        pan.connect(buses.effects);
      } else gain.connect(buses.effects);
      source.onended = () => {
        output?.dispose();
        source.disconnect();
        filter.disconnect();
        gain.disconnect();
        pan?.disconnect();
      };
      source.start();
      source.stop(now + duration);
    } catch {}
  }

  function loadCombatCues(){
    if(!cueRoot||!context)return;
    for(const [file] of Object.values(combatCues)){
      if(combatBuffers.has(file))continue;
      combatBuffers.set(file,null);
      fetch(new URL('assets/audio/combat/'+file+'.mp3',cueRoot))
        .then(response=>{if(!response.ok)throw Error(response.status);return response.arrayBuffer();})
        .then(bytes=>context.decodeAudioData(bytes))
        .then(buffer=>{
          // Skip any silent lead-in so the first transient lands with the animation.
          const samples=buffer.getChannelData(0);
          let start=0;
          while(start<Math.min(samples.length,buffer.sampleRate*.18)&&Math.abs(samples[start])<.025)start++;
          combatBuffers.set(file,{buffer,offset:Math.max(0,start/buffer.sampleRate-.002)});
        }).catch(()=>{});
    }
  }

  function combatSample(name,ear,emitter=null){
    const cue=combatCues[name],sample=cue&&combatBuffers.get(cue[0]);
    if(!sample||!settings.enabled||context?.state!=='running')return false;
    const [,level,rate,cutoff]=cue;
    const source=context.createBufferSource(),filter=context.createBiquadFilter();
    const gain=context.createGain(),pan=context.createStereoPanner?.();
    source.buffer=sample.buffer;
    source.playbackRate.value=rate;
    filter.type='lowpass';
    filter.frequency.value=cutoff;
    gain.gain.value=level*ear.volume;
    source.connect(filter).connect(gain);
    const output=emitter&&worldOutput(buses.effects,emitter);
    if(output)gain.connect(output.node);
    else if(pan){
      pan.pan.value=ear.pan;
      gain.connect(pan).connect(buses.effects);
    }else gain.connect(buses.effects);
    source.onended=()=>{output?.dispose();source.disconnect();filter.disconnect();gain.disconnect();pan?.disconnect();};
    source.start(0,sample.offset);
    return true;
  }

  function groundShot(actor,listener){
    const offset={x:actor.x-listener.x,y:0,z:actor.z-listener.z};
    const basis={r:{x:Math.cos(listener.yaw),y:0,z:-Math.sin(listener.yaw)}};
    const ear=spatial(offset,basis);
    ear.volume=1/(1+(Math.hypot(offset.x,offset.z)/13)**2);
    if(currentPlace())eventAt('pistolDistant',{x:actor.x,y:actor.y??1.5,z:actor.z});
    else event('pistolDistant',null,offset,basis,ear);
  }

  function eventAt(name,source){
    if(Array.isArray(source))source={x:source[0],y:source[1],z:source[2]};
    return event(name,null,null,null,{volume:1,pan:0},source);
  }
  function event(name, ship, position, basis, ear=spatial(position,basis), emitter=null) {
    if (root.VoidSoundStudio?.event(name,emitter)) return;
    if (combatSample(name,ear,emitter)) return;
    if (effects[name]) tone(...effects[name], position, basis,'effects',emitter);
    if (['explosion', 'missile', 'hull', 'dock', 'boost', 'door', 'pistol', 'pistolDistant', 'asteroidImpact', 'laser'].includes(name)) noise(name ===
      'explosion' ? 1 : .35, name === 'explosion' ? .22 : .06, position, basis,emitter);
  }

  function oscillator(wave, freq, bus, level = 0) {
    const o = context.createOscillator(),
      g = context.createGain(),
      filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 650;
    g.gain.value = level;
    o.type = wave;
    o.frequency.value = freq;
    o.connect(filter);
    filter.connect(g);
    g.connect(buses[bus]);
    o.start();
    return {
      o,
      g,
      filter
    };
  }

  function scene(name, urgent = false, lowHealth = false) {
    profile = musicProfiles[name] ? name : 'flight';
    combat = urgent;
    danger = lowHealth;
  }

  // `composer` is set while music-engine.js plays the score; the old drone bed then stays silent.
  let mediaPlaying = false, composer = false;
  function tick(dt) {
    ensureContext();
    if (!context || context.state !== 'running') return;
    syncListener(context);
    if(voiceLocation&&voiceLocation!==currentPlace())cancel();
    mix();
    const p = musicProfiles[profile];
    if (!bed) {
      bed = p.chord.map(n => oscillator(p.wave, p.root * n, 'music'));
      ambient = oscillator('triangle', p.ambient, 'ambient');
      tension = oscillator('sine', p.root * 2.01, 'music');
    }
    bed.forEach((v, i) => {
      v.o.type = p.wave;
      target(v.o.frequency, p.root * p.chord[i], 1.5);
      target(v.g.gain, mediaPlaying || composer ? 0 : (i ? .012 : .018) * (profile === 'bar' ? .65 : 1), 1.2);
      target(v.filter.frequency, profile === 'bar' ? 180 : p.wave === 'sawtooth' ? 260 : 600, 1);
    });
    target(ambient.o.frequency, p.ambient, 1.5);
    target(ambient.g.gain, profile === 'menu' ? 0 : profile === 'flight' ? .003 : .008, 1.2);
    target(tension.g.gain, !mediaPlaying && !composer && (combat || danger) ? (danger ? .012 : .007) : 0, 1);
    target(tension.o.frequency, p.root * (danger ? 2.12 : 2.01), 1);
    beat -= Math.min(.2, dt);
    if (beat <= 0) {
      beat = 1 / (p.pulse * (combat ? 2 : 1));
      if (!mediaPlaying && !composer) tone(p.root * 4, .45, 'sine', combat ? .028 : .01, null, null, 'music');
      if (combat && !mediaPlaying && !composer) tone(54, .15, 'triangle', .025, null, null, 'music');
      if (danger) tone(220, .18, 'sine', .012);
    }
  }

  function update(ship, throttle, turn, phase, active) {
    ensureContext();
    if (!context || context.state !== 'running') return;
    if (!engine) {
      const a = oscillator('sine', 42, 'effects'),
        b = oscillator('sine', 21, 'effects');
      engine = a.o;
      engineGain = a.g;
      sub = b.o;
      subGain = b.g;
    }
    const p = ship?.audio || {
      frequency: 42,
      wave: 'sine',
      roughness: .2
    };
    engine.type = p.wave;
    target(engine.frequency, p.frequency * (1 + throttle * .8 + turn * .12) * (phase === 'warp' ? 2.2 : 1),
      .12);
    target(sub.frequency, p.frequency * .51, .2);
    const v = active ? (.008 + throttle * .012) * (speaking ? .3 : 1) : 0;
    target(engineGain.gain, v, .12);
    target(subGain.gain, v * p.roughness, .12);
  }

  function refreshVoices() {
    try {
      voices = (root.speechSynthesis?.getVoices() || []).filter(v => /^en(?:-|_)/i.test(v.lang)).sort((a,
        b) => a.name.localeCompare(b.name));
    } catch {
      voices = [];
    }
  }
  root.speechSynthesis?.addEventListener?.('voiceschanged', refreshVoices);
  refreshVoices();

  let voiceChoices = {};
  try { voiceChoices = JSON.parse(root.localStorage?.getItem('void-runner-voices-v1') || '{}') || {}; } catch {}
  const voiceNames = {
    feminine: /\b(zira|hazel|susan|samantha|victoria|karen|moira|tessa|fiona|ava|allison|siri female|female|jenny|aria|sonia|libby|sara|jane|nancy|joanna|salli|amy|emma)\b/i,
    masculine: /\b(david|mark|george|james|daniel|alex|fred|tom|oliver|guy|ryan|christopher|eric|roger|brian|male|siri male)\b/i
  };
  // VR companions speak under their own names; a companion without a profile gets a browser voice of its sex
  // (vr-companions.js voiceOf), never Rook's.
  const companionVoices = {
    feminine: {pitch: 1.03, rate: .97, volume: .85, presentation: 'feminine', preferred: ['aria', 'jenny', 'sonia', 'zira']},
    masculine: {pitch: .95, rate: .96, volume: .85, presentation: 'masculine', preferred: ['guy', 'ryan', 'david', 'mark']}
  };
  function profileOf(id) {
    const p = profiles[content.characters[id]?.voiceProfile || id];
    if (p) return p;
    const companion = root.VoidVRCompanions?.voiceOf?.(id);
    return companion ? companionVoices[companion.sex === 'male' ? 'masculine' : 'feminine'] : profiles.rook;
  }
  function chooseVoice(id, uri) {
    if (!content.characters[id]) return;
    if (uri) voiceChoices[id] = uri; else delete voiceChoices[id];
    try { root.localStorage?.setItem('void-runner-voices-v1', JSON.stringify(voiceChoices)); } catch {}
    cancel();
  }
  function selectVoice(id, pool = voices) {
    const p = profileOf(id);
    const explicit = pool.find(v => v.voiceURI === voiceChoices[id] || v.voiceURI === p.voiceId || v.name === p.voiceId);
    if (explicit) return explicit;
    const matches = pool.filter(v => voiceNames[p.presentation]?.test(v.name));
    const score = v => (/natural|neural|enhanced|premium/i.test(v.name) ? 20 : 0) + (p.preferred?.some(n => v.name.toLowerCase().includes(n)) ? 5 : 0);
    return matches.sort((a,b) => score(b)-score(a) || a.name.localeCompare(b.name))[0] || null;
  }
  const currentPlace=()=>typeof walkingLocation==='undefined'?null:walkingLocation;
  let voiceLocation=null;
  function cameraYaw(fallback=0){
    const forward=root.VoidBabylon?.scene?.activeCamera?.getForwardRay?.(1)?.direction;
    return forward?Math.atan2(forward.x,forward.z):fallback;
  }
  function syncListener(ctx){
    const cam=root.VoidBabylon?.scene?.activeCamera,L=ctx?.listener;
    if(!cam?.globalPosition||!cam.getForwardRay||!L)return;
    const p=cam.globalPosition,f=cam.getForwardRay(1).direction;
    const up=cam.getDirection&&root.BABYLON?.Axis?.Y?cam.getDirection(root.BABYLON.Axis.Y):{x:0,y:1,z:0};
    // Babylon's walking world is left handed. Reflect Z for both listener and emitters.
    if(L.positionX){
      L.positionX.value=p.x;L.positionY.value=p.y;L.positionZ.value=-p.z;
      L.forwardX.value=f.x;L.forwardY.value=f.y;L.forwardZ.value=-f.z;
      L.upX.value=up.x;L.upY.value=up.y;L.upZ.value=-up.z;
    }else{L.setPosition?.(p.x,p.y,-p.z);L.setOrientation?.(f.x,f.y,-f.z,up.x,up.y,-up.z);}
  }
  function worldPoint(source){
    const value=typeof source==='function'?source():source;
    if(!value||value.isDisposed?.())return null;
    if(value.getAbsolutePosition){const p=value.getAbsolutePosition();return {x:p.x,y:p.y+1.5,z:p.z};}
    return Number.isFinite(value.x)&&Number.isFinite(value.z)?value:null;
  }
  function worldOutput(bus,source){
    const ctx=bus?.context,scene=root.VoidBabylon?.scene,place=currentPlace();
    if(!ctx?.createPanner||!scene?.onBeforeRenderObservable||!source)return null;
    const node=ctx.createPanner();node.panningModel='HRTF';node.distanceModel='inverse';node.refDistance=2;node.maxDistance=40;
    const apartmentVoice=place?.apartment&&bus===buses.voice;
    const acoustics=root.VoidRoomAcoustics?.attach(node,bus,apartmentVoice?{reflectionGain:.035}:undefined);
    let closed=false,observer,ending;
    function dispose(){if(closed)return;closed=true;scene.onBeforeRenderObservable.remove(observer);scene.onDisposeObservable?.remove(ending);acoustics?.dispose();node.disconnect();}
    function update(){
      if(root.VoidBabylon.scene!==scene||currentPlace()!==place){dispose();return;}
      syncListener(ctx);
      const p=worldPoint(source);if(!p){dispose();return;}
      if(node.positionX){node.positionX.value=p.x;node.positionY.value=p.y??1.5;node.positionZ.value=-p.z;}
      else node.setPosition(p.x,p.y??1.5,-p.z);
      const ear=scene.activeCamera?.globalPosition;if(ear)acoustics?.update(place,ear,{x:p.x,y:p.y??1.5,z:p.z});
    }
    if(!acoustics)node.connect(bus);observer=scene.onBeforeRenderObservable.add(update);ending=scene.onDisposeObservable?.addOnce(dispose);
    update();return {node,dispose};
  }
  function speak(id, text, waitedForVoices = false, browserOnly = false, ordinary = false, key = token + 1, placement = null) {
    cancel();
    if (!settings.enabled || !settings.voiceEnabled || !settings.voice) return false;
    voiceLine = {id,text,ordinary,key};
    voiceLocation=placement?currentPlace():null;
    const p = profileOf(id);
    const actor=placement?.getScene?placement:null;
    const faceToFace=!!placement||(typeof speech!=='undefined'&&speech?.scene!=='transmission'&&speech?.lines?.[speech.index]?.who===id);
    // Recorded clips when the line has one; otherwise (or if a clip fails) the browser voice.
    if (voiceProvider && !browserOnly && (!voiceProvider.has || voiceProvider.has(id, text, ordinary))) {
      try {
        speaking = true;
        mix();
        const current = token;
        let voiceBus=buses?.voice;
        // Lesson questions and replays need the same clarity from every desk.
        // Keep the actor for lip sync and cancellation, bypass furniture and distance loss.
        const classroom=/^classroom-[0-3]$/.test(id);
        let output=placement&&!classroom ? worldOutput(voiceBus,placement) : null;
        if(classroom&&voiceBus?.context?.createDynamicsCompressor){
          const speechLevel=voiceBus.context.createDynamicsCompressor();
          speechLevel.threshold.value=-12;
          speechLevel.knee.value=8;
          speechLevel.ratio.value=6;
          speechLevel.attack.value=.002;
          speechLevel.release.value=.14;
          speechLevel.connect(voiceBus);
          output={node:speechLevel,dispose:()=>speechLevel.disconnect()};
        }
        if(output)voiceBus=output.node;
        Promise.resolve(voiceProvider.speak({
          characterId: id,
          actor,faceToFace,
          text, ordinary,
          profile: p,
          volume: settings.master * settings.voice,
          bus: voiceBus
        })).catch(error => {console.warn('[VOID voice]',{character:id,recovery:'browser voice',reason:error.message});if (token === current) speak(id, text, false, true, ordinary, key,placement);}).finally(() => {
          output?.dispose();
          if (token === current) {
            speaking = false;
            mix();
          }
        });
        return true;
      } catch {
        speaking = false;
        return false;
      }
    }
    if (!root.speechSynthesis || !root.SpeechSynthesisUtterance) return false;
    try {
      refreshVoices();
      if (!voices.length && !waitedForVoices) {
        voicePending = true;
        const current = token;
        speechTimer = setTimeout(() => { if(token === current) speak(id, text, true, browserOnly, ordinary, key,placement); }, 1000);
        return true;
      }
      const selected = selectVoice(id);
      if (!selected) return false;
      const u = new root.SpeechSynthesisUtterance(text);
      u.voice = selected;
      u.lang = u.voice?.lang || 'en-US';
      u.pitch = p.pitch;
      u.rate = p.rate;
      const at=worldPoint(placement),ear=root.VoidBabylon?.scene?.activeCamera?.globalPosition;
      const distanceGain=at&&ear?1/(1+(Math.hypot(at.x-ear.x,at.z-ear.z)/4)**2):1;
      u.volume = Math.min(1,settings.master * studioMix.master * settings.voice * studioMix.dialogue * p.volume * distanceGain);
      speaking = true;
      mix();
      const current = token;
      if(faceToFace)u.onstart=()=>{if(current===token)stopSystemFace=root.VoidLipSync?.systemVoice?.(actor,id,u);};
      u.onend = u.onerror = () => {
        if (current === token) {
          stopSystemFace?.();stopSystemFace=null;
          speaking = false;
          clearTimeout(speechTimer);
          mix();
        }
      };
      root.speechSynthesis.speak(u);
      speechTimer = setTimeout(() => {
        if (current === token) cancel();
      }, Math.min(45000, 5000 + text.length * 100));
      return true;
    } catch {
      speaking = false;
      return false;
    }
  }

  function suspend() {
    cancel();
    try {
      context?.suspend()?.catch(() => {});
    } catch {}
  }
  const api = {
    setStudioMix(values){studioMix={...studioMix,...values};mix();},
    selectVoice, chooseVoice,
    voiceChoice: id => voiceChoices[id] || '',
    availableVoices() { refreshVoices(); return voices; },
    get ready() { return !!context && context.state === 'running'; },
    get voiceStatus() { return voiceLine ? {...voiceLine,active:speaking||voicePending} : null; },
    mediaActive(value) { mediaPlaying = value === true; },
    composerActive(value) { composer = value === true; },
    trim(name, value) { if (name in trims) trims[name] = Math.max(0, Math.min(1, +value || 0)); },
    // A category channel for the music engine (and other players) to connect to.
    bus(name) { ensureContext(); return context && buses?.[name] ? {context, node: buses[name]} : null; },
    // Locally hosted tracks share the gesture gate, master/category gain and pause lifecycle.
    connectMedia(element, category = 'music') {
      ensureContext();
      if (!context || !buses[category]) return null;
      const source = context.createMediaElementSource(element), gain = context.createGain();
      source.connect(gain); gain.connect(buses[category]);
      return {gain, context, dispose(){source.disconnect();gain.disconnect();}};
    },
    defaults,
    profiles,
    musicProfiles,
    effects,
    clean,
    spatial,
    get settings() {
      return settings;
    },
    set,
    unlock, unlockMusic,
    tone,
    event,
    eventAt,groundShot,
    playCombatCue(name,position,basis){return combatSample(name,spatial(position,basis));},
    scene,
    tick,
    update,
    speak,
    syncListener,worldOutput,cameraYaw,
    speakNearby(id,text,source,_listener,ordinary=true){return speak(id,text,false,false,ordinary,undefined,source);},
    cancel,
    suspend,
    prepareLines(lines) {
      if(context && settings.enabled && settings.voiceEnabled && settings.voice)
        voiceProvider?.prepareLines?.(context,lines);
    },
    setVoiceProvider(provider) {
      cancel();
      voiceProvider = provider;
    }
  };
  if (typeof module !== 'undefined') module.exports = api;
  else root.VoidAudio = api;
})(globalThis);
