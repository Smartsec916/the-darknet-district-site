// Lossless EXT_meshopt_compression. Decode every view with the game's own decoder.
const fs=require('node:fs'),assert=require('node:assert/strict');
const out='work/fidelity/',ext='EXT_meshopt_compression';
const {parseGlb,ready}=require('../assets/glb-lib.cjs');
const uint=n=>{const b=Buffer.alloc(4);b.writeUInt32LE(n);return b};
const align=n=>Math.ceil(n/4)*4;
(async()=>{
 const {MeshoptEncoder:enc}=await import('../../work/fidelity/node_modules/meshoptimizer/index.js');
 await Promise.all([enc.ready,ready]);
 const fittings={'express-rib':'express-rib',express:'express',galley:'galley',sluice:'sluice',velour:'velour',rivet:'rivet',petal:'petal',wire:'wire',pier:'pier',buns:'buns',socket:'socket',mess:'mess','quay-loam':'quay-loam','quay-wafer':'quay-wafer',dispatch:'dispatch','boarding-truss':'boarding-truss','kestrel-spine':'kestrel-spine',terminal:'service-terminal',dispenser:'dispenser',oxygen:'oxygen',booth:'booth',cabinet:'cabinet',concourse:'concourse',cradle:'cradle',leaf:'leaf',reader:'reader',bulkhead:'bulkhead',stack:'stack',teatable:'teatable',gongfu:'gongfu',quilt:'quilt',arena:'arena',compute:'compute',dais:'dais','brief-liner':'brief-liner',contractor:'contractor','service-bay':'service-bay',workstation:'workstation',office:'office',stage:'stage',marquee:'marquee','milked-reception':'milked-reception','milked-control':'milked-control'};
 const options=Object.keys(fittings).concat(['counter','aisle']).filter(key=>process.argv.includes('--'+key));
 if(options.length>1)throw Error('Select one model per invocation.');
 const [choice]=options,shared=Object.hasOwn(fittings,choice),counter=choice==='counter',aisle=choice==='aisle';
 const name=shared?fittings[choice]:counter?'district_shop_counter_8m':aisle?'aisle':'fitting-bay';
 const source=fs.readFileSync(out+(choice?choice+'-source.glb':'kit.glb')),{json,bin}=parseGlb(source);
 const ktx=process.argv.includes('--ktx2'),replacements=new Map();
 if(shared){
   assert.ok(!json.images?.length&&json.meshes.length===1);
   const {attributes:a}=json.meshes[0].primitives[0];
   for(const key of ['POSITION','NORMAL','TEXCOORD_0','COLOR_0'])assert.ok(Number.isInteger(a[key]),key);
 }
 if(ktx&&(shared||counter))throw Error('This model uses shared external materials.');
 if(ktx){
   const {encodeToKTX2}=await import('../../work/fidelity/node_modules/ktx2-encoder/dist/node/index.js');
   const {PNG}=require('../../work/fidelity/node_modules/pngjs');
   const basis='KHR_texture_basisu';
   for(const image of json.images){
     const srgb=['light','base'].includes(image.name),normal=image.name==='normal';
     const bytes=await encodeToKTX2(fs.readFileSync(out+image.name+'.png'),{
       imageDecoder:async bytes=>PNG.sync.read(bytes),isUASTC:normal,
       generateMipmap:true,isPerceptual:srgb,isSetKTX2SRGBTransferFunc:srgb,
       isNormalMap:normal,enableRDO:normal,needSupercompression:normal,qualityLevel:165
     });
     image.mimeType='image/ktx2';
     replacements.set(image.bufferView,Buffer.from(bytes));
     console.log(image.name,bytes.length);
   }
   for(const t of json.textures){t.extensions={[basis]:{source:t.source}};delete t.source}
   for(const k of ['extensionsRequired','extensionsUsed'])(json[k]??=[]).push(basis);
 }
 if(!ktx&&json.images?.length){
   // Keep the mostly black lamp mask lossless, including the edge of each tile.
   const light=json.images.find(i=>i.name==='light');
   light.mimeType='image/png';
   replacements.set(light.bufferView,fs.readFileSync(out+'light.png'));
 }
 if(aisle||shared){
   // Atlas coordinates stay within one tile sheet. A normalized glTF ushort
   // pair costs four bytes and moves a 1024px lookup by at most 0.008px.
   for(const mesh of json.meshes)for(const prim of mesh.primitives){
     const a=json.accessors[prim.attributes.TEXCOORD_0];
     if(a.normalized&&a.componentType===5123)continue;
     const v=json.bufferViews[a.bufferView];
     assert.ok(a.type==='VEC2'&&a.componentType===5126&&!a.byteOffset&&!v.byteStride&&v.byteLength===8*a.count);
     const uv=Buffer.alloc(4*a.count);
     for(let i=0;i<2*a.count;i++){
       const x=bin.readFloatLE((v.byteOffset||0)+4*i);
       assert.ok(x>=0&&x<=1,'UV outside the aisle atlas');
       uv.writeUInt16LE(Math.round(65535*x),2*i);
       assert.ok(Math.abs(uv.readUInt16LE(2*i)/65535-x)*1024<.008);
     }
     replacements.set(a.bufferView,uv);
     a.componentType=5123;a.normalized=true;
   }
 }
 let bytes=0,fallback=0;
 const chunks=[];
 for(const [i,v] of json.bufferViews.entries()){
   const original=bin.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength);
   const a=json.accessors.find(a=>a.bufferView===i);
   let chunk=replacements.get(i)||original;
   if(replacements.has(i))v.byteLength=chunk.length;
   if(a){
     const byteStride=v.byteLength/a.count,mode=v.target===34963?'INDICES':'ATTRIBUTES';
     chunk=Buffer.from(enc.encodeGltfBuffer(chunk,a.count,byteStride,mode));
     v.extensions={[ext]:{buffer:0,byteOffset:bytes,byteLength:chunk.length,byteStride,count:a.count,mode}};
     v.buffer=1;v.byteOffset=fallback;fallback+=align(v.byteLength);
   }else v.byteOffset=bytes;
   chunks.push(chunk,Buffer.alloc(align(chunk.length)-chunk.length));
   bytes+=align(chunk.length);
 }
 json.buffers=[{byteLength:bytes},{byteLength:fallback,extensions:{[ext]:{fallback:true}}}];
 for(const k of ['extensionsRequired','extensionsUsed'])(json[k]??=[]).push(ext);
 const str=Buffer.from(JSON.stringify(json)),n=align(str.length);
 const packed=Buffer.concat([Buffer.from('glTF'),uint(2),uint(28+n+bytes),uint(n),Buffer.from('JSON'),str,Buffer.alloc(n-str.length,32),uint(bytes),Buffer.from('BIN\0'),...chunks]);
 const check=parseGlb(packed),ref=parseGlb(source);
 for(const [i,v] of ref.json.bufferViews.entries()){
    const get=(doc,view)=>doc.bin.subarray(view.byteOffset||0,(view.byteOffset||0)+view.byteLength);
    assert.ok(get(check,check.json.bufferViews[i]).equals(replacements.get(i)||get(ref,v)),'view '+i);
 }
 if(aisle||shared)assert.ok(packed.length<require('../assets/game-asset-policy.cjs').threshold,'Model exceeds the Pages media limit');
 fs.writeFileSync(out+name+(ktx?'-ktx.glb':'.glb'),packed);
 console.log(source.length,'->',packed.length,'bytes, roundtrip verified');
})().catch(e=>{console.error(e);process.exitCode=1});
