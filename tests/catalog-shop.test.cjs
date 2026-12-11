/* The vendor window (void-runner/catalog-shop.js): Patch, the kiosks and the vending machines. Buying must work for a signed-in player whose campaign is
   only in this browser, or has changed since it was saved: the owner, 9 Dec 2026, "I couldn't buy any of the consumables from Patch or the vending machines"
   (every Buy button was switched off until a separate save button at the top of the list was found and pressed). Run against a small stand-in page and server. */
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'..','void-runner','catalog-shop.js'),'utf8');

function element(tag){
 const listeners={},el={tagName:tag,children:[],style:{},dataset:{},attributes:{},classList:{add(c){el.className=c;}},disabled:false,value:'',open:false,text:'',
  append(...items){for(const i of items)el.children.push(i);},replaceChildren(){el.children=[];},get childNodes(){return el.children;},
  setAttribute(k,v){el.attributes[k]=v;},removeAttribute(k){delete el.attributes[k];},addEventListener(type,fn){(listeners[type]||=[]).push(fn);},
  showModal(){el.open=true;},close(){el.open=false;for(const fn of listeners.close||[])fn();},remove(){},focus(){},add(o){el.children.push(o);},
  get textContent(){return el.text+el.children.map(c=>typeof c==='string'?c:c.textContent).join('');},set textContent(v){el.text=String(v);el.children=[];},
  all(pick,out=[]){for(const c of el.children)if(typeof c!=='string'){if(pick(c))out.push(c);c.all(pick,out);}return out;},
  querySelectorAll(selector){const tags=selector.split(',');return selector.startsWith('[')?[]:el.all(c=>tags.includes(c.tagName));}};
 return el;
}
// Opens the vendor window for a player with `credits` in this browser and `cloud` credits saved to the account (null: nothing saved).
async function shop({credits=200,cloud=null,answer=true,saveFails=null,entries=null}={}){
 const calls=[],asked=[],dialogs=[],events=[],windows=[];
 const listing={vendor:{id:'npc-patch',name:'Patch',rules:{}},entries:entries||[{item:'guard',name:'Guard patch',price:30,rarity:'common',category:'consumables',stock:10,stack:10},{item:'tonic',name:'Sprint tonic',price:40,rarity:'common',category:'consumables',stock:10,stack:10}]};
 const server={credits:cloud,revision:3};
 const state={credits,completed:0},account={user:{uid:'player'},revision:3,cloud:cloud===null?null:{credits:cloud,completed:0}};
 const game={preferences:{visual:1,audio:1},now:()=>0,refresh:async()=>({owned:{},items:{},active:[]}),
  request:async(route,body)=>{calls.push([route,body&&{...body,save:body.save&&{credits:body.save.credits}}]);
   const fail=(message,status)=>{throw Object.assign(Error(message),{status});};
   if(route.startsWith('shop/vendor/'))return listing;
   if(route==='save'){if(saveFails)fail(saveFails,409);if(body.revision!==server.revision)fail('Another device changed your cloud save.',409);server.credits=body.save.credits;return {revision:++server.revision,savedAt:1};}
   if(route==='shop/purchase'){const e=listing.entries.find(x=>x.item===body.item),cost=e.price*body.qty;   // the rules of void_runner_items.py purchase()
    if(server.credits===null)fail('Save your campaign to your account before shopping.',409);if(server.credits<cost)fail('Not enough saved credits.',402);
    if(body.credits!==server.credits||body.revision!==server.revision)fail('Your saved balance changed. Refresh the shop before buying.',409);
    server.credits-=cost;e.stock-=body.qty;return {duplicate:false,cost,credits:server.credits,revision:++server.revision};}
   return {};}};
 const root={VoidConsumableGame:game,VoidAccount:account,VoidConsumableSpec:{gradeNames:{common:'I · Street Grade'},effects:{},modifiers:{},rarities:['common']},
  VoidInteractions:{register(){}},VoidNPCServices:{shopEvent:(vendor,event)=>events.push(event)},
  // The question is the game's own window (catalog-shop.js ask), opened over the shop: the stand-in player reads it and presses its yes button or Cancel.
  document:{createElement:tag=>{const el=element(tag);if(tag==='dialog'){dialogs.push(el);if(dialogs.length>1)el.showModal=()=>{el.open=true;
    asked.push(el.children.filter(c=>c.tagName==='h3'||c.tagName==='p').map(c=>c.textContent).join('\n\n'));windows.push(el);
    setImmediate(()=>el.all(c=>c.tagName==='button'&&(c.textContent==='Cancel')===!answer)[0].onclick());};}return el;},body:{append(){}}},
  confirm:()=>{throw Error('the browser\'s own confirm window must not be used');},crypto:{randomUUID:()=>'nonce-'+calls.length},state,save(){},
  setInterval:()=>0,clearInterval(){}};
 new Function('globalThis','document','confirm','crypto','state','save','setInterval','clearInterval',source)(root,root.document,root.confirm,root.crypto,state,root.save,root.setInterval,root.clearInterval);
 root.VoidCatalogShop.open('npc-patch');
 const settle=async()=>{for(let i=0;i<20;i++)await new Promise(setImmediate);},dialog=dialogs[0];await settle();
 const buttons=label=>dialog.all(c=>c.tagName==='button'&&c.textContent===label),note=()=>dialog.all(c=>c.attributes.role==='status')[0].textContent;
 return {calls,asked,windows,events,state,account,server,dialog,buttons,note,settle,buy:async(index=1)=>{buttons('Buy')[index].onclick();await settle();}};
}

