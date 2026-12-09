/* One front end, connected to the existing campaign, account and simulation. */
const VoidMenu = window.VoidMenu = {
  page: '',
  returnTo: null,
  capture: null,
  transitioning: false,
  refreshAccount() {
    if (this.page === 'main' && mode === 'menu') renderMainMenu();
    if (this.page === 'load' && mode === 'menu') loadMenu();
  }
};

function menuShell(page, html) {
  VoidAudio.cancel();
  speech = null;
  VoidMenu.page = page;
  mode = 'menu';
  view = 'menu';
  clearInput();
  flightUI(false);
  scene('');
  $('notice').textContent = '';
  noticeTime = 0;
  document.body.classList.add('frontend');
  screen.classList.remove('hidden');
  screen.innerHTML = html;
  screen.querySelector('h1,button')?.focus({
    preventScroll: true
  });
}

function leaveMenu() {
  VoidMenu.page = '';
  VoidMenu.capture = null;
  document.body.classList.remove('frontend');
}

function renderMainMenu() {
  const version = document.querySelector('.brand .build-version')?.textContent.trim();
  const a = window.VoidAccount,
    u = a?.user;
  menuShell('main',
    `<section class="main-menu"><p class="menu-kicker">SYSTEMS ONLINE${version ? ' · '+escapeText(version) : ''}</p><h1 class="game-logo" tabindex="-1">VOID<br>RUNNER</h1>${legacyRetired?'<p class="menu-subtitle">Your earlier campaign was retired in the District reset. A new campaign begins at The Darknet District.</p>':''}${saveUnreadable?'<p class="menu-subtitle">The campaign saved on this device could not be opened. '+(saveUnreadable==='kept'?'It has not been deleted, and a backup copy is kept on this device.':'A backup copy could not be made.')+' Starting a new campaign will replace it.</p>':''}<nav class="menu-options" aria-label="Main menu">${VoidMenu.returnTo?button('RESUME GAME','menu-resume'):hasSave?button('CONTINUE CAMPAIGN','menu-continue'):''}${button(hasSave?'NEW CAMPAIGN':'START CAMPAIGN','menu-new')}${button('SKIRMISH','menu-skirmish')}${(typeof VoidDevTools!=='undefined'&&VoidDevTools.authorized)?button('DEVELOPER TOOLS','menu-devtools')+button('PLAY AS ADMIN','menu-admin'):''}${VoidMenu.returnTo?button('GUIDANCE','menu-guidance'):''}${button('SETTINGS / KEYBINDINGS','menu-settings')}${VoidMenu.returnTo?button('MAIN MENU','menu-main',true):''}${u?button('SIGN OUT','menu-logout',true,a.busy):''}${button('BACK TO WEBSITE','menu-website',true)}</nav><div class="menu-account">${u?(u.isAnonymous?'GUEST · SOLO PLAY ONLY. Create an account to meet other players.':'SIGNED IN'+(a.handle?' · '+escapeText(a.handle):' · choose a District handle under ACCOUNT / CLOUD SAVES to go online')):'NOT SIGNED IN · SOLO PLAY ONLY. Sign in to meet other players.'}${button(u?'ACCOUNT / CLOUD SAVES':'SIGN IN','menu-account',true)}</div><p class="menu-save">${hasSave?saveDescription(state):'Your journey begins in a Sleeping Pod.'}</p></section>`
    );
  if(VoidAudio.settings.enabled && VoidAudio.settings.music && VoidAudio.settings.master){
    const ctx=VoidAudio.unlockMusic();
    if(ctx && ctx.state!=='running'){
      const nav=screen.querySelector('.main-menu nav');
      nav.insertAdjacentHTML('beforeend',button('PLAY MENU MUSIC','menu-music',true));
      const control=nav.lastElementChild;
      const sync=()=>{
        if(ctx.state==='running'||!control.isConnected){
          control.remove();
          ctx.removeEventListener('statechange',sync);
        }
      };
      ctx.addEventListener('statechange',sync);
      sync();
    }
  }
}

