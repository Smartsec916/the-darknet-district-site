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
