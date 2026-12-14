/* The space-station kit (void-runner/station-kit.js): pure checks on the piece file, the plans and what they must leave alone. */
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const Kit=require('../void-runner/station-kit.js'),Layouts=require('../void-runner/station-layouts.js');
const dir=path.join(__dirname,'..','void-runner','assets','models','station-kit'),manifest=require(path.join(dir,'station-kit-manifest.json')),props=require(path.join(dir,'station-props-manifest.json'));
const known=key=>manifest.pieces[key]||props[key]||key.startsWith('unit_');
const design={hangars:[{id:'H01',x:0,z:-11,w:36,h:9,d:30},{id:'H02',x:38,z:-11,w:36,h:9,d:30},{id:'H03',x:76,z:-11,w:36,h:9,d:30}],modules:[{id:'rear-service-spine',size:[100,7,10],position:[3,5,40],finish:'hull'},{id:'habitation',size:[30,10,12],position:[-18,12,35],finish:'panel'}]};

test('the piece file holds every piece in the manifest with the same triangle counts, and no pictures',()=>{
 const b=fs.readFileSync(path.join(dir,'station-kit.glb')),{pieces,own}=Kit.parseGLB(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));
 for(const [name,info] of Object.entries(manifest.pieces)){assert(pieces[name],name);assert.equal(pieces[name].reduce((n,p)=>n+p.indices.length/3,0),info.triangles,name);for(const part of pieces[name])assert(manifest.materials.includes(part.material),name+' '+part.material);}
 assert.deepEqual(own,{});
 assert(b.length<3e6,'the kit stays one small download');
});
test('every Meridian-class station has an identity and a full interior plan made only of known pieces',()=>{
 for(const id of Layouts.meridianClass){assert(Kit.identity[id],id);const def=Layouts.layout(id),plan=Kit.interiorPlan(def);
  assert(plan.length>600,id);for(const p of plan){assert(known(p.key),p.key);assert(def.rooms[p.zone],p.zone);assert(p.p.every(Number.isFinite));}
  for(const room of Object.keys(def.rooms))assert(Kit.interiorLamps(def).some(l=>l.zone===room),id+' '+room+' has lamps');}
});
test('the kit changes nothing a player can collide with or use',()=>{
 const before=JSON.stringify(Layouts.layout('meridian'));const def=Layouts.layout('meridian');Kit.interiorPlan(def);Kit.interiorLamps(def);
 assert.equal(JSON.stringify(def),before,'the plan only reads the layout');
 // loose cargo and props stay off the hangar's centre line, the boarding point and the door (they have no collision, as before)
 for(const p of Kit.interiorPlan(def))if(p.zone==='hangar'&&/^(crate|drum|prop_)/.test(p.key)){assert(Math.abs(p.p[0])>=9,p.key+' '+p.p);const [x,,z]=p.p;assert(!(x>-11&&x<-3&&z>-15&&z<-3),p.key+' stands clear of the parked ship');}
 // every hidden shell box is furniture or trim the kit models; walls, doors and floors are never hidden
 for(const name of Kit.HIDDEN)assert(!/wall|door|floor|roof|jamb|header|glass|window$/.test(name)||/sill|lintel/.test(name),name);
});
test('the exterior plan keeps the builder\'s design, and is lighter when seen from inside',()=>{
 const full=Kit.exteriorPlan(design),inside=Kit.exteriorPlan(design,{occupied:true});
 for(const p of full)assert(known(p.key),p.key);
 assert(full.some(p=>p.key==='collar'&&p.p.join()==='114,3,2'),'the collar stands where the builder put it');
 assert.equal(full.filter(p=>p.key==='tank').length,7);assert(inside.length<full.length);
 assert(!inside.some(p=>p.zone==='H01'&&(p.key==='roof_plate'||p.key==='hangar_truss')),'the walkable hangar keeps its own interior: only its mouth is dressed');
 assert.deepEqual(JSON.stringify(Kit.exteriorPlan(design)),JSON.stringify(full),'the plan is seeded: the same hull every time');
});
test('the renderer falls back to the earlier dressing when the kit is missing, and the full range takes priority over local colour grading',()=>{
 const r=fs.readFileSync(path.join(__dirname,'..','void-runner','babylon-renderer.js'),'utf8'),vr=fs.readFileSync(path.join(__dirname,'..','void-runner','vr-core.js'),'utf8');
 assert(r.includes("if(!kitNode)globalThis.VoidMeridianInteriorKit?.dress(scene,roomRoot,'ikit:')"));assert(r.includes("globalThis.VoidMeridianKitbash?.dress(scene,built,'kit:')"));
 assert.equal(Kit.aboard,false);
 const look={name:'void-look',sharpen:{}},metadata={};
 const scene={metadata,postProcessRenderPipelineManager:{supportedPipelines:[look]}};
 let tick;
 const context={VoidBabylon:{scene},VoidStationKit:{aboard:false},session:null,setInterval(fn){tick=fn;}};
 const timer=vr.split('\n').find(line=>line.includes("x.name==='void-look'")&&line.includes('setInterval('));
 require('node:vm').runInNewContext(timer,context);
 const check=value=>{tick();assert.equal(look.sharpen.colorAmount,value);};
 check(.3);
 metadata.courtColorAmount=.72;check(.72);
 context.VoidStationKit.aboard=true;check(1);
 context.VoidStationKit.aboard=false;context.VoidVantor={active:true};check(1);
 context.VoidVantor.active=false;context.session={};check(1);
 context.session=null;check(.72);
 delete metadata.courtColorAmount;check(.3);
});

