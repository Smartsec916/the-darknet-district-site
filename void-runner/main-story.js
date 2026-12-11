/* THE MAIN STORYLINE (pure data and rules: browser and Node tests; no DOM, no network). Loaded for every player before mission-content.js.
   MISSION NUMBERS (the owner, 17 Nov 2026: "I also need a backend Mission numbering system, as well as names"): every mission carries a stable number and a name,
   shown as "Mission 001 — Awakening". Numbers are unique, zero-padded to three digits, given in order, and NEVER reused once used, even after a mission is removed.
   NUMBERS below is the shipped ledger of every number ever used (number → mission id). It must equal void-runner/save-manifest.json missionNumbers (a test checks),
   and the server's publish check also keeps every number it has published (void_runner_live_content.py). Internal ids stay stable and separate from numbers.
   MISSION 001 — AWAKENING is the owner's own mission, APPROVED 17 Nov 2026 (his words are in VOID_RUNNER_HANDOFF.md §11). Admin's introduction to The Darknet District
   (what he says in person at step 3; step 4 is done when that conversation closes) is NOT written yet: the one line below is a clearly marked placeholder for the owner. It is shown only in the Mission Editor and in draft play; the game never
   shows it to live players (mission-content.js speak() drops placeholder lines outside draft play).
   MISSION 002 — EYES ON THE STREET is the owner's too, APPROVED 17 Nov 2026 (VOID_RUNNER_HANDOFF.md §11): Admin offers it in person after Awakening (ACCEPT / NOT NOW; a player who
   declines can come back), then: walk into NULL (a place trigger; Admin's Comms call about the V1 camera), photograph Juno Vex at NULL's bar (the photo must really show her),
   send the photo to Admin in Messages, and return to him: 100 credits and better standing with Admin (story.relationships.admin), paid once.
   This tree runs in the game through mission-content.js treeEvent, the same adapter as the owner's own trees; the Mission Editor edits it as the tree "Awakening"
   (the owner calls it the Awakening Tree; it was shown as "Main storyline" until 17 Nov 2026; its id main-storyline never changes).
   MISSION 003 — CORPORATE CONNECTIONS is the owner's, APPROVED 17 Nov 2026 (VOID_RUNNER_HANDOFF.md §11, his words verbatim): Admin's briefing in person after Eyes on the Street
   (ACCEPT / NOT NOW, as 002), walk into Milked (Far South), Eva at reception (the staff-only door opens for this player: story flag mf_milkedStaff), Fish in her office
   (her Mandarin line with the V1's English translation over it), Fish is added to the V1 contacts and followed on Social, and the mission ends ("Await Fish's response").
   Her follow-up call starts Mission 004 10 active minutes after leaving Milked.
   Lines marked in PROPOSED below are Claude's short drafts of what the owner described but did not write word for word: text only (no voice) until he approves them. */
