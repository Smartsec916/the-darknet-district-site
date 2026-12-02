/* THE OUTSKIRTS' CONTAINER HOMES (the owner, 16 Nov 2026): past the Far South Gate the paved road stops and a rundown residential area of makeshift shipping-container
   dwellings begins, on packed gravel. Everything here is BUILT IN CODE from simple shapes (no model, no generated picture): a small container kit that stacks, offsets
   and weathers containers, adds decks and stairs, lean-tos, tarps, rooftop clutter, cables, lamps and fences, all from a fixed seed so every visit is the same place.
   PURE PART (runs in Node, tests/ncz-containers.test.cjs): PLAN, solids(), KAI_HOME, rects. BROWSER PART (below): build({B,scene,parent,quality}) -> {dispose()}.
   Low keeps plain materials and fewer props; Medium and High use physically based paint with a normal map, wet gravel, puddles and lamp lights.
   Kai Kryptos' home is ONE container reserved for him (KAI_HOME): a closed door, a lit window and a step, nothing inside, no interaction yet. Nobody lives in it yet and
   nothing here names or describes anyone (the owner, 16 Nov 2026: no character, dialogue or mission yet). No signs and no words are painted anywhere. */
(function(root){
 'use strict';
 const CL=6.06,CW=2.44,CH=2.59;   // a 20-foot container: length, width, height (metres)
 const PAINT=['#8f3b2c','#3f6177','#4c6f57','#807f78','#946f3a','#74403f','#5a5f7a'];   // faded red, blue, green, grey, ochre, brick, slate
 // A small deterministic random sequence (so the place never changes between visits).
 const rng=seed=>{let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;};};
 /* Containers. [x, z, axis ('x': long side along x, 'z': along z), stack (1-3), flags]. flags: deck (deck and stairs on the long side facing the plaza), lean (a lean-to on
    the other long side), kai (the reserved home). Footprints keep every walkway at least 2.2 m wide (tests/ncz-containers.test.cjs checks it). */
 const BASE=[
  // the west edge of the hub (the opening at z -250..-240 is the west lane) and the east edge (opening at z -248..-240)
  [38.2,-229,'z',2,'deck'],[38.2,-235.2,'z',1,''],[38.2,-253.8,'z',3,''],
  [89.8,-229,'z',2,''],[89.8,-235.2,'z',3,'deck'],[89.8,-253.8,'z',2,'lean'],
  // the south edge, closed end to end
  [39.1,-258,'x',2,''],[45.3,-258,'x',3,''],[51.5,-258,'x',1,'lean'],[57.7,-258,'x',2,''],[63.9,-258,'x',3,''],[70.1,-258,'x',2,'lean'],[76.3,-258,'x',1,''],[82.5,-258,'x',3,''],[88.7,-258,'x',2,''],
  // clusters on the plaza that make the walkways wind
  [47,-240.5,'x',2,'deck'],[76,-248,'x',2,'lean'],[58,-251,'x',1,''],[66,-243,'z',1,''],
  // Kai Kryptos' home, on the east side of the plaza, its door toward the gate
  [82,-235,'z',1,'kai'],
  // the dead ends of the two lanes
  [22.5,-245,'z',2,''],[105.5,-244,'z',2,'']];
 const size=c=>c[2]==='x'?[CL,CW]:[CW,CL];
 // The plan: every container with its stack of levels (each a little offset and its own paint), decided once from the seed.
 function plan(seed=4127){const r=rng(seed),out=[];
  BASE.forEach(([x,z,axis,stack,flag],i)=>{const [w,d]=size([x,z,axis]),levels=[];
   for(let k=0;k<stack;k++)levels.push({k,off:k?[(r()-.5)*(axis==='x'?1.6:.5),(r()-.5)*(axis==='x'?.5:1.6)]:[0,0],paint:flag==='kai'?'#4d7a78':PAINT[Math.floor(r()*PAINT.length)],doorEnd:r()<.5?1:-1,window:r()<.35,sideDoor:r()<.5,dent:r()});
   out.push({id:'container-'+(i+1),x,z,axis,w,d,stack,flag,levels});});
  return out;}
 const PLAN=plan();
 const KAI=PLAN.find(c=>c.flag==='kai');
 /* The reserved home. position/yaw: where the door is and the way it faces (game yaw: 0 north, PI/2 east, -PI/2 west). A mission giver and an interaction can be attached
    here later. NOTHING else: no character, model, line, voice or text. */
 const KAI_HOME={id:'kai-kryptos-home',position:[KAI.x-CW/2,0,KAI.z],yaw:-Math.PI/2,door:{x:KAI.x-CW/2,z:KAI.z,width:.95,height:2.05},window:{x:KAI.x-CW/2,z:KAI.z+1.75},step:{x:KAI.x-CW/2-.4,z:KAI.z,w:1.3,d:.8,h:.28},interaction:null};
 // Collision: one box per container over its whole stack, the decks' and stairs' footprint, the fences, and the step.
 const rangeStair={opening:[96,103.4,-245.3,-242.7],landing:[102.5,-244]};
 function rangeFloor(x,z){const [start,end,left,right]=rangeStair.opening;
  return x>=start&&x<=end&&z>=left&&z<=right?-Math.min(3,(x-start)*.6):0;}
 function solids(){const out=[{id:'range-left',position:[99.7,0,-245.4],size:[7.4,6,.2]},
  {id:'range-right',position:[99.7,0,-242.6],size:[7.4,6,.2]},{id:'range-end',position:[103.4,0,-244],size:[.2,6,2.8]}];
  for(const c of PLAN){const h=c.stack*CH,[w,d]=[c.w+(c.stack>1?1.2:0),c.d+(c.stack>1?1.2:0)];out.push({id:c.id,position:[c.x,h/2,c.z],size:[w,h,d]});
   if(c.flag==='deck'){const s=deckRect(c);out.push({id:c.id+'-stairs',position:[(s[0]+s[1])/2,1.4,(s[2]+s[3])/2],size:[s[1]-s[0],2.8,s[3]-s[2]]});}
   if(c.flag==='lean'){const s=leanRect(c);out.push({id:c.id+'-leanto',position:[(s[0]+s[1])/2,1.2,(s[2]+s[3])/2],size:[s[1]-s[0],2.4,s[3]-s[2]]});}}
  for(const w of WRECKS)out.push({id:w.id,position:[w.x,.8,w.z],size:[w.w*Math.abs(Math.cos(w.yaw))+w.d*Math.abs(Math.sin(w.yaw)),1.6,w.w*Math.abs(Math.sin(w.yaw))+w.d*Math.abs(Math.cos(w.yaw))]});
  for(const f of FENCES)out.push({id:f.id,position:[(f.r[0]+f.r[1])/2,1.1,(f.r[2]+f.r[3])/2],size:[f.r[1]-f.r[0],2.2,f.r[3]-f.r[2]]});
  return out;}
 // The deck and stairs of a 'deck' container sit on the side that faces the plaza middle (x 61): its footprint, [x0,x1,z0,z1].
 function deckRect(c){const toward=Math.sign(61-c.x)||1;return c.axis==='z'?(toward>0?[c.x+c.w/2,c.x+c.w/2+1.3,c.z-1.8,c.z+1.8]:[c.x-c.w/2-1.3,c.x-c.w/2,c.z-1.8,c.z+1.8]):[c.x-1.8,c.x+1.8,c.z+c.d/2,c.z+c.d/2+1.3];}
 // The lean-to goes on the side away from the plaza, against the next container or the wall behind: the footprint is cut short so it never blocks a walkway.
 function leanRect(c){const away=c.axis==='z'?(c.x<61?-1:1):(c.z<-245?-1:1);return c.axis==='z'?(away>0?[c.x+c.w/2,c.x+c.w/2+1.1,c.z-2.2,c.z+2.2]:[c.x-c.w/2-1.1,c.x-c.w/2,c.z-2.2,c.z+2.2]):(away>0?[c.x-2.2,c.x+2.2,c.z+c.d/2,c.z+c.d/2+1.1]:[c.x-2.2,c.x+2.2,c.z-c.d/2-1.1,c.z-c.d/2]);}
 // Plank fences across the two lane ends, behind the end containers, and a short run by the east lane.
// Two burnt-out wrecks (the owner, 16 Nov 2026): set dressing, half sunk, no driving. Code-built boxes until the optimised wreck model is made (the Blender bridge was offline).
 const WRECKS=[{id:'wreck-1',x:44,z:-247,yaw:.35,w:4.4,d:1.9},{id:'wreck-2',x:84,z:-251,yaw:-.25,w:4.4,d:1.9}];
 const FENCES=[{id:'fence-west-n',r:[20,21,-250,-247.8]},{id:'fence-west-s',r:[20,21,-242.2,-240]},{id:'fence-east-n',r:[107.2,108,-248,-246.2]},{id:'fence-east-s',r:[107.2,108,-241.8,-240]}];
 /* GRAFFITI (the owner, 16 Nov 2026: "some graffiti everywhere would help with the feel of The Outskirts"). The marks are ABSTRACT: tags and scribbles, arrows, hazard triangles, crossed circles, stars, eyes,
    lightning, simple skulls, drips and stencilled container-style codes. NO invented slogans or readable invented words. GRAFFITI_TEXT is the owner's own list of words, EMPTY until he supplies it. */
 const GRAFFITI_TEXT=[];
 const api={rangeStair,rangeFloor,WRECKS,GRAFFITI_TEXT,CL,CW,CH,PAINT,BASE,PLAN,FENCES,KAI_HOME,plan,solids,deckRect,leanRect,rng,size};
 if(typeof module!=='undefined'&&module.exports){module.exports=api;return;}
 root.VoidContainers=api;
 if(typeof document==='undefined')return;

 // ================================================================ the BROWSER part ================================================================
 api.build=function build({B,scene,parent,quality,mode}){
  const low=quality==='low',own=[],groups=new Map(),r=rng(90210),node=new B.TransformNode('outskirts-homes',scene);node.parent=parent;let disposed=false;
  const lin=h=>B.Color3.FromHexString(h).toLinearSpace();
  const track=o=>{own.push(o);return o;};
  // ---- the paint: one corrugated picture, tinted per container (Low: plain; Medium and up: physically based with a normal map) ----
  const draw=(h)=>{const t=new B.DynamicTexture('outskirts-ribs',{width:256,height:256},scene,true),g=t.getContext();h(g,256,256);t.update();t.wrapU=t.wrapV=B.Texture.WRAP_ADDRESSMODE;return track(t);};
  const ribs=draw((g,W,H)=>{g.fillStyle='#9a9a98';g.fillRect(0,0,W,H);for(let x=0;x<W;x+=16){const gr=g.createLinearGradient(x,0,x+16,0);gr.addColorStop(0,'#c4c4c0');gr.addColorStop(.5,'#6c6c6a');gr.addColorStop(1,'#a8a8a4');g.fillStyle=gr;g.fillRect(x,0,16,H);}
   for(let i=0;i<140;i++){g.fillStyle='rgba('+(r()<.6?'122,62,28':'20,16,12')+','+(.08+r()*.28)+')';g.fillRect(r()*W,r()*H,2+r()*6,8+r()*70);}   // rust and grime run down the ribs
   for(let i=0;i<9;i++){const x=r()*W,y=r()*H,rad=6+r()*16,gr=g.createRadialGradient(x,y,0,x,y,rad);gr.addColorStop(0,'rgba(20,16,14,.55)');gr.addColorStop(1,'rgba(20,16,14,0)');g.fillStyle=gr;g.fillRect(x-rad,y-rad,rad*2,rad*2);}});   // dents
  let ribNormal=null;if(!low){const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');for(let x=0;x<256;x+=16){const gr=g.createLinearGradient(x,0,x+16,0);gr.addColorStop(0,'#000');gr.addColorStop(.5,'#fff');gr.addColorStop(1,'#000');g.fillStyle=gr;g.fillRect(x,0,16,256);}
   const src=g.getImageData(0,0,256,256).data,t=track(new B.DynamicTexture('outskirts-rib-normal',{width:256,height:256},scene,true)),tg=t.getContext(),out=tg.createImageData(256,256),o=out.data,H=(x,y)=>src[(((y+256)%256)*256+((x+256)%256))*4]/255;
   for(let y=0;y<256;y++)for(let x=0;x<256;x++){const ax=(H(x+1,y)-H(x-1,y))*2.2,l=1/Math.hypot(ax,1),i=(y*256+x)*4;o[i]=(-ax*l*.5+.5)*255;o[i+1]=128;o[i+2]=(l*.5+.5)*255;o[i+3]=255;}tg.putImageData(out,0,0);t.update();t.wrapU=t.wrapV=B.Texture.WRAP_ADDRESSMODE;ribNormal=t;}
  // ---- graffiti: one atlas of marks, laid as decals on walls, doors, fences and the ground; all of it merged into one mesh (one extra draw call) ----
  const graffiti=(()=>{const N=4,S=256,pal=['#ff8a2a','#f2efe6','#35e0ec','#ff3a2a','#9bff3a'],t=draw((g,W,H)=>{g.clearRect(0,0,W,H);g.lineCap='round';g.lineJoin='round';
    for(let i=0;i<N*N;i++){const cx=(i%N)*S+S/2,cy=Math.floor(i/N)*S+S/2,col=pal[i%pal.length],kind=i%8;g.strokeStyle=col;g.fillStyle=col;g.lineWidth=11+r()*8;g.shadowColor=col;g.shadowBlur=3;
     if(kind===0){g.beginPath();g.moveTo(cx-90,cy+40);for(let k=0;k<7;k++)g.quadraticCurveTo(cx-90+k*30+r()*30,cy-70-r()*40,cx-70+k*30+r()*25,cy+30+r()*40);g.stroke();}                                  // a loose scribbled tag
     else if(kind===1){g.beginPath();g.moveTo(cx-80,cy);g.lineTo(cx+70,cy);g.moveTo(cx+10,cy-55);g.lineTo(cx+75,cy);g.lineTo(cx+10,cy+55);g.stroke();}                                              // an arrow
     else if(kind===2){g.beginPath();g.moveTo(cx,cy-85);g.lineTo(cx+90,cy+70);g.lineTo(cx-90,cy+70);g.closePath();g.stroke();g.beginPath();g.moveTo(cx,cy-35);g.lineTo(cx,cy+20);g.stroke();g.beginPath();g.arc(cx,cy+45,4,0,6.3);g.fill();}   // a hazard triangle
     else if(kind===3){g.beginPath();g.arc(cx,cy,75,0,6.3);g.stroke();g.beginPath();g.moveTo(cx-60,cy-60);g.lineTo(cx+60,cy+60);g.moveTo(cx+60,cy-60);g.lineTo(cx-60,cy+60);g.stroke();}                // a crossed circle
     else if(kind===4){g.beginPath();for(let k=0;k<10;k++){const a=k*Math.PI/5-Math.PI/2,rr=k%2?32:85;g.lineTo(cx+Math.cos(a)*rr,cy+Math.sin(a)*rr);}g.closePath();g.stroke();}                       // a star
     else if(kind===5){g.beginPath();g.moveTo(cx-95,cy);g.quadraticCurveTo(cx,cy-80,cx+95,cy);g.quadraticCurveTo(cx,cy+80,cx-95,cy);g.stroke();g.beginPath();g.arc(cx,cy,24,0,6.3);g.fill();}          // an eye
     else if(kind===6){g.beginPath();g.moveTo(cx+20,cy-95);g.lineTo(cx-30,cy+5);g.lineTo(cx+15,cy+5);g.lineTo(cx-25,cy+95);g.stroke();}                                                            // lightning
     else{g.lineWidth=9;const code=String.fromCharCode(65+Math.floor(r()*26))+String.fromCharCode(65+Math.floor(r()*26))+' '+String(Math.floor(1000+r()*8999));g.font='bold 62px Consolas,monospace';g.textAlign='center';g.textBaseline='middle';g.shadowBlur=0;g.fillText(code,cx,cy);g.strokeRect(cx-100,cy-48,200,96);}   // a stencilled container-style code
     if(i%3===0){for(let k=0;k<3;k++){g.lineWidth=5;g.beginPath();const dx=cx-60+r()*120;g.moveTo(dx,cy+60);g.lineTo(dx,cy+90+r()*40);g.stroke();}}   // drips
     if(i%5===0){g.fillStyle='rgba(0,0,0,.35)';for(let k=0;k<8;k++)g.fillRect(cx-100+r()*200,cy-100+r()*200,6+r()*30,3);}   // overpainted and worn
    }
    if(GRAFFITI_TEXT.length){g.shadowBlur=0;g.fillStyle='#f2efe6';g.font='bold 50px Consolas,monospace';g.textAlign='center';GRAFFITI_TEXT.slice(0,4).forEach((w,i)=>g.fillText(w,S*3+S/2,S*3+40+i*60));}});   // (the owner's own words, when he supplies them)
   t.hasAlpha=true;const m=new B.StandardMaterial('outskirts-graffiti',scene);m.diffuseTexture=t;m.opacityTexture=t;m.emissiveColor=new B.Color3(low?.35:.2,low?.35:.2,low?.32:.18);m.specularColor=B.Color3.Black();m.backFaceCulling=false;m.zOffset=-2;track(m);
   const list=[];
   // cell uv rectangle of cell i
   const decal=(i,w,h,x,y,z,ry,rx=0)=>{const p=B.MeshBuilder.CreatePlane('o-graffiti',{width:w,height:h},scene),cx=i%N,cy=Math.floor(i/N),u0=cx/N,u1=(cx+1)/N,v0=1-(cy+1)/N,v1=1-cy/N;p.setVerticesData(B.VertexBuffer.UVKind,[u1,v0,u0,v0,u0,v1,u1,v1]);p.position.set(x,y,z);p.rotation.set(rx,ry,0);p.material=m;p.parent=node;p.isPickable=false;list.push(p);};
   return {decal,list,m,N};})();

  // Far South (a little graffiti on the checkpoint walls, lower density): this build makes only the decals
  if(mode==='far-south'){const L=[[55,-217.8,Math.PI],[66,-217.8,Math.PI],[53,-129.8,0],[69,-129.8,0],[57.5,-217.8,Math.PI]];
   L.forEach(([x,z,ry],i)=>graffiti.decal([0,1,3,6,2,5][i%6],1.2,.9,x,1.1+(i%3)*.5,z,ry));
   if(graffiti.list.length>1){const mm=B.Mesh.MergeMeshes(graffiti.list,true,true,undefined,false,false);if(mm){mm.parent=null;mm.material=graffiti.m;mm.isPickable=false;mm.freezeWorldMatrix?.();own.push(mm);}}
   return {dispose(){try{node.dispose(false,true);}catch{}for(const o of own)try{o.dispose();}catch{}own.length=0;}};}
  const mats=new Map();
  const paint=hex=>{const k='p'+hex;if(mats.has(k))return mats.get(k);let m;
   if(low){m=new B.StandardMaterial('outskirts-paint',scene);m.diffuseTexture=ribs;m.diffuseColor=B.Color3.FromHexString(hex).scale(1.25);m.specularColor=new B.Color3(.08,.08,.08);m.emissiveColor=B.Color3.FromHexString(hex).scale(.24);}
   else{m=new B.PBRMaterial('outskirts-paint',scene);m.albedoTexture=ribs;m.albedoColor=lin(hex).scale(1.5);m.metallic=.45;m.roughness=.68;m.bumpTexture=ribNormal;m.bumpTexture.level=.9;m.emissiveTexture=ribs;m.emissiveColor=lin(hex).scale(.14);}
   track(m);mats.set(k,m);return m;};
  const flat=(key,hex,{rough=.8,metal=.3,glow=0}={})=>{if(mats.has(key))return mats.get(key);let m;
   if(low){m=new B.StandardMaterial('outskirts-'+key,scene);m.diffuseColor=B.Color3.FromHexString(hex);m.specularColor=new B.Color3(.05,.05,.05);if(glow)m.emissiveColor=B.Color3.FromHexString(hex).scale(glow);}
   else{m=new B.PBRMaterial('outskirts-'+key,scene);m.albedoColor=lin(hex);m.metallic=metal;m.roughness=rough;if(glow)m.emissiveColor=lin(hex).scale(glow);}
   track(m);mats.set(key,m);return m;};
  const glowM=(key,hex,k=1)=>{if(mats.has(key))return mats.get(key);const m=new B.StandardMaterial('outskirts-'+key,scene);m.diffuseColor=B.Color3.Black();m.specularColor=B.Color3.Black();m.emissiveColor=B.Color3.FromHexString(hex).scale(k);m.disableLighting=true;track(m);mats.set(key,m);return m;};
  const steel=flat('steel','#2a2c30',{rough:.55,metal:.7}),dark=flat('dark','#15161a',{rough:.6,metal:.5}),rust=flat('rust','#6a3a22',{rough:.9,metal:.2}),wood=flat('wood','#4a3a2a',{rough:.9,metal:0}),
   tarpB=flat('tarp-blue','#2c4a66',{rough:.85,metal:0}),tarpG=flat('tarp-green','#35503a',{rough:.85,metal:0}),solar=flat('solar','#16243a',{rough:.35,metal:.6}),cloth=[flat('cloth-a','#b85a3a',{rough:.95,metal:0}),flat('cloth-b','#c9c0a0',{rough:.95,metal:0}),flat('cloth-c','#4a7a8a',{rough:.95,metal:0})],
   door=flat('door','#3a3228',{rough:.7,metal:.45}),warm=glowM('window','#ffb25a',1.15),lamp=glowM('lamp','#ffa23a',1.4),fire=glowM('fire','#ff7a22',1.2);
  // ---- shapes: everything is added to a group per material and merged at the end ----
  const add=(mesh,m,x,y,z,ry=0,rx=0,rz=0)=>{mesh.material=m;mesh.parent=node;mesh.position.set(x,y,z);mesh.rotation.set(rx,ry,rz);mesh.isPickable=false;let g=groups.get(m);if(!g)groups.set(m,g=[]);g.push(mesh);return mesh;};
  const box=(w,h,d,x,y,z,m,ry,rx,rz)=>add(B.MeshBuilder.CreateBox('o-box',{width:w,height:h,depth:d},scene),m,x,y,z,ry,rx,rz);
  const cyl=(rad,h,x,y,z,m,t=low?8:12)=>add(B.MeshBuilder.CreateCylinder('o-cyl',{diameter:rad*2,height:h,tessellation:t},scene),m,x,y,z);
  const body=(w,h,d,x,y,z,m)=>{const side=a=>new B.Vector4(0,0,a/2.4,h/2.4);return add(B.MeshBuilder.CreateBox('o-body',{width:w,height:h,depth:d,faceUV:[side(w),side(w),side(d),side(d),new B.Vector4(0,0,w/3,d/3),new B.Vector4(0,0,.1,.1)],wrap:true},scene),m,x,y,z);};
  const roofs=[];   // the top of each stack: where the clutter goes
  // ---- the purchased packs (Royalty Free, no AI, never in the public repository): present only where the private files are installed ----
  // Open-ended corrugated shell over a flight of steel steps and a recessed security door.
  for(const z of [-245.4,-242.6])box(7.4,5.8,.2,99.7,-.25,z,paint('#4c615d'));
  box(7.4,.16,3,99.7,2.65,-244,rust);
  for(let i=0;i<20;i++){const x=96+(i+.5)*.25,y=-(i+1)*.15;box(.25,.16,2.6,x,y-.08,-244,steel);
   if(i%4===0)box(.06,.04,.45,x-.08,y+.015,-244.96,lamp);}
  box(2.4,.18,2.6,102.2,-3.09,-244,steel);
  box(.2,5.8,2.8,103.4,-.25,-244,steel);box(.12,2.35,1.8,103.22,-1.82,-244,door);
  box(.14,.25,.18,103.12,-1.55,-244.98,lamp);
  const A=root.VoidAssets,licC=!!A?.container?.('ncz:outskirts-containers'),licS=!!A?.container?.('ncz:outskirts-solar'),licD=!!A?.container?.('ncz:outskirts-dish'),tinted=new Map(),BLUE=[.2,.36,.6];
  api.lastSource={containers:licC?'LICENSED':'FALLBACK',solar:licS?'LICENSED':'FALLBACK',dish:licD?'LICENSED':'FALLBACK'};
  const tintOf=(mat,hex)=>{const key=(mat?.name||'')+hex;if(tinted.has(key))return tinted.get(key);const m=mat.clone(mat.name+'-'+hex);const c=B.Color3.FromHexString(hex);const sc=[c.r/BLUE[0],c.g/BLUE[1],c.b/BLUE[2]].map(v=>Math.min(2.2,v));if(m.albedoColor)m.albedoColor=new B.Color3(...sc).scale(.9);else if(m.diffuseColor)m.diffuseColor=new B.Color3(...sc).scale(.9);track(m);tinted.set(key,m);return m;};
  const licensed=(c,l,x,y,z)=>{if(!licC)return null;const n=c.id.length%2?'c01':'c02',inst=A.instance('ncz:outskirts-containers',node,n+(low?'_LOD2':'_LOD0'));if(!inst)return null;
   inst.position.set(x,y,z);inst.rotation.y=(c.axis==='x'?0:Math.PI/2)+(l.doorEnd<0?Math.PI:0);
   for(const m of inst.getChildMeshes()){m.isPickable=false;if(m.material)m.material=tintOf(m.material,l.paint);}return inst;};
  const wall=(c,l,dir)=>{   // a long side of level l: dir +1 / -1 is the side's outward direction across the container
   const x=c.x+l.off[0],z=c.z+l.off[1],y0=l.k*CH;return {x,z,y0,dir};};
  for(const c of PLAN){
   c.levels.forEach((l,k)=>{const x=c.x+l.off[0],z=c.z+l.off[1],y=k*CH+CH/2,m=paint(l.paint),isX=c.axis==='x';
    // the body: the purchased container (real corrugation, doors with locking bars) where the file is installed, tinted to this container's paint; else built here
    const lic=licensed(c,l,x,k*CH,z);
    if(!lic){body(c.w,CH,c.d,x,y,z,m);
    // roof slab, a little rusty, and corner castings
    box(c.w+.04,.05,c.d+.04,x,k*CH+CH+.02,z,rust);
    for(const sx of [-1,1])for(const sz of [-1,1]){box(.18,.16,.18,x+sx*(c.w/2-.05),k*CH+CH-.05,z+sz*(c.d/2-.05),dark);if(!low||k===0)box(.18,.16,.18,x+sx*(c.w/2-.05),k*CH+.05,z+sz*(c.d/2-.05),dark);}}
    // the doors on one short end: two panels, a seam, two locking bars with handles
    if(!lic){const e=l.doorEnd,ex=isX?x+e*(c.w/2+.03):x,ez=isX?z:z+e*(c.d/2+.03),ry=isX?0:Math.PI/2;
     const put=(w,h,dd,ox,oy,oz,mm)=>{const px=isX?ex+oz*e:ex+ox,pz=isX?ez+ox:ez+oz*e;box(isX?dd:w,h,isX?w:dd,px,k*CH+oy,pz,mm);};
     void ry;put(1.05,2.3,.06,-.55,1.3,0,door);put(1.05,2.3,.06,.55,1.3,0,door);put(.05,2.35,.1,0,1.3,.02,dark);if(!low){for(const ox of [-.7,-.38,.38,.7]){put(.05,2.3,.07,ox,1.3,.05,steel);put(.12,.05,.1,ox,1.3,.1,dark);}}}
    // a window on a long side: a warm lit square with a frame
    if(l.window){const s=l.k%2?1:-1,px=isX?x+.9:x+s*(c.w/2+.02),pz=isX?z+s*(c.d/2+.02):z+.9;box(isX?.9:.05,.7,isX?.05:.9,px,k*CH+1.5,pz,steel);box(isX?.78:.07,.58,isX?.07:.78,px+(isX?0:s*.01),k*CH+1.5,pz+(isX?s*.01:0),warm);}
    // a patched door cut into a long side (the plaza side on the ground level)
    if(l.sideDoor&&k===0&&c.flag!=='kai'){const s=isX?(c.z<-245?1:-1):(c.x<61?1:-1),px=isX?x-1.3:x+s*(c.w/2+.03),pz=isX?z+s*(c.d/2+.03):z-1.3;box(isX?.95:.06,2.05,isX?.06:.95,px,1.03,pz,door);box(isX?1.05:.1,2.15,isX?.1:1.05,px,1.07,pz,steel);box(isX?.5:.07,.5,isX?.07:.5,px+(isX?.1:s*.02),1.3,pz+(isX?s*.02:.1),rust);}
   });
   const top=c.stack*CH,tx=c.x+(c.levels[c.stack-1].off[0]),tz=c.z+(c.levels[c.stack-1].off[1]);roofs.push({x:tx,z:tz,y:top+.05,w:c.w,d:c.d,c});
   // deck and stairs, on the plaza side of a 'deck' container: a slab at the second level, posts, a rail, and steps down
   if(c.flag==='deck'){const R=deckRect(c),cx=(R[0]+R[1])/2,cz=(R[2]+R[3])/2,alongZ=c.axis==='z',toward=Math.sign(61-c.x)||1,dy=CH-.12;
    box(alongZ?1.3:3.6,.1,alongZ?3.6:1.3,cx,dy,cz,wood);for(const e of [-1,1]){const px=alongZ?cx+toward*.6:cx+e*1.7,pz=alongZ?cz+e*1.7:cz+(c.z<-245?-1:1)*.6;cyl(.04,1.0,px,dy+.5,pz,steel,6);}
    const rx=alongZ?cx+toward*.62:cx,rz=alongZ?cz:cz+.62;box(alongZ?.04:3.6,.05,alongZ?3.6:.04,rx,dy+.95,rz,steel);
    for(let i=0;i<9;i++){const sx=alongZ?cx+toward*(.2+i*.14):cx-1.9-i*.0,sz=alongZ?cz-1.9-(i+.5)*.0:cz+.2+i*.14;void sx;void sz;}
    for(let i=0;i<8;i++){const h=dy-(i+1)*(dy/9),off=1.9+i*.34;box(alongZ?1.0:.34,.06,alongZ?.34:1.0,alongZ?cx:cx-1.9+(-off+1.9)*0-off+1.9-1.9*0,h,alongZ?cz-off:cz,wood);}
    box(alongZ?.05:.05,dy,alongZ?3.2:.05,alongZ?cx-.5:cx,dy/2,alongZ?cz:cz,dark);}
   // a lean-to: a slanted corrugated sheet from the container's long side down to two posts
   if(c.flag==='lean'){const R=leanRect(c),cx=(R[0]+R[1])/2,cz=(R[2]+R[3])/2,alongZ=c.axis==='z',away=alongZ?(c.x<61?-1:1):(c.z<-245?-1:1);
    const ang=.42*away;box(alongZ?1.3:4.6,.05,alongZ?4.6:1.3,cx,2.15,cz,paint(c.levels[0].paint),0,alongZ?0:-ang,alongZ?ang:0);
    for(const e of [-1,1]){const px=alongZ?cx+away*.5:cx+e*2.1,pz=alongZ?cz+e*2.1:cz+away*.5;cyl(.04,1.8,px,.9,pz,steel,6);}}
  }
  // ---- the reserved home: a closed door, a lit window, a step, a porch lamp and a small awning (nothing inside, nothing to interact with yet) ----
  {const K=KAI_HOME,x=K.door.x,z=K.door.z,m=paint('#4d7a78');void m;
   box(.06,2.05,.95,x-.03,1.03,z,door);box(.1,2.2,1.1,x-.05,1.1,z,steel);box(.07,.6,.07,x-.06,1.1,z+.28,dark);   // door, frame, handle
   box(.06,.8,1.0,x-.03,1.6,z+1.75,steel);box(.07,.68,.88,x-.04,1.6,z+1.75,warm);box(.08,.68,.05,x-.05,1.6,z+1.75,dark);   // a window with a bar across it
   box(K.step.d,K.step.h,K.step.w,K.step.x,K.step.h/2,K.step.z,wood);box(.5,.14,1.5,x-.3,2.35,z,tarpG,0,0,-.35);   // the step and a tilted awning
   box(.14,.14,.14,x-.15,2.18,z+.7,lamp);box(.5,.9,.5,x-.7,.45,z-1.6,wood);box(.45,.6,.5,x-.7,1.2,z-1.55,wood);}   // a porch lamp and two crates
  // ---- rooftop clutter and tarps ----
  const clutter=(R,i)=>{const {x,z,y}=R,n=low?1:1+Math.floor(r()*2),kinds=['tank','antenna','dish','solar','laundry','ac','tarp','dish','antenna'];
   for(let j=0;j<n+(i%3===0?1:0);j++){const kind=kinds[Math.floor(r()*kinds.length)],ox=(r()-.5)*(R.w-1.6),oz=(r()-.5)*(R.d-1.4),px=x+ox,pz=z+oz;
    if(kind==='tank'){cyl(.55,1.2,px,y+.9,pz,rust);for(const [a,b] of [[-.4,-.4],[.4,-.4],[-.4,.4],[.4,.4]])cyl(.03,.5,px+a,y+.25,pz+b,steel,5);}
    else if(kind==='antenna'){const h=2.5+r()*3;box(.06,h,.06,px,y+h/2,pz,steel);for(let k=1;k<=3;k++)box(1.2-k*.28,.03,.03,px,y+h*(.45+k*.15),pz,steel);box(.1,.1,.1,px,y+h+.05,pz,glowM('beacon','#ff3b2e',1.1));}
    else if(kind==='dish'){if(licD){const di=A.instance('ncz:outskirts-dish',node,null);if(di){di.position.set(px,y,pz);di.rotation.y=(r()-.5)*2.4+Math.PI;di.scaling.setAll(.45+r()*.6);for(const m of di.getChildMeshes())m.isPickable=false;continue;}}const d=add(B.MeshBuilder.CreateSphere('o-dish',{diameter:1.3,segments:8,slice:.5,sideOrientation:B.Mesh.DOUBLESIDE},scene),steel,px,y+1.2,pz,r()*6.28,-1.1);void d;box(.06,1,.06,px,y+.5,pz,dark);}
    else if(kind==='solar'){if(licS){const si=A.instance('ncz:outskirts-solar',node,'solar-'+(1+Math.floor(r()*5)));if(si){si.position.set(px,y,pz);si.rotation.y=r()*6.28;si.scaling.setAll(.8);for(const m of si.getChildMeshes())m.isPickable=false;continue;}}box(1.3,.04,.85,px,y+.55,pz,solar,r()*.6,-.45);box(.05,.5,.05,px,y+.25,pz,steel);}
    else if(kind==='laundry'){const l=Math.min(R.w,R.d)>3?3:2.2;box(.04,1.6,.04,px-l/2,y+.8,pz,steel);box(.04,1.6,.04,px+l/2,y+.8,pz,steel);box(l,.015,.015,px,y+1.55,pz,dark);for(let k=0;k<3;k++)box(.4,.55,.02,px-l/2+.5+k*.75,y+1.25,pz,cloth[(i+k)%3]);}
    else if(kind==='ac'){box(.9,.7,.6,px,y+.35,pz,steel);box(.7,.04,.5,px,y+.72,pz,dark);}
    else{box(R.w*.5,.04,R.d*.55,px,y+.55,pz,i%2?tarpB:tarpG,r()*.2,.12,.1);}}};
  roofs.forEach(clutter);
  // ---- on the ground: drums, pallets, crates, scrap, a fire barrel and lamp posts ----
  const drum=(x,z,m=rust)=>{cyl(.3,.9,x,.45,z,m);box(.62,.04,.62,x,.9,z,dark);};
  const spots=[[44,-234],[48,-249],[72,-252],[84,-243],[53,-229],[70,-229],[43,-246],[78,-229]];
  spots.forEach(([x,z],i)=>{drum(x,z,i%2?rust:flat('drum-blue','#23415a',{rough:.8,metal:.4}));if(i%2===0)drum(x+.7,z+.2);if(i%3===0){for(let k=0;k<3;k++)box(1.1,.12,1.1,x+1.2,.07+k*.13,z-.6,wood,k*.2);}if(i%3===1)box(.8,.6,.7,x-.9,.3,z+.7,wood,.3);});
  for(let i=0;i<(low?5:12);i++){const x=40+r()*50,z=-256+r()*24;if(PLAN.some(c=>Math.abs(x-c.x)<c.w/2+1.4&&Math.abs(z-c.z)<c.d/2+1.4))continue;box(.3+r()*.9,.1+r()*.35,.3+r()*.7,x,.1,z,r()<.5?rust:steel,r()*3);}   // scrap
  // the fire barrel in the plaza and the lamps: an orange glow, no real light on Low
  cyl(.32,.85,61,.43,-238,dark);box(.5,.12,.5,61,.88,-238,fire);
  const lampAt=[[61,-232],[52,-248],[80,-246],[44,-226]];lampAt.forEach(([x,z])=>{cyl(.05,4.2,x,2.1,z,steel,6);box(.5,.12,.3,x,4.2,z,steel);box(.34,.08,.2,x,4.12,z,lamp);});
  // ---- junk along the edges and in the gaps (the owner, 16 Nov 2026: the Outskirts has ONE way in and out, the Far South Gate; its boundary is containers and junk, no gap): heaps of scrap, tyres, drums, pallets, dead appliances and leaning corrugated sheet ----
  const tyreM=flat('tyre','#111214',{rough:.95,metal:0}),appl=flat('appliance','#6b6e70',{rough:.7,metal:.4}),sheet=flat('sheet','#7a5a3c',{rough:.85,metal:.5});
  const heap=(x,z,k)=>{const n=low?5:9;for(let i=0;i<n;i++){const ox=(r()-.5)*2.2,oz=(r()-.5)*1.6,t=r(),y0=Math.floor(i/4)*.35;
    if(t<.22){const tor=B.MeshBuilder.CreateTorus('o-tyre',{diameter:.75,thickness:.28,tessellation:low?8:14},scene);add(tor,tyreM,x+ox,.14+y0,z+oz,r()*3);}
    else if(t<.4){drum(x+ox,z+oz,i%2?rust:steel);}
    else if(t<.55){for(let q=0;q<2;q++)box(1.1,.12,1.1,x+ox,.07+q*.13+y0,z+oz,wood,r()*3);}
    else if(t<.7){box(.7,1.1,.65,x+ox,.55+y0,z+oz,appl,r()*3,0,(r()-.5)*.3);box(.5,.4,.02,x+ox,.8+y0,z+oz+.34,dark);}
    else if(t<.85){box(1.8,.05,.9,x+ox,.6+y0,z+oz,sheet,r()*3,-.5-r()*.4,0);}
    else box(.3+r()*.8,.15+r()*.4,.3+r()*.6,x+ox,.15+y0,z+oz,r()<.5?rust:steel,r()*3,(r()-.5)*.4,(r()-.5)*.4);}};
  [[40,-225.8],[48,-225.8],[74,-225.8],[86,-225.8],[36.9,-233],[91.2,-232],[91.4,-242],[36.8,-239],[30,-240.9],[30,-249.2],[100,-240.9],[100,-247.2],[24,-241],[106,-246],[45,-255],[84,-255]].slice(0,low?8:16).forEach(([x,z],i)=>heap(x,z,i));
  for(const w of WRECKS){const burnt=flat('burnt','#1c1612',{rough:.9,metal:.4});const c=Math.cos(w.yaw),sn=Math.sin(w.yaw);
   box(w.w,.8,w.d,w.x,.5,w.z,burnt,w.yaw);box(w.w*.5,.7,w.d*.9,w.x-sn*0*0+c*-.2,1.15,w.z,rust,w.yaw);box(w.w*.45,.04,w.d*.8,w.x+c*-.2,1.52,w.z+sn*-.2,steel,w.yaw);
   for(const [ox,oz] of [[-1.5,-.95],[1.5,.95]])box(.6,.35,.5,w.x+c*ox-sn*oz,.18,w.z+sn*ox+c*oz,wood,w.yaw);}
  // corrugated sheet fencing between the containers and the lane walls
  for(const [x,z,ry] of [[28,-240.2,Math.PI/2],[28,-249.8,Math.PI/2],[100,-240.2,Math.PI/2],[100,-247.8,Math.PI/2]])box(.05,2.1,3.6,x,1.05,z,sheet,0,0,.06);
  // ---- cables strung between the roofs ----
  const cable=track(flat('cable','#0a0a0c',{rough:.6,metal:.3}));
  for(let i=0;i<(low?6:16);i++){const a=roofs[Math.floor(r()*roofs.length)],b=roofs[Math.floor(r()*roofs.length)];if(a===b||Math.hypot(a.x-b.x,a.z-b.z)>16||Math.hypot(a.x-b.x,a.z-b.z)<3)continue;const pts=[];for(let k=0;k<=8;k++){const t=k/8;pts.push(new B.Vector3(a.x+(b.x-a.x)*t,a.y+.2+(b.y-a.y)*t-Math.sin(Math.PI*t)*(.5+r()*.9),a.z+(b.z-a.z)*t));}
   const tube=B.MeshBuilder.CreateTube('o-cable',{path:pts,radius:.025,tessellation:4},scene);add(tube,cable,0,0,0);}
  // ---- plank fences across the lane ends ----
  for(const f of FENCES){const w=f.r[1]-f.r[0],d=f.r[3]-f.r[2],cx=(f.r[0]+f.r[1])/2,cz=(f.r[2]+f.r[3])/2;box(w,2,d,cx,1,cz,wood);box(w+.1,.12,d+.1,cx,2.06,cz,dark);}
  // abstract marks on a few container sides: spray-paint shapes, no letters
  {const t=draw((g,W,H)=>{g.clearRect(0,0,W,H);g.lineWidth=14;g.lineCap='round';const cols=['#e8e2d0','#d8b04a','#7fd0d8'];for(let i=0;i<5;i++){g.strokeStyle=cols[i%3];g.beginPath();if(i%2){g.arc(52+i*40,128,24+i*5,0,6.28);}else{g.moveTo(20+i*44,40);g.lineTo(70+i*44,210);g.moveTo(20+i*44,210);g.lineTo(70+i*44,60);}g.stroke();}});
   t.hasAlpha=true;const gm=new B.StandardMaterial('outskirts-marks',scene);gm.diffuseTexture=t;gm.opacityTexture=t;gm.emissiveColor=new B.Color3(.18,.18,.16);gm.specularColor=B.Color3.Black();gm.backFaceCulling=false;track(gm);
   [[PLAN[7],'s'],[PLAN[10],'s'],[PLAN[2],'e'],[PLAN[15],'w'],[PLAN[17],'s']].forEach(([c,f],i)=>{const p=B.MeshBuilder.CreatePlane('o-mark',{width:2.4,height:1.4},scene),isE=f==='e'||f==='w';p.material=gm;p.parent=node;p.isPickable=false;
    p.position.set(isE?c.x+(f==='e'?1:-1)*(c.w/2+.04):c.x+1.2,1.4,isE?c.z+.5:c.z+(c.z<-245?-1:1)*(c.d/2+.04));p.rotation.y=isE?(f==='e'?-Math.PI/2:Math.PI/2):(c.z<-245?Math.PI:0);void i;});}
  // ---- the ground: gravel and mud, wet in the better settings ----
  const lampWash=(()=>{const t=draw((g,W,H)=>{g.fillStyle='#000';g.fillRect(0,0,W,H);const gr=g.createRadialGradient(W/2,H/2,2,W/2,H/2,W/2);gr.addColorStop(0,'#ff9a3a');gr.addColorStop(1,'#000');g.fillStyle=gr;g.fillRect(0,0,W,H);});const m=new B.StandardMaterial('outskirts-wash',scene);m.diffuseColor=B.Color3.Black();m.specularColor=B.Color3.Black();m.emissiveTexture=t;t.level=low?.55:.8;m.disableLighting=true;m.alphaMode=B.Engine.ALPHA_ADD;m.alpha=.99;m.disableDepthWrite=true;m.backFaceCulling=false;track(m);return m;})();
  const washes=[...lampAt.map(([x,z])=>[x,z,9]),[61,-238,6]];for(const [x,z,s] of washes){const p=B.MeshBuilder.CreateGround('o-wash',{width:s,height:s},scene);p.material=lampWash;p.parent=node;p.position.set(x,.06,z);p.isPickable=false;}
  const mud=track(new B.StandardMaterial('outskirts-mud',scene));mud.diffuseColor=new B.Color3(.07,.06,.05);mud.specularColor=B.Color3.Black();mud.alpha=.6;
  for(let i=0;i<(low?8:16);i++){const p=B.MeshBuilder.CreateDisc('o-mud',{radius:.9+r()*2,tessellation:14},scene),x=38+r()*52,z=-258+r()*32;p.material=mud;p.parent=node;p.position.set(x,.045,z);p.rotation.x=Math.PI/2;p.scaling.y=.6;p.isPickable=false;}
  if(!low){const pm=track(new B.StandardMaterial('outskirts-puddle',scene));pm.diffuseColor=new B.Color3(.02,.03,.04);pm.specularColor=new B.Color3(.7,.8,.9);pm.specularPower=160;pm.emissiveColor=new B.Color3(.08,.07,.05);pm.alpha=.8;
   for(let i=0;i<10;i++){const p=B.MeshBuilder.CreateDisc('o-puddle',{radius:.5+r()*1.2,tessellation:16},scene);p.material=pm;p.parent=node;p.position.set(40+r()*50,.05,-256+r()*30);p.rotation.x=Math.PI/2;p.scaling.y=.55;p.isPickable=false;}
   // two warm lights in the plaza (the street's own lights are kept for Old Town)
   for(const [x,z] of [[61,-233],[52,-247]]){const L=new B.PointLight('outskirts-lamp',new B.Vector3(x,4,z),scene);L.diffuse=new B.Color3(1,.62,.28);L.specular=new B.Color3(.4,.25,.1);L.intensity=14;L.range=16;own.push(L);}}

  {const n=low?30:70;
   for(let i=0;i<n;i++){const c=PLAN[Math.floor(r()*PLAN.length)],face=Math.floor(r()*4),w=.9+r()*1.5,h=w*(.55+r()*.5),cell=Math.floor(r()*16),y=.7+r()*1.7;
    // on a container wall: the four faces, kept off the doors' corners
    const long=c.axis==='x'?c.w:c.d,off=(r()-.5)*(long-2);
    if(face===0)graffiti.decal(cell,w,h,c.x+(c.axis==='x'?off:0),y,c.z-(c.d/2+.03)+ (c.axis==='x'?0:off*0)+(c.axis==='z'?off:0),0);
    else if(face===1)graffiti.decal(cell,w,h,c.x+(c.axis==='x'?off:0),y,c.z+(c.d/2+.03)+(c.axis==='z'?off:0),Math.PI);
    else if(face===2)graffiti.decal(cell,w,h,c.x+(c.w/2+.03),y,c.z+(c.axis==='z'?off:0),-Math.PI/2);
    else graffiti.decal(cell,w,h,c.x-(c.w/2+.03),y,c.z+(c.axis==='z'?off:0),Math.PI/2);}
   // on the fences, on the ground (arrows, circles, codes, at the walkways' edges) and by the gate
   for(const f of FENCES){const fx=(f.r[0]+f.r[1])/2,fz=(f.r[2]+f.r[3])/2,west=fx<61;graffiti.decal(Math.floor(r()*16),1.6,1.1,fx+(west?1:-1)*((f.r[1]-f.r[0])/2+.03),1.2,fz,west?-Math.PI/2:Math.PI/2);}
   for(let i=0;i<(low?8:20);i++){const x=40+r()*50,z=-256+r()*28;if(PLAN.some(c=>Math.abs(x-c.x)<c.w/2+1&&Math.abs(z-c.z)<c.d/2+1))continue;graffiti.decal([1,3,6,7,2,5][i%6]+ (r()<.5?8:0),1.2+r()*1.4,1.2+r()*1.4,x,.07,z,r()*6.28,Math.PI/2);}
   if(graffiti.list.length>1){const mm=B.Mesh.MergeMeshes(graffiti.list,true,true,undefined,false,false);if(mm){mm.parent=null;mm.material=graffiti.m;mm.isPickable=false;mm.freezeWorldMatrix?.();own.push(mm);}}}
  // ---- free-standing solar panels by the walkways (the purchased file where installed) ----
  [[43,-251,.4],[84,-241,2.6],[56,-246,1.2]].forEach(([x,z,ry],i)=>{if(low&&i>0)return;if(licS){const si=A.instance('ncz:outskirts-solar',node,'solar-'+(1+i));if(si){si.position.set(x,0,z);si.rotation.y=ry;for(const m of si.getChildMeshes())m.isPickable=false;return;}}box(1.4,.05,.9,x,.75,z,solar,ry,-.5);box(.06,.75,.06,x,.38,z,steel);});
  // ---- merge every group into one mesh per material ----
  for(const [m,list] of groups){if(list.length>1){const mm=B.Mesh.MergeMeshes(list,true,true,undefined,false,false);if(mm){mm.parent=null;mm.material=m;mm.isPickable=false;mm.freezeWorldMatrix?.();own.push(mm);}}else{list[0].freezeWorldMatrix?.();}}
  groups.clear();
  return {dispose(){if(disposed)return;disposed=true;try{node.dispose(false,true);}catch{}for(const o of own)try{o.dispose();}catch{}own.length=0;},get disposed(){return disposed;}};
 };
})(typeof globalThis!=='undefined'?globalThis:this);
