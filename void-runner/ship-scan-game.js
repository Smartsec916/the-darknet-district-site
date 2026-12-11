/* SHIP SCANNING IN FLIGHT (rules and site data: ship-scan.js). The sweep key (V by default, or the SCAN / LISTEN button beside GO DARK) uses the ship's one
   sensor set (sensor-integration.js VoidFlightSensors): radar on = an active sweep that makes the ship louder for a few seconds; GO DARK = a passive listen.
   At an open-space site (universe.js type 'site') the site's contacts are placed around the point the ship arrived at and move as the ship flies; wrecks are
   drawn as ship wrecks (the same way faction-battles.js shows them), the rest as small props under the flight scene. Holding the key close to a resolved
   contact does its action: evidence goes to a running mission `collect` step (VoidMissionMechanicsGame), salvage goes into the one hold (trade-goods.js).
   Nothing here names a mission: a mission asks for an evidence id and this file hands it over when the pilot has earned it. */
(function(root){
 'use strict';
 const S=root.VoidShipScan;if(!S||typeof document==='undefined')return;
 const T=S.TUNE,CYAN='#58ffe1',GREY='#abc4d1',DIM='#6f8791',AMBER='#ffb14a';
 let at=null,session=null,origin=null,frame=null,forState=null,wrecks=new Map();
 let clock=0,sweeping=null,cooldownUntil=0,hold=0,holdId=null,buttonHeld=false,offerClock=0,lastHtml='',noteUntil=0,note='';
 const st=()=>{try{return state;}catch{return null;}},md=()=>{try{return mode;}catch{return '';}},fl=()=>{try{return flight;}catch{return null;}};
 const sensors=()=>root.VoidFlightSensors?.state||null,dark=()=>sensors()?.radar===false;
 const say=t=>{try{announce(t);}catch{}},beep=(f,d)=>{try{root.VoidAudio?.tone?.(f,d,'sine',.04);}catch{}};
 const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 const keyName=()=>{try{return VoidInput.label(VoidInput.bindings.scan||'KeyV');}catch{return 'V';}};
 /* Where the pilot is: at a site (in flight, not yet under way to somewhere else), or not. */
 function here(){const s=st(),f=fl();if(!s||!f||md()==='walking'||root.VoidFlightSkirmish?.active)return null;try{if(trialGear)return null;}catch{}
  if(!S.has(s.location))return null;const r=f.route;if(r&&(r.origin!==s.location||r.phase!=='align'||r.progress>0))return null;return s.location;}
 function begin(id){const f=fl(),yaw=f.yaw||0;at=S.site(id,Date.now());session=S.fresh(at);origin={x:0,y:0,z:0};forState=st();
  frame={f:{x:Math.sin(yaw),y:0,z:Math.cos(yaw)},r:{x:Math.cos(yaw),y:0,z:-Math.sin(yaw)}};wrecks=new Map();sweeping=null;hold=0;holdId=null;lastHtml='';}
 function end(){at=session=origin=frame=forState=null;wrecks=new Map();sweeping=null;hold=0;holdId=null;}
 /* A contact's place in flight space (ship at the origin, +Y down), and the ship's place in the site's own metres. */
 const place=c=>({x:origin.x+frame.r.x*c.pos[0]+frame.f.x*c.pos[2],y:origin.y-c.pos[1],z:origin.z+frame.r.z*c.pos[0]+frame.f.z*c.pos[2]});
 const ship=()=>({x:-(origin.x*frame.r.x+origin.z*frame.r.z),y:origin.y,z:-(origin.x*frame.f.x+origin.z*frame.f.z)});
 const speed=()=>{const v=fl()?.velocity;return v?Math.hypot(v.x,v.y,v.z):0;};
 /* A running mission step that asks for this evidence (mission-mechanics-game.js), or null. */
 function wanted(evidence){try{return (root.VoidMissionMechanicsGame?.now?.()||[]).find(x=>x&&!x.delayed&&x.kind==='collect'&&x.o&&x.o.evidence===evidence)||null;}catch{return null;}}
 function give(evidence){const step=wanted(evidence);if(!step)return false;try{root.VoidMissionMechanicsGame.fire({type:'collect',step:step.key});}catch(e){console.warn('[ship scan]',e);return false;}return true;}
 const ctx3=holding=>({ship:ship(),speed:speed(),dark:dark(),holding,wanted:e=>!!wanted(e),capacity:root.VoidProgression.systems(st()).cargo,extra:(()=>{try{const F=root.VoidFactions;return F.cargoUsed(st(),C.missionFlight(st()))-F.cargoUsed(st(),null);}catch{return 0;}})()});
 /* The contact whose action can be done now (the nearest), and the nearest one that has something left to do, for the prompt. */
 function actionable(holding){if(!at)return null;const s=st();let best=null;for(const c of at.contacts){if(!c.action)continue;const r=S.canAct(s,session,at,c.id,ctx3(holding&&holdId===c.id));if(r.ok){const d=S.distance(c,ship());if(!best||d<best.d)best={c,d};}}return best;}
 function finishSweep(){const sw=sweeping;sweeping=null;cooldownUntil=clock+T.cooldown;if(!at){say((sw.mode==='passive'?'LISTEN':'SWEEP')+' · no contacts.');return {mode:sw.mode,detected:[],resolved:[]};}
  const r=S.sweep(session,at,ship(),sw.mode,sensors()?.profile),word=sw.mode==='passive'?'LISTEN':'SWEEP',names=r.resolved.map(id=>at.contacts.find(c=>c.id===id).name);
  say(names.length?'RESOLVED · '+names.join(' · ')+(r.detected.length?' · '+r.detected.length+' new contact'+(r.detected.length>1?'s':''):''):r.detected.length?word+' · '+r.detected.length+' new contact'+(r.detected.length>1?'s':''):word+' · nothing new in range.');
  beep(names.length?1320:r.detected.length?990:520,.09);offerClock=0;lastHtml='';return r;}
 /* Starts a sweep (radar on) or a listen (dark). instant: finish at once (tests and Dev Tools). */
 function sweep(instant){const f=fl();if(md()!=='play'||!f)return false;if(sweeping)return false;if(f.route&&!['align','encounter'].includes(f.route.phase)){say('Sensors cannot sweep while the drive is spooled.');return false;}
  if(!instant&&clock<cooldownUntil){say('Sensors recharging · '+Math.ceil(cooldownUntil-clock)+' s');return false;}
  const passive=dark();sweeping={mode:passive?'passive':'active',until:clock+T.sweepSeconds};
  if(!passive)try{root.VoidSensors.ping(sensors(),T.pulseSeconds,T.pulseGain);}catch{}
  beep(passive?440:760,.12);if(instant)return finishSweep();say(passive?'LISTENING · passive sensors only.':'SWEEP · radar pulse out.');return true;}
 /* Does the action at a contact now (no hold): the hold calls it when it fills, and tests call it directly. */
 function act(id,holding){if(!at)return {ok:false,reason:'no-site'};const s=st(),c=id?at.contacts.find(x=>x.id===id):actionable(holding)?.c;if(!c)return {ok:false,reason:'none'};
  const r=S.act(s,session,at,c.id,ctx3(holding));
  if(!r.ok){if(r.reason==='full')say('HOLD FULL · the pod stays where it is.');return r;}
  if(r.evidence)give(r.evidence);try{save();}catch{}
  const good=r.cargo&&S.Trade?.GOODS[r.cargo.id];
  say(r.cargo?'RECOVERED · '+(good?good.name:r.cargo.id)+' ×'+r.cargo.units+' · hold '+(S.Trade.used(s)+ctx3().extra)+'/'+ctx3().capacity:'DONE · '+c.action.label);beep(1480,.12);try{hud();}catch{}lastHtml='';return r;}
 /* The sweep key or button went down: start the hold when an action is possible, otherwise sweep. */
 function press(){if(md()!=='play')return false;const a=actionable(false);if(a){if(holdId!==a.c.id){holdId=a.c.id;hold=0;}return true;}return sweep();}
 const down=()=>{try{return buttonHeld||VoidInput.down('scan');}catch{return buttonHeld;}};

 // ---- every frame ----
 const baseUpdate=update;
 update=function(dt){baseUpdate(dt);try{step(dt);}catch(e){console.warn('[ship scan]',e);}};
 function step(dt){const m=md();setHudHidden(button,m!=='play');
  if(m!=='play'){if(!['pause','menu','mission-log','preparing-flight'].includes(m)&&at)end();if(m!=='pause')setHudHidden(panel,true);return;}
  clock+=dt;const id=here();if(at&&(id!==at.id||forState!==st()))end();if(!at&&id)begin(id);
  const label=dark()?'LISTEN':'SCAN';if(button.textContent!==label)button.textContent=label;
  if(sweeping&&clock>=sweeping.until)finishSweep();
  if(at){const v=fl().velocity||{x:0,y:0,z:0};origin.x-=v.x*dt;origin.y-=v.y*dt;origin.z-=v.z*dt;
   // the loose rock around the ship drifts past as it does in a fight, so flying to a contact reads as movement
   try{if(fl().route?.phase==='align'&&!fl().battle)for(const rock of fl().rocks){moveRelative(rock,v,dt);const d=Math.hypot(rock.x,rock.y,rock.z);if(d>380||d<9)Object.assign(rock,spawnAhead(260,(Math.random()-.5)*210,(Math.random()-.5)*140));}}catch{}
   // the hold (a key already held when the ship comes into range, or slows enough, starts it too)
   if(!holdId&&!sweeping&&down()){const a=actionable(false);if(a){holdId=a.c.id;hold=0;}}
   if(holdId){const can=S.canAct(st(),session,at,holdId,ctx3(true));if(!down()||!can.ok){holdId=null;hold=0;}else{hold+=dt;if(hold>=T.holdSeconds){const done=holdId;holdId=null;hold=0;act(done,true);}}}
   // evidence the visit has earned, offered to whichever mission step is waiting for it (one a second)
   offerClock-=dt;if(offerClock<=0){offerClock=1;for(const e of S.offers(session,at))if(give(e))break;}}
  else{holdId=null;hold=0;}
  drawPanel();}
 const baseReset=resetMissileFlight;
 resetMissileFlight=function(){end();cooldownUntil=0;clock=0;return baseReset.apply(this,arguments);};

 // ---- what the pilot sees: the list ----
 const css=document.createElement('style');
 css.textContent='#ship-scan-hud{position:fixed;left:28px;top:330px;z-index:24;width:318px;padding:6px 10px;background:#07111ccc;border:1px solid #3d6f62;color:#9fe3c9;font:11px/1.55 monospace;letter-spacing:.06em;pointer-events:none}'
  +'#ship-scan-hud b{color:#e6fff6;font-weight:normal}#ship-scan-hud .ss-row{display:flex;gap:8px;white-space:nowrap}#ship-scan-hud .ss-row span:first-child{flex:1;overflow:hidden;text-overflow:ellipsis}'
  +'#ship-scan-hud .ss-dim{color:#6f8791}#ship-scan-hud .ss-focus{color:#e6fff6}#ship-scan-hud p{margin:5px 0 0;padding-top:5px;border-top:1px solid #29463f;font:11px/1.45 monospace;letter-spacing:.02em;white-space:normal}#ship-scan-hud .ss-act{color:#ffb14a}';
 document.head.append(css);
 const panel=document.createElement('div');panel.id='ship-scan-hud';panel.hidden=true;panel.setAttribute('aria-live','off');document.body.append(panel);
 const button=document.createElement('button');button.id='ship-scan-button';button.className='quiet';button.type='button';button.hidden=true;button.textContent='SCAN';button.title='Sensor sweep (listen when dark). Hold near a resolved contact to recover.';
 {const sensorButton=document.getElementById('sensor-toggle');if(sensorButton)sensorButton.after(button);else document.querySelector('footer>div')?.prepend(button);}
 button.addEventListener('pointerdown',e=>{e.preventDefault();buttonHeld=true;press();});for(const n of ['pointerup','pointerleave','pointercancel'])button.addEventListener(n,()=>{buttonHeld=false;});
 const bar=(k,n=10)=>'▮'.repeat(Math.round(Math.max(0,Math.min(1,k))*n))+'▯'.repeat(n-Math.round(Math.max(0,Math.min(1,k))*n));
 /* An arrow toward a point as the pilot sees it (the eight ways on the canopy), '◎' dead ahead, with 'behind' when it is astern. */
 function bearing(o){const b=flightBasis(),x=o.x*b.r.x+o.y*b.r.y+o.z*b.r.z,y=o.x*b.u.x+o.y*b.u.y+o.z*b.u.z,z=o.x*b.f.x+o.y*b.f.y+o.z*b.f.z,off=Math.atan2(Math.hypot(x,y),z);
  if(off<.07)return '◎';const arrow='→↘↓↙←↖↑↗'[(Math.round(Math.atan2(y,x)/(Math.PI/4))+8)%8];return arrow+(z<0?' behind':'');}
 function rows(){const s=st();return S.view(session,at,ship(),s).filter(v=>v.state!=='hidden').map(v=>({...v,c:at.contacts.find(c=>c.id===v.id)})).sort((a,b)=>a.range-b.range);}
 function drawPanel(){const m=md();if(m!=='play'){return;}const f=fl(),canSweep=!f.route||['align','encounter'].includes(f.route.phase);
  if(!at&&!sweeping&&clock>=cooldownUntil){setHudHidden(panel,true);return;}
  const head='<div class="ss-row"><span><b>SENSORS</b> · '+(dark()?'DARK · PASSIVE':'RADAR ACTIVE')+'</span><span>'+(sweeping?(sweeping.mode==='passive'?'LISTENING ':'SWEEPING ')+bar(1-(sweeping.until-clock)/T.sweepSeconds,6):clock<cooldownUntil?'RECHARGE '+Math.ceil(cooldownUntil-clock)+' s':canSweep?'['+esc(keyName())+'] '+(dark()?'LISTEN':'SWEEP'):'')+'</span></div>';
  let body='';
  if(at){const list=rows(),focus=list.find(v=>!v.done)||list[0];
   if(!list.length)body='<div class="ss-dim">'+esc(String(root.VoidUniverse.locations[at.id].name).toUpperCase())+' · no contacts yet</div>';
   for(const v of list.slice(0,6))body+='<div class="ss-row'+(v===focus?' ss-focus':v.done?' ss-dim':'')+'"><span>'+(v===focus?'▸ ':'  ')+esc(v.name)+(v.done?' ✓':'')+'</span><span>'+Math.round(v.range)+' m</span><span>'+bearing(place(v.c))+'</span></div>';
   if(list.length>6)body+='<div class="ss-dim">  + '+(list.length-6)+' more on the scope</div>';
   if(focus&&focus.state==='resolved')body+='<p>'+esc(focus.detail)+'</p>';
   else if(focus)body+='<p class="ss-dim">Sweep again within '+Math.round(S.ranges(sensors()?.profile).resolve)+' m to resolve it.</p>';
   // the action prompt: the one that can be done now, else the nearest resolved contact with something left to do
   const s=st(),near=list.filter(v=>v.state==='resolved'&&v.action).map(v=>({v,can:S.canAct(s,session,at,v.id,ctx3(holdId===v.id))})).filter(x=>x.can.reason!=='done');
   const go=near.find(x=>x.can.ok)||near[0];
   if(go){const a=go.v.action,why=go.can.ok?(holdId===go.v.id?' '+bar(hold/T.holdSeconds,8):' — hold'):go.can.reason==='far'?' · within '+a.range+' m ('+Math.round(go.v.range)+' m)':go.can.reason==='fast'?' · slow down (below '+T.slowSpeed+' m/s)':go.can.reason==='unwanted'?' · no use for it yet':'';
    body+='<p class="'+(go.can.ok?'ss-act':'ss-dim')+'">['+esc(keyName())+'] '+esc(a.label)+why+'</p>';}}
  const html=head+body;if(html!==lastHtml){panel.innerHTML=html;lastHtml=html;}setHudHidden(panel,false);}

 // ---- what the pilot sees: markers on the canopy ----
 if(typeof drawWarpMarker==='function'){const baseMarker=drawWarpMarker;drawWarpMarker=function(){baseMarker.apply(this,arguments);try{markers();}catch{}};}
 function markers(){if(!at||md()!=='play')return;const list=rows(),focus=list.find(v=>!v.done)||list[0];
  for(const v of list){const o=place(v.c),p=flightPoint(o),color=v.done?DIM:v.state==='resolved'?CYAN:GREY,label=(v.state==='resolved'?v.name.toUpperCase():'CONTACT')+' · '+Math.round(v.range)+' m';
   if(p.z<=0||p.x<W*.08||p.x>W*.92||p.y<H*.1||p.y>H*.78){if(v===focus)cockpitArrow(o,label,color);continue;}
   const r=v===focus?13:9;ctx.save();ctx.strokeStyle=color;ctx.fillStyle=color;ctx.lineWidth=v===focus?2:1.5;ctx.shadowColor='#000';ctx.shadowBlur=5;ctx.beginPath();
   for(const [sx,sy] of [[-1,-1],[1,-1],[1,1],[-1,1]]){ctx.moveTo(p.x+sx*r,p.y+sy*(r-5));ctx.lineTo(p.x+sx*r,p.y+sy*r);ctx.lineTo(p.x+sx*(r-5),p.y+sy*r);}ctx.stroke();
   ctx.font=(v===focus?'bold ':'')+'11px Consolas,monospace';ctx.textAlign='center';ctx.fillText(label,p.x,p.y-r-6);ctx.restore();}}

 /* The same contacts on the ship's own radar scope (prologue-integration.js drawTactical: same place, same scale; a contact beyond the scope sits on its rim). */
 if(typeof draw==='function'){const baseDraw=draw;draw=function(){baseDraw.apply(this,arguments);try{scope();}catch{}};}
 function scope(){if(!at||md()!=='play')return;const b=flightBasis(),x=W-115,y=H-130,r=78,scale=r/(root.VoidFlightSensors?.range||240);ctx.save();ctx.font='10px monospace';
  for(const v of rows()){const o=place(v.c),right=o.x*b.r.x+o.y*b.r.y+o.z*b.r.z,front=o.x*b.f.x+o.y*b.f.y+o.z*b.f.z,up=o.x*b.u.x+o.y*b.u.y+o.z*b.u.z,flat=Math.hypot(right,front)*scale,k=flat>r-4?(r-4)/flat:1,px=x+right*scale*k,py=y-front*scale*k;
   ctx.fillStyle=ctx.strokeStyle=v.done?DIM:v.state==='resolved'?CYAN:GREY;ctx.beginPath();ctx.moveTo(px,py-4);ctx.lineTo(px+4,py);ctx.lineTo(px,py+4);ctx.lineTo(px-4,py);ctx.closePath();if(k<1)ctx.stroke();else ctx.fill();if(Math.abs(up)>4)ctx.fillText(up>0?'↑':'↓',px+5,py+3);}
  ctx.restore();}

 // ---- what the pilot sees: the things themselves ----
 /* Wrecks and derelicts are ship models drawn as wrecks (babylon-renderer.js: dark, slowly tumbling), exactly as a battle's wrecks are. */
 if(typeof migrationSnapshot==='function'){const baseSnapshot=migrationSnapshot;migrationSnapshot=function(){const s=baseSnapshot.apply(this,arguments);try{if(at&&md()!=='walking'){const list=[];
   for(const c of at.contacts){if(c.kind!=='wreck'&&c.kind!=='derelict')continue;let w=wrecks.get(c.id);if(!w){const h=(c.pos[0]*7+c.pos[2]*3)%6;w={id:'scan-'+c.id,className:c.model,wreck:true,spin:.035,size:c.size||4,relationship:'neutral',marker:'none',scan:true,velocity:{x:Math.sin(h),y:.12,z:Math.cos(h)}};wrecks.set(c.id,w);}
    Object.assign(w,place(c));list.push(w);}
   s.ships=[...s.ships,...list];}}catch{}return s;};}
 /* The relay is the existing relay model; it is asked for when a site with a relay is prepared. */
 const RELAY={'relay:functional':{src:'assets/models/relay/relay-t07-functional.glb'}};
 const hasRelay=id=>S.has(id)&&S.SITES[id].contacts.some(c=>c.kind==='relay');
 if(root.VoidBabylon?.prepareSpace){const basePrepare=root.VoidBabylon.prepareSpace;root.VoidBabylon.prepareSpace=function(id,shipTypes,task,extraModels){return basePrepare.call(this,id,shipTypes,task,hasRelay(id)?{...(extraModels||{}),...RELAY}:extraModels);};}
 /* Everything else is a small prop built here, under the flight scene's own root, so it is thrown away with the scene. */
 let holder=null,nodes=new Map(),mats=null;
 function material(B,scene,name,hex,glow){if(mats.has(name))return mats.get(name);const m=new B.StandardMaterial('ship-scan-'+name,scene),c=B.Color3.FromHexString(hex);m.diffuseColor=c;m.specularColor=new B.Color3(.1,.1,.1);m.emissiveColor=c.scale(glow??.09);mats.set(name,m);return m;}
 function build(c,kit){const B=kit.B,scene=kit.scene,node=new B.TransformNode('ship-scan-'+c.id,scene);node.parent=holder;
  const M=(n,h,g)=>material(B,scene,n,h,g),hull=M('hull','#4d555c'),darkM=M('dark','#2a3036'),pale=M('pale','#bfc8cd'),rust=M('rust','#6e4a3a');
  const box=(size,pos,mat,rot)=>{const m=B.MeshBuilder.CreateBox('ship-scan-part',{width:size[0],height:size[1],depth:size[2]},scene);m.parent=node;m.position.set(...pos);if(rot)m.rotation.set(...rot);m.material=mat;return m;};
  const tube=(h,top,bottom,pos,mat,rot)=>{const m=B.MeshBuilder.CreateCylinder('ship-scan-part',{height:h,diameterTop:top,diameterBottom:bottom,tessellation:14},scene);m.parent=node;m.position.set(...pos);if(rot)m.rotation.set(...rot);m.material=mat;return m;};
  let scale=1.5,tumble=.05;
  if(c.model==='plates'){box([8,.3,5],[0,0,0],pale,[.2,.1,0]);box([4.4,.25,3.2],[4.5,1.6,-1.5],hull,[-.5,.7,.3]);box([3.2,.35,4],[-4,-1.2,2],darkM,[.4,-.3,.9]);box([3.4,.12,4.2],[-4,-1.15,2],pale,[.4,-.3,.9]);box([.3,.3,6],[1,-1.8,.5],rust,[.1,1.1,.2]);}
  else if(c.model==='bell'){tube(5,1.8,5.6,[0,0,0],hull);tube(4.9,1.5,5.2,[0,-.06,0],darkM);const ring=B.MeshBuilder.CreateTorus('ship-scan-part',{diameter:2.4,thickness:.4,tessellation:18},scene);ring.parent=node;ring.position.y=2.5;ring.material=rust;box([.35,3,.35],[1.4,3.6,0],rust,[0,0,.5]);box([.35,2,.35],[-1.2,3.2,.4],darkM,[.3,0,-.7]);}
  else if(c.model==='frame'){for(const [x,y] of [[-1.6,-1.6],[1.6,-1.6],[1.6,1.6],[-1.6,1.6]])box([.28,.28,9],[x,y,0],hull);for(const z of [-4.3,0,4.3]){box([3.5,.24,.24],[0,-1.6,z],darkM);box([3.5,.24,.24],[0,1.6,z],darkM);box([.24,3.5,.24],[-1.6,0,z],darkM);box([.24,3.5,.24],[1.6,0,z],rust);}box([2.2,.2,3],[.4,.9,6.5],pale,[.5,.3,.2]);}
  else if(c.model==='pod'||c.model==='pod-split'){const split=c.model==='pod-split',shell=M('pod','#646a70'),band=M('band','#33383d');scale=1.3;tumble=.09;
   if(!split){box([2.6,2.6,4.4],[0,0,0],shell);for(const z of [-1.7,0,1.7])box([2.78,2.78,.3],[0,0,z],band);box([.5,.3,.06],[.6,.4,2.24],M('tag',AMBER,1));}
   else{box([2.6,2.6,2.1],[0,0,-1.3],shell);box([2.78,2.78,.3],[0,0,-1.9],band);box([2.6,.25,2.2],[.5,-1.4,1.6],shell,[.2,.3,.1]);box([.25,2.4,2],[-1.6,.3,1.9],band,[.1,.5,.4]);box([2.2,.2,1.6],[.9,1.7,2.4],rust,[-.4,.2,.6]);}}
  else if(c.model==='buoy'){const black=M('buoy','#0b0e11',0);scale=1.2;tumble=0;box([2.4,2.4,3.8],[0,0,0],black);tube(3.2,.08,.08,[0,2.8,-1],black);tube(.5,1.9,.3,[0,1.5,1],black,[.5,0,0]);}
  else if(c.model==='relay'){scale=1;tumble=0;let model=null;try{model=root.VoidAssets?.instance('relay:functional',node);}catch{}
   // the model is a dark machine against a dark sky: three small running lamps say where it is and which way up
   if(model){model.rotation.y=.4;model.scaling.setAll(3);try{for(const g of model.metadata?.animationGroups||[])g.start(true);}catch{}
    const lampM=M('lamp','#55e0cc',1),warn=M('warn',AMBER,1);box([.3,.3,.3],[0,3.5,0],lampM);box([.3,.3,.3],[0,-3.5,0],lampM);box([.26,.26,.26],[8,0,-2.5],warn);box([.26,.26,.26],[-8,0,-2.5],warn);return {node,tumble:0,seed:0};}
   const panelM=M('panel','#1d3350',.2),lamp=M('lamp','#55e0cc',1);tube(22,.5,.5,[0,0,0],hull);box([2.6,3.4,2.6],[0,-1,0],darkM);tube(1.4,6,.8,[0,8,0],pale,[.5,0,0]);tube(.9,3.4,.5,[0,-8.5,0],pale,[Math.PI,0,0]);
   for(const side of [-1,1]){box([8,.12,2.6],[side*5.6,-1,0],panelM);box([1.6,.2,.2],[side*1.6,-1,0],hull);}box([.3,.3,.3],[0,11.2,0],lamp);box([.3,.3,.3],[0,-11.2,0],lamp);
   // the second array bolted to the mast, the one that is not on the registry drawing
   box([.9,1.3,.9],[.75,4,0],darkM);for(const [dx,dz] of [[0,0],[.5,.4],[.5,-.4],[1,0]])tube(4.2,.07,.07,[.9+dx,5.6,dz],darkM,[0,0,-.5]);}
  node.scaling.setAll(scale*(c.size||1));return {node,tumble,seed:(c.pos[0]*13+c.pos[2]*7)%6};}
 function draw3d(kit,snapshot){if(!kit?.root||!kit.B)return;
  if(holder&&(holder.isDisposed()||holder.parent!==kit.root||holder.metadata?.site!==at?.id||holder.metadata?.day!==at?.day)){if(!holder.isDisposed())holder.dispose();holder=null;}
  if(!at)return;
  if(!holder){holder=new kit.B.TransformNode('ship-scan',kit.scene);holder.parent=kit.root;holder.metadata={site:at.id,day:at.day};nodes=new Map();mats=new Map();const mine=mats;holder.onDisposeObservable.addOnce(()=>{for(const m of mine.values())m.dispose();});}
  for(const c of at.contacts){if(c.kind==='wreck'||c.kind==='derelict')continue;let n=nodes.get(c.id);if(!n){n=build(c,kit);nodes.set(c.id,n);}
   const o=place(c);n.node.position.set(o.x,-o.y,o.z);if(n.tumble){const t=(snapshot?.time||0)*n.tumble;n.node.rotation.set(n.seed+t,n.seed*1.7+t*.6,n.seed*.4);}}}
 if(root.VoidDockingFlight?.render){const baseRender=root.VoidDockingFlight.render;root.VoidDockingFlight.render=function(kit,snapshot){const r=baseRender.apply(this,arguments);try{draw3d(kit,snapshot);}catch(e){if(!draw3d.warned){draw3d.warned=true;console.warn('[ship scan] draw',e);}}return r;};}

 root.VoidShipScanGame={
  get active(){return !!at;},get site(){return at?at.id:null;},
  /* Every contact of the site: {id,kind,state:'hidden'|'detected'|'resolved',range,done}. kind and name stay null until the pilot has earned them. */
  contacts(){if(!at)return [];const s=st();return S.view(session,at,ship(),s).map(v=>({id:v.id,kind:v.kind,state:v.state,range:Math.round(v.range),done:v.done,name:v.name}));},
  status(){return {active:!!at,site:at?at.id:null,day:at?at.day:null,mode:dark()?'passive':'active',sweeping:!!sweeping,cooldown:Math.max(0,cooldownUntil-clock),hold:holdId?hold/T.holdSeconds:0,holding:holdId,speed:speed(),ship:at?ship():null,signature:sensors()?.signature?.total||0};},
  press,sweep:()=>sweep(false),sweepNow:()=>sweep(true),act:id=>act(id,false),
  /* Where a contact the pilot already knows of lies from the ship: metres to the right, below and ahead, and its range. null for one not found yet. */
  where(id){if(!at)return null;const c=at.contacts.find(x=>x.id===id);if(!c||S.stateOf(session,id)==='hidden')return null;const o=place(c),b=flightBasis();return {right:o.x*b.r.x+o.y*b.r.y+o.z*b.r.z,down:o.x*b.u.x+o.y*b.u.y+o.z*b.u.z,ahead:o.x*b.f.x+o.y*b.f.y+o.z*b.f.z,range:Math.hypot(o.x,o.y,o.z)};},
  /* Dev Tools and tests: put the ship `metres` short of a contact, pointing at it, at its slowest. */
  teleportTo(id,metres=30){if(!at)return false;const c=at.contacts.find(x=>x.id===id),f=fl();if(!c||!f)return false;const b=flightBasis(),rel={x:frame.r.x*c.pos[0]+frame.f.x*c.pos[2],y:-c.pos[1],z:frame.r.z*c.pos[0]+frame.f.z*c.pos[2]};
   origin={x:b.f.x*metres-rel.x,y:b.f.y*metres-rel.y,z:b.f.z*metres-rel.z};f.throttle=.3;const v=f.velocity||(f.velocity={x:0,y:0,z:0}),k=Math.hypot(v.x,v.y,v.z)||1,slow=Math.min(k,5)/k;v.x*=slow;v.y*=slow;v.z*=slow;return true;},
  reset(){const id=at?.id;end();cooldownUntil=0;if(id&&here()===id)begin(id);return true;}};
})(globalThis);
