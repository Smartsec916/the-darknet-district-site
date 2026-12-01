/* Cross passages use the same footprint for the slab openings, pedestrian
   collision and walking height. z increases along the ramp by dir * run. */
(function(root){
 const half=1.35,depth=5,run=21;
 function strip(x0,x1,z0,z1){return [x0,x1,Math.min(z0,z1),Math.max(z0,z1)];}
 function subtract(rect,cut){
  const [a,b,c,d]=rect,[u,v,s,t]=cut;
  const x=Math.max(a,u),X=Math.min(b,v),z=Math.max(c,s),Z=Math.min(d,t);
  if(X<=x||Z<=z)return [rect];
  return [[a,x,c,d],[X,b,c,d],[x,X,c,z],[x,X,Z,d]].filter(([a,b,c,d])=>b>a&&d>c);
 }
 function station(xs,start,dir,landingLength){
  const end=start+dir*run,mid=end+dir*half,left=xs[0]-half,right=xs.at(-1)+half;
  const holes=xs.map(x=>strip(x-half,x+half,start,end+dir*2*half));
  const tunnel=strip(left,right,end,end+dir*2*half);
  const landings=xs.map(x=>strip(x-half,x+half,start-dir*landingLength,start));
  const paths=[...holes,tunnel,...landings];
  const inside=(r,x,z)=>x>=r[0]&&x<=r[1]&&z>=r[2]&&z<=r[3];
  function height(x,z){
   if(inside(tunnel,x,z))return -depth;
   if(holes.some(r=>inside(r,x,z)))return -depth*Math.min(1,Math.max(0,(z-start)*dir/run));
   return 0;
  }
  const walls=[];
  function wall(x,z,w,d){walls.push({id:'underpass-'+start+'-'+walls.length,position:[x,0,z],size:[w,7,d]});}
  for(const x of xs)for(const n of [-1,1])wall(x+n*(half+.08),(start+end)/2,.16,run);
  wall((left+right)/2,end+dir*(2*half+.08),right-left+.32,.16);
  wall(left-.08,mid,.16,2*half);wall(right+.08,mid,.16,2*half);
  for(let i=1;i<xs.length;i++)wall((xs[i-1]+xs[i])/2,end-dir*.08,xs[i]-xs[i-1]-2*half,.16);
  return {xs,start,dir,end,mid,holes,landings,paths,tunnel,walls,height,
   walkable:(x,z)=>paths.some(r=>inside(r,x,z)),
   cut:(rect,rects)=>rects.reduce((parts,c)=>parts.flatMap(p=>subtract(p,c)),[rect])};
 }
 const pad=station([-2.9,18.4],-358,1,16),city=station([-9,17.1],277,-1,19),remote=station([-12,0,12],15,1,22);
 function build(p,box,{concrete,steel,lamp},sign){
  const [left,right]=p.tunnel;
  const tilt=p.dir*Math.atan2(depth,run),span=Math.hypot(depth,run);
  for(const x of p.xs){
   box(concrete,x,-depth/2-.12,(p.start+p.end)/2,2*half,.24,span,0,0,tilt);
   for(const n of [-1,1]){
    const edge=x+n*(half-.08);
    box(steel,edge,.87-depth/2,(p.start+p.end)/2,.07,.08,span,0,0,tilt);
    for(const f of [.06,.28,.5,.72,.94])box(steel,edge,.44-depth*f,p.start+run*f*p.dir,.075,.88,.075);
   }
   sign('TRACK UNDERPASS',x,2.15,p.start+p.dir*.2,2.55,.44,p.dir===1?0:Math.PI);
   box(steel,x+half+.08,1.1,p.start,.12,2.2,.12);
  }
  for(const w of p.walls){
   const [x,,z]=w.position,[width,,length]=w.size;
   const top=width>3?-1.95:.7;
   box(concrete,x,(top-depth)/2,z,width,depth+top,length);
   box(steel,x,top+.04,z,width+.035,.08,length+.035);
  }
  box(concrete,(left+right)/2,-depth-.14,p.mid,right-left,.28,half*2);
  for(let i=1;i<p.xs.length;i++){
   const a=p.xs[i-1]+half,b=p.xs[i]-half;
   box(concrete,(a+b)/2,-1.95,p.mid,b-a,.24,half*2);
  }
  for(let i=1;i<p.xs.length;i++){
   const a=p.xs[i-1]+half,b=p.xs[i]-half;
   for(const side of [-1,1]){
    const wallZ=p.mid+side*(half-.1);
    box(steel,(a+b)/2,-4.03,wallZ,b-a,.07,.08);
    for(let x=a+.45;x<b-.4;x+=2.2){
     box(steel,x,-3.47,wallZ,.085,2.84,.12);
     box(lamp,x,-4.76,wallZ-side*.085,.24,.06,.04);
    }
   }
  }
  for(let x=left+1;x<right-1;x+=4){
   box(steel,x,-2.85,p.mid+p.dir*(half-.1),.98,.32,.14);
   box(lamp,x,-2.84,p.mid+p.dir*(half-.2),.78,.11,.08);
  }
 }
 const api={pad,city,remote,build};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.VoidRailUnderpass=api;
})(globalThis);
