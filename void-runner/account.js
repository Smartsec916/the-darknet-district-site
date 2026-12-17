/* Firebase identity + authenticated API. Cloud checkpoints use optimistic revisions.
   Sign-in: a District handle (no Google needed), an email link, or Google. */
const account = window.VoidAccount = {user:null,authStatus:'restoring',products:[],status:'Verified purchases require a connection.',busy:false,revision:0,cloud:null,savedAt:null,character:null,handle:undefined,handleNextChange:null,profileReady:false};
let authInitialization=null,unsubscribe=null,lastIdentity,identityWork=Promise.resolve(),accountFromGame=false;
let firebase, generation=0, handleVersion=0, pendingCheckout=new URLSearchParams(location.search).get('checkout');
let saveReady=false,verifiedUntil=0,ownershipTimer,refreshTimer,serviceRetryTimer,lastRefreshAttempt=0;
const syncKey = () => SAVE_KEY + '.cloud-sync';
let syncTimer, syncWrite, syncBlocked = false, copying = false, retryMs = 4000;
let syncStatus = 'Waiting for account';
function readBinding() {
  const raw = localStorage.getItem(syncKey());
  return raw ? JSON.parse(raw) : null;
}
function setSyncStatus(text) {
  syncStatus = text;
  const field = document.getElementById('cloud-sync-status');
  if (field) field.textContent = text;
}
function pauseSync() {
  clearTimeout(syncTimer); syncTimer = null; syncBlocked = true;
  setSyncStatus('Choose Load cloud journey or Save this journey to cloud to resume');
}
function resetSync() {
  clearTimeout(syncTimer); syncTimer = null; syncBlocked = false; retryMs = 4000;
  setSyncStatus('Waiting for account');
}
function eligible() {
  return typeof SAVE_KEY !== 'undefined' && saveReady && account.user && !account.guestOnly && !copying && !syncBlocked;
}
function bindingMatches(binding) {
  return binding && binding.uid === account.user.uid && binding.revision === account.revision;
}
function scheduleSync(delay = 4000) {
  if (syncTimer || syncWrite || !eligible()) return;
  syncTimer = setTimeout(() => { syncTimer = null; flushSync(); }, delay);
}
function inspectCheckpoint() {
  if (!eligible() || syncWrite) return;
  try {
    const binding = readBinding(), raw = localStorage.getItem(SAVE_KEY);
    if (!binding && !account.cloud && !account.cloudRetired) {
      localStorage.setItem(syncKey(), JSON.stringify({uid:account.user.uid, revision:account.revision, syncedAt:null}));
    } else if (!bindingMatches(binding)) { pauseSync(); return; }
    if (raw && (!binding || binding.syncedAt !== JSON.parse(raw).savedAt)) {
      setSyncStatus('Checkpoint queued'); scheduleSync();
    } else setSyncStatus('On');
  } catch { pauseSync(); }
}
account.localCheckpoint = () => {
  try {
    if (!account.user && account.authStatus === 'ready' && readBinding()) {
      localStorage.setItem(syncKey(), JSON.stringify({manual:true})); pauseSync(); return;
    }
    inspectCheckpoint();
  } catch { pauseSync(); }
};
account.startingNewCampaign = () => {
  try { if (account.cloud || readBinding()?.syncedAt != null) {
    localStorage.setItem(syncKey(), JSON.stringify({manual:true})); pauseSync();
  } } catch { pauseSync(); }
};
async function flushSync() {
  if (!eligible() || syncWrite) return;
  const epoch = generation;
  try {
    const binding = readBinding();
    if (!bindingMatches(binding)) { pauseSync(); return; }
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return;
    const snapshot = JSON.parse(raw);
    if (!snapshot.savedAt || binding.syncedAt === snapshot.savedAt) return;
    setSyncStatus('Saving…');
    const write = api('save', {save:snapshot, revision:binding.revision});
    syncWrite = write;
    const data = await write;
    const currentBinding = readBinding();
    if (epoch !== generation || currentBinding?.uid !== binding.uid || currentBinding?.revision !== binding.revision || syncBlocked) return;
    if (account.revision > data.revision) { pauseSync(); return; }
    account.revision = data.revision; account.cloud = snapshot; account.savedAt = data.savedAt;
    localStorage.setItem(syncKey(), JSON.stringify({uid:account.user.uid, revision:data.revision, syncedAt:snapshot.savedAt}));
    retryMs = 4000; setSyncStatus('Saved');
  } catch (error) {
    if (epoch !== generation) return;
    if (error.status === 409) { pauseSync(); run(refresh,true); return; }
    if (error.status && error.status < 500 && ![408,429].includes(error.status)) { pauseSync(); return; }
    retryMs = Math.min(60000, retryMs * 2); setSyncStatus('Saved on this device · retrying cloud');
  } finally {
    syncWrite = null;
    if (epoch === generation && eligible()) {
      try {
        const raw = localStorage.getItem(SAVE_KEY);
        if (raw && readBinding()?.syncedAt !== JSON.parse(raw).savedAt) scheduleSync(retryMs);
      } catch { pauseSync(); }
    } else if (epoch !== generation) inspectCheckpoint();
  }
}
// A second tab can have a different in-memory journey even on the same account.
addEventListener('storage', event => { if (typeof SAVE_KEY !== 'undefined' && (event.key === SAVE_KEY || event.key === syncKey() || event.key === null)) pauseSync(); });
addEventListener('online', inspectCheckpoint);
function bindCopy(snapshot) {
  localStorage.setItem(syncKey(), JSON.stringify({uid:account.user.uid, revision:account.revision, syncedAt:snapshot.savedAt}));
  resetSync(); setSyncStatus('Saved');
}
async function copyJourney(action) {
  if (!account.user || !saveReady || globalThis.VoidDevTest?.active) return;
  const epoch = generation;
  copying = true;
  clearTimeout(syncTimer); syncTimer = null;
  try {
    if (syncWrite) await syncWrite.catch(() => {});
    if (epoch !== generation) return;
    if (action === 'cloud-load') {
      const restored = C.restore(JSON.stringify(account.cloud));
      if (!restored) throw new Error('This cloud save is incompatible. Your local progress is unchanged.');
      globalThis.VoidFlightSession?.end(); state = restored;
      if (!save()) throw new Error('This browser could not store the cloud journey.');
      bindCopy(state); current = null; VoidMenu.returnTo = null; hud(); announce('Cloud journey restored.');
    } else {
      if (!save()) throw new Error('This browser could not save the current checkpoint.');
      const snapshot = JSON.parse(localStorage.getItem(SAVE_KEY));
      const data = await api('save', {save:snapshot, revision:account.revision});
      if (epoch !== generation) return;
      account.revision = data.revision; account.cloud = snapshot; account.savedAt = data.savedAt;
      bindCopy(snapshot); announce('Journey saved to your account.');
    }
    accountPage();
  } catch (error) {
    if (epoch === generation && error.status === 409) { pauseSync(); await refresh(); }
    throw error;
  } finally { copying = false; inspectCheckpoint(); }
}
// Handles, email links and Google linking are shared with every District game.
let identityModule=null;const identity=()=>identityModule??=import('../district-identity.js').catch(error=>{identityModule=null;throw error;});
// The public handle comes from the handle registry, never from the Firebase display name (a Google account's is a real name).
// undefined = unknown (service unreachable), null = none chosen yet, otherwise the handle.
async function loadHandle(){
  const user=account.user,epoch=generation,version=handleVersion;if(!user)return;
  try{const mine=await (await identity()).fetchHandle(user);if(epoch!==generation||version!==handleVersion)return;account.handle=mine.handle||null;account.handleNextChange=mine.nextChangeAt||null;}
  catch{if(epoch!==generation||version!==handleVersion)return;account.handle=(await identity()).handleOf(user)||undefined;}
  inspectCheckpoint();render();
}
function render(){
  globalThis.VoidMenu?.refreshAccount();
  // A background refresh (the account check when the browser tab gets focus back) must not redraw over the Developer tools or Mission Editor: that took the owner from the editor to Pilot account on every tab switch (18 Nov 2026).
  const panel=document.getElementById('dev-balance');if(panel&&!panel.hidden)return;
  if(mode==='dock'&&view==='market')market();
  if(mode==='dock'&&view==='account')accountPage();
}
async function api(path,body,authenticated=true){
  const user=account.user,epoch=generation;
  if(authenticated&&!user)throw new Error('Sign in to continue.');
  const token=authenticated?await user.getIdToken():undefined;
  if(authenticated&&epoch!==generation)throw new Error('Sign in again.');
  try{return await VoidNetwork.request(path,{body,token,scope:authenticated?user.uid+':'+epoch:'public'});}
  catch(error){
    // (21 Nov 2026) a 401 (the sign-in token expired, e.g. after the computer slept): refresh the token once, silently, and ask again; only then report it.
    if(!authenticated||error?.status!==401||epoch!==generation)throw error;
    const fresh=await user.getIdToken(true);if(epoch!==generation)throw new Error('Sign in again.');
    return VoidNetwork.request(path,{body,token:fresh,scope:user.uid+':'+epoch});
  }
}

