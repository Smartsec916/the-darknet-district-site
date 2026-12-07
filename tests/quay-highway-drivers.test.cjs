// NPC truck drivers on the freight highway drive in different styles (void-runner/quay-highway-life.js): the owner, 7 Dec 2026.
const test=require('node:test'),assert=require('node:assert/strict'),H=require('../void-runner/quay-highway-life.js');
const seeded=seed=>()=>(seed=(seed*16807)%2147483647)/2147483647;

test('every quality level mixes styles: no two drivers share one until each style has been used',()=>{
 const ids=Object.keys(H.STYLES);
 for(const n of Object.values(H.TRAFFIC.count))for(let seed=1;seed<40;seed++){const d=H.drivers(n,seeded(seed)).map(x=>x.style);
  assert.equal(new Set(d.slice(0,ids.length)).size,Math.min(n,ids.length));}
});

test('each driver cruises inside their style\'s speed range, and the styles really differ',()=>{
 for(let seed=1;seed<60;seed++)for(const d of H.drivers(5,seeded(seed))){const [a,b]=H.STYLES[d.style].speed;assert.ok(d.speed>=a&&d.speed<=b);}
 const S=H.STYLES;assert.ok(S.hurried.speed[0]>S.steady.speed[1]&&S.cautious.speed[1]<S.steady.speed[0],'hurried are fastest, cautious slowest');
 assert.ok(S.cautious.gap>S.steady.gap&&S.steady.gap>S.hurried.gap,'cautious follow furthest back, hurried closest');
 assert.ok(S.cautious.slowZone>S.hurried.slowZone,'cautious ease off earlier');
});

test('every driver stops before something ahead and cruises on an open road',()=>{
 for(const style of Object.keys(H.STYLES)){const t={style,speed:14,phase:0,period:24};const st=H.STYLES[style];
  assert.equal(H.wanted(t,st.stopAt-.1,0),0,style+' stops');assert.ok(H.wanted(t,st.stopAt+st.slowZone/2,0)<H.wanted(t,1e9,0),style+' eases off');
  for(let time=0;time<60;time+=.5)assert.ok(H.wanted(t,1e9,time)>8,style+' keeps moving');}
});

test('drifters wander in speed and lane but stay in their own lane; others hold steady',()=>{
 const d={style:'drifter',speed:14,phase:1,period:24};const v=[],l=[];for(let time=0;time<120;time+=.25){v.push(H.wanted(d,1e9,time));l.push(H.laneOffset(d,time));}
 assert.ok(Math.max(...v)-Math.min(...v)>3,'speed drifts');assert.ok(Math.max(...l)-Math.min(...l)>.5,'lane drifts');
 for(const x of l)assert.ok(Math.abs(x)<H.TRAFFIC.lane/2-1.3,'never across the centre line or off the road');
 const s={style:'steady',speed:14,phase:1,period:0};assert.equal(H.wanted(s,1e9,3),H.wanted(s,1e9,47));
 for(const k of Object.keys(H.STYLES))assert.ok(Math.abs(H.STYLES[k].lane)+(H.STYLES[k].wander?.lane||0)<1,k+' stays in lane');
});

// A long run of the real traffic on the Solar Panel Area's road, with stand-in models (the owner, 7 Dec 2026: "Some NPCs stop in the solar area parking
// spaces for a few minutes, then continue").
test('rigs stop in the Solar Panel Area truck bays for a few minutes, one rig per bay, on the pavement, and drive on again',()=>{
 const A=require('../void-runner/quay-freight-road.js'),high=A.highlands,range=high.ranges[high.island];
 let seed=12345;const random=Math.random;Math.random=()=>(seed=(seed*16807)%2147483647)/2147483647;
 let T=0;const perf=Object.getOwnPropertyDescriptor(globalThis,'performance');Object.defineProperty(globalThis,'performance',{value:{now:()=>T},configurable:true,writable:true});
 const any=new Proxy(function(){},{get:(t,k)=>k===Symbol.toPrimitive?()=>0:any,apply:()=>any,construct:()=>any,set:()=>true});
 const node=()=>({position:{x:0,y:0,z:0,set(x,y,z){this.x=x;this.y=y;this.z=z;}},rotation:{y:0},getChildMeshes:()=>[],dispose(){}});
 globalThis.VoidVehicleRules={RIG_MODEL:{id:'rig',src:'rig'}};globalThis.VoidAssets={container:()=>true,instance:()=>node(),requestModel(){}};
 try{
  const pts=high.stations.filter(p=>p.s>=range[0]-240&&p.s<=range[1]+240);
  const stops=high.truckBays(H.TRAFFIC.lane).map(b=>({id:b.id,park:b.park,points:b.path.map(p=>high.at(p.s,p.side))}));
  const life=H.build({B:any,scene:any,parent:any,paths:[pts],quality:'ultra',stops});
  assert.equal(life.bays.length,7,'all seven bays are on this road');assert.ok(life.bays.every(b=>b.dir===life.bays[0].dir),'entered from one lane');
  const parkedFor=new Map(),visits=[],prev=new Map();let finished=0,maxJump=0;
  for(let step=0;step<10*3600*3;step++){T+=100;life.tick({x:1e6,z:1e6},0);
   const held=new Map();
   for(const t of life.trucks){const p=t.node.position,q=prev.get(t),near=t.lot||t.planned||t.carry||q?.near;if(q&&near)maxJump=Math.max(maxJump,Math.hypot(p.x-q.x,p.z-q.z));prev.set(t,{x:p.x,z:p.z,near:!!(t.lot||t.carry)});   // (the U-turn at the road's far end is out of sight by design)
    if(t.lot){const b=t.lot.bay;assert.ok(!held.has(b),'one rig per bay');held.set(b,t);
     assert.ok(high.deck(high.island,p.x,p.z,.5),'in the lot, on the pavement');
     for(const o of high.solids)assert.ok(!(Math.abs(p.x-o.position[0])<o.size[0]/2+.5&&Math.abs(p.z-o.position[2])<o.size[2]/2+.5),'clear of '+o.id);
     if(t.lot.phase==='parked'){parkedFor.set(t,(parkedFor.get(t)||0)+.1);const c=b.path.at(b.parkU);assert.ok(Math.hypot(p.x-c.x,p.z-c.z)<.3,'parked in the bay centre');}}
    else if(parkedFor.has(t)){visits.push(parkedFor.get(t));parkedFor.delete(t);finished++;}}}
  assert.ok(finished>=4,'rigs stopped and drove on: '+finished);
  for(const s of visits)assert.ok(s>=H.STOP.wait[0]-1&&s<=H.STOP.wait[1]+1,'parked '+s.toFixed(0)+' s');
  assert.ok(maxJump<2.2,'no rig jumps: '+maxJump.toFixed(2)+' m in a tenth of a second');
 }finally{Math.random=random;if(perf)Object.defineProperty(globalThis,'performance',perf);delete globalThis.VoidVehicleRules;delete globalThis.VoidAssets;}
});