function saveTimeMs(value) {
  const ms=typeof value==='number'&&value>0?(value<1e11?value*1000:value):NaN;
  return new Date(ms).getTime();
}
function cloudSaveTime(account) {
  return Number.isFinite(saveTimeMs(account?.cloud?.savedAt)) ? account.cloud.savedAt : account?.savedAt;
}
function latestSaveSource(account) {
  const local = hasSave ? saveTimeMs(state.savedAt) : NaN;
  const cloudExists = !!(account?.user && account.cloud);
  const cloud = cloudExists ? saveTimeMs(cloudSaveTime(account)) : NaN;
  if (Number.isFinite(local) && (!cloudExists || local > cloud)) return 'local';
  if (Number.isFinite(cloud) && (!hasSave || cloud > local)) return 'cloud';
  return null;
}
function markLatestSave(action) {
  if (!action) return;
  const control = screen.querySelector('button[data-action="'+action+'"]');
  if (!control) return;
  control.append(' · LATEST SAVE');
  if (VoidGuidance.enabled(state)) control.classList.add('mission-click');
}
function saveTimeLabel(value) {
  const ms = saveTimeMs(value);
  return Number.isFinite(ms)?'Saved '+new Date(ms).toLocaleString(undefined,{year:'numeric',month:'short',day:'numeric',hour:'numeric',minute:'2-digit',second:'2-digit',timeZoneName:'short'}):'Save time unavailable';
}
function saveDescription(s) {
  const mission = C.allContracts.find(m => m.id === s.contract);
  if(s.story?.flags?.missionPool === 'closed') return 'NeoChinatown · Outside The Darknet District' + ('<br>' + escapeText(saveTimeLabel(s.savedAt)));
  return escapeText((s.quest === 'inheritance' ? 'Vesper workshop' : C.stations[s.location]?.name || s
      .location) + ' · ' + VoidShips.get(s).name + ' · ' + (mission?.name || s.quest.replaceAll('-', ' '))) +
    ('<br>' + escapeText(saveTimeLabel(s.savedAt)));
}
title = function() {
  VoidMenu.returnTo = null;
  renderMainMenu();
};

function openGameMenu() {
  if (mode === 'menu') return;
  save();
  walkingKeys.clear();document.exitPointerLock?.();
  const owner=mode==='play'?VoidFlightSession.active:null;
  if(mode==='play'&&!VoidFlightSession.pause(owner))return;
  const podPanel = document.getElementById('pod-wake');
  const restorePodPanel = mode === 'pod-waking' && podPanel && !podPanel.hidden;
  if (restorePodPanel) podPanel.hidden = true;
  const snapshot = {
    mode,
    view,
    speech,
    html: screen.innerHTML,
    scene: screen.dataset.scene,
    hidden: screen.classList.contains('hidden')
  };
  VoidMenu.returnTo = () => {
    if(owner&&!VoidFlightSession.resume(owner))return;
    leaveMenu();
    mode = snapshot.mode;
    if (restorePodPanel) podPanel.hidden = false;
    view = snapshot.view;
    scene(snapshot.scene);
    speech = snapshot.speech;
    screen.innerHTML = snapshot.html;
    screen.classList.toggle('hidden', snapshot.hidden);
    flightUI(mode === 'play' || mode === 'pause');
    clearInput();
    if (speech) renderLine();
    if (mode === 'play') canvas.focus({
      preventScroll: true
    });
  };
  renderMainMenu();
}

function resumeMenu() {
  const resume = VoidMenu.returnTo;
  VoidMenu.returnTo = null;
  if (resume) resume();
  else title();
}

