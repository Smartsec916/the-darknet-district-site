/* Companion environments. The same furnishing plan supplies the walking hulls and the renderer. */
(function(){
 const choices=[
  ['college','Kyoto College: Anatomy 301','Study anatomy with adult students and an adult instructor at a Japanese college.'],
  ['office','Work Office','Explore a skyline office with a glass director’s suite, cubicles and a break room.'],
  ['siege-attacker','Castle Siege · Attacker','Start at the equipment camp behind the rock outcrop.'],
  ['siege','Castle Siege · Defender','Start in the courtyard with the defenders’ equipment.'],
  ['arena','Roman Coliseum','Step onto the arena floor beneath the frescoes of the imperial gallery.'],
  ['future','Futuristic Bedroom','Meet Luma, your holographic companion, in a high-tech capsule penthouse.'],
  ['chamber','Medieval Bedroom','Join Agnes in a timber chamber beneath a woven stag tapestry.'],
  ['studio','Video Production Studio','Visit a working film set and talk to the director between takes.']
 ].map(([id,label,description])=>({id,label,description,preview:'void-runner/assets/vr/scenery/preview-'+id+'.jpg'}));
 const known=id=>choices.some(c=>c.id===id);
 const isCastle=id=>id==='siege'||id==='siege-attacker';
 const hasBed=id=>['future','chamber','studio'].includes(id);
 const studioCast=[
  {name:'studio-cast-1',x:-1.76,z:1.37,yaw:Math.PI-.44,scale:.667},
  {name:'studio-cast-2',x:1.76,z:1.37,yaw:Math.PI+.32,scale:.695}
 ];
 // Seat tops come from the studio plan: stool leather sits at y=.46 with height .10.
 const studioFurniture={
  camera:{x:2.75,y:1.49,z:-2.25},
  stools:studioCast.map(({name,x,z})=>({name,x,z:z+.35,seatY:.51,hipY:.595,furniture:'stool'})),
  bed:{x:0,z:3.2,mattressZ:3.42,edgeZ:2.29,seatY:.81,hipY:.81,furniture:'bed'},
  couch:{x:-4.72,z:-.64,seatY:.58,hipY:.66,furniture:'couch'}
 };
 // The viewfinder is offset from the tripod's geometric center.
 const cameraStation={x:2.75,z:-2.25,yaw:-.68};
 function operatorMark(){
  const {x,z,yaw}=cameraStation,right=.11,back=.81;
  return [x+right*Math.cos(yaw)-back*Math.sin(yaw),0,z-right*Math.sin(yaw)-back*Math.cos(yaw)];
 }
 // The imported cast stores separate face normals even where corners coincide.
 // Angle weighting keeps narrow triangles from biasing the surface across UV seams.
 function studioNormals(positions,normals,indices){
  const corners=new Map(),weights=new Float32Array(positions.length/3);
  for(let i=0;i<positions.length;i+=3){
   const key=positions[i]+','+positions[i+1]+','+positions[i+2];
   if(!corners.has(key))corners.set(key,[]);
   corners.get(key).push(i);
  }
  for(let face=0;face<indices.length;face+=3)for(let j=0;j<3;j++){
   const a=3*indices[face+j],b=3*indices[face+(j+1)%3],c=3*indices[face+(j+2)%3];
   const x=positions[b]-positions[a],y=positions[b+1]-positions[a+1],z=positions[b+2]-positions[a+2];
   const u=positions[c]-positions[a],v=positions[c+1]-positions[a+1],w=positions[c+2]-positions[a+2];
   weights[a/3]+=Math.atan2(Math.hypot(y*w-z*v,z*u-x*w,x*v-y*u),x*u+y*v+z*w);
  }
  const out=new Float32Array(normals);
  for(const group of corners.values()){
   if(group.length<2)continue;
   for(const i of group){
    let x=0,y=0,z=0;
    for(const j of group){
     if(normals[i]*normals[j]+normals[i+1]*normals[j+1]+normals[i+2]*normals[j+2]<.42)continue;
     const w=weights[j/3];
     x+=normals[j]*w;y+=normals[j+1]*w;z+=normals[j+2]*w;
    }
    const length=Math.hypot(x,y,z);
    if(length>1e-7){out[i]=x/length;out[i+1]=y/length;out[i+2]=z/length;}
   }
  }
  return out;
 }
 // Hair, lash, shadow and mole maps carry real cut-out alpha. Body, face, eye, hairband and pubes maps do not:
 // those DAZ exports still ship as BLEND with baseColor alpha 0.9999, so the skin sorts as glass.
 function solidCastMaterial(name){
  const n=String(name||'');
  if(/hairband/i.test(n))return true;
  if(/hair|lash|eyeash|shadow|mole/i.test(n))return false;
  return /body|face|eyeball|eyes|pubes/i.test(n);
 }
 function opaqueCastMaterial(mat){
  if(!mat||!solidCastMaterial(mat.name))return;
  const opaque=globalThis.BABYLON?.PBRMaterial?.PBRMATERIAL_OPAQUE??0;
  mat.transparencyMode=opaque;mat.alpha=1;mat.useAlphaFromAlbedoTexture=false;mat.forceDepthWrite=true;
  if(mat.albedoTexture)mat.albedoTexture.hasAlpha=false;
 }
 // Seam normals, plus opaque depth writes on solid cast surfaces. Authored positions, colours and textures stay.
 function shadeCast(node){
  const seen=new Set();
  for(const mesh of node.getChildMeshes()){
   const mat=mesh.material;
   if(mat&&!seen.has(mat)){seen.add(mat);opaqueCastMaterial(mat);}
   if(!/_(body|face|head_eyeballs|eyes)_/i.test(mat?.name))continue;
   const p=mesh.getVerticesData('position'),n=mesh.getVerticesData('normal'),tri=mesh.getIndices();
   if(!p||!n||!tri?.length)continue;
   mesh.makeGeometryUnique();
   mesh.setVerticesData('normal',studioNormals(p,n,tri));
  }
 }

 const chamberPot=[-2.34,0,2.66];
 const historical=id=>['arena','siege','chamber'].includes(id);
 function plan(id,r={}){
  if(isCastle(id))id='siege';
  const solids=[],props=[],solid=(x,z,w,d)=>solids.push({id:'vr-set-'+solids.length,position:[x,1,z],size:[w,2,d]});
  const b=(mat,x,y,z,w,h,d,rad=0,rot=0)=>r.box?.(mat,[x,y,z],[w,h,d],rad,rot);
  const cylinder=(mat,x,y,z,diam,h,top=diam)=>r.cylinder?.(mat,[x,y,z],diam,h,top);
  const wall=(mat,x,z,w,d,h)=>{solid(x,z,w,d);b(mat,x,h/2,z,w,h,d);};
  const pic=(name,x,y,z,w,h)=>r.picture?.(name,[x,y,z],w,h);
  const model=(name,x,z,height,yaw,w,d)=>{props.push({name,x,z,height,yaw});solid(x,z,w,d);};
  const sphere=(mat,x,y,z,w,h,d)=>r.sphere?.(mat,[x,y,z],[w,h,d]);
  const floor=id==='arena'?'sand':id==='siege'?'grass':id==='studio'?'metal':id==='future'?'deck':id==='college'?'maple':'wood';
  const side=id==='college'||id==='future',open=id==='siege'||id==='arena';
  const roomWall=id==='chamber'?'carved':id==='future'?'shell':id==='college'?'cream':id==='studio'?'watercolor':'plaster';
  const bench=(x,z,length,upholstery)=>{
   solid(x,z,.98,length);b('wood',x,.23,z,.94,.35,length,.05);
   for(let i=0;i<3;i++)b(upholstery,x+.03,.47,z+(i-1)*length/3,.94,.22,length/3-.018,.09);
   b(upholstery,x-.43,.78,z,.19,.79,length,.08);
   for(const end of [-1,1])b(upholstery,x,.63,z+end*length*.49,.97,.3,.12,.055);
  };
  const desk=(x,z,width,monitor=false,books=true)=>{
   solid(x,z,width,.76);b('wood',x,.77,z,width,.085,.76,.027);
   for(const sign of [-1,1]){b('metal',x+sign*(width/2-.14),.37,z,.065,.72,.58,.018);}
   if(monitor){b('metal',x,.84,z,.48,.04,.28,.015);b('metal',x,1.02,z,.08,.35,.07);b('dark',x,1.28,z,.98,.55,.06,.025);b('screen',x,1.28,z-.035,.91,.48,.01);b('dark',x,.83,z-.22,.53,.025,.17,.008);}
   else if(books){for(let i=0;i<3;i++)b(i===2?'linen':'leather',x-.24,.83+i*.038,z,.38,.036,.27,.01,.07*i);}
  };
  const shelf=(x,z)=>{
   for(let j=0;j<5;j++){b('wood',x,.22+j*.42,z,1.5,.055,.37,.015);if(j===4)break;
    for(let i=0;i<12;i++){const h=.25+.08*Math.abs(Math.sin(i*7+j));b(['leather','linen','dark'][(i+j)%3],x-.62+i*.105,.25+j*.42+h/2,z,.082,h,.24,.009);}}
   for(const dx of [-.77,.77])b('wood',x+dx,1.02,z,.06,2,.38);solid(x,z,1.6,.38);
  };
  const bed=()=>{
   const capsule=id==='future';
   solid(0,3.55,3,2.75);b(capsule?'shell':'wood',0,.25,3.55,3,.46,2.75,capsule ? .22 : .09);b('linen',0,.56,3.55,2.94,.27,2.66,.12);
   b(id==='studio'?'linen':'velvet',0,.71,3.2,2.99,.13,1.82,.06);
   // A bound woven rug extends past the bed frame on all four sides.
   b('velvet',0,.016,3.38,4.02,.032,3.12,.015);
   for(const x of [-1.92,1.92])b('linen',x,.034,3.38,.045,.006,2.97);
   for(const z of [1.89,4.87])b('linen',0,.034,z,3.88,.006,.04);
   for(const x of [-.78,.78])b('linen',x,.8,4.39,1.21,.22,.56,.105,x*.06);
   r.drape?.(id==='studio'?'ivory':'velvet',[0,.795,3.18]);
   b(capsule?'velvet':'leather',0,1.02,4.93,3.14,1.5,.18,.085);
  };
  // Stop the floor slab at the classroom facade so it cannot project into the yard.
  if(id==='college')b(floor,1.55,-.16,0,15.7,.32,11);
  else b(floor,0,-.16,0,id==='siege'?116:open?46:id==='office'?23.4:19,.32,id==='siege'?130:open?43:11);
  if(!open){
   const west=id==='office'?-11.6:-6.2,east=side?9.4:id==='office'?11.6:6.2,mid=(east+west)/2,w=east-west;
   wall(roomWall,mid,-5.2,w,.22,3.9);
   if(id==='office'){
    // Continuous collision at the sill, with real openings above it.
    solid(0,5.2,w,.22);
    for(const [a,c] of [[west,-5.45],[5.45,6.15],[11.39,east]])b('plaster',(a+c)/2,1.95,5.2,c-a,3.9,.22);
    b('plaster',0,.6,5.2,w,1.2,.22);
    b('plaster',0,3.72,5.2,w,.36,.22);
    for(const y of [1.23,3.51])b('metal',0,y,5.1,w,.065,.24);
   }else wall(roomWall,mid,5.2,w,.22,3.9);
   if(id==='college'){
    // The exterior is scenery. Keep the original walking hull across the opening.
    solid(-6.2,0,.22,10.5);
    b('cream',-6.2,.51,0,.22,1.02,10.5);
    b('cream',-6.2,3.48,0,.22,.84,10.5);
    for(const z of [-4.78,4.78])b('cream',-6.2,2.04,z,.22,2.04,.94);
    b('cream',-6.16,1.02,0,.48,.075,8.7,.015);
    b('cream',-6.16,3.06,0,.36,.075,8.7);
    for(const z of [-4.31,4.31])b('cream',-6.16,2.04,z,.36,2.05,.07);
   }else if(id!=='chamber')wall(roomWall,west,0,.22,10.5,3.9);
   if(id!=='chamber')wall(roomWall,east,0,.22,10.5,3.9);
   else for(const side of [-1,1]){
    const x=6.2*side;
    solid(x,0,.22,10.5);
    b(roomWall,x,2.045,0,.22,3.71,10.5);
    let start=-5.25;
    for(const [,z] of ratHoles.filter(([s])=>s===side)){
     const end=z-.128;
     b(roomWall,x,.095,(start+end)/2,.22,.19,end-start);
     start=z+.128;
     b('burrow',side*6.16,.097,z,.018,.194,.258);
     for(const sign of [-1,1])b(roomWall,x,.19,z+sign*.128,.22,.079,.079,0,[Math.PI/4,0,0]);
    }
    b(roomWall,x,.095,(start+5.25)/2,.22,.19,5.25-start);
   }
   b(id==='studio'?'dark':id==='college'?'cream':id==='future'?'shell':'plaster',mid,3.98,0,w,.18,10.5);
   if(id!=='future')for(const z of [-5,5]){
    if(id==='chamber'&&z<0){
     for(const [a,end] of [[west,.73],[2.17,east]])b('wood',(a+end)/2,.12,z,end-a,.24,.09);
    }else b(id==='college'?'maple':'wood',mid,.12,z,w,.24,.09);
    b('metal',mid,3.72,z,w,.07,.12);
   }
   if(!['future','college'].includes(id))for(const x of [-5.7,-3.4,-1.1,1.2,3.5,5.8]){
    b(historical(id)?'wood':'metal',x,3.76,0,.12,.24,10.3,.018);
    if(!historical(id))b('lamp',x,3.61,-.25,.045,.028,3.2);
   }
   if(id==='office'){
    for(const z of [-4.99,4.99]){b('carved',mid,.58,z,w,1.13,.12);b('wood',mid,1.17,z,w,.075,.19,.02);}
    for(const x of [west+.16,east-.16]){b('carved',x,.58,0,.12,1.13,10.25);b('wood',x,1.17,0,.19,.075,10.25,.02);}
   }
   if(side){for(const z of [-3.15,3.15])wall(roomWall,6.05,z,.2,4.1,3.9);b(id==='future'?'shell':id==='college'?'maple':'wood',6.05,3.13,0,.24,1.46,2.2);
    for(const z of [-1.08,1.08])b(id==='future'?'steel':'metal',6.05,1.23,z,.27,2.46,.09);}
  }
  if(id!=='siege')bench(-4.72,-.64,2.82,id==='studio'?'ivory':historical(id)?'leather':'velvet');
  if(hasBed(id))bed();
  if(id==='college'||id==='office'){
   if(id==='college'){
    for(const x of [-2.48,-.85,.78,2.41])for(const z of [-2.34,-.36,1.62]){
     b('maple',x,.75,z,.88,.063,.58,.03);b('cream',x,.65,z,.74,.12,.46,.04);
     for(const dx of [-.32,.32])for(const dz of [-.2,.2])cylinder('steel',x+dx,.35,z+dz,.036,.68);
     const cz=z-.53;b('maple',x,.43,cz,.43,.06,.39,.025);b('maple',x,.74,cz-.18,.43,.2,.055,.025);
     for(const dx of [-.155,.155]){cylinder('steel',x+dx,.41,cz-.17,.032,.82);cylinder('steel',x+dx,.2,cz+.12,.032,.4);}
     solid(x,z-.21,.88,.99);
    }
    b('maple',0,1.98,5.015,6.36,1.76,.12,.035);r.print?.('lesson',[0,1.98,4.94],6.18,1.59);
    b('steel',0,1.11,4.91,6.4,.065,.21);r.print?.('clock',[0,3.2,4.98],.58,.58);
    // The teacher faces the rows from the front-left corner. Leave the board approach clear.
    desk(-4.08,3.5,1.94);
    b('maple',-4.68,.41,3.51,.52,.63,.6,.03);
    for(const y of [.27,.56]){b('maple',-4.68,y,3.82,.49,.24,.035,.013);b('steel',-4.68,y+.05,3.85,.16,.022,.022);}
    b('linen',-3.78,.829,3.47,.41,.014,.29,.005,.08);
    model('office-chair',-4.06,4.44,1.03,Math.PI,.65,.65);
    // Matching wood rails cover the black print margins. The backing sits against the wall.
    for(const [name,x] of [['chart-male',-4.46],['chart-female',4.46]]){
     const y=2.06,w=1.5,h=1.89,rail=.074;
     b('wood',x,y,5.066,w+rail,h+rail,.05,.008);
     r.print?.(name,[x,y,5.037],w,h);
     for(const side of [-1,1]){
      b('wood',x+side*w/2,y,5.026,rail,h-rail,.072,.009);
      b('wood',x,y+side*h/2,5.026,w+rail,rail,.072,.009);
     }
    }
    for(const z of [-4.31,-2.16,0,2.16,4.31])b('cream',-5.98,2.05,z,.11,2.06,.055);
    for(const y of [1.02,2.65,3.06])b('cream',-5.98,y,.04,.13,.055,8.71);
    for(const z of [-4.05,3.93])for(let i=0;i<6;i++)b('linen',-5.89,2.02,z+i*.07,.12,2.19,.083,.035);
    for(const x of [-3.1,.25,3.6])for(const z of [-2.4,1.5]){b('cream',x,3.73,z,.32,.13,1.72,.05);b('lamp',x,3.64,z,.19,.035,1.58,.016);}
    for(const z of [-2.12,2.12]){b('maple',5.91,1.22,z,.095,2.42,1.86,.025);b('glass',5.85,1.63,z,.032,.83,1.54);b('steel',5.82,1.13,z-Math.sign(z)*.68,.04,.2,.035);}
    b('steel',6.04,2.49,0,.25,.06,5.8);
    desk(7.7,2.7,2.1,true);model('office-chair',7.65,1.85,1.05,Math.PI,.68,.68);shelf(7.6,4.82);
   }else{
    r.towers?.();
    for(const x of [-4.6,-2.3,0,2.3,4.6])b('metal',x,2.26,5,.07,2.68,.12);
    for(const x of [-2.9,.1,3.1]){desk(x,2.6,2.35,true);model('office-chair',x===-2.9?-2.55:x,1.65,1.06,Math.PI,.66,.66);}
    shelf(-4.32,-4.82);model('pothos',5,3.85,1.35,0,.65,.65);
   }
  }
  if(id==='studio'){
   // Tape registration marks, flight-case hardware and overhead lighting bars anchor the set to the stage.
   for(const x of [-1.95,1.95])for(const z of [1.72,4.87]){b('brass',x,.012,z,.35,.014,.045);b('brass',x,.012,z+.09,.045,.014,.2);}
   desk(-4.85,-4.65,1.75,true);
   model('camera-tripod',cameraStation.x,cameraStation.z,1.62,cameraStation.yaw,.85,.85);
   const [ox,,oz]=operatorMark();
   solid(ox,oz,.67,.62);solids.at(-1).id='studio-director';
   for(const {name,x,z} of studioCast){
    solid(x,z,.58,.44);solids.at(-1).id=name;
    // Rehearsal stools directly behind the standing marks.
    const back=studioFurniture.stools.find(s=>s.name===name).z;
    cylinder('metal',x,.045,back,.39,.05);
    cylinder('steel',x,.245,back,.063,.37);
    cylinder('leather',x,.46,back,.45,.10);
    solid(x,back,.45,.45);
   }
   model('softbox',-2.7,3.58,2.3,1.12,.9,.9);
   // The ring's front faces local -Z. Aim it at the mattress center.
   const ringX=3.9,ringZ=3.8;
   model('ring-light',ringX,ringZ,1.95,Math.atan2(ringX,ringZ-3.55),.7,.7);
   model('flight-case',.1,-4.46,.62,.08,1,.7);
   for(let i=0;i<30;i++)b('velvet',-5.75+i*.39,1.9,4.99,.45,3.73,.19,.08,Math.sin(i)*.26);
   for(const x of [-4,0,4]){b('metal',x,3.45,0,.08,.08,9);for(const z of [-3,0,3])cylinder('dark',x,3.23,z,.24,.34);}
  }
  if(id==='future'){
   for(const z of [-1.22,1.22]){b('steel',6.03,1.26,z,.28,2.52,.38,.13);b('lamp',5.88,1.37,z,.02,1.65,.032,.009);}
   // Recessed floor joints and a stitched headboard break up the materials at room scale.
   for(const x of [-4.4,-2.2,0,2.2,4.4])b('gasket',x,.003,0,.009,.006,9.7);
   for(const z of [-3.6,-1.2,1.2,3.6])b('gasket',0,.003,z,11.45,.006,.009);
   for(let i=0;i<9;i++)b('velvet',-1.4+i*.35,1.08,4.81,.334,1.16,.14,.067);
   b('steel',0,.29,3.55,3.025,.04,2.77,.019);
   // Shallow upholstered bays flank the glazing, with a brushed trim inset at the sill.
   for(const side of [-1,1]){for(let i=0;i<8;i++)b('steel',side*(4.67+i*.072),1.96,5.009,.027,2.66,.045,.012);}
   b('steel',0,1.41,4.99,7.52,.042,.10,.019);
   // A sliding privacy panel is parked inside the bathroom, clear of the walkable opening.
   b('steel',7.78,1.14,-.65,.11,2.28,1.38,.05);solid(7.78,-.65,.11,1.38);
   for(const x of [-3.1,3.1]){b('steel',x,3.86,.5,.13,.035,5.1,.015);b('lamp',x,3.835,.5,.038,.012,4.93,.005);}
   r.porthole?.([0,2.58,4.99],8.75,2.02,.64);
   for(const sx of [-1,1])for(const sz of [-1,1]){
    const x=sx<0?-6.04:5.91,z=sz*5.075;r.corner?.(x,z,sx,sz,1.03);
    solid(x-sx*.12,z-sz*.12,.44,.44);
   }
   for(const sign of [-1,1]){r.cove?.(sign,1.18,false);r.cove?.(sign,.46,true);}
   for(const x of [-2.15,2.15]){b('shell',x,.46,4.45,.73,.58,.74,.22);solid(x,4.45,.73,.74);cylinder('lamp',x,.85,4.45,.32,.16);}
   b('tile',7.69,.012,0,3.09,.024,10.1);wall('ceramic',7.85,3.86,2.45,.98,.72);
   b('ivory',7.85,.765,3.86,2.49,.09,1.02,.04);r.basin?.([7.86,.81,3.83],.56,.34,.16);
   cylinder('metal',7.86,.824,3.83,.075,.015);b('mirror',7.83,1.65,5.03,2.3,1.23,.07,.03);
   for(const x of [6.9,7.55,8.2,8.85]){b('wood',x,.49,3.34,.62,.54,.025,.01);b('brass',x,.69,3.31,.25,.025,.028);}
   for(const x of [6.68,8.98])b('lamp',x,1.66,4.98,.045,1.23,.035);
   b('metal',7.83,.98,4.15,.055,.45,.06);b('metal',7.83,1.19,4.03,.055,.055,.29);
   b('glass',8.42,1.13,-2.8,1.7,2.2,.045);solid(8.42,-2.8,1.7,.045);
   cylinder('metal',8.5,2.33,-4.45,.45,.065);b('metal',8.5,2.4,-4.72,.06,.07,.57);
   b('ivory',8.89,.22,.8,.41,.43,.49,.15);r.basin?.([8.89,.41,.78],.32,.43,.095);
   b('ivory',8.89,.61,1.18,.57,.57,.17,.07);b('metal',8.89,.907,1.18,.12,.013,.045,.005);solid(8.89,.85,.64,.95);
   b('metal',8.5,2.28,-4.45,.1,.08,.1);b('metal',8.53,1.2,-4.98,.54,.1,.12,.04);
   for(let i=0;i<8;i++)b('metal',8.45,.033,-4.3+i*.055,.54,.016,.02,.007);
  }
  if(id==='chamber'){
   solids.push({id:'vr-chamber-pot',position:[chamberPot[0]-.035,.14,chamberPot[2]],size:[.49,.28,.42]});
   pic('hart',0,2.35,5.04,3.35,2.3);
   for(const x of [-1.58,1.58])for(const z of [2.15,4.9]){
    cylinder('wood',x,1.44,z,.14,2.88);for(const y of [.18,1,2.64])cylinder('brass',x,y,z,.19,.065);
    sphere('brass',x,2.95,z,.2,.21,.2);}
   b('velvet',0,2.81,3.53,3.35,.13,2.93,.06);
   for(const x of [-1.54,1.54])for(let i=0;i<7;i++)b('velvet',x,1.89,4.14+i*.118,.16,1.89,.15,.065);
   for(const z of [-4,-2,0,2,4]){b('wood',-6.02,1.97,z,.18,3.88,.18);b('wood',6.02,1.97,z,.18,3.88,.18);}
   for(const x of [-4.1,4.1]){
    for(const y of [.45,2.9])b('wood',x,y,4.92,1.82,.16,.24,.025);
    pic('chamber-dusk',x,1.7,4.985,1.55,2.31);b('wood',x,1.7,4.9,.07,2.31,.13);
    for(const dx of [-.8,.8])b('wood',x+dx,1.7,4.92,.13,2.45,.22,.03);
   }
   shelf(3.7,-4.8);desk(-1,-4.66,2);
   // South wall, between the writing desk and shelves. Keep the wall as the exit boundary.
   const doorX=1.45;
   b('burrow',doorX,1.115,-5.07,1.43,2.23,.06);
   for(let i=-3;i<=3;i++)b('plank',doorX+i*.192,1.105,-5.015,.188,2.17,.075,.009);
   for(const sign of [-1,1]){
    const x=doorX+sign*.79;
    b('wood',x,1.16,-4.98,.19,2.32,.23,.018);
    b('plank',x,.145,-4.97,.23,.29,.26,.012);
    b('plank',x,2.19,-4.97,.23,.15,.26,.012);
    b('plank',x+sign*.102,1.16,-4.98,.038,2.32,.18,.006);
   }
   b('wood',doorX,2.36,-4.97,1.98,.24,.265,.021);
   b('plank',doorX,2.5,-4.97,2.04,.064,.29,.012);
   b('stone',doorX,.024,-4.97,1.43,.048,.27,.012);
   for(const y of [.36,1.82]){
    b('iron',doorX-.205,y,-4.948,1.03,.092,.05,.008);
    cylinder('iron',doorX-.69,y,-4.913,.068,.205);
    b('iron',doorX+.32,y,-4.945,.115,.115,.042,.006,[0,0,Math.PI/4]);
    for(const dx of [-.57,-.38,-.19,0,.19,.32])sphere('metal',doorX+dx,y,-4.919,.036,.036,.025);
   }
   b('iron',doorX+.465,1.135,-4.95,.131,.244,.045,.018);
   sphere('metal',doorX+.465,1.18,-4.9,.062,.062,.10);
   r.pull?.([doorX+.465,1.103,-4.876]);
  }
  if(id==='siege'){
   // A single courtyard with a timber gate, two low gate towers and a square keep.
   b('paving',0,.012,-5.58,2.81,.024,.87);
   b('paving',0,.015,0,12,.03,10.4);
   wall('stone',0,5.25,12.5,.55,2.65);
   for(const sign of [-1,1]){
    wall('stone',sign*6.15,0,.52,10.5,2.65);
    solids.push({id:'castle-wall-'+(sign<0?0:1),position:[sign*4.41,1.325,-5.25],size:[3.54,2.65,.55]});
    for(let i=0;i<9;i++)b('stone',sign*6.15,2.9,-4.7+i*1.16,.56,.5,.61,.025);
    const x=sign*2.08;
    wall('stone',x,-5.45,1.12,1.35,3.65);
    b('stone',x,3.67,-5.45,1.29,.16,1.52,.035);
    for(const dx of [-.4,.4])for(const dz of [-.51,.51])b('stone',x+dx,3.93,-5.45+dz,.31,.43,.31,.025);
    b('wood',sign*1.48,1.15,-4.57,.12,2.3,1.29,.025);solid(sign*1.48,-4.57,.12,1.29);
    for(const y of [.51,1.85])b('metal',sign*1.4,y,-4.57,.035,.11,1.15);
   }
   b('wood',0,2.88,-5.45,3.24,.37,.44,.04);
   for(let i=-5;i<=5;i++)b('stone',i*1.13,2.9,5.25,.6,.5,.58,.025);
   wall('stone',0,6.1,3.7,1.85,4.25);
   b('stone',0,4.25,6.1,3.94,.22,2.05,.045);
   for(let i=-2;i<=2;i++)for(const dz of [-.86,.86])b('stone',i*.78,4.54,6.1+dz,.43,.42,.35,.025);
   b('wood',0,1.07,4.91,1.05,2.14,.08,.04);
   for(const x of [-1.21,1.21])b('dark',x,1.64,4.92,.13,.68,.035);
   b('brass',0,5.18,6.1,.05,1.82,.05);
   b('defender',.49,5.74,6.1,.96,.47,.034,.012);
   // Oak wall walk on corbels. The gate and both breaches remain open below.
   for(const side of [-1,1]){
    for(let j=0;j<54;j++)b('wood',-5.83+(j+.5)*11.66/54,2.37,side*4.23,.212,.16,1.54);
    for(let j=0;j<32;j++)b('wood',side*5.12,2.37,-3.46+(j+.5)*6.92/32,1.46,.16,.213);
    b('wood',0,2.24,side*3.54,11.7,.17,.15);
    b('wood',side*4.49,2.24,0,.17,.17,7);
    for(const x of [-5,-2,0,2,5]){
     b('wood',x,2.86,side*3.54,.106,.85,.106);
    }
    for(const z of [-3,-1,1,3])b('wood',side*4.49,2.86,z,.1,.85,.1);
    b('wood',side*4.49,3.26,0,.11,.1,7.16);
    b('wood',0,3.26,side*3.54,side>0?10:5.8,.1,.11);
    if(side<0)for(const dir of [-1,1])b('wood',dir*4.99,3.26,-3.54,1.12,.1,.11);
    const x=side*3.65;
    for(let i=0;i<14;i++){
     const y=(i+1)*.175,z=.52-(i+.5)*.29;
     b('wood',x,y/2,z,1.48,y,.29);
     b('maple',x,y-.016,z,1.52,.035,.3);
     if(i%3===0)for(const dx of [-.74,.74])b('wood',x+dx,y+.39,z,.085,.78,.09);
    }
    for(const dx of [-.74,.74])b('wood',x+dx,2.08,-1.51,.095,.1,4.74,0,[.543,0,0]);
   }
   // Supplies stacked in the lee of the gatehouse.
   for(let i=0;i<4;i++){const x=1.2+(i%2)*.82,z=-2.75+Math.floor(i/2)*.79;
    cylinder('wood',x,.52,z,.72,1,.67);for(const y of [.14,.46,.84])cylinder('metal',x,y,z,.735,.055);solid(x,z,.72,.72);}

   for(const x of [-5.46,5.46]){cylinder('metal',x,.65,4.4,.45,1.3,.25);cylinder('brass',x,1.36,4.4,.28,.32,.78);for(let i=0;i<7;i++){const a=i*2.4;cylinder('fire',x+.14*Math.cos(a),1.57+.04*Math.sin(i),4.4+.14*Math.sin(a),.15,.27+.13*Math.sin(i),.015);}solid(x,4.4,.75,.75);}
  }
  if(id==='arena'){
   const count=36;
   for(let i=0;i<count;i++){
    const a=i*2*Math.PI/count,s=Math.sin(a),c=Math.cos(a),yaw=Math.atan2(7*s,9*c);
    const x=9*s,z=7*c;solid(x,z,1.5,1.28);
    // Radial aisles interrupt four stepped rows. Leave the imperial box open.
    const span=Math.hypot(9*c,7*s)*Math.PI/18;
    b('stone',x,.58,z,span+.17,1.16,.94,0,yaw);
    for(const y of [.22,1.12])b('marble',x,y,z,span+.2,.12,1.04,0,yaw);
    b('wine',x,.93,z,span+.15,.19,.97,0,yaw);
    for(let tier=0;tier<4;tier++){
     const radius=.79+tier*.798,height=1.23+tier*.57,rx=(9+radius)*s,rz=(7+radius)*c,len=span+.18*radius;
     b('stone',rx,height/2,rz,len+.12,height,.95,0,yaw);
     b('marble',rx,height,rz,len+.15,.14,1.04,0,yaw);
     if(i%6===0||i===1||i===35||tier===0)continue;
     for(let j=-1;j<=1;j++){
      const seed=i*61+tier*17+j*23;
      if(seed%7===0||seed%11===0)continue;
      const px=rx+j*len*.303*Math.cos(yaw)-s*.24,pz=rz-j*len*.303*Math.sin(yaw)-c*.24;
      const color=['pine','ivory','wine','leather','clay','linen','dark','ochre','marble'][seed%9],h=.52+.075*Math.sin(seed);
      cylinder(color,px,height+.075+h/2,pz,.34,h,.44);
      const skin=seed%3?'skin':'clay',hair=seed%4?'dark':'wood';
      const turn=yaw+.23*Math.sin(seed*1.72),lean=.09*Math.cos(seed);
      const oval=(mat,x,y,z,w,t,d,angle=0)=>r.oval?.(mat,
       [px+x*Math.cos(turn)+z*Math.sin(turn),height+y,pz-x*Math.sin(turn)+z*Math.cos(turn)],
       [w,t,d],[angle,turn,0]);
      oval(color,0,.138,-.14,.365,.23,.51);
      oval(color,0,.12+h*.49,0,.383,h+.072,.259,lean);
      oval(color,0,h+.021,-lean*.24,.45,.157,.238);
      oval(skin,0,h+.104,-lean*.25,.13,.19,.14);
      oval(skin,0,h+.224,-lean*.25-.025,.185,.254,.208);
      oval(hair,0,h+.292,-lean*.25,.204,.153,.22);
      oval(hair,0,h+.22,-lean*.25+.055,.187,.193,.134);
      if(seed%4===0)oval(hair,0,h+.144,-lean*.25-.066,.17,.131,.143);
      if(seed%5===0)oval(hair,0,h+.327,.086,.143,.128,.134);
      oval(skin,0,h+.211,-lean*.25-.122,.046,.073,.052);
      for(const dir of [-1,1]){
       oval('dark',dir*.042,h+.243,-lean*.25-.118,.038,.014,.016);
       oval(color,dir*.196,h-.061,-.03,.131,.222,.152,.28);
       oval(skin,dir*.199,h-.157,-.079,.089,.217,.095,.53);
       oval(skin,dir*.165,h-.283,-.219,.081,.309,.09,1.1);
       oval(skin,dir*.149,h-.35,-.339,.081,.106,.078);
       oval(skin,dir*.099,-.021,-.349,.124,.455,.136,-.11);
       oval('leather',dir*.098,-.235,-.391,.136,.103,.25);
      }
     }
    }
    b('marble',12.6*s,6.05,10.6*c,2.44,.32,.85,0,yaw);
    b('wine',12.6*s,6.27,10.6*c,2.44,.14,.91,0,yaw);
    r.canopy?.(i%2?'wine':'linen',a,2*Math.PI/count);
    b('wood',11.39*s,6.17,9.39*c,.088,.12,2.94,0,[-.127,a,0]);
    b('ochre',10.04*s,5.99,8.04*c,.12,.19,.15,0,a);
    if(i%3===0){
     b('wine',12.21*s,4.86,10.21*c,.86,2.02,.07,0,yaw);
     b('ochre',12.15*s,4.82,10.15*c,.44,.44,.065,0,[0,yaw,.785]);
    }

    const ax=12.6*s,az=10.6*c;
    cylinder('marble',ax,2.63,az,.54,4.8,.49);cylinder('marble',ax,4.99,az,.81,.26);
    const mid=a+Math.PI/count,mx=12.6*Math.sin(mid),mz=10.6*Math.cos(mid);
    for(let j=0;j<9;j++){const angle=Math.PI*(j+.5)/9,dx=1.04*Math.cos(angle);
     b('marble',mx+Math.cos(yaw)*dx,4.72+1.04*Math.sin(angle),mz-Math.sin(yaw)*dx,.45,.44,.59,.025,[0,yaw,angle-Math.PI/2]);}
   }
   for(const side of [-1,1]){
    const x=side*3.55;for(const dx of [-.48,.48])cylinder('brass',x+dx,3.05,7.45,.075,4.5);
    b('velvet',x,3.96,7.45,1.05,2.35,.09,.035);b('brass',x,3.08,7.39,.95,.1,.025);
   }
   b('leather',0,2.47,7.55,4.35,2.7,.26);pic('fresco',0,2.45,7.39,4.05,2.39);
  }
  // Keep books, instruments and trim on the existing furniture footprints.
  const folio=(x,y,z,tone)=>{
   b(tone,x,y+.012,z,.24,.024,.29,0,.08);
   b('ivory',x,y+.027,z,.23,.008,.28,0,.08);
   b(tone,x-.105,y+.034,z,.012,.008,.28,0,.08);
   b('brass',x+.046,y+.039,z,.009,.01,.19,0,-.42);
  };
  if(id==='college'){
   for(const z of [-5.025,5.025]){
    b('maple',0,.54,z,12,.89,.085);
    b('wood',0,1,z,12,.069,.14);
    for(let j=-9;j<=9;j++)b('wood',j*.62,.54,z-Math.sign(z)*.045,.021,.86,.019);
   }
   for(const x of [-2.48,-.85,.78,2.41])for(const z of [-2.34,-.36,1.62]){
    const tone=x*z>0?'wine':'velvet';
    folio(x+.055,.782,z,tone);
    b(tone,x-.27,.816,z+.14,.19,.068,.085,.019);
    for(const dx of [-.32,.32])b('steel',x+dx,.065,z,.052,.035,.47);
   }
   for(const x of [-4.46,4.46]){
    b('maple',x,.46,4.84,1.79,.9,.37);solid(x,4.84,1.79,.37);
    for(let i=-2;i<=2;i++)for(const y of [.28,.68]){
     b('cream',x+i*.34,y,4.645,.322,.37,.032);
     b('metal',x+i*.34,y+.08,4.62,.094,.032,.025);
    }
   }
   for(const x of [-2,2]){b('steel',x,3.12,4.76,2.05,.1,.32);b('lamp',x,3.06,4.76,1.91,.035,.14);}
   for(const [name,x,w] of [['fuji',-4.5,1.55],['hokusai',-1.12,1.88*587/412],['class-notice',2.3,2.34],['script',4.52,1.1]]){
    b('wood',x,2.29,-5.035,w+.12,2,.065);
    if(name==='script'||name==='hokusai')for(const side of [-1,1]){
     b('wood',x+side*(w+.06)/2,2.29,-4.981,.06,1.88,.066,.007);
     b('wood',x,2.29+side*.97,-4.981,w+.12,.06,.066,.007);
    }
    r.print?.(name,[x,2.29,-4.98],w,1.88,Math.PI);
   }
   for(const z of [-2,1.23]){
    b('maple',9.24,2.04,z,.065,1.79,2.69);
    r.print?.(z<0?'notice':'orbits',[9.19,2.04,z],2.55,1.68,Math.PI/2);
   }
   folio(8.4,.815,2.55,'wine');
  }

  if(id==='siege'){
   for(const sign of [-1,1]){
    for(const [x,z,y] of [[2.08,-6.16,2.55],[1.25,4.86,1.35]]){
     b('defender',sign*x,y,z,.72,1.68,.045);
     for(const dx of [-.31,.31])b('ochre',sign*x+dx,y,z-.028,.025,1.66,.024);
     b('ochre',sign*x,y+.1,z-.038,.32,.32,.03,0,[0,0,.785]);
     b('defender',sign*x,y+.1,z-.061,.17,.17,.022,0,[0,0,.785]);
     b('wood',sign*x,y+.86,z,.92,.067,.08);
    }
    for(const z of [-3,-1,1,3]){
     b('stone',sign*5.86,1.22,z,.37,2.42,.48);
     b('stone',sign*5.86,.29,z,.57,.57,.68);
    }
    for(const x of [1.68,2.46])b('wood',sign*x,1.48,-4.74,.1,2.96,.14);
    b('wood',sign*2.08,2.99,-4.74,.98,.16,.17);
    for(const y of [.36,1.65])b('metal',sign*.25,y,4.86,.48,.088,.05);
    cylinder('wood',sign*2.08,4.57,-5.45,.063,1.7);
    b('defender',sign*2.08+.45,5.05,-5.45,.91,.51,.04);
   }
  }

  if(id==='arena'){
   for(const x of [-2.25,2.25]){
    cylinder('marble',x,2.56,7.02,.33,3.44,.28);
    for(const y of [1.23,4.12])cylinder('ochre',x,y,7.02,.49,.18);
   }
   b('wine',0,4.4,7.55,5.48,.29,2.24);
   b('ochre',0,4.25,6.39,5.52,.08,.14);
   for(let i=-7;i<=7;i++)b('wine',i*.359,4.07,6.46,.347,.34,.08);
  }
  if(hasBed(id)){
   const accent=id==='chamber'?'wine':id==='future'?'pine':'clay';
   for(const x of [-.89,0,.89]){
    b(x===0?'ochre':'ivory',x,1.01,4.19,.76,.54,.26,.124,[-.25,.06*x,.09*x]);
    b(accent,x,.907,3.94,.51,.35,.19,.092,[-.29,-.04*x,.11*x]);
   }
   b(accent,0,.83,2.67,3.03,.087,.59,.04);
   for(const z of [2.46,2.88])b('linen',0,.876,z,2.98,.007,.023);
  }
  if(id==='office'||id==='future'){
   // Slatted media wall and low storage opposite the windows.
   for(let j=-16;j<=16;j++)b('wood',j*.186,1.98,-4.97,.14,3.58,.1);
   b('metal',0,2.19,-4.87,3.38,1.89,.15,.066);
   b('screen',0,2.19,-4.78,3.22,1.73,.021);
   for(const x of [-1.35,-.45,.45,1.35]){
    b('wood',x,.42,-4.77,.886,.61,.51,.04);
    b('steel',x,.6,-4.49,.28,.025,.03);
   }
   solid(0,-4.77,3.6,.54);
   for(const x of [-3.36,3.36])b('lamp',x,2.16,-5,.055,2.66,.09);
  }
  if(id==='office'){
   for(const x of [-2.9,.1,3.1]){
    folio(x+.76,.814,2.56,'pine');
    cylinder('cream',x-.83,.903,2.51,.135,.18);
    cylinder('dark',x-.83,.994,2.51,.112,.003);
    b('steel',x-.74,.905,2.51,.062,.08,.032,.015);
    for(const dx of [-.64,.64])cylinder('metal',x+dx,3.45,2.63,.016,.86);
    b('metal',x,3.02,2.63,1.82,.099,.22,.026);
    b('lamp',x,2.96,2.63,1.74,.04,.176,.016);
    b('velvet',x,.011,1.97,2.48,.019,2.37);
   }
   // Three open-front acoustic bays with capped partitions and pinned briefs.
   for(const x of [-4.4,-1.4,1.6,4.6]){
    // Leave a full cross aisle between the sofa and the first workstation.
    const front=x===-4.4?2.24:.84,length=3.44-front;
    wall('velvet',x,front+length/2,.1,length,1.49);
    b('steel',x,1.5,front+length/2,.11,.032,length);
    b('metal',x,.76,front,.115,1.52,.06);
   }
   for(const x of [-2.9,.1,3.1]){
    wall('velvet',x,3.4,2.9,.09,1.49);
    b('steel',x,1.5,3.4,2.91,.032,.1);
    for(let i=0;i<3;i++){
     const px=x+.68+i*.23;
     b(i===1?'ochre':'linen',px,1.24,3.345,.2,.26,.012);
     b('wine',px,1.35,3.33,.022,.02,.016);
     for(let j=0;j<=i;j++)b('steel',px,1.29-j*.035,3.335,.13,.009,.005);
    }
   }
   const sign=(text,x,z,yaw)=>{
    const side=Math.abs(Math.sin(yaw))>.5?Math.sin(yaw):0;
    b('gasket',x,2.64,z,side? .08:1.92,.38,side?1.92:.08);
    r.print?.('office-'+text,[x-side*.046,2.64,z-Math.cos(yaw)*.046],1.86,.34,yaw);
   };
   // South entrance to the VR lobby, with paired walnut leaves and pull bars.
   sign('OFFICE EXIT',4.95,-4.81,Math.PI);
   b('gasket',4.95,1.22,-4.85,2.06,2.44,.19);
   for(const side of [-1,1]){
    const x=4.95+side*.474;
    b('wood',x,1.18,-4.74,.926,2.36,.065);
    b('metal',x,1.65,-4.698,.71,1.09,.029);
    b('pine',x,1.65,-4.675,.65,1.03,.024);
    b('brass',x,.13,-4.69,.89,.18,.04);
    for(const y of [.84,1.42])b('steel',4.95+side*.14,y,-4.63,.035,.035,.16);
    cylinder('brass',4.95+side*.14,1.13,-4.55,.045,.64);
   }
   solid(4.95,-4.83,2.06,.25);
   // Open break room door against the inside return.
   wall('wood',-6.93,1.56,1.48,.075,2.34);
   for(const side of [-1,1]){
    b('brass',-6.93,1.59,1.56+side*.045,1.14,.88,.025);
    b('pine',-6.93,1.59,1.56+side*.065,1.07,.81,.02);
    b('steel',-7.5,1,1.56+side*.105,.24,.045,.07);
   }
   // West service wing. The two corridors align with the openings beside the sofa.
   for(const [a,c] of [[-5.1,-4.2],[-2.6,1.55],[3.15,5.1]]){
    wall('plaster',-6.1,(a+c)/2,.16,c-a,3.9);
    b('wood',-5.99,.55,(a+c)/2,.07,1.1,c-a);
    b('brass',-5.94,1.12,(a+c)/2,.04,.035,c-a);
   }
   wall('plaster',-8.83,-1.08,5.46,.16,3.9);
   for(const z of [-3.4,2.35]){
    b('wood',-6.1,3.15,z,.22,1.5,1.6);
    for(const dz of [-.8,.8])b('wood',-6.1,1.2,z+dz,.23,2.4,.08);
    sign(z<0?'RESTROOM':'BREAK ROOM',-5.94,z,-Math.PI/2);
   }
   for(const [x,z] of [[-8.85,-3.1],[-8.85,2.2],[8.8,1.7],[8.8,-3.6]]){
    b('metal',x,3.75,z,2.9,.14,.54);
    b('lamp',x,3.66,z,2.82,.05,.48);
   }
   // Coffee bar, fridge, sink, wall cabinets and a small dining table.
   b('terrazzo',-8.82,.012,2.01,5.22,.024,6.01);
   wall('wood',-8.45,4.57,3.68,.91,.9);
   b('porcelain',-8.45,.94,4.56,3.76,.08,.97,.025);
   b('pine',-8.45,1.48,4.91,3.72,1.09,.06);
   for(let i=0;i<4;i++){
    const x=-9.83+i*.92;
    for(const y of [.49,2.21]){
     b(y>1?'cream':'wood',x,y,y>1?4.67:4.1,.898,.81,y>1?.49:.045,.012);
     b('brass',x,y>1?1.89:.79,y>1?4.408:4.06,.32,.025,.038);
    }
   }
   b('lamp',-8.45,1.778,4.6,3.56,.024,.07);
   wall('steel',-10.89,4.39,1,1.07,2.19);
   for(const [y,h] of [[.78,1.48],[1.86,.62]]){
    b('shell',-10.89,y,3.82,.99,h,.09,.032);
    b('metal',-10.51,y,3.73,.04,h*.72,.05,.012);
   }
   function sink(x,z){
    b('steel',x,.997,z,.76,.04,.48,.02);b('gasket',x,1.02,z,.67,.012,.39);
    cylinder('steel',x,1.17,z+.29,.052,.4);
    b('steel',x,1.36,z+.17,.055,.058,.29,.014);cylinder('steel',x,1.32,z+.05,.05,.09);
   }
   sink(-9.54,4.49);
   b('dark',-7.24,1.28,4.6,.61,.61,.43,.042);
   b('metal',-7.24,1.5,4.34,.59,.18,.16,.019);
   b('lamp',-7.24,1.5,4.25,.16,.05,.012);
   cylinder('cream',-7.24,1.07,4.26,.15,.18);
   for(const x of [-7.84,-8.07,-8.3])cylinder('cream',x,1.07,4.42,.14,.18);
   cylinder('maple',-9.28,.8,.94,1.49,.085);cylinder('metal',-9.28,.4,.94,.15,.8);cylinder('metal',-9.28,.05,.94,.85,.07);
   solid(-9.28,.94,1.35,1.35);
   for(const x of [-10.34,-8.22]){
    cylinder('velvet',x,.49,.94,.59,.13);cylinder('metal',x,.25,.94,.08,.47);cylinder('metal',x,.06,.94,.5,.07);solid(x,.94,.55,.55);
   }
   model('pothos',-10.68,-.21,1.32,0,.74,.74);
   // Restroom with a privacy return, WC, vanity and illuminated mirror.
   b('terrazzo',-8.82,.015,-3.09,5.22,.03,3.84);
   wall('pine',-9.48,-2.22,.13,2.14,2.35);
   b('metal',-9.48,2.36,-2.22,.15,.05,2.14);
   b('porcelain',-10.53,.57,-1.42,.72,1.08,.32,.065);
   b('steel',-10.53,1.12,-1.42,.14,.024,.07);
   cylinder('porcelain',-10.53,.27,-1.95,.39,.48,.61);
   sphere('porcelain',-10.53,.46,-1.99,.65,.24,.89);sphere('steel',-10.53,.565,-2,.46,.038,.64);
   sphere('porcelain',-10.53,.579,-2,.6,.045,.8);
   sphere('silver',-10.53,.597,-2,.43,.021,.59);
   b('steel',-9.58,.82,-2.46,.19,.045,.21);cylinder('cream',-9.68,.94,-2.46,.17,.21);
   solid(-10.53,-1.89,.72,1.17);
   wall('wood',-7.93,-1.68,2.15,.78,.91);
   b('porcelain',-7.93,.95,-1.69,2.23,.09,.84,.024);sink(-7.93,-1.71);
   b('metal',-7.93,1.92,-1.22,1.86,1.21,.07);
   b('silver',-7.93,1.92,-1.27,1.78,1.15,.04);
   for(const dx of [-.94,.94])b('lamp',-7.93,1.92,-1.29,.04,1.21,.048);
   // Executive corner suite. Full-height glass with dark mullions and two safety bands.
   function glazing(x,z,count,alongX){
    const panel=(mat,offset,y,w,h,d)=>b(mat,x+(alongX?offset:0),y,z+(alongX?0:offset),alongX?w:d,h,alongX?d:w);
    const length=count*1.4;
    solid(x,z,alongX?length:.08,alongX ? .08 : length);
    panel('glass',0,1.95,length,3.86,.028);
    for(let i=0;i<=count;i++)panel('gasket',i*1.4-length/2,1.95,.057,3.9,.084);
    for(const y of [.065,3.82])panel('metal',0,y,length,.13,.09);
    for(const y of [1.08,1.16])panel('steel',0,y,length,.019,.034);
   }
   glazing(8.8,-2,4,true);glazing(6,2.27,4,false);
   b('gasket',6,3.15,-1.265,.1,1.5,1.47);
   sign('DIRECTOR',5.9,-1.265,Math.PI/2);
   // Timber fins and lit fabric panels carry the lounge finish into the corner office.
   for(let j=-4;j<=4;j++){
    const z=j*1.08;
    b(j%2?'velvet':'wood',11.4,2.38,z,.09,2.03,.98,.024);
    if(j%3===0)b('lamp',11.34,2.38,z,.035,1.36,.055);
   }
   for(const z of [1.35,3.48]){
    b('wood',-11.4,2.2,z,.1,1.58,1.52);
    b('pine',-11.34,2.2,z,.04,1.46,1.4);
    for(let j=-3;j<=3;j++)b(j%2?'maple':'brass',-11.308,2.2,z+j*.155,.034,1.19-.25*Math.cos(j+z),.065);
   }
   for(const [x,z,w,d] of [[-8.82,-3.09,5.22,3.84],[-8.82,2.01,5.22,6.01]]){
    for(let i=1;i<7;i++)b('steel',x-w/2+i*w/7,.032,z,.009,.003,d);
    for(let i=1;i<Math.round(d/.75);i++)b('steel',x,.032,z-d/2+i*.75,w,.003,.009);
   }
   b('velvet',8.86,.015,1.56,4.08,.028,4.24);
   for(const x of [6.93,10.79])b('brass',x,.032,1.56,.028,.006,4.04);
   desk(8.84,1.91,2.92,false,false);
   b('metal',9.88,.838,1.9,.41,.04,.27);b('metal',9.88,1,1.9,.07,.34,.07);
   b('dark',9.88,1.27,1.9,.79,.49,.07,.026);b('screen',9.88,1.27,1.94,.74,.44,.01);
   b('wood',8.84,.41,1.62,2.58,.65,.08);
   b('leather',8.84,.822,1.99,1.14,.022,.46,.012);
   model('office-chair',8.84,2.95,1.3,0,.8,.8);
   folio(7.91,.814,1.88,'pine');
   for(const x of [7.92,9.65])model('office-chair',x,.7,1,Math.PI,.72,.72);
   for(const x of [7.48,8.78,10.08])b('metal',x,2.36,5,.056,2.42,.09);
   model('pothos',10.66,4.06,1.61,0,.76,.76);
   shelf(9.75,-4.69);shelf(8.05,-4.69);
   model('pothos',10.95,-3.77,1.5,0,.72,.72);
  }
  if(id==='future'){
   for(const sign of [-1,1]){
    const x=sign*3.64;
    b('wood',x,.58,4.63,1.58,.97,.68,.089);solid(x,4.63,1.58,.68);
    for(const y of [.33,.62,.91])b('shell',x,y,4.27,1.49,.263,.11,.05);
    b('lamp',x,.117,4.25,1.38,.026,.058);
    model('pothos',sign*4.87,3.96,1.72,0,.58,.58);
    cylinder('steel',sign*2.15,1.08,4.45,.04,.55);
    cylinder('lamp',sign*2.15,1.36,4.45,.42,.26,.31);
   }
   for(let j=0;j<3;j++){
    b(j===1?'pine':'ivory',7.05,.92+j*.108,3.76,.59,.107,.43,.048);
    cylinder(j===2?'ochre':'pine',8.5+j*.17,.986,3.83,.12,.26,.097);
    cylinder('steel',8.5+j*.17,1.14,3.83,.047,.06);
   }
   b('steel',9.22,1.69,2.2,.12,.06,1.37);
   for(const z of [1.94,2.5])b('pine',9.16,1.28,z,.064,.91,.49,.03);
  }
  if(id==='chamber'){
   b('wine',0,.013,-.58,4.81,.021,3.97);
   for(const sign of [-1,1]){
    for(const dx of [2.15,2.32])b('ochre',sign*dx,.026,-.58,.039,.008,3.92);
    for(const dz of [1.78,1.91])b('ochre',0,.026,-.58+sign*dz,4.63,.008,.038);
    for(const z of [-3,-1,1,3]){
     b('wine',sign*5.95,2,z,.089,2.48,1.22);
     b('ochre',sign*5.88,2,z,.054,.59,.59,0,[.785,0,0]);
    }
    for(const x of [2.39,5.45]){
     b('wood',sign*x,1.62,4.87,.18,3.24,.26);
     b('brass',sign*x,1.72,4.69,.32,.075,.39);
     cylinder('ivory',sign*x,1.91,4.59,.13,.35);
     sphere('fire',sign*x,2.17,4.59,.072,.182,.072);
    }
   }
   for(let j=-2;j<=2;j++)for(let i=-1;i<=1;i++){
    b('ochre',j*.77,.031,i*.9-.58,.48,.006,.48,0,.785);
    b('wine',j*.77,.036,i*.9-.58,.39,.006,.39,0,.785);
   }
   cylinder('metal',0,3.37,.22,.038,1.07);
   for(let j=0;j<10;j++){
    const a=j*Math.PI/5,x=.73*Math.sin(a),z=.22+.73*Math.cos(a);
    b('brass',x,2.83,z,.502,.093,.072,0,a);
    if(j%2===0)b('metal',x/2,2.84,(z+.22)/2,.033,.054,.76,0,a);
    cylinder('ivory',x,2.99,z,.075,.24);
    sphere('fire',x,3.185,z,.057,.152,.057);
   }
  }
  if(id==='studio'){
   for(const z of [-2.9,1.09]){
    for(const y of [3.24,3.54])b('steel',0,y,z,10,.055,.055);
    for(let j=-12;j<=12;j++)b('steel',j*.4,3.39,z,.036,.49,.036,0,[0,0,j%2?.91:-.91]);
    for(const x of [-3,-1,1,3]){
     cylinder('dark',x,3.07,z,.36,.33,.21);
     cylinder('lamp',x,2.9,z,.305,.025);
    }
   }
   for(const x of [-4.5,4.5]){
    b('metal',x,1.78,4.76,1.61,3.21,.12);
    for(let j=-2;j<=2;j++)b('lamp',x+j*.27,1.81,4.67,.062,2.58-.38*Math.abs(j),.08);
   }
   b('metal',0,2.18,-4.98,3.82,2.32,.12);
   b('screen',0,2.18,-4.9,3.65,2.15,.05);
  }

  return {solids,props,bounds:id==='siege'?[48,55]:id==='arena'?[10,8]:id==='office'?[11.8,5.5]:[side?9.5:6.55,5.5]};
 }
 function officeSkyline(k,room,batch){
  const B=k.B;
  let seed=735;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  function luminous(name,color,map){
   const m=k.own(new B.StandardMaterial('district-'+name,k.scene));
   m.disableLighting=true;
   if(map)m.emissiveTexture=map;
   else m.emissiveColor=B.Color3.FromHexString(color);
   return m;
  }
  const sky=luminous('dusk',null,k.paint('dusk',1024,1024,(g,w,h)=>{
   const grad=g.createLinearGradient(0,0,0,h);
   for(const [t,c] of [[0,'#10152e'],[.39,'#364669'],[.46,'#b5646a'],[.49,'#ffab6c'],[.515,'#75465c'],[.58,'#212338'],[1,'#080f22']])grad.addColorStop(t,c);
   g.fillStyle=grad;g.fillRect(0,0,w,h);
   for(let i=0;i<240;i++){
    g.fillStyle='rgba(38,27,62,.07)';g.fillRect(rand()*w,h*(.39+rand()*.1),rand()*110,rand()*3);
   }
  }));
  sky.fogEnabled=false;
  k.mesh(B.MeshBuilder.CreateSphere('office-dusk',{diameter:560,segments:48,sideOrientation:B.Mesh.BACKSIDE},k.scene),sky);
  const trim=luminous('cornice','#070a11'),beacon=luminous('beacon','#ff6942'),strip=luminous('trims','#72bcdf');
  const block=(m,x,y,z,w,h,d)=>batch.add(m,room.box([w,h,d]),[x,y,z]);
  // One shared glass atlas per depth band. One texture covers 16 bays by 16 storeys.
  for(let row=0;row<3;row++){
   const glass=luminous('windows-'+row,null,k.paint('tower-'+row,512,512,g=>{
    g.fillStyle=['#101927','#202538','#393449'][row];g.fillRect(0,0,512,512);
    for(let y=0;y<512;y+=32){
     const lit=rand()>.65;
     for(let x=0;x<512;x+=32){
      g.fillStyle=rand()<(lit ? .68:.14)?['#ffc07a','#acd9ee','#f1c79c','#967668'][Math.floor(rand()*4)]:['#233549','#34445d','#4a445c','#223048'][Math.floor(rand()*4)];
      g.fillRect(x+1,y+2,30,23);
      g.fillStyle='rgba(10,18,34,.55)';g.fillRect(x+15,y+2,2,23);
      g.fillRect(x+1,y+20,30,5);g.fillRect(x+3,y+11,rand()*12,12);
     }
    }
   }));
   glass.emissiveTexture.wrapU=glass.emissiveTexture.wrapV=B.Texture.WRAP_ADDRESSMODE;
   const z0=[41,83,149][row],pitch=[44,37,29][row];
   for(let i=-3-row*2;i<=3+row*2;i++){
    const x=i*pitch+[23,-7,5][row],z=z0+rand()*12,w=14+Math.floor(rand()*7)*2,d=16+rand()*6;
    const top=row===0?(i===-1?5:16):row===1&&i===0?-6:Math.floor(rand()*13-3)*3;
    const tower=room.box([w,top+90,d]);
    for(let j=0;j<tower.uv.length;j+=2){
     tower.uv[j]=tower.uv[j]/32+i*.375;
     tower.uv[j+1]=(tower.uv[j+1]-(top+90)/2)/48;
    }
    batch.add(glass,tower,[x,(top-90)/2,z]);
    block(trim,x,top,z,w+.6,.65,d+.6);
    block(trim,x,top+1.5,z,w*.54,3,d*.6);
    block(trim,x+w*.18,top+5,z,.18,6,.18);
    block(beacon,x+w*.18,top+8,z,.38,.38,.38);
    for(const s of [-1,1]){
     for(const t of [-1,1])block(trim,x+s*w/2,(top-90)/2,z+t*d/2,.46,top+90,.46);
     block(trim,x+s*w/2,(top-90)/2,z,.25,top+90,1.4);
    }
    if(i%2&&row===0)block(strip,x,top-.65,z-d/2-.1,w,.23,.18);
    for(let y=top-12;y>-80;y-=15)block(trim,x,y,z,w+.38,.56,d+.38);
   }
  }
 }
 // Lay out a single continuous print around the inside perimeter. The four
 // walls share one material and the same scale in metres, including at corners.
 async function studioPaper(k,low){
  const source=new Image();
  source.src=new URL('scenery/studio-watercolor.jpg',k.base).href;
  try{await source.decode();}catch{return null;}
  const width=low?2048:4096;
  return k.paint('studio-mural',width,width/4,(g,w,h)=>{
   const span=15,metres=w/span;
   g.scale(metres,metres);
   g.fillStyle='#cfc0c6';g.fillRect(0,0,span,span/4);
   // Each stamp uses a different part of the existing print. Round the
   // unprinted margins so overlapping branches avoid rectangular edges.
   function stamp(x,y,size,angle,flip,part){
    const [cx,cy,rx,ry]=part;
    g.save();g.translate(x,y);g.rotate(angle);
    g.scale((flip?-1:1)*size/1254,size/1254);
    g.beginPath();
    if(part===bouquet){
     // Follow the silhouette to exclude the little sprays at the corners.
     for(const [u,v] of outline)g.lineTo(u-cx,v-cy);
    }else g.ellipse(0,0,rx,ry,0,0,2*Math.PI);
    g.clip();
    g.drawImage(source,-cx,-cy,1254,1254);g.restore();
   }
   const outline=[[410,94],[795,94],[838,314],[927,570],[938,820],[774,1098],[466,1098],[410,857],[303,680],[307,411],[411,280]];
   const bouquet=[619,600],sprigs=[[293,240,152,173],[925,228,91,113],[306,976,140,134],[935,1006,138,113]];
   const petals=[[263,722,43,34],[984,864,35,32],[385,1100,37,40]];
   const clusters=[
    [.45,.34,2.64,-.23],[1.92,2.21,3.51,.08],[3.46,.78,2.94,.3],[4.42,3.37,2.38,-.19],
    [5.92,1.65,4.04,-.14],[7.74,.04,2.52,.23],[8.03,2.89,3.05,.27],[9.94,1.18,3.37,-.32],
    [11.35,3.18,2.66,.11],[12.36,.39,3.18,.19],[13.79,2.34,3.57,-.2]
   ];
   const branches=[[.39,1.67],[1.83,.49],[3.32,2.46],[4.67,1.57],[5.1,.26],[5.35,3.46],
    [7.12,1.52],[8.57,1.26],[9.54,3.28],[10.98,.37],[11.35,1.71],[12.63,2.43],[13.83,.55],[14.88,3.42]];
   for(const offset of [-span,0,span]){
    clusters.forEach(([x,y,size,a],i)=>stamp(x+offset,y,size,a,i%3===1,bouquet));
    branches.forEach(([x,y],i)=>{
     stamp(x+offset,y,2.6+.64*Math.sin(i*4),.74*Math.cos(i*2),i%2,sprigs[i%4]);
     stamp(x+offset+.4,y+.43*Math.cos(i),2.15,.77*i,false,petals[i%3]);
    });
   }
  });
 }
 // The collision walls stay intact. Only the render geometry has rat-sized passages.
 const ratHoles=[[-1,-3.18],[1,-3.18],[-1,3.18],[1,3.18]];
 function ratRoute(from,to,rnd=Math.random){
  const [a,z]=ratHoles[from],[b,w]=ratHoles[to];
  const passage=(side,depth)=>[[6.39*side,depth],[5.42*side,depth],[3.66*side,depth],
   [3.25*side,depth>0?1.18:-2.35]];
  const points=[...passage(a,z),[a===b?a*(1.4+rnd()):rnd()*2-1,rnd()*1.45-1.3],...passage(b,w).reverse()];
  // Corner cutting keeps the run continuous while preserving both straight tunnel approaches.
  let path=points;
  for(let n=0;n<3;n++){
   const rounded=[path[0]];
   for(let i=1;i<path.length;i++){
    const [x,y]=path[i-1],[u,v]=path[i];
    rounded.push([.75*x+.25*u,.75*y+.25*v],[.25*x+.75*u,.25*y+.75*v]);
   }
   rounded.push(path.at(-1));path=rounded;
  }
  return path;
 }
 async function chamberRat(k,ctx,shadow){
  const {B,scene}=k,scale=.156;
  let pack;
  try{pack=await VoidAssets.loadContainer({src:'assets/models/crowd/chamber-rat.vrpak'},scene,ctx.task,'vr:chamber-rat');}
  catch(e){ctx.task?.check?.();console.warn('[Chamber] Rat unavailable',e);return;}
  k.own(pack);
  const body=pack.meshes.find(m=>m.getTotalVertices()===1140);
  if(!body){console.warn('[Chamber] Unexpected rat model');return;}
  const rat=k.own(new B.TransformNode('chamber-rat',scene));
  rat.parent=k.parent;rat.setEnabled(false);
  pack.addAllToScene();
  for(const node of pack.rootNodes)node.parent=rat;
  rat.scaling.setAll(scale);body.isPickable=false;
  const shade=k.own(B.MeshBuilder.CreateGround('rat-contact',{width:1.95,height:.88},scene));
  shade.parent=rat;shade.material=shadow;shade.isPickable=false;shade.position.set(-.4,-.42,0);
  const rest=body.getVerticesData('position').slice(),pose=rest.slice();
  body.setVerticesData('position',pose,true);
  // The original mesh faces +X. The loader's handedness node mirrors that axis.
  let source=Math.floor(Math.random()*4),path,index,travel=0,speed,hold=1.5+Math.random()*2,phase=0,stops;
  function run(){
   const end=(source+1+Math.floor(Math.random()*3))%4;
   path=ratRoute(source,end);source=end;index=1;travel=0;
   speed=1.85+Math.random()*1.25;
   stops=Math.random()<.7?Math.floor(path.length*(.35+.3*Math.random())):-1;
   rat.setEnabled(true);
  }
  k.every(dt=>{
   if((hold-=dt)>0&&!path)return;
   if(!path)run();
   const stride=hold>0?0:dt*speed;
   phase+=stride*24;travel+=stride;
   let dx,dz,len;
   while(index<path.length){
    dx=path[index][0]-path[index-1][0];dz=path[index][1]-path[index-1][1];len=Math.hypot(dx,dz);
    if(travel<len)break;
    travel-=len;index++;
    if(index===stops){hold=.24+Math.random()*.6;travel=0;break;}
   }
   if(index===path.length){rat.setEnabled(false);path=null;hold=10+Math.random()*26;return;}
   const x=path[index-1][0]+dx*travel/len,z=path[index-1][1]+dz*travel/len;
   const onRug=Math.max(Math.abs(x)-2.405,Math.abs(z+.58)-1.96);
   const floor=.031*Math.max(0,Math.min(1,.5-onRug*7));
   rat.position.set(x,floor+.436*scale,z);
   rat.rotation.y=Math.atan2(dz,-dx);
   const sniff=hold>0 ? .5+.5*Math.sin(hold*26):0;
   for(let i=0;i<rest.length;i+=3){
    const u=rest[i],v=rest[i+1],side=rest[i+2];
    if(u<-.24){
     pose[i+2]=side+.14*(-u-.24)*Math.sin(phase*.42+u*3);
     continue;
    }
    const front=u>.47,foot=Math.min(1,Math.max(0,(-v-.11)*3.75));
    const step=phase+(front?Math.PI:0)+(side<0?Math.PI:0);
    pose[i]=u+(stride ? .17*foot*Math.sin(step):0);
    pose[i+1]=v+(stride ? .094*foot*Math.max(0,Math.cos(step))+.022*(1-foot)*Math.sin(phase*2):sniff*Math.max(0,u-.6)*.105);
   }
   body.updateVerticesData('position',pose);
  });
 }

 // Wheel-thrown stoneware on the bare boards just beyond the bedside rug.
 function bedsidePot(k){
  const {B,scene}=k,V=B.Vector3,M=B.MeshBuilder;
  function glaze(name,hex,shine){
   const m=k.own(new B.PBRMaterial(name,scene));
   m.albedoColor=B.Color3.FromHexString(hex).toLinearSpace();m.metallic=0;
   m.roughness=.72-shine;m.backFaceCulling=false;m.twoSidedLighting=true;return m;
  }
  const clay=glaze('worn-white-glaze','#dfdfda',.28),band=glaze('worn-foot-ring','#a29a86',.13);
  // The lathe's U coordinate follows the profile from the foot over the lip to the bowl.
  // Fix the wear pattern in place across visits, with overlapping tide marks and drips.
  clay.albedoTexture=k.paint('worn-glaze',512,1024,(g,w,h)=>{
   let seed=8349;
   const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
   g.fillStyle='#f8f8f6';g.fillRect(0,0,w,h);
   const patina=g.createLinearGradient(0,0,w,0);
   for(const [u,color] of [[0,'#766149'],[.14,'#ac9678'],[.22,'#efede6'],[.41,'#faf9f6'],[.47,'#d8cbb2'],[.51,'#faf9f6'],[.58,'#eee9de'],[.67,'#b59b70'],[.75,'#978260'],[1,'#67533b']])patina.addColorStop(u,color);
   g.fillStyle=patina;g.fillRect(0,0,w,h);
   function mark(u,v,rx,ry,opacity){
    g.save();g.translate(u*w,v*h);g.scale(rx,ry);
    const ink=g.createRadialGradient(0,0,0,0,0,1);
    ink.addColorStop(0,'#593314');ink.addColorStop(.54,'#91622e');ink.addColorStop(1,'rgba(125,80,30,0)');
    g.globalAlpha=opacity;g.fillStyle=ink;g.fillRect(-1,-1,2,2);g.restore();
   }
   for(let i=0;i<26;i++){
    const v=.05+rnd()*.9,u=.51+rnd()*.11;
    mark(u,v,12+rnd()*28,10+rnd()*37,.25+rnd()*.6);
    if(i%3===0)mark(.39,v,48+rnd()*48,4+rnd()*9,.49);
    for(let j=0;j<13;j++)mark(u+(rnd()-.5)*.09,v+(rnd()-.5)*.065,1+rnd()*5,1+rnd()*5,.65);
   }
   for(let i=0;i<700;i++)mark(.14+.66*rnd(),rnd(),1+rnd()*2,1+rnd()*3,.38);
  });
  const add=(mesh,mat)=>k.own(k.mesh(mesh,mat,chamberPot));
  const profile=[[.001,0],[.122,0],[.127,.018],[.119,.028],[.153,.059],[.181,.12],[.184,.165],[.17,.208],
   [.158,.23],[.164,.245],[.201,.255],[.207,.265],[.201,.277],[.18,.28],[.15,.268],[.141,.244],[.145,.222],[.163,.184],[.16,.128],[.12,.055],[.001,.05]];
  add(M.CreateLathe('chamber-pot',{shape:profile.map(([r,y])=>new V(r,y,0)),tessellation:48},scene),clay);
  function tube(name,points,radius,mat){
   const path=B.Curve3.CreateCatmullRomSpline(points.map(p=>new V(...p)),6).getPoints();
   add(M.CreateTube(name,{path,radius,tessellation:12,cap:B.Mesh.CAP_ALL},scene),mat);
  }
  tube('pot-handle',[[-.157,.226,0],[-.24,.232,0],[-.267,.178,0],[-.235,.11,0],[-.154,.084,0]],.019,glaze('ivory-handle','#d4d0c6',.24));
  for(const y of [.142,.16]){
   const ring=M.CreateTorus('pot-slip',{diameter:.368,thickness:.005,tessellation:48},scene);
   add(ring,band);ring.position.y=y;
  }
  // One surface so the amber tint blends only once over the submerged contents.
  const liquid=glaze('urine','#bc8109',.51);
  liquid.alpha=.44;liquid.transparencyMode=B.PBRMaterial.PBRMATERIAL_ALPHABLEND;
  const pool=M.CreateDisc('pot-liquid',{radius:.162,tessellation:48},scene);
  add(pool,liquid);pool.rotation.x=Math.PI/2;pool.position.y=.188;
  const waste=glaze('droppings','#492515',.045);
  tube('pot-contents',[[-.11,.156,.028],[-.083,.196,.058],[-.025,.21,.06],[.038,.199,.034],[.089,.192,.04],[.106,.168,.072]],.03,waste);
  tube('pot-contents',[[-.092,.167,-.036],[-.06,.193,-.067],[.005,.203,-.055],[.04,.183,-.026],[.032,.164,.019]],.026,waste);
  // Partially embed the kernels in both exposed curves above the liquid.
  const corn=glaze('sweetcorn','#ffffff',.31);
  const kernels=[[-.078,.222,.049,.45],[-.025,.237,.065,-.62],[.038,.225,.023,1.1],
    [.087,.219,.042,-.25],[-.058,.215,-.059,.77],[.005,.226,-.061,-.38]];
  const pieces=kernels.map(([x,y,z,yaw],i)=>{
   // A rounded wedge with an inset germ, shallow central crease and pale crown.
   const kernel=M.CreateSphere('kernel',{segments:12,diameter:2},scene);
   const points=kernel.getVerticesData('position'),colors=[],normals=[];
   const round=v=>Math.sign(v)*Math.pow(Math.abs(v),.72);
   const size=[1.04,.96,1.08,.9,1,.98][i];
   for(let j=0;j<points.length;j+=3){
    const u=round(points[j]),v=round(points[j+1]),w=round(points[j+2]);
    const germ=Math.exp(-10*(u+.1)**2-4*(w+.36)**2)*Math.max(0,v);
    const crease=Math.exp(-65*(u-.09*w)**2-3*(w-.24)**2)*Math.max(0,v);
    const dent=Math.exp(-7*u*u-5*v*v)*Math.max(0,w);
    points[j]=.007*size*(u*(.87+.23*w)+.052*w*w);
    points[j+1]=.0047*size*(v-.18*germ-.13*crease+.09*w);
    points[j+2]=.0086*size*(w-.13*dent+.035*u);
    const crown=Math.max(0,w)**4,light=.9+.06*(i%3);
    colors.push(light*(.56+.17*crown+.29*germ-.18*crease),
     light*(.224+.065*w+.11*crown+.25*germ-.12*crease),.012+.045*crown+.14*germ,1);
   }
   B.VertexData.ComputeNormals(points,kernel.getIndices(),normals);
   kernel.setVerticesData('position',points);kernel.setVerticesData('normal',normals);
   kernel.setVerticesData('color',colors);
   kernel.position.set(x,y+.0025,z);kernel.rotation.set(.21*(i%3-1),yaw,i%2?.19:-.24);
   return kernel;
  });
  const cluster=B.Mesh.MergeMeshes(pieces,true);
  cluster.name='pot-corn';add(cluster,corn);
 }
 async function build(k,ctx,id){
  const role=id;
  if(isCastle(id))id='siege';
  const B=k.B,room=globalThis.VoidVRSuiteRoom,batch=room.batches(k),materials=new Map(),textures=new Map();
  const low=ctx.quality==='low';
  const mural=id==='studio'?await studioPaper(k,low):null;
  function texture(path){
   if(!textures.has(path))textures.set(path,k.own(new B.Texture(new URL(path,k.base).href,k.scene)));
   return textures.get(path);
  }
  const scans={stone:['ashlar',.48],carved:['oak',.4],panel:['ceramic',.44]};
  const surfaces={plank:['#806047','wood-floor'],iron:['#393430','kit_gunmetal',.46],burrow:['#040303'],wine:['#a03234','fabric'],ochre:['#da9c44'],pine:['#21595a'],clay:['#a55c44'],skin:['#dfac7a'],deck:['#667779'],shell:['#c5d4d1'],cream:['#e9e5d5'],maple:['#dbcaa5','wood-floor'],steel:['#a2adaa',null,.4],gasket:['#203338'],grass:['#717558','grass'],carved:['#ffebd0'],panel:['#e6eceb'],watercolor:['#ffffff'],paving:['#aa9780','kit_concrete'],
   wood:['#ab8770','wood-floor'],stone:['#a89982','kit_concrete'],plaster:['#9dabad'],
   marble:['#dfcdaa'],sand:['#d1b589','sand'],tile:['#96abab','kit_tile'],
   ceramic:['#d5dee1','kit_paint'],dark:['#35383b','kit_paint'],metal:['#697078','kit_gunmetal',.55],
   brass:['#cba167','kit_steel',.65],linen:['#dfd8c9','fabric'],ivory:['#fcf6e7','fabric'],
   velvet:[id==='chamber'?'#913a36':'#345a61','fabric'],leather:['#905e47','kit_canvas'],
   porcelain:['#f2efe3'],terrazzo:['#819597'],silver:['#acc9cd',null,.28],
   mirror:['#c6dedf','kit_steel',.85],glass:['#bfdede'],lamp:['#ffdfa6'],screen:['#54868a'],fire:['#ffaf49']
  };
  if(isCastle(role))surfaces.defender=[globalThis.VoidVRCastle.teamColors[1],'fabric'];
  function material(name){
   if(materials.has(name))return materials.get(name);
   const [hex,map,metallic=0]=surfaces[name],m=k.own(new B.PBRMaterial('suite-'+name,k.scene));
   m.albedoColor=B.Color3.FromHexString(hex);m.metallic=metallic;m.roughness=metallic ? .38 : .8;
   if(map){const kit=map.startsWith('kit_'),dir=kit?'../textures/district-interior/':'textures/',sep=kit?'_':'-';
    m.albedoTexture=texture(dir+map+sep+'color.jpg');
    if(!low){m.bumpTexture=texture(dir+map+sep+'normal.jpg');if(kit){m.metallicTexture=texture(dir+map+'_orm.jpg');m.useRoughnessFromMetallicTextureAlpha=false;m.useRoughnessFromMetallicTextureGreen=true;m.useMetallnessFromMetallicTextureBlue=true;m.useAmbientOcclusionFromMetallicTextureRed=true;}}}
   if(id==='future'){
    const finish={shell:['porcelain',.79,.65],deck:['basalt',1.2,.85],velvet:['twill',1.55,.82],steel:['titanium',1.15,.55],metal:['titanium',1.15,.55]}[name];
    if(finish){const [file,repeat,bump]=finish;
     const surface=suffix=>{const t=texture('scenery/suite-'+file+suffix+'.jpg');t.wrapU=t.wrapV=B.Texture.MIRROR_ADDRESSMODE;t.uScale=t.vScale=repeat;return t;};
     m.albedoTexture=surface('');m.albedoColor=B.Color3.FromHexString(name==='shell'?'#dce7e4':'#eeeeee');m.roughness=1;m.metallic=file==='titanium' ? .8 : 0;
     if(!low){m.bumpTexture=surface('-normal');m.bumpTexture.level=bump;m.metallicTexture=surface('-orm');m.useRoughnessFromMetallicTextureAlpha=false;m.useRoughnessFromMetallicTextureGreen=true;m.useMetallnessFromMetallicTextureBlue=true;}
    }
   }
   if(scans[name]){const [file,scale]=scans[name];m.albedoTexture=texture('scenery/'+file+'.jpg');m.albedoTexture.uScale=scale;m.albedoTexture.vScale=scale*1.55;}
   if(name==='watercolor'){
    const paper=mural||texture('scenery/studio-watercolor.jpg');
    paper.wrapU=B.Texture.WRAP_ADDRESSMODE;paper.wrapV=B.Texture.CLAMP_ADDRESSMODE;
    paper.anisotropicFilteringLevel=4;m.albedoTexture=paper;m.roughness=.97;
   }
   if(name==='screen'){
    m.emissiveTexture=k.paint('workstation-display',512,280,(g,w,h)=>{
     g.fillStyle='#101d24';g.fillRect(0,0,w,h);g.fillStyle='#9fc1bc';g.font='17px monospace';g.fillText('DISTRICT   /   SIGNAL LAB',18,32);
     g.strokeStyle='#609e9a';g.lineWidth=2;for(let row=0;row<4;row++){g.beginPath();for(let x=0;x<326;x++){const y=72+row*48+Math.sin(x*.058+row)*Math.cos(x*.023)*13;x?g.lineTo(x+18,y):g.moveTo(x+18,y);}g.stroke();}
     for(let i=0;i<14;i++){g.fillStyle=i%3?'#5a7579':'#bd9a72';g.fillRect(373,51+i*14,36+48*Math.abs(Math.sin(i)),3);}
    });m.albedoColor=B.Color3.Black();
   }
   if(name==='burrow')m.unlit=true;
   if(name==='screen')m.emissiveColor=B.Color3.White();
   if(name==='lamp'||name==='fire')m.emissiveColor=m.albedoColor.scale(1.5);
   if(name==='glass'){m.alpha=.24;m.roughness=.1;}
   materials.set(name,m);return m;
  }
  function primitive(mesh){const d={p:mesh.getVerticesData('position'),n:mesh.getVerticesData('normal'),uv:mesh.getVerticesData('uv'),i:mesh.getIndices()};mesh.dispose();return d;}
  let lessonTexture=null;
  // Classroom prints follow the same private texture pipeline as companion variants.
  const prints=new Map();
  if(id==='college'){
   const {assetUrl}=await import('./asset-url.js');
   await Promise.all(['chart-male','chart-female','hokusai'].map(async name=>{
    try{
     const response=await fetch(await assetUrl('void-runner/assets/models/classroom/'+name+'.vrtex'));
     if(!response.ok)throw Error('Print HTTP '+response.status);
     const bytes=await VoidAssets.open(await response.arrayBuffer());
     const url=URL.createObjectURL(new Blob([bytes],{type:name==='hokusai'?'image/jpeg':'image/png'}));
     try{
      const map=await new Promise((resolve,reject)=>{
       const t=k.own(new B.Texture(url,k.scene,{onLoad:()=>resolve(t),onError:reject}));
      });
      prints.set(name,map);
     }finally{URL.revokeObjectURL(url);}
    }catch(error){console.warn('Classroom print unavailable',name,error);}
   }));
  }
  function panelArt(name){
   // Analects 6.30, right to left: 己欲立而立人，己欲達而達人. Yuji Syuku lettering baked into the print.
   if(name==='script'||prints.has(name)){
    const paper=k.own(new B.PBRMaterial(name,k.scene));
    paper.metallic=0;paper.roughness=.92;paper.albedoTexture=name==='script'?texture('scenery/analects-6-30.webp'):prints.get(name);
    return paper;
   }
   if(name==='hokusai')name='orbits';
   if(name==='chart-male')name='fuji';
   if(name==='chart-female')name='notice';
   const m=k.own(new B.StandardMaterial('set-art-'+name,k.scene));m.specularColor=B.Color3.Black();
   if(name==='skyline'){m.emissiveTexture=texture('scenery/'+name+'.jpg');m.disableLighting=true;return m;}
   const size=name==='class-notice'?1024:512;
   m.diffuseTexture=k.paint(name,name==='lesson'?1536:size,size,(g,w,h)=>{
    if(name.startsWith('office-')){
     g.scale(1,5.47);g.fillStyle='#11292e';g.fillRect(0,0,512,94);
     g.fillStyle='#f6c787';g.fillRect(12,15,5,64);
     g.fillStyle='#e6f8f4';g.font='bold 50px sans-serif';g.textAlign='center';g.fillText(name.slice(7),256,65);return;
    }
    if(name==='clock'){const cx=w/2,cy=h/2;
     g.fillStyle='#485455';g.beginPath();g.arc(cx,cy,245,0,Math.PI*2);g.fill();g.fillStyle='#f5f1db';g.beginPath();g.arc(cx,cy,228,0,Math.PI*2);g.fill();
     g.fillStyle='#222c29';g.textAlign='center';g.textBaseline='middle';g.font='bold 37px sans-serif';
     for(let n=1;n<=12;n++){const a=n*Math.PI/6;g.fillText(n,cx+185*Math.sin(a),cy-185*Math.cos(a));}
     g.strokeStyle='#293333';g.lineWidth=12;g.beginPath();g.moveTo(cx-82,cy-75);g.lineTo(cx,cy);g.lineTo(cx+113,cy-85);g.stroke();return;
    }
    if(name==='orbits'){
     g.fillStyle='#172d40';g.fillRect(0,0,w,h);
     for(let i=0;i<230;i++){g.fillStyle='#ccdded';g.fillRect(i*79%511,(i*i*3+5)%509,1.25,1.8);}
     g.fillStyle='#ffeab9';g.font='25px serif';g.fillText('太 陽 系',22,49);
     for(let i=0;i<8;i++){
      const a=i*2.4,r=29+i*29;
      g.strokeStyle='#69829a';g.beginPath();g.ellipse(256,264,r,r*.81,-.4,0,Math.PI*2);g.stroke();
      g.fillStyle=['#ded5b5','#a6764d','#6593b2','#ba6044','#caac85','#e9ce8d','#89b6bc','#466fc2'][i];
      g.beginPath();g.arc(256+r*Math.cos(a)*.92+.31*r*Math.sin(a),264+r*(.745*Math.sin(a)-.39*Math.cos(a)),[4,7,8,5,19,15,12,10][i],0,Math.PI*2);g.fill();
     }
     g.fillStyle='#ffc362';g.beginPath();g.arc(256,264,18,0,Math.PI*2);g.fill();return;
    }
    if(name==='fuji'){
     g.fillStyle='#e8d7b7';g.fillRect(0,0,w,h);
     g.fillStyle='#bf5037';g.beginPath();g.arc(339,158,89,0,Math.PI*2);g.fill();
     g.fillStyle='#376072';g.beginPath();g.moveTo(0,382);g.lineTo(205,156);g.lineTo(252,156);g.lineTo(512,381);g.fill();
     g.fillStyle='#fff2da';g.beginPath();g.moveTo(144,224);g.lineTo(205,156);g.lineTo(252,156);g.lineTo(331,225);g.lineTo(227,195);g.fill();
     for(let j=0;j<8;j++){g.fillStyle=j%2?'#284755':'#47747b';for(let x=0;x<w;x++)g.fillRect(x,338+j*19+12*Math.sin(x/53+j),1,180);}
     g.fillStyle='#23353c';g.font='bold 42px serif';g.fillText('富士山',29,74);return;
    }
    if(name==='notice'||name==='class-notice'){
     if(name==='class-notice')g.scale(w/512,h/512);
     g.fillStyle='#bd9e71';g.fillRect(0,0,512,512);
     for(let i=0;i<4;i++){
      const x=18+(i%2)*248,y=18+Math.floor(i/2)*244;
      g.fillStyle='#e9e6d8';g.fillRect(x,y,220,215);
      if(name==='class-notice'&&i>0){
       g.save();g.translate(x,y);g.textAlign='center';
       if(i===1){
        g.fillStyle='#913c2b';g.font='bold 24px sans-serif';
        g.fillText('加点のチャンス！',110,40);g.fillRect(16,55,188,2);
        g.fillStyle='#263e40';g.font='23px sans-serif';
        ['希望者は放課後、','教室に残って','ください。'].forEach((line,row)=>g.fillText(line,110,99+row*39));
       }else{
        const [title,start,end]=i===2?['貝合わせ','15:30','16:30']:['四十八手','17:00','18:00'];
        g.fillStyle='#284848';g.font='bold 27px serif';g.fillText(title,110,62);
        g.fillStyle='#a17b52';g.fillRect(26,85,73,1.5);g.fillRect(121,85,73,1.5);
        g.save();g.translate(110,86);g.rotate(Math.PI/4);g.fillRect(-3,-3,6,6);g.restore();
        g.fillStyle='#d7ded2';g.fillRect(15,111,190,57);
        g.fillStyle='#203f40';g.font='26px "Segoe UI", Arial, sans-serif';
        g.fillText(start,62,148);g.fillText(end,158,148);
        g.fillStyle='#94603d';g.fillRect(102,138,16,2);
       }
       g.restore();continue;
      }
      g.fillStyle='#365052';g.font='24px sans-serif';
      g.fillText(['時間割','お知らせ','図書室','行事予定'][i],x+12,y+36);
      for(let j=0;j<5;j++)g.fillRect(x+13,y+60+j*24,171-(j%2)*28,2);
     }
     return;
    }
    g.fillStyle='#24483e';g.fillRect(0,0,w,h);
   },name==='clock');if(name==='clock')m.useAlphaFromDiffuseTexture=true;
   if(name==='lesson')lessonTexture=m.diffuseTexture;return m;
  }
  // Reuse a single low-resolution sphere across the crowd, then batch by fabric.
  const unit=id==='arena'?primitive(B.MeshBuilder.CreateSphere('crowd',{segments:2,diameter:1},k.scene)):null;
  const set=plan(id,{
   towers:()=>officeSkyline(k,room,batch),
   canopy(mat,start,step){
    // Panels share radial edges along the rafters and sag between them.
    batch.add(material(mat),room.sheet(8,4,(u,v)=>{
     const angle=start+u*step;
     return [(10.04+2.68*v)*Math.sin(angle),6.05+.34*v-.104*Math.sin(Math.PI*u),(8.04+2.68*v)*Math.cos(angle),u,v];
    },[0,-1,0]));
   },
   oval(mat,p,size,angles){
    const shape={...unit,p:unit.p.map((v,i)=>v*size[i%3]),n:unit.n.map((v,i)=>v/size[i%3])};
    batch.add(material(mat),shape,p,angles);
   },
   print:(name,p,w,h,yaw=0)=>batch.add(panelArt(name),room.quad([0,0,0],[1,0,0],[0,1,0],w,h),p,yaw),
   corner(x,z,sx,sz,R){batch.add(material('shell'),room.sheet(28,2,(u,v)=>{const a=u*Math.PI/2;return [x-sx*R+sx*R*Math.cos(a),3.9*v,z-sz*R+sz*R*Math.sin(a),u,v];},[-sx,0,-sz]));},
   cove(sign,R,floor){const cx=sign<0?-6.04:5.91;
    for(const [start,end] of sign<0?[[-5.04,5.04]]:[[-5.04,-1.22],[1.22,5.04]]){
     batch.add(material('shell'),room.sheet(20,2,(u,v)=>{const a=u*Math.PI/2;return [cx-sign*R+sign*R*Math.cos(a),floor?R-R*Math.sin(a):3.89-R+R*Math.sin(a),start+(end-start)*v,u,v];},[-sign,floor?1:-1,0]));
    }
   },
   porthole(p,w,h,R){
    const outline=grow=>{const pts=[];for(const [sx,sy,start] of [[1,1,0],[-1,1,90],[-1,-1,180],[1,-1,270]])for(let i=0;i<=18;i++){
     const a=(start+90*i/18)*Math.PI/180;pts.push([sx*(w/2-R)+(R+grow)*Math.cos(a),sy*(h/2-R)+(R+grow)*Math.sin(a)]);}return pts;};
    const inner=outline(0),d={p:[0,0,0],n:[0,0,-1],uv:[.5,.5],i:[]};
    inner.forEach(([x,y],i)=>{d.p.push(x,y,0);d.n.push(0,0,-1);d.uv.push(.5+x/w,.5+y/h);d.i.push(0,i+1,1+(i+1)%inner.length);});batch.add(panelArt('skyline'),d,p);
    for(const [a,b,z,mat] of [[0,.037,-.012,'gasket'],[.037,.125,-.026,'steel'],[.125,.153,-.023,'shell']]){
     const out=outline(b),inside=outline(a);batch.add(material(mat),room.sheet(out.length,1,(u,v)=>{const j=Math.round(u*out.length)%out.length;const [x,y]=(v?out:inside)[j];return [x,y,z,u,v];},[0,0,-1]),p);
    }
   },
   box:(mat,p,size,rad,rot)=>{
    const d=room.box(size,rad,4,rad?(low?3:5):1);
    if(mat==='plank')for(let i=0;i<d.uv.length;i+=2){
     const u=d.uv[i];d.uv[i]=d.uv[i+1]*.48;d.uv[i+1]=u+p[0]*.8;
    }
    // Continue the original wall UVs across the cut panels.
    if(id==='chamber'&&mat==='carved'&&Math.abs(p[0])===6.2){
     for(let j=0;j<d.uv.length;j+=2){d.uv[j]+=p[2];d.uv[j+1]+=p[1]-1.95;}
    }
    if(mat==='watercolor'){
     const start=p[2]<0?0:p[0]>0?12.18:p[2]>0?22.36:34.54;
     const direction=p[2]<0||p[0]>0?1:-1;
     const length=(size[0]>size[2]?12.18:10.18);
     for(let j=0;j<d.uv.length;j+=2){
      d.uv[j]=(start+length/2+direction*d.uv[j])/(mural?44.72/3:3);
      d.uv[j+1]=.5+d.uv[j+1]/size[1];
     }
    }
    if(mat==='screen')for(let j=0;j<d.uv.length;j+=2){d.uv[j]=.5+d.uv[j]/size[0];d.uv[j+1]=.5+d.uv[j+1]/size[1];}
    batch.add(material(mat),d,p,rot);
   },
   drape(mat,p){
    batch.add(material(mat),room.sheet(48,22,(u,v)=>{
     const x=(u-.5)*3.27,edge=Math.max(0,Math.abs(x)-1.43),fold=Math.sin(v*17+u*8)*.022+Math.sin(v*32-u*5)*.011;
     return [Math.sign(x)*Math.min(Math.abs(x),1.5+edge*.15)+fold*edge,.018*Math.sin(u*14+v*7)+fold-edge*1.48,(v-.5)*1.87+.02*Math.sin(u*21),u*3,v*2];
    },[0,1,0]),p);
   },
   basin(p,rx,rz,h){
    const surface=room.sheet(48,12,(u,v)=>{const a=u*Math.PI*2,r=.09+.91*Math.sin(v*Math.PI/2);
     return [rx*r*Math.cos(a),h*(1-Math.cos(v*Math.PI/2)),rz*r*Math.sin(a),u,v];},[0,1,0]);
    batch.add(material('ivory'),surface,p);
    const exterior=room.sheet(48,5,(u,v)=>{const a=u*Math.PI*2,r=.81+.19*v;return [rx*r*Math.cos(a),h*v,rz*r*Math.sin(a),u,v];},[-1,0,0]);
    batch.add(material('ivory'),exterior,p);
   },
   cylinder:(mat,p,d,h,top)=>batch.add(material(mat),primitive(B.MeshBuilder.CreateCylinder('lathe',{diameterBottom:d,diameterTop:top,height:h,tessellation:id==='arena'?10:low?16:32},k.scene)),p),
   sphere:(mat,p,s)=>batch.add(material(mat),primitive(B.MeshBuilder.CreateSphere('turned',{diameterX:s[0],diameterY:s[1],diameterZ:s[2],segments:low?8:16},k.scene)),p),
   pull(p){
    const ring=B.MeshBuilder.CreateTorus('door-pull',{diameter:.15,thickness:.021,tessellation:24},k.scene);
    batch.add(material('iron'),primitive(ring),p,[Math.PI/2,0,0]);
   },
   picture(name,p,w,h){const m=k.own(new B.StandardMaterial('art-'+name,k.scene));m.diffuseTexture=texture('scenery/'+name+'.jpg');m.specularColor=B.Color3.Black();
    if(name==='skyline'||name==='chamber-dusk'){m.emissiveTexture=m.diffuseTexture;m.disableLighting=true;}
    if(name==='chamber-dusk')m.diffuseTexture=null;
    // Each window sees its own half of the 4:3 landscape.
    const uv=name==='chamber-dusk'?(p[0]<0?[0,0,.5,1]:[.5,0,1,1]):undefined;
    batch.add(m,room.quad(p,[1,0,0],[0,1,0],w,h,uv));}
  });
  // Bake soft contact pools into one draw for grounded furniture at every quality setting.
  const shadow=k.own(new B.StandardMaterial('floor-occlusion',k.scene));
  shadow.disableLighting=true;shadow.diffuseColor=B.Color3.Black();shadow.alpha=.53;shadow.disableDepthWrite=true;
  shadow.opacityTexture=k.paint('contact',96,96,(g,w,h)=>{const glow=g.createRadialGradient(w/2,h/2,5,w/2,h/2,w/2);glow.addColorStop(0,'white');glow.addColorStop(.58,'#aaa');glow.addColorStop(1,'black');g.fillStyle=glow;g.fillRect(0,0,w,h);});
  shadow.opacityTexture.getAlphaFromRGB=true;
  for(const s of set.solids){const [w,,d]=s.size;if(w>4||d>4||id==='arena'&&w===1.5)continue;
   batch.add(shadow,room.quad([s.position[0],.028,s.position[2]],[1,0,0],[0,0,1],w*1.5,d*1.5));}
  batch.build(id);
  if(id==='chamber'){bedsidePot(k);await chamberRat(k,ctx,shadow);}
  const daylight=id==='arena'||id==='college',candle=id==='siege'||id==='chamber';
  k.light({clear:daylight?[.47,.62,.73]:[.075,.095,.15],fog:daylight?[.58,.6,.58]:[.14,.13,.16],fogDensity:.002,
   sunColor:candle?[1,.77,.55]:[1,.93,.84],sunIntensity:daylight?1.5:.82,ambient:daylight?.87:candle||id==="office"?1.18:.65,env:.76,exposure:candle?1.45:id==='office'?1.26:1.18});
  if(id==='college'){
   const {buildCampus}=await import('./vr-classroom-campus.js');
   buildCampus(k,room,low);
  }
  if(id==='arena')k.sky('beach-day');
  if(id==='siege'){
   const hills=k.material('distant-heather',{color:'grass-color',normal:'grass-normal',scale:96,hex:'#879384',spec:0});
   k.terrain('rolling-moor',400,106,(x,z)=>{const edge=Math.min(1,Math.max(0,(Math.max(Math.abs(x)/53,Math.abs(z)/60)-1)*.9));return -.3+edge*(6+4*Math.sin(x*.055+z*.025)+3*Math.cos(z*.063-x*.032)+1.3*Math.cos(z*.14+x*.17));},hills);
   const sky=k.own(new B.StandardMaterial('moor-horizon',k.scene)),t=texture('scenery/moor.jpg');
   t.wrapU=B.Texture.MIRROR_ADDRESSMODE;t.uScale=4;sky.emissiveTexture=t;sky.disableLighting=true;sky.fogEnabled=false;
   const dome=B.MeshBuilder.CreateSphere('moor-sky',{diameter:640,segments:72,sideOrientation:B.Mesh.BACKSIDE},k.scene);
   // Map elevation to the photographed horizon; clamp the zenith to the top of the cloud plate.
   const uv=dome.getVerticesData(B.VertexBuffer.UVKind),pos=dome.getVerticesData(B.VertexBuffer.PositionKind);
   for(let i=0;i<uv.length/2;i++)uv[i*2+1]=.35+.643*Math.tanh(Math.asin(Math.max(-1,Math.min(1,pos[i*3+1]/320)))*1.88);
   dome.setVerticesData(B.VertexBuffer.UVKind,uv);t.wrapV=B.Texture.CLAMP_ADDRESSMODE;k.mesh(dome,sky,[0,0,0],.39);
   k.light({clear:[.55,.61,.65],fog:[.50,.55,.56],fogDensity:.005,sunColor:[1,.93,.79],sunIntensity:1.1,sunDir:[-.55,-.78,.46],ambient:.94,env:.7,sky:[.8,.86,.92],ground:[.32,.31,.24],exposure:1.1});
  }
  function light(name,p,hex,power,range){
   const l=k.own(new B.PointLight('suite-'+name,new B.Vector3(...p),k.scene));l.diffuse=B.Color3.FromHexString(hex);l.intensity=power;l.range=range;l.radius=.4;return l;
  }
  const key=k.own(new B.SpotLight('suite-key',new B.Vector3(1.4,3.48,2.7),new B.Vector3(-.3,-1,-.4).normalize(),2.65,1,k.scene));
  key.diffuse=B.Color3.FromHexString(candle?'#ffc88a':'#ffead1');key.intensity=33;key.range=15;key.radius=.35;
  let shadows=null;
  if(['high','ultra'].includes(ctx.quality)){
   shadows=k.own(new B.ShadowGenerator(ctx.quality==='ultra'?2048:1024,key));
   shadows.usePercentageCloserFiltering=true;shadows.bias=.001;shadows.normalBias=.018;shadows.setDarkness(.26);
   for(const m of batch.meshes){if(m.material===shadow||m.material?.disableLighting)continue;m.receiveShadows=true;shadows.addShadowCaster(m);}
  }
  const fill=light('fill',[(id==='siege'?-4.55:-3.8),2.9,-2.5],candle?'#b0bfe0':'#cadfea',19,12);
  if(id==='college'||id==='future')light('annex',[7.75,2.99,1],'#ffeecc',24,7);
  if(id==='siege'){key.intensity=0;fill.intensity=0;}
  if(id==='office'||id==='chamber'){
   if(id==='office'){
    light('services',[-8.9,3.17,.1],'#fff2df',30,8);
    light('executive',[8.6,3.22,1.38],'#ffe5c4',26,8);
   }
   key.position.set(0,3.24,id==='office'?2.6:1.48);
   key.direction.set(0,-1,.12);key.intensity=46;fill.intensity=id==="office"?30:36;
   fill.diffuse=B.Color3.FromHexString(id==='office'?'#caddff':'#ffdaae');
  }
  if(id==='chamber')k.every((dt,t)=>{key.intensity=49+Math.sin(t*4.7)*.8+Math.sin(t*7.9)*.6;});
  const loaded=new Map();
  for(const p of set.props){
   if(!loaded.has(p.name)){const container=await VoidAssets.loadContainer({src:'assets/models/milked/milked-'+p.name+'.glb'},k.scene,ctx.task,'suite-set:'+p.name);loaded.set(p.name,k.own(container));}
   const node=k.place(loaded.get(p.name),[0,0,0],p.yaw),bounds=node.getHierarchyBoundingVectors(true);
   if(p.name==='camera-tripod')node.name='studio-tripod';
   const scale=p.height/Math.max(.01,bounds.max.y-bounds.min.y);node.scaling.setAll(scale);
   node.position.set(p.x-(bounds.min.x+bounds.max.x)*scale/2,-bounds.min.y*scale,p.z-(bounds.min.z+bounds.max.z)*scale/2);
   if(shadows)for(const child of node.getChildMeshes()){child.receiveShadows=true;shadows.addShadowCaster(child);}
  }
  if(id==='studio'){
   await Promise.all(studioCast.map(async({name,x,z,yaw,scale})=>{
    try{
     const src='assets/models/studio/'+name+'.vrpak';
     const actor=k.own(await VoidAssets.loadContainer({src},k.scene,ctx.task,'suite-set:'+name));
     // Both original exports have a centered origin and feet at local Y = -1.25.
     const node=k.place(actor,[x,1.25*scale,z],yaw,scale);
     shadeCast(node);
     node.name=name;
     // Align alternate export origins with the same floor mark.
     node.position.y-=node.getHierarchyBoundingVectors(true).min.y;
     if(shadows)for(const mesh of node.getChildMeshes()){mesh.receiveShadows=true;shadows.addShadowCaster(mesh);}
    }catch(error){console.warn('VR studio cast unavailable',name,error);}
   }));
   try{
    const src='assets/models/studio/camera-operator.vrpak';
    const actor=k.own(await VoidAssets.loadContainer({src},k.scene,ctx.task,'suite-set:camera-operator'));
    const operator=k.place(actor,operatorMark(),cameraStation.yaw);
    operator.name='studio-camera-operator';
    const meshes=operator.getChildMeshes();
    const bounce=light('viewfinder',[2.85,1.85,-2.12],'#f6f2ff',2.5,1.9);
    bounce.includedOnlyMeshes=meshes;
    if(shadows)for(const mesh of meshes){mesh.receiveShadows=true;shadows.addShadowCaster(mesh);}
    // Small glances between the viewfinder and controls, with hands planted.
    const focus=operator.getDescendants().find(n=>n.name.endsWith('MonitorFocus'));
    if(focus){
     const rest=focus.rotationQuaternion?.clone()||B.Quaternion.Identity();
     k.every((dt,time)=>{
      const glance=Math.pow(.5+.5*Math.sin(time*.86),8);
      focus.rotationQuaternion=B.Quaternion.RotationYawPitchRoll(.026*Math.sin(time*1.28),.012*Math.sin(time*1.65)+.105*glance,0).multiply(rest);
     });
    }
   }catch(error){console.warn('VR studio camera operator unavailable',error);}
  }
  const students=[];
  // Seated exports share the chair origin. Their collision is already covered by the desk row.
  if(id==='college'){
   const seats=globalThis.VoidClassroom.seats;
   await Promise.all(seats.map(async([x,z],i)=>{
    const name='student-'+(i+1);
    let container;
    try{container=k.own(await VoidAssets.loadContainer({src:'assets/models/classroom/'+name+'.vrpak'},k.scene,ctx.task,'suite-set:'+name));}
    catch(error){console.warn('VR classroom model unavailable',name,error);return;}
    const student=k.place(container,[x,0,z-.53],0);
    const actor=students[i]={node:student};
    const nodes=student.getDescendants();
    const head=nodes.find(n=>n.name.endsWith('Gaze'));
    if(head){
     const rest=head.rotationQuaternion?.clone()||B.Quaternion.Identity();
     const eyes=nodes.filter(n=>/Eye(Left|Right)$/.test(n.name)).map(node=>({node,yaw:0,pitch:0}));
     const limit=(v,n)=>Math.min(n,Math.max(-n,v));
     // The seated faces have different natural downward inclinations.
     const down=[.245,.068,.32,.095][i];
     let yaw=0,pitch=0;
     k.every(dt=>{
      const dx=walker.x-x,dz=walker.z-(z-.53),range=Math.hypot(dx,dz);
      const bearing=Math.atan2(dx,dz);
      const focus=Math.min(1,Math.max(0,(4.7-range)/1.4),Math.max(0,(1.8-Math.abs(bearing))/.55),range/.45);
      const blend=1-Math.exp(-dt*(4+i*.45));
      const elevation=Math.atan2(walker.y-head.position.y-.05,range);
      yaw+=(-limit(bearing*(eyes.length ? .73 : 1),.84)*focus-yaw)*blend;
      pitch+=(-limit((elevation+down)*(eyes.length ? .88 : 1),.46)*focus-pitch)*blend;
      const o=actor.offset;
      head.rotationQuaternion=B.Quaternion.RotationYawPitchRoll(yaw+(o?.yaw||0),pitch+(o?.pitch||0),o?.roll||0).multiply(rest);
      if(!eyes.length)return;
      // The glTF root mirrors world X. Resolve each pupil's own sightline in head space.
      const target=new B.Vector3(-dx,walker.y,dz).subtractInPlace(head.position);
      const local=new B.Vector3();
      target.rotateByQuaternionToRef(head.rotationQuaternion.conjugate(),local);
      const response=1-Math.exp(-dt*22);
      for(const eye of eyes){
       const v=local.subtract(eye.node.position);
       const turn=limit(Math.atan2(v.x,v.z),.33)*focus;
       const tilt=down+limit(-Math.atan2(v.y,Math.hypot(v.x,v.z))-down,.19)*focus;
       eye.yaw+=(turn-eye.yaw)*response;
       eye.pitch+=(tilt-eye.pitch)*response;
       eye.node.rotationQuaternion=B.Quaternion.RotationYawPitchRoll(eye.yaw,eye.pitch,0);
      }
     });
    }

    if(shadows)for(const mesh of student.getChildMeshes()){mesh.receiveShadows=true;shadows.addShadowCaster(mesh);}
   }));
  }
  const field=isCastle(role)?await globalThis.VoidVRCastle.build(k,role,material('stone'),material('defender')):null;
  return {field,students,lessonTexture,tick(dt){field?.tick(dt);},music(){},follow(node){if(shadows)for(const m of node.getChildMeshes())shadows.addShadowCaster(m,false);},mood(name){fill.diffuse=B.Color3.FromHexString(({rose:'#e0ccda',warm:'#ffdbaf',night:'#96b5e8',candle:'#ffd199'})[name]||'#e0ccda');}};
 }

 const api={choices,known,isCastle,hasBed,plan,build,ratRoute,studioNormals,shadeCast,studioCast,studioFurniture,cameraStation,operatorMark};
 globalThis.VoidVRSuiteEnvironments=api;if(typeof module==='object')module.exports=api;
})();
