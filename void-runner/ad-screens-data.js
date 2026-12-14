/* What the street advertisement screens show, and where (the owner, 16 Nov 2026).
   PURE DATA AND RULES: runs in the browser and in Node (tests/ad-screens.test.cjs). The drawing, the screens and the sound are ad-screens.js.
   How to change things is written up in docs/development/AD_SCREENS.md.

   THE WORDS ARE THE OWNER'S, VERBATIM (docs/void-runner/design-source/12-street-advertisements-owner.md): brand, tagline, punctuation and the trademark sign.
   Do not reword them and do not add to them; new ads, news or announcer lines need him. A test compares this file with his document.
   His seven space-station ads and his news stay in relay-content.json (RELAY below only says which of them the street may show).
   The Function has NO content here: its "civic notice" is the old silent poster, and it gets no voice, look or announcement without the owner. */
(function(root){
 'use strict';
 /* CATEGORIES. title: the owner's own heading (used as the small label only where `label` is set). look: the visual template in ad-screens.js (one per category,
    so a food ad never looks like a government notice). speaker: whose recorded clips are looked up for these lines (tools/audio/npc-voice-registry.json).
    speakers: the readers of a category, turn about through its ads (reader() below), so the boards are not all read by one voice (the owner, 6 Dec 2026:
    "They should have different scrolling text and voices"). The same ad is always read by the same reader, because a recording is found by reader and words.
    The broadcast voices are PROVISIONAL until the owner picks by ear (docs/development/AD_SCREENS_VOICE_AUDITION.md); a line with no clip is shown silently. */
 const CATEGORIES={
  cyber:{title:'Cybernetic enhancements',look:'cyber',speaker:'cyber-ad'},
  food:{title:'Food & beverages',look:'food',speaker:'food-ad'},
  dating:{title:'Dating & entertainment',look:'dating',speaker:'dating-ad'},
  corporate:{title:'Corporate propaganda',look:'corporate',speaker:'corporate-ad'},
  health:{title:'Healthcare',look:'health',speaker:'health-ad'},
  housing:{title:'Housing & transportation',look:'housing',speaker:'commercial-announcer',speakers:['commercial-announcer','ad-reader-polished']},
  transport:{title:'Housing & transportation',look:'transport',speaker:'ad-reader-hype',speakers:['ad-reader-hype']},
  tech:{title:'Technology & black-market services',look:'tech',speaker:'tech-ad'},
  government:{title:'Government announcements',label:'GOVERNMENT ANNOUNCEMENT',look:'government',speaker:'government-ad'},
  warflying:{title:'Pro-WarFlying advertisements',look:'warflying',speaker:'warflying-ad'},
  // The two adult nightclubs of Low Quay and High Quay (the owner, 7 Dec 2026). HARDWIRED = the MALE dancer nightclub. PLUG & PLAY = the FEMALE dancer nightclub. Never swap them.
  // Each ad names its own reader (CLUB_VOICES below), so `speaker` here is only the fallback.
  hardwired:{title:'Hardwired (male dancer nightclub)',look:'hardwired',speaker:'hw-m1'},
  plugplay:{title:'Plug & Play (female dancer nightclub)',look:'plugplay',speaker:'pp-f1'},
  // The owner's space-station ads (relay-content.json): the speaker is the segment's own.
  shipgear:{title:'Ship equipment (the owner’s space-station ads)',look:'shipgear'},
  police:{title:'Police recruitment (the owner’s space-station ads)',look:'police'},
  district:{title:'The Darknet District apparel (the owner’s space-station ad)',look:'district',district:true},
  // The two things that come round between ads.
  news:{title:'News',label:'NEWS',look:'news'},
  board:{title:'WarFlying Leadership Board',look:'board',speaker:'warflying-host'}
 };
 /* THE ADS. One entry each: {id, cat, brand, line} (a brand and its tagline), {id, cat, line} (an announcement), or {id, cat, title, lines} (a longer ad).
    Optional on any entry:
      era   a lore-timeline tag, or a list of them: the ad runs only in that era. No tag = runs in every era. NO ERAS EXIST YET (ERA below is null); the
            field is here so the content can change with the timeline later without touching the screens.
      tags  free words for later rules (none are used yet). */
 const ADS=[
  {id:'cyber-second-chances',cat:'cyber',brand:"Second Chances™",line:"Lost an arm? Upgrade your poor decisions."},
  {id:'cyber-chromedaddy',cat:'cyber',brand:"ChromeDaddy",line:"Be the man your warranty says you are."},
  {id:'cyber-memorywipe',cat:'cyber',brand:"MemoryWipe™",line:"Forget your ex. Financing available."},
  {id:'cyber-cybereyes-4k',cat:'cyber',brand:"CyberEyes 4K",line:"See red flags in unprecedented detail."},
  {id:'cyber-quietbrain',cat:'cyber',brand:"QuietBrain™",line:"Now with 80% fewer intrusive advertisements."},
  {id:'cyber-budget-bionics',cat:'cyber',brand:"Budget Bionics",line:"An arm and a leg for less than an arm and a leg."},
  {id:'cyber-egoboost-implants',cat:'cyber',brand:"EgoBoost Implants",line:"Confidence sold separately."},
  {id:'food-real-ish-chicken',cat:'food',brand:"Real-ish Chicken™",line:"Genetically convinced it's chicken."},
  {id:'food-null-energy',cat:'food',brand:"NULL Energy",line:"Sleep is a subscription you can't afford."},
  {id:'food-mamas-synthetic-noodles',cat:'food',brand:"Mama's Synthetic Noodles",line:"Just like your mother used to download."},
  {id:'food-corporate-cola',cat:'food',brand:"Corporate Cola",line:"Taste the exploitation."},
  {id:'food-tofu-exe',cat:'food',brand:"TOFU.EXE",line:"Now with downloadable flavors."},
  {id:'food-yesterdays-sushi',cat:'food',brand:"Yesterday's Sushi",line:"Tomorrow's medical emergency."},
  {id:'food-barely-beef',cat:'food',brand:"Barely Beef™",line:"12% cow. 100% attitude."},
  {id:'food-emergency-ramen',cat:'food',brand:"Emergency Ramen",line:"Just add contaminated water."},
  {id:'dating-rent-a-soulmate',cat:'dating',brand:"Rent-A-Soulmate",line:"True love starts at 49 credits per hour."},
  {id:'dating-milked',cat:'dating',brand:"Milked",line:"Come for the atmosphere. Stay because your tab is enormous."},
  {id:'dating-cyberbride',cat:'dating',brand:"CyberBride™",line:"Compatible with most major operating systems."},
  {id:'dating-divorce-exe',cat:'dating',brand:"Divorce.exe",line:"End your marriage without restarting."},
  {id:'dating-null-nightclub',cat:'dating',brand:"NULL Nightclub",line:"Lose your inhibitions. Possibly your wallet."},
  {id:'dating-ex-b-gone',cat:'dating',brand:"Ex-B-Gone™",line:"Emotional uninstall services."},
  {id:'dating-vr-paradise',cat:'dating',brand:"VR Paradise",line:"Reality is a known software defect."},
  {id:'corporate-worklife-industries',cat:'corporate',brand:"WorkLife Industries",line:"Your life. Our property."},
  {id:'corporate-obey',cat:'corporate',brand:"Obey™",line:"Independent thinking was never good for productivity."},
  {id:'corporate-corporate-security',cat:'corporate',brand:"Corporate Security",line:"Protecting shareholders from people like you."},
  {id:'corporate-freedom-plus',cat:'corporate',brand:"Freedom Plus",line:"Upgrade to premium citizenship today."},
  {id:'corporate-trustcorp',cat:'corporate',brand:"TrustCorp",line:"If we were evil, would we have such a friendly logo?"},
  {id:'corporate-employee-wellness-program',cat:'corporate',brand:"Employee Wellness Program",line:"Crying breaks are now billable."},
  {id:'corporate-rent-your-future',cat:'corporate',brand:"Rent Your Future™",line:"Ownership is an outdated concept."},
  {id:'health-medix-express',cat:'health',brand:"Medix Express",line:"Your survival is our secondary priority."},
  {id:'health-traumalite',cat:'health',brand:"TraumaLite",line:"Affordable coverage for non-fatal emergencies."},
  {id:'health-organ-overstock',cat:'health',brand:"Organ Overstock",line:"Everything must go!"},
  {id:'health-respira',cat:'health',brand:"Respira™",line:"Breathing is free for the first 30 days."},
  {id:'health-dr-patch',cat:'health',brand:"Dr. Patch",line:"Have you tried turning yourself off and on again?"},
  {id:'health-immortalife',cat:'health',brand:"ImmortaLife",line:"Live forever. Pay monthly."},
  {id:'housing-coffin-suites',cat:'housing',brand:"Coffin Suites",line:"Technically a bedroom."},
  {id:'housing-microliving',cat:'housing',brand:"MicroLiving™",line:"Now with enough space to have one regret."},
  {id:'transport-deathcab',cat:'transport',brand:"DeathCab",line:"We guarantee arrival. Not necessarily yours."},
  {id:'housing-neochinatown-apartments',cat:'housing',brand:"NeoChinatown Apartments",line:"Stunning views of other apartments."},
  {id:'housing-sleepbox',cat:'housing',brand:"SleepBox",line:"Because homelessness looks bad on your profile."},
  {id:'tech-hackmart',cat:'tech',brand:"HackMart",line:"Probably legal since 2187."},
  {id:'tech-privacy-pro',cat:'tech',brand:"Privacy Pro™",line:"We know how much privacy means to you."},
  {id:'tech-adblock-basic',cat:'tech',brand:"AdBlock Basic",line:"Watch this advertisement to block advertisements."},
  {id:'tech-identity-outlet',cat:'tech',brand:"Identity Outlet",line:"New you. No questions."},
  {id:'tech-totally-legit-cybernetics',cat:'tech',brand:"Totally Legit Cybernetics",line:"Ignore the screaming downstairs."},
  {id:'tech-databrokers-inc',cat:'tech',brand:"DataBrokers Inc.",line:"We know what you did last Tuesday."},
  {id:'tech-free-public-wi-fi',cat:'tech',brand:"Free Public Wi-Fi",line:"Your passwords are our passwords."},
  {id:'government-1',cat:'government',line:"Missing a kidney? Report unauthorized harvesting to your local authorities."},
  {id:'government-2',cat:'government',line:"Remember: Surveillance is just another word for caring."},
  {id:'government-3',cat:'government',line:"Unemployment is a choice. Forced employment is not."},
  {id:'government-4',cat:'government',line:"See something? Say something. Earn 5 credits per reported neighbor."},
  {id:'government-5',cat:'government',line:"Public executions have been postponed due to technical difficulties."},
  {id:'government-6',cat:'government',line:"Your dissatisfaction has been recorded for quality assurance."},
  {id:'government-7',cat:'government',line:"Attention citizens: Unauthorized happiness may indicate illegal substance use."},
  // Pro-WarFlying advertisements (the owner, verbatim; his line breaks inside a sentence are joined).
  {id:'warflying-playground',cat:'warflying',title:'WARFLYING — THE GALAXY IS YOUR PLAYGROUND!',lines:['Think you\'re the best scanner in the Tessaly System?','Prove it!','Download WarFlying from the App Store.','Launch your ship and start scanning.','Hit SUBMIT SCANS to upload your discoveries.','Climb the WarFlying Leaderboard!','GET SCANNING. GET RANKED. GET LEGENDARY.']},
  {id:'warflying-dominate',cat:'warflying',title:'SCAN. SUBMIT. DOMINATE.',lines:['Join the Tessaly System\'s fastest-growing WarFlying community!','Install the WarFlying App from the App Store, explore uncharted frequencies, and submit your scans to climb the global leaderboard.','Who\'s watching the watchers?','YOU ARE.']},
  {id:'warflying-glory',cat:'warflying',title:'PRIVATE FREQUENCIES. PUBLIC GLORY.',lines:['Think you\'ve got what it takes to become the Tessaly System\'s #1 WarFlyer?','DOWNLOAD. FLY. SCAN. SUBMIT.','Thousands of signals.','Hundreds of competitors.','One top spot.','Install WarFlying from your App Store today!']}
 ];

 /* ---------------------------------------------------------------- THE NIGHTCLUB CAMPAIGNS (the owner, 7 Dec 2026: docs/void-runner/design-source/13-nightclub-advertisements-owner.md)
    HARDWIRED is the MALE dancer nightclub: masculine, industrial, provocative, cocky; dark metal, amber and red light. PLUG & PLAY is the FEMALE dancer nightclub: playful,
    seductive, mischievous; pink, purple and electric blue. Do not reverse them. 36 ads, shown ONLY in Low Quay and High Quay (`places`), and weighted there (ZONES.*.weights).
    Every ad is editable per ad (name, venue, voice, script, audio file, composition, duration, weight, places, volume, enabled): see OVERRIDES / setOverride() below.
    `prompt` is what was sent to ElevenLabs (eleven_v4: the [tags] are performance directions and are not spoken); the words on the screen and the recording's lookup key are the prompt without its tags. */
 const CLUB_VOICES={
  'hw-m1':{code:'HW-M1',role:'Masculine announcer',venue:'hardwired',voiceId:'2cW6cjkWenOhW7QrnJbJ',voice:'Desmond - Trailer & Ad Voice'},
  'hw-f1':{code:'HW-F1',role:'Mischievous female announcer',venue:'hardwired',voiceId:'PhMfR7GeFidQPO3z2YAq',voice:'Jackie - Sultry, sassy, & Soulful'},
  'hw-m2':{code:'HW-M2',role:'Corporate parody announcer',venue:'hardwired',voiceId:'hkUnTG0YYap6OZmibro1',voice:'Maxim - Premium Commercial'},
  'pp-f1':{code:'PP-F1',role:'Seductive female announcer',venue:'plugplay',voiceId:'7kTHQRfmpeNlB1V4xfvV',voice:'Valerie - Sultry, Seductive, Romantic'},
  'pp-f2':{code:'PP-F2',role:'Energetic female announcer',venue:'plugplay',voiceId:'J0KADMibqki6Kui5EyUc',voice:'Elaris - bright, high, clear'},
  'pp-m1':{code:'PP-M1',role:'Corporate parody announcer',venue:'plugplay',voiceId:'eY7L7u95SA4iCJN5wCSV',voice:'Noah - Engaging American Ads & News Pro'}
 };
 const CLUB_NAMES={hardwired:'HARDWIRED',plugplay:'PLUG & PLAY'};
 const CLUB_PLACES=['lowquay','highquay'];
 // [id, voice slot, ElevenLabs prompt with its performance tags]
 const CLUB_LINES={
  hardwired:[
   ['hw-01','hw-m1','[confident] Hardwired. [short pause] Big hardware. Small uniforms.'],
   ['hw-02','hw-f1','[teasing] Come for the drinks. Stay for the bulging specifications.'],
   ['hw-03','hw-m1','[playfully] Our boys put the hard in Hardwired.'],
   ['hw-04','hw-m2','[enthusiastic] Premium male hardware. Factory-installed and fully operational.'],
   ['hw-05','hw-f1','[sarcastic] Your boyfriend has some serious competition.'],
   ['hw-06','hw-m1','[dramatically] Heavy machinery. Light clothing.'],
   ['hw-07','hw-f1','[teasing] Come compare our equipment. We encourage thorough inspections.'],
   ['hw-08','hw-f1','[playfully] Who needs a man with money when you can throw money at a man? [laughs]'],
   ['hw-09','hw-m2','[confident] Built for performance. Dressed for absolutely nothing productive.'],
   ['hw-10','hw-f1','[playfully] Rock-hard abs. Financially irresponsible evenings.'],
   ['hw-11','hw-m2','[deadpan] Our poles undergo rigorous stress testing.'],
   ['hw-12','hw-m1','[confident] More muscles than morals.'],
   ['hw-13','hw-f1','[excited] Bring your friends. Leave your standards at the door.'],
   ['hw-14','hw-m1','[playfully] Hardwired. Making husbands nervous since opening night.'],
   ['hw-15','hw-m2','[dramatically] Warning! Our equipment may exceed your recommended specifications.'],
   ['hw-long-1','hw-m1','[confident] Big muscles. Tight pants. Loose morals. Come to Hardwired, where the drinks are cold, the boys are hot, and the dress code is more of a suggestion.'],
   ['hw-long-2','hw-f1',"[playfully] Ladies, tired of disappointing hardware at home? Come inspect our premium male models at Hardwired. Bring your friends, bring your credits, and for God's sake, leave your husband at home. [laughs]"],
   ['hw-long-3','hw-m2','[deadpan] Hardwired is not responsible for relationship problems, unrealistic expectations, sudden changes in personal preferences, or spontaneous hardware comparisons. [enthusiastic] Enjoy the show!']],
  plugplay:[
   ['pp-01','pp-f1','[teasing] Plug and Play. Come get your circuits crossed.'],
   ['pp-02','pp-m1','[deadpan] Beautiful interfaces. Terrible financial decisions.'],
   ['pp-03','pp-f1','[playfully] Our girls are compatible with all kinds of bad intentions.'],
   ['pp-04','pp-f2','[excited] Less clothing. More connectivity.'],
   ['pp-05','pp-f1','[softly] Come for the curves. Stay for the connection.'],
   ['pp-06','pp-f1',"[whispers] Your girlfriend doesn't need to know. [playfully] Unless she's coming too."],
   ['pp-07','pp-m1','[enthusiastic] Premium curves. Minimal protective casing.'],
   ['pp-08','pp-f1','[teasing] Our girls know exactly which buttons to push.'],
   ['pp-09','pp-f2',"[playfully] Come recharge somewhere your wife wouldn't approve of."],
   ['pp-10','pp-f2',"[excited] Forget virtual reality. We've got much better graphics."],
   ['pp-11','pp-f1','[playfully] Good girls follow the rules. Our girls charge admission.'],
   ['pp-12','pp-m1','[enthusiastic] The only place where losing your credits feels like winning.'],
   ['pp-13','pp-f2',"[excited] Our girls are hot enough to void your cooling system's warranty."],
   ['pp-14','pp-f1','[chuckles] Come for a drink. Leave with an empty wallet and a stupid grin.'],
   ['pp-15','pp-f2','[enthusiastic] Plug and Play. No tutorials. No boring introductions. Just a damn good time.'],
   ['pp-long-1','pp-f1',"[teasing] Hey, handsome. Still spending your nights staring at a screen? Come to Plug and Play. We've got better curves, fewer pixels, and plenty of reasons to stay past your bedtime."],
   ['pp-long-2','pp-m1','[enthusiastic] Plug and Play proudly offers beautiful women, overpriced drinks, and absolutely no refunds for falling in love with the entertainment. [excited] Please spend irresponsibly!'],
   ['pp-long-3','pp-f1',"[softly] Come on, sweetheart. You've been working hard all day for those credits. Wouldn't you rather spend them on something pretty? [teasing] Plug and Play. We'll make your bad decisions feel good."]]
 };
 const stripTags=t=>String(t).replace(/\s*\[[^\]]+\]\s*/g,' ').replace(/\s+/g,' ').trim();
 // How many seconds a club line stays up when it has no recording: a little over its reading time.
 const readSecs=t=>Math.max(4,Math.round(stripTags(t).split(/\s+/).length*.42*10)/10+1);
 const COMPOSITIONS=6;   // visual compositions per venue (ad-screens.js LOOKS.hardwired / plugplay): each ad takes one, so neighbours never look alike
 /* The 2D poster art (7 Dec 2026): flat WebP images made offline from the clubs' own dancer models (Hardwired's male dancers only, Plug & Play's female
    dancers only), stored with the licensed assets and published with the site. Every ad has its own picture; a long ad has three, and each takes over
    where its phrase of the script begins (CLUB_CUES: the phrase opening the 2nd and 3rd picture). CLUB_CAST: who is in each picture (contact sheet and tests). */
 const CLUB_ART='void-runner/assets/ads/clubs/';
 const CLUB_CUES={'hw-long-1':['Come to Hardwired','and the dress code'],'hw-long-2':['Come inspect','and for God'],'hw-long-3':['unrealistic expectations','Enjoy the show'],
  'pp-long-1':['Come to Plug and Play','and plenty of reasons'],'pp-long-2':['overpriced drinks','and absolutely no refunds'],'pp-long-3':["Wouldn't you rather",'Plug and Play. We']};
 const CLUB_CAST={'hw-01':['rook'],'hw-02':['voltage'],'hw-03':['cobalt'],'hw-04':['ike'],'hw-05':['drift','slate','six','shine'],'hw-06':['rivet'],'hw-07':['copper','flint'],'hw-08':['jet'],
  'hw-09':['alloy'],'hw-10':['onyx'],'hw-11':['slate'],'hw-12':['six'],'hw-13':['ike','shine'],'hw-14':['onyx','voltage','rook'],'hw-15':['flint'],
  'hw-long-1a':['drift'],'hw-long-1b':['jet','indigo'],'hw-long-1c':['rivet'],'hw-long-2a':['alloy'],'hw-long-2b':['cobalt','copper','slate','voltage','onyx'],'hw-long-2c':['ike','six'],
  'hw-long-3a':['rook'],'hw-long-3b':['shine','flint'],'hw-long-3c':['indigo','rook','ike'],
  'pp-01':['lil-pinky'],'pp-02':['prism'],'pp-03':['velvet'],'pp-04':['east-glow'],'pp-05':['lumen'],'pp-06':['mia','cherry'],'pp-07':['satin'],'pp-08':['fuchsia'],'pp-09':['dahlia'],
  'pp-10':['peony'],'pp-11':['orchid','rouge'],'pp-12':['zinnia'],'pp-13':['east-chrome'],'pp-14':['cherry'],'pp-15':['lil-pinky','velvet','mia','east-glow'],
  'pp-long-1a':['mia'],'pp-long-1b':['lumen','prism'],'pp-long-1c':['lil-pinky'],'pp-long-2a':['peony','satin','zinnia'],'pp-long-2b':['rouge'],'pp-long-2c':['orchid'],
  'pp-long-3a':['dahlia'],'pp-long-3b':['fuchsia','velvet'],'pp-long-3c':['east-chrome','east-glow']};
 // art: [{src, from}] with from = the share of the spoken line (0..1) where that picture takes over
 const clubArt=(id,text)=>{const cues=CLUB_CUES[id];if(!cues)return [{src:CLUB_ART+id+'.webp',from:0}];
  return ['a','b','c'].map((k,i)=>({src:CLUB_ART+id+k+'.webp',from:i?Math.max(0,text.indexOf(cues[i-1]))/text.length:0}));};
 for(const [cat,list] of Object.entries(CLUB_LINES))list.forEach(([id,speaker,prompt],i)=>{
  const text=stripTags(prompt);
  ADS.push({id,cat,venue:cat,title:CLUB_NAMES[cat],titleSilent:true,lines:[text],speaker,voice:CLUB_VOICES[speaker].code,prompt,comp:i%COMPOSITIONS,hold:readSecs(prompt),weight:1,gain:1,enabled:true,places:CLUB_PLACES,art:clubArt(id,text)});
 });
 // The owner's space-station ads the street may show, by their id in relay-content.json, and the category each plays under.
 const RELAY={'ad-maneuvering-thrusters':'shipgear','ad-shield-systems':'shipgear','ad-missile-lock':'shipgear','ad-personal-defense':'shipgear',
  'ad-darknet-district-apparel':'district','police-join-the-force':'police','police-enjoy-authority':'police'};

 /* WHERE EACH CATEGORY PLAYS (proposed table; the owner has not confirmed it, so it is kept as plain data: move a word from one list to another to change it).
    A zone with speaks:false shows its screens silently. */
 const ZONES={
  oldtown:{name:'Old Town',cats:['food','dating','tech','cyber','housing','warflying','district'],speaks:true},
  port:{name:'The Port',cats:['transport','housing','health','shipgear','police','warflying'],speaks:true},
  avenue:{name:'The Avenue',cats:['food','dating','cyber','housing','transport','health','corporate','shipgear','police','warflying','district','government'],speaks:true},
  // The Function Gate end of the Avenue. The owner: no Darknet District advertisements near the Corporate District. WarFlying ads play here too (the owner, 6 Dec 2026: they "will be shown everywhere currently in the game").
  corporate:{name:'Function Gate end of the Avenue',cats:['corporate','government','health','warflying'],speaks:true},
  /* LOW QUAY and HIGH QUAY (the owner, 7 Dec 2026). Their pool is every general category (the same ads as the other cities) plus the two nightclub campaigns, which are shown
     nowhere else. weights: the share of playback each category gets. Low Quay favours clubs, High Quay favours institutions. Configurable: setWeights(). */
  lowquay:{name:'Low Quay',cats:['hardwired','plugplay','food','dating','cyber','health','housing','transport','tech','corporate','warflying'],speaks:true,weights:{hardwired:.325,plugplay:.325}},
  highquay:{name:'High Quay',cats:['hardwired','plugplay','food','health','housing','transport','tech','corporate','government','warflying'],speaks:true,weights:{hardwired:.07,plugplay:.07,corporate:.29,tech:.21,housing:.09,government:.09}}
 };
 // Quarters that are not NeoChinatown streets: their screens are placed by the scene itself (low-quay-city.js, high-quay.js), and NeoChinatown's checkpoints do not apply there.
 /* 'highway': the freight highways' roadside billboards (the owner, 7 Dec 2026: "Add the Low Quay ads along the highway without their sound. Stagger them").
    They show Low Quay's programme and never make a sound (ad-screens.js loudness); the highway scene places them (quay-freight-art.js). */
 const QUAYS=['lowquay','highquay','highway'];
 /* WHICH ZONE A SPOT IS IN. Checked top to bottom; the first match wins. rect is [x0,x1,z0,z1] in street metres (the same numbers as ncz-quarters.js).
    zone:null means NO SCREEN stands there at all (the owner: none near the Temple; its road is the East Gate's). */
 const AREAS=[
  {quarter:'avenue',rect:[106,160,-30,6],zone:null,why:'the East Gate approach: the road to the Zen Zephyr Temple stays quiet'},
  {quarter:'avenue',rect:[-6,36,-30,6],zone:'corporate',why:'the Function Gate end: the Corporate District is next door'},
  {quarter:'avenue',zone:'avenue'},
  {quarter:'oldtown',zone:'oldtown'},
  {quarter:'far-south',zone:'oldtown'},
  {quarter:'outskirts',zone:null,why:'The Outskirts: no advertisement screens (the owner, 16 Nov 2026)'},
  {quarter:'port',zone:'port'},
  {quarter:'lowquay',zone:'lowquay'},
  {quarter:'highquay',zone:'highquay'},
  {quarter:'highway',zone:'lowquay',why:'the freight highways: Low Quay\'s ads on roadside billboards, silent'}
 ];
 /* Places with their own scene. null = no advertisement screens at all. 'silent' = whatever screens the place already has stay as they are, and nothing speaks.
    (The Darknet District's own anti-WarFlying screens are district-screens.js and are not touched from here.) */
 const SCENES={temple:null,corporate:null,district:'silent',milked:null};
 /* Screens added by hand (the rest stand where the city's old posters stood). kind: 'wall' (a big screen up on a wall) or 'kiosk' (a street-level stand).
    at: [x, y, z] of the middle of the picture; faces: the compass direction the picture looks ('n' +z, 's' -z, 'e' +x, 'w' -x); w: width in metres;
    posts: true stands a wall screen on its own two legs (where no wall is behind it). */
 const PLACES=[
  {id:'port-pad',quarter:'port',kind:'wall',at:[25,9.5,-86.6],faces:'s',w:6,posts:true},
  {id:'port-passage',quarter:'port',kind:'kiosk',at:[38.2,1.55,-96],faces:'e'},
  /* LOW QUAY (7 Dec 2026, the owner: "on the sides of buildings"): wall screens hung on the building faces over pedestrian traffic, in the city's own
     coordinates (ground 8.6; low-quay.js CORE_BLOCKS). The main walk's faces of the inner blocks (x 0 east, x -14 west; staggered so no two face each
     other), the canal path's faces of the south row, and the food court's side walls above its raised walkway. None on the side passages between the
     inner and outer blocks, where the dancer windows are, nor on those blocks' passage faces; every bottom edge is over 7 m up, above every door. */
  {id:'lq-walk-e1',quarter:'lowquay',kind:'wall',at:[-.35,19.6,347],faces:'w',w:5},
  {id:'lq-walk-w1',quarter:'lowquay',kind:'wall',at:[-13.65,19.6,351],faces:'e',w:5},
  {id:'lq-walk-e2',quarter:'lowquay',kind:'wall',at:[-.35,21.6,379],faces:'w',w:5},
  {id:'lq-walk-w2',quarter:'lowquay',kind:'wall',at:[-13.65,21.6,370],faces:'e',w:5},
  {id:'lq-walk-e3',quarter:'lowquay',kind:'wall',at:[-.35,21.6,408],faces:'w',w:5},
  {id:'lq-walk-w3',quarter:'lowquay',kind:'wall',at:[-13.65,21.6,398],faces:'e',w:5},
  {id:'lq-canal-e',quarter:'lowquay',kind:'wall',at:[22,19.6,335.65],faces:'s',w:5},
  {id:'lq-canal-w',quarter:'lowquay',kind:'wall',at:[-36,19.6,335.65],faces:'s',w:5},
  {id:'lq-court-e',quarter:'lowquay',kind:'wall',at:[20.65,21.6,438],faces:'w',w:5},
  {id:'lq-court-w',quarter:'lowquay',kind:'wall',at:[-34.65,21.6,432],faces:'e',w:5},
  /* HIGH QUAY (city scene, high-quay.js blocks): on the towers' faces along the central avenue (x 0, from the rail gate north) and the cross street
     (z 0, from the freight gate west), 11.5-20.5 m up: above every shop front, door sign and resident; High Quay has no dancers. */
  {id:'hq-avenue-1',quarter:'highquay',kind:'wall',at:[-7.95,16,-134],faces:'e',w:6},
  {id:'hq-avenue-2',quarter:'highquay',kind:'wall',at:[10.45,16,-90],faces:'w',w:6},
  {id:'hq-avenue-3',quarter:'highquay',kind:'wall',at:[-6.45,16,-23],faces:'e',w:6},
  {id:'hq-avenue-4',quarter:'highquay',kind:'wall',at:[8.95,16,23],faces:'w',w:6},
  {id:'hq-avenue-5',quarter:'highquay',kind:'wall',at:[-9.45,16,88],faces:'e',w:6},
  {id:'hq-cross-1',quarter:'highquay',kind:'wall',at:[34,16,-8.95],faces:'n',w:6},
  {id:'hq-cross-2',quarter:'highquay',kind:'wall',at:[-34,16,8.45],faces:'s',w:6},
  {id:'hq-cross-3',quarter:'highquay',kind:'wall',at:[140,16,-7.95],faces:'n',w:6},
  {id:'hq-cross-4',quarter:'highquay',kind:'wall',at:[94,16,7.45],faces:'s',w:6},
  {id:'hq-cross-5',quarter:'highquay',kind:'wall',at:[-140,16,9.45],faces:'s',w:6}
 ];
 /* RECORDING SWITCHES, read by tools/audio/extract-lines.cjs. Both are OFF: the owner picks the voices by ear first, and nothing new is recorded before that.
    ads: the street's ad and announcement lines (ON since 6 Dec 2026: recorded in the provisional readers above). board: each of the owner's handles and
    "a new number one" (still OFF: his handles need a pronunciation check by ear first). */
 const RECORD={ads:true,board:false};
 // No screen stands inside a checkpoint or within this many metres of one.
 const GATE_MARGIN=3;
 // The lore era now. null: no eras exist yet, so every ad without an `era` runs and an ad with one does not.
 const ERA=null;
 // Every Nth slot of a screen's programme is news or the board (the owner: "Not every other time, but maybe every 5th").
 const EVERY=5;
 // Seconds a line stays up when it has no recording.
 const TIMING={brand:8,notice:9,title:3.4,line:5,headline:4.5,board:12,gap:.7};

 /* THE STREET-LEVEL SCREENS ON THE WALLS (the owner, 20 Nov 2026: "they would be on the side of buildings, not between the sidewalk and the street. They make the
    sidewalk feel crowded", "a little smaller", "a little less ad screens"). The old kerb stands are gone: each screen hangs flat on the building wall behind its
    old spot, bottom edge 2.8 m up (the awning is cut round it), beside the shop sign and clear of the street doors; 75% of the old 1.6 x 2.4 m picture.
    w, h: the picture; bottom: its lower edge above the pavement; out: the picture's distance in front of the building line; half: half the housing's width;
    sign: half the shop sign's width; door: half a street door's width with its frame; spots: where along its 7 m shopfront a screen may hang (metres from the middle,
    the first that is clear wins). */
 const MOUNT={w:1.2,h:1.8,bottom:2.8,out:.3,half:.72,sign:1.22,door:.75,spots:[0,-1.98,1.98]};
 // Of the street screens a quarter's shopfronts would carry, this share is kept (the owner: "a little less"; the rest are thinned out where they bunch up, see thin()).
 const KEEP_SHARE=2/3;
 /* Where along a shopfront (offset from its middle, metres) a wall screen hangs, or null where nothing fits. sign: the shopfront has a sign in its middle;
    doors: the street doors along the same building line, as offsets from the same middle; half: half the shopfront's usable length. */
 function mountOffset({sign=false,doors=[],half=3.5}={}){
  for(const o of MOUNT.spots){if(Math.abs(o)+MOUNT.half>half)continue;if(sign&&Math.abs(o)<MOUNT.sign+MOUNT.half)continue;if(doors.some(d=>Math.abs(d-o)<MOUNT.door+MOUNT.half))continue;return o;}
  return null;}
 /* Thinning (deterministic): from a list of screens [{x, y, z, side, kind}] keep `share` of them, taking out first the one that is most crowded (nearest
    neighbour on the same side of the street, then the second nearest; a street-level screen before a big wall one; then the later one), so what is left is
    evenly spread. count: how many to keep instead (the city counts the screens it had before any could not be hung). Returns a list of booleans (true = kept). */
 function thin(list,share=KEEP_SHARE,count=null){
  const n=list.length,keep=count==null?Math.round(n*share):Math.max(0,Math.min(n,count)),alive=list.map(()=>true);let left=n;
  const near=i=>{let a=1e9,b=1e9;const p=list[i];for(let j=0;j<n;j++){if(j===i||!alive[j]||list[j].side!==p.side)continue;const q=list[j],d=Math.hypot(p.x-q.x,(p.y||0)-(q.y||0),p.z-q.z);if(d<a){b=a;a=d;}else if(d<b)b=d;}return [a,b];};
  while(left>keep){let best=-1,bk=null;for(let i=0;i<n;i++){if(!alive[i])continue;const [a,b]=near(i),k=[a,b,list[i].kind==='wall'?1:0,-i];
    if(!bk||k[0]<bk[0]-1e-9||Math.abs(k[0]-bk[0])<=1e-9&&(k[1]<bk[1]-1e-9||Math.abs(k[1]-bk[1])<=1e-9&&(k[2]<bk[2]||k[2]===bk[2]&&k[3]<bk[3]))){best=i;bk=k;}}
   alive[best]=false;left--;}
  return alive;}
 const inRect=([x0,x1,z0,z1],x,z)=>x>=x0&&x<=x1&&z>=z0&&z<=z1;
 // The zone id a screen at (x, z) of a quarter belongs to; null where no screen may stand.
 function zoneAt(quarter,x,z){for(const a of AREAS)if(a.quarter===quarter&&(!a.rect||inRect(a.rect,x,z)))return a.zone;return null;}
 // May a screen stand at (x, z) of a quarter: its zone allows one and it is not in or against a checkpoint (gates: VoidQuarters.GATES).
 const allowed=(quarter,x,z,gates=[])=>{
  const stand=(root.VoidFoodStands||(typeof module!=='undefined'&&module.exports?require('./ncz-food-stands.js'):null))?.STANDS[quarter];
  return !!zoneAt(quarter,x,z)&&!gates.some(g=>x>=g.rect[0]-GATE_MARGIN&&x<=g.rect[1]+GATE_MARGIN&&z>=g.rect[2]-GATE_MARGIN&&z<=g.rect[3]+GATE_MARGIN)&&(!stand||Math.hypot(x-stand.x,z-stand.z)>=6);
 };
 const inEra=(ad,era)=>ad.era===undefined||ad.era===null?true:era!=null&&(Array.isArray(ad.era)?ad.era.includes(era):ad.era===era);
 const mulberry=seed=>{let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};};
 const hash=text=>{let h=2166136261;for(let i=0;i<text.length;i++){h^=text.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;};
 const shuffle=(list,r)=>{const a=list.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};

 /* PER-AD SETTINGS (the owner, 7 Dec 2026: "individual editing"). OVERRIDES is plain data keyed by ad id; each entry may set any of: title (the name on the screen), venue,
    speaker (the voice slot), lines (the script, one string per line), comp (visual composition 0..5), hold (seconds up when there is no recording), weight (playback weight
    against its venue's other ads), places (zone ids it may play in), gain (volume, 1 = normal), enabled (false hides it). The audio FILE of an ad is its entry in
    assets/audio/voice/extra/manifest.json (the `file` field of the line `speaker|words`). From the console: VoidAdData.setOverride('hw-03',{enabled:false}), clearOverride(id),
    setWeights('lowquay',{hardwired:.4,plugplay:.3}); a change is kept in this browser (localStorage) and applies when the scene next loads. */
 const OVERRIDES={},WEIGHT_OVERRIDES={},STORE='void-runner-ad-config-v1';
 const withOverride=ad=>OVERRIDES[ad.id]?{...ad,...OVERRIDES[ad.id]}:ad;
 const save=()=>{try{root.localStorage?.setItem(STORE,JSON.stringify({overrides:OVERRIDES,weights:WEIGHT_OVERRIDES}));}catch{}};
 function setOverride(id,patch){OVERRIDES[id]={...(OVERRIDES[id]||{}),...patch};save();return withOverride(ADS.find(a=>a.id===id)||{id});}
 function clearOverride(id){delete OVERRIDES[id];save();}
 function setWeights(zoneId,w){WEIGHT_OVERRIDES[zoneId]={...(ZONES[zoneId]?.weights||{}),...(WEIGHT_OVERRIDES[zoneId]||{}),...w};save();return weightsOf(zoneId);}
 // A zone's venue weights as fractions (the rest of the zone's ads share what is left).
 function weightsOf(zoneId){const base=WEIGHT_OVERRIDES[zoneId]||ZONES[zoneId]?.weights;if(!base)return null;const v={};let sum=0;for(const [k,x] of Object.entries(base)){v[k]=Math.max(0,+x||0);sum+=v[k];}if(sum>1)for(const k of Object.keys(v))v[k]/=sum;sum=Math.min(1,sum);return {...v,other:Math.max(0,1-sum)};}
 try{const saved=JSON.parse(root.localStorage?.getItem(STORE)||'null');if(saved){Object.assign(OVERRIDES,saved.overrides||{});Object.assign(WEIGHT_OVERRIDES,saved.weights||{});}}catch{}
 /* The ads of a zone, by category: {cat: [ad, ...]}. relay: the loaded relay-content.json (its ads are the owner's; drafts are never shown). */
 function adsFor(zoneId,{relay=null,era=ERA}={}){
  const zone=ZONES[zoneId],out={};if(!zone)return out;
  for(const cat of zone.cats){
   const own=ADS.filter(a=>a.cat===cat&&inEra(a,era)).map(withOverride).filter(a=>a.enabled!==false&&(!a.places||a.places.includes(zoneId)));
   const theirs=Object.entries(RELAY).filter(([,c])=>c===cat).map(([id])=>(relay?.segments||[]).find(s=>s.id===id&&!s.draft&&(s.kind==='ad'||s.kind==='police')))
    .filter(Boolean).map(s=>({id:s.id,cat,title:s.headline||'',lines:s.lines.slice(),speaker:s.speaker||(s.kind==='police'?'police-recruiter':'commercial-announcer'),relay:true}));
   if(own.length||theirs.length)out[cat]=[...own,...theirs];
  }
  return out;
 }
 /* A screen's programme for one zone: a list of slots, each {type:'ad', ad} or {type:'break', n} (n counts the breaks). Every EVERY-th slot is a break.
    Each ad of the zone runs once per cycle, with every category spread evenly through it (so a category's ads never bunch up, and one with a single ad
    comes round once a cycle). seed: screens with different seeds run different orders. */
 function programme(zoneId,{relay=null,era=ERA,seed=1}={}){
  const by=adsFor(zoneId,{relay,era}),cats=Object.keys(by);if(!cats.length)return [];
  const w=weightsOf(zoneId);if(w)return weightedProgramme(zoneId,by,w,seed);
  const r=mulberry(hash(zoneId+'|'+seed)),keyed=[];
  for(const c of cats){const list=shuffle(by[c],r),off=r();list.forEach((ad,i)=>keyed.push({ad,k:(i+off)/list.length}));}
  const ads=keyed.sort((a,b)=>a.k-b.k).map(x=>x.ad);
  // no category twice in a row where it can be helped
  for(let i=1;i<ads.length;i++)if(ads[i].cat===ads[i-1].cat){const j=ads.findIndex((a,k)=>k>i&&a.cat!==ads[i].cat&&a.cat!==ads[i-1].cat);if(j>0)[ads[i],ads[j]]=[ads[j],ads[i]];}
  const out=[];let n=0;
  for(const ad of ads){out.push({type:'ad',ad});if(out.length%EVERY===EVERY-1)out.push({type:'break',n:n++});}
  return out;
 }

 /* A weighted programme (Low Quay and High Quay): each slot picks a group at random by weight (a venue with a weight, or "other" for everything else), never the same group
    twice running where another has any weight, and then an ad of that group out of a shuffled bag (so every ad of a group comes round before any repeats, and the same
    voice or category is not played twice running where it can be helped). In "other", one slot in EVERY is the news or the board, as everywhere else. */
 function weightedProgramme(zoneId,by,w,seed,slots=60){
  const r=mulberry(hash(zoneId+'|w|'+seed)),groups={other:[]};
  for(const [cat,list] of Object.entries(by)){const key=w[cat]!==undefined?cat:'other';(groups[key]=groups[key]||[]).push(...list.map(ad=>({ad,weight:ad.weight===undefined?1:Math.max(0,+ad.weight||0)})));}
  for(const k of Object.keys(groups))if(k!=='other'&&!groups[k].length)delete groups[k];
  const names=Object.keys(groups).filter(k=>(w[k]||0)>0&&(k==='other'?true:groups[k].length)||k==='other'&&groups.other.length);
  // never the same group twice running skews the shares towards the lighter groups, so the draw weights are corrected until the shares that come out are the ones asked for
  const q={};let qs=0;for(const k of names){q[k]=w[k];}for(let it=0;it<40;it++){qs=0;for(const k of names){q[k]=w[k]/Math.max(.05,1-q[k]);qs+=q[k];}for(const k of names)q[k]/=qs;}
  const bags={},out=[];let last=null,lastAd=null,n=0,ads=0;
  const draw=k=>{const list=groups[k].filter(x=>x.weight>0);if(!list.length)return null;
   if(!bags[k]||!bags[k].length)bags[k]=shuffle(list,r);
   let i=bags[k].findIndex(x=>x.ad.id!==lastAd?.id&&(!lastAd||x.ad.speaker!==lastAd.speaker||x.ad.cat!==lastAd.cat)&&(x.ad.cat!==lastAd?.cat||k!=='other'));
   if(i<0)i=bags[k].findIndex(x=>x.ad.id!==lastAd?.id);if(i<0)i=0;return bags[k].splice(i,1)[0].ad;};
  for(let s=0;s<slots;s++){
   const pool=names.filter(k=>k!==last&&(w[k]||0)>0);const usable=pool.length?pool:names.filter(k=>(w[k]||0)>0);if(!usable.length)break;
   let x=r()*usable.reduce((a,k)=>a+q[k],0),k=usable[usable.length-1];for(const c of usable){x-=q[c];if(x<0){k=c;break;}}
   last=k;
   if(k==='other'&&ads>0&&r()<1/EVERY){out.push({type:'break',n:n++});continue;}
   const ad=draw(k);if(!ad){continue;}out.push({type:'ad',ad});lastAd=ad;ads++;
  }
  return out;
 }
 /* Who reads an ad: its own speaker (the owner's space-station ads carry one), else its category's readers turn about in the order the ads are listed above. */
 function reader(ad){if(ad.speaker)return ad.speaker;const c=CATEGORIES[ad.cat],list=c.speakers;if(!list||!list.length)return c.speaker;const i=ADS.filter(a=>a.cat===ad.cat).findIndex(a=>a.id===ad.id);return list[(i<0?0:i)%list.length];}
 /* How a line is READ to the recorder (tools/audio/extract-lines.cjs writes it beside the line as `speak`). The words on the screen stay exactly the owner's;
    this only stops the voice engine tripping: the trademark sign is not said, the long dash is a pause, run-together brand names are said as their words,
    capitals are not spelt out. Nothing is added or reworded. */
 const SAY=[[/™/g,''],[/\s+—\s+/g,'. '],[/TOFU\.EXE/g,'Tofu dot E X E'],[/Divorce\.exe/g,'Divorce dot E X E'],[/CyberEyes 4K/g,'Cyber Eyes four K'],[/#1/g,'number one'],[/ImmortaLife/g,'Immortal Life'],
  [/Ex-B-Gone/g,'Ex Be Gone'],[/Real-ish/g,'Real ish'],[/2187/g,'twenty-one eighty-seven'],[/WARFLYING/g,'WarFlying'],[/\bVR\b/g,'V R'],[/([a-z])([A-Z])/g,'$1 $2'],[/\b[A-Z]{2,}\b/g,w=>w[0]+w.slice(1).toLowerCase()],[/\.\.(?!\.)/g,'.'],[/\s+/g,' ']];
 function speakText(text){let s=String(text);for(const [a,b] of SAY)s=s.replace(a,b);return s.trim();}
 /* What a break shows: the WarFlying Leadership Board and the owner's news, turn about. news: the reports that may be shown now (see newsFor). With no news
    that fits, it is always the board. Returns {type:'board'} or {type:'news', segment}. */
 /* (6 Dec 2026, owner) the voice each of the owner's news stories is read in; the lines stay English on the board, the recording is in the language named. Clips: tools/audio/news-voices-import.cjs. */
 const NEWS_VOICE={'news-missing-cargo-vessel':'news-cargo-ru','news-warflying-coffee-maker':'news-coffee-en','news-station-door-repaired':'news-door-zh'};
 function breakSlot(n,news){const list=news||[];if(!list.length||n%2===0)return {type:'board'};return {type:'news',segment:list[((n-1)/2)%list.length]};}
 /* The owner's news the street may show: his own reports only (kind 'news', never a draft, never a faction's or The Function's), and only those whose story
    has happened for this player (occurred: the Relay's record of public events). */
 function newsFor(relay,occurred){return (relay?.segments||[]).filter(s=>s.kind==='news'&&!s.draft&&Array.isArray(s.lines)&&s.lines.length&&(!s.event||occurred?.[s.event]!==undefined));}
 /* One slot as something a screen can show and say. Each slide: {kind, cat, look, speaker, label, title, lines:[{text, say, hold}]}
      kind 'brand'   a brand and its tagline: one spoken line, the whole of the owner's line ("Brand — tagline")
      kind 'notice'  one announcement
      kind 'script'  a title and its lines, one at a time (the title is spoken first when it is the owner's ad title)
      kind 'news'    a headline, then the report's lines
      kind 'board'   the top five; the only thing said is #1's handle or "a new number one"
    say: the exact text a recording is looked up by (null: nothing is ever said for it). hold: seconds on screen without a recording. */
 function slide(slot,{standings=null}={}){
  if(slot.type==='board'){const c=CATEGORIES.board;return {kind:'board',cat:'board',look:c.look,speaker:c.speaker,label:standings?.header||'WARFLYING LEADERSHIP BOARD',title:'',standings,lines:[{text:standings?.spoken||'',say:standings?.spoken||null,hold:TIMING.board}]};}
  if(slot.type==='news'){const s=slot.segment,c=CATEGORIES.news;return {kind:'news',cat:'news',look:c.look,speaker:s.speaker||NEWS_VOICE[s.id]||'news-anchor',label:c.label,title:s.headline||'',id:s.id,lines:[{text:s.headline||'',say:null,hold:TIMING.headline,headline:true},...s.lines.map(t=>({text:t,say:t,hold:TIMING.line}))]};}
  const ad=slot.ad,c=CATEGORIES[ad.cat],base={cat:ad.cat,look:c.look,speaker:reader(ad),label:c.label||'',id:ad.id};
  if(ad.brand){const full=ad.brand+' — '+ad.line;return {...base,kind:'brand',title:ad.brand,lines:[{text:ad.line,say:full,hold:TIMING.brand}]};}
  if(ad.lines)return {...base,kind:'script',title:ad.title,...(ad.venue?{venue:ad.venue,variant:ad.comp||0,art:ad.art||null}:{}),gain:ad.gain??1,lines:[...(ad.relay||!ad.title||ad.titleSilent?[]:[{text:ad.title,say:ad.title,hold:TIMING.title,title:true}]),...ad.lines.map(t=>({text:t,say:t,hold:ad.hold||TIMING.line}))]};
  return {...base,kind:'notice',title:'',lines:[{text:ad.line,say:ad.line,hold:TIMING.notice}]};
 }
 // Every line a voice could ever say on a street screen, as {speaker, text, cat, id}: the recording list (see the audition plan). Board handles are separate.
 function spokenLines(relay){const out=[];for(const z of Object.keys(ZONES))for(const list of Object.values(adsFor(z,{relay})))for(const ad of list)for(const l of slide({type:'ad',ad}).lines)if(l.say&&!out.some(o=>o.text===l.say&&o.speaker===reader(ad)))out.push({speaker:reader(ad),text:l.say,cat:ad.cat,id:ad.id,relay:!!ad.relay,...(ad.relay?{}:{speak:speakText(l.say)})});return out;}
 const api={CLUB_ART,CLUB_CUES,CLUB_CAST,CLUB_VOICES,CLUB_LINES,CLUB_NAMES,CLUB_PLACES,COMPOSITIONS,QUAYS,OVERRIDES,setOverride,clearOverride,setWeights,weightsOf,weightedProgramme,stripTags,withOverride,NEWS_VOICE,CATEGORIES,ADS,RELAY,ZONES,AREAS,SCENES,PLACES,ERA,EVERY,TIMING,GATE_MARGIN,RECORD,MOUNT,KEEP_SHARE,zoneAt,allowed,mountOffset,thin,inEra,adsFor,programme,breakSlot,newsFor,slide,spokenLines,reader,speakText,hash,mulberry};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.VoidAdData=api;
})(typeof globalThis!=='undefined'?globalThis:this);