async function catalog(){
  try{const data=await api('catalog',null,false);account.products=data.products;account.status=data.open===false?'Equipment sales are not open yet. Nothing can be bought or charged.':data.testMode?'TEST STORE · Checkout uses test payments. No real equipment sales yet.':'Permanent equipment · Secure checkout · No subscription';}
  catch{account.products=[];account.status='VOID NETWORK unavailable. Purchases remain locked. Try again shortly.';}
  render();
}
async function refresh(){
  lastRefreshAttempt=Date.now();
  const epoch=generation;
  let data;try{data=await api('account');}catch(error){if(epoch===generation){setOwnedGear([]);saveReady=false;account.profileReady=false;
    if(['unavailable','timeout','network','invalid-response'].includes(error.kind)){
      clearTimeout(serviceRetryTimer);serviceRetryTimer=setTimeout(()=>{if(epoch===generation&&account.user)run(refresh,true);},60000);
    }
  }throw error;}if(epoch!==generation)return;
  clearTimeout(serviceRetryTimer);
  verifiedUntil=Date.now()+300000;clearTimeout(ownershipTimer);ownershipTimer=setTimeout(()=>{setOwnedGear([]);verifiedUntil=0;},300000);
  clearTimeout(refreshTimer);refreshTimer=setTimeout(()=>{if(epoch===generation&&account.user)run(refresh,true);},240000);
  if(data.developer){const identityEpoch=generation;VoidDevTools.identity((path,body)=>{if(identityEpoch!==generation||!account.user)throw new Error('Sign in again.');return api(path,body);},{uid:account.user?.uid||null});}
  account.adminWarFlyingStage=Math.max(account.adminWarFlyingStage||0,data.adminWarFlyingStage||0);
  if(data.revision>=account.revision){account.revision=data.revision;account.cloud=data.save;account.cloudRetired=data.retired===true;account.savedAt=data.savedAt;}
  account.character=data.character||null;account.appearance=data.appearance||null;saveReady=true;account.profileReady=true;setOwnedGear(data.owned);inspectCheckpoint();render();
}
function cloudDescription(){if(account.cloudRetired&&!account.cloud)return 'Your earlier cloud campaign has been retired in the District reset. Save this journey to start a new one.';return account.cloud?`${account.cloud.completed} deliveries · ${account.cloud.credits.toLocaleString()} CR · ${account.cloud.cleared?.length||0}/12 new missions · ${saveTimeLabel(cloudSaveTime(account))}`:'No cloud save yet.';}
function handleField(id,label,action,cta,value=''){
  return `<div class="account-field"><label for="${id}">${label}</label><div class="field-row"><input id="${id}" maxlength="20" autocomplete="off" spellcheck="false" placeholder="Ghost_01" value="${escapeText(value)}" data-enter="${action}">${button(cta,action,false,account.busy)}</div><small>3–20 letters, numbers or underscores. Shared across District games.</small></div>`;
}
function emailField(cta,quiet=false){
  return `<div class="account-field"><label for="vr-email">Email sign-in link</label><div class="field-row"><input id="vr-email" type="email" autocomplete="email" placeholder="you@example.com" data-enter="email-link">${button(cta,'email-link',quiet,account.busy||!firebase)}</div><small>Open the link in this browser to finish. No password, no Google account.</small></div>`;
}
function accountPage(){
  view='account';
  const user=account.user,anonymous=!!user?.isAnonymous,name=account.handle||'Pilot';
  const form = screen.querySelector('[data-account-form]');
  const sameUser = form?.dataset.accountForm === (user?.uid || '');
  const fields = sameUser ? Array.from(form.querySelectorAll('input,select'), field => [field.id, field.value]) : [];
  const focused = sameUser && form.contains(document.activeElement) ? document.activeElement : null;
  const expanded = sameUser && form.querySelector('details')?.open;
  let body;
  if(!user){
    body=`<p class="account-detail">Sign in to use your cloud saves.</p>
      ${emailField('SEND SIGN-IN LINK')}<div class="account-actions">${button('SIGN IN WITH GOOGLE','sign-in',true,account.busy||!firebase)}${!firebase?button('RETRY CONNECTION','auth-retry',true,account.busy):''}</div>
      <details class="account-other"><summary>New player? Register a handle</summary>${handleField('vr-handle','Choose your handle','register-handle','REGISTER HANDLE')}</details>`;
  } else {
    body=`<p class="account-detail">Signed in as <strong>${escapeText(name)}</strong>.</p>`;
    if(account.handle===undefined)body+=`<p class="account-detail">Your handle could not be loaded right now. Try again shortly.</p>`;
    if(account.handle===null)body+=handleField('vr-handle','Choose your public handle','register-handle','CLAIM HANDLE');
    if(anonymous)body+=`<div class="account-warning"><strong>Handle not secured.</strong> It lives only in this browser. Add an email or Google so you can sign in anywhere. Required before buying equipment.</div>${emailField('SECURE WITH EMAIL')}<div class="account-actions">${button('SECURE WITH GOOGLE','secure-google',true,account.busy||!firebase)}</div>`;
    if(account.character)body+=`<div class="manifest"><h2>YOUR CHARACTER</h2><p>${escapeText(name)} · ${escapeText(account.character.gender)} · ${escapeText(account.character.model)}. This account has one character.</p></div>`;
    else if((!anonymous||account.handle)&&saveReady)body+=`<div class="manifest"><h2>CREATE YOUR CHARACTER</h2><p>Choose one existing District look. Hair and clothing are built into these models; more appearance options need compatible assets.</p><label for="vr-character-model">Look</label> <select id="vr-character-model"><option value="female:district-resident">Female · District resident</option><option value="male:district-smuggler">Male · District smuggler</option>${VoidDevTools.authorized?'<option value="male:admin">Admin · multiplayer control planned</option>':''}</select> ${button('CREATE CHARACTER','create-character',false,account.busy)}</div>`;
    body+=`<div class="manifest">${row(latestSaveSource(account)==='local'?'This browser · Latest save':'This browser',state.completed+' deliveries / '+state.credits+' CR · '+saveTimeLabel(state.savedAt))}${row('Cloud save',escapeText(cloudDescription()))}${row('Owned equipment',ownedGear.length+' verified items')}</div><p>Cloud autosave: <strong id="cloud-sync-status">${escapeText(syncStatus)}</strong>. Start New Campaign replaces the local campaign; it never deletes purchases.</p><div class="account-actions">${button('SAVE THIS JOURNEY TO CLOUD','cloud-save-prompt',false,account.busy||!saveReady)}${button('LOAD CLOUD JOURNEY','cloud-load-prompt',true,account.busy||!account.cloud||!saveReady)}${button('REFRESH / RESTORE PURCHASES','account-refresh',true,account.busy)}${button('SIGN OUT','sign-out',true,account.busy)}</div>`;
    if(account.handle)body+=`<details class="account-other"><summary>Change public handle</summary>${handleField('vr-handle-change','New handle','change-handle','CHANGE HANDLE',account.handle)}<small>Handles can be changed once every 30 days. Your progress and purchases are not affected.</small></details>`;
  }
  menuPage('PILOT ACCOUNT','Pilot account',body+`<p class="fine">Cloud saves copy campaign progress only. Paid ownership is checked separately with the server. Your browser save remains available if the account service is offline.</p>`);
  const next = screen.querySelector('.expansion-panel');
  next.dataset.accountForm = user?.uid || '';
  if (expanded && next.querySelector('details')) next.querySelector('details').open = true;
  for (const [id, value] of fields) {
    const field = document.getElementById(id);
    if (field && next.contains(field)) field.value = value;
  }
  if (focused) {
    const target = focused.id ? document.getElementById(focused.id) :
      Array.from(next.querySelectorAll('button,summary')).find(el => focused.matches('summary') ? el.matches('summary') : el.dataset.action === focused.dataset.action);
    target?.focus({preventScroll:true});
    if (target && focused.selectionStart != null) target.setSelectionRange(focused.selectionStart, focused.selectionEnd);
  }
  if(user && latestSaveSource(account)==='cloud') markLatestSave('cloud-load-prompt');
  const back=screen.querySelector('.shop-heading button');if(back){back.dataset.action=accountFromGame?'account-resume':'account-main-menu';back.textContent=accountFromGame?'RETURN TO GAME':'BACK TO MAIN MENU';}
}
// The cloud save / load confirmation pages: their header button returns to the account page (menuPage's own says BACK TO SHIP; a new player has no ship).
function accountBack(){const back=screen.querySelector('.shop-heading button');if(back){back.dataset.action='account';back.textContent='BACK TO ACCOUNT';}}
function fieldValue(id){return screen.querySelector('#'+id)?.value.trim()||'';}
async function afterIdentityChange(){
  if(lastIdentity!==firebase.auth.currentUser)await receiveIdentity(firebase.auth.currentUser);
  account.user=firebase.auth.currentUser;
  loadHandle();
  try{await confirmCheckout();await refresh();}catch(error){render();}
}
async function run(action,quiet=false){
  if(account.busy)return;account.busy=true;render();
  try{await action();}catch(error){if(!quiet)announce(error.message||'Connection unavailable. Please try again.');}
  finally{account.busy=false;render();}
}
function clearCheckout(){pendingCheckout=null;const url=new URL(location.href);url.searchParams.delete('checkout');history.replaceState(null,'',url);}
async function confirmCheckout(){
  if(!pendingCheckout||!account.user)return;
  const epoch=generation;
  const data=await api('checkout/confirm',{session:pendingCheckout});
  if(epoch!==generation)return;
  setOwnedGear(data.owned);
  if(data.status==='paid'){clearCheckout();announce('Payment confirmed. Your equipment is ready to equip.');}
  else if(data.status==='revoked'){clearCheckout();announce('This purchase was refunded or suspended.');}
  else announce('Payment is still processing. Refresh your account in a moment.');
}
function receiveIdentity(user){
  account.authStatus='ready';
  VoidNetwork.report('identity','ready');
  if(lastIdentity===user)return identityWork;
  lastIdentity=user;
  const epoch=++generation;
  resetSync();
  clearTimeout(ownershipTimer);clearTimeout(refreshTimer);clearTimeout(serviceRetryTimer);
  verifiedUntil=0;account.user=user;account.adminWarFlyingStage=0;account.handle=undefined;account.handleNextChange=null;account.profileReady=false;
  VoidDevTools.identity(null,{uid:user?.uid||null});account.cloud=null;account.character=null;account.appearance=null;account.revision=0;saveReady=false;setOwnedGear([]);render();
  if(!user)return identityWork=Promise.resolve();
  loadHandle().catch(()=>{});
  identityWork=(async()=>{try{await confirmCheckout();}catch{}if(epoch===generation)await refresh();})().catch(()=>{});
  return identityWork;
}
function initializeAuth(){
  if(authInitialization)return authInitialization;
  if(account.authStatus!=='ready')account.authStatus='restoring';
  VoidNetwork.report('identity','connecting');
  authInitialization=(async()=>{
    try{
      firebase=await import('../firebase-auth.js');
      if(!unsubscribe)unsubscribe=firebase.onAuthStateChanged(firebase.auth,receiveIdentity,()=>{
        unsubscribe?.();unsubscribe=null;authInitialization=null;account.authStatus='unavailable';VoidNetwork.report('identity','degraded');
      });
      if(firebase.auth.authStateReady){
        await firebase.auth.authStateReady();
        receiveIdentity(firebase.auth.currentUser);
      }
      await firebase.getRedirectResult(firebase.auth);
      try{const done=await (await identity()).completeEmailLink();
        if(done){await afterIdentityChange();announce(done.result==='secured'?'Handle secured. You can now sign in anywhere with your email.':done.result==='switched'?'That email already had an account. You are now signed in to it.':'Signed in with your email link.');}
      }catch(error){announce(error.message);}
    }catch{if(account.authStatus!=='ready'){account.authStatus='unavailable';VoidNetwork.report('identity','degraded');}authInitialization=null;}
    render();
  })();
  return authInitialization;
}

