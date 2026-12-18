/* Character creator and wardrobe (browser only; phones never download this script: it is inert until the device gate releases it).
   One screen serves both uses: first-time creation for a new campaign without a character, and the free, unlimited Wardrobe in the Sleeping Pod room.
   It changes ONLY the saved appearance (character-appearance.js). It never touches location, inventory, credits, missions or equipment.
   The preview is the real character in the real pod room, seen by the game's own camera while the game is paused (mode 'character-creator').          */
(function(root){
 'use strict';
 const A=root.VoidCharacterAppearance,CAT=A.CATALOG,KEEP=['hairColor','clothingColor'];
 const STAGE={x:0,z:64.6,dist:3.05,eye:1.22,side:.85};   // in the hallway, looking toward the Sleeping Pods at the back (the pods moved there on 2026-11-12)   // `side` moves the character out from behind the options panel, to the middle of the free part of the screen   // in the pod room's own coordinates: the camera stands here looking +z (towards the music screen); the character stands `dist` metres ahead
 let lamps=[],open=false,closing=false,ctx=null,char=null,draft=null,original=null,snapshot=null,holder=null,spin=0,auto=true,seq=0,pad=null,raf=0,drag=null,ui=null;
 const uid=()=>root.VoidAccount?.user?.uid||'guest';
 const storage=()=>{try{return root.localStorage;}catch{return null;}};
 // The look saved with the account (once the server feature is on) wins on a new browser or device; otherwise this browser's own copy; otherwise the old character's look.
 const stored=()=>{const server=root.VoidAccount?.appearance;if(server&&A.validate(server))return A.migrate(A.normalize(server));const s=storage();return s?A.load(s,uid(),root.VoidAccount?.character):(c=>c&&A.migrate(c))(A.fromLegacy(root.VoidAccount?.character));};
 // Best effort and silent: while the server feature is off the API answers 404 and nothing happens beyond the local save.
 async function upload(a){try{const u=root.VoidAccount?.user;if(!u||root.VoidAccount.guestOnly||!root.VoidAccount.character||!root.VoidNetwork?.request)return false;
  await root.VoidNetwork.request('character/appearance',{body:a,token:await u.getIdToken(),scope:u.uid+':appearance'});root.VoidAccount.appearance=a;return true;}catch{return false;}}
 // Extras (face mask, eyewear and the like) start OFF (the owner, 15 Nov 2026): a new character, a new body or a new outfit comes without them until the player switches one on.
 const plain=id=>({...A.defaults(id),accessories:[]});
 const current=()=>stored()||plain(A.DEFAULT_LOOK.male);

 const CSS=`#character-creator{position:fixed;inset:0;z-index:60;display:none;pointer-events:none;font-family:ui-monospace,Consolas,monospace;color:#d9fbff}
#character-creator.on{display:block}
#character-creator .cc-panel{pointer-events:auto;position:absolute;left:0;top:0;bottom:0;width:min(440px,100%);overflow:auto;box-sizing:border-box;padding:18px 18px 110px;background:linear-gradient(90deg,#02060c,#02060c 88%,rgba(4,10,18,.92));border-right:1px solid rgba(56,232,255,.25)}
#character-creator h1{margin:0 0 2px;font-size:15px;letter-spacing:.2em;color:#38e8ff}#character-creator p.cc-sub{margin:0 0 14px;font-size:11px;color:#8fb3bd}
#character-creator h2{margin:16px 0 6px;font-size:11px;letter-spacing:.18em;color:#ff3fb4;border-bottom:1px solid rgba(255,63,180,.25);padding-bottom:3px}
#character-creator .cc-row{display:flex;flex-wrap:wrap;gap:6px}
#character-creator button{font:inherit;font-size:11px;letter-spacing:.08em;color:#d9fbff;background:rgba(10,24,34,.9);border:1px solid rgba(56,232,255,.35);padding:8px 10px;cursor:pointer;min-height:34px}
#character-creator select{width:100%;margin-top:6px;padding:8px;background:#071720;color:#9efaf0;border:1px solid #30676f;font:inherit}
#character-creator button:hover,#character-creator button:focus-visible{outline:2px solid #38e8ff;outline-offset:1px;background:rgba(20,50,66,.95)}
#character-creator button[aria-pressed=true]{background:#0f4a52;border-color:#58ffe1;color:#fff;box-shadow:0 0 10px rgba(88,255,225,.35)}
#character-creator button[disabled]{opacity:.38;cursor:not-allowed}
#character-creator .cc-sw{width:40px;height:40px;padding:0;display:grid;place-items:center}
#character-creator .cc-sw span{width:24px;height:24px;border:1px solid #ffffff52;border-radius:50%;pointer-events:none}
#character-creator .cc-sw[aria-pressed=true] span{border-color:white;box-shadow:0 0 0 2px #38e8ff}
#character-creator .cc-note{font-size:10px;color:#8fb3bd;margin:6px 0 0;line-height:1.5}
#character-creator .cc-bar{pointer-events:auto;position:absolute;left:0;bottom:0;width:min(440px,100%);box-sizing:border-box;display:flex;gap:8px;padding:12px 18px;background:rgba(2,6,12,.97);border-top:1px solid rgba(56,232,255,.25)}
#character-creator .cc-bar button{flex:1;min-height:42px;font-size:12px}#character-creator .cc-ok{background:#0f5a52;border-color:#58ffe1}
#character-creator .cc-spin{pointer-events:auto;position:absolute;right:24px;bottom:24px;display:flex;gap:8px}
#character-creator .cc-hint{position:absolute;right:24px;bottom:78px;font-size:10px;color:#8fb3bd;letter-spacing:.1em;text-align:right}
@media(max-width:700px){#character-creator .cc-panel{width:100%;bottom:46%;background:rgba(2,6,12,.94)}#character-creator .cc-bar{width:100%}}`;
 function ensureUi(){
  if(ui)return ui;
  const st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);
  const el=document.createElement('section');el.id='character-creator';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','Character creator');document.body.appendChild(el);
  el.addEventListener('change',e=>{if(e.target.dataset.slot)act(e.target.dataset.slot,e.target.value);});
  el.addEventListener('click',e=>{const b=e.target.closest('[data-cc]');if(b&&!b.disabled)act(b.dataset.cc,b.dataset.v);});
  el.addEventListener('pointerdown',e=>{if(e.target.closest('.cc-panel,.cc-bar,.cc-spin'))return;drag={x:e.clientX};auto=false;el.setPointerCapture?.(e.pointerId);});
  el.addEventListener('pointermove',e=>{if(drag){spin+=(e.clientX-drag.x)*.01;drag.x=e.clientX;}});
  el.addEventListener('pointerup',()=>{drag=null;});
  return ui=el;
 }
 const swatch=(kind,c,sel)=>`<button class="cc-sw" data-cc="${kind}" data-v="${c.id}" aria-pressed="${sel}" aria-label="${c.label}" title="${c.label}"><span style="background-color:${c.hex}"></span></button>`;
 let previewState='loading',framePaused=false;
 // A renderer exception must not dispose the room underneath a pending assembly.
 function pausePreview(){
  if(!open)return false;
  framePaused=true;
  if(!closing)render();
  return true;
 }
 function render(){
  if(!ui)return;const o=A.options(draft),look=CAT.looks[draft.look],keep=ui.querySelector('.cc-panel')?.scrollTop||0,focus=document.activeElement?.dataset?.cc?document.activeElement.dataset.cc+'|'+(document.activeElement.dataset.v||''):null;
  const btn=(k,v,label,sel,en=true,why='')=>`<button data-cc="${k}" data-v="${v}" aria-pressed="${sel}"${en?'':' disabled'}${why?` title="${why}"`:''}>${label}</button>`;
  const models=group=>o.looks.filter(l=>l.group===group&&(!CAT.looks[l.id].street||CAT.looks[l.id].variant==='orig')).map(l=>
   btn('look',l.id,l.label.split(' · ')[0],CAT.looks[l.id].model===look.model)).join('');
  const styles=o.looks.filter(l=>CAT.looks[l.id].model===look.model);
  const layers=(slot,title)=>{
   const ids=o.layers.filter(id=>CAT.accessories[id].slot===slot);
   if(!ids.length)return '';
   const picked=ids.find(id=>draft.accessories.includes(id));
   const source=id=>CAT.accessories[id].source;
   const donors=ids.filter(source);
   const options=donors.map(id=>`<option value="${id}"${picked===id?' selected':''}>${CAT.accessories[id].label}</option>`).join('');
   return `<h2>${title}</h2><div class="cc-row">${btn(slot,'','ORIGINAL',!picked)}${ids.filter(id=>!source(id)).map(id=>btn(slot,id,CAT.accessories[id].label,id===picked)).join('')}</div>
   <select aria-label="${title} from another model" data-slot="${slot}"><option value="" disabled${!donors.includes(picked)?' selected':''}>Choose from all models…</option>${options}</select>`;
  };
  ui.innerHTML=`<div class="cc-panel"><h1>${ctx.context==='first'||ctx.context==='multiplayer-setup'?'CREATE YOUR CHARACTER':'WARDROBE'}</h1><p class="cc-sub">${ctx.context==='first'||ctx.context==='multiplayer-setup'?'You can change all of this later, free, in the Sleeping Pod wardrobe.':'Free and unlimited. Your location, inventory, credits and missions are not affected.'}</p>
  <h2>BODY</h2><div class="cc-row">${Object.entries(CAT.bases).map(([id,b])=>btn('base',id,b.label,draft.base===id)).join('')}</div>
  <p class="cc-note">Your hairstyle and outfit carry over when you switch models. ORIGINAL uses the selected model's own hair or clothes.</p>
  <h2>PLAYER MODELS</h2><div class="cc-row">${models('player')}</div>
  <h2>STREET MODELS</h2><div class="cc-row">${models('street')}</div>
  <h2>CYBERPUNK PRESETS</h2><div class="cc-row cc-cyber">${models('cyber')}</div>
  ${layers('locks','HAIRSTYLE')}${layers('wear','OUTFIT')}
  <h2>STYLE · ${look.label.split(' · ')[0]}</h2>
  <div class="cc-row">${look.street?styles.map(l=>btn('style',l.id,l.label.split(' · ')[1]||'ORIGINAL',draft.look===l.id&&!draft.clothingColor)).join(''):btn('clothingColor','','ORIGINAL',!draft.clothingColor)}</div>
  <p class="cc-note">CUSTOM COLOUR${draft.clothingColor?' · '+CAT.clothingColors.find(c=>c.id===draft.clothingColor).label:''}</p>
  <div class="cc-row">${CAT.clothingColors.map(c=>swatch('clothingColor',c,draft.clothingColor===c.id)).join('')}</div>
  ${o.hairColor===false?'':`<h2>HAIRSTYLE</h2><div class="cc-row">${o.hair.map(h=>btn('hair',h.id,h.label,draft.hair===h.id,h.enabled,h.reason||'')).join('')}</div>
  <h2>HAIR COLOUR</h2><div class="cc-row">${btn('hairColor','','ORIGINAL',draft.hairColor===null)}${CAT.hairColors.map(c=>swatch('hairColor',c,draft.hairColor===c.id)).join('')}</div>`}
  ${o.accessories.filter(a=>!a.gear).length?`<h2>EXTRAS</h2><div class="cc-row">${o.accessories.filter(a=>!a.gear).map(a=>btn('acc',a.id,a.label+(draft.accessories.includes(a.id)?' · ON':' · OFF'),draft.accessories.includes(a.id))).join('')}</div>`:''}
  ${o.accessories.some(a=>a.gear)?`<h2>CYBER GEAR</h2><div class="cc-row">${o.accessories.filter(a=>a.gear).map(a=>btn('acc',a.id,a.label+(draft.accessories.includes(a.id)?' · ON':' · OFF'),draft.accessories.includes(a.id))).join('')}</div><p class="cc-note">Each piece switches on or off on its own. The visor replaces eyewear and the tech collar replaces a collar.</p>`:''}
  <p class="cc-note">Height is standard for each body (${CAT.bases.male.height} m / ${CAT.bases.female.height} m).</p></div>
  <div class="cc-bar">${framePaused||previewState==='error'?'<button data-cc="retry">RETRY PREVIEW</button>':''}<button class="cc-ok" data-cc="confirm"${previewState==='ready'&&char?.ready&&!closing&&!framePaused?'':' disabled'}>SAVE CHARACTER</button><button data-cc="cancel"${closing?' disabled':''}>${ctx.context==='first'?'BACK TO MENU':'CANCEL'}</button></div>
  <div class="cc-spin"><button data-cc="rotl" aria-label="Rotate left">&#9664;</button><button data-cc="auto" aria-pressed="${auto}">SPIN</button><button data-cc="rotr" aria-label="Rotate right">&#9654;</button></div>
  <div class="cc-hint">DRAG TO ROTATE · ARROWS ◀ ▶ · ESC CANCELS</div>`;
  if(framePaused)ui.querySelector('.cc-sub').textContent='Preview paused after a graphics error. Retry the preview or go back. Your selections are still here.';
  else if(previewState==='error')ui.querySelector('.cc-sub').textContent='Character preview could not load. Retry or choose another outfit.';
  const p=ui.querySelector('.cc-panel');p.scrollTop=keep;if(focus){const [k,v]=focus.split('|');[...ui.querySelectorAll('[data-cc]')].find(b=>b.dataset.cc===k&&(b.dataset.v||'')===v)?.focus({preventScroll:true});}
 }
 async function apply(next){
  if(!A.validate(next))return;draft=A.normalize(next);const my=++seq;previewState='loading';render();
  try{
   if(char)await char.set(draft);
   else{
    const model=await root.VoidCharacterAssembler.build(draft,holder,{scene:holder.getScene()});
    if(my!==seq){model.dispose();return;}
    char=model;char.play('idle');
   }
   if(my===seq)previewState=char.ready?'ready':'error';
  }catch(e){if(my===seq){previewState='error';console.warn('[character creator]',e.message);}}
  if(my===seq)render();
 }
 // Cyber gear that replaces an outfit's own piece (visor for eyewear, tech collar for collar): while it is on the native piece is off; the native piece is remembered
 // and put back when the gear goes off, so removing the gear restores the outfit as it was. `taken` is forgotten when the outfit changes.
 const REPLACES={'gear-visor':'eyewear','gear-collar':'collar'};let taken={};
 // after an outfit or body change: which of the new outfit's own default pieces the carried gear replaces (so they come back when the gear goes off)
 const remember=(n,gearOn)=>{taken={};for(const [g,native] of Object.entries(REPLACES))if(gearOn.includes(g)&&n.accessories.includes(native))taken[g]=native;};
 const withoutCovered=(acc)=>acc.filter(x=>!Object.entries(REPLACES).some(([g,n])=>n===x&&acc.includes(g)));
 // What carries over to a new body or outfit: the gear it offers, the hair colour where the new figure takes one, the clothing colour. A street figure (one mesh) has none of the extras.
 const carry=(n,gearOn,d)=>{const street=!!CAT.looks[n.look].street,gear=gearOn.filter(g=>CAT.looks[n.look].accessories[g]);return {...n,accessories:street?d.accessories.filter(id=>CAT.accessories[id]?.slot):withoutCovered([...n.accessories,...gear]),hairColor:street?null:d.hairColor,clothingColor:d.clothingColor};};
 function act(kind,v){
  if(kind==='retry'&&framePaused){
   framePaused=false;
   if(previewState!=='error')return render();
  }
  if(kind==='retry')return apply(draft);
  if(kind==='confirm')return close(true);if(kind==='cancel')return close(false);
  if(kind==='rotl'){spin-=.5;auto=false;return render();}if(kind==='rotr'){spin+=.5;auto=false;return render();}if(kind==='auto'){auto=!auto;return render();}
  const d={...draft,accessories:[...draft.accessories]};
  if(kind==='wear'||kind==='locks'){
   d.accessories=d.accessories.filter(id=>CAT.accessories[id].slot!==kind);
   if(v)d.accessories.push(v);
   return apply(d);
  }
  // changing body or outfit keeps the gear that was chosen (every outfit offers all of it); the new outfit's own default pieces come with it, minus any the gear replaces
  const gearOn=d.accessories.filter(x=>CAT.accessories[x]?.gear);
  if(kind==='base'){if(v===d.base)return;const n=plain(A.DEFAULT_LOOK[v]||Object.keys(CAT.looks).find(id=>CAT.looks[id].base===v&&!CAT.looks[id].retired));remember(n,gearOn);return apply(carry(n,gearOn,d));}
  if(kind==='look'){if(CAT.looks[v].model===CAT.looks[d.look].model)return;const n=plain(v);remember(n,gearOn);return apply(carry(n,gearOn,d));}
  if(kind==='style'){
   if(!CAT.looks[d.look].street||CAT.looks[v]?.model!==CAT.looks[d.look].model)return;
   return apply({...d,look:v,clothingColor:null});
  }
  if(kind==='hair'){d.hair=v;}
  if(kind==='hairColor')d.hairColor=v||null;if(kind==='clothingColor')d.clothingColor=v||null;
  if(kind==='acc'){const i=d.accessories.indexOf(v);if(i>=0){d.accessories.splice(i,1);if(taken[v]&&CAT.looks[d.look].accessories[taken[v]]&&!d.accessories.includes(taken[v]))d.accessories.push(taken[v]);delete taken[v];}else{d.accessories.push(v);for(const [x,y] of Object.entries(REPLACES)){if(v===x){const j=d.accessories.indexOf(y);if(j>=0){d.accessories.splice(j,1);taken[x]=y;}}else if(v===y){const j=d.accessories.indexOf(x);if(j>=0){d.accessories.splice(j,1);delete taken[x];}}}if(v==='hat'&&d.hair!=='native'&&d.hair!=='none'&&!CAT.hair[d.hair].hatOk)d.hair='native';}}
  apply(d);
 }
 const forward=y=>[Math.sin(y),Math.cos(y)];
 async function show(c){
  if(open||typeof walker==='undefined'||!walker)return false;
  const S=root.BABYLON,scene=root.VoidBabylon?.scene;if(!S||!scene||!root.VoidCharacterAssembler)return false;
  open=true;framePaused=false;closing=false;ctx=c||{context:'wardrobe'};ensureUi();
  original=stored()||plain(A.DEFAULT_LOOK.male);draft=A.normalize(original);
  snapshot={mode,walker:{...walker}};
  // The District interior sits in the world rotated half a turn: world = anchor - local. The anchor comes from the known pod exit point.
  const DA=root.VoidDistrictArea,exit=DA?.podExit?.(root.VoidNeoChinatown);if(!exit){open=false;return false;}
  const P=DA.POINT.podExit,cx=exit.spawn[0]+P[0],cz=exit.spawn[2]+P[1],W=(x,z)=>[cx-x,cz-z],floor=exit.spawn[1]-1.68,cam=W(STAGE.x,STAGE.z),ax=STAGE.x+STAGE.side,az=STAGE.z+STAGE.dist,at=W(ax,az);
  mode='character-creator';clearInput?.();walkingKeys?.clear?.();document.exitPointerLock?.();
  Object.assign(walker,{x:cam[0],z:cam[1],y:floor+STAGE.eye,yaw:Math.PI,pitch:0,vx:0,vz:0,eye:STAGE.eye});
  holder=new S.TransformNode('character-creator-stage',scene);holder.position.set(at[0],floor,at[1]);
  // Warm key, inspection strip and a reflected fill. The creator owns all three.
  const k=W(ax+.82,az-1.46),r=W(ax-1,az+.61),f=W(ax-1.18,az-1);
  const key=new S.PointLight('character-creator-key',new S.Vector3(k[0],floor+2.07,k[1]),scene);
  const rim=new S.PointLight('character-creator-rim',new S.Vector3(r[0],floor+1.83,r[1]),scene);
  const fill=new S.PointLight('character-creator-fill',new S.Vector3(f[0],floor+.93,f[1]),scene);
  key.diffuse=new S.Color3(1,.88,.75);key.intensity=8;key.range=4.8;
  rim.diffuse=new S.Color3(1,.57,.29);rim.intensity=3.1;rim.range=2.8;
  fill.diffuse=new S.Color3(.44,.8,1);fill.intensity=3;fill.range=3.5;
  const set=new S.TransformNode('character-creator-set',scene);
  const pipeline=scene.postProcessRenderPipelineManager?.supportedPipelines?.find(p=>p.name==='void-look');
  if(pipeline?.sharpen){
   const sharp=pipeline.sharpen,{edgeAmount,colorAmount}=sharp,{bloomWeight,bloomThreshold}=pipeline;
   sharp.edgeAmount=.13;sharp.colorAmount=.72;pipeline.bloomWeight=.13;pipeline.bloomThreshold=1;
   set.onDisposeObservable.addOnce(()=>{
    sharp.edgeAmount=edgeAmount;sharp.colorAmount=colorAmount;
    pipeline.bloomWeight=bloomWeight;pipeline.bloomThreshold=bloomThreshold;
   });
  }
  // Scenery is optional. Never gate Save or keep a late load alive across a close/reopen.
  const abort=new AbortController(),signal=abort.signal;
  set.onDisposeObservable.addOnce(()=>abort.abort());
  root.VoidAssets.loadContainer({src:'assets/models/district/fitting-bay.glb'},scene,
   {signal,check:()=>signal.throwIfAborted()}).then(bay=>{
    if(signal.aborted){bay.dispose();return;}
    set.onDisposeObservable.addOnce(()=>bay.dispose());
    for(const mesh of bay.meshes){
     mesh.isPickable=false;mesh.checkCollisions=false;
     if(!mesh.parent){
      // Keep the glTF handedness flip, align the cabinet front with the pod aisle.
      mesh.rotationQuaternion=S.Quaternion.Identity();
      mesh.position.set(at[0],floor,at[1]);
     }
    }
    bay.addAllToScene();
   }).catch(error=>{if(!signal.aborted)console.warn('[VOID wardrobe] Preview scenery unavailable',error);});
  lamps=[key,rim,fill];for(const l of lamps){scene.lights.splice(scene.lights.indexOf(l),1);scene.lights.unshift(l);}scene.markAllMaterialsAsDirty?.(S.Constants.MATERIAL_LightDirtyFlag);lamps.push(set);
  spin=0;auto=true;ui.classList.add('on');tick();await apply(draft);return true;
 }
 async function close(confirm){
  if(!open||closing||(confirm&&(framePaused||previewState!=='ready')))return;
  let selected=A.normalize(draft),keepSelection=true;
  // A registered account's existing character is authoritative. Check again
  // before writing the first local look so a late account response cannot be overwritten.
  if(confirm&&ctx.context==='first'&&root.VoidAccount?.user&&!root.VoidAccount.guestOnly&&root.VoidAccount.profileReady){
   closing=true;render();const sub=ui.querySelector('.cc-sub');if(sub)sub.textContent='Saving your character…';
   try{const result=await root.VoidAccount.completeMultiplayerCharacter(selected);if(!result.created){keepSelection=false;selected=stored()||(c=>c&&A.migrate(c))(A.fromLegacy(result.character));}}
   catch(error){root.VoidRemotePlayers?.setupError?.(error.message||'Account sync is unavailable. Your character will stay in this browser for solo play.');}
   closing=false;
  }
  if(confirm&&ctx.context==='multiplayer-setup'){
   const selected=A.normalize(draft),owner=uid();
   Promise.resolve().then(()=>{
    if(!root.VoidAccount?.completeMultiplayerCharacter)throw new Error('Account setup is unavailable. Try again shortly.');
    return root.VoidAccount.completeMultiplayerCharacter(selected);
   }).then(async result=>{
    if(uid()!==owner)return;
    if(result.created){const s=storage();if(s)A.save(s,owner,selected);root.VoidCharacterCreator.onChange?.(selected);await upload(selected);}
    root.VoidRemotePlayers?.reconnect?.();
   }).catch(error=>root.VoidRemotePlayers?.setupError?.(error.message||'Character creation is unavailable. Try again.'));
  }else if(confirm){const s=storage();if(keepSelection&&(!s||!A.save(s,uid(),selected))){render();ui.querySelector('.cc-sub').textContent='Browser storage is unavailable. Your character was not saved; try again after enabling site storage.';return;}
   try{if(typeof state!=='undefined'&&state?.story?.flags){state.story.flags.appearanceChosen=true;state.story.flags.appearanceOffered=true;}}catch{}
   if(keepSelection){root.VoidCharacterCreator.onChange?.(selected);upload(selected).then(()=>root.VoidRemotePlayers?.refreshLook?.());}}
  open=false;framePaused=false;cancelAnimationFrame(raf);seq++;char?.dispose();char=null;holder?.dispose();holder=null;{const sc=root.VoidBabylon?.scene;for(const l of lamps)l.dispose();lamps=[];sc?.markAllMaterialsAsDirty?.(root.BABYLON.Constants.MATERIAL_LightDirtyFlag);}ui.classList.remove('on');ui.innerHTML='';
  Object.assign(walker,snapshot.walker);mode=snapshot.mode;
  const done=ctx.onClose;ctx=null;if(confirm&&typeof save==='function')try{save();}catch{}
  if(snapshot.mode==='walking'&&typeof resumeWalking==='function')resumeWalking();
  done?.(confirm,confirm?selected:null);
 }
 function tick(){
  if(!open)return;raf=requestAnimationFrame(tick);
  if(holder){if(auto)spin+=.012;holder.rotation.y=spin;}
  // gamepad: d-pad or left stick moves between buttons, A presses, B cancels, right stick turns the character
  const g=[...(navigator.getGamepads?.()||[])].find(x=>x&&x.connected);
  if(g){const b=i=>!!g.buttons[i]?.pressed,was=pad||{},now={up:b(12)||g.axes[1]<-.6,down:b(13)||g.axes[1]>.6,a:b(0),b:b(1)};
   if(now.up&&!was.up)moveFocus(-1);if(now.down&&!was.down)moveFocus(1);if(now.a&&!was.a)document.activeElement?.click?.();if(now.b&&!was.b)close(false);
   if(Math.abs(g.axes[2])>.2){spin+=g.axes[2]*.04;auto=false;}pad=now;}
 }
 function moveFocus(d){const l=[...ui.querySelectorAll('button:not([disabled])')],i=l.indexOf(document.activeElement);(l[(i+d+l.length)%l.length]||l[0])?.focus();}
 addEventListener('keydown',e=>{
  if(!open)return;
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close(false);}
  else if(e.key==='ArrowLeft'){e.preventDefault();spin-=.15;auto=false;}else if(e.key==='ArrowRight'){e.preventDefault();spin+=.15;auto=false;}
  else if(e.key==='ArrowUp'){e.preventDefault();moveFocus(-1);}else if(e.key==='ArrowDown'){e.preventDefault();moveFocus(1);}
  e.stopPropagation();
 },true);

 // The game is paused while the creator is open: draw and update treat it exactly like waking in the pod (a still room, no movement).
 const asPod=fn=>function(){if(mode!=='character-creator')return fn.apply(this,arguments);mode='pod-waking';try{return fn.apply(this,arguments);}finally{if(mode==='pod-waking')mode='character-creator';}};
 if(typeof draw==='function')draw=asPod(draw);if(typeof update==='function')update=asPod(update);

 if(root.VoidInteractions)root.VoidInteractions.register('district-wardrobe',()=>{show({context:'wardrobe'});});
 root.VoidCharacterCreator={open:c=>show(c),close,pausePreview,get framePaused(){return framePaused;},get isOpen(){return open;},stored,current,onChange:null,STAGE};
})(globalThis);
