/* Babylon presentation adapter; existing campaign, combat and input remain authoritative. */
const VoidGraphics = window.VoidGraphics = {
  renderer: 'babylon',
  quality: VoidGraphicsPrefs.DEFAULT,   // Medium for new players (graphics-prefs.js decides what a saved value means)
  chosen: false,
  busy: false,
  error: null
};
try {
  const stored = JSON.parse(localStorage.getItem('void-runner-graphics-v1'));
  if (stored) {
    // Old renderer preferences migrate to authoritative Babylon.
    if(Number.isFinite(stored.lookSensitivity))VoidExplorer.config.sensitivity=Math.max(.0005,Math.min(.006,stored.lookSensitivity));
    const r = VoidGraphicsPrefs.resolve(stored, Object.keys(VoidBabylon.presets));
    VoidGraphics.quality = r.quality;VoidGraphics.chosen = r.chosen;VoidGraphics.prefsNote = r.reason;
    if (r.migrated) setTimeout(graphicsSave, 0);   // write the corrected value once so an old automatic or unchosen High is not read again
  }
} catch {}
VoidBabylon.setQuality(VoidGraphics.quality);
const navigationReveal = VoidNavigationReveal.create();
let walker = null,
  walkingLocation = null,
  walkTarget = null,
  walkingKeys = new Set(),
  lastStepSound = 0;
let ambientTraffic = VoidTraffic.create(() => 0), departureStation = {x:0,y:4,z:-15};
let escortShip = null,
  preparingLaunch = null,
  preparationGeneration = 0,
  activeRenderer = 'babylon',
  preparedDestination = null;
const VoidInteractions = window.VoidInteractions = {
  handlers: new Map(),
  register(action, handler) {
    if (typeof handler !== 'function') throw Error('Interaction handler required.');
    this.handlers.set(action, handler);
  }
};

function graphicsSave() {
  try {
    localStorage.setItem('void-runner-graphics-v1', JSON.stringify(VoidGraphicsPrefs.serialize({
      renderer: VoidGraphics.renderer,
      quality: VoidGraphics.quality,chosen: VoidGraphics.chosen,lookSensitivity:VoidExplorer.config.sensitivity
    })));
  } catch {}
}
const migrationOpenMenu = openGameMenu;
openGameMenu = function() {
  if (['preparing', 'preparing-flight'].includes(mode)) return;
  walkingKeys.clear();
  document.exitPointerLock?.();
  migrationOpenMenu();
};

