const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME||undefined});
 try{
  const page=await browser.newPage({viewport:{width:1200,height:850}});
  await page.setContent('<style>body{margin:0;background:#0a0c12;display:grid;grid-template-columns:repeat(3,400px)}canvas{display:block}</style>');
  for(const script of ['warflying-board','ad-screens-data','ad-screens'])await page.addScriptTag({path:'void-runner/'+script+'.js'});
  const result=await page.evaluate(()=>{
   const ids=['food-null-energy','cyber-cybereyes-4k','corporate-freedom-plus','food-corporate-cola','tech-privacy-pro','corporate-trustcorp'];
   const D=VoidAdData,S=VoidAdScreens,frames=[];
   for(const tall of [false,true])for(const id of ids){
    const s=D.slide({type:'ad',ad:D.ADS.find(a=>a.id===id)});
    const c=document.createElement('canvas'),w=c.width=tall?200:400,h=c.height=tall?360:232,g=c.getContext('2d');
    const shot=(slide,t=3)=>{S.paint(g,w,h,slide,{t,slideT:t,i:0,p:.91,lineT:t});return c.toDataURL();};
    const other=shot({...s,id:'test'});
    const edit={...s,title:'New brand'};
    if(shot(edit)!==shot({...edit,id:'test'}))throw Error('Artwork leaked to studio edit '+id);
    if(shot(s)===other)throw Error('Missing artwork '+id);
    frames.push({s,g,w,h});document.body.append(c);
   }
   let t0=performance.now();
   for(let i=0;i<40;i++)for(const {s,g,w,h} of frames)S.paint(g,w,h,s,{t:i/10,slideT:i/10,i:0,p:i/40,lineT:i/10});
   const ms=(performance.now()-t0)/(40*frames.length);
   for(const {s,g,w,h} of frames)S.paint(g,w,h,s,{t:3,slideT:3,i:0,p:1,lineT:3});
   document.body.style.gridTemplateColumns='repeat(6,200px)';
   for(const {g,w} of frames)if(w===400)g.canvas.style.gridColumn='span 2';
   return {count:frames.length,ms};
  });
  assert.equal(result.count,12);console.log(result);
  if(process.env.OUT)await page.screenshot({path:process.env.OUT+'/product-screens.png'});
  await page.addScriptTag({path:'void-runner/vendor/babylon-8.26.0.js'});
  const travel=await page.evaluate(()=>{
   const B=BABYLON,engine=new B.NullEngine(),samples=[];
   for(const quality of ['low','medium','high']){
    const scene=new B.Scene(engine),parent=new B.TransformNode('stairs',scene);
    parent.position.y=-4.3;parent.computeWorldMatrix(true);
    const ads=VoidAdScreens.quay({B,scene,parent,quality,quarter:'lowquay'});
    const faces=ads.meshes.filter(m=>m.material?.emissiveTexture);
    const frame=ads.meshes.find(m=>m.material?.name==='adq-adscreen-case');
    const bottom=m=>m.getBoundingInfo().boundingBox.minimumWorld.y;
    for(const y of [0,-4.3,-8.6,0]){
     parent.position.y=y;parent.computeWorldMatrix(true);
     for(const m of ads.meshes)m.computeWorldMatrix(true);
     const front=Math.min(...faces.map(bottom));
     samples.push([front-y,front-bottom(frame)]);
    }
    ads.dispose();scene.dispose();
   }
   engine.dispose();return samples;
  });
  for(const [height,lip] of travel){
   assert.ok(Math.abs(height-15.85)<.01,'picture follows the street');
   assert.ok(Math.abs(lip-.35)<.01,'frame stays aligned to the picture');
  }
  console.log('Aligned screen and casing',travel.length,'samples');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
