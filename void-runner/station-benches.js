/* Station benches that people can sit on (the owner, 7 Dec 2026: "add benches in the stations for NPCs to sit on"). One bench design, placed in Low Quay's two
   high-speed rail stations: the city station under the quay (low-quay-city.js, which had four plain benches here before) and the landing-pad platform (low-quay.js).
   Each bench has three seats. seats(station) lists them for anyone who sits (Kiko Bloom, kiko-bloom.js): each seat's centre, the way the sitter faces
   (yaw: 0 faces +z, PI/2 faces +x) and the seat's height. solids(station) are the benches' footprints for the walk collision.
   build({B,scene,parent,station,quality,material}) draws them (one merged kit, instanced) and returns {meshes, dispose()}.
   Changing a list below moves, adds or removes benches; seats and collision follow. */
(function(root){
 'use strict';
 const SEAT_TOP=.5,DEPTH=.56,LENGTH=2.5,SEATS=3;   // the seat's top surface above the floor; seat depth; overall length; seats per bench
 // x, z: the bench's centre on the floor; yaw: the way a sitter faces. Both rows sit with their backs to the wall and face the tracks (+x).
 const STATIONS={
  'low-quay-city':{name:'Low Quay city station',benches:[[-14.8,256,Math.PI/2],[-14.8,266,Math.PI/2],[-14.8,276,Math.PI/2],[-14.8,286,Math.PI/2],[-14.8,296,Math.PI/2]]},
  'low-quay-pad':{name:'Low Quay landing-pad platform',benches:[[-4.25,-366,Math.PI/2],[-4.25,-356,Math.PI/2],[-4.25,-346,Math.PI/2]]}};
 const benches=station=>(STATIONS[station]?.benches||[]).map(([x,z,yaw],i)=>({id:station+'-bench-'+i,x,z,yaw}));
 // A seat's centre: along the bench's length (the bench's own x), on its depth centre line.
 function seats(station){const out=[];for(const b of benches(station)){const ax=Math.cos(b.yaw),az=-Math.sin(b.yaw);   // the bench's length axis (its local +x, turned by yaw)
  for(let k=0;k<SEATS;k++){const o=(k-(SEATS-1)/2)*LENGTH/SEATS;out.push({id:b.id+'-'+k,bench:b.id,x:b.x+ax*o,z:b.z+az*o,yaw:b.yaw,height:SEAT_TOP});}}return out;}
 // The footprint a walker cannot pass through: the whole bench, seat front to backrest.
 function solids(station){return benches(station).map(b=>{const along=Math.abs(Math.sin(b.yaw))>.5;   // along z when the bench faces +-x
  return {id:b.id,position:[b.x,.5,b.z],size:along?[DEPTH+.1,1,LENGTH]:[LENGTH,1,DEPTH+.1]};});}
 function build({B,scene,parent,station,quality,material}){
  const list=benches(station),meshes=[],own=[];if(!B||!scene||!list.length)return {meshes,dispose(){}};
  const M=(name,hex,o={})=>{const m=new B.PBRMaterial('bench-'+name,scene);m.albedoColor=B.Color3.FromHexString(hex);m.metallic=o.metal??0;m.roughness=o.rough??.6;m.maxSimultaneousLights=8;if(o.em)m.emissiveColor=B.Color3.FromHexString(o.em);own.push(m);return m;};
  const frame=material?.steel||M('frame','#3b4149',{metal:.75,rough:.38}),slat=M('slat','#7a5536',{rough:.55,em:'#140a04'}),foot=M('foot','#16191d',{metal:.4,rough:.5}),glow=M('glow','#000000',{em:'#ff9a3c'});
  const parts=[];const box=(m,w,h,d,x,y,z,rx=0)=>{const b=B.MeshBuilder.CreateBox('bench-part',{width:w,height:h,depth:d},scene);b.position.set(x,y,z);b.rotation.x=rx;b.material=m;parts.push(b);};
  // local frame: the bench's length along x, the sitter facing +z, the backrest at -z
  const half=LENGTH/2,ends=[-half+.06,half-.06],arms=[-half+.06,-half/3,half/3,half-.06];
  for(let i=0;i<5;i++)box(slat,LENGTH-.04,.035,.095,0,SEAT_TOP-.018,DEPTH/2-.06-i*.11);                                  // seat slats
  for(let i=0;i<4;i++)box(slat,LENGTH-.04,.09,.03,0,SEAT_TOP+.16+i*.13,-DEPTH/2+.02-i*.022,-.12);                           // backrest slats, leaning back
  for(const x of ends){box(frame,.06,SEAT_TOP-.04,.06,x,(SEAT_TOP-.04)/2,DEPTH/2-.08);box(frame,.06,SEAT_TOP+.62,.06,x,(SEAT_TOP+.62)/2,-DEPTH/2+.03,-.06);   // legs: front, and the back leg rising into the backrest
   box(frame,.05,.05,DEPTH,x,SEAT_TOP-.06,0);box(foot,.14,.03,DEPTH+.06,x,.015,-.02);}
  for(const x of arms){box(frame,.05,.05,DEPTH*.8,x,SEAT_TOP+.2,.02);box(frame,.05,.2,.05,x,SEAT_TOP+.1,DEPTH*.4-.02);}    // armrests between the seats
  box(frame,LENGTH-.1,.05,.05,0,SEAT_TOP-.07,DEPTH/2-.1);box(frame,LENGTH-.1,.05,.05,0,SEAT_TOP-.07,-DEPTH/2+.06);
  if(quality!=='low')box(glow,LENGTH-.3,.012,.02,0,.08,-DEPTH/2+.08);                                                       // a faint warm strip under the bench
  const kit=B.Mesh.MergeMeshes(parts,true,true,undefined,false,true);if(!kit)return {meshes,dispose(){}};
  kit.name='station-bench';kit.parent=parent;kit.isPickable=false;kit.receiveShadows=true;kit.position.set(list[0].x,0,list[0].z);kit.rotation.y=list[0].yaw;meshes.push(kit);
  for(const b of list.slice(1)){const m=kit.createInstance('station-bench-'+b.id);m.parent=parent;m.isPickable=false;m.position.set(b.x,0,b.z);m.rotation.y=b.yaw;meshes.push(m);}
  for(const m of meshes)m.metadata={...(m.metadata||{}),bench:true};   // not frozen: the station's parent moves as the player climbs (low-quay.js)
  return {meshes,dispose(){for(const m of meshes.slice().reverse())try{m.dispose(false,false);}catch{}for(const m of own)try{m.dispose();}catch{}meshes.length=0;}};}
 const api={SEAT_TOP,DEPTH,LENGTH,SEATS,STATIONS,benches,seats,solids,build};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
 root.VoidStationBenches=api;
})(typeof globalThis!=='undefined'?globalThis:this);
