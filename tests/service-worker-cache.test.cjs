// The game's service worker keeps models, textures, audio and fonts across deploys (9 Dec 2026, site audit: every deploy used to empty them).
// These tests run void-runner-sw.js against an in-memory Cache Storage and a scripted server, and "deploy" by starting the worker again with a new BUILD.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const ROOT=path.resolve(__dirname,'..'),SOURCE=fs.readFileSync(path.join(ROOT,'void-runner-sw.js'),'utf8'),ENDPOINT=fs.readFileSync(path.join(ROOT,'void-runner/asset-endpoint.js'),'utf8');
const SITE='https://thedarknetdistrict.com',HOST='https://assets.thedarknetdistrict.com',HASH='a'.repeat(64);

class Headers{constructor(init={}){this.map=new Map();for(const [k,v] of init instanceof Headers?init.map:Object.entries(init))this.map.set(String(k).toLowerCase(),String(v));}get(k){return this.map.has(k.toLowerCase())?this.map.get(k.toLowerCase()):null;}has(k){return this.map.has(k.toLowerCase());}}
class Response{constructor(body='',init={}){this.body=body;this.status=init.status??200;this.headers=new Headers(init.headers);this.type=init.type||'basic';this.url=init.url||'';}get ok(){return this.status>=200&&this.status<300;}clone(){return Object.assign(new Response(this.body,{status:this.status,type:this.type,url:this.url}),{headers:this.headers});}}
class Request{constructor(url,init={}){this.url=String(url.url||url);this.method=init.method||'GET';this.mode=init.mode||'cors';this.headers=new Headers(init.headers);}}
const keyOf=request=>String(request.url||request);
function storage(){const all=new Map();const open=name=>{if(!all.has(name))all.set(name,new Map());const m=all.get(name);
 return {match:async r=>m.get(keyOf(r)),put:async(r,response)=>{m.set(keyOf(r),response);},delete:async r=>m.delete(keyOf(r)),keys:async()=>[...m.keys()].map(url=>new Request(url))};};
 return {all,api:{open:async name=>open(name),keys:async()=>[...all.keys()],delete:async name=>all.delete(name)}};}

// One player: a browser profile (its Cache Storage) and the server it talks to. worker(build) is the worker a deploy installs.
function player(){
 const store=storage(),server={files:new Map(),log:[],down:false,failing:false};let clock=Date.parse('2026-12-09T12:00:00Z');
 const fetch=async(input,init={})=>{const url=keyOf(input),headers=new Headers(init.headers||input.headers||{}),file=server.files.get(url);
  if(server.down){server.log.push({url,result:'offline'});throw new TypeError('Failed to fetch');}
  if(server.failing){server.log.push({url,result:503});return new Response('',{status:503,url});}
  if(!file){server.log.push({url,result:404});return new Response('',{status:404,url});}
  if(file.etag&&headers.get('if-none-match')===file.etag){server.log.push({url,result:304});return new Response('',{status:304,url,headers:{etag:file.etag}});}
  server.log.push({url,result:200,bytes:file.body.length,cache:init.cache});
  return new Response(file.body,{url,type:url.startsWith(SITE)?'basic':'cors',headers:file.etag?{etag:file.etag}:{}});};
 const worker=async build=>{const listeners={},posted=[];
  const self={location:new URL(SITE+'/void-runner-sw.js'),addEventListener:(type,fn)=>{listeners[type]=fn;},skipWaiting:async()=>{},clients:{claim:async()=>{}}};
  const context={self,caches:store.api,fetch,Response,Request,Headers,URL,console:{warn(){},info(){}},Date:{now:()=>clock},Promise,Number,String,Array,importScripts:()=>{vm.runInContext(ENDPOINT,context);}};
  context.globalThis=context;vm.createContext(context);
  assert.match(SOURCE,/const BUILD='[^']*';/);vm.runInContext(SOURCE.replace(/const BUILD='[^']*';/,`const BUILD='${build}';`),context);
  self.DarknetAssetEndpoint=context.DarknetAssetEndpoint;
  let pending;listeners.activate({waitUntil:p=>{pending=p;}});await pending;
  const get=async(url,init={})=>{let answer;listeners.fetch({request:new Request(url,init),respondWith:p=>{answer=p;}});return answer===undefined?undefined:await answer;};
  return {get,posted,listeners};};
 return {store,server,worker,tick:days=>{clock+=days*86400000;},took:()=>server.log.splice(0)};
}
const MODEL=SITE+'/void-runner/assets/models/crowd/ava.glb',SCRIPT=SITE+'/void-runner/game.js',REMOTE=HOST+'/sha256/'+HASH+'/pack.vrpak';

test('an unchanged model is not downloaded again after a deploy: one conditional check, no body',async()=>{
 const p=player();p.server.files.set(MODEL,{body:'M'.repeat(5000),etag:'"v1"'});
 const first=await p.worker('build-1');
 assert.equal((await first.get(MODEL)).body.length,5000);assert.deepEqual(p.took().map(x=>x.result),[200]);
 assert.equal((await first.get(MODEL)).body.length,5000);assert.deepEqual(p.took(),[],'the same build serves it without asking');
 const second=await p.worker('build-2');
 assert.equal((await second.get(MODEL)).body.length,5000);assert.deepEqual(p.took().map(x=>x.result),[304],'the new build asks once and gets "unchanged"');
 assert.equal((await second.get(MODEL)).body.length,5000);assert.deepEqual(p.took(),[],'and then serves it without asking');
});

