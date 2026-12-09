/* The image loader for the painted 2D scenes, and the station dock menu. Space, stations and flight are drawn by the 3D renderer (babylon-integration.js);
   the old canvas skies, station pictures and asteroid belt that lived here were removed on 9 Dec 2026. */
const artBase=new URL('art/',document.currentScript.src);
const textureCache=new Map();
function texture(path,lazy=false){
 if(textureCache.has(path)){const cached=textureCache.get(path);if(!lazy)cached.load();return cached;}
 const img=new Image();
 const url=new URL(path,artBase).href;
 img.ready=new Promise(resolve=>{img.onload=()=>{img.loadedAt=performance.now();resolve(true);};img.onerror=()=>{console.warn('[VOID//RUNNER] Asset failed to load: '+url);resolve(false);};});
 img.fetchPriority=path==='vesper-people.png'?'high':'low';
 img.decoding='async';img.load=()=>{if(!img.src)img.src=url;return img.ready;};textureCache.set(path,img);if(!lazy)img.load();return img;
}

// Short station navigation keeps the next action visible.
dock=function(tab='dock'){
 speech=null;scene('');mode='dock';view=tab;clearInput();flightUI(false);hud();
 if(tab==='bar')return barRoom();if(tab==='shop')return shop();
 const port=C.stations[state.location],f=C.flight(state);document.documentElement.style.setProperty('--mint',port.color);
 let actions='',summary='';
 if(state.quest==='legal-offer'||state.quest==='illegal-offer'){summary='Rook is waiting at the bar.';actions=button('GO TO BAR →','bar');}
 else if(state.quest==='return'){summary='Paid. Return to Rook for the next job.';actions=button('RETURN TO MERIDIAN →','launch');}
 else if(f){summary=f.cargo+' → '+C.stations[f.destination].name+(f.enemies?' · RAIDERS REPORTED':'');actions=button('LAUNCH →','launch');}
 else {summary='Repaired and ready.';actions=button('FIND WORK →','bar');}
 if(state.completed>=1)actions+=button('UPGRADES','shop',true);
 if(state.quest==='open')actions+=button('BAR','bar',true);
 panel('DOCKED / HULL REPAIRED',port.name,'<p>'+summary+'</p>',actions);
};
// The scene art contains each character; small name labels are the interaction targets.
// bootstrap.js owns startup after all renderers are registered.
