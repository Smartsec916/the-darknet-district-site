// Regressions for the code errors found in the site audit of 9 Dec 2026. Each test fails on the code as it was before the fix.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const ROOT=path.resolve(__dirname,'..'),read=file=>fs.readFileSync(path.join(ROOT,file),'utf8');
const C=require('../void-runner/campaign.js');
const KEY='void-runner-campaign-v1';

test('no game script reads the bare name "root" without declaring it (VR suite choice menu with a gamepad)',()=>{
 // Every script shares one global scope, but nothing defines a global called root: a script that uses it must bind it itself (an IIFE parameter or a declaration).
 const binds=/(?:\b(?:const|let|var)\s+(?:[^;=]*,\s*)?root\b)|(?:function\s*[\w$]*\s*\([^)]*\broot\b[^)]*\))|(?:\(\s*root\s*[,)])|(?:\broot\s*=>)|(?:[,(]\s*root\s*=)/;
 const offenders=fs.readdirSync(path.join(ROOT,'void-runner')).filter(f=>f.endsWith('.js')).filter(f=>{const src=read('void-runner/'+f);return /(?<![\w$.])root\./.test(src)&&!binds.test(src);});
 assert.deepEqual(offenders,[]);
 assert(!/(?<![\w$.])root\./.test(read('void-runner/vr-suite.js')),'vr-suite.js has no root binding, so it must not use one');
});

test('ship damage keeps its own sound through the recovery wrapper (an asteroid hit is not a generic hull hit)',()=>{
 const line=read('void-runner/prologue-integration.js').split(/\r?\n/).find(l=>l.startsWith('const prologueHurt=hurt;'));assert(line,'the recovery wrapper');
 const calls=[],panels=[],ctx={mode:'play',hurt:(...args)=>{calls.push(args);},save(){},panel:(...a)=>{panels.push(a);},button:()=>''};
 vm.runInNewContext(line,ctx);
 ctx.hurt(6,'asteroidImpact');ctx.hurt(3);
 assert.deepEqual(calls,[[6,'asteroidImpact'],[3,undefined]]);assert.equal(panels.length,0);
 ctx.mode='over';ctx.hurt(50,'missile');assert.equal(panels.length,1,'the recovery panel still opens when the ship is lost');
});

test('a campaign the game cannot open is backed up before anything can save over it, and the menu says so',()=>{
 const src=read('void-runner/game.js'),line=src.split('\n').find(l=>l.startsWith('try { const raw = localStorage.getItem(SAVE_KEY)'));assert(line,'startup load line');
 const run=(raw,broken)=>{const store={[KEY]:raw},ctx={C,SAVE_KEY:KEY,state:C.fresh(),hasSave:false,saveAvailable:true,legacyRetired:false,saveUnreadable:false,
  localStorage:{getItem:k=>k in store?store[k]:null,setItem:(k,v)=>{if(broken)throw new Error('quota');store[k]=v;},removeItem:k=>{delete store[k];}}};vm.runInNewContext(line,ctx);return {ctx,store};};
 // A current campaign that names a place this build does not know: what a newer build's save looks like to an older cached one.
 const state=C.startDistrictCampaign(C.fresh());state.location='a-place-from-a-newer-build';const newer=JSON.stringify(state);
 assert.equal(C.restore(newer),null);assert.equal(C.isLegacy(newer),false);
 for(const raw of [newer,'not json']){
  const a=run(raw);
  assert.equal(a.ctx.hasSave,false);assert.equal(a.ctx.legacyRetired,false);assert.equal(a.ctx.saveUnreadable,'kept');assert.equal(a.ctx.saveAvailable,true);
  assert.equal(a.store[KEY],raw,'the slot is left as it was');assert.equal(a.store[KEY+'.unreadable'],raw,'a copy is kept');assert.equal(a.store[KEY+'.retired'],undefined);
  const b=run(raw,true);assert.equal(b.ctx.saveUnreadable,'lost','a copy that cannot be made is reported, not hidden');assert.equal(b.ctx.saveAvailable,true);assert.equal(b.store[KEY],raw);
 }
 const good=JSON.stringify(C.startDistrictCampaign(C.fresh())),ok=run(good);assert.equal(ok.ctx.hasSave,true);assert.equal(ok.ctx.saveUnreadable,false);assert.deepEqual(Object.keys(ok.store),[KEY]);
 // Copies are never overwritten and an identical one is not stored twice.
 const store={},st={getItem:k=>k in store?store[k]:null,setItem:(k,v)=>{store[k]=v;}};
 assert.equal(C.keepUnreadable(st,'k','ONE'),'k.unreadable');assert.equal(C.keepUnreadable(st,'k','TWO'),'k.unreadable.2');assert.equal(C.keepUnreadable(st,'k','ONE'),'k.unreadable');
 assert.deepEqual(store,{'k.unreadable':'ONE','k.unreadable.2':'TWO'});
 assert.throws(()=>C.keepUnreadable({getItem:()=>null,setItem(){}},'k','X'),/did not verify/);
 // The player is told on the main menu, and the notice goes when a new campaign starts.
 const menu=read('void-runner/menu.js');assert(menu.includes("${saveUnreadable?")&&menu.includes('could not be opened')&&menu.includes('A backup copy could not be made.'));
 assert(src.includes('saveUnreadable=false;legacyRetired=false;state=C.fresh();'));
});

