const test=require('node:test'),assert=require('node:assert/strict');
const cherry=require('../void-runner/cherry-byte.js'),kiko=require('../void-runner/kiko-bloom.js');
const court=require('../void-runner/low-quay-court.js');
test('ambient choices never immediately repeat, and Kiko blends to authored pose',()=>{
 for(const last of ['Wave','Beckon','Blow Kiss','pose']){
  const options=new Set([0,.4,.9].map(r=>cherry.nextGreeting(last,()=>r)));
  assert.equal(options.size,3);assert(!options.has(last));
 }
 for(let k=0;k<3;k++){
  for(const t of [0,1,2])assert.deepEqual(kiko.acknowledgment(t,k),[0,0,0]);
  for(let i=0;i<=100;i++)assert(kiko.acknowledgment(i/100,k).every(x=>Math.abs(x)<.12));
 }
});
test('one nearby conversation, actors alternate, encounter preempts reply',()=>{
 let now=0;const lines=[],pair=['A','B'].map(name=>({name,node:{}}));
 const old=global.performance;
 try{
  Object.assign(global,{mode:'walking',performance:{now:()=>now},VoidAudio:{speak:(...args)=>lines.push(args)}});
  const say=key=>court.gossip(key,key,pair,['Hello','Back at you']);
  say('east');say('west');now+=5000;say('west');say('east');
  assert.deepEqual(lines.map(l=>l[0]),['A','B']);assert.equal(lines[1][6],pair[1].node);
  now+=30000;say('west');global.VoidEncounterGame={active:true};now+=5000;say('west');
  delete global.VoidEncounterGame;say('west');
  assert.equal(lines.at(-1)[0],'A');
 }finally{global.performance=old;delete global.mode;delete global.VoidAudio;delete global.VoidEncounterGame;}
});
