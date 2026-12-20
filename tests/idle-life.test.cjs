// Idle life for Cherry, Sugar and Spice (void-runner/idle-life.js): the owner, 7 Dec 2026.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const L=require('../void-runner/idle-life.js');
const seeded=seed=>()=>(seed=(seed*16807)%2147483647)/2147483647;

test('standing detail shares observers, restores the base pose, yields to speech and never moves feet',t=>{
 class Q{
  constructor(v=0){this.v=v;}
  clone(){return new Q(this.v);}
  copyFrom(q){this.v=q.v;}
  equals(q){return this.v===q.v;}
  multiplyToRef(q,out){out.v=this.v+q.v;}
  static RotationYawPitchRollToRef(x,y,z,out){out.v=x+y+z;}
 }
 global.BABYLON={Quaternion:Q};
 let speaking=false,resting=true;
 global.VoidLipSync={isSpeaking:n=>n&&speaking};
 t.after(()=>{delete global.BABYLON;delete global.VoidLipSync;});
 function channel(){const obs=new Set();return {obs,add(f){obs.add(f);return f;},remove(f){obs.delete(f);}};}
 const before=channel(),after=channel(),scene={onBeforeAnimationsObservable:before,onAfterAnimationsObservable:after};
 const rig=()=>['Head','Neck','Spine','Spine2','LeftHand','RightHand','LeftFoot'].map(n=>({name:'mixamorig:'+n,rotationQuaternion:new Q(1)}));
 const bones=rig(),node={getScene:()=>scene,getDescendants:()=>bones,isEnabled:()=>true};
 const a=L.standing(node,()=>resting,{random:seeded(5)}),b=L.standing({...node,getDescendants:rig},()=>true);
 assert.equal(before.obs.size,1);assert.equal(after.obs.size,1);
 const picks=[];let prev=null;
 for(let i=0;i<6400;i++){
  a.restore();assert.ok(bones.every(j=>j.rotationQuaternion.v===1));
  a.tick(.1);
  if(a.current&&a.current!==prev)picks.push(a.current);
  prev=a.current;assert.equal(bones.at(-1).rotationQuaternion.v,1);
 }
 assert.deepEqual(new Set(picks),new Set(L.STANDING));
 assert.ok(picks.every((p,i)=>p!==picks[i-1]));
 for(const stop of ['talk','walk']){
  for(let i=0;i<220&&!a.current;i++){a.restore();a.tick(.1);}
  assert.ok(a.current);a.restore();a.tick(.1);
  assert.ok(bones.some(j=>j.rotationQuaternion.v!==1));
  speaking=stop==='talk';resting=stop!=='walk';a.restore();a.tick(.1);
  assert.equal(a.current,null);assert.ok(bones.every(j=>j.rotationQuaternion.v===1));
  speaking=false;resting=true;
 }
 a.dispose();a.dispose();assert.equal(before.obs.size,1);b.dispose();
 assert.equal(before.obs.size+after.obs.size,0);
 assert.equal(L.standing({...node,getDescendants:()=>[]},()=>true),null);
});

test('while she stands she drifts into a variation, holds it, then settles back, never repeating the same one twice running',()=>{
 const shown=[];let resting=true;const life=L.life({variants:()=>L.VARIANTS,resting:()=>resting,seconds:()=>6,show:v=>{shown.push(v);},random:seeded(3)});
 for(let i=0;i<30*240;i++)life.tick(1/30);
 const picks=shown.filter(Boolean);assert.ok(picks.length>=8,'several variations in four minutes: '+picks.length);
 for(let i=1;i<picks.length;i++)assert.notEqual(picks[i],picks[i-1]);
 for(let i=0;i<shown.length;i++)assert.equal(shown[i]===null,i%2===1,'each variation is followed by a return to her idle');
});

test('anything else she is told to do stops the variation, and she waits again before the next one',()=>{
 const shown=[];let resting=true;const life=L.life({variants:()=>L.VARIANTS,resting:()=>resting,seconds:()=>6,show:v=>{shown.push(v);},random:seeded(9)});
 while(!life.current)life.tick(1/30);
 resting=false;life.tick(1/30);assert.equal(life.current,null);const n=shown.length;
 resting=true;for(let i=0;i<30*L.TIMING.rest[0]-2;i++)life.tick(1/30);assert.equal(shown.length,n,'no change sooner than the shortest rest');
});

test('two people standing together do not change at the same moment',()=>{
 const starts=random=>{const at=[];let t=0;const life=L.life({variants:()=>L.VARIANTS,resting:()=>true,seconds:()=>6,show:v=>{if(v)at.push(t);},random});
  for(let i=0;i<30*120;i++){t+=1/30;life.tick(1/30);}return at;};
 const a=starts(seeded(11)),b=starts(seeded(29));assert.ok(a.length&&b.length);assert.notDeepEqual(a.map(Math.round),b.map(Math.round));
});

test('a missing variation is skipped, and none available means she simply keeps her idle',()=>{
 const shown=[];const life=L.life({variants:()=>[],resting:()=>true,show:v=>{shown.push(v);},random:seeded(5)});
 for(let i=0;i<30*120;i++)life.tick(1/30);assert.deepEqual(shown,[]);
});

test('hold times stay between the limits: short clips play twice, long ones once',()=>{
 assert.equal(L.holdFor(2),4);assert.equal(L.holdFor(6),6);assert.equal(L.holdFor(30),L.TIMING.hold[1]);assert.equal(L.holdFor(0),L.TIMING.hold[0]);
});

test('the crossfade never jumps: weights always add up to one and change gradually',()=>{
 const m=new Map([['idle',1]]);let prev=new Map(m);
 for(const [to,fade] of [['walk',.4],['idle',.55],['wave',.35],['idle',1.1],['hips',1.1],['idle',1.3]])for(let i=0;i<60;i++){
  L.weights(m,to,1/30,fade);let sum=0;for(const v of m.values())sum+=v;assert.ok(Math.abs(sum-1)<1e-6,'sum '+sum);
  for(const k of new Set([...m.keys(),...prev.keys()]))assert.ok(Math.abs((m.get(k)||0)-(prev.get(k)||0))<=1/30/.35+1e-6);prev=new Map(m);}
});

test('the page loads idle life before Cherry and the encounters, and both use it',()=>{
 const html=fs.readFileSync(path.join(__dirname,'../void-runner.html'),'utf8'),at=f=>html.indexOf('void-runner/'+f+'"');
 assert.ok(at('idle-life.js')>0&&at('idle-life.js')<at('cherry-byte.js')&&at('idle-life.js')<at('chance-encounter-game.js'));
 for(const f of ['cherry-byte.js','chance-encounter-game.js'])assert.match(fs.readFileSync(path.join(__dirname,'../void-runner/'+f),'utf8'),/VoidIdleLife/);
});