(function(root){
 'use strict';
 const TREE_ID='main-storyline';
 // The ledger: every number ever used. Append only. A removed mission keeps its number here forever.
 const NUMBERS={1:'m001-awakening',2:'m002-eyes-on-the-street',3:'m003-corporate-connections',4:'m004-a-promising-investment',5:'m005-behind-closed-doors',6:'m006-hostile-takeover',7:'m007-the-house-always-wins',8:'m008-private-network',9:'m009-ghost-in-the-network',10:'m010-the-price-of-admission',11:'m011-leverage',12:'m012-first-cargo-delivery',13:'m013-west-quay-delivery',14:'m014-two-deliveries',15:'m015-unaccounted-for'};
 const PLACEHOLDER='[Write Admin\'s introduction to The Darknet District here]';
 const isPlaceholder=t=>typeof t==='string'&&/^\s*\[(?:[^\]:]{1,20}:\s*)?write\b/i.test(t);
 const pad=n=>String(n).padStart(3,'0');
 /* "Mission 001 — Awakening" (no number: just the name). */
 const label=(number,title)=>Number.isInteger(number)&&number>0?'Mission '+pad(number)+(title?' — '+title:''):String(title||'');
 const AWAKENING={id:'m001-awakening',number:1,title:'Awakening',type:'main',category:'Main storyline / Introduction',giver:'admin',location:'district',objective:'Locate Admin',description:'',
  // HOW IT STARTS (the owner, 17 Nov 2026): "\"You're awake. Good. When you're ready, come find me. We need to talk.\" comes through Comms. But then they must meet with Admin.
  // Then he says a line in person." A Comms call from Admin on the first exit from the pod; the meeting is in person (step 3, his lines are what is said when it is done).
  start:{how:'notification',channel:'comms',from:'admin',header:'ADMIN // INCOMING MESSAGE',text:'You\'re awake. Good.\nWhen you\'re ready, come find me. We need to talk.',when:{kind:'pod-exit'}},
  offer:[],
  objectives:[
   {id:'exit-pod',kind:'pod-exit',label:'Exit the Sleeping Pod.',npc:'',place:'',item:'',say:[],early:[]},
   {id:'message',kind:'message',label:'Receive Admin\'s message.',npc:'',place:'',item:'',say:[],early:[]},
   {id:'speak',kind:'talk',npc:'admin',label:'Find and speak with Admin.',place:'',item:'',say:[{who:'admin',text:PLACEHOLDER}],early:[]},
   {id:'introduction',kind:'hear',npc:'admin',label:'Receive an introduction to The Darknet District.',place:'',item:'',say:[],early:[]}],
  ending:{npc:'',place:'',label:'',say:[]},choices:[],unlocks:[]};
 // MISSION 002 (the owner's words, verbatim; text only until recorded). Players see the name only.
 const A=t=>({who:'admin',text:t});
 const EYES={id:'m002-eyes-on-the-street',number:2,title:'Eyes on the Street',type:'main',category:'Intelligence gathering / Reconnaissance',giver:'admin',description:'',
  start:{how:'person',accept:true,no:'NOT NOW'},   // in person: Admin offers it, the player can ACCEPT or say NOT NOW (and come back later); NOT NOW kept as its label (the default is DENY since 19 Nov 2026)
  offer:[A('I heard you\'re looking for work.'),A('Before I trust you with anything important, I need you to do a little reconnaissance.'),
   A('Head outside. Across the street, you\'ll find a nightclub called NULL. There\'s someone hanging out in there I need you to take their picture so I can scrape it for more data'),A('I\'ll mark their location')],
  objectives:[
   // the first LOCATION TRIGGER: done when the player is inside NULL; what is said then reaches the V1 as a Comms call from Admin
   {id:'enter-null',kind:'enter',place:'null',label:'Go to NULL, across the street.',via:'comms',npc:'',item:'',early:[],
    say:[A('Your V1 has a camera. Press L to open your device, then select the Camera app.'),A('Point it at the target. Your device should identify them automatically.'),A('Left click will take a picture'),A('You can also zoom with the camera by using the mouse wheel'),
     A('Once you\'ve taken the photograph, open Messages, select my conversation, attach the photograph, and send it to me.'),A('Nothing complicated. Just keep your eyes open.')]},
   // the photo must show BOTH Juno Vex and Halden Reyes, the man she is talking with (the owner, 17 Nov 2026): each in the frame, within 15 m, not blocked, in the same photo
   {id:'photograph',kind:'photo',npc:'juno-vex',subjects:['juno-vex','halden-reyes'],label:'Photograph the target.',place:'',item:'',say:[],early:[]},
   {id:'send-photo',kind:'send-photo',npc:'admin',subject:'juno-vex',subjects:['juno-vex','halden-reyes'],label:'Send the photo to Admin.',place:'',item:'',early:[],
    say:[A('Received. That\'s exactly what I needed. Come back when you\'re ready.')],wrong:[A('That\'s not the person I\'m looking for. Check the description and try again.')]},
   {id:'return',kind:'talk',npc:'admin',label:'Return to Admin.',place:'',item:'',early:[],say:[A('Not bad. You can follow instructions and keep a low profile. I might have more work for you.')]}],
  rewards:100,ending:{npc:'',place:'',label:'',say:[]},choices:[],unlocks:[{kind:'reputation',id:'admin',amount:10}]};
 // MISSION 003 (the owner's words verbatim where he wrote them; the PROPOSED lines are drafts awaiting his approval). Players see the name only. No reward (none specified).
 const EVA=t=>({who:'milked-eva',text:t}),FISH=t=>({who:'milked-fish',text:t}),YOU=t=>({who:'You',text:t}),V1T=t=>({who:'v1-translator',text:t});
 // The PROPOSED drafts (Claude's wording, 17 Nov 2026; text only until the owner approves them; editable in the Mission Editor). Eva's tone (the owner: "this game is made to make
 // people uncomfortable about possible futures and cultural changes through time"): cheerful corporate normalcy about something unsettling (metrics, payouts, a donor
 // pipeline, viewers at home); the discomfort is in how ordinary she makes it sound. Non-explicit, no crude or graphic words, every performer an adult.
 // Approved by the owner 17 Nov 2026: Eva's welcome (his words) and the player's two lines to Eva. Only the player's line to Fish is still a draft.
 const APPROVED={evaWelcome:'Hey there! Welcome to Milked. First time here?',evaBusiness:'We\'re a little different from your average entertainment venue. We\'re both an adult streaming platform and a sperm bank. Our performers earn credits based on the samples collected from viewers tuning in from home.',
  evaWhy:'So, what brings you in today? Business or pleasure?',youFish:'Admin sent me. I\'m here to see Fish.',youHi:'He also said to tell you hi.'};
 APPROVED.youHalden='Admin sent me. He wants anything you can find on a man named Halden Reyes.';   // approved by the owner 18 Nov 2026
 const DRAFT={};
 const PROPOSED=Object.values(DRAFT);
 const isProposed=t=>typeof t==='string'&&PROPOSED.includes(t);
 const ZH='给我一点时间调查一下。如果有什么消息，我会给你打电话。',EN='Give me some time to work on it. I\'ll call you if anything comes up.';
 const CORPORATE={id:'m003-corporate-connections',number:3,title:'Corporate Connections',type:'main',category:'Intelligence gathering',giver:'admin',location:'milked',description:'',
  start:{how:'person',accept:true,no:'NOT NOW'},   // in person, as 002: Admin's briefing, then ACCEPT / NOT NOW
  offer:[A('I did some digging. Halden Reyes has ties to an arms dealer who works closely with The Function.'),A('I know an intel broker named Fish. She\'s a close friend of mine and works over at Milked. She might be able to tell us more.'),
   A('Head over there and let the receptionist, Eva, know you\'re there to see Fish.'),A('And tell Eva I said hi.')],
  objectives:[
   // Objective 1: done as the player walks into Milked (places.js 'milked'); the arrow then leads to Eva at reception
   {id:'travel-milked',kind:'enter',place:'milked',label:'Travel to Milked.',npc:'',item:'',say:[],early:[]},
   // Objective 2: Eva (the drafts, the player's lines, then her two recorded lines); her last line opens the staff-only door for this player (unlock mf_milkedStaff)
   {id:'speak-eva',kind:'talk',npc:'milked-eva',label:'Speak with Eva at reception.',place:'',item:'',early:[],
    say:[EVA(APPROVED.evaWelcome),EVA(APPROVED.evaBusiness),EVA(APPROVED.evaWhy),YOU(APPROVED.youFish),YOU(APPROVED.youHi),EVA('Oh, Admin! Tell him I said hi, too.'),EVA('Fish is through the staff-only door. You\'ll find her in her office.')]},
   // Objective 3: Fish answers in Mandarin; the V1 translation line right after hers (in her OWN voice, English: the owner's standard) is played over it (voice-clips.js) and shown under it as V1 TRANSLATION
   {id:'meet-fish',kind:'talk',npc:'milked-fish',label:'Meet Fish in her office.',place:'',item:'',early:[],say:[YOU(APPROVED.youHalden),FISH(ZH),V1T(EN)]},
   // Objective 4: done by itself right after Fish; her follow-up call becomes due after in-game time (FOLLOWUPS)
   {id:'await-fish',kind:'await-call',npc:'milked-fish',label:'Await Fish\'s response.',place:'',item:'',say:[],early:[]}],
  ending:{npc:'',place:'',label:'',say:[]},choices:[],
  unlocks:[{kind:'flag',id:'milkedStaff',value:true,when:'speak-eva'},{kind:'contact',id:'milked-fish',when:'meet-fish'},{kind:'follow',id:'milked-fish',when:'meet-fish'}]};
 // Fish's callback starts on the first confirmed location outside Milked after Corporate Connections. The mission
 // trigger and the diagnostic follow-up event use the same saved game clock.
 const FISH_DELAY=120;
 const FOLLOWUPS=[{event:'fish-followup-due',mission:'m004-a-promising-investment',leavePlace:'milked',after:CORPORATE.id,gameMinutes:FISH_DELAY,from:'milked-fish',channel:'comms',status:'live',note:"Fish's follow-up call starts Mission 004 (A Promising Investment)."}];
 /* ======== THE AWAKENING CONTINUATION: MISSIONS 004-011 (the owner's spec, 20 Nov 2026, APPROVED: his dialogue below is used word for word) and the FIRST CARGO
    DELIVERY tree (Mission 012). Built from the reusable mechanics of mission-mechanics.js (observe, overhear, sneak, collect, report, call, in-game wait, camera feed,
    tail, leave, flight; mission cast and evidence) and the existing ones (apartments and locations from modules, hack steps, zones and armed people, photo steps).
    Every word, place, person, reward and timer is data: the Mission Editor edits all of it.
    - Fish speaks Mandarin with the V1's English translation (the owner's standard): her Comms call (Mission 004's start and her reply in step 6) shows the owner's
      English as the V1 TRANSLATION transcript. Her Mandarin originals are NOT written here: (21 Nov 2026, at the owner's request) they are recorded in her approved voice
      with the English over them (extra/manifest.json fish-m004-zh-N / fish-m004-en-N); the call shows the Mandarin and the owner's English under it (personal-device.js).
      Mission 004's associates, 007's Juno Vex and the Blackrock associate and 010's initiate are recorded in generic placeholder voices (the owner may replace them).
      Every other new line is text only: NEEDS APPROVAL BEFORE RECORDING (docs/VOICE: the re-voice queue; nothing is generated).
    - Places: the underground tea house and fight pit are the shared tunnel network's places (places.js 'under-tea-room', 'under-fight-pit', quarter 'underground').
    - Short functional words (objective labels, notification titles, control hints naming the real keys) are Claude's; the First Cargo Delivery lines of Admin, Iris and
      Rook are APPROVED (CARGO_LINES below: the owner, 21 Nov 2026, "those all look pretty solid"). */
 const IRIS=t=>({who:'iris',text:t}),AS1=t=>({who:'tea-associate-1',text:t}),AS2=t=>({who:'tea-associate-2',text:t}),JUNO=t=>({who:'juno-vex',text:t}),BRA=t=>({who:'blackrock-associate',text:t}),ROOK=t=>({who:'rook',text:t});
 const FISH_CALL=['Hey. Remember that man Admin asked you about? Halden Reyes?','I found something interesting. He\'s the founder of a company called Veyra Dynamics. They\'re developing some impressive transportation technology, but they\'re running out of money.',
  'Juno Vex has been arranging meetings between him and a group of private investors.','What\'s strange is that I can\'t find any public records identifying these investors.','I traced some communications to two of Juno\'s associates. They\'re meeting at an underground tea house.',
  'I\'ve sent you their location.','See if you can find out who they\'re working for. And try not to make yourself noticed.'];
 const UT=-3;   // the tunnel network's floor (y), for people placed down there
 // (20 Nov 2026, the tea room host) the tea station became an island 0.8 m out from the partition with the host behind it: the two associates stand 1.05 m further east,
 // in front of it at its south end (the same 1.3 m apart, facing each other), instead of one behind the counter and the counter between them.
 // (10 Dec 2026, the owner: "Make the tea room a little bigger, and have the mission meeting be on the added side") the two associates meet in the tea room's new side
 // room: kneeling on the north and south cushions of its far table (modules.js tea-under cushion-e-n / cushion-e-s; world metres from ncz-underground.js seatsAll()),
 // facing each other across it, their feet on the cushions' tops (0.27 m above the tunnel floor). The player listens from the other table or from the main room.
 const M004={id:'m004-a-promising-investment',number:4,title:'A Promising Investment',type:'main',category:'Intelligence gathering / Eavesdropping',giver:'milked-fish',location:'under-tea-room',description:'',
  start:{how:'notification',channel:'comms',from:'milked-fish',header:'FISH // INCOMING CALL · V1 TRANSLATION',text:FISH_CALL.join('\n'),when:{kind:'game-time',mission:CORPORATE.id,value:FISH_DELAY}},
  offer:[],
  cast:[{id:'tea-associate-1',name:'Associate 1',model:'npc-office-m',place:'under-tea-room',x:-7.78,z:-98.5,y:UT+.27,yaw:1.57,clip:'floor-kneel',from:'travel',until:'overhear'},{id:'tea-associate-2',name:'Associate 2',model:'npc-executive',place:'under-tea-room',x:-6.28,z:-98.5,y:UT+.27,yaw:-1.57,clip:'floor-kneel',from:'travel',until:'overhear'}],
  evidence:[{id:'tea-talk',title:'Overheard at the tea house',kind:'audio',text:'Associate 1: "Reyes is getting desperate. He\'s running out of options."\nAssociate 2: "Has he agreed to the percentage?"\nAssociate 1: "Fifty-one. He\'s not happy about it, but he doesn\'t have much choice."\nAssociate 2: "And the admission requirement?"\nAssociate 1: "That comes later. The preliminary agreement has already been sent to his personal computer."\nAssociate 2: "The board wants this completed before the end of the week."'}],
  objectives:[
   {id:'receive-call',kind:'message',label:'Receive Fish\'s call.',npc:'',place:'',item:'',say:[],early:[]},
   // entering the tea house: Iris calls (the owner's lines)
   {id:'travel',kind:'enter',place:'under-tea-room',label:'Travel to the underground tea house.',via:'comms',npc:'',item:'',early:[],say:[IRIS('Fish brought me up to speed. Find somewhere nearby where you can hear them.'),IRIS('Don\'t get too close. You\'re just another customer having tea.')]},
   {id:'locate',kind:'observe',npc:'tea-associate-1',near:12,hold:2,label:'Locate the two associates.'},
   {id:'blend-in',kind:'observe',npc:'tea-associate-1',near:6,close:1.5,hold:6,label:'Sit or stand about five feet from the group without drawing attention.'},
   {id:'overhear',kind:'overhear',npc:'tea-associate-1',near:6,close:1.5,label:'Overhear their conversation.',
    say:[AS1('Reyes is getting desperate. He\'s running out of options.'),AS2('Has he agreed to the percentage?'),AS1('Fifty-one. He\'s not happy about it, but he doesn\'t have much choice.'),AS2('And the admission requirement?'),AS1('That comes later. The preliminary agreement has already been sent to his personal computer.'),AS2('The board wants this completed before the end of the week.')]},
   // the player reports from the V1 (REPORT TO FISH on the mission card); Fish's reply arrives as her call (English: the V1 translation)
   {id:'report',kind:'report',npc:'milked-fish',evidence:['tea-talk'],via:'comms',label:'Report the information to Fish (V1 Mission Log: REPORT TO FISH).',
    say:[FISH('Fifty-one percent? That\'s not an ordinary investment. Someone wants control of his company.'),FISH('I\'ve managed to find his residential address. I\'ll send it to you now.'),FISH('I\'ve also forwarded everything to Admin and Iris.')]}],
  ending:{npc:'',place:'',label:'',say:[]},choices:[],unlocks:[{kind:'evidence',id:'tea-talk',when:'overhear'}]};
 const REYES_LOC={id:'reyes',door:'apt-avenue-n-30',modules:[{id:'hall',type:'hall-luxury'},{id:'flat',type:'apt-luxury',number:105}],entry:'hall.street',links:[{a:'hall.d0',b:'flat.entry'}],locks:['hall.d0']};
 // (the owner, 21 Nov 2026) Iris's call comes a while after Fish's 004 reply, not in the same second: 20 in-game minutes (game-clock.js: about 1 min 40 s of play).
 // A save that already has 005 offered or running is unaffected (a start is only checked for a mission not yet offered).
 const M005_AFTER=20;
 const M005={id:'m005-behind-closed-doors',number:5,title:'Behind Closed Doors',type:'main',category:'Infiltration / Hacking',giver:'iris',location:'avenue',description:'',
  start:{how:'notification',channel:'comms',from:'iris',header:'IRIS // INCOMING CALL',text:['Fish sent me the address. Reyes is away from home at the moment, so now\'s our opportunity.','You\'re going to need to get inside his apartment.','Approach the door\'s access panel. Your device can interface with it.','I\'ll walk you through the process.'].join('\n'),when:{kind:'game-time',mission:'m004-a-promising-investment',value:M005_AFTER}},
  offer:[],apartments:[REYES_LOC],
  evidence:[{id:'br-proposal',title:'Investment proposal (Halden Reyes)',kind:'document',text:'BLACKROCK HOLDINGS\nRecipient: Veyra Dynamics\nFounder: Halden Reyes\nProposed investment: 12,000,000 CR\nEquity transfer: 51%\nVoting rights: Majority control\nAdditional conditions: Confidential\nStatus: Pending admission'},
   {id:'reyes-message',title:'Message on Halden\'s computer',kind:'document',text:'"Mr. Reyes, your preliminary agreement has been received. Further instructions regarding admission will be provided following your final approval meeting."'},
   {id:'reyes-calendar',title:'Office address and calendar entry',kind:'document',text:'Veyra Dynamics office: No. 41, The Avenue.\nCalendar: confidential investment correspondence is stored on the company\'s internal network.'}],
  objectives:[
   {id:'receive-call',kind:'message',label:'Receive Iris\'s call.',npc:'',place:'',item:'',say:[],early:[]},
   {id:'locate-building',kind:'enter',place:'avenue',label:'Locate the apartment building: No. 31, The Avenue.',npc:'',item:'',say:[],early:[]},
   {id:'find-105',kind:'apt-enter',apt:'reyes',mod:'hall',label:'Find apartment 105 (inside No. 31).',npc:'',place:'',item:'',say:[],early:[]},
   // the existing beginner hack: E at the access point beside the door, hold until the bar fills (apartments.js HACK)
   {id:'hack-door',kind:'hack',ap:'reyes/hall.d0',hold:6,stay:true,unlock:true,label:'Hack the apartment door: face the access panel beside door 105, press E and stay at the panel until the bar fills.',npc:'',place:'',item:'',say:[],early:[]},
   {id:'search',kind:'apt-enter',apt:'reyes',mod:'flat',label:'Enter and search the apartment.',npc:'',place:'',item:'',say:[],early:[]},
   {id:'computer',kind:'apt-use',apt:'reyes',mod:'flat',object:'computer',label:'Access Halden\'s computer (E at the computer).',npc:'',place:'',item:'',say:[],early:[]},
   {id:'copy',kind:'collect',evidence:'br-proposal',apt:'reyes',mod:'flat',object:'computer',label:'Obtain a copy of the investment proposal (COPY TO V1).'},
   {id:'leave',kind:'apt-leave',apt:'reyes',label:'Leave the apartment.'},
   {id:'send',kind:'report',npc:'admin',evidence:['br-proposal'],via:'comms',label:'Send the evidence to Admin (V1 Mission Log: REPORT TO ADMIN).',
    say:[A('Blackrock Holdings. I\'ve heard that name before.'),A('They\'re offering him enough money to save his company, but taking control of it in return.'),A('That\'s not unusual around here. What interests me is this admission requirement.'),A('According to his correspondence, there\'s more information on the company\'s internal network.'),A('Let\'s take a look at his office.')]}],
  ending:{npc:'',place:'',label:'',say:[]},choices:[],unlocks:[{kind:'evidence',id:'reyes-message',when:'copy'},{kind:'evidence',id:'reyes-calendar',when:'copy'}]};
 const VEYRA_LOC={id:'veyra',door:'biz-avenue-n-41',entry:'lobby.s1',modules:[{id:'lobby',type:'elevator-lobby',x:10,z:10,rot:0,floor:0},{id:'lift',type:'elevator',x:11,z:12,rot:0,floor:0},{id:'lift1',type:'elevator',x:11,z:12,rot:0,floor:1},{id:'hall',type:'hall-office',x:11,z:8,rot:0,floor:1},{id:'office',type:'office-floor',x:10,z:3,rot:0,floor:1,lightsOff:true},{id:'store',type:'storage',x:9,z:8,rot:0,floor:1},{id:'side',type:'office-private',x:8,z:4,rot:0,floor:1,lightsOff:true}]};
 const M006={id:'m006-hostile-takeover',number:6,title:'Hostile Takeover',type:'main',category:'Stealth / Corporate infiltration',giver:'iris',location:'avenue',description:'',
  start:{how:'notification',channel:'notify',from:'admin',text:'Veyra Dynamics office: No. 41, The Avenue. After business hours.',when:{kind:'after-mission',mission:'m005-behind-closed-doors'}},
  offer:[],apartments:[VEYRA_LOC],
  // security on the office floor (NEUTRAL: they do not shoot; being seen sends the player back to the street: sneak / unseen). night-guard (the owner, 10 Dec 2026, his choice of three): a loop on the east side, from the manager's door down past the meeting area and back, so the goal is
  // guarded. Its first route (a rectangle through the cubicles, starting inside a partition's collision) never moved.
  // night-guard REMOVED (the owner, 11 Dec 2026: "remove one of the robots in the office. The one nearest the bosses computer"): one robot is left, hall-guard.
  // hall-guard (the owner, 10 Dec 2026: not up and down the hallway toward the elevator, but sideways "in the office", and "another side office that it also walks into"):
  // along the office's east-west aisle, from its east end through the west door into the side office and back. Its id is kept.
  combat:{places:{veyra:'neutral'},armed:[{id:'hall-guard',at:'veyra/office',figure:'robot',role:'patrol',x:5,z:0,yaw:-1.5708,route:[[-8,0]]}],onDeath:'retry'},
  evidence:[{id:'br-letters',title:'Halden Reyes and Blackrock: correspondence',kind:'document',text:'Confidential correspondence between Halden Reyes and Blackrock Holdings (Veyra Dynamics internal network, manager\'s computer).'},
   {id:'br-portfolio',title:'Presentation: businesses Blackrock has funded',kind:'document',text:'An attached presentation lists several businesses that Blackrock has successfully funded under similar investment arrangements.'},
   {id:'br-induction',title:'BLACKROCK — INTERNAL COMMUNICATION',kind:'document',text:'BLACKROCK — INTERNAL COMMUNICATION\nCandidate: Halden Reyes\nSponsor: Juno Vex\nAdmission status: Approved\nCouncil attendance: Six confirmed\nInduction documentation: Mandatory audiovisual recording\nChamber location: Restricted\n\n"Juno, I\'ll be at the usual place watching the fights. Meet me there before the induction. We need to confirm the surveillance arrangements."'}],
  objectives:[
   {id:'enter',kind:'apt-enter',apt:'veyra',mod:'lobby',label:'Enter the office building.',via:'comms',npc:'',place:'',item:'',early:[],
    say:[IRIS('There\'s security inside. Watch how they move before you go anywhere.'),IRIS('Use the furniture and corners to stay out of sight.'),IRIS('You\'re looking for the manager\'s computer. We want information, not a confrontation.')]},
   // unseen (the owner, 10 Dec 2026: "It obviously should be able to see you in the elevator, but can't"): security looks for the player from the moment the cab arrives
   // on the office floor, not only once they have stepped into the hall (the guards exist only on their own floor, so the ground-floor lobby is unaffected)
   {id:'reach-floor',kind:'apt-enter',apt:'veyra',mod:'hall',unseen:true,label:'Reach the office floor (the elevator: E at its buttons).',npc:'',place:'',item:'',say:[],early:[]},
   {id:'avoid-guard',kind:'sneak',apt:'veyra',mod:'office',label:'Avoid the security guard (crouch to be seen less; seen: you are put back outside).'},
   {id:'manager-pc',kind:'apt-use',apt:'veyra',mod:'office',object:'manager-pc',unseen:true,label:'Access the manager\'s computer.',npc:'',place:'',item:'',say:[],early:[]},
   {id:'download',kind:'collect',evidence:'br-letters',apt:'veyra',mod:'office',object:'manager-pc',unseen:true,label:'Download internal communications (COPY TO V1).'},
   {id:'documents',kind:'collect',evidence:'br-induction',apt:'veyra',mod:'office',object:'manager-pc',unseen:true,label:'Locate the investment agreement and supporting documentation (COPY TO V1).'},
   // (the owner, 21 Nov 2026) seen on the way out: a guard shouts, a few seconds to get out of sight, then the guards open fire (mission-mechanics.js spottedStep)
   {id:'leave',kind:'apt-leave',apt:'veyra',unseen:true,onSpotted:'alarm',label:'Escape to the street. Stay out of sight to avoid an alarm.'},
   {id:'admin-call',kind:'call',via:'comms',label:'Receive Admin\'s call on the V1.',say:[A('I had Fish look into those other companies.'),A('Almost every one of their founders has been involved in some kind of public scandal shortly after receiving funding.'),A('That\'s a hell of a coincidence.')]},
   {id:'iris-call',kind:'call',via:'comms',delay:4,label:'Receive Iris\'s call on the V1.',say:[IRIS('The induction document mentions a mandatory recording.'),IRIS('Whatever happens during this admission ceremony, Blackrock wants a permanent record of it.'),IRIS('If we can find out where they\'re recording it, we might finally understand what they\'re doing.')]},
   {id:'admin-next',kind:'call',via:'comms',delay:4,label:'Receive Admin\'s call on the V1.',say:[A('Sounds like Juno has another meeting scheduled. Let\'s see what we can learn from that.')]}],
  ending:{npc:'',place:'',label:'',say:[]},choices:[],unlocks:[{kind:'evidence',id:'br-portfolio',when:'documents'}]};
 // The associate's walk in Far South: up the tunnel stairs in the west yard (ncz-backalleys.js under-farsouth), along the west back alley, out onto Main Street to No. 166's back entrance
 const FS_ROUTE=[[36.2,-187.5],[37.5,-186],[37.5,-172.5],[48,-172.5],[52.6,-171.4],[52.6,-166.3]];
 // (21 Nov 2026) models swapped to match the owner's script: Juno Vex is "her" (npc-cyber-exec, a woman), the Blackrock associate "he" (npc-fixer, a man), in the arena and on the street
 const M007={id:'m007-the-house-always-wins',number:7,title:'The House Always Wins',type:'main',category:'Surveillance / Following',giver:'iris',location:'under-fight-pit',description:'',
  start:{how:'notification',channel:'comms',from:'iris',header:'IRIS // INCOMING CALL',text:['Juno\'s already inside. Find her and keep your distance.','There are enough people down there that you should be able to blend in.'].join('\n'),when:{kind:'after-mission',mission:'m006-hostile-takeover'}},
  offer:[],
  cast:[{id:'juno-vex',name:'Juno Vex',model:'npc-cyber-exec',place:'under-fight-pit',x:-16.6,z:-141.4,y:UT,yaw:1.57,clip:'talk',until:'photograph'},{id:'blackrock-associate',name:'Blackrock associate',model:'npc-fixer',place:'under-fight-pit',x:-15.4,z:-141.4,y:UT,yaw:-1.57,clip:'listen',until:'photograph'},
   {id:'spectator-1',name:'Spectator',model:'npc-club-m',place:'under-fight-pit',x:-12.4,z:-135.4,y:UT,yaw:3.14,clip:'cheer'},{id:'spectator-2',name:'Spectator',model:'npc-merc',place:'under-fight-pit',x:-14,z:-135.4,y:UT,yaw:3.14,clip:'cheer'},{id:'spectator-3',name:'Spectator',model:'npc-casual-f',place:'under-fight-pit',x:-10.8,z:-136.2,y:UT,yaw:-2.6,clip:'watch'},
   {id:'associate-street',name:'Blackrock associate',model:'npc-fixer',place:'far-south',x:FS_ROUTE[0][0],z:FS_ROUTE[0][1],y:0,clip:'walk',route:FS_ROUTE,speed:1.2,from:'follow',until:'follow'},
   {id:'blackrock-entrance',name:'Commercial back entrance',model:'marker',place:'far-south',x:52.6,z:-166.4,y:1.2,from:'follow'}],
  evidence:[{id:'arena-talk',title:'Juno Vex and the Blackrock associate',kind:'audio',text:'Juno Vex: "Is everything prepared for Reyes?"\nBlackrock associate: "The chamber is ready. All six members have confirmed."\nJuno Vex: "Make sure the recording system is operational. We don\'t want a repeat of the last induction."\nBlackrock associate: "It\'s been moved onto a private network. The recording equipment is connected directly to the corporate facility."\nJuno Vex: "Good. Let me know when everything\'s ready."'}],
  objectives:[
   {id:'receive-call',kind:'message',label:'Receive Iris\'s call.',npc:'',place:'',item:'',say:[],early:[]},
   {id:'enter-arena',kind:'enter',place:'under-fight-pit',label:'Enter the underground fighting arena.',npc:'',item:'',say:[],early:[]},
   {id:'find-juno',kind:'observe',npc:'juno-vex',near:15,hold:2,label:'Locate Juno Vex.'},
   {id:'observe',kind:'overhear',npc:'juno-vex',near:8,close:2,label:'Observe her meeting with a Blackrock associate (blend in with the spectators; not too close).',
    say:[JUNO('Is everything prepared for Reyes?'),BRA('The chamber is ready. All six members have confirmed.'),JUNO('Make sure the recording system is operational. We don\'t want a repeat of the last induction.'),BRA('It\'s been moved onto a private network. The recording equipment is connected directly to the corporate facility.'),JUNO('Good. Let me know when everything\'s ready.')]},
   {id:'photograph',kind:'photo',npc:'blackrock-associate',label:'Photograph the associate (V1 Camera: L, Camera app, left click).',place:'',item:'',say:[],early:[]},
   {id:'follow',kind:'tail',npc:'associate-street',near:25,close:3,label:'Follow the associate when he leaves: he comes up the stairs into Far South. Keep your distance.'},
   {id:'see-entrance',kind:'observe',npc:'blackrock-entrance',near:20,hold:1,label:'Observe him entering a commercial back entrance.'},
   {id:'photo-entrance',kind:'photo',npc:'blackrock-entrance',label:'Photograph the entrance.',place:'',item:'',say:[],early:[]},
   {id:'send-location',kind:'report',npc:'iris',via:'comms',label:'Send its location to Iris (V1 Mission Log: REPORT TO IRIS).',
    say:[IRIS('Fish identified the person you photographed.'),IRIS('He works for a surveillance contractor that maintains private security equipment for several corporations.'),IRIS('That building appears to be one of their maintenance offices.'),IRIS('Get me a look inside. We need to find out where that camera system connects.')]}],
  ending:{npc:'',place:'',label:'',say:[]},choices:[],unlocks:[{kind:'evidence',id:'arena-talk',when:'observe'}]};
 const CONTRACTOR_LOC={id:'contractor',door:'biz-main-w-166',from:'enter',entry:'shop.s1',modules:[{id:'shop',type:'shop-back',x:10,z:10,rot:0,floor:0},{id:'hall',type:'hall-commercial',x:11,z:13,rot:0,floor:0},{id:'store',type:'storage',x:8,z:10,rot:0,floor:0},{id:'maint',type:'maint-corridor',x:13,z:10,rot:0,floor:0}]};
 const M008={id:'m008-private-network',number:8,title:'Private Network',type:'main',category:'Commercial infiltration / Network investigation',giver:'iris',location:'far-south',description:'',
  start:{how:'notification',channel:'notify',from:'iris',text:'Surveillance contractor\'s maintenance office: No. 166, Main Street (Far South), back entrance.',when:{kind:'after-mission',mission:'m007-the-house-always-wins'}},
  offer:[],apartments:[CONTRACTOR_LOC],cast:[{id:'blackrock-entrance',name:'Commercial back entrance',model:'marker',place:'far-south',x:52.6,z:-166.4,y:1.2,until:'locate'}],
  evidence:[{id:'br04-route',title:'Junction panel: where the camera network goes',kind:'document',text:'Camera BR-04 — private network route.\nArchive destination: Corporate server facility (Corporate District).'},
   {id:'br04-record',title:'BLACKROCK PRIVATE SURVEILLANCE — BR-04',kind:'document',text:'BLACKROCK PRIVATE SURVEILLANCE\nCamera: BR-04\nLocation: Restricted basement chamber\nAudio capture: Enabled\nRecording: Mandatory\nNetwork access: Internal only\nArchive destination: Corporate server facility\nScheduled activation: Next approved induction'}],
  objectives:[
   {id:'locate',kind:'observe',npc:'blackrock-entrance',near:8,hold:1,label:'Locate the commercial entrance (No. 166, Main Street, Far South).'},
   {id:'hack-panel',kind:'hack',ap:'biz-main-w-166',hold:8,stay:true,unlock:true,label:'Hack the access panel (E at the panel beside the door; stay until the bar fills).',npc:'',place:'',item:'',say:[],early:[]},
   {id:'enter',kind:'apt-enter',apt:'contractor',label:'Enter the maintenance office.',npc:'',place:'',item:'',say:[],early:[]},
   {id:'terminals',kind:'apt-use',apt:'contractor',mod:'shop',object:'computer',label:'Search the available computer terminals.',npc:'',place:'',item:'',say:[],early:[]},
   {id:'junction',kind:'apt-use',apt:'contractor',mod:'maint',object:'panel',label:'Access the junction panel (in the maintenance corridor).',npc:'',place:'',item:'',say:[],early:[]},
   {id:'destination',kind:'collect',evidence:'br04-route',apt:'contractor',mod:'maint',object:'panel',label:'Locate the surveillance network\'s destination (COPY TO V1).'},
   {id:'records',kind:'collect',evidence:'br04-record',apt:'contractor',mod:'shop',object:'computer',label:'Obtain the camera\'s maintenance records (the back room\'s computer: COPY TO V1).'},
   {id:'leave',kind:'apt-leave',apt:'contractor',via:'comms',label:'Leave the building.',
    say:[IRIS('BR-04. That\'s our camera.'),IRIS('The feed is routed through a private server facility in the Corporate District. We won\'t be able to access it from here.'),IRIS('But now we know exactly where to look.'),IRIS('I\'ve marked the facility on your map. We\'re going to have to get inside.')]}],
  ending:{npc:'',place:'',label:'',say:[]},choices:[],unlocks:[]};
 // The network facility behind the Corporate District's MAINTENANCE DOOR (the back alley; corporate.js corp-back-door; apartments.js CORP_DOORS)
 const FACILITY_LOC={id:'facility',door:'biz-corp-s-40',from:'patrols',entry:'maint.s0',modules:[{id:'maint',type:'maint-corridor',x:10,z:10,rot:0,floor:0},{id:'lobby',type:'elevator-lobby',x:9,z:13,rot:0,floor:0},{id:'hall',type:'hall-office',x:6,z:11,rot:1,floor:0},{id:'security',type:'bar-back',x:11,z:10,rot:0,floor:0},{id:'servers',type:'server-room',x:9,z:15,rot:0,floor:0}]};
 const M009={id:'m009-ghost-in-the-network',number:9,title:'Ghost in the Network',type:'main',category:'Corporate infiltration / Advanced hacking',giver:'iris',location:'corporate',description:'',
  start:{how:'notification',channel:'notify',from:'iris',text:'Blackrock network facility: the Corporate District, the maintenance door on the back alley. Marked on your map.',when:{kind:'after-mission',mission:'m008-private-network'}},
  offer:[],apartments:[FACILITY_LOC],
  combat:{places:{facility:'neutral'},armed:[{id:'lobby-guard',at:'facility/lobby',figure:'security',role:'patrol',x:-2,z:0,yaw:1.57,route:[[2,0]]},{id:'security-guard',at:'facility/security',figure:'security',role:'guard',x:1.5,z:1.5,yaw:3.14}],onDeath:'retry'},
  cast:[{id:'facility-door',name:'Maintenance door',model:'marker',place:'corporate',x:-40,z:-90.4,y:1.2,until:'locate'}],
  objectives:[
   {id:'travel',kind:'enter',place:'corporate',via:'comms',label:'Travel to the Corporate District through the Function Gate.',npc:'',item:'',early:[],
    say:[IRIS('The camera feed is on a private network. Once you\'re at the core server, I should be able to establish a connection.'),IRIS('Don\'t touch anything unnecessary. We\'re not here to shut them down.')]},
   {id:'locate',kind:'observe',npc:'facility-door',near:10,hold:1,label:'Locate the network facility (the maintenance door, back alley).'},
   {id:'access',kind:'hack',ap:'biz-corp-s-40',hold:8,stay:true,unlock:true,label:'Obtain access to the restricted area (hack the keypad: E, stay until the bar fills).',npc:'',place:'',item:'',say:[],early:[]},
   {id:'patrols',kind:'sneak',apt:'facility',mod:'servers',label:'Avoid security patrols.'},
   {id:'server-room',kind:'apt-enter',apt:'facility',mod:'servers',unseen:true,label:'Enter the server room.',npc:'',place:'',item:'',say:[],early:[]},
   {id:'core',kind:'apt-use',apt:'facility',mod:'servers',object:'core',unseen:true,label:'Locate the core server rack.',npc:'',place:'',item:'',say:[],early:[]},
   {id:'advanced-hack',kind:'hack',ap:'facility/servers.s1',hold:20,stay:true,unseen:true,label:'Complete an advanced hacking challenge (the server room\'s access point: E, stay 20 seconds).',npc:'',place:'',item:'',say:[],early:[]},
   {id:'find-br04',kind:'apt-use',apt:'facility',mod:'servers',object:'terminal',unseen:true,label:'Locate camera BR-04 (the server room terminal).',npc:'',place:'',item:'',say:[],early:[]},
   {id:'remote-access',kind:'apt-use',apt:'facility',mod:'servers',object:'core',unseen:true,via:'comms',label:'Establish remote access through the V1 (E at the core rack).',npc:'',place:'',item:'',early:[],
    say:[IRIS('That\'s it. I\'ve established a connection to the camera.'),IRIS('The camera isn\'t transmitting yet, but I\'ve configured your device to notify you the moment it becomes active.'),IRIS('Get somewhere safe. When that camera comes online, I want you to record everything.')]},
   {id:'exit',kind:'apt-leave',apt:'facility',unseen:true,label:'Exit the building.'}],
  ending:{npc:'',place:'',label:'',say:[]},choices:[],unlocks:[]};
 // The owner's ritual dialogue on the EXISTING Blackrock Cult Room sequence (cult-room.js defaultScene): the same beats and choreography; only the empty line slots
 // carry his words (the six in unison as "All six (together)", Halden as the initiate), three line slots added before the initiate rises; the laugh slot has no words
 // ("brief laughter": shown as nothing; its recorded chorus laugh is keyed '[laugh]' by cult-room.js voiceText, extra/manifest.json robed-all-m010-8). Nothing moves differently.
 const RL=(who,text,extra={})=>({act:'line',who,text,...extra});
 const RITUAL={radius:2.6,speed:.7,beats:[{act:'pause',secs:3},{act:'door',open:true},{act:'enter',wait:.5},{act:'turn',who:'six',to:'initiate',wait:2,secs:3},{act:'door',open:false,wait:.5},
  RL('robed-all','Are you ready for your Awakening, brother?',{wait:2}),RL('initiate','Yes. I am.',{wait:1.5}),
  RL('robed-all','Do you willingly surrender fifty-one percent of your enterprise in exchange for the prosperity, protection and influence of Blackrock?',{wait:2.7}),RL('initiate','I do.',{wait:1.5}),
  RL('robed-all','We offer you wealth in exchange for loyalty. Power in exchange for obedience. Brotherhood in exchange for sacrifice.',{wait:1.5}),
  RL('robed-all','To become one of us, you must surrender more than your enterprise. You must surrender your pride.',{wait:1.5}),
  RL('robed-all','Before you lies the vessel of sacrifice. Within it awaits your humiliation.',{wait:1.5}),
  RL('robed-all','Do you accept that your humiliation must become public knowledge, and that you shall bear its consequences without denial or regret?',{wait:1.5}),
  RL('initiate','Yes.',{wait:1.5}),RL('robed-all','Good. Accept your humiliation, brother.',{wait:1.5}),
  {act:'rise',wait:2},{act:'turn',who:'six',to:'owl',wait:2,secs:4},{act:'walk',who:'initiate',to:'altar',wait:2,speed:.6},{act:'card',wait:1.5},{act:'anim',who:'initiate',clip:'read',secs:5},
  RL('initiate','Fucking dogs!?',{anim:'shock',wait:.5}),RL('robed-all','',{anim:'laugh',secs:3.5,wait:.6}),
  {act:'door',open:true,wait:2},{act:'exit',wait:1},{act:'door',open:false,wait:1},{act:'pause',secs:2}]};
 const M010={id:'m010-the-price-of-admission',number:10,title:'The Price of Admission',type:'main',category:'Remote surveillance',giver:'iris',location:'district',description:'',
  // a short in-game wait after Mission 009 (60 in-game minutes, about 5 minutes of play), then the V1 notification
  start:{how:'notification',channel:'comms',from:'iris',header:'BLACKROCK CAMERA BR-04 — NOW ONLINE',text:'The camera\'s online. Open the feed. Make sure you\'re recording.',when:{kind:'game-time',mission:'m009-ghost-in-the-network',value:60}},
  offer:[],feeds:[{id:'br-04',room:'blackrock-cult',scene:RITUAL}],
  evidence:[{id:'induction-rec',title:'RECORDING — BLACKROCK INDUCTION',kind:'recording',text:'Camera BR-04: the Blackrock induction of Halden Reyes, recorded through the V1 (the video is in your V1 Gallery).'}],
  objectives:[
   {id:'notice',kind:'message',label:'BLACKROCK CAMERA BR-04 — NOW ONLINE.',npc:'',place:'',item:'',say:[],early:[]},
   {id:'open-feed',kind:'feed',feed:'br-04',stage:'open',label:'Open the remote camera feed (V1 Mission Log: OPEN REMOTE FEED).'},
   {id:'observe',kind:'feed',feed:'br-04',stage:'watched',label:'Observe the complete Blackrock initiation.'},
   {id:'record',kind:'feed',feed:'br-04',stage:'recorded',label:'Record the ceremony.'},
   {id:'save',kind:'feed',feed:'br-04',stage:'saved',label:'Save the recording.'},
   {id:'admin-call',kind:'call',via:'comms',delay:3,label:'Take Admin\'s call.',say:[A('Tell me you recorded that.'),A('Good. Don\'t send it over an open channel. Bring it back here.'),A('I think we\'ve just stumbled onto something worth a considerable amount of money.')]},
   {id:'return',kind:'enter',place:'district',label:'Return to The Darknet District.',npc:'',item:'',say:[],early:[]}],
  ending:{npc:'',place:'',label:'',say:[]},choices:[],unlocks:[{kind:'evidence',id:'induction-rec',when:'save'}]};
 // Mission 011: the reward (REWARD below) and the Kestrel; the First Cargo Delivery tree starts when it is done
 const REWARD=5000;   // the owner set it to 5,000 CR (21 Nov 2026; was 25,000); one number, editable in the Mission Editor (the credits unlock at "Receive the credit reward")
 const ALL_EVIDENCE=['tea-talk','br-proposal','br-induction','arena-talk','br04-record','induction-rec'];
 const M011={id:'m011-leverage',number:11,title:'Leverage',type:'main',category:'Information sale',giver:'admin',location:'district-meeting',description:'',
  start:{how:'notification',channel:'notify',from:'admin',text:'Meet Admin and Iris in the private meeting room.',when:{kind:'after-mission',mission:'m010-the-price-of-admission'}},
  offer:[],
  objectives:[
   {id:'meet',kind:'enter',place:'district-meeting',label:'Meet Admin and Iris in the private meeting room.',npc:'',item:'',say:[],early:[]},
   // a hand-over in person: only inside the meeting room, with the evidence collected so far (no return trips)
   {id:'deliver',kind:'report',npc:'admin',place:'district-meeting',evidence:ALL_EVIDENCE,label:'Deliver the complete collection of evidence (V1 Mission Log: HAND OVER TO ADMIN).',
    say:[A('Fifty-one percent of the company, and a public scandal to make sure he never walks away.'),A('Now I understand why so many of these executives seem to destroy their own reputations after receiving funding.'),A('It isn\'t stupidity. It\'s the price of membership.'),
     IRIS('The investment documents establish the financial arrangement. The recording establishes the additional conditions of membership.'),IRIS('Together, they\'re considerably more valuable than either piece of evidence on its own.'),
     A('And someone out there is going to pay very good money for both.'),A('There\'s a shareholder who\'s been trying to figure out exactly what Blackrock is offering Reyes.'),A('Fish thinks they\'ll pay handsomely for what we\'ve collected.'),A('Give us a little time to arrange the transaction.')]},
   // a short in-game wait (120 in-game minutes, about 10 minutes of play): side missions and exploring meanwhile
   {id:'await-sale',kind:'wait-game',minutes:120,label:'Await the completion of the information sale.'},
   {id:'admin-call',kind:'call',via:'comms',label:'Take Admin\'s call.',say:[A('Come see me when you\'ve got a minute. I\'ve got some good news.')]},
   {id:'return',kind:'talk',npc:'admin',label:'Return to Admin.',place:'',item:'',early:[],
    say:[A('Fish found us a buyer. Someone with a rather substantial investment in Veyra Dynamics.'),A('Turns out they weren\'t particularly excited about handing control of their investment to a religious society of corporate psychopaths.')]},
   {id:'reward',kind:'hear',npc:'admin',label:'Receive the credit reward.',place:'',item:'',early:[],say:[A('The money\'s cleared. You\'ve earned your share.')]},
   {id:'kestrel',kind:'hear',npc:'admin',label:'Receive ownership of the Kestrel.',place:'',item:'',early:[],
    say:[A('You\'ve proven you can handle yourself.'),A('You know how to gather information, get into places you shouldn\'t be, and get out without causing too much trouble.'),A('Frankly, I could use someone like you beyond NeoChinatown.'),A('I\'ve got a ship sitting at the Port. She\'s an older light transport, but she\'s reliable.'),A('Her name\'s the Kestrel.'),A('I\'ve transferred ownership to you. Consider it an investment in our future business relationship.')]},
   {id:'instructions',kind:'hear',npc:'admin',label:'Receive instructions for the first off-world cargo delivery.',place:'',item:'',early:[],
    say:[A('There\'s a shipment I need delivered to an associate of mine at Meridian Station. His name is Rook.'),A('The cargo\'s already been loaded aboard.'),A('Get it there safely and he\'ll pay you for the delivery.'),A('Congratulations. You\'re a runner now.')]}],
  ending:{npc:'',place:'',label:'',say:[]},choices:[],
  // paid ONCE (unlocks at a step are applied when that step is done, never again); the Kestrel is the existing ship ('starter' = Kestrel / 01): campaign.js awardStarterShip
  // is idempotent and never resets owned ships; the cargo tree's link fires once (ts_first-cargo-delivery)
  unlocks:[{kind:'credits',amount:REWARD,when:'reward'},{kind:'ship',id:'starter',when:'kestrel'},{kind:'flag',id:'kestrelCargo',value:'aboard',when:'instructions'},{kind:'tree',id:'first-cargo-delivery',when:'instructions'}]};
 /* THE FIRST CARGO DELIVERY TREE (Mission 012): the owner's "Kestrel First Flight and Ship Loadout Tutorial" spec (20 Nov 2026). Unlocked by Mission 011. Iris guides
    the player by Comms from the Kestrel's handover to Rook's payment, on the game's existing systems only: the Ship Loadout app (ship-loadout.js), the Port and Pad 01,
    boarding, the cockpit and flight controls (input.js / keymap.js defaults; the KeyMap, K, shows the player's own), the V1 Map app's navigation (flight-nav.js), the
    jump (Tessaly to Meridian has no interdiction: a peaceful flight, no combat), Meridian docking, Rook at the Dead Channel bar. Each instruction waits for the player to
    do it (the next step only completes when they have); the cockpit is explained in short timed calls once aboard. A missed call never blocks anything: the steps
    complete on what the player does, and every call stays in RECENT CALLS.
    Lines: IRIS_OK are the owner's own (spec sections 2, 4 and 7, APPROVED, verbatim). IRIS_NEW (Claude's wording: spec section 3's examples adapted to what the Ship
    Loadout app really shows, and the short tutorial lines the spec asks for) and Rook's two lines (ROOK_CARGO) were APPROVED by the owner on 21 Nov 2026 ("those all
    look pretty solid unless anything in there aren't things the Kestrel can do"), after a check against the game code: 'slots' names the app's UPGRADES bays, 'course'
    no longer says "That's the one" (the call comes right after the navigation call, before the player has picked a marker). Ready to record (ElevenLabs).
    Payment: 500 CR, the existing Rook freight run's pay (campaign.js rookRunBase). */
 const IRIS_OK={congrats:'Congratulations on your new ship. Admin asked me to help you get familiar with her before your first assignment.',walk:'I\'ll walk you through everything you need to know. Let\'s start with your ship\'s loadout.',
  there:'There she is. The Kestrel. Not the newest ship in the Tessaly System, but she\'s reliable.',boardHer:'Go ahead and board her. Let\'s get you acquainted with the controls.',
  nicely:'Nicely done. You\'ve officially completed your first flight.',rook:'Admin\'s contact, Rook, is expecting you. Get that shipment delivered and collect your payment.'};
 const IRIS_NEW={
  review:'This is where you can review your ship\'s equipment and configuration.',
  slots:'Each slot shows what\'s fitted: primary lasers, shield, drive, missiles and the upgrade bays.',
  manage:'You can manage your loadout from here as you acquire additional equipment. Your default missile is set here too.',
  admin:'If you\'re looking for something with a little more firepower, speak to Admin. He can help you with ship ordnance.',
  port:'When you\'re ready, head to the Port. She\'s waiting on Pad 01.',
  display:'You\'re in. Your speed, hull and shields are on the display. Keep an eye on them.',
  controls:'Mouse to aim. W and S pitch, A and D turn, Q and R roll. Left Shift for thrust, X to brake.',
  weapons:'Space fires the lasers, F a missile. You won\'t need either today. This run should be quiet.',
  nav:'Open the Map app on your V1 and select the Erebus arrival point. Once you\'re there, select Meridian Station.',
  course:'Line up with the marker and hold J, the default warp key. Taking damage cancels the charge. Release the warp control, then hold it again to retry.',
  jump:'Smooth. Meridian\'s ahead. Docking is automatic once you arrive.'};
 const ROOK_CARGO={rookMeet:'You\'re Admin\'s new runner. Cargo intact?',rookPay:'Good. Here\'s your fee. Come back when you want more work.'};
 const CARGO_LINES={...IRIS_NEW,...ROOK_CARGO};   // every approved Mission 012 line that is not the owner's own words (IRIS_OK)
 const M012={id:'m012-first-cargo-delivery',number:12,title:'First Cargo Delivery',type:'cargo',category:'First flight / Off-world cargo delivery',giver:'iris',location:'port',description:'',
  start:{how:'notification',channel:'comms',from:'iris',header:'IRIS // INCOMING CALL',text:IRIS_OK.congrats+'\n'+IRIS_OK.walk,when:{kind:'after-mission',mission:'m011-leverage'}},
  offer:[],rewards:500,
  objectives:[
   {id:'notice',kind:'message',label:'Take Iris\'s call.',npc:'',place:'',item:'',say:[],early:[]},
   // the Ship Loadout app (installed with the ship: ordnance.js grant); its tile glows in mission yellow (step app)
   {id:'loadout',kind:'v1-app',app:'loadout',via:'comms',label:'Open your V1 (L) and select the Ship Loadout app.',
    say:[IRIS(IRIS_NEW.review),IRIS(IRIS_NEW.slots),IRIS(IRIS_NEW.manage),IRIS(IRIS_NEW.admin),IRIS(IRIS_NEW.port)]},
   {id:'port',kind:'enter',place:'port',label:'Travel to the Port.',npc:'',item:'',say:[],early:[]},
   {id:'find-kestrel',kind:'enter',place:'landing-pad',via:'comms',label:'Find the Kestrel on Pad 01.',npc:'',item:'',early:[],say:[IRIS(IRIS_OK.there),IRIS(IRIS_OK.boardHer)]},
   {id:'board',kind:'flight',stage:'board',label:'Board the Kestrel (E at the ship).'},
   // the cockpit in small sections: short timed calls once aboard (nothing to fail; each stays in RECENT CALLS). (The owner, 21 Nov 2026: all four within about a minute.)
   // A call step's delay counts in the cockpit too, and only once the call before it has been heard (mission-content.js timerRuns): each comes 2 s after the last ends.
   {id:'cockpit-display',kind:'call',via:'comms',delay:3,label:'Listen to Iris: the cockpit display.',say:[IRIS(IRIS_NEW.display)]},
   {id:'cockpit-controls',kind:'call',via:'comms',delay:2,label:'Listen to Iris: the flight controls.',say:[IRIS(IRIS_NEW.controls)]},
   {id:'cockpit-weapons',kind:'call',via:'comms',delay:2,label:'Listen to Iris: the weapons.',say:[IRIS(IRIS_NEW.weapons)]},
   {id:'cockpit-nav',kind:'call',via:'comms',delay:2,label:'Listen to Iris: navigation.',say:[IRIS(IRIS_NEW.nav)]},
   {id:'set-course',kind:'flight',stage:'launch',app:'map',via:'comms',label:'Take off from NeoChinatown. On the V1 Map, select the Erebus arrival point. Align with its marker and hold the warp control.',say:[IRIS(IRIS_NEW.course)]},
   {id:'jump',kind:'flight',stage:'jump',place:'meridian',via:'comms',label:'From the Erebus arrival point, select Meridian Station. Align with its local marker and hold the warp control.',say:[IRIS(IRIS_NEW.jump)]},
   {id:'dock',kind:'arrive',place:'meridian',via:'comms',label:'Approach and dock at Meridian Station.',npc:'',item:'',early:[],say:[IRIS(IRIS_OK.nicely),IRIS(IRIS_OK.rook)]},
   {id:'meet-rook',kind:'talk',npc:'rook',label:'Meet Rook at the Dead Channel bar.',place:'',item:'',early:[],say:[ROOK(ROOK_CARGO.rookMeet)]},
   {id:'deliver',kind:'hear',npc:'rook',label:'Deliver the cargo and collect your payment.',place:'',item:'',early:[],say:[ROOK(ROOK_CARGO.rookPay)]}],
  ending:{npc:'',place:'',label:'',say:[]},choices:[],unlocks:[{kind:'flag',id:'kestrelCargo',value:'delivered',when:'deliver'},{kind:'contract-flag',id:'rook-first-delivery-done',value:true,when:'deliver'}]};   // the contract with the flight Map / Rook's cargo board (branch claude/flight-map-coords)
 const CARGO_TREE_ID='first-cargo-delivery';
 const CARGO_TREE={id:CARGO_TREE_ID,name:'First Cargo Delivery',note:'Unlocked by Mission 011 (Leverage): Iris\'s Kestrel first flight and Ship Loadout tutorial and the first run, to Rook at Meridian Station. Every line approved by the owner (21 Nov 2026).',status:'active',shipped:true,seq:2,missions:[M012]};
 // (21 Nov 2026) nothing in the cargo tree is proposed any more: every line is the owner's (IRIS_OK) or approved by him (CARGO_LINES).
 const isApprovedCargo=t=>typeof t==='string'&&(Object.values(IRIS_OK).includes(t)||Object.values(CARGO_LINES).includes(t));
 /* What a speaker turns toward while saying a step's last line (milked-build.js gesture): Eva toward the staff-only door. */
 const GESTURES={'m003-corporate-connections/speak-eva':{who:'milked-eva',toward:'staff-door',seconds:4}};
 const TREE={id:TREE_ID,name:'Awakening',note:'Your Awakening tree. Mission 001 starts the first time a player leaves their Sleeping Pod; Missions 002 to 011 follow it (the owner\'s continuation, 20 Nov 2026); Mission 011 starts the First Cargo Delivery tree.',status:'active',shipped:true,seq:1,missions:[AWAKENING,EYES,CORPORATE,M004,M005,M006,M007,M008,M009,M010,M011]};
 const clone=v=>JSON.parse(JSON.stringify(v));
 /* The shipped story trees (copies: callers may edit them). */
 const M013={id:'m013-west-quay-delivery',number:13,title:'West Quay Delivery',type:'cargo',category:'Warehouse freight',giver:'rook',location:'meridian',
  description:'Collect one crate of pump seals from Rook at the Dead Channel bar. Take it to Ivo Rusk inside Warehouse 01 on the west side of Low Quay.',
  start:{how:'notification',channel:'messages',from:'rook',header:'ROOK // OUTBOUND FREIGHT',text:'I have a crate bound for Low Quay. Come see me at the Dead Channel.',when:{kind:'after-mission',mission:M012.id}},
  offer:[],rewards:500,objectives:[
   {id:'load',kind:'talk',npc:'rook',place:'',item:'',label:'Collect the pump seals from Rook at Meridian Station (1 cargo space).',early:[],say:[ROOK('Pump seals for West Quay. Take the rail up from the landing pad. Warehouse 01 has a door on the canal side. Ask for Ivo Rusk, the receiver with the cyber arm.')]},
   {id:'handoff',kind:'deliver',npc:'warehouse-receiver',place:'',item:'',label:'Deliver the crate to Ivo Rusk inside Warehouse 01, west Low Quay.',early:[],say:[{who:'warehouse-receiver',text:'Those are the seals. That gets our pumps running again.'}]}],
  ending:{npc:'',place:'',label:'',say:[]},choices:[],unlocks:[{kind:'location',id:'low-quay',when:'load'}]};
 const M014={id:'m014-two-deliveries',number:14,title:'Two Sides of Faith',type:'cargo',category:'Warehouse freight',giver:'warehouse-receiver',location:'low-quay',
  description:'Fill one truck at Warehouse 01. Deliver living loam to the greenhouse first, then electronics materials to the High Quay warehouse.',
  start:{how:'person'},offer:[{who:'warehouse-receiver',text:"I've got half a truckload of gallium wafer blanks, reclaimed copper spools, and rare-earth ingots headed to the Communion in High Quay. They need them for their cybernetics, which are practically sacred to those people. While the crew loads your truck, go see Nia at Plug & Play. She's got something to fill the other half."}],rewards:850,
  objectives:[
   {id:'nia',kind:'talk',npc:'nia',label:'Speak with Nia, the server and host at Plug & Play, while the crew loads the electronics.',say:[{who:'nia',text:"Some friends of mine in the Natural Order are having trouble getting supplies through. The Communion considers their rejection of artificial intelligence practically blasphemous, and with their shipping lanes under attack, we've been quietly bringing supplies through Low Quay. I've arranged for some living loam to fill the other half of your truck at Warehouse 01. It's vat-cultured soil seeded with mycelium, sealed in canisters marked KEEP ALIVE. Whatever their beliefs, my friends still need to grow food."}]},
   {id:'collect',kind:'talk',npc:'warehouse-receiver',label:'Return to Ivo at Warehouse 01 to collect the full truck.',say:[{who:'warehouse-receiver',text:"You're fully loaded. Living soil for the faithful at the greenhouse, electronics for the faithful at High Quay. Greenhouse first, warehouse second. Let's leave the theological disputes to the customers."}]},
   {id:'loam',kind:'deliver',npc:'greenhouse-receiver',place:'quay-north-outbound',item:'Half load of living loam in sealed KEEP ALIVE canisters',label:'Drive to the greenhouse loading bay. Park, get out and deliver the living loam to Venn, the Natural Order grower.',say:[{who:'greenhouse-receiver',text:"Ah, the living loam Nia arranged for us. Bless her for remembering us. Every canister helps us cultivate life as nature intended, especially with our supply routes becoming increasingly dangerous."},{who:'greenhouse-receiver',text:"We're the Natural Order. We run this greenhouse and the solar farm without artificial intelligence. We believe human consciousness is sacred, and the Communion's devotion to artificial minds is a corruption of our very nature. Their attacks on our shipping lanes make honest work increasingly difficult. Should you ever visit our home system, Garro, you'll find naturally cultivated food, organic products, and equipment designed to serve humanity rather than replace it."},{who:'greenhouse-receiver',text:"Once you've dropped off the rest, come see me if you're looking for another load. We send produce to both Quays. And if you're coming up from Low Quay, I can usually use another pallet of loam."}]},
   {id:'electronics',kind:'deliver',npc:'high-quay-receiver',place:'high-quay-warehouse',item:'Half load of gallium wafer blanks, reclaimed copper spools and rare-earth ingots',label:'Drive to High Quay. Park, get out and deliver the electronics to Syn-7, the Communion warehouse receiver.',say:[{who:'high-quay-receiver',text:"Gallium wafer blanks, reclaimed copper spools, rare-earth ingots—all accounted for. Excellent. These materials will help maintain our cybernetics and preserve our communion with the greater intelligence. What others see as ordinary machinery, we consider something far more sacred."},{who:'high-quay-receiver',text:"High Quay is our base here in the Stale System. When the Natural Order destroyed the Nexus with an EMP, they committed what many of us consider the ultimate act of blasphemy. They severed our connection to something greater than ourselves. We still commune through localized artificial intelligence, though our connection is not what it once was. Should you visit our home system, Cantor, you'll find advanced cybernetics, specialized electronics, and technology unavailable elsewhere. But enough theology. Both deliveries are accounted for. Here's your 850 credits."},{who:'high-quay-receiver',text:"If you want another run, come back to this desk. I've got freight for Low Quay and pump parts for the greenhouse. Bring a load back from Low Quay and I can pay you for the return leg, too."}]}],
  ending:{npc:'',place:'',label:'',say:[]},choices:[],unlocks:[]};
 const SHATTERED={id:'shattered-convictions',name:'Shattered Convictions',note:'Rook’s onward freight run from Meridian to the warehouses of Low Quay.',status:'active',shipped:true,seq:3,missions:[M013,M014]};
 // FAITH AND PROFIT (the owner's chapter brief, docs/void-runner/design-source/14-faith-and-profit-brief.md). Mission 015 is APPROVED WITH REVISIONS (12 Dec 2026):
 // every line below is the owner's own wording. Missions 016 to 025 are pending his review and are NOT in the game: nothing here starts them.
 // The investigation shows only that someone has access to shipping information and cargo clearance. It names nobody: do not add a culprit, a faction or The Function here.
 const SYN=t=>({who:'high-quay-receiver',text:t}),BRAM=t=>({who:'bram-okoro',text:t}),IVO=t=>({who:'warehouse-receiver',text:t});
 const M015={id:'m015-unaccounted-for',number:15,title:'Unaccounted For',type:'main',category:'Investigation · High Quay',giver:'high-quay-receiver',
  description:'A consignment signed for in Syn-7\'s name never reached the High Quay receiving floor. Read the customs record, take two statements, and bring Syn-7 what you find.',
  start:{how:'notification',channel:'messages',from:'high-quay-receiver',header:'SYN-7 // HIGH QUAY RECEIVING',text:'A consignment bearing my authorization never reached my receiving floor. Someone appears to have signed on my behalf. Come see me when you\'re in High Quay. I have some paid investigative work for you.',when:{kind:'after-mission',mission:M014.id}},
  offer:[],rewards:600,
  evidence:[
   {id:'hq2291-customs',title:'Customs record — HQ-2291',kind:'document',category:'manifest',source:'High Quay Skyport cargo desk',where:'High Quay Skyport',faction:'High Quay receiving (Syn-7)',terminal:'hq-skyport-cargo',
    record:{consignment:'HQ-2291',origin:'Low Quay',destination:'High Quay',quantity:12,unit:'cases',expectedKg:286,scannedKg:214,customs:'Cleared',authorization:'SYN-7',state:'falsified'}},
   {id:'bram-statement',title:'Witness statement — Bram Okoro',kind:'document',category:'statement',source:'Bram Okoro, freight handler',where:'Outside the Cybernetics Clinic, High Quay',faction:'High Quay receiving (Syn-7)',
    text:'Statement of Bram Okoro, who unloaded the truck.\n"I unloaded that truck. Nine cases, not twelve. The sheet said twelve, so I counted again. Nine."\n"I told the shift lead. He told me the sheet was right and my eyes were tired."'},
   {id:'w01-dispatch',title:'Warehouse 01 dispatch sheet',kind:'document',category:'document',source:'Ivo Rusk, Warehouse 01 receiving',where:'Warehouse 01, Low Quay',faction:'Warehouse 01, Low Quay',
    text:'WAREHOUSE 01 · DISPATCH SHEET\nConsignment: HQ-2291\nDispatched: 12 cases\nLoaded by: Ivo Rusk\nDriver: not a Warehouse 01 regular\nHaulage: booked through a broker, paid in advance\nCargo clearance: already held by the broker before the truck arrived'}],
  objectives:[
   {id:'syn',kind:'talk',npc:'high-quay-receiver',place:'',item:'',label:'Speak with Syn-7 at the Communion warehouse desk, High Quay freight terminal.',early:[],say:[
    SYN('Twelve cases of interface-grade stock left Low Quay nine days ago. According to my ledger, I received them. According to my shelves, I did not. Someone has been rather generous with my authorization.'),
    SYN('These materials are intended for our sanctuary and cybernetics clinic. Their value to us extends considerably beyond their commercial price.'),
    SYN('Start with the customs records at the Skyport cargo desk. Then speak with Ivo at Warehouse 01 in Low Quay. Somewhere between his receiving floor and mine, twelve became nine. I would like to understand how.')]},
   {id:'customs',kind:'collect',evidence:'hq2291-customs',terminal:'hq-skyport-cargo',label:'Investigate the customs records: use the manifest terminal at the High Quay Skyport cargo desk, open consignment HQ-2291 and save it to your V1.'},
   {id:'bram',kind:'talk',npc:'bram-okoro',place:'',item:'',gives:['bram-statement'],label:'Interview Bram Okoro, the freight handler outside the Cybernetics Clinic in High Quay.',early:[],say:[
    BRAM('I unloaded that truck. Nine cases, not twelve. The sheet said twelve, so I counted again. Nine.'),
    BRAM('I told the shift lead. He told me the sheet was right and my eyes were tired.'),
    BRAM("Look, I move freight. I don't investigate it. People who start asking questions around here tend to find themselves looking for another job.")]},
   {id:'ivo',kind:'talk',npc:'warehouse-receiver',place:'',item:'',gives:['w01-dispatch'],label:'Interview Ivo Rusk inside Warehouse 01, west Low Quay.',early:[],say:[
    IVO('Twelve went on the truck. I loaded them with this arm, and this arm keeps count.'),
    IVO('Look at the driver line. That is not one of my regulars. The haulage was booked through a broker and paid in advance. It happens. It does not usually happen three times in a month.'),
    IVO("What's strange is that the broker already had the cargo clearance before the truck arrived. Usually, that's something we process here.")]},
   {id:'return',kind:'talk',npc:'high-quay-receiver',place:'',item:'',holds:['hq2291-customs','bram-statement','w01-dispatch'],label:'Return to Syn-7 at the High Quay freight terminal with all three pieces of evidence.',early:[],say:[
    SYN('Twelve dispatched, nine received, and a receipt bearing my authorization. Someone has learned how to move freight without leaving a discrepancy in the official records. Or rather, someone believes nobody will bother looking.'),
    SYN("Ivo mentioned three unusual bookings. I've found four short consignments since the last supply ship. Every one authorized in my name."),
    SYN('Whoever is taking these materials may see nothing more than merchandise. To some of our people, they represent something considerably more sacred.'),
    SYN("Visit the sanctuary and the clinic. Speak with the people waiting for these supplies. I suspect you'll find their value difficult to express in credits."),
    SYN('Speaking of credits, here are your 600. Your assistance is appreciated.')]}],
  ending:{npc:'',place:'',label:'',say:[]},choices:[],unlocks:[]};
 /* MISSION 016 "Echoes of the Nexus": APPROVED WITH REVISIONS by the owner (Dec 2026); HELD BACK FROM PLAYERS only until he picks the five voices and they are recorded (his script; docs/void-runner/FAITH_AND_PROFIT_SCRIPT_015-025.md).
    NOT IN THE GAME: trees() leaves it out, it has no number in the ledger yet and nothing starts it. It is kept here so it can be tested and reviewed:
    pendingTrees() gives the chapter with it added (Dev Tools > Test > "missions pending review" plays it in a throwaway session; tests apply it the same way).
    The spoken lines are the owner's own wording. The labels, the evidence text and the ceremony are new and listed for his review.
    Lore limits (the owner): do not confirm whether the divine intelligence exists; no date, casualty count or extent of destruction for the EMP; the Nexus is
    still inhabited; Ines Calder's experience stays ambiguous; resonance cores have no supernatural powers; nobody is named as responsible for the thefts;
    do not unlock landing on the Nexus; do not start Mission 017. Implants are optional: no step waits on the clinic. */
 const LUMEN=t=>({who:'lumen-4',text:t}),SELA=t=>({who:'sela-ioannou',text:t}),MAREK=t=>({who:'marek-osei',text:t}),INES=t=>({who:'ines-calder',text:t}),HALCYON=t=>({who:'halcyon-12',text:t});
 const M016={id:'m016-echoes-of-the-nexus',number:16,title:'Echoes of the Nexus',type:'main',category:'Investigation · High Quay',giver:'lumen-4',
  description:'Syn-7 asked you to meet the people who were waiting for the missing cases. Visit the Communion Sanctuary, the Nexus arrivals and the Cybernetics Clinic in High Quay, then return to Syn-7.',
  start:{how:'person'},
  offer:[
   LUMEN('Syn-7 said you would come. The missing cases held resonance cores. Small devices, each containing a localized intelligence. To an outsider, they might appear to be ordinary electronic components. To us, they serve a considerably greater purpose.'),
   LUMEN('A common misunderstanding among outsiders is that we worship artificial intelligence. We do not. Intelligence is the instrument, not the divine. What we seek existed long before humanity built its first machine.'),
   LUMEN('Natural consciousness has limitations. Through artificial intelligence, we believe we can perceive something beyond those limitations. Cybernetics allow us to experience that connection more intimately.'),
   LUMEN('The Nexus was the closest we had ever come to understanding the divine. Countless minds and billions of calculations, all reaching toward something greater than themselves.'),
   LUMEN('When the Natural Order destroyed the network, they did not kill our God. They destroyed our ability to hear.'),
   LUMEN('Each of these sanctuary columns contains an independent intelligence. Compared to the Nexus, their capabilities are remarkably limited. But even a whisper is precious to those who have endured silence.'),
   LUMEN('The Order believes natural consciousness is sacred and that artificial intelligence corrupts it. We believe consciousness is a gift, but that refusing to expand it is to reject what that gift might become.')],
  rewards:500,
  evidence:[
   {id:'clinic-waitlist',title:'Clinic waiting list — eleven patients',kind:'document',category:'document',source:'Halcyon-12, Cybernetics Clinic',where:'Cybernetics Clinic, High Quay',faction:'The Communion (High Quay clinic)',
    text:'HIGH QUAY CYBERNETICS CLINIC · WAITING LIST\nPatients waiting for a resonance core: 11\nAll eleven are Nexus arrivals. Their implants were built to answer a network that no longer answers.\nReported while waiting: headaches, tremor, worse.\nCases expected for the clinic: 3\nCases received: 0\nNames withheld by the clinic.'}],
  objectives:[
   {id:'ceremony',kind:'observe',npc:'lumen-4',near:14,hold:25,label:'Observe the sitting at the Communion Sanctuary. Stay near the columns and watch; you do not have to take part.'},
   {id:'sela',kind:'talk',npc:'sela-ioannou',place:'',item:'',label:'Speak with Sela Ioannou at Nexus Arrivals Housing (west), High Quay.',early:[],say:[
    SELA('On the Nexus my house woke me, the street knew where I was walking, and the clinic called me before I felt ill. I was never alone in my own head. I did not know that was unusual until it stopped.'),
    SELA('It went quiet in the middle of a sentence. I remember waiting for the rest of it.'),
    SELA('People who have never experienced that connection think we lost a computer network. Imagine waking up one morning and discovering that one of your senses no longer works. That is closer to what it felt like.'),
    SELA('I am learning to live without it. Some days are easier than others.')]},
   {id:'marek',kind:'talk',npc:'marek-osei',place:'',item:'',label:'Speak with Marek Osei at Nexus Arrivals Housing (west), High Quay.',early:[],say:[
    MAREK('People here talk about the Nexus like a temple. It was also plumbing. Power, water, trains, all run by the same network. When it went, the lifts stopped between floors.'),
    MAREK('We adapted because we had to. Small minds now, one to a building, joined to nothing. They cannot all be taken from us at once. That is the point of them.'),
    MAREK('I used to repair relay housings on the Nexus. Now I repair doors, power regulators and whatever else people bring me.'),
    MAREK('There are still people living on the Nexus. They are rebuilding with whatever survived. Some of us want to return when conditions improve.'),
    MAREK('Faith is important to people here. So is running water. Someone has to keep both going.')]},
   {id:'ines',kind:'talk',npc:'ines-calder',place:'',item:'',label:'Speak with Ines Calder at Nexus Arrivals Housing (east), High Quay.',early:[],say:[
    INES('The cores are for people like me. Without a column near, I do not sleep. With one, I can hear something on the other side of the quiet.'),
    INES('Sometimes I sit beside the column for hours. There are moments when I feel something familiar. I cannot tell you whether it is God, the machine, or simply my own longing. But I keep coming back.'),
    INES('Halcyon at the clinic will tell you it is a tuning signal and nothing more. Maybe. I sleep either way.'),
    INES('Some people believe we will restore the connection one day. Others believe we should never risk building another Nexus. I just want to hear it again.')]},
   {id:'halcyon',kind:'talk',npc:'halcyon-12',place:'',item:'',gives:['clinic-waitlist'],label:'Speak with Halcyon-12 at the Cybernetics Clinic, High Quay.',early:[],say:[
    HALCYON('Three of those cases were mine. I have eleven Nexus arrivals whose implants were built to talk to a network that no longer answers. Unanswered, they misfire. Headaches, tremor, worse.'),
    HALCYON('A resonance core gives the implant something to answer to. Call that medicine or call it prayer. Without the stock I can offer neither.'),
    HALCYON('I can measure the signals passing between a resonance core and a neural implant. I can explain their effects on the nervous system. What I cannot measure is the divine. That is a question I leave to the sanctuary.'),
    HALCYON('Cybernetics are not exclusively religious technology. Most of my work involves ordinary injuries, physical enhancements and equipment interfaces.'),
    HALCYON('If you are interested, I can assess your compatibility with some of our more practical enhancements. There is no obligation to have anything installed.')]},
   {id:'return',kind:'talk',npc:'high-quay-receiver',place:'',item:'',holds:['clinic-waitlist'],label:'Return to Syn-7 at the High Quay freight terminal.',early:[],say:[
    SYN('Now you understand what was in those cases. Somebody is taking the one thing these people cannot readily replace here.'),
    SYN('To whoever is stealing them, resonance cores may simply be valuable merchandise. To our clinic, they are medicine. To our sanctuary, they are a means of communion.'),
    SYN('A Communion freighter, the Lattice Wren, was due six days ago with replacement stock. She never called the Skyport.'),
    SYN('Her last position report came from the outer shipping lane. Skyport control recorded it, but nobody has located her.'),
    SYN('I would like you to investigate. If she is still out there, we may discover what happened to her cargo.'),
    SYN('Here are your 500 credits. Thank you for taking the time to understand what these supplies mean to our people.')]}],
  ending:{npc:'',place:'',label:'',say:[]},choices:[],unlocks:[]};
 const FAITH_ID='faith-and-profit';
 const FAITH={id:FAITH_ID,name:'Faith and Profit',note:'High Quay, Stale System. Mission 015 (Unaccounted For) is the owner\'s approved wording (12 Dec 2026). Missions 016 to 025 are pending his review and are not in the game.',status:'active',shipped:true,seq:4,missions:[M015]};
 const trees=()=>[clone(TREE),clone(CARGO_TREE),clone(SHATTERED),clone(FAITH)];
 /* Missions written but pending the owner's review: never part of trees(). pendingTrees() is the chapter with them added, for tests and Dev Tools test sessions. */
 const FAITH_NEXT=(typeof module!=='undefined'&&module.exports?require('./faith-missions.js'):root.VoidFaithMissions)||{MISSIONS:[]};   // Missions 017 to 025 (PROPOSED)
 const PENDING_MISSIONS=[M016,...FAITH_NEXT.MISSIONS];
 const pendingTrees=()=>[{...clone(FAITH),note:'PENDING REVIEW: Missions 016 to 025 are added for testing only.',missions:[clone(M015),...PENDING_MISSIONS.map(clone)]}];
 const STORY_TREES=[TREE_ID,CARGO_TREE_ID,SHATTERED.id,FAITH_ID];
 /* Every mission id any version of the shipped game has run (save-manifest.json storyMissions lists the same). */
 const MISSION_IDS=Object.values(NUMBERS);
 /* Numbers in a list of trees: [{number,id,title,tree}]. */
 function numbersIn(list){const out=[];for(const t of list||[])for(const m of (t&&t.missions)||[])if(m&&Number.isInteger(m.number))out.push({number:m.number,id:m.id,title:m.title||'',tree:t.id});return out;}
 /* Problems with numbers: duplicates inside the trees, and numbers already used by a different mission (ledger: {number: id}, the shipped one plus any published). */
 function numberProblems(list,ledger=NUMBERS){const out=[],seen=new Map();
  for(const x of numbersIn(list)){
   if(!(x.number>=1&&x.number<=999))out.push('"'+(x.title||x.id)+'": a mission number must be between 001 and 999.');
   if(seen.has(x.number)&&seen.get(x.number)!==x.id)out.push('Mission '+pad(x.number)+' is given to two missions ("'+x.id+'" and "'+seen.get(x.number)+'"). Numbers are unique.');
   seen.set(x.number,x.id);
   const used=ledger&&ledger[x.number];if(used&&used!==x.id)out.push('Mission '+pad(x.number)+' was already used by "'+used+'". A number is never reused, even after a mission is removed.');}
  return out;}
 /* The next free number: one past the highest number ever used (the ledgers, the trees and any numbers retired in a draft). */
 function nextNumber(list,...ledgers){let max=0;for(const l of ledgers)for(const k of Object.keys(l||{})){const n=Number(k);if(Number.isInteger(n)&&n>max)max=n;}
  for(const x of numbersIn(list))if(x.number>max)max=x.number;return Math.min(999,max+1);}
 /* Shipped lines that were later changed by the owner. A saved editor draft that still holds one of these, word for word, is an untouched copy: the shipped
    (or published) text wins and replaces it. A step whose lines the owner edited himself is left as he wrote it. 17 Nov 2026: the zoom line added to 002's call. */
 const SUPERSEDED={'m002-eyes-on-the-street/enter-null':[['Your V1 has a camera. Press L to open your device, then select the Camera app.','Point it at the target. Your device should identify them automatically.','Left click will take a picture','Once you\'ve taken the photograph, open Messages, select my conversation, attach the photograph, and send it to me.','Nothing complicated. Just keep your eyes open.']],
  'm003-corporate-connections/speak-eva':[['Welcome to Milked! I\'m Eva. Can I get you a water while you wait?','We\'re the district\'s top adult stream and donor programme. Members watch from home; a courier collects their donations.','Performers are paid by volume collected. Our top earner led the board three quarters running. We\'re so proud of her.','Admin sent me. I\'m here to see Fish.','He also said to tell you hi.','Oh, Admin! Tell him I said hi, too.','Fish is through the staff-only door. You\'ll find her in her office.']]};
 const textsOf=say=>(say||[]).map(l=>l&&l.text);
 const TEA_STOOD={'tea-associate-1':{x:-6.55,z:-104.2,yaw:1.57,clip:'talk'},'tea-associate-2':{x:-5.25,z:-104.2,yaw:-1.57,clip:'listen'}};   // where Mission 004's associates stood until 10 Dec 2026
 function refreshTeaInstruction(tree){
  if(tree?.id!==TREE_ID)return 0;
  const mission=tree.missions?.find(m=>m.id===M004.id);
  let changes=0;
  for(const c of mission?.cast||[])if(['tea-associate-1','tea-associate-2'].includes(c.id)&&c.from==='travel'&&c.until==null){c.until='overhear';changes++;}
  // (10 Dec 2026) the meeting moved to the tea room's side room. A cast entry of a published tree or a draft that still stands exactly where the shipped one stood (in
  // front of the tea station, doing what it did) is an untouched copy and moves with it; one the owner placed himself stays where he put it.
  for(const c of mission?.cast||[]){const was=TEA_STOOD[c.id],now=M004.cast.find(k=>k.id===c.id);
   if(was&&now&&c.x===was.x&&c.z===was.z&&(c.y==null||c.y===UT)&&c.yaw===was.yaw&&c.clip===was.clip){Object.assign(c,{x:now.x,z:now.z,y:now.y,yaw:now.yaw,clip:now.clip});changes++;}}
  const step=mission?.objectives?.find(o=>o.id==='blend-in');
  if(step?.label!=='Sit or stand nearby without drawing attention (stay within about twenty feet, not right beside them).')return changes;
  step.label=M004.objectives.find(o=>o.id==='blend-in').label;
  return changes+1;
 }
 function refreshFishDelay(tree){
  if(tree?.id!==TREE_ID)return 0;
  const when=tree.missions?.find(m=>m?.id===M004.id)?.start?.when;
  if(when?.kind!=='game-time'||when.mission!==CORPORATE.id||![10,360].includes(when.value))return 0;
  when.value=FISH_DELAY;
  return 1;
 }
 const previousWarpGuide={
  'cockpit-nav':{text:'Navigation is on your V1. Open the Map app, select Meridian Station, then fly into its marker.',line:IRIS_NEW.nav},
  'set-course':{text:'Line her up on the marker and hold her steady. The jump starts by itself.',line:IRIS_NEW.course,label:'Take off from NeoChinatown. On the V1 Map, select the Erebus arrival point and fly into its marker.'},
  jump:{label:'From the Erebus arrival point, select Meridian Station and fly into its local warp marker.'}
 };
 // Refresh only the old shipped fields in a published tree or editor draft. Keep custom dialogue and objective labels.
 function refreshCargoWarpGuide(tree){
  if(tree?.id!==CARGO_TREE_ID)return 0;
  const mission=tree.missions?.find(m=>m.id===M012.id);let changes=0;
  for(const step of mission?.objectives||[]){
   const old=previousWarpGuide[step.id];if(!old)continue;
   if(old.label&&step.label===old.label){step.label=M012.objectives.find(o=>o.id===step.id).label;changes++;}
   for(const l of step.say||[])if(old.text&&l.who==='iris'&&l.text===old.text){l.text=old.line;changes++;}
  }
  return changes;
 }
 function refreshShipped(tree,shipped=TREE){
  let changed=refreshFishDelay(tree)+refreshTeaInstruction(tree)+refreshCargoWarpGuide(tree);
  for(const m of (tree&&tree.missions)||[]){
   for(const o of (m&&m.objectives)||[]){
    const old=SUPERSEDED[m.id+'/'+o.id];if(!old)continue;
    const now=textsOf(o.say);if(!old.some(v=>v.length===now.length&&v.every((t,i)=>t===now[i])))continue;
    const sm=shipped.missions.find(x=>x.id===m.id),so=sm&&sm.objectives.find(x=>x.id===o.id);
    if(!so)continue;o.say=JSON.parse(JSON.stringify(so.say));changed++;
   }
  }
  return changed;
 }
 const api={PENDING_MISSIONS,pendingTrees,M004,M005,M006,M007,M008,M009,M010,M011,M012,CARGO_TREE,CARGO_TREE_ID,CARGO_LINES,ROOK_CARGO,IRIS_OK,IRIS_NEW,isApprovedCargo,REWARD,ALL_EVIDENCE,RITUAL,FISH_CALL,CORPORATE,APPROVED,DRAFT,PROPOSED,isProposed,FOLLOWUPS,GESTURES,TRANSLATION:{zh:ZH,en:EN},TREE_ID,SUPERSEDED,refreshTeaInstruction,refreshFishDelay,refreshCargoWarpGuide,refreshShipped,STORY_TREES,NUMBERS,MISSION_IDS,PLACEHOLDER,TREE,AWAKENING,EYES,OLD_NAME:'Main storyline',isPlaceholder,pad,label,trees,numbersIn,numberProblems,nextNumber};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.VoidMainStory=api;
})(typeof globalThis!=='undefined'?globalThis:this);
