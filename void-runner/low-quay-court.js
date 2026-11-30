/* LOW QUAY: the main walk, the side-passage windows and the food court (the owner's requests, 27-28 Nov 2026; the city redesign of 28 Nov after his concept map).
   - The MAIN WALK runs straight north from the top of the station stairs, over the footbridge, between the core blocks and into the food court (low-quay.js WALK, ROWS).
     Nothing stands on it: no windows, no stalls, no lamps.
   - The dancer WINDOWS are on the narrower SIDE PASSAGES: on each inner block's face along its passage (west of the walk on the west inner blocks, east on the east),
     a row of shallow lit booths behind tinted glass, softly lit red (BOOTH_LIGHT, owner 28 Nov 2026), curtains half drawn and a dance pole in each booth.
     Each window has a stable SLOT id (lq-window-01 ...) for casting dancers in code; slot ids are never drawn in the game (no text, no map label).
     WINDOW_ANCHORS lists, per window, where a dancer would stand and which way she faces (yaw, radians; 0 = facing +z); the default (WINDOW_YAW) faces out through the
     glass to the passage, changeable per anchor (windowAnchors).
   - The FOOD COURT, centred on the main walk at its north end: an open plaza with shared tables, hanging coloured lanterns and coloured washes; stairs on the west and east
     sides up to an elevated walkway that wraps the west, north and east sides under a canopy (steel frame, translucent panels), railings overlooking the court.
     Exactly two mirrored food stand spots (STANDS), one each side at the foot of the walkway, each holding the existing built stall as a placeholder (the owner decides later).
   Pedestrian only; coloured light only. The layout, the walk height and the collision are plain data (Node-tested, tests/low-quay-court.test.cjs, low-quay-city.test.cjs). */
