/* Connect the modern world to the existing campaign, input, rewards and account UI. */
state.universe=VoidUniverse.restore(state.universe,state);
let modernMenuFailure=false,modernMenuReady=false,modernMenuPending=false,missionPanel=null,missionReturn=null,destinationPreparation=null;
const managedDestination=prepareDestination;
prepareDestination=function(){if(destinationPreparation)return destinationPreparation;destinationPreparation=managedDestination().finally(()=>destinationPreparation=null);return destinationPreparation;};
function renderUnavailable(){ctx.fillStyle='#07121e';ctx.fillRect(0,0,W,H);ctx.fillStyle='#bed6d4';ctx.font='18px monospace';ctx.fillText('3D display unavailable — open Menu to retry.',30,H*.5);}
function drawModernBackground(){
 if(mode==='menu'){
  // The menu picture is the city around the District (menu-backdrop.js), not the old space station. The 3D engine is still warmed up here, as before.
  const painted=globalThis.VoidMenuBackdrop?.draw(ctx,W,H,time,reducedMotion,0),image=painted?null:VoidBabylon.renderMenu(W,H,time,reducedMotion);
  if(image)ctx.drawImage(image,0,0,W,H);else{if(!painted){ctx.fillStyle='#030813';ctx.fillRect(0,0,W,H);}if(!painted&&!modernMenuPending&&!VoidBabylon.diagnostics.menuReady&&!modernMenuFailure){modernMenuPending=true;VoidBabylon.prepareMenu().then(()=>modernMenuReady=true).catch(e=>{if(mode==='menu'&&!/cancel/i.test(e.message)){modernMenuFailure=true;console.warn('[VOID menu background]',e.message);}}).finally(()=>modernMenuPending=false);}}
  return;
 }
 if(walkingLocation&&walker&&VoidBabylon.scene){const img=VoidBabylon.renderRoom(walker,W,H,time);if(img)ctx.drawImage(img,0,0,W,H);return;}
 if(VoidGraphics.busy){if(!globalThis.VoidMenuBackdrop?.draw(ctx,W,H,time,reducedMotion,.45))renderUnavailable();return;}   // while a place is being prepared: the city, dimmed, behind the card (never the "unavailable" text)
 if(!VoidBabylon.diagnostics.exteriorReady){
  ctx.fillStyle='#07121e';ctx.fillRect(0,0,W,H);
  if(!modernMenuPending&&!modernMenuReady){modernMenuPending=true;boundedPrepare(task=>VoidBabylon.prepareSpace(state.location,undefined,task)).then(()=>modernMenuReady=true).catch(e=>{console.error('[VOID world menu]',e);modernMenuReady=true;}).finally(()=>modernMenuPending=false);}
  return;
 }
 const image=VoidBabylon.renderFlight({basis:FM.basis(.15*Math.sin(time*.035),0,0),route:{phase:'arrived',destination:state.location,progress:1},rocks:Array.from({length:18},(_,i)=>({x:(i%2?1:-1)*(50+i*7),y:Math.sin(i)*50,z:180+i*13,size:2+i%5,phase:i})),ships:[],bullets:[],hostile:[],missiles:[],effects:[],time,approach:0},W,H);if(image)ctx.drawImage(image,0,0,W,H);
}
// Never launch a second preparation while the menu's scene is being constructed.
const meridianLeaveMenu=leaveMenu;leaveMenu=function(){modernMenuFailure=false;modernMenuReady=false;VoidBabylon.releaseMenu();return meridianLeaveMenu();};
const worldLaunch=launch;
launch=async function(){const owner=VoidFlightSession.active;if(modernMenuPending){VoidPreparation.cancel?.();await new Promise(resolve=>{const check=()=>modernMenuPending&&VoidFlightSession.owns(owner)?setTimeout(check,20):resolve();check();});}if(!VoidFlightSession.owns(owner))return;if(state.universe.freeTravel&&!originalFlight(state)){state.destination=VoidUniverse.destinations(state)[0]||null;}return worldLaunch();};
const worldEnterWalking=enterWalking;
async function resumeSavedWorld(){
 if(VoidUniverse.openSpace(state.location))return launch();
 if(!state.story?.flags?.flightCheckpoint)C.socialEntry(state);
 await dock();
}
const physicalResumeWalking=resumeWalking;
resumeWalking=function(){if(walkingLocation?.kind==='station'&&walkingLocation.ship!==VoidShips.get(state).id)return enterWalking('hangar');return physicalResumeWalking();};
enterWalking=async function(id,options){
 if(id==='vesper'||id==='hangar'&&state.location==='vesper'){VoidExplorationData.locations.vesper=VoidOpening.layout();await worldEnterWalking('vesper',options);if(mode==='walking'){state.universe.station={location:'vesper'};save();}return;}
 if(id==='hangar'||VoidUniverse.locations[id]){
  const loc=id==='hangar'?state.location:id;
  const def=VoidStationLayouts.layout(loc,VoidShips.get(state).id);def.name=C.stations[loc]?.name||loc;VoidExplorationData.locations.hangar=def;
  await worldEnterWalking('hangar',options);
  if(mode==='walking'){state.universe.station={location:state.location};if(state.location==='meridian')VoidMissions.complete(state,'meet-rook','enter',C);save();}
 }else {const d=VoidExplorationData.locations[id];if(d){d.ship=VoidShips.get(state).id;const board=d.interactions.find(i=>i.action==='board');if(board){if(id!=='sacramento')board.position=[-2,1.7,-25];   /* the NeoChinatown street has its own landing pad (neochinatown.js): moving BOARD to the hangar default put it inside a building, out of reach */
 board.label='BOARD '+VoidShips.get(state).name.toUpperCase();}}await worldEnterWalking(id,options);
  if(options?.wakeInPod)await showPodWake();
 }
};
const podWake=document.createElement('section');podWake.id='pod-wake';podWake.hidden=true;podWake.setAttribute('aria-labelledby','pod-wake-title');podWake.innerHTML='<div class="pod-wake-card"><p>THE DARKNET DISTRICT · POD 01</p><h2 id="pod-wake-title">You wake in a Sleeping Pod.</h2><div class="pod-wake-hint">Move the mouse to look around. Look at the music player or the light panel on the right-hand wall, the vending unit or EXIT THE POD on the glass and click them to use them. Click anywhere else to hold the mouse for full turns (Esc frees it). Keys: E exit · V vending · Q turns to the music player and back (not needed).</div><div class="pod-vend" hidden><div class="pod-vend-grid" role="group" aria-label="Vending machine stock"></div><div class="pod-vend-info" aria-live="polite"></div><div class="pod-wake-actions"><a href="#" role="button" data-vend="buy" aria-disabled="true">DISPENSE</a><a href="#" role="button" data-vend="back">BACK</a></div></div></div>';document.body.append(podWake);
// The pod's built-in vending unit (stock from neochinatown.js VoidPodVending). Flavour only: no credits are charged and nothing is added to the inventory.
const podVend={box:podWake.querySelector('.pod-vend'),grid:podWake.querySelector('.pod-vend-grid'),info:podWake.querySelector('.pod-vend-info'),buy:podWake.querySelector('[data-vend="buy"]'),picked:null,yaw:null};
function podVendShow(on){const main=podWake.querySelector('.pod-wake-hint'),title=podWake.querySelector('#pod-wake-title');podVend.box.hidden=!on;main.hidden=on;title.hidden=on;podWake.classList.toggle('vending',on);
 if(on){const items=globalThis.VoidPodVending?.products||[];if(!podVend.grid.children.length)for(const item of items){const b=document.createElement('a');b.href='#';b.setAttribute('role','button');b.dataset.vendItem=item.code;b.textContent=item.code+' '+item.name;podVend.grid.append(b);}
  podVend.picked=null;podVend.buy.setAttribute('aria-disabled','true');podVend.info.textContent=items.length?'Choose an item.':'The machine is empty.';for(const b of podVend.grid.children)b.setAttribute('aria-pressed','false');if(walker){podVend.yaw=walker.yaw;walker.yaw=VoidDistrictArea.POD_VIEW.vending;walker.pitch=0;}podVend.grid.querySelector('a')?.focus({preventScroll:true});}
 else if(podVend.yaw!==null&&walker){walker.yaw=podVend.yaw;podVend.yaw=null;}}