test('a campaign that is only in this browser can buy: Buy is on, and it saves the campaign first',async()=>{
 const s=await shop({credits:200,cloud:null});
 assert.equal(s.buttons('Buy').length,2);assert(s.buttons('Buy').every(b=>!b.disabled),'Buy is not switched off');
 await s.buy();
 assert.equal(s.asked.length,1,'one question, not two');assert.match(s.asked[0],/^Buy 1 × Sprint tonic\?\n\n40 CR · 160 CR left/);assert.match(s.asked[0],/saved to your account first/);
 assert.deepEqual(s.calls.map(c=>c[0]),['shop/vendor/npc-patch','save','shop/purchase','shop/vendor/npc-patch']);
 assert.deepEqual(s.calls[1][1],{save:{credits:200},revision:3});
 assert.deepEqual({...s.calls[2][1],nonce:undefined,save:undefined},{vendor:'npc-patch',item:'tonic',qty:1,credits:200,revision:4,nonce:undefined,save:undefined});
 assert.equal(s.state.credits,160);assert.equal(s.account.cloud.credits,160);assert.equal(s.server.credits,160);assert.equal(s.account.revision,5);
 assert.equal(s.note(),'Added to inventory: Sprint tonic × 1');assert.deepEqual(s.events,['successful-purchases']);
 await s.buy(0);   // a second purchase: already in step, so it only buys
 assert.equal(s.asked[1],'Buy 1 × Guard patch?\n\n30 CR · 130 CR left');assert.equal(s.calls.filter(c=>c[0]==='save').length,1);assert.equal(s.state.credits,130);
});

test('a campaign that has changed since it was saved can buy, and the question says which saved campaign is replaced',async()=>{
 const s=await shop({credits:200,cloud:500});
 await s.buy();
 assert.match(s.asked[0],/This replaces the campaign saved there \(500 CR\)\./);
 assert.deepEqual(s.calls.map(c=>c[0]),['shop/vendor/npc-patch','save','shop/purchase','shop/vendor/npc-patch']);assert.equal(s.state.credits,160);assert.equal(s.server.credits,160);
});

test('a campaign already saved buys without saving again, and declining the question changes nothing',async()=>{
 const s=await shop({credits:200,cloud:200});
 assert.equal(s.buttons('Save current campaign for shopping').length,0);
 await s.buy();assert.equal(s.asked[0],'Buy 1 × Sprint tonic?\n\n40 CR · 160 CR left');assert.deepEqual(s.calls.map(c=>c[0]),['shop/vendor/npc-patch','shop/purchase','shop/vendor/npc-patch']);
 const no=await shop({credits:200,cloud:null,answer:false});await no.buy();
 assert.deepEqual(no.calls.map(c=>c[0]),['shop/vendor/npc-patch'],'nothing is saved or bought when the player says no');assert.equal(no.state.credits,200);assert.equal(no.account.cloud,null);
});

test('what stops a purchase is said where the player can see it, and nothing is saved for a purchase that cannot happen',async()=>{
 const poor=await shop({credits:25,cloud:null});await poor.buy();
 assert.equal(poor.asked.length,0);assert.deepEqual(poor.calls.map(c=>c[0]),['shop/vendor/npc-patch']);assert.equal(poor.note(),'Not enough credits: 40 CR needed, 25 CR available.');assert.deepEqual(poor.events,['insufficient-funds']);
 const refused=await shop({credits:200,cloud:500,saveFails:'Another device changed your cloud save. Refresh your account before choosing which save to keep.'});await refused.buy();
 assert.deepEqual(refused.calls.map(c=>c[0]),['shop/vendor/npc-patch','save'],'no purchase after a refused save');assert.match(refused.note(),/Another device changed your cloud save/);
 assert.equal(refused.state.credits,200);assert.equal(refused.account.cloud.credits,500);
 // the message sits above the list and stays in view when the list is scrolled
 const order=refused.dialog.children.map(c=>c.attributes.role||c.tagName);assert(order.indexOf('status')<order.indexOf('section'),'message above the list: '+order);
 assert.match(source,/dialog\.vr-catalog>p\[role=status\]\{position:sticky;/);
});

test('Buy is still off for what cannot be sold: sold out, or a sale condition not met',async()=>{
 const s=await shop({credits:200,cloud:null,entries:[{item:'gone',name:'Sold out',price:5,rarity:'common',category:'consumables',stock:0,stack:10},{item:'locked',name:'Members only',price:5,rarity:'common',category:'consumables',stock:4,stack:10,condition:'Members only'},{item:'ok',name:'Open',price:5,rarity:'common',category:'consumables',stock:4,stack:10}]});
 assert.deepEqual(s.buttons('Buy').map(b=>b.disabled),[true,true,false]);
});

test('the question is asked in the game\'s own window, not the browser\'s (the owner, 11 Dec 2026: "make this window look better. Same theme as the game")',async()=>{
 const s=await shop({credits:200,cloud:1000});await s.buy();
 const w=s.windows[0];assert.equal(w.className,'vr-confirm');assert.equal(w.attributes['aria-label'],'Confirm purchase');assert.equal(w.open,false,'closed once answered');
 assert.deepEqual(w.all(c=>c.tagName==='button').map(b=>b.textContent),['Cancel','Buy']);
 assert.match(w.textContent,/This replaces the campaign saved there \(1,000 CR\)\./);
 assert.doesNotMatch(source,/[^.\w]confirm\(/,'no browser confirm window in the shop');assert.match(source,/dialog\.vr-confirm::backdrop/);
});
