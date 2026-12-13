const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const {alleyPaint:{width,height,tiles}}=require('../void-runner/neochinatown.js');

test('Old Town pigment stays within the shared atlas and the two alley walls',()=>{
 assert.equal(tiles.length,11);
 assert.equal(new Set(tiles.map(t=>t[0])).size,tiles.length);
 for(const [i,[id,x,y,w,h,wear,side,cx,cy,metres]] of tiles.entries()){
  assert.ok([x,y,w,h].every(Number.isInteger)&&x>=0&&y>=0&&w>0&&h>0&&x+w<=width&&y+h<=height,id);
  assert.ok(wear>=0&&wear<=1&&metres>0&&Math.abs(side)===1,id);
  const base=cy-.5*h*metres/w,top=cy+.5*h*metres/w;
  assert.ok(base>.12&&top<3.3&&cx-metres/2>71&&cx+metres/2<136,id);
  for(const [other,u,v,a,b] of tiles.slice(0,i)){
   assert.ok(x+w<=u||y+h<=v||u+a<=x||v+b<=y,id+' overlaps '+other);
  }
 }
});

test('Old Town paint ships with an alpha channel at the authoring resolution',()=>{
 const data=readFileSync(join(__dirname,'../void-runner/assets/textures/ncz/paint.webp'));
 assert.ok(data.length<=512*1024);
 assert.equal(data.toString('ascii',8,16),'WEBPVP8X');
 assert.ok(data[20]&16);
 assert.equal(data.readUIntLE(24,3)+1,width);
 assert.equal(data.readUIntLE(27,3)+1,height);
});

const {paintedLanes,sideArt}=require('../void-runner/neochinatown.js');
const alleys=require('../void-runner/ncz-backalleys.js');
test('Each side street piece has one unique, correctly oriented wall and one full tile',()=>{
 const ids=new Set();
 assert.deepEqual(Object.keys(paintedLanes).sort(),['avenue','far-south','oldtown']);
 for(const [quarter,sites] of Object.entries(paintedLanes)){
  for(const [id,x,z,normal,y,w] of sites){
   assert.ok(!ids.has(id),id);
   ids.add(id);
   const [dx,dz]={E:[1,0],W:[-1,0],N:[0,1],S:[0,-1]}[normal];
   assert.ok(!alleys.open(x-.5*dx,z-.5*dz),id+' must have a wall behind the paint');
   // The utility pad and loading road are outside the carved quarter rectangles.
   if(!['barcode','turbine'].includes(id))assert.ok(alleys.pieceAt(x+.5*dx,z+.5*dz,quarter),id);
   const [,u,v,a,b,wear]=sideArt.tiles.find(t=>t[0]===id);
   assert.ok(w>0&&y-w*b/a/2>.12&&y+w*b/a/2<3.7,id);
   assert.ok(u>=0&&v>=0&&u+a<=sideArt.width&&v+b<=sideArt.height&&wear>=0&&wear<=1,id);
  }
 }
 assert.equal(ids.size,20);
 assert.equal(new Set(sideArt.tiles.map(t=>t.slice(1,3).join(','))).size,ids.size);
 assert.equal(sideArt.tiles.length,ids.size);
 const data=readFileSync(join(__dirname,'../void-runner/assets/textures/ncz/lanes.webp'));
 assert.ok(data.length<=700*1024);
 assert.equal(data.toString('ascii',8,16),'WEBPVP8X');
 assert.ok(data[20]&16);
 assert.equal(data.readUIntLE(24,3)+1,sideArt.width);
 assert.equal(data.readUIntLE(27,3)+1,sideArt.height);
});

test('Visibility review excludes HUD edges and reports lost midtones or highlights',()=>{
 const {measure,review}=require('../tools/fidelity/dark-spots.cjs');
 const data=Buffer.alloc(100*100*4,255);
 for(let y=20;y<80;y++)for(let x=15;x<85;x++){
  const i=(y*100+x)*4;
  data.fill(x<70?6:26,i,i+3);
 }
 const target=measure({width:100,height:100,data});
 assert.deepEqual(target,{median:6,p90:26});
 assert.ok(review(target,{median:3,p90:48}));
 assert.ok(review(target,{median:7,p90:12}));
 assert.ok(!review(target,{median:6,p90:29}));
 assert.throws(()=>measure({width:100,height:100,data:data.fill(0)}),/No opaque samples/);
});