(function(root){
 'use strict';
 const node=typeof module!=='undefined'&&module.exports,LQ=node?require('./low-quay.js'):root.VoidLowQuay;   // low-quay.js loads first (its ROWS, AXIS and WALK are the city plan)
 const {AXIS,ROWS,mirrorX}=LQ,P=Math.PI;
 // Metres, Low Quay's own space, measured from the quay city's ground (CITY_Y above the tarmac).
 const PLAZA={x0:AXIS-24,x1:AXIS+24,z0:416,z1:455.5},U=4.5,BAND=4;   // the plaza, centred on the walk; the walkway is U above it, bands BAND wide on the west, north and east
 const WALK={x0:LQ.WALK.x0,x1:LQ.WALK.x1,z0:LQ.STAIRS[1],z1:PLAZA.z0};
 const ALLEY=WALK;   // the older name for the walk
 const BOOTH={depth:2.6,height:3.6,width:3,pitch:4.5};   // each window booth is set BOOTH.depth into its block's ground floor
 // The faces carrying windows: each inner block's face on its side passage. into: the direction (x) from the face into the block (the booth's depth).
 const WINDOW_FACES=[...ROWS.map(r=>({side:'west',row:r.id,x:mirrorX(WALK.x1+r.inner),into:1,z0:r.z0,z1:r.z1})),...ROWS.map(r=>({side:'east',row:r.id,x:WALK.x1+r.inner,into:-1,z0:r.z0,z1:r.z1}))];
 // The booths' light (owner, 28 Nov 2026: red, dim and sensual): one colour for the set, a default and not a rule. BOOTH_LIGHT.windows overrides it per window
 // (window index or slot id -> '#rrggbb'). It drives only the booths' own lit back wall, curtain glow, light strip and floor glow; no other Low Quay light reads it. The key colour is never white.
 // BOOTH_LIGHT.fill (owner, 28 Nov 2026: "a small amount of white light in each dancing room behind the glass"): a faint white ceiling lamp and floor pool inside
 // every booth, under the red. amount 0..1 (0 turns it off); a default, not a rule. Glow only: no real light is added.
 const BOOTH_LIGHT={color:'#8a0f2a',windows:{},fill:{color:'#ffffff',amount:.38}};
 /* WINDOWS, in slot order: the west side's faces from south to north, then the east side's from south to north; along each face from south to north.
    SLOT ids: lq-window-01 .. lq-window-26 (west 01-13: south row 01-04, middle 05-09, north 10-13; east 14-26: south 14-17, middle 18-22, north 23-26).
    They are stable: tests/low-quay-city.test.cjs pins every slot to its side, row and position, so a later layout change that would renumber them fails loudly. */
 const WINDOWS=[];WINDOW_FACES.forEach((f,fi)=>{const n=Math.floor((f.z1-f.z0-1)/BOOTH.pitch),start=f.z0+(f.z1-f.z0-n*BOOTH.pitch)/2+BOOTH.pitch/2;
  for(let i=0;i<n;i++)WINDOWS.push({slot:'lq-window-'+String(WINDOWS.length+1).padStart(2,'0'),side:f.side,row:f.row,face:fi,x:f.x,into:f.into,z:start+i*BOOTH.pitch});});
 const boothColor=i=>BOOTH_LIGHT.windows[i]||BOOTH_LIGHT.windows[WINDOWS[i]?.slot]||BOOTH_LIGHT.color;
 // The facing is a default, not a rule (owner, 27 Nov 2026): WINDOW_YAW faces out through the glass to the passage (-x on the west side, +x on the east);
 // windowAnchors(yaw) builds the same anchors with another facing: one value, {west,east}, or a function of (index, window). The tint is the booth's coloured light.
 const WINDOW_YAW={west:-P/2,east:P/2};
 const windowAnchors=(yaw=WINDOW_YAW)=>WINDOWS.map((w,i)=>{const y=typeof yaw==='function'?yaw(i,w):typeof yaw==='number'?yaw:yaw[w.side];
  return {id:w.slot,slot:w.slot,side:w.side,row:w.row,x:w.x+w.into*BOOTH.depth*.55,z:w.z,yaw:y,faces:y===WINDOW_YAW[w.side]?'out to the side passage':'custom',floor:'quay level (CITY_Y)',tint:boothColor(i)};});
 const WINDOW_ANCHORS=windowAnchors();
 const WINDOW_DANCERS=[
  {slot:'lq-window-01',id:'shine',name:'Shine',phase:0},
  {slot:'lq-window-03',id:'six',name:'Six',phase:.24},
  {slot:'lq-window-14',id:'mia',name:'Mia',phase:.47},
  {slot:'lq-window-16',id:'lil-pinky',name:'Lil Pinky',phase:.65},
  {slot:'lq-window-18',id:'velvet',name:'Velvet',phase:.83},
  {slot:'lq-window-20',id:'east-glow',name:'Glow',phase:.10},
  {slot:'lq-window-22',id:'east-chrome',name:'Chrome',phase:.36}
 ];
 const POLE_ROUTINE='low-quay-pole-routine';
 const STAIR={z0:417,z1:429};                                 // the two flights (west and east bands) rise from z0 to z1
 const W_BAND=[PLAZA.x0-BAND,PLAZA.x0],E_BAND=[PLAZA.x1,PLAZA.x1+BAND],N_BAND=[PLAZA.z1,PLAZA.z1+BAND+1];   // the north band ends at the canal path
 // Exactly two food stand spots, mirrored across the walk, one each side at the foot of the walkway, facing into the court (the owner decides what goes there).
 // The named counters retain the original placeholder bays and collision footprints.
 const STANDS=[
  {id:'lq-food-stand-west',side:'west',x:PLAZA.x0+1.1,z:440,yaw:P/2,name:'Between the Buns',
   item:'low-quay-footlong',dish:'Grilled Footlong',price:12,color:'#45a9ff',
   slogans:['Size Matters.','More Meat Between Your Buns.','Footlong Satisfaction.','Grab It With Both Hands.']},
  {id:'lq-food-stand-east',side:'east',x:mirrorX(PLAZA.x0+1.1),z:440,yaw:-P/2,name:'Taco Socket',
   item:'low-quay-loaded-taco',dish:'Fully Loaded Taco',price:12,color:'#ff4cae',
   slogans:['Get Stuffed.','Hot, Juicy & Fully Loaded.','Plug Into the Flavor.','Eat Outside the Box.']}
 ];
 const approach=s=>[s.x+Math.sin(s.yaw)*1.6,1.7,s.z];
 const interactions=()=>STANDS.map(s=>({id:s.id,vendor:s.id,action:'catalog-vendor',label:'ORDER • '+s.name.toUpperCase(),position:approach(s),range:1.4}));
 const CANOPY_ID='lowquay:taco-socket-canopy';
 const models=quality=>quality==='low'?{}:{[CANOPY_ID]:{src:'assets/models/low-quay/taco-socket-canopy.glb'}};
 const STALLS=STANDS;
 // Shared tables in two mirrored pairs of columns, leaving the walk's own width clear down the middle of the court.
 const TABLES=[];for(const z of [426,434,442])for(const d of [8,14])TABLES.push({x:AXIS-d,z},{x:AXIS+d,z});
 const inBand=(x,z)=>(x>=W_BAND[0]&&x<W_BAND[1]&&z>=PLAZA.z0&&z<N_BAND[1])||(x>=E_BAND[0]&&x<E_BAND[1]&&z>=PLAZA.z0&&z<N_BAND[1])||(z>=N_BAND[0]&&z<N_BAND[1]&&x>=W_BAND[0]&&x<E_BAND[1]);
 // Walk height above the quay ground: 0 in the court and the alleys, U on the walkway, a straight ramp on the two flights.
 function heightAt(x,z){if(!inBand(x,z))return 0;if(z>=N_BAND[0])return U;return z<=STAIR.z0?0:z>=STAIR.z1?U:U*(z-STAIR.z0)/(STAIR.z1-STAIR.z0);}
 const inCourt=(x,z)=>x>=W_BAND[0]&&x<E_BAND[1]&&z>=PLAZA.z0-2&&z<N_BAND[1];
 function solids(){const S=[],W=(id,x0,x1,z0,z1,h=1.1)=>S.push({id:'court-'+id,position:[(x0+x1)/2,h/2,(z0+z1)/2],size:[x1-x0,h,z1-z0]});
  // railings on the walkway's inner edge (open at the foot of each flight), and on the north band's outer edge over the canal path (the bands' west and east outer
  // sides are the blocks beside the court)
  W('rail-w',PLAZA.x0-.3,PLAZA.x0,STAIR.z0+.6,PLAZA.z1);W('rail-e',PLAZA.x1,PLAZA.x1+.3,STAIR.z0+.6,PLAZA.z1);W('rail-n',PLAZA.x0-.3,PLAZA.x1+.3,PLAZA.z1,PLAZA.z1+.3);
  W('out-n',W_BAND[0],E_BAND[1],N_BAND[1],N_BAND[1]+.3);
  STANDS.forEach((s,i)=>{const along=Math.abs(Math.sin(s.yaw))>.5;W('stall-'+i,s.x-(along?.8:1.7),s.x+(along?.8:1.7),s.z-(along?1.7:.8),s.z+(along?1.7:.8),1.2);});
  TABLES.forEach((t,i)=>W('table-'+i,t.x-.5,t.x+.5,t.z-1.6,t.z+1.6,.8));
  return S;}
 const api={WALK,ALLEY,BOOTH,WINDOW_FACES,BOOTH_LIGHT,boothColor,WINDOWS,WINDOW_YAW,windowAnchors,WINDOW_ANCHORS,WINDOW_DANCERS,POLE_ROUTINE,PLAZA,U,BAND,STAIR,W_BAND,E_BAND,N_BAND,STANDS,STALLS,TABLES,inBand,heightAt,inCourt,solids,interactions,models};
 if(node){module.exports=api;return;}

 function stageWindowDancers({B,scene,parent,Y}){
  const seats=WINDOW_DANCERS.map(dancer=>({dancer,anchor:WINDOW_ANCHORS.find(a=>a.slot===dancer.slot),retryAt:0}));
  let disposed=false,approached=false,loading=0;
  async function load(seat){
   const {dancer,anchor}=seat;
   seat.loading=true;loading++;
   let container,actor;
   try{
    const src='assets/models/low-quay/dancers/'+dancer.id+'.vrpak';
    container=await root.VoidAssets.loadContainer({src},scene,undefined,src);
    if(disposed||scene.isDisposed){container.dispose();return;}
    const group=container.animationGroups.find(g=>g.name===POLE_ROUTINE);
    if(!group)throw Error('Missing '+POLE_ROUTINE);
    actor=new B.TransformNode('lq-window-dancer-'+dancer.id,scene);
    actor.parent=parent;actor.position.set(anchor.x,Y+.06,anchor.z);actor.rotation.y=anchor.yaw+Math.PI;
    actor.metadata={npc:true,character:dancer.id,name:dancer.name,slot:anchor.slot};
    for(const g of container.animationGroups)g.stop();
    for(const modelRoot of container.rootNodes)modelRoot.parent=actor;
    for(const mesh of container.meshes)mesh.isPickable=false;
    container.addAllToScene();
    group.start(true);group.goToFrame(group.from+(group.to-group.from)*dancer.phase);
    seat.model={actor,container};
   }catch(error){
    container?.dispose();actor?.dispose();
    // The asset loader's own retries can both fail during a slow scene load.
    // Keep this booth eligible while other dancers continue loading.
    seat.retryAt=performance.now()+4000;
    if(!disposed)console.warn('[Low Quay booth]',dancer.name,error.message);
   }finally{seat.loading=false;loading--;}
  }
  return {
   tick(walker){
    if(disposed||!walker||!root.VoidAssets)return;
    const distance=seat=>Math.hypot(walker.x-seat.anchor.x,walker.z-seat.anchor.z);
    approached||=seats.some(seat=>seat.anchor&&distance(seat)<55);
    if(!approached||loading>=2)return;
    const now=performance.now();
    const waiting=seats.filter(seat=>seat.anchor&&!seat.model&&!seat.loading&&seat.retryAt<=now);
    waiting.sort((a,b)=>distance(a)-distance(b));
    for(const seat of waiting.slice(0,2-loading))load(seat);
   },
   dispose(){
    disposed=true;
    for(const {model} of seats){model?.container.dispose();model?.actor.dispose();}
   }
  };
 }

 let visitorChat=null;
 function stageVisitors({B,scene,parent,Y}){
  const Q=root.VoidLowQuay,clubs=root.VoidLowQuayClub.VENUES;
  const visitors=[
   {id:'lq-visitor-indie',name:'Indie',window:'lq-window-20',firstClub:0,firstStand:1,line:'Taco Socket first. Then I’m going to see who’s on at Hardwired.'},
   {id:'lq-visitor-sable',name:'Sable',window:'lq-window-01',firstClub:1,firstStand:0,line:'There’s always something going on in the side passages. Have you seen the window shows yet?'}
  ];
  const point=(position,extra)=>({x:position[0],z:position[2],...extra});
  const solids=Q.solids();
  let last=null,disposed=false;
  for(const actor of visitors){
   const booth=WINDOWS.find(w=>w.slot===actor.window);
   const watch={x:booth.x-booth.into*2.7,z:booth.z,yaw:booth.into*Math.PI/2,dwell:7,activity:'watching'};
   const clubStops=i=>{
    const club=clubs[i],entrance=point(club.doorTarget);
    return [entrance,{...club.APPROACH.floor,dwell:10,activity:'visiting '+club.name},entrance];
   };
   const foodStops=[actor.firstStand,1-actor.firstStand].map(i=>{
    const stand=STANDS[i];
    return point(approach(stand),{yaw:stand.yaw+Math.PI,dwell:6,activity:'ordering',order:'One '+stand.dish+', please.'});
   });
   actor.stops=[watch,...clubStops(actor.firstClub),foodStops[0],...clubStops(1-actor.firstClub),foodStops[1]];
   actor.at={x:watch.x,z:watch.z};actor.yaw=watch.yaw;actor.wait=watch.dwell;actor.index=0;
  }
  async function load(actor){
   actor.loading=true;
   let container;
   try{
    const src='assets/models/low-quay/visitors/'+actor.id+'.vrpak';
    container=await root.VoidAssets.loadContainer({src},scene,undefined,src);
    if(disposed||scene.isDisposed){container.dispose();return;}
    const clips=Object.fromEntries(['Walking','idle','watch','talk'].map(name=>[name,container.animationGroups.find(g=>g.name===name)]));
    if(Object.values(clips).some(clip=>!clip))throw Error('Visitor animation set incomplete');
    actor.node=new B.TransformNode(actor.id,scene);actor.node.parent=parent;
    actor.node.metadata={npc:true,character:actor.id,name:actor.name};
    for(const child of container.rootNodes)child.parent=actor.node;
    for(const mesh of container.meshes)mesh.isPickable=false;
    container.addAllToScene();
    for(const [name,clip] of Object.entries(clips)){
     clip.start(true);clip.weight=name==='watch'?1:0;
    }
    actor.container=container;actor.clips=clips;actor.pose='watch';
    actor.interaction={id:actor.id,action:'low-quay-visitor-talk',name:actor.name,label:'TALK • '+actor.name.toUpperCase(),line:actor.line,position:[actor.at.x,1.7,actor.at.z],range:2.2};
    actor.interactions=typeof walkingLocation!=='undefined'?walkingLocation?.interactions:null;
    actor.interactions?.push(actor.interaction);
   }catch(error){container?.dispose();actor.node?.dispose();actor.node=null;actor.retryAt=performance.now()+8000;if(!disposed)console.warn('[Low Quay visitor]',actor.name,error.message);}
   finally{actor.loading=false;}
  }
  return {
   tick(time,player){
    if(disposed||!player||!root.VoidAssets||!root.VoidNPCEscort)return;
    const dt=last===null?0:Math.min(.1,Math.max(0,time-last));last=time;
    for(const actor of visitors){
     if(!actor.node){
      if(player.z>=Q.STAIRS[1]&&!actor.loading&&performance.now()>=(actor.retryAt||0))load(actor);
      continue;
     }
     let moving=false;
     const stopped=visitorChat===actor.id;
     if(!stopped&&actor.wait>0)actor.wait=Math.max(0,actor.wait-dt);
     else if(!stopped){
      if(!actor.route){
       const next=(actor.index+1)%actor.stops.length,stop=actor.stops[next];
       actor.route=root.VoidNPCEscort.gridRoute(actor.at,stop,solids,{grid:.5,radius:.35,pad:18});
       if(actor.route?.length)actor.index=next;
       else{actor.route=null;actor.wait=2;}
      }
      const target=actor.route?.[0];
      if(target){
       const dx=target.x-actor.at.x,dz=target.z-actor.at.z,distance=Math.hypot(dx,dz),step=1.35*dt;
       if(distance<=step){
        Object.assign(actor.at,target);actor.route.shift();
        if(!actor.route.length){
         const stop=actor.stops[actor.index];actor.route=null;actor.wait=stop.dwell||0;
         if(Number.isFinite(stop.yaw))actor.yaw=stop.yaw;
         if(stop.order&&Math.hypot(player.x-actor.at.x,player.z-actor.at.z)<6&&typeof mode!=='undefined'&&mode==='walking'&&!root.VoidConversationUI?.isOpen){
          if(typeof announce==='function')announce(actor.name+': '+stop.order);
          if(!root.VoidAudio?.voiceStatus?.active)root.VoidAudio?.speak(actor.name,stop.order,false,true,true);
         }
        }
       }else{actor.at.x+=dx*step/distance;actor.at.z+=dz*step/distance;actor.yaw=Math.atan2(dx,dz);moving=true;}
      }
     }
     actor.node.position.set(actor.at.x,Y,actor.at.z);
     if(stopped)actor.yaw=Math.atan2(player.x-actor.at.x,player.z-actor.at.z);
     const turn=actor.yaw-actor.node.rotation.y;
     actor.node.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*Math.min(1,8*dt);
     const stop=actor.stops[actor.index];
     const pose=moving?'Walking':stopped||actor.wait>3&&stop.order?'talk':stop.activity==='watching'?'watch':'idle';
     if(pose!==actor.pose){
      actor.pose=pose;
      actor.fade={elapsed:0,from:Object.fromEntries(Object.entries(actor.clips).map(([name,clip])=>[name,clip.weight]))};
     }
     if(actor.fade){
      const f=actor.fade,t=Math.min(1,(f.elapsed+=dt)/.24),mix=t*t*(3-2*t);
      for(const [name,clip] of Object.entries(actor.clips))clip.weight=f.from[name]*(1-mix)+(name===pose?mix:0);
      if(t===1)actor.fade=null;
     }
     actor.interaction.position[0]=actor.at.x;actor.interaction.position[2]=actor.at.z;
    }
   },
   dispose(){
    disposed=true;
    visitorChat=null;
    for(const actor of visitors){
     const index=actor.interactions?.indexOf(actor.interaction)??-1;
     if(index>=0)actor.interactions.splice(index,1);
     actor.container?.dispose();actor.node?.dispose();
    }
   }
  };
 }
 setTimeout(()=>{
  if(typeof VoidInteractions!=='undefined')VoidInteractions.register('low-quay-visitor-talk',({item,resume})=>{
   if(typeof talk==='function'){
    visitorChat=item.id;
    talk('',[{who:item.name,text:item.line,ambient:true}],()=>{visitorChat=null;resume();},'CLOSE');
   }
   else resume();
  });
 },300);

 // ================= browser: the build (called from low-quay-city.js with its helpers; the quay ground is at Y) =================
 api.build=function(c){
  const {B,scene,parent,K,place,mat,glow,tex,sprite,owned,steel,dark,concD,conc,amber,Y,quality}=c,low=quality==='low',mid=(a,b)=>(a+b)/2;
  const S=K();
  // ---------- the side-passage windows: one built booth per booth colour (boothColor), placed along each window face ----------
  const {depth:bd,height:bh,width:bw,pitch}=BOOTH,turn=w=>w.into>0?0:P;   // the booth is built facing -x with its depth along +x; the east side's turned round
  const frameM=mat('court-frame','#1a1418',{spec:.4,pow:60}),wallM=mat('court-booth-wall','#120c12',{spec:.1}),glassM=new B.StandardMaterial('lq-court-glass',scene);
  glassM.diffuseColor=B.Color3.FromHexString('#120a14');glassM.alpha=.32;glassM.specularColor=new B.Color3(.7,.5,.7);glassM.specularPower=140;glassM.backFaceCulling=false;owned.push(glassM);
  const colours=[...new Set(WINDOWS.map((w,i)=>boothColor(i)))],boothKits=colours.map((hex,k)=>{const t=tex('court-booth-'+k,256,256,(g,w,h)=>{const gr=g.createRadialGradient(w*.5,h*.62,8,w*.5,h*.6,w*.7);gr.addColorStop(0,hex);gr.addColorStop(.45,hex+'aa');gr.addColorStop(1,'#12060e');g.fillStyle=gr;g.fillRect(0,0,w,h);});
    const back=new B.StandardMaterial('lq-court-boothback-'+k,scene);back.diffuseColor=B.Color3.Black();back.emissiveTexture=t;back.disableLighting=true;back.specularColor=B.Color3.Black();t.level=1.8;owned.push(back);
    const cur=tex('court-curtain-'+k,128,256,(g,w,h)=>{g.clearRect(0,0,w,h);for(let x=0;x<w;x+=8){const a=.35+.3*Math.sin(x*.4);g.fillStyle='rgba(60,12,40,'+a.toFixed(2)+')';g.fillRect(x,0,8,h);}},true);
    const curM=new B.StandardMaterial('lq-court-curtain-'+k,scene);curM.diffuseTexture=cur;curM.useAlphaFromDiffuseTexture=true;curM.emissiveColor=B.Color3.FromHexString(hex).scale(.45);curM.specularColor=B.Color3.Black();curM.backFaceCulling=false;owned.push(curM);
    const strip=glow('court-strip-'+k,hex,1.1),floorGlow=sprite('court-floor-'+k,tex('court-floorglow-'+k,128,128,(g,w,h)=>{const gr=g.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,hex+'88');gr.addColorStop(1,hex+'00');g.fillStyle=gr;g.fillRect(0,0,w,h);},true),true);
    const k2=K();
    k2.box(wallM,.1,bh,bw,bd-.05,bh/2,0);k2.plane(back,bw-.1,bh-.4,bd-.11,bh/2,0,-P/2);                                  // the lit back wall (faces the alley, -x)
    for(const s of [-1,1])k2.box(wallM,bd,bh,.1,bd/2,bh/2,s*bw/2);k2.box(wallM,bd,.1,bw,bd/2,bh-.05,0);k2.box(mat('court-booth-floor','#1a0e14',{spec:.5,pow:80}),bd,.06,bw,bd/2,.03,0);
    k2.box(glassM,.04,bh-.75,bw-.1,.06,.25+(bh-.75)/2,0);for(const s of [-1,1])k2.plane(curM,.9,bh-.8,.35,.3+(bh-.8)/2,s*(bw/2-.5),-P/2);   // the glass, the curtains drawn to the sides
    k2.box(strip,.05,.04,bw-.2,.12,bh-.42,0);k2.box(frameM,.2,.25,bw,.05,.12,0);k2.plane(floorGlow,2.4,2.4,bd*.5,.08,0,0,P/2);
    const F=BOOTH_LIGHT.fill||{},fa=Math.max(0,Math.min(1,+F.amount||0));
    if(fa>0){const fh=F.color||'#ffffff',lamp=glow('court-fill-lamp-'+k,fh,.8+fa),pool=sprite('court-fill-pool-'+k,tex('court-fillpool-'+k,128,128,(g,w,h)=>{const gr=g.createRadialGradient(64,64,0,64,64,64),[r,gg,b]=[1,3,5].map(q=>parseInt(fh.slice(q,q+2),16));gr.addColorStop(0,'rgba('+r+','+gg+','+b+','+(fa*1.4).toFixed(2)+')');gr.addColorStop(1,'rgba('+r+','+gg+','+b+',0)');g.fillStyle=gr;g.fillRect(0,0,w,h);},true),true);
     const beam=sprite('court-fill-beam-'+k,tex('court-fillbeam-'+k,128,256,(g,w,h)=>{const [r,gg,b]=[1,3,5].map(q=>parseInt(fh.slice(q,q+2),16));for(let y=0;y<h;y++){const t=y/h,half=w*(.12+.38*t),a=fa*.55*(1-t*.55);const gr=g.createLinearGradient(w/2-half,0,w/2+half,0);gr.addColorStop(0,'rgba('+r+','+gg+','+b+',0)');gr.addColorStop(.5,'rgba('+r+','+gg+','+b+','+a.toFixed(3)+')');gr.addColorStop(1,'rgba('+r+','+gg+','+b+',0)');g.fillStyle=gr;g.fillRect(0,y,w,1);}},true),true);
     k2.box(lamp,.5,.03,.5,bd*.76,bh-.12,0);k2.plane(pool,1.6,1.6,bd*.55,.09,0,0,P/2);k2.plane(beam,1.8,bh-.2,bd*.76,(bh-.2)/2,0,-P/2);}   // the ceiling lamp sits behind the pole mount
    return k2.done('court-booth-'+k);});
  const shaft=mat('court-pole-shaft','#a3a4af',{spec:.88,pow:125,em:'#493038'});
  const collars=mat('court-pole-collars','#57515d',{spec:.54,pow:80,em:'#27161f'});
  const pole=K(),base=.06,ceiling=bh-.1,foot=.05,cap=.05,tessellation=low?10:18;
  pole.cyl(collars,.13,foot,0,base+foot/2,0,tessellation);
  pole.cyl(collars,.10,cap,0,ceiling-cap/2,0,tessellation);
  pole.cyl(shaft,.0225,ceiling-cap-base-foot,0,mid(base+foot,ceiling-cap),0,tessellation);
  const poleKit=pole.done('court-dance-pole');
  for(const {x,z} of WINDOW_ANCHORS)place(poleKit,x,Y,z);
  const pier=K();pier.box(frameM,bd+.1,bh+.4,pitch-bw,(bd+.1)/2-.05,(bh+.4)/2,0);const pierKit=pier.done('court-pier');
  const cx=f=>f.x+f.into*((bd+.1)/2-.05);   // the centre of the booth row's frame, set into the block
  for(const f of WINDOW_FACES)S.box(frameM,bd+.1,.4,f.z1-f.z0,cx(f),Y+bh+.2,mid(f.z0,f.z1));   // the lintel over the row
  WINDOWS.forEach((w,i)=>{place(boothKits[colours.indexOf(boothColor(i))],w.x,Y,w.z,turn(w));place(pierKit,w.x,Y,w.z+pitch/2,turn(w));if(i===0||WINDOWS[i-1].face!==w.face)place(pierKit,w.x,Y,w.z-pitch/2,turn(w));});
  // the face ends beyond the first and last window of each block
  WINDOW_FACES.forEach((f,fi)=>{const a=f.z0,b=f.z1,ws=WINDOWS.filter(w=>w.face===fi),lo=ws[0].z-pitch/2,hi=ws[ws.length-1].z+pitch/2;if(lo-a>.05)S.box(frameM,bd+.1,bh+.4,lo-a,cx(f),Y+(bh+.4)/2,mid(a,lo));if(b-hi>.05)S.box(frameM,bd+.1,bh+.4,b-hi,cx(f),Y+(bh+.4)/2,mid(hi,b));});
  // ---------- the food court ----------
  const {x0,x1,z0,z1}=PLAZA,yU=Y+U,plinth=mat('court-plinth','#2a2228',{spec:.15}),deck=mat('court-deck','#3a3438',{spec:.4,pow:60});
  // the walkway: a plinth from the ground to the deck (stalls stand at its foot), the deck on top; the flights rise as a stepped ramp
  const band=(a0,a1,b0,b1)=>{S.box(plinth,a1-a0,U-.05,b1-b0,mid(a0,a1),Y+(U-.05)/2,mid(b0,b1));S.box(deck,a1-a0,.1,b1-b0,mid(a0,a1),yU-.05,mid(b0,b1));};
  for(const [a0,a1] of [W_BAND,E_BAND]){band(a0,a1,STAIR.z1,N_BAND[0]);const n=18,run=(STAIR.z1-STAIR.z0)/n;for(let i=0;i<n;i++){const h=U*(i+1)/n;S.box(plinth,a1-a0,h,run,mid(a0,a1),Y+h/2,STAIR.z0+run*(i+.5));if(i%3===2)S.box(amber,a1-a0,.03,.05,mid(a0,a1),Y+h+.015,STAIR.z0+run*i+.03);}
   S.box(plinth,a1-a0,.02,STAIR.z0-z0+.1,mid(a0,a1),Y+.01,mid(z0,STAIR.z0));}
  band(W_BAND[0],E_BAND[1],N_BAND[0],N_BAND[1]);
  // railings on the inner edge (posts, a top rail, a glass infill) and along the flights
  const rk=K();rk.box(steel,.08,1.05,.08,0,.52,0);rk.box(steel,.06,.06,3,0,1.05,1.5);rk.box(glassM,.03,.8,2.9,0,.5,1.5);const railKit=rk.done('court-rail');
  for(let z=STAIR.z1;z<z1-.5;z+=3){place(railKit,x0-.15,yU,z);place(railKit,x1+.15,yU,z);place(railKit,W_BAND[0]+.15,yU,z);place(railKit,E_BAND[1]-.15,yU,z);}   // inner and outer edges
  for(let x=x0;x<x1;x+=3)place(railKit,x,yU,z1+.15,P/2);
  for(const xx of [x0-.15,x1+.15]){const len=Math.hypot(STAIR.z1-STAIR.z0-.6,U*(1-.6/(STAIR.z1-STAIR.z0)));const r=S.box(steel,.06,.06,len,xx,Y+U*(.5+.3/(STAIR.z1-STAIR.z0))+1.05,mid(STAIR.z0+.6,STAIR.z1),0,-Math.atan2(U*(1-.6/(STAIR.z1-STAIR.z0)),STAIR.z1-STAIR.z0-.6));}
  // the canopy: posts on both edges of each band, a frame, translucent panels, coloured lamps beneath
  const panelM=new B.StandardMaterial('lq-court-panel',scene);panelM.diffuseColor=B.Color3.FromHexString('#2a1a3a');panelM.alpha=.5;panelM.emissiveColor=B.Color3.FromHexString('#1a0a22');panelM.specularColor=new B.Color3(.5,.4,.6);panelM.backFaceCulling=false;owned.push(panelM);
  const lampCols=[glow('court-lamp-a','#ff5a2a',1.2),glow('court-lamp-b','#ff3fa6',1.2),glow('court-lamp-c','#9a4dff',1.1),glow('court-lamp-d','#ffae5c',1.2)];
  const ck=K();ck.box(steel,.14,3.2,.14,-BAND/2+.2,1.6,0);ck.box(steel,.14,3.4,.14,BAND/2-.2,1.7,0);ck.box(steel,BAND+.3,.12,.14,0,3.3,0,0,0,.06);ck.box(panelM,BAND+.6,.04,3.1,0,3.42,0,0,0,.06);const canopy=ck.done('court-canopy');
  const lamps=lampCols.map((m,k)=>{const lk=K();lk.box(steel,.02,.5,.02,0,3.05,0);lk.cyl(m,.16,.28,0,2.7,0,12);return lk.done('court-canopy-lamp-'+k);});
  let li=0;for(let z=STAIR.z1+1;z<N_BAND[0];z+=3){place(canopy,mid(...W_BAND),yU,z,P);place(canopy,mid(...E_BAND),yU,z);place(lamps[li++%4],mid(...W_BAND),yU,z);place(lamps[li++%4],mid(...E_BAND),yU,z);}
  for(let x=W_BAND[0]+1.5;x<E_BAND[1]-1;x+=3){place(canopy,x,yU,mid(...N_BAND),-P/2);place(lamps[li++%4],x,yU,mid(...N_BAND));}
  // Both service windows face the court. The equipment and signs stay within the existing bays.
  const ssM=mat('court-steel','#9699a5',{spec:.9,pow:110}),hob=glow('court-hob','#ff5f24',1.2);
  const metal=mat('court-stall-gunmetal','#252c36',{spec:.72,pow:85,em:'#060d18'}),
   enamel=mat('court-stall-plum','#45213b',{spec:.64,pow:70,em:'#150918'}),
   bun=mat('court-stall-bread','#c38541',{spec:.15}),
   meat=mat('court-stall-grill-meat','#8e3928',{spec:.22}),
   greens=mat('court-stall-greens','#50953c',{spec:.12}),
   sauce=mat('court-stall-sauce','#d34f35',{spec:.34}),
   mustard=mat('court-stall-mustard','#d8a741',{spec:.34});
  const panel=(key,width,height,draw)=>{
   const m=new B.StandardMaterial('lq-court-'+key,scene);
   m.diffuseColor=B.Color3.Black();m.emissiveTexture=tex(key,width,height,draw);m.emissiveTexture.level=low?1:1.35;
   m.disableLighting=true;m.specularColor=B.Color3.Black();owned.push(m);
   return m;
  };
  const pill=(g,x,y,w,h)=>{g.beginPath();g.roundRect(x,y,w,h,h/2);};
  for(const st of STANDS){
   const west=st.side==='west',skin=west?metal:enamel,s=K(),accent=glow(st.id,st.color,1.55);
   const brand=panel(st.id+'-brand',1024,288,(g,w,h)=>{
    g.fillStyle='#0c0b14';g.fillRect(0,0,w,h);
    g.strokeStyle=st.color;g.lineWidth=7;g.strokeRect(8,8,w-16,h-16);
    g.save();g.translate(24,18);g.lineCap='round';g.shadowColor=st.color;g.shadowBlur=19;
    if(west){
     g.strokeStyle='#ffbf69';pill(g,26,48,236,61);g.stroke();pill(g,26,143,236,61);g.stroke();
     g.strokeStyle='#ff6c55';pill(g,10,100,270,53);g.stroke();
     g.strokeStyle='#ffd96a';g.beginPath();g.moveTo(50,128);
     for(let x=50;x<=240;x+=2)g.lineTo(x,128+8*Math.sin(x*.15));g.stroke();
    }else{
     g.strokeStyle='#ffc46a';g.beginPath();g.ellipse(145,135,123,75,0,0,Math.PI);g.closePath();g.stroke();
     g.strokeStyle='#ff66b8';g.beginPath();g.ellipse(145,133,120,64,0,Math.PI,2*Math.PI);g.stroke();
     g.strokeStyle='#a3e574';g.lineWidth=5;g.beginPath();g.moveTo(42,131);g.lineTo(59,111);g.lineTo(80,119);g.lineTo(99,99);g.moveTo(191,99);g.lineTo(209,119);g.lineTo(229,111);g.lineTo(248,131);g.stroke();
     g.strokeStyle='#ffe1a8';g.beginPath();g.arc(145,124,42,0,Math.PI*2);g.stroke();
     g.beginPath();g.moveTo(132,110);g.lineTo(132,129);g.moveTo(158,110);g.lineTo(158,129);g.stroke();
     g.beginPath();g.arc(145,145,4,0,Math.PI*2);g.stroke();
    }
    g.restore();g.fillStyle=st.color;g.font='bold 73px Arial';
    g.fillText(st.name.toUpperCase(),335,121,655);
    g.fillStyle='#f9d4bb';g.font='bold 44px Arial';g.fillText(st.slogans[0],337,198,630);
   });
   const menu=panel(st.id+'-menu',768,420,(g,w,h)=>{
    g.fillStyle='#100d18';g.fillRect(0,0,w,h);
    g.fillStyle=st.color;g.fillRect(25,23,w-50,8);g.font='bold 44px Arial';g.fillText(st.dish,25,86);
    g.fillStyle='#f6d5bb';g.font='bold 41px Arial';
    st.slogans.slice(1).forEach((line,i)=>g.fillText(line,25,157+i*67,w-50));
    g.fillStyle=st.color;g.font='30px Arial';g.fillText('ORDER AT COUNTER',25,388);
   });
   s.box(skin,3.18,1.02,.64,0,.51,.36);
   s.box(ssM,3.28,.075,.76,0,1.055,.34);
   s.box(skin,3.18,2.17,.16,0,1.09,-.69);
   s.box(ssM,3.18,.055,.55,0,1.02,-.42);
   for(const x of [-1.54,1.54]){
    s.box(ssM,.075,2.51,.075,x,1.25,.59);
    s.box(skin,.18,2.4,.17,x,1.2,-.62);
   }
   if(west){
    s.box(metal,3.35,.13,1.48,0,2.62,-.02);
    for(let i=0;i<5;i++)s.box(ssM,.024,.033,1.36,-1.28+i*.64,2.70,0);
    s.box(ssM,1.19,.13,.47,-.64,1.11,-.40);
    s.box(hob,1.06,.027,.36,-.64,1.186,-.4);
    for(let i=0;i<8;i++)s.box(ssM,.04,.024,.38,-1.11+i*.134,1.21,-.4);
    for(const z of [-.53,-.41,-.29])s.cyl(meat,.065,.54,-.65,1.257,z,10,0,P/2);
    for(const [x,m] of [[.91,sauce],[1.19,mustard]]){
     s.cyl(m,.08,.24,x,1.20,.42,10);s.cyl(ssM,.033,.045,x,1.34,.42,8);
    }
   }else{
    let canopy=null;
    if(!low)try{canopy=root.VoidAssets?.instance?.(CANOPY_ID,parent);}catch{}
    if(canopy){
     canopy.position.set(st.x,Y,st.z);
     canopy.rotation.y=st.yaw;
     // Restore the export's local X after Babylon's left-handed root conversion.
     if(!scene.useRightHandedSystem)canopy.scaling.x=-1;
     for(const mesh of canopy.getChildMeshes())mesh.isPickable=false;
    }else for(let i=-3;i<=3;i++){
     const t=i/3;
     s.box(enamel,3.28,.11,.237,0,2.68-.18*t*t,-.03+i*.21,0,Math.atan(t)*.42);
    }
    for(const [i,m] of [greens,meat,sauce,mustard].entries()){
     const x=-1.26+i*.32;
     s.box(ssM,.30,.11,.39,x,1.09,-.42);
     s.box(m,.25,.022,.32,x,1.151,-.42);
     if(!low)for(let j=0;j<5;j++)s.box(m,.044,.025,.063,x+(j%3-1)*.065,1.169,-.50+Math.floor(j/3)*.12,j);
    }
    for(let i=0;i<3;i++){
     const x=.55+i*.29;
     for(const side of [-1,1])s.box(bun,.16,.036,.33,x+side*.057,1.13,.36,0,0,side*.68);
     s.box(greens,.125,.04,.27,x,1.157,.36);
     s.box(meat,.095,.024,.23,x,1.185,.36);
    }
    s.box(hob,1.2,.035,.07,-.72,2.41,-.30);
   }
   s.box(accent,3.14,.046,.055,0,2.51,.66);
   s.box(ssM,3.20,.058,.06,0,.35,.685);
   s.box(accent,3.14,.027,.037,0,.72,.695);
   s.plane(brand,3.22,.88,0,3.02,.73,P);
   s.plane(menu,1.29,.71,.69,1.91,-.585,P);
   place(s.done('court-stall-'+st.side),st.x,Y,st.z,st.yaw);
  }
  // shared tables: a long table with six stools
  const tk=K();tk.box(mat('court-table','#2a1e1a',{spec:.3}),1,.06,3.2,0,.76,0);for(const sz of [-1.3,1.3])tk.box(steel,.8,.72,.06,0,.37,sz);for(const sx of [-.85,.85])for(const sz of [-1.1,0,1.1]){tk.cyl(ssM,.18,.05,sx,.48,sz,12);tk.cyl(steel,.03,.46,sx,.23,sz,6);}const tableKit=tk.done('court-table');
  TABLES.forEach(t=>place(tableKit,t.x,Y,t.z));
  // the court floor: wet paving tinted by the lamps (painted washes)
  const wash=(rgb,a)=>sprite('court-wash-'+rgb,tex('court-wash-'+rgb.replace(/,/g,'-'),128,128,(g,w,h)=>{const gr=g.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,'rgba('+rgb+','+a+')');gr.addColorStop(1,'rgba('+rgb+',0)');g.fillStyle=gr;g.fillRect(0,0,w,h);},true),true);
  const washes=[wash('40,115,255',.51),wash('255,41,157',.51),wash('154,77,255',.3),wash('255,174,92',.32)];
  const flat=(m,w,h,x,y,z)=>{const p=B.MeshBuilder.CreatePlane('lq-court-wash',{width:w,height:h},scene);p.material=m;p.position.set(x,y,z);p.rotation.x=P/2;p.parent=parent;p.isPickable=false;owned.push(p);};
  STALLS.forEach((st,i)=>flat(washes[i%4],5,5,st.x+Math.sin(st.yaw)*1.4,Y+.03,st.z+Math.cos(st.yaw)*1.4));TABLES.forEach((t,i)=>flat(washes[(i+1)%4],4,5,t.x,Y+.03,t.z));
  // hanging lanterns on cables across the court (one built lantern per colour, instanced)
  const lan=lampCols.map((m,k)=>{const l=K();l.cyl(m,.22,.42,0,0,0,10);l.cyl(dark,.24,.05,0,.23,0,10);l.cyl(dark,.24,.05,0,-.23,0,10);return l.done('court-lantern-'+k);});
  for(let r=0;r<5;r++){const z=PLAZA.z0+6+r*7.4;S.box(dark,x1-x0,.02,.02,mid(x0,x1),Y+5.2,z);for(let x=x0+2;x<x1-1;x+=3.2){const sag=Math.sin((x-x0)/(x1-x0)*P);place(lan[(r+Math.round(x))%4&3],x,Y+4.95-sag*.9,z);}}
  // steam over the cookers: soft sprites that rise and fade in a loop
  const steamTex=tex('court-steam',64,64,(g,w,h)=>{const gr=g.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(200,170,190,.32)');gr.addColorStop(1,'rgba(200,170,190,0)');g.fillStyle=gr;g.fillRect(0,0,w,h);},true),steamM=sprite('court-steam',steamTex,false);steamM.alpha=.8;
  const puffs=[];if(!low)STALLS.forEach((st,i)=>{const cx=st.x+Math.cos(st.yaw)*.7+Math.sin(st.yaw)*(-.8),cz=st.z-Math.sin(st.yaw)*.7+Math.cos(st.yaw)*(-.8);for(let k=0;k<3;k++){const p=B.MeshBuilder.CreatePlane('lq-court-steam',{size:.9},scene);p.material=steamM;p.billboardMode=B.Mesh.BILLBOARDMODE_ALL;p.parent=parent;p.isPickable=false;owned.push(p);puffs.push({p,x:cx,z:cz,ph:k/3+i*.13});}});
  S.done('court-static').forEach(m=>{m.isVisible=true;});   // the merged static parts are drawn (kits are hidden instancing sources)
  const dancers=stageWindowDancers(c),visitors=stageVisitors(c);
  return {tick(time,walker){dancers.tick(walker);visitors.tick(time,walker);const t=time||0;for(const f of puffs){const u=(t*.25+f.ph)%1;f.p.position.set(f.x+Math.sin(u*6+f.ph*9)*.15,Y+1.3+u*2.2,f.z);f.p.scaling.setAll(.6+u*1.6);f.p.visibility=Math.sin(u*P)*.9;}},dispose(){visitors.dispose();dancers.dispose();}};
 };
 root.VoidLowQuayCourt=api;
})(globalThis);
