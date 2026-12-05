/* Cross passages use the same footprint for the slab openings, pedestrian
   collision and walking height. z increases along the ramp by dir * run. */
(function(root){
 const floodColors=['#18cdeb','#aa40ed'];
 const rampHalfWidth=1.35,passageHalfWidth=3,depth=5,run=21;
 function strip(x0,x1,z0,z1){return [x0,x1,Math.min(z0,z1),Math.max(z0,z1)];}
 function subtract(rect,cut){
  const [a,b,c,d]=rect,[u,v,s,t]=cut;
  const x=Math.max(a,u),X=Math.min(b,v),z=Math.max(c,s),Z=Math.min(d,t);
  if(X<=x||Z<=z)return [rect];
  return [[a,x,c,d],[X,b,c,d],[x,X,c,z],[x,X,Z,d]].filter(([a,b,c,d])=>b>a&&d>c);
 }
 function station(xs,start,dir,landingLength){
  const end=start+dir*run,mid=end+dir*passageHalfWidth,left=xs[0]-rampHalfWidth,right=xs.at(-1)+rampHalfWidth;
  const holes=xs.map(x=>strip(x-rampHalfWidth,x+rampHalfWidth,start,end+dir*2*passageHalfWidth));
  const tunnel=strip(left,right,end,end+dir*2*passageHalfWidth);
  const landings=xs.map(x=>strip(x-rampHalfWidth,x+rampHalfWidth,start-dir*landingLength,start));
  const paths=[...holes,tunnel,...landings];
  const inside=(r,x,z)=>x>=r[0]&&x<=r[1]&&z>=r[2]&&z<=r[3];
  function height(x,z){
   if(inside(tunnel,x,z))return -depth;
   if(holes.some(r=>inside(r,x,z)))return -depth*Math.min(1,Math.max(0,(z-start)*dir/run));
   return 0;
  }
  const walls=[];
  function wall(x,z,w,d){walls.push({id:'underpass-'+start+'-'+walls.length,position:[x,0,z],size:[w,7,d]});}
  for(const x of xs)for(const n of [-1,1])wall(x+n*(rampHalfWidth+.08),(start+end)/2,.16,run);
  wall((left+right)/2,end+dir*(2*passageHalfWidth+.08),right-left+.32,.16);
  wall(left-.08,mid,.16,2*passageHalfWidth);wall(right+.08,mid,.16,2*passageHalfWidth);
  for(let i=1;i<xs.length;i++)wall((xs[i-1]+xs[i])/2,end-dir*.08,xs[i]-xs[i-1]-2*rampHalfWidth,.16);
  const fixtures=[];
  for(let x=left+1;x<right-1;x+=4){const side=fixtures.length%2?-1:1;fixtures.push({x,z:mid+side*(passageHalfWidth-.2)});}
  return {fixtures,xs,start,dir,end,mid,holes,landings,paths,tunnel,walls,height,
   walkable:(x,z)=>paths.some(r=>inside(r,x,z)),
   cut:(rect,rects)=>rects.reduce((parts,c)=>parts.flatMap(p=>subtract(p,c)),[rect])};
 }
 const pad=station([-2.9,18.4],-359,1,15),city=station([-9,17.1],280,-1,16),remote=station([-12,0,12],15,1,22);
 function build(p,box,{concrete,wall,steel,lamp,lenses},sign){
  const [left,right]=p.tunnel;
  const tilt=p.dir*Math.atan2(depth,run),span=Math.hypot(depth,run);
  for(const x of p.xs){
   box(concrete,x,-depth/2-.12,(p.start+p.end)/2,2*rampHalfWidth,.24,span,0,0,tilt);
   for(const n of [-1,1]){
    const edge=x+n*(rampHalfWidth-.08);
    box(steel,edge,.87-depth/2,(p.start+p.end)/2,.07,.08,span,0,0,tilt);
    for(const f of [.06,.28,.5,.72,.94])box(steel,edge,.44-depth*f,p.start+run*f*p.dir,.075,.88,.075);
   }
   for(const fraction of [.14,.48,.82]){
    const z=p.start+p.dir*run*fraction,y=-depth*fraction;
    box(lenses[0],x-rampHalfWidth+.12,y+.78,z,.07,.08,1.8);
    box(lenses[1],x+rampHalfWidth-.12,y+.78,z,.07,.08,1.8);
   }
   sign('TRACK UNDERPASS',x,2.15,p.start+p.dir*.2,2.55,.44,p.dir===1?0:Math.PI);
   box(steel,x+rampHalfWidth+.08,1.1,p.start,.12,2.2,.12);
  }
  for(const w of p.walls){
   const [x,,z]=w.position,[width,,length]=w.size;
   const top=width>3?-1.95:.7;
   box(wall,x,(top-depth)/2,z,width,depth+top,length);
   box(steel,x,top+.04,z,width+.035,.08,length+.035);
  }
  box(concrete,(left+right)/2,-depth-.14,p.mid,right-left,.28,passageHalfWidth*2);
  for(let i=1;i<p.xs.length;i++){
   const a=p.xs[i-1]+rampHalfWidth,b=p.xs[i]-rampHalfWidth;
   box(concrete,(a+b)/2,-1.95,p.mid,b-a,.24,passageHalfWidth*2);
  }
  for(let i=1;i<p.xs.length;i++){
   const a=p.xs[i-1]+rampHalfWidth,b=p.xs[i]-rampHalfWidth;
   for(const side of [-1,1]){
    const wallZ=p.mid+side*(passageHalfWidth-.1);
    box(steel,(a+b)/2,-4.03,wallZ,b-a,.07,.08);
    for(let x=a+.45;x<b-.4;x+=2.2){
     box(steel,x,-3.47,wallZ,.085,2.84,.12);
     box(lamp,x,-4.76,wallZ-side*.085,.24,.06,.04);
    }
   }
  }
  for(let i=0;i<p.fixtures.length;i++){
   const {x,z}=p.fixtures[i],side=Math.sign(z-p.mid);
   box(steel,x,-2.85,z+side*.1,.98,.32,.14);
   box(lenses[i%lenses.length],x,-2.88,z,.64,.17,.10);
  }
 }
 // A shared matte finish keeps the two station renderers consistent. The grain
 // is baked once per station scene, rather than generated for each wall segment.
 function finishes(B,scene,materials,textures,lamp){
  const grain=new B.DynamicTexture('underpass-mineral-grain',256,scene,true);
  const ctx=grain.getContext(),pixels=ctx.createImageData(256,256);
  let seed=3217;
  for(let i=0;i<pixels.data.length;i+=4){
   seed=(Math.imul(seed,1664525)+1013904223)>>>0;
   const shade=145+(seed>>>25)*.6;
   pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=shade;pixels.data[i+3]=255;
  }
  ctx.putImageData(pixels,0,0);grain.update();textures.push(grain);
  function matte(name,color){
   const m=new B.StandardMaterial('underpass-'+name,scene);
   m.diffuseColor=B.Color3.FromHexString(color);m.diffuseTexture=grain;m.emissiveColor=m.diffuseColor.scale(.18);
   m.specularColor=B.Color3.Black();m.maxSimultaneousLights=8;
   materials.push(m);return m;
  }
  const lenses=floodColors.map((color,i)=>{
   const m=new B.StandardMaterial('underpass-flood-lens-'+i,scene);
   m.disableLighting=true;m.emissiveColor=B.Color3.FromHexString(color);
   materials.push(m);return m;
  });
  return {lenses,wall:matte('charcoal','#2a2b2d'),concrete:matte('basalt','#37383a'),steel:matte('blackened-steel','#323336'),lamp};
 }
 function lighting(B,scene,parent,stations,{transitionsOnly=false}={}){
  const lights=stations.map(p=>p.fixtures.map(({x,z},i)=>{
   const side=Math.sign(z-p.mid);
   const light=new B.SpotLight('underpass-flood',new B.Vector3(x,-2.92,z-side*.24),
    new B.Vector3(.16,-.65,-side).normalize(),2.1,1.1,scene);
   light.parent=parent;light.diffuse=B.Color3.FromHexString(floodColors[i%floodColors.length]);light.range=8.5;
   light.specular=B.Color3.Black();light.renderPriority=2;light.setEnabled(false);return light;
  }));
  for(const [i,p] of stations.entries())for(const x of p.xs)for(const fraction of [.14,.48,.82]){
   const light=new B.PointLight('underpass-ramp-wash',new B.Vector3(x,-depth*fraction+1.45,p.start+p.dir*run*fraction),scene);
   light.parent=parent;light.range=7.5;light.renderPriority=3;light.diffuse=B.Color3.FromHexString(fraction===.48?'#ad80e4':'#79e2e9');light.specular=B.Color3.Black();light.setEnabled(false);lights[i].push(light);
  }
  return {tick(player){
   for(let n=0;n<stations.length;n++){
    for(const light of lights[n]){
     const distance=player?Math.hypot(player.x-light.position.x,player.z-light.position.z):Infinity;
     const fade=Math.min(1,Math.max(0,(16-distance)/5));
     light.intensity=12*fade;
     if(!transitionsOnly||light.isEnabled(false)!==(fade>0))light.setEnabled(fade>0);
    }
   }
  },dispose(){for(const group of lights)for(const light of group)light.dispose();}};
 }
 const api={pad,city,remote,build,finishes,lighting};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.VoidRailUnderpass=api;
})(globalThis);
