// Londoner Female. Coordinates are in the supplied T pose (+Z forward).
// Skin only a visit's private geometry. The container and bind arrays stay immutable.
(function(root){
 const unit=.664, clamp=x=>Math.max(0,Math.min(1,x));
 function smooth(x){x=clamp(x);return x*x*(3-2*x);}
 function bind(B,model){
  const parts=model.getChildMeshes().filter(m=>m.getTotalVertices());
  if(parts.length!==13||parts.some(m=>m.getTotalVertices()!==3106))throw Error('Unexpected Londoner Female geometry');
  const base=parts[0].getVerticesData('position'),positions=new Float32Array(base),active=new Set();
  // The GLB primitives share one vertex accessor. Upload it once per pose.
  const indices=[],normals=new Float32Array(base.length),engine=model.getScene().getEngine();
  const pos=new B.Buffer(engine,positions,true,3),normal=new B.Buffer(engine,normals,true,3);
  model.onDisposeObservable.addOnce(()=>{pos.dispose();normal.dispose();});
  parts.forEach(m=>{
   m.makeGeometryUnique();
   for(const i of m.getIndices()){indices.push(i);active.add(i*3);}
   m.setVerticesBuffer(pos.createVertexBuffer('position',0,3));
   m.setVerticesBuffer(normal.createVertexBuffer('normal',0,3));
   m.setBoundingInfo(new B.BoundingInfo(new B.Vector3(-1.3,-1.35,-1),new B.Vector3(1.3,1.35,1.8)));
  });
  const skin=Array.from(active,i=>{
   const x=base[i],y=base[i+1],z=base[i+2],a=Math.abs(x),side=Math.sign(x);
   return {i,x,y,z,a,side,arm:y>.51&&y<.92?smooth((a-.15)/.15):0,
    neck:smooth((y-.845)/.095),eye:smooth((z-.204)/.038)*smooth((.036-Math.abs(y-1.064))/.021)*smooth((a-.012)/.018),
    lip:smooth((z-.205)/.03)*smooth((.048-Math.abs(y-.976))/.024)*smooth((.06-a)/.022)};
  });
  // Two-link sleeves. Interpolate the elbow bend across the cuff side of the joint.
  function sleeve(s,reach,lift,swing,laugh){
   const normalize=v=>{const n=Math.hypot(...v);return v.map(x=>x/n)};
   const blend=(v,to)=>normalize(v.map((x,i)=>x+(to[i]-x)*reach));
   const frame=d=>{
    // Rotate the sleeve cross section with the limb, including the wrist.
    const up=[s,0,0];
    const dot=up.reduce((a,x,i)=>a+x*d[i],0);
    const r=normalize(up.map((x,i)=>x-dot*d[i]));
    return [d,r,[s*(d[1]*r[2]-d[2]*r[1]),s*(d[2]*r[0]-d[0]*r[2]),s*(d[0]*r[1]-d[1]*r[0])]];
   };
   return [frame(blend([s*.23,-.96,.08+swing],laugh?[s*.41,-.34,.85]:[s*.61,-.66,.47])),
    frame(blend([s*.08,-.94+lift*1.67,.32+lift*.65],laugh?[-s*.65,.69,-.32]:[-s*.9,.42,.13]))];
  }
  return function pose({time:t,step,walk,sit,bow,dance,gesture,beat,look,tilt,blink,smile,mouth}){
   const wave=Math.sin(step)*walk,breath=Math.sin(t*2.4),sway=.012*Math.sin(t*1.32)+.045*wave+.068*dance*Math.sin(t*3);
   const arms=[-1,1].map(s=>{
    const active=s===1,reach=active&&['laugh','heart'].includes(gesture)?beat:0;
    return sleeve(s,reach,(active?beat*.49:0)+dance*.44+sit*.32,s*wave*.39,gesture==='laugh');
   });
   const yaw=Math.sin(look-.57*sit),cy=Math.cos(look-.57*sit),roll=Math.sin(tilt),cr=Math.cos(tilt);
   for(const {i,x,y,z,a,side:s,arm,neck,eye,lip} of skin){
    let X=x,Y=y,Z=z;
    if(arm){
     const [upper,lower]=arms[s>0?1:0],d=a-.215,b=Math.max(0,d-.435),h=d-b,r=y-.746,q=z-.105;
     const w=smooth((d-.34)/.19);
     const offset=j=>upper[0][j]*h+lower[0][j]*b+
      (upper[1][j]*(1-w)+lower[1][j]*w)*r+(upper[2][j]*(1-w)+lower[2][j]*w)*q;
     X+=(s*.215+offset(0)-x)*arm;
     Y+=(.746+offset(1)-y)*arm;
     Z+=(.105+offset(2)-z)*arm;
    }
    if(neck){
     Y+=eye*(1.064-y)*blink*.96+lip*(smile*a*.24-mouth*.017*smooth((.982-y)/.012));
     const dx=X*cy+(Z-.13)*yaw,dy=Y-.89;
     Z+=((Z-.13)*(cy-1)-X*yaw)*neck;
     X+=(dx*cr-dy*roll-X)*neck;Y+=(dx*roll+dy*(cr-1))*neck;
    }
    const h=y+1.25,body=smooth(h/1.39),skirt=1-smooth(h/1.42);
    X+=sway*body;
    Z+=skirt*(wave*s*.18+.085*dance*Math.sin(t*3+s))+.09*bow*Math.max(0,y-.18);
    Y+=body*(.009*breath-.113*bow-.022*walk*Math.abs(Math.sin(step))-.034*dance*Math.abs(Math.sin(t*3)));
    // Cushion top .58 m. Fold the skirt across the lap and drape the hem over the front edge.
    if(gesture==='ankle'&&s>0&&h<.4){
     // A brief shoe tip from beneath the hem. Leave the other foot planted.
     const tip=beat*(1-smooth(h/.4));
     Z+=tip*.19;Y+=tip*(a>.27?.068:.014);
    }
    if(sit){
     // The loader mirrors local X. Turn toward the player on the adjoining cushion while keeping the skirt forward.
     const twist=-.43*sit*smooth((h-1.41)/.54),cx=Math.cos(twist),sx=Math.sin(twist),prev=X;
     X=prev*cx+(Z-.1)*sx;
     Z=.1+(Z-.1)*cx-prev*sx;
     const lap=smooth((h-.61)/.81);
     const seated=h>1.42?h-.385:Math.min(.89,h*1.04)+lap*.145;
     Y+=(seated-h)*sit;
     Z+=sit*(1-lap)*(.97-.31*z);
    }
    positions[i]=X;positions[i+1]=Y;positions[i+2]=Z;
   }
   B.VertexData.ComputeNormals(positions,indices,normals);
   pos.update(positions);normal.update(normals);
  };
 }
 root.VoidAgnesRig={bind,unit};
})(globalThis);
