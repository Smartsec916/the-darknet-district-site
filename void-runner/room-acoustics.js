/* Acoustic surfaces use the same world coordinates and open-door flags as movement. */
(function(root){
 const sdkURL=typeof document==='undefined'?null:new URL('void-runner/vendor/resonance-audio-1.0.0.min.js',document.baseURI).href;
 let sdk;
 function load(){
  if(root.ResonanceAudio?.Room)return Promise.resolve(root.ResonanceAudio);
  if(!sdk&&sdkURL)sdk=new Promise(resolve=>{
   const script=document.createElement('script');script.src=sdkURL;
   script.onload=()=>resolve(root.ResonanceAudio);script.onerror=()=>resolve(null);document.head.append(script);
  });
  return sdk;
 }
 function material(s){
  const id=s.acousticMaterial||s.id||'';
  if(/glass|window|glazing/i.test(id))return 'glass-thick';
  if(/steel|metal|shutter|container|gate/i.test(id))return 'metal';
  if(/wood|timber/i.test(id))return 'wood-panel';
  return /brick/i.test(id)?'brick-bare':'concrete-block-painted';
 }
 // Slab intersection against the finite ray. An emitter mounted on a surface
 // can radiate into its own room without being muffled by its mounting point.
 function hit(a,b,s){
  if(s.open||!s.size||!s.position)return false;
  let near=0,far=1;
  for(const [i,k] of ['x','y','z'].entries()){
   const delta=b[k]-a[k],lo=s.position[i]-s.size[i]/2,hi=s.position[i]+s.size[i]/2;
   if(Math.abs(delta)<.0001){if(a[k]<lo||a[k]>hi)return false;continue;}
   const l=(lo-a[k])/delta,h=(hi-a[k])/delta;
   near=Math.max(near,Math.min(l,h));far=Math.min(far,Math.max(l,h));
   if(near>far)return false;
  }
  return near>.015&&near<.985;
 }
 function obstruction(place,a,b){
  for(const s of place?.solids||[]){
   if(!hit(a,b,s))continue;
   if(place.milked&&/^milked-wall-hall-(north|south)/.test(s.id)){
    const t=(s.position[2]-a.z)/(b.z-a.z),x=a.x+t*(b.x-a.x),y=a.y+t*(b.y-a.y);
    if(y>.85&&y<2.5&&root.VoidMilked?.STUDIOS.some(room=>room.window[0]<=x&&x<=room.window[1]&&((room.n<3)===s.id.includes('north'))))return 'glass-thick';
   }
   return material(s);
  }
  return null;
 }
 function roomAt(place,p){
  if(!place)return null;
  if(place.acousticRoom)return place.acousticRoom;
  const room=place.milked&&root.VoidMilked?.roomAt(p.x,p.z);
  if(room){const [x0,x1,z0,z1]=room.rect;return {width:x1-x0,depth:z1-z0,height:root.VoidMilked.CEIL||3,wall:'concrete-block-painted'};}
  if(place.apartment&&['flat','hall'].includes(place.part)){
   const g=root.VoidApartments?.geo(place.style),r=place.part==='hall'?g?.HALL:g?.APT;
   if(r)return {width:r.x[1]-r.x[0],depth:r.z[1]-r.z[0],height:g.CEIL||3,wall:g.container?'metal':'brick-painted'};
  }
  // Estimate an enclosure from surrounding collision walls, ignoring furniture.
  // Requiring all four sides keeps plazas and unenclosed terrain dry.
  if(place.area==='street'&&place.quarter!=='underground'||place.corporate||place.kind==='planet')return null;
  const d=[Infinity,Infinity,Infinity,Infinity];let wall='concrete-block-painted',nearest=Infinity,height=3;
  for(const s of place.solids||[]){
   if(s.open||!s.position||!s.size||s.size[1]<2||!(/wall|shell|partition|glass|window|brick|bulkhead/i.test(s.id||'')||s.acousticMaterial))continue;
   const [x,y,z]=s.position,[w,h,l]=s.size;if(p.y<y-h/2||p.y>y+h/2)continue;
   const dx=p.x-x,dz=p.z-z;
   const axis=Math.abs(dx)<=w/2?(dz>0?2:3):Math.abs(dz)<=l/2?(dx>0?0:1):-1;
   if(axis<0)continue;const v=axis<2?Math.abs(dx)-w/2:Math.abs(dz)-l/2;
   if(v<=0||v>64)continue;d[axis]=Math.min(d[axis],v);
   if(v<nearest){nearest=v;wall=material(s);height=h;}
  }
  return d.every(Number.isFinite)?{width:Math.round(d[0]+d[1]),depth:Math.round(d[2]+d[3]),height:Math.round(height),wall}:null;
 }
 const rooms=new WeakMap();
 function attach(panner,bus,{reflectionGain=.16}={}){
  const ctx=bus.context,filter=ctx.createBiquadFilter(),level=ctx.createGain(),send=ctx.createGain();
  filter.type='lowpass';filter.frequency.value=20000;send.gain.value=0;
  panner.connect(filter);filter.connect(level);level.connect(bus);level.connect(send);
  let next=-Infinity,lastRoom,wet=null,disposed=false;
  function connectRoom(r){
   if(wet)send.disconnect();wet=null;send.gain.value=0;
   if(!r)return;
   const key=[r.width,r.height,r.depth,r.wall].join('|');
   load()?.then(R=>{
    if(!R||disposed||lastRoom!==key)return;
    let shared=rooms.get(bus);
    const dimensions={width:Math.max(1,r.width),height:Math.max(1,r.height),depth:Math.max(1,r.depth)};
    const materials={left:r.wall,right:r.wall,front:r.wall,back:r.wall,down:r.wall,up:r.wall};
    if(!shared){const model=new R.Room(ctx,{dimensions,materials});model.late.output.connect(bus);shared={model,key};rooms.set(bus,shared);}
    else if(shared.key!==key){shared.model.setProperties(dimensions,materials);shared.key=key;}
    wet=shared.model.late.input;send.connect(wet);send.gain.setTargetAtTime(reflectionGain,ctx.currentTime,.1);
   }).catch(()=>{});
  }
  return {update(place,ear,source){
   const now=ctx.currentTime;if(now<next)return;next=now+.18;
   const m=obstruction(place,ear,source),glass=m==='glass-thick',metal=m==='metal';
   filter.frequency.setTargetAtTime(m?(glass?2700:metal?750:1100):20000,now,.06);
   level.gain.setTargetAtTime(m?(glass?.48:metal?.22:.32):1,now,.06);
   const r=roomAt(place,ear),key=r?[r.width,r.height,r.depth,r.wall].join('|'):null;
   if(lastRoom!==key){lastRoom=key;connectRoom(r);}
  },dispose(){disposed=true;filter.disconnect();level.disconnect();send.disconnect();}};
 }
 const api={obstruction,roomAt,attach};
 if(typeof module!=='undefined')module.exports=api;else root.VoidRoomAcoustics=api;
})(globalThis);
