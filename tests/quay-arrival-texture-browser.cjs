// Optional cold-entry diagnostic. Run separately, after the steady camera matrix.
const fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
const output=path.resolve(process.env.AUDIT_OUTPUT||path.join(__dirname,'../work/quay-arrival-traces'));
(async()=>{
fs.mkdirSync(output,{recursive:true});const b=await chromium.launch({channel:process.env.EDGE_CHANNEL||'msedge',headless:true,args:['--enable-webgl','--no-proxy-server']});
try{const ctx=await b.newContext({viewport:{width:1280,height:720},deviceScaleFactor:1,serviceWorkers:'block'}),p=await ctx.newPage();p.setDefaultTimeout(180000);
await p.addInitScript(()=>{if(new URLSearchParams(location.search).has('quayProfile'))localStorage.setItem('void-runner-graphics-v1',JSON.stringify({renderer:'babylon',quality:'medium',v:2,chosen:true}));});
await p.addInitScript({path:path.join(__dirname,'quay-arrival-texture-labels.js')});
await p.route(/\/void-runner\/asset-pipeline[.]js(?:[?].*)?$/,async route=>{const response=await route.fetch(),code=await response.text(),needle='const container = await BABYLON.SceneLoader.LoadAssetContainerAsync';if(code.split(needle).length!==2)throw Error('Asset loader changed');await route.fulfill({response,body:code.replace(needle,'window.trackQuayModel?.(id,def.src,prepared); '+needle)});});
await p.goto((process.env.SITE_TEST_URL||'https://thedarknetdistrict.com')+'/void-runner.html?quayProfile=1',{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.VoidStartup?.started);
const version=await p.locator('.build-version').first().textContent();
const data=await p.evaluate(async()=>{
 if(!new URLSearchParams(location.search).has('quayProfile'))throw Error('Missing diagnostic flag');
 state=C.startDistrictCampaign(C.fresh());state.story.flags.podWakePending=false;state.story.flags.districtBadge=true;state.universe.freeTravel=true;state.location='low-quay';state.universe.currentSystem='stale';VoidGraphics.quality='medium';VoidBabylon.setQuality('medium');
 Object.assign(VoidPreparation.limits,{scene:240000,assets:240000,optional:120000});VoidExplorationData.locations['planet-low-quay']??=VoidLowQuay.layout();
 window.trackQuayEngine();const t0=performance.now(),events=[],frames=[],obs=new PerformanceObserver(entries=>{for(const e of entries.getEntries())events.push({event:'longtask',t:e.startTime-t0,ms:e.duration})});obs.observe({entryTypes:['longtask']});
 const restore=[],count={},totals={},peaks={};let raf,last=null,phase='loading';
 function frame(t){if(last!==null)frames.push([t-t0,t-last,phase]);last=t;raf=requestAnimationFrame(frame)}raf=requestAnimationFrame(frame);
 for(const proto of [globalThis.WebGLRenderingContext?.prototype,globalThis.WebGL2RenderingContext?.prototype].filter(Boolean)){
  for(const k of ['compileShader','linkProgram','getProgramParameter','texImage2D','texSubImage2D','compressedTexImage2D','texStorage2D']){
   const original=proto[k];if(typeof original!=='function')continue;const own=Object.hasOwn(proto,k);
   proto[k]=function(...args){const t=performance.now();try{return original.apply(this,args)}finally{const ms=performance.now()-t,key=phase+' '+k;count[key]=(count[key]||0)+1;totals[key]=(totals[key]||0)+ms;peaks[key]=Math.max(ms,peaks[key]||0);
    if(ms>=2||k==='compileShader'||k==='linkProgram')events.push({event:k,t:t-t0,ms,phase,...(k==='texImage2D'&&ms>=8?window.describeQuayTexture(this,args):{})});}};
   restore.push(()=>{if(own)proto[k]=original;else delete proto[k];});
  }
 }
 try{await enterWalking('planet-low-quay',{silent:true,spawn:[-7,1.7,385],yaw:0});const entered=performance.now()-t0;phase='after-entry';await new Promise(r=>setTimeout(r,30000));
 const e=VoidBabylon.scene.getEngine(),g=e._gl;return {adapter:g.getParameter(g.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),entered,events,frames,count,totals,peaks,renderSize:[e.getRenderWidth(),e.getRenderHeight()]};}finally{cancelAnimationFrame(raf);obs.disconnect();while(restore.length)restore.pop()();}
});fs.writeFileSync(path.join(output,'cold-entry-'+Date.now()+'.json'),JSON.stringify({...data,version,browser:b.version()}));console.log('Cold scene entry (ms)',data.entered,data.count,data.peaks);
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1;});