// The strip's four buttons were removed (the owner, 16 Nov 2026): the pod's own controls (the sign on the glass, the wall screens, the vending unit) and the keys do the same things.
const podAct={vend(){if(mode==='pod-waking')podVendShow(true);}};
podVend.box.addEventListener('click',e=>{const b=e.target.closest('a[role="button"]');if(!b)return;e.preventDefault();if(mode!=='pod-waking')return;
 if(b.dataset.vendItem){const item=(globalThis.VoidPodVending?.products||[]).find(x=>x.code===b.dataset.vendItem);if(!item)return;podVend.picked=item;podVend.buy.setAttribute('aria-disabled','false');for(const x of podVend.grid.children)x.setAttribute('aria-pressed',String(x===b));podVend.info.textContent=item.name+' · '+item.category+' · '+item.price.toFixed(2)+' — '+item.description;}
 else if(b.dataset.vend==='buy'&&podVend.picked){podVend.info.textContent='The coil turns. '+podVend.picked.name+' drops into the tray.';}
 else if(b.dataset.vend==='back'){podVendShow(false);b.blur();}});
function enterSleepingPod(index=1){
 if(mode!=='walking'||walkingLocation?.area!=='interior'||!walker||!Number.isInteger(index)||index<1||index>10)return false;
 const {x,z}=VoidDistrictArea.podBed(VoidNeoChinatown,index);
 Object.assign(walker,{x,y:1.1+(index>5?1.7:0),z,yaw:VoidDistrictArea.POD_VIEW.hatch,pitch:0,vx:0,vz:0,eye:1.1+(index>5?1.7:0)});
 globalThis.VoidPodPlayerUI?.reset();globalThis.VoidPodMusic?.enterPod?.(index);state.story.flags.activePod=index;state.story.flags.podWakePending=true;save();showPodWake();return true;
}
// Lying in the pod the player can look around freely: click the view to take the mouse (as when walking; Esc gives it back), or drag, or use the arrow keys.
// E leaves, M opens music and lights, V opens the vending unit, Q turns the view to the wall controls and back to the hatch.
const podLook={drag:null,keys:new Set()},podFree=()=>VoidInputState.current.camera&&mode==='pod-waking'&&!podWake.hidden&&podVend.box.hidden&&!!walker;
const podTurn=(dx,dy)=>{if(Math.abs(dx)>160||Math.abs(dy)>160)return;   // the browser reports one enormous jump at the moment it captures or releases the mouse: not a real movement
 walker.yaw+=dx*.003;walker.pitch=Math.max(-1.2,Math.min(1.2,(walker.pitch||0)+dy*.003));};
// The pod's wall controls (the owner, 15 Nov 2026): the music player, the light panel, the vending unit and EXIT THE POD on the hatch glass are used by pointing at them
// and clicking. With the mouse held (after a click on the view) the middle of the screen is the pointer. The sign lights up under the pointer.
const podPoint={x:0,y:0,over:null};
function podAim(){const N=globalThis.VoidNeoChinatown;if(!N?.podPick||!podFree()){if(podPoint.over){podPoint.over=null;N?.podHover?.(null);podWake.classList.remove('aiming');}return null;}
 const locked=document.pointerLockElement===podWake,hit=N.podPick(locked?innerWidth/2:podPoint.x,locked?innerHeight/2:podPoint.y),own=hit&&hit.index===(state.story.flags.activePod||1)&&hit.distance<4?hit:null;
 const kind=own?own.kind:null;if(kind!==podPoint.over){podPoint.over=kind;N.podHover?.(kind);podWake.classList.toggle('aiming',!!kind);}return own;}
const podCtl=(hit,st)=>{const UI=globalThis.VoidPodPlayerUI;return hit&&VoidDistrictArea.podControl(hit.kind,hit.u,hit.v,{view:UI?.ui.view,source:st?.source,count:st?.count,offset:UI?.ui.offset});};
function podUse(hit){const UI=globalThis.VoidPodPlayerUI,M=globalThis.VoidPodMusic,st=M?.state?.(),c=podCtl(hit,st);if(!c)return false;
 if(c.action==='exit'||c.action==='vend'){if(document.pointerLockElement===podWake)document.exitPointerLock?.();podAct[c.action]();}
 else if(c.action==='list'){UI?.toggleList(st);}
 else if(c.action==='scroll'){if(c.delta)UI?.scroll(c.delta,st?.count);}
 else if(!M)return false;
 else if(c.action==='play'){if(!M.playing)M.toggle();}else if(c.action==='pause'){if(M.playing)M.toggle();}else if(c.action==='stop')M.stop();
 else if(c.action==='previous')M.previous();else if(c.action==='next')M.next();else if(c.action==='volume')M.setVolume(c.value);else if(c.action==='light')M.setLighting(c.preset);
 else if(c.action==='source')M.switchSource(c.source);else if(c.action==='shuffle')M.toggleShuffle();else if(c.action==='repeat')M.cycleRepeat();
 else if(c.action==='track')M.playIndex(c.index);else if(c.action==='remove')M.removeAt(c.index);else if(c.action==='clear')M.clearMine();else if(c.action==='keep')M.setKeeping(!M.keeping);
 else if(c.action==='add'){if(document.pointerLockElement===podWake)document.exitPointerLock?.();M.chooseFiles();}   // the browser's own file dialog; needs the mouse free
 if(c.action==='source'&&UI)UI.ui.offset=UI.offsetFor(M.state().index,M.state().count);
 return true;}
