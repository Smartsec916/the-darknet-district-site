const {test}=require('node:test'),assert=require('node:assert/strict');
const D=require('../void-runner/vr-studio-script.js'),S=require('../void-runner/vr-studio.js');
function visit(random=()=>.1){
 let options=[],seen=[],resets=0;
 const g=S.create({menu:(p,o)=>options=o,line:(l,a,id)=>seen.push({l,a,id}),playing:()=>false,stop(){},reset(){resets++;}},random);
 const advance=()=>{for(let i=0;i<80&&!g.state.paused;i++)g.tick(4);assert.ok(g.state.paused);};
 const select=i=>{const row=options.at(i);assert.ok(row);options=[];row[1]();};
 return {g,seen,advance,select,get resets(){return resets;},enter(m,r){g.open();advance();select(m);select(r);advance();}};
}
test('production catalogue and voice coverage',()=>{
 assert.equal(D.movies.length,6);assert.equal(D.roles.length,9);
 assert.deepEqual([0,1,2].map(w=>new Set(D.lines.filter(l=>l.w===w).map(l=>l.text)).size),[122,93,73]);
 assert.deepEqual([D.banter,D.events,D.reactions,D.success,D.failed].map(a=>a.length),[40,20,21,15,15]);
 assert.throws(()=>S.productions('[{"title":"<img>"}]'));
 assert.equal(S.productions(JSON.stringify([{...D.movies[1],scene:2}]))[0].scene,2);
});
test('all films, roles, performance and camera choices with good and bad rolls',()=>{
 for(let m=0;m<6;m++)for(let r=0;r<9;r++)for(let a=0;a<(r===8?1:7);a++)for(const n of [.1,.9]){
  const v=visit(()=>n);v.enter(m,r);
  if(r!==8){assert.equal(v.g.state.phase,'cue');v.select(a);v.advance();}
  assert.equal(v.g.state.phase,'review');
  assert.ok(v.seen.some(x=>x.id===D.scenes[m][0]));
  assert.ok(v.seen.some(x=>x.id===D.cues[r]));
  assert.ok(v.seen.some(x=>(a&&r<7&&n<.2?D.failed:D.success).includes(x.id)));
  v.select(3);for(let i=0;i<24&&v.g.state.phase!=='idle';i++)v.g.tick(5);assert.equal(v.g.state.phase,'idle');
 }
});
test('retakes, changes, exits, ambient filming and disposal',()=>{
 const v=visit();v.enter(2,0);v.select(7);v.advance();assert.equal(v.g.state.take,2);
 v.select(8);v.advance();v.select(8);v.advance();assert.equal(v.g.state.role,8);
 v.select(2);v.select(3);v.select(-1);assert.equal(v.g.state.phase,'idle');
 v.g.tick(12);assert.equal(v.g.state.auto,true);v.g.open();v.advance();v.select(-1);
 v.enter(1,2);v.select(-1);assert.ok(v.resets);v.g.dispose();const n=v.seen.length;v.g.tick(20);assert.equal(v.seen.length,n);
});
test('all twenty interruptions recover in order before the next cue',()=>{
 const v=visit(()=>0);
 for(let i=0;i<20;i++){v.enter(0,8);v.select(-1);}
 for(const [a,b] of D.events){const j=v.seen.findIndex(x=>x.id===a);assert.ok(j>=0);assert.equal(v.seen[j+1].id,b);}
});
test('all recordings match the script and their baked facial cues',()=>{
 const crypto=require('node:crypto'),fs=require('node:fs'),path=require('node:path');
 const dir=path.join(__dirname,'../void-runner/assets/audio/voice');
 const manifest=require('../tools/audio/studio-takes.json');
 assert.equal(manifest.length,D.lines.length);
 assert.equal(new Set(manifest.map(row=>row.voice_id)).size,3);
 const missing=[];
 for(const [i,x] of manifest.entries()){
  assert.deepEqual({w:x.w,text:x.text,tag:x.tag},D.lines[i]);
  assert.equal(x.file,'extra/studio/'+i+'.mp3');
  assert.equal(x.speaker,['studio-director','studio-one','studio-two'][x.w]);
  const bytes=fs.readFileSync(path.join(dir,x.file));
  assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),x.sha256);
  const bank=require(path.join(dir,'lip-sync',x.speaker+'.json'));
  const t=bank[x.sha256];
  if(!t?.cues.length||Math.abs(t.duration-x.duration)>.2)missing.push(i);
 }
 assert.deepEqual(missing,[]);
});
test('a long voice holds the next cue and opening the controls pauses the queue',()=>{
 let busy=true,menu,spoken=0;
 const g=S.create({menu:(_,m)=>menu=m,line:()=>spoken++,stop(){},reset(){},playing:()=>busy});
 g.open();g.tick(1);const held=spoken;g.tick(6);assert.equal(spoken,held);assert.ok(!menu);
 busy=false;for(let i=0;i<20&&!menu;i++)g.tick(4);menu[0][1]();menu[0][1]();g.tick(1);
 g.open();const n=spoken;g.tick(10);assert.equal(spoken,n);menu.at(-1)[1]();assert.equal(g.state.phase,'idle');
});