function gatePage(scripts){
 const el=tag=>({tagName:tag.toUpperCase(),attrs:{},children:[],style:{},on:{},parent:null,textContent:'',
  setAttribute(k,v){this.attrs[k]=String(v);if(k==='id')this.id=String(v);},getAttribute(k){return k in this.attrs?this.attrs[k]:null;},
  appendChild(c){c.parent=this;this.children.push(c);return c;},remove(){if(this.parent)this.parent.children=this.parent.children.filter(c=>c!==this);},
  addEventListener(t,f){(this.on[t]??=[]).push(f);},get firstChild(){return this.children[0]||null;},getContext(){return {getExtension:()=>null};}});
 const tags=scripts.map(([type,src])=>{const t=el('script');t.setAttribute('type',type);t.setAttribute('src',src);return t;});
 const body=el('body'),listeners=[],written=[],win={reloads:0};
 const find=(node,id)=>{for(const c of node.children){if(c.id===id)return c;const deep=find(c,id);if(deep)return deep;}return null;};
 Object.assign(win,{window:win,navigator:{userAgent:'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0.0.0 Safari/537.36',platform:'Win32',maxTouchPoints:0,hardwareConcurrency:8},
  matchMedia:q=>({matches:q==='(any-pointer: fine)'}),screen:{width:1920,height:1080},sessionStorage:{getItem:()=>null,setItem(){}},location:{reload(){win.reloads++;}},
  addEventListener:(type,fn,capture)=>{listeners.push({type,fn,capture:!!capture});},
  document:{readyState:'loading',documentElement:{classList:{add(){}}},head:el('head'),body,createElement:el,write:html=>{written.push(html);},
   querySelectorAll:sel=>sel.startsWith('script')?tags:[],getElementById:id=>find(body,id)}});
 vm.runInNewContext(read('void-runner/device-gate.js'),win);
 const fire=(type,event)=>{for(const l of listeners.filter(l=>l.type===type))l.fn(event);};
 const scriptError=(src,type='')=>{const t=el('script');t.setAttribute('src',src);t.type=type;fire('error',{target:t});};
 return {win,gate:win.VoidDeviceGate,body,written,listeners,fire,scriptError};
}

