// The armed people of a mission come down before the place's shared models are released (the owner's report, 11 Dec 2026: Mission 006, "Escape to the street":
// riding the elevator down showed only the skyline). The security robot and its rifle are copies of shared models; a copy drawn after its model was released broke
// that frame, the game went to recovery, and the lobby was never built.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
test('the asset pipeline tells its listeners before it lets the loaded models go',()=>{
 const s=read('void-runner/asset-pipeline.js'),body=s.slice(s.indexOf('function release()'),s.indexOf('function container(id)'));
 assert.ok(body.indexOf('for(const l of releasing)')>=0&&body.indexOf('for(const l of releasing)')<body.indexOf('container.dispose()'),'listeners run before the containers are disposed');
 assert.match(s,/onLoaded,onRelease,/,'onRelease is part of VoidAssets');
});
test('the armed people are cleared on that signal',()=>{
 assert.match(read('void-runner/zone-integration.js'),/VoidAssets\?\.onRelease\?\.\(\(\)=>clearEnemies\(\)\)/);
});