// The wheel over the player scrolls its song list (when the list is showing).
podWake.addEventListener('wheel',e=>{const UI=globalThis.VoidPodPlayerUI,N=globalThis.VoidNeoChinatown;if(!podFree()||!UI||UI.ui.view!=='list'||!N?.podPick)return;podPoint.x=e.clientX;podPoint.y=e.clientY;const hit=podAim();if(!hit||hit.kind!=='music')return;e.preventDefault();UI.scroll(Math.sign(e.deltaY)*2,globalThis.VoidPodMusic?.state?.().count);},{passive:false});
addEventListener('void-input-clear',()=>{podLook.drag=null;podLook.keys.clear();});
podWake.addEventListener('pointerdown',e=>{if(e.target!==podWake||!podFree())return;podPoint.x=e.clientX;podPoint.y=e.clientY;if(podUse(podAim())){e.preventDefault();return;}podLook.drag={x:e.clientX,y:e.clientY};if(e.pointerType==='mouse'&&VoidControls?.deviceClass!=='touch-first')VoidInputState.capture(podWake)?.catch?.(()=>{});});
addEventListener('pointerup',()=>{podLook.drag=null;});addEventListener('pointercancel',()=>{podLook.drag=null;});
addEventListener('mousemove',e=>{if(!podFree())return;podPoint.x=e.clientX;podPoint.y=e.clientY;if(document.pointerLockElement===podWake)podTurn(e.movementX,e.movementY);else if(podLook.drag){podTurn(e.clientX-podLook.drag.x,e.clientY-podLook.drag.y);podLook.drag={x:e.clientX,y:e.clientY};}
 else if(e.target===podWake&&e.pointerType!=='touch'&&!podCtl(podAim(),globalThis.VoidPodMusic?.state?.()))podTurn((e.movementX||0)*.7,(e.movementY||0)*.7);});   // The owner, Nov 2026: no need to click first. Moving the mouse over the view (not over the buttons) looks around at once; a click still holds the mouse for full turns.
document.addEventListener('pointerlockchange',()=>podWake.classList.toggle('looking',document.pointerLockElement===podWake));
addEventListener('keydown',e=>{if(!podFree()||e.repeat&&!/^Arrow/.test(e.code)||e.ctrlKey||e.metaKey||e.altKey)return;
 if(/^Arrow/.test(e.code)){podLook.keys.add(e.code);e.preventDefault();e.stopPropagation();return;}
 const pick={KeyE:'exit',KeyV:'vend',KeyQ:'look'}[e.code];if(!pick)return;e.preventDefault();e.stopPropagation();if(pick!=='look'&&document.pointerLockElement===podWake)document.exitPointerLock?.();podAct[pick]();},true);
