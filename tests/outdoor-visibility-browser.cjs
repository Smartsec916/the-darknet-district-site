const fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
// Usage: node tests/outdoor-visibility-browser.cjs <output-directory>
// SITE_TEST_URL selects a staged build. OUTDOOR_LOCAL_SCRIPTS previews comma-separated game scripts against that site's assets.
// OUTDOOR_PRESET, OUTDOOR_CITY or OUTDOOR_VIEW limits the run. OUTDOOR_COMPARE=1 adds paired Low Quay trials and V1 captures.
// OUTDOOR_VISUAL_ONLY=1 runs just those visual checks. EDGE_CHANNEL selects an installed Chromium channel.
if(!process.argv[2])throw Error('Provide an output directory for the screenshots and data.');
const dir=path.resolve(process.argv[2]),base=process.env.SITE_TEST_URL||'https://thedarknetdistrict.com',file=path.join(dir,'measurements.json');
fs.mkdirSync(dir,{recursive:true});
const views=[
 ['neo','Old Town alley',126.9,-59.3,-Math.PI/2],['neo','Old Town main street',61,-102,0],
 ['low','Low Quay main walk',-7,385,0],['low','Low Quay food court',13,430,-Math.PI/2],
 ['high','High Quay Central Avenue',0,-112,0],['high','High Quay Freight Exchange',112,0,-Math.PI/2],
 ['neo','The Avenue',69.2,-16.6,Math.PI/2,'avenue'],['low','Low Quay upper walkway',19,448,-2.08],['high','High Quay Civic Square',0,60,Math.PI*.78]
];
function store(r){fs.writeFileSync(file,JSON.stringify(r,null,2));}
(async()=>{
const browser=await chromium.launch({channel:process.env.EDGE_CHANNEL||(process.platform==='win32'?'msedge':undefined),headless:true,args:['--no-proxy-server','--enable-webgl','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
try{
 const out=fs.existsSync(file)?JSON.parse(fs.readFileSync(file)):{rows:[],errors:[]};out.browser=browser.version();
 out.sampleColumns=['intervalMs','requestedDraws','requestedTriangles','activeMeshes','renderSubmissionMs','activeMeshEvaluationMs','gpuQueryMs','sceneMainThreadMs'];
 const visualOnly=!!process.env.OUTDOOR_VISUAL_ONLY;
 for(const quality of visualOnly?['high']:['medium','high']){
  if(process.env.OUTDOOR_PRESET&&process.env.OUTDOOR_PRESET!==quality)continue;
  const ctx=await browser.newContext({viewport:{width:1280,height:720},deviceScaleFactor:1,serviceWorkers:'block'});
  try{
   await ctx.addInitScript(q=>localStorage.setItem('void-runner-graphics-v1',JSON.stringify({renderer:'babylon',quality:q,v:2,chosen:true})),quality);
   const p=await ctx.newPage();p.setDefaultTimeout(120000);
   p.on('pageerror',e=>{out.errors.push(String(e));console.log('page error',String(e))});
   const scripts=(process.env.OUTDOOR_LOCAL_SCRIPTS||'').split(',').filter(Boolean),served=new Set();
   for(const script of scripts){
    if(!/^[\w-]+\.js$/.test(script))throw Error('Expected a game script filename');
    await p.route(url=>url.pathname.endsWith('/'+script),route=>{
     served.add(script);return route.fulfill({path:path.join(__dirname,'../void-runner',script),contentType:'text/javascript',headers:{'access-control-allow-origin':'*'}});
    });
   }
   await p.goto(base+'/void-runner.html',{waitUntil:'domcontentloaded',timeout:120000});
   await p.waitForFunction(()=>window.VoidStartup?.started);console.log('boot',quality);
   for(const script of scripts)if(!served.has(script))throw Error('Local script was not loaded: '+script);
   const version=await p.locator('.build-version').first().textContent();
   if(out.version&&out.version!==version)throw Error('Build changed during audit. Use a separate output directory.');
   out.version=version;
   await p.evaluate(q=>{
    state=C.startDistrictCampaign(C.fresh());state.story.flags.podWakePending=false;state.story.flags.districtBadge=true;
    state.universe.freeTravel=true;VoidGraphics.quality=q;VoidBabylon.setQuality(q);
    Object.assign(VoidPreparation.limits,{scene:240000,assets:240000,optional:120000});
   },quality);
   let previous;
   for(const [id,name,x,z,yaw,quarter='oldtown'] of views){
    if(process.env.OUTDOOR_VIEW&&process.env.OUTDOOR_VIEW!==name)continue;
    if(process.env.OUTDOOR_CITY&&process.env.OUTDOOR_CITY!==id)continue;
    const visual=quality==='high'&&name==='Low Quay upper walkway';
    if(visualOnly&&!visual)continue;
    if(!visualOnly&&out.rows.some(r=>r.quality===quality&&r.name===name))continue;
    console.log('enter',quality,name);
    if(previous!==id+quarter){
     await p.evaluate(async({id,x,z,yaw,quarter})=>{
      delete state.story.flags.area;state.location=id==='neo'?'earth':'low-quay';
      if(id!=='neo')state.universe.currentSystem='stale';
      const scene=id==='neo'?VoidDistrictArea.KEY.street:id==='low'?'planet-low-quay':'high-quay-city';
      if(id==='low')VoidExplorationData.locations[scene]??=VoidLowQuay.layout();
      if(id==='high')VoidExplorationData.locations[scene]??=VoidQuayFreight.layout(scene);
      await enterWalking(scene,{silent:true,...(id==='neo'?{quarter}:{}),spawn:[x,1.7,z],yaw});
      if(mode!=='walking'||!walkingLocation)throw Error('Failed to enter '+scene+' ('+mode+')');
     },{id,x,z,yaw,quarter});
     previous=id+quarter;
    }
    await p.evaluate(({x,z,yaw})=>{if(VoidExplorer.blocked(x,z,walkingLocation))throw Error('Blocked viewpoint '+x+','+z);
     Object.assign(walker,{x,z,yaw,pitch:0});}, {x,z,yaw});
    await p.waitForTimeout(4200);
    const settled=await p.evaluate(async()=>{const until=performance.now()+180000;let quiet=performance.now();while(performance.now()<until){
     if(VoidAssets.pending)quiet=performance.now();if(performance.now()-quiet>2000)return true;await new Promise(r=>setTimeout(r,250));}return false;});
    if(visualOnly){await require('./low-quay-distant-models-visual.cjs')(p,dir);continue;}
    console.log('sampling',name,quality,settled);const data=await p.evaluate(async ({diagnose,compare})=>{
     const s=VoidBabylon.scene,e=s.getEngine(),gl=e._gl,dbg=gl.getExtension('WEBGL_debug_renderer_info'),w=e.getRenderWidth(),h=e.getRenderHeight();
     const si=new BABYLON.SceneInstrumentation(s),ext=gl.getExtension('EXT_disjoint_timer_query_webgl2');
     si.captureActiveMeshesEvaluationTime=true;si.captureRenderTime=true;
     const timer=!!(ext&&gl.createQuery),queries=[];let q=null,gpu=null,start=0;
     const origI=e.drawElementsType,origA=e.drawArraysType;
     let calls=0,tris=0,control='normal';
     // Count the workload requested by the scene, before any temporary diagnostic override.
     function count(mode,n,instances){calls++;const c=instances??1;if(mode===0)tris+=Math.floor(n/3)*c;else if(mode===7||mode===8)tris+=Math.max(0,n-2)*c;}
     e.drawElementsType=function(mode,start,n,instances){count(mode,n,instances);if(control==='skip')return;if(control==='tiny'&&mode===0)arguments[2]=Math.min(3,n);return origI.apply(this,arguments);};
     e.drawArraysType=function(mode,start,n,instances){count(mode,n,instances);if(control==='skip')return;if(control==='tiny'&&mode===0)arguments[2]=Math.min(3,n);return origA.apply(this,arguments);};
     const begin=s.onBeforeAnimationsObservable.add(()=>{calls=0;tris=0;start=performance.now();gpu=null;
      if(timer){while(queries.length&&gl.getQueryParameter(queries[0],gl.QUERY_RESULT_AVAILABLE)){const v=queries.shift();if(!gl.getParameter(ext.GPU_DISJOINT_EXT))gpu=gl.getQueryParameter(v,gl.QUERY_RESULT)/1e6;gl.deleteQuery(v);}
       if(queries.length<12&&!gl.getQuery(ext.TIME_ELAPSED_EXT,gl.CURRENT_QUERY)){q=gl.createQuery();gl.beginQuery(ext.TIME_ELAPSED_EXT,q);}}
     });const end=s.onAfterRenderObservable.add(()=>{if(q){gl.endQuery(ext.TIME_ELAPSED_EXT);queries.push(q);q=null;}});
     const result={renderer:dbg?gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),timer,target:[w,h],far:s.activeCamera.maxZ,fog:s.fogDensity,fogMode:s.fogMode,
      location:walkingLocation.id,quality:VoidGraphics.quality,eye:[walker.x,walker.y,walker.z,walker.yaw,walker.pitch],passes:[]};
     async function sample(label){
      let prev=0,t0=0,warm=0;const samples=[];let applied;
      await new Promise(resolve=>{const obs=s.onAfterRenderObservable.add(()=>{
       const now=performance.now();if(warm++<15){prev=now;return;}if(!t0)t0=now;
       const a=s.getActiveMeshes().length,rt=si.renderTimeCounter.current,at=si.activeMeshesEvaluationTimeCounter.current;
       samples.push([now-prev,calls,tris,a,rt,at,gpu,now-start]);prev=now;
       if(samples.length>=36&&(now-t0>=3200||samples.length>=240)){applied=[e.getRenderWidth(),e.getRenderHeight()];s.onAfterRenderObservable.remove(obs);resolve();}
      });});
      result.passes.push({label,applied,samples});
     }
     // In a staged Low Quay scene compare the full meshes in place, with the same lights, NPCs and camera.
     const facade=s.meshes.filter(m=>m.name.startsWith('lq-distant-')),frames=s.transformNodes.filter(n=>n.name.startsWith('lq-stall-far-'));
     const keepFacade=facade.map(m=>m.isVisible),keepStalls=frames.map(n=>n.isEnabled(false));
     function fullDetail(on){
      facade.forEach((m,i)=>{m.isVisible=!on&&keepFacade[i];m.parent.isVisible=!m.isVisible;});
      frames.forEach((n,i)=>{n.setEnabled(!on&&keepStalls[i]);s.getTransformNodeByName(n.name.replace('stall-far-','stall-near-')).setEnabled(on||!keepStalls[i]);});
     }
     if(compare){
      if(facade.length!==3||frames.length!==2)throw Error('Missing staged facade or stalls');
      result.distant={facade:keepFacade,stalls:keepStalls};
     }
     try{if(compare){fullDetail(true);await sample('full-detail-1');fullDetail(false);}await sample('normal-1');e.setSize(Math.round(w/2),Math.round(h/2));await sample('quarter-pixels');if(diagnose){control='tiny';await sample('one-triangle-per-triangle-draw');control='skip';await sample('no-draw-submission');control='normal';}e.setSize(w,h);await sample('normal-2');if(compare){fullDetail(true);await sample('full-detail-2');}}
     finally{if(compare)fullDetail(false);e.setSize(w,h);s.onBeforeAnimationsObservable.remove(begin);s.onAfterRenderObservable.remove(end);for(const v of queries)gl.deleteQuery(v);e.drawElementsType=origI;e.drawArraysType=origA;si.dispose();}
     result.pending=VoidAssets.pending;return result;
    },{diagnose:quality==='high'&&['Old Town alley','Low Quay main walk','High Quay Central Avenue'].includes(name),compare:id==='low'&&!!process.env.OUTDOOR_COMPARE});
    const shot=id+'-'+(views.findIndex(v=>v[1]===name)+1)+'-'+quality+'.png';
    await p.screenshot({path:path.join(dir,shot),timeout:90000});
    if(data.quality!==quality)throw Error('Requested quality was not active');
    if(process.env.OUTDOOR_COMPARE&&visual)await require('./low-quay-distant-models-visual.cjs')(p,dir);
    out.rows.push({...data,name,id,quality,settled,shot});store(out);
    console.log('recorded',name,quality,data.renderer,data.passes.map(b=>b.samples.length));
   }
  }finally{await ctx.close();}
 }
}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
