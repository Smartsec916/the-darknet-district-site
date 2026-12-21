const {test}=require('node:test'),assert=require('node:assert/strict');
const D=require('../void-runner/vr-studio-script.js'),S=require('../void-runner/vr-studio.js');
function visit(random=()=>.1){
 let options=[],seen=[],resets=0;
 const g=S.create({menu:(p,o)=>options=o,line:(l,a,id)=>seen.push({l,a,id}),playing:()=>false,stop(){},reset(){resets++;}},random);
 const advance=()=>{for(let i=0;i<40&&!g.state.paused;i++)g.tick(4);assert.ok(g.state.paused);};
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
  v.select(3);v.g.tick(5);v.g.tick(5);assert.equal(v.g.state.phase,'idle');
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
 g.open();g.tick(1);g.tick(6);assert.equal(spoken,1);assert.ok(!menu);
 busy=false;g.tick(1);menu[0][1]();menu[0][1]();g.tick(1);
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
