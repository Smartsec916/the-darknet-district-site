// Run in Chrome with a silent output bus. Measure actual HRTF output before mute.
const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--autoplay-policy=no-user-gesture-required','--mute-audio']});
 try{
  const p=await browser.newPage(),src=fs.readFileSync('void-runner/vr-core.js','utf8');
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.route('http://localhost/**',r=>{
   const path=new URL(r.request().url()).pathname;
   if(path==='/')return r.fulfill({contentType:'text/html',body:'<body></body>'});
   if(['/void-runner/assets/audio/vr/chamber-fly.mp3','/void-runner/assets/audio/vr/chamber-dusk.mp3'].includes(path))return r.fulfill({path:path.slice(1)});
   return r.abort();
  });
  await p.goto('http://localhost/');
  await p.addScriptTag({content:fs.readFileSync('void-runner/vendor/babylon-8.26.0.js','utf8')});
  await p.addScriptTag({content:src.slice(src.indexOf(' const audio={'),src.indexOf(' // ---- Digital transition'))});
  const result=await p.evaluate(async()=>{
   const B=BABYLON,scene=new B.Scene(new B.NullEngine()),cam=new B.FreeCamera('ear',new B.Vector3(2,1.7,-3),scene);
   window.VoidBabylon={scene};window.VoidAudio={voiceStatus:{active:true}};
   const c=audio.ctx=new AudioContext();await c.resume();
   await loadChamberFly(c);
   if(!flySample)throw Error('Fly recording unavailable');
   const master=audio.master=c.createGain(),mute=c.createGain();mute.gain.value=0;
   const split=c.createChannelSplitter(2);master.connect(split);
   const ears=[0,1].map(i=>{const a=c.createAnalyser();a.fftSize=1024;split.connect(a,i);a.connect(mute);return a});
   mute.connect(c.destination);
   const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms)),samples=new Float32Array(1024);
   function rms(a){a.getFloatTimeDomainData(samples);return Math.sqrt(samples.reduce((s,x)=>s+x*x,0)/samples.length)}
   cam.getViewMatrix(true);chamberFly(c);
   const suppressed=audio.nodes.size===0;
   VoidAudio.voiceStatus.active=false;
   const passes=[];
   for(const yaw of [0,Math.PI]){
    cam.rotation.y=yaw;cam.getViewMatrix(true);
    const random=Math.random;Math.random=()=>0;chamberFly(c);Math.random=random;
    const t=c.currentTime,levels=[[0,0],[0,0]];
    while(c.currentTime-t<1.9){
     await sleep(20);
     const d=c.currentTime-t;
     if(d<.3||d>1.3||Math.abs(d-.8)<.15)continue;
     ears.forEach((ear,i)=>levels[+(d>.8)][i]+=rms(ear));
    }
    passes.push(levels);
   }
   const released=!audio.nodes.size&&!audio.timers.size;
   audioStart({chamber:true});setPad('dusk');
   for(let i=0;i<100&&!musicNow.src;i++)await sleep(30);
   const duration=musicNow.src.buffer.duration;
   if(!musicNow.src.loop)throw Error('Music loop disabled');
   const bed=audio.musicBus.gain.value;
   VoidAudio.voiceStatus.active=true;await sleep(400);
   const ducked=audio.musicBus.gain.value;
   VoidAudio.voiceStatus.active=false;await sleep(900);
   const restored=audio.musicBus.gain.value;
   setPad('off');if(musicNow)throw Error('Music still on');
   chamberFly(c);audioStop();await sleep(80);
   const cleared=!audio.nodes.size&&!audio.timers.size;
   await c.close();scene.dispose();
   return {duration,bed,ducked,restored,passes,suppressed,released,cleared};
  });
  console.log(JSON.stringify(result));
  assert.ok(result.duration>39&&result.duration<41);
  assert.ok(result.ducked<result.bed*.35&&result.restored>result.bed*.8);
  assert.deepEqual(errors,[]);assert.ok(result.suppressed&&result.released&&result.cleared);
  for(const [index,[first,last]] of result.passes.entries()){
   assert.ok(first[index]>first[1-index]*1.12);
   assert.ok(last[1-index]>last[index]*1.12);
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
