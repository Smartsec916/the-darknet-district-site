/* VOID//RUNNER only. Increment BUILD when deploying changed game files (the Pages build also stamps it with the commit,
   tools/assets/build-pages.cjs, so a deploy always starts a fresh cache). Restored 2026-10-31: a merge on 2026-10-26
   (f6f582e) had reduced this file to its BUILD line, which left the game without its offline cache. */
const BUILD='2026-12-27-npc-industrial-geometry-disposal-retry-1';
importScripts('./void-runner/asset-endpoint.js');
const CORE='void-runner-core-'+BUILD;
// Models, textures, audio and fonts outlive a deploy. KEPT holds their bytes and SEEN notes, per file, the build that last checked it and when it was last
// used. Until 9 Dec 2026 they sat in a per-build cache that every deploy emptied, so each deploy made a returning player fetch them all again (site audit).
const KEPT='void-runner-kept-v1';
const SEEN='void-runner-seen-v1';
const KEEP_DAYS=30;
const PAGE=new URL('./void-runner.html',self.location).pathname;
const GAME=new URL('./void-runner/',self.location).pathname;
const allowed=/\.(?:js|css|png|webp|jpe?g|svg|glb|gltf|vrpak|vrtex|ktx2|wasm|mp3|ogg|wav|woff2?)$/i;
const large=/\.(?:png|webp|jpe?g|svg|glb|gltf|vrpak|vrtex|ktx2|wasm|mp3|ogg|wav|woff2?)$/i;
const cacheable=response=>response?.ok&&response.status!==206&&
  (response.type==='basic'||response.type==='cors'&&
    new URL(response.url).origin===self.DarknetAssetEndpoint.assetOrigin)&&!response.headers.has('set-cookie');

self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  const keys=await caches.keys();
  await Promise.all(keys.filter(key=>key.startsWith('void-runner-core-')||key.startsWith('void-runner-assets-')).filter(key=>key!==CORE).map(key=>caches.delete(key)));
  await self.clients.claim();
  await prune();
})()));

// Kept files nobody has asked for in KEEP_DAYS days are dropped, so files a later build renamed or removed do not pile up on the player's disk.
async function prune(){
  try{
    const bodies=await caches.open(KEPT),seen=await caches.open(SEEN),oldest=Date.now()-KEEP_DAYS*86400000;
    for(const request of await bodies.keys()){
      const note=await seen.match(request),at=Number(note?.headers.get('x-vr-seen'));
      if(!(at>=oldest)){await bodies.delete(request);await seen.delete(request);}
    }
    for(const request of await seen.keys())if(!await bodies.match(request))await seen.delete(request);
  }catch(error){console.warn('[VOID//RUNNER cache] prune skipped',error?.name||error);}
}

async function store(cacheName,request,response){
  if(!cacheable(response))return response;
  try{await (await caches.open(cacheName)).put(request,response.clone());}catch(error){console.warn('[VOID//RUNNER cache] storage unavailable',error?.name||error);}
  return response;
}
// Game files are always checked with the server (a 304 when unchanged), so a copy the browser kept from an
// earlier deploy can never be frozen into this build's cache.
const fresh=request=>request.mode==='navigate'?fetch(request):fetch(request,{cache:'no-cache'});
async function networkThenCache(request,cacheName){
  try{
    const response=await fresh(request);
    if(response.status>=500){const cached=await (await caches.open(cacheName)).match(request);if(cached)return cached;}
    return await store(cacheName,request,response);
  }
  catch(error){const cached=await (await caches.open(cacheName)).match(request);if(cached)return cached;throw error;}
}
async function cacheThenNetwork(request,cacheName){
  const cached=await (await caches.open(cacheName)).match(request);
  if(cached)return cached;
  return networkThenCache(request,cacheName);
}
const note=async request=>{try{await (await caches.open(SEEN)).put(request.url,new Response('',{headers:{'x-vr-build':BUILD,'x-vr-seen':String(Date.now())}}));}catch(error){/* storage unavailable: the file is checked again next time */}};
async function keep(request,response){
  if(!cacheable(response))return response;
  try{await (await caches.open(KEPT)).put(request.url,response.clone());await note(request);}catch(error){console.warn('[VOID//RUNNER cache] storage unavailable',error?.name||error);}
  return response;
}
/* A model, texture, sound or font. Served from KEPT once this build has checked it. The first time a build asks for a file it already holds:
   - a file on the asset host is addressed by the hash of its own bytes, so it can never change: it is served without asking;
   - a file on this site is checked with a conditional request (the server answers 304 with no body when it is unchanged, or sends the new file).
   If the check cannot reach the server, or the server is failing, the held copy is served, as the per-build cache did. */
