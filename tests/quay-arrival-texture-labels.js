// Private profiling tab only. Record identifiers and dimensions, never image or model bytes.
(()=>{
 if(!new URLSearchParams(location.search).has('quayProfile'))return;
 const models=new Map(),blobs=new WeakMap(),urls=new Map(),bitmaps=new WeakMap(),canvasSources=new WeakMap();
 const tag=v=>v?.constructor?.name;
 function fingerprint(bytes){
  let h=2166136261;for(let i=0;i<96;i++)h=Math.imul(h^bytes[Math.floor((bytes.length-1)*i/95)],16777619);
  return bytes.length+'-'+(h>>>0);
 }
 window.trackQuayModel=(id,file,buffer)=>{
  const v=new DataView(buffer),jlen=v.getUint32(12,true),j=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,jlen)));
  for(const [i,img] of (j.images||[]).entries()){
   const view=j.bufferViews?.[img.bufferView];if(!view||view.buffer!==0)continue;
   const data=new Uint8Array(buffer,28+jlen+(view.byteOffset||0),view.byteLength),key=fingerprint(data);
   const materials=[];for(const m of j.materials||[]){const p=m.pbrMetallicRoughness||{};
    for(const [slot,t] of Object.entries({...p,normalTexture:m.normalTexture,emissiveTexture:m.emissiveTexture,occlusionTexture:m.occlusionTexture})){const tex=j.textures?.[t?.index];if(tex&&(tex.source===i||Object.values(tex.extensions||{}).some(ext=>ext.source===i)))materials.push([m.name,slot]);}}
   const label={id,file,image:i,name:img.name,materials};const items=models.get(key)||[];
   if(!items.some(x=>x.file===file&&x.image===i))items.push(label);models.set(key,items);
  }
 };
 const NativeBlob=window.Blob;window.Blob=class Blob extends NativeBlob{constructor(parts,options){super(parts,options);if(parts?.length===1){const p=parts[0];if(ArrayBuffer.isView(p)||p instanceof ArrayBuffer){const bytes=p instanceof ArrayBuffer?new Uint8Array(p):new Uint8Array(p.buffer,p.byteOffset,p.byteLength);if(bytes.length)blobs.set(this,fingerprint(bytes));}}}};
 const objectURL=URL.createObjectURL.bind(URL);URL.createObjectURL=b=>{const u=objectURL(b);if(b instanceof NativeBlob){const key=blobs.get(b);if(key)urls.set(u,key);else if(b.size&&/image/.test(b.type))b.arrayBuffer().then(buf=>urls.set(u,fingerprint(new Uint8Array(buf))));}return u;};
 function source(v){if(!v)return null;const url=v.currentSrc||v.src;return bitmaps.get(v)||canvasSources.get(v)||{kind:tag(v),url:typeof url==='string'?url.slice(0,240):undefined,key:blobs.get(v)||urls.get(url)};}
 if(window.createImageBitmap){const original=window.createImageBitmap;window.createImageBitmap=async function(img,...args){const b=await original.call(this,img,...args);bitmaps.set(b,source(img));return b;};}
 const draw=CanvasRenderingContext2D.prototype.drawImage;CanvasRenderingContext2D.prototype.drawImage=function(img,...rest){const s=source(img);if(s?.key||s?.url)canvasSources.set(this.canvas,s);return draw.call(this,img,...rest);};
 let uploading;
 window.trackQuayEngine=()=>{
  const proto=BABYLON.Engine.prototype;
  for(const key of ['_prepareWebGLTexture','_uploadImageToTexture','_uploadDataToTextureDirectly','_uploadCompressedDataToTextureDirectly','updateRawTexture','updateDynamicTexture']){
   const f=proto[key];if(!f)continue;
   proto[key]=function(tex,...args){const last=uploading;uploading={key,tex};try{return f.call(this,tex,...args);}finally{uploading=last;}};
  }
 };
 window.describeQuayTexture=(gl,args)=>{
  const src=args.at(-1),input=source(src),target=args[0],bound=gl.getParameter(target===gl.TEXTURE_2D?gl.TEXTURE_BINDING_2D:gl.TEXTURE_BINDING_CUBE_MAP);
  const scene=window.VoidBabylon?.scene,e=scene?.getEngine(),internal=uploading?.tex||e?.getLoadedTexturesCache().find(t=>t._hardwareTexture?.underlyingResource===bound);
  const textures=internal?scene.textures.filter(t=>t.getInternalTexture?.()===internal).map(t=>t.name):[];
  return {engineMethod:uploading?.key,src:input,candidates:models.get(input?.key||urls.get(input?.url)),width:args.length>=9?args[3]:src?.naturalWidth||src?.width,height:args.length>=9?args[4]:src?.naturalHeight||src?.height,format:args[2],internalUrl:internal?.url?.slice(0,300),textures,stack:new Error().stack.split('\n').slice(2,10)};
 };
})();
