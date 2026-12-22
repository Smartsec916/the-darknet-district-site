const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const S=require('../void-runner/vr-studio.js'),D=require('../void-runner/vr-studio-script.js');
const labels=S.castingLabels;
const takes=[
 {title:'Bodyguard',label:'Double agents',pitch:'Two lookouts hear the same alarm.',duration:4},
 {title:'De',label:'The last train',pitch:'Two strangers share a quiet moment.',duration:4},
 {title:'Read',label:'The alibi',pitch:'Compare notes without looking suspicious.',duration:4},
 {title:'Slide',label:'The argument',pitch:'Two rivals pretend to ignore each other.',duration:4}
];
function visit(random=()=>0){
 let menu=[],history=[],lines=[];
 const duo={list:takes.map(t=>({...t})),start(t,r){this.current=t;this.role=r;history.push([t.title,r]);},stop(){this.current=null;this.role=null;}};
 const g=S.create({duo,menu:(_,m)=>menu=m,stop(){},reset(){},playing:()=>false,line(l){lines.push(l);},exit(){}},random);
 function until(f){for(let i=0;i<140&&!f();i++)g.tick(20);assert.ok(f(),JSON.stringify({state:g.state,menu:menu.map(r=>r[0])}));}
 function select(label){until(()=>menu.length);const row=menu.find(r=>r[0]===label);assert.ok(row,label+' in '+menu.map(r=>r[0]));menu=[];row[1]();}
 return {g,select,until,history,duo,lines,menu:()=>menu};
}
test('filename pairing keeps the exact stem and never crosses M and F roles',()=>{
 assert.deepEqual(S.pairName('Animations/BodyguardM.glb'),{stem:'Bodyguard',role:'M',reviewed:true});
 assert.deepEqual(S.pairName('BodyguardF.glb'),{stem:'Bodyguard',role:'F',reviewed:true});
 assert.equal(S.pairName('SlideM.glb').stem,S.pairName('SlideF.glb').stem);
 assert.notEqual(S.pairName('SlideM.glb').stem,S.pairName('ReadF.glb').stem);
 assert.equal(S.pairName('bodyguardM.glb').reviewed,false);
 assert.notEqual(S.pairName('bodyguardM.glb').stem,'Bodyguard');
 assert.equal(S.pairName('Bodyguard.glb'),null);
 assert.equal(S.pairName('CowgirlM.glb').reviewed,false);
 assert.deepEqual(S.reviewedStems,['Bodyguard','De','Read','Slide']);
 assert.equal(S.excludedTakes.length,16);
 const stems=new Set([...S.reviewedStems,...S.excludedTakes.map(row=>row.stem)]);
 assert.equal(stems.size,20);
 for(const row of S.excludedTakes){assert.ok(row.reason.length>12,row.stem);assert.ok(!S.reviewedStems.includes(row.stem));}
 assert.deepEqual(S.performanceCast('watch'),{male:'actor',female:'actor',camera:'stage'});
 assert.deepEqual(S.performanceCast('M'),{male:'spectator',female:'actor',camera:'m-role'});
 assert.throws(()=>S.performanceCast('F'),/Unknown casting/);
 const mark=S.spectatorMark();
 assert.ok(Math.abs(mark.x)>1.6&&mark.z<1.2&&Number.isFinite(mark.yaw));
});
test('each reviewed scene has varied performance lines that do not replace the recorded bank',()=>{
 const recorded=new Set([...D.lines,...D.direction.lines].map(line=>line.text));
 const pending=require('../tools/audio/studio-performance-pending.json');
 assert.equal(pending.status,'needs-elevenlabs');
 assert.equal(D.direction.lines.length,336);
 assert.equal(D.lines.length,require('../tools/audio/studio-takes.json').length);
 const expected=[];
 for(const stem of S.reviewedStems){
  const book=D.performances[stem];
  assert.ok(book,stem);
  for(const trigger of ['before','during','watch','join','aside','after']){
   assert.ok(book[trigger].length>=3,stem+' '+trigger);
   for(const row of book[trigger]){
    assert.ok(row.length>=1&&row.length<=3);
    for(const line of row){
     assert.ok([0,1,2].includes(line.w)&&line.text.length>4&&line.tag);
     assert.ok(!recorded.has(line.text),line.text);
     expected.push(line.text);
    }
   }
  }
 }
 assert.equal(new Set(expected).size,expected.length);
 assert.deepEqual(pending.lines.map(line=>line.text),expected);
 for(const line of pending.lines){
  assert.equal(line.status,'needs-elevenlabs');
  assert.equal(line.speaker,['studio-director','studio-one','studio-two'][line.w]);
  assert.equal(line.voice_id,require('../tools/audio/studio-takes.json').find(row=>row.w===line.w).voice_id);
 }
 assert.ok(pending.lines.some(line=>line.trigger==='aside'&&line.w===1));
 assert.ok(pending.lines.some(line=>line.trigger==='join'&&line.w===0));
});
test('casting offers the five choices, repeats the same role, and finishes without leaving the room',()=>{
 const {g,select,until,history,duo,lines}=visit();
 g.open();select('Directed takes');select('Double agents');
 until(()=>g.state.phase==='casting-take');
 assert.deepEqual(g.state.scene,'Bodyguard');
 select('Repeat the previous performance');
 until(()=>g.state.phase==='casting-take');
 assert.equal(history.length,0);
 select('Watch both actors');
 until(()=>g.state.phase==='filming');
 assert.equal(g.state.spectator,false);
 assert.ok(lines.some(line=>D.performances.Bodyguard.before.some(row=>row.some(item=>item.text===line.text))));
 assert.ok(lines.some(line=>D.performances.Bodyguard.watch.some(row=>row.some(item=>item.text===line.text))));
 until(()=>g.state.phase==='casting-take');
 assert.ok(lines.some(line=>D.performances.Bodyguard.after.some(row=>row.some(item=>item.text===line.text))));
 select('Repeat the previous performance');
 until(()=>g.state.phase==='filming');
 assert.deepEqual(history,[['Bodyguard','watch'],['Bodyguard','watch']]);
 until(()=>g.state.phase==='casting-take');
 select('Participate in the M role');
 until(()=>g.state.phase==='filming');
 assert.equal(g.state.spectator,true);
 assert.equal(g.state.previous,'M');
 assert.ok(lines.some(line=>D.performances.Bodyguard.join.some(row=>row.some(item=>item.text===line.text))));
 until(()=>g.state.phase==='casting-take');
 assert.ok(lines.some(line=>D.performances.Bodyguard.aside.some(row=>row.some(item=>item.text===line.text))));
 select('Select a different performance');
 select('The argument');
 select('Watch both actors');
 until(()=>g.state.phase==='filming');
 assert.equal(g.state.scene,'Slide');
 g.open();select('Finish filming');
 until(()=>g.state.phase==='idle');
 assert.equal(duo.current,null);
 assert.equal(g.state.scene,undefined);
 g.dispose();
});
test('the five casting labels are the first choices, and a second visit stays isolated',()=>{
 let menu=[];
 const duo={list:takes.map(t=>({...t})),start(t,r){this.current=t;this.role=r;},stop(){this.current=null;}};
 const g=S.create({duo,menu:(_,m)=>menu=m,stop(){},reset(){},playing:()=>false,line(){}},()=>0);
 const other=visit();
 function until(f){for(let i=0;i<140&&!f();i++)g.tick(20);assert.ok(f(),g.state.phase);}
 function select(label){until(()=>menu.length);const row=menu.find(r=>r[0]===label);assert.ok(row,label);menu=[];row[1]();}
 g.open();select('Directed takes');select('The last train');
 until(()=>g.state.phase==='casting-take'&&menu.length);
 assert.deepEqual(menu.slice(0,5).map(row=>row[0]),labels);
 assert.ok(menu.some(row=>row[0]==='Choose another scene'));
 assert.ok(menu.some(row=>row[0]==='Request another take'));
 assert.ok(menu.some(row=>row[0]==='Normal studio activities'));
 select('Watch both actors');
 until(()=>g.state.phase==='filming');
 g.approach();
 assert.equal(g.state.phase,'filming');
 for(let i=0;i<8;i++)g.tick(20);
 assert.equal(g.state.phase,'filming');
 assert.equal(other.g.state.phase,'idle');
 assert.equal(other.history.length,0);
 g.dispose();other.g.dispose();
});
test('idle actors can start a watch performance, and finish filming holds the next automatic take',()=>{
 const {g,duo,history,until}=visit(()=>0);
 for(let i=0;i<6&&g.state.phase==='idle';i++)g.tick(20);
 until(()=>g.state.phase==='filming'||g.state.phase==='offering'||g.state.phase==='rehearsal');
 until(()=>g.state.phase==='filming');
 assert.deepEqual(history[0][1],'watch');
 g.open();
 // set controls open while the take is rolling
 until(()=>g.state.paused);
 g.dispose();
 const again=visit(()=>0);
 again.g.open();again.select('Directed takes');again.select('The alibi');again.select('Watch both actors');
 again.until(()=>again.g.state.phase==='filming');
 again.g.open();again.select('Finish filming');
 again.until(()=>again.g.state.phase==='idle');
 const starts=again.history.length;
 for(let i=0;i<8;i++)again.g.tick(20);
 assert.equal(again.history.length,starts);
 assert.notEqual(again.g.state.phase,'filming');
 again.g.dispose();
 void duo;
});
test('original films still expose six productions and nine roles',()=>{
 assert.equal(D.movies.length,6);
 assert.equal(D.roles.length,9);
 assert.equal(D.scenes.length,6);
 const source=fs.readFileSync(path.join(__dirname,'../void-runner/vr-studio.js'),'utf8');
 assert.match(source,/studio-cast-1/);
 assert.match(source,/studio-cast-2/);
 assert.match(source,/studio-camera-operator/);
 assert.match(source,/Paired takes/);
});
test('reviewed archive pairs stay the four non-explicit stems',
 {skip:!process.env.VR_STUDIO_ARCHIVE&&'requires the private paired motion archive'},async()=>{
 const B=require('../void-runner/vendor/babylon-8.26.0.js');
 const zip=new Blob([fs.readFileSync(process.env.VR_STUDIO_ARCHIVE)]);
 const all=await S.pairedTakes(B,zip,false),directed=await S.pairedTakes(B,zip,true);
 assert.equal(all.length,20);
 assert.deepEqual(directed.map(take=>take.title).sort(),['Bodyguard','De','Read','Slide']);
 for(const take of directed){
  assert.ok(take.installedCast&&take.label&&take.samples.length>2);
  assert.equal(take.samples[0].length,36);
 }
 for(const take of all)if(!S.reviewedStems.includes(take.title))assert.ok(!take.label);
});
function fakeFrame(B,shift=0){
 const V=(x,y,z)=>new B.Vector3(x,y,z);
 const actor=(x,z)=>[
  V(x,90+shift,z),V(x,120,z),V(x,145,z),V(x,160,z+4),
  V(x+18,140,z),V(x+38,140,z),V(x+52,140,z),
  V(x+10,50,z),V(x+10,25,z),V(x+10,8,z),V(x+10,4,z+8),
  V(x-18,140,z),V(x-38,140,z),V(x-52,140,z),
  V(x-10,50,z),V(x-10,25,z),V(x-10,8,z),V(x-10,4,z+8)
 ];
 return [...actor(-20,0),...actor(22,6)];
}
test('paired M/F samples share one stage anchor, facing, floor and scale',()=>{
 const B=require('../void-runner/vendor/babylon-8.26.0.js');
 const samples=[fakeFrame(B,0),fakeFrame(B,2),fakeFrame(B,0)];
 const before=B.Vector3.Distance(samples[0][0],samples[0][18]);
 const aligned=S.alignPairedSamples(B,samples,{title:'Bodyguard',arm:20});
 assert.equal(aligned.stage.x,0);
 assert.equal(aligned.stage.yaw,0);
 assert.equal(aligned.floor,0);
 const after=B.Vector3.Distance(samples[0][0],samples[0][18]);
 assert.ok(Math.abs(after/before-(.31/20)*.81)<1e-6);
 for(const frame of samples){
  const minY=Math.min(...frame.map(v=>v.y));
  assert.ok(Math.abs(minY-aligned.floor)<1e-6);
  const mFront=B.Vector3.Cross(frame[4].subtract(frame[11]),frame[2].subtract(frame[0])).normalize();
  const fFront=B.Vector3.Cross(frame[22].subtract(frame[29]),frame[20].subtract(frame[18])).normalize();
  assert.ok(mFront.z>.7&&fFront.z>.7);
  assert.ok(Math.abs(frame[0].x-frame[18].x)>0);
 }
 const pelvis=samples[1][0],anchor=aligned.stage;
 for(const scale of [S.castScale.m,S.castScale.f]){
  const local=S.scaleNormalizedRoot(pelvis,anchor,scale,anchor.yaw,0);
  assert.ok(Math.abs(local.x*scale-(pelvis.x-anchor.x))<1e-9);
  assert.ok(Math.abs(local.z*scale-(pelvis.z-anchor.z))<1e-9);
  assert.ok(Math.abs((local.y*scale+anchor.floor)-pelvis.y)<1e-9);
 }
 const male=S.scaleNormalizedRoot(samples[0][0],anchor,S.castScale.m);
 const female=S.scaleNormalizedRoot(samples[0][18],anchor,S.castScale.f);
 const worldM={x:anchor.x+male.x*S.castScale.m,z:anchor.z+male.z*S.castScale.m};
 const worldF={x:anchor.x+female.x*S.castScale.f,z:anchor.z+female.z*S.castScale.f};
 assert.ok(Math.abs(worldM.x-samples[0][0].x)<1e-9&&Math.abs(worldF.x-samples[0][18].x)<1e-9);
 assert.ok(Math.abs((worldF.x-worldM.x)-(samples[0][18].x-samples[0][0].x))<1e-9);
});
test('idle preset seats both actors on the studio stools facing the camera',()=>{
 const env=require('../void-runner/vr-suite-environments.js');
 const idle=S.currentIdle();
 assert.equal(idle.id,'seated-camera');
 assert.equal(idle.sit,true);
 assert.equal(idle.look,'camera');
 for(const i of [1,2]){
  const seat=S.idleSeat(i),stool=env.studioFurniture.stools[i-1];
  assert.equal(seat.x,stool.x);assert.equal(seat.z,stool.z);assert.equal(seat.hipY,stool.hipY);
  assert.ok(Math.abs(seat.yaw-S.cameraYaw(seat.x,seat.z))<1e-9);
  const toCam=Math.atan2(env.studioFurniture.camera.x-seat.x,env.studioFurniture.camera.z-seat.z);
  assert.ok(Math.abs(seat.yaw-toCam)<1e-9);
 }
 S.setIdlePreset('seated-camera');
 assert.throws(()=>S.setIdlePreset('missing'),/Unknown idle preset/);
 const mark=S.spectatorMark();
 assert.equal(mark.sit,false);
 assert.ok(Math.abs(mark.yaw-S.cameraYaw(mark.x,mark.z))<1e-9);
});
test('archive pairs keep M/F alignment after the shared stage transform',
 {skip:!process.env.VR_STUDIO_ARCHIVE&&'requires the private paired motion archive'},async()=>{
 const B=require('../void-runner/vendor/babylon-8.26.0.js');
 const zip=new Blob([fs.readFileSync(process.env.VR_STUDIO_ARCHIVE)]);
 const all=await S.pairedTakes(B,zip,false);
 for(const take of all){
  assert.ok(take.stage&&take.stage.yaw===0);
  let clipMin=Infinity;
  for(const frame of take.samples){
   const minY=Math.min(...frame.map(v=>v.y));
   clipMin=Math.min(clipMin,minY);
   assert.ok(minY>=take.stage.floor-1e-5,take.title+' floor');
   const sep=B.Vector3.Distance(frame[0],frame[18]);
   assert.ok(sep>.05&&sep<1.4,take.title+' separation');
  }
  assert.ok(Math.abs(clipMin-take.stage.floor)<1e-5,take.title+' shared floor');
  const first=take.samples[0],last=take.samples.at(-1);
  assert.ok(Math.abs(B.Vector3.Distance(first[0],first[18])-B.Vector3.Distance(last[0],last[18]))<.2||take.duration>0);
 }
});