function voiceSettingsHTML() {
  const voices = VoidAudio.availableVoices();
  return '<details><summary>Character voices</summary><p class="fine">Automatic selection matches known voices to each character. If this device has no matching voice, dialogue stays subtitled. Choose a voice below to override it. Naturalness depends on voices installed on your device.</p>' + Object.entries(VoidStoryContent.characters).map(([id,c]) => '<label>'+escapeText(c.name)+'<select data-character-voice="'+id+'"><option value="">Automatic matching</option>'+voices.map(v=>'<option value="'+escapeText(v.voiceURI)+'" '+(VoidAudio.voiceChoice(id)===v.voiceURI?'selected':'')+'>'+escapeText(v.name)+'</option>').join('')+'</select></label>').join('')+'</details>';
}
screen.addEventListener('change', e => {
  const id = e.target.dataset.characterVoice;
  if (id) { VoidAudio.chooseVoice(id, e.target.value); VoidAudio.speak(id, 'Flight systems ready. Keep her flying.'); }
});
const guidanceKey = 'void-runner-mission-guidance';
let guidancePreference;
try { guidancePreference = localStorage.getItem(guidanceKey); } catch {}
globalThis.VoidGuidance = { ...globalThis.VoidGuidance,
  enabled(player) {
    if (guidancePreference === 'on' || guidancePreference === 'off') return guidancePreference === 'on';
    return player?.story?.flags?.helpOff !== true;
  }
};
screen.addEventListener('change', event => {
  if (event.target.id !== 'mission-guidance-setting') return;
  guidancePreference = event.target.checked ? 'on' : 'off';
  try { localStorage.setItem(guidanceKey, guidancePreference); } catch {}
  globalThis.dispatchEvent(new Event('void-guidance-change'));
});
function settingsPage() {
  const s = VoidAudio.settings;
  menuShell('settings',
    `<section class="settings-panel">${button('BACK','menu-back',true)}<h1 tabindex="-1">Settings</h1><label>Guidance<input id="mission-guidance-setting" type="checkbox" aria-describedby="guidance-description" ${globalThis.VoidGuidance.enabled(typeof state === 'undefined' ? null : state) ? 'checked' : ''}></label><p id="guidance-description" class="fine">Show mission hints and highlight the next control to click in yellow.</p>${[['music','Music volume'],['effects','Sound effects volume'],['ambient','Ambient volume'],['voice','Voice volume']].map(([id,label])=>`<label>${label}<input type="range" min="0" max="100" step="1" data-setting="${id}" value="${Math.round(s[id]*100)}"><output>${Math.round(s[id]*100)}</output></label>`).join('')}${button('KEYBINDINGS','menu-bindings')}${button(s.enabled?'MUTE ALL':'UNMUTE ALL','menu-mute',true)}<p class="fine">Audio starts after interaction. Voices use this device’s speech engine. Set a category to zero to mute it.</p>${voiceSettingsHTML()}</section>`
    );
}

function bindingsPage() {
  menuShell('bindings',
    `<section class="settings-panel"><h1 tabindex="-1">Keybindings</h1><p>Select an action, then press a key. Escape cancels capture.</p>${Object.entries(VoidInput.actions).map(([id,[label]])=>`<div class="binding-row"><span>${label}</span>${button(VoidInput.label(VoidInput.bindings[id]),'bind:'+id,true)}</div>`).join('')}<p role="status" class="binding-warning" id="binding-warning"></p><p class="fine">Mouse aims; left click fires; right click launches a locked missile. Arrow keys also steer while WASD defaults are unchanged; either Shift key increases thrust while its default is unchanged. Docking is automatic. Drive requires equipped drive hardware. Standard weapons are changed in the Hangar; there is no in-flight weapon cycling.</p>${button('RESET TO DEFAULTS','bindings-reset',true)}${button('BACK','bindings-back',true)}</section>`
    );
}

function loadMenu() {
  menuShell('load',
    `<section class="settings-panel menu-confirm"><h1 tabindex="-1">Load campaign</h1>${hasSave?'<p>'+saveDescription(state)+'</p>'+button('LOAD LOCAL CAMPAIGN','menu-load-local'):'<p>No local campaign saved.</p>'}${window.VoidAccount?.user?(window.VoidAccount.cloud?'<p>Cloud campaign · '+escapeText(saveTimeLabel(cloudSaveTime(window.VoidAccount)))+'</p>':'')+button('ACCOUNT CLOUD SAVES','menu-account',true):''}${button('BACK','menu-back',true)}</section>`
    );
  const latest = latestSaveSource(window.VoidAccount);
  markLatestSave(latest === 'local' ? 'menu-load-local' : latest === 'cloud' ? 'menu-account' : null);
}


