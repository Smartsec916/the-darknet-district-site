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
