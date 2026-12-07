// Kiko Bloom (void-runner/kiko-bloom.js) and the station benches she sits on (void-runner/station-benches.js): the owner, 7 Dec 2026.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const K=require('../void-runner/kiko-bloom.js'),SB=require('../void-runner/station-benches.js'),LQ=require('../void-runner/low-quay.js');
const inside=(r,[x0,x1,z0,z1])=>r.position[0]-r.size[0]/2>=x0-.01&&r.position[0]+r.size[0]/2<=x1+.01&&r.position[2]-r.size[2]/2>=z0-.01&&r.position[2]+r.size[2]/2<=z1+.01;

test('both Low Quay rail stations have three-seat benches, and every seat faces the tracks',()=>{
 for(const st of ['low-quay-city','low-quay-pad']){const seats=SB.seats(st),benches=SB.benches(st);
  assert.ok(benches.length>=3,st+' has benches');assert.equal(seats.length,benches.length*SB.SEATS);
  for(const s of seats){assert.ok(Math.abs(s.yaw-Math.PI/2)<1e-9,'faces +x, toward the line');assert.equal(s.height,SB.SEAT_TOP);}}
});

test('the benches stand on their platform, are solid to walkers and keep clear of the hall walls and the line',()=>{
 const solids=LQ.layout().solids,area={'low-quay-city':[-16,3,248,300],'low-quay-pad':[-5,3,-376,-330]};
 for(const st of Object.keys(area))for(const b of SB.solids(st)){assert.ok(solids.some(s=>s.id===b.id),b.id+' is a walk solid');assert.ok(inside(b,area[st]),b.id+' on its platform');}
});

test('every spot she uses is reachable: none is inside a wall, a bench or another solid',()=>{
 const solids=LQ.layout().solids.filter(s=>!SB.solids('low-quay-city').concat(SB.solids('low-quay-pad')).some(b=>b.id===s.id));
 for(const st of Object.keys(K.SPOTS))for(const s of K.spots(st)){const a=K.approach(s);
  for(const p of [a,s])assert.ok(!solids.some(o=>Math.abs(p.x-o.position[0])<o.size[0]/2&&Math.abs(p.z-o.position[2])<o.size[2]/2&&o.position[1]-o.size[1]/2<1.5),s.id+' clear');
  const [x0,x1,z0,z1]=K.SPOTS[st].area;assert.ok(a.x>=x0&&a.x<=x1&&a.z>=z0&&a.z<=z1,s.id+' approach inside the platform');}
});

test('sitting: she stands half a metre in front of the seat, facing away from it, so the recorded sit lowers her onto it',()=>{
 for(const s of K.spots('low-quay-city').filter(s=>s.kind==='sit')){const f=K.forward(s.yaw);
  assert.ok(Math.abs(s.x-(s.seat.x+f.x*K.SIT.back))<1e-9&&Math.abs(s.z-(s.seat.z+f.z*K.SIT.back))<1e-9);assert.equal(s.yaw,s.seat.yaw);
  const a=K.approach(s);assert.ok(Math.hypot(a.x-s.seat.x,a.z-s.seat.z)>Math.hypot(s.x-s.seat.x,s.z-s.seat.z),'walks in from the front');}
});

test('leaning: the pillar or wall is on the side the recorded lean rests on',()=>{
 for(const st of Object.keys(K.SPOTS))K.SPOTS[st].leans.forEach(([x,z,n],i)=>{const s=K.spots(st).find(p=>p.id===st+'-lean-'+i),right={x:Math.cos(s.yaw),z:-Math.sin(s.yaw)};
  const toWall=x-s.x;assert.ok(Math.abs(Math.abs(toWall)-K.LEAN.gap)<1e-9);assert.equal(Math.sign(toWall*right.x),K.LEAN.side,s.id);});
});

test('the crossfade never jumps: weights always sum to one and change gradually',()=>{
 const m=K.mixer();m.set('pose');m.tick(0);
 const seq=[['walk',.6],['sitDown',.45],['sit',.7],['sitDown',.7],['walk',.6],['lean',1]];let prev=new Map(m.weights);
 for(const [name,fade] of seq){m.play(name,fade);for(let i=0;i<40;i++){const w=m.tick(1/30);let sum=0;for(const v of w.values())sum+=v;assert.ok(Math.abs(sum-1)<1e-6,'sum '+sum);
  for(const k of new Set([...w.keys(),...prev.keys()]))assert.ok(Math.abs((w.get(k)||0)-(prev.get(k)||0))<=1/30/Math.min(fade,.45)+1e-6,k+' changed too fast');prev=new Map(w);}
  assert.equal(m.weights.get(name),1);}
});

test('she picks a different spot each time, and her choice follows the odds',()=>{
 const list=K.spots('low-quay-city');let last=null;const kinds={sit:0,lean:0,pose:0};let seed=7;const random=()=>(seed=(seed*16807)%2147483647)/2147483647;
 for(let i=0;i<600;i++){const s=K.choose(list,{random,last});assert.notEqual(s.id,last);kinds[s.kind]++;last=s.id;}
 for(const k of Object.keys(kinds))assert.ok(kinds[k]>600*K.ODDS[k]*.6,k+' '+kinds[k]);
});

test('aboard the shuttle she stands in the aisle ahead of the player, facing him, clear of the seats',()=>{
 for(const dir of [1,-1]){const s=K.trainSpot(dir),player=dir*K.TRAIN.car;
  assert.ok(Math.sign(s.z-player)===dir&&Math.abs(s.z-player)>2,'ahead of the player');assert.ok(Math.abs(K.wrap(s.yaw-(dir>0?Math.PI:0)))<1e-9,'faces back toward the player');
  assert.ok(Math.abs(s.x)<.8-.25,'in the 1.6 m aisle');assert.ok(Math.abs(s.z)<17.5,'inside the carriage');}
});

test('her model is private: it is never in this repository, and the page loads her and the benches before Low Quay',()=>{
 assert.match(fs.readFileSync(path.join(__dirname,'../.gitignore'),'utf8'),/npc-kiko-bloom\.vrpak/);
 const html=fs.readFileSync(path.join(__dirname,'../void-runner.html'),'utf8'),at=f=>html.indexOf('void-runner/'+f+'"');
 assert.ok(at('station-benches.js')>0&&at('station-benches.js')<at('low-quay.js')&&at('kiko-bloom.js')<at('low-quay.js'));
 assert.ok(at('kiko-bloom.js')>0);
 assert.equal(K.SRC,'assets/models/crowd/npc-kiko-bloom.vrpak');
});
