/* West highway distances are measured from the inspection canopy on the straight arm of the fork. */
(function(root){
 'use strict';
 function route(origin,firstSector){
  const step=8,island='quay-west-solar-highlands',sea='quay-west-outer-sea',last=5440,inspection=last+1920,end=inspection+224,warehouse='high-quay-warehouse';
  const ranges={[firstSector]:[-32,2032],[island]:[1968,last+32],[sea]:[last-32,inspection+32],[warehouse]:[inspection-32,end]};
  const bends=[[64,880,.51],[880,1584,-.43],[1584,1920,.36],[2104,2944,-.37],[3008,3520,.31],[4560,5232,-.42],[5520,6240,.43],[6320,7072,-.37]];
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
  // Local metres along and across the road. Both shores of the loop join the beach trail.
  const pool={s:3960,side:210,rx:53,rz:35,water:1.65};
  const loop=Array.from({length:65},(_,i)=>{const a=i*Math.PI/32-Math.PI/2;return [pool.s+65*Math.cos(a),pool.side+47*Math.sin(a)];});
  const trails=[[[3930,62],[3934,85],[3949,99],[3965,112],[3974,130],[3968,147],loop[0]],loop,
   [loop[32],[3945,271],[3928,282],[3921,302],[3930,326],[3954,342],[3961,364],[3953,384],[3947,400]],
   // from the lake trail's head along the solar arrays to the front of the rail entrance (s 4020, side 29) and on to the truck parking (the owner, 7 Dec 2026)
   [[3930,62],[3952,58],[3978,55],[3996,50],[4008,38],[4014,25.5],[4020,24],[4032,26],[4048,34],[4064,40]]];
  function pathDistance(s,side){
   let nearest=Infinity;
   for(const path of trails)for(let i=1;i<path.length;i++){
    const [a,b]=path[i-1],[c,d]=path[i],u=c-a,v=d-b,t=Math.max(0,Math.min(1,((s-a)*u+(side-b)*v)/(u*u+v*v)));
    nearest=Math.min(nearest,Math.hypot(s-a-t*u,side-b-t*v));
   }
   return nearest;
  }
  const lakeRadius=(s,side)=>Math.hypot((s-pool.s)/pool.rx,(side-pool.side)/pool.rz);
  function height(s,side){
   const d=Math.abs(side),isle=ramp(2752,3000,s)*(1-ramp(4900,5152,s));
   const ridge=ramp(2880,3180,s)*(1-ramp(3328,3700,s))+ramp(4312,4632,s)*(1-ramp(4824,5096,s));
   const shoulders=ramp(10,76,d),back=ramp(110,240,d);
   const strata=.78+.15*Math.sin(s/83+side/33)+.07*Math.sin(s/37-side/19);
   const land=(ridge*shoulders*68+back*(48+22*Math.cos(s/130+side/86)))*strata;
   const original=-48+isle*(47.85+land)*(1-ramp(295,430,d));
   const preserve=ramp(3776,3864,s)*(1-ramp(4060,4150,s))*ramp(65,95,side);
   if(!preserve)return original;
   const forest=3.8+1.3*Math.sin(s/30+side/27)+.55*Math.cos(side/12);
   const shore=forest-(forest+46)*ramp(250,439,side);
   const r=lakeRadius(s,side),bed=-2.8+4.45*ramp(.62,1,r)+(shore-1.65)*ramp(1,1.19,r);
   return original+(bed-original)*preserve;
  }
  const dock={s:pool.s,start:163,landing:178,end:195,width:3.4,top:pool.water+1.05};
  dock.rack=at(dock.s-dock.width/2+.27,dock.landing-2);
  dock.contains=(s,side,r=0)=>Math.abs(s-dock.s)<=dock.width/2-r&&side>=dock.start-r&&side<=dock.end-r;
  dock.floor=side=>Math.max(height(dock.s,side)+.04,dock.top+(height(dock.s,dock.start)-dock.top)*(1-ramp(dock.start,dock.landing,side)));
  dock.target=(x,z,yaw)=>{
   const p=relative(x,z);
   if(!dock.contains(p.s,p.side)||p.side<dock.landing)return null;
   if(Math.cos(yaw)<-.9)return null;
   for(const offset of [0,.3,-.3,.6,-.6])for(let d=10;d>=3;d--){const tx=x+d*Math.sin(yaw+offset),tz=z+d*Math.cos(yaw+offset),q=relative(tx,tz);
    if(lakeRadius(q.s,q.side)<.98&&!dock.contains(q.s,q.side,-.4))return {x:tx,z:tz};
   }
   return null;
  };
  const lots={s0:4064,s1:4160,left:12,right:67};
  // A single row of pull-throughs separates the entry and departure aisles.
  // The bay angle is measured from the westbound road in the (station, side) plane.
  const angleToRoad=Math.PI/4,bayWidth=5,bayLength=26,pitch=bayWidth/Math.sin(angleToRoad);
  function parkingPoint(s,along=0){return at(s+along*Math.cos(angleToRoad),39.5+along*Math.sin(angleToRoad));}
  const boundaries=Array.from({length:8},(_,i)=>4082+i*pitch);
  const parking={angle:angleToRoad,width:bayWidth,length:bayLength,boundaries,point:parkingPoint};
  const destinations=[0,2000,(lots.s0+lots.s1)/2,last,inspection,end];
  /* NPC rigs stopping in the truck parking (the owner, 7 Dec 2026: "Some NPCs stop in the solar area parking spaces for a few minutes, then continue").
     One drive per bay, in (station, side): off the westbound lane, along the entry aisle (side 21), forward into the diagonal bay to its centre (park: the
     index where it waits), on through the bay to the departure aisle (side 57), west to the open end of the lot past the last bay and back onto the
     westbound lane. Both aisles flow west, as their painted arrows show. lane: the traffic lane's side (quay-highway-life.js TRAFFIC.lane). */
  function truckBays(lane=4.6){
   const ax=Math.cos(angleToRoad),ay=Math.sin(angleToRoad),half=bayLength/2,lastBay=boundaries.at(-1)+half*ax;
   return boundaries.slice(0,-1).map((b,i)=>{const c=b+pitch/2,inS=c-half*ax,outS=c+half*ax;
    const path=[[lots.s0-34,lane],[lots.s0-18,lane+5],[lots.s0-6,21],[Math.max(inS-12,lots.s0+1),21],[inS-3,23],[inS,39.5-half*ay],[c,39.5],[outS,39.5+half*ay],[outS+3,55],[Math.min(outS+12,lastBay+5),57],
     [lastBay+8,57],[lastBay+12,50],[lastBay+13,22],[lastBay+16,lane+5],[lastBay+34,lane]];
    return {id:'solar-bay-'+i,path:path.map(([s,side])=>({s,side})),park:6};});
  }
  function marker(s,forward){
   if(s<=0||s>=end||destinations.includes(s)||s%400!==0)return null;
   const target=forward?destinations.find(v=>v>s):destinations.findLast(v=>v<s);
   return {label:'NEXT LOCATION',metres:Math.abs(s-target)};
  }
  const arrays=[],buildings=[],crew=[];
  for(let row=0;row<3;row++)for(let col=0;col<8;col++)arrays.push({s:3880+col*14,side:20+row*13});
  for(const [s,side,w,d] of [[4168,49,14,18],[4200,34,11,20],[4216,64,10,14]])buildings.push({s,side,w,d});
  for(const [index,model] of [[0,'vesper-mechanic'],[3,'vesper-mechanic'],[13,'vesper-mechanic']]){
   const p=arrays[index];crew.push({s:p.s-3.6,side:p.side-3.05,model});
  }
  const box=(s,side,w,d)=>{const p=at(s,side);return {position:[p.x,1.1,p.z],size:[w,2.2,d]};};
  const solids=[...arrays.map(p=>box(p.s,p.side,9,4.4)),...buildings.map(p=>box(p.s,p.side,p.w,p.d)),...crew.map(p=>box(p.s,p.side,.65,.65))].map((v,i)=>({...v,id:'solar-site-'+i}));
  function deck(id,x,z,r=0){
   const range=ranges[id];if(!range)return false;const {s,side}=relative(x,z);
   if(s<range[0]+r||s>range[1]-r-.25)return false;
   if(id===island&&s>=3792+r&&s<=4272-r&&side>=5+r&&side<=84-r)return true;
   if(id===warehouse&&s>=inspection+46+r&&s<=end-3-r&&side>=-30+r&&side<=32-r)return true;
   return Math.abs(side)<=10-r-.25;
  }
  const footpath=(s,side,r=0)=>s>3860&&s<4050&&side>55&&side<418&&
   (pathDistance(s,side)<=3.15-r||(side>378+r&&side<410-r&&height(s,side)>-42.55&&Math.abs(s-3947)<28-r));
  const approachSky=s=>1-ramp(last+320,inspection-48,s);
  return {dock,approachSky,warehouse,inspection,trails,pool,lakeRadius,pathDistance,footpath,key:'highlands',island,sea,firstSector,ranges,last,end,stations,at,relative,height,deck,marker,lots,parking,truckBays,arrays,buildings,crew,solids,
   gates:[{s:2000,from:firstSector,to:island},{s:last,from:island,to:sea},{s:inspection,from:sea,to:warehouse}]};
 }
 if(typeof module!=='undefined'&&module.exports)module.exports=route;else root.VoidWestHighlands=route;
})(globalThis);
