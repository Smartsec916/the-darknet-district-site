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