function preparationPanel(label, flight = true) {
  leaveMenu();
  mode = 'preparing';
  clearInput();
  flightUI(false);
  panel('PREPARING ENVIRONMENT', label, '<p id="preparation-status" role="status">'+(flight?'Loading the 3D engine and exterior. Your flight will start when ready.':'Loading the 3D engine and the environment. You will step inside when it is ready.')+'</p><div class="loading-activity" aria-label="Loading in progress"></div><p id="preparation-time" class="fine"></p>', button('CANCEL PREPARATION', 'migration-cancel', true, true));
  // A double-click on Board/Launch must not hit a newly inserted Cancel button.
  const cancelButton = screen.querySelector('[data-action="migration-cancel"]');
  setTimeout(() => { if(cancelButton?.isConnected) cancelButton.disabled=false; }, 800);
}
function boundedPrepare(action) {
  const token=preparationGeneration,owner=VoidFlightSession.active;
  return VoidFlightSession.exclusive(async()=>{
  if(token!==preparationGeneration)throw Error('Preparation cancelled.');
  try { return await VoidPreparation.run(action); }
  catch(error) {
    console.error('[VOID//RUNNER preparation]', {reason:error.message, error,
      renderer:VoidGraphics.renderer, activeRenderer, ...VoidBabylon.diagnostics,
      engineReady:VoidBabylon.diagnostics.ready, sceneReady:VoidBabylon.scene?.isReady(),
      phase:error.phase, asset:error.asset, elapsedMs:error.elapsedMs});
    if(!owner)VoidBabylon.release();
    throw error;
  }
  });
}
const migrationLaunch = launch;
launch = function prepareCampaignFlight() {
  const owner=VoidFlightSession.active;
  if(!VoidFlightSession.owns(owner))return;
  if (preparingLaunch) {
    return preparingLaunch.then(() => { if(VoidFlightSession.owns(owner)) return prepareCampaignFlight(); });
  }
  // The accepted launch abandons the outgoing walking scope before async preparation.
  VoidBabylon.revokeStreetAdmission?.();
  ambientTraffic = VoidTraffic.create(() => 0);
  walker = walkingLocation = null;
  walkingKeys.clear();
  document.exitPointerLock?.();
  if (!C.flight(state) && !trialGear) { dock(); announce('Choose a destination or accept a job before launching.'); return; }
  const token = ++preparationGeneration;
  VoidGraphics.busy = true;
  preparationPanel('Preparing <em>departure.</em>');
  const started = performance.now();
  const progressTimer = setInterval(() => {
    const el = $('preparation-time');
    if (token === preparationGeneration && el) el.textContent = Math.floor((performance.now()-started)/1000)+'s elapsed · '+(VoidPreparation.current?.phase || 'starting')+' · First 3D launch may take longer.';
  }, 250);
  preparingLaunch = (async () => {
    try {
      await boundedPrepare(async task => {
        await VoidBabylon.prepareSpace(state.quest==='arrival'?'vesper':state.location, undefined, task);
        if(token === preparationGeneration && $('preparation-status')) $('preparation-status').textContent='Exterior ready. Preparing departure artwork…';

      });
      if (token !== preparationGeneration || !VoidFlightSession.owns(owner)) return;
      activeRenderer = 'babylon';
      VoidGraphics.error = null;
      preparedDestination = null;
      migrationLaunch();
      if(state.quest==='arrival'&&flight.route)flight.route.origin='vesper';
      if(mode !== 'play') throw Error('Flight could not start. Choose a route and retry.');
      VoidNavigationReveal.reset(navigationReveal, 'launch');
      escortShip = current?.kind === 'escort' ? VoidEscort.create({
        heading: flight.route?.vector
      }) : null;
      departureStation = {x:0,y:4,z:-15};
      const scriptedCombat = state.story.encounters.some(id => VoidStoryContent.encounters[id]?.ships.some(ship => VoidStory.relationship(VoidStoryContent.ships[ship] || {}) === 'hostile'));
      ambientTraffic = VoidTraffic.create(Math.random, !!trialGear, trafficPort(flight.route?.phase || 'encounter'));
    } catch (error) {
      if (token !== preparationGeneration) return;
      VoidGraphics.error = error.message;
      mode = 'dock';
      panel('DEPARTURE PREPARATION FAILED', 'Departure <em>held.</em>', '<p>' + escapeText(error.message) + ' Your campaign is unchanged. Retry or return to the station.</p>', button('RETRY', 'launch') + button('RETURN TO STATION', 'dock', true));
    } finally {
      clearInterval(progressTimer);
      // Release is owned by the serialized lifecycle handoff, never a stale finalizer.
      if(token === preparationGeneration) VoidGraphics.busy = false;
      preparingLaunch = null;
    }
  })();
  return preparingLaunch;
};
const migrationEscortImpact = escortImpact;
escortImpact = function(projectile) {
  if (!escortShip) return migrationEscortImpact(projectile);
  if (projectile.escort && !projectile.dead) {
    VoidEscort.damage(escortShip, projectile.damage);
    escortHP = escortShip.health;
    VoidCombatEffects.explode(escortShip, 'impact');
    if (escortShip.dead) {
      mode = 'over';
      clearInput();
      flightUI(false);
      panel('ESCORT LOST', 'Bring them <em>home.</em>', '<p>The shuttle was disabled. Retry from the route checkpoint.</p>', button('RETRY MISSION', 'launch') + button('BACK TO SHIP', 'dock', true));
    }
  }
};
const migrationRouteClear = routeClear;
routeClear = function() {
  return migrationRouteClear() && (!escortShip || escortShip.progress >= 1 && Math.hypot(escortShip.x, escortShip.y, escortShip.z) <= escortShip.range);
};
// Neutral traffic gathers at the port being left or approached (Vesper's pad, or a station hangar); elsewhere is open space.
// Vesper is a quiet frontier pad: two ships at most.
// Every station is Meridian-class: its hull's front face stands 49 m out from the landing point (apron, with margin).
// On arrival the renderer slides the port toward the player, so traffic follows the port instead of the ship's velocity.
const stationApron = 55;
function trafficPort(phase) {
  const r = flight.route;
  if (!r) return {};
  if ((phase === 'departure' || phase === 'align') && r.progress === 0) return r.origin === 'vesper'
    ? {port:'origin', landing:{x:-12, y:3 + Math.pow(Math.min(4, r.departure || 0), 2) * 4, z:departureStation.z - 10}, out:{x:0,y:-1,z:0}, quiet:true}
    : {port:'origin', landing:departureStation, out:{x:0,y:0,z:1}, apron:stationApron};
  if (phase === 'arrived') return r.destination === 'vesper'
    ? {port:'destination', landing:{x:-12, y:Math.max(3, 45 - (approachTime || 0) * 40), z:-25}, out:{x:0,y:-1,z:0}, quiet:true, follow:true}
    : {port:'destination', landing:globalThis.VoidDockingFlight?.stationPose(r,1) || {x:0, y:4, z:120 - 105 * Math.min(1, (approachTime || 0) / VoidWarp.config.approachSeconds)}, out:{x:0,y:0,z:-1}, apron:stationApron, follow:true};
  return {};
}
const migrationArrive = arrive;
arrive = function() {
  const wasFlying = mode === 'play';
  migrationArrive();
  if (escortShip && current?.kind === 'escort' && ['arrival','dialogue'].includes(mode) && state.location === current.destination && !state.contract) escortShip.status = 'complete';
  if(wasFlying && ['arrival','dialogue'].includes(mode)) {ambientTraffic.contacts=[];VoidFlightSession.end();}
};
const migrationSettings = settingsPage;
settingsPage = function() {
  migrationSettings();
  screen.querySelector('.settings-panel').insertAdjacentHTML('beforeend', `<h2>Graphics</h2><label>Renderer<select id="renderer-setting"><option value="babylon" ${VoidGraphics.renderer==='babylon'?'selected':''}>Babylon 3D</option></select></label><label>Quality<select id="quality-setting">${Object.keys(VoidBabylon.presets).map(q=>`<option value="${q}" ${q===VoidGraphics.quality?'selected':''}>${{low:'Low',medium:'Medium',high:'High',ultra:'Ultra'}[q]||q}</option>`).join('')}</select></label><p class="fine">Quality controls resolution, sharpness and neon glow. Medium is the default and suits most computers. High and Ultra render sharper and need a strong graphics card. The game never changes this by itself. Workshop shadow changes apply on the next visit.</p><button type="button" id="graphics-reset">Reset graphics to Medium</button><h2>Walking controls</h2><label>Mouse sensitivity<input id="walking-sensitivity" type="range" min="0.0005" max="0.006" step="0.0001" value="${VoidExplorer.config.sensitivity}"></label><p class="fine">WASD · Shift sprint · C crouch · Space jump · E interact · 1 draw · right mouse aim · left mouse fire · R reload · I inventory</p><h2>Radio</h2><label>Local station<select id="radio-setting"><option value="">OFF / LOCATION MUSIC</option>${VoidRadio.available().map(([id,s])=>`<option value="${id}" ${VoidRadio.selection===id?'selected':''}>${s.name}</option>`).join('')}</select></label><p id="radio-status" class="fine">${escapeText(VoidRadio.status)}</p>`);
};
screen.addEventListener('change', e => {
  if(e.target.id==='walking-sensitivity'){VoidExplorer.config.sensitivity=Math.max(.0005,Math.min(.006,Number(e.target.value)||.0022));graphicsSave();}
  if (e.target.id === 'renderer-setting') {
    VoidGraphics.renderer = e.target.value;
    graphicsSave();
  }
  if (e.target.id === 'quality-setting') {
    VoidGraphics.quality = e.target.value;VoidGraphics.chosen = true;
    VoidBabylon.setQuality(e.target.value);
    graphicsSave();
  }
});
screen.addEventListener('click', e => {
  if (e.target.id !== 'graphics-reset') return;
  VoidGraphics.quality = VoidGraphicsPrefs.DEFAULT;VoidGraphics.chosen = false;
  VoidBabylon.setQuality(VoidGraphics.quality);graphicsSave();
  const sel = $('quality-setting');if (sel) sel.value = VoidGraphics.quality;
});
screen.addEventListener('change', async e => {
  if (e.target.id === 'radio-setting') {
    await VoidRadio.tune(e.target.value);
    if ($('radio-status')) $('radio-status').textContent = VoidRadio.status;
  }
});
let walkRetry=null;document.addEventListener('click',e=>{if(e.target.closest?.('button')?.dataset.action!=='walk-retry'||!walkRetry)return;const r=walkRetry;walkRetry=null;enterWalking(r.id,r.options);});
// options: silent (no preparation panel; the caller shows its own transition), spawn [x,y,z] and yaw (appear here instead of at the location's spawn).
async function enterWalking(id, options = {}) {
  let def = VoidExplorationData.locations[id];
  if (!def) return;
  if (id !== 'hangar' && def.kind!=='workshop' && !def.vesperBunker && !VoidExplorationData.solAvailable(state)) return;
  if (VoidGraphics.busy) return;
  if(id==='darknet-district'&&globalThis.VoidNeoChinatown?.withKiosks){def=VoidNeoChinatown.withKiosks(def);VoidExplorationData.locations[id]=def;}
  VoidGraphics.busy = true;
  const token = ++preparationGeneration;
  let streetPreparationReceipt=null;
  if (options.silent) { mode = 'preparing'; clearInput(); flightUI(false); } else preparationPanel('Preparing <em>' + escapeText(def.name) + '.</em>', false);
  const progress=options.silent?null:setInterval(()=>{
    const task=VoidPreparation.current,el=$('preparation-time');
    if(el&&task&&token===preparationGeneration){
      const phases={module:'Starting the 3D engine',assets:'Loading models',scene:'Preparing the scene',area:'Preparing the area'};
      el.textContent=(phases[task.phase]||'Preparing the environment')+' · '+Math.floor((performance.now()-task.started)/1000)+' s';
    }
  },1000);
  try {
    await boundedPrepare(async task => {
      const signal=options.signal;
      task.checkpointExit=options.checkpointExit===true;
      task.gateLane=options.gateLane;
      if(def.district&&def.area==='street'&&def.quarter)task.streetArrival=options.spawn||def.spawn;
      if(options.gateLane||options.checkpointArrival||def.corporate)task.gateSpawn=options.spawn||def.spawn;
      if(signal?.aborted)throw signal.reason;
      // Walking preparation may await before the renderer tears down the old scene.
      // Revoke its NPC admission now, without touching mandatory settlement.
      task.check();
      VoidBabylon.revokeStreetAdmission?.();
      const cancel=()=>task.cancel();
      signal?.addEventListener('abort',cancel,{once:true});
      try{streetPreparationReceipt=await VoidBabylon.prepareRoom(def,task);task.check();}
      finally{signal?.removeEventListener('abort',cancel);}
    });
    if (token !== preparationGeneration) return;
    if (options.signal?.aborted) throw options.signal.reason;
    if (options.beforeReveal) await options.beforeReveal(def);
    if (token !== preparationGeneration) return;
    if (options.signal?.aborted) throw options.signal.reason;
    walker = {
      x: options.spawn ? options.spawn[0] : def.spawn[0],
      y: options.spawn ? options.spawn[1] : def.spawn[1],
      z: options.spawn ? options.spawn[2] : def.spawn[2],
      yaw: options.yaw ?? (def.yaw||0),
      pitch: 0
    };
    walkingLocation = def;
    // A parked-ship collision box only blocks when the player really has that ship; with no ship it would be an invisible wall.
    for (const solid of def.solids) if (solid.shipHull) solid.open = !VoidShips.hasShip(state);
    // the safety net on arrival (20 Nov 2026, "stuck in a housing room"): in the apartments, the module locations and the tunnels, an arrival point on furniture or in a wall moves to the nearest spot the player can stand on (never the Sleeping Pod's wake-up view, which is inside the pod row on purpose)
    try { const f = (def.apartment || def.underground) && !state.story?.flags?.podWakePending ? VoidExplorer.free(walker.x, walker.z, def) : {moved: false}; if (f.moved) { console.warn('[walk] arrival point inside a solid, moved ' + f.distance.toFixed(1) + ' m', id, options.spawn || def.spawn); walker.x = f.x; walker.z = f.z; } } catch {}
    // Record only the exact completed mount at the actual walking commit.
    // Missing or rejected NPC evidence must not block ordinary player walking.
    if(streetPreparationReceipt)VoidBabylon.commitStreetPreparation?.(def,streetPreparationReceipt);
    resumeWalking();
    VoidAudio.event('door');
    options.onEntered?.();
  } catch (error) {
    if(token!==preparationGeneration)return;
    if(options.signal?.aborted||options.transferOwnsFailure)throw error;
    walkingLocation = null;
    mode = 'dock';
    // A player with no ship has no ship page to go back to (the District-first game starts on foot): offer another try and the main menu. RETURN TO SHIP only for a player who has one.
    walkRetry={id,options};
    panel('LOCATION UNAVAILABLE', 'Loading <em>did not finish.</em>', '<p>' + escapeText(error.message) + '</p><p>This can happen on a slower computer or connection. Trying again usually works, because what was already downloaded is kept.</p>', button('TRY AGAIN', 'walk-retry')+(VoidShips.hasShip(state)?button('RETURN TO SHIP', 'dock', true):'')+button('MAIN MENU', 'menu-main', true));
  } finally {
    clearInterval(progress);
    if(token===preparationGeneration)VoidGraphics.busy = false;
  }
}