async function exitActiveGame(){
 const skirmish=globalThis.VoidSkirmish?.active||globalThis.VoidFlightSkirmish?.active;
 if(!skirmish&&(VoidMenu.returnTo||mode!=='menu'&&mode!=='title'))save();
 mode='menu';VoidMenu.returnTo=null;speech=null;VoidAudio.cancel();clearInput();walkingKeys.clear();document.exitPointerLock?.();{const pw=document.getElementById('pod-wake');if(pw)pw.hidden=true;}   /* leaving from inside a pod left the pod's strip lying over the main menu */
 const pending=[preparingLaunch,destinationPreparation].filter(Boolean);
 preparationGeneration++;VoidPreparation.cancel();
 if(globalThis.VoidFlightSkirmish?.active)await VoidFlightSkirmish.end();
 await VoidFlightSession.end();
 await Promise.allSettled(pending);
 if(globalThis.VoidSkirmish?.active)VoidSkirmish.end();
 await VoidFlightSession.exclusive(()=>VoidBabylon.release());
 walkingLocation=walker=null;trackedWalkWaypoint=null;openingBoarded=false;groundState.reload=groundState.cooldown=0;groundState.drawn=groundState.aim=false;
 missionPanel?.remove();missionPanel=null;missionReturn=null;missionOwner=null;
 enemies=[];bullets=[];hostile=[];sparks=[];missionObjects=[];current=null;trialGear=null;devMissileTrial=false;
 VoidGraphics.busy=false;flightUI(false);tutorialUI.hidden=true;groundControls.hidden=true;ammoHUD.hidden=true;equipmentHUD.hidden=true;
}

