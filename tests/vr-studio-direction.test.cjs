const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const S=require('../void-runner/vr-studio.js'),D=require('../void-runner/vr-studio-script.js');
test('directed dialogue uses only new takes with the original voice assignments',()=>{
 const old=require('../tools/audio/studio-takes.json'),a=require('../tools/audio/studio-direction.json');
 const bank=D.direction,ids=Object.values(bank.events).flat(2);
 assert.equal(new Set(ids).size,bank.lines.length);assert.equal(bank.lines.length,a.length);
 assert.equal(new Set(a.map(l=>l.text)).size,a.length);
 const reactions=keys=>keys.flatMap(k=>bank.events[k].flat());
 for(const keys of [['offer','join','watch','change'],['film','direct','angle','success','failed']])assert.ok(reactions(keys).length>=40);
 assert.equal(Object.values(bank.events).flat().filter(r=>r.length===3).length,90);
 assert.equal(['mistake','character','failed','break','recover'].flatMap(k=>bank.events[k]).filter(r=>r.length===3).length,30);
 for(const w of [0,1,2])assert.ok(a.filter(l=>l.w===w).length>=(w?80:100));
 for(const [i,x] of a.entries()){
  assert.equal(x.voice_id,old.find(l=>l.w===x.w).voice_id);
  assert.ok(require('../tools/assets/game-asset-policy.cjs').stageVoice('void-runner/assets/audio/voice/'+x.file));
  assert.equal(x.file,'extra/studio/'+(old.length+i)+'.mp3');
  assert.deepEqual({text:x.text,w:x.w,tag:x.tag},bank.lines[i]);
  assert(!old.some(l=>l.w===x.w&&l.text===x.text));
  const dir=path.join(__dirname,'../void-runner/assets/audio/voice');
  assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(dir,x.file))).digest('hex'),x.sha256);
  const cues=require(path.join(dir,'lip-sync',x.speaker+'.json'))[x.sha256];
  assert.ok(cues?.cues.length&&Math.abs(cues.duration-x.duration)<.2,'facial timing '+i);
 }
});
function visit(n){
 let menu=[],history=[],ended=false;
 const duo={list:[{title:'A',label:'First',duration:4},{title:'B',label:'Second',duration:5}],start(t,r){this.current=t;history.push(r);},stop(){this.current=null;}};
 const g=S.create({duo,menu:(_,m)=>menu=m,stop(){},reset(){},playing:()=>false,line(l){assert.ok(l.text);},exit(){ended=true;}},()=>n);
 function until(f){for(let i=0;i<90&&!f();i++)g.tick(20);assert.ok(f(),JSON.stringify(g.state));}
 function select(label){until(()=>menu.length);const row=menu.find(r=>r[0]===label);assert.ok(row,label+' in '+menu.map(r=>r[0]));menu=[];row[1]();}
 return {select,g,until,history,duo,ended:()=>ended};
}
for(const n of [.1,.9])test('directed take '+n+' supports recasting, interruption, replay, isolated sessions and cleanup',()=>{
 const {g,select,history,until,duo,ended}=visit(n),other=visit(n);
 g.open();select('Directed takes');select('First');select('Watch both actors');
 until(()=>g.state.phase==='filming');g.open();select('Take a break');select('Resume take');
 select('Request another take');assert.equal(g.state.slot,null);
 select('Take the M role');until(()=>g.state.phase==='filming');
 g.open();select('Change angle');select('Choose another scene');select('Second');select('Watch both actors');
 select('Normal studio activities');assert.equal(g.state.phase,'idle');assert.equal(duo.current,null);
 assert.deepEqual(history,['watch','M','watch']);assert.equal(other.g.state.phase,'idle');assert.equal(other.history.length,0);
 g.open();select('Directed takes');select('Leave session');assert.ok(ended());g.dispose();other.g.dispose();
});

test('installed takes preserve the captured separation across both rigs and every frame',
 {skip:!process.env.VR_STUDIO_ARCHIVE&&'requires the private paired motion archive'},async()=>{
 const B=require('../void-runner/vendor/babylon-8.26.0.js');
 const zip=new Blob([fs.readFileSync(process.env.VR_STUDIO_ARCHIVE)]);
 const library=await S.pairedTakes(B,zip);
 const directed=await S.pairedTakes(B,zip,true);
 const imported=await S.pairedTakes(B,zip,false,true);
 assert.equal(imported.length,library.length);
 assert.deepEqual(imported.filter(t=>t.installedCast),directed);
 assert.equal(directed.length,4);
 for(const take of directed){
  assert.ok(take.installedCast);
  const raw=library.find(t=>t.title===take.title);
  assert.equal(take.duration,raw.duration);
  assert.equal(take.samples.length,raw.samples.length);
  for(const [i,frame] of take.samples.entries()){
   const source=raw.samples[i];
   for(const [a,b] of [[0,18],[3,21],[6,31],[13,24],[9,27]]){
    const gap=B.Vector3.Distance(frame[a],frame[b]);
    assert.ok(Math.abs(gap-.81*B.Vector3.Distance(source[a],source[b]))<1e-5,take.title);
   }
  }
 }
});