function resumeWalking() {
  mode = 'walking';
  view = 'walking';
  speech = null;
  scene('');
  screen.classList.add('hidden');
  leaveMenu();
  clearInput();
  walkingKeys.clear();
  flightUI(false);
  canvas.focus();
  $('controls').textContent = 'WASD MOVE · MOUSE LOOK (CLICK TO CAPTURE) · E INTERACT · SHIFT RUN · ESC MENU';
  $('notice').textContent = '';
  noticeTime = 0;
}

async function leaveWalking(){return launch();}

const migrationJourney = newJourney;
newJourney = function() {
  // Revoke the exact renderer mount before changing campaign scope.
  VoidBabylon.revokeStreetAdmission?.();
  preparationGeneration++;
  walkingLocation = walker = escortShip = null;
  walkingKeys.clear();
  migrationJourney();
};

function interactWalking() {
  if (globalThis.VoidTeaDuo?.standPlayer?.()) return;
  if (mode !== 'walking' || !walkTarget) return;
  const item = walkTarget;
  VoidAudio.event('cycle');
  if (VoidInteractions.handlers.has(item.action)) return VoidInteractions.handlers.get(item.action)({
    item,
    state,
    resume: resumeWalking,
    save
  });
  if(item.action==='station-door'){const d=walkingLocation.solids.find(s=>s.id===item.door);if(d){const near=Math.abs(walker.x-d.position[0])<d.size[0]/2+.5&&Math.abs(walker.z-d.position[2])<d.size[2]/2+.5;if(d.open&&near){announce('Step clear of the door before closing.');return;}d.open=!d.open;VoidAudio.eventAt('door',d.position);}return;}
  if (item.action === 'board') return leaveWalking();
  if (item.action === 'talk') {
    // Rook's existing job logic is retained; the added back button returns to physical space.
    if (item.scene) playStoryScene(item.scene);
    else if (item.character === 'rook') rookConversation();
    else if (item.lines) talk('dock', item.lines, resumeWalking, 'RETURN TO EXPLORATION');
    screen.querySelector('.speech-controls,.cinematic-space')?.insertAdjacentHTML('beforeend', button('RETURN TO EXPLORATION', 'walk-resume', true));
    return;
  }
  if (item.action === 'services') {
    hangar();
    screen.querySelector('.shop-heading')?.insertAdjacentHTML('beforeend', button('RETURN TO HANGAR', 'walk-resume', true));
    return;
  }
  if (item.action === 'airlock') {
    walker.z = walker.z < -6 ? -3 : -10;
    VoidAudio.eventAt('door',item.position);
    resumeWalking();
    return;
  }
  if (item.action === 'inspectProduct') {
    mode = 'walking-info';
    panel('SHOP / DISPLAY OBJECT', escapeText(item.product?.title || 'Display item'), '<p>' + escapeText(item.product?.description || 'Product details will be added later.') + '</p>', button('RETURN TO EXPLORATION', 'walk-resume'));
    return;
  }
  mode = 'walking-info';
  panel(item.action === 'tdd' ? 'THE DARKNET DISTRICT / ENTRANCE' : 'LOCAL TERMINAL', item.action === 'tdd' ? 'Entrance <em>reserved.</em>' : 'Local <em>services.</em>', item.action === 'tdd' ? '<p>The security vestibule and interior will be designed separately. This prototype ends at the entrance.</p>' : '<p>Landing terminal online. Future jobs, shops, local radio and transit services connect here. No purchases or rewards are granted by this prototype.</p>', button('RETURN TO EXPLORATION', 'walk-resume'));
}
screen.addEventListener('click', e => {
  const a = e.target.closest('button')?.dataset.action;
  if (!a) return;
  if (a === 'migration-cancel') {
    preparationGeneration++;
    dock();
  }

  if (a.startsWith('explore:')) enterWalking(a.slice(8));
  if (a === 'walk-resume' && walkingLocation) resumeWalking();

});
const walkingUI = document.createElement('div');
walkingUI.id = 'walking-ui';
walkingUI.innerHTML = '<span id="walking-caption"></span><button id="walking-interact">E / INTERACT</button><div id="walking-touch"><button data-walk="KeyW">↑</button><button data-walk="KeyA">←</button><button data-walk="KeyS">↓</button><button data-walk="KeyD">→</button></div>';
document.body.append(walkingUI);
$('walking-interact').onclick = interactWalking;
walkingUI.addEventListener('pointerdown', e => {
  const key = e.target.dataset.walk;
  if (key) {
    e.preventDefault();
    e.target.setPointerCapture(e.pointerId);
    walkingKeys.add(key);
  }
});
for (const event of ['pointerup', 'pointercancel']) walkingUI.addEventListener(event, e => walkingKeys.delete(e.target.dataset.walk));
addEventListener('keydown', e => {
  if (!['walking', 'transit3d'].includes(mode) || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || e.target.isContentEditable) return;
  const walkKey=['KeyW','KeyA','KeyS','KeyD'].includes(e.code);
  let policy=VoidInputState.current;
  if(walkKey&&policy.name==='conversation'&&policy.camera&&globalThis.VoidTeaDuo?.standPlayer?.()){
    VoidInputState.scan();
    policy=VoidInputState.current;
  }
  if (policy.shortcuts==='none'||(policy.shortcuts==='interface'&&!(policy.movement&&walkKey))) return;
  if (e.repeat&&!walkingKeys.has(e.code)) return;
  if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'ShiftRight', 'KeyC', 'KeyQ', 'KeyR', 'KeyX'].includes(e.code)) {
    e.preventDefault();
    walkingKeys.add(e.code);
  }
  if (e.code === 'KeyE' && !e.repeat) interactWalking();
});
addEventListener('keyup', e => walkingKeys.delete(e.code));
addEventListener('blur', () => {
  walkingKeys.clear();   // clicking out of the browser keeps you in the game (no menu); mouse-control.js shows CLICK TO RETURN TO THE GAME
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    walkingKeys.clear();
  }
});
addEventListener('void-input-clear',()=>{lookPointer=null;});
let lookPointer = null;
canvas.addEventListener('pointerdown', e => {
  if (mode === 'walking' && VoidInputState.current.camera) lookPointer = {
    x: e.clientX,
    y: e.clientY
  };
});
canvas.addEventListener('pointerup', () => lookPointer = null);
canvas.addEventListener('pointermove', e => {
  if (mode !== 'walking' || !walker || !VoidInputState.current.camera) return;
  const locked = document.pointerLockElement === canvas;
  if (!locked && !lookPointer) return;
  const dx = locked ? e.movementX : e.clientX - lookPointer.x,
    dy = locked ? e.movementY : e.clientY - lookPointer.y;
  walker.yaw += dx * VoidExplorer.config.sensitivity;
  walker.pitch = FM.clamp(walker.pitch + dy * VoidExplorer.config.sensitivity, -1.35, 1.35);
  if (lookPointer) lookPointer = {
    x: e.clientX,
    y: e.clientY
  };
});
const migrationUpdate = update;
async function prepareDestination() {
  const owner=VoidFlightSession.active;
  if(!VoidFlightSession.owns(owner))return;
  const id = current.destination, token=++preparationGeneration;
  preparedDestination = id;
  mode = 'preparing-flight';VoidGraphics.busy=true;
  clearInput();
  // Keep the current rendered frame visible behind the warp preparation message.
  screen.classList.remove('hidden');
  screen.innerHTML = '<section class="opening-card"><p>WARP FIELD / SYNCHRONIZING DESTINATION</p></section>';
  try {
    await boundedPrepare(task => VoidBabylon.prepareSpace(id, undefined, task));
    if (mode !== 'preparing-flight'||token!==preparationGeneration||!VoidFlightSession.owns(owner)) return;
    screen.classList.add('hidden');
    mode = 'play';
    last = performance.now();
  } catch (error) {
    if(token!==preparationGeneration)return;
    mode = 'dock';
    flightUI(false);
    panel('WARP HELD', 'Destination <em>unavailable.</em>', '<p>' + escapeText(error.message) + ' The route checkpoint is saved.</p>', button('RETRY ROUTE', 'launch') + button('RETURN TO STATION', 'dock', true));
    VoidGraphics.busy=false;
    VoidFlightSession.end(owner);
  }finally{if(token===preparationGeneration)VoidGraphics.busy=false;}
}
update = function(dt) {
  const region = walkingLocation?.kind === 'city' ? 'earth' : walkingLocation?.kind === 'underground' ? 'mars' : state.universe?.currentSystem==='sol' ? 'sol' : 'erebus';
  VoidRadio.setContext(region, state);
  VoidRadio.category(mode === 'play' ? (enemies.some(VoidStory.hostile) ? 'combat' : 'flight') : walkingLocation?.music || 'station');
  const before = flight.route?.phase;
  if (mode === 'pod-waking') { VoidAudio.tick(dt); return; }
  if (mode === 'walking') {
    const moving = {
      x: FM.clamp(Number(walkingKeys.has('KeyD')) - Number(walkingKeys.has('KeyA')) + VoidInput.axes.moveX,-1,1),
      z: FM.clamp(Number(walkingKeys.has('KeyW')) - Number(walkingKeys.has('KeyS')) + VoidInput.axes.moveZ,-1,1),
      crouch: walkingKeys.has('KeyC')||VoidInput.virtual.has('crouch'),
      run: walkingKeys.has('ShiftLeft') || walkingKeys.has('ShiftRight')||VoidInput.virtual.has('sprint')
    };
    if(!VoidInputState.current.movement){moving.x=0;moving.z=0;moving.run=false;moving.crouch=false;}
    const posed=globalThis.VoidEncounterGame?.playerStep?.(walker);
    const seated=posed||globalThis.VoidTeaDuo?.playerStep?.(walker,moving,dt);
    if(!seated)VoidExplorer.step(walker, moving, dt, walkingLocation);
    if (!seated&&!state.story?.flags?.podWakePending && VoidExplorer.watch?.(walker, moving, dt, walkingLocation)) console.warn('[walk] pinned for 2 s: moved to free floor');   // the quiet unstick (exploration-controller.js watch)
    walkTarget = seated?null:VoidExplorer.select(walker, walkingLocation, item => !item.when || VoidStory.matches(state, item.when));
    time += dt;
    walkingCaption = walkingLocation.name + ' / '+(walkingLocation.kind==='station'?'CREW DECK':'LANDING ZONE');
    const busyPanel=walkTarget?.action==='apt-ap'&&globalThis.VoidApartments?.hacking?.job?.ap===walkTarget.ap;
    const interactionLabel = posed||busyPanel?'':seated?'['+(globalThis.VoidControls?.label('interact')||'E')+'] STAND UP':walkTarget ? '['+(globalThis.VoidControls?.label('interact')||'E')+'] ' + walkTarget.label : '';
    const prompt=$('walking-interact');
    if(prompt.textContent!==interactionLabel)prompt.textContent=interactionLabel;
    const disabled = !!(posed||busyPanel||!seated&&!walkTarget);
    if(prompt.disabled!==disabled)prompt.disabled=disabled;
    lastStepSound -= dt;
    if ((moving.x || moving.z) && lastStepSound <= 0) {
      if (!globalThis.VoidAmbience?.ownStep?.(moving.run)) VoidAudio.tone(moving.run ? 88 : 95, .06, 'triangle', moving.run ? .017 : .009);   // your own steps are louder when you run
      lastStepSound = moving.run ? .28 : .48;
    }
    VoidAudio.scene('bar');
    VoidAudio.tick(dt);
    return;
  }
  migrationUpdate(dt);
  if (mode === 'play') {
    const phase = flight.route?.phase || 'encounter';
    VoidNavigationReveal.step(navigationReveal, before === phase ? dt : 0, phase);
    if (escortShip && current.kind === 'escort' && phase === 'encounter') {
      VoidEscort.step(escortShip, dt, flight.velocity, flightBasis().f, enemies.some(VoidStory.hostile));
      escortHP = escortShip.health;
    }
    if(phase==='warp'||phase==='encounter'||enemies.some(VoidStory.hostile)) VoidTraffic.hold(ambientTraffic,Math.random,trafficPort(phase));
    else VoidTraffic.step(ambientTraffic,dt,phase==='arrived'?undefined:flight.velocity,{rng:Math.random,...trafficPort(phase)});
    if(phase==='departure'||phase==='align') for(const axis of ['x','y','z']) departureStation[axis]-=(flight.velocity?.[axis]||0)*dt;
    enemies = enemies.filter(e => !e.dead);
    if (activeRenderer === 'babylon' && phase === 'warp' && preparedDestination !== current.destination) prepareDestination();
  }
};
const migrationMarker = drawWarpMarker;
drawWarpMarker = function() {
  const alpha = warpMarkerOpacity();
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  migrationMarker();
  ctx.restore();
};

