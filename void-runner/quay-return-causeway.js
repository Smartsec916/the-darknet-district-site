/* Eastbound freight link across the southern basin. The gates overlap in adjoining scenes. */
(function(root){
 'use strict';
 function plan(high,lot){
  const west='quay-return-west',east='quay-return-east',origin=high.at(high.end-116,-16),finish={x:20,z:-16};
  const radius=152,bendZ=-248,mainZ=bendZ-radius,westX=origin.x+radius,eastX=finish.x-radius;
  const points=[];let length=0;
  function append(x,z){
   const prev=points.at(-1);if(prev){const ds=Math.hypot(x-prev.x,z-prev.z);if(ds<.001)return;length+=ds;}
   points.push({x,z,s:length});
  }
  append(origin.x,origin.z);append(origin.x,bendZ);
  for(let i=1;i<=96;i++){const angle=i*Math.PI/192;append(westX-radius*Math.cos(angle),bendZ-radius*Math.sin(angle));}
  const width=eastX-westX,count=Math.ceil(width/4);
  for(let i=1;i<=count;i++){
   const t=i/count,arch=Math.sin(Math.PI*t);
   append(westX+width*t,mainZ-arch*arch*(295+120*Math.cos(6*Math.PI*t)));
  }
  for(let i=1;i<=96;i++){const angle=i*Math.PI/192;append(eastX+radius*Math.sin(angle),bendZ-radius*Math.cos(angle));}
  append(finish.x,finish.z);
  function at(s,side=0){
   const distance=Math.max(0,Math.min(length,s));let lo=0,hi=points.length-1;
   while(hi-lo>1){const m=(lo+hi)>>1;if(points[m].s<=distance)lo=m;else hi=m;}
   const a=points[lo],b=points[hi],ds=b.s-a.s,dx=(b.x-a.x)/ds,dz=(b.z-a.z)/ds,u=distance-a.s;
   return {s:distance,x:a.x+dx*u+side*dz,z:a.z+dz*u-side*dx,nx:dz,nz:-dx};
  }
  const stations=[];for(let s=0;s<length;s+=8)stations.push(at(s));stations.push(at(length));
  const mid=Math.round(length/16)*8,last=Math.floor((length-72)/8)*8;
  const gates=[{key:'high-return-customs',s:72,from:high.warehouse,to:west},{key:'return-span-inspection',s:mid,from:west,to:east},
   {key:'low-return-customs',s:last,from:east,to:lot}];
  const ranges={[high.warehouse]:[0,104],[west]:[40,mid+32],[east]:[mid-32,last+32],[lot]:[last-32,length]};
  const spans={},grids={};
  for(const [id,[start,end]] of Object.entries(ranges)){
   const road=spans[id]=stations.filter(p=>p.s>=start&&p.s<=end),grid=grids[id]=new Map();
   for(let i=1;i<road.length;i++){
    const a=road[i-1],b=road[i];
    for(let x=Math.floor((Math.min(a.x,b.x)-11)/64);x<=Math.floor((Math.max(a.x,b.x)+11)/64);x++)
     for(let z=Math.floor((Math.min(a.z,b.z)-11)/64);z<=Math.floor((Math.max(a.z,b.z)+11)/64);z++){
      const key=x+','+z;if(!grid.has(key))grid.set(key,[]);grid.get(key).push([a,b]);
     }
   }
  }
  function project(id,x,z){
   const nearby=grids[id]?.get(Math.floor(x/64)+','+Math.floor(z/64));let best=null;
   for(const [a,b] of nearby||[]){
    const dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz)));
    const d=Math.hypot(x-a.x-t*dx,z-a.z-t*dz);
    if(!best||d<best.d)best={d,s:a.s+t*(b.s-a.s)};
   }
   return best;
  }
  function deck(id,x,z,r=0){const p=project(id,x,z);return !!p&&p.d<=9.75-r&&p.s>=ranges[id][0]+r&&p.s<=ranges[id][1]-r;}
  function guardPosts(id){
   if(id!==high.warehouse&&id!==west)return [];
   return [-1,1].flatMap(n=>[-4,4].map(a=>({...at(gates[0].s+a,n*8.6),yaw:n*Math.PI/2})));
  }
  function marker(s,forward){return s%400===0&&s>100&&s<last?{label:forward?'LOW QUAY':'HIGH QUAY',metres:Math.round(forward?length-s:s)}:null;}
  function sky(s){const t=Math.min(1,Math.max(0,Math.min(s,length-s)/1500));return t*t*(3-2*t);}
  return {guardPosts,west,east,origin,finish,at,length,spans,gates,deck,project,marker,sky};
 }
 if(typeof module!=='undefined'&&module.exports)module.exports=plan;else root.VoidQuayReturn=plan;
})(globalThis);
