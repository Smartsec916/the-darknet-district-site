const test=require('node:test'),assert=require('node:assert/strict'),C=require('../void-runner/cinematic-project.js');
test('a project interpolates real camera keyframes and isolates concurrent tracks',()=>{
 const p=C.fresh(),cam=p.clips[0];const overlay=C.clip('Text',1,1);p.clips.push(overlay);
 assert.equal(C.validate(p),'');assert.deepEqual(C.camera(cam,cam.duration/2),[0,2,-4.5]);assert.deepEqual(C.on(p,'Text',1),[overlay]);assert.deepEqual(C.on(p,'Text',2),[]);
 assert.deepEqual(C.dimensions(720,'16:9'),[1280,720]);assert.deepEqual(C.dimensions(1080,'9:16'),[1080,1920]);assert.deepEqual(C.dimensions(1440,'1:1'),[1440,1440]);
});
test('unsafe sources, unreasonable export settings and duplicate IDs cannot be imported',()=>{
 const p=C.fresh();p.clips.push(C.clip('Dialogue'));p.clips[1].src='https://example.invalid/track';assert.match(C.validate(p),/recording/);
 p.clips.pop();p.clips.push({...p.clips[0]});assert.match(C.validate(p),/duplicate/);p.clips.pop();p.fps=1000;assert.match(C.validate(p),/Invalid/);
});

test('private mission feeds and lighting survive round trips with legacy drafts',()=>{
 const p=C.fresh();delete p.hour;assert.equal(C.validate(p),'');
 p.hour=0;p.place='Blackrock camera feed';p.feed='mission-1/camera-2';
 assert.equal(C.validate(JSON.parse(JSON.stringify(p))),'');
 p.hour=23.7;assert.match(C.validate(p),/hour/);
 p.hour=23;p.place='Milked reception';assert.match(C.validate(p),/feed/);
});

test('studio lenses animate on a fixed mount while legacy shots keep constant optics',()=>{
 const project=C.fresh(),c=project.clips[0];
 delete c.endZoom;delete c.endFocus;
 assert.equal(C.validate(project),'');
 assert.deepEqual(C.lens(c,1),{zoom:1,focus:0});
 Object.assign(c,{mode:'Fixed',endZoom:2,focus:3,endFocus:11});
 assert.deepEqual(C.camera(c,0),C.camera(c,3));
 assert.deepEqual(C.lens(c,1),{zoom:1.15625,focus:4.25});
 assert.deepEqual(C.lens(c,99),{zoom:2,focus:11});
 c.easing='Linear';assert.equal(C.lens(c,1).zoom,1.25);
 c.endZoom=.01;assert.ok(C.validate(project));
 c.endZoom=2;c.endFocus=301;assert.ok(C.validate(project));
});
