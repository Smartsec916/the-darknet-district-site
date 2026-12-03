/* Build a small additive glTF patch against a reviewed textured face.
 * The original package is immutable. Positions are in model bind coordinates. */
const fs=require('node:fs'),crypto=require('node:crypto'),path=require('node:path');
const decoder=require('../../void-runner/vendor/meshopt_decoder-1.3.0.js');
const types={5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array};
const widths={SCALAR:1,VEC2:2,VEC3:3,VEC4:4};
async function build(bytes,recipe){
 await decoder.ready;
 const end=20+bytes.readUInt32LE(12),doc=JSON.parse(bytes.toString('utf8',20,end)),bin=bytes.subarray(end+8);
 const hash=crypto.createHash('sha256').update(bytes).digest('hex');
 if(hash!==recipe.hash)throw Error('The model has changed. Review mouth landmarks before rebuilding.');
 const mesh=doc.meshes[recipe.mesh],prim=mesh.primitives[recipe.primitive??0];
 if((mesh.primitives.length!==1 && recipe.primitive===undefined)||!prim||prim.targets||(prim.mode??4)!==4)throw Error('Unexpected mesh layout');
 function read(index){
  const a=doc.accessors[index],v=doc.bufferViews[a.bufferView],e=v.extensions?.EXT_meshopt_compression;
  let data=bin.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength);
  if(e){data=new Uint8Array(e.count*e.byteStride);decoder.decodeGltfBuffer(data,e.count,e.byteStride,bin.subarray(e.byteOffset,e.byteOffset+e.byteLength),e.mode,e.filter||'NONE');}
  const T=types[a.componentType],n=widths[a.type];
  if((v.byteStride||n*T.BYTES_PER_ELEMENT)!==n*T.BYTES_PER_ELEMENT)throw Error('Unexpected stride');
  return new T(data.buffer,data.byteOffset+(a.byteOffset||0),a.count*n);
 }
 const attrs=Object.fromEntries(Object.entries(prim.attributes).map(([name,index])=>[name,read(index)]));
 const ix=read(prim.indices),{x,y,z,half,raise}=recipe;
 const profile=p=>p[1]-(y+raise*Math.min(1,Math.pow(Math.abs(p[0]-x)/half,1.6)));
 const point=i=>Object.fromEntries(Object.entries(attrs).map(([name,data])=>{
  const n=widths[doc.accessors[prim.attributes[name]].type];return [name,Array.from(data.slice(i*n,i*n+n))];
 }));
 function intersect(a,b){
  const t=profile(a.POSITION)/(profile(a.POSITION)-profile(b.POSITION));
  const v={};for(const k of ['POSITION','NORMAL','TEXCOORD_0'])v[k]=a[k].map((n,i)=>n+t*(b[k][i]-n));
  const unit=(xyz,fallback)=>{
   const length=Math.hypot(...xyz);
   return length>1e-8?xyz.map(n=>n/length):fallback;
  };
  v.NORMAL=unit(v.NORMAL,a.NORMAL);
  if(a.TANGENT){
   const nearest=t<.5?a.TANGENT:b.TANGENT;
   const tangent=a.TANGENT.slice(0,3).map((n,i)=>n+t*(b.TANGENT[i]-n));
   const dot=tangent.reduce((sum,n,i)=>sum+n*v.NORMAL[i],0);
   v.TANGENT=[...unit(tangent.map((n,i)=>n-dot*v.NORMAL[i]),nearest.slice(0,3)),nearest[3]];
  }
  const w=new Map();for(const [src,f] of [[a,1-t],[b,t]])src.JOINTS_0.forEach((id,i)=>w.set(id,(w.get(id)||0)+f*src.WEIGHTS_0[i]));
  const sorted=[...w].sort((a,b)=>b[1]-a[1]).slice(0,4);while(sorted.length<4)sorted.push([0,0]);
  const total=sorted.reduce((s,item)=>s+item[1],0);v.JOINTS_0=sorted.map(p=>p[0]);v.WEIGHTS_0=sorted.map(p=>p[1]/total);return v;
 }
 const names=['visemePP','visemeSS','visemeE','visemeaa','visemeO','visemeU','visemeFF','visemeL'];
 // Each pose specifies lower opening, upper lift, width change and protrusion (metres).
 const poses=[[0,0,0,.0004],[.001,.0005,.0013,0],[.003,.0008,.002,0],[.008,.0014,0,0],[.005,.001,-.0025,.002],[.002,.0006,-.0035,.0035],[.0015,0,0,-.001],[.003,.001,0,.0003]];
 const skin=[],inside=[],removed=[];
 function put(out,v,upper){
  const p=v.POSITION,nx=(p[0]-x)/half,ny=profile(p);
  const influence=Math.max(0,1-nx*nx)**1.2*Math.max(0,1-Math.abs(ny)/.020)**2*Math.min(1,Math.max(0,(p[2]-z)/.005));
  out.push({v,delta:poses.map(([down,up,spread,out])=>[spread*nx*influence,(upper?up:-down)*influence,out*influence])});
 }
 for(let i=0;i<ix.length;i+=3){
  const ids=Array.from(ix.subarray(i,i+3)),ps=ids.map(id=>attrs.POSITION.subarray(id*3,id*3+3));
  if(ps.every(p=>p[0]<x-half)||ps.every(p=>p[0]>x+half)||ps.every(p=>p[1]<y-.020)||ps.every(p=>p[1]>y+raise+.020)||ps.some(p=>p[2]<z))continue;
  removed.push(i+1,i+2);const verts=ids.map(point),cuts=[];
  for(const upper of [true,false]){
   const poly=[];for(let k=0;k<3;k++){
    const a=verts[k],b=verts[(k+1)%3],da=profile(a.POSITION)>=0,db=profile(b.POSITION)>=0;
    if(da===upper)poly.push(a);
    if(da!==db){const v=intersect(a,b);poly.push(v);if(upper)cuts.push(v);}
   }
   for(let k=1;k<poly.length-1;k++)for(const v of [poly[0],poly[k],poly[k+1]])put(skin,v,upper);
  }
  if(cuts.length===2)for(const [v,upper] of [[cuts[0],true],[cuts[1],true],[cuts[1],false],[cuts[0],true],[cuts[1],false],[cuts[0],false]])put(inside,v,upper);
 }
 if(!inside.length||!skin.length)throw Error('No cut intersects the reviewed mouth area');
 const accessors=[],views=[],chunks=[];let length=0;
 function view(array){
  const pad=(4-length%4)%4;if(pad){chunks.push(Buffer.alloc(pad));length+=pad;}
  const buf=Buffer.from(array.buffer,array.byteOffset,array.byteLength);
  views.push({buffer:0,byteOffset:bin.length+length,byteLength:buf.length});chunks.push(buf);length+=buf.length;
  return doc.bufferViews.length+views.length-1;
 }
 function accessor(values,type,componentType,extent=false){
  const array=new types[componentType](values),sz=widths[type];
  const a={bufferView:view(array),componentType,type,count:values.length/sz};
  if(extent){a.min=Array(sz).fill(Infinity);a.max=Array(sz).fill(-Infinity);values.forEach((v,i)=>{a.min[i%sz]=Math.min(a.min[i%sz],v);a.max[i%sz]=Math.max(a.max[i%sz],v);});}
  accessors.push(a);return doc.accessors.length+accessors.length-1;
 }
 const sparse={count:removed.length,indices:{bufferView:view(new Uint32Array(removed)),componentType:5125},values:{bufferView:view(new types[doc.accessors[prim.indices].componentType](removed.map(n=>ix[n-n%3])))}};
 const zero=doc.accessors.length;accessors.push({type:'VEC3',componentType:5126,count:attrs.POSITION.length/3,min:[0,0,0],max:[0,0,0]});
 function surface(items,material){
  const attributes={};for(const [name,id] of Object.entries(prim.attributes)){
   const a=doc.accessors[id],values=items.flatMap(({v})=>v[name]);
   if(values.length!==items.length*widths[a.type]||!values.every(Number.isFinite))throw Error('Invalid speech surface attribute: '+name);
   attributes[name]=accessor(values,a.type,a.componentType,name==='POSITION');
  }
  return {mode:4,material,attributes,targets:poses.map((p,i)=>({POSITION:accessor(items.flatMap(s=>s.delta[i]),'VEC3',5126,true)}))};
 }
 const added=[surface(skin,prim.material),surface(inside,doc.materials.length)];
 return {hash,mesh:recipe.mesh,primitive:recipe.primitive,names,zero,sparse,added,views,accessors,bytes:Buffer.concat(chunks).toString('base64')};
}
module.exports={build};
if(require.main===module){const [file,spec,out]=process.argv.slice(2);build(fs.readFileSync(file),JSON.parse(fs.readFileSync(spec))).then(p=>fs.writeFileSync(out,JSON.stringify(p)+'\n')).catch(e=>{console.error(e);process.exitCode=1;});}
