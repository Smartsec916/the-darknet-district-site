/* The VOID//RUNNER score: one musical identity per location, written as data so it can be tested
   and later replaced by recorded tracks (see `files`). All music is original and generated live by
   music-engine.js. A shared four-note motif ties the locations together. Pure data, no audio. */
(function(root){
 const modes={aeolian:[0,2,3,5,7,8,10],dorian:[0,2,3,5,7,9,10],lydian:[0,2,4,6,7,9,11],phrygian:[0,1,3,5,7,8,10],mixolydian:[0,2,4,5,7,9,10]};
 // The VOID//RUNNER motif, in scale steps from the key root.
 const motif=[0,4,3,1];
 // Layer shorthand. `min`/`max` gate a layer by intensity (0 calm, 1 active, 2 combat).
 // Patterns are 16 sixteenth-notes per bar; `x` plays, `.` rests. `bars`/`of` gate by bar.
 const L=(type,o={})=>({type,min:0,max:2,vel:.1,...o});
 const drums={
  soft:[L('kick',{pattern:'x.......x.......',vel:.35,min:1}),L('hat',{pattern:'..x...x...x...x.',vel:.06,min:1})],
  default:[L('kick',{pattern:'x...x...x...x...',vel:.55,min:2}),L('snare',{pattern:'....x.......x...',vel:.3,min:2}),L('hat',{pattern:'x.xxx.xxx.xxx.xx',vel:.07,min:2}),L('bass',{pattern:'x.x.x.x.x.x.x.x.',vel:.16,min:2,octave:-1})],
  clean:[L('kick',{pattern:'x...x...x...x...',vel:.45,min:2}),L('clap',{pattern:'....x.......x...',vel:.22,min:2}),L('arp',{every:1,instrument:'bell',vel:.05,min:2,octave:2})],
  heavy:[L('tom',{pattern:'x.x.x..xx.x.x..x',vel:.5,min:2}),L('kick',{pattern:'x..x..x...x..x..',vel:.6,min:2}),L('snare',{pattern:'....x.......x..x',vel:.32,min:2,tone:.6})]
 };
 const styles={
  theme:{bpm:70,root:50,mode:'aeolian',prog:[0,5,2,6],chordBars:2,gain:.9,mood:'The VOID//RUNNER theme: patient, wide, a small ship in a large universe.',layers:[L('pad',{wave:'sawtooth',cutoff:900,vel:.06,attack:2.5}),L('drone',{vel:.08}),L('motif',{instrument:'bell',everyBars:4,space:4,vel:.08,octave:1})],combat:'default'},
  vesper:{bpm:64,root:57,mode:'dorian',prog:[0,6,3,4],chordBars:2,gain:.85,mood:'Remote, weathered, humble beginnings; melancholic but hopeful.',layers:[L('pad',{wave:'triangle',cutoff:1300,vel:.07,attack:2}),L('motif',{instrument:'pluck',everyBars:4,space:3,vel:.12}),L('metal',{pattern:'..........x.....',chance:.35,vel:.05}),L('bass',{pattern:'x.......x.......',vel:.1,min:1,octave:-1})],combat:'soft'},
  meridian:{bpm:92,root:48,mode:'mixolydian',prog:[0,3,6,0],chordBars:2,gain:.8,mood:'Busy but routine; a warm, lived-in crossroads.',layers:[L('pad',{wave:'triangle',cutoff:1500,vel:.05}),L('bass',{pattern:'x.....x...x.....',vel:.12,octave:-1}),L('hat',{pattern:'..x...x...x...x.',vel:.035}),L('snare',{pattern:'....x.......x...',vel:.06,tone:1.6}),L('arp',{every:4,instrument:'pluck',vel:.045,octave:1})],combat:'default'},
  'dead-channel':{bpm:84,root:52,mode:'dorian',prog:[0,3,6,4],chordBars:2,gain:.9,mood:'Downtempo lounge with a gritty underground edge, from the bar speakers.',layers:[L('keys',{vel:.07}),L('bass',{pattern:'x..x..x...x..x..',vel:.15,octave:-1,wave:'sawtooth',cutoff:420}),L('kick',{pattern:'x.....x...x.....',vel:.45}),L('snare',{pattern:'....x.......x...',vel:.18}),L('hat',{pattern:'..x...x...x...x.',vel:.05}),L('motif',{instrument:'keys',everyBars:8,space:2,vel:.07,octave:1})]},
  'station-kepler':{family:'station',bpm:90,root:50,mode:'mixolydian',prog:[0,3,6,0],chordBars:2,gain:.75,mood:'Clean working station; Meridian\'s theme, brighter.',layers:[L('pad',{wave:'triangle',cutoff:2000,vel:.05}),L('bass',{pattern:'x.....x...x.....',vel:.11,octave:-1}),L('hat',{pattern:'..x...x...x...x.',vel:.03}),L('arp',{every:4,instrument:'bell',vel:.035,octave:1})],combat:'default'},
  'station-rusthaven':{family:'station',bpm:86,root:46,mode:'phrygian',prog:[0,1,0,6],chordBars:2,gain:.8,mood:'Salvage port: the station theme, grimier, with scrap-metal accents.',layers:[L('pad',{wave:'sawtooth',cutoff:700,vel:.05}),L('bass',{pattern:'x.....x...x.....',vel:.13,octave:-1,wave:'sawtooth',cutoff:380}),L('metal',{pattern:'......x.......x.',chance:.5,vel:.05}),L('hat',{pattern:'..x...x...x...x.',vel:.03})],combat:'heavy'},
  'station-foundry':{family:'station',bpm:80,root:43,mode:'aeolian',prog:[0,5,6,0],chordBars:2,gain:.8,mood:'Industrial: the station theme over slow hammering percussion.',layers:[L('pad',{wave:'sawtooth',cutoff:600,vel:.05}),L('tom',{pattern:'x.......x..x....',vel:.25}),L('metal',{pattern:'....x.......x...',chance:.6,vel:.05}),L('bass',{pattern:'x.......x.......',vel:.14,octave:-1})],combat:'heavy'},
  'station-belt':{family:'station',bpm:94,root:52,mode:'lydian',prog:[0,1,4,0],chordBars:2,gain:.75,mood:'Tessaly\'s commercial anchorage: the station theme, bright and polished.',layers:[L('pad',{wave:'triangle',cutoff:2400,vel:.05}),L('arp',{every:2,instrument:'pluck',vel:.04,octave:1}),L('bass',{pattern:'x.....x...x.....',vel:.11,octave:-1}),L('hat',{pattern:'..x...x...x...x.',vel:.035})],combat:'default'},
  neochinatown:{family:'district',bpm:100,root:47,mode:'aeolian',prog:[0,5,3,6],chordBars:2,gain:.8,mood:'NeoChinatown streets: dark synthwave under corporate neon.',layers:[L('pad',{wave:'sawtooth',cutoff:800,vel:.05}),L('bass',{pattern:'xxxxxxxxxxxxxxxx',vel:.09,octave:-1,wave:'sawtooth',cutoff:500}),L('hat',{pattern:'..x...x...x...x.',vel:.04}),L('snare',{pattern:'....x.......x...',vel:.12,min:1}),L('kick',{pattern:'x...x...x...x...',vel:.4,min:1})],combat:'default'},
  'district-hall':{family:'district',bpm:100,root:47,mode:'aeolian',prog:[0,5,3,6],chordBars:2,gain:.8,mood:'The Darknet District: deep bass, restrained pulse, a futuristic lead.',layers:[L('pad',{wave:'sawtooth',cutoff:950,vel:.05}),L('bass',{pattern:'x.x.x.x.x.x.x.x.',vel:.13,octave:-1,wave:'sawtooth',cutoff:450}),L('kick',{pattern:'x...x...x...x...',vel:.35}),L('hat',{pattern:'..x...x...x...x.',vel:.04}),L('motif',{instrument:'lead',everyBars:8,space:3,vel:.06,octave:1})],combat:'default'},
  'district-entry':{family:'district',bpm:100,root:47,mode:'aeolian',prog:[0,5,3,6],chordBars:2,gain:.7,mood:'Security door and badge scan: restrained and watchful.',layers:[L('drone',{vel:.08}),L('bass',{pattern:'x..x............',vel:.14,octave:-1}),L('pad',{wave:'sawtooth',cutoff:500,vel:.035})]},
  'district-store':{family:'district',bpm:100,root:47,mode:'aeolian',prog:[0,5,3,6],chordBars:2,gain:.5,mood:'Admin and Iris\'s store: quiet, controlled, never over the dialogue.',layers:[L('pad',{wave:'triangle',cutoff:1200,vel:.05}),L('arp',{every:4,instrument:'bell',vel:.03,octave:1})]},
  'district-bar':{family:'district',bpm:100,root:47,mode:'aeolian',prog:[0,5,3,6],chordBars:2,gain:.85,mood:'The District bar speakers: cyberpunk lounge with a stronger beat.',layers:[L('keys',{vel:.06}),L('bass',{pattern:'x..x..x...x..x..',vel:.14,octave:-1,wave:'sawtooth',cutoff:500}),L('kick',{pattern:'x.....x.x.......',vel:.45}),L('snare',{pattern:'....x.......x...',vel:.16}),L('hat',{pattern:'x.x.x.x.x.x.x.x.',vel:.04})]},
  'district-arcade':{family:'district',bpm:100,root:47,mode:'aeolian',prog:[0,5,3,6],chordBars:2,gain:.75,mood:'VR rigs and arcade: bright, energetic synth arpeggios.',layers:[L('arp',{every:1,instrument:'chip',vel:.035,octave:1}),L('pad',{wave:'square',cutoff:1800,vel:.03}),L('kick',{pattern:'x...x...x...x...',vel:.35}),L('hat',{pattern:'x.x.x.x.x.x.x.x.',vel:.035})]},
  'district-rest':{family:'district',bpm:100,root:47,mode:'aeolian',prog:[0,5,3,6],chordBars:4,gain:.35,mood:'Sleeping pods and meeting room: minimal, quiet, unobtrusive.',layers:[L('pad',{wave:'sine',cutoff:900,vel:.06,attack:3})]},
  'district-terrace':{family:'district',bpm:100,root:47,mode:'aeolian',prog:[0,5,3,6],chordBars:2,gain:.4,filter:550,mood:'Smoking terrace: the District\'s music muffled through the walls.',layers:[L('pad',{wave:'sawtooth',cutoff:950,vel:.05}),L('bass',{pattern:'x.x.x.x.x.x.x.x.',vel:.13,octave:-1}),L('kick',{pattern:'x...x...x...x...',vel:.35})]},
  vantor:{bpm:60,root:38,mode:'phrygian',prog:[0,1,0,6],chordBars:4,gain:.75,mood:'Underground city: low drones, distant machinery.',layers:[L('drone',{vel:.09}),L('pad',{wave:'sawtooth',cutoff:500,vel:.04,attack:3}),L('metal',{pattern:'........x.......',chance:.3,vel:.04}),L('tom',{pattern:'x...............',chance:.4,vel:.18})],combat:'heavy'},
  communion:{bpm:72,root:52,mode:'lydian',prog:[0,1,4,0],chordBars:2,gain:.8,mood:'The Vigil: ethereal, refined, devotional; a people who believe in progress.',layers:[L('choir',{vel:.05}),L('arp',{every:2,instrument:'bell',vel:.035,octave:1}),L('motif',{instrument:'bell',everyBars:4,space:4,vel:.07,octave:2}),L('kick',{pattern:'x.......x.......',vel:.25,min:1})],combat:'clean'},
  'natural-order':{bpm:88,root:43,mode:'dorian',prog:[0,6,3,4],chordBars:2,gain:.85,mood:'Holdfast: hand percussion, low strings, analog tones; resilient and human.',layers:[L('strings',{vel:.05}),L('tom',{pattern:'x..x..x...x.x...',vel:.18}),L('snare',{pattern:'....x.......x...',vel:.07,tone:.5}),L('bass',{pattern:'x.......x..x....',vel:.12,octave:-1}),L('motif',{instrument:'pluck',everyBars:4,space:3,vel:.09})],combat:'heavy'},
  space:{family:'space',bpm:60,root:48,mode:'lydian',prog:[0,5,3,4],chordBars:4,gain:.8,mood:'Open space: vast and quiet, long harmonies, real silences.',layers:[L('pad',{wave:'sawtooth',cutoff:700,vel:.05,attack:4,bars:12,of:16}),L('motif',{instrument:'bell',everyBars:16,space:6,vel:.06,octave:1}),L('drone',{vel:.05}),L('bass',{pattern:'x.......x.......',vel:.12,octave:-1,min:1})],combat:'default'},
  'space-cantor':{family:'space',bpm:60,root:52,mode:'lydian',prog:[0,1,4,0],chordBars:4,gain:.8,mood:'Cantor space: the open-space score with the Communion\'s choir and bells.',layers:[L('choir',{vel:.045,bars:12,of:16}),L('motif',{instrument:'bell',everyBars:8,space:6,vel:.06,octave:2}),L('drone',{vel:.05}),L('bass',{pattern:'x.......x.......',vel:.12,octave:-1,min:1})],combat:'clean'},
  'space-garrow':{family:'space',bpm:60,root:43,mode:'dorian',prog:[0,6,3,4],chordBars:4,gain:.8,mood:'Garrow space: the open-space score with low strings and plucked tones.',layers:[L('strings',{vel:.045,bars:12,of:16}),L('motif',{instrument:'pluck',everyBars:8,space:4,vel:.08}),L('drone',{vel:.05}),L('bass',{pattern:'x.......x.......',vel:.12,octave:-1,min:1})],combat:'heavy'},
  // The Cyber Club's own soundtrack (ncz-club-audio.js plays it from the club's speakers, never as street music). Original, generated live:
  // dark four-on-the-floor house at 124 BPM. Drop a recorded track into `files.nightclub` below to replace it.
  nightclub:{bpm:124,root:45,mode:'aeolian',prog:[0,5,3,6],chordBars:2,gain:.9,mood:'The Cyber Club: dark four-on-the-floor house under neon, our motif in bells.',layers:[L('pad',{wave:'sawtooth',cutoff:1100,vel:.05,attack:1.2}),L('kick',{pattern:'x...x...x...x...',vel:.62}),L('clap',{pattern:'....x.......x...',vel:.2}),L('bass',{pattern:'..x...x...x...x.',vel:.17,octave:-1,wave:'sawtooth',cutoff:520}),L('hat',{pattern:'..x...x...x...x.',vel:.07}),L('hat',{pattern:'x.x.x.x.x.x.x.x.',vel:.022,chance:.7}),L('arp',{every:2,instrument:'pluck',vel:.05,octave:1}),L('motif',{instrument:'bell',everyBars:8,space:4,vel:.06,octave:1})]},
  warp:{family:'space',bpm:60,root:48,mode:'lydian',prog:[0,1,4,1],chordBars:2,gain:.8,mood:'Warp: rising shimmer and a building swell.',layers:[L('pad',{wave:'sawtooth',cutoff:1600,vel:.05,attack:1.5}),L('arp',{every:2,instrument:'bell',vel:.035,octave:2}),L('swell',{everyBars:2,vel:.05})]},
  nexus:{bpm:66,root:52,mode:'lydian',prog:[0,5,3,1],chordBars:4,gain:.75,mood:'The Nexus: ethereal and melancholic over a damaged hum, with small hopeful lifts.',layers:[L('choir',{vel:.04}),L('pad',{wave:'triangle',cutoff:900,vel:.04,attack:3}),L('motif',{instrument:'bell',everyBars:8,space:5,vel:.06,octave:1}),L('metal',{pattern:'.............x..',chance:.3,vel:.025})],combat:'clean'},
  'order-homeworld':{bpm:84,root:45,mode:'mixolydian',prog:[0,3,6,0],chordBars:2,gain:.8,mood:'Natural Order homeworld: warm, grounded, hardworking; hand percussion and plucked tones.',layers:[L('strings',{vel:.045}),L('tom',{pattern:'x..x....x..x....',vel:.15}),L('snare',{pattern:'....x.......x...',vel:.05,tone:.5}),L('motif',{instrument:'pluck',everyBars:4,space:3,vel:.09}),L('bass',{pattern:'x.......x.......',vel:.1,octave:-1})],combat:'heavy'},
  danger:{bpm:66,root:45,mode:'phrygian',prog:[0,1,0,5],chordBars:2,gain:.8,mood:'Asteroids and hazards: low drones, sparse pulses, uncertain harmony.',layers:[L('drone',{vel:.09}),L('bass',{pattern:'x.......x.......',vel:.13,octave:-1}),L('metal',{pattern:'......x.........',chance:.45,vel:.05})],combat:'default'},
  derelict:{bpm:50,root:36,mode:'phrygian',prog:[0,1,0,4],chordBars:4,gain:.75,mood:'Derelict station: dark ambient, long near-silence, odd mechanical sounds.',layers:[L('drone',{vel:.09}),L('cluster',{everyBars:8,chance:.5,vel:.04}),L('metal',{pattern:'.......x........',chance:.25,vel:.035}),L('pad',{wave:'sawtooth',cutoff:400,vel:.03,attack:4,bars:3,of:8})],combat:'heavy'}
 };
 // Recorded tracks the owner supplies later: { styleId: 'void-runner/assets/audio/music/<file>.ogg' }.
 // A style with a file plays that file instead of the generated score.
 // The club's final soundtrack goes here once it exists, e.g. files.nightclub='void-runner/assets/audio/music/nightclub.ogg' (loops; no commercial music without permission).
 // 15 Nov 2026: the area soundtrack (the owner). Each area below plays a recorded loop made with ElevenLabs Music; see void-runner/assets/audio/score/LICENSES.md.
 // The generated score above stays as the fallback (a file that fails to load) and for the places that have no recording yet (stations, warp, hazards).
 const SCORE='void-runner/assets/audio/score/',track=id=>SCORE+id+'.ogg';
 // Areas added with the soundtrack. Their generated fallback borrows a neighbour's.
 styles.alley={...styles['district-entry'],gain:.8,mood:'The alley behind the District: sparse, tense, the club heard far off.'};
 styles['district-vr']={...styles['district-arcade'],gain:.7,mood:'VR play area: shimmering, weightless, inside a simulation.'};
 styles.milked={...styles['district-bar'],gain:.8,mood:'Milked: slow, glossy, late night.'};
 styles.corporate={...styles.vantor,gain:.8,mood:'Corporate District: cold, imposing, watched.'};
 styles.temple={...styles.communion,gain:.8,mood:'Zen Zephyr Temple: overtone chant, bowls, bells and drones above the city.'};
 styles['low-quay-arrival']={...styles.corporate,mood:'Low Quay landing pad and station: Night Grid Metropolis.'};
 styles['low-quay-city']={...styles.neochinatown,gain:.54,mood:'Low Quay city terrace: Midnight Orbit.'};
 styles['ncz-underground']={...styles.neochinatown,bpm:84,gain:.62,mood:'Underground NeoChinatown: bent guzheng strings, xiao and a deep electronic pulse.'};
 styles['west-quay-drive']={...styles.nightclub,gain:.72,mood:'West Quay freight roads: pulsing night drive.'};
 styles['quay-lakeside']={...styles.space,gain:.55,mood:'Coastal trails and fishing waters: spacious ambient electronics.'};
 styles['high-quay-tech']={...styles.neochinatown,gain:.68,mood:'High Quay: crystalline electronics and precise broken beats.'};
 // The owner, 15 Nov 2026: the hallway's music is the music of the whole District, at one level; only the arcade keeps its own. The rooms are still separate areas
 // (their ambience, footsteps and the door lock depend on that), they just all play the hallway's recording.
 for(const k of ['district-entry','district-store','district-bar','district-vr','district-rest'])styles[k]={...styles['district-hall'],mood:styles[k].mood};
 const files={theme:track('theme'),neochinatown:track('neochinatown'),alley:track('alley'),'district-hall':track('district-hall'),'district-entry':track('district-hall'),'district-store':track('district-hall'),
  'district-vr':track('district-hall'),'district-arcade':track('district-arcade'),'district-bar':track('district-hall'),nightclub:track('nightclub'),corporate:track('corporate'),temple:track('temple-chant'),milked:track('milked'),
  space:track('deep-space-transit'),'space-cantor':track('deep-space-transit'),'space-garrow':track('deep-space-transit'),
  'ncz-underground':track('ncz-underground'),'west-quay-drive':track('west-quay-drive'),'quay-lakeside':track('quay-lakeside'),'high-quay-tech':track('high-quay-tech'),
  'low-quay-arrival':track('low-quay-arrival'),'low-quay-city':track('low-quay-city'),
  // the pods end of the hall and the smoking terrace hear the hall's music, quieter (and through the wall on the terrace): same file, so walking between them is only a change of level
  'district-rest':track('district-hall'),'district-terrace':track('district-hall')};
 // Recordings looped sample-accurately in Web Audio (decoded when the area starts, released when it has faded out) instead of an <audio> element, whose loop can
 // leave a gap: the Temple's chant (the owner's commissioned soundtrack, 18 Nov 2026) is a 288 s loop with the seam baked in. rate: the decode rate in Hz (32 kHz stereo
 // keeps the decoded copy near 74 MB for 288 s; the file itself is lowpassed below 16 kHz). fadeIn: seconds from silence when it starts.
 const seamless={theme:{rate:32000,fadeIn:1},temple:{rate:32000,fadeIn:2.5},'low-quay-arrival':{rate:32000,fadeIn:2.5},'low-quay-city':{rate:32000,fadeIn:2.5}};
 for(const id of ['ncz-underground','west-quay-drive','quay-lakeside','high-quay-tech','space','space-cantor','space-garrow'])seamless[id]={rate:32000,fadeIn:1.5};
 for(const take of [2,3,4]){
  const id='ncz-underground-'+take;
  styles[id]=styles['ncz-underground'];files[id]=track(id);seamless[id]=seamless['ncz-underground'];
 }
 const tension=[L('drone',{vel:.06}),L('kick',{pattern:'x.......x.......',vel:.18,tone:.6}),L('metal',{pattern:'............x...',chance:.4,vel:.035})];
 function chord(style,bar){const degree=style.prog[Math.floor(bar/(style.chordBars||1))%style.prog.length];return degree;}
 function midi(style,step,octave=0){const scale=modes[style.mode],n=scale.length,o=Math.floor(step/n);return style.root+scale[((step%n)+n)%n]+12*(o+octave);}
 function triad(style,degree,octave=0){return [0,2,4].map(i=>midi(style,degree+i,octave));}
 function layersFor(style,intensity,tensionOn){return [...style.layers,...(drums[style.combat]||[]),...(tensionOn?tension:[])].filter(l=>intensity>=l.min&&intensity<=l.max);}
 const api={modes,motif,styles,drums,files,seamless,tension,chord,midi,triad,layersFor};
 if(typeof module!=='undefined')module.exports=api;else root.VoidMusicScore=api;
})(globalThis);
