/* The transition veil (void-runner/transition-veil.js): the last picture stays up while the next place loads, then crossfades; never over a transition
   that presents itself; a slow load still shows the card. Pure decision only. */
const test=require('node:test'),assert=require('node:assert/strict'),V=require('../void-runner/transition-veil.js');
const s=o=>({mode:'',prev:'',holding:false,since:0,own:false,revealed:false,...o});
test('holds when a place the player is in starts loading another, and only then',()=>{
 for(const prev of ['walking','play','road-taxi','food-seated','vr-seated','walking-info'])for(const m of ['preparing','preparing-flight'])assert.equal(V.decide(s({prev,mode:m}),0),'hold',prev+'>'+m);
 for(const prev of ['menu','dock','pod-waking','preparing',''])assert.equal(V.decide(s({prev,mode:'preparing'}),0),null,'from '+prev+' the card shows as before');
 assert.equal(V.decide(s({prev:'walking',mode:'walking'}),0),null);
});
test('never covers a transition with its own presentation; releases when the load ends (also on failure) or one of those appears',()=>{
 assert.equal(V.decide(s({prev:'walking',mode:'preparing',own:true}),0),null);
 assert.equal(V.decide(s({mode:'walking',holding:true}),100),'release');assert.equal(V.decide(s({mode:'dock',holding:true}),100),'release','an error card');
 assert.equal(V.decide(s({mode:'preparing',holding:true,own:true}),100),'release');
});
test('a slow load shows the card (status and cancel) after the grace time',()=>{
 assert.equal(V.decide(s({mode:'preparing',holding:true,since:0}),V.GRACE_MS-1),null);assert.equal(V.decide(s({mode:'preparing',holding:true,since:0}),V.GRACE_MS+1),'reveal-card');
 assert.equal(V.decide(s({mode:'preparing',holding:true,since:0,revealed:true}),V.GRACE_MS+5000),null);
 for(const id of ['door-veil','under-veil','district-transition','milked-transition','gate-transit','landing-seq'])assert(V.OWN.includes(id),id);
});

test('the frame loop copies the outgoing frame once and only when a load needs it',()=>{
 const fs=require('node:fs'),vm=require('node:vm');
 const read=file=>fs.readFileSync(require.resolve('../void-runner/'+file+'.js'),'utf8');
 const space={width:640,height:360,picture:''},classes=new Set();
 let veil,own=false,lookups=0,copies=0,nextMode=null,failCopy=false;
 const context={
  mode:'walking',frameMetrics:{sample(){}},noticeTime:0,VoidLoading:{},requestAnimationFrame(){},
  performance:{now:()=>100},setTimeout(){},console,
  document:{hidden:false,head:{append(){}},body:{append(el){veil=el;},classList:{add:x=>classes.add(x),remove:x=>classes.delete(x)}},
   createElement:()=>({setAttribute(){},style:{},getContext:()=>({drawImage(src){if(failCopy)throw Error('capture unavailable');veil.picture=src.picture;copies++;}})}),
   getElementById(id){if(id==='space')return space;lookups++;if(own&&id==='gate-transit')return {hidden:false};}},
  getComputedStyle:()=>({display:'block',visibility:'visible'}),
  update(){if(nextMode){context.mode=nextMode;nextMode=null;}},
  draw(){space.picture=context.mode+' '+context.frame;}
 };
 vm.createContext(context);vm.runInContext(read('transition-veil'),context);
 vm.runInContext(read('game').slice(read('game').indexOf('let last = performance.now();')),context);
 const frame=n=>{context.frame=n;context.loop(n*16);};
 for(let n=0;n<60;n++)frame(n);
 assert.equal(copies,0);assert.equal(lookups,0);
 nextMode='preparing';frame(60);frame(61);
 assert.equal(veil.picture,'walking 59');assert.equal(copies,1);assert(classes.has('veil-holding'));
 context.mode='play';frame(62);assert(!classes.has('veil-holding'));
 own=true;nextMode='preparing-flight';frame(63);assert.equal(copies,1);assert(!classes.has('veil-holding'));
 own=false;context.mode='walking';frame(64);failCopy=true;nextMode='preparing';frame(65);
 assert(!classes.has('veil-holding'),'a failed copy leaves the loading card available');
 failCopy=false;context.mode='walking';frame(66);nextMode='preparing';frame(67);
 context.VoidLoading.graphicsLost=true;frame(68);assert(!classes.has('veil-holding'),'graphics recovery is visible');
});