async function mainAction(a) {
  if(VoidMenu.transitioning)return;
  const transition=['menu-main','menu-skirmish','menu-continue','menu-load-local','menu-new-confirm','menu-account','menu-logout'].includes(a);
  if(transition){VoidMenu.transitioning=true;try{await exitActiveGame();}catch(error){announce('Unable to leave the current session. Try again.');console.error(error);VoidMenu.transitioning=false;return;}VoidMenu.transitioning=false;}
  if (a === 'menu-admin') { if(typeof VoidDevTools==='undefined'||!VoidDevTools.authorized||!globalThis.VoidDevTest?.playAsAdmin)return; VoidMenu.transitioning=true;try{await exitActiveGame();}catch{}VoidMenu.transitioning=false;await VoidDevTest.playAsAdmin();return; }   // developers only; the server is asked again before the session starts
  if (a === 'game-menu') openGameMenu();
  else if (a === 'menu-resume') resumeMenu();
  else if (a === 'menu-main') renderMainMenu();
  else if (a === 'menu-music') VoidAudio.unlockMusic();

  else if (a === 'menu-skirmish') VoidSkirmish.setup();
  else if (a === 'menu-settings') settingsPage();
  else if (a === 'menu-devtools') VoidDevTools.open();
  else if (a === 'menu-mute') {
    VoidAudio.set({
      enabled: !VoidAudio.settings.enabled
    });
    VoidAudio.unlock();
    settingsPage();
  } else if (a === 'menu-bindings') bindingsPage();
  else if (a === 'bindings-back') settingsPage();
  else if (a === 'menu-back') renderMainMenu();
  else if (a === 'menu-website') { try { if (VoidMenu.returnTo && saveAvailable) save(); } catch { /* leaving anyway */ } location.href = '/'; }
  else if (a === 'menu-load') loadMenu();
  else if (a === 'menu-new') {
    if (hasSave) menuShell('confirm',
      `<section class="settings-panel menu-confirm"><h1 tabindex="-1">Start new campaign?</h1><p>Existing campaign data was found. Starting a new campaign will overwrite your current local campaign. Account purchases and your cloud save are preserved.</p>${button('CANCEL','menu-back',true)}${button('START NEW CAMPAIGN','menu-new-confirm')}</section>`
      );
    else return mainAction('menu-new-confirm');
  } else if (a === 'menu-new-confirm') {
    VoidMenu.returnTo = null;
    leaveMenu();
    newJourney();
  } else if ((a === 'menu-load-local'||a==='menu-continue') && hasSave) {
    let restored;
    try {
      restored = C.restore(localStorage.getItem(SAVE_KEY));
    } catch {}
    if(!restored){renderMainMenu();announce('The local campaign could not be loaded.');return;}
    state=restored;
    VoidMenu.returnTo = null;
    leaveMenu();
    resumeSavedWorld();
  } else if (a === 'menu-account') {
    leaveMenu();
    if (window.VoidAccount?.request) window.VoidAccount.request('account');
    else {
      renderMainMenu();
      announce('Account services are still loading. Try again shortly.');
    }
  } else if (a === 'account-main-menu') renderMainMenu();
  else if (a === 'menu-logout') {
    VoidFlightSession.end();
    VoidMenu.returnTo = null;
    window.VoidAccount?.request?.('sign-out');
  } else if (a === 'bindings-reset') {
    VoidInput.reset();
    bindingsPage();
  } else if (a?.startsWith('bind:')) {
    VoidMenu.capture = a.slice(5);
    $('binding-warning').textContent = 'Press a key for ' + VoidInput.actions[VoidMenu.capture][0] + '…';
  }
}
document.addEventListener('click', e => mainAction(e.target.closest('button')?.dataset.action));
screen.addEventListener('input', e => {
  const id = e.target.dataset.setting;
  if (!id) return;
  VoidAudio.set({
    [id]: Number(e.target.value) / 100,
    enabled: true,
    voiceEnabled: true
  });
  VoidAudio.unlock();
  e.target.nextElementSibling.value = e.target.value;
});
addEventListener('keydown', e => {
  if(mode==='mission-log'){if(e.code==='Escape'){e.preventDefault();closeMissionLog();}return;}
  if (VoidMenu.capture) {
    e.preventDefault();
    e.stopImmediatePropagation();
    if (e.code === 'Escape') {
      VoidMenu.capture = null;
      $('binding-warning').textContent = 'Cancelled.';
      return;
    }
    const result = VoidInput.bind(VoidMenu.capture, e.code);
    if (result.error) {
      $('binding-warning').textContent = result.error;
      return;
    }
    VoidMenu.capture = null;
    bindingsPage();
    $('binding-warning').textContent = result.saved ? 'Binding saved.' :
      'Storage unavailable; binding lasts for this session.';
    return;
  }
  if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || e.target.isContentEditable) return;
  const action = VoidInput.action(e.code);
  if (!action) return;
  if (action === 'pause' && !e.repeat) {
    // An open gameplay panel handles Escape itself. Leave its return state intact.
    if(['walking','vr-seated','food-seated','pod-waking'].includes(mode)&&VoidInputState.current.ui)return;
    if(mode==='dock'&&view==='account'&&VoidMenu.returnTo){e.preventDefault();VoidAccount.request('account-resume');return;}
    e.preventDefault();
    if(mode==='walking'&&globalThis.VoidTeaDuo?.leaveSeat?.()){e.stopImmediatePropagation();return;}
    if(e.code==='Escape'){
      if(['vr-menu','vr-pause','food-seated'].includes(mode))return;
      if(['walking','skirmish-fps','vr-seated','pod-waking'].includes(mode)&&VoidInputState.freeMouse()){
        e.stopImmediatePropagation();return;
      }
    }
    if (mode === 'menu') resumeMenu();
    else openGameMenu();
    return;
  }
  if (mode !== 'play' || !VoidInputState.current.movement || !VoidFlightSession.running()) return;
  e.preventDefault();
  VoidInput.held.add(e.code);
  if (e.repeat) return;
  if (action === 'missile') fireMissile();
  else if (action === 'missileSwitch') switchMissile();
  else if (['nearest', 'next', 'previous', 'clear', 'lock'].includes(action)) selectCombatTarget(action);
}, true);
addEventListener('keyup', e => VoidInput.held.delete(e.code));
const menuUpdate = update;
update = function(dt) {
  menuUpdate(dt);
  VoidAudio.scene(mode === 'menu' ? 'menu' : mode === 'play' ? 'flight' : view === 'bar' ? 'bar' : state
    .location, mode === 'play' && enemies.some(VoidStory.hostile), mode === 'play' && hp < VoidFlightCraft.stats()
    .hull * .25);
  VoidAudio.tick(dt);
};
const menuDraw = draw;
draw = function() {
  if (mode !== 'menu') {
    menuDraw();
    return;
  }
  ctx.fillStyle = '#030915';
  ctx.fillRect(0, 0, W, H);
  drawDeepSpace('meridian');
  ctx.save();
  ctx.globalAlpha = .7;
  drawStationExterior('meridian', W * .77 + (reducedMotion ? 0 : Math.sin(time * .04) * 15), H * .51, W *
    .34);
  ctx.restore();
  for (let i = 0; i < 80; i++) {
    const x = (i * 173.71 + (reducedMotion ? 0 : time * (.3 + i % 3 * .15))) % W,
      y = (i * 91.13) % H;
    ctx.fillStyle = i % 3 ? '#c4e1ed80' : '#6bd4d580';
    ctx.fillRect(x, y, 1, 1);
  }
};
// (Meridian's sky is no longer requested at startup: world.js loads each sky on first use.)
