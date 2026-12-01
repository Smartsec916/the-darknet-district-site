/* Each boarding lane runs from the platform aisle to a specific carriage door.
   x is the end of the ramp at the sill; dir points from the aisle to the car. */
(function(root){
 const width=2.4;
 function lane(x,z,dir,length,rise){return {x,z,dir,length,rise,width};}
 const pad=lane(4.35,-362,1,5.4,.65),city=lane(4.35,266,1,5.4,.65),
  outbound=lane(13.65,284,-1,3.45,.65),inbound=lane(-4.3,6,-1,3,.32),east=lane(4.3,6,1,3,.32);
 const main=[pad,city,outbound];
 function height(l,x,z){
  const along=(l.x-x)*l.dir;
  return Math.abs(z-l.z)<=width/2&&along>=0&&along<=l.length?l.rise*(1-along/l.length):0;
 }
 function prompt(l){return [l.x-l.dir*.7,1.68+l.rise*(1-.7/l.length),l.z];}
 function waypoint(l,offset=0){return {x:l.x-l.dir*1.1,z:l.z+Math.max(-.65,Math.min(.65,offset))};}
 function draw(l,box,{steel,amber,dark}){
  const mid=l.x-l.dir*l.length/2,tilt=Math.atan2(l.dir*l.rise,l.length);
  const span=Math.hypot(l.length,l.rise);
  box(steel,mid,l.rise/2-.045,l.z,span,.09,width,0,tilt);
  for(const n of [-1,1]){
   const edge=l.z+n*(width/2-.065);
   box(amber,mid,l.rise/2+.025,edge,span,.035,.085,0,tilt);
   box(steel,mid,l.rise/2+.8,edge,span,.065,.06,0,tilt);
   for(const f of [.1,.5,.9])box(steel,l.x-l.dir*l.length*(1-f),l.rise*f+.4,edge,.07,.8,.07);
  }
  for(let i=1;i<=6;i++){const f=i/7;box(dark,l.x-l.dir*l.length*(1-f),l.rise*f+.021,l.z,.06,.024,width-.32,0,tilt);}
 }
 const api={pad,city,outbound,inbound,east,main,height,prompt,waypoint,draw};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.VoidBoardingRamps=api;
})(globalThis);
