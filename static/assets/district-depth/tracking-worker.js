// Only local image bitmaps enter this worker. Return position, never the video.
let detector;
self.onmessage=async({data})=>{
 const {bitmap,time}=data;
 try{
  if(!bitmap){
   const {FilesetResolver,FaceDetector}=await import('./vision_bundle.mjs');
   const directory=new URL('.',self.location.href).href.slice(0,-1);
   const files=await FilesetResolver.forVisionTasks(directory);
   const published=/* publish:depth */{};
   const wasm=files.wasmBinaryPath.split('/').pop();
   if(published[wasm])files.wasmBinaryPath=published[wasm];
   detector=await FaceDetector.createFromOptions(files,{
    baseOptions:{modelAssetPath:directory+'/face.tflite',delegate:'CPU'},
    minDetectionConfidence:.54,runningMode:'VIDEO'
   });
   self.postMessage({ready:true});
   return;
  }
  const box=detector.detectForVideo(bitmap,time).detections[0]?.boundingBox;
  const point=box?{u:box.originX+box.width/2,v:box.originY+box.height/2,w:box.width}:null;
  self.postMessage({point});
 }catch(error){
  self.postMessage({error:error.message});
 }finally{bitmap?.close()}
};
