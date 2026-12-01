/* West highway distances are measured from the inspection canopy on the straight arm of the fork. */
(function(root){
 'use strict';
 function route(origin,firstSector){
  const step=8,island='quay-west-solar-highlands',sea='quay-west-outer-sea',last=5440,end=last+160;
  const ranges={[firstSector]:[-32,2032],[island]:[1968,last+32],[sea]:[last-32,end]};
  const bends=[[64,880,.51],[880,1584,-.43],[1584,1920,.36],[2104,2944,-.37],[3008,3520,.31],[4560,5232,-.42]];
  const angle=s=>{const bend=bends.find(([a,b])=>s>a&&s<b);return bend?bend[2]*Math.sin(2*Math.PI*(s-bend[0])/(bend[1]-bend[0])):0;};
  const stations=[];let x=origin.x+32,z=origin.z;
  for(let s=-32;s<=end;s+=step){
   const a=angle(s);stations.push({s,x,z,nx:Math.sin(a),nz:Math.cos(a)});
   const mid=angle(s+step/2);x-=step*Math.cos(mid);z+=step*Math.sin(mid);
  }
  function at(s,side=0){
   const f=Math.max(0,Math.min(stations.length-1,(s+32)/step)),i=Math.floor(f),t=f-i,p=stations[i],q=stations[i+1]||p;
   const nx=p.nx+t*(q.nx-p.nx),nz=p.nz+t*(q.nz-p.nz);
   return {s,x:p.x+t*(q.x-p.x)+side*nx,z:p.z+t*(q.z-p.z)+side*nz,nx,nz};
  }
  function relative(x,z){
   let lo=0,hi=stations.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(stations[m].x>x)lo=m;else hi=m;}
   const p=stations[lo],q=stations[hi],dx=(q.x-p.x)/step,dz=(q.z-p.z)/step;
   return {s:p.s+(x-p.x)*dx+(z-p.z)*dz,side:(x-p.x)*dz-(z-p.z)*dx};
  }
  function ramp(a,b,v){const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t);}
  function height(s,side){
   const d=Math.abs(side),isle=ramp(2752,3000,s)*(1-ramp(4900,5152,s));
   const ridge=ramp(2880,3180,s)*(1-ramp(3328,3700,s))+ramp(4312,4632,s)*(1-ramp(4824,5096,s));
   const shoulders=ramp(10,76,d),back=ramp(110,240,d);
   const strata=.78+.15*Math.sin(s/83+side/33)+.07*Math.sin(s/37-side/19);
   const land=(ridge*shoulders*68+back*(48+22*Math.cos(s/130+side/86)))*strata;
   return -48+isle*(47.85+land)*(1-ramp(295,430,d));
  }
  const lots={s0:4064,s1:4160,left:12,right:67};
  // A single row of pull-throughs separates the entry and departure aisles.
  // The bay angle is measured from the westbound road in the (station, side) plane.
  const angleToRoad=Math.PI/4,bayWidth=5,bayLength=26,pitch=bayWidth/Math.sin(angleToRoad);
  function parkingPoint(s,along=0){return at(s+along*Math.cos(angleToRoad),39.5+along*Math.sin(angleToRoad));}
  const boundaries=Array.from({length:8},(_,i)=>4082+i*pitch);
  const parking={angle:angleToRoad,width:bayWidth,length:bayLength,boundaries,point:parkingPoint};
  const destinations=[0,2000,(lots.s0+lots.s1)/2,last];
  function marker(s,forward){
   if(s<=0||s>=last||destinations.includes(s)||s%400!==0)return null;
   const target=forward?destinations.find(v=>v>s):destinations.findLast(v=>v<s);
   return {label:'NEXT LOCATION',metres:Math.abs(s-target)};
  }
  const arrays=[],buildings=[],crew=[];
  for(let row=0;row<3;row++)for(let col=0;col<8;col++)arrays.push({s:3880+col*14,side:20+row*13});
  for(const [s,side,w,d] of [[4168,49,14,18],[4200,34,11,20],[4216,64,10,14]])buildings.push({s,side,w,d});
  for(const [index,model] of [[0,'vesper-mechanic'],[3,'communion-worker'],[13,'vesper-mechanic']]){
   const p=arrays[index];crew.push({s:p.s-3.6,side:p.side-3.05,model});
  }
  const box=(s,side,w,d)=>{const p=at(s,side);return {position:[p.x,1.1,p.z],size:[w,2.2,d]};};
  const solids=[...arrays.map(p=>box(p.s,p.side,9,4.4)),...buildings.map(p=>box(p.s,p.side,p.w,p.d)),...crew.map(p=>box(p.s,p.side,.65,.65))].map((v,i)=>({...v,id:'solar-site-'+i}));
  function deck(id,x,z,r=0){
   const range=ranges[id];if(!range)return false;const {s,side}=relative(x,z);
   if(s<range[0]+r||s>range[1]-r-.25)return false;
   if(id===island&&s>=3792+r&&s<=4272-r&&side>=5+r&&side<=84-r)return true;
   return Math.abs(side)<=(id===sea&&s>end-58+r?23:10)-r-.25;
  }
  return {key:'highlands',island,sea,firstSector,ranges,last,end,stations,at,relative,height,deck,marker,lots,parking,arrays,buildings,crew,solids,
   gates:[{s:2000,from:firstSector,to:island},{s:last,from:island,to:sea}]};
 }
 if(typeof module!=='undefined'&&module.exports)module.exports=route;else root.VoidWestHighlands=route;
})(globalThis);
