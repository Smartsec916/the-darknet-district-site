const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {chromium}=require('playwright'),dir=path.resolve(__dirname,'..');
(async()=>{
 const server=http.createServer((req,res)=>{
  const uri=new URL(req.url,'http://localhost').pathname;
  if(uri==='/')return res.end('<html></html>');
  const file=path.resolve(dir,'.'+uri);if(!file.startsWith(dir+path.sep))return res.writeHead(404).end();
  fs.readFile(file,(err,bytes)=>{if(err)return res.writeHead(404).end();res.setHeader('content-type',/\.m?js$/.test(file)?'application/javascript':'application/octet-stream');res.end(bytes);});
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE});
  const page=await browser.newPage();await page.goto('http://127.0.0.1:'+server.address().port);
  const result=await page.evaluate(async()=>{
   const api=await import('/void-runner/dialogue-speech.mjs'),states=[];addEventListener('void-dialogue-speech',e=>states.push(e.detail.status));
   const manifest=await (await fetch('/void-runner/assets/audio/voice/extra/manifest.json')).json();
   const lines=Object.values(manifest.lines);
   const selected=[lines.find(l=>l.speaker==='milked-fish'&&l.with),lines.find(l=>l.speaker==='admin')];
   let decodes=0;const sequences=[];
   for(const line of selected){
    const buf=await (await fetch('/void-runner/assets/audio/voice/'+line.file)).arrayBuffer();
    const key=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',buf)),x=>x.toString(16).padStart(2,'0')).join('');
    const decode=()=>{decodes++;return new OfflineAudioContext(1,1,16000).decodeAudioData(buf.slice(0));};
    const first=api.ensure(key,decode),second=api.ensure(key,decode);
    if(first!==second)throw Error('Duplicate phoneme job');
    const sequence=await first;
    const fresh=await import('/void-runner/dialogue-speech.mjs?test='+key);
    if(await fresh.ensure(key,()=>{throw Error('cached clip was decoded again')})!==sequence)throw Error('Cache lost');
    sequences.push({speaker:line.speaker,length:sequence.length,shapes:new Set(sequence).size});
   }
   return {decodes,sequences,states};
  });
  assert.equal(result.decodes,2);for(const item of result.sequences){assert.ok(item.length>10);assert.ok(item.shapes>=3);}
  await page.addScriptTag({url:'/void-runner/imported-speech.js'});
  await page.addScriptTag({url:'/void-runner/voice-imports.js'});
  const imported=await page.evaluate(async()=>{
   const I=VoidVoiceImports,m=await (await fetch('/void-runner/assets/audio/voice/extra/manifest.json')).json();
   const line=Object.values(m.lines).find(l=>l.speaker==='admin'),audio=await(await fetch('/void-runner/assets/audio/voice/'+line.file)).blob();
   const rec=await I.prepare(new File([audio],'new-dialogue.ogg',{type:'audio/ogg'}));if(!rec.ok)throw Error(rec.why);
   await I.store(rec.hash,rec.type,rec.data,rec.duration);
   const ref={hash:rec.hash,type:rec.type,who:'admin',text:line.text};
   const files=I.recordings({ordinary:[ref],tree:{options:[{recording:ref}]},soundCues:[{hash:'a'.repeat(64)}]});
   let uploads=0;let sequence='';
   const request=async(path,body)=>{
    if(path==='developer/voice-clips')return {missing:[],missingPhonemes:uploads?[]:[rec.hash],speechVersion:'rhubarb-phonetic-1'};
    uploads++;sequence=body.speechTrack;return {stored:true};
   };
   await I.upload(request,files);await I.upload(request,files);
   const label=I.indicator(rec.hash);document.body.append(label);await new Promise(r=>setTimeout(r,30));
   let blocked=false;try{await I.upload(async()=>({missing:[]}),files);}catch(e){blocked=e.message.includes('cannot store');}
   return {files:files.length,uploads,shapes:new Set(sequence).size,label:label.textContent,blocked};
  });
  await page.addScriptTag({url:'/void-runner/cinematic-project.js'});
  const cinema=await page.evaluate(async()=>{
   const manifest=await(await fetch('/void-runner/assets/audio/voice/extra/manifest.json')).json();
   const original=Object.values(manifest.lines).find(l=>l.speaker==='milked-fish'&&l.with),dub=manifest.lines[original.with.id];
   window.VoidSoundStudio={mediaUrl:src=>'/void-runner/'+src};
   const project=VoidCinema.fresh(),c=VoidCinema.clip('Dialogue',0,3);project.actor='npc-fish';project.clips=[c];
   c.src='assets/audio/voice/'+original.file;await VoidVoiceImports.cinemaSpeech(c,project.actor);
   const primary=c.speech;const verdict=VoidCinema.validate(project);
   c.src='assets/audio/voice/'+dub.file;await VoidVoiceImports.cinemaSpeech(c,project.actor);
   return {verdict,original:primary.sequence.length,translation:c.speech.dub,translatedShapes:c.speech.sequence.length,changed:primary.hash!==c.speech.hash};
  });
  assert.ok(!cinema.verdict,cinema.verdict);assert.ok(cinema.original>10&&cinema.changed&&cinema.translation);assert.equal(cinema.translatedShapes,0);
  assert.deepEqual([imported.files,imported.uploads,imported.label,imported.blocked],[1,1,'Lip Sync Ready',true]);assert.ok(imported.shapes>=3);
  assert.ok(result.states.includes('Generating Lip Sync'));assert.ok(result.states.includes('Lip Sync Ready'));console.log(JSON.stringify(result));
 }finally{await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
