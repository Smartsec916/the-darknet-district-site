/* NATURAL CORNERING FOR EVERY WALKING NPC (the owner, 3 Dec 2026: "NPCs frequently make abrupt 90-degree turns when following their navigation paths ... The
   movement should resemble how a real person walks around a corner rather than a character strictly following angular waypoints").
   Pure geometry: browser and Node tests (tests/npc-corner.test.cjs); no network, no DOM, no scene.

   A route in this game is a list of straight legs (npc-escort.js gridRoute, the District residents' hallway routes, hand-written stops). round() replaces each sharp
   corner with a short curve: the walker leaves the first leg a little before the corner, swings through the inside of it, and joins the second leg a little after.
   Walking the result, the heading turns a few degrees per step instead of all at once, so the body turns gradually and the walk clip never slides sideways.

   What it never does:
     - move the first or the last point (a door, a chair, a vendor's counter, an interaction spot is reached exactly as before);
     - take more than 45% of a leg (two corners on one leg never overlap, and at least a tenth of every leg stays straight: the last metre into a seat is straight);
     - pass through anything: with a `hit(x, z)` test (the caller's own collision check) every point of a curve is tested; a curve that touches something is tried
       again at half the size, and a corner with no clear curve at all is left as the sharp corner it was (the route was already known to be walkable);
     - touch a gentle bend (under `minTurn`), which already looks natural.
   It does not find routes: the navigation is unchanged. */
(function(root){
 'use strict';
 const DEFAULT={radius:.9,minTurn:.3,steps:5,share:.45,least:.12};
 const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
 /* points: [{x,z}, ...] or [[x,z], ...] (the same shape comes back). opt: {radius (metres along each leg, at most), hit(x,z) -> true when blocked, minTurn (radians),
    steps (points per curve)}. */
 function round(points,opt={}){
  if(!Array.isArray(points)||points.length<3)return points?points.slice():points;
  const o={...DEFAULT,...opt},arr=Array.isArray(points[0]),P=points.map(p=>arr?{x:p[0],z:p[1]}:{x:p.x,z:p.z}),back=p=>arr?[p.x,p.z]:{x:p.x,z:p.z};
  const out=[back(P[0])];
  for(let i=1;i<P.length-1;i++){
   const A=P[i-1],V=P[i],C=P[i+1],ax=V.x-A.x,az=V.z-A.z,cx=C.x-V.x,cz=C.z-V.z,la=Math.hypot(ax,az),lc=Math.hypot(cx,cz);
   const turn=la>1e-6&&lc>1e-6?Math.abs(wrap(Math.atan2(cx,cz)-Math.atan2(ax,az))):0;
   let d=Math.min(o.radius,la*o.share,lc*o.share),curve=null;
   if(turn>=o.minTurn&&turn<Math.PI-.05)for(;d>=o.least;d/=2){
    const S={x:V.x-ax/la*d,z:V.z-az/la*d},E={x:V.x+cx/lc*d,z:V.z+cz/lc*d},pts=[];let clear=true;
    // a quadratic curve from S to E, pulled toward the corner: it stays inside the corner's triangle, so it only ever cuts the inside of the turn
    for(let k=0;k<=o.steps+1;k++){const t=k/(o.steps+1),u=1-t,p={x:u*u*S.x+2*u*t*V.x+t*t*E.x,z:u*u*S.z+2*u*t*V.z+t*t*E.z};pts.push(p);}
    if(o.hit)for(let k=0;k<pts.length-1&&clear;k++){const p=pts[k],q=pts[k+1],n=Math.max(1,Math.ceil(Math.hypot(q.x-p.x,q.z-p.z)/.08));for(let s=0;s<=n;s++)if(o.hit(p.x+(q.x-p.x)*s/n,p.z+(q.z-p.z)*s/n)){clear=false;break;}}
    if(clear){curve=pts;break;}
   }
   if(curve)for(const p of curve)out.push(back(p));else out.push(back(V));
  }
  out.push(back(P[P.length-1]));return out;
 }
 /* The body's heading eased toward where it is going: at most `rate` of the remaining angle per second (about a third of a second to come round), never a snap. */
 function ease(yaw,target,dt,rate=7){return yaw+wrap(target-yaw)*Math.min(1,Math.max(0,dt)*rate);}
 /* The sharpest change of heading between consecutive legs of a route, in radians (for tests and checks). */
 function sharpest(points){let worst=0;const g=p=>Array.isArray(p)?p:[p.x,p.z];for(let i=1;i<points.length-1;i++){const a=g(points[i-1]),v=g(points[i]),c=g(points[i+1]);if(Math.hypot(v[0]-a[0],v[1]-a[1])<1e-6||Math.hypot(c[0]-v[0],c[1]-v[1])<1e-6)continue;worst=Math.max(worst,Math.abs(wrap(Math.atan2(c[0]-v[0],c[1]-v[1])-Math.atan2(v[0]-a[0],v[1]-a[1]))));}return worst;}
 const length=points=>{let L=0;const g=p=>Array.isArray(p)?p:[p.x,p.z];for(let i=1;i<points.length;i++){const a=g(points[i-1]),b=g(points[i]);L+=Math.hypot(b[0]-a[0],b[1]-a[1]);}return L;};
 const api={round,ease,sharpest,length,wrap,DEFAULT};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.VoidNPCCorner=api;
})(typeof globalThis!=='undefined'?globalThis:this);
