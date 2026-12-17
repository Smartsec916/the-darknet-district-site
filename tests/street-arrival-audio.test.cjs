const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=file=>fs.readFileSync(path.join(__dirname,'../void-runner',file+'.js'),'utf8');

test('a failed warmup is retryable, and a shared recording is fetched and decoded once',async()=>{
 const line={speaker:'witness',text:'Example',file:'extra/witness.ogg'};
 let loads=0,decodes=0;
 const browser={URL,console,renderLine(){},screen:{addEventListener(){}},document:{currentScript:{src:'https://example.test/voice-clips.js'}},
  fetch:async u=>{
   if(u.pathname.endsWith('.ogg'))return {ok:++loads>1,arrayBuffer:async()=>new ArrayBuffer(8)};
   return {ok:true,json:async()=>u.pathname.endsWith('/extra/manifest.json')?{lines:{witness:line}}:u.pathname.endsWith('/manifest.json')?{lines:{}}:[]};
  }};
 vm.runInNewContext(source('voice-clips'),browser);
 const tick=()=>new Promise(ok=>setImmediate(ok));
 await tick();
 const voice=browser.VoidVoiceClips,ctx={async decodeAudioData(){decodes++;return {duration:5}}};
 const warm=()=>voice.prepareLines(ctx,[{who:'witness',text:line.text}]);
 warm();warm();await tick();
 assert.equal(loads,1);
 warm();warm();await tick();warm();await tick();
 assert.equal(loads,2);assert.equal(decodes,1);assert.equal(voice.duration('witness',line.text),5);
});

test('an overheard line waits for its own late recording and stays bounded',()=>{
 const line={who:'witness',text:'Example'},now={...line,requestedAt:0};
 let t=20000;
 const part=source('mission-mechanics-game').split('const heardSecs=')[1].split('let preparing=')[0];
 const secs=vm.runInNewContext('const seconds='+part+';seconds',{
  MM:{lineSecs:()=>3},performance:{now:()=>t},root:{VoidVoiceClips:{now,duration:()=>4}}});
 assert.equal(secs(line),Infinity);
 assert.equal(secs({...line,who:'other'}),4.6);
 t=25000;assert.equal(secs(line),4.6);
 now.expectedEnd=27000;assert.equal(secs(line),Infinity);
 now.ended=true;assert.equal(secs(line),4.6);
});

test('street entry waits for every local solid even after the distant streaming grace period',async()=>{
 // Extract only the declaration: other renderer helpers may sit before prepareRoom.
 const declaration=source('babylon-renderer').match(/^  (async function waitForStreet\(task,spawn\)\{[\s\S]*?^  \})/m);
 assert.ok(declaration,'Missing waitForStreet declaration');
 let elapsed=0,checks=0,local=[];
 const wait=vm.runInNewContext('('+declaration[1]+')',{
  scene:{incrementRenderId(){},isReady:()=>false},arrivalMeshes:()=>local,
  performance:{now:()=>elapsed},setTimeout:cb=>{elapsed+=500;cb()}});
 const task={wait:(stage,cb)=>cb(),check(){if(++checks>10)throw Error('stalled')}};
 await assert.rejects(wait(task,[]),/Missing street/);
 const solid=at=>({isDisposed:()=>false,isReady:deep=>deep&&elapsed>=at});
 local=[solid(0),solid(3500)];await wait(task,[]);
 assert.equal(elapsed,3500);
 elapsed=0;checks=0;local=[solid(0)];await wait(task,[]);assert.equal(elapsed,2500);
 await assert.rejects(wait({...task,check(){throw Error('cancelled')}},[]),/cancelled/);
});
