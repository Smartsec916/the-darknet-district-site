(function(){
 'use strict';
 const B=BABYLON,R=HotelRules,$=id=>document.getElementById(id),canvas=$('game'),frame=$('frame');
 const storage={read(k,fallback){try{return JSON.parse(localStorage.getItem(k))??fallback;}catch{return fallback;}},write(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true;}catch{return false;}}};
 const raw=storage.read('hotel-headshots-settings-v1',{})||{},settings={volume:Number.isFinite(raw.volume)?Math.max(0,Math.min(1,raw.volume)):.45,sensitivity:Number.isFinite(raw.sensitivity)?Math.max(.3,Math.min(2.5,raw.sensitivity)):1,shadows:raw.shadows!==false};
 let engine;try{engine=new B.Engine(canvas,true,{preserveDrawingBuffer:true,stencil:true,adaptToDeviceRatio:false});engine.setSize(1024,768);}catch(e){$('dialog').hidden=false;$('dialog-title').textContent='3D graphics unavailable';$('dialog-body').textContent='Enable hardware acceleration in your desktop browser and reload to play.';$('menu').hidden=true;return;}
 function resize(){const scale=Math.min(innerWidth/1024,innerHeight/768);frame.style.transform='scale('+scale+')';}addEventListener('resize',resize);resize();
 let mode='title',run=R.newRun(),map,art,npcs=[],receptionist,gun,bullets=[],splats=[],floorStates={},loadTexture,liquid,attractShot=-1,yaw=0,pitch=0,shotTimer=0,windup=0,recoil=0,toastTimer=0,hitTimer=0,lossTimer=0,ambientTime=0,interactTarget=null,firing=false,scoreSaved=false;
 let raid=null,policeViews=[],policeShotViews=new Map(),sirenClock=0;
 const keys=new Set();let audio=null,musicClock=0,musicStep=0;const reactions=HotelReactions.create(()=>settings.volume);
 function sound(freq=440,duration=.1,type='sine',gain=.12,slide=0){if(mode==='title'||!audio||settings.volume===0)return;const o=audio.createOscillator(),g=audio.createGain();o.type=type;o.frequency.setValueAtTime(freq,audio.currentTime);if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(30,slide),audio.currentTime+duration);g.gain.setValueAtTime(gain*settings.volume,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+duration);o.connect(g);g.connect(audio.destination);o.start();o.stop(audio.currentTime+duration);}
 function audioStart(){try{audio??=new (window.AudioContext||window.webkitAudioContext)();audio.resume().catch(()=>{});reactions.load(audio);}catch{}}
 function music(dt){if(!audio)return;musicClock-=dt;if(musicClock>0)return;musicClock=.17;const notes=[110,110,164.81,130.81,110,196,164.81,146.83];sound(notes[Math.floor(musicStep/2)%8],.14,'sawtooth',.032);if(musicStep%4===0)sound(100,.13,'sine',.13,35);if(musicStep%4===2)sound(240,.045,'triangle',.05,70);if(musicStep%2===0)sound(notes[(musicStep>>2)%8]*4,.09,'square',.018);musicStep++;}
 function toast(text,time=3){$('toast').textContent=text;toastTimer=time;}
 function clearInput(){keys.clear();firing=false;if(windup>0){windup=0;shotTimer=0;}if(gun?.metadata?.pumpGrip)gun.metadata.pumpGrip.position.y=.025;}
 function unlock(){if(document.pointerLockElement)document.exitPointerLock();clearInput();}
 function lock(){audioStart();try{const p=canvas.requestPointerLock();if(p?.catch)p.catch(()=>{if(mode==='playing')pause('Click RESUME to capture the mouse.');});}catch{pause('Mouse capture is unavailable. Use a desktop browser.');}}
 function dialog(title,body,buttons){$('menu').hidden=true;$('dialog').hidden=false;$('dialog-title').textContent=title;$('dialog-body').innerHTML=body;$('dialog-actions').replaceChildren();for(const [label,fn,primary] of buttons){const b=document.createElement('button');b.textContent=label;if(primary)b.className='primary';if(label==='RETRY ACCOUNT SAVE'){b.id='retry-account-score';b.hidden=!HotelAccount.canRetry;}b.onclick=fn;$('dialog-actions').append(b);}setTimeout(()=>$('dialog-actions').querySelector('button:not([hidden])')?.focus(),0);}
 function title(){reactions.stop();mode='title';unlock();$('dialog').hidden=true;$('menu').hidden=false;$('hud').hidden=true;ambientTime=0;attractShot=-1;frame.classList.remove('attract-tour');loadFloor(0,false,true);}
 function resume(){mode='playing';$('dialog').hidden=true;$('menu').hidden=true;clearInput();lock();}
 function pause(reason='Your wallet is safe while paused.'){if(mode!=='playing')return;mode='paused';reactions.stop();unlock();dialog('DO NOT DISTURB',`<p>${reason}</p><p>Floor ${run.floor+1} · ${map.theme.name} · $${run.money.toLocaleString()} remaining</p>`,[['RESUME',resume,true],['SETTINGS',()=>showSettings(true)],['RESTART',()=>confirmRestart()],['MAIN MENU',()=>confirmMenu()]]);}
 function confirmRestart(){dialog('RESTART RUN?', '<p>Your current run will be discarded.</p>',[['RESTART',start,true],['BACK',()=>{mode='playing';pause();}]]);}
 function confirmMenu(){dialog('LEAVE THE HOTEL?', '<p>Your current run will be discarded. Finished high scores are kept.</p>',[['LEAVE',title,true],['BACK',()=>{mode='playing';pause();}]]);}
 function showSettings(paused=false){mode=paused?'paused':'settings';dialog('ROOM PREFERENCES',`<label>Master volume <input id="volume" type="range" min="0" max="1" step=".05" value="${settings.volume}"></label><label>Mouse sensitivity <input id="sensitivity" type="range" min=".3" max="2.5" step=".1" value="${settings.sensitivity}"></label><label>Dynamic shadows / mirrors <input id="shadows" type="checkbox" ${settings.shadows?'checked':''}></label><p>Shadow changes take effect on the next floor or new run. Rendering stays at 1024 × 768; the display scales to fit.</p>`,[['BACK',()=>{storage.write('hotel-headshots-settings-v1',settings);if(paused){mode='playing';pause();}else title();},true]]);$('volume').oninput=e=>{settings.volume=+e.target.value;if(!settings.volume)reactions.stop();audioStart();sound(440,.05);};$('sensitivity').oninput=e=>settings.sensitivity=+e.target.value;$('shadows').onchange=e=>settings.shadows=e.target.checked;}
 function localScores(){mode='scores';const entries=R.leaderboard(storage.read('hotel-headshots-scores-v1',[]));dialog('THE LEAST ROBBED',entries.length?'<p>Local high scores · this browser only · completed runs</p><table class="score-table"><thead><tr><th>#</th><th>FINAL BALANCE</th><th>DIFFICULTY</th><th>TIME</th></tr></thead><tbody>'+entries.map((e,i)=>`<tr><td>${i+1}</td><td>$${e.money.toLocaleString()}</td><td>${e.difficulty.toUpperCase()}</td><td>${Math.floor((Number(e.time)||0)/60)}m ${Math.round((Number(e.time)||0)%60)}s</td></tr>`).join('')+'</tbody></table>':'<p>No completed runs recorded yet. The hotel is delighted.</p>',[['BACK',title,true]]);}
 const escapeScore=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function accountStatus(){const el=$('account-score-status');if(el)el.textContent=HotelAccount.status;const retry=$('retry-account-score');if(retry)retry.hidden=!HotelAccount.canRetry;}
 HotelAccount.onChange(accountStatus);
 function scores(){mode='scores';dialog('THE LEAST ROBBED','<p id="account-score-status"></p><p><a href="../void-runner.html" target="_blank" rel="noopener">Sign in / manage your District account in Void Runner</a></p><div id="global-scores">Loading account leaderboard…</div>',[['REFRESH',scores,true],['RETRY ACCOUNT SAVE',()=>HotelAccount.retry()],['LOCAL SCORES',localScores],['BACK',title]]);accountStatus();const target=$('global-scores');HotelAccount.leaderboard().then(data=>{if(!target.isConnected)return;target.innerHTML=data.entries.length?'<p>Account leaderboard · best completed run per player · balance, then fastest time</p><table class="score-table"><thead><tr><th>#</th><th>PLAYER</th><th>BALANCE</th><th>MODE</th></tr></thead><tbody>'+data.entries.map((e,i)=>'<tr><td>'+(i+1)+'</td><td>'+escapeScore(e.handle)+'</td><td>$'+Number(e.money).toLocaleString()+'</td><td>'+escapeScore(e.difficulty)+'</td></tr>').join('')+'</tbody></table>':'<p>No account scores yet. Reach the penthouse and finish a run.</p>';}).catch(()=>{if(target.isConnected)target.textContent='Account leaderboard unavailable. Your local scores are still available.';});}
 function end(){if(mode==='ended')return;reactions.stop();mode='ended';unlock();let kept=true;if((run.won||run.caught)&&!scoreSaved){kept=storage.write('hotel-headshots-scores-v1',R.leaderboard(storage.read('hotel-headshots-scores-v1',[]),run));scoreSaved=true;HotelAccount.finish({...run});}sound(run.won?660:110,.5,'triangle',.15,run.won?990:55);dialog(run.caught?'BUSTED. NO CHECKOUT.':run.won?'CHECKED OUT. CASH INTACT.':'INSUFFICIENT FUNDS.',`<p id="account-score-status"></p><div class="score-big">$${run.money.toLocaleString()}</div><p>${run.caught?'Police entered through every ground-floor entrance. You were shot. There was no escape.':run.won?'You escaped the Grand Liability. Management regrets your departure.':'The hotel thanks you for your generous, involuntary contribution.'}</p><p>${run.repelled} guests repelled · ${Math.floor(run.time/60)}m ${Math.floor(run.time%60)}s · ${run.difficulty.toUpperCase()}</p><p>${run.won||run.caught?(kept?'Score saved to this browser’s leaderboard.':'Browser storage unavailable; this score could not be saved.'):'Reach the penthouse to record a final score.'}</p>`,[['RETRY ACCOUNT SAVE',()=>HotelAccount.retry()],['PLAY AGAIN',start,true],['HIGH SCORES',scores],['MAIN MENU',title]]);accountStatus();}
 function saveFloor(){if(!map)return;floorStates[map.index]={doors:map.doors.map(d=>d.open),npcs:npcs.map(n=>({id:n.id,x:n.view.node.position.x,z:n.view.node.position.z,resistance:n.resistance,retreat:n.retreat,style:n.style,speed:n.speed,role:n.role,room:n.room,activity:n.activity,wakeDelay:n.wakeDelay,wakeWait:n.wakeWait,wakeDuration:n.wakeDuration,wakeRemaining:n.wakeRemaining,guardStyle:n.guardStyle,climb:n.climb,rise:n.rise}))};}
 function loadFloor(index,descending=false,attract=false,stairId='east'){
  reactions.stop();if(art)art.scene.dispose();bullets=[];splats=[];npcs=[];receptionist=null;policeViews=[];policeShotViews=new Map();map=R.level(index);art=HotelScene.build(engine,map,settings);const loadingArt=art;$('loading').hidden=false;art.ready.then(()=>{if(art!==loadingArt)return;art.readyState=true;$('loading').hidden=true;}).catch(()=>{if(art!==loadingArt)return;mode='error';unlock();$('loading').textContent='CHARACTERS COULD NOT LOAD. PLEASE RELOAD.';});gun=art.weapon();gun.setEnabled(!attract);yaw=descending?Math.PI:0;pitch=0;
  liquid=HotelLiquid.create(B,art.scene);loadTexture=new B.DynamicTexture('white load splatter',128,art.scene,false);loadTexture.hasAlpha=true;{const g=loadTexture.getContext();g.clearRect(0,0,128,128);g.fillStyle='#f4f7ff';g.beginPath();g.ellipse(64,48,24,17,.15,0,Math.PI*2);g.fill();for(let i=0;i<5;i++){g.beginPath();g.roundRect(43+i*8,46,4+i%3,26+(i*17%42),3);g.fill();}loadTexture.update();}
  const arrival=map.stairways.find(s=>s.id===stairId)||map.stairways[0];const start=descending||index>0?arrival.landing:map.start;if(descending||index>0)yaw=arrival.id==='west'?Math.PI/2:-Math.PI/2;art.camera.position.copyFromFloats(R.world(start[0]),1.68,R.world(start[1]));
  const saved=floorStates[index];if(saved)map.doors.forEach((d,i)=>d.open=!!saved.doors[i]);
  const count=Math.round(map.theme.count*R.DIFFICULTIES[run.difficulty].count);
  const specs=saved?.npcs||R.residents(map,count).map(s=>({...s,resistance:100+index*12+(s.id%3)*10,retreat:false,speed:(1.35+index*.55+(s.id%4)*.25)*R.DIFFICULTIES[run.difficulty].speed}));
  npcs=specs.map(s=>({...s,view:art.person(s.id,s.x,s.z,s.style),state:s.retreat?'retreat':s.activity,route:[],repath:s.id*.07,attack:1,alert:0,shield:0,lastSeen:null,search:0,target:null}));
  for(const n of npcs){if(['sleep','waking'].includes(n.activity))n.view.node.rotation.y=map.rooms[n.room].facing<0?Math.PI:0;n.view.activity={kind:n.activity,railX:R.world(map.pool.edge[0])-.95,centerZ:R.world(map.pool.edge[1]),progress:n.activity==='waking'?1-n.wakeRemaining/n.wakeDuration:n.activity==='rising'?n.rise||0:n.climb||0};}
  if(index===0){receptionist=art.person(-1,R.world(map.receptionNPC[0]),R.world(map.receptionNPC[1]),1,true);art.sign('WELCOME / RECEPTION',[R.world(map.reception[0]),2.8,R.world(map.reception[1])],3,.45);}
  if(attract){art.camera.position.copyFromFloats(R.world(15),1.72,R.world(2));yaw=.55;art.camera.rotation.y=yaw;}else{toast('FLOOR '+(index+1)+' · '+map.theme.subtitle,4);updateHud();}
 }
 async function start(){if(mode==='intro')return;mode='intro';clearInput();lock();const overlay=$('sponsor'),card=overlay.firstElementChild;overlay.hidden=false;await overlay.animate([{opacity:0},{opacity:1}],{duration:600,fill:'forwards'}).finished;raid=null;sirenClock=0;run=R.newRun($('difficulty').value);R.pay(run);HotelAccount.begin(run.difficulty);floorStates={};scoreSaved=false;shotTimer=0;recoil=0;mode='intro';$('menu').hidden=true;$('dialog').hidden=true;$('hud').hidden=false;clearInput();loadFloor(0);frame.classList.remove('attract-tour');$('attract-caption').textContent='';await card.animate([{opacity:0},{opacity:1,offset:.2},{opacity:1,offset:.8},{opacity:0}],{duration:2800,fill:'forwards'}).finished;try{await art.ready;}catch{overlay.hidden=true;return;}await overlay.animate([{opacity:1},{opacity:0}],{duration:700,fill:'forwards'}).finished;overlay.hidden=true;mode='playing';if(document.hidden||document.pointerLockElement!==canvas)pause();toast('Find the stairs. Left-click to fire a load.',5);}
 function stairsHeight(x,z){return map.index===4?0:Math.max(...map.stairways.map(stair=>R.stairHeight(stair,x,z)));}
 function interaction(){const pos=art.camera.position,items=[];for(const d of map.doors)items.push({kind:run.raid&&map.exits.some(e=>e.point[0]===d.x&&e.point[1]===d.z)?'cordon':'door',x:R.world(d.x),z:R.world(d.z),label:run.raid&&map.exits.some(e=>e.point[0]===d.x&&e.point[1]===d.z)?'POLICE CORDON / NO EXIT':'[E] '+(d.open?'CLOSE ':'OPEN ')+(d.label||'DOOR'),data:d,range:3});for(const stair of map.stairways){if(map.index<4&&stairsHeight(pos.x,pos.z)>1.5)items.push({kind:'up',stairId:stair.id,x:R.world(stair.up[0]),z:R.world(stair.up[1]),label:'[E] CLIMB TO FLOOR '+(map.index+2),range:.85});if(map.index>0)items.push({kind:'down',stairId:stair.id,x:R.world(stair.down[0]),z:R.world(stair.down[1]),label:'[E] STAIRS DOWN · FLOOR '+map.index,range:2});}
  return items.map(i=>({...i,dist:Math.hypot(i.x-pos.x,i.z-pos.z)})).filter(i=>i.dist<i.range&&(i.kind==='up'||i.kind==='down'||((i.x-pos.x)*Math.sin(yaw)+(i.z-pos.z)*Math.cos(yaw)>-.3))).sort((a,b)=>a.dist-b.dist)[0]||null;
 }
 function interact(){if(mode!=='playing'||!art.readyState)return;const i=interaction();if(!i)return;if(i.kind==='door'){if(i.data.open){const x=R.world(i.data.x),z=R.world(i.data.z);if([art.camera.position,...npcs.map(n=>n.view.node.position)].some(p=>Math.abs(p.x-x)<1.5&&Math.abs(p.z-z)<1.5)){toast('Doorway occupied. Step clear to close.',1.5);return;}}i.data.open=!i.data.open;sound(90,.18,'triangle',.12,150);}
  if(i.kind==='cordon'){toast('Police have sealed every ground-floor exit.',3);return;}
  if(i.kind==='up'||i.kind==='down'){if(!run.paid){toast('Reception insists you check in first.',3);return;}saveFloor();R.advance(run,i.kind==='up'?1:-1);HotelAccount.checkpoint(run);if(run.ended)end();else{mode='stairs-loading';clearInput();$('loading').textContent='FLOOR '+(run.floor+1)+' · '+R.THEMES[run.floor].name.toUpperCase();$('loading').hidden=false;
    requestAnimationFrame(()=>requestAnimationFrame(()=>{loadFloor(run.floor,i.kind==='down',false,i.stairId);art.ready.then(()=>{mode='playing';$('loading').textContent='PREPARING YOUR ROOM…';if(document.hidden||document.pointerLockElement!==canvas)pause();},()=>{});}));
   }}
  updateHud();
 }
 function updateHud(){$('money').textContent='$'+run.money.toLocaleString();$('repelled').textContent=String(run.repelled).padStart(2,'0');$('floor').textContent=String(run.floor+1).padStart(2,'0')+' / '+map.theme.name.toUpperCase();$('objective').textContent=run.paid?(run.raid?'POLICE RAID · ALL EXITS SEALED':'Reach the penthouse → stairs up'):'Pay the receptionist to begin';}
 function fire(){if(!art.readyState||shotTimer>0||windup>0)return;if(!run.paid){toast('Check in before causing a scene.',2);shotTimer=.4;return;}windup=.18;shotTimer=.32;}
 function releaseShot(){recoil=1;sound(370,.13,'sawtooth',.06,65);sound(1100,.035,'triangle',.05,300);
  art.camera.getViewMatrix(true);const ray=art.camera.getForwardRay(60),mesh=B.MeshBuilder.CreateSphere('load projectile',{diameter:.1,segments:6},art.scene);const load=new B.StandardMaterial('projectile load',art.scene);load.diffuseColor=B.Color3.White();load.emissiveColor=new B.Color3(.6,.6,.6);mesh.material=load;mesh.isPickable=false;mesh.position.copyFrom(ray.origin.add(ray.direction.scale(.4)));bullets.push({mesh,material:load,velocity:R.loadVelocity(ray.direction,Math.random()),life:8});
  for(const n of npcs){const p=n.view.node.position;if(!n.retreat&&Math.hypot(p.x-ray.origin.x,p.z-ray.origin.z)<20&&R.sight(map,p,ray.origin)){n.alert=6;n.lastSeen={x:ray.origin.x,z:ray.origin.z};if(n.shield<=0)n.guardStyle=(n.guardStyle+1)%3;n.shield=.8+Math.random()*.35;}}updateHud();
 }
 function splatter(hit){if(!hit.pickedMesh||!hit.pickedPoint)return;const normal=hit.getNormal(true)||B.Vector3.Up(),size=.25+Math.random()*.25;let mesh;try{mesh=B.MeshBuilder.CreateDecal('temporary load',hit.pickedMesh,{position:hit.pickedPoint,normal,size:new B.Vector3(size,size,.16)},art.scene);}catch{return;}const material=new B.StandardMaterial('load splat',art.scene);material.diffuseColor=new B.Color3(.96,.97,1);material.diffuseTexture=loadTexture;material.opacityTexture=loadTexture;material.specularColor=B.Color3.Black();material.zOffset=-2;material.backFaceCulling=false;mesh.material=material;mesh.isPickable=false;if(hit.pickedMesh.metadata?.npc!==undefined)mesh.setParent(hit.pickedMesh);liquid.hit(hit,art.camera.position);splats.push({mesh,material,life:9});while(splats.length>64){const old=splats.shift();old.mesh.dispose();old.material.dispose();}}
 function projectiles(dt){for(let i=bullets.length-1;i>=0;i--){const b=bullets[i];for(let remaining=dt;remaining>0&&b.life>0;){const step=Math.min(remaining,1/60);remaining-=step;const d=R.loadStep(b.velocity,step),delta=new B.Vector3(d.x,d.y,d.z),dist=delta.length(),ray=new B.Ray(b.mesh.position,delta.scale(1/Math.max(dist,.000001)),dist),hit=art.scene.pickWithRay(ray,m=>m.isPickable&&m.isEnabled()&&m.isVisible&&!m.name.startsWith('sign'));
   if(hit?.hit){const data=hit.pickedMesh.metadata;if(data?.npc===-1&&receptionist&&mode==='playing'){
     receptionist.guardRemaining=1.2;receptionist.flinch=.5;
     reactions.play({id:-1,style:1,view:receptionist},art.camera.position,yaw);
     hitTimer=.18;$('hit').textContent='×';
    }else if(data?.npc>=0){const n=npcs.find(n=>n.id===data.npc);if(n&&mode==='playing'){n.view.flinch=.5;reactions.play(n,art.camera.position,yaw);}
    if(n&&!n.retreat){R.hit(n,data.part);n.alert=6;if(n.activity==='sleep'){n.activity='waking';n.wakeRemaining=Math.min(.45,n.wakeDuration);}n.shield=.9;hitTimer=.18;$('hit').textContent='×';toast(data.part==='head'?'HEADSHOT · 100%':data.part==='arm'?'BLOCKED · 15%':'BODY HIT · 50%',.65);sound(data.part==='head'?920:620,.06,'triangle',.08);if(n.retreat){run.repelled++;n.state='retreat';n.route=[];n.target=null;n.repath=0;toast('GUEST REPELLED',1.4);updateHud();}}}
    if(data?.object){data.object.fall=.01;sound(1200,.08,'triangle',.08,500);}if(data?.curtain){const c=art.curtains.find(c=>c.node===data.curtain);if(c)c.sway=1;}
    splatter(hit);b.life=0;
   }else b.mesh.position.addInPlace(delta);b.life-=step;}if(b.life<=0){b.mesh.dispose();b.material.dispose();bullets.splice(i,1);}}
  liquid.update(dt);for(let i=splats.length-1;i>=0;i--){const s=splats[i];s.life-=dt;s.mesh.scaling.setAll(Math.min(1,Math.max(.001,s.life)));if(s.life<=0){s.mesh.dispose();s.material.dispose();splats.splice(i,1);}}
 }
 function move(p,dx,dz,r=.3){const pass=(x,z)=>R.fits(map,x,z,r)&&(p!==art.camera.position||Math.abs(stairsHeight(x,z)-stairsHeight(p.x,p.z))<.38);if(pass(p.x+dx,p.z))p.x+=dx;if(pass(p.x,p.z+dz))p.z+=dz;}
 function updateNPCs(dt){const p=art.camera.position;
  for(const n of npcs){const pos=n.view.node.position,dist=Math.hypot(pos.x-p.x,pos.z-p.z);n.attack-=dt;n.alert-=dt;n.shield=Math.max(0,n.shield-dt);n.repath-=dt;
   const notices=!n.retreat&&!['sleep','waking'].includes(n.activity)&&dist<14&&R.sight(map,pos,p);
   if(notices){
    if(!n.spotted&&ambientTime>=(n.nextGasp||0)){reactions.notice(n,p,yaw);n.nextGasp=ambientTime+12;}
    n.spotted=true;
   }else n.spotted=false;
   n.view.guardStyle=n.guardStyle||0;
   const room=map.rooms[n.room],entered=room&&R.inside(room.bounds,p);
   if(n.activity==='eating'&&(n.retreat||n.alert>0||(run.paid&&R.inside(map.dining.bounds,p)&&R.sight(map,pos,p)))){n.activity='rising';n.rise=0;}
   if(n.activity==='eating'){n.state='eating';n.view.node.rotation.y=0;n.view.activity={kind:'eating'};n.view.animate(dt,0,false);continue;}
   if(n.activity==='rising'){const seat=map.dining.seats[n.id-6],stand=map.dining.stands[n.id-6];n.rise=Math.min(1,(n.rise||0)+dt/(n.id===6?1.2:.75));const slide=Math.max(0,n.rise*2-1);pos.x=R.world(seat[0]+(stand[0]-seat[0])*slide);pos.z=R.world(seat[1]+(stand[1]-seat[1])*slide);n.state='rising';n.view.activity={kind:'rising',progress:n.rise};n.view.animate(dt,0,false);if(n.rise<1)continue;n.activity=run.paid||n.retreat?'active':'idle';n.state=n.retreat?'retreat':run.paid?'chase':'idle';n.repath=0;}
   if(n.activity==='shower'){if(!entered&&n.alert<=0&&!n.retreat){n.view.animate(dt,0,false);continue;}n.activity='active';}
   if(n.activity==='sleep'&&!n.retreat){if(entered)n.wakeWait=(n.wakeWait||0)+dt;else n.wakeWait=0;if(entered&&n.wakeDelay>=0&&n.wakeWait>=n.wakeDelay){n.activity='waking';n.wakeRemaining=n.wakeDuration;}else{n.state='sleep';n.view.activity={kind:'sleep'};n.view.animate(dt,0,false);continue;}}
   if(n.activity==='waking'&&!n.retreat){n.wakeRemaining=Math.max(0,n.wakeRemaining-dt);n.state='waking';const progress=1-n.wakeRemaining/n.wakeDuration,offBed=Math.max(0,progress*2-1);pos.x=R.world(room.bed[0]+(room.bedside[0]-room.bed[0])*offBed);pos.z=R.world(room.bed[1]+(room.bedside[1]-room.bed[1])*offBed);n.view.activity={kind:'waking',progress};n.view.animate(dt,0,false);if(n.wakeRemaining>0)continue;pos.x=R.world(room.bedside[0]);pos.z=R.world(room.bedside[1]);n.activity=run.paid?'active':'idle';n.state=run.paid?'chase':'idle';n.repath=0;}
   if(['swim','exit-pool','climb'].includes(n.activity)){
    if(n.activity==='swim'&&(R.inside(map.pool.zone,p)||n.retreat||n.alert>0))n.activity='exit-pool';
    if(n.activity==='swim'){const a=R.world(map.pool.bounds[0]+1),b=R.world(map.pool.bounds[2]-1),t=ambientTime*.28+n.id;pos.x=a+(Math.sin(t)+1)*.5*(b-a);pos.z=R.world(27)+(n.id%2?-.6:.6);n.view.node.rotation.y=Math.cos(t)>0?Math.PI/2:-Math.PI/2;}
    const railX=R.world(map.pool.edge[0])-.95,centerZ=R.world(map.pool.edge[1]);
    if(n.activity==='exit-pool'){
     const busy=npcs.some(other=>other!==n&&other.activity==='climb');
     const dx=railX-.42-(busy?1:0)-pos.x,dz=centerZ-pos.z,d=Math.hypot(dx,dz);
     if(d>.03){const step=Math.min(d,dt*1.5);pos.x+=dx/d*step;pos.z+=dz/d*step;
      const turn=Math.atan2(dx,dz)+Math.PI-n.view.node.rotation.y;n.view.node.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*Math.min(1,dt*8);}
     if(d<.06&&!busy){n.activity='climb';n.climb=0;}
    }
    if(n.activity==='climb'){
     n.climb=Math.min(1,(n.climb||0)+dt/4.1);const t=n.climb;
     const plant=Math.max(0,Math.min(1,(t-.42)/.28)),stride=Math.max(0,(t-.70)/.30);
     const grip=Math.min(1,t/.22),settle=grip*grip*(3-2*grip);
     pos.x=railX-.42+.33*settle+.66*plant*plant*(3-2*plant)+(R.world(map.pool.exit[0])-railX-.57)*stride;
     pos.z=centerZ+.12*settle*(1-stride);n.view.node.rotation.y=-Math.PI/2;
     if(n.climb===1){pos.x=R.world(map.pool.exit[0]);pos.z=R.world(map.pool.exit[1]);n.activity=run.paid||n.retreat?'active':'idle';n.state=n.retreat?'retreat':run.paid?'chase':'idle';n.repath=0;}}
    n.state=n.activity;n.view.activity={kind:n.activity,progress:n.climb||0,railX,centerZ};n.view.animate(dt,n.activity==='climb'&&n.climb>.70?1.8:0,false);if(n.activity!=='active')continue;
   }
   if(n.retreat&&['sleep','waking'].includes(n.activity)){pos.x=R.world(room.bedside[0]);pos.z=R.world(room.bedside[1]);n.activity='active';}
   n.view.activity={kind:'stand'};
   if(n.activity==='idle'&&!n.retreat&&!run.paid){n.state='idle';n.view.animate(dt,0,false);continue;}
   if(n.activity==='idle'&&!n.retreat&&!entered&&n.alert<=0&&!(run.paid&&dist<12&&R.sight(map,pos,p))){n.state='idle';n.view.animate(dt,0,false);continue;}
   if(entered&&n.activity==='idle'){n.activity='active';n.state='chase';n.lastSeen={x:p.x,z:p.z};n.search=7;}
   const sees=run.paid&&!n.retreat&&dist<15+run.floor*2&&R.sight(map,pos,p);
   if(sees){n.activity='active';n.state='chase';n.lastSeen={x:p.x,z:p.z};n.search=7;}else if(n.state==='chase'){n.state='search';n.target=n.lastSeen;n.repath=0;}else if(n.state==='search'){n.search-=dt;if(n.search<=0){n.state='wander';n.target=null;}}
   if(n.retreat)n.state='retreat';
   if(n.repath<=0){n.repath=.45+n.id*.013;if(n.state==='chase')n.target={x:p.x,z:p.z};else if(n.state==='search'){if(n.lastSeen&&Math.hypot(pos.x-n.lastSeen.x,pos.z-n.lastSeen.z)>1)n.target=n.lastSeen;else{const cells=map.spawns.filter(c=>Math.hypot(R.world(c[0])-pos.x,R.world(c[1])-pos.z)<10);const c=cells[Math.floor(Math.random()*cells.length)];if(c)n.target={x:R.world(c[0]),z:R.world(c[1])};}}
    else if(!n.target||Math.hypot(pos.x-n.target.x,pos.z-n.target.z)<.7){const choices=map.spawns.filter(c=>n.state!=='retreat'||Math.hypot(R.world(c[0])-p.x,R.world(c[1])-p.z)>15);const c=choices[(n.id+Math.floor(ambientTime*.23))%choices.length]||map.spawns[0];n.target={x:R.world(c[0]),z:R.world(c[1])};}n.route=n.target?R.path(map,pos,n.target):[];}
   let target=n.route[0];if(target&&Math.hypot(target.x-pos.x,target.z-pos.z)<.22){n.route.shift();target=n.route[0];}if(sees&&R.sight(map,pos,p))target=p;
   let speed=n.speed*(n.state==='wander'?.43:n.state==='retreat'?1.5:1);if(!run.paid)speed*=.5;
   if(target){const dx=target.x-pos.x,dz=target.z-pos.z,d=Math.hypot(dx,dz);if(d>.1){const door=map.doors.find(a=>!a.open&&Math.hypot(R.world(a.x)-pos.x,R.world(a.z)-pos.z)<2.8&&Math.hypot(R.world(a.x)-target.x,R.world(a.z)-target.z)<1);if(door)door.open=true;
     const step=Math.min(d,speed*dt);move(pos,dx/d*step,dz/d*step,.24);const angle=Math.atan2(dx,dz)+Math.PI,delta=Math.atan2(Math.sin(angle-n.view.node.rotation.y),Math.cos(angle-n.view.node.rotation.y));n.view.node.rotation.y+=delta*Math.min(1,dt*9);
    }else speed=0;}else speed=0;
   // Soft separation avoids a whole pursuit group occupying the same point.
   for(const other of npcs)if(other.id<n.id){const q=other.view.node.position,dx=pos.x-q.x,dz=pos.z-q.z,d=Math.hypot(dx,dz);if(d>.001&&d<.48)move(pos,dx/d*dt*.3,dz/d*dt*.3,.24);}
   n.view.animate(dt,speed,n.shield>0&&!n.retreat);n.view.node.position.y+=stairsHeight(pos.x,pos.z);
   if(sees&&dist<1.15&&n.attack<=0){n.attack=1.2;const amount=R.steal(run);if(amount){lossTimer=.8;$('loss').textContent='−$'+amount;$('hurt').style.opacity='.2';sound(170,.2,'square',.08,70);toast('SERVICE CHARGE! −$'+amount,1.1);updateHud();if(run.ended){end();return;}}}
  }
  if(receptionist){
   receptionist.guardRemaining=Math.max(0,(receptionist.guardRemaining||0)-dt);
   receptionist.animate(dt,0,receptionist.guardRemaining>0);
  }
 }
 function updateRaid(dt){
  if(!run.raid)return;
  if(!raid){raid=HotelRaid.create();toast('POLICE RAID! Officers entering through every ground-floor entrance. No exits.',7);updateHud();}
  const result=HotelRaid.step(raid,dt,run.floor,art.camera.position,map);sirenClock-=dt;if(sirenClock<=0){sound(600,.65,'sine',.08,1000);sirenClock=1.3;}
  for(const officer of raid.officers){let view=policeViews[officer.id];if(officer.floor!==run.floor){view?.node.setEnabled(false);continue;}if(!view)view=policeViews[officer.id]=art.officer(officer.id);view.node.setEnabled(true);view.node.position.set(officer.x,stairsHeight(officer.x,officer.z),officer.z);view.node.rotation.y=officer.yaw;view.animate(officer.walk,officer.cooldown>.65&&officer.cooldown<=.85);}
  for(const [id,mesh] of policeShotViews)if(!raid.shots.some(s=>s.id===id&&s.floor===run.floor)){mesh.dispose();policeShotViews.delete(id);}
  for(const shot of raid.shots)if(shot.floor===run.floor){let mesh=policeShotViews.get(shot.id);if(!mesh){mesh=B.MeshBuilder.CreateSphere('police tracer',{diameter:.07,segments:4},art.scene);mesh.material=art.policeTracer;mesh.isPickable=false;policeShotViews.set(shot.id,mesh);}mesh.position.set(shot.x,1.4,shot.z);}
  if(result.fired)sound(90,.12,'sawtooth',.18,35);
  if(result.hit){run.caught=true;run.ended=true;$('hurt').style.opacity='.7';sound(65,.4,'triangle',.15,30);end();}
 }
 function attract(time,dt=0){
  const phase=Math.floor(time/7)%4,local=time%7,shots=[[28.8,6,0,'HOLD ON TO YOUR WALLET.'],[34,64.8,-1.57,'POOL ACCESS · SURPRISE FEES INCLUDED'],[49,6,.95,'COMPLIMENTARY BREAKFAST. COSTLY COMPANY.'],[36,36,0,'AIM HIGH · KEEP MOVING · FIND THE STAIRS']];
  const [x,z,a,caption]=shots[phase];art.camera.position.set(x,1.68,z);art.camera.rotation.set(phase===3?-.025:phase===1?.16:.03,a+(phase===3?0:Math.sin(time*.2)*.06),0);frame.classList.toggle('attract-tour',phase!==0);$('attract-caption').textContent=caption;gun.setEnabled(phase===3);gun.position.y=-.12;
  // Reuse the real guest models in isolated, staged demo vignettes. Starting a run rebuilds all residents.
  for(const n of npcs)n.view.node.setEnabled(false);
  const actor=(i,x,z,kind,rotation=0,speed=0,guard=false)=>{const n=npcs[i];if(!n)return;n.view.node.setEnabled(true);n.view.node.position.set(x,0,z);n.view.node.rotation.y=rotation;n.retreat=false;n.resistance=10000;n.activity=kind;n.shield=guard?1:0;n.view.guardStyle=(i+Math.floor(local/2))%3;n.view.activity={kind};n.view.time=time+i*.7;n.view.walkTime=time*Math.max(.35,speed/1.45);n.view.animate(dt,speed,guard);};
  if(receptionist){receptionist.node.setEnabled(phase===0);receptionist.animate(dt,0,false);}
  if(phase===0){actor(0,25.8+local*.35,8.2,'stand',Math.PI/2,.8);actor(1,31.7,10.8-local*.15,'stand',0,.55);}
  if(phase===1){actor(0,26.5+Math.sin(local*.65),64.2,'swim',Math.cos(local*.65)>0?Math.PI/2:-Math.PI/2);actor(1,23.8+Math.sin(local*.65+2),65.6,'swim',Math.cos(local*.65+2)>0?Math.PI/2:-Math.PI/2);actor(2,31.2,66.6-local*.2,'stand',0,.65);}
  if(phase===2){actor(0,52.8,9.6,'eating');actor(1,57.6,9.6,'eating');actor(2,61,6.5+local*.25,'stand',Math.PI,.65);}
  if(phase===3){for(let i=0;i<3;i++)actor(i,36+(i===1?-.9:i===2?.9:0),42+i*1.2-local*.3,'stand',0,1.2,(local+i*.45)%1.8>.6);const shot=Math.floor(time/1.2);if(shot!==attractShot&&dt>0){attractShot=shot;releaseShot();}}
  projectiles(dt);
 }

 function update(dt){if(!art.readyState)return;ambientTime+=dt;art.update(dt);if(mode!=='playing'){if(mode==='title'){attract(ambientTime,dt);}return;}
  run.time+=dt;shotTimer=Math.max(0,shotTimer-dt);recoil=Math.max(0,recoil-dt*6);music(dt);
  const forward=Number(keys.has('KeyW'))-Number(keys.has('KeyS')),side=Number(keys.has('KeyD'))-Number(keys.has('KeyA')),length=Math.hypot(forward,side)||1,speed=(keys.has('ShiftLeft')||keys.has('ShiftRight')?5.8:3.6)*dt;
  move(art.camera.position,(Math.sin(yaw)*forward+Math.cos(yaw)*side)/length*speed,(Math.cos(yaw)*forward-Math.sin(yaw)*side)/length*speed);
  art.camera.position.y=1.68+stairsHeight(art.camera.position.x,art.camera.position.z)+(forward||side?Math.sin(ambientTime*11)*.025:0);art.camera.rotation.set(pitch,yaw,0);gun.position.z=.28-recoil*.1;gun.rotation.x=-recoil*.16;gun.position.y=-.21+(forward||side?Math.sin(ambientTime*11)*.012:0);
  if(firing)fire();if(windup>0){windup=Math.max(0,windup-dt);if(windup===0)releaseShot();}if(gun.metadata?.pumpGrip)gun.metadata.pumpGrip.position.y=.025+(windup>0?Math.sin((1-windup/.18)*Math.PI)*.025:0);projectiles(dt);updateNPCs(dt);if(mode!=='playing')return;updateRaid(dt);if(mode!=='playing')return;interactTarget=interaction();$('prompt').textContent=interactTarget?.label||'';
  toastTimer-=dt;if(toastTimer<=0)$('toast').textContent='';hitTimer-=dt;if(hitTimer<=0)$('hit').textContent='';lossTimer-=dt;if(lossTimer<=0){$('loss').textContent='';$('hurt').style.opacity='0';}
 }
 $('start').onclick=start;$('settings').onclick=()=>showSettings(false);$('scores').onclick=scores;$('controls').onclick=()=>{mode='controls';dialog('GUEST HANDBOOK','<div class="controls-grid"><b>W A S D</b><span>Move through the hotel</span><b>MOUSE</b><span>Aim left/right and up/down (near-vertical)</span><b>LEFT CLICK</b><span>Fire a load (hold for automatic fire)</span><b>SHIFT</b><span>Sprint</span><b>E</b><span>Doors and stairs</span><b>ESCAPE</b><span>Pause / release mouse</span></div><p>Head hits remove 100 resistance; torso / legs 50; shielding arms 15. More resistant guests need more hits. Repelled guests retreat and cannot steal. Cover breaks line of sight, but guests search rooms and open doors.</p>',[['BACK',title,true]]);};
 addEventListener('keydown',e=>{if(mode==='playing'&&['KeyW','KeyA','KeyS','KeyD','ShiftLeft','ShiftRight','KeyE','Space'].includes(e.code))e.preventDefault();if(e.code==='Escape'){if(mode==='playing')pause();return;}if(mode!=='playing')return;keys.add(e.code);if(e.code==='KeyE'&&!e.repeat)interact();});addEventListener('keyup',e=>keys.delete(e.code));
 function look(dx,dy){yaw+=dx*.0022*settings.sensitivity;const limit=89*Math.PI/180;pitch=Math.max(-limit,Math.min(limit,pitch+dy*.0022*settings.sensitivity));}
 const lookEvent=window.PointerEvent?'pointermove':'mousemove';
 document.addEventListener(lookEvent,e=>{
  if(mode!=='playing'||document.pointerLockElement!==canvas)return;
  if(e.pointerType&&e.pointerType!=='mouse')return;
  look(e.movementX,e.movementY);
 });
 function startFiring(e){
  if((e.pointerType&&e.pointerType!=='mouse')||e.button!==0||firing||mode!=='playing')return;
  firing=true;
  if(document.pointerLockElement!==canvas)lock();
  fire();
 }
 canvas.addEventListener('pointerdown',startFiring);
 canvas.addEventListener('mousedown',startFiring);
 function updateMouseButtons(e){
  if((!e.pointerType||e.pointerType==='mouse')&&!(e.buttons&1))firing=false;
 }
 addEventListener('pointerup',updateMouseButtons);
 addEventListener('mouseup',updateMouseButtons);
 addEventListener('pointermove',updateMouseButtons);
 addEventListener('pointercancel',e=>{if(e.pointerType==='mouse')firing=false;});
 canvas.addEventListener('contextmenu',e=>e.preventDefault());
 document.addEventListener('pointerlockchange',()=>{if(!document.pointerLockElement&&mode==='playing')pause();});addEventListener('blur',()=>{if(mode==='playing')pause();});document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='playing')pause();});
 title();let last=performance.now();engine.runRenderLoop(()=>{const now=performance.now(),dt=Math.min(.05,(now-last)/1000);last=now;update(dt);art.scene.render();});
 // Read-only diagnostics; mutation helpers only exist on a loopback test page.
 window.HotelHeadshots={state:()=>({mode,...run,npcs:npcs.map(n=>({id:n.id,state:n.state,activity:n.activity,role:n.role,guardStyle:n.guardStyle,resistance:n.resistance,shield:n.shield,x:n.view.node.position.x,z:n.view.node.position.z})),position:art.camera.position.asArray(),bullets:bullets.length,splats:splats.length,meshes:art.scene.meshes.length,reactions:reactions.status}),get ready(){return art.readyState&&mode!=='intro';}};
 if(['127.0.0.1','localhost'].includes(location.hostname)&&new URLSearchParams(location.search).has('test'))window.HotelHeadshots.test={get raid(){return raid;},get reactions(){return reactions;},get scene(){return art.scene;},get map(){return map;},get run(){return run;},get npcs(){return npcs;},get art(){return art;},teleport(x,z,y=0){art.camera.position.x=x;art.camera.position.z=z;yaw=y;pitch=0;},aim(y,p=0){yaw=y;pitch=p;art.camera.rotation.set(pitch,yaw,0);},attract,splatter,get liquid(){return liquid;},look,interact,fire,load(index){saveFloor();run.floor=index;loadFloor(index);},tick:update,resume(){mode='playing';$('dialog').hidden=true;},end,steal(){R.steal(run);updateHud();if(run.ended)end();}};
})();