// Owner, 9 Dec 2026: "All other space stations should be dark like Meridian". Every walk-in station's landing bay gets the charcoal plates and the
// short ceiling floods; each keeps its own wall tint, never brighter than Meridian's. The derelict is another scene and is left alone.
test('every station\'s landing bay is as dark as Meridian\'s',()=>{
 const base=Kit.bayLook('meridian'),luma=h=>{const n=parseInt(h.slice(1),16);return .2126*(n>>16&255)+.7152*(n>>8&255)+.0722*(n&255);};
 assert.deepEqual(base,{hull:.27,wall:.23,flood:11});
 assert.deepEqual(Layouts.meridianClass.slice().sort(),Object.keys(Kit.identity).filter(id=>id!=='derelict').sort(),'every walk-in station has a look');
 for(const id of Layouts.meridianClass){
  const bay=Kit.bayLook(id),wall=luma(Kit.identity[id].wall);assert(bay,id+' has a dark bay');
  assert(bay.hull<=base.hull+1e-9&&bay.wall<=base.wall+1e-9,id+' is not brighter than Meridian');
  assert(wall*bay.wall<=luma(Kit.identity.meridian.wall)*base.wall+1e-6,id+': the wall plates are no lighter than Meridian\'s');
  const floods=Kit.interiorLamps(Layouts.layout(id)).filter(l=>l.zone==='hangar'&&l.power===1.5);
  assert(floods.length>=8,id+' keeps its ceiling floods');assert(floods.every(l=>l.range===11),id+': the floods pool under the lamps');
 }
 assert.equal(Kit.bayLook('derelict'),null);assert.equal(Kit.bayLook('nowhere'),null);
 const r=fs.readFileSync(path.join(__dirname,'..','void-runner','babylon-renderer.js'),'utf8');
 assert(r.includes("if(VoidStationLayouts.meridianClass.includes(room?.id)){"),'every sign aboard a station lights through its lettering');
 // "now make the rest of each station dark too" (owner, 9 Dec 2026): the wall plates of every room use the bay's dark factor, and only aboard a station.
 const k=fs.readFileSync(path.join(__dirname,'..','void-runner','station-kit.js'),'utf8');
 assert(k.includes("pbr('st_wall',{set:'st_wall',color:L.wall,k:bay?bay.wall:.85*dirt});"),'one wall material for every room, dark aboard a station');
 assert(!k.includes("'hangar:st_wall'"),'no room keeps a lighter wall of its own');
});