async function kept(request,immutable){
  let held,checked=false;
  try{
    const [body,seen]=await Promise.all([caches.open(KEPT).then(cache=>cache.match(request.url)),caches.open(SEEN).then(cache=>cache.match(request.url))]);
    held=body;checked=seen?.headers.get('x-vr-build')===BUILD;
  }catch(error){held=undefined;}
  if(held&&(checked||immutable)){if(!checked)await note(request);return held;}
  const etag=held?.headers.get('etag'),modified=held?.headers.get('last-modified');
  if(held&&(etag||modified)){
    try{
      const response=await fetch(request.url,{headers:etag?{'If-None-Match':etag}:{'If-Modified-Since':modified},cache:'no-store',credentials:'same-origin'});
      if(response.status===304){await note(request);return held;}
      if(response.status>=500)return held;
      return await keep(request,response);
    }catch(error){return held;}
  }
  try{
    const response=await (immutable?fetch(request):fresh(request));
    if(response.status>=500&&held)return held;
    return await keep(request,response);
  }catch(error){if(held)return held;throw error;}
}
self.addEventListener('fetch',event=>{
  const request=event.request,url=new URL(request.url);
  if(request.method!=='GET'||url.search||request.headers.has('authorization')||request.headers.has('range'))return;
  if(url.origin!==self.location.origin){
    const {assetOrigin,key}=self.DarknetAssetEndpoint;
    if(url.origin===assetOrigin&&request.mode==='cors'&&
       key.test(url.pathname.slice(1))&&large.test(url.pathname)){
      event.respondWith(kept(request,true));
    }
    return;
  }
  if(url.pathname.startsWith('/api/'))return;
  if(request.mode==='navigate'){
    if(url.pathname===PAGE)event.respondWith(networkThenCache(request,CORE));
    return;
  }
  if(!url.pathname.startsWith(GAME)||!allowed.test(url.pathname))return;
  // Scripts and stylesheets use the build cache, so a deploy always starts them fresh; assets are kept across deploys (see kept).
  // The HTML navigation remains network-first to discover new deployments.
  event.respondWith(large.test(url.pathname)?kept(request,false):cacheThenNetwork(request,CORE));
});

self.addEventListener('message',event=>{
  if(event.data?.type==='VERSION'){event.source?.postMessage({type:'VERSION',build:BUILD,core:CORE,assets:KEPT});return;}
  if(event.data?.type!=='WARM_CORE'||!Array.isArray(event.data.urls))return;
  event.waitUntil((async()=>{
    const urls=event.data.urls.filter(path=>typeof path==='string'&&(path===PAGE||path.startsWith(GAME)&&allowed.test(path)));
    const cache=await caches.open(CORE);
    for(const path of urls){
      try{if(await cache.match(path))continue;await store(CORE,new Request(path),await fetch(path,{cache:'no-cache'}));}
      catch(error){console.warn('[VOID//RUNNER cache] warm skipped',path,error?.message||error);}
    }
    let count=0;for(const path of urls)if(await cache.match(path))count++;
    event.source?.postMessage({type:'CORE_READY',build:BUILD,count,total:urls.length,complete:count===urls.length});
  })());
});