test('a model that changed in the deploy is replaced, never served stale',async()=>{
 const p=player();p.server.files.set(MODEL,{body:'old',etag:'"v1"'});
 await (await p.worker('build-1')).get(MODEL);p.took();
 p.server.files.set(MODEL,{body:'new model',etag:'"v2"'});
 const next=await p.worker('build-2');
 assert.equal((await next.get(MODEL)).body,'new model');assert.deepEqual(p.took().map(x=>x.result),[200]);
 assert.equal((await next.get(MODEL)).body,'new model');assert.deepEqual(p.took(),[]);
 // A file the server gives no validator for cannot be checked cheaply: it is fetched again in full, as before.
 const plain=SITE+'/void-runner/art/sign.png';p.server.files.set(plain,{body:'one'});
 await next.get(plain);p.took();p.server.files.set(plain,{body:'two'});
 assert.equal((await (await p.worker('build-3')).get(plain)).body,'two');
});

test('a file on the asset host is addressed by its own hash, so a deploy costs it nothing at all',async()=>{
 const p=player();p.server.files.set(REMOTE,{body:'P'.repeat(9000),etag:'"r"'});
 await (await p.worker('build-1')).get(REMOTE,{mode:'cors'});assert.deepEqual(p.took().map(x=>x.result),[200]);
 const next=await p.worker('build-2');
 assert.equal((await next.get(REMOTE,{mode:'cors'})).body.length,9000);assert.deepEqual(p.took(),[],'no request at all');
 assert.equal(await next.get(HOST+'/not-a-hash/pack.vrpak',{mode:'cors'}),undefined,'anything else on that host is left to the browser');
});

test('offline or a failing server after a deploy: the held copy is served',async()=>{
 const p=player();p.server.files.set(MODEL,{body:'held',etag:'"v1"'});
 await (await p.worker('build-1')).get(MODEL);p.took();
 p.server.down=true;assert.equal((await (await p.worker('build-2')).get(MODEL)).body,'held');
 p.server.down=false;p.server.failing=true;assert.equal((await (await p.worker('build-3')).get(MODEL)).body,'held');
 p.server.failing=false;p.server.down=true;
 await assert.rejects((await p.worker('build-4')).get(SITE+'/void-runner/assets/models/never-seen.glb'),/Failed to fetch/,'nothing held: the failure is passed on');
});

test('scripts still start fresh with every deploy, and old per-build caches are removed',async()=>{
 const p=player();p.server.files.set(SCRIPT,{body:'v1',etag:'"s1"'});p.store.api.open('void-runner-assets-legacy');await (await p.store.api.open('void-runner-assets-legacy')).put(MODEL,new Response('legacy'));
 const first=await p.worker('build-1');assert.equal((await first.get(SCRIPT)).body,'v1');
 assert(!p.store.all.has('void-runner-assets-legacy'),'the old per-build asset cache is deleted');
 p.server.files.set(SCRIPT,{body:'v2',etag:'"s2"'});
 assert.equal((await first.get(SCRIPT)).body,'v1','within a build the cached script is used');
 const next=await p.worker('build-2');assert.equal((await next.get(SCRIPT)).body,'v2');
 assert.deepEqual([...p.store.all.keys()].filter(k=>k.startsWith('void-runner-core-')),['void-runner-core-build-2']);
 assert.equal(await next.get(SITE+'/api/void-runner/save'),undefined);assert.equal(await next.get(MODEL+'?draft=1'),undefined);assert.equal(await next.get(SITE+'/index.html'),undefined);
});

test('kept files nobody has used for 30 days are dropped; files in use are not',async()=>{
 const p=player(),OLD=SITE+'/void-runner/assets/models/retired.glb';p.server.files.set(MODEL,{body:'used',etag:'"a"'});p.server.files.set(OLD,{body:'retired',etag:'"b"'});
 const first=await p.worker('build-1');await first.get(MODEL);await first.get(OLD);
 p.tick(20);await (await p.worker('build-2')).get(MODEL);
 p.tick(15);await p.worker('build-3');p.took();
 const kept=p.store.all.get('void-runner-kept-v1');
 assert(kept.has(MODEL),'used 15 days ago: kept');assert(!kept.has(OLD),'last used 35 days ago: dropped');
 assert.deepEqual([...p.store.all.get('void-runner-seen-v1').keys()],[MODEL]);
});

test('the worker keeps what other tests and the game rely on',()=>{
 assert.match(SOURCE.split(/\r?\n/)[3],/^const BUILD='\d{4}-\d{2}-\d{2}-[a-z0-9-]+';$/);
 assert.match(SOURCE,/skipWaiting\(\)/);assert.match(SOURCE,/clients\.claim\(\)/);assert.match(SOURCE,/request\.headers\.has\('range'\)/,'range requests (seeking in audio) are left to the browser');
});
