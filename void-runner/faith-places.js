/* FAITH AND PROFIT: THE NEW PLACES AND PEOPLE OF THE STALE SYSTEM (Missions 018 to 025). PROPOSED, for the owner's review
   (docs/void-runner/FAITH_AND_PROFIT_LORE.md; docs/development/FAITH_AND_PROFIT.md). Built from what the game already has, plus the owner's three Natural Order models for the Haven's Reach people (11 Dec 2026).
   - HAVEN'S REACH: a Natural Order farming settlement in the Stale System, up the north road past Venn's greenhouse (a walk, no flight). It uses the
     Order farm the game already draws (planets.js), with a meeting house added. Scene id 'havens-reach'; the save's location stays 'low-quay'.
   - CROSSPOINT STATION: a neutral exchange station (universe.js 'crosspoint'). Its inside is the game's ordinary station; this file adds its people,
     its exchange desk and its records terminal.
   - THE DESKS: trading and declaring salvage (trade-goods.js) at Haven's Reach, Crosspoint and the High Quay Skyport cargo desk.
   The top half is plain data (the tests and the Mission Editor's list of people read it); the bottom half runs only in the game. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;root.VoidFaithPlaces=api;})(typeof globalThis!=='undefined'?globalThis:this,function(root){
 'use strict';
 const HR='havens-reach',XP='crosspoint',ROAD='quay-north-outbound';
 /* id, name, role, model, scene, x, z, the way they face, faction, and what they say when no mission needs them. */
 const PEOPLE=[
  ['edda-marsh','Edda Marsh','Settlement steward','npc-order-young-f',HR,5,-8.6,Math.PI,'natural-order','We grow enough for ourselves and a little for the Quays. The little is what keeps the pumps running.'],
  ['jonah-pell','Jonah Pell','Grower','npc-order-mid-m',HR,15.5,-4.4,Math.PI,'natural-order','Soil does not care what you believe. It cares whether you turned up this morning.'],
  ['ruth-amadi','Ruth Amadi','Keeper of the meeting house','npc-order-elder-f',HR,-4.6,14,Math.PI/2,'natural-order','The door is open. Leave your devices on the shelf, or keep them in your pocket and stay quiet. Either is fine.'],
  ['dace-morrow','Dace Morrow','Exchange registrar','npc-office-m',XP,4.5,54.5,Math.PI,'neutral','Crosspoint records everything and owns nothing. If it moved through this station, there is a line for it.'],
  ['ilse-brandt','Captain Ilse Brandt','Independent freight operator','vesper-pilot',XP,9,47,Math.PI,'neutral','I fly for whoever pays on delivery. The ones who pay in advance are the ones I worry about.'],
  ['tamsin-rhee','Tamsin Rhee','Provisions merchant','vesper-trader',XP,-4.5,46,Math.PI,'neutral','Grain, filters, dressings. I sell to both faiths at the same price. It annoys them equally.']
 ].map(([id,name,role,model,scene,x,z,yaw,faction,line])=>({id,name,role,model,scene,x,z,yaw,faction,line,action:'fp-'+id}));
 /* Haven's Reach, as a place to walk. Buildings are the Order farm's (planets.js draws them); the meeting house and the gate are added here. */
 const wall=(id,x1,z1,x2,z2,h=6)=>({id,position:[(x1+x2)/2,h/2,(z1+z2)/2],size:[Math.abs(x2-x1)||.4,h,Math.abs(z2-z1)||.4]});
 const MEETING={x:-10,z:14,w:8,d:7,h:4.6},GATE={x:0,z:-27},DESK={x:19,z:13.2};
 function havensReach(){return {id:HR,planet:HR,kind:'planet',location:'low-quay',name:"HAVEN'S REACH / STALE",bounds:[38,40],spawn:[0,1.7,-22],yaw:0,color:'#c9a24a',
  solids:[wall('barn',-30,-14,-20,-2,7),wall('silos',-26,8,-18,16,9),wall('workshop',-10,24,-2,30,4),wall('farmhouse',22,-14,30,-6,5),wall('stalls',16,14.2,24,18,3),wall('coop',2.5,-6,7.5,-2,3.4),
   wall('meeting-house',MEETING.x-MEETING.w/2,MEETING.z-MEETING.d/2,MEETING.x+MEETING.w/2,MEETING.z+MEETING.d/2,MEETING.h),...PEOPLE.filter(p=>p.scene===HR).map(p=>wall(p.id,p.x-.25,p.z-.25,p.x+.25,p.z+.25,1.8))],
  interactions:[
   {id:'hr-road',action:'quay-freight-door',foot:true,label:'ROAD BACK TO LOW QUAY',position:[GATE.x,1.6,GATE.z],range:3.6,to:ROAD,spawn:[0,1.7,0],yaw:0},
   {id:'hr-exchange',action:'trade-desk',market:'havens-reach',label:'PRODUCE EXCHANGE · BUY AND SELL',position:[DESK.x,1.68,DESK.z],range:2.8},
   {id:'hr-meeting',action:'fp-notice',notice:'meeting',label:'MEETING HOUSE · LOOK INSIDE',position:[MEETING.x+MEETING.w/2+.6,1.68,MEETING.z-2],range:2.6},
   ...PEOPLE.filter(p=>p.scene===HR).map(p=>({id:p.id,action:p.action,label:'TALK TO '+p.name.toUpperCase(),position:[p.x+Math.sin(p.yaw),1.65,p.z+Math.cos(p.yaw)],range:2.6}))],
  signs:[{id:'hr-gate',position:[0,4.2,-30],text:"HAVEN'S REACH",color:'#e6c37a'},{id:'hr-exchange-sign',position:[19,3.4,16.6],text:'PRODUCE EXCHANGE',color:'#e6c37a'},{id:'hr-meeting-sign',position:[MEETING.x+MEETING.w/2+.08,3.6,MEETING.z],text:'MEETING HOUSE',color:'#e6c37a',yaw:-Math.PI/2}]};}
 /* What a visitor sees through the meeting-house door. One room, no screens. PROPOSED: the Order's practice is otherwise undefined, so this shows a room and no rite. */
 const NOTICES={'meeting':{title:'MEETING HOUSE',text:'One room. Benches in a square, facing each other, and a table with a water jug. A shelf by the door holds a row of handhelds and two wrist units, left there by whoever is inside.\nNobody is leading anything. Four people sit without speaking. A child is asleep across two chairs.\nA card pinned to the frame reads: "Sit as long as you need. Speak if you must. Nothing in this room is listening."'},
  /* The held case of Mission 023: its words are the mission's own evidence text (faith-missions.js 'seen-case'), shown when the case is opened. */
  'case':{title:'CASE HQ-2307',evidence:'seen-case'}};
 /* Crosspoint Station: what this file adds to the ordinary station plan. */
 const CROSSPOINT={exchange:{id:'xp-exchange',action:'trade-desk',market:'crosspoint',label:'EXCHANGE FLOOR · BUY, SELL AND DECLARE',position:[-3,1.7,55.4],range:3},
  records:{id:'xp-records',action:'manifest-terminal',terminal:'crosspoint-records',label:'STATION RECORDS · MANIFEST TERMINAL',position:[7.6,1.7,56],range:3},
  /* Furniture and signs for the two, in the commons at the far end of the station (the hall: x -16..16, z 40..62). */
  solids:[{id:'xp-exchange-counter',size:[4,1.15,1.1],position:[-3,.575,56.8],kind:'counter'},{id:'xp-records-post',size:[.9,1.5,.5],position:[7.6,.75,57.2],kind:'panel'}],
  signs:[{id:'xp-exchange-sign',text:'EXCHANGE FLOOR',position:[-3,2.7,56.8],color:'#d9b776'},{id:'xp-records-sign',text:'STATION RECORDS',position:[7.6,2.7,57.2],color:'#d9b776'}]};
 function crosspointInteractions(){return [CROSSPOINT.exchange,CROSSPOINT.records,...PEOPLE.filter(p=>p.scene===XP).map(p=>({id:p.id,action:p.action,label:'TALK TO '+p.name.toUpperCase(),position:[p.x,1.7,p.z-1],range:2.8}))];}
 /* For the list of people a mission can use (mission-givers.js). */
 function givers(){return Object.fromEntries(PEOPLE.map(p=>[p.id,{name:p.name,say:p.name,where:p.role+(p.scene===HR?" at Haven's Reach, north of Low Quay.":' on Crosspoint Station.'),model:p.model,layout:p.id,targets:[{action:p.action}],
  enter:p.scene===HR?{location:'low-quay',walk:HR,spawn:[p.x+Math.sin(p.yaw)*2,1.7,p.z+Math.cos(p.yaw)*2]}:{location:XP},players:true,draft:true}]));}
 /* The three Haven's Reach people wear the owner's own Natural Order models (11 Dec 2026; private .vrpak, joined at the Pages build). A build without the private files
    (a fresh local checkout) shows the earlier stand-in and says so in the console, so the missions can still be played there. */
 const STAND_IN={'npc-order-young-f':'order-grower','npc-order-mid-m':'order-farmhand','npc-order-elder-f':'npc-elder-f'};
 const api={STAND_IN,HR,XP,ROAD,PEOPLE,MEETING,GATE,DESK,NOTICES,CROSSPOINT,havensReach,crosspointInteractions,givers};
 // Evidence the player earns by doing something in the world (reading a price board, looking in a room, declaring a hold, making a decision).
 // The mission engine must not hand these over as a page to copy: mission-mechanics-game.js asks here before opening its document window.
 api.isEvidence=id=>/^(board|price|seen)-/.test(id||'')||id==='hold-declared'||!!(root.VoidFaithMissions&&(root.VoidFaithMissions.DECISIONS[id]||root.VoidFaithMissions.BEATS[id]));
 if(!root.document||typeof root.VoidExplorationData==='undefined')return api;

 // ------------------------------------------------------------------------------------------------ the game side
 const T=root.VoidTradeGoods,E=root.VoidExplorationData,$=id=>root.document.getElementById(id);
 const st=()=>{try{return state;}catch{return null;}};
 const wl=()=>{try{return typeof walkingLocation!=='undefined'?walkingLocation:null;}catch{return null;}};
 const walkingNow=()=>{try{return mode==='walking';}catch{return false;}};
 const back=()=>{try{resumeWalking();}catch{}};
 const keep=()=>{try{save();}catch{}try{hud();}catch{}};
 /* A mission step that waits for something done in the world is a "copy to V1" step naming an evidence id. When that thing happens, the step is told.
    Nothing is lost when no step is waiting. (The same contract ship-scan-game.js uses.) */
 function hook(evidence){try{const G=root.VoidMissionMechanicsGame,x=G.now().find(x=>x.kind==='collect'&&!x.delayed&&x.o.evidence===evidence);if(!x)return false;G.fire({type:'collect',step:x.key});return true;}catch{return false;}}
 api.hook=hook;
 const wantedBy=evidence=>{try{const x=root.VoidMissionMechanicsGame.now().find(x=>x.kind==='collect'&&!x.delayed&&x.o.evidence===evidence);return x?x.mission:null;}catch{return null;}};
 const wanted=evidence=>{try{return root.VoidMissionMechanicsGame.now().some(x=>x.kind==='collect'&&!x.delayed&&x.o.evidence===evidence);}catch{return false;}};
 const evidenceText=id=>{try{for(const t of root.VoidLiveContent.current.trees||[])for(const m of t.missions||[])for(const e of m.evidence||[])if(e.id===id)return e.text;}catch{}try{for(const m of root.VoidFaithMissions.MISSIONS)for(const e of m.evidence)if(e.id===id)return e.text;}catch{}return '';};
 // Haven's Reach: the scene, the road to it, and the farm art.
 E.locations[HR]=havensReach();
 function road(){const F=root.VoidQuayFreight,L=E.locations[ROAD],bay=F?.docks?.[ROAD]?.bay;if(!L||!bay||L.interactions.some(i=>i.id==='hr-track'))return;
  const at={x:bay.x+api.TRACK.dx,z:bay.z+api.TRACK.dz},y=F.farms?.landY||0;L.interactions.push({id:'hr-track',action:'quay-freight-door',foot:true,label:"TRACK TO HAVEN'S REACH",position:[at.x,y+1.6,at.z],range:3.6,to:HR,spawn:[0,1.7,-22],yaw:0});
  const home=E.locations[HR].interactions.find(i=>i.id==='hr-road');home.spawn=[at.x+api.TRACK.back[0],y+1.7,at.z+api.TRACK.back[1]];home.yaw=api.TRACK.yaw;}
 api.TRACK={dx:0,dz:14,back:[0,-3],yaw:Math.PI};
 const P=root.VoidPlanets;
 if(P){const build0=P.build;P.build=function(id,ctx){const made=build0(id,ctx);if(id!==HR)return made;
   try{const B=root.BABYLON,{scene,parent}=ctx,owned=[],M=(n,hex,rough=.85)=>{const m=new B.PBRMaterial('hr-'+n,scene);m.albedoColor=B.Color3.FromHexString(hex);m.roughness=rough;m.metallic=.05;owned.push(m);return m;};
    const box=(n,s,p,m)=>{const b=B.MeshBuilder.CreateBox('hr-'+n,{width:s[0],height:s[1],depth:s[2]},scene);b.material=m;b.position.set(...p);b.parent=parent;b.isPickable=false;return b;};
    const lime=M('lime','#d8cfb4'),wood=M('wood','#6d4c30'),slate=M('slate','#4b4f55',.6),m=MEETING;
    box('meeting',[m.w,m.h,m.d],[m.x,m.h/2,m.z],lime);const r1=box('meeting-roof-a',[m.w*.62,.25,m.d+.8],[m.x-m.w*.24,m.h+.95,m.z],slate);r1.rotation.z=.5;const r2=box('meeting-roof-b',[m.w*.62,.25,m.d+.8],[m.x+m.w*.24,m.h+.95,m.z],slate);r2.rotation.z=-.5;
    box('meeting-door',[.12,2.5,1.4],[m.x+m.w/2+.02,1.25,m.z-2],wood);for(const dz of [.6,2.6])box('meeting-window',[.1,1.2,1],[m.x+m.w/2+.02,2.2,m.z+dz],M('glass','#27323a',.2));
    box('meeting-bench',[.5,.45,2.4],[m.x+m.w/2+1.6,.23,m.z+2],wood);box('meeting-step',[1,.16,2],[m.x+m.w/2+.5,.08,m.z-2],slate);
    for(const x of [-3.2,3.2]){box('gate-post',[.35,4.6,.35],[x,2.3,-30],wood);}box('gate-beam',[7,.35,.35],[0,4.75,-30],wood);
    for(let x=-36;x<=36;x+=3)if(Math.abs(x)>3.2)box('gate-fence',[.14,1.1,.14],[x,.55,-30],wood);box('gate-rail-w',[32.6,.1,.08],[-19.7,.85,-30],wood);box('gate-rail-e',[32.6,.1,.08],[19.7,.85,-30],wood);
    const dispose0=made.dispose;made.dispose=function(){for(const o of owned)o.dispose(false,true);return dispose0.call(made);};
   }catch(e){console.warn("[Haven's Reach]",e.message);}
   return made;};}
 // Crosspoint: add its people and desks to the ordinary station plan.
 const SL=root.VoidStationLayouts;
 if(SL&&SL.layout){const layout0=SL.layout;SL.layout=function(id,...rest){const L=layout0.call(SL,id,...rest);if(id===XP&&L&&Array.isArray(L.interactions)){L.name='CROSSPOINT STATION';for(const i of crosspointInteractions())if(!L.interactions.some(x=>x.id===i.id))L.interactions.push(i);for(const k of ['solids','signs'])if(Array.isArray(L[k]))for(const o of CROSSPOINT[k])if(!L[k].some(x=>x.id===o.id))L[k].push({...o});}return L;};}
 const atCrosspoint=()=>{const L=wl(),s=st();return !!L&&!!s&&s.location===XP&&walkingNow()&&Array.isArray(L.interactions)&&L.interactions.some(i=>i.id==='xp-exchange');};
 const sceneNow=()=>{if(!walkingNow())return null;if((wl()||{}).id===HR)return HR;return atCrosspoint()?XP:null;};
 // The people: stood in their scene while the player is there.
 let live=null;
 function people(scene){const sc=root.VoidBabylon?.scene,B=root.BABYLON,A=root.VoidAssets,N=root.VoidMadeNPCs;if(!sc||!B||!A||!N)return;
  const holder=new B.TransformNode('fp-people-'+scene,sc),x={scene,holder,sc,containers:new Map(),gone:false};
  for(const p of PEOPLE.filter(p=>p.scene===scene)){
   if(!x.containers.has(p.model))x.containers.set(p.model,A.loadContainer({src:N.fileOf(p.model)},sc,undefined,'fp-'+p.model).catch(e=>{const s=STAND_IN[p.model];if(!s)throw e;console.warn('[Faith places] '+p.name+': the private model '+p.model+' is not in this build ('+e.message+'); showing the stand-in '+s+'.');return A.loadContainer({src:N.fileOf(s)},sc,undefined,'fp-'+s);}));
   x.containers.get(p.model).then(c=>{if(x.gone||holder.isDisposed())return;const node=new B.TransformNode('fp-'+p.id,sc);node.parent=holder;node.position.set(p.x,0,p.z);node.rotation.y=p.yaw;node.metadata={character:p.id,name:p.name};
    const actor=c.instantiateModelsToScene(n=>p.id+'-'+n,false,{doNotInstantiate:true});for(const r of actor.rootNodes)r.parent=node;A.ownInstance(actor,node);actor.animationGroups.find(a=>/idle$/i.test(a.name))?.start(true);
   }).catch(e=>console.warn('[Faith places]',p.name,e.message));}
  live=x;}
 function clear(){const x=live;if(!x)return;live=null;x.gone=true;try{x.holder.dispose();}catch{}for(const c of x.containers.values())c.then(k=>k.dispose()).catch(()=>{});}
 setInterval(()=>{road();skyport();const want=sceneNow();if(live&&(live.scene!==want||live.sc!==root.VoidBabylon?.scene||live.holder.isDisposed()))clear();if(want&&!live)people(want);},500);
 // The High Quay Skyport cargo desk also trades and takes declarations.
 function skyport(){const L=wl();if(!L||!Array.isArray(L.interactions)||L.interactions.some(i=>i.id==='skyport-trade'))return;const desk=L.interactions.find(i=>i.id==='skyport-cargo');if(!desk)return;
  L.interactions.push({id:'skyport-case',action:'fp-notice',notice:'case',label:'CASE HQ-2307 · OPEN IT',position:[desk.position[0]-2.2,desk.position[1],desk.position[2]],range:2.4,when:()=>wanted('seen-case')});
  L.interactions.push({id:'skyport-trade',action:'trade-desk',market:'hq-skyport-cargo',label:'CARGO DESK · DECLARE, BUY AND SELL',position:[desk.position[0]+2.2,desk.position[1],desk.position[2]],range:2.4});}
 // ---------------------------------------------------------------- talking, notices, the desks
 const capacity=()=>{try{return root.VoidProgression.systems(st()).cargo;}catch{return 0;}};
 const extra=()=>{try{const s=st(),m=C.missionFlight(s);return m&&m.cargo!=='Empty hold'&&!m.dataCargo?(m.units||1):0;}catch{return 0;}};
 const hasShip=()=>{const s=st();return !!s&&s.story?.flags?.shipAccess!=='none';};
 const SHORT={'hq-skyport-cargo':'hq','havens-reach':'hr','crosspoint':'xp'};
 const WHY={full:'Your hold has no room for that.',credits:'You cannot afford that.',daily:'The desk has bought all it will from you today. Come back tomorrow.',none:'You are not carrying any.','not-sold-here':'This desk does not sell that.','not-bought-here':'This desk does not buy that.'};
 function desk(market,note){const s=st(),now=Date.now(),b=T.board(market,now,s),M=T.MARKETS[market],menu=(text,choices)=>{try{if(root.document.pointerLockElement)root.document.exitPointerLock();}catch{}const due=choices[0]&&choices[0].declare?wantedBy('hold-declared'):null;   /* a mission step waits for the declaration: that choice wears the mission yellow */
   root.talkChoice([{who:M.name,text,silent:true}],choices,'EXCHANGE',{menu:true,cancel:back,...(due?{guideMission:due,guideOnly:[0]}:{})});};
  hook('board-'+SHORT[market]);hook('price-'+SHORT[market]);
  if(!hasShip())return menu('This desk deals by the hold. You have no ship registered to you.',[{label:'LEAVE',leave:true,run:back}]);
  const cap=capacity(),used=T.used(s)+extra(),head=(note?note+'\n\n':'')+'Hold: '+used+' of '+cap+' units. Credits: '+s.credits+'. The desk will buy '+b.left+' more unit'+(b.left===1?'':'s')+' from you today.\n'+
   b.rows.map(r=>r.name+(r.short?' · SHORT':'')+(r.tone?' · '+r.tone:'')+' — '+(r.buy!==null?'buy '+r.buy:'not sold')+' / sell '+r.sell+(r.held?' · you hold '+r.held:'')).join('\n');
  const choices=[];
  if(M.salvage)choices.push({label:'DECLARE YOUR HOLD AND SELL SALVAGE',declare:true,run:()=>{const r=T.declare(s,market,Date.now());hook('hold-declared');keep();
    desk(market,r.empty?'Declared: no salvage aboard. The declaration is on file.':'Declared and sold: '+r.lines.map(l=>l.units?l.units+' × '+l.name+' for '+l.paid:l.name+' (not bought: '+(WHY[l.reason]||l.reason)+')').join(', ')+'. Total '+r.total+' credits.');}});
  for(const r of b.rows){if(r.buy!==null)choices.push({label:'BUY 1 '+r.name.toUpperCase()+' · '+r.buy,run:()=>{const x=T.buy(s,market,r.id,1,Date.now(),cap,extra());keep();desk(market,x.ok?'Bought 1 '+r.name+' for '+x.cost+'.':WHY[x.reason]||x.reason);}});
   if(r.held&&r.sell!==null&&!(T.GOODS[r.id].salvage&&!T.GOODS[r.id].trade&&!M.salvage))choices.push({label:'SELL 1 '+r.name.toUpperCase()+' · '+r.sell,run:()=>{const x=T.sell(s,market,r.id,1,Date.now());keep();desk(market,x.ok?'Sold 1 '+r.name+' for '+x.paid+'.':WHY[x.reason]||x.reason);}});}
  choices.push({label:'LEAVE',leave:true,run:back});menu(head,choices);}
 api.desk=desk;
 const wait=setInterval(()=>{if(typeof VoidInteractions==='undefined'||!VoidInteractions.register||typeof talk!=='function')return;clearInterval(wait);
  VoidInteractions.register('trade-desk',({item})=>desk(item.market));
  VoidInteractions.register('fp-notice',({item,resume})=>{const n=NOTICES[item.notice];if(!n||(typeof item.when==='function'&&!item.when())){if(n)announce('Nothing here needs you now.');return resume();}
   talk('',[{who:n.title,text:n.text||evidenceText(n.evidence),unvoiced:true,silent:true}],()=>{hook('seen-'+item.notice);resume();},'BACK','');});
  for(const p of PEOPLE)VoidInteractions.register(p.action,({resume})=>talk('',[{who:p.name,text:p.line,unvoiced:true}],resume,'BACK',p.role));
 },200);
 // ---------------------------------------------------------------- decisions and what follows from them (faith-missions.js DECISIONS, BEATS)
 const FM=root.VoidFaithMissions,nameOf=who=>{if(!who)return '';const p=PEOPLE.find(x=>x.id===who);if(p)return p.name;try{const g=root.VoidLiveContent.env.givers.find(x=>x.id===who);if(g)return g.say||g.name;}catch{}return who;};
 const shown=lines=>lines.map(l=>({who:nameOf(l.who),text:l.text,unvoiced:true,silent:!!l.note}));
 const quiet=()=>{try{return walkingNow()&&!(typeof speech!=='undefined'&&speech)&&!root.VoidLiveContent?.nearBlocked?.();}catch{return false;}};
 const button=root.document.createElement('button');button.id='faith-decision';button.type='button';button.hidden=true;button.textContent='DECISION';
 button.style.cssText='position:fixed;left:50%;top:132px;transform:translateX(-50%);z-index:30;padding:10px 18px;font:700 13px/1.2 inherit;letter-spacing:.08em;color:#1a1400;background:#f2c94c;border:1px solid #ffe9a3;cursor:pointer';
 button.classList.add('mission-click');   // the game's own yellow "click here" outline (device-v1.css)
 root.document.body.appendChild(button);
 function waiting(){if(!FM)return null;for(const id of Object.keys(FM.DECISIONS))if(wanted(id))return id;return null;}
 function openDecision(){const id=waiting(),s=st();if(!id||!s)return;const D=FM.DECISIONS[id];try{if(root.document.pointerLockElement)root.document.exitPointerLock();}catch{}
  if(s.story.flags[D.flag]){hook(id);keep();return;}   // already chosen (a reload between choosing and the step closing): the step simply closes
  root.talkChoice([{who:D.title,text:D.prompt,silent:true}],[...D.options.map(o=>({label:o.label+(o.credits?' (+'+o.credits+' credits)':''),run:()=>{const r=FM.decide(s,id,o.id);keep();talk('',shown(o.say),()=>{hook(id);keep();back();},'CONTINUE','');if(!r.ok)console.warn('[decision]',r.reason);}})),{label:'NOT YET',leave:true,run:back}],'DECISION',{menu:true,cancel:back});}
 button.addEventListener('click',e=>{e.preventDefault();openDecision();});
 let beatBusy=false;
 setInterval(()=>{try{const id=waiting();button.hidden=!(id&&quiet());button.textContent=id?'DECISION · '+FM.DECISIONS[id].title:'DECISION';
   if(!FM||beatBusy||!quiet())return;const b=Object.keys(FM.BEATS).find(wanted);if(!b)return;beatBusy=true;talk('',shown(FM.beat(st(),b)),()=>{hook(b);keep();beatBusy=false;back();},'CONTINUE','');}catch{beatBusy=false;}},700);
 api.decision={waiting,open:openDecision};
 return api;
});
