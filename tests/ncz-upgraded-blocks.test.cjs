// NeoChinatown's upgraded blocks (purchased Cyberpunk City pack): presentation only. The layout (streets, collision,
// interactions, taxi zones) is identical with or without them, the pack is requested everywhere (block A falls back to
// its built buildings without the files), and block A sits inside its city block, clear of the sidewalk and the alley mouth.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const load=host=>{globalThis.location=host?{hostname:host}:undefined;delete require.cache[require.resolve('../void-runner/neochinatown.js')];return require('../void-runner/neochinatown.js');};

test('the pack is requested everywhere (released 2026-11-01; its files come from the private asset repository)',()=>{
 for(const host of [undefined,'thedarknetdistrict.com','localhost','127.0.0.1'])assert.deepEqual(Object.entries(load(host).models).filter(([k,m])=>k.startsWith('ncz:')&&m.src.endsWith('.vrpak')).map(([k])=>k).sort(),['ncz:building5','ncz:outskirts-containers','ncz:outskirts-dish','ncz:outskirts-solar','ncz:storefronts'],String(host));
 load(undefined);
});

test('the original service lamp ships only on the Far South street',()=>{
 const N=load(undefined),key='ncz:bulkhead';
 assert.equal(N.modelsFor('street','far-south')[key].src,'assets/models/district/bulkhead.glb');
 for(const args of [['street','oldtown'],['street','outskirts'],['district','far-south']])assert.ok(!N.modelsFor(...args)[key]);
 const glb=fs.readFileSync(path.join(__dirname,'../void-runner',N.models[key].src));
 assert.equal(glb.toString('ascii',0,4),'glTF');
 const info=JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12)));
 assert.equal(info.meshes.length,1);
 assert.ok(info.accessors[info.meshes[0].primitives[0].indices].count<=3800*3);
});

test('NULL originals are confined to Old Town and the resident DJ kit follows the club variant',()=>{
 const club=require('../void-runner/ncz-nightclub.js');
 const originals=['marquee','stack','stage'],budgets=[9400,5400,8600];
 const before=club.hasPack;
 try{
  club.force(true);
  const N=load(undefined),room=N.modelsFor('street','oldtown');
  for(const [i,name] of originals.entries()){
   const key='ncz:'+name;
   assert.equal(room[key].src,'assets/models/district/'+name+'.glb');
   for(const args of [['street','avenue'],['street','far-south'],['interior','oldtown']])assert.ok(!N.modelsFor(...args)[key]);
   const bytes=fs.readFileSync(path.join(__dirname,'../void-runner',room[key].src));
   assert.equal(bytes.toString('ascii',0,4),'glTF');
   const info=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)));
   assert.equal(info.meshes.length,1);
   const [primitive]=info.meshes[0].primitives;
   assert.ok(Number.isInteger(primitive.attributes.COLOR_0));
   assert.ok(info.accessors[primitive.indices].count<=budgets[i]*3);
  }
  club.hasPack=()=>true;
  const other=N.modelsFor('street','oldtown');
  assert.ok(other['ncz:marquee']);
  assert.ok(!other['ncz:stage']&&!other['ncz:stack']);
 }finally{club.hasPack=before;club.force(null);load(undefined);}
});

test('the layout is the same whether or not the pack is installed',()=>{
 const pub=load('thedarknetdistrict.com').layout(),dev=load('127.0.0.1').layout();
 assert.deepEqual(dev,pub);load(undefined);
});

test('block A stays inside its city block, behind the sidewalk, clear of the alley and every interaction',()=>{
 const N=load(undefined),L=N.layout(),src=fs.readFileSync(path.join(__dirname,'../void-runner/neochinatown.js'),'utf8');
 const m=/front=([\d.]+),z0=([-\d.]+),z1=([-\d.]+)/.exec(src);assert.ok(m,'block A definition');const [front,z0,z1]=m.slice(1).map(Number);
 const block=L.solids.find(s=>s.id.startsWith('city-block')&&Math.abs(s.position[0]+s.size[0]/2-front)<.01&&s.position[2]-s.size[2]/2<=z0&&s.position[2]+s.size[2]/2>=z1);
 assert.ok(block,'a solid city block runs along x='+front+' from z '+z0+' to '+z1);
 assert.equal(N.streets.main[0],front,'its front is Main Street\'s west edge');
 const [ax0,ax1,az0,az1]=N.streets.alley;assert.ok(front<ax0,'the alley is across the street');
 for(const i of L.interactions)assert.ok(!(i.position[0]<front&&i.position[0]>front-12&&i.position[2]>z0&&i.position[2]<z1),i.id);
 for(const t of N.taxiZones)assert.ok(!(t.position[0]<=front&&t.position[0]>front-12&&t.position[1]>z0&&t.position[1]<z1),t.id);
});
