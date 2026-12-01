/* Coastal high-speed rail. Remote platforms load independently of the road and
   share one station cross-section, with the concourse six metres above track level. */
(function(root){
 'use strict';
 const tunnels=typeof module!=='undefined'&&module.exports?require('./quay-rail-underpass.js'):root.VoidRailUnderpass;
 const crossing=tunnels.remote;
 const ramps=typeof module!=='undefined'&&module.exports?require('./quay-boarding-ramps.js'):root.VoidBoardingRamps;
 const city='planet-low-quay',green='quay-greenhouse-rail',solar='quay-solar-rail';
 const names=['Low Quay Space Port','Low Quay','Greenhouse','Solar Panel Area'];
 const stations=[green,solar],car='quay-coastal-rail-car';
 const floor=(_,z)=>Math.min(6,Math.max(0,(-8-z)*.5));
 function walkable(x,z,r=0){
  return Math.abs(x)<=4-r&&z>=-8+r&&z<=15-r ||
   Math.abs(x)<=2.4-r&&z>=-24+r&&z<=2;
 }
 function door(id,label,x,y,z,to,spawn,yaw=0){
  return {id,label,position:[x,y,z],range:3,action:'quay-freight-door',to,spawn,yaw};
 }
 function network(north,farms,high){
  const sites=[{id:green,sector:north.sector,p:north.at(farms.arrival+210,43),y:farms.landY},
   {id:solar,sector:high.island,p:high.at(4020,29),y:0}];
  const board=(from,to,l)=>({...door('rail-'+from+'-'+to,'BOARD TO '+names[to].toUpperCase(),...ramps.prompt(l),
   to===1?city:stations[to-2],to===1?[0,1.68,285]:[0,1.68,6],to===1?Math.PI/2:Math.PI),action:'quay-coastal-board',next:names[to],boardingWaypoint:ramps.waypoint(l)});
  const cityOutbound=board(1,2,ramps.outbound);
  function surface(site){
   return door(site.id+'-entrance','ENTER HIGH-SPEED RAIL',site.p.x,site.y+1.68,site.p.z-2,site.id,[0,7.68,-23]);
  }
  function layout(id){
   const site=sites.find(s=>s.id===id),index=stations.indexOf(id)+2;
   const interactions=[door(id+'-exit','EXIT TO '+names[index].toUpperCase(),0,7.68,-23,site.sector,[site.p.x,site.y+1.68,site.p.z-5],Math.PI),
    board(index,index-1,ramps.inbound)];
   if(index===2)interactions.push(board(index,3,ramps.east));
   const lanes=index===2?[ramps.inbound,ramps.east]:[ramps.inbound];
   return {id,name:names[index]+' / High-Speed Rail',planet:id,location:'low-quay',kind:'planet',bounds:[0,0],walkable:(x,z,r)=>walkable(x,z,r)||crossing.walkable(x,z)||lanes.some(l=>Math.abs(z-l.z)<=l.width/2-r&&x*l.dir>=0&&x*l.dir<=Math.abs(l.x)-r),walkFloor:(x,z)=>crossing.height(x,z)||Math.max(floor(x,z),...lanes.map(l=>ramps.height(l,x,z))),
    spawn:[0,1.68,6],yaw:Math.PI,solids:crossing.walls,signs:[],interactions};
  }
  const carriage={id:car,name:'Coastal High-Speed Rail',planet:car,location:'low-quay',kind:'planet',bounds:[1.7,5.5],spawn:[0,1.68,-3],yaw:0,solids:[],signs:[],interactions:[]};
  return {sites,stations,car,carriage,cityOutbound,surface,layout};
 }
 function entrance(site,{box,sign,steel,concrete,amber}){
  const {x,z}=site.p;
  for(const n of [-1,1]){box(concrete,x+n*2.7,1.6,z,.35,3.2,4);box(amber,x+n*2.45,1.5,z-1.9,.08,2.9,.08);}
  box(steel,x,3.3,z,6,.35,4.6);box(steel,x,1.5,z+1.8,5.3,3,.3);
  sign('HIGH-SPEED RAIL  ↓',x,2.9,z-2.34,5.1,.8);
 }
 function platform(id,{box,sign,steel,concrete,amber,glass,dark,line,underpassFinish}){
  const index=stations.indexOf(id)+2;
  tunnels.build(crossing,box,underpassFinish,sign);
  for(const [a,b,c,d] of [crossing.landings[0],crossing.landings[2]]){
   const x=(a+b)/2,z=(c+d)/2;
   box(underpassFinish.concrete,x,-.2,z,b-a,.4,d-c);
   for(const edge of [a,b])box(underpassFinish.steel,edge,.55,z,.1,1.1,d-c);
   box(underpassFinish.wall,x,.5,c,b-a,1,.2);
   sign('PLATFORM UNDERPASS',x,1.6,c+.14,2.55,.45,Math.PI);
  }
  box(concrete,0,-.25,3.5,8,.5,23);
  for(let i=0;i<24;i++){
   const y=(24-i)*.25,z=-19.75+i*.5;
   box(concrete,0,y-.13,z,4.8,.26,.51);
   if(i%4===0)box(amber,0,y+.012,z+.18,4.6,.025,.08);
  }
  box(concrete,0,5.85,-22,4.8,.3,4);
  for(const n of [-1,1]){
   box(steel,n*2.55,5,-16,.3,10,16);
   box(concrete,n*14,2.4,3,.5,7,43);
   for(let z=-15;z<=22;z+=5){box(steel,n*13.7,2,z,.4,6,.4);box(amber,n*13.48,3.8,z,.1,.18,2.8);}
   box(amber,n*3.83,.02,3.5,.12,.04,23);
   for(const offset of [-.8,.8])box(steel,n*6.4+offset,-.72,10,.12,.24,64);
   if(n===1&&index===3)continue;
   const next=names[index+n],lane=n<0?ramps.inbound:ramps.east;
   ramps.draw(lane,box,{steel,amber,dark});
   box(dark,n*6.4,-.22,4,4.1,.7,23);
   box(steel,n*6.4,1.48,4,4,2.9,22);
   for(let z=-5;z<15;z+=2.5)box(glass,n*4.38,1.82,z,.08,.98,2);
   box(dark,n*4.34,1.35,6,.14,2.55,1.7);box(line,n*4.24,2.63,6,.08,.08,1.7);
   sign('BOARD  /  '+next.toUpperCase(),n*2.65,3.3,6,4.7,.75,n*Math.PI/2);
  }
  box(concrete,0,4.6,5,20,.5,26);
  box(concrete,0,9.9,-16,5.5,.4,17);
  for(const side of [-1,1])box(dark,side*5.75,3,16,8.5,7,.5);box(dark,0,7.5,-24.2,5,4,.4);
  sign(names[index].toUpperCase(),0,3.8,15.68,6.4,1);
  sign('STREET EXIT  ↑',0,8.2,-24,3.9,.8,Math.PI);
 }
 function carriage(next,{box,sign,steel,concrete,amber,dark,line}){
  box(dark,0,-.12,0,4.5,.24,13);box(steel,0,3.3,0,4.5,.2,13);
  for(const n of [-1,1]){
   box(steel,n*2.22,.54,0,.2,1.08,13);box(steel,n*2.22,2.88,0,.2,.75,13);
   box(line,n*1.65,3.18,0,.12,.05,12);box(dark,n*3.2,1.6,0,.25,4,30);
   for(let z=-6;z<=6;z+=2){box(steel,n*2.22,1.8,z,.22,1.6,.16);box(concrete,n*1.84,.52,z,.64,.22,1.1);}
   box(steel,0,1.65,n*6.52,4.5,3.3,.18);
  }
  sign('NEXT  /  '+next.toUpperCase(),0,2.55,6.38,3.7,.62);
 }
 const api={network,platform,entrance,carriage};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.VoidCoastalRail=api;
})(globalThis);
