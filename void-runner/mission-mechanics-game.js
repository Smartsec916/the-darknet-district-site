/* THE REUSABLE MISSION MECHANICS IN THE GAME (browser only; the rules are mission-mechanics.js, run by mission-content.js). Loaded after live-content.js,
   camera-feed.js and zone-integration.js. Everything here only SENDS the events that complete steps; it never decides a mission on its own.
   - MISSION CAST: the people a running mission places (mission.cast) are built where they stand (a crowd model, its clip), only for the player doing the mission, only
     while the player is in that scene (the street or the tunnels of NeoChinatown, the Corporate District) and within 90 m. The V1 camera identifies them (VoidPhotoSubjects).
     A 'marker' is an invisible point the camera identifies (a doorway to photograph).
   - OBSERVE / OVERHEAR / TAIL: distances to those people four times a second; overheard lines as subtitles ("OVERHEARD"); "THEY NOTICED YOU"; the tail walks its route.
   - SNEAK / UNSEEN: while such a step is in progress inside its location, the location's armed people (zone-integration.js) look for the player (zones.js sees: range,
     cone, a clear line; crouching halves the range). Seen for a moment: SPOTTED, the player is put back outside the street door (modules backToStreet); the step stays.
   - COLLECT: using the named thing (or straight after the step before) opens the document with COPY TO V1. REPORT: the mission's card in the V1 Mission Log.
   - FEED: OPEN REMOTE FEED on the card (and a banner when it comes online); the camera-feed.js view plays the mission's feed and reports its stages.
   - IN-GAME WAITS and FLIGHT STAGES: polled; the events go to mission-content.js.
   Nothing here is saved except what the mission engine saves (story.flags). */
