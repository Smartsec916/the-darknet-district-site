/* Isolated destination gate mount foundation. Not loaded by gameplay.
   Owns local gate solids, one actor registry and scoped source-proof admission. */
(function(root){
 'use strict';
 // Adapt the exact destination's authored layout to the isolated gate's live
 // door solids. The caller must supply a destination-specific layout resolver,
 // not the player's current walking location. This is collision only: it is
 // not ground, scene ownership, arrival publication or travel authorization.
 function createDestinationCollision({Q,layoutFor,collision,sweep}={}){
  const clearances=new WeakMap();
  const finite=Number.isFinite;
  const shape=s=>!!s&&typeof s.id==='string'&&s.id.length>0&&
   Array.isArray(s.position)&&s.position.length===3&&s.position.every(finite)&&
   Array.isArray(s.size)&&s.size.length===3&&s.size.every(finite)&&s.size[0]>0&&s.size[2]>0;
  const same=(a,b)=>shape(a)&&shape(b)&&a.id===b.id&&a.gate===b.gate&&a.door===b.door&&
   a.position.every((v,i)=>v===b.position[i])&&a.size.every((v,i)=>v===b.size[i]);
  function resolve(x,z,context){
   try{
    const q=context?.quarter,live=context?.solids;
    if(!finite(x)||!finite(z)||!Q?.valid?.(q)||Q.inQuarter(q,x,z)!==true||
     typeof layoutFor!=='function'||typeof collision!=='function'||!Array.isArray(live))return null;
    const layout=layoutFor(q),authored=Q.solids(q);
    if(layout?.area!=='street'||layout.quarter!==q||!Array.isArray(layout.bounds)||
     layout.bounds.length!==2||!layout.bounds.every(v=>finite(v)&&v>0)||
     !Array.isArray(layout.solids)||!layout.solids.every(shape)||
     !Array.isArray(authored)||!authored.length||!authored.every(shape)||
     live.length!==authored.length||!live.every(shape))return null;
    const ids=new Set(authored.map(s=>s.id)),actual=new Map(live.map(s=>[s.id,s]));
    if(ids.size!==authored.length||actual.size!==live.length)return null;
    const layoutGates=layout.solids.filter(s=>ids.has(s.id));
    if(layoutGates.length!==authored.length||new Set(layoutGates.map(s=>s.id)).size!==authored.length)return null;
    const layoutById=new Map(layoutGates.map(s=>[s.id,s]));
    for(const s of authored){
     const v=actual.get(s.id);
     if(!same(s,v)||!same(s,layoutById.get(s.id))||
      (s.door===true?typeof v.open!=='boolean':v.open===true))return null;
    }
    // Only exact gate copies are replaced; every other authored collision
    // remains, and the private door state is read anew for each bounded step.
    const location={bounds:layout.bounds,solids:[...layout.solids.filter(s=>!ids.has(s.id)),...live]};
    return location;
   }catch{return null;}
  }
  // Point clearance is also a callback boundary: the private door or authored
  // layout may change while collision is evaluated. Do not publish stale clearance.
  const check=(x,z,context)=>{
   clearances.delete(context);
   try{
    const q=context?.quarter,live=context?.solids;
    const sameRequest=()=>context?.quarter===q&&context.solids===live;
    const loc=resolve(x,z,context);
    if(!loc||!sameRequest())return true;
    const snapshot=JSON.stringify(loc);
    if(collision(x,z,loc)!==false||!sameRequest()||JSON.stringify(loc)!==snapshot)return true;
    const after=resolve(x,z,context);
    if(!after||!sameRequest()||JSON.stringify(loc)!==snapshot||JSON.stringify(after)!==snapshot)return true;
    clearances.set(context,{q,live,x,z,loc,snapshot});return false;
   }catch{return true;}
  };
  // The isolated gate must use its own live doors for the complete bounded
  // sweep, never the player's walking layout or endpoint-only checks.
  check.segment=(from,to,context)=>{
   clearances.delete(context);
   try{
    if(typeof sweep!=='function'||!from||!to||![from.x,from.z,to.x,to.z].every(finite))return true;
    const a=Object.freeze({x:from.x,z:from.z}),b=Object.freeze({x:to.x,z:to.z});
    const q=context?.quarter,live=context?.solids;
    const sameRequest=()=>context?.quarter===q&&context.solids===live&&from.x===a.x&&from.z===a.z&&to.x===b.x&&to.z===b.z;
    if(Math.hypot(b.x-a.x,b.z-a.z)>.100001||!Q.inQuarter(q,b.x,b.z))return true;
    const loc=resolve(a.x,a.z,context);
    if(!loc||!sameRequest())return true;
    const snapshot=JSON.stringify(loc);
    if(sweep(a,b,loc)!==false||!sameRequest()||JSON.stringify(loc)!==snapshot)return true;
    const after=resolve(a.x,a.z,context);
    if(!after||!Q.inQuarter(q,b.x,b.z)||!sameRequest()||JSON.stringify(loc)!==snapshot||JSON.stringify(after)!==snapshot)return true;
    clearances.set(context,{q,live,x:a.x,z:a.z,loc,snapshot});return false;
   }catch{return true;}
  };
  // Consume only the exact request's last successful collision snapshot, after
  // permission/door callbacks. Freshly resolved equal geometry is allowed.
  check.clearanceCurrent=context=>{
   const c=clearances.get(context);clearances.delete(context);
   try{
    if(!c||context.quarter!==c.q||context.solids!==c.live||JSON.stringify(c.loc)!==c.snapshot)return false;
    const current=resolve(c.x,c.z,context);
    return !!current&&context.quarter===c.q&&context.solids===c.live&&JSON.stringify(c.loc)===c.snapshot&&JSON.stringify(current)===c.snapshot;
   }catch{return false;}
  };
  return check;
 }
 // The gate and street can belong to different scenes. Capture the exact
 // builder-owned meshes once. Picking by name or material could hit a decoy.
 const liveGroundAudits=new WeakMap();
 function createDestinationGround({B,scope,gateScene,streetScene,gate,street,isCurrent,rendererSceneEvidence}={}){

  const deny=()=>null;
  try{
   if(!scope||!Object.isFrozen(scope)||typeof isCurrent!=='function'||gateScene===streetScene)return deny;
   const {from,to,lane,link}=scope,engine=gateScene.getEngine();
   // Only an audit issued by this module may admit an intentionally virtual gate.
   const privateAudit=rendererSceneEvidence===undefined?null:liveGroundAudits.get(rendererSceneEvidence);
   if(rendererSceneEvidence!==undefined&&!privateAudit)return deny;
   const laneFloor=gate.laneFloor,floors=street.streetFloors;
   if(!laneFloor||!Array.isArray(floors)||!Object.isFrozen(floors)||!floors.length||
    new Set(floors).size!==floors.length||floors.includes(laneFloor))return deny;
   const live=(mesh,scene)=>mesh.getScene()===scene&&mesh.isDisposed()===false&&
    mesh.isEnabled()===true&&Array.isArray(scene.meshes)&&scene.meshes.includes(mesh);
   const valid=()=>isCurrent(scope)===true&&gate.quarter===to&&street.quarter===to&&
    gate.laneFloor===laneFloor&&street.streetFloors===floors&&scope.from===from&&scope.to===to&&scope.lane===lane&&
    scope.link===link&&gateScene.isDisposed===false&&streetScene.isDisposed===false&&
    gateScene.getEngine()===engine&&streetScene.getEngine()===engine&&
    Array.isArray(engine.scenes)&&engine.scenes.includes(streetScene)&&
    (privateAudit?privateAudit(scope,gateScene,gate,laneFloor)===true:engine.scenes.includes(gateScene))&&
    live(laneFloor,gateScene)&&floors.every(m=>live(m,streetScene));
   return probe=>{
    try{
     const point=probe?.point,kind=probe?.kind,x=point?.x,z=point?.z;
     const sameProbe=()=>probe?.scope===scope&&probe.kind===kind&&probe.point===point&&point.x===x&&point.z===z;
     if(probe?.scope!==scope||!['lane','walk','connector','crossing'].includes(kind)||
      !Number.isFinite(x)||!Number.isFinite(z)||!valid()||!sameProbe())return null;
     const ray=new B.Ray(new B.Vector3(x,1,z),new B.Vector3(0,-1,0),2);
     let y=null;
     for(const mesh of kind==='lane'?[laneFloor]:floors){
      mesh.computeWorldMatrix(true);
      const hit=ray.intersectsMesh(mesh);
      if(!hit.hit)continue;
      const h=hit.pickedPoint?.y;
      if(hit.pickedMesh!==mesh||!Number.isFinite(h))return null;
      if(y===null||h>y)y=h;
     }
     // A ray or final ownership callback may replace the request or retire
     // either scene. The measured height belongs only to the original point.
     return valid()&&sameProbe()?y:null;
    }catch{return null;}
   };
  }catch{return deny;}
 }
 // Street-only evidence for the exact authored arrival point. Unlike the
 // dual-scene preflight, this remains usable after private gate disposal.
 // The trusted renderer must independently attest disposal, actor ownership,
 // and the current street mount; a positive height is not authorization.
 function createDestinationStreetArrivalGround({B,Q,areas,escort,scope,streetScene,street,isCurrent}={}){
  const deny=()=>null,finite=Number.isFinite;
  try{
   if(!scope||!Object.isFrozen(scope)||typeof isCurrent!=='function')return deny;
   const {from,to,lane,link}=scope;
   const routeCurrent=()=>{
    const l=Q.lane(lane),g=l&&Q.gate(l.gate);
    return !!(l&&l.kind==='foot'&&g&&!g.shut&&from!==to&&Q.valid(from)&&Q.valid(to)&&
     link==='gate:'+l.key&&Q.endOf(g,from)&&Q.beyond(g,from)?.quarter===to);
   };
   if(!routeCurrent())return deny;
   const area=escort.areaOfQuarter(to),engine=streetScene.getEngine(),floors=street.streetFloors;
   if(!Array.isArray(floors)||!Object.isFrozen(floors)||!floors.length||
    new Set(floors).size!==floors.length)return deny;
   const entry=()=>{
    const route=escort.linkById(link),p=route?.ends?.[area]?.ahead;
    if(areas.get(area)?.quarter!==to||route?.kind!=='gate'||!p||
     ![p.x,p.z,p.yaw].every(finite)||!areas.check(p,area).ok||areas.areaOf(p,area)!==area)return null;
    const y=areas.groundY(p,area);
    return finite(y)?{x:p.x,z:p.z,yaw:p.yaw,y}:null;
   };
   const target=entry();
   if(!target)return deny;
   const live=m=>m.getScene()===streetScene&&m.isDisposed()===false&&
    m.isEnabled()===true&&streetScene.meshes.includes(m);
   const valid=()=>{
    if(isCurrent(scope)!==true||!routeCurrent()||street.quarter!==to||street.streetFloors!==floors||
     streetScene.isDisposed!==false||streetScene.getEngine()!==engine||
     !Array.isArray(engine.scenes)||!engine.scenes.includes(streetScene)||!floors.every(live))return false;
    const p=entry();
    // Recheck physical scene evidence after the final owner callback.
     return !!p&&['x','z','yaw','y'].every(k=>p[k]===target[k])&&isCurrent(scope)===true&&routeCurrent()&&
      street.quarter===to&&street.streetFloors===floors&&streetScene.isDisposed===false&&
      streetScene.getEngine()===engine&&Array.isArray(engine.scenes)&&
      engine.scenes.includes(streetScene)&&floors.every(live);
   };
   const atTarget=p=>p?.scope===scope&&p.point?.x===target.x&&p.point?.z===target.z;
   return probe=>{
    try{
     if(!atTarget(probe)||!valid()||!atTarget(probe))return null;
     const ray=new B.Ray(new B.Vector3(target.x,1,target.z),new B.Vector3(0,-1,0),2);
     let y=null;
     for(const mesh of floors){
      mesh.computeWorldMatrix(true);
      const hit=ray.intersectsMesh(mesh);
      if(!hit.hit)continue;
      const h=hit.pickedPoint?.y;
      if(hit.pickedMesh!==mesh||!finite(h))return null;
      if(y===null||h>y)y=h;
     }
     return finite(y)&&Math.abs(y-target.y)<=.03&&valid()&&atTarget(probe)?y:null;
    }catch{return null;}
   };
  }catch{return deny;}
 }
 // Geometry preflight for a canonical gate arrival. This is not ownership,
 // renderer authorization, or movement. The renderer must attest real ground
 // and recheck the exact actor, door and scene during every actual step.
 const approachPlans=new WeakMap(),activeApproachSteps=new WeakMap();
 function createDestinationApproach({Q,areas,escort,blocked,groundAt,crossingClear}={}){
  const finite=Number.isFinite,eps=1e-6;
  const inside=(p,r)=>p.x>=r[0]-eps&&p.x<=r[1]+eps&&p.z>=r[2]-eps&&p.z<=r[3]+eps;
  const rect=(p,r,m=0)=>p.x>=r.x0-m&&p.x<=r.x1+m&&p.z>=r.z0-m&&p.z<=r.z1+m;
  return (scope,solids)=>{
   try{
    if(!scope||typeof blocked!=='function'||typeof groundAt!=='function'||!Array.isArray(solids))return null;
    const {from,to,lane,link}=scope,l=Q.lane(lane),g=l&&Q.gate(l.gate);
    if(!l||l.kind!=='foot'||!g||g.shut||from===to||!Q.valid(from)||!Q.valid(to)||
     link!=='gate:'+l.key||!Q.endOf(g,from)||Q.beyond(g,from)?.quarter!==to)return null;
    const end=Q.endOf(g,to),door=l.doors?.[end],axis=g.axis,sign=end==='lo'?-1:1;
    if(!door||!['lo','hi'].includes(end)||!['x','z'].includes(axis))return null;
    const area=escort.areaOfQuarter(to),a=areas.get(area),route=escort.linkById(link),entry=route?.ends?.[area]?.ahead;
    if(a?.quarter!==to||route?.kind!=='gate'||!entry||![entry.x,entry.z,entry.yaw].every(finite)||
     !areas.check(entry,area).ok||areas.areaOf(entry,area)!==area||!finite(areas.groundY(entry,area)))return null;
    const mid={x:l.mid[0],z:l.mid[1]};
    // F1 opens onto the blind end of the access road. Clear the jamb on
    // centre, cross perpendicular to the kerb, then follow the south pavement.
    // This transit-only crossing needs live traffic clearance, even in preflight.
    const freight=lane==='freight-entry:foot'&&to==='oldtown';
    if(freight&&(from!=='industrial'||end!=='hi'||mid.x!==9||mid.z!==-118.5||
     l.rect[1]!==13||entry.x!==15.1||entry.z!==-119.7||typeof crossingClear!=='function'))return null;
    const points=[mid];
    for(const target of freight?[{x:14.2,z:mid.z},{x:14.2,z:entry.z},entry]:[entry]){
     const start=points[points.length-1],dx=target.x-start.x,dz=target.z-start.z;
     const n=Math.ceil(Math.hypot(dx,dz)/.1);
     if(!Number.isSafeInteger(n)||n<1||points.length+n>161)return null;
     for(let i=1;i<=n;i++)points.push(i===n?{x:target.x,z:target.z}:{x:start.x+dx*i/n,z:start.z+dz*i/n});
    }
    const other=axis==='x'?'z':'x',edge=axis==='x'?l.rect[end==='lo'?0:1]:l.rect[end==='lo'?2:3];
    // Bind every sampled segment to the same canonical topology and entry.
    // A callback may close a gate, replace its lane or revise the authored entry.
    const routeShape=()=>JSON.stringify([l.key,l.gate,l.kind,l.mid,l.rect,g.axis,end,door.id,door.x,door.z,entry.x,entry.z,entry.yaw,areas.groundY(entry,area)]);
    const plannedShape=routeShape();
    const routeCurrent=()=>{
     const liveLane=Q.lane(lane),liveGate=liveLane&&Q.gate(liveLane.gate);
     if(liveLane!==l||liveGate!==g||g.shut||l.kind!=='foot'||link!=='gate:'+l.key||
      !Q.valid(from)||!Q.valid(to)||!Q.endOf(g,from)||Q.beyond(g,from)?.quarter!==to||
      Q.endOf(g,to)!==end||l.doors?.[end]!==door||escort.areaOfQuarter(to)!==area||
      areas.get(area)!==a||a.quarter!==to)return false;
     const liveRoute=escort.linkById(link),liveEntry=liveRoute?.ends?.[area]?.ahead;
     return liveRoute?.kind==='gate'&&liveEntry?.x===entry.x&&liveEntry?.z===entry.z&&liveEntry?.yaw===entry.yaw&&
      areas.check(entry,area).ok&&areas.areaOf(entry,area)===area&&routeShape()===plannedShape;
    };
    const context={quarter:to,solids},open=()=>scope.from===from&&scope.to===to&&scope.lane===lane&&scope.link===link&&
     routeCurrent()&&solids.filter(s=>s.id===door.id).length===1&&solids.find(s=>s.id===door.id).open===true;
    const classify=p=>{
     if(!p||![p.x,p.z].every(finite))return null;
     let kind='lane',expected=.035;
     if(!inside(p,l.rect)){
      const c=areas.check(p,area);
      if(c.ok&&c.area===area){kind='walk';expected=areas.groundY(p,area);if(!finite(expected))return null;}
      else{
       // Only the narrow centre-line gap between this foot lane and its
       // authored pavement may be considered. Never relax ordinary spot rules.
       const d=(p[axis]-edge)*sign;
       if(!a.floors.some(f=>rect(p,f))||a.no.some(f=>rect(p,f))||
        a.obstacles.some(o=>inside(p,[o[0]-.3,o[1]+.3,o[2]-.3,o[3]+.3]))||
        a.posts.some(([x,z])=>Math.hypot(p.x-x,p.z-z)<.7))return null;
       if(freight){
        if(c.area!==area||!['road','blocked'].includes(c.kind)||p.x<=13||p.x>14.2||
         (p.z!==mid.z&&p.x!==14.2)||p.z<=entry.z||p.z>mid.z)return null;
        kind='crossing';expected=p.z<=-119.5 ? .18 : 0;
       }else{
        if(c.kind!=='blocked'||d<0||d>.4+eps||Math.abs(p[other]-door[other])>eps||
         a.roads.some(f=>rect(p,f)))return null;
        kind='connector';expected=null;
       }
      }
     }
     return {kind,expected};
    };
    const samples=[],crossings=[];
    let crossingProbe=null;
    // A plan is only a preflight snapshot, never a reservation. Recheck traffic
    // across external callbacks and after reaching pavement; actual movement
    // must independently attest current traffic, ground and actor ownership.
    const trafficCurrent=()=>!crossingProbe||(crossingClear(crossingProbe)===true&&open());
    for(const p of points){
     Object.freeze(p);
     if(!open()||blocked(p.x,p.z,context)!==false||!open())return null;
     const surface=classify(p);
     if(!surface)return null;
     const {kind,expected}=surface;
     const probe=Object.freeze({scope,point:p,kind,expected});
     if(kind==='crossing'){crossingProbe=probe;crossings.push(probe);}
     if(!trafficCurrent())return null;
     const y=groundAt(probe);
     if(!finite(y)||(expected!==null&&Math.abs(y-expected)>.03)||
      (samples.length&&Math.abs(y-samples[samples.length-1].y)>.2)||
      !open()||!trafficCurrent()||blocked(p.x,p.z,context)!==false||!open()||!trafficCurrent())return null;
     samples.push(Object.freeze({...p,y,kind}));
    }
    // A spatial clearance provider may revoke an earlier road sample while
    // leaving the last one clear. Check the whole crossing before returning.
    for(const probe of crossings)if(crossingClear(probe)!==true||!open())return null;
    const plan=Object.freeze({entry:Object.freeze({x:entry.x,z:entry.z,yaw:entry.yaw}),samples:Object.freeze(samples)});
    approachPlans.set(plan,Object.freeze({scope,routeCurrent,classify}));return plan;
   }catch{return null;}
  };
 }
 // Physical ground sampling for the exact active bounded step. Classify each
 // position by its authored surface, not the next sample's class: a partial
 // step toward pavement can still be on the lane floor. This helper does not
 // establish collision clearance, traffic authority, or movement permission.
 function createDestinationApproachStepGround({scope,plan,actor,groundAt,isCurrent}={}){
  const issued=approachPlans.get(plan),finite=Number.isFinite;
  if(!scope||issued?.scope!==scope||!Object.isFrozen(scope)||!actor||
   typeof groundAt!=='function'||typeof isCurrent!=='function')return ()=>null;
  let busy=false;
  return request=>{
   if(busy||!request||activeApproachSteps.get(request)!==plan||
    request.scope!==scope||request.actor!==actor)return null;
   busy=true;
   try{
    const current=()=>activeApproachSteps.get(request)===plan&&
     isCurrent(scope,actor)===true&&issued.routeCurrent()===true;
    const {from,point,fromSample:a,toSample:b}=request;
    if(!current())return null;
    const points=[from,Object.freeze({x:(from.x+point.x)/2,z:(from.z+point.z)/2}),point];
    let prior=from.y;
    for(let i=0;i<points.length;i++){
     const p=points[i],surface=issued.classify(p);
     if(!surface||!current())return null;
     const query=Object.freeze({scope,point:p,kind:surface.kind,expected:surface.expected});
     const y=groundAt(query),after=issued.classify(p);
     if(!finite(y)||!after||after.kind!==surface.kind||after.expected!==surface.expected||
      (surface.expected!==null&&Math.abs(y-surface.expected)>.03)||
      y<Math.min(a.y,b.y)-.03||y>Math.max(a.y,b.y)+.03||
      Math.abs(y-prior)>(i===0?.03:.2)||!current())return null;
     prior=y;
    }
    // A write-bound probe must independently agree with the exact height
    // already chosen by the cursor. It cannot authorize a different target.
    if(request.target&&Math.abs(prior-request.target.y)>1e-6)return null;
    return current()?prior:null;
   }catch{return null;}finally{busy=false;}
  };
 }
 // Opt-in, bounded movement adapter for an exact preflight plan. It does
 // not issue arrival receipts, reserve traffic, or authorize a renderer mount.
 // The trusted renderer owns actual ground/collision/traffic validation and
 // the synchronous, exact-actor move. Never use the plan alone as live proof.
 function createDestinationApproachCursor({scope,plan,actor,observe,isCurrent,validateStep,move}={}){
  const finite=Number.isFinite,eps=1e-6;
  const issued=approachPlans.get(plan);
  if(!scope||!Object.isFrozen(scope)||issued?.scope!==scope||
   !actor||typeof actor!=='object'||[observe,isCurrent,validateStep,move].some(f=>typeof f!=='function'))return null;
  const samples=plan.samples;
  let index=0,last=Object.freeze({x:samples[0].x,y:samples[0].y,z:samples[0].z}),busy=false,invalid=false;
  const same=(p,q)=>p?.identity===actor&&[p.x,p.y,p.z].every(finite)&&
   Math.abs(p.x-q.x)<=eps&&Math.abs(p.y-q.y)<=eps&&Math.abs(p.z-q.z)<=eps;
  function currentAt(point){
   // The preflight is bound to the authored route, not merely the actor.
   // Structural route revocation is terminal; temporary live door/traffic
   // waits remain the responsibility of validateStep and the renderer.
   try{return isCurrent(scope,actor)===true&&issued.routeCurrent()===true&&same(observe(),point)&&
    isCurrent(scope,actor)===true&&issued.routeCurrent()===true&&same(observe(),point)&&
    isCurrent(scope,actor)===true&&issued.routeCurrent()===true;}
   catch{return false;}
  }
  if(!currentAt(last))return null;
  function advance(dt,speed){
   if(busy||invalid||index===samples.length-1||!finite(dt)||dt<=0||!finite(speed)||speed<=0)return null;
   busy=true;
   try{
    if(!currentAt(last)){invalid=true;return null;}
    const a=samples[index],b=samples[index+1],dx=b.x-last.x,dz=b.z-last.z,dist=Math.hypot(dx,dz);
    const budget=Math.min(.1,Math.min(dt,.08)*Math.min(speed,2));
    if(!(dist>0)||!(budget>0)){invalid=true;return null;}
    const reaches=dist<=budget,step=Math.min(dist,budget);
    const point=Object.freeze(reaches?{x:b.x,z:b.z}:{x:last.x+dx/dist*step,z:last.z+dz/dist*step});
    // Include both sample classes at a boundary. The renderer must validate
    // the whole segment, not just its endpoint, especially at a road/kerb.
    const request=Object.freeze({scope,actor,from:last,point,fromSample:a,toSample:b});
    let y;
    activeApproachSteps.set(request,plan);
    try{y=validateStep(request);}finally{activeApproachSteps.delete(request);}
    if(!currentAt(last)){invalid=true;return null;}
    if(!finite(y)||Math.abs(y-last.y)>.2||
     y<Math.min(a.y,b.y)-.03||y>Math.max(a.y,b.y)+.03||
     (reaches&&Math.abs(y-b.y)>.03))return null;
    const target=Object.freeze({x:point.x,y,z:point.z});
    const transaction=Object.freeze({...request,target});
    // A refused or ambiguous write cannot be retried as though nothing moved.
    // Expose only this exact synchronous write transaction to the physical
    // ground probe, never a retained validation request or copied object.
    let moved;
    activeApproachSteps.set(transaction,plan);
    try{moved=move(transaction);}finally{activeApproachSteps.delete(transaction);}
    if(moved!==true||!currentAt(target)){invalid=true;return null;}
    last=target;if(reaches)index++;
    return last;
   }catch{invalid=true;return null;}finally{busy=false;}
  }
  function arrived(){
   if(busy||invalid||index!==samples.length-1)return false;
   busy=true;
   try{if(!currentAt(last)){invalid=true;return false;}return true;}
   finally{busy=false;}
  }
  return Object.freeze({advance,arrived,status:()=>invalid?'invalid':index===samples.length-1?'at-end':'moving'});
 }
 // Opt-in physical actor bridge. Only a trusted renderer may provide the
 // live mount, gate observation, ground, traffic and scoped swept collision.
 // This is not an admission grant or a settlement/arrival receipt.
 function createDestinationApproachActor({scope,plan,actor,observe,isCurrent,groundAt,trafficClear,blocked,solids}={}){
  try{
   if(!scope||!actor||![observe,isCurrent,groundAt,trafficClear,blocked].every(f=>typeof f==='function')||
    !Array.isArray(solids)||typeof blocked.segment!=='function'||typeof blocked.clearanceCurrent!=='function')return null;
   const scene=actor.getScene(),parent=actor.parent,position=actor.position,write=position?.copyFromFloats;
   const sweep=blocked.segment,clearance=blocked.clearanceCurrent,finite=Number.isFinite,eps=1e-6;
   if(!scene||scene===scope.sourceScene||!parent||typeof write!=='function')return null;
   const intact=()=>actor.getScene()===scene&&scene.isDisposed===false&&actor.parent===parent&&
    parent.getScene()===scene&&actor.isDisposed()===false&&actor.isEnabled()===true&&
    actor.position===position&&position.copyFromFloats===write&&blocked.segment===sweep&&blocked.clearanceCurrent===clearance;
   const current=(s,a)=>s===scope&&a===actor&&intact()&&isCurrent(s,a)===true&&intact();
   const matches=p=>[position.x,position.y,position.z,p?.x,p?.y,p?.z].every(finite)&&
    Math.abs(position.x-p.x)<=eps&&Math.abs(position.y-p.y)<=eps&&Math.abs(position.z-p.z)<=eps;
   const snapshot=()=>{
    if(!intact())return null;
    const p=observe();
    if(p?.identity!==actor||p.quarter!==scope.to||![p.x,p.z,position.y].every(finite))return null;
    const result={identity:actor,x:p.x,y:position.y,z:p.z};
    return intact()&&matches(result)?Object.freeze(result):null;
   };
   const ground=createDestinationApproachStepGround({scope,plan,actor,groundAt,isCurrent:current});
   const permitted=t=>current(scope,actor)&&trafficClear(t)===true&&current(scope,actor);
   return createDestinationApproachCursor({scope,plan,actor,observe:snapshot,isCurrent:current,
    validateStep:r=>{
     if(!permitted(r))return null;
     const y=ground(r);
     if(!finite(y)||!permitted(r)||!matches(r.from))return null;
     const context={quarter:scope.to,solids};
     return sweep(r.from,r.point,context)===false&&clearance(context)===true&&intact()?y:null;
    },
    move:t=>{
     // Fresh physical evidence at the actual node write, not a saved
     // validation result. The renderer collision provider must itself guard
     // the exact mount and authored geometry during its final attestation.
     if(!permitted(t)||ground(t)!==t.target.y||!permitted(t)||!matches(t.from))return false;
     const context={quarter:scope.to,solids},solidState=JSON.stringify(solids);
     if(sweep(t.from,t.point,context)!==false||!current(scope,actor)||!matches(t.from)||
      JSON.stringify(solids)!==solidState||clearance(context)!==true||!permitted(t)||!intact()||
      !matches(t.from)||JSON.stringify(solids)!==solidState)return false;
     write.call(position,t.target.x,t.target.y,t.target.z);
     return intact()&&matches(t.target);
    }
   });
  }catch{return null;}
 }
 function createDestinationMount({Q,buildGate,makeScene,isCurrent,isOwnerCurrent,blocked,consumeSourceEvidence,reserveDestination,confirmDisposed,confirmRetirement,resolvePreparation,captureGateCleanup,registerDisposalEvidence,prepareDestinationGeometry,prepareCanonicalApproach}){
  if(!Q||typeof buildGate!=='function'||typeof makeScene!=='function'||typeof isCurrent!=='function')throw new TypeError('Missing destination mount dependencies');
  if(prepareCanonicalApproach!==undefined&&typeof prepareCanonicalApproach!=='function')throw new TypeError('Invalid canonical approach provider');
  let slot=null;const usedSourceProofs=new WeakSet();
  const object=v=>!!v&&typeof v==='object';
  function route(s){
   try{
    if(!s||!['account','actor','link','lane'].every(k=>typeof s[k]==='string'&&s[k].trim())||
     !object(s.session)||!object(s.sourceScene)||!object(s.sourceIdentity)||
     !Number.isSafeInteger(s.generation)||s.generation<1||!Number.isSafeInteger(s.leg)||s.leg<0||
     !Q.valid(s.from)||!Q.valid(s.to)||s.from===s.to)return false;
    const l=Q.lane(s.lane),g=l&&Q.gate(l.gate);
    return !!(l?.kind==='foot'&&g&&!g.shut&&Q.endOf(g,s.from)&&Q.beyond(g,s.from)?.quarter===s.to);
   }catch{return false;}
  }
  function allowed(s){try{return isCurrent(s)===true;}catch{return false;}}
  function close(rec){
   if(rec.cleaning||rec.recovering)return false;
   if(rec.closed&&!rec.closePending)return rec.cleanupOK;
   if(rec.retirement)return false;
   rec.closed=true;rec.cleaning=true;rec.people.clear();rec.cleanupOK=false;
   // A reentrant close must not acknowledge cleanup that is still in progress.
   // If the isolated scene cannot be confirmed disposed, quarantine this slot.
   // A fresh factory requires explicit external recovery; do not spawn a duplicate.
   let gateOK=true,sceneOK=true;
   // Private gate preparation may wait for Babylon's deferred observer removal.
   // The closed handle stays inert and the original slot remains reserved.
   // Never capture history or dispose the scene while removal is pending.
   if(typeof rec.gate?.prepareClose==='function'){
    let phase='failed';
    try{phase=rec.gate.prepareClose();}catch{}
    if(phase==='pending'){rec.closePending=true;rec.cleaning=false;return false;}
    if(phase!=='ready')gateOK=false;
   }
   rec.closePending=false;
   try{if(rec.gate?.dispose()===false)gateOK=false;}catch{gateOK=false;}
   // Capture the exact gate result while its isolated scene still exists.
   if(rec.resources&&captureGateCleanup!==undefined){
    try{if(captureGateCleanup(Object.freeze({scope:rec.scope,resources:rec.resources,gate:rec.gate,gateAttempted:rec.gateAttempted,gateOK}))!==true)gateOK=false;}catch{gateOK=false;}
   }
   try{if(rec.resources?.dispose()===false)sceneOK=false;}catch{sceneOK=false;}
   // If the trusted scene factory threw or returned invalid resources, there
   // is no disposal confirmation. Hold admission until explicit recovery.
   if(rec.releaseReservation){
    if(rec.factoryStarted&&!rec.resources)sceneOK=false;
    // Successful dispose calls are not proof that external gate resources are gone.
    if(sceneOK&&gateOK&&rec.factoryStarted&&typeof confirmDisposed==='function'){
     try{sceneOK=confirmDisposed(Object.freeze({scope:rec.scope,resources:rec.resources,gate:rec.gate,factoryStarted:true}))===true;}catch{sceneOK=false;}
    }
    if(sceneOK&&gateOK){try{if(rec.releaseReservation()!==true)sceneOK=false;}catch{sceneOK=false;}}
    else sceneOK=false;
   }
   rec.cleanupOK=gateOK&&sceneOK;rec.cleaning=false;
   if(slot===rec&&sceneOK)slot=null;
   return rec.cleanupOK;
  }
  function ownerAllowed(rec,owner){
   if(rec.checkingOwner||typeof isOwnerCurrent!=='function')return false;
   rec.checkingOwner=true;
   try{return isOwnerCurrent(owner)===true&&rec.node===owner.identity&&
    rec.node.getScene?.()===rec.resources.scene&&rec.node.isDisposed?.()!==true&&rec.node.isEnabled?.()===true;}
   catch{return false;}finally{rec.checkingOwner=false;}
  }
  function live(rec){
   if(rec.closed||slot!==rec||rec.checkingOwner||rec.retirement)return false;
   const ok=rec.owner?ownerAllowed(rec,rec.owner):allowed(rec.scope);
   if(!ok){close(rec);return false;}
   return !rec.closed&&slot===rec;
  }
  function open(request){
   if(slot||!route(request))return null;
   const scope=Object.freeze(Object.fromEntries(['account','session','actor','generation','leg','link','lane','from','to','sourceScene','sourceIdentity','sourceController','sourceLease'].map(k=>[k,request[k]])));
   const rec={scope,people:new Map(),closed:false,closePending:false,cleanupOK:true,gate:null,resources:null,node:null,owner:null,checkingOwner:false,releaseReservation:null,factoryStarted:false,gateAttempted:false};
   slot=rec;
   try{
    if(!allowed(scope))throw new Error('Stale destination scope');
    if(reserveDestination!==undefined){
     if(typeof reserveDestination!=='function')throw new Error('Invalid destination admission');
     const release=reserveDestination(scope);
     if(typeof release!=='function')throw new Error('Destination reservation refused');
     rec.releaseReservation=release;
     if(!allowed(scope))throw new Error('Stale destination scope after reservation');
    }
    rec.factoryStarted=true;
    const resources=makeScene(scope);
    // A trusted factory must clean up its own invalid return; never dispose a source scene.
    if(!resources||!object(resources.scene)||resources.scene===scope.sourceScene||
     resources.parent?.getScene?.()!==resources.scene||typeof resources.dispose!=='function')throw new Error('Non-isolated destination scene');
    rec.resources=resources;
    if(!allowed(scope))throw new Error('Stale destination scope');
    const solids=Q.solids(scope.to).map(s=>({...s,position:[...s.position],size:[...s.size]}));
    if(!solids.length||new Set(solids.map(s=>s.id)).size!==solids.length)throw new Error('Invalid destination solids');
    rec.gateAttempted=true;
    const gate=buildGate({B:resources.B,scene:resources.scene,parent:resources.parent,quality:resources.quality,quarter:scope.to,
     actorPeople:()=>rec.people,isolatedGuardModels:true,...(resources.isolatedHumanGuardModels===true?{isolatedHumanGuardModels:true}:{}),guardModelProvider:resources.guardModelProvider,doorContext:{solids:()=>solids,traffic:()=>({walker:null,riding:false}),initialSecured:()=>true}});
    rec.gate=gate;
    if(!gate||typeof gate.dispose!=='function'||typeof gate.tick!=='function'||typeof gate.actorPosition!=='function'||gate.quarter!==scope.to||!allowed(scope))throw new Error('Invalid destination gate mount');
    if(registerDisposalEvidence!==undefined){
     if(typeof registerDisposalEvidence!=='function'||registerDisposalEvidence(Object.freeze({scope,resources,gate,factoryStarted:true}))!==true||!allowed(scope)||resources.scene.isDisposed!==false)
      throw new Error('Unconfirmed destination disposal registration');
    }
    // Retain and register the exact private scene and gate before fallible
    // geometry construction. This is not movement authorization.
    if(prepareDestinationGeometry!==undefined){
     if(typeof registerDisposalEvidence!=='function'||typeof prepareDestinationGeometry!=='function'||
      prepareDestinationGeometry(Object.freeze({scope,resources,gate,factoryStarted:true}))!==true||!allowed(scope)||resources.scene.isDisposed!==false)
      throw Error('Unconfirmed private destination geometry');
    }
    const usable=node=>{try{return object(node)&&node!==scope.sourceIdentity&&node.getScene?.()===resources.scene&&node.isDisposed?.()!==true&&node.isEnabled?.()===true;}catch{return false;}};
    // A trusted driver must own source proof. Admission releases only the
    // isolated exit; it never commits a crossing or changes the player scene.
    const lane=Q.lane(scope.lane),layout=Q.gate(lane.gate),end=Q.endOf(layout,scope.to);
    const exit=lane.doors?.[end],axis=layout.axis,sign=end==='lo'?-1:1;
    const goal=exit&&{x:exit.x+(axis==='x'?sign*1.1:0),z:exit.z+(axis==='z'?sign*1.1:0)};
    const eps=.0001,near=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)<=eps;
    let attaching=false,preparing=false,preparationAttempted=false,movement=null,invalidMotion=false,stepping=false,authorized=false,authorizationAttempted=false,authorizing=false;
    let observing=false;
    function observe(){
     if(observing)return null;
     observing=true;
     try{
      const node=rec.node;
      if(!live(rec)||!usable(node))return null;
      const p=gate.actorPosition(scope.actor);
      if(!p)return null;
      const snapshot={x:p.x,z:p.z,quarter:p.quarter,identity:p.identity};
      // Node accessors can close or invalidate the scene, even during the final
      // usability check. Validate the captured identity and scope afterwards.
      if(snapshot.identity!==node||snapshot.quarter!==scope.to||
       !Number.isFinite(snapshot.x)||!Number.isFinite(snapshot.z)||
       !usable(node)||!live(rec)||rec.node!==node)return null;
      return Object.freeze(snapshot);
     }catch{close(rec);return null;}finally{observing=false;}
    }
    function checkedPosition(){
     const p=observe();
     if(!p||!movement||!near(p,movement.last)){invalidMotion=true;return null;}
     return p;
    }
    function exitOpen(){
     if(!exit||gate.doors?.secured!==false||!Array.isArray(gate.doors.list))return false;
     const sensors=gate.doors.list.filter(s=>s?.id===exit.id),matches=solids.filter(s=>s.id===exit.id);
     return sensors.length===1&&matches.length===1&&sensors[0].can===true&&Number.isFinite(sensors[0].open)&&sensors[0].open>=.8&&matches[0].open===true;
    }
    function authorizeExit(proof){
     if(authorizationAttempted||authorizing)return false;
     authorizing=true;
     try{
      if(!live(rec)||invalidMotion||!movement||!goal||typeof consumeSourceEvidence!=='function'||!object(proof)||usedSourceProofs.has(proof))return false;
      if(!object(scope.sourceController)||!object(scope.sourceLease)||
       !['actor','lane','from','to','sourceIdentity','sourceController','sourceLease'].every(k=>proof[k]===scope[k])||
       !['account','session','generation','leg','link'].every(k=>proof.sourceScope?.[k]===scope[k])||
       !Number.isFinite(proof.completedAt)||!Number.isFinite(proof.scanStartedAt)||proof.completedAt-proof.scanStartedAt<1500)return false;
      if(!checkedPosition()||gate.doors?.secured!==true||gate.doors.closed?.()!==true||gate.actorOwnsLane?.(scope.actor,rec.node,scope.lane)!==true)return false;
      // Mark before the callback: even reentrant or failed transfers cannot replay.
      authorizationAttempted=true;usedSourceProofs.add(proof);
      if(consumeSourceEvidence(scope,proof)!==proof||!checkedPosition()||gate.doors.secured!==true||gate.doors.closed()!==true||gate.actorOwnsLane(scope.actor,rec.node,scope.lane)!==true){close(rec);return false;}
      gate.doors.secure(false);
      if(!live(rec)||gate.doors.secured!==false||gate.doors.release(exit.id,6)!==true||!checkedPosition()){close(rec);return false;}
      authorized=true;return true;
     }catch{close(rec);return false;}finally{authorizing=false;}
    }
    // The opt-in path uses the real bounded physical actor bridge. Its provider
    // receives the exact private scope, actor, gate, and mutable door solids.
    // A denied/unavailable preflight never falls back to the short exit.
    function stepCanonical(dt,speed,mayStep){
     const state=movement.canonical,node=rec.node;
     state.permission=mayStep;
     if(!mayStep()||!checkedPosition())return null;
     if(!state.cursor){
      if(!exitOpen())return null;
      const supplied=prepareCanonicalApproach(Object.freeze({scope,actor:node,resources,gate,solids}));
      if(!checkedPosition()||!mayStep()||!exitOpen())return null;
      if(supplied==null)return null;
      if(typeof supplied.arrivalCurrent!=='function'){invalidMotion=true;return null;}
      const {plan,groundAt,trafficClear,arrivalCurrent}=supplied;
      const current=(s,a)=>s===scope&&a===node&&rec.node===node&&!rec.owner&&authorized&&!invalidMotion&&
       live(rec)&&state.permission()===true&&live(rec)&&rec.node===node;
      const cursor=createDestinationApproachActor({scope,plan,actor:node,observe,isCurrent:current,groundAt,trafficClear,blocked,solids});
      if(!cursor){invalidMotion=true;return null;}
      Object.assign(state,{cursor,plan,arrivalCurrent});
     }
     const step=state.cursor.advance(dt,speed);
     if(state.cursor.status()==='invalid'){invalidMotion=true;return null;}
     if(!step)return null;
     const p=observe();
     if(!p||!near(p,step)||node.position.y!==step.y){invalidMotion=true;return null;}
     movement.last=p;movement.arrived=state.cursor.status()==='at-end';
     return p;
    }
    function observeArrival(){
     if(rec.owner||!authorized||invalidMotion||!movement?.arrived)return null;
     const state=movement.canonical;
     if(!state){const p=checkedPosition();return p&&near(p,goal)?p:null;}
     if(!state.cursor?.arrived())return null;
     const node=rec.node,p=checkedPosition(),y=node?.position?.y;
     if(!p||!near(p,state.plan.entry)||!Number.isFinite(y))return null;
     const evidence=Object.freeze({...p,y});
     // Arrival needs fresh renderer evidence as well as the cursor's exact
     // endpoint. Recheck after the callback before issuing/consuming a receipt.
     if(state.arrivalCurrent(Object.freeze({scope,actor:node,resources,gate,solids,plan:state.plan,point:evidence}))!==true||
      !state.cursor.arrived())return null;
     const after=checkedPosition();
     return after&&after.identity===node&&near(after,p)&&node.position.y===y?evidence:null;
    }
    // A local arrival receipt is an opaque, single-use handle. It does not
    // change actor ownership or advance the itinerary; a trusted driver must
    // commit that separately. Revalidate the exact mounted actor on consume.
    let receipt=null,receiptIssued=false,receipting=false,consumedArrival=null,promoting=false;
    function issueArrivalReceipt(){
     if(receiptIssued||receipting||stepping)return null;
     receipting=true;
     try{
      if(!observeArrival())return null;
      receiptIssued=true;receipt=Object.freeze({});return receipt;
     }finally{receipting=false;}
    }
    function consumeArrivalReceipt(token){
     if(receipting||stepping||!receipt||token!==receipt)return null;
     receipt=null;receipting=true;
     try{consumedArrival=observeArrival();return consumedArrival;}finally{receipting=false;}
    }
    // Only an exact ledger row accepted by the trusted owner predicate
    // can replace source-reservation liveness. Physical source retirement
    // remains the trusted driver's responsibility.
    function promoteOwner(owner){
     if(promoting||rec.owner||receipting||stepping||!consumedArrival||!object(owner)||
      !['account','session','actor','generation'].every(k=>owner[k]===scope[k])||
      owner.leg!==scope.leg+1||owner.quarter!==scope.to||owner.identity!==rec.node||
      owner.controller!==handle||owner.x!==consumedArrival.x||owner.z!==consumedArrival.z)return false;
     promoting=true;
     try{
      if(!ownerAllowed(rec,owner))return false;
      // The ledger now points to the successor, so the old source scope is
      // no longer live. Recheck the physical arrival under the exact new owner.
      if(rec.closed||slot!==rec||!authorized||invalidMotion||!movement?.arrived)return false;
      rec.owner=owner;
      const p=checkedPosition();
      if(!p||!near(p,movement.canonical?movement.canonical.plan.entry:goal)||p.identity!==owner.identity||p.x!==owner.x||p.z!==owner.z||
       (movement.canonical&&rec.node.position.y!==consumedArrival.y)){
       rec.owner=null;close(rec);return false;
      }
      return true;
     }catch{close(rec);return false;}finally{promoting=false;}
    }
    function stepExit(dt,speed,movementCurrent){
     const mayStep=()=>{try{return movementCurrent===undefined||typeof movementCurrent==='function'&&movementCurrent()===true;}catch{return false;}};
     if(rec.owner||!authorized||stepping||invalidMotion||!movement||!goal||!['x','z'].includes(axis)||!['lo','hi'].includes(end)||typeof blocked!=='function'||!Number.isFinite(dt)||dt<=0||!Number.isFinite(speed)||speed<=0)return null;
     stepping=true;
     try{
      if(movement.canonical)return stepCanonical(dt,speed,mayStep);
      // Retain the exact collision mode/provider for this movement lifecycle,
      // including blocked frames. Never downgrade to endpoints between ticks.
      if(!Object.prototype.hasOwnProperty.call(movement,'collisionSweep')){
       movement.collisionSweep=blocked.segment;movement.collisionCurrent=blocked.clearanceCurrent;
      }
      const sweep=movement.collisionSweep,current=movement.collisionCurrent;
      if((sweep!==undefined&&typeof sweep!=='function')||(current!==undefined&&typeof current!=='function')||blocked.segment!==sweep||blocked.clearanceCurrent!==current)return null;
      if(!mayStep())return null;
      const p=checkedPosition();if(!p||movement.arrived)return null;
      const node=rec.node,position=node?.position;
      if(!position||!near(position,p)||!exitOpen()||blocked.segment!==sweep)return null;
      const dx=goal.x-p.x,dz=goal.z-p.z,dist=Math.hypot(dx,dz),step=Math.min(dist,Math.min(speed,2)*Math.min(dt,.08),sweep===undefined?.12:.1);
      if(!(step>0))return null;
      const next={x:p.x+dx/dist*step,z:p.z+dz/dist*step};
      // Check the local collision map, then recheck identity, scope and door
      // before committing a bounded step. No caller-supplied target position.
      const context={quarter:scope.to,solids};
      const solidState=JSON.stringify(solids);
      // Opt-in swept providers must never silently fall back to endpoints.
      if((sweep===undefined?blocked(next.x,next.z,context):sweep(Object.freeze({x:p.x,z:p.z}),Object.freeze({...next}),context))!==false)return null;
      // The final permission callback can revoke the source scope or invalidate the earlier door observation.
      const before=checkedPosition();if(!before||!exitOpen()||!mayStep()||!checkedPosition()||!exitOpen()||blocked.segment!==sweep||
       rec.closed||rec.owner||rec.retirement||invalidMotion||rec.node!==node||node.position!==position||
       !near(before,p)||!near(position,p)||JSON.stringify(solids)!==solidState)return null;
      // The adapter's final snapshot must include non-gate authored geometry.
      // Do not call permission or door callbacks again after attesting it.
      if(current!==undefined&&(blocked.clearanceCurrent!==current||current(context)!==true||blocked.clearanceCurrent!==current||blocked.segment!==sweep||
       rec.closed||rec.owner||rec.retirement||invalidMotion||rec.node!==node||node.position!==position||
       !near(position,p)||JSON.stringify(solids)!==solidState))return null;
      position.x=next.x;position.z=next.z;
      const after=observe();if(!after||!near(after,next)){invalidMotion=true;return null;}
      movement.last=after;movement.arrived=near(after,goal);
      return after;
     }catch{invalidMotion=true;close(rec);return null;}finally{stepping=false;}
    }
    // The trusted scheduler must arm this only immediately before a synchronous
    // ownership transfer. Hold the exact old scene until rollback or verified
    // checkpoint settlement; a tick or ordinary close cannot dispose it early.
    let preparingRetirement=false;
    function prepareRetirement(expected){
     if(preparingRetirement||rec.retirement||!rec.owner||expected!==rec.owner||
      typeof confirmRetirement!=='function'||typeof rec.node?.setEnabled!=='function')return null;
     preparingRetirement=true;
     try{
      const entry=rec.people.get(scope.actor),node=rec.node;
      if(!entry||entry.node!==node||!live(rec)||rec.people.get(scope.actor)!==entry)return null;
      const state={phase:'prepared',busy:false,ticket:null,next:null};
      rec.retirement=state;
      const held=()=>slot===rec&&!rec.closed&&rec.retirement===state;
      const current=o=>{try{return isOwnerCurrent(o)===true&&held();}catch{return false;}};
      const intact=()=>node.getScene?.()===resources.scene&&node.isDisposed?.()===false;
      const people=Object.freeze({get:id=>rec.people.get(id),has:id=>rec.people.has(id)});
      function retireSource(id,identity,next){
       if(!held()||state.busy||state.phase!=='prepared'||id!==scope.actor||identity!==node||
        !object(next)||!['account','session','actor','generation'].every(k=>next[k]===expected[k])||
        next.leg!==expected.leg+1||next.quarter===expected.quarter||next.identity===node||
        !object(next.identity)||!object(next.controller)||next.controller===handle)return null;
       state.busy=true;
       try{
        if(!current(next)||!intact()||rec.people.get(id)!==entry||node.isEnabled?.()!==true)return null;
        // Record the ticket before touching the mesh, so even a throwing
        // setEnabled can be rolled back by the ledger after destination cleanup.
        state.ticket=Object.freeze({});state.next=next;state.phase='retired';
        try{node.setEnabled(false);}catch{}
        if(node.isEnabled?.()===false&&rec.people.get(id)===entry)rec.people.delete(id);
        return state.ticket;
       }catch{return state.ticket;}finally{state.busy=false;}
      }
      function restoreSource(ticket,owner){
       if(!held()||state.busy||state.phase!=='retired'||!ticket||ticket!==state.ticket||owner!==expected)return false;
       state.busy=true;
       try{
        if(!current(expected)||!intact()||(rec.people.has(scope.actor)&&rec.people.get(scope.actor)!==entry))return false;
        node.setEnabled(true);
        if(node.isEnabled?.()!==true||!intact()||!current(expected))throw new Error('Unconfirmed source restoration');
        rec.people.set(scope.actor,entry);
        rec.retirement=null;
        return true;
       }catch{
        // Ambiguous restoration never frees the old physical reservation.
        try{node.setEnabled(false);}catch{}
        if(rec.people.get(scope.actor)===entry)rec.people.delete(scope.actor);
        return false;
       }finally{state.busy=false;}
      }
      function cancel(){
       if(!held()||state.busy||state.phase!=='prepared')return false;
       state.busy=true;
       try{
        if(!current(expected)||!intact()||node.isEnabled?.()!==true||rec.people.get(scope.actor)!==entry)return false;
        rec.retirement=null;return true;
       }catch{return false;}finally{state.busy=false;}
      }
      function finalize(ticket){
       if(!held()||state.busy||state.phase!=='retired'||!ticket||ticket!==state.ticket)return false;
       state.busy=true;
       try{
        const inactive=()=>intact()&&node.isEnabled?.()===false&&!rec.people.has(scope.actor);
        if(!current(state.next)||!inactive()||
         confirmRetirement(Object.freeze({expected,next:state.next,ticket,scope}))!==true||
         !current(state.next)||!inactive())return false;
        rec.retirement=null;return close(rec);
       }catch{return false;}finally{state.busy=false;}
      }
      return Object.freeze({people,retireSource,restoreSource,cancel,finalize});
     }catch{return null;}finally{preparingRetirement=false;}
    }
    // Private attachment path: only the opted-in preparation transaction may
    // publish a node when a trusted model resolver is configured.
    function attachPrepared(node){
      if(preparing||attaching||rec.node||!rec.releaseReservation||
       typeof resources.preparedActor!=='function'||typeof resources.activateActor!=='function')return false;
      attaching=true;
      let attempted=false;
      try{
       if(!live(rec)||!goal||!Array.isArray(lane.mid)||lane.mid.length!==2||!lane.mid.every(Number.isFinite)||
        !object(node)||node===scope.sourceIdentity||node.getScene?.()!==resources.scene||
        node.isDisposed?.()!==false||node.isEnabled?.()!==false)return false;
       const ready=resources.preparedActor(node),mid={x:lane.mid[0],z:lane.mid[1]};
       if(!ready||ready.actor!==scope.actor||ready.node!==node||ready.position?.quarter!==scope.to||
        !near(ready.position,mid)||!near(node.position,mid)||!live(rec)||rec.node||
        node.isEnabled?.()!==false||!live(rec))return false;
       // The factory revalidates preparation and calls the trusted activation
       // predicate. Until this returns, there is no gate registry entry.
       attempted=true;
       if(resources.activateActor(node)!==node||!usable(node)||!near(node.position,mid)||
        !usable(node)||!live(rec)||rec.node){close(rec);return false;}
       const p={x:node.position.x,z:node.position.z};
       if(!near(p,mid)||!usable(node)||!live(rec)||rec.node){close(rec);return false;}
       rec.node=node;rec.people.set(scope.actor,{node});
       movement={last:p,arrived:false,...(prepareCanonicalApproach?{canonical:{}}:{})};
       return true;
      }catch{if(attempted)close(rec);return false;}finally{attaching=false;}
    }
    // The scheduler supplies only the trusted resolver at construction. It
    // cannot pass caller-selected assets, arbitrary coordinates, or receipts.
    // Keep the reservation and revalidate the exact source scope after each
    // async import; any unsuccessful attempt closes/quarantines the mount.
    async function prepareAndAttach(){
     if(preparing||attaching||preparationAttempted||rec.node||!rec.releaseReservation||
        typeof resolvePreparation!=='function'||
        !['stageAsset','materializeActor','positionActor','styleActor','stagePose','preparedActor','activateActor'].every(k=>typeof resources[k]==='function'))return false;
     preparing=true;preparationAttempted=true;
     let attached=false;
     const current=()=>live(rec)&&!rec.node&&!rec.closed;
     try{
      if(!current())return false;
      const chosen=resolvePreparation(scope);
      const actor=chosen?.actor,model=chosen?.model,src=chosen?.src,clip=chosen?.clip;
      if(actor!==scope.actor||![model,src,clip].every(v=>typeof v==='string'&&v.trim()&&v===v.trim())||!current())return false;
      if(!await resources.stageAsset(src,'crowd:'+model)||!current())return false;
      const node=resources.materializeActor(actor,model);
      if(!node||!current()||!resources.positionActor(node)||!current())return false;
      if(await resources.styleActor(node)!==true||!current())return false;
      if(!resources.stagePose(node,clip)||!current())return false;
      preparing=false;
      attached=attachPrepared(node);
      return attached;
     }catch{return false;}finally{
      preparing=false;
      if(!attached)close(rec);
     }
    }
    const handle=Object.freeze({
     prepareAndAttach,
     // Legacy trusted adapters without a resolver retain their existing API.
     attachPrepared:node=>typeof resolvePreparation!=='function'&&attachPrepared(node),
     attach(node){
      if(preparing||attaching||rec.node||typeof resolvePreparation==='function'||typeof resources.activateActor==='function'||typeof resources.preparedActor==='function')return false;
      attaching=true;
      try{
       if(!live(rec)||!usable(node))return false;
       const p=node.position;
       const initial=p&&goal&&Array.isArray(lane.mid)&&lane.mid.length===2&&near(p,{x:lane.mid[0],z:lane.mid[1]})?{last:{x:p.x,z:p.z},arrived:false}:null;
       // Node accessors may synchronously close or invalidate the isolated scene.
       // Recheck before publishing the actor; no nested attachment may replace it.
       if(!usable(node)||!live(rec)||rec.node)return false;
       rec.node=node;rec.people.set(scope.actor,{node});movement=initial;
       if(movement&&prepareCanonicalApproach)movement.canonical={};
       return true;
      }catch{close(rec);return false;}finally{attaching=false;}
     },
     observe,authorizeExit,stepExit,observeArrival,issueArrivalReceipt,consumeArrivalReceipt,promoteOwner,prepareRetirement,
     movementInvalid:()=>invalidMotion,
     tick(dt,time){
      if(!live(rec)||!Number.isFinite(dt)||dt<0||!Number.isFinite(time))return false;
      try{gate.tick(dt,time);return live(rec);}catch{close(rec);return false;}
     },
     close:()=>close(rec)
    });
    return handle;
   }catch{close(rec);return null;}
  }
  // Only the trusted factory verifier may clear uncertain cleanup.
  // No caller-supplied proof or replacement scene is accepted.
  function recoverQuarantine(){
   const rec=slot;
   if(!rec||!rec.closed||rec.cleanupOK||rec.cleaning||rec.recovering)return false;
   // Poll the original preparation, not a replacement or an external verifier.
   // If it completes but ordinary verification denies release, leave recovery
   // for a later call; do not invoke the verifier twice on the same attempt.
   if(rec.closePending)return close(rec);
   if(typeof confirmDisposed!=='function')return false;
   rec.recovering=true;
   try{
    const context=Object.freeze({scope:rec.scope,resources:rec.resources,gate:rec.gate,factoryStarted:rec.factoryStarted});
    if(confirmDisposed(context)!==true||slot!==rec||!rec.closed)return false;
    if(rec.releaseReservation&&rec.releaseReservation()!==true)return false;
    rec.releaseReservation=null;rec.cleanupOK=true;slot=null;
    return true;
   }catch{return false;}finally{rec.recovering=false;}
  }
  return Object.freeze({open,recoverQuarantine});
 }

 // Trusted isolated Babylon scene resources. No player scene exchange, global
 // asset-cache mutation or automatic NPC activation occurs in this adapter.
 function createIsolatedSceneFactory({B,engine,quality='medium',assets,looks,Q,groundY,placementGround,authorizeActivation,confirmGateDisposed,confirmAssetDisposed,requireGateCleanup=false,privateGuardModels=false,privateHumanGuardModels=false,privateGuardTextureAudit=false,buildDestinationGeometry,geometryRequired}={}){
  if(typeof B?.Scene!=='function'||typeof B?.TransformNode!=='function'||!engine)throw new TypeError('Missing isolated scene dependencies');
  if(privateHumanGuardModels&&!privateGuardModels)throw new TypeError('Private human guards require private guard models');
  if(typeof privateGuardTextureAudit!=='boolean'||(privateGuardTextureAudit&&!privateGuardModels))throw new TypeError('Private texture audit requires private guard models');
  if(privateGuardModels&&(!requireGateCleanup||typeof assets?.createSceneModelProvider!=='function'))throw new TypeError('Private guards require strict gate cleanup and a scene model provider');
  if(buildDestinationGeometry!==undefined&&(typeof buildDestinationGeometry!=='function'||!requireGateCleanup))
   throw new TypeError('Private geometry requires strict gate cleanup');
  if(geometryRequired!==undefined&&(typeof geometryRequired!=='function'||!buildDestinationGeometry))
   throw new TypeError('Private geometry selection requires a builder');
  const records=new WeakMap();
  function sceneDisposed(rec){
   try{return !!rec.scene&&rec.scene!==rec.scope.sourceScene&&rec.scene.isDisposed===true;}catch{return false;}
  }
  function dispose(rec){
   if(rec.closing||!rec.scene||rec.scene===rec.scope.sourceScene)return false;
   rec.closeRequested=true;
   // A staged import or appearance failure must not destroy the scene before
   // the mount has captured historical gate-local resource evidence.
   if(requireGateCleanup&&rec.resources&&(!rec.gateEvidence||rec.capturingGate))return false;
   // A late model import may still allocate detached resources. Do not
   // acknowledge cleanup or destroy its scene until that import settles.
   if(rec.loading||rec.materializing||rec.positioning||rec.styling||rec.animating||rec.inspecting||rec.activating||rec.draining||rec.geometryPreparing)return false;
   rec.closing=true;
   try{
    // Gate disposal has already removed guard clones and subscriptions.
    // Never destroy the scene under pending imports or surviving clones.
    // Retry only through the exact quarantined factory record.
    if(rec.guardProvider){
     if(rec.guardDrainUncertain)return false;
     try{if(rec.guardProvider.dispose()!==true)return false;}
     catch{rec.guardDrainUncertain=true;return false;}
     if(privateGuardTextureAudit)rec.guardCacheProvider=rec.guardProvider;
     rec.guardProvider=null;
    }
    // An authorized isolated actor must be disabled before cleanup can release it.
    if(rec.activationAttempted&&rec.actorNode?.isDisposed?.()!==true){
     rec.actorNode.setEnabled(false);
     if(rec.actorNode.isEnabled(false)!==false)return false;
    }
    // Stop the staged pose before destroying any cloned rig resources.
    if(rec.poseGroup){
     if(rec.poseGroup.stop()===false)return false;
     rec.poseGroup=null;rec.poseState=null;
    }
    // Remove fitted copies before destroying their shared scene templates.
    if(rec.lookAttempted&&!rec.lookReset){
     try{looks.reset(rec.actorNode);}catch{rec.assetUnconfirmed=true;}
     rec.lookReset=true;
    }
    if(rec.instance){
     if(rec.instance.dispose()===false)return false;
     rec.instance=null;
    }
    if(rec.lookAttempted&&!rec.drainDone){
     rec.draining=true;
     // Mark pending before invoking the provider: a reentrant close cannot
     // release this reservation while accessory templates still exist.
     Promise.resolve().then(()=>looks.disposeSceneTemplates(rec.scene)).then(
      ()=>{},()=>{rec.assetUnconfirmed=true;}
     ).finally(()=>{rec.draining=false;rec.drainDone=true;dispose(rec);});
     return false;
    }
    if(rec.container){
     if(rec.container.dispose()===false)return false;
     rec.container=null;
    }
    if(rec.geometryCleanup){
     if(rec.geometryCleanup()===false)return false;
     rec.geometryCleanup=null;
    }
    if(!sceneDisposed(rec))rec.scene.dispose();
    return sceneDisposed(rec)&&!rec.assetUnconfirmed&&!rec.geometryUnconfirmed;
   }catch{return false;}finally{rec.closing=false;}
  }
  // Only the exact retained factory record can own this optional stage.
  // Geometry is deliberately not used as collision or arrival evidence.
  function prepareGeometry(context){
   const rec=context?.scope&&records.get(context.scope);
   if(!buildDestinationGeometry||!rec||!rec.resources||context.resources!==rec.resources||context.factoryStarted!==true||
      context.gate?.quarter!==rec.scope.to||rec.geometryAttempted||rec.closeRequested||rec.scene.isDisposed!==false)return false;
   rec.geometryAttempted=true;rec.geometryPreparing=true;
   try{
    const required=geometryRequired===undefined?true:geometryRequired(rec.scope);
    if(typeof required!=='boolean'||rec.closeRequested||rec.scene.isDisposed!==false)return false;
    if(!required){rec.geometryReady=true;return true;}
    let handle;
    try{handle=buildDestinationGeometry(Object.freeze({scope:rec.scope,scene:rec.scene,parent:rec.resources.parent,quality,quarter:rec.scope.to}));}
    catch(error){
     try{const retry=error?.retryCleanup;
      if(typeof retry==='function')rec.geometryCleanup=()=>retry.call(error);
      else if(retry!==undefined)rec.geometryUnconfirmed=true;
     }catch{rec.geometryUnconfirmed=true;}
     return false;
    }
    // Do not execute a foreign or ambiguous cleanup handle. The owned scene
    // may be disposed, but its reservation cannot be released on that basis.
    try{
     const floors=handle?.streetFloors,cleanup=handle?.dispose;
     if(!Object.isFrozen(handle)||handle.quarter!==rec.scope.to||typeof cleanup!=='function'||
        !Array.isArray(floors)||!Object.isFrozen(floors)||!floors.length||new Set(floors).size!==floors.length||
        !floors.every(f=>f!==context.gate.laneFloor&&f.getScene?.()===rec.scene&&f.isDisposed?.()===false&&rec.scene.meshes.includes(f))){rec.geometryUnconfirmed=true;return false;}
     rec.geometryCleanup=()=>cleanup.call(handle);
     rec.geometryGround=Object.freeze({handle,floors,gate:context.gate,laneFloor:context.gate.laneFloor});
     rec.geometryReady=!rec.closeRequested&&rec.scene.isDisposed===false;
     return rec.geometryReady;
    }catch{rec.geometryUnconfirmed=true;return false;}
   }finally{rec.geometryPreparing=false;if(rec.closeRequested)dispose(rec);}
  }
  // Physical ground owned by this retained virtual destination, not the
  // player's loaded street. Read-only evidence, never movement permission or
  // a substitute for independent traffic, ownership and arrival checks.
  function probePrivateGround(rec,probe){
   const evidence=rec.geometryGround,scope=rec.scope,scene=rec.scene,parent=rec.resources?.parent;
   if(!evidence||rec.geometryProbeActive)return null;
   rec.geometryProbeActive=true;
   try{
    const {handle,floors,gate,laneFloor}=evidence;
    const point=probe?.point,kind=probe?.kind,x=point?.x,z=point?.z;
    const same=()=>probe?.scope===scope&&probe.point===point&&probe.kind===kind&&point.x===x&&point.z===z;
    const live=m=>!!m&&m.getScene?.()===scene&&m.isDisposed?.()===false&&m.isEnabled?.()===true&&
     Array.isArray(scene.meshes)&&scene.meshes.includes(m);
    const valid=()=>Object.isFrozen(scope)&&rec.geometryReady===true&&rec.geometryGround===evidence&&
     !rec.closeRequested&&!rec.closing&&!rec.geometryPreparing&&!rec.geometryUnconfirmed&&
     scene.isDisposed===false&&scene.getEngine()===engine&&scope.sourceScene!==scene&&
     scope.sourceScene?.isDisposed===false&&scope.sourceScene.getEngine()===engine&&
     Array.isArray(engine.scenes)&&engine.scenes.includes(scope.sourceScene)&&!engine.scenes.includes(scene)&&
     parent?.getScene?.()===scene&&parent.isDisposed?.()===false&&scene.transformNodes.includes(parent)&&
     handle.quarter===scope.to&&handle.streetFloors===floors&&gate.quarter===scope.to&&gate.laneFloor===laneFloor&&
     live(laneFloor)&&floors.every(live)&&engine.scenes.every(s=>Array.isArray(s.meshes)&&
      Array.isArray(s.transformNodes)&&!s.transformNodes.includes(parent)&&!s.meshes.includes(laneFloor)&&
      floors.every(m=>!s.meshes.includes(m)));
    if(probe?.scope!==scope||!['lane','walk','connector','crossing'].includes(kind)||
     !Number.isFinite(x)||!Number.isFinite(z)||!valid()||!same())return null;
    const ray=new B.Ray(new B.Vector3(x,1,z),new B.Vector3(0,-1,0),2);
    let y=null;
    for(const mesh of kind==='lane'?[laneFloor]:floors){
     mesh.computeWorldMatrix(true);
     const hit=ray.intersectsMesh(mesh);
     if(!hit.hit)continue;
     const height=hit.pickedPoint?.y;
     if(hit.pickedMesh!==mesh||!Number.isFinite(height))return null;
     if(y===null||height>y)y=height;
    }
    return valid()&&same()?y:null;
   }catch{return null;}finally{rec.geometryProbeActive=false;}
  }
  async function stageAsset(rec,src,id){
   if((buildDestinationGeometry&&!rec.geometryReady)||rec.closeRequested||rec.loading||rec.assetAttempted||rec.scene.isDisposed!==false||
      typeof assets?.loadContainer!=='function'||typeof src!=='string'||!src.trim()||
      typeof id!=='string'||!id.trim())return null;
   rec.assetAttempted=true;rec.loading=true;
   try{
    // Use the existing caller-owned, validated GLB/VRPAK path, never the
    // shared load()/instance() cache. The trusted owner supplies the model.
    const container=await assets.loadContainer({src},rec.scene,undefined,id);
    if(!container||container.scene!==rec.scene||typeof container.dispose!=='function')
     throw new Error('Non-isolated asset container');
    rec.container=container;rec.assetId=id;
    if(rec.closeRequested||rec.scene.isDisposed!==false){rec.closeRequested=true;return null;}
    return container;
   }catch{
    // A loader can fail after allocating a detached container. A disposed
    // scene alone does not prove that all of those resources were released.
    rec.assetUnconfirmed=true;rec.closeRequested=true;return null;
   }finally{
    rec.loading=false;
    if(rec.closeRequested)dispose(rec);
   }
  }
  // Build a disabled rig from the exact staged character asset. The trusted
  // mount owner must still position, style and authorize it before attachment.
  // Never use the shared model cache, or allow a second actor in this reservation.
  function materializeActor(rec,actor,model){
   if(rec.closeRequested||rec.loading||rec.materializing||rec.instanceAttempted||
      rec.scene.isDisposed!==false||!rec.container||typeof assets?.keepTrim!=='function'||
      typeof actor!=='string'||!actor.trim()||actor!==rec.scope.actor||
      typeof model!=='string'||!model.trim()||rec.assetId!=='crowd:'+model||
      typeof rec.container.instantiateModelsToScene!=='function')return null;
   rec.instanceAttempted=true;rec.materializing=true;
   try{
    const result=rec.container.instantiateModelsToScene(name=>actor+'-destination-'+name,false);
    if(!result||typeof result.dispose!=='function'||!Array.isArray(result.rootNodes)||
       !result.rootNodes.length||!Array.isArray(result.animationGroups)||!Array.isArray(result.skeletons)||
       !result.rootNodes.every(n=>n!==rec.scope.sourceIdentity&&n!==rec.resources.parent&&n.getScene?.()===rec.scene))
     throw new Error('Invalid isolated actor instance');
    rec.instance=result;
    assets.keepTrim(rec.container,result);
    const node=new B.TransformNode(actor+'-destination-model',rec.scene);
    if(node.getScene()!==rec.scene||node===rec.scope.sourceIdentity)throw new Error('Invalid isolated actor root');
    node.parent=rec.resources.parent;node.setEnabled(false);
    for(const child of result.rootNodes)child.parent=node;
    for(const group of result.animationGroups)group.stop();
    node.metadata={character:actor,made:actor,animationGroups:result.animationGroups};
    if(rec.closeRequested||rec.scene.isDisposed!==false)return null;
    rec.actorNode=node;
    return node;
   }catch{
    // A failed clone can allocate before throwing; require trusted recovery.
    rec.assetUnconfirmed=true;rec.closeRequested=true;return null;
   }finally{
    rec.materializing=false;
    if(rec.closeRequested)dispose(rec);
   }
  }
  // Stage the exact disabled clone at the registered pedestrian checkpoint.
  // The trusted scene owner supplies the canonical quarter map and floor query.
  // No arbitrary coordinates, door authorization or activation are accepted.
  function positionActor(rec,node){
   if(!Q||(placementGround===undefined?typeof groundY!=='function':typeof placementGround!=='function')||rec.closeRequested||rec.positioning||rec.animating||
      rec.positionAttempted||rec.styling||rec.inspecting||!node||node!==rec.actorNode)return null;
   const intact=()=>!rec.closeRequested&&rec.scene.isDisposed===false&&
    rec.scope.sourceScene.isDisposed===false&&node===rec.actorNode&&
    node.getScene?.()===rec.scene&&node.parent===rec.resources.parent&&
    node.isDisposed?.()===false&&node.isEnabled?.(false)===false&&
    node.rotationQuaternion==null;
   rec.positioning=true;rec.positionAttempted=true;
   try{
    if(!intact())throw new Error('Invalid disabled destination actor');
    const s=rec.scope,l=Q.lane(s.lane),g=l&&Q.gate(l.gate);
    if(!Q.valid(s.from)||!Q.valid(s.to)||s.from===s.to||l?.kind!=='foot'||
       !g||g.shut||!Q.endOf(g,s.from)||Q.beyond(g,s.from)?.quarter!==s.to||
       !Q.endOf(g,s.to)||!Array.isArray(l.mid)||l.mid.length!==2||
       !l.mid.every(Number.isFinite))throw new Error('Invalid destination checkpoint');
    const [x,z]=l.mid,yaw=Q.yawInto(g.id,s.to);
    const point=Object.freeze({x,z,quarter:s.to});
    const request=Object.freeze({scope:s,resources:rec.resources,node,point});
    const y=placementGround===undefined?groundY(point):placementGround(request);
    if(!Number.isFinite(y)||!Number.isFinite(yaw)||!intact())
     throw new Error('Unconfirmed destination floor or actor');
    node.position.set(x,y,z);node.rotation.y=yaw;
    if((placementGround!==undefined&&placementGround(request)!==y)||!intact()||node.position.x!==x||node.position.y!==y||node.position.z!==z||
       node.rotation.y!==yaw)throw new Error('Unconfirmed destination position');
    rec.preparedPosition=Object.freeze({x,y,z,yaw,quarter:s.to});
    return rec.preparedPosition;
   }catch{
    rec.closeRequested=true;return null;
   }finally{
    rec.positioning=false;
    if(rec.closeRequested)dispose(rec);
   }
  }
  // Select the published appearance by the exact scoped NPC and staged
  // model. Readiness never enables an actor or authorizes a gate transfer.
  async function styleActor(rec,node){
   if(rec.closeRequested||rec.positioning||rec.styling||rec.animating||rec.inspecting||rec.lookAttempted||!node||node!==rec.actorNode||
      typeof looks?.lookFor!=='function'||typeof looks?.applyLookReady!=='function'||
      typeof looks?.reset!=='function'||typeof looks?.disposeSceneTemplates!=='function')return false;
   const intact=()=>!rec.closeRequested&&rec.scene.isDisposed===false&&
    rec.scope.sourceScene.isDisposed===false&&node===rec.actorNode&&
    node.getScene?.()===rec.scene&&node.parent===rec.resources.parent&&
    node.isDisposed?.()===false&&node.isEnabled?.(false)===false;
   rec.lookAttempted=true;rec.styling=true;
   try{
    if(!intact())throw Error('Invalid disabled destination actor');
    const model=rec.assetId.slice('crowd:'.length),look=looks.lookFor(model,rec.scope.actor);
    if(!intact()){rec.closeRequested=true;return false;}
    const ready=await looks.applyLookReady(node,model,look,{scene:rec.scene});
    if(ready!==true||!intact()){
     rec.closeRequested=true;return false;
    }
    rec.lookReady=true;
    return true;
   }catch{
    // A rejected appearance callback may have allocated resources before
    // throwing. Require independent cleanup evidence before releasing it.
    rec.assetUnconfirmed=true;rec.closeRequested=true;return false;
   }finally{
    rec.styling=false;
    if(rec.closeRequested)dispose(rec);
   }
  }
  // Prepare an exact embedded animation on the disabled isolated rig. A
  // trusted owner chooses the authored clip; no shared-animation imports,
  // random fallback, global crowd controller or gate activation occurs here.
  // Babylon's isPlaying=false also describes a stopped group. Retain the
  // exact live paused animatables and their staged frames, not merely the
  // group's nominal frame range. Tracks can have different clamped frames.
  function pausedPoseState(group){
   if(group.isStarted!==true||group.isPlaying!==false||!Array.isArray(group.animatables)||
      !group.animatables.length)return null;
   const tracks=group.animatables.map(a=>({track:a,frame:a.masterFrame,paused:a.paused}));
   if(tracks.some(a=>a.paused!==true||!Number.isFinite(a.frame)))return null;
   return {name:group.name,tracks};
  }
  function samePausedPose(group,state){
   const now=pausedPoseState(group);
   return !!(state&&now&&now.name===state.name&&now.tracks.length===state.tracks.length&&
    now.tracks.every((a,i)=>a.track===state.tracks[i].track&&a.frame===state.tracks[i].frame));
  }
  function stagePose(rec,node,clip){
   if(rec.closeRequested||rec.loading||rec.materializing||rec.positioning||rec.styling||
      rec.animating||rec.inspecting||rec.poseAttempted||!node||node!==rec.actorNode||
      typeof clip!=='string'||!clip.trim()||clip.includes('/'))return null;
   const intact=()=>!rec.closeRequested&&rec.scene.isDisposed===false&&
    rec.scope.sourceScene.isDisposed===false&&node===rec.actorNode&&
    node.getScene?.()===rec.scene&&node.parent===rec.resources.parent&&
    node.isDisposed?.()===false&&node.isEnabled?.(false)===false;
   rec.animating=true;rec.poseAttempted=true;
   try{
    if(!intact())throw Error('Invalid disabled destination actor');
    const groups=rec.instance.animationGroups;
    const exact=groups.filter(g=>g.name===clip||g.name===rec.scope.actor+'-destination-'+clip);
    if(exact.length!==1)throw Error('Missing or ambiguous embedded pose');
    const group=exact[0],from=group.from,to=group.to;
    // Babylon 8.26 leaves both flags undefined until the first start.
    // Only accept that virgin state when there are no live animatables.
    // The post-pause validation still requires explicit started/paused tracks.
    const neverStarted=group.isStarted===undefined&&group.isPlaying===undefined&&
     Array.isArray(group.animatables)&&group.animatables.length===0;
    const stopped=group.isStarted===false&&group.isPlaying===false;
    if((!neverStarted&&!stopped)||!Number.isFinite(from)||!Number.isFinite(to)||to<=from||
       !['start','goToFrame','pause','stop'].every(k=>typeof group[k]==='function')||
       !intact())throw Error('Invalid embedded pose');
    // Retain the exact cloned group before invoking callbacks. A close
    // during staging must stop it before destroying the instance.
    rec.poseGroup=group;
    group.start(false,1,from,to);
    if(!intact())throw Error('Destination closed during pose start');
    group.goToFrame(from);
    if(!intact())throw Error('Destination closed during pose seek');
    group.pause();
    const state=pausedPoseState(group);
    if(!state||!intact())throw Error('Unconfirmed paused pose');
    rec.poseState=state;
    rec.preparedPose=Object.freeze({clip,from,to});
    return rec.preparedPose;
   }catch{
    rec.closeRequested=true;return null;
   }finally{
    rec.animating=false;
    if(rec.closeRequested)dispose(rec);
   }
  }
  // Readiness is not gate authorization or ownership proof.
 function preparedActor(rec,node,activation=false){
  if((rec.activating||rec.activationAttempted)&&!activation)return null;
  if(rec.closeRequested||rec.loading||rec.materializing||rec.positioning||rec.styling||
     rec.animating||rec.inspecting||!node||node!==rec.actorNode||
     !rec.preparedPosition||!rec.lookReady||!rec.preparedPose||!rec.poseGroup)return null;
  rec.inspecting=true;
  try{
   const p=rec.preparedPosition,pose=rec.preparedPose,g=rec.poseGroup;
   if(rec.scene.isDisposed!==false||rec.scope.sourceScene.isDisposed!==false||
      node.getScene?.()!==rec.scene||node.parent!==rec.resources.parent||
      node.isDisposed?.()!==false||node.isEnabled?.(false)!==false||
      node.rotationQuaternion!=null||node.position.x!==p.x||node.position.y!==p.y||
      node.position.z!==p.z||node.rotation.y!==p.yaw||
      !rec.instance.animationGroups.includes(g)||!samePausedPose(g,rec.poseState)||
      g.from!==pose.from||g.to!==pose.to||rec.closeRequested)
     throw Error('Destination preparation no longer intact');
   return Object.freeze({actor:rec.scope.actor,node,position:p,pose});
  }catch{
   rec.closeRequested=true;return null;
  }finally{
   rec.inspecting=false;
   if(rec.closeRequested)dispose(rec);
  }
 }
 // Opt-in isolated playback only. The trusted owner supplied at factory
 // construction must authorize the exact staged identity and scope. This
 // does not attach the node to a gate, retire its source, or settle travel.
 function activateActor(rec,node){
  if(typeof authorizeActivation!=='function'||rec.activating||rec.activationAttempted||
     rec.closeRequested||!node||node!==rec.actorNode)return null;
  rec.activating=true;
  try{
   const ready=preparedActor(rec,node,true);
   if(!ready)return null;
   rec.activationAttempted=true;
   if(authorizeActivation(Object.freeze({scope:rec.scope,...ready}))!==true)
    throw Error('Isolated actor activation refused');
   const verified=preparedActor(rec,node,true);
   if(!verified||verified.actor!==ready.actor||verified.position!==ready.position||verified.pose!==ready.pose)
    throw Error('Isolated actor preparation changed during authorization');
   const group=rec.poseGroup,p=ready.position,tracks=rec.poseState.tracks;
   const intact=enabled=>!rec.closeRequested&&rec.scene.isDisposed===false&&
    rec.scope.sourceScene.isDisposed===false&&rec.scope.actor===ready.actor&&
    rec.actorNode===node&&node.getScene?.()===rec.scene&&node.parent===rec.resources.parent&&
    node.isDisposed?.()===false&&node.isEnabled?.(false)===enabled&&
    node.rotationQuaternion==null&&node.position.x===p.x&&node.position.y===p.y&&
    node.position.z===p.z&&node.rotation.y===p.yaw&&!rec.closeRequested;
   const playing=()=>group.isStarted===true&&group.isPlaying===true&&
    group.name===rec.poseState.name&&group.from===ready.pose.from&&group.to===ready.pose.to&&
    rec.instance.animationGroups.includes(group)&&Array.isArray(group.animatables)&&
    group.animatables.length===tracks.length&&group.animatables.every((a,i)=>
     a===tracks[i].track&&a.paused===false&&Number.isFinite(a.masterFrame));
   if(typeof group.restart!=='function'||!intact(false))
    throw Error('Invalid isolated actor playback');
   group.restart();
   if(!playing()||!intact(false))throw Error('Unconfirmed isolated actor playback');
   node.setEnabled(true);
   if(!playing()||!intact(true)||node.isEnabled()!==true||rec.closeRequested)
    throw Error('Unconfirmed isolated actor activation');
   return node;
  }catch{
   rec.closeRequested=true;return null;
  }finally{
   rec.activating=false;
   if(rec.closeRequested)dispose(rec);
  }
 }
 function makeScene(scope){
   if(!scope||typeof scope!=='object'||records.has(scope)||scope.sourceScene?.getEngine?.()!==engine||
      scope.sourceScene.isDisposed!==false)throw new Error('Invalid isolated scene source');
   const rec={scope,scene:null,resources:null,closing:false,closeRequested:false,loading:false,assetAttempted:false,assetUnconfirmed:false,container:null,assetId:null,instance:null,instanceAttempted:false,materializing:false,actorNode:null,positioning:false,positionAttempted:false,styling:false,lookAttempted:false,lookReset:false,draining:false,drainDone:false,animating:false,poseAttempted:false,poseGroup:null,poseState:null,preparedPosition:null,lookReady:false,preparedPose:null,inspecting:false,activating:false,activationAttempted:false,verifying:false};records.set(scope,rec);
   try{
    // A virtual scene is not registered as the engine's active scene or
    // LastCreatedScene. Its nodes are owned exclusively by this reservation.
    rec.scene=new B.Scene(engine,{virtual:true});
    if(rec.scene===scope.sourceScene||rec.scene.getEngine()!==engine||rec.scene.isDisposed!==false)throw new Error('Invalid isolated scene');
    const parent=new B.TransformNode('npc-destination-root',rec.scene);
    if(parent.getScene()!==rec.scene)throw new Error('Invalid isolated parent');
    if(privateGuardModels){
     try{
      const provider=privateGuardTextureAudit?assets.createSceneModelProvider(rec.scene,{verifyTextureDisposal:true,verifyOriginalAssetDisposal:true,verifyTextureCacheDisposal:true}):assets.createSceneModelProvider(rec.scene);
      if(!provider||!['ownsScene','container','requestModel','onLoaded','instance','dispose'].every(k=>typeof provider[k]==='function')||provider.ownsScene(rec.scene)!==true||provider.ownsScene(scope.sourceScene)!==false)throw Error('Invalid private guard provider ownership');
      if(privateGuardTextureAudit&&typeof provider.confirmTextureCacheDisposal!=='function')throw Error('Missing private guard cache evidence');
      rec.guardProvider=provider;
     }catch(error){rec.assetUnconfirmed=true;throw error;}
    }
    const resources=Object.freeze({B,scene:rec.scene,parent,quality,...(buildDestinationGeometry?{privateGroundAt:probe=>probePrivateGround(rec,probe)}:{}),...(rec.guardProvider?{guardModelProvider:rec.guardProvider,...(privateHumanGuardModels?{isolatedHumanGuardModels:true}:{})}:{}),stageAsset:(src,id)=>stageAsset(rec,src,id),materializeActor:(actor,model)=>materializeActor(rec,actor,model),positionActor:node=>positionActor(rec,node),styleActor:node=>styleActor(rec,node),stagePose:(node,clip)=>stagePose(rec,node,clip),preparedActor:node=>preparedActor(rec,node),activateActor:node=>activateActor(rec,node),dispose:()=>dispose(rec)});
    rec.resources=resources;
    return resources;
   }catch(error){dispose(rec);throw error;}
  }
  // Private one-shot evidence, bound to the factory's exact scope and scene.
  // A failed or missing snapshot is never repaired by later scene disposal.
  const gateFlags=Object.freeze(['sceneLive','callbacks','staticResources','robotGuards','humanGuards','humanMaterials','humanTextures','scannerGlow','hologram']);
  function captureGateCleanup(context){
   const rec=context?.scope&&records.get(context.scope);
   if(!requireGateCleanup||!rec||!rec.resources||context.resources!==rec.resources||rec.gateEvidence||rec.capturingGate)return false;
   rec.capturingGate=true;
   let verified=false,snapshot=null;
   try{
    if(rec.scene.isDisposed!==false||context.gateOK!==true)return false;
    if(context.gateAttempted===false&&context.gate===null){verified=true;return true;}
    if(context.gateAttempted!==true||!context.gate)return false;
    snapshot=context.gate.cleanupSnapshot?.();
    verified=!!snapshot&&Object.isFrozen(snapshot)&&Object.keys(snapshot).length===gateFlags.length&&
     gateFlags.every(k=>Object.getOwnPropertyDescriptor(snapshot,k)?.value===true)&&
     context.gate.cleanupSnapshot()===snapshot&&rec.scene.isDisposed===false;
    return verified;
   }catch{return false;}finally{
    rec.gateEvidence=Object.freeze({gate:context.gate,verified,snapshot});rec.capturingGate=false;
   }
  }
  function confirmDisposed(context){
   try{
    const rec=context?.scope&&records.get(context.scope);
    if(rec&&context.factoryStarted===true&&rec.closeRequested&&(rec.guardProvider||(!sceneDisposed(rec)&&rec.gateEvidence?.verified===true))&&!rec.closing&&!rec.verifying&&!rec.capturingGate&&context.resources===rec.resources&&rec.gateEvidence&&context.gate===rec.gateEvidence.gate){
     // A close can be deferred by private model imports or transient scene
     // cleanup failures. Retry only the exact retained resources and gate;
     // without verified history only the existing private pool drain may retry.
     dispose(rec);
    }
    if(!rec||context.factoryStarted!==true||rec.guardProvider||rec.geometryPreparing||rec.geometryCleanup||rec.geometryUnconfirmed||rec.closing||rec.loading||rec.materializing||rec.positioning||rec.styling||rec.animating||rec.inspecting||rec.activating||rec.draining||rec.poseGroup||rec.instance||rec.container||rec.verifying||
       (context.resources&&context.resources!==rec.resources)||!sceneDisposed(rec))return false;
    // Check the original pre-disposal result, not current scene registries or
    // a replacement gate supplied during quarantine recovery.
    if(requireGateCleanup&&rec.resources&&(!rec.gateEvidence?.verified||context.resources!==rec.resources||context.gate!==rec.gateEvidence.gate))return false;
    rec.verifying=true;
    try{
     if(privateGuardTextureAudit&&rec.resources&&rec.guardCacheProvider?.confirmTextureCacheDisposal()!==true)return false;
     if(rec.assetUnconfirmed){
      if(typeof confirmAssetDisposed!=='function'||confirmAssetDisposed(context)!==true)return false;
      rec.assetUnconfirmed=false;
     }
     // A disposed scene alone cannot prove an external gate observer or
     // other controller resource was released. Require the trusted verifier.
     if(context.gate&&(typeof confirmGateDisposed!=='function'||confirmGateDisposed(context)!==true))return false;
     return !rec.closing&&!rec.loading&&!rec.materializing&&!rec.positioning&&!rec.styling&&!rec.animating&&!rec.inspecting&&!rec.activating&&!rec.draining&&!rec.poseGroup&&!rec.instance&&!rec.container&&sceneDisposed(rec);
    }finally{rec.verifying=false;}
   }catch{return false;}
  }
  return Object.freeze({makeScene,confirmDisposed,captureGateCleanup,prepareGeometry});
 }

 // Compose the isolated factory and reserved mount with the exact mounted
 // source driver. No caller-selected scope, model, node or scan evidence.
 // Still opt-in: the gameplay scheduler must own and tick this controller.
 const controllerMounts=new WeakMap();
 const registryBindings=new WeakMap();
 function createReservedDestinationController({sourceDriver,ledger,ownerScopeCurrent,Q,buildGate,B,engine,quality,assets,looks,groundY,blocked,confirmGateDisposed,confirmAssetDisposed,confirmRetirement,privateGuardModels=false,privateHumanGuardModels=false,rendererSceneEvidence,buildDestinationGeometry,selectDestinationGeometry,prepareCanonicalApproach}={}){
  if(!['reservedDestinationScope','destinationScopeCurrent','resolveDestinationPreparation','reservedEvidence'].every(k=>typeof sourceDriver?.[k]==='function')||
     typeof ledger?.read!=='function'||typeof ledger.reserveDestination!=='function'||
     typeof ownerScopeCurrent!=='function')throw new TypeError('Missing trusted destination controller dependencies');
  // Only a trusted controller caller may opt into private guard pools.
  // The renderer must still provide independent disposal verification.
  if(typeof privateGuardModels!=='boolean'||typeof privateHumanGuardModels!=='boolean'||
     (privateHumanGuardModels&&!privateGuardModels)||
     (privateGuardModels&&typeof confirmGateDisposed!=='function'))
   throw new TypeError('Invalid reserved guard ownership options');
  // Optional trusted renderer proof complements historical and external cleanup.
  if(rendererSceneEvidence!==undefined&&(!rendererSceneEvidence||typeof rendererSceneEvidence.register!=='function'||typeof rendererSceneEvidence.confirm!=='function'||typeof confirmGateDisposed!=='function'||(privateGuardModels&&typeof rendererSceneEvidence.confirmGuardObservers!=='function')))
   throw new TypeError('Invalid renderer disposal evidence dependencies');
  if(buildDestinationGeometry!==undefined&&(typeof buildDestinationGeometry!=='function'||rendererSceneEvidence===undefined))
   throw new TypeError('Private geometry requires renderer disposal evidence');
  if(selectDestinationGeometry!==undefined&&(typeof selectDestinationGeometry!=='function'||!buildDestinationGeometry))
   throw new TypeError('Private geometry selection requires a builder');
  // The mount copies the driver's scope. Pin selection to that exact frozen copy
  // at admission, before any private scene or gate is allocated.
  const geometrySelections=new WeakMap();
  const registeredScopes=new WeakSet(),placementContexts=new WeakMap();
  const physicalAudit=liveGroundAudits.get(rendererSceneEvidence);
  const registerDisposalEvidence=rendererSceneEvidence===undefined?undefined:context=>{
   if(registeredScopes.has(context.scope)||rendererSceneEvidence.register(privateGuardModels?Object.freeze({...context,privateGuardObservers:true}):context)!==true)return false;
   registeredScopes.add(context.scope);
   if(physicalAudit)placementContexts.set(context.scope,context);
   return true;
  };
  const verifyGate=rendererSceneEvidence===undefined?confirmGateDisposed:context=>registeredScopes.has(context.scope)&&rendererSceneEvidence.confirm(context)===true&&confirmGateDisposed(context)===true;
  let preparing=false,cancelled=false;
  const current=s=>!cancelled&&sourceDriver.destinationScopeCurrent(s)===true&&!cancelled;
  // Initial placement happens before the destination street exists. For the
  // actual renderer audit, use only the registered private lane, not an
  // authored height or a probe against the player's source district.
  const placementGround=physicalAudit?request=>{
   try{
    const {scope,resources,node,point}=request,context=placementContexts.get(scope);
    const scene=resources.scene,gate=context?.gate,floor=gate?.laneFloor;
    const canonical=()=>{
     const l=Q.lane(scope.lane),g=l&&Q.gate(l.gate);
     return l?.kind==='foot'&&g&&!g.shut&&Q.valid(scope.from)&&Q.valid(scope.to)&&scope.from!==scope.to&&
      Q.endOf(g,scope.from)&&Q.endOf(g,scope.to)&&Q.beyond(g,scope.from)?.quarter===scope.to&&
      l.mid?.[0]===point.x&&l.mid?.[1]===point.z&&point.quarter===scope.to;
    };
    const intact=()=>current(scope)&&context?.resources===resources&&canonical()&&
     physicalAudit(scope,scene,gate,floor)===true&&node!==scope.sourceIdentity&&
     node.getScene()===scene&&node.parent===resources.parent&&node.isDisposed()===false&&node.isEnabled(false)===false;
    if(!intact())return null;
    const ray=new B.Ray(new B.Vector3(point.x,1,point.z),new B.Vector3(0,-1,0),2);
    floor.computeWorldMatrix(true);
    const hit=ray.intersectsMesh(floor),y=hit.pickedPoint?.y;
    return hit.hit&&hit.pickedMesh===floor&&Number.isFinite(y)&&Math.abs(y-.035)<=.03&&intact()?y:null;
   }catch{return null;}
  }:undefined;
  const factory=createIsolatedSceneFactory({B,engine,quality,assets,looks,Q,groundY,placementGround,confirmGateDisposed:verifyGate,confirmAssetDisposed,requireGateCleanup:true,privateGuardModels,privateHumanGuardModels,buildDestinationGeometry,geometryRequired:buildDestinationGeometry===undefined?undefined:s=>geometrySelections.get(s),privateGuardTextureAudit:privateGuardModels&&rendererSceneEvidence!==undefined,
   authorizeActivation:request=>current(request.scope)&&request.actor===request.scope.actor&&
    sourceDriver.resolveDestinationPreparation(request.scope)?.clip===request.pose.clip&&current(request.scope)});
  const captureGateCleanup=context=>{
   // Whole-scene disposal can hide a leaked observer. Verify while the private scene is live.
   let gateOK=context.gateOK;
   if(privateGuardModels&&rendererSceneEvidence!==undefined&&context.gateAttempted){
    try{gateOK=gateOK&&rendererSceneEvidence.confirmGuardObservers(context)===true;}catch{gateOK=false;}
   }
   return factory.captureGateCleanup(gateOK===context.gateOK?context:Object.freeze({...context,gateOK}));
  };
  const mount=createDestinationMount({Q,buildGate,makeScene:factory.makeScene,confirmDisposed:context=>factory.confirmDisposed(context)===true&&(rendererSceneEvidence===undefined||registeredScopes.has(context.scope)),captureGateCleanup,registerDisposalEvidence,prepareDestinationGeometry:buildDestinationGeometry===undefined?undefined:context=>registeredScopes.has(context.scope)&&current(context.scope)&&factory.prepareGeometry(context)===true&&current(context.scope),blocked,confirmRetirement,
   prepareCanonicalApproach,isCurrent:current,resolvePreparation:s=>sourceDriver.resolveDestinationPreparation(s),
   reserveDestination:s=>{
    if(!current(s))return null;
    if(!buildDestinationGeometry)return ledger.reserveDestination(s);
    const required=selectDestinationGeometry===undefined?true:selectDestinationGeometry(s);
    if(typeof required!=='boolean'||!current(s))return null;
    const release=ledger.reserveDestination(s);
    if(typeof release==='function')geometrySelections.set(s,required);
    return release;
   },
   consumeSourceEvidence:(s,p)=>current(s)&&sourceDriver.reservedEvidence()===p&&current(s)?p:null,
   isOwnerCurrent:o=>ledger.read(o.account,o.actor)===o&&ownerScopeCurrent(o)===true&&ledger.read(o.account,o.actor)===o});
  const state={sourceDriver,ledger,handle:null,revokePreparation:()=>{cancelled=true;}};
  async function prepareReserved(){
   if(preparing||cancelled)return null;
   preparing=true;
   let handle=null,ready=false;
   try{
    const scope=sourceDriver.reservedDestinationScope();
    if(!scope||!current(scope))return null;
    handle=mount.open(scope);
    if(!handle||!await handle.prepareAndAttach()||!current(scope)||!handle.observe())return null;
    state.handle=handle;ready=true;return handle;
   }catch{return null;}finally{
    try{if(handle&&!ready)handle.close();}catch{}finally{preparing=false;}
   }
  }
  // A teardown request during asynchronous preparation revokes activation,
  // without pretending the outstanding asset import has been disposed.
  function cancelPreparation(){
   if(!preparing)return false;
   cancelled=true;return true;
  }
  const controller=Object.freeze({prepareReserved,cancelPreparation,recoverQuarantine:()=>!preparing&&mount.recoverQuarantine()});
  controllerMounts.set(controller,state);
  return controller;
 }

 // Session-owned retention for completed crossings. The source driver must
 // finish settlement before its street can be torn down; the exact promoted
 // mount then remains reachable independently of that street. This is not a
 // gameplay scheduler or an onward-leg admission mechanism.
 function createSessionDestinationRegistry({account,session,ledger}={}){
  if(typeof account!=='string'||!account.trim()||!session||typeof session!=='object'||typeof ledger?.read!=='function')
   throw new TypeError('Missing destination registry scope');
  const retained=new Map();
  let busy=false;
  const exact=o=>!!o&&o.account===account&&o.session===session&&ledger.read(account,o.actor)===o;
  function retainSettled(sourceDriver,controller){
   if(busy)return null;
   busy=true;
   try{
    const state=controllerMounts.get(controller);
    const settlement=sourceDriver?.settlement?.(),owner=settlement?.result?.owner;
    if(!state||state.sourceDriver!==sourceDriver||state.ledger!==ledger||
       settlement?.status!=='settled'||!exact(owner)||state.handle!==owner.controller||
       retained.has(owner.actor)||settlement.continuationCurrent(exact)!==true||
       sourceDriver.settlement()!==settlement||!exact(owner))return null;
    const record={owner,controller,mount:state.handle,settlement,disposed:false};
    // Finish while the original scope is still valid. No callback or scene
    // access between successful finish and retaining the promoted record.
    if(sourceDriver.finishSettlement(settlement)!==true)return null;
    retained.set(owner.actor,record);
    return owner;
   }catch{return null;}finally{busy=false;}
  }
  function observe(owner){
   if(busy)return null;
   busy=true;
   try{
    const r=retained.get(owner?.actor);
    if(!r||r.owner!==owner||r.disposed||!exact(owner))return null;
    const p=r.mount.observe();
    return p?.identity===owner.identity&&p.quarter===owner.quarter&&exact(owner)?p:null;
   }catch{return null;}finally{busy=false;}
  }
  // Only an explicit session lifecycle cleanup of this exact owner can
  // close its mount. Async disposal and onward reservations remain tracked.
  // A newer owner cannot be removed using an older retained record.
  function dispose(owner){
   if(busy)return false;
   busy=true;
   try{
    const r=retained.get(owner?.actor);
    if(!r||r.owner!==owner||!exact(owner))return false;
    if(!r.disposed){
     if(r.mount.close()!==true&&r.controller.recoverQuarantine()!==true)return false;
     r.disposed=true;
    }
    if(r.settlement.releaseDisposedOwner()!==true)return false;
    retained.delete(owner.actor);
    return true;
   }catch{return false;}finally{busy=false;}
  }
  // A renderer-staged disabled actor may adopt an exact settled arrival.
  // Pending cleanup keeps the original row and record for a valid retry.
  // No activation, ordinary spawn, or second itinerary increment here.
  function adoptVisibleArrival(owner,candidate,scopeCurrent){
   if(busy)return null;
   busy=true;
   try{
    const r=retained.get(owner?.actor);
    if(!r||r.owner!==owner||!exact(owner)||typeof scopeCurrent!=='function'||
     r.settlement.canPrepareVisibleRebind(candidate,scopeCurrent)!==true)return null;
    if(!r.adopting){
     if(r.disposed||r.settlement.continuationCurrent(exact)!==true)return null;
     const p=r.mount.observe();
     if(p?.identity!==owner.identity||p.quarter!==owner.quarter||p.x!==owner.x||p.z!==owner.z||
      !exact(owner)||r.settlement.canPrepareVisibleRebind(candidate,scopeCurrent)!==true)return null;
     r.adopting=true;
    }
    if(!r.disposed){
     if(r.mount.close()!==true&&r.controller.recoverQuarantine()!==true)return null;
     r.disposed=true;
    }
    const next=r.settlement.rebindDisposedOwner(candidate,scopeCurrent);
    if(!next)return null;
    retained.delete(owner.actor);
    return next;
   }catch{return null;}finally{busy=false;}
  }
  const registry=Object.freeze({retainSettled,observe,dispose,adoptVisibleArrival,retainedOwner:actor=>retained.get(actor)?.owner||null});
  registryBindings.set(registry,Object.freeze({account,session,ledger}));return registry;
 }

 // Staged single-use transfer pump. Only a trusted caller may supply its
 // source actor adapter. This is not started by the gameplay scheduler.
 function createReservedDestinationTransfer({sourceDriver,controller,registry,sourceActors,movementCurrent}={}){
  const binding=controllerMounts.get(controller),registryScope=registryBindings.get(registry);
  if(!binding||binding.sourceDriver!==sourceDriver||binding.transfer||
   !registryScope||registryScope.ledger!==binding.ledger||
   typeof sourceActors?.retireSource!=='function'||typeof sourceActors.restoreSource!=='function')
   throw new TypeError('Missing trusted destination transfer dependencies');
  let phase='waiting',busy=false,stopRequested=false,mount=null,proof=null,settlement=null,owner=null,sourceOwner=null,actor=null;
  binding.transfer=true;
  const blocked=()=>{phase='blocked';return phase;};
  // Optional mount-local movement policy. Settlement is a separate obligation:
  // once a receipt starts settlement, revocation cannot abandon its owner.
  const mayMove=()=>{try{return !stopRequested&&(movementCurrent===undefined||typeof movementCurrent==='function'&&movementCurrent()===true)&&!stopRequested;}catch{return false;}};
  // Never close a possibly promoted mount, or release the source authority.
  function stopBeforeSettlement(){
   // The pump is single-use: after a terminal stop, the same controller
   // must not reopen a destination using a still-held source scan.
   binding.revokePreparation();
   try{if(mount&&sourceOwner&&!sourceDriver.settlement()&&
     binding.ledger.read(sourceOwner.account,sourceOwner.actor)===sourceOwner)mount.close();}catch{}
   return blocked();
  }
  async function advance(dt,time){
   if(busy||phase==='blocked'||phase==='retained'||!Number.isFinite(dt)||dt<=0||!Number.isFinite(time))return phase;
   busy=true;
   try{
    if(phase==='waiting'){
     if(!mayMove())return stopBeforeSettlement();
     const scope=sourceDriver.reservedDestinationScope(),reserved=sourceDriver.reservedEvidence();
     if(!mayMove())return stopBeforeSettlement();
     if(!scope||!reserved)return phase;
     if(scope.account!==registryScope.account||scope.session!==registryScope.session)return stopBeforeSettlement();
     sourceOwner=binding.ledger.read(scope.account,scope.actor);
     if(!mayMove()||!sourceOwner||sourceOwner.identity!==scope.sourceIdentity||sourceOwner.controller!==scope.sourceController)return stopBeforeSettlement();
     actor=scope.actor;proof=reserved;phase='preparing';
     mount=await controller.prepareReserved();
     if(!mount||!mayMove()||sourceDriver.reservedEvidence()!==proof||!sourceDriver.destinationScopeCurrent(scope)||!mayMove())return stopBeforeSettlement();
     phase='crossing';
     if(!mount.authorizeExit(proof)||!mayMove())return stopBeforeSettlement();
     return phase;
    }
    if(phase==='crossing'){
     if(!mayMove()||sourceDriver.reservedEvidence()!==proof||!mayMove()||!mount.tick(Math.min(dt,.08),time)||!mayMove())return stopBeforeSettlement();
     mount.stepExit(Math.min(dt,.08),2,mayMove);
     if(!mayMove())return stopBeforeSettlement();
     const arrival=mount.observeArrival();
     if(!mayMove())return stopBeforeSettlement();
     if(!arrival){if(mount.movementInvalid?.()===true||!mount.observe()||!mayMove())return stopBeforeSettlement();return phase;}
     const receipt=mount.issueArrivalReceipt();
     if(!receipt||!mayMove())return stopBeforeSettlement();
     // From this point the receipt cannot be retried; retain ambiguous
     // ownership/cleanup rather than closing a possibly promoted mount.
     phase='settling';
     settlement=sourceDriver.beginSettlement(actor,{receipt,mount,destinationIdentity:arrival.identity,sourceActors});
     if(!settlement)return blocked();
    }
    if(phase==='settling'){
     if(sourceDriver.settlement()!==settlement)return blocked();
     const status=sourceDriver.stepSettlement(settlement);
     if(status==='pending')return phase;
     if(status!=='settled')return blocked();
     const retained=registry.retainSettled(sourceDriver,controller);
     if(!retained)return blocked();
     owner=retained;phase='retained';
    }
    return phase;
   }catch{return phase==='settling'?blocked():stopBeforeSettlement();}finally{busy=false;}
  }
  // A scene owner can revoke a not-yet-settled transfer. The return value
  // acknowledges the request only; source clearance and verified disposal
  // remain separate obligations. Never interrupt a consumed arrival receipt.
  function requestStop(){
   if(phase==='preparing'){
    stopRequested=true;controller.cancelPreparation();return true;
   }
   if(phase!=='waiting'&&phase!=='crossing')return false;
   stopRequested=true;
   // Renderer teardown can be reentrant from a geometry or door callback.
   // Revoke admission immediately, but let the in-flight frame unwind before
   // explicitly closing its mount. The frame must not consume a receipt.
   if(busy){binding.revokePreparation();return true;}
   stopBeforeSettlement();return true;
  }
  return Object.freeze({advance,requestStop,status:()=>phase,retainedOwner:()=>owner});
 }
 // Renderer-side scene evidence is deliberately separate from gate-local
 // cleanup flags. A trusted renderer must register the original mount before
 // teardown. This is not yet bound to gameplay or sufficient guard/GPU proof.
 function createRendererSceneDisposalEvidence({engine,sourceScene}={}){
  if(!engine||sourceScene?.getEngine?.()!==engine||sourceScene.isDisposed!==false||
     !Array.isArray(engine.scenes)||!engine.scenes.includes(sourceScene))
   throw new TypeError('Invalid renderer source scene');
  const records=new WeakMap(),scenes=new WeakSet(),gates=new WeakSet();
  function register(context){
   try{
    const {scope,resources,gate}=context||{},scene=resources?.scene,parent=resources?.parent;
    if(!scope||!Object.isFrozen(scope)||scope.sourceScene!==sourceScene||records.has(scope)||
       !scene||scene===sourceScene||scenes.has(scene)||scene.getEngine?.()!==engine||
       scene.isDisposed!==false||sourceScene.isDisposed!==false||
       !Array.isArray(engine.scenes)||!engine.scenes.includes(sourceScene)||engine.scenes.includes(scene)||
       !gate||typeof gate!=='object'||gates.has(gate)||gate.quarter!==scope.to||
       parent?.getScene?.()!==scene||parent.isDisposed?.()!==false||
       !Array.isArray(scene.transformNodes)||!scene.transformNodes.includes(parent)||
       !Array.isArray(sourceScene.transformNodes)||sourceScene.transformNodes.includes(parent))return false;
    const observable=scene.onDisposeObservable;
    if(typeof observable?.addOnce!=='function'||!Array.isArray(observable.observers))return false;
    const privateGuardObservers=context.privateGuardObservers===true;
    if(privateGuardObservers&&!Array.isArray(gate.guards))return false;
    // The gate array itself is mutable; preserve its original member identities and roles.
    const guardMembers=privateGuardObservers?Array.from(gate.guards,guard=>Object.freeze({guard,kind:guard?.kind})):null;
    if(guardMembers?.some(({guard})=>!guard||typeof guard!=='object'))return false;
    const record={scope,resources,gate,scene,parent,laneFloor:gate.laneFloor,observable,sceneNodes:scene.transformNodes,
     sourceNodes:sourceScene.transformNodes,engineScenes:engine.scenes,event:false,registered:false,observer:null,
     guardList:privateGuardObservers?gate.guards:null,guardMembers:guardMembers&&Object.freeze(guardMembers),guardProof:null};
    // Bind exact identities before observing, and never replace a failed record.
    records.set(scope,record);scenes.add(scene);gates.add(gate);
    record.observer=observable.addOnce(disposedScene=>{if(disposedScene===scene)record.event=true;});
    record.registered=!!record.observer&&observable.observers.includes(record.observer);
    return record.registered;
   }catch{return false;}
  }
  // Separate renderer-side inspection of exact private robot observer identities.
  // The gate's historical verdict and independent external resource verdict are still required.
  function confirmGuardObservers(context){
   const rec=context?.scope&&records.get(context.scope);
   if(!rec||!rec.registered||!rec.guardList||context.resources!==rec.resources||context.gate!==rec.gate||rec.guardProof!==null)return false;
   rec.guardProof=false; // a failed pre-disposal observation cannot be repaired by scene disposal
   try{
    if(rec.scene.isDisposed!==false||rec.gate.guards!==rec.guardList||context.gateAttempted!==true||context.gateOK!==true)return false;
    const seen=new Set();
    if(rec.guardList.length!==rec.guardMembers.length||rec.guardMembers.some(({guard,kind},i)=>rec.guardList[i]!==guard||guard.kind!==kind))return false;
    for(const {guard} of rec.guardMembers){
     if(!guard||typeof guard!=='object')return false;
     if(guard.kind!=='robot'&&guard.kind!=='function')continue;
     // Unattempted guards have no controller; an attempted but missing one is uncertain.
     if(!guard.robot){if(guard.node||guard.tried!==0)return false;continue;}
     const evidence=guard.robot.privateObserverEvidence?.();
     if(!Array.isArray(evidence)||!Object.isFrozen(evidence)||evidence.length!==2)return false;
     const keys=new Set();
     for(const item of evidence){
      if(!item||!Object.isFrozen(item)||!['onBeforeRenderObservable','onAfterAnimationsObservable'].includes(item.key)||keys.has(item.key)||
       !item.observer||seen.has(item.observer)||!item.observable||rec.scene[item.key]!==item.observable||
       !Array.isArray(item.list)||!Array.isArray(item.observable.observers)||item.list.includes(item.observer)||item.observable.observers.includes(item.observer))return false;
      keys.add(item.key);seen.add(item.observer);
      for(const other of new Set([sourceScene,...engine.scenes])){
       if(other===rec.scene)continue;
       const list=other?.[item.key]?.observers;
       if(!Array.isArray(list)||list.includes(item.observer))return false;
      }
     }
    }
    rec.guardProof=true;return true;
   }catch{return false;}
  }
  function confirm(context){
   try{
    const rec=context?.scope&&records.get(context.scope);
    if(!rec||!rec.registered||!rec.event||(rec.guardList&&rec.guardProof!==true)||context.factoryStarted!==true||
       context.resources!==rec.resources||context.gate!==rec.gate||
       rec.resources.scene!==rec.scene||rec.resources.parent!==rec.parent||
       rec.scene.isDisposed!==true||rec.parent.isDisposed?.()!==true||
       rec.scene.onDisposeObservable!==rec.observable||!Array.isArray(rec.observable.observers)||
       rec.observable.observers.includes(rec.observer)||
       !Array.isArray(engine.scenes)||engine.scenes.includes(rec.scene)||rec.engineScenes.includes(rec.scene)||
       !Array.isArray(rec.scene.transformNodes)||rec.sceneNodes.includes(rec.parent)||
       rec.scene.transformNodes.includes(rec.parent)||rec.sourceNodes.includes(rec.parent)||
       !Array.isArray(sourceScene.transformNodes)||sourceScene.transformNodes.includes(rec.parent))
     return false;
    // A retired source may legitimately be absent; a live source must still
    // belong to the renderer. Never accept a private root in another scene.
    if(sourceScene.isDisposed===false?!engine.scenes.includes(sourceScene):
       sourceScene.isDisposed!==true||engine.scenes.includes(sourceScene))return false;
    return engine.scenes.every(s=>Array.isArray(s.transformNodes)&&!s.transformNodes.includes(rec.parent));
   }catch{return false;}
  }
  // Live evidence is distinct from the historical disposal verdict. It is
  // usable only for the exact registered scope, gate, virtual scene and floor.
  const audit=Object.freeze({register,confirm,confirmGuardObservers});
  liveGroundAudits.set(audit,(scope,scene,gate,floor)=>{
   try{
    const rec=records.get(scope);
    return !!rec&&rec.registered&&!rec.event&&rec.scene===scene&&rec.gate===gate&&
     !!floor&&rec.laneFloor===floor&&gate.laneFloor===floor&&gate.quarter===scope.to&&
     rec.resources.scene===scene&&rec.resources.parent===rec.parent&&
     scene.isDisposed===false&&scene.getEngine()===engine&&
     sourceScene.isDisposed===false&&sourceScene.getEngine()===engine&&
     engine.scenes===rec.engineScenes&&engine.scenes.includes(sourceScene)&&!engine.scenes.includes(scene)&&
     rec.parent.getScene()===scene&&rec.parent.isDisposed()===false&&scene.transformNodes.includes(rec.parent)&&
     floor.getScene()===scene&&floor.isDisposed()===false&&floor.isEnabled()===true&&scene.meshes.includes(floor)&&
     engine.scenes.every(s=>Array.isArray(s.transformNodes)&&!s.transformNodes.includes(rec.parent)&&
      Array.isArray(s.meshes)&&!s.meshes.includes(floor));
   }catch{return false;}
  });
  return audit;
 }
 const api={createDestinationApproachActor,createDestinationGround,createDestinationStreetArrivalGround,createDestinationCollision,createDestinationApproach,createDestinationApproachStepGround,createDestinationApproachCursor,createDestinationMount,createIsolatedSceneFactory,createReservedDestinationController,createSessionDestinationRegistry,createReservedDestinationTransfer,createRendererSceneDisposalEvidence};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.VoidNpcDestination=api;
})(typeof globalThis!=='undefined'?globalThis:this);