test('every seat cushion is the cushions\' colour: the stool and the armchair have their red upholstery repainted',()=>{
 // The owner, 9 Dec 2026: "Change the seat cushion color to purple", then "Match the bar stools and armchairs with the purple".
 const k=fs.readFileSync(path.join(__dirname,'..','void-runner','station-kit.js'),'utf8'),rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),target=rgb(Kit.CUSHION);
 // "Make the booth cushions the same purple" (the owner, 9 Dec 2026): the booths' plain colour comes from the same setting, gamma-decoded like a picture's colours
 // (used as it is, it came out lilac beside the repainted seats), so it is purple and darker than the raw value in every channel.
 assert(k.includes("pbr('st_leather',{rough:.6,metal:0}).albedoColor=new B.Color3(...cushionFlat());"),'the booths\' cushions and the repainted seats share one colour setting');
 const flatColour=Kit.cushionFlat();assert.equal(flatColour.length,3);assert(flatColour[2]>flatColour[0]&&flatColour[0]>flatColour[1],'purple');
 flatColour.forEach((v,i)=>{assert(v>0&&v<target[i]/255*.5,'decoded, not the raw value: '+v);assert(v>=Math.pow(target[i]/255,2.2)&&v<=Math.pow(target[i]/255,2.2)*2.5,'close to the decoded colour: '+v);});
 assert.notDeepEqual(Kit.cushionFlat('#463a10'),flatColour,'follows the colour it is given');
 assert.deepEqual(Kit.CUSHIONED,['prop_stool','prop_armchair']);
 assert(k.includes('for(const name of CUSHIONED)if(parsed.own[name]?.color)parsed.own[name].color=await repaintPicture(parsed.own[name].color);'),'repainted once, when the props are downloaded');
 // both seats are in the interior props file, each with its own colour picture to repaint
 const b=fs.readFileSync(path.join(dir,'station-props-interior.glb')),{pieces,own}=Kit.parseGLB(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));
 for(const name of Kit.CUSHIONED){assert(pieces[name],name);assert(pieces[name].every(p=>p.material===name),name+' has one material of its own');if(typeof Blob!=='undefined')assert(own[name]?.color,name+' colour picture');}
 // one flat red becomes exactly the cushions' colour
 const flat=new Uint8ClampedArray([120,16,20,255,120,16,20,255]);assert.equal(Kit.repaintRed(flat),2);assert.deepEqual(Array.from(flat),[...target,255,...target,255]);
 // shaded upholstery: purple throughout, darker stays darker, and the average lands on the cushions' colour
 const reds=[[150,22,26],[120,16,20],[90,12,14],[60,9,10]],px=new Uint8ClampedArray(reds.flatMap(c=>[...c,255]));assert.equal(Kit.repaintRed(px),4);
 const out=reds.map((_,i)=>Array.from(px.slice(i*4,i*4+3)));
 for(const [r,g,b2] of out){assert(b2>r&&r>g,'purple: blue over red over green '+[r,g,b2]);assert(Math.abs(r/b2-target[0]/target[2])<.06&&Math.abs(g/b2-target[1]/target[2])<.06,'the cushions\' hue '+[r,g,b2]);}
 for(let i=1;i<out.length;i++)assert(out[i][2]<out[i-1][2],'shading kept');
 assert(Math.abs(out.reduce((n,c)=>n+c[2],0)/out.length-target[2])<=2,'the average red is the cushions\' colour');
 // everything that is not red upholstery is left alone: steel, the stool's brown wood, black, white, blue, green, and transparency
 const others=[[128,128,128,255],[70,40,25,255],[110,70,40,200],[0,0,0,255],[255,255,255,255],[20,60,200,255],[30,160,60,255],[5,1,1,255]],keep=new Uint8ClampedArray(others.flat());
 assert.equal(Kit.repaintRed(keep),0);assert.deepEqual(Array.from(keep),others.flat());
 const mixed=new Uint8ClampedArray([120,16,20,77,128,128,128,255]);Kit.repaintRed(mixed);assert.equal(mixed[3],77,'transparency untouched');assert.deepEqual(Array.from(mixed.slice(4)),[128,128,128,255]);
 // the simple stools drawn without the props (Low quality) use the purple of the simple booth benches
 const art=fs.readFileSync(path.join(__dirname,'..','void-runner','meridian-art.js'),'utf8');
 assert(art.includes("cylinder('stool-seat',[x,.56,z],.62,.12,sofaLeather);"),'fallback stool seats are purple');
 assert(art.indexOf("const sofaLeather=metal('sofa-leather'")<art.indexOf("cylinder('stool-seat'"),'the purple is defined before the stools use it');
});

