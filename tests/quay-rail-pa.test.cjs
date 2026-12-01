const test=require('node:test'), assert=require('node:assert/strict'), fs=require('node:fs'), vm=require('node:vm');
const path=require('node:path'),root=path.join(__dirname,'../void-runner');
const script=fs.readFileSync(path.join(root,'quay-rail-pa.js'),'utf8');
function setup(){
 const started=[],ended=[],settings={enabled:true,voiceEnabled:true,voice:1};
 const context={decodeAudioData:async buffer=>buffer,createBiquadFilter:()=>({frequency:{},connect(){},disconnect(){}}),
  createBufferSource:()=>({connect:filter=>filter,disconnect(){},start(){started.push(this.buffer);},stop(){ended.push(this.buffer);this.onended();}})};
 const env={document:{currentScript:{src:'https://game.test/void-runner/quay-rail-pa.js'}},URL,console,walkingLocation:{},
  fetch:async url=>({ok:true,arrayBuffer:async()=>fs.readFileSync(path.join(root,url.pathname.replace('/void-runner/','')))}),
  VoidAudio:{settings,bus:()=>({context,node:{}}),worldOutput:()=>({node:{},dispose(){}})}};
 vm.runInNewContext(script,env);return {env,started,ended,settings,pa:env.VoidRailPA};
}
test('every named stop has recorded approach and arrival audio plus a departure call',async()=>{
 const {started,pa}=setup();
 await pa.say('departure','Low Quay',{});
 for(const stop of ['Low Quay Space Port','Low Quay','Greenhouse','Solar Panel Area'])
  for(const phase of ['approach','arrival'])await pa.say(phase,stop,{});
 assert.equal(started.length,9);
 for(const clip of started)assert.equal(clip.toString('ascii',0,4),'OggS');
});
test('rail PA respects voice mute and discards late loads after leaving the platform',async()=>{
 const {pa,settings,started,ended}=setup();
 settings.voiceEnabled=false;await pa.say('departure','Low Quay',{});assert.equal(started.length,0);
 settings.voiceEnabled=true;const pending=pa.say('arrival','Greenhouse',{});pa.stop();await pending;
 assert.equal(started.length,0);
 await pa.say('approach','Solar Panel Area',{});pa.stop();assert.equal(ended.length,1);
});