addEventListener('keyup',e=>podLook.keys.delete(e.code));
(function podLookFrame(){requestAnimationFrame(podLookFrame);podAim();if(!podLook.keys.size)return;if(!podFree()){podLook.keys.clear();return;}const k=podLook.keys;podTurn(((k.has('ArrowRight')?1:0)-(k.has('ArrowLeft')?1:0))*9,((k.has('ArrowDown')?1:0)-(k.has('ArrowUp')?1:0))*7);})();
podAct.look=()=>{if(mode!=='pod-waking'||!walker)return;const V=VoidDistrictArea.POD_VIEW;walker.yaw=walker.yaw!==V.controls?V.controls:V.hatch;walker.pitch=0;};   // Q: face the music player and light panel from wherever the view is; pressed again, back to the hatch
podAct.exit=()=>{
 if(mode!=='pod-waking'||!walker||!state?.story?.flags?.podWakePending)return;
 const exit=VoidDistrictArea.podExit(VoidNeoChinatown,state.story.flags.activePod||1);if(VoidExplorer.blocked(exit.spawn[0],exit.spawn[2],walkingLocation))return;
 Object.assign(walker,{x:exit.spawn[0],y:exit.spawn[1],z:exit.spawn[2],yaw:exit.yaw,pitch:0,vx:0,vz:0,eye:1.68});
 delete state.story.flags.podWakePending;podVend.yaw=null;podVendShow(false);podWake.hidden=true;resumeWalking();save();
};
async function showPodWake(){
 if(mode!=='walking'||walkingLocation?.area!=='interior'||state.story.flags.podWakePending!==true)return;
 mode='pod-waking';clearInput();walkingKeys.clear();document.exitPointerLock?.();podVendShow(false);
 if(globalThis.VoidPodMusic?.selectedPod!==(state.story.flags.activePod||1))globalThis.VoidPodMusic?.enterPod?.(state.story.flags.activePod||1);
 const podNumber=String(state.story.flags.activePod||1).padStart(2,'0');podWake.querySelector('.pod-wake-card p').textContent='THE DARKNET DISTRICT · POD '+podNumber;
 const creator=globalThis.VoidCharacterCreator,account=globalThis.VoidAccount;
 if(account?.user&&!account.profileReady){podWake.hidden=false;podWake.classList.add('preparing');podWake.querySelectorAll('button,a').forEach(b=>b.hidden=true);
  try{await account.ensureProfile?.();}catch{}if(mode!=='pod-waking'||state.story.flags.podWakePending!==true)return;}
 podWake.classList.remove('preparing');podWake.querySelectorAll('button,a').forEach(b=>b.hidden=false);
 if(!state.story.flags.appearanceOffered&&!creator?.stored()&&!account?.character){
  podWake.hidden=true;
  const shown=await creator?.open({context:'first',onClose:confirmed=>{if(confirmed){mode='pod-waking';podWake.hidden=false;}else exitActiveGame().then(renderMainMenu);}});
  if(!shown&&mode==='pod-waking')exitActiveGame().then(renderMainMenu);
  return;
 }
 podWake.hidden=false;
}
dock=async function(tab='dock'){
 if(VoidGraphics.busy){VoidPreparation.cancel?.();preparationGeneration++;await Promise.allSettled([preparingLaunch,destinationPreparation].filter(Boolean));VoidGraphics.busy=false;walkingLocation=walker=null;}
 if(VoidUniverse.openSpace(state.location))return launch();
 if(tab==='shop'){shop();return;}
 if(walkingLocation&&walker&&!state.story.flags.podWakePending){resumeWalking();return;}
 // NeoChinatown is two environments (street and District interior); a save inside the District resumes inside it (district-area.js).
 if(state.location==='earth'&&globalThis.VoidDistrictArea){
  const options=VoidDistrictArea.resume(state,VoidNeoChinatown);
  options.wakeInPod=state.story.flags.podWakePending===true;
  return enterWalking(VoidDistrictArea.keyFor(state),options);
 }
 return enterWalking(state.location==='earth'?'sacramento':state.location==='mars'?'mars-terminal':'hangar');
};
leaveWalking=async function(){
 document.exitPointerLock?.();walkingKeys.clear();
 if(!C.flight(state)&&!state.universe.freeTravel){announce('Talk to the station contact before boarding.');return;}
 state.universe.station=null;save();return launch();
};
// Delivery reward/state remains authoritative in Campaign.complete; station entry is automatic.
const worldArrive=arrive;
let solHandover=null;
arrive=function(){const previous=state.location,quest=state.quest;solHandover=null;worldArrive();if(!['arrival','dialogue'].includes(mode)||state.location===previous&&state.quest===quest)return;
 const lines=speech?.lines.slice(),label=speech?.label;speech=null;
 const docking=dock(),token=preparationGeneration;Promise.resolve(docking).then(()=>{
  // A delivery to Kepler is handed over to Dr. Sol at the bar (the owner, 2026-10-23): his lines wait until you talk to him.
  if(token===preparationGeneration&&lines&&mode==='walking'&&state.location==='kepler'&&lines[0]?.who==='sol'&&walkingLocation?.interactions.some(i=>i.id==='sol')){solHandover={lines,label};announce('Hand the delivery to Dr. Sol at the bar.');return;}
  if(token===preparationGeneration&&lines&&mode==='walking')talk('',lines,()=>{if(walkingLocation)resumeWalking();},label||'EXPLORE STATION');});
};
// Keep conversations and service overlays in the same physical station.
const worldTalk=talk;
talk=function(background,lines,done,label,heading){worldTalk(walkingLocation?'':background,lines,done,label,heading);if(walkingLocation){screen.dataset.scene='';screen.classList.remove('cinematic');screen.querySelectorAll('.portrait').forEach(el=>el.remove());}};
const worldRenderLine=renderLine;
renderLine=function(){worldRenderLine();if(walkingLocation){screen.dataset.scene='';screen.classList.remove('cinematic');screen.querySelectorAll('.portrait').forEach(el=>el.remove());/* A conversation in a station is in person: name the place. Only comms calls and messages are transmissions. */const eyebrow=screen.querySelector('.scene-heading .eyebrow');if(eyebrow&&!/comms|message|transmission/i.test(speech?.heading||''))eyebrow.textContent=globalThis.VoidVR?.active?'VR · '+VoidVR.session.exp.title.toUpperCase():(C.stations[state.location]?.name||'').toUpperCase();}};
barRoom=()=>resumeWalking();bar=barRoom;contacts=function(){campaignBoard();};
const originalRookConversation=rookConversation;
// Rook's cargo network (campaign.js): he pays what he owes first, then shows the jobs on his board.
// Each job says what it is, where it goes, how much hold it takes, what it pays and who pays.
// Rook's payment line approved by the owner, 2026-10-27.
let freightBusy=false,freightRetry=0,freightDelivered=null;
async function accountFreight(action,id){
 if(freightBusy||globalThis.VoidDevTest?.active)return;
 const campaign=state,account=globalThis.VoidAccount,user=account?.user,service=globalThis.VoidConsumableGame;
 if(!user||user.isAnonymous||!service){announce('Sign in to use the account freight desk.');return;}
 const same=()=>account.user?.uid===user.uid&&state===campaign;
 const render=(line,buttons=[])=>{
  talk('',[{who:'rook',text:line}],resumeWalking,'RETURN TO STATION','Rook freight contracts');
  const controls=screen.querySelector('.speech-controls');
  if(controls&&buttons.length){speech.shown=line.length;controls.insertAdjacentHTML('afterbegin',buttons.map(([label,a])=>button(label,a)).join(''));screen.querySelector('.dialogue-window')?.classList.add('choice-menu');}
 };
 freightBusy=true;
 try{
  const status=await service.request('rook/freight');
  if(!same())return;
  const f=campaign.story.flags,active=status.active;
  const loadedElsewhere=active&&active.stage!=='offered'&&f.rookLedger!==active.id;
  if(loadedElsewhere||f.rookLedger&&status.lastPaid===f.rookLedger){
   announce('Resume the account’s saved freight campaign to continue this contract.');return;
  }
  if(active?.stage==='aboard'&&action==='offer'){
   render('Your freight is assigned to '+(C.stations[active.destination]?.name||active.destination)+'. Dock there to register delivery.');return;
  }
  if(active?.stage==='delivered'&&action==='offer')action='collect';
  if(action==='deliver'&&active?.stage==='delivered'){freightDelivered=active.id;return;}
  if(action==='deliver'&&(!active||active.stage!=='aboard'||campaign.location!==active.destination||!C.rookOwed(campaign)))return;
  if(!account.profileReady)throw Error('Wait for your account save to finish loading.');
  if(action==='offer'&&!f.rookLedger&&account.cloud?.story?.flags?.deviceSerial!==f.deviceSerial&&account.cloud&&!confirm('Use this campaign for freight? Its current progress will replace your other cloud campaign.'))return;
  const snapshot=JSON.parse(JSON.stringify(campaign));
  const sync=await service.request('save',{revision:account.revision,save:snapshot});
  if(!same())return;
  account.revision=sync.revision;account.cloud=snapshot;
  const result=await service.request('rook/freight/'+action,{revision:sync.revision,id:id||active?.id});
  if(!same())return;
  account.revision=result.revision;account.cloud=result.save;account.savedAt=result.save.savedAt;
  const job=result.active;
  if(action==='offer'&&job?.stage==='offered'){
   const name=C.stations[job.destination]?.name||job.destination;
   render(job.line+' '+job.cargo+' to '+name+' · '+job.kind+' · '+job.units+' hold space(s) · '+job.payment+' credits on return.',
    [['LOAD CARGO','freight-accept:'+job.id]]);return;
  }
  if(action==='accept'||action==='collect'){
   const changed=result.save,mid='rook-run-'+(job||active).number;
   for(const key of ['rookLedger','rookTerms','rookJob','rookRuns','rookRunTo','rookOwed','rookLog']){
    if(Object.hasOwn(changed.story.flags,key))f[key]=changed.story.flags[key];else delete f[key];
   }
   campaign.contract=changed.contract;campaign.destination=changed.destination;
   campaign.credits+=changed.credits-snapshot.credits;campaign.completed+=changed.completed-snapshot.completed;
   campaign.universe.missions[mid]=changed.universe.missions[mid];campaign.universe.trackedMission=changed.universe.trackedMission;
   VoidMissions.sync(campaign,C);save();hud();
   if(action==='accept'){VoidMissions.track(campaign,mid,C);save();resumeWalking();announce('Cargo loaded. Destination tracked.');}
   else render('Delivery confirmed. Here are your '+active.payment+' credits.',[['MORE FREIGHT','freight-offer']]);
  }else if(action==='deliver'){freightDelivered=active.id;announce('Delivery registered. Return to Rook at Meridian for payment.');}
 }catch(error){if(same()){announce(error.message||'Freight desk unavailable. Try again.');}}
 finally{freightBusy=false;}
}
function checkFreightDelivery(){
 const flags=state?.story?.flags;
 if(!flags?.rookLedger||flags.rookLedger===freightDelivered||!flags.rookOwed||freightBusy||Date.now()<freightRetry||!globalThis.VoidAccount?.profileReady)return;
 const entry=C.rookLog(state).find(j=>j.status==='owed');
 if(entry?.destination!==state.location)return;
 freightRetry=Date.now()+20000;void accountFreight('deliver',flags.rookLedger);
}
addEventListener('online',()=>{freightRetry=0;checkFreightDelivery();});
setInterval(checkFreightDelivery,5000);
function rookFreightOffer(){
 if(state.story.flags.rookLedger){void accountFreight('offer');return;}

 const key=VoidInput.label(VoidInput.bindings.missionLog||'KeyL'),place=id=>C.stations[id]?.name||id,far=id=>VoidUniverse.system(id)!==VoidUniverse.system(state.location);
 const owed=C.rookOwed(state);
 if(owed){const paid=C.collectRook(state);if(paid){VoidMissions.sync(state,C);save();hud();
  talk('',[{who:'rook',text:'Client confirmed the drop. Here’s your pay.'}],()=>{announce('PAYMENT RECEIVED · '+paid.toLocaleString()+' credits · ROOK FREIGHT RUN #'+owed.number+' COMPLETE');rookFreightOffer();},'NEXT →','Rook’s booth');return;}}
 if(state.contract==='rook-run'){const r=C.rookRun(state);
  talk('',[{who:'rook',text:'The '+r.cargo.toLowerCase()+' are still in your hold. '+place(r.destination)+' is waiting on them.'}],resumeWalking,'RETURN TO STATION');
  // Handing the cargo back ends the job without pay or penalty.
  if(r.kind!=='legacy')screen.querySelector('.speech-controls')?.insertAdjacentHTML('beforeend',button('HAND THE CARGO BACK','rook-cancel',true));return;}
 if(state.contract){talk('',[{who:'rook',text:'Finish the job you are carrying. Then come see me.'}],resumeWalking,'RETURN TO STATION');return;}
 // A District campaign (the owner, 20 Nov 2026): after the first delivery Rook sends the coordinates once (the Map app gets every location: nav-coords.js), then shows his side missions.
 // His lines here are the owner-approved text in rook-cargo-jobs.js lines (21 Nov 2026).
 const district=VoidMissions.closed(state),RL=globalThis.VoidRookCargoJobs?.lines||{};
 if(district&&state.story.flags.rookNavSent!==true){state.story.flags.rookNavSent=true;globalThis.VoidNav?.grantCoordinates('rook');save();talk('',[{who:'rook',text:RL.coordinates}],()=>rookFreightOffer(),'NEXT →','Rook’s booth');return;}
 const board=C.rookBoard({...state,contract:null}),r=board[0],free=C.holdFree(state);
 if(!r){talk('',[{who:'rook',text:'Deliver the cargo. Then come back for more work.'}],resumeWalking,'RETURN TO STATION');return;}
 const served=String(state.story.flags.rookSystems||'erebus').split(','),opening=!served.includes(VoidUniverse.system(r.destination));
 const lead=opening?'Lanes into '+VoidUniverse.systems[VoidUniverse.system(r.destination)].name+' just opened up. Get in before everyone else does.':r.number===1?'Opening jobs are done. I keep freight moving, and you look like you could use steady work.':'Back for more? Good.';
 const jobs=board.map(j=>'<li><b>'+escapeText(j.label.toUpperCase())+'</b>'+(j.title?' · <i>'+escapeText(j.title.charAt(0).toUpperCase()+j.title.slice(1))+'</i>':'')+' · '+escapeText(j.cargo)+' to '+escapeText(place(j.destination))+(far(j.destination)?' (interstellar)':'')+' · '+(j.weightKg?(j.weightKg/1000).toFixed(1)+' t, ':'')+(j.units>1?j.units+' hold spaces':'1 hold space')+' · '+(j.legal?'legal':'<em>not legal</em>')+' · <b>'+j.payment.toLocaleString()+' CR</b> '+(j.payAt==='rook'?'paid by Rook here after delivery':'paid on delivery')+'</li>').join('');
 talk('',[{who:'rook',text:district?RL.board:lead+(r.number===1?' Admin is over in Tessaly if you want other work. '+key+' opens your Mission Log.':'')}],resumeWalking,'NOT NOW','Rook’s booth');
 speech.shown=speech.lines[0].text.length;$('speech-next').style.display='none';
 screen.querySelector('.dialogue-window')?.classList.add('choice-menu');
 screen.querySelector('.speech-controls')?.insertAdjacentHTML('beforebegin','<ul class="rook-board">'+jobs+'</ul><p class="fine">Check lane risk before departure. The Ship Outfitter can show the next hull.</p>');
 screen.querySelector('.speech-controls')?.insertAdjacentHTML('beforeend',board.map(j=>button(j.units>free?'NO HOLD SPACE · '+j.label.toUpperCase():'TAKE '+j.label.toUpperCase()+' →','rook-job:'+j.kind,false,j.units>free)).join('')+(district&&globalThis.VoidAccount?.user&&!globalThis.VoidAccount.user.isAnonymous?button('ACCOUNT FREIGHT CONTRACT','freight-offer'): '')+button('NOT NOW','walk-resume',true));
}
screen.addEventListener('click',e=>{const a=e.target.closest('button')?.dataset.action;if(!a||!state)return;
 if(a==='freight-offer'||a.startsWith('freight-accept:')){void accountFreight(a==='freight-offer'?'offer':'accept',a.split(':')[1]);return;}
 if(a.startsWith('rook-job:')){speech=null;globalThis.VoidAudio?.cancel?.();
  if(C.accept(state,a)){const r=C.rookRun(state);VoidMissions.track(state,r.id,C);save();announce((VoidMissions.closed(state)?'SIDE MISSION · ':'')+'Cargo loaded. '+(C.stations[r.destination]?.name||r.destination)+' tracked. '+(r.payAt==='rook'?'Rook pays when you are back.':'Paid on delivery.'));}
  else announce('Not enough free hold space for that job.');resumeWalking();}
 else if(a==='rook-cancel'){speech=null;globalThis.VoidAudio?.cancel?.();if(C.cancelRook(state)){VoidMissions.sync(state,C);save();announce('Rook’s crew takes the cargo back. No pay, no hard feelings.');}resumeWalking();}
});
rookConversation=function(){if(state.location==='meridian'){VoidMissions.complete(state,'meet-rook','enter',C);VoidMissions.complete(state,'meet-rook','locate',C);VoidMissions.complete(state,'meet-rook','speak',C);save();}if(state.missileUnlocked&&!state.missileOfferSeen){state.missileOfferSeen=true;VoidUniverse.unlock(state);save();talk('',[rookMissileLine],resumeWalking,'RETURN TO STATION');return;}if(state.quest==='open'&&(!VoidMissions.closed(state)||C.rookOpen(state))){rookFreightOffer();return;}/* freight never waits on the missile drill (the owner, 2026-10-23); a District campaign: only once Rook's side missions are open */originalRookConversation();};
VoidInteractions.register('talk',({item})=>{
 if(item.character==='rook')return rookConversation();
 if(item.character==='mara')return playStoryScene('mara_workshop_intro');
 if(item.character==='sol'&&solHandover){const h=solHandover;solHandover=null;return talk('',h.lines,resumeWalking,h.label||'RETURN TO STATION');}
 if(state.quest==='open'&&item.character==='sol')return brief('medicine');if(state.quest==='open'&&item.character==='iona')return brief('ghost');
 const texts={elias:'The ship is yours. Go make a life of your own.',nyx:'Rook is in the booth. The outfitter is across the concourse.',iona:'Rusthaven stays alive because people keep bringing what we need.',sol:'The clinics are short on supplies. Check the mission terminal before you go.'};
 talk('',[{who:item.character,text:texts[item.character]}],resumeWalking,'RETURN TO STATION');
});
VoidInteractions.register('services',()=>{shop();screen.querySelector('.shop-heading,.actions')?.insertAdjacentHTML('beforeend',button('RETURN TO STATION','walk-resume',true));});
VoidInteractions.register('jobs',()=>{campaignBoard();});
// Existing mission-board function name is kept isolated here for service interactions.
const physicalCampaignBoard=campaignBoard;
campaignBoard=function(){if(state.quest!=='open'){announce('Rook has your next job.');resumeWalking();return;}physicalCampaignBoard();screen.querySelector('.shop-layout')?.insertAdjacentHTML('beforeend','<h2>CARGO CONTACTS</h2><div class="hangar-grid">'+C.contracts.map(c=>'<article class="card"><h3>'+escapeText(c.name)+'</h3><p>'+escapeText(c.briefing)+'</p>'+button((walkingLocation?.interactions?.some(i=>i.character===({'Dr. Sol':'sol','Iona Vale':'iona','Rook':'rook'})[c.contact])?'TALK / ':'CALL / ')+escapeText(c.contact),'brief:'+c.id,false,!!state.contract)+'</article>').join('')+'</div>');screen.querySelector('.actions,.shop-heading')?.insertAdjacentHTML('beforeend',button('RETURN TO STATION','walk-resume',true));}
// New campaigns wake in pod 01; existing saves keep their saved environment.
async function districtStart(){await dock();}
workshopOpening=async function(){if(VoidMissions.closed(state))return districtStart();await enterWalking('vesper');};
// Remove disconnected SOL prototype entry points. All travel uses Campaign.flight + VoidWarp.
navigation=function(){announce('Choose a route marker after boarding your ship.');};
const worldChoose=C.chooseDestination;
function setFlightDestination(id){if(!worldChoose(state,id))return;const next=C.flight(state);if(!next)return;current=next;flight.route=VoidWarp.create(state.location,next.destination,null,next.enemies>0);flight.route.phase='align';flight.nav={x:flight.route.vector.x*140,y:flight.route.vector.y*140,z:flight.route.vector.z*140};state.travel=flight.route;spawned=resolved=0;elapsed=0;preparedDestination=null;save();$('route-name').textContent=C.stations[next.destination].name.toUpperCase();}
// Boarding with no accepted job enters normal flight with a selectable local route.
const originalFlight=C.flight;