test('the small optional station download carries only two furniture replacements',()=>{
 const b=fs.readFileSync(path.join(dir,'station-lounge.glb'));
 const {pieces,own}=Kit.parseGLB(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));
 assert.deepEqual(Object.keys(pieces).filter(k=>!k.startsWith('unit_')).sort(),['booth','table']);
 for(const name of ['booth','table']){
  assert.equal(pieces[name].reduce((n,p)=>n+p.indices.length/3,0),name==='booth'?1052:1484);
  assert(pieces[name].every(p=>manifest.pieces[name].materials.includes(p.material)));
 }
 assert.deepEqual(own,{});
 assert(b.length<200000);
});

test('the observation walkway looks through a pane and the replacement bays still span the wall',()=>{
 for(const id of Layouts.meridianClass){
  const def=Layouts.layout(id),window=def.walls.find(w=>w.id==='hall-window-frame');
  const stop=def.activityPoints.find(p=>p.id==='window-hall-1');
  if(!window||!stop){assert.notEqual(id,'meridian');continue;}
  const panes=Kit.interiorPlan(def).filter(p=>p.key==='window_bay'&&p.p[0]===window.fixed);
  assert(panes.some(p=>Math.abs(p.p[2]-stop.position[2])<.01),id);
  let end=window.from;
  for(const pane of panes){
   assert(Math.abs(pane.p[2]-2*pane.s[0]-end)<.01);
   end=pane.p[2]+2*pane.s[0];
  }
  assert(Math.abs(end-window.to)<.01);
 }
});

test('Meridian has an immediate planet map, updates the same texture and ignores late arrivals',()=>{
 const pending=[],environment={
  Image:class{constructor(){pending.push(this);}},
  BABYLON:{DynamicTexture:class{
   constructor(){this.updates=0;this.onDisposeObservable={addOnce:fn=>this.dispose=fn};}
   getContext(){return {createImageData:()=>({data:new Uint8ClampedArray(512*256*4)}),putImageData(){},drawImage(){}};}
   getInternalTexture(){return true;}
   update(){this.updates++;}
   scaleTo(w,h){this.size=[w,h];}
  }}
 };
 require('node:vm').runInNewContext(fs.readFileSync(path.join(dir,'../../../meridian-station.js'),'utf8'),environment);
 const scene={getEngine:()=>({getCaps:()=>({maxTextureSize:4096})})};
 const first=environment.VoidMeridian.planetTexture(scene);
 assert.equal(first.updates,1);
 assert(fs.statSync(path.join(__dirname,'..',pending[0].src)).size<250000);
 pending[0].onload();
 assert.equal(first.updates,2);
 assert.deepEqual(first.size,[1536,768]);
 const gone=environment.VoidMeridian.planetTexture(scene);
 gone.dispose();
 assert.equal(pending[1].onload,null);
 assert.equal(gone.updates,1);
 const last=environment.VoidMeridian.planetTexture(scene);
 scene.isDisposed=true;
 pending[2].onload();
 assert.equal(last.updates,1);
});