test('a game script that fails to download is reported to the player instead of going unnoticed',()=>{
 const p=gatePage([['text/tdd-game','void-runner/loading.js'],['text/tdd-game','void-runner/crowd.js'],['text/tdd-game','void-runner/ad-screens.js'],['text/tdd-game-module','void-runner/account.js']]);
 assert.equal(p.gate.decision.allow,true);assert.equal(p.gate.release(),true);
 assert.equal(p.written.length,4,'every tag is still written, in order');assert(p.written[1].includes('src="void-runner/crowd.js"'));assert(p.written[3].startsWith('<script type="module" '));
 assert(p.listeners.some(l=>l.type==='error'&&l.capture),'script load errors do not bubble, so the listener must capture');
 // Nothing failed: nothing is shown.
 p.fire('load',{});assert.equal(p.body.children.length,0);
 // Errors that are not a missing game file are ignored: a runtime error, the account module (offline play), and a script some feature adds for itself later.
 p.fire('error',{target:p.win});p.scriptError('void-runner/account.js','module');p.scriptError('void-runner/vendor/livekit.js');
 assert.deepEqual([...p.gate.failed],[]);
 // A game file fails while the page is still loading: recorded, then shown when loading finishes.
 p.scriptError('void-runner/crowd.js');p.scriptError('void-runner/crowd.js');
 assert.deepEqual([...p.gate.failed],['void-runner/crowd.js']);assert.equal(p.body.children.length,0);
 p.win.document.readyState='complete';p.fire('load',{});
 const box=p.body.children[0];assert.equal(p.body.children.length,1);assert.equal(box.id,'tdd-missing');assert.equal(box.attrs.role,'alert');
 assert.match(box.children[0].textContent,/^A game file did not load: crowd\.js\. /);
 const [reload,go]=box.children.slice(1);assert.equal(reload.textContent,'RELOAD');assert.equal(go.textContent,'CONTINUE');
 // A second failure updates the same notice rather than stacking another.
 p.scriptError('void-runner/ad-screens.js');assert.equal(p.body.children.length,1);assert.match(box.children[0].textContent,/crowd\.js, ad-screens\.js\./);
 // The player is never locked out: CONTINUE closes it, RELOAD reloads the page.
 reload.on.click[0]();assert.equal(p.win.reloads,1);go.on.click[0]();assert.equal(p.body.children.length,0);
 assert.match(p.gate.missingText(['a.js','b/c.js?v=2','d.js','e.js','f.js']),/a\.js, c\.js, d\.js and 2 more\./);
});

test('a retry is ordered, bounded and reports the original path if it also fails',()=>{
 const p=gatePage([['text/tdd-game','void-runner/menu.js?v=44'],['text/tdd-game-module','void-runner/account.js']]);
 p.win.URL=URL;
 p.win.document.baseURI='https://example.test/play.html';
 p.gate.release();
 assert.match(p.written[0],/retryMissing\(0\)/);
 assert.doesNotMatch(p.written[1],/retryMissing/);
 p.scriptError('void-runner/menu.js?v=44');
 p.gate.retryMissing(0);
 assert.deepEqual([...p.gate.failed],[]);
 assert.match(p.written[2],/menu\.js\?v=44&amp;tdd-retry=1/);
 p.scriptError('https://example.test/void-runner/menu.js?v=44&tdd-retry=1');
 p.gate.retryMissing(0);
 assert.equal(p.written.length,3);
 assert.deepEqual([...p.gate.failed],['void-runner/menu.js?v=44']);
});

test('the save-manifest helper adds new ids and keeps every other section of the manifest',()=>{
 const {manifest}=require('../scripts/sync-void-runner.cjs'),raw=read('void-runner/save-manifest.json'),current=JSON.parse(raw);
 for(const section of ['systems','storyTrees','storyMissions','missionNumbers','retiredMissions'])assert(current[section],section+' is in the manifest');
 const next=manifest(current,C);
 assert.equal(JSON.stringify(next,null,2)+'\n',raw,'running the helper on the repository as it stands changes nothing');
 // New ids are appended; ids already listed (saves depend on them) keep their place and are never dropped, even if the campaign no longer offers them.
 const grown=manifest({...current,missions:['an-old-mission',...current.missions]},{stations:{...C.stations,'new-port':{}},allContracts:[...C.allContracts,{id:'new-run'},{id:'new-chapter',chapter:9}]});
 assert.deepEqual(grown.locations,[...current.locations,'new-port']);assert.deepEqual(grown.missions,['an-old-mission',...current.missions,'new-run','new-chapter']);assert.deepEqual(grown.chapters,[...current.chapters,'new-chapter']);
 for(const section of ['systems','storyTrees','storyMissions','missionNumbers','retiredMissions'])assert.deepEqual(grown[section],current[section]);
 assert.deepEqual(manifest({},{stations:{a:{}},allContracts:[{id:'m'}]}),{locations:['a'],missions:['m'],chapters:[]});
 // The helper only writes files when run as a command, never when loaded.
 assert(read('scripts/sync-void-runner.cjs').includes('if(require.main===module){'));
});