test('licensed studio packages have normalized skin weights and every motion joint',
 {skip:!process.env.VR_STUDIO_MODELS&&'set VR_STUDIO_MODELS to the private studio pack directory'},()=>{
 const {unscramble}=require('../tools/assets/build-pages.cjs');
 const path=require('node:path'),fs=require('node:fs');
 const wanted=['Root','Head',...['L','R'].flatMap(side=>
  ['Arm','Elbow','Hand','Thumb','Index','Grip','Hip','Knee','Foot'].map(part=>side+part))];
 for(const name of ['camera-operator','studio-cast-1','studio-cast-2']){
  const b=unscramble(fs.readFileSync(path.join(process.env.VR_STUDIO_MODELS,name+'.vrpak')));
  const size=b.readUInt32LE(12),g=JSON.parse(b.subarray(20,20+size)),bin=b.subarray(28+size);
  assert.equal(g.skins.length,1);
  const skin=g.skins[0],names=skin.joints.map(i=>g.nodes[i].name);
  for(const key of wanted)assert.ok(names.includes('Set_'+key),name+' '+key);
  assert.equal(g.accessors[skin.inverseBindMatrices].count,names.length);
  for(const n of g.nodes.filter(n=>n.mesh!==undefined)){
   assert.equal(n.skin,0);
   for(const p of g.meshes[n.mesh].primitives){
    const a=p.attributes,get=k=>g.accessors[a[k]];
    const w=get('WEIGHTS_0'),j=get('JOINTS_0');
    for(const desc of [w,j]){
     assert.equal(desc.count,get('POSITION').count);assert.equal(desc.type,'VEC4');
    }
    assert.equal(w.componentType,5126);assert.equal(j.componentType,5123);
    const start=d=>g.bufferViews[d.bufferView].byteOffset+(d.byteOffset||0);
    const weights=start(w),joints=start(j);
    for(let i=0;i<w.count;i++){
     let sum=0;
     for(let k=0;k<4;k++){
      const offset=i*4+k,value=bin.readFloatLE(weights+offset*4);
      assert.ok(value>=0&&value<=1);sum+=value;
      assert.ok(bin.readUInt16LE(joints+offset*2)<names.length);
     }
     assert.ok(Math.abs(sum-1)<1e-5);
    }
   }
  }
 }
});

test('paired takes support both viewpoints, switching scenes and leaving without ambient dialogue',()=>{
 const list=[{title:'One'},{title:'Two'}],history=[];
 const duo={adult:true,list,start(t,r){this.current=t;history.push([t.title,r]);},stop(){this.current=null;}};
 let options=[],lines=0;
 const g=S.create({duo,menu:(p,o)=>options=o,line(){lines++;},playing:()=>false,stop(){},reset(){}});
 const pick=name=>{const item=options.find(([label])=>label===name);assert.ok(item,name);options=[];item[1]();};
 g.open();for(let i=0;i<24&&!options.length;i++)g.tick(5);
 pick('Paired takes');pick('One');pick('Watch');
 const before=lines;
 for(let i=0;i<12;i++)g.tick(10);
 assert.equal(lines,before);assert.equal(g.state.phase,'paired');
 g.open();pick('Play M');g.open();pick('Change scene');pick('Two');pick('Play M');
 g.open();pick('Watch');g.open();pick('Leave set');
 assert.deepEqual(history,[['One','watch'],['One','M'],['Two','M'],['Two','watch']]);
 assert.equal(duo.current,null);assert.equal(g.state.phase,'idle');
 g.dispose();
});
test('installed paired library loads on demand, retries and remains available without a file picker',async()=>{
 let options=[],calls=0;
 const duo={adult:true,list:[],async install(){if(++calls===1)throw Error('offline');this.list=[{title:'Wave'}];},stop(){}};
 const g=S.create({duo,menu:(p,o)=>options=o,line(){},playing:()=>false,stop(){},reset(){}});
 const pick=async name=>{const item=options.find(([label])=>label===name);assert.ok(item,name);options=[];item[1]();await new Promise(resolve=>setImmediate(resolve));};
 g.open();for(let i=0;i<24&&!options.length;i++)g.tick(5);
 await pick('Paired takes');await pick('Retry');await pick('Back to scripts');await pick('Paired takes');
 assert.equal(calls,2);await pick('Wave');assert.ok(options.some(([s])=>s==='Watch'));
 g.dispose();
});
test('paired takes and preview scenes open without an 18+ prompt or contact warning',()=>{
 const list=[{title:'Preview',manual:true}];
 let prompt='',options=[];
 const duo={adult:true,list,start(){},stop(){}};
 const g=S.create({duo,menu:(p,o)=>{prompt=p;options=o;},line(){},playing:()=>false,stop(){},reset(){}});
 const pick=name=>{const item=options.find(([label])=>label===name);assert.ok(item,name+' in '+options.map(([s])=>s));options=[];item[1]();};
 g.open();for(let i=0;i<24&&!options.length;i++)g.tick(5);
 pick('Paired takes');
 assert.equal(prompt,'Paired takes · choose a scene');
 assert.ok(!options.some(([s])=>/18/.test(s)));
 pick('Preview');
 assert.equal(prompt,'Preview · F opens the set controls');
 g.dispose();
 const source=require('node:fs').readFileSync(require('node:path').join(__dirname,'../void-runner/vr-studio.js'),'utf8');
 assert.doesNotMatch(source,/Adult studio · 18\+ only/);
 assert.doesNotMatch(source,/I am 18 or older/);
 assert.doesNotMatch(source,/Preview · contact unverified/);
 assert.doesNotMatch(source,/adultConfirmed/);
});
test('paired motion importer rejects invalid local data',async()=>{
 await assert.rejects(S.pairedTakes({},new Blob(['invalid zip'])),/Invalid ZIP/);
 await assert.rejects(S.pairedTakes({},{size:17000000}),/16 MB/);
});

