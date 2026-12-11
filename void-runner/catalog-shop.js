// The store uses the signed-in catalog. A purchase receipt, stock, credits and holdings commit together.
(function(root){
 'use strict';
 let panel=null;
 const receipts=new Map();
 function open(vendor){
  if(panel?.open){panel.focus();return;}
  const game=root.VoidConsumableGame,account=root.VoidAccount,uid=account?.user?.uid;
  const dialog=document.createElement('dialog');panel=dialog;dialog.setAttribute('aria-label',vendor?'Vendor catalog':'Consumable inventory');
  dialog.style.cssText='background:#0a151bcc;color:#d1eeea;border:1px solid #548c98;width:min(540px,90vw);max-height:78vh;overflow:auto;padding:18px';
  document.body.append(dialog);dialog.showModal();
  const title=document.createElement('h3'),summary=document.createElement('p'),content=document.createElement('section'),note=document.createElement('p'),footer=document.createElement('footer');
  // What the shop says back (bought, not enough credits, the server's reasons) stays in view above the list however far it is scrolled.
  const style=document.createElement('style');dialog.classList.add('vr-catalog');
  style.textContent='dialog.vr-catalog>p[role=status]{position:sticky;top:-18px;z-index:1;margin:0 -18px 8px;padding:10px 18px;background:#0a151b;border-bottom:1px solid #548c98;color:#ffd98a}dialog.vr-catalog>p[role=status]:empty{display:none}'
   +'dialog.vr-confirm{--frame-fill:#07131af5;width:min(430px,86vw);padding:22px 24px 18px;color:#d1eeea;font:inherit}dialog.vr-confirm::backdrop{background:#02080cb8}'
   +'dialog.vr-confirm>small{display:block;color:#61eee9;font-size:11px;letter-spacing:.28em;text-transform:uppercase;margin-bottom:12px;padding-bottom:9px;border-bottom:1px solid #38808b66}'
   +'dialog.vr-confirm>h3{margin:0 0 6px;font-size:18px;font-weight:400;color:#f1fbfa}dialog.vr-confirm>p{margin:0;line-height:1.55}dialog.vr-confirm>p.vr-cost{color:#ffd98a;font-size:15px;letter-spacing:.06em}'
   +'dialog.vr-confirm>p.vr-fine{margin-top:14px;padding:9px 11px;border-left:2px solid #d56cba;background:#d56cba14;color:#a9c7c8;font-size:12.5px}'
   +'dialog.vr-confirm>footer{position:static;padding:0;background:none;display:flex;justify-content:flex-end;gap:10px;margin-top:20px}dialog.vr-confirm>footer>button{min-width:104px;padding:8px 16px;letter-spacing:.14em;text-transform:uppercase;cursor:pointer}dialog.vr-confirm>footer>button.vr-yes{color:#ffd98a}';
  note.setAttribute('role','status');dialog.append(style,title,summary,note,content,footer);
  let listing=null,bag=null,tab=vendor?'shop':'bag',busy=false,category='',sort='rarity',bagCategory='';
  const campaign=()=>typeof state==='undefined'?null:state;
  const same=()=>uid&&account?.user?.uid===uid&&dialog.open;
  function action(host,label,fn){const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=fn;host.append(b);return b;}
  const spec=root.VoidConsumableSpec;
  const colors={common:'#b7c1c7',uncommon:'#81c989',rare:'#83bdf4',epic:'#cd9dec',legendary:'#ecc575'};
  function grade(host,it){
   const badge=document.createElement('small');
   badge.textContent=spec.gradeNames[it.rarity]||it.rarity||'';
   badge.style.color=colors[it.rarity]||'inherit';host.append(badge);
  }
  function effectText(d){
   if(!d)return '';
   return [d.onUseHealth?'Restore '+Math.round(d.onUseHealth*100)+'% health':null,d.onUseStamina?'Restore '+Math.round(d.onUseStamina*100)+'% stamina':null,
    ...(d.effects||[]).map(e=>(spec.effects[e.type]?.label||e.type)+' · '+e.duration+' s'),
    ...(d.modifiers||[]).map(m=>(spec.modifiers[m.stat]?.label||m.stat)+' '+(m.amount>0?'+':'')+Math.round(m.amount*100)+'% · '+m.duration+' s')].filter(Boolean).join(' / ');
  }
  function select(host,label,entries,value,onchange){
   const wrap=document.createElement('label'),el=document.createElement('select');wrap.append(label+' ',el);
   for(const [key,name] of entries){const option=new Option(name,key);el.add(option);}
   el.value=value;el.onchange=()=>onchange(el.value);host.append(wrap);
  }
  function inventory(){
   const owned=Object.entries(bag?.owned||{}).map(([id,qty])=>({id,qty,item:bag.items[id]})).filter(v=>v.item&&v.item.kind!=='keycard'&&v.qty>0);
   select(content,'Sort',[['rarity','Rarity'],['name','Name'],['category','Category']],sort,v=>{sort=v;draw();});
   const categories=[...new Set(owned.map(v=>v.item.category))];
   select(content,'Category',[['','All categories'],['consumables','Consumables'],...categories.map(c=>[c,c])],bagCategory,v=>{bagCategory=v;draw();});
   const active=bag?.active||[];
   for(const a of active){const p=document.createElement('p');p.dataset.expires=a.until;p.dataset.product=a.definition.name;content.append(p);}
   updateTimers();
   const sorted=owned.filter(v=>!bagCategory||(bagCategory==='consumables'?v.item.consumable:v.item.category===bagCategory));
   sorted.sort((a,b)=>(sort==='rarity'?spec.rarities.indexOf(b.item.rarity)-spec.rarities.indexOf(a.item.rarity):sort==='category'?a.item.category.localeCompare(b.item.category):0)||a.item.name.localeCompare(b.item.name));
   if(!sorted.length){const p=document.createElement('p');p.textContent='No items in this category.';content.append(p);}
   for(const {id,qty,item} of sorted){
    const row=document.createElement('fieldset'),title=document.createElement('legend'),desc=document.createElement('p'),fx=document.createElement('p');
    title.textContent=(item.icon||'')+' '+item.name+' × '+qty;desc.textContent=[item.manufacturer,item.description].filter(Boolean).join(' · ');fx.textContent=effectText(item.consumable);
    row.append(title);grade(row,item);
    if(item.image){const img=document.createElement('img');img.src='void-runner/'+item.image;img.alt='';img.width=64;img.loading='lazy';row.append(img);}
    row.append(desc,fx);if(item.consumable)action(row,'Use',()=>use(id));content.append(row);
   }
   for(const channel of ['visual','audio'])select(content,channel==='visual'?'Visual effects':'Audio effects',[['0','Off'],['0.35','Low'],['0.65','Medium'],['1','Full']],String(game.preferences[channel]),v=>game.setPreference(channel,Number(v)));
  }
  function updateTimers(){for(const el of content.querySelectorAll('[data-expires]')){const left=Math.max(0,Math.ceil(Number(el.dataset.expires)-game.now()));el.textContent=el.dataset.product+' · '+(left?Math.floor(left/60)+'m '+left%60+'s remaining':'expired');}}
  const timer=setInterval(updateTimers,1000);dialog.addEventListener('close',()=>clearInterval(timer),{once:true});
  /* The game's own question window, in place of the browser's (the owner, 11 Dec 2026: "make this window look better. Same theme as the game"). It opens over the shop
     (a modal of its own, so the shop behind cannot be pressed meanwhile) and answers true (the yes button) or false (the other button, or Esc).
     lines: {kicker, title, cost, fine, yes}; the frame itself is the shared one of panel-theme.css. */
  function ask(lines){
   return new Promise(done=>{
    const box=document.createElement('dialog'),foot=document.createElement('footer');box.classList.add('vr-confirm');box.setAttribute('aria-label',lines.kicker);
    for(const [tag,key] of [['small','kicker'],['h3','title'],['p','cost'],['p','fine']]){if(!lines[key])continue;const el=document.createElement(tag);el.textContent=lines[key];if(tag==='p')el.className='vr-'+key;box.append(el);}
    const answer=v=>{if(!box.open)return;box.close();box.remove();done(v);};
    action(foot,'Cancel',()=>answer(false)).dataset.inputDismiss='1';const yes=action(foot,lines.yes||'Confirm',()=>answer(true));yes.className='vr-yes';
    box.addEventListener('cancel',e=>{e.preventDefault();answer(false);});dialog.addEventListener('close',()=>answer(false),{once:true});
    box.append(foot);document.body.append(box);box.showModal();yes.focus();
   });
  }
  let purchased=false;
  function close(){if(vendor==='npc-patch')root.VoidMarketSocial?.returnHome();if(!purchased)root.VoidNPCServices?.shopEvent?.(vendor,'player-leaves-without-buying');dialog.close();dialog.remove();if(panel===dialog)panel=null;}
  dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
  const fmt=n=>Number.isFinite(n)?n.toLocaleString():'—';
  function receipt(key){
   const k='vr-shop:'+uid+':'+key;let nonce=receipts.get(k);try{nonce||=sessionStorage.getItem(k);}catch{}
   if(!nonce)nonce=crypto.randomUUID();receipts.set(k,nonce);try{sessionStorage.setItem(k,nonce);}catch{}return {nonce,clear(){receipts.delete(k);try{sessionStorage.removeItem(k);}catch{}}};
  }
  async function operation(fn){if(busy)return;busy=true;dialog.setAttribute('aria-busy','true');
   for(const b of dialog.querySelectorAll('button,select,input'))b.disabled=true;
   try{if(!same())throw Error('Sign in with your District account to shop.');await fn();}
   catch(e){if(dialog.open)note.textContent=e.message||'The shop could not complete the request.';}
   finally{busy=false;dialog.removeAttribute('aria-busy');if(dialog.open)draw();}
  }
  let dropped=[],pickupDoor=null;
  async function refresh(){const door=nearbyEntrance();const [inventory,data,drops]=await Promise.all([game.refresh(),vendor?game.request('shop/vendor/'+encodeURIComponent(vendor)):null,door?game.request('keycards/drops/'+encodeURIComponent(door.id)):null]);
   if(same()){bag=inventory;listing=data;dropped=drops?.cards||[];pickupDoor=door?.id;}}
  /* The server sells against the campaign saved to the account (void_runner_items.py purchase: credits and revision must match it). A campaign that is only in
     this browser, or has changed since it was saved, is therefore saved first, as part of buying. Buy used to be switched off until the player found and pressed
     "Save current campaign for shopping" at the top of the list (the owner, 9 Dec 2026: "I couldn't buy any of the consumables from Patch or the vending machines"). */
  const unsaved=()=>!account.cloud||account.cloud.credits!==campaign()?.credits;
  async function upload(){
   const current=campaign();if(!current)throw Error('Start or load a campaign before shopping.');
   const snapshot=JSON.parse(JSON.stringify(current)),v=await game.request('save',{save:snapshot,revision:account.revision});
   if(!same())return false;account.revision=v.revision;account.cloud=snapshot;account.savedAt=v.savedAt;return true;
  }
  async function sync(){
   if(!campaign()||!await ask({kicker:'Account save',title:'Save this browser campaign to your account for shopping?',fine:'This replaces the current cloud campaign.',yes:'Save'}))return;
   if(await upload())note.textContent='Campaign saved.';
  }
  async function buy(entry,qty){
   const current=campaign(),credits=current?.credits;
   if(entry.service&&qty!==1){note.textContent='Choose one service at a time.';return;}
   if(!Number.isInteger(qty)||qty<1||qty>entry.stock||qty>entry.stack){note.textContent='Choose a quantity within the stock and carry limits.';return;}
   const cost=qty*entry.price;
   if(Number.isFinite(credits)&&credits<cost){note.textContent='Not enough credits: '+fmt(cost)+' CR needed, '+fmt(credits)+' CR available.';root.VoidNPCServices?.shopEvent?.(vendor,'insufficient-funds');return;}
   const saving=unsaved()?'Your campaign in this browser is saved to your account first.'+(account.cloud?' This replaces the campaign saved there ('+fmt(account.cloud.credits)+' CR).':''):'';
   if(!await ask({kicker:'Confirm purchase',title:'Buy '+qty+' × '+entry.name+'?',cost:fmt(cost)+' CR'+(Number.isFinite(credits)?' · '+fmt(credits-cost)+' CR left':''),fine:saving,yes:'Buy'}))return;
   if(!dialog.open)return;
   operation(async()=>{
    if(unsaved()&&!await upload())return;
    if(campaign()!==current||current.credits!==credits)throw Error('Your campaign changed while the shop was open. Try again.');
    const revision=account.revision,r=receipt([vendor,entry.item,qty,credits,revision].join('/'));
    let result;try{result=await game.request('shop/purchase',{vendor,item:entry.item,qty,credits,revision,nonce:r.nonce});}
    catch(e){if(e.status>=400&&e.status<500)r.clear();if(e.status===402)root.VoidNPCServices?.shopEvent?.(vendor,'insufficient-funds');throw e;}
    if(!same())return;
    purchased=true;if(!result.duplicate)root.VoidNPCServices?.shopEvent?.(vendor,'successful-purchases');
    if(campaign()===current&&Number.isFinite(current.credits)){
     current.credits=Math.max(0,current.credits+result.credits-credits);if(typeof save==='function')save();
    }
    account.cloud={...account.cloud,credits:result.credits};account.revision=result.revision;r.clear();
    const sound=entry.purchaseSound||listing?.vendor.rules?.sound;if(sound&&/^assets\/audio\/[a-z0-9_/-]+\.(mp3|ogg|wav|m4a)$/i.test(sound)){const a=new Audio('void-runner/'+sound);a.volume=.45;a.play().catch(()=>{});}note.textContent=result.service?entry.name+' started.':'Added to inventory: '+entry.name+' × '+qty;await refresh();if(result.service&&same())close();
   });
  }
  function nearbyEntrance(){
   if(typeof walker==='undefined'||!walker||typeof walkingLocation==='undefined'||walkingLocation?.area!=='street')return null;
   const door=root.VoidApartments?.nearestDoor(walker.x,walker.z,5);
   return door?.quarter===walkingLocation.quarter?door:null;
  }
  function moveCard(card,actionName,fields){
   return operation(async()=>{
    if(root.VoidDevTest?.active)throw Error('Exit the test session before moving a physical keycard.');
    if(fields.door&&fields.door!==nearbyEntrance()?.id)throw Error('Return to this entrance before moving the keycard.');
    if(actionName==='pickup'){
     const position=root.VoidApartments.pickupPosition(walkingLocation,walker,fields.door);
     if(!position)throw Error('Return to the street entrance to pick up this card.');
     fields={...fields,position};
    }
    const r=receipt([actionName,card.id,fields.door||fields.recipient].join('/'));
    await game.request('keycards/move',{action:actionName,card:card.id,nonce:r.nonce,...fields});r.clear();
    await refresh();note.textContent='Keycard inventory updated.';
   });
  }
  function cardRow(card){
   const details=document.createElement('details'),header=document.createElement('summary');
   header.textContent=(card.icon||'')+' '+card.name;details.append(header);
   const line=value=>{const p=document.createElement('p');p.textContent=value;details.append(p);};
   line(card.description);
   const locations=new Set();
   for(const id of card.doors||[]){
    const parts=id.split('/'),door=root.VoidApartments?.door(parts.length===1?id:parts[1]);
    if(door)locations.add(door);
    if(door)line(door.name+' · '+door.quarter+(parts[0]==='interior'?' · '+parts[3]+' · '+parts[4]:parts.length===3?' · Apartment '+root.VoidApartments.slotNumber(Number(parts[2]),door.style):' · Street entrance'));
   }
   for(const door of locations)action(details,'Locate Address · '+door.name,()=>{
    note.textContent=root.VoidDistrictMap?.locateAddress(door.id)?'Waypoint set for '+door.name+'.':'Open the NeoChinatown map to locate this entrance.';
   });
   if(card.notes)line(card.notes);
   if(Number.isInteger(card.gameRemaining))line(card.gameRemaining ? card.gameRemaining+' gameplay minutes remaining' : 'Expired');
   if(Number.isInteger(card.connectedRemaining))line(card.connectedRemaining ? Math.ceil(card.connectedRemaining/60)+' minutes of play remaining' : 'Expired');
   if(card.expires)line('Expires '+new Date(card.expires*1000).toLocaleString());
   if(card.transferable){
    const recipient=document.createElement('input');recipient.setAttribute('aria-label','Recipient account ID');recipient.placeholder='Recipient account ID';
    details.append(recipient);action(details,'Transfer',()=>moveCard(card,'transfer',{recipient:recipient.value.trim()}));
   }
   if(card.droppable){
    const door=nearbyEntrance();
    if(door)action(details,'Drop at '+door.name,()=>moveCard(card,'drop',{door:door.id}));
    else line('Stand beside a street entrance to drop this card.');
   }
   content.append(details);
  }
  function use(id){operation(async()=>{const r=receipt('use/'+id+'/'+bag.owned[id]);let data;
    try{data=await game.request('shop/use',{item:id,nonce:r.nonce});}catch(e){if(e.status>=400&&e.status<500)r.clear();throw e;}
    r.clear();if(!same())return;if(!data.duplicate){root.VoidMarketSocial?.consumed(id);root.VoidZoneRun?.consumeNow(data.definition);if(typeof announce==='function')announce((data.definition?.name||id).toUpperCase()+' ACTIVE · '+effectText(data.definition));}const sound=bag.items[id]?.useSound;if(!data.duplicate&&game.preferences.audio>0&&sound&&/^assets\/audio\/[a-z0-9_/-]+\.(mp3|ogg|wav|m4a)$/i.test(sound)){const a=new Audio('void-runner/'+sound);a.volume=.45*game.preferences.audio;a.play().catch(()=>{});}note.textContent=(data.definition?.name||id)+' used.';await refresh();});}
  function draw(){
   title.textContent=tab==='bag'?'Inventory':listing?.vendor.name||'Vendor catalog';
   summary.textContent=uid?'Available credits · '+fmt(campaign()?.credits):'Sign in with a District account to use this catalog.';
   content.replaceChildren();footer.replaceChildren();action(footer,'Close',close).dataset.inputDismiss='1';
   if(!same())return;
   if(vendor)action(footer,tab==='shop'?'Inventory':'Shop',()=>{tab=tab==='shop'?'bag':'shop';draw();});
   action(footer,'Refresh',()=>operation(refresh));
   if(tab==='bag'){
    if(bag?.service){const service=bag.service,p=document.createElement('p');p.textContent=service.name+' · '+service.definition.participation+' · '+Math.max(0,Math.ceil(service.end-game.now()))+' seconds remaining.';content.append(p);
     if(game.now()>=service.end)action(content,'Complete service',()=>operation(async()=>{await game.request('shop/service/finish',{nonce:service.id});await refresh();}));}
    if(pickupDoor&&nearbyEntrance()?.id===pickupDoor)for(const card of dropped){
     action(content,'Pick up '+card.name,()=>moveCard(card,'pickup',{door:pickupDoor}));
    }
    for(const reward of bag?.cardRewards||[])action(content,'Claim mission reward · '+reward.name,()=>operation(async()=>{
     if(root.VoidDevTest?.active)throw Error('Exit the test session before claiming a reward.');
     await game.request('keycards/reward',{item:reward.id});await refresh();note.textContent='Mission keycard added to inventory.';
    }));
    for(const card of bag?.keycards||[])cardRow(card);
    inventory();
    if(!content.childNodes.length)content.textContent='Inventory is empty.';return;}
   if(!listing)return;
   const options=listing.vendor.rules||{};if(options.color)dialog.style.borderColor=options.color;
   if(options.message){const p=document.createElement('p');p.textContent=options.message;content.append(p);}
   if(unsaved())action(content,'Save current campaign for shopping',()=>operation(sync));
   const cats=[...new Set(listing.entries.map(e=>e.category))],sel=document.createElement('select');sel.setAttribute('aria-label','Product category');
   for(const value of ['',...cats]){const opt=document.createElement('option');opt.value=value;opt.textContent=value||'All categories';sel.append(opt);}sel.value=category;sel.onchange=()=>{category=sel.value;draw();};content.append(sel);
   for(const entry of listing.entries.filter(e=>!category||e.category===category)){
    const row=document.createElement('fieldset'),name=document.createElement('legend'),desc=document.createElement('p'),fx=document.createElement('small'),qty=document.createElement('input');
    name.textContent=(entry.icon||'')+' '+entry.name+' · '+fmt(entry.price)+' CR';desc.textContent=[entry.manufacturer,entry.description,entry.stock+' in stock'].filter(Boolean).join(' · ');grade(row,entry);
    fx.textContent=effectText(entry.definition);
    if(entry.service)desc.append(' · '+entry.service.participation+' · '+entry.service.steps.reduce((n,s)=>n+s.seconds,0)+' seconds');
    if(entry.condition)desc.append(' · '+entry.condition);
    if(entry.image&&/^assets\/[a-z0-9_/-]+\.(png|jpe?g|webp)$/i.test(entry.image)){const img=document.createElement('img');img.src='void-runner/'+entry.image;img.alt=entry.name;img.width=72;img.loading='lazy';row.append(img);}
    qty.type='number';qty.min='1';qty.max=String(Math.min(entry.stock,entry.stack));qty.value='1';qty.setAttribute('aria-label',entry.name+' quantity');row.append(name,desc,fx,document.createElement('br'),qty);
    const b=action(row,'Buy',()=>buy(entry,Number(qty.value)));b.disabled=!!entry.condition||!entry.stock;content.append(row);
   }
   if(!listing.entries.length)content.append('No products on sale.');
  }
  draw();if(same())operation(refresh);
 }
 root.VoidCatalogShop={open};
 const ready=setInterval(()=>{if(!root.VoidInteractions?.register)return;clearInterval(ready);root.VoidInteractions.register('catalog-vendor',({item})=>open(item.vendor));},300);
})(globalThis);
