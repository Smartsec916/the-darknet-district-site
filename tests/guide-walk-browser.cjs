/* Run node tests/guide-walk-browser.cjs [area ...] with Playwright Chromium installed.
   BROWSER_EXECUTABLE selects an existing Chromium. BASE_URL can select a locally served checkout.
   Each row measures a spawn-to-goal walk in each direction, on the reachable component. */
'use strict';
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const root=path.resolve(__dirname,'..');
function measure(){
 const loc=walkingLocation,q=loc.quarter,h=.25,step=3.9/60;
 const solids=loc.solids.map(s=>/^(district-door|gate-)/.test(s.id)?{...s,open:false}:s);
 const bins=new Map(),bin=(x,z)=>Math.floor(x/4)+','+Math.floor(z/4);
 for(const s of solids){const [x,,z]=s.position,[w,,d]=s.size;
  for(let i=Math.floor((x-w/2-.4)/4);i<=Math.floor((x+w/2+.4)/4);i++)for(let j=Math.floor((z-d/2-.4)/4);j<=Math.floor((z+d/2+.4)/4);j++){const k=i+','+j;if(!bins.has(k))bins.set(k,[]);bins.get(k).push(s);}}
 const collision={...loc},empty=[];
 function blocked(x,z){collision.solids=bins.get(bin(x,z))||empty;return VoidExplorer.blocked(x,z,collision);}
 const stride=65536,key=(x,z)=>x*stride+z,dirs=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]];
 const x0=walker.x,z0=walker.z,points=[[0,0]],indices=new Map([[0,0]]);
 for(let i=0;i<points.length;i++){const [x,z]=points[i];for(const [dx,dz] of dirs.slice(0,4)){const a=x+dx,b=z+dz,k=key(a,b);if(!indices.has(k)&&!blocked(x0+a*h,z0+b*h)){indices.set(k,points.length);points.push([a,b]);}}}
 const world=i=>({x:x0+h*points[i][0],z:z0+h*points[i][1]});
 const index=p=>indices.get(key(Math.round((p.x-x0)/h),Math.round((p.z-z0)/h)));
 function field(goal){const dist=new Float64Array(points.length).fill(Infinity),next=new Int32Array(points.length).fill(-1),heap=[];
  function push(i){let j=heap.length;const item=[dist[i],i];heap.push(item);while(j){const k=(j-1)>>1;if(heap[k][0]<=item[0])break;heap[j]=heap[k];j=k;}heap[j]=item;}
  dist[goal]=0;push(goal);while(heap.length){const [v,i]=heap[0],last=heap.pop();if(heap.length){let j=0;while(j*2+1<heap.length){let k=j*2+1;if(k+1<heap.length&&heap[k+1][0]<heap[k][0])k++;if(heap[k][0]>=last[0])break;heap[j]=heap[k];j=k;}heap[j]=last;}
   if(v!==dist[i])continue;const [x,z]=points[i];for(const [dx,dz] of dirs){const n=indices.get(key(x+dx,z+dz));if(n===undefined||dx&&dz&&(!indices.has(key(x+dx,z))||!indices.has(key(x,z+dz))))continue;
    const cost=v+h*Math.hypot(dx,dz);if(cost<dist[n]){dist[n]=cost;next[n]=i;push(n);}}}return {dist,next};}
 const initial=field(0);let far=0;for(let i=1;i<points.length;i++)if(initial.dist[i]>initial.dist[far])far=i;
 const stats={samples:0,wrong:0,missing:0,arrived:0,blind:0,worstDetour:0,worstMs:0,cells:points.length};
 for(const [start,end] of [[0,far],[far,0]]){const {dist,next}=end===0?initial:field(end),goal=world(end);
  const args={graph:VoidGuideRoute.graphFor(loc.id,['neochinatown','milked','corporate','temple'].includes(loc.id)?null:'station',loc),scene:loc.id,area:loc.area,quarter:q,solids,goal:{...goal,quarter:q},dt:1/60,key:'audit'};
  for(const blind of [false,true]){const f=VoidGuideRoute.follower();let p=world(start),n=start,length=0;
   for(let tick=0;tick<Math.ceil(dist[start]*2/step)+120;tick++){if(Math.hypot(goal.x-p.x,goal.z-p.z)<=2.6){if(blind){stats.blind++;stats.worstDetour=Math.max(stats.worstDetour,(length+Math.hypot(goal.x-p.x,goal.z-p.z))/dist[start]-1);}else stats.arrived++;break;}
    const t=performance.now(),r=f.update({...args,player:p});stats.worstMs=Math.max(stats.worstMs,performance.now()-t);
    if(blind){if(!r)break;const x=p.x+step*Math.sin(r.bearing),z=p.z+step*Math.cos(r.bearing);if(blocked(x,z))break;p={x,z};length+=step;continue;}
    stats.samples++;let ahead=n;while(next[ahead]>=0&&dist[n]-dist[ahead]<1.2)ahead=next[ahead];const ref=world(ahead);
    if(!r)stats.missing++;else{const dx=Math.sin(r.bearing),dz=Math.cos(r.bearing),angle=Math.atan2(ref.x-p.x,ref.z-p.z);
     if(Math.cos(angle-r.bearing)<.5){let moved=p;for(let j=1;j<=12;j++){const x=p.x+j*.1*dx,z=p.z+j*.1*dz;if(blocked(x,z))break;moved={x,z};}if((dist[index(p)]-dist[index(moved)]||0)<.35)stats.wrong++;}}
    let remain=step;while(remain>1e-8&&next[n]>=0){const dest=world(next[n]),d=Math.hypot(dest.x-p.x,dest.z-p.z);if(d<=remain){remain-=d;n=next[n];p=dest;}else{p={x:p.x+(dest.x-p.x)*remain/d,z:p.z+(dest.z-p.z)*remain/d};remain=0;}}}}}
 return stats;
}
(async()=>{const srv=http.createServer((req,res)=>{const f=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(!f.startsWith(root+path.sep)){res.writeHead(403);return res.end();}fs.readFile(f,(e,b)=>{res.writeHead(e?404:200,{'Content-Type':({'.js':'application/javascript','.mjs':'application/javascript','.html':'text/html','.json':'application/json','.css':'text/css'})[path.extname(f)]||'application/octet-stream'});res.end(e?'':b);});});
 await new Promise(r=>srv.listen(0,'127.0.0.1',r));let b;
 try{b=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE||undefined,args:['--enable-unsafe-swiftshader']});const p=await b.newPage({serviceWorkers:'block'});
 if(process.env.GUIDE_SOURCE)await p.route('**/guide-route.js*',r=>r.fulfill({path:path.resolve(process.env.GUIDE_SOURCE),contentType:'application/javascript'}));
 await p.goto((process.env.BASE_URL||'http://127.0.0.1:'+srv.address().port)+'/void-runner.html');await p.waitForFunction(()=>window.VoidStartup?.started,null,{timeout:120000});
 await p.evaluate(()=>{leaveMenu();state=C.startDistrictCampaign(C.fresh());state.story.flags.podWakePending=false;});
 for(const a of process.argv.slice(2).length?process.argv.slice(2):['district','terrace','port','oldtown','avenue','far-south','outskirts','underground','temple','corporate','milked','low-quay','low-quay-city','meridian','kepler','vesper','foundry','rusthaven','vigil','holdfast','tessaly-belt']){
  try{const context=await p.evaluate(async a=>{state.location='earth';delete state.story.flags.area;if(a==='district'||a==='terrace'){state.story.flags.area='district';state.story.flags.districtBadge=true;await enterWalking(VoidDistrictArea.KEY.interior,{silent:true});const [x,z]=VoidNeoChinatown.toWorld(0,a==='district'?40:84);Object.assign(walker,a==='terrace'?{x:89,z:-106}:{x,z});}else if(['port','oldtown','avenue','far-south','outskirts','underground'].includes(a))await enterWalking(VoidDistrictArea.KEY.street,{silent:true,quarter:a});else if(['milked','corporate','temple'].includes(a))await enterWalking(a,{silent:true});else{walkingLocation=null;walker=null;state.location=a==='low-quay-city'?'low-quay':a;VoidUniverse.visit(state);await dock();if(a==='low-quay-city')Object.assign(walker,{x:0,z:321});}if(!walker||mode!=='walking')throw Error('Walking area unavailable');return [walkingLocation.id,walkingLocation.area,walkingLocation.quarter];},a);console.log(JSON.stringify({area:a,context,...await p.evaluate(measure)}));}catch(e){console.error(a,e.message);process.exitCode=1;}}
 }finally{await b?.close();srv.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
