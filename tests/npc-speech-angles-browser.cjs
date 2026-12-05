/* Run node tools/animation-pipeline/stage-speech-angle-check.cjs [private-checkout]
 * and set FACE_QA_DIR to the temporary directory it prints. Run this script with
 * Node. BROWSER_EXECUTABLE optionally selects an installed Chromium binary.
 * missing.json identifies unstaged models. angles.json records motion, newly
 * dark pixels outside the lips, resting-pose changes and reset differences.
 * Inspect the green pixels in *-flag-*.png when existing makeup or hair moves. */
const fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
const dir=path.resolve(process.env.FACE_QA_DIR),assets=path.resolve(__dirname,'../void-runner');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE,args:['--enable-unsafe-swiftshader']});
 const rows=JSON.parse(fs.readFileSync(path.join(dir,'models.json'))),results=[];
 try{
 for(const row of rows){
  const page=await browser.newPage({viewport:{width:240,height:200}});
  try{
   await page.route('https://face.test/**',route=>{
    const f=new URL(route.request().url()).pathname.slice(1);
    if(!f)return route.fulfill({contentType:'text/html',body:'<canvas width="240" height="200"></canvas><script src="/vendor/babylon-8.26.0.js"></script><script src="/vendor/babylonjs-loaders-8.26.0.min.js"></script><script src="/asset-pipeline.js"></script><script src="/npc-lip-sync.js"></script>'});
    if(row.local&&f.endsWith('.glb'))return route.fulfill({path:path.join(dir,row.id+'.glb')});
    if(row.runtime&&f.endsWith('.glb'))return route.fulfill({path:path.join(assets,'assets/models/crowd',row.id+'.glb')});
    return route.fulfill({path:path.join(f.endsWith('.glb')?dir:assets,f)});
   });
   await page.goto('https://face.test');
   const out=await page.evaluate(async r=>{
    const B=BABYLON,canvas=document.querySelector('canvas');
    VoidAssets.useKTX2Locally();B.MeshoptCompression.Configuration.decoder.url='/vendor/meshopt_decoder-1.3.0.js';
    const engine=new B.Engine(canvas,false,{preserveDrawingBuffer:true,stencil:true});
    const snapshot=document.createElement('canvas');snapshot.width=240;snapshot.height=200;
    const ctx=snapshot.getContext('2d',{willReadFrequently:true});
    const angles=[[0,0],[-40,0],[40,0],[-70,0],[70,0],[0,-25],[0,25]];
    const ref=[],data=[],frames=[],flagged=[];
    for(const rigged of [false,true]){
     const s=new B.Scene(engine);s.useRightHandedSystem=true;s.clearColor=new B.Color4(.4,.4,.4,1);
     const target=new B.Vector3(r.x,r.y,r.z),cam=new B.FreeCamera('portrait',target.clone(),s);
     cam.minZ=.005;cam.mode=B.Camera.ORTHOGRAPHIC_CAMERA;cam.orthoLeft=-.075;cam.orthoRight=.075;cam.orthoBottom=-.0625;cam.orthoTop=.0625;
     const light=new B.HemisphericLight('fill',new B.Vector3(.2,.6,1),s);light.intensity=1.6;
     let actor;
     if(r.station){
      actor=new B.TransformNode(r.id,s);const head=B.MeshBuilder.CreateSphere('head',{diameter:.36,segments:12},s);
      head.parent=actor;head.position.y=1.7;head.scaling.y=1.2;head.material=new B.StandardMaterial('skin',s);
      head.material.diffuseColor=B.Color3.FromHexString(r.station.skin);
      const lip=head.material.clone('station-lips');lip.diffuseColor=head.material.diffuseColor.multiply(new B.Color3(.95,.64,.67));lip.backFaceCulling=false;
      VoidLipSync.stationMouth(head,lip);
     }else{
      const asset=await B.SceneLoader.LoadAssetContainerAsync('/',r.id+(rigged?'-rig':'')+'.glb',s);
      // The game uses an asset-key prefix on the rendered instance. Imported asset
      // names alone do not exercise the path that a speaking NPC actually uses.
      const copy=asset.instantiateModelsToScene(name=>'crowd:'+r.id+'-'+name,false);
      copy.animationGroups.forEach(g=>g.stop());
      actor=new B.TransformNode('speaker',s);
      copy.rootNodes.forEach(n=>n.parent=actor);
     }
     await s.whenReadyAsync();if(rigged&&r.runtime)VoidLipSync.prepareFace(actor);
     const rig=VoidLipSync.inspect(actor);
     if(r.native){
      const lip=['DEF-lip_lower','Teeth02','c_lips_smile_l'].map(k=>rig.bones.get(k)).find(Boolean);
      if(!lip)throw Error(r.id+' has no known lip landmark for the camera');
      target.copyFrom(lip.computeWorldMatrix(true).getTranslation());
     }
     if(rigged&&rig.kind==='unrigged')throw Error(r.id+' has no mouth shapes');
     const grab=async()=>{
      s.render();await s.whenReadyAsync();s.render();ctx.drawImage(canvas,0,0);
      return ctx.getImageData(0,0,240,200).data;
     };
     for(const [i,[yaw,pitch]] of angles.entries()){
      const a=yaw*Math.PI/180,b=pitch*Math.PI/180;
      cam.position.copyFrom(target).addInPlaceFromFloats(Math.sin(a)*Math.cos(b),Math.sin(b),Math.cos(a)*Math.cos(b));cam.setTarget(target);
      const neutral=await grab();
      if(!rigged){ref.push(neutral);continue;}
      let tick=.06;const stop=VoidLipSync.animate(actor,{duration:1,cues:[[0,'D'],[20,'F'],[40,'C']]},()=>tick);
      let changed=0,outsideDark=0,neutralDark=0,resetDiff=0;
      for(const time of [.06,.28,.48]){
       tick=time;const speech=await grab();let changedHere=0,marks=0;
       for(let j=0;j<speech.length;j+=4){
       const x=(j/4)%240,y=Math.floor(j/4/240);
        const delta=Math.max(...[0,1,2].map(k=>Math.abs(speech[j+k]-neutral[j+k])));
        if(delta>12)changedHere++;
        if(Math.max(speech[j],speech[j+1],speech[j+2])<35&&Math.max(neutral[j],neutral[j+1],neutral[j+2])>65&&(Math.abs(x-120)>r.half*1600+14||Math.abs(y-100)>32))marks++;
       }
       if(time===.06)frames.push(canvas.toDataURL('image/jpeg',.83).split(',')[1]);
       if(marks>outsideDark){
        const sample=ctx.createImageData(240,200);sample.data.set(speech);
        for(let j=0;j<speech.length;j+=4){
         const x=(j/4)%240,y=Math.floor(j/4/240);
         if(Math.max(speech[j],speech[j+1],speech[j+2])<35&&Math.max(neutral[j],neutral[j+1],neutral[j+2])>65&&(Math.abs(x-120)>r.half*1600+14||Math.abs(y-100)>32)){sample.data[j]=0;sample.data[j+1]=255;sample.data[j+2]=0;}
        }
        ctx.putImageData(sample,0,0);flagged[i]=snapshot.toDataURL('image/png').split(',')[1];
       }
       changed=Math.max(changed,changedHere);outsideDark=Math.max(outsideDark,marks);
      }
      stop();const closed=await grab();
      for(let j=0;j<closed.length;j+=4){
       if(Math.max(neutral[j],neutral[j+1],neutral[j+2])<35&&Math.max(ref[i][j],ref[i][j+1],ref[i][j+2])>65)neutralDark++;
       if(Math.max(...[0,1,2].map(k=>Math.abs(closed[j+k]-neutral[j+k])))>3)resetDiff++;
      }
      data.push({yaw,pitch,changed,outsideDark,neutralDark,resetDiff});
     }
     s.dispose();
    }
    engine.dispose();return {data,frames,flagged};
   },row);
   for(const [i,frame] of out.frames.entries())fs.writeFileSync(path.join(dir,row.id+'-'+i+'.jpg'),Buffer.from(frame,'base64'));
   for(const [i,frame] of out.flagged.entries())if(frame)fs.writeFileSync(path.join(dir,row.id+'-flag-'+i+'.png'),Buffer.from(frame,'base64'));
   results.push({id:row.id,angles:out.data});console.log(row.id,JSON.stringify(out.data.map(d=>[d.changed,d.outsideDark,d.neutralDark,d.resetDiff])));
  }catch(e){results.push({id:row.id,error:e.message});console.error(row.id,e.message);}
  finally{await page.close();fs.writeFileSync(path.join(dir,'angles.json'),JSON.stringify(results,null,2));}
 }
 }finally{await browser.close();}
 if(results.some(r=>r.error||r.angles.some(a=>a.outsideDark||a.neutralDark||a.resetDiff)||!r.angles.some(a=>a.changed)))process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1;});
