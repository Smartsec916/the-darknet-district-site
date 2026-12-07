// Consumable effects that did not show or sounded wrong in the game (found by playing every consumable in the browser, 7 Dec 2026).
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
require('../void-runner/consumable-audio.js');const A=globalThis.VoidConsumableAudio;

// A Web Audio stand-in that records the nodes the chain builds.
function fakeContext(){const made=[];const param=v=>({value:v,setTargetAtTime(x){this.value=x;},setValueAtTime(){},linearRampToValueAtTime(){},cancelScheduledValues(){},setValueCurveAtTime(){}});
 const node=kind=>{const n={kind,connect(){},disconnect(){},start(){},stop(){},gain:param(1),frequency:param(350),Q:param(1),delayTime:param(0),pan:param(0)};made.push(n);return n;};
 return {made,sampleRate:44100,currentTime:0,createBiquadFilter:()=>node('biquad'),createGain:()=>node('gain'),createDelay:()=>node('delay'),createConvolver:()=>node('convolver'),
  createStereoPanner:()=>node('pan'),createWaveShaper:()=>node('shaper'),createBufferSource:()=>node('source'),createOscillator:()=>node('osc'),
  createBuffer:(c,n)=>({getChannelData:()=>new Float32Array(n)})};}
// the gain of a Web Audio lowpass biquad (Q in dB) at frequency f
function lowpassGain(f0,qDb,f,fs=44100){const w0=2*Math.PI*f0/fs,Q=10**(qDb/20),al=Math.sin(w0)/(2*Q),c=Math.cos(w0);
 const b=[(1-c)/2,1-c,(1-c)/2],a=[1+al,-2*c,1-al],w=2*Math.PI*f/fs,z=k=>[Math.cos(-k*w),Math.sin(-k*w)];
 const sum=co=>co.reduce((s,v,k)=>{const [r,i]=z(k);return [s[0]+v*r,s[1]+v*i];},[0,0]),n=sum(b),d=sum(a);return 20*Math.log10(Math.hypot(...n)/Math.hypot(...d));}

test('the sound filter only ever turns sound down: no resonant bump below the cutoff (Zero Noise and Oracle made the treble louder)',()=>{
 const c=fakeContext(),src={connect(){},disconnect(){}};A.attach(c,src,{});
 const filters=c.made.filter(n=>n.kind==='biquad'&&['lowpass','highpass'].includes(n.type));assert.equal(filters.length,2);
 for(const f of filters)assert.ok(f.Q.value<=-3,'flat filter, Q '+f.Q.value);
 const q=filters.find(f=>f.type==='lowpass').Q.value;
 for(const cutoff of [11300,6500,2000])for(let f=50;f<cutoff;f+=50)assert.ok(lowpassGain(cutoff,q,f)<=.01,cutoff+' Hz filter boosts '+f+' Hz');
 assert.ok(lowpassGain(11300,1,8000)>1,'the old default Q did boost 8 kHz');
});

test('hallucinated lights move by real time: the game draws its own frames, so the engine frame clock reads zero',()=>{
 const src=fs.readFileSync(path.join(__dirname,'../void-runner/consumable-renderer.js'),'utf8');
 assert.match(src,/particles\.updateSpeed=\.6\*dt\/Math\.max\(1e-3,scene\.getAnimationRatio\(\)\)/);
 assert.match(src,/performance\.now\(\)/);
});

// The owner, 7 Dec 2026: "Make everything very noticeable. Make consumables that are supposed to be strong be overwhelming", "You should always be able to
// see at least a little", "some things should actually look like the assets are moving or destroying".
const C=require('../void-runner/consumables.js'),R=require('../void-runner/consumable-renderer.js');
const seed=C.seed(),item=id=>seed.items.find(i=>i.id===id),limits={motion:true,distortion:true,flashing:true,visual:1,audio:1};
const frameOf=(effects,t=5)=>R.sample([{item:'x',startedAt:0,until:1e9,definition:{effects,modifiers:[]}}],t,limits);

test('every market drink with a screen or sound effect hits harder at a higher grade, and grade V is layered',()=>{
 const tiers=['common','uncommon','rare','epic','legendary'],market=seed.items.filter(i=>(i.image||'').includes('/market/')&&i.consumable.effects.length);
 assert.ok(market.length>=20);
 for(const it of market){const tier=tiers.indexOf(it.rarity)+1;for(const e of it.consumable.effects){const audio=e.type.startsWith('audio');
  assert.ok(e.intensity>=(audio?.8:.9),it.id+' '+e.type+' is clearly noticeable');if(!audio&&tier>=4)assert.ok(e.intensity>=1.8,it.id+' '+e.type+' is strong');}}
 for(const id of ['heaven-exe','ghost-frequency','endless-night','oracle'])assert.ok(item(id).consumable.effects.length>=5,id+' stacks several effects');
 assert.ok(item('heaven-exe').consumable.effects.some(e=>e.type==='breathingWorld'),'the world breathes on Heaven.exe');
 for(const id of ['ghost-frequency','endless-night'])assert.ok(item(id).consumable.effects.some(e=>e.type==='disintegrate'),id+' breaks the world apart');
 assert.deepEqual(C.problems(seed),[]);
});

test('you can always see at least a little: no dose blacks out, folds away or hides the whole view',()=>{
 const worst=['tunnelVision','kaleidoscope','fractalWarp','disintegrate','breathingWorld','colorShift','lensGrade','pixelation'].map(t=>{const e={...C.newEffect(t),intensity:3,duration:600,fadeIn:0};
  if(t==='tunnelVision')Object.assign(e.params,{darkness:1,radius:.2});if(t==='kaleidoscope')e.params.blend=1;if(t==='colorShift')Object.assign(e.params,{exposure:-1,invert:1});if(t==='disintegrate')e.params.amount=.7;return e;});
 const u=R.uniforms(frameOf(worst),limits);
 assert.ok(u.tunnel[2]<=R.VISIBILITY.tunnel&&u.tunnel[2]<1);assert.ok(u.fold[3]<=R.VISIBILITY.fold);assert.ok(u.grade[2]>=R.VISIBILITY.exposure);assert.ok(u.hue[1]<1);
 assert.ok(u.shatter[0]<=.7,'some of the view never breaks');assert.ok(u.clarity>.2&&u.clarity<=R.VISIBILITY.showThrough,'the plain scene shows through: '+u.clarity);
 assert.equal(R.uniforms(frameOf([]),limits).clarity,0,'nothing taken over, nothing mixed back');
});

test('the breathing and breaking world move over time, and stop when distortion is switched off for accessibility',()=>{
 const fx=[{...C.newEffect('breathingWorld'),intensity:2,duration:600,fadeIn:0},{...C.newEffect('disintegrate'),intensity:2,duration:600,fadeIn:0}];
 const a=R.uniforms(frameOf(fx,5),limits),b=R.uniforms(frameOf(fx,6),limits);
 assert.ok(a.breathe[0]>0&&a.shatter[0]>0);assert.notEqual(a.breathe[1],b.breathe[1]);assert.notEqual(a.shatter[2],b.shatter[2]);
 const off=R.uniforms(frameOf(fx,5),{...limits,distortion:false});assert.equal(off.breathe[0],0);assert.equal(off.shatter[0],0);
 require('../void-runner/consumable-spec.js');for(const t of ['breathingWorld','disintegrate'])assert.equal(globalThis.VoidConsumableSpec.effects[t].group,'visual');
});