function requestAction(action){
  if(globalThis.VoidSkirmish?.active||globalThis.VoidFlightSkirmish?.active)return;
  if(['play','pause'].includes(mode))return;
  if(action==='account-resume'){accountFromGame=false;resumeMenu();return;}
  if(action==='account-game'&&mode==='walking'){openGameMenu();accountFromGame=true;accountPage();return;}
  if(action==='account'){accountFromGame=!!VoidMenu.returnTo;accountPage();return;}
  if(action==='auth-retry'){run(initializeAuth);return;}
  if(action==='create-character'){const [gender,model]=fieldValue('vr-character-model').split(':');run(async()=>{if(!account.user||(account.user.isAnonymous&&!account.handle))throw new Error('Register a District handle first.');const data=await api('character',{gender,model});account.character=data.character;accountPage();announce('Your character was created for this account.');globalThis.VoidRemotePlayers?.reconnect?.();});return;}
  // Read typed values first: run() redraws the page (busy state) before the action starts.
  if(action==='register-handle'||action==='change-handle'){const handle=fieldValue(action==='register-handle'?'vr-handle':'vr-handle-change');run(async()=>{
    if(!firebase)throw new Error('Account service is still connecting. Try again shortly.');
    const saved=await (await identity()).claimHandle(handle),user=saved.user;
    handleVersion++;account.handle=saved.handle;account.handleNextChange=saved.nextChangeAt||null;
    await afterIdentityChange();account.handle=saved.handle;
    announce(`Handle ${saved.handle} is yours.${user.isAnonymous?' Secure it with an email or Google to keep it on other devices.':''}`);globalThis.VoidRemotePlayers?.reconnect?.();
  });}
  if(action==='email-link'){const typed=fieldValue('vr-email');run(async()=>{
    const email=await (await identity()).sendEmailLink(typed);
    announce(`Sign-in link sent to ${email}. Open it in this browser to finish.`);
  });}
  if(action==='secure-google')run(async()=>{
    const user=await (await identity()).secureWithGoogle();
    if(user){await afterIdentityChange();announce('Handle secured with Google.');}
  });
  if(action==='sign-in')run(async()=>{
    if(!firebase)throw new Error('Google sign-in is still connecting. Try again shortly.');
    // Google's sign-in script can be blocked (privacy tools, some networks); the popup then never opens and Firebase reports nothing for a long while.
    // Only when that script (gapi) has not arrived after 12 s: a player who is slowly choosing an account in an open popup is left alone.
    let slow=null;const stalled=new Promise((_,no)=>{slow=setTimeout(()=>{if(!globalThis.gapi)no(Object.assign(new Error('stalled'),{code:'district/google-stalled'}));},12000);});
    try{await Promise.race([firebase.signInWithPopup(firebase.auth,firebase.provider).finally(()=>clearTimeout(slow)),stalled]);}
    catch(error){
      if(error.code==='district/google-stalled'&&!firebase.auth.currentUser)throw new Error('Google sign-in did not open. A blocker may be stopping Google\'s sign-in script: allow it, or use the email sign-in link instead.');
      if(error.code==='auth/popup-closed-by-user')return;
      if(error.code==='auth/popup-blocked')throw new Error('Allow the Google sign-in popup, then try again.');
      throw new Error('Google sign-in failed. Please try again.');
    }
    // The auth listener can fire while run() is busy; refresh explicitly afterward.
    await receiveIdentity(firebase.auth.currentUser);
  });
  else if(action==='sign-out')run(async()=>{generation++;setOwnedGear([]);await firebase.signOut(firebase.auth);account.user=null;saveReady=false;account.cloud=null;account.character=null;});
  else if(action==='account-refresh')run(async()=>{setOwnedGear([]);await confirmCheckout();await refresh();announce('Account and equipment refreshed.');});
  else if(action?.startsWith('purchase:')){
    if(!account.user){accountPage();return;}
    if(account.user.isAnonymous){accountPage();announce('Secure your handle with an email or Google before buying equipment, so a purchase can never be lost.');return;}
    run(async()=>{await catalog();if(!account.products.some(p=>p.id===action.slice(9)))throw new Error(account.status+' This item is not currently available.');const epoch=generation;const data=await api('checkout',{item:action.slice(9)});if(epoch!==generation)return;
      const target=new URL(data.url);if(target.protocol!=='https:'||target.hostname!=='checkout.stripe.com')throw new Error('Unexpected checkout address.');location.assign(target.href);});
  }
  else if(action==='cloud-save-prompt'&&saveReady){view='save-confirm';menuPage('CLOUD SAVE','Save this <em>journey?</em>',`<p>Local campaign · ${escapeText(saveTimeLabel(state.savedAt))}. Copy this browser’s ${state.completed} deliveries and ${state.credits} credits to your account. ${account.cloud?'This replaces your cloud journey ('+saveTimeLabel(account.savedAt||account.cloud.savedAt)+').':'This creates your first cloud save.'}</p>${button('SAVE TO CLOUD','cloud-save')}${button('CANCEL','account',true)}`);accountBack();}
  else if(action==='cloud-load-prompt'&&account.cloud){view='load-confirm';menuPage('RESTORE JOURNEY','Load your <em>cloud save?</em>',`<p>${escapeText(cloudDescription())}. This replaces the campaign in this browser (${escapeText(saveTimeLabel(state.savedAt))}). Your purchased equipment is unaffected.</p>${button('LOAD CLOUD SAVE','cloud-load')}${button('CANCEL','account',true)}`);accountBack();}
  else if(action==='cloud-save'||(action==='cloud-load'&&account.cloud))run(()=>copyJourney(action));
}
account.request=requestAction;
account.advanceAdminWarFlying=async stage=>{
  const epoch=generation;
  const result=await api('account/admin-warflying',{stage});
  if(epoch!==generation)return false;
  account.adminWarFlyingStage=Math.max(account.adminWarFlyingStage||0,result.stage);
  return result.notify===true;
};
// The Developer tools' SIGN IN bar (21 Nov 2026): a forced token refresh and an account check, without leaving the page; Google's popup only when signed out.
account.reconfirm=async()=>{
  if(account.user){await account.user.getIdToken(true);await refresh();return true;}
  if(!firebase)throw new Error('The sign-in service is still connecting. Try again shortly.');
  await firebase.signInWithPopup(firebase.auth,firebase.provider);await receiveIdentity(firebase.auth.currentUser);await refresh();return true;
};
// First-campaign creation checks the existing account record before offering a
// new look. A failed lookup must never be treated as proof that the slot is empty.
// A handle-only (anonymous) account counts as a full District account once it holds a handle: the save server keeps its character and the hub admits it.
Object.defineProperty(account,'guestOnly',{get(){return !!account.user?.isAnonymous&&!account.handle;}});
account.ensureProfile=async()=>{if(account.user&&!account.profileReady)await refresh();return account.profileReady;};
// Multiplayer setup uses the same authenticated registry and one-character API as the account page.
// Neither method writes a campaign save, inventory, credits, or an existing character.
account.claimMultiplayerHandle=async handle=>{
  if(!account.user)throw new Error('Sign in or register a handle first.');   // a handle-only account may claim its handle here too (the owner, 15 Nov 2026)
  if(account.handle)return account.handle;
  const uid=account.user.uid,user=account.user,mine=await (await identity()).fetchHandle(user);
  if(account.user?.uid!==uid)throw new Error('Account changed. Sign in again.');
  if(mine.handle){handleVersion++;account.handle=mine.handle;account.handleNextChange=mine.nextChangeAt||null;render();return mine.handle;}
  const saved=await (await identity()).claimHandle(handle);
  if(account.user?.uid!==uid)throw new Error('Account changed. Sign in again.');
  handleVersion++;account.handle=saved.handle;account.handleNextChange=saved.nextChangeAt||null;render();return saved.handle;
};
account.completeMultiplayerCharacter=async look=>{
  if(!account.user||(account.user.isAnonymous&&!account.handle))throw new Error('Register a District handle first.');   // the save server keeps a character for a handle account
  const uid=account.user.uid;await refresh();
  if(account.user?.uid!==uid)throw new Error('Account changed. Sign in again.');
  if(account.character)return {character:account.character,created:false};
  const gender=look?.base,model=gender==='female'?'district-resident':gender==='male'?'district-smuggler':null;
  if(!model)throw new Error('Choose a valid character.');
  let data;try{data=await api('character',{gender,model});}
  catch(error){if(error.status===409){await refresh();if(account.character)return {character:account.character,created:false};}throw error;}
  if(account.user?.uid!==uid)throw new Error('Account changed. Sign in again.');
  account.character=data.character;render();return {character:account.character,created:true};
};
screen.addEventListener('click',e=>requestAction(e.target.closest('button')?.dataset.action));
// Enter in a handle or email field triggers its button.
screen.addEventListener('keydown',e=>{const action=e.target.dataset?.enter;if(e.key==='Enter'&&action){e.preventDefault();requestAction(action);}});
if(pendingCheckout==='cancelled'){clearCheckout();announce('Checkout cancelled. No equipment was added.');}
VoidLoading.stage('account','ACCOUNT INITIALIZATION STARTED · OPTIONAL SERVICES CONNECTING');
initializeAuth();
async function restoreSession(){
  if(document.hidden)return;
  await initializeAuth();
  if(!firebase||account.authStatus!=='ready')return;
  if(firebase.auth.currentUser!==lastIdentity){await receiveIdentity(firebase.auth.currentUser);return;}
  if(account.user&&account.handle===undefined)loadHandle().catch(()=>{});
  if(account.user&&Date.now()>verifiedUntil-240000&&Date.now()-lastRefreshAttempt>60000)run(refresh,true);
}
for(const event of ['focus','online','pageshow'])addEventListener(event,restoreSession);
document.addEventListener('visibilitychange',restoreSession);
