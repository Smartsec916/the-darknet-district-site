/* EARLY ACCESS: other registered players in the District interior, with text chat (store: void-runner/district-chat.js; screen: the V1 Messages app).
   On the live site it connects to the ONE reviewed hub named by LIVE_HUB below (never an address, link or stored value) and only for a signed-in, registered
   (not anonymous) account, only in the District interior in walking mode; the player can switch it off in Settings > Multiplayer. Anywhere else, and whenever
   the hub is unreachable, nothing happens and the game plays exactly as single-player. The hub verifies the sign-in itself and may refuse the account.
   Local pages (localhost or 127.0.0.1): ?multiplayer=1 switches it on and ?hub=ws://127.0.0.1:PORT picks a local hub (tests).
   It reports only where THIS player is (x, z, facing); identity, character, name and animation all come from the hub. It never writes a save, never touches an
   NPC, and never runs for the VR rooms, the street, flight or combat. See docs/development/MULTIPLAYER_PROTOTYPE.md, HUB_RENDER_SETTINGS.md and MODERATION.md. */
(function(root){
 // The reviewed hub (Render service `district-hub`). Changing this is a deliberate, reviewed code change; empty would mean no option and no connection.
 const LIVE_HUB='wss://district-hub-mbo7.onrender.com';
 const LOCAL=/^(localhost|127\.0\.0\.1)$/,LIVE=/^(www\.)?thedarknetdistrict\.com$/,HUB_OK=/^wss:\/\/[a-z0-9-]{1,63}\.onrender\.com$/;
 const get=(storage,k)=>{try{return storage?.getItem?.(k)||null;}catch{return null;}};
 // Is the Settings option shown (and may the page connect at all)? Live: only with a configured, valid hub. Local: always.
 const available=(loc,liveHub=LIVE_HUB)=>{try{return LOCAL.test(loc.hostname)||(loc.protocol==='https:'&&LIVE.test(loc.hostname)&&HUB_OK.test(liveHub));}catch{return false;}};
 // Has the tester switched it on? (The Settings button stores this flag; on a local page ?multiplayer=1 does too.)
 const allowed=(loc,storage,liveHub=LIVE_HUB)=>{try{
  if(!available(loc,liveHub))return false;
  if(LOCAL.test(loc.hostname))return /[?&]multiplayer=1(&|$)/.test(loc.search||'')||get(storage,'tdd-multiplayer')==='1';
  return get(storage,'tdd-multiplayer')!=='0';}catch{return false;}};   // live site: ON for registered accounts unless the player switched it off in Settings
 const hubUrl=(loc,storage,liveHub=LIVE_HUB)=>{
  if(LOCAL.test(loc.hostname)){const q=/[?&]hub=([^&]+)/.exec(loc.search||'');const u=q?decodeURIComponent(q[1]):get(storage,'tdd-hub')||'ws://127.0.0.1:8787';return /^ws:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(u)?u:'ws://127.0.0.1:8787';}
  return available(loc,liveHub)?liveHub:'';
 };
 const clean=n=>typeof n==='string'&&/^[A-Za-z0-9_-]{3,24}$/.test(n)?n:'Guest';
 // What the Settings line says for each status the client can be in.
 const words=(st,signedIn)=>({'off':signedIn?'Off.':'Off. Sign in to your account first (Account, in the main menu).','in':'Connected. Other players in the same place as you appear in the world; their names are in your V1 (Messages, Players).',
  'connecting':'Connecting...','waking the server':'Waking the test server (it sleeps when idle and can take about a minute)...','sign in to join':'Sign in to your account first (Account, in the main menu).',
  'not on the test list':'Your account is not on the test list.','registered account required':'Multiplayer and chat need a registered account. Create one from the account menu.','create an account':'Multiplayer and chat need a registered account. Create one from the account menu.','checking account':'Checking your District account…','District handle required':'Choose a unique District handle below.','saved character required':'Create your character below.','District handle and character required':'Choose a handle and create your character below.','account verification unavailable':'Account verification is unavailable. Solo play continues; multiplayer will retry.','duplicate District handle':'That handle is already in use. Contact support if this is your account.','verified email required':'Please verify your email address to use multiplayer.','sign-in not accepted':'Your sign-in was not accepted. Sign in again.','replaced by another session':'This account joined from another window.',
  'server restarting':'The server is restarting; reconnecting...','offline':'Cannot reach the server; solo play continues while retrying.','no hub configured':'No multiplayer server is set up.'}[st]||(st?.startsWith('setup error:')?st.slice(13):st&&st.startsWith('refused')?'The server refused the connection.':'Off.'));
 /* What the others are told about MY device (the owner, 18 Nov 2026: players see each other using it, styled by the model they carry): the model while it is open
    (v1, v2, v3; v1 when none is recorded) and whether it is a reading panel or the camera; null when it is closed. Nothing about what is on the screen. */
 const DEVICE_TIERS=['v1','v2','v3'];
 const myDevice=(flags,open,camera)=>{if(!open&&!camera)return {dev:null};const m=flags&&DEVICE_TIERS.includes(flags.deviceModel)?flags.deviceModel:'v1';return {dev:m,pose:camera?'cam':'read'};};
 // What the hub said about another player's device, cleaned: {dev, pose} (dev null: closed or not said).
 const theirDevice=m=>{const dev=m&&DEVICE_TIERS.includes(m.dev)?m.dev:null;return {dev,pose:dev?(m.pose==='cam'?'cam':'read'):null};};
 if(typeof module!=='undefined')module.exports={allowed,available,hubUrl,clean,words,LIVE_HUB,myDevice,theirDevice};
 if(typeof document==='undefined')return;
 const isLocalPage=LOCAL.test(root.location.hostname);
 let booted=false;
 function boot(){if(booted)return;booted=true;
 const ROOM='district-interior',SEND_MS=100,SMOOTH=12,ATTEMPT_MS=75000,TAG_RANGE=30;
 let features={trade:false,tradeSimulated:false,chat:false};const listeners=new Set(),chatListeners=new Set();
 const IGN='void-runner-chat-ignored:';let ignored=new Map(),ignoredNames=new Map();   // public id -> 'mute' | 'block' (kept for this account in this browser)
 const loadIgnored=()=>{try{const rows=JSON.parse(root.localStorage.getItem(IGN+(accountUid()||'guest'))||'[]').filter(x=>Array.isArray(x)&&/^[0-9a-f]{12}$/.test(x[0])&&['mute','block'].includes(x[1])).slice(0,100);ignored=new Map(rows.map(x=>[x[0],x[1]]));ignoredNames=new Map(rows.map(x=>[x[0],clean(x[2])]));}catch{ignored=new Map();ignoredNames=new Map();}};
 const saveIgnored=()=>{try{root.localStorage.setItem(IGN+(accountUid()||'guest'),JSON.stringify([...ignored].map(([id,m])=>[id,m,ignoredNames.get(id)||'Player'])));}catch{}};
 let selfId='';const emitChat=m=>{for(const fn of chatListeners)try{fn(m);}catch{}};
 let blockedUid=null,creatorOfferedUid=null,lastClose='',opening=false,ws=null,wantOn=true,retry=0,retryTimer=0,status='off',lastSend=0,connectedUid=null,wakeTimer=0;
 const traceLog=[],trace=m=>{traceLog.push(Math.round(performance.now())+' '+m);if(traceLog.length>60)traceLog.shift();};
 const peers=new Map();       // public id -> {node,ctrl,model,name,x,z,yaw,tx,tz,tyaw,clip,seen,off}
 // Paused in the District (the pause menu, Settings) still counts as being in the room: the avatar simply stands still for the others.
 // Lying in the pod, the pod's music screen, the wardrobe and the mission log are still "in the District" too: leaving the room for each of those used to drop the
 // connection, so two players in their pods were never online together (the 2026-11-11 report). Only the VR rooms, loading and the street are outside.
 const ROOM_MODES=new Set(['walking','menu','dialogue','hud','food-seated','pod-waking','equipment','character-creator','mission-log','arcade','vr-menu','vr-transition','vr-pause','vr-seated']);
 // Inside a VR simulation the player is in a shared VR session on the hub (vrSession below), or in a private one of their own when playing solo.
 let hubVr=false;   // the hub said it knows shared VR sessions (an older hub treats those messages as faults, so none are sent to it and VR stays offline, as before)
 const inVrWorld=()=>typeof walkingLocation!=='undefined'&&walkingLocation?.kind==='vr';
 /* Which room of the hub this place is (the owner, 15 Nov 2026: players see each other everywhere they can walk, not only inside the District). The District interior
    keeps its name; the NeoChinatown street (with the alley and NULL nightclub, which are part of it) is one room; every other place is a room named by its own id.
    The hub refuses a name it does not know (tools/district-hub/protocol.cjs ROOMS), and then this place is simply played alone. */
 const PLACES=new Set(['corporate','temple','vesper','meridian','kepler','foundry','rusthaven','sol-belt','vigil','holdfast','mars','nexus','order-homeworld']);
 const spaceRoom=()=>!root.VoidDevTest?.active&&typeof mode!=='undefined'&&['play','pause','mission-log'].includes(mode)&&
  typeof state!=='undefined'&&root.VoidUniverse?.locations[state.location]?.type==='arrival'&&typeof flight!=='undefined'&&flight.route?.phase==='align'?state.location:null;
 const roomOf=wl=>!wl||wl.kind==='vr'||wl.private?null:wl.publicRoom==='outskirts-practice-lobby'?wl.publicRoom:wl.id==='neochinatown'?(wl.area==='interior'?ROOM:'neochinatown-street'):PLACES.has(wl.id)?wl.id:root.VoidUniverse?.locations[wl.location||wl.id]?.placeholder?(wl.location||wl.id):null;
 const QZ=root.VoidQuarters||null;
 const roomNow=()=>{try{return spaceRoom()||(typeof walkingLocation!=='undefined'?roomOf(walkingLocation):null);}catch{return null;}};
 let joinedRoom=null,refusedRoom=null;
 const inRoom=()=>!!skBridge||!!spaceRoom()&&spaceRoom()!==refusedRoom||typeof walker!=='undefined'&&walker&&(ROOM_MODES.has(mode)||(mode==='dock'&&!!root.VoidMenu?.returnTo))&&((!!roomNow()&&roomNow()!==refusedRoom)||(inVrWorld()&&hubVr));
 // What the others are told about where I am. A pod is private: while I lie in mine they see me standing at its door, never inside it.
 /* THE UNDERGROUND (ncz-underground.js, 20 Nov 2026) is a quarter of the street, so it shares the street's room on the hub (no hub change), but it lies UNDER the city in the same
    x / z: a player down there reports x + UNDER_SHIFT (the hub's rooms accept +-3000 m), so everyone can tell the two levels apart and draws only the people on their own level. */
 const UNDER_SHIFT=2000,underNow=()=>{try{return typeof walkingLocation!=='undefined'&&walkingLocation?.area==='street'&&walkingLocation.quarter==='underground';}catch{return false;}};
 const reported=()=>{if(skSession)return skBridge?.pos?.()||null;if(typeof walker==='undefined'||!walker)return null;   // in a lobby or a match the bridge answers (nothing while the lobby screen is up); on the main menu there is no position
  if(mode==='pod-waking'){try{const e=root.VoidDistrictArea.podExit(root.VoidNeoChinatown,state.story.flags.activePod||1);return [e.spawn[0],e.spawn[2],e.yaw];}catch{}}return [walker.x+(underNow()?UNDER_SHIFT:0),walker.z,walker.yaw,walker.siegeAim?0:walker.y-(walker.eye||1.68),walker.crouched];};
 // Older peers and private pod occupants have no public height. Sample the ground under their avatar.
 const peerY=p=>skSession?0:p.footY??(walkingLocation?.walkFloor?.(p.x,p.z)||0);
 // ---- Shared VR sessions (the hub's rules are in tools/district-hub/protocol.cjs; the menu is in vr-core.js) ----
 let vrSession=null,vrWant=null,vrWaiting=null,vrListWaiting=null,outSince=0;
 /* ---- Multiplayer skirmish (the hub's rules: tools/district-hub/skirmish.cjs; the lobby screens and the match glue: skirmish-net.js). A lobby is a room of its own
    on the hub ('sk:<id>'), like a VR session. While the skirmish screens are open they hold a BRIDGE: it keeps this connection open (also from the main menu, where
    there is no walker yet), and during a match it says where the player stands in the arena and whether the other players are to be drawn there. ---- */
 let skSession=null,skBridge=null;const skListeners=new Set(),skEmit=m=>{for(const fn of skListeners)try{fn(m);}catch{}};
 /* Voice (district-voice.js): ask the hub for a short-lived token for the voice room of the place I am in. The hub decides the room; nothing is named here. */
 let voiceWaiting=null;
 const voiceToken=()=>new Promise((resolve,reject)=>{if(!(ws?.readyState===1&&status==='in'&&features.voice))return reject(new Error(status==='in'?'Voice is not available for this account or server.':'You are not connected to other players.'));if(voiceWaiting)return reject(new Error('Already asking.'));voiceWaiting={resolve,reject,timer:setTimeout(()=>{const w=voiceWaiting;voiceWaiting=null;w?.reject(new Error('The server did not answer.'));},8000)};ws.send('{"t":"voice-token"}');});
 const vrSettle=(ok,value)=>{const w=vrWaiting;vrWaiting=null;if(w){clearTimeout(w.timer);ok?w.resolve(value):w.reject(new Error(value||'The session did not answer.'));}};
 const vrAsk=message=>new Promise((resolve,reject)=>{if(!(ws?.readyState===1&&status==='in'&&hubVr))return reject(new Error('You are not online, so this will be a solo session.'));if(vrWaiting)return reject(new Error('Another request is still being answered.'));
  vrWaiting={resolve,reject,timer:setTimeout(()=>vrSettle(false,'The server did not answer.'),8000)};ws.send(JSON.stringify(message));});
 // Peers are drawn only when my screen and the hub agree on where I am (the District, or the same VR world): never a District player inside a simulation.
 const consistent=()=>!!skSession||inVrWorld()===!!vrSession;
 const vrActive=()=>inVrWorld()||!!root.VoidVR?.busy||!!root.VoidVR?.active;
 const diag={joins:0,reconnects:0,refusals:0,modelFailures:0,fallbacks:0,lastRefusal:''};
 // The player's own Firebase sign-in. A local emulator token (tests) is honoured only on a local page.
 async function token(force=false){try{if(isLocalPage){const t=get(root.localStorage,'tdd-dev-mp-token');if(t)return t;}return await root.VoidAccount?.user?.getIdToken?.(force)||null;}catch{return null;}}
 const accountUid=()=>root.VoidAccount?.user?.uid||null;

 /* No name floats over another player's head (the owner, 15 Nov 2026): who is here is read from the V1's Players list. makeTag stays as a no-op so callers need no change. */
 function makeTag(){return null;}
 // Their device, drawn by npc-device.js (the one path by which it draws a player): the cuff and hologram (V1, V2) or the eye (V3 // Shadow), only while the hub says it is open.
 function mark(node,p){node.metadata={...(node.metadata||{}),remoteDevice:{id:p.id,tier:()=>p.dev,force:()=>root.VoidNPCDevice?.remotePose?.(p.dev,p.devPose)||null}};return node;}
 function removePeer(id){const p=peers.get(id);if(!p)return;p.off?.();p.ctrl?.dispose?.();p.node?.dispose?.();peers.delete(id);}
 let teaState=null,serverClock=null;
 const npcTurns=new Map();
 function clearPeers(){teaState=null;npcTurns.clear();for(const id of [...peers.keys()])removePeer(id);}
 const CROUCH='vr-player-a/vr-duck';   // the existing bent-knee loop, retargeted to the other player's own skeleton
 const motion=p=>p.crouched?CROUCH:p.clip||'idle';
 function place(p){
  const scene=root.VoidBabylon?.scene;if(skSession?(!scene||!skBridge?.draws?.()):(spaceRoom()||!scene||typeof walker==='undefined'||!walker||!consistent()))return false;if(p.node&&!p.node.isDisposed())return true;
  // A player with a saved creator look (ids already checked by the hub, checked again here) is built by the assembler; anyone else uses the plain crowd model.
  if(p.appearance&&root.VoidCharacterAssembler&&root.VoidCharacterAppearance?.validate(p.appearance)){
   const parent=new root.BABYLON.TransformNode('remote-player:'+p.id,scene);mark(parent,p);p.node=parent;p.tag=makeTag(scene,parent,p.name);parent.position.set(p.x,peerY(p),p.z);parent.rotation.y=p.yaw;p.shownClip=motion(p);
   const VA=root.VoidCharacterAppearance,shownLook=VA.migrate?VA.migrate(p.appearance):p.appearance;   /* a look saved before the street figures (18 Nov 2026), from an older hub: shown as the figure that replaced it */
   root.VoidCharacterAssembler.build(shownLook,parent,{scene,clip:p.shownClip}).then(ch=>{if(peers.get(p.id)!==p||parent.isDisposed()){ch.dispose();return;}p.ctrl=ch;p.char=ch;ch.play(p.shownClip);})
    .catch(()=>{if(peers.get(p.id)===p){p.appearance=null;parent.dispose();p.node=null;}});   // could not build it: fall back to the plain crowd model
   return true;
  }
  const parent=mark(new root.BABYLON.TransformNode('remote-player:'+p.id,scene),p),made=root.VoidAssets.instance('crowd:'+p.model,parent);
  if(!made){parent.dispose();
   // The model is not in memory: ask for it once. If it cannot be loaded (or takes too long) the player is still shown, as a plain glowing figure with their name.
   if(!p.asked){p.asked=performance.now();Promise.resolve(root.VoidCharacterAssembler?.ensureLook?.(p.model,scene)).catch(()=>{p.failed=true;diag.modelFailures++;});}
   if(p.failed||performance.now()-p.asked>20000){const B=root.BABYLON,stand=new B.TransformNode('remote-player:'+p.id,scene),body=B.MeshBuilder.CreateCapsule('remote-fallback',{height:1.75,radius:.26},scene),mat=new B.StandardMaterial('remote-fallback-mat',scene);
    mat.diffuseColor=new B.Color3(.05,.09,.12);mat.emissiveColor=new B.Color3(.1,.5,.56);body.material=mat;body.parent=stand;body.position.y=.875;body.isPickable=false;body.onDisposeObservable.add(()=>mat.dispose());
    p.node=stand;p.ctrl={play(clip){stand.scaling.y=clip===CROUCH?1.08/1.68:1;}};p.fallback=true;p.shownClip=motion(p);p.ctrl.play(p.shownClip);p.tag=makeTag(scene,stand,p.name);stand.position.set(p.x,peerY(p),p.z);stand.rotation.y=p.yaw;diag.fallbacks++;return true;}
   return false;}
  p.node=parent;p.ctrl=root.VoidCrowd.animate(made,p.model,motion(p));p.shownClip=motion(p);p.tag=makeTag(scene,parent,p.name);
  parent.position.set(p.x,peerY(p),p.z);parent.rotation.y=p.yaw;return true;
 }
 function upsert(v){
  let p=peers.get(v.id);const under=Number.isFinite(v.x)&&v.x>UNDER_SHIFT/2,vx=under?v.x-UNDER_SHIFT:v.x;
  if(!p){p={id:v.id,name:clean(v.name),model:v.model,appearance:v.appearance||null,x:vx,z:v.z,yaw:v.yaw,tx:vx,tz:v.z,tyaw:v.yaw,clip:v.clip,under,footY:v.y,targetY:v.y};peers.set(v.id,p);}
  else{if(p.under!==under){p.x=vx;p.z=v.z;p.footY=v.y;}p.targetY=v.y;if(p.footY==null||v.y==null)p.footY=v.y;p.under=under;p.tx=vx;p.tz=v.z;p.tyaw=v.yaw;p.clip=v.clip;}
  p.crouched=v.crouched===true;
  if(typeof v.eye==='boolean')p.eye=v.eye;
  if('dev' in v){const d=theirDevice(v);p.dev=d.dev;p.devPose=d.pose;}
  (p.seen||(p.seen=new Set())).add(v.clip);   // every animation the hub has sent for this player (lets a test see short clips on a slow machine)
  if(ignored.get(v.id)==='block'){removePeer(v.id);return;}
  if(!place(p)&&!p.off&&root.VoidAssets.onLoaded)p.off=root.VoidAssets.onLoaded(id=>{if(id==='crowd:'+p.model&&peers.get(p.id)===p){place(p);p.off?.();p.off=null;}});
 }
 function onMessage(m){
  if(typeof m.t==='string'&&m.t.startsWith('sk-')){
   if(m.t==='sk-room'){clearPeers();skSession=m.lobby?{id:String(m.lobby.id||'')}:null;for(const v of m.peers||[])upsert(v);}
   skEmit(m);return;
  }
  if(m.t==='tea-state'){teaState=m;return;}
  if(m.t==='npc-turn'){
   const turn={...m,at:performance.now()};npcTurns.set(m.group,turn);
   setTimeout(()=>{if(npcTurns.get(m.group)===turn){npcTurns.delete(m.group);root.VoidRemotePlayers.endNpcTurn(turn);}},1200);
   return;
  }
  if(m.t==='error'&&m.reason==='unknown room'){refusedRoom=joinedRoom;return;}   // this hub does not carry this place: it is played alone, and other places still connect
  if(m.t==='voice-token'||m.t==='voice-refused'){const w=voiceWaiting;voiceWaiting=null;if(w){clearTimeout(w.timer);m.t==='voice-token'&&/^wss:\/\//.test(String(m.url))?w.resolve({url:m.url,token:m.token,room:m.room,identity:m.identity,expires:m.expires}):w.reject(new Error(m.reason||'Voice is not available.'));}return;}
  if(m.t==='welcome'){serverClock={local:performance.now(),server:Number.isFinite(m.serverTime)?m.serverTime:Date.now()};renewFor=null;diag.joins++;emitChat({t:'chat-status',on:true});if(diag.joins>1)diag.reconnects++;selfId=String(m.you||'');clearPeers();retry=0;status='in';clearTimeout(wakeTimer);features={crouch:!!m.features?.crouch,footHeight:!!m.features?.footHeight,teaRoom:!!m.features?.teaRoom,npcDialogue:!!m.features?.npcDialogue,trade:!!m.features?.trade,tradeSimulated:!!m.features?.tradeSimulated,chat:!!m.features?.chat,voice:!!m.features?.voice,dev:!!m.features?.dev,skirmish:!!m.features?.skirmish};devSent='';hubVr=!!m.features?.vr;loadIgnored();for(const [id,mode] of ignored)if(ws?.readyState===1)ws.send(JSON.stringify({t:'ignore',id,on:true}));for(const v of m.peers)upsert(v);emitChat({t:'chat-status',on:features.chat});vrSession=null;skSession=null;skEmit({t:'sk-online'});
   if(vrWant&&vrActive()&&ws?.readyState===1)ws.send(JSON.stringify({t:'vr-join',id:vrWant.id,...(vrWant.side?{side:vrWant.side}:{})}));}   // reconnected during a simulation (or while it loads): go back into the same session
  else if(m.t==='vr-room'){clearPeers();vrSession=m.session||null;vrWant=vrSession?{id:vrSession.id,side:vrSession.siege?(vrSession.siege.slots.indexOf(selfId)<2?'attack':'defend'):null,exp:vrSession.exp,opts:vrSession.siege?JSON.stringify({...JSON.parse(vrSession.opts),environment:vrSession.siege.slots.indexOf(selfId)<2?"siege-attacker":"siege"}):vrSession.opts,private:vrSession.private}:null;for(const v of m.peers||[])upsert(v);vrSettle(true,vrSession);}
  else if(m.t==='lesson'&&m.room===vrSession?.id)root.dispatchEvent(new CustomEvent('vr-lesson',{detail:m}));
  else if(m.t==='vr-update'){if(vrSession&&m.session?.id===vrSession.id)vrSession=m.session;}
  else if(m.t==='vr-refused'){if(!vrWaiting&&vrWant&&vrActive()&&ws?.readyState===1){const w=vrWant;vrWant=null;ws.send(JSON.stringify({t:'vr-create',exp:w.exp,opts:w.opts||'{}',private:!!w.private}));}   // the session I was in ended while I was reconnecting: open it again, as it was
   vrSettle(false,String(m.reason||'Refused.').slice(0,160));}
  else if(m.t==='vr-sessions'){const w=vrListWaiting;vrListWaiting=null;if(w){clearTimeout(w.timer);w.resolve(Array.isArray(m.list)?m.list.slice(0,40):[]);}}
  else if(m.t==='chat'||m.t==='chat-refused'||m.t==='reported'||m.t==='report-refused'){if(m.t==='chat'&&ignored.has(m.id))return;emitChat(m);return;}
  else if(m.t==='trade'){for(const fn of listeners)try{fn(m);}catch{}return;}
  else if(m.t==='join')upsert(m.peer);
  else if(m.t==='state'){if(peers.has(m.id)){const {dev,devPose,...was}=peers.get(m.id);upsert({...was,crouched:false,...m});}}   // a position never carries the device: it keeps what the last dev message said
  else if(m.t==='look'){const p=peers.get(m.id),VA=root.VoidCharacterAppearance;if(p){const ok=!!VA&&VA.validate(m.appearance);p.appearance=ok?VA.normalize(m.appearance):null;p.model=ok?VA.CATALOG.looks[p.appearance.look].model:(['district-smuggler','district-resident'].includes(m.model)?m.model:p.model);
   if(p.char&&p.appearance&&root.VoidCharacterAppearance?.validate(p.appearance))p.char.set(root.VoidCharacterAppearance.migrate?root.VoidCharacterAppearance.migrate(p.appearance):p.appearance).catch(()=>{});
   else{p.ctrl?.dispose?.();p.ctrl=p.char=null;p.node?.dispose?.();p.node=null;place(p);}}}
  else if(m.t==='eye'){const p=peers.get(m.id);if(p)p.eye=!!m.on;}
  else if(m.t==='dev'){const p=peers.get(m.id);if(p){const d=theirDevice(m);p.dev=d.dev;p.devPose=d.pose;}}   // that player opened or closed their device (model, read or cam: never what is on it)   // that player is (or is no longer) using a V3 // Shadow: their left eye glows green (street-gear.js)
  else if(m.t==='leave')removePeer(m.id);
  else if(m.t==='error'||m.t==='refused')status='refused: '+m.reason;
 }
 // Closing codes from the hub: 1012/1001 restarting (reconnect soon), 4001 replaced by another session of this account, 4401 sign-in not
 // accepted, 4403 not on the test list (no retry for those three), 4006 too many connections (retry slowly), anything else: back off and retry.
 const NO_RETRY=new Set([4001,4401,4403,4407,4408,4410,4411,4412,4414]);
 function scheduleRetry(code){
  if(!wantOn||NO_RETRY.has(code))return;
  const wait=code===1012||code===1001?600:code===4006?30000:Math.min(15000,1000*2**Math.min(retry++,4));
  retryTimer=setTimeout(connect,wait);
 }
 let loadingSince=0,renewFor=null,renewNext=false;
 async function connect(){
  retryTimer=0;if(ws||opening||!wantOn||!inRoom())return;
  const uid=accountUid();connectedUid=uid;
  if(root.VoidAssets?.pending>0){
   loadingSince=loadingSince||Date.now();
   if(Date.now()-loadingSince<5000){retryTimer=setTimeout(connect,1000);return;}
  }
  loadingSince=0;
  const url=hubUrl(root.location,root.localStorage);if(!url){status='no hub configured';return;}
  opening=true;let tok;try{tok=await token(renewNext);renewNext=false;}finally{opening=false;}
  if(ws||!wantOn||!inRoom()||uid!==accountUid())return;
  if(!tok){status=uid?'offline':'sign in to join';retryTimer=setTimeout(connect,3000);return;}
  if(!isLocalPage){const a=root.VoidAccount;
   if(!a?.profileReady||a.handle===undefined){status='checking account';retryTimer=setTimeout(connect,3000);return;}
   if(!a.handle||!a.character){status=!a.handle&&!a.character?'District handle and character required':!a.handle?'District handle required':'saved character required';
    if(!a.character&&mode==='walking'&&creatorOfferedUid!==a.user.uid){creatorOfferedUid=a.user.uid;
     Promise.resolve().then(()=>root.VoidCharacterCreator?.open?.({context:'multiplayer-setup'})).catch(()=>{});}
    retryTimer=setTimeout(connect,5000);return;}}
  status='connecting';connectedUid=accountUid();
  const sock=new WebSocket(url);ws=sock;trace('new socket');
  // A sleeping free host takes up to about a minute to wake: say so, and give each attempt that long.
  clearTimeout(wakeTimer);wakeTimer=setTimeout(()=>{if(ws===sock&&sock.readyState===0)status='waking the server';},3000);
  const giveUp=setTimeout(()=>{if(ws===sock&&sock.readyState===0){try{sock.close();}catch{}}},ATTEMPT_MS);
  sock.onopen=()=>{if(ws!==sock||uid!==accountUid()||!wantOn){sock.close();return;}trace('open');clearTimeout(giveUp);joinedRoom=inVrWorld()?ROOM:(roomNow()||ROOM);sock.send(JSON.stringify({t:'hello',token:tok,room:joinedRoom}));};   // a VR simulation is entered from the District, so its connection starts there
  sock.onmessage=e=>{if(ws!==sock||uid!==accountUid())return;trace('message');try{onMessage(JSON.parse(e.data));}catch{}};
  sock.onclose=e=>{if(ws===sock){features={trade:false,tradeSimulated:false,chat:false};emitChat({t:'chat-status',on:false});for(const fn of listeners)try{fn({t:'trade',ev:'offline'});}catch{}}trace('close '+e.code+(ws===sock?'':' (stale)'));clearTimeout(giveUp);clearTimeout(wakeTimer);if(ws!==sock)return;   // a socket this client already gave up on says nothing about the current one
   ws=null;clearPeers();vrSession=null;if(skSession||skBridge){skSession=null;skEmit({t:'sk-offline'});}vrSettle(false,'The connection was lost.');lastClose=e.code+(e.reason?' '+e.reason:'');
   status=e.code===4001?'replaced by another session':e.code===4401?'sign-in not accepted':e.code===4403?'not on the test list':e.code===4407?'registered account required':e.code===4408?'verified email required':e.code===4410?'District handle required':e.code===4411?'saved character required':e.code===4412?'duplicate District handle':e.code===4414?'District handle and character required':e.code===4413?'account verification unavailable':e.code===1012||e.code===1001?'server restarting':'offline';
   if(e.code===4401&&uid&&uid===accountUid()&&renewFor!==uid){
    renewFor=uid;renewNext=true;status='connecting';scheduleRetry(1012);return;
   }
   if(NO_RETRY.has(e.code)){diag.refusals++;diag.lastRefusal=status;wantOn=false;blockedUid=connectedUid;}   // stay quiet until the player signs in as someone else or calls reconnect()
   scheduleRetry(e.code);};
  sock.onerror=()=>{};
 }
 function disconnect(){loadingSince=0;vrSession=null;skSession=null;clearTimeout(retryTimer);retryTimer=0;clearTimeout(wakeTimer);const s=ws;ws=null;if(s){try{if(s.readyState===1)s.send('{"t":"bye"}');s.close(1000);}catch{}}clearPeers();status='off';}

 function syncNetwork(now){
  // Outside the District and its simulations there is no connection at all. Loading screens between them last a few seconds: the connection is kept across those.
  if(!inRoom()){if(!outSince)outSince=now;if(now-outSince>12000&&(ws||peers.size||retryTimer)){vrWant=null;disconnect();}else if(ws?.readyState===1&&status==='in'&&hubVr&&now-lastSend>=4000){lastSend=now;ws.send('{"t":"vr-list"}');}return;}   // the list of players is kept while a place loads; their figures are drawn again once it is there
  outSince=0;
  // Walked into a different place (street to District, a taxi to another district, a landing): leave the old room and join the new one.
  if(ws&&status==='in'&&!inVrWorld()&&!vrSession&&!skSession&&!skBridge&&roomNow()&&joinedRoom&&roomNow()!==joinedRoom){disconnect();wantOn=true;retry=0;}
  // Signing in as someone else (or out) ends the session; the next one is for the new account.
  if(!isLocalPage&&(ws||retryTimer)&&connectedUid!==accountUid()){disconnect();wantOn=true;retry=0;}
  if(!isLocalPage&&!wantOn&&!ws&&blockedUid!==accountUid()){wantOn=true;retry=0;}
  if(!ws&&wantOn&&!retryTimer)connect();
  // While a simulation loads (my screen and the hub briefly disagree about where I am) no position is sent; a small question keeps the connection alive instead.
  if(ws?.readyState===1&&status==='in'&&!consistent()){if(hubVr&&now-lastSend>=4000){lastSend=now;ws.send('{"t":"vr-list"}');}}
  else if(!spaceRoom()&&ws?.readyState===1&&status==='in'&&now-lastSend>=SEND_MS){const at=reported();if(at){lastSend=now;ws.send(JSON.stringify({t:'state',x:+at[0].toFixed(3),z:+at[1].toFixed(3),yaw:+at[2].toFixed(4),...(features.crouch&&at[4]?{crouched:true}:{}),...(features.footHeight&&Number.isFinite(at[3])?{y:+at[3].toFixed(3)}:{})}));}}   // no position to give (a lobby screen, the main menu): the keep-alive question below holds the connection
  return true;
 }
 function frame(now){
  requestAnimationFrame(frame);
  if(!syncNetwork(now)||spaceRoom())return;
  const k=1-Math.exp(-SMOOTH*Math.min(.1,(now-(frame.last||now))/1000));frame.last=now;
  if(skSession){   // a skirmish match: the arena is flat, everyone in the room is in the match; the bridge says who is shown (a player who is down is not)
   if(!skBridge?.draws?.())return;
   for(const p of peers.values()){
    if(!p.node||p.node.isDisposed()){p.node=null;place(p);if(!p.node)continue;}
    p.x+=(p.tx-p.x)*k;p.z+=(p.tz-p.z)*k;let d=p.tyaw-p.yaw;d=Math.atan2(Math.sin(d),Math.cos(d));p.yaw+=d*k;
    p.node.position.set(p.x,0,p.z);p.node.rotation.y=p.yaw;
    const show=skBridge.shown?!!skBridge.shown(p.id):true;if(p.node.isEnabled()!==show)p.node.setEnabled(show);p.elsewhere=!show;
    const clip=motion(p);if(show&&p.shownClip!==clip){p.shownClip=clip;p.ctrl?.play(clip);}
   }
   return;
  }
  if(typeof walker==='undefined'||!walker)return;
  for(const p of peers.values()){
   if(!p.node||p.node.isDisposed()){p.node=null;place(p);if(!p.node)continue;}
   p.x+=(p.tx-p.x)*k;p.z+=(p.tz-p.z)*k;let d=p.tyaw-p.yaw;d=Math.atan2(Math.sin(d),Math.cos(d));p.yaw+=d*k;
   if(p.targetY!=null)p.footY+=(p.targetY-p.footY)*k;
   p.node.position.set(p.x,peerY(p),p.z);p.node.rotation.y=p.yaw;
   // The quarters of NeoChinatown share one room on the hub (so chat reaches everyone in the city), but a player in another quarter is not drawn here.
   const siege=vrSession?.siege,defeated=siege?.down[siege.slots.indexOf(p.id)];
   const here=!defeated&&!!p.under===underNow()&&(!QZ||!walkingLocation?.quarter||walkingLocation.area!=='street'||QZ.inQuarter(walkingLocation.quarter,p.x,p.z,1));if(p.node.isEnabled()!==here)p.node.setEnabled(here);p.elsewhere=!here;if(!here)continue;
   const zf=root.VoidZoom?root.VoidZoom.now():1;   // zoomed with the camera app: tags and faces as the picture shows them (zoom-detail.js)
   if(p.tag)p.tag.isVisible=Math.hypot(p.x-walker.x,p.z-walker.z)*zf<TAG_RANGE;
   if(p.char){const d=Math.hypot(p.x-walker.x,p.z-walker.z)*zf,far=root.VoidGraphics?.quality==='low'?8:14;p.char.setDetail(p.char.detailNear?d<far:d<far*.8);}   // face details only when close (distance-based rendering; hysteresis avoids flicker)   // no name tags across the whole hall
   const visibleClip=teaState?.owner===p.id&&teaState.state?.seated?'sit':motion(p);
   if(p.shownClip!==visibleClip){p.shownClip=visibleClip;p.ctrl?.play(visibleClip);}
  }
 }
 // A tab that sleeps or loses the network is dropped by the hub; when it wakes the socket closes and reconnects by itself.
 root.addEventListener('pagehide',disconnect);
 function resumeNetwork(){if(!document.hidden)syncNetwork(performance.now());}
 for(const event of ['online','focus','pageshow'])root.addEventListener(event,resumeNetwork);
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&inRoom()){lastSend=0;syncNetwork(performance.now());}else resumeNetwork();});
 requestAnimationFrame(frame);
 // Frames stop while a place loads or the tab is in the background; this timer still tells the hub the player is there, so a slow load is not taken for a dead connection.
 /* V3 // Shadow (the owner, 15 Nov 2026): the device's camera is in the left eye, and while its owner is using it that eye glows a little, in the device's own green.
    Twice a second: tell the server when my own use starts or stops, and put the light on (or take it off) each player I can see. */
 let eyeSent=false,devSent='';
 /* The device itself (any model, see myDevice): sent only to a hub that says it knows it (features.dev; an older hub would count the message as a fault), and only
    when it changes. The eye message above stays for players on older versions. A player whose hub reports their device is drawn by npc-device.js (eye included), so the
    older eye light (street-gear.js) is used only for a player whose device the hub does not report. */
 setInterval(()=>{let using=false,open=false,cam=false;try{open=!!root.VoidPersonalDevice?.isOpen;cam=!!root.VoidDeviceCamera?.active;using=state?.story?.flags?.deviceModel==='v3'&&(open||cam);}catch{}
  if(ws?.readyState===1&&status==='in'){if(using!==eyeSent){eyeSent=using;try{ws.send(JSON.stringify({t:'eye',on:using}));}catch{}}
   if(features.dev){let d={dev:null};try{d=myDevice(state?.story?.flags,open,cam);}catch{}const key=d.dev?d.dev+'/'+d.pose:'';if(key!==devSent){devSent=key;try{ws.send(JSON.stringify(d.dev?{t:'dev',dev:d.dev,pose:d.pose}:{t:'dev',dev:null}));}catch{}}}}
  else{eyeSent=false;devSent='';}
  for(const p of peers.values()){const want=!!p.eye&&!p.dev;if(p.node&&!p.fallback&&want!==!!p.eyeShown){p.eyeShown=want;root.VoidStreetGear?.eye?.(p.node,want);}}},500);
 setInterval(()=>{if(ws?.readyState===1&&status==='in'&&hubVr&&performance.now()-lastSend>=3500){lastSend=performance.now();try{ws.send('{"t":"vr-list"}');}catch{}}},2000);
 root.VoidRemotePlayers={underShift:UNDER_SHIFT,get status(){return status;},
  // For the on-screen indicator and for developers (no token, no account id, no address): where the connection stands and how many players are really drawn.
  get diagnostics(){const list=[...peers.values()];return {status,room:vrSession?'vr:'+vrSession.id:(joinedRoom||ROOM),vr:vrSession?{exp:vrSession.exp,private:vrSession.private,count:vrSession.count}:null,inRoom:!!inRoom(),socket:ws?ws.readyState:-1,players:list.length,rendered:list.filter(p=>p.node&&!p.node.isDisposed()).length,fallbackAvatars:list.filter(p=>p.fallback).length,...diag,lastClose};},get lastClose(){return lastClose;},get socketState(){return ws?ws.readyState:-1;},get trace(){return traceLog.slice(-16);},get connected(){return status==='in';},
  get features(){return features;},get me(){return selfId;},voiceToken,get room(){return status==='in'?(vrSession?'vr:'+vrSession.id:(joinedRoom||ROOM)):null;},
  // Shared VR sessions. Each returns a promise; a refusal rejects with the hub's reason in plain words.
  get vrSession(){return vrSession;},get vrAvailable(){return status==='in'&&hubVr;},
  vrList(){return new Promise(resolve=>{if(!(ws?.readyState===1&&status==='in'&&hubVr))return resolve(null);if(vrListWaiting){clearTimeout(vrListWaiting.timer);vrListWaiting.resolve([]);}vrListWaiting={resolve,timer:setTimeout(()=>{vrListWaiting=null;resolve([]);},5000)};ws.send('{"t":"vr-list"}');});},
  vrCreate(exp,opts,isPrivate){let text='{}';try{text=JSON.stringify(opts||{});}catch{}return vrAsk({t:'vr-create',exp:String(exp),opts:text,private:!!isPrivate});},
  lesson(data){if(vrSession?.teacher&&ws?.readyState===1)ws.send(JSON.stringify({t:'lesson',...data}));},
  siege(action,x=0,y=0){if(vrSession?.siege&&ws?.readyState===1)ws.send(JSON.stringify({t:'siege',action,x,y}));},
  vrJoin(target){return vrAsk({t:'vr-join',...(target?.side?{side:target.side}:{}),...(target?.code!==undefined?{code:String(target.code).slice(0,12)}:{id:String(target?.id||'')})});},
  vrLeave(){vrWant=null;if(vrSession&&hubVr&&ws?.readyState===1)ws.send('{"t":"vr-leave"}');vrSession=null;clearPeers();},
  // Trading hooks (void-runner/trade-window.js): subscribe to trade messages, send one, and ask who is close enough to trade with.
  onTrade(fn){listeners.add(fn);return ()=>listeners.delete(fn);},
  get teaState(){return teaState;},
  serverNow(){return wantOn&&serverClock?serverClock.server+performance.now()-serverClock.local:null;},
  teaPose(data){if(ws?.readyState===1&&status==='in'&&features.teaRoom&&teaState?.owner===selfId)ws.send(JSON.stringify({...data,t:'tea-pose'}));},
  npcTurn(group,cooldown){
   if(status!=='in'||!features.npcDialogue||ws?.readyState!==1)return null;
   const turn=npcTurns.get(group);npcTurns.delete(group);
   if(turn&&performance.now()-turn.at<1200)return turn;
   if(turn)this.endNpcTurn(turn);
   ws.send(JSON.stringify({t:'npc-ready',group,cooldown}));return null;
  },
  endNpcTurn(turn){if(status==='in'&&ws?.readyState===1)ws.send(JSON.stringify({t:'npc-end',group:turn.group,token:turn.token}));},
  sendTrade(msg){if(ws?.readyState===1&&status==='in'&&features.trade&&msg&&msg.t==='trade'){ws.send(JSON.stringify(msg));return true;}return false;},
  nearest(maxMetres=3){let best=null;for(const p of peers.values()){if(!p.node||p.node.isDisposed()||p.elsewhere)continue;const d=Math.hypot(p.x-walker.x,p.z-walker.z);if(d<=maxMetres&&(!best||d<best.dist))best={id:p.id,name:p.name,dist:d};}return best;},
  get arrivalPilots(){return spaceRoom()===joinedRoom&&status==='in'?[...peers.values()].map(p=>p.name):[];},
  get peers(){return [...peers.values()].map(p=>({id:p.id,name:p.name,model:p.model,x:p.x,footY:p.footY,z:p.z,under:p.under,yaw:p.yaw,clip:p.clip,dev:p.dev||null,devPose:p.devPose||null,seen:[...(p.seen||[])],appearance:p.appearance||null,drawn:!!p.node&&!p.node.isDisposed(),tagged:!!p.node&&p.node.getChildMeshes().some(m=>m.name==='remote-tag')}));},
  // Tell the hub my saved look changed (after the wardrobe): it re-reads it from my account and tells nearby players.
  async refreshLook(){if(ws?.readyState===1&&status==='in'){const t=await token();if(t)ws.send(JSON.stringify({t:'refresh',token:t}));}},
  ...(isLocalPage?{_message:onMessage}:{}),
  // Text chat and moderation (void-runner/district-chat.js keeps the session's messages; the V1 Messages app is the screen). Everything is checked again by the hub.
  onChat(fn){chatListeners.add(fn);return ()=>chatListeners.delete(fn);},
  sendChat(text){if(ws?.readyState===1&&status==='in'&&features.chat&&typeof text==='string'){ws.send(JSON.stringify({t:'chat',text:text.slice(0,800)}));return true;}return false;},
  get ignored(){if(!ignored.size)loadIgnored();return [...ignored].map(([id,m])=>[id,m,ignoredNames.get(id)||'Player']);},
  setIgnore(id,mode,name){if(!/^[0-9a-f]{12}$/.test(String(id)))return false;if(mode==='mute'||mode==='block'){ignored.set(id,mode);ignoredNames.set(id,clean(name||peers.get(id)?.name));}else{ignored.delete(id);ignoredNames.delete(id);mode=null;}saveIgnored();
   if(ws?.readyState===1)ws.send(JSON.stringify({t:'ignore',id,on:!!mode}));if(mode==='block')removePeer(id);return true;},
  report(id,reason,note){if(!(ws?.readyState===1&&status==='in'&&features.chat))return false;const m={t:'report',id,reason};if(typeof note==='string'&&note.trim())m.note=note.trim().slice(0,120);ws.send(JSON.stringify(m));return true;},
  /* Multiplayer skirmish (skirmish-net.js). send: one 'sk-...' message to the hub (false when not connected or the hub does not know them); on: every 'sk-...'
     message from the hub, plus {t:'sk-online'} / {t:'sk-offline'} as the connection comes and goes; bridge: see skBridge above (null to let go);
     jump: a player the hub has just put somewhere (a respawn) is moved there at once instead of gliding across the arena. */
  skirmish:{get available(){return status==='in'&&ws?.readyState===1&&!!features.skirmish;},get session(){return skSession;},
   send(m){if(!(ws?.readyState===1&&status==='in'&&features.skirmish&&m&&typeof m.t==='string'&&m.t.startsWith('sk-')))return false;ws.send(JSON.stringify(m));return true;},
   on(fn){skListeners.add(fn);return ()=>skListeners.delete(fn);},
   bridge(b){skBridge=b||null;if(skBridge){outSince=0;if(!wantOn&&blockedUid===null)wantOn=true;syncNetwork(performance.now());}},
   peer(id){const p=peers.get(id);return p?{id:p.id,name:p.name,x:p.x,z:p.z,yaw:p.yaw,node:p.node&&!p.node.isDisposed()?p.node:null}:null;},
   jump(id,x,z,yaw){const p=peers.get(id);if(p){p.x=p.tx=x;p.z=p.tz=z;p.yaw=p.tyaw=yaw;}}},
  disconnect(){wantOn=false;blockedUid=accountUid();disconnect();},reconnect(){wantOn=true;blockedUid=null;retry=0;clearTimeout(retryTimer);retryTimer=0;},
  setupError(message){status='setup error: '+String(message).slice(0,160);},hubUrl:()=>hubUrl(root.location,root.localStorage)};
 }
 // ---- Settings > Multiplayer test: a button instead of the browser console. The server's allow-list is the real gate; this only starts or stops asking. ----
 const on=()=>isLocalPage?get(root.localStorage,'tdd-multiplayer')==='1':get(root.localStorage,'tdd-multiplayer')!=='0';
 const setFlag=v=>{try{root.localStorage.setItem('tdd-multiplayer',v?'1':'0');}catch{}};
 const esc=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function menuHtml(){
  const st=root.VoidRemotePlayers?.status||'off',signedIn=!!root.VoidAccount?.user;
  const a=root.VoidAccount,setup=on()&&a?.user&&a.profileReady;
  return '<h2>Multiplayer test</h2><p>Early access: meet other players inside The Darknet District, on the NeoChinatown streets, in NULL and everywhere else you can walk (you see the people who are in the same place as you). You need a unique District handle and a saved character; a handle on its own (no email or Google) is enough to be seen. Chat (press Enter) needs an account secured with an email or Google. Flying, taxi rides and loading screens are solo, and whenever the server is unavailable you play alone. Your saves are not touched. Real-money and item trading stay disabled.</p>'
   +'<p id="multiplayer-status" role="status">'+esc(words(on()?st:'off',signedIn))+'</p>'
   +(setup&&a.handle===null?'<label for="multiplayer-handle">District handle</label><input id="multiplayer-handle" maxlength="20" autocomplete="off" placeholder="Ghost_01"><button type="button" data-action="multiplayer-handle">CLAIM HANDLE</button>':'')
   +(setup&&!a.character?'<button type="button" data-action="multiplayer-character">CREATE CHARACTER</button>':'')
   +'<button type="button" data-action="multiplayer-toggle" id="multiplayer-toggle">'+(on()?'LEAVE MULTIPLAYER TEST':'JOIN MULTIPLAYER TEST')+'</button>';
 }
 function installMenu(){
  if(!available(root.location)||typeof settingsPage!=='function')return;
  const prior=settingsPage;
  settingsPage=function(...a){const r=prior.apply(this,a);screen.querySelector('.settings-panel')?.insertAdjacentHTML('beforeend',menuHtml());return r;};
  screen.addEventListener('click',e=>{
   const action=e.target.closest('button')?.dataset.action;
   if(action==='multiplayer-handle'){
    const value=screen.querySelector('#multiplayer-handle')?.value.trim();root.VoidAccount?.claimMultiplayerHandle?.(value)
     .then(()=>{root.VoidRemotePlayers?.reconnect();settingsPage();})
     .catch(error=>root.VoidRemotePlayers?.setupError?.(error.message||'Handle registration is unavailable.'));return;
   }
   if(action==='multiplayer-character'){root.VoidCharacterCreator?.open?.({context:'multiplayer-setup'});return;}
   if(action!=='multiplayer-toggle')return;
   if(on()){setFlag(false);root.VoidRemotePlayers?.disconnect();}
   else{setFlag(true);boot();root.VoidRemotePlayers?.reconnect();}
   settingsPage();   // redraw with the new state; the status line then follows as the connection comes up
   const t=setInterval(()=>{const el=document.getElementById('multiplayer-status');if(!el){clearInterval(t);return;}el.textContent=words(on()?root.VoidRemotePlayers?.status:'off',!!root.VoidAccount?.user);},1000);
  });
 }
 // ---- The on-screen indicator: says plainly whether this is an online session or solo play, and what is missing. ----
 function chipState(){
  const a=root.VoidAccount,rp=root.VoidRemotePlayers,st=rp?.status||'off';
  if(!available(root.location))return ['PLAYING SOLO','solo',''];
  if(st==='in'){const n=rp.peers.length;return ['ONLINE · '+(n===0?'NO OTHER PLAYERS HERE YET':n===1?'1 OTHER PLAYER HERE':n+' OTHER PLAYERS HERE'),'on','people'];}
  const devToken=isLocalPage&&!!get(root.localStorage,'tdd-dev-mp-token');   // local tests sign in with an emulator token instead of an account
  if(!a?.user&&!devToken){
   if(!a||a.authStatus==='restoring')return ['RESTORING DISTRICT SIGN-IN…','wait',''];
   if(a.authStatus==='unavailable')return ['ACCOUNT SERVICE UNAVAILABLE · RETRY','wait','auth-retry'];
   return ['PLAYING SOLO · SIGN IN TO MEET OTHER PLAYERS','solo','account'];
  }
  if(!allowed(root.location,root.localStorage))return ['PLAYING SOLO · MULTIPLAYER IS SWITCHED OFF IN SETTINGS','solo','menu'];
  if(st==='connecting'||st==='checking account'||st==='off')return ['CONNECTING TO THE DISTRICT…','wait',''];
  if(st==='waking the server')return ['WAKING THE SERVER · THIS CAN TAKE A MINUTE…','wait',''];
  if(st==='server restarting'||st==='offline')return ['RECONNECTING · SOLO UNTIL THE SERVER ANSWERS','wait',''];
  if(st==='District handle required'||st==='District handle and character required')return ['PLAYING SOLO · CHOOSE A DISTRICT HANDLE: MENU › SETTINGS','solo','menu'];
  if(st==='saved character required')return ['PLAYING SOLO · SAVE YOUR CHARACTER TO GO ONLINE','solo','character'];
  if(st==='replaced by another session')return ['PLAYING SOLO · THIS ACCOUNT IS OPEN IN ANOTHER WINDOW · CLICK TO RETURN','solo','reconnect'];
  return ['PLAYING SOLO · '+words(st,true).toUpperCase(),'solo','menu'];
 }
 function installChip(){
  const css=document.createElement('style');css.textContent='#mp-chip{position:fixed;left:32px;top:58px;z-index:130;max-width:min(34rem,70vw);padding:5px 10px;border:1px solid #2b5560;background:rgba(3,9,15,.82);color:#9fd0d6;font:11px/1.35 ui-monospace,Consolas,monospace;letter-spacing:.09em;text-align:left;cursor:default}#mp-chip[hidden]{display:none}#mp-chip::before{content:"";display:inline-block;width:7px;height:7px;border-radius:50%;margin-right:8px;background:#ffb347}#mp-chip.on{border-color:#2fd3a0;color:#d9fff2}#mp-chip.on::before{background:#3dffb0;box-shadow:0 0 8px #3dffb0}#mp-chip.wait::before{background:#5ff2ff}#mp-chip.act{cursor:pointer}#mp-chip.act:hover{border-color:#fff}';document.head.appendChild(css);
  const chip=document.createElement('button');chip.type='button';chip.id='mp-chip';chip.hidden=true;chip.setAttribute('aria-live','polite');document.body.appendChild(chip);let action='',shown='';
  chip.addEventListener('click',()=>{if(action==='account')root.VoidAccount?.request('account-game');else if(action==='auth-retry')root.VoidAccount?.request('auth-retry');else if(action==='people')root.VoidPersonalDevice?.openApp?.('messages','players');else if(action==='character')root.VoidCharacterCreator?.open?.({context:'multiplayer-setup'});else if(action==='reconnect'){boot();root.VoidRemotePlayers?.reconnect();}else if(action==='menu'&&typeof openGameMenu==='function'&&mode==='walking')openGameMenu();chip.blur();});
  // Inside the District the chip always says where the player stands (online, solo and why). Elsewhere (the streets, the practice lobby, other places) it shows only
  // while the player is really connected: live-site audit, 3 Dec 2026, two players shared the Outskirts practice lobby with nothing on screen saying so.
  setInterval(()=>{let inside=false;try{const walk=typeof walker!=='undefined'&&!!walker&&['walking','pod-waking'].includes(mode);inside=walk&&(walkingLocation?.id==='neochinatown'&&walkingLocation.area==='interior'||(mode==='walking'&&root.VoidRemotePlayers?.status==='in'));}catch{}
   if(!inside){if(!chip.hidden)chip.hidden=true;return;}const [text,kind,act]=chipState();action=act;if(chip.hidden)chip.hidden=false;if(shown!==text+kind+act){shown=text+kind+act;chip.textContent=text;chip.className=kind+(act?' act':'');}},500);
 }
 if(typeof document!=='undefined'&&document.body)installChip();
 if(allowed(root.location,root.localStorage))boot();
 installMenu();
 // The hub's free host sleeps when nobody is connected and takes most of a minute to wake (measured 46 s on 3 Dec 2026). A signed-in player on the main menu
 // is about to need it, so ask for its health page once: by the time they walk in, it is awake. Costs one small request; never sent for a signed-out visitor,
 // on a local page, or with multiplayer switched off.
 function prewarm(){
  if(isLocalPage||typeof fetch!=='function'||!allowed(root.location,root.localStorage))return;
  let tries=0;const t=setInterval(()=>{const a=root.VoidAccount;
   if(a?.user&&!a.user.isAnonymous){clearInterval(t);try{fetch(LIVE_HUB.replace(/^wss:/,'https:')+'/health',{mode:'no-cors',cache:'no-store'}).catch(()=>{});}catch{}}
   else if(++tries>20)clearInterval(t);},1500);
 }
 if(typeof document!=='undefined')prewarm();
})(globalThis);