function migrationSnapshot() {
  return {
    basis: flightBasis(),
    route: flight.route,
    reducedMotion,
    shipId: VoidFlightCraft.ship().id,
    rocks: flight.rocks,
    ships: [...enemies,...VoidTraffic.visible(ambientTraffic),...(escortShip?[escortShip]:[])],
    departureStation,
    bullets,
    hostile,
    missiles: [...missiles, ...enemyMissiles], trails: globalThis.VoidFlightCombat?.trail || [], dt: Math.min(.1, Math.max(0, time - (migrationSnapshot.last ?? time))),
    effects: VoidCombatEffects.clouds,
    time,
    approach: approachTime,
    instruments:{hull:hp/Math.max(1,VoidFlightCraft.stats().hull)*100,shield:shieldHP/Math.max(1,VoidFlightCraft.stats().shield)*100,heat:weaponBank.heat/Math.max(1,VoidFlightCraft.systems().heatLimit)*100,power:weaponBank.energy/Math.max(1,VoidFlightCraft.systems().capacity)*100,speed:FM.length(flight.velocity||{x:0,y:0,z:0}),throttle:flight.throttle,route:current?.destination?C.stations[current.destination]?.name:'LOCAL',missiles:missileState.ownsMissileLauncher?(missileState.type==='m2'?'M2 ':'M1 ')+missileState.missilesLoaded:0,target:(selectedTarget||missileLock.target)?.className||'NONE'}
  };
}