let routeMarkers=[],trackedWalkWaypoint=null;
// The mission yellow (guide-route.js COLOR): the arrow's colour, shared with every mission hint; CSS reads it as var(--mission-yellow) and friends.
const MISSION_YELLOW=VoidGuideRoute.COLOR;try{const st=document.documentElement.style;st.setProperty('--mission-yellow',MISSION_YELLOW.hex);st.setProperty('--mission-yellow-rgb',MISSION_YELLOW.rgb);st.setProperty('--mission-yellow-text',MISSION_YELLOW.text);st.setProperty('--mission-yellow-ink',MISSION_YELLOW.ink);}catch{}
// The header's credits and ship (Awakening QA 20 Nov 2026: after CONTINUE into the Sleeping Pod it kept the page's placeholder, 100 credits and KESTREL / 01, until something called hud()): refreshed when they differ.
setInterval(()=>{try{const c=$('credits'),n=document.querySelector('header .wide strong');if(!state||!c)return;const want=!VoidShips.hasShip(state)?'NONE':VoidFlightCraft.ship().name;if(c.textContent!==state.credits.toLocaleString()||n&&n.textContent!==want)hud();}catch{}},1000);
const missionTracker=document.createElement('div');missionTracker.id='mission-tracker';missionTracker.hidden=true;document.body.append(missionTracker);
const missionLogButton=document.createElement('button');missionLogButton.id='mission-log-button';missionLogButton.type='button';missionLogButton.textContent='MISSION LOG';missionLogButton.setAttribute('aria-keyshortcuts','L');missionLogButton.hidden=true;missionLogButton.addEventListener('click',()=>openMissionLog());document.body.append(missionLogButton);
// Which markers: nav-coords.js (every location once Rook's coordinates are in; before that only the route to the mission and the way home). The angle follows the full list, so a marker never moves when the set changes.
function flightRoutes(){const all=VoidUniverse.destinations(state),shown=globalThis.VoidNav?new Set(VoidNav.shown()):null;return all.filter(id=>(!shown||shown.has(id))&&(!globalThis.VoidFlightNav||VoidFlightNav.visibleMarker(id)||VoidFlightNav.guidedMarker(id))).map(id=>({id,vector:VoidWarp.direction(state.location,id)}));}
const worldUpdate=update;
update=function(dt){
 if(mode==='play'&&flight.route?.phase==='departure'&&!globalThis.VoidDockingFlight?.departureStep(dt)){const speed=Math.max(0,Math.min(18,(flight.route.departure-1)*9));flight.velocity={x:0,y:0,z:speed};}
 worldUpdate(dt);
 if(mode==='play'&&state.universe.freeTravel&&flight.route?.phase==='align'&&VoidNavigationReveal.opacity(navigationReveal)>0){
  routeMarkers=flightRoutes();
  const target=VoidFlightNav.target(state),hop=target&&VoidUniverse.nextHop(state.location,target);
  const next=VoidFlightNav.alignedMarker(routeMarkers,flightBasis().f,hop);
  if(next&&next!==current.destination)setFlightDestination(next);
 }
 const showMission=['play','walking'].includes(mode)&&!globalThis.VoidFlightSkirmish?.active;
 const tracked=showMission?VoidMissions.tracked(state,C):null;
 const connecting=tracked?.id&&globalThis.VoidApartments?.hacking?.job?.mission===tracked.id;
 const missionLabel=tracked?tracked.title+' / '+(connecting?'Access point connected':tracked.objective):showMission&&globalThis.VoidIrisAmbient?.camera?.()?.label;
 setHudHidden(missionTracker,!missionLabel);
 if(missionLabel&&missionTracker.textContent!==missionLabel)missionTracker.textContent=missionLabel;
 // The on-screen reminder only shows in the starting area (Vesper); L opens the log anywhere.
 setHudHidden(missionLogButton,!state.universe.missionLogUnlocked||state.location!=='vesper'||!['play','walking'].includes(mode)||!!globalThis.VoidFlightSkirmish?.active);
 {const key=VoidInput.label(VoidInput.bindings.missionLog||'KeyL'),text='MISSION LOG · '+key;if(missionLogButton.textContent!==text)missionLogButton.textContent=text;
  // First time the log becomes available, say how to open it.
  if(!missionLogButton.hidden&&state.story&&!state.story.flags.missionLogHint){state.story.flags.missionLogHint=true;announce('Mission Log unlocked. Press '+key+' to open your V1 and choose what to track.');save();}}
 trackedWalkWaypoint=null;if(mode==='walking'&&walker){const m=VoidMissions.tracked(state,C),g=VoidMissions.guidance(state,m,true);
 const freight=globalThis.VoidQuayFreight?.storyGuide?.(m?.id,state,walkingLocation,globalThis.VoidVehicle);
 if(freight){trackedWalkWaypoint=freight;walkingCaption=walkingLocation.name+' · '+freight.label;}
 else if(g){const item=(typeof missionEscortGoal==='function'?missionEscortGoal(g):null)||walkingLocation.interactions.find(i=>i.id===g.interaction&&!i.hidden&&(!i.when||VoidStory.matches(state,i.when)))||(g.interaction==='rook'?walkingLocation.interactions.find(i=>i.id==='jobs'):null)||districtRoute(g.interaction)||(typeof missionPlaceRoute==='function'?missionPlaceRoute(g):null);// trackedWalkWaypoint is the GOAL. The route to it (doors, the vestibule, gate lanes), the next waypoint, the smoothing and fading: guide-route.js (drawMissionWaypoint).
// station: an older station's corridor (the hangar door at z 3, the concourse door at z 19), as the arrow used to pick here by hand.
const waypoint=item?{position:item.position,targetItem:item.targetItem||(!item.route?item:null),label:item.label,key:(m?.id||'')+'|'+(g.label||'')+'|'+(g.interaction||g.place||g.target||''),quarter:item.quarter||(item.id==='board'&&walkingLocation.id==='neochinatown'?'port':item.route?null:walkingLocation.quarter),station:!item.route&&!['neochinatown','milked','corporate','temple'].includes(walkingLocation.id)}:null;trackedWalkWaypoint=g.kind==='encounter'?globalThis.VoidEncounterGame?.waypoint():waypoint;const distance=trackedWalkWaypoint&&guideDistanceLabel(trackedWalkWaypoint);walkingCaption=walkingLocation.name+' · '+g.label+(distance?' · '+distance:'');}
  // The Kepler hand-over leads to Dr. Sol at the bar (through the door and corridor, as above).
  const sol=solHandover&&state.location==='kepler'&&walkingLocation?.interactions.find(i=>i.id==='sol');if(sol&&m?.type!=='encounter'){const waypoint={position:sol.position,label:sol.label,key:'kepler-sol',station:true};trackedWalkWaypoint=waypoint;walkingCaption=walkingLocation.name+' · Hand the delivery to Dr. Sol at the bar '+guideDistanceLabel(waypoint);}}
};
// A tracked mission's person inside The Darknet District while the player is out on the NeoChinatown street: the goal is that person (inside the District's layout); the
// route to them through the outer door, the vestibule and the inner door is guide-route.js's (17 Nov 2026, arrow smoothing). Before that the arrow aimed at the vestibule's middle,
// as the station guidance leads to a door first (17 Nov 2026: the owner tracked a mission given by Admin and saw no arrow).
let districtPeople=null;
function districtInteraction(id){if(!id||typeof VoidNeoChinatown==='undefined')return null;districtPeople??=new Map(VoidNeoChinatown.layout('interior').interactions.map(i=>[i.id,i]));return districtPeople.get(id);}
function districtRoute(id){if(walkingLocation?.id!=='neochinatown'||walkingLocation.area==='interior'||walkingLocation.apartment)return null;const it=districtInteraction(id);return it?{position:it.position.slice(),label:it.label,quarter:'oldtown',route:true}:null;}
// Only show a distance once the guide has computed this objective's walking route.
function guideDistanceLabel(w){const l=typeof guideFollower!=='undefined'&&guideFollower.last;return l&&l.key===w.key?VoidUnits.fmtDist(l.length):'';}
const worldMarker=drawWarpMarker;
drawWarpMarker=function(){
 if(!state.universe.freeTravel||flight.route?.phase==='encounter'||current?.districtFreight)return worldMarker();if(flight.route?.phase!=='align'||VoidNavigationReveal.opacity(navigationReveal)<=0)return;
 const guide=VoidMissions.guidance(state,VoidMissions.tracked(state,C),false);for(const r of flightRoutes()){const v={x:r.vector.x*140,y:r.vector.y*140,z:r.vector.z*140},p=flightPoint(v),interstellar=VoidUniverse.route(state.location,r.id).kind==='interstellar',isTracked=guide?.destination===r.id;if(p.z<=0||p.x<W*.12||p.x>W*.88||p.y<H*.16||p.y>H*.72){if(isTracked)drawNavigationEdge(v,'MISSION / '+guide.label);continue;}ctx.save();ctx.translate(p.x,p.y);ctx.shadowColor='#000';ctx.shadowBlur=isTracked?14:3;ctx.strokeStyle=isTracked?'#ffe58b':interstellar?'#bda0e0':'#83c4b5';ctx.fillStyle=ctx.strokeStyle;ctx.lineWidth=isTracked?3:current.destination===r.id?2:1;ctx.beginPath();for(let i=0;i<=6;i++){const a=i*Math.PI/3;const radius=isTracked?29:interstellar?27:18;i?ctx.lineTo(Math.cos(a)*radius,Math.sin(a)*radius):ctx.moveTo(Math.cos(a)*radius,Math.sin(a)*radius);}ctx.stroke();ctx.font=isTracked?'bold 13px monospace':'11px monospace';ctx.textAlign='center';ctx.fillText((isTracked?'◆ MISSION / ':'')+(interstellar?'INTERSTELLAR / ':'')+C.stations[r.id].name.toUpperCase(),0,43);ctx.restore();}
};
function closeMissionLog(){if(!missionPanel)return;missionPanel.remove();missionPanel=null;mode=missionReturn;missionReturn=null;clearInput();walkingKeys.clear();canvas.focus();}
function openMissionLog(){
 if(missionPanel)return closeMissionLog();
 if(globalThis.VoidFlightSkirmish?.active)return;
 if(!['play','walking','dock','dialogue'].includes(mode))return;
 missionReturn=mode;mode='mission-log';clearInput();walkingKeys.clear();document.exitPointerLock?.();
 missionPanel=document.createElement('section');missionPanel.id='mission-log';missionPanel.setAttribute('role','dialog');missionPanel.setAttribute('aria-label','Mission Log');
 const card=m=>'<article class="mission-entry"><h2>'+escapeText(m.title)+' <small>'+escapeText(m.completed?'COMPLETE':m.tracked?'TRACKED':'ACTIVE')+'</small></h2><p>'+escapeText(m.description)+'</p><p class="mission-meta">'+escapeText(m.type.toUpperCase())+(m.destination?' · '+escapeText(C.stations[m.destination]?.name||m.destination):m.type==='tutorial'?'':' · DESTINATION UNKNOWN')+(m.rewards?' · '+escapeText(String(m.rewards))+' CR':'')+'</p><ul>'+m.objectives.map(o=>'<li class="'+(o.complete?'complete':'pending')+'">'+(o.complete?'✓ ':'○ ')+escapeText(o.label)+'</li>').join('')+'</ul>'+(m.completed?'':m.tracked?'<button data-untrack="'+escapeText(m.id)+'">STOP TRACKING</button>':'<button data-track="'+escapeText(m.id)+'">TRACK</button>')+'</article>';
 const list=()=>{const missions=VoidMissions.sync(state,C);return '<h2>ACTIVE MISSIONS</h2>'+(missions.filter(m=>!m.completed).map(card).join('')||'<p>No active missions.</p>')+'<h2>COMPLETED MISSIONS</h2>'+(missions.filter(m=>m.completed).map(card).join('')||'<p>No completed missions yet.</p>');};
 missionPanel.innerHTML='<h1>MISSION LOG</h1><div data-missions>'+list()+'</div><button data-close>CLOSE / '+escapeText(VoidInput.label(VoidInput.bindings.missionLog||'KeyL'))+'</button>';
 missionPanel.onclick=e=>{const id=e.target.closest('[data-track]')?.dataset.track,untrack=e.target.closest('[data-untrack]')?.dataset.untrack;// Tracking changes refresh the log in place; it stays open until L (or its close button).
// Only the mission list is redrawn: the log itself (and a paused flight behind it) stays exactly as it is.
const refresh=()=>{const top=missionPanel.scrollTop;missionPanel.querySelector('[data-missions]').innerHTML=list();missionPanel.scrollTop=top;e.stopPropagation();};if(VoidMissions.changeTracking(state,C,id,untrack,save)){refresh();return;}if(e.target.closest('[data-close]'))closeMissionLog();};
 document.body.append(missionPanel);missionPanel.querySelector('button')?.focus();
}
addEventListener('keydown',e=>{if(e.code===(VoidInput.bindings.missionLog||'KeyL')&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)){if(!['play','walking','dock','dialogue','mission-log'].includes(mode))return;e.preventDefault();if(!e.repeat)openMissionLog();}if(e.code==='Escape'&&missionPanel){e.preventDefault();closeMissionLog();}});

