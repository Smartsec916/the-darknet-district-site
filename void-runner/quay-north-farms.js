/* North causeway tide flats and protected cultivation. All station distances are
   measured from the numbered highway junction; the gate is the local datum. */
(function(root){
 'use strict';
 function plan(north){
  const arrival=north.check+2000,landY=-35,at=north.at;
  const smooth=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t);};
  const elevation=s=>s<=arrival-760?0:landY*smooth((s-arrival+760)/760);
  const groundHeight=(x,z)=>elevation(z-at(0).z);
  const halls=[{s:arrival+40,side:30,crop:'lettuce'},{s:arrival+105,side:30,crop:'tomato'},{s:arrival+170,side:30,crop:'pepper'},
   {s:arrival+80,side:-42,crop:'tomato'},{s:arrival+165,side:-42,crop:'lettuce'}];
  const buildings=[{s:arrival+45,side:-22,w:11,d:18},{s:arrival+126,side:-32,w:17,d:22},{s:arrival+225,side:24,w:16,d:24}];
  const solids=[];
  function solid(s,side,w,d){const p=at(s,side);solids.push({id:'north-glassworks-'+solids.length,position:[p.x,2,p.z],size:[w,4,d]});}
  for(const h of halls){
   for(const n of [-1,1]){
    solid(h.s,h.side+n*9,.3,32);
    for(const k of [-1,1])solid(h.s+n*16,h.side+k*5.4,7.2,.3);
   }
   for(const offset of [-6,-2.6,2.6,6])solid(h.s,h.side+offset,1.35,25);
   for(const ds of [-9,8])solid(h.s+ds,h.side+7.9,1.42,1.42);
  }
  for(const b of buildings)solid(b.s,b.side,b.w,b.d);
  function land(s,side){
   const extent=1-smooth((Math.abs(side)-165)/140);
   return -48+12.86*smooth((s-arrival+185)/185)*extent;
  }
  const onFarm=(s,side,r)=>s>=arrival+r&&s<=arrival+272-r&&Math.abs(side)<=78-r;
  return {arrival,landY,elevation,groundHeight,halls,buildings,solids,land,onFarm,at};
 }
 function build(f,{groundCover,shaped,B,scene,world,box,material,steel,dark,concrete,amber,glass,lamp,sign,grain}){
  const at=f.at,soil=material('cultivation-soil','#716553',.96),bed=material('hydro-beds','#68757a',.53,.27),
   film=material('greenhouse-glazing','#69a4ab',.19,.16),leaf=material('vegetable-foliage','#68a84b',.73),
   fruit=material('ripening-produce','#db5032',.48),gold=material('ripe-peppers','#e5a636',.49),
   grow=material('horticultural-lamps','#fff0cf',.4,0,'#ffe6b7');
  soil.albedoTexture=groundCover('alluvial-soil');film.alpha=.19;film.backFaceCulling=false;film.transparencyMode=B.PBRMaterial.PBRMATERIAL_ALPHABLEND;
  let seed=574;const random=()=>((seed=seed*16807%2147483647)/2147483647);
  const p=[],uv=[],idx=[],colors=[];
  for(let row=0;row<=44;row++)for(let col=0;col<=40;col++){
   const s=f.arrival-300+row*24,side=(col-20)*16,a=at(s,side);
   const y=f.land(s,side),wet=Math.max(0,Math.min(1,(-36-y)/8)),v=.82+.08*Math.sin(s/42+side/35);
   colors.push(v+.12*wet,v-.045*wet,v-.12*wet,1);p.push(a.x,y,a.z);uv.push(s/8,side/8);
   if(row&&col){const k=row*41+col;idx.push(k-42,k-41,k,k-42,k,k-1);}
  }
  const terrain=new B.Mesh('north-tidal-plain',scene),vd=new B.VertexData();vd.positions=p;vd.indices=idx;vd.uvs=uv;vd.colors=colors;vd.normals=[];
  B.VertexData.ComputeNormals(p,idx,vd.normals);if(vd.normals[1]<0)for(let i=0;i<vd.normals.length;i++)vd.normals[i]*=-1;
  vd.applyToMesh(terrain);terrain.parent=world;terrain.material=soil;soil.backFaceCulling=false;
  // Geometry shared by thousands of individual curved leaves and clusters of produce.
  const blade=new B.Mesh('edible-leaves',scene),v=new B.VertexData();
  v.positions=[0,0,0,-.36,.27,.22,.36,.27,.22,-.40,.42,.64,.40,.42,.64,0,.29,1,.0,.47,.53];
  v.indices=[0,1,6,0,6,2,1,3,6,3,5,6,5,4,6,4,2,6];v.normals=[];B.VertexData.ComputeNormals(v.positions,v.indices,v.normals);v.applyToMesh(blade);leaf.backFaceCulling=false;
  const tomato=B.MeshBuilder.CreateSphere('tomato-clusters',{diameter:1,segments:6},scene),pepper=B.MeshBuilder.CreateSphere('pepper-clusters',{diameter:1,segments:6},scene);
  const instances=new Map([[blade,[]],[tomato,[]],[pepper,[]]]);
  function sprout(mesh,x,y,z,w,h,d,yaw,tilt=0){instances.get(mesh).push(...B.Matrix.Compose(new B.Vector3(w,h,d),B.Quaternion.RotationYawPitchRoll(yaw,tilt,0),new B.Vector3(x,f.landY+y,z)).m);}
  function part(m,s,side,y,w,h,d,rz=0){const a=at(s,side);box(m,a.x,y,a.z,w,h,d,0,rz);}
  for(const h of f.halls){
   const a=at(h.s,h.side),vine=h.crop!=='lettuce';
   for(const side of [-1,1]){
    for(let ds=-13;ds<=13;ds+=6.5){
     part(steel,h.s+ds,h.side+side*9.14,2.36,.12,4.38,.12);
     part(bed,h.s+ds,h.side+side*8.83,.35,.7,.43,.66);
    }
    part(bed,h.s,h.side+side*9.24,4.21,.32,.22,32.7);
   }
   part(concrete,h.s,h.side,-.07,18.4,.14,32.4);
   for(const n of [-1,1]){
    part(film,h.s,h.side+n*9,2.15,.11,4.3,32);
    const slope=-n*Math.atan2(2.4,9);part(film,h.s,h.side+n*4.5,5.5,9.31,.10,32,slope);
    for(const y of [.38,2.4,4.3])part(steel,h.s,h.side+n*9,y,.13,.12,32.3);
    for(let ds=-16;ds<=16;ds+=4){
     part(steel,h.s+ds,h.side+n*9,2.15,.14,4.3,.18);
     part(steel,h.s+ds,h.side+n*4.5,5.5,9.36,.17,.18,slope);
    }
    for(const k of [-1,1]){part(film,h.s+16*n,h.side+k*5.4,2.1,7.2,4.2,.1);part(steel,h.s+16*n,h.side+k*1.8,2.1,.16,4.2,.16);}
    part(steel,h.s+16*n,h.side,4.22,18,.16,.16);
    // A translucent triangular gable closes the roof above each open access aisle.
    const gable=new B.Mesh('glazed-gable',scene),face=new B.VertexData(),z=a.z+16*n;
    face.positions=[a.x-9,f.landY+4.3,z,a.x+9,f.landY+4.3,z,a.x,f.landY+6.7,z];
    face.indices=[0,1,2];face.normals=[0,0,n,0,0,n,0,0,n];face.applyToMesh(gable);gable.material=film;gable.parent=world;
    for(const k of [-1,1])part(steel,h.s+16*n,h.side+k*4.5,4.85,.10,1.1,.14);
    // Ridge vents, intake louvers and the exposed nutrient manifold.
    part(dark,h.s,h.side+n*2.8,6.20,1.18,.17,7.5,slope);
    for(let ds=-3;ds<=3;ds+=.55)part(steel,h.s+ds,h.side+n*2.8,6.31,1.12,.10,.1,slope);
    part(steel,h.s,h.side+n*8.5,.64,.18,.18,30);
    for(const ds of [-10,0,10])part(steel,h.s+ds,h.side+n*7.45,.65,2.15,.12,.12);
    part(dark,h.s-15.9,h.side+n*2.45,1.42,.86,.95,.37);
    part(glass,h.s-16.12,h.side+n*2.45,1.54,.69,.34,.04);
    part(amber,h.s-16.15,h.side+n*2.7,1.21,.09,.06,.04);
    part(grow,h.s,h.side+n*4,3.8,.15,.08,28);
   }
   for(const offset of [-6,-2.6,2.6,6]){
    part(bed,h.s,h.side+offset,.57,1.38,.76,25);part(dark,h.s,h.side+offset,.97,1.18,.07,24.7);
    for(let i=0;i<24;i++)for(const side of [-.32,.32]){
     const x=a.x+offset+side,z=a.z-11.8+i*1.03+.13*random(),phase=random()*6.28;
     if(vine)box(leaf,x,1.56,z,.044,1.18,.044);
     for(let j=0;j<(vine?8:10);j++){
      const scale=(vine?.36:.4)+random()*.15;
      sprout(blade,x,vine?1+j*.14:1.01,z,scale,scale,scale,phase+j*2.4,vine?.08:-.27);
     }
     if(vine)for(let j=0;j<5;j++){const angle=phase+j*2.4;
      sprout(h.crop==='tomato'?tomato:pepper,x+.13*Math.cos(angle),1.32+j*.15,z+.13*Math.sin(angle),.16,h.crop==='tomato'?.15:.25,.17,angle);}
    }
   }
   for(const ds of [-9,8]){
    const tank=B.MeshBuilder.CreateCylinder('nutrient-reservoir',{height:2.1,diameter:1.42,tessellation:16},scene);
    tank.position.set(a.x+7.9,f.landY+1.05,a.z+ds);tank.parent=world;tank.material=bed;
    part(amber,h.s+ds-.74,h.side+7.9,1.2,.07,.86,.06);
   }
   sign(h.crop.toUpperCase(),a.x,3.98,a.z-16.15,3.1,.55,0,true);
  }
  for(const [m,mat] of [[blade,leaf],[tomato,fruit],[pepper,gold]]){
   m.parent=world;m.material=mat;m.isPickable=false;m.thinInstanceSetBuffer('matrix',new Float32Array(instances.get(m)),16,true);
  }
  for(const b of f.buildings){
   part(concrete,b.s,b.side,2.7,b.w,5.4,b.d);part(steel,b.s,b.side,5.54,b.w+.65,.34,b.d+.65);
   const a=at(b.s,b.side);
   shaped('rainwater-collector',steel,a.x+b.w*.29,6.0,a.z,[1,1,1],[[-3,.03,.03],[-2.75,1.02,.84],[2.75,1.02,.84],[3,.03,.03]]);
   for(const n of [-1,1]){
    for(let ds=-b.d/2+1;ds<b.d/2;ds+=3.5)part(steel,b.s+ds,b.side+n*(b.w/2+.15),2.71,.25,5.28,.22);
    part(dark,b.s,b.side+n*(b.w/2+.24),4.35,.65,.18,b.d+.6);
   }
   const near=b.side-Math.sign(b.side)*b.w/2;
   for(let ds=-b.d/2+3;ds<b.d/2;ds+=4)part(glass,b.s+ds,near-.1*Math.sign(b.side),2.75,.24,1.65,2.7);
   part(dark,b.s-b.d/2-.12,b.side,1.65,3.6,3.3,.24);part(amber,b.s-b.d/2-.28,b.side,3.5,3.6,.09,.1);part(steel,b.s+2,b.side,6.25,3,1.2,3.5);
  }
  for(const s of [f.arrival+16,f.arrival+92,f.arrival+160,f.arrival+232]){const a=at(s,13);lamp(a.x,a.z,Math.PI/2);}
 }
 const api={plan,build};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.VoidNorthFarms=api;
})(globalThis);