function drawContactMarkers() {
  flight.arrows = [];
  for (const e of [...enemies,...VoidTraffic.visible(ambientTraffic)]) {
    if(e.marker==='none')continue;
    const p = flightPoint(e),
      hostile = VoidStory.hostile(e),
      color = VoidStory.contactColors[VoidStory.relationship(e)];
    if(e.traffic && (p.z<=0 || Math.abs(p.x-W*.5)<70 && Math.abs(p.y-H*.44)<70)) continue;
    if (p.z <= 0 || p.x < W * .12 || p.x > W * .88 || p.y < H * .15 || p.y > H * .72) !e.traffic && cockpitArrow(e, hostile ? 'HOSTILE' : VoidStory.relationship(e).toUpperCase(), color);
    else {
      const r = Math.max(12, Math.min(80, p.s * e.size * 2.8));
      ctx.strokeStyle = color;
      ctx.strokeRect(p.x - r, p.y - r, r * 2, r * 2);
      ctx.fillStyle = color;
      if(e.maxArmor>0) ctx.fillRect(p.x - r, p.y - r - 5, r * 2 * Math.max(0, e.armor / e.maxArmor), 2);
    }
  }
  if (escortShip) cockpitArrow(escortShip, 'ESCORT ' + Math.round(escortShip.health) + '%', VoidStory.contactColors[VoidStory.relationship(escortShip)]);
  for (const o of missionObjects) {
    const p = flightPoint(o);
    if (p.z > 0) {
      ctx.strokeStyle = '#58ffe1';
      ctx.strokeRect(p.x - 10, p.y - 10, 20, 20);
    } else cockpitArrow(o, 'SIGNAL', '#58ffe1');
  }
}
draw = function() {
  walkingUI.hidden = !['walking', 'transit3d'].includes(mode);
  if (mode === 'preparing-flight') return;
  if (mode === 'walking' || mode === 'pod-waking') {
    const image = VoidBabylon.renderRoom(walker, W, H, time, when => VoidStory.matches(state, when));
    if (image) ctx.drawImage(image, 0, 0, W, H);
    if (mode === 'walking') { ctx.fillStyle = '#b8d4cf'; ctx.fillRect(W / 2 - 2, H / 2 - 2, 4, 4); }
    return;
  }
  if (activeRenderer === 'babylon' && ['play', 'pause'].includes(mode) && VoidBabylon.diagnostics.exteriorReady) {
    const snapshot = migrationSnapshot(); migrationSnapshot.last = time;
    const image = VoidBabylon.renderFlight(snapshot, W, H);
    if (!image) {
      throw Error('Babylon graphics context unavailable. Retry the route.');
    }
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(image, 0, 0, W, H);
    drawWarpEffect(flight.route,true);
    // Physical Babylon hangar is the departure environment.
    ctx.save();
    if (!reducedMotion) {
      const amplitude = Math.min(1.5, damageTime * 2 + Math.abs(flight.yawRate) * .35);
      ctx.translate(Math.sin(time * 35) * amplitude, Math.cos(time * 27) * amplitude);
    }
    // Painted Kestrel cockpit and its live screens; Babylon's 3D cockpit is the fallback.
    VoidCockpitOverlay?.draw(ctx, W, H, snapshot.instruments, time, snapshot.shipId==='ship2');
    ctx.restore();
    drawContactMarkers();
    drawFlightHud();
    drawWarpMarker();
    drawWarpSpool();
    drawMissileReticle();
    drawEnemyLockWarning();
    VoidCombatEffects.draw();
    return;
  }
  if(['play','pause'].includes(mode)){renderUnavailable();return;}
  drawModernBackground();
};
