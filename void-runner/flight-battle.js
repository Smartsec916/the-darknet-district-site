/* Shared encounter geometry and hostile specifications. Coordinates are relative to the ship. */
(function(root){
 'use strict';
 function terrain(){return Array.from({length:34},(_,i)=>{const major=i<10,a=i*2.39996+(i%3)*.16,r=major?105+(i%4)*38:90+(i%7)*35;return {x:Math.cos(a)*r,y:Math.sin(i*1.72)*(major?35:75),z:Math.sin(a)*r,size:major?10+(i%4)*2.5:2+(i*7%9)*.7,phase:i*1.37,major};});}
 function segmentBlocked(a,b,r,pad=0){const d={x:b.x-a.x,y:b.y-a.y,z:b.z-a.z},n=d.x*d.x+d.y*d.y+d.z*d.z||1,t=Math.max(0,Math.min(1,((r.x-a.x)*d.x+(r.y-a.y)*d.y+(r.z-a.z)*d.z)/n));return Math.hypot(a.x+d.x*t-r.x,a.y+d.y*t-r.y,a.z+d.z*t-r.z)<r.size+pad;}

 function enemy(tier,count,index,balance,kind){
  const skill=tier>=2?'elite':tier>=1?'trained':'rookie';
  const heavy=(kind==='boss'&&index===count-1)||(tier>=2&&(index===count-1||index%5===4)),interceptor=!heavy&&tier>=1&&index%3!==0;
  const className=heavy?'gunship':interceptor?'interceptor':'raider';
  const armor=(balance[skill+'Armor']+balance[className+'ArmorBonus'])*balance.enemyHull/2;
  return {heavy,interceptor,className,size:heavy?1.8:1,armor,maxArmor:armor,shield:balance.enemyShield,maxShield:balance.enemyShield};
 }
 function site(){return {rocks:terrain(),position:{x:0,y:0,z:0},boundaryTime:0};}
 function blocked(rocks,a,b,pad=0){return rocks.some(r=>r.major&&segmentBlocked(a,b,r,pad));}
 function avoid(rocks,e){for(const r of rocks){if(!r.major)continue;const dx=e.x-r.x,dy=e.y-r.y,dz=e.z-r.z,d=Math.hypot(dx,dy,dz)||1,reach=r.size+e.size*2+13;if(d<reach){const push=(reach-d)/reach*17;e.velocity.x+=dx/d*push;e.velocity.y+=dy/d*push;e.velocity.z+=dz/d*push;if(d<r.size+e.size+2){const depth=r.size+e.size+2-d;e.x+=dx/d*depth;e.y+=dy/d*depth;e.z+=dz/d*depth;}}}}
 function layout(point,index,count,basis,range,rocks){
  const p=point(index,count,basis,range);
  for(const r of rocks){if(!r.major)continue;const dx=p.x-r.x,dz=p.z-r.z,clear=r.size+18;
   if(Math.hypot(dx,p.y-r.y,dz)<clear)p.y=r.y+Math.sqrt(Math.max(0,clear*clear-dx*dx-dz*dz));}
  return p;
 }
 function impact(r){const d=Math.hypot(r.x,r.y,r.z),depth=r.size+3-d;if(!r.major||depth<=0)return null;
  return {depth,x:d?r.x/d:1,y:d?r.y/d:0,z:d?r.z/d:0};}
 function edge(s,dt){const d=Math.hypot(s.position.x,s.position.y,s.position.z);s.boundaryTime=d>700?s.boundaryTime+dt:0;
  return {warning:d>700,forfeit:(d>1050&&s.boundaryTime>8)||s.boundaryTime>18};}
 const api={enemy,site,layout,blocked,avoid,impact,edge};if(typeof module==='object'&&module.exports)module.exports=api;else root.VoidFlightBattle=api;
})(globalThis);
