/* UI visibility is not authorization: every private read/write is verified by the API. */
// What each balance value does, in plain words, grouped as the game uses them (the owner, 2026-10-24).
const balanceHelp={
 'Patch and consumables':{
  marketPatchCooldown:["Patch sales pitch cooldown (seconds)","Patch sales pitch cooldown (seconds)"],
  marketReactionChance:["General NPC reaction chance (%)","General NPC reaction chance (%)"],
  marketFamiliarChance:["Familiar NPC reaction chance (%)","Familiar NPC reaction chance (%)"],
  marketEncounterChance:["Chance Encounter reaction chance (%)","Chance Encounter reaction chance (%)"],
  marketReactionCooldown:["General reaction cooldown (seconds)","General reaction cooldown (seconds)"],
  marketEncounterCooldown:["Chance Encounter reaction cooldown (seconds)","Chance Encounter reaction cooldown (seconds)"]},
 'Cherry Byte':{
  cherryInterest:["Interest","Cherry Byte social behavior setting."],
  cherryObserveMin:["Observe Min","Cherry Byte social behavior setting."],
  cherryObserveMax:["Observe Max","Cherry Byte social behavior setting."],
  cherryFollowDistance:["Follow Distance","Cherry Byte social behavior setting."],
  cherryFollowSeconds:["Follow Seconds","Cherry Byte social behavior setting."],
  cherryCooldown:["Cooldown","Cherry Byte social behavior setting."],
  cherryGesture:["Gesture","Cherry Byte social behavior setting."],
  cherryGestureCooldown:["Gesture Cooldown","Cherry Byte social behavior setting."],
 },
 'Wandering monk invitations':{
  monkInviteReturning:['Include lines for players who have visited Zen Zephyr','0 disables this option. 1 enables it.'],
  monkInviteGesture:['Play the existing talk gesture during an invitation','0 disables this option. 1 enables it.'],
  monkInviteStop:['Pause and face the player','0 disables this option. 1 enables it.'],
  monkInviteWeary:['Include lines for injured players','0 disables this option. 1 enables it.'],
  monkInviteMarker:['Offer to mark the East Gate taxi stop','0 disables this option. 1 enables it.'],
  monkInviteRange:['Monk invitation range · m','Distance at which a passing monk may acknowledge the player.'],
  monkInviteFirst:['First monk invitation · %','Chance on the first approach.'],
  monkInviteRepeat:['Repeat monk invitation · %','Chance on later approaches.'],
  monkInviteIndividual:['Individual monk cooldown · s','Wait before the same monk may invite this player again.'],
  monkInviteShared:['Shared monk cooldown · s','Wait before another monk may invite this player.'],
 },
 'Sable Volt conversations':{
  sableFlirt1:['First conversation · %','Chance that Sable flirts the first time you speak.'],
  sableFlirt2:['Conversations 2–3 · %','Chance of flirting on the second and third conversations.'],
  sableFlirt4:['Conversations 4–6 · %','Chance of flirting as Sable gets to know you.'],
  sableFlirt7:['Conversations 7–10 · %','Chance of flirting with a familiar player.'],
  sableFlirt11:['Conversation 11 onward · %','Chance of flirting once you know one another well.'],
  sableBoldAfter:['Bolder flirting · conversation number','First conversation where a successful roll opens the bolder reply.']},
 'Dax encounters':{
  daxRecruitPlayMinutes:['Recruitment · active minutes','Set a minimum accumulated playtime. A negative value disables recruitment.'],
  daxBountyPlayMinutes:['Bounty · active minutes','Set a minimum accumulated playtime. A negative value disables bounty contact.'],
  daxRecruitCivilianReputation:['Minimum civilian reputation','Recruitment also requires lawful contract history or a current lawful contract.'],
  daxBountyCivilianReputation:['Maximum civilian reputation','Bounty contact also requires unlawful contract history or a current unlawful contract.']},
 'Your ship':{
  playerHull:['Kestrel hull','How much damage your ship can take before it is destroyed. Bigger hulls scale from this.'],
  playerShield:['Base shield','Shield points before any shield module. Shields soak damage before the hull.'],
  shieldRechargeRate:['Shield recharge speed','Shield points regained per second once recharging starts.'],
  shieldRechargeDelay:['Shield recharge wait','Seconds without being hit before the shield starts recharging.'],
  collisionDamage:['Collision damage','Hull damage when you ram a ship. Heavy ships and debris hit harder.'],
  repairCost:['Repair cost','Credits charged for dock servicing after a run (never more than you have).']},
 'Your lasers':{
  laserDamage:['Laser damage','Damage per laser bolt before upgrades and weapon modules.'],
  laserFireRate:['Laser fire rate','Shots per second while holding fire.'],
  laserProjectileSpeed:['Laser bolt speed','How fast your bolts travel. Faster bolts are easier to land on moving targets.'],
  laserRange:['Laser range','How far a bolt flies before it fades out.']},
 'Your missiles':{
  missileDamage:['Missile damage','Damage per missile hit.'],
  missileSpeed:['Missile speed','How fast missiles fly.'],
  missileTurnRate:['Missile turning','How sharply a locked missile can turn to follow its target.'],
  missileLockTime:['Lock time','Seconds a hostile must stay in the targeting ring before LOCKED.'],
  missileLockRadius:['Lock ring size','Size of the targeting ring as a share of the screen. Bigger is easier to hold a lock.'],
  missileCooldown:['Missile reload','Seconds between missile launches.'],
  missileLifetime:['Missile fuel','Seconds a missile flies before it burns out.'],
  missileRange:['Missile range','Furthest distance you can lock and still hit.'],
  missileM1Damage:['M1 damage','Damage of an M1 (standard) missile. The ship multiplies it (bigger hulls hit harder). Other values above apply to enemy missiles.'],
  missileM1TurnRate:['M1 turning','How sharply an M1 turns (radians per second). Higher keeps it on agile targets.'],
  missileM1Speed:['M1 speed','How fast an M1 flies.'],
  missileM1Blast:['M1 blast','Proximity fuse and blast radius of an M1. Ships inside the blast take part of the damage.'],
  missileM1Price:['M1 price','Credits for one M1 at Admin’s counter.'],
  missileM2Damage:['M2 damage','Damage of an M2 (upgraded) missile.'],
  missileM2TurnRate:['M2 turning','How sharply an M2 turns. Lower than M1: a hard-turning target can slip it.'],
  missileM2Speed:['M2 speed','How fast an M2 flies.'],
  missileM2Blast:['M2 blast','Proximity fuse and blast radius of an M2 (bigger warhead).'],
  missileM2Price:['M2 price','Credits for one M2 at Admin’s counter.']},
 'Enemies':{
  firstRaiderDelay:['First raider arrives','Seconds after departure before the first raider appears.'],
  rookieArmor:["Rookie base armour","Hull points before the enemy toughness multiplier."],
  trainedArmor:["Trained base armour","Hull points before the enemy toughness multiplier."],
  eliteArmor:["Elite base armour","Hull points before the enemy toughness multiplier."],
  raiderArmorBonus:["Raider armour bonus","Hull points before the enemy toughness multiplier."],
  interceptorArmorBonus:["Interceptor armour bonus","Hull points before the enemy toughness multiplier."],
  gunshipArmorBonus:["Gunship armour bonus","Hull points before the enemy toughness multiplier."],
  battleSpawnRange:["Encounter starting range","Starting distance from the player in both flight modes."],
  enemyHull:['Enemy toughness','Overall enemy armour multiplier. 2 uses the base values. 4 doubles them.'],
  enemyShield:['Enemy shields','Shield points on each enemy ship. 0 means no shields.'],
  enemyLaserDamage:['Enemy laser damage','Damage each raider bolt does to you (heavy ships do double).'],
  enemyFireRate:['Enemy fire rate','How often raiders shoot. Higher means more shots.'],
  enemyAccuracy:['Enemy accuracy','How well raiders aim. 1 is their best; lower spreads their shots.'],
  enemyProjectileSpeed:['Enemy bolt speed','How fast raider bolts travel. Slower bolts are easier to dodge.']},
 'Upgrades (per tier bought)':{
  hullPerTier:['Hull plating','Extra hull for each Hull plating tier.'],
  shieldPerTier:['Deflector shield','Extra shield points for each Deflector shield tier.'],
  laserDamagePerTier:['Pulse cannons damage','Extra laser damage for each Pulse cannons tier.'],
  laserCooldownPerTier:['Pulse cannons speed','Seconds taken off the time between shots for each Pulse cannons tier.']},
 'Premium gear (Wraith Cannon, Aegis Shield)':{
  premiumLaserDamage:['Wraith Cannon damage','Damage per piercing bolt.'],
  premiumLaserFireRate:['Wraith Cannon fire rate','Shots per second.'],
  premiumShield:['Aegis Shield capacity','Shield points.'],
  premiumShieldRechargeRate:['Aegis recharge speed','Shield points regained per second.'],
  premiumShieldRechargeDelay:['Aegis recharge wait','Seconds without being hit before it recharges.']},
 'On foot: the pistol':{
  pistolPrice:['Pistol price (Admin)','Credits Admin charges for the base pistol. Bought once; it stays the player’s.'],
  pistolDamage:['Pistol damage','Damage per pistol shot to an armed person (their health is below). The same in the campaign and in Skirmish FPS.'],
  pistolAimBonus:['Aimed-shot bonus','Damage multiplier when aiming down the sights (1.24: 34 becomes 42).'],
  pistolCooldown:['Time between shots','Seconds before the pistol can fire again.'],
  pistolSpread:['Spread','Degrees a hip shot can stray from the crosshair (a third of it when aiming).'],
  pistolRecoil:['Recoil','Degrees the view kicks up with each shot.'],
  footPlayerHealth:['Player health on foot','Health the player starts with and comes back to (campaign and Skirmish FPS).']},
 'On foot: zones, guards and enemies (Skirmish FPS uses the same enemy values; its difficulty scales them)':{
  neutralSafety:['Neutral safety catch','1 = ON: in a Neutral area the first trigger press only warns (“firing will make people attack you”); a second press within the safety window fires. 0 = OFF: the first press fires. Drawing or holstering never provokes anyone.'],
  safetyWindow:['Safety window','Seconds the second press has to come within. Holstering or waiting longer puts the safety back on.'],
  guardHostileTime:['How long guards stay angry','Seconds the armed people of a Neutral area stay hostile after a shot. Leaving the area calms them at once.'],
  civilianFleeRadius:['Civilian flee radius','Metres around a shot in a Neutral area within which civilians run (0 = nobody runs).'],
  detectRange:['Detection range','Metres an enemy can spot the player at (60% of it when the player crouches). Walls and closed doors block sight.'],
  detectCone:['Detection cone','Degrees of an enemy’s field of view while calm (360 = sees all round). Once alerted they look everywhere.'],
  footEnemyHealth:['Enemy health','Health of a security guard, mercenary or Skirmish raider (an enforcer and the Skirmish stronghold raiders have 35% more).'],
  footEnemyDamage:['Enemy damage','Health the player loses per enemy hit.'],
  footEnemyAccuracy:['Enemy accuracy','Chance an enemy shot hits (lower at long range and against a crouching player).'],
  footEnemyReaction:['Enemy reaction time','Seconds between an enemy’s shots (plus a little at random).'],
  footEnemySpeed:['Enemy speed','Metres per second an enemy moves when chasing the player.']}
};
/* Small line icons for Developer Tools (beginner redesign, 18 Nov 2026): inline SVG, no image files, coloured by the text colour. */
const DEV_ICON_PATHS={guide:'M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2V5zM4 19a2 2 0 0 0 2 2h13M8 7h7M8 11h5',mission:'M5 21V4M5 4h11l-2 4 2 4H5',character:'M12 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM5 21c0-4 3-6.5 7-6.5s7 2.5 7 6.5',test:'M8 5v14l11-7z',publish:'M12 16V4M7 9l5-5 5 5M5 20h14',balance:'M4 7h10M18 7h2M4 17h4M12 17h8M16 5v4M10 15v4',jump:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM15.5 8.5l-2 5-5 2 2-5z',trophy:'M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 20h8',people:'M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3 20c0-3.5 2.5-5.5 6-5.5s6 2 6 5.5M16 5.5a3 3 0 0 1 0 5.5M18 14.8c2 .7 3 2.5 3 5.2',home:'M4 11l8-7 8 7M6 9.5V20h12V9.5',parcel:'M4 8l8-4 8 4v9l-8 4-8-4zM4 8l8 4 8-4M12 12v9',meet:'M8 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM16 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM2 20c0-3 2.5-5 6-5 1.5 0 2.8.4 4 1.1 1.2-.7 2.5-1.1 4-1.1 3.5 0 6 2 6 5',pin:'M12 21s-6-6.2-6-11a6 6 0 0 1 12 0c0 4.8-6 11-6 11zM12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',camera:'M4 8h3l2-3h6l2 3h3v11H4zM12 17a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z',talk:'M4 5h16v11H9l-5 4z',undo:'M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3',redo:'M15 14l5-5-5-5M20 9H10a6 6 0 0 0 0 12h3',help:'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14M12 17.5v.01',back:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',check:'M5 12.5l4.5 4.5L19 7',plus:'M12 5v14M5 12h14',close:'M6 6l12 12M18 6L6 18',list:'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01'};
const devIcon=(name,size=20)=>'<svg class="dev-icon" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="'+(DEV_ICON_PATHS[name]||DEV_ICON_PATHS.help)+'"/></svg>';
/* Basic (the default) or Advanced: Advanced shows every setting, internal names (ids) and technical options. Remembered per browser; a blocked storage means Basic. */
const DEV_MODE_KEY='editor-mode';
const devMode=()=>{try{return localStorage.getItem(DEV_MODE_KEY)==='advanced'?'advanced':'basic';}catch{return 'basic';}};
const VoidDevTools={authorized:false,request:null,pending:null,revision:0,values:{...VoidBalance.defaults},preset:'NORMAL',overlay:false,tab:'home',icon:devIcon,
 get mode(){return devMode();},
 setMode(m){m=m==='advanced'?'advanced':'basic';try{localStorage.setItem(DEV_MODE_KEY,m);localStorage.setItem('npc-editor-advanced',m==='advanced'?'1':'0');}catch{}devPanel.classList.toggle('dev-basic',m==='basic');this.render();},
 applyPending(){if(this.pending){VoidBalance.apply(this.pending);if(this.pendingProfiles)VoidBalance.profiles=this.pendingProfiles;this.pendingProfiles=null;this.pending=null;}},
 // The owner's developer account starts every session with 1,000 credits for trying purchases (the owner, 18 Nov 2026). Only after the server accepts the developer request; ordinary players are untouched. The cloud save allows any amount up to 100,000,000.
 testCredits(){if(!this.authorized||typeof state==='undefined'||!state||this.creditsSet)return;this.creditsSet=true;state.credits=1000;try{save();}catch{}try{hud();}catch{}},
 async identity(request,info){
  /* (21 Nov 2026, the owner: "the mission editor times out and goes to the previous page … while trying to play through a test mission the editor pops up")
     account.js confirms the account every 4 minutes and on tab focus; each confirmation used to close this window and, during PLAY THIS DRAFT, reopen the Mission
     Editor over the game. Now (editor-session.js identity): the same account confirmed again keeps everything ('swap'); a sign-out with the editor or a draft open
     keeps them open with a SIGN IN bar ('expired'); the editor opens by itself only on the first confirmation of a page load, never during a draft. */
  const uid=info&&info.uid||null,ES=globalThis.VoidEditorSession,T=globalThis.VoidDevTest;
  const d=ES?ES.identity({authorized:this.authorized,uid:this.uid,open:!devPanel.hidden,testing:!!T?.active},{uid,request:!!request}):request?'fresh':'close';
  if(d==='swap'){this.request=request;this.signin(false);return;}
  if(d==='hold')return;
  if(d==='expired'){this.request=null;this.signin(true);return;}
  globalThis.VoidVRCompanionStudio?.reset();globalThis.VoidItemCatalogEditor?.reset();this.signin(false);this.authorized=false;this.uid=null;this.request=request;this.overlay=false;devPanel.hidden=true;devButton.hidden=true;debugInfo.hidden=true;
  if(devMissileTrial){devMissileTrial=false;resetMissileFlight();}
  if(!request)return;
  try{const data=await request('developer/balance');if(this.request!==request)return;this.authorized=true;this.uid=uid;this.receive(data);devButton.hidden=false;this.testCredits();const first=!this.confirmed;this.confirmed=true;
   this.loadCompanions().then(()=>globalThis.VoidVRCompanionStudio.restore()).catch(console.warn);let tab=null;try{const ret={first,testing:!!T?.active,open:!devPanel.hidden,missions:!!sessionStorage.getItem('mission-editor-return'),npcs:!!sessionStorage.getItem('npc-editor-return')};tab=ES?ES.autoOpen(ret):first&&!ret.testing?(ret.missions?'missions':ret.npcs?'npcs':null):null;}catch{}if(!T?.active&&sessionStorage.getItem('chance-editor-return'))tab='encounters';if(tab)this.open(tab);}catch{/* Fail closed; ordinary players get no private controls. */}
 },
 /* The small bar over everything (21 Nov 2026): "Sign-in expired" with SIGN IN (a silent token refresh first; Google only if signed out), and "Update ready" with
    APPLY UPDATE (the only way a new build reloads the page while the editor was used or a draft plays). Neither closes the editor or touches its work. */
 signin(on){this.expiredBar=!!on;if(!on)this.barNote='';this.bar();},
 updateReady(){if(this.updateBar)return;this.updateBar=true;this.bar();},
 bar(){const ES=globalThis.VoidEditorSession,t=ES?ES.TEXT:{};const parts=[];if(this.expiredBar)parts.push('<span data-dev-bar="signin">'+escapeText(t.signin||'Sign-in expired.')+'</span><button type="button" data-dev-bar-act="signin">SIGN IN</button>');
  if(this.updateBar)parts.push('<span data-dev-bar="update">'+escapeText(t.update||'Update ready.')+'</span><button type="button" data-dev-bar-act="update">APPLY UPDATE</button>');
  if(this.barNote)parts.push('<small data-dev-bar="note">'+escapeText(this.barNote)+'</small>');
  sessionBar.innerHTML=parts.join('');sessionBar.hidden=!(this.expiredBar||this.updateBar);},
 async barAction(act){
  if(act==='update'){try{document.activeElement?.blur?.();}catch{}setTimeout(()=>{const T=globalThis.VoidDevTest;if(T?.active)T.exit();else location.reload();},50);return;}
  if(act==='signin'){this.barNote='Signing in…';this.bar();try{await globalThis.VoidAccount?.reconfirm?.();this.barNote='';if(this.expiredBar){this.barNote='Still not signed in. Try SIGN IN again; your editor stays open.';}}catch(e){this.barNote=(e&&e.message||'Sign-in failed.')+' Your editor stays open; try SIGN IN again.';}this.bar();}
 },
 receive(data){this.values=VoidBalance.validate(data.values);this.revision=data.revision;this.preset=data.preset||'CUSTOM';this.pending=this.values;this.pendingProfiles=data.profiles||{};},
 open(tab){if(!this.authorized)return;this.used=true;if(mode==='play')pause();if(tab)this.tab=tab;devPanel.hidden=false;devPanel.classList.toggle('dev-basic',devMode()==='basic');this.render();},
 // One window, one section at a time. Sections that aren't built yet are listed, not faked.
 // Start (the welcome screen with the big task cards) comes first; every other tool is one click away. Plain names; each with an icon.
 sections:[['home','Start'],['missions','Mission Editor'],['encounters','Chance Encounters'],['world-map','World Map'],['apartments','Apartment Editor'],['npcs','NPCs'],['companions','VR Companions'],['test','Test & Jump To'],['zones','Zones'],['balance','Combat Balance'],['studios','Studios'],['achievements','Achievements'],['guide','Guide']],
 sectionIcons:{encounters:'jump','world-map':'jump',apartments:'home',home:'home',missions:'mission',npcs:'people',companions:'people',test:'jump',zones:'balance',balance:'balance',studios:'guide',achievements:'trophy',guide:'guide'},
 loadCompanions(){return this.companionLoad??=new Promise((ok,no)=>{const s=document.createElement('script');s.src='void-runner/vr-companion-studio.js';s.onload=ok;s.onerror=()=>{this.companionLoad=null;no(Error('Could not load Companion Studio'));};document.head.append(s);});},
 // The Mission Editor's scripts load only when a confirmed developer opens it (players never download them).
 editorScripts:['void-runner/chance-encounter-editor.js','admin/studio-model.js','admin/studio-flow.js','void-runner/mission-trees.js','void-runner/editor-guide.js','void-runner/npc-map.js','void-runner/npc-preview.js','void-runner/module-editor.js','void-runner/cult-room-editor.js','void-runner/world-map-editor.js','void-runner/mission-blocks.js','void-runner/mission-blocks-view.js','void-runner/zone-editor.js','void-runner/mission-mechanics-editor.js','void-runner/mission-editor.js','void-runner/npc-behaviour.js','void-runner/npc-library.js','void-runner/npc-editor.js','void-runner/editor-wizard.js','void-runner/editor-home.js'],
 loadGuide(){return this.guideLoad??=new Promise((ok,fail)=>{const s=document.createElement('script');s.src='void-runner/mission-editor-guide.js';s.onload=ok;s.onerror=()=>{this.guideLoad=null;fail(new Error('Could not load void-runner/mission-editor-guide.js'));};document.head.append(s);});},
 loadEditor(){return this.editorLoad??=this.editorScripts.reduce((p,src)=>p.then(()=>new Promise((ok,fail)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>fail(new Error('Could not load '+src));document.head.append(s);})),Promise.resolve());},
 render(){
  globalThis.VoidVRCompanionStudio?.disposePreview();
  const tabs='<nav class="dev-tabs" aria-label="Developer sections">'+this.sections.map(([id,name])=>`<button data-dev-tab="${id}" class="${this.tab===id?'on':''}" aria-pressed="${this.tab===id}">${devIcon(this.sectionIcons[id],16)}<span>${name}</span></button>`).join('')+'</nav>';
  // UNDO (and REDO) for every edit made in the editors this session; Advanced switch; "?" replays the short tour (editor-home.js).
  const U=globalThis.VoidEditorHome,adv=devMode()==='advanced';
  const head=`<div class="dev-heading"><h2>DEVELOPER TOOLS</h2><span class="dev-head-actions"><button data-dev="undo" title="Puts back your last change (Ctrl+Z)" ${U&&U.canUndo?'':'disabled'}>${devIcon('undo',16)} UNDO</button><button data-dev="redo" title="Does the change again (Ctrl+Shift+Z)" ${U&&U.canRedo?'':'disabled'}>${devIcon('redo',16)} REDO</button><label class="dev-mode" title="Basic shows only what you need. Advanced shows every setting, the internal names (ids) and technical options."><input type="checkbox" data-dev-advanced ${adv?'checked':''}> Advanced</label><button data-dev="tour" class="dev-round" aria-label="Show me around (a short tour)" title="Show me around (a short tour)">${devIcon('help',18)}</button><button data-dev="close">CLOSE</button><button data-dev="exit-menu">EXIT TO MAIN MENU</button></span></div>`+tabs;
  // Start: the welcome screen and the "Make a mission" wizard (editor-home.js, loaded with the editor's scripts)
  if(this.tab==='home'){const heading=()=>{const d=document.createElement('div');d.innerHTML=head;return d;};if(globalThis.VoidEditorHome)return VoidEditorHome.render(devPanel,heading);devPanel.innerHTML=head+'<p class="dev-note">Loading…</p>';this.loadEditor().then(()=>{if(this.tab==='home'&&!devPanel.hidden)VoidEditorHome.render(devPanel,heading);}).catch(e=>{devPanel.innerHTML=head+'<p class="dev-note">The start page could not load ('+escapeText(e.message)+'). Check your connection, then press CLOSE and open Developer tools again.</p>';});return;}
  if(this.tab==='missions'){const heading=()=>{const d=document.createElement('div');d.innerHTML=head;return d;};if(globalThis.VoidMissionEditor)return VoidMissionEditor.render(devPanel,heading);devPanel.innerHTML=head+'<p class="dev-note">Loading the Mission Editor…</p>';this.loadEditor().then(()=>{if(this.tab==='missions'&&!devPanel.hidden)VoidMissionEditor.render(devPanel,heading);}).catch(e=>{devPanel.innerHTML=head+'<p class="dev-note">The Mission Editor could not load ('+escapeText(e.message)+'). Check your connection, then press CLOSE and open Developer tools again.</p>';});return;}
  // Developer Tools > NPCs (18 Nov 2026): the same on-demand scripts and the same draft as the Mission Editor (npc-editor.js)
  if(this.tab==='npcs'){const heading=()=>{const d=document.createElement('div');d.innerHTML=head;return d;};if(globalThis.VoidNPCEditor)return VoidNPCEditor.render(devPanel,heading);devPanel.innerHTML=head+'<p class="dev-note">Loading the NPCs…</p>';this.loadEditor().then(()=>{if(this.tab==='npcs'&&!devPanel.hidden)VoidNPCEditor.render(devPanel,heading);}).catch(e=>{devPanel.innerHTML=head+'<p class="dev-note">The NPCs tab could not load ('+escapeText(e.message)+'). Check your connection, then press CLOSE and open Developer tools again.</p>';});return;}
  // Developer Tools > Zones (19 Nov 2026): the owner's table of Friendly / Neutral / Hostile areas and location types (zone-editor.js; saved in the same draft)
  if(this.tab==='encounters'){
   devPanel.innerHTML=head+'<section data-encounters>Loading encounters…</section>';
   const host=devPanel.querySelector('[data-encounters]');
   this.loadEditor().then(()=>{if(host.isConnected)return VoidEncounterEditor.mount(host,this);}).catch(error=>{host.textContent=error.message;});return;
  }
  if(this.tab==='world-map'){
   devPanel.innerHTML=head;
   const content=document.createElement('section');devPanel.append(content);
   content.textContent='Loading property registry…';
   this.loadEditor().then(()=>content.isConnected&&VoidWorldMapEditor.render(content,this))
    .catch(e=>{content.textContent='Could not open the property registry. '+e.message;});
   return;
  }
  if(this.tab==='zones'){const heading=()=>{const d=document.createElement('div');d.innerHTML=head;return d;};const go=()=>{if(this.tab==='zones'&&!devPanel.hidden)VoidZoneEditor.table(devPanel,heading);};if(globalThis.VoidZoneEditor&&globalThis.VoidMissionEditor)return go();devPanel.innerHTML=head+'<p class="dev-note">Loading the Zones…</p>';this.loadEditor().then(go).catch(e=>{devPanel.innerHTML=head+'<p class="dev-note">The Zones could not load ('+escapeText(e.message)+'). Check your connection, then press CLOSE and open Developer tools again.</p>';});return;}
  if(this.tab==='companions'){devPanel.innerHTML=head+'<p>Loading Companion Studio…</p>';this.loadCompanions().then(()=>VoidVRCompanionStudio.restore()).then(()=>{if(this.tab==='companions'&&!devPanel.hidden){VoidVRCompanionStudio.render(devPanel,()=>{const d=document.createElement('div');d.innerHTML=head;return d;});}}).catch(e=>{if(this.tab==='companions')devPanel.innerHTML=head+'<p>'+escapeText(e.message)+'</p>';});return;}
  if(this.tab==='apartments'){devPanel.innerHTML=head;globalThis.VoidApartmentEditor?.render(devPanel);return;}
  if(this.tab==='test'){devPanel.innerHTML=head+(globalThis.VoidDevTest?.render()||'<p>Test tools are loading.</p>');return;}
  // Developer Tools > Guide (21 Nov 2026, the owner: "remake me a new mission editor guide and add it as a tab here next to Achievements"): mission-editor-guide.js, loaded on demand
  if(this.tab==='guide'){const go=()=>{if(this.tab==='guide'&&!devPanel.hidden)VoidMissionEditorGuide.render(devPanel,head);};if(globalThis.VoidMissionEditorGuide)return go();devPanel.innerHTML=head+'<p class="dev-note">Loading the guide…</p>';this.loadGuide().then(go).catch(e=>{devPanel.innerHTML=head+'<p class="dev-note">The guide could not load ('+escapeText(e.message)+'). Check your connection, then press CLOSE and open Developer tools again.</p>';});return;}
  if(this.tab==='achievements'){const items=globalThis.VoidAchievements?.definitions||[];devPanel.innerHTML=head+'<p>Read-only catalog preview. Publishing, granting, and revoking require a server-authorized manager that is not enabled yet.</p>'+items.map(d=>'<article class="dev-field"><h3>'+escapeText(d.icon+' '+d.name)+'</h3><p>'+escapeText(d.description)+'</p><p>'+escapeText(d.category+' · '+d.condition.event+' · '+d.condition.count)+'</p></article>').join('');return;}
  const studioNav='<nav class="cs-nav" aria-label="Studios">'+[['cinematic','Video Maker'],['items','Items'],['audio','Sound Studio']].map(([id,name])=>'<button data-dev-tab="'+id+'" aria-pressed="'+(this.tab===id)+'">'+name+'</button>').join('')+'</nav>';
  if(['studios','items','audio','cinematic'].includes(this.tab)&&!document.querySelector('link[data-consumable-style]')){
   const link=document.createElement('link');link.rel='stylesheet';link.href='void-runner/consumable-studio.css';link.dataset.consumableStyle='';document.head.append(link);
  }
  if(['items','audio','cinematic'].includes(this.tab)){
   const sound=this.tab==='audio',cinematic=this.tab==='cinematic';
   devPanel.innerHTML=head+studioNav+'<section data-item-editor aria-live="polite">Loading editor…</section>';
   const host=devPanel.querySelector('[data-item-editor]'),uid=this.uid;
   this.catalogScripts??=new Map();
   const load=src=>{
    if(!this.catalogScripts.has(src))this.catalogScripts.set(src,new Promise((ok,fail)=>{
     const script=document.createElement('script');script.src='void-runner/'+src+'.js';script.onload=ok;
     script.onerror=()=>{this.catalogScripts.delete(src);script.remove();fail(Error('Could not load '+src));};document.head.append(script);
    }));
    return this.catalogScripts.get(src);
   };
   (cinematic?['cinematic-project','cinematic-locations','cinematic-renderer','cinematic-editor']:sound?['sound-studio-editor']:['consumable-spec','consumables','consumable-curves','consumable-dashboard','consumable-studio','equipment-studio','item-catalog-editor']).reduce((work,name)=>work.then(()=>load(name)),Promise.resolve()).then(()=>{
    if(host.isConnected&&this.authorized&&this.uid===uid)(cinematic?VoidCinemaEditor:sound?VoidSoundEditor:VoidItemCatalogEditor).mount(host,this);
   }).catch(error=>{host.textContent=error.message;});
   return;
  }
  if(this.tab==='studios'){devPanel.innerHTML=globalThis.VoidDevStudios?.panel?.(head+studioNav)||head+'<p>Studios are loading.</p>';return;}
  const known=new Set(Object.values(balanceHelp).flatMap(g=>Object.keys(g))),field=(key,[name,help])=>{const s=VoidBalance.spec[key];return `<label class="dev-field"><span class="dev-name">${name}</span><input data-balance="${key}" type="number" min="${s.min}" max="${s.max}" step="any" value="${this.values[key]}"><span class="dev-help">${help}</span><span class="dev-range">${key} · ${s.min}–${s.max} · default ${VoidBalance.defaults[key]}</span></label>`;};
  const groups=Object.entries(balanceHelp).map(([title,fields])=>`<h3 class="dev-group">${title}</h3><div class="dev-fields">${Object.entries(fields).filter(([key])=>VoidBalance.spec[key]).map(([key,h])=>field(key,h)).join('')}</div>`).join('');
  const other=Object.keys(VoidBalance.spec).filter(key=>!known.has(key));
  devPanel.innerHTML=head+`<p>Saved values apply to subsequent flights. Save updates the shared server configuration. Preview changes only this session.</p><label>Preset <select id="dev-preset">${['EASY','NORMAL','HARD','CUSTOM'].map(p=>`<option ${this.preset===p?'selected':''}>${p}</option>`).join('')}</select></label>${groups}${other.length?`<h3 class="dev-group">Other</h3><div class="dev-fields">${other.map(key=>field(key,[key,'No description yet.'])).join('')}</div>`:''}<label><input id="dev-debug" type="checkbox" ${this.overlay?'checked':''}> Combat debug overlay</label><div class="dev-actions">${['preview','save','reload','defaults','missile-trial'].map(a=>`<button data-dev="${a}">${{'preview':'PREVIEW NEXT FLIGHT','save':'SAVE','reload':'RELOAD CURRENT VALUES','defaults':'RESET TO DEFAULTS','missile-trial':'MISSILE TRAINING / 12 ROUNDS'}[a]}</button>`).join('')}</div><p id="dev-status" role="status"></p>`;
 },
 read(){return VoidBalance.validate(Object.fromEntries([...devPanel.querySelectorAll('[data-balance]')].map(el=>[el.dataset.balance,el.value===''?NaN:Number(el.value)])));},
 debug(){
  debugInfo.hidden=!this.authorized||!this.overlay||!['play','pause'].includes(mode);if(debugInfo.hidden)return;
  const e=missileLock.target||enemies.find(e=>flightPoint(e).z>0),s=VoidFlightCraft.stats();
  debugInfo.textContent=`PLAYER Hull ${hp.toFixed(1)} Shield ${shieldHP.toFixed(1)}\nLaser ${s.damage.toFixed(2)} Missile ${VOID_BALANCE.missileDamage}\nTARGET ${e?`Hull ${e.armor.toFixed(1)} Shield ${(e.shield||0).toFixed(1)} Distance ${FM.length(e).toFixed(1)} Fire ${e.fire.toFixed(2)}s`:'NONE'}\nLock ${Math.round(missileLock.progress*100)}%`;
 }
};
const devButton=document.createElement('button');devButton.textContent='DEVELOPER TOOLS';devButton.hidden=true;devButton.id='dev-balance-open';document.body.append(devButton);devButton.onclick=()=>{VoidDevTools.open();devButton.blur();};   // blurred: a focused button would reopen the editor on the game's Space / Enter (21 Nov 2026)
const devPanel=document.createElement('section');devPanel.id='dev-balance';devPanel.hidden=true;devPanel.setAttribute('aria-label','Developer tools');document.body.append(devPanel);
const debugInfo=document.createElement('pre');debugInfo.id='combat-debug';debugInfo.hidden=true;document.body.append(debugInfo);
devPanel.addEventListener('keydown',event=>{event.stopPropagation();if(event.key!=='Escape')return;const ES=globalThis.VoidEditorSession;if(ES&&!ES.escapeCloses(event.target)){event.target.blur?.();return;}devPanel.hidden=true;});   // Escape in a text box only leaves the box (21 Nov 2026)
const sessionBar=document.createElement('div');sessionBar.id='dev-session-bar';sessionBar.hidden=true;sessionBar.setAttribute('role','status');document.body.append(sessionBar);
sessionBar.addEventListener('click',e=>{const a=e.target.closest?.('[data-dev-bar-act]')?.dataset.devBarAct;if(a)VoidDevTools.barAction(a);});
// A field being typed in hands over its value before the page goes (its change event saves the draft in this browser), whatever makes the page go.
addEventListener('pagehide',()=>{try{const a=document.activeElement;if(a&&devPanel.contains(a))a.blur();}catch{}});
devPanel.addEventListener('change',event=>{
 if(!VoidDevTools.authorized)return;
 if(event.target.matches('[data-dev-advanced]')){VoidDevTools.setMode(event.target.checked?'advanced':'basic');return;}
 if(event.target.id==='dev-quay-occlusion'){VoidGraphicsPrefs.setLowQuayOcclusion(event.target.checked);return;}
 if(event.target.id==='dev-debug')VoidDevTools.overlay=event.target.checked;
 else if(event.target.id==='dev-preset'){VoidDevTools.preset=event.target.value;if(event.target.value!=='CUSTOM'){VoidDevTools.values=VoidBalance.preset(event.target.value);VoidDevTools.render();}}
 else if(event.target.dataset.balance){VoidDevTools.preset='CUSTOM';devPanel.querySelector('#dev-preset').value='CUSTOM';}
});
devPanel.addEventListener('click',async event=>{
 const tab=event.target.closest('[data-dev-tab]')?.dataset.devTab;if(tab&&VoidDevTools.authorized){if(tab==='home')globalThis.VoidEditorHome?.toStart();VoidDevTools.tab=tab;VoidDevTools.render();return;}
 const action=event.target.closest('[data-dev]')?.dataset.dev;if(!action||!VoidDevTools.authorized)return;
 if(action.startsWith('test-'))return globalThis.VoidDevTest?.action(action,devPanel);
 const tools=VoidDevTools,request=tools.request;
 try{
  if(action==='close'){globalThis.VoidVRCompanionStudio?.disposePreview();devPanel.hidden=true;return;}
  if(action==='undo'||action==='redo'||action==='tour'){const H=globalThis.VoidEditorHome;if(H)H[action]();else if(action==='tour'){tools.tab='home';tools.render();}return;}
  // EXIT TO MAIN MENU (the owner, 17 Nov 2026): the game menu's own path (openGameMenu saves first when a normal save would, then shows the main menu). During a test or
  // PLAY THIS DRAFT session it is LEAVE DRAFT (the page reloads with the real save untouched) without reopening the Mission Editor: the game starts on its main menu.
  if(action==='exit-menu'){devPanel.hidden=true;const T=globalThis.VoidDevTest;if(T?.active){try{sessionStorage.removeItem('mission-editor-return');}catch{}T.exit();return;}
   if(typeof mode!=='undefined'&&mode==='menu'){if(typeof renderMainMenu==='function')renderMainMenu();return;}if(typeof openGameMenu==='function')openGameMenu();return;}
  if(action==='defaults'){tools.values={...VoidBalance.defaults};tools.preset='NORMAL';tools.render();return;}
  if(action==='reload'||action==='save'){
   const data=await request('developer/balance',action==='save'?{values:tools.read(),preset:tools.preset,revision:tools.revision}:undefined);
   if(request!==tools.request)return;tools.receive(data);tools.render();
  }else if(action==='preview'){tools.values=tools.read();tools.pending=tools.values;}
  else if(action==='missile-trial'){
   // Revalidate access before granting temporary test equipment.
   await request('developer/balance');if(request!==tools.request)return;
   tools.pending=tools.read();devMissileTrial=true;trialGear='missile';devPanel.hidden=true;launch();return;
  }
  devPanel.querySelector('#dev-status').textContent='Ready. Values take effect on the next flight.';
 }catch(error){if(request===tools.request)devPanel.querySelector('#dev-status').textContent=error.message+(/sign in|401|403/i.test(error.message)?' Sign in again with the developer account, then try once more.':' Check the numbers (each box shows its allowed range) and your connection, then press the button again.');}
});
// A public read exposes numbers, never developer access or a write capability.
VoidNetwork.request('balance').then(data=>{if(!VoidDevTools.authorized){VoidDevTools.pending=VoidBalance.validate(data.values);VoidDevTools.pendingProfiles=data.profiles||{};}}).catch(()=>{});