let interdictionFlash=0;const immersionUpdate=update;update=function(dt){const before=flight.route?.phase;immersionUpdate(dt);if(mode==='play'&&before!=='encounter'&&flight.route?.phase==='encounter')interdictionFlash=2;interdictionFlash=Math.max(0,interdictionFlash-dt);};
const immersionDraw=draw;draw=function(){immersionDraw();if(interdictionFlash>0&&mode==='play'){ctx.save();ctx.translate(W*.5,H*.28);ctx.rotate(-.045);ctx.globalAlpha=reducedMotion?1:.75+Math.sin(time*36)*.2;ctx.fillStyle='#f0978d';ctx.font='bold '+Math.max(20,Math.min(34,W*.025))+'px monospace';ctx.textAlign='center';ctx.fillText('⚠ WARP INTERDICTION',0,0);ctx.strokeStyle='#d56666';ctx.beginPath();ctx.moveTo(-W*.23,12);ctx.lineTo(W*.23,12);ctx.stroke();ctx.restore();}};

const guidanceDraw=draw;draw=function(){guidanceDraw();drawMissionWaypoint();};
// Tracked-mission waypoint: a large arrow around the screen centre pointing along the route to the goal (guide-route.js: doors and gate lanes are passed through,
// never aimed at as points; the direction is smoothed; near the goal it fades), with the distance left along the route.
// Before 17 Nov 2026 it aimed at the goal's position ON SCREEN: a point under eye height closer than about 2 m projected below the ring and the arrow pointed down
// (backwards) just before a doorway marker; it now turns only with the route's world direction relative to where the player looks.
const guideFollower=VoidGuideRoute.follower();let guideClock=0;
function drawMissionWaypoint(){
 const now=performance.now(),dt=guideClock?Math.min(.1,(now-guideClock)/1000):0;guideClock=now;
 if(mode!=='walking'||!trackedWalkWaypoint||!walker){guideFollower.reset();globalThis.VoidGuideRoute.live=null;return;}
 const goal=trackedWalkWaypoint,p=goal.position,scene=walkingLocation?.id||'';
 const o=guideFollower.update({graph:goal.driver?null:VoidGuideRoute.graphFor(scene,goal.station?'station':null,walkingLocation),scene,area:walkingLocation?.area||'',quarter:walkingLocation?.quarter||'',player:goal.driver||{x:walker.x,z:walker.z},solids:goal.driver?null:walkingLocation?.solids,goal:{x:p[0],y:p[1],z:p[2],quarter:goal.quarter},key:goal.key||goal.id||goal.label||'goal',dt});
 if(o&&goal.driver){o.alpha=1;o.length=goal.distance;}
 else if(o&&goal.freight&&o.goalDistance>2)o.alpha=1;
 // Keep an edge cue when the target is behind the camera or below the viewport.
 const item=goal.targetItem;
 if(o?.final&&item&&o.goalDistance>.35&&o.alpha<.75&&!o.snapped&&!globalThis.VoidGuideProject?.(item))o.alpha=.75;
 globalThis.VoidGuideRoute.live=o?{bearing:o.bearing,raw:o.raw,alpha:o.alpha,final:o.final,waypoint:o.waypoint.id,index:o.index,route:o.route.map(w=>w.id),length:o.length,snapped:o.snapped,key:o.key,player:{x:walker.x,z:walker.z,yaw:walker.yaw},t:now}:null;
 if(!o||o.alpha<=.01)return;
 const label=VoidUnits.fmtDist(o.length),pulse=reducedMotion?1:.75+.25*Math.sin(time*4),angle=o.bearing-walker.yaw,r=Math.min(W,H)*.15;
 ctx.save();ctx.globalAlpha=o.alpha;ctx.lineJoin='round';ctx.font='bold 13px Consolas, monospace';ctx.textAlign='center';
 // Ring sits below the crosshair so a goal straight ahead is pointed at near floor level.
 // Keep the sightline through the Blackrock observation panes clear. Only shift a forward marker.
 const sightline=walkingLocation?.apt?.id==='facility'?Math.max(0,Math.cos(angle))*.16:0;
 ctx.translate(W*.5+Math.sin(angle)*r,H*(goal.driver ? .49 : .7+sightline)-Math.cos(angle)*r);ctx.rotate(angle);
 const guideColor=goal.encounter?VoidGuideRoute.ENCOUNTER_COLOR:MISSION_YELLOW;
 ctx.shadowColor='#000';ctx.shadowBlur=12;ctx.fillStyle='rgba('+guideColor.rgb+','+(.6+.35*pulse)+')';ctx.strokeStyle=guideColor.ink;ctx.lineWidth=3;
 ctx.beginPath();ctx.moveTo(0,-26);ctx.lineTo(-17,10);ctx.lineTo(0,2);ctx.lineTo(17,10);ctx.closePath();ctx.stroke();ctx.fill();
 ctx.rotate(-angle);ctx.shadowBlur=4;ctx.fillStyle=guideColor.text;const caption=goal.freight?(goal.parked?goal.label:goal.label+' · '+label):label;
 ctx.fillText(caption,0,32);
 ctx.restore();
}
