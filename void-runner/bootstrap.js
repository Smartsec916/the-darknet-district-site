/* One startup owner. Never render the legacy exterior behind a cinematic interior. */
const VoidStartup=window.VoidStartup={started:false,starts:0,ready:null};
let pendingStartup=null;
function beginStartup(){
 if(pendingStartup)return pendingStartup;
 pendingStartup=(async()=>{
 VoidLoading.stage('data','GAME DATA READY');
 VoidLoading.stage('campaign','CAMPAIGN RESTORED · LOADING ESSENTIAL ART');
 // The menu picture is the painted city (menu-backdrop.js), so only the 3D engine is started here. The old space-station menu scene (about 11 MB of
 // textures and models, thrown away again as soon as the player starts) is built only if that picture is unavailable (live-site audit, 3 Dec 2026).
 if(globalThis.VoidMenuBackdrop?.draw&&typeof VoidBabylon.initialize==='function')await VoidBabylon.initialize();else await VoidBabylon.prepareMenu();
 modernMenuReady=true;
 VoidLoading.stage('art','MODERN ENVIRONMENT READY');
 if(VoidStartup.started)return true;
 // A failed menu must leave Retry usable. Do not publish readiness until it exists.
 title();
 VoidStartup.error=null;
 VoidStartup.started=true;VoidStartup.starts++;
 VoidLoading.stage('ready','READY · OPTIONAL SERVICES CONTINUE IN BACKGROUND');VoidLoading.ready();
 last=performance.now();requestAnimationFrame(loop);
 Promise.resolve().then(()=>globalThis.VoidCache?.warm?.()).catch(e=>console.warn('[VOID cache] Optional warmup skipped',e));
 return true;
})().catch(error=>{console.error('[VOID//RUNNER startup]',error);VoidStartup.error={message:error.message,phase:error.phase||'initialization',asset:error.asset||null};VoidLoading.error('INITIALIZATION FAILED · '+(error.phase?error.phase.toUpperCase()+' · ':'')+error.message+' · Retry when ready.');return false;}).finally(()=>{pendingStartup=null;});
 return pendingStartup;
}
VoidStartup.retry=()=>{if(VoidStartup.started)return VoidStartup.ready;
 if(globalThis.VoidDeviceGate?.failed?.length){location.reload();return true;}
 const button=document.getElementById('init-retry');if(button)button.hidden=true;VoidStartup.error=null;VoidStartup.ready=beginStartup();return VoidStartup.ready;};
VoidStartup.ready=beginStartup();
