// Progressive public-site scenery. Flat page styles remain available without WebGL.
(async()=>{
 if(document.querySelector('.depth-bg'))return;
 const assets = new URL('.',document.currentScript.src);
 const site = new URL('../../',assets);
 const published=/* publish:depth */{};
 const file = name => published[name]||new URL(name,assets).href;
 function loadScript(src){
  return new Promise((resolve,reject)=>{
   const script=document.createElement('script');
   script.src=new URL(src,site).href;
   script.onload=resolve;
   script.onerror=()=>reject(new Error('Could not load '+src));
   document.head.append(script);
  });
 }
 const root=document.documentElement, body=document.body;
 const page=/^[/]store-apps[/](index[.]html)?$/.test(location.pathname)?'store-apps':location.pathname.split('/').pop().split('.')[0]||'index';
 const home=page==='index';
 // Vanishing point (u,v), distance to the far wall, in metres.
 const rooms={
  'games-list':[.5,.52,36],'store-first-page':[.53,.53,46],
  'store-apparel':[.48,.54,26],'store-electronics':[.47,.53,27],
  'store-survival':[.54,.52,33],'store-neurohackers':[.52,.5,25],
  'store-apps':[.55,.53,26],'access-granted':[.5,.52,32],
  resources:[.52,.49,43],about:[.5,.49,24],legal_resources:[.5,.49,36],
  curious:[.49,.52,32],osint:[.55,.49,25],'anti-osint':[.53,.52,32],
  leaks:[.47,.52,40],opsec:[.51,.5,41],borderless:[.51,.52,31],
  neurodivergent:[.52,.52,25],biohacking:[.49,.51,29],
  'store-books':[.53,.51,30],'The-Darknet-District-Book':[.5,.5,26]
 };
 // Sign colours from VOID//RUNNER neochinatown.js and district-rooms.js.
 // Group additional rooms by service, with colour confined to trim and controls.
 const signs={
  'games-list':'#ffe066','store-first-page':'#9b7bff','store-apparel':'#9b7bff',
  'store-electronics':'#7ff0ff','store-neurohackers':'#ffb347','store-apps':'#38e8ff',
  'store-survival':'#6cff9e','store-books':'#9b7bff','The-Darknet-District-Book':'#9b7bff',
  'access-granted':'#6cff9e',resources:'#38e8ff',about:'#e8f0ff',legal_resources:'#e8f0ff',
  curious:'#ff5bd0',osint:'#38e8ff','anti-osint':'#9b7bff',leaks:'#ff5b5b',
  opsec:'#6cff9e',borderless:'#ffb347',neurodivergent:'#9b7bff',biohacking:'#6cff9e'
 };
 const room=rooms[page];
 if(room)root.style.setProperty('--room-sign',signs[page]);
 if(!home&&!room)return;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 // Reduced motion stops autonomous animation. Direct inputs work as in the preview.
 const host=document.createElement('div'),style=document.createElement('style');
 host.className='depth-bg';host.setAttribute('aria-hidden','true');
 host.dataset.location=page;
 const level=home?1:.93;
 style.textContent=`
 html.show-depth{background:#02050b!important}
 html.show-depth body,html.show-depth .first-section,html.show-depth [class*="-bg"]{background:transparent!important}
 .depth-bg{position:fixed;inset:0;z-index:-1;overflow:hidden;pointer-events:none;background:#040813;perspective:850px}
 html:not(.show-depth) .depth-bg{display:none}
 .depth-bg:after{content:'';position:absolute;inset:0;background:linear-gradient(#0009,transparent 25%,transparent 70%,#0009),radial-gradient(ellipse at center,transparent 45%,#0006)}
 .depth-bg>canvas,.depth-bg>div{position:absolute;width:100%;height:100%;inset:0;filter:brightness(${level}) ${home?'':'saturate(.74)'}}
 .depth-bg>div{background:center/cover no-repeat;will-change:transform}
 html.only-depth body{visibility:hidden!important}
 html.only-depth .depth-bg>canvas,html.only-depth .depth-bg>div{filter:none}
 html.only-depth .depth-bg:after{opacity:.12}
 `;
 document.head.append(style);root.insertBefore(host,body);
 let active=true,tx=0,ty=0,x=0,y=0,start=performance.now(),last=0,raf=0,draw;
 const image=room?file('room-'+page+'.jpg?v=district'):new URL('attached_assets/epsiloncircle_420_Dark_cyberpunk_cityscape_at_night_glowing_neo_0ca6182c-0ff0-4948-bdfd-a6f406667165.webp',site).href;
 function fallback(){
  host.replaceChildren();
  const shapes=room?['none']:['none','polygon(0 15%,21% 15%,27% 35%,27% 76%,100% 76%,100% 100%,0 100%)','polygon(69% 42%,100% 40%,100% 100%,65% 100%)'];
  const parts=shapes.map(clip=>{const el=document.createElement('div');el.style.backgroundImage='url("'+image+'")';el.style.clipPath=clip;host.append(el);return el});
  draw=(a,b)=>parts.forEach((el,i)=>{el.style.transform='translate3d('+(-a*(room?innerWidth*.044:15+i*24))+'px,'+(b*(room?innerHeight*.045:9+i*12))+'px,'+i*20+'px) scale('+(1.18+zoom*.08)+')'});
  host.dataset.mode='css';
 }
 // Give the scene a foreground scale reference even during WebGL startup.
 const sheet=document.createElement('link');
 sheet.rel='stylesheet';sheet.href=file('view.css')+'?v=tilt1';document.head.append(sheet);
 const portal=document.createElement('div');
 portal.className='district-portal';portal.setAttribute('aria-hidden','true');
 portal.innerHTML='<canvas class="district-rain"></canvas><div class="truss"></div><div class="sill"></div><div class="truss"></div>';
 root.insertBefore(portal,body);
 const rain=portal.querySelector('canvas'),ctx=rain.getContext('2d');
 const particles=Array.from({length:240},()=>[Math.random(),Math.random(),Math.random()]);
 function weather(t,a){
  if(room||reduced.matches){ctx.clearRect(0,0,rain.width,rain.height);return}
  if(rain.width!==innerWidth||rain.height!==innerHeight){rain.width=innerWidth;rain.height=innerHeight}
  const w=rain.width,h=rain.height;
  ctx.clearRect(0,0,w,h);
  ctx.lineWidth=.84;ctx.strokeStyle='rgba(169,225,255,.25)';ctx.beginPath();
  for(const [u,v,d] of particles){
   const py=((v+t*(.44+d*.61))%1)*(h+45)-45;
   const px=u*(w+200)-90-py*.063-a*d*69;
   ctx.moveTo(px,py);ctx.lineTo(px-1.8*d,py+8+24*d);
  }
  ctx.stroke();
 }
 const look=document.createElement('div');
 look.className='district-look';look.setAttribute('role','group');look.setAttribute('aria-label','3D camera controls');
 const icon=d=>'<svg aria-hidden="true" viewBox="0 0 20 20"><path d="'+d+'"/></svg>';
 function control(label,graphic,handler){
  const b=document.createElement('button');
  b.type='button';b.title=label;b.setAttribute('aria-label',label);
  b.innerHTML=graphic;b.onclick=handler;look.append(b);return b;
 }
 let manual=null,paused=false,followingPointer=false,stillTime=0;
 try{paused=sessionStorage.getItem('depth-paused')==='yes'}catch{}
 let wheelOffset=0;
 function lean(value){
  if(tilting&&value===0){neutral=null;tx=ty=wheelOffset=0;queue();return}
  stopTilt();
  if(tracking&&value===0){
   tracking.center=null;tx=ty=forward=0;say('Look straight ahead to re-center.');return;
  }
  stopTracking();
  manual=value===0?null:value;paused=false;tx=ty=wheelOffset=0;followingPointer=false;
  if(reduced.matches){x=value;y=0}
  updatePause();queue();
 }
 control('Lean left',icon('M13 3L6 10l7 7'),()=>lean(-1.16));
 control('Center 3D view','3D VIEW',()=>lean(0));
 control('Lean right',icon('M7 3l7 7-7 7'),()=>lean(1.16));
 const pause=control('Pause motion','',()=>{
  stopTracking();
  stopTilt();
  if(paused){paused=false;manual=null;start=performance.now()-stillTime*1000;queue()}
  else{paused=true;stillTime=(performance.now()-start)/1000}
  updatePause();
 });
 function updatePause(){
  const off=paused;
  try{sessionStorage.setItem('depth-paused',paused?'yes':'no')}catch{}

  root.classList.add('direct-depth');
  pause.title=paused?'Resume motion':'Pause motion';
  pause.setAttribute('aria-label',pause.title);
  pause.innerHTML=icon(off?'M6 3L16 10 6 17Z':'M7 3V17M13 3V17');
 }
  updatePause();
 // Optional tracking is off on every page load and releases the camera on exit.
 let tracking=null,forward=0,zoom=0;
 const notice=document.createElement('div');
 notice.className='depth-notice';notice.setAttribute('role','status');root.append(notice);
 let messageTimer;
 function say(text,ms=4300){
  notice.textContent=text;clearTimeout(messageTimer);
  if(ms)messageTimer=setTimeout(()=>notice.textContent='',ms);
 }
 // Tilt uses only orientation samples. Keep the neutral pose local to this page.
 let tiltButton,tilting=false,neutral=null,tiltTimer,tiltGeneration=0;
 // A browser may already deliver events even when it exposes a permission API.
 function firstPose(e){
  if(!Number.isFinite(e.beta)||!Number.isFinite(e.gamma)||document.hidden||paused||tracking)return;
  startTilt(false,true);
  orient(e);
 }
 function stopTilt(){
  removeEventListener('deviceorientation',firstPose);
  tiltGeneration++;
  clearTimeout(tiltTimer);
  removeEventListener('deviceorientation',orient);
  if(tilting){followingPointer=false;tx=ty=0;queue()}
  tilting=false;neutral=null;
  tiltButton?.setAttribute('aria-pressed','false');
 }
 function orient(e){
  if(!tilting||paused||tracking||!active||document.hidden||
     !Number.isFinite(e.beta)||!Number.isFinite(e.gamma))return;
  clearTimeout(tiltTimer);
  const angle=screen.orientation?.angle??window.orientation??0;
  const rad=angle*Math.PI/180;
  if(!neutral||neutral.angle!==angle)neutral={angle,b:e.beta,g:e.gamma};
  // Crossing vertical can swap the Euler representation by 180 degrees.
  const wrap=d=>(d+540)%360-180;
  let pitch=wrap(e.beta-neutral.b),roll=e.gamma-neutral.g;
  if(Math.abs(roll)>90){
   roll=wrap(e.gamma+180-neutral.g);
   pitch=wrap(180-e.beta-neutral.b);
  }
  const axis=d=>Math.sign(d)*Math.min(1,Math.max(0,Math.abs(d)-.65)/16);
  tx=axis(roll*Math.cos(rad)+pitch*Math.sin(rad));
  ty=axis(pitch*Math.cos(rad)-roll*Math.sin(rad));
  followingPointer=true;manual=null;queue();
 }
 async function startTilt(explicit,receiving=false){
  removeEventListener('deviceorientation',firstPose);
  const id=++tiltGeneration;
  const sensor=window.DeviceOrientationEvent;
  try{
   if(!sensor||!window.isSecureContext)throw Error();
   if(!receiving&&typeof sensor.requestPermission==='function'){
    if(!explicit){
     addEventListener('deviceorientation',firstPose,{passive:true});
     return;
    }
    if(await sensor.requestPermission()!=='granted')throw Error();
   }
   if(id!==tiltGeneration||document.hidden)return;
   stopTracking();
   paused=false;manual=null;tilting=true;neutral=null;
   updatePause();tiltButton.setAttribute('aria-pressed','true');
   addEventListener('deviceorientation',orient,{passive:true});
   if(explicit)say('Hold still to center, then tilt your phone.',2600);
   tiltTimer=setTimeout(()=>{
    stopTilt();
    if(explicit)say('No tilt signal. Scroll to move the view.');
   },4000);
  }catch{
   if(explicit&&id===tiltGeneration)say('Tilt unavailable. Scroll to move the view.');
  }
 }
 if(navigator.maxTouchPoints>0&&window.DeviceOrientationEvent){
  tiltButton=control('Phone tilt','TILT',()=>{
   try{sessionStorage.setItem('depth-tilt',tilting?'off':'on')}catch{}
   if(tilting){stopTilt();say('Tilt off',1400);return}
   startTilt(true);
  });
  tiltButton.className='tilt-control';
  tiltButton.setAttribute('aria-pressed','false');
 }

 const ask=document.createElement('dialog');
 ask.className='depth-opt-in';
 ask.innerHTML='<h2>Head tracking</h2><p>Allow the camera to shift your view as you lean. Video stays on this device. No recording or upload.</p><p>Face the screen to center the view. Tracking stops when you leave this tab or turn it off.</p><form method="dialog"><button value="no">Cancel</button><button value="yes">Enable camera</button></form>';
 body.append(ask);
 const head=control('Head tracking',icon('M2 5h11v10H2zM13 8l5-3v10l-5-3')+'<span>HEAD TRACKING</span>',()=>{
  if(tracking){stopTracking();return}
  stopTilt();ask.returnValue='';ask.showModal();
 });
 head.className='head-control';head.setAttribute('aria-pressed','false');
 ask.addEventListener('close',()=>{if(ask.returnValue==='yes')beginTracking()});
 function stopTracking(text=''){
  const session=tracking;
  if(!session)return;
  tracking=null;
  clearInterval(session.timer);clearTimeout(session.deadline);
  session.video.srcObject?.getTracks().forEach(track=>track.stop());
  session.video.srcObject=null;session.worker?.terminate();
  tx=ty=forward=zoom=0;
  head.setAttribute('aria-pressed','false');
  head.querySelector('span').textContent='HEAD TRACKING';
  say(text);queue();
 }
 async function beginTracking(){
  if(!active||tracking||document.hidden)return;
  if(!navigator.mediaDevices?.getUserMedia||!window.Worker||!window.createImageBitmap){
   say('Camera unavailable here. Open this local link in Edge or Chrome, or use the arrows.');return;
  }
  const video=document.createElement('video');
  video.playsInline=true;video.muted=true;
  followingPointer=false;
  const session=tracking={video,center:null};
  const current=()=>tracking===session;
  head.setAttribute('aria-pressed','true');head.querySelector('span').textContent='STOP CAMERA';
  say('Waiting for camera permission…',0);
  try{
   const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:640},height:{ideal:480}},audio:false});
   if(!current()){stream.getTracks().forEach(t=>t.stop());return}
   video.srcObject=stream;
   const failed=()=>{if(current())stopTracking('Tracking unavailable. Use the pointer or arrows.')};
   stream.getVideoTracks()[0].onended=failed;
   session.deadline=setTimeout(failed,30000);
   say('Starting local head tracking…',0);
   await video.play();
   if(!current())return;
   const worker=session.worker=new Worker(file('tracking-worker.js'));
   worker.onerror=failed;
   let busy=false,seen=0,missing=false;
   worker.onmessage=({data})=>{
    if(!current())return;
    if(data.error){console.warn('Face detector',data.error);failed();return}
    if(data.ready){
     clearTimeout(session.deadline);
     paused=false;manual=null;updatePause();queue();
     say('Look straight ahead to center the view.',0);
     session.timer=setInterval(async()=>{
      if(busy||!current()||video.readyState<2)return;
      busy=true;
      try{
       const bitmap=await createImageBitmap(video);
       if(!current()){bitmap.close();return}
       worker.postMessage({bitmap,time:performance.now()},[bitmap]);
      }catch{failed()}
     },65);
     return;
    }
    busy=false;
    const p=data.point;
    if(!p){
     if(seen&&performance.now()-seen>850&&!missing){
      missing=true;tx=ty=forward=0;say('Face out of view. Look toward the camera.',0);
     }
     return;
    }
    seen=performance.now();
    if(!session.center){session.center=p;say('Centered. Lean left, right or forward.');}
    else if(missing)say('Tracking active.');
    missing=false;
    const c=session.center;
    const axis=value=>Math.max(-1,Math.min(1,value));
    tx=axis((c.u-p.u)*1.94/c.w);
    ty=axis((p.v-c.v)*2.35/c.w);
    forward=axis((p.w/c.w-1)*2.7);
    queue();
   };
   worker.postMessage({start:true});
  }catch(error){
   if(current())stopTracking(error.name==='NotAllowedError'?'Camera permission was denied. Pointer and arrow controls still work.':'Camera unavailable. Try the local link in Edge or Chrome.');
  }
 }
 addEventListener('pagehide',()=>{stopTilt();stopTracking()});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){neutral=null;stopTracking()}});


 const nav=document.querySelector('.district-nav');
 if(!home&&nav)nav.prepend(look);else root.append(look);
 const sign=document.querySelector('.tdd-enter-logo');
 function layers(a,b,t){
  const small=innerWidth<760;
  const put=(node,values)=>{for(const [key,val] of Object.entries(values))node.style.setProperty('--'+key,val)};
  put(portal,{'near-x':-a*(small?26:innerWidth*.059)+'px','near-y':-b*47+'px','sill-y':-b*19+'px'});
  if(sign)put(sign,{
   'sign-x':a*(small?3:8)+'px','sign-y':b*3+'px',
   yaw:a*1.2+'deg',pitch:-.65*b+'deg',
   'type-x':-a*2+'px'
  });
  // Keep reading surfaces stable while the camera idles.
  if(!home){
   const follow=followingPointer||tracking||manual!==null||scrollY>0||wheelOffset!==0;
   const u=follow?a:0,v=follow?b:0;
   put(body,{'card-yaw':u*2.5+'deg','card-pitch':-v*1.5+'deg',
    'card-x':u*(small?2:5)+'px','card-y':v*3+'px',
    'photo-x':u*3+'px','photo-y':v*2+'px'});
  }
  weather(t,a);
 }
 function queue(){if(!raf&&active&&!document.hidden)raf=requestAnimationFrame(move)}
 function move(t){
  raf=0;if(!active||document.hidden)return;
  if(t-last<21){queue();return}
  const dt=Math.min(90,t-last);last=t;
  const elapsed=paused?stillTime:(t-start)/1000;
  const interactive=!tracking&&manual===null;
  const idle=home&&!tilting&&interactive&&!followingPointer&&!reduced.matches;
  const scroll=interactive?(Math.max(0,scrollY)+wheelOffset)/Math.max(innerHeight,1):0;
  // Cross the room on entry, then use the actual input as the primary view.
  const sweep=.73*Math.sin(elapsed*.94)+.98*Math.exp(-elapsed*.65)*Math.cos(elapsed*2.5);
  const clamp=n=>Math.max(-1.22,Math.min(1.22,n));
  // A given cursor position always yields the same perspective, even mid-sweep.
  const mouse=interactive&&followingPointer;
  const pan=mouse?1.34*Math.tanh(tx*1.48):idle?sweep:0;
  const tilt=mouse?1.14*Math.tanh(ty*1.35):idle ? .21*Math.sin(elapsed*1.12):0;
  // Scroll travels sideways, lowers the eye and pushes through the foreground.
  const travel=1-Math.cos(scroll*2.65);
  const a=tracking?tx*1.17:manual??clamp(pan*(1-.18*travel)+.58*Math.sin(scroll*3.5));
  const b=tracking?ty:clamp(tilt*(1-.24*travel)+.46*travel);
  const targetZoom=tracking?forward:.47*travel;
  const f=1-Math.exp(-dt/(mouse?55:tracking?86:115));
  if(!paused){x+=(a-x)*f;y+=(b-y)*f;zoom+=(targetZoom-zoom)*f}
  layers(x,y,elapsed);draw?.(x,y,elapsed);
  if(!paused&&(tracking||idle||(home&&!reduced.matches)||Math.abs(a-x)+Math.abs(b-y)+Math.abs(targetZoom-zoom)>.001))queue();
 }
 function enabled(on){
  if(!on){stopTilt();stopTracking()}
  active=on;root.classList.toggle('show-depth',on);root.classList.remove('only-depth');
  if(on){start=performance.now();queue()}
 }
 addEventListener('pointermove',e=>{
  if(tilting||paused||tracking||e.pointerType==="touch"||(manual!==null&&look.contains(e.target)))return;
  manual=null;followingPointer=true;
  tx=e.clientX/innerWidth*2-1;ty=e.clientY/innerHeight*2-1;queue();
 },{passive:true,capture:true});
 document.addEventListener('pointerleave',()=>{if(!tracking&&!tilting){followingPointer=false;tx=ty=0;queue()}});
 // A short catalog may fit entirely on screen. Give the wheel bounded travel
 // there without extending the document or consuming native scrolling.
 addEventListener('wheel',e=>{
  if(!active||paused||tracking||e.ctrlKey||!e.deltaY||
     document.scrollingElement.scrollHeight>innerHeight)return;
  const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?innerHeight:1);
  const limit=innerHeight*.85;
  wheelOffset=Math.max(-limit,Math.min(limit,wheelOffset+delta));
  manual=null;queue();
 },{passive:true});
 addEventListener('resize',()=>{wheelOffset=0;queue()});
 addEventListener('scroll',()=>{wheelOffset=0;if(!paused)manual=null;queue()},{passive:true});

 addEventListener('keydown',e=>{
  if(e.repeat||e.ctrlKey||e.altKey||e.metaKey||e.target.closest('input,textarea,select,[contenteditable]'))return;
  if(e.code==='KeyB')enabled(!active);
  if(e.code==='KeyH'&&['localhost','127.0.0.1'].includes(location.hostname)){if(!active)enabled(true);root.classList.toggle('only-depth')}
  if(e.code==='Escape')root.classList.remove('only-depth');
 });
 reduced.addEventListener('change',()=>{stopTilt();manual=null;x=y=tx=ty=zoom=0;updatePause();queue()});
 document.addEventListener('visibilitychange',queue);
 fallback();enabled(active);
 let tiltPreference;
 try{tiltPreference=sessionStorage.getItem('depth-tilt')}catch{}
 if(tiltButton&&!paused&&tiltPreference!=='off'&&(!reduced.matches||tiltPreference==='on')&&matchMedia('(pointer:coarse)').matches)startTilt(false);
 try{
  // The fallback is already visible while the reusable engine and mesh load.
  if(!window.WebGLRenderingContext)return;
  if(!window.BABYLON)await loadScript('void-runner/vendor/babylon-8.26.0.js');
  const B=window.BABYLON;if(!B?.Engine.isSupported())return;
  if(home&&!B.SceneLoader.IsPluginForExtensionAvailable('.glb')){
   await loadScript('void-runner/vendor/babylonjs-loaders-8.26.0.min.js');
  }
  const canvas=document.createElement('canvas');
  const engine=new B.Engine(canvas,true,{stencil:false,preserveDrawingBuffer:false});
  const scene=new B.Scene(engine);scene.useRightHandedSystem=true;
  const V=(...xyz)=>new B.Vector3(...xyz);
  scene.clearColor=new B.Color4(.012,.019,.042,1);
  const cam=new B.FreeCamera('View',V(0,0,0),scene);cam.minZ=.05;cam.maxZ=250;
  cam.setTarget(V(0,0,-50));
  // Same BRDF lookup as Babylon 8.26, served locally to honor the site's image policy.
  const lut=new B.Texture(file('brdf.png'),scene,true,false,B.Texture.BILINEAR_SAMPLINGMODE);
  lut.isRGBD=true;
  lut.wrapU=lut.wrapV=B.Texture.CLAMP_ADDRESSMODE;
  scene.environmentBRDFTexture=lut;
  const tex=new B.Texture(image,scene,false,false);
  tex.wrapU=tex.wrapV=B.Texture.CLAMP_ADDRESSMODE;
  if(room){
   // Intersect rays through the photograph with the walls, floor, ceiling
   // and back of a room. UVs stay fixed in object space as the camera moves.
   const [cx,cy,far]=room;
   const shell=new B.Mesh('Interior '+page,scene);
   const data=new B.VertexData(),positions=[],uvs=[],indices=[];
   const cols=112,rows=64;
   for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    const u=i/cols,v=j/rows;
    const distance=Math.min(far,5.6/Math.abs(u-cx),5.8/Math.abs(v-cy));
    positions.push((u-.5)*2*distance,(.5-v)*1.103*distance,-distance);
    uvs.push(u,v);
    const n=j*(cols+1)+i;
    if(i&&j)indices.push(n-cols-2,n-cols-1,n,n-cols-2,n,n-1);
   }
   data.positions=positions;data.indices=indices;data.uvs=uvs;data.applyToMesh(shell);
   const surface=new B.StandardMaterial('Room finish',scene);
   surface.disableLighting=true;surface.backFaceCulling=false;
   surface.emissiveTexture=tex;shell.material=surface;
  }else{
  const industrial=new B.Texture(file('industrial.png'),scene);
  const {meshes}=await B.SceneLoader.ImportMeshAsync('',new URL('.',file('harbor.glb')).href,'harbor.glb',scene);
  const light=new B.HemisphericLight('Night',V(.25,1,.38),scene);
  light.diffuse=B.Color3.FromHexString('#799ec8');light.intensity=.56;
  for(const [xx,yy,zz,col,r] of [[-4,.4,-6,'#2bcbea',6],[3,.8,-10,'#ff498d',9],[.2,-1.8,-4,'#ff9e37',5]]){
   const point=new B.PointLight('Spill',V(xx,yy,zz),scene);
   point.diffuse=B.Color3.FromHexString(col);point.intensity=r;point.range=r;
  }
  const lit={};
  for(const obj of meshes){
   if(!obj.material)continue;
   const key=obj.material.name.split('.')[0];
   if(key==='photo'||key==='relief'){
    const power=obj.name.startsWith('Sky') ? 0.35:obj.name.startsWith('Roof') ? 0.85:1;
    if(!lit[power]){
     const m=lit[power]=new B.StandardMaterial('District '+power,scene);
     m.diffuseTexture=tex;m.emissiveColor=B.Color3.White().scale(power);m.disableLighting=true;m.backFaceCulling=false;
    }
    obj.material=lit[power];
   }else if(['warm','aqua','ruby','dim'].includes(key)){
    obj.material.emissiveColor=B.Color3.FromHexString({warm:'#ffb65b',ruby:'#ff2b61',dim:'#145375',aqua:'#45f8ff'}[key]);
   }else{
    const m=obj.material;
    if(!m.albedoTexture){
     const t=industrial.clone();t.uScale=.49;t.vScale=-.49;
     t.uOffset=key==='wet' ? 0.505:.005;t.vOffset=key==='city' ? 0.995:.495;
     m.albedoTexture=t;m.emissiveTexture=t;
     m.emissiveColor=B.Color3.White().scale(key==='city' ? 0.56:key==='wet' ? 0.53:.12);
     m.roughness=key==='wet' ? 0.21:.36;m.metallic=.62;
    }
   }
  }
  }
  let projection;
  function size(){
   const ratio=Math.min(1,1920/innerWidth,1200/innerHeight);
   engine.setSize(Math.round(innerWidth*ratio),Math.round(innerHeight*ratio));
   cam.fov=2*Math.atan(Math.min(room ? .551:.56,innerHeight/innerWidth)*(room ? .87:.932));
   cam.unfreezeProjectionMatrix();
   projection=cam.getProjectionMatrix(true).clone();
   queue();
  }
  size();addEventListener('resize',size);
  await scene.whenReadyAsync();
  draw=(a,b,t)=>{
   // A fixed window at the fence. A parallel camera plus an asymmetric
   // frustum makes the roofs and skyline move in opposite directions.
   const aspect=innerWidth/innerHeight;
   const dx=a*(room?2.05:2.46)*Math.min(1,Math.max(.52,aspect*.8));
   const dy=-b*(room ? .84 :.91);
   const dolly=room?zoom*1.45:.48+zoom*1.64+(reduced.matches||tracking||followingPointer?0:.44*Math.sin(t*.83));
   cam.position.set(dx,dy,-dolly);
   cam.setTarget(V(dx,dy,-90));
   const convergence=18-dolly;
   const offAxis=projection.clone();
   offAxis.setRowFromFloats(2,-dx*projection.m[0]/convergence,-dy*projection.m[5]/convergence,projection.m[10],projection.m[11]);
   cam.freezeProjectionMatrix(offAxis);
   scene.render();
  };
  draw(0,0,0);host.replaceChildren(canvas);host.dataset.mode='webgl';
  start=performance.now();queue();
  canvas.addEventListener('webglcontextlost',()=>{fallback();queue()});
 }catch(e){console.warn('Depth fallback',e);fallback();queue()}
})();
