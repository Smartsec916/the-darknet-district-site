const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
test('the two signs use separate vector masters, reusable paths and balanced canvas state',()=>{
 let paths=0,depth=0,drawn=[];
 const world={Path2D:class{constructor(path){this.path=path;paths++;}}};
 vm.runInNewContext(fs.readFileSync('void-runner/ad-screens.js','utf8'),world);
 const g={save(){depth++},restore(){depth--},fill(p){if(p)drawn.push(p.path)},stroke(p){if(p)drawn.push(p.path)},
  scale(){},translate(){},rotate(){},transform(){},createLinearGradient(){return {addColorStop(){}}},beginPath(){},arc(){},fillRect(){}};
 const draw=wire=>{drawn=[];world.VoidAdScreens.clubSign(g,wire,0,0,1024,220);assert.equal(depth,0);return drawn;};
 const a=draw(true),b=draw(false),count=paths;
 assert.ok(a.length>15&&b.length>15);assert.notDeepEqual(a,b);
 assert.deepEqual(draw(true),a);assert.deepEqual(draw(false),b);assert.equal(paths,count);
});