test('studio shading smooths duplicated corners without rounding sharp edges or changing the source',()=>{
 const {studioNormals}=require('../void-runner/vr-suite-environments.js');
 const positions=[0,0,0,1,0,0,0,1,0, 0,0,0,0,1,0,-.8,0,.6, 0,0,0,0,1,0,1,0,0];
 const n=[0,0,1,0,0,1,0,0,1, .6,0,.8,.6,0,.8,.6,0,.8, 0,0,-1,0,0,-1,0,0,-1];
 const out=studioNormals(positions,n,[0,1,2,3,4,5,6,7,8]);
 assert.deepEqual(out.slice(0,3),out.slice(9,12));
 assert.ok(out[0]>0&&out[0]<.6);
 assert.ok(Math.abs(Math.hypot(...out.slice(0,3))-1)<1e-6);
 assert.deepEqual([...out.slice(18)],n.slice(18));
 assert.equal(n[0],0);
});
test('studio cast shading keeps authored positions and materials',()=>{
 const {shadeCast,studioNormals}=require('../void-runner/vr-suite-environments.js');
 const positions=[0,0,0,1,0,0,0,1,0, 0,0,0,0,1,0,-.8,0,.6];
 const normals=[0,0,1,0,0,1,0,0,1, .6,0,.8,.6,0,.8,.6,0,.8];
 const indices=[0,1,2,3,4,5];
 const mesh=name=>{
  const store={position:Float32Array.from(positions),normal:Float32Array.from(normals)};
  const material={name};
  return {material,store,unique:false,writes:[],
   getVerticesData:k=>store[k],getIndices:()=>indices,
   makeGeometryUnique(){this.unique=true;},
   setVerticesData(k,v){store[k]=v;this.writes.push(k);}
  };
 };
 const body=mesh('actor_body_0'),face=mesh('actor_face_0'),balls=mesh('actor_head_eyeballs_0'),eyes=mesh('actor_eyes_0'),hair=mesh('actor_hair_0');
 const cast=[body,face,balls,eyes],parts=[...cast,hair];
 const materials=new Map(parts.map(part=>[part,part.material]));
 const before=new Map(parts.map(part=>[part,{position:Float32Array.from(part.store.position),normal:Float32Array.from(part.store.normal)}]));
 const smoothed=studioNormals(body.store.position,body.store.normal,indices);
 const bare={material:null,getVerticesData(){throw Error('unread');}};
 shadeCast({getChildMeshes:()=>[...parts,bare]});
 assert.ok([...smoothed].some((v,i)=>v!==before.get(body).normal[i]));
 for(const part of cast){
  assert.equal(part.material,materials.get(part));assert.deepEqual(part.writes,['normal']);assert.equal(part.unique,true);
  assert.equal(part.store.color,undefined);assert.deepEqual([...part.store.position],[...before.get(part).position]);
  assert.deepEqual([...part.store.normal],[...smoothed]);
 }
 assert.equal(hair.material,materials.get(hair));assert.deepEqual(hair.writes,[]);assert.equal(hair.unique,false);
 assert.deepEqual([...hair.store.position],[...before.get(hair).position]);assert.deepEqual([...hair.store.normal],[...before.get(hair).normal]);
});
test('studio cast shading makes solid DAZ surfaces opaque without rewriting hair cards',()=>{
 const {shadeCast}=require('../void-runner/vr-suite-environments.js');
 const blend=name=>({name,alpha:.9999,transparencyMode:2,useAlphaFromAlbedoTexture:true,forceDepthWrite:false,albedoTexture:{hasAlpha:true},albedoColor:{r:.7,g:.7,b:.7}});
 const mesh=material=>({material,getVerticesData:()=>null,getIndices:()=>null,makeGeometryUnique(){throw Error('unread');},setVerticesData(){throw Error('rewritten');}});
 const body=blend('_0_body_1_0_0'),face=blend('_4_face_1_0_0'),balls=blend('_0_head_eyeballs_1_0_0'),eyes=blend('_5_eyeballs_0_1_16_16'),band=blend('_4_hairband_1_0_0'),pubes=blend('_1_+pubes_pubes_1_0_0');
 const hair=blend('_1_hair_b_001_0_8_16_16'),lash=blend('__head_eyelashes_upper_0_1_16_16'),lashTypo=blend('__head_eyeashes_upper_0_1_16_16'),shadow=blend('__head_eyeshadow_0_1_16_16'),mole=blend('__mole_0_1_16_16');
 const copies=[body,face,balls,eyes,band,pubes].map(material=>({...material,albedoTexture:{...material.albedoTexture},albedoColor:{...material.albedoColor}}));
 shadeCast({getChildMeshes:()=>[body,face,balls,eyes,band,pubes,hair,lash,lashTypo,shadow,mole].map(mesh)});
 for(const [i,mat] of [body,face,balls,eyes,band,pubes].entries()){
  assert.equal(mat.transparencyMode,0);assert.equal(mat.alpha,1);assert.equal(mat.useAlphaFromAlbedoTexture,false);assert.equal(mat.forceDepthWrite,true);
  assert.equal(mat.albedoTexture.hasAlpha,false);assert.deepEqual(mat.albedoColor,copies[i].albedoColor);
 }
 for(const mat of [hair,lash,lashTypo,shadow,mole]){
  assert.equal(mat.transparencyMode,2);assert.equal(mat.alpha,.9999);assert.equal(mat.useAlphaFromAlbedoTexture,true);assert.equal(mat.forceDepthWrite,false);
  assert.equal(mat.albedoTexture.hasAlpha,true);
 }
});
test('licensed studio cast packs mark one body as BLEND and keep hair cards blended',
 {skip:!process.env.VR_STUDIO_MODELS&&'set VR_STUDIO_MODELS to the private studio pack directory'},()=>{
 const {unscramble}=require('../tools/assets/build-pages.cjs');
 const path=require('node:path'),fs=require('node:fs');
 const read=name=>{
  const b=unscramble(fs.readFileSync(path.join(process.env.VR_STUDIO_MODELS,name+'.vrpak')));
  const size=b.readUInt32LE(12);return JSON.parse(b.subarray(20,20+size));
 };
 const one=read('studio-cast-1'),two=read('studio-cast-2');
 const mode=(g,name)=>g.materials.find(m=>m.name===name);
 assert.equal(mode(one,'_0_body_1_0_0').alphaMode,'BLEND');
 assert.equal(mode(one,'_0_body_1_0_0').pbrMetallicRoughness.baseColorFactor[3],0.9999);
 assert.equal(mode(one,'_0_head_eyeballs_1_0_0').alphaMode,'BLEND');
 assert.equal(mode(two,'_4_body_1_0_0').alphaMode||'OPAQUE','OPAQUE');
 assert.equal(mode(two,'_4_face_1_0_0').alphaMode||'OPAQUE','OPAQUE');
 assert.equal(mode(two,'_5_eyeballs_0_1_16_16').alphaMode,'BLEND');
 for(const name of ['_1_hair_b_001_0_8_16_16','_1_hair_c_006_0_8_16_16','__head_eyeashes_upper_0_1_16_16','__head_eyelashes_lower_0_1_16_16'])assert.equal(mode(one,name).alphaMode,'BLEND');
 for(const name of ['_5_hairbase_1_0_0','_5_hairtail_1_0_0','__eyelashes_upper_0_1_16_16'])assert.equal(mode(two,name).alphaMode,'BLEND');
});
