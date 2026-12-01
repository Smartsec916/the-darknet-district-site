'use strict';
// Low Quay's main walk, side-passage windows and food court (void-runner/low-quay-court.js; the city redesign of 28 Nov 2026): the court reachable on foot from the
// station stairs; the walkway reached only by its two flights (never a jump between the court and the walkway); one usable dancer anchor per window (its facing a default).
const test=require('node:test'),assert=require('node:assert/strict');
const LQ=require('../void-runner/low-quay.js'),CO=require('../void-runner/low-quay-court.js');
const R=.38,L=LQ.layout(),blocked=(x,z)=>Math.abs(x)>L.bounds[0]-R||Math.abs(z)>L.bounds[1]-R||L.solids.some(s=>Math.abs(x-s.position[0])<s.size[0]/2+R&&Math.abs(z-s.position[2])<s.size[2]/2+R);
const S=.2,X0=-60,X1=46,Z0=318.4,Z1=470,nx=Math.round((X1-X0)/S),nz=Math.round((Z1-Z0)/S),seen=new Uint8Array(nx*nz);let maxStep=0,stepCount=0;
{const id=(i,j)=>j*nx+i,q=[[Math.round((-7-X0)/S),Math.round((320-Z0)/S)]];seen[id(...q[0])]=1;
 while(q.length){const [i,j]=q.pop(),x=X0+i*S,z=Z0+j*S,h=LQ.groundHeight(z,x);for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1]]){const a=i+di,b=j+dj;if(a<0||b<0||a>=nx||b>=nz||seen[id(a,b)])continue;const xx=X0+a*S,zz=Z0+b*S;if(blocked(xx,zz))continue;const st=Math.abs(LQ.groundHeight(zz,xx)-h);if(st>maxStep)maxStep=st;stepCount++;seen[id(a,b)]=1;q.push([a,b]);}}}