(function(root){
 'use strict';
 if(typeof document==='undefined')return;
 const MM=root.VoidMissionMechanics;if(!MM)return;
 const MC=()=>root.VoidMissionContent,LC=()=>root.VoidLiveContent,PL=()=>root.VoidPlaces;
 const st_=()=>{try{return typeof state!=='undefined'?state:null;}catch{return null;}};
 const md=()=>{try{return typeof mode!=='undefined'?mode:null;}catch{return null;}};
 const wl=()=>{try{return typeof walkingLocation!=='undefined'?walkingLocation:null;}catch{return null;}};
 const me=()=>{try{return typeof walker!=='undefined'&&walker?walker:null;}catch{return null;}};
 const on=()=>{try{return !!(LC()&&LC().treesOn()&&st_());}catch{return false;}};
 const say=t=>{try{announce(t);}catch{}};
 const nowList=()=>{try{return on()?MC().mechanicsNow(st_(),LC().env):[];}catch{return [];}};
 function fire(e){try{const L=LC(),r=MC().treeEvent(st_(),L.env,e,root.VoidMissions,root.C||root.VoidCampaign);L.report(r);L.deliver(r);if(!root.VoidDevTest?.active)try{save();}catch{}
   if(r.lines&&r.lines.length&&md()==='walking')L.show(r.lines,r);return r;}catch(err){console.warn('[mission mechanics]',err);return null;}}
 // ---------------------------------------------------------------- the mission cast
 const cast=new Map();   // key '<mission>/<id>' -> {c, node, anim, pos, model}
 function placeOf(id){const P=PL();return P&&P.BY?P.BY.get(id)||null:null;}
 function sceneOf(c){const p=placeOf(c.place);if(p&&p.scene)return p.scene;return /^corp/.test(c.place)?'corporate':'neochinatown';}
 function spotOf(c,i){if(Number.isFinite(c.x)&&Number.isFinite(c.z))return {x:c.x,z:c.z};const p=placeOf(c.place),r=p&&p.rects&&p.rects[0];let x=0,z=0;
  if(p&&Array.isArray(p.target))[x,z]=p.target;else if(r){x=(r[0]+r[1])/2;z=(r[2]+r[3])/2;}else return null;const a=i*2.4;return {x:x+Math.sin(a)*1.1*(i?1:0),z:z+Math.cos(a)*1.1*(i?1:0)};}
 const yOf=c=>Number.isFinite(c.y)?c.y:/^under-/.test(c.place)?-3:0;
 function wantNow(){const s=st_();if(!on()||!s)return [];let list=[];try{list=MC().castNow(s,LC().env);}catch{}const L=wl(),p=me();if(!L||!p||md()!=='walking')return [];
  const byPlace={};return list.map(c=>{const i=byPlace[c.place]=(byPlace[c.place]??-1)+1;return {...c,key:c.mission+'/'+c.id,idx:i};}).filter(c=>{if(L.apt)return false;const sc=sceneOf(c);if(sc==='corporate'?L.id!=='corporate':(L.id!=='neochinatown'||L.area!=='street'))return false;
   const quarter=placeOf(c.place)?.enter?.quarter;if(sc==='neochinatown'&&quarter&&L.quarter!==quarter)return false;
   const sp=spotOf(c,c.idx);return !!sp&&Math.hypot(sp.x-p.x,sp.z-p.z)<90;});}
 const retryAfter=new Map();
 function build(c){const B=root.BABYLON,S=root.VoidBabylon?.scene,A=root.VoidAssets;if(!B||!S)return null;const sp=spotOf(c,c.idx),y=yOf(c);let node=null,anim=null;
  if(c.model==='marker'){node=new B.TransformNode('mission-cast-'+c.id,S);node.position.set(sp.x,y,sp.z);}
  else{if(!A||!A.instance)return null;if(!A.container?.('crowd:'+c.model)){const now=performance.now();if(now>=(retryAfter.get(c.model)||0)){
    retryAfter.set(c.model,now+5000);
    A.requestModel('crowd:'+c.model,{src:root.VoidMadeNPCs?.fileOf?.(c.model)||'assets/models/crowd/'+c.model+'.glb'},S);
   }return null;}
   const holder=new B.TransformNode('mission-cast-'+c.id,S),fig=A.instance('crowd:'+c.model,holder);if(!fig){holder.dispose();return null;}node=holder;root.VoidLipSync?.bind(holder,c.id);fig.metadata={...fig.metadata,character:c.id,displayName:c.name||c.id,missionCast:true};for(const m of fig.getChildMeshes(false)){m.isPickable=false;if(m.material&&m.material.maxSimultaneousLights<8)m.material.maxSimultaneousLights=8;}   // the asset pipeline instances into a parent node (asset-pipeline.js instance)
   node.position.set(sp.x,y,sp.z);node.rotation.y=Number.isFinite(c.yaw)?c.yaw:0;try{anim=root.VoidCrowd?.animate?.(fig,c.model,c.clip||'idle')||null;}catch{}}
  try{root.VoidPhotoSubjects?.set(c.id,node,{name:c.name||c.id,role:'mission'});}catch{}
  return {c,node,anim,pos:{x:sp.x,z:sp.z,yaw:node.rotation?node.rotation.y:0},model:c.model,tail:null};}
 function drop(k){const x=cast.get(k);if(!x)return;cast.delete(k);try{root.VoidPhotoSubjects?.remove(x.c.id,x.node);}catch{}try{x.anim?.dispose?.();}catch{}try{x.node.dispose();}catch{}}
 let builtFor=null;
 // Walk the associates along the aisle, through the tea room's front door, then around the tunnel corner.
 function leavingTea(x,dt){
  const c=x.c;
  if(c.mission!=='m004-a-promising-investment'||!['tea-associate-1','tea-associate-2'].includes(c.id)||c.until!=='overhear'||!st_()?.universe?.missions?.[c.mission]?.objectives?.overhear)return false;
  // (10 Dec 2026) from the side room (north of z -100.5): off the tatami to its strip of floor, along it and out through the open half of the sliding doors, north past
  // the east table's cushions, between the tea station and that table to the aisle, then as before. They stand up from the cushions: on the raised floor (0.15 m) until the strip, then on the tunnel floor.
  if(!x.exitRoute)x.exitRoute=x.pos.z>-100.5?[[x.pos.x,-99.98],[-5.68,-99.98],[-5.68,-100.9],[-6.63,-100.9],[-6.63,-103.5],[-2.73,-103.5],[-2.73,-99.8]]:[[x.pos.x,-103.5],[-2.73,-103.5],[-2.73,-99.8]];
  x.node.position.y=x.pos.z>-99.55?-2.85:-3;
  const point=x.exitRoute[0];if(!point)return false;
  const dx=point[0]-x.pos.x,dz=point[1]-x.pos.z,d=Math.hypot(dx,dz),step=Math.min(d,dt*1.4);
  if(d){x.node.rotation.y=Math.atan2(dx,dz);x.node.position.x=x.pos.x+=dx/d*step;x.node.position.z=x.pos.z+=dz/d*step;}
  x.anim?.walk?.(performance.now()/1000);
  if(step===d)x.exitRoute.shift();
  return x.exitRoute.length>0;
 }
 function castTick(dt){const L=wl();if(L!==builtFor){retryAfter.clear();for(const k of [...cast.keys()])drop(k);builtFor=L;}const want=wantNow(),keys=new Set(want.map(c=>c.key));
  for(const [k,x] of cast)if(!keys.has(k)&&!(on()&&md()==='walking'&&leavingTea(x,dt)))drop(k);for(const c of want)if(!cast.has(c.key)){const x=build(c);if(x)cast.set(c.key,x);}}
 /* Where a person is now: a cast member of a running mission (the nearest key), else anyone the camera can identify in this scene. */
 function posOf(id,mission){for(const [k,x] of cast)if(x.c.id===id&&(!mission||k.startsWith(mission+'/')))return x.pos;const S=root.VoidPhotoSubjects?.get?.(id);if(S&&S.node&&!S.node.isDisposed?.()){const p=S.node.getAbsolutePosition?.()||S.node.position;return p?{x:p.x,z:p.z}:null;}
  /* else someone who stands in this scene as part of the place (High Quay's residents: their TALK prompt names them), so a step can watch them where they are */
  const it=((wl()||{}).interactions||[]).find(i=>i&&i.character===id&&Array.isArray(i.position));return it?{x:it.position[0],z:it.position[2]}:null;}
 const dist=(a,b)=>a&&b?Math.hypot(a.x-b.x,a.z-b.z):Infinity;
 // ---------------------------------------------------------------- overheard subtitles
 const css=document.createElement('style');css.textContent='#mx-sub{position:fixed;left:50%;bottom:21vh;transform:translateX(-50%);z-index:54;max-width:min(760px,86vw);padding:8px 14px;background:rgba(4,8,10,.72);border-left:3px solid #7fd8ff;font:14px/1.45 ui-monospace,Consolas,monospace;color:#e6f2f7;pointer-events:none}#mx-sub[hidden]{display:none}#mx-sub small{display:block;color:#7fd8ff;letter-spacing:.14em;font-size:11px}'
  +'#mx-meter{position:fixed;left:50%;top:max(24vh,184px);transform:translateX(-50%);z-index:54;width:160px;height:6px;background:rgba(0,0,0,.5);border:1px solid #ff9a2e;pointer-events:none}#mx-meter[hidden]{display:none}#mx-meter i{display:block;height:100%;width:0;background:#ff9a2e}'
  +'.pd-card .mx-ev{margin:6px 0 2px;font-size:12px}.pd-card .mx-ev b{display:block;letter-spacing:.12em;font-size:11px;opacity:.8}.pd-card .mx-ev button{margin:2px 6px 2px 0}#screen .social-message p{white-space:pre-line}.pd-card .mx-act{margin:6px 6px 0 0;border-color:var(--mission-yellow,#ffd678)!important;color:var(--mission-yellow-text,#ffe7a8)!important}';document.head.append(css);
 const sub=document.createElement('div');sub.id='mx-sub';sub.hidden=true;sub.setAttribute('role','status');sub.setAttribute('aria-live','polite');document.body.append(sub);
 const meter=document.createElement('div');meter.id='mx-meter';meter.hidden=true;meter.innerHTML='<i></i>';meter.setAttribute('aria-label','Being noticed');document.body.append(meter);
 const giverName=id=>{try{return LC().giverName(id)||id;}catch{return id;}};
 /* (21 Nov 2026) An overheard line with a recording (voice-clips.js; Mission 004's associates, Mission 007's Juno Vex and the Blackrock associate) plays once as it shows,
    and the line stays up until the recording has been heard. Noticed: they stop talking (the voice stops). */
 const heardVoice={};
 const heardSecs=l=>{const s=MM.lineSecs(l&&l.text);try{const d=root.VoidVoiceClips?.duration?.(l.who,l.text)||0;return d>0?Math.max(s,d+.6):s;}catch{return s;}};
 function voiceHeard(key,i,l,source){if(heardVoice[key]===i)return;heardVoice[key]=i;try{if(root.VoidVoiceClips?.has?.(l.who,l.text))root.VoidAudio?.speak?.(l.who,l.text,false,false,false,undefined,source);}catch{}}
 function hush(key){if(heardVoice[key]==null)return;delete heardVoice[key];try{const n=root.VoidVoiceClips?.now;if(n&&!n.ended)root.VoidAudio?.cancel?.();}catch{}}
 function showSub(who,text,note){sub.hidden=false;sub.innerHTML='<small>OVERHEARD</small>';const b=document.createElement('span');b.textContent=note?text:giverName(who)+': '+text;if(note)b.style.opacity='.75';sub.append(b);}
 // ---------------------------------------------------------------- the running steps
 const run={};let lastT=performance.now();
 function seenCheck(x,dt){const L=wl(),p=me(),Z=root.VoidZones,R=root.VoidZoneRun;if(!L||!L.apt||L.apt.mission!==x.mission||!p||!Z||!R)return false;
  const ex=R.enemies||[],cfg=Z.tune?Z.tune(root.VOID_BALANCE):null,crouch=(()=>{try{return !!(groundState&&groundState.crouch);}catch{return false;}})(),P={x:p.x,z:p.z,crouch};
  const clear=e=>{try{const n=Math.ceil(Math.hypot(P.x-e.x,P.z-e.z)/.4);for(let i=1;i<n;i++){const t=i/n;if(root.VoidExplorer?.blocked?.(e.x+(P.x-e.x)*t,e.z+(P.z-e.z)*t,L))return false;}return true;}catch{return true;}};
  const seen=ex.some(e=>{try{return Z.sees(e,P,cfg,clear);}catch{return false;}});const r=run[x.key+'|seen']=run[x.key+'|seen']||{t:0};r.t=seen?r.t+dt:Math.max(0,r.t-dt*.5);
  meter.hidden=r.t<=0;meter.firstChild.style.width=Math.min(100,r.t/1.2*100)+'%';
  if(x.o.onSpotted==='alarm')return alarmCheck(x,r,seen,dt);
  if(r.t>=1.2){r.t=0;meter.hidden=true;say('SPOTTED · Security saw you. You slip back out to the street: try again.');try{root.VoidDevTest?.stepNote?.('SPOTTED by security; you are back outside');}catch{}try{root.VoidModules?.backToStreet?.();}catch{}return true;}return false;}
 // onSpotted:'alarm' (the owner, 21 Nov 2026: Mission 006's way out): a guard shouts, ALARM.grace seconds to get out of sight, then the armed people of the place open fire
 // (zone-integration.js alarm: the Neutral rooms' "after you" rule); the step goes on either way. Taken down: zone-integration.js getUp puts the player back by the way out.
 function alarmCheck(x,r,seen,dt){const k=x.key+'|alarm',R=root.VoidZoneRun;if(run[k]&&run[k].phase==='alarm'&&!(R&&R.alarmed&&R.alarmed()))delete run[k];   // calmed down, or after a retry
  const a=MM.spottedStep(run[k],{spotted:r.t>=1.2,seen,dt});run[k]=a.st;if(a.st.phase!=='calm'){r.t=0;meter.hidden=true;}
  if(a.warn){say('SPOTTED · get out of sight!');try{root.VoidDevTest?.stepNote?.('SPOTTED on the way out: '+MM.ALARM.grace+' s to get out of sight');}catch{}}
  if(a.clear)say('Out of sight. The guard goes back to his rounds.');
  if(a.alarm){try{R?.alarm?.();}catch{}say('ALARM · Security opens fire. Get out to the street.');try{root.VoidDevTest?.stepNote?.('still seen: the guards open fire');}catch{}}
  return false;}
 function tick(){const t=performance.now(),dt=Math.min(.5,(t-lastT)/1000);lastT=t;try{castTick(dt);}catch(e){console.warn('[mission cast]',e);}
  if(!on()){sub.hidden=true;meter.hidden=true;return;}const blocked=(()=>{try{return LC().nearBlocked();}catch{return true;}})(),p=me(),list=nowList();let subShown=false,meterUsed=false;
  for(const x of list){if(x.delayed)continue;const o=x.o,k=x.kind;
   if(k==='wait-game'){if(x.wait&&x.wait.due){fire({type:'game-wait',step:x.key});return;}continue;}
   if(k==='overhear'){
    // A named speaker must be present before her turn can advance, even on Low or after re-entry.
    const speakers=(x.cast||[]).filter(c=>(o.say||[]).some(l=>l.who===c.id));
    if(speakers.some(c=>!cast.has(x.mission+'/'+c.id))){delete run[x.key];hush(x.key);continue;}
   }
   if(blocked)continue;
   if(x.unseen&&md()==='walking'){meterUsed=true;if(seenCheck(x,dt))return;}
   if(k==='observe'||k==='overhear'||k==='tail'){const d=dist(p,k==='tail'?(cast.get(x.mission+'/'+o.npc)||{}).pos:posOf(o.npc,x.mission));
    if(k==='observe'){const r=MM.observeStep(run[x.key],{d,dt,near:MM.near(o),close:MM.close(o),hold:MM.hold(o)});run[x.key]=r.st;if(r.noticed&&!run[x.key+'|n']){run[x.key+'|n']=1;say('Too close: they notice you. Back off a little.');}if(!r.noticed)delete run[x.key+'|n'];if(r.done){delete run[x.key];fire({type:'observe',step:x.key});return;}}
    else if(k==='overhear'){const lines=(o.say||[]).filter(l=>l&&l.text);const r=MM.overhearStep(run[x.key],{d,dt,near:MM.near(o),close:MM.close(o),lines:lines.length,secs:i=>heardSecs(lines[i])});run[x.key]=r.st;
     if(r.noticed){say('THEY NOTICED YOU · They stop talking. Back off and wait for them to start again.');hush(x.key);}if(r.show>=0&&lines[r.show]){const speaker=lines[r.show].who;
      for(const c of x.cast||[]){if(/^floor-/.test(c.clip||''))continue;/* seated on the floor (crowd.js FLOOR): they keep their pose while they talk */if((o.say||[]).some(l=>l.who===c.id))cast.get(x.mission+'/'+c.id)?.anim?.play?.(c.id===speaker?'talk':'idle');}
      showSub(speaker,lines[r.show].text);subShown=true;voiceHeard(x.key,r.show,lines[r.show],()=>posOf(speaker,x.mission)||posOf(o.npc,x.mission));}
     // walked away part-way (Awakening QA 20 Nov 2026: the subtitle just vanished): say why it paused, until they are in range again
     else if(!r.noticed&&!(r.st.noticed>0)&&(r.st.line>0||r.st.at>0)&&!(d<=MM.near(o))){showSub('','Too far away to hear them. Move closer (not right beside them).',true);subShown=true;}
     if(r.done){delete run[x.key];sub.hidden=true;fire({type:'overhear',step:x.key});return;}}
    else{const cx=cast.get(x.mission+'/'+o.npc);if(cx&&Array.isArray(cx.c.route)){const r=MM.tailStep(cx.tail,{d,dt,near:MM.near(o),close:MM.close(o),route:cx.c.route,speed:cx.c.speed||MM.DEF.tail.speed});cx.tail=r.st;
      if(r.pos){cx.pos={x:r.pos.x,z:r.pos.z};cx.node.position.x=r.pos.x;cx.node.position.z=r.pos.z;if(Number.isFinite(r.pos.yaw))cx.node.rotation.y=r.pos.yaw;}
      if(r.reset)say(r.why==='noticed'?'He noticed you. Hang back further: he heads back to where he started.':'You lost him. He is back where you first saw him: follow again.');
      if(r.done){fire({type:'tail',step:x.key});return;}}}}
   if(k==='collect'&&!o.object&&!o.terminal&&!root.VoidFaithPlaces?.isEvidence?.(o.evidence)/* earned at a desk, a notice or a decision in the world (faith-places.js) */&&!root.VoidShipScan?.isEvidence?.(o.evidence)/* scan evidence is earned in flight (ship-scan-game.js), never read off a page */&&!run[x.key+'|doc']){run[x.key+'|doc']=1;openDoc(x);}
   if(k==='feed'&&!run[x.key+'|note']){run[x.key+'|note']=1;try{root.VoidV1?.notify?.({app:'missions',key:'feed:'+x.key,from:'V1',text:((x.m.start&&x.m.start.header)||String(o.feed||'').toUpperCase())+' · open the feed from your Mission Log (L)',hint:{text:'open',help:true}});}catch{}}}
  if(!subShown)sub.hidden=true;if(!meterUsed)meter.hidden=true;}
 setInterval(tick,250);
 // ---------------------------------------------------------------- the document window (COPY TO V1) and reading evidence
 // the document as ONE silent page under its title (Awakening QA 20 Nov 2026: each line was its own chat bubble, typed and timed one at a time); its line breaks are kept (#screen .social-message p, CSS above)
 function lines(d){const body=String(d.text||'').split('\n').map(t=>t.trim()).filter(Boolean).join('\n');return [{who:'V1',text:d.title,silent:true}].concat(body?[{who:'V1',text:body,silent:true}]:[]);}
 function openDoc(x){const d=MM.evidenceDefs(LC().env.trees)[x.o.evidence];if(!d||typeof root.talkChoice!=='function')return false;
  return root.talkChoice(lines(d),[{label:'COPY TO V1',run:()=>{fire({type:'collect',step:x.key});try{resumeWalking();}catch{}
    // the next step copies another document from the same thing (Mission 006: the letters, then the induction file; Awakening QA 20 Nov 2026: the player had to press E at it again, unprompted)
    setTimeout(()=>{try{const y=nowList().find(z=>z.kind==='collect'&&z.mission===x.mission&&!z.delayed&&z.o.object&&z.o.object===x.o.object&&z.o.apt===x.o.apt);if(y&&md()==='walking')openDoc(y);}catch{}},500);}},{label:'CLOSE',run:()=>{try{resumeWalking();}catch{}}}],'',{guideMission:x.mission,guidePrimary:true});}
 // ---------------------------------------------------------------- cargo manifest terminals (cargo-manifests.js): the records the missions have on file at one, and saving one
 root.VoidMissionTerminals={
  records(terminal){try{if(!on())return [];const s=st_(),now=nowList(),out=[];for(const d of Object.values(MM.evidenceDefs(LC().env.trees)))if(d.terminal===terminal&&d.record)out.push({evidence:d.id,record:d.record,title:d.title,held:MM.hasEvidence(s,d.id),active:now.some(x=>x.kind==='collect'&&!x.delayed&&x.o.terminal===terminal&&x.o.evidence===d.id)});return out;}catch{return [];}},
  mission(terminal){const x=nowList().find(y=>y.kind==='collect'&&!y.delayed&&y.o.terminal===terminal);return x?x.mission:null;},
  save(terminal,evidence){const x=nowList().find(y=>y.kind==='collect'&&!y.delayed&&y.o.terminal===terminal&&y.o.evidence===evidence);if(!x)return false;fire({type:'collect',step:x.key});return true;}};
 function read(id){const d=MM.evidenceDefs(LC().env.trees)[id];if(!d||typeof root.talkChoice!=='function')return;try{root.VoidPersonalDevice?.close?.();}catch{}root.talkChoice(lines(d),[{label:'CLOSE',run:()=>{try{resumeWalking();}catch{}}}],'',{});}
 // a use of something: the evidence the step in progress copies there (the window opens a moment after the use itself is reported)
 {const wrapUse=()=>{const L=LC();if(!L||L.__mx)return !!L;const orig=L.aptUse;L.aptUse=function(arg){const r=orig.apply(this,arguments);setTimeout(()=>{try{const x=nowList().find(y=>y.kind==='collect'&&y.mission===arg.mission&&(!y.o.apt||y.o.apt===arg.apt)&&(!y.o.object||y.o.object===arg.object)&&(!y.o.mod||!arg.mod||y.o.mod===arg.mod));if(x)openDoc(x);}catch{}},700);return r;};L.__mx=true;return true;};
  const w=setInterval(()=>{if(wrapUse())clearInterval(w);},400);}
 // ---------------------------------------------------------------- the V1 Mission Log card: evidence, REPORT, OPEN REMOTE FEED
 const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 function inPlace(place){try{const P=PL(),w=wl(),p=me();if(!P||!w||!p)return false;return (P.at({scene:w.id,x:p.x,y:p.y,z:p.z})||[]).includes(place);}catch{return false;}}
 function reportBlock(x){const o=x.o,s=st_(),miss=(o.evidence||[]).filter(id=>!MM.hasEvidence(s,id)),defs=MM.evidenceDefs(LC().env.trees),who=giverName(o.npc).toUpperCase(),hand=!!o.place;
  if(miss.length)return '<p class="pd-note">Needed first: '+miss.map(id=>esc((defs[id]||{}).title||id)).join(', ')+'.</p>';
  if(hand&&!inPlace(o.place))return '<p class="pd-note">Hand it over in person: '+esc(((placeOf(o.place)||{}).name)||o.place)+'.</p>';
  return '<button type="button" class="mx-act" data-mx-report="'+esc(x.key)+'">'+(hand?'HAND OVER TO ':'REPORT TO ')+esc(who)+'</button>';}
 function replyOnV1(x){const r=fire({type:'report',step:x.key}),D=root.VoidPersonalDevice;if(!r||!(r.messages||[]).some(m=>m.channel==='comms'))return r;
  try{if(D&&D.isOpen){D.openApp?.('comms');root.VoidV1?.clear?.();}}catch{}return r;}   // closed meanwhile: it rings as a normal call
 root.VoidMissionExtras=(id,done)=>{if(!on())return '';const s=st_(),env=LC().env,m=(env.trees||[]).flatMap(t=>t.missions||[]).find(y=>y.id===id);if(!m)return '';let h='';
  const held=(m.evidence||[]).filter(e=>MM.hasEvidence(s,e.id));if(held.length)h+='<div class="mx-ev"><b>EVIDENCE</b>'+held.map(e=>'<button type="button" data-mx-read="'+esc(e.id)+'">'+esc(e.title)+'</button>').join('')+'</div>';
  if(done)return h;const x=nowList().find(y=>y.mission===id);if(!x||x.delayed)return h;
  if(x.kind==='report')h+=reportBlock(x);
  if(x.kind==='feed')h+='<button type="button" class="mx-act" data-mx-feed="'+esc(x.key)+'">OPEN REMOTE FEED · '+esc(String(x.o.feed).toUpperCase())+'</button>';
  if(x.kind==='wait-game'&&x.wait)h+='<p class="pd-note">About '+Math.max(1,Math.ceil(x.wait.left/12))+' min of play to go. Explore or take other work meanwhile.</p>';
  return h;};
 document.addEventListener('click',e=>{const b=e.target&&e.target.closest?e.target.closest('[data-mx-report],[data-mx-feed],[data-mx-read]'):null;if(!b)return;e.preventDefault();e.stopPropagation();
  if(b.dataset.mxRead){read(b.dataset.mxRead);return;}const key=b.dataset.mxReport||b.dataset.mxFeed,x=nowList().find(y=>y.key===key);if(!x)return;
  // (the owner, 21 Nov 2026) a reply by Comms call: the V1 stays open and the reply plays there as an answered call (Comms); in person: closed as before
  const keep=!!b.dataset.mxReport&&!!MM.reportKeepsV1&&MM.reportKeepsV1(x.o);if(!keep)try{root.VoidPersonalDevice?.close?.();}catch{}
  if(b.dataset.mxReport){if((x.o.evidence||[]).some(id=>!MM.hasEvidence(st_(),id))||(x.o.place&&!inPlace(x.o.place)))return;if(keep){replyOnV1(x);return;}setTimeout(()=>fire({type:'report',step:x.key}),250);return;}
  openFeed(x);},true);
 // ---------------------------------------------------------------- the remote camera feed
 function openFeed(x){const F=root.VoidCameraFeed,f=((x.m.feeds)||[]).find(y=>y.id===x.o.feed);if(!F||!f){say('REMOTE FEED: no signal.');return;}if(F.active)return;
  const ev=Object.values(MM.evidenceDefs(LC().env.trees)).find(d=>d.mission===x.mission&&d.kind==='recording'),saved=ev?String(ev.title).replace(/^RECORDING\s*[—-]\s*/,'RECORDING SAVED — '):'';
  setTimeout(()=>{F.start({scene:f.scene,room:f.room,label:x.m.title||'',cam:String(f.id),savedText:saved||undefined,onStage:stage=>fire({type:'feed-stage',mission:x.mission,feed:f.id,stage}),onSaved:()=>fire({type:'feed-stage',mission:x.mission,feed:f.id,stage:'saved'})})
   .then(r=>{if(!r.saved&&r.why)say('REMOTE FEED: '+String(r.why).toLowerCase()+'. Open the feed again from your Mission Log.');});},300);}
 // ---------------------------------------------------------------- a V1 app opened (tutorial steps): the step's app is open on the device
 setInterval(()=>{try{if(!on())return;const D=root.VoidPersonalDevice;if(!D||!D.isOpen||!D.app)return;const x=nowList().find(y=>y.kind==='v1-app'&&!y.delayed&&y.o.app===D.app);if(x)fire({type:'v1-app',app:D.app});}catch{}},400);
 // ---------------------------------------------------------------- flight stages (the existing flight: board, take off, jump, dock)
 setInterval(()=>{try{const s=st_();if(!on()||!s)return;const fl=nowList().filter(x=>x.kind==='flight'&&!x.delayed);if(!fl.length)return;const o=fl[0].o,f=s.story.flags,m=md(),r=(()=>{try{return flight.route;}catch{return null;}})();
  if(o.stage==='board'&&m==='play'&&s.location==='earth'&&f.shipAccess!=='none')fire({type:'flight',stage:'board'});
  else if(o.stage==='launch'&&r&&['align','warp','encounter','arrived'].includes(r.phase))fire({type:'flight',stage:'launch'});
  else if(o.stage==='jump'&&r&&r.destination&&(r.phase==='warp'||r.phase==='arrived'))fire({type:'flight',stage:'jump',place:r.destination});
  else if(o.stage==='dock'&&['walking','dock','arrival'].includes(m)&&s.location!=='earth')fire({type:'flight',stage:'dock',place:s.location});
  // an open-space site (universe.js type 'site') has no dock: a pilot already flying there has made the jump to it
  else if(o.stage==='jump'&&m==='play'&&o.place&&s.location===o.place&&root.VoidUniverse?.locations[o.place]?.type==='site')fire({type:'flight',stage:'jump',place:o.place});
  // already there (Awakening QA 20 Nov 2026: a player who flew to Meridian while Iris's cockpit calls were still coming was docked when 'take off' and 'make the jump'
  // came up, and the jump to the station they stood in could never happen): the trip is made, so these stages are done
  else if((o.stage==='launch'||o.stage==='jump')&&['walking','dock','arrival'].includes(m)&&s.location!=='earth'){const ob=fl[0].m.objectives||[],j=o.stage==='jump'?o:ob.slice(ob.findIndex(y=>y&&y.id===o.id)+1).find(y=>y&&y.kind==='flight'&&y.stage==='jump');if(j&&j.place&&s.location===j.place)fire({type:'flight',stage:o.stage,place:j.place});}}catch{}},500);
 root.VoidMissionMechanicsGame={cast:()=>[...cast.entries()].map(([k,x])=>({key:k,id:x.c.id,pos:{...x.pos},model:x.model})),fire,openDoc,read,openFeed,now:nowList,run};
})(globalThis);
