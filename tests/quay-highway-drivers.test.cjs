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