const can=(x,z)=>!!seen[Math.round((z-Z0)/S)*nx+Math.round((x-X0)/S)];
const {PLAZA,W_BAND,E_BAND,N_BAND,U}=CO,mid=(a,b)=>(a+b)/2;
test('from the stairs: up the main walk, into the food court, up both flights onto the walkway on all three sides',()=>{
 for(const [x,z,w] of [[-7,340,'walk'],[-7,412,'walk end'],[-7,430,'court'],[mid(...W_BAND),419,'west flight'],[mid(...E_BAND),419,'east flight'],[mid(...W_BAND),440,'west walkway'],[-7,mid(...N_BAND),'north walkway'],[mid(...E_BAND),440,'east walkway']])assert.ok(can(x,z),w+' '+x+','+z);
 assert.equal(LQ.groundHeight(440,mid(...W_BAND)),LQ.CITY_Y+U);assert.equal(LQ.groundHeight(430,-7),LQ.CITY_Y);
});
test('no step between neighbouring floor cells is more than a stair riser (no jumping from the walkway into the court or off its north edge)',()=>{
 assert.ok(stepCount>1000);assert.ok(maxStep<.3,'largest step '+maxStep.toFixed(2));
});
// Players cannot walk into the booths in the current build (the block collision); whether they may is the owner's open decision, recorded here only as the current state.
test('each window has a usable dancer anchor: inside its booth with room for a dancer, a finite facing, coloured light; the facing is a default, not a fixed angle',()=>{
 assert.equal(CO.WINDOWS.length,26);assert.equal(CO.WINDOW_ANCHORS.length,CO.WINDOWS.length);
 const DANCER=.35,valid=(a,w)=>{const d=(a.x-w.x)*w.into;return [a.x,a.z,a.yaw].every(Number.isFinite)&&d>DANCER&&d<CO.BOOTH.depth-DANCER&&Math.abs(a.z-w.z)<CO.BOOTH.width/2-DANCER;};
 CO.WINDOW_ANCHORS.forEach((a,i)=>{const w=CO.WINDOWS[i];assert.ok(valid(a,w),a.id+' stands inside its booth');assert.ok(!can(a.x,a.z),a.id+' (current build: booths not walkable)');
  assert.ok(!/^#?(f{3}|f{6})$/i.test(a.tint)&&a.tint===CO.boothColor(i),a.id+' coloured light, never white');});
 // the default faces out through the booth's glass to its side passage (away from the block), whatever the exact angle
 CO.WINDOW_ANCHORS.forEach((a,i)=>assert.ok(Math.sin(a.yaw)*-CO.WINDOWS[i].into>.5,a.id+' faces its passage'));
 // any other facing the owner picks builds valid anchors too (one value, one per side, or one per window)
 for(const yaw of [0,Math.PI/2,Math.PI,-Math.PI*.75,-Math.PI/2+.4,(i)=>i*.7,{west:.3,east:-2}])CO.windowAnchors(yaw).forEach((a,i)=>{const w=CO.WINDOWS[i];assert.ok(valid(a,w),'yaw '+yaw+' '+a.id);assert.equal(a.yaw,typeof yaw==='function'?yaw(i):typeof yaw==='number'?yaw:yaw[w.side]);});
});
// The owner (28 Nov 2026): the window booths are lit red. One setting for the set (BOOTH_LIGHT.color), overridable per window; a default, not a rule.
test('the window booths are lit red by default, from one setting that can be changed per set, per window index or per slot id',()=>{
 const red=h=>{const [r,g,b]=[1,3,5].map(k=>parseInt(h.slice(k,k+2),16));return r>=100&&r>2*g&&r>2*b;};
 assert.match(CO.BOOTH_LIGHT.color,/^#[0-9a-f]{6}$/i);assert.ok(red(CO.BOOTH_LIGHT.color),'default booth light is red: '+CO.BOOTH_LIGHT.color);
 CO.WINDOWS.forEach((w,i)=>assert.equal(CO.boothColor(i),CO.BOOTH_LIGHT.color,'window '+i+' uses the set colour'));
 assert.ok(CO.WINDOW_ANCHORS.every(a=>red(a.tint)),'every anchor reports the red light');
 const saved={...CO.BOOTH_LIGHT,windows:{...CO.BOOTH_LIGHT.windows}};
 try{CO.BOOTH_LIGHT.windows[2]='#5a1f9a';assert.equal(CO.boothColor(2),'#5a1f9a');assert.equal(CO.boothColor(3),saved.color);
  CO.BOOTH_LIGHT.windows['lq-window-20']='#6a1030';assert.equal(CO.boothColor(19),'#6a1030','by slot id');
  CO.BOOTH_LIGHT.color='#b0156e';assert.equal(CO.boothColor(0),'#b0156e');}
 finally{CO.BOOTH_LIGHT.color=saved.color;CO.BOOTH_LIGHT.windows=saved.windows;}
});
test('every dancer booth has a small white fill under its red key light (owner, 28 Nov 2026); the amount is a setting',()=>{
 const F=CO.BOOTH_LIGHT.fill;assert.ok(F&&/^#f{6}$/i.test(F.color),'the fill is white');assert.ok(F.amount>0&&F.amount<=.6,'a small amount, not a floodlight: '+F.amount);
 assert.equal(CO.BOOTH_LIGHT.color.toLowerCase(),'#8a0f2a','the booths stay red');
 CO.WINDOWS.forEach((w,i)=>assert.notEqual(CO.boothColor(i).toLowerCase(),'#ffffff',w.slot+' key light stays coloured'));});

test('the booth dancers occupy their assigned sides and are staggered on each side',()=>{
 const dancers=CO.WINDOW_DANCERS.map(d=>[d.name,d.slot,CO.WINDOW_ANCHORS.find(a=>a.slot===d.slot)?.side]);
 assert.deepEqual(dancers.sort((a,b)=>a[1].localeCompare(b[1])),
  ["Shine","Cobalt","Six","Copper","Slate","Drift","Rivet","Jet","Alloy","Flint","Voltage","Indigo","Onyx","Mia","Dahlia","Fuchsia","Lumen","Velvet","Cherry","Glow","Zinnia","Chrome","Prism","Orchid","Rouge","Satin"].map((name,i)=>[name,'lq-window-'+String(i+1).padStart(2,'0'),i<13?'west':'east']));
 assert.equal(new Set(CO.WINDOW_DANCERS.map(d=>d.phase)).size,dancers.length);
});

test('all twelve booths admit a player from their designated aisle and block passage through the curved back',()=>{
 for(const t of CO.TABLES){
  const side=Math.sign(t.x-LQ.AXIS),inner=Math.abs(t.x-LQ.AXIS)===8;
  const opening=inner?-side:side;
  assert.equal(CO.boothOpening(t),opening);
  for(const offset of [1.2,2,3,4])assert.ok(can(t.x+opening*offset,t.z));
  assert.ok(blocked(t.x-opening*2.35,t.z));
 }
 for(const s of CO.STANDS)assert.ok(can(s.x+Math.sin(s.yaw)*1.6,s.z));
});
