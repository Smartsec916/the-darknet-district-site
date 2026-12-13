// Lossless EXT_meshopt_compression. Decode every view with the game's own decoder.
const fs=require('node:fs'),assert=require('node:assert/strict');
const out='work/fidelity/',ext='EXT_meshopt_compression';
const {parseGlb,ready}=require('../assets/glb-lib.cjs');
const uint=n=>{const b=Buffer.alloc(4);b.writeUInt32LE(n);return b};
const align=n=>Math.ceil(n/4)*4;
(async()=>{
 const {MeshoptEncoder:enc}=await import('../../work/fidelity/node_modules/meshoptimizer/index.js');
 await Promise.all([enc.ready,ready]);
 const counter=process.argv.includes('--counter'),aisle=process.argv.includes('--aisle');
 const name=counter?'district_shop_counter_8m':aisle?'aisle':'fitting-bay';
 const source=fs.readFileSync(out+(counter?'counter-source.glb':aisle?'aisle-source.glb':'kit.glb')),{json,bin}=parseGlb(source);
 const ktx=process.argv.includes('--ktx2'),replacements=new Map();
 if(ktx&&counter)throw Error('The counter uses shared external materials.');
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
 let bytes=0,fallback=0;
 const chunks=[];
 for(const [i,v] of json.bufferViews.entries()){
   const original=bin.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength);
   const a=json.accessors.find(a=>a.bufferView===i);
   let chunk=replacements.get(i)||original;
   if(replacements.has(i))v.byteLength=chunk.length;
   if(a){
     const byteStride=v.byteLength/a.count,mode=v.target===34963?'INDICES':'ATTRIBUTES';
     chunk=Buffer.from(enc.encodeGltfBuffer(original,a.count,byteStride,mode));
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
 fs.writeFileSync(out+name+(ktx?'-ktx.glb':'.glb'),packed);
 console.log(source.length,'->',packed.length,'bytes, roundtrip verified');
})().catch(e=>{console.error(e);process.exitCode=1});
