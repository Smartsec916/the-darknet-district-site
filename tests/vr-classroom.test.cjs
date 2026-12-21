const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const C=require('../void-runner/vr-classroom.js'),recordings=require('../tools/audio/classroom-takes.json');
function setup(cfg={},random=()=>.5){
 const spoken=[],questions=[];let playing=false;
 const lesson=C.create({available:()=>true,busy:()=>playing,play:i=>spoken.push(i),ask:(prompt,choices,reply,replayId)=>questions.push({prompt,choices,reply,replayId}),stop(){}},{min:1,max:1,wait:10,ambient:999,peer:0,...cfg},random);
 return {lesson,questions,spoken,play:v=>playing=v};
}
test('classroom recording order, unique licensed voice assignments and complete local library',()=>{
 assert.equal(C.lines.length,490);
 assert.equal(new Set(C.lines.map(l=>l[1])).size,490);
 assert.equal(new Set(recordings.voices.map(v=>v.voice_id)).size,4);
 assert.equal(new Set(recordings.clips.map(v=>v.generation)).size,490);
 const totals={};
 for(const [i,[w,text,a,b]] of C.lines.entries()){
  const clip=recordings.clips[i];
  assert.equal(w,clip.w);assert.equal(text,clip.text);assert.ok(clip.seconds>0);
  assert.equal(clip.voice_id,recordings.voices[w].voice_id);
  assert.ok(fs.statSync(path.join(__dirname,'../void-runner/assets/audio/voice/extra/classroom',i+'.mp3')).size>1000);
  if(i<270){assert.ok(a&&b);totals[C.topic(i)]=(totals[C.topic(i)]||0)+1;}
  if(i<60)assert.notEqual(w,C.lines[270+i][0]);
  if(i>=430&&i%2===0)assert.notEqual(w,C.lines[i+1][0]);
 }
 assert.deepEqual(totals,{humor:60,playful:60,crush:40,health:40,tech:30,hesitant:40});
});
test('all four students hold their hands up for at least 20 seconds by default',()=>{
 for(let i=0;i<4;i++){
  const l=C.create({available:j=>i===j,busy:()=>false},{min:1,max:1,ambient:999},()=>0);
  l.tick(1);
  assert.equal(l.seats[i].wait,20);
  l.tick(19);
  assert.equal(l.seats[i].wait,1);
 }
});
test('hands time out independently, cap at three and reset on a new visit',()=>{
 const {lesson:l}=setup();l.tick(1);l.tick(1);l.tick(1);l.tick(1);
 const up=l.seats.filter(s=>s.wait).sort((a,b)=>a.wait-b.wait);
 assert.equal(up.length,3);assert.ok(up[0].wait<up[1].wait);
 l.tick(up[0].wait);assert.equal(up[0].wait,0);assert.ok(up[1].wait>0);
 assert.ok(l.call(up[1].i));assert.equal(l.used.size,1);
 l.dispose();assert.ok(l.seats.every(s=>!s.wait));assert.equal(setup().lesson.used.size,0);
});
test('teacher must select a raised hand, playback blocks new questions and choices branch',()=>{
 for(let branch=0;branch<3;branch++){
  const {lesson:l,play,spoken,questions}=setup({exclude:['playful','crush','health','tech','hesitant'],peer:1});
  assert.equal(l.call(0),false);l.tick(1);l.tick(1);
  const [a,b]=l.seats.filter(s=>s.wait);assert.ok(l.call(a.i));assert.equal(l.call(b.i),false);
  const wait=b.wait;play(true);l.tick(10);assert.equal(b.wait,wait);assert.equal(spoken.length,1);
  play(false);l.tick(1);assert.equal(spoken[1],270+spoken[0]);l.tick(10);
  assert.equal(questions.length,1);assert.equal(questions[0].choices.length,3);
  assert.equal(questions[0].replayId,spoken[0]); // Replay the question, even after a peer responds.
  questions[0].reply(branch);l.tick(.1);assert.equal(Math.floor((spoken[2]-370-a.i*15)/5),branch);
  l.tick(8);assert.ok(l.call(b.i));assert.notEqual(spoken[0],spoken.at(-1));
 }
});
test('ignored reactions and whispered exchanges are serialized',()=>{
 const {lesson:l,spoken}=setup({wait:.5},()=>.2);
 l.tick(1);l.tick(.6);l.tick(.01);assert.ok(spoken[0]>=330&&spoken[0]<370);
 const a=setup({min:20,max:20,ambient:1});a.lesson.tick(1);a.lesson.tick(.01);a.lesson.tick(5);
 assert.ok(a.spoken[0]>=430);assert.equal(a.spoken[0]+1,a.spoken[1]);
});
