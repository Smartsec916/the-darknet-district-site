const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const {execFileSync} = require('node:child_process');
const {setTimeout:delay} = require('node:timers/promises');
const {publicType,verify,assetOrigin} = require('./game-asset-policy.cjs');
const {endpoint} = require('./authorize-game-upload.cjs');
const repo = 'Smartsec916/the-darknet-district-site';
const workflow = 'game-asset-upload.yml';
const manifestFile = path.resolve(__dirname,'../../void-runner/asset-manifest.json');

async function describe(source,file) {
  publicType(file);
  if (path.extname(source).toLowerCase() !== path.extname(file).toLowerCase()) throw Error('Use the browser export’s original file extension');
  const sha = crypto.createHash('sha256'), md5 = crypto.createHash('md5');
  let size=0;
  for await (const chunk of fs.createReadStream(source)) {sha.update(chunk);md5.update(chunk);size+=chunk.length;}
  if (!size) throw Error('Empty asset');
  const sha256=sha.digest('hex');
  return {file,entry:{key:'sha256/'+sha256+'/'+path.posix.basename(file),size,sha256},md5:md5.digest('base64')};
}
function githubToken() {
  if (process.env.GH_TOKEN || process.env.GITHUB_TOKEN) return process.env.GH_TOKEN || process.env.GITHUB_TOKEN;
  try {return execFileSync('gh',['auth','token','--hostname','github.com'],{encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim();} catch {}
  const credential=execFileSync('git',['credential','fill'],{
    input:'protocol=https\nhost=github.com\npath='+repo+'.git\n\n',encoding:'utf8',env:{...process.env,GIT_TERMINAL_PROMPT:'0',GCM_INTERACTIVE:'never'}
  });
  const token=credential.match(/^password=(.+)$/m)?.[1].trim();
  if(!token)throw Error('Sign in to GitHub with Actions write access');
  return token;
}
async function getTicket(descriptor) {
  const token=githubToken(), requestId=crypto.randomUUID();
  async function api(route,body) {
    const r=await fetch('https://api.github.com/repos/'+repo+'/actions/'+route,{
      headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json','Content-Type':'application/json'},
      method:body?'POST':'GET',body:body&&JSON.stringify(body),signal:AbortSignal.timeout(45000)
    });
    if(!r.ok)throw Error('GitHub Actions HTTP '+r.status+' for '+route);
    return r;
  }
  const pair=crypto.generateKeyPairSync('rsa',{modulusLength:2048});
  const publicKey=pair.publicKey.export({type:'spki',format:'pem'});
  await api('workflows/'+workflow+'/dispatches',{ref:'main',inputs:{request_id:requestId,descriptor:JSON.stringify({...descriptor,publicKey})}});
  let run;
  const until=Date.now()+15*60*1000;
  while(Date.now()<until){
    await delay(5000);
    if(run){run=await (await api('runs/'+run.id)).json();}
    else{
      const list=await (await api('workflows/'+workflow+'/runs?event=workflow_dispatch&branch=main&per_page=100')).json();
      run=list.workflow_runs.find(item=>item.display_title==='Game asset upload '+requestId);
    }
    if(run?.status==='completed')break;
  }
  if(run?.conclusion!=='success')throw Error('Upload authorization did not succeed: '+(run?.html_url||requestId));
  const {jobs}=await (await api('runs/'+run.id+'/jobs')).json();
  const job=jobs.find(item=>item.name==='authorize' && item.conclusion==='success');
  if(!job)throw Error('Authorization job missing');
  const logs=await (await api('jobs/'+job.id+'/logs')).text();
  const match=logs.match(/R2_UPLOAD_TICKET ([A-Za-z0-9+/=]+)/);
  if(!match)throw Error('Upload ticket missing');
  const envelope=JSON.parse(Buffer.from(match[1],'base64'));
  return envelope.exists?envelope:unwrap(envelope,pair.privateKey);
}
function unwrap(envelope,privateKey){
  const key=crypto.privateDecrypt({key:privateKey,oaepHash:'sha256'},Buffer.from(envelope.key,'base64'));
  const buf=Buffer.from(envelope.data,'base64'),decipher=crypto.createDecipheriv('aes-256-gcm',key,buf.subarray(0,12));
  decipher.setAuthTag(buf.subarray(-16));
  return JSON.parse(Buffer.concat([decipher.update(buf.subarray(12,-16)),decipher.final()]));
}
function register(file,entry,target=manifestFile) {
  // Serialize concurrent imports so one editor cannot drop another asset mapping.
  const lock=target+'.lock',tmp=target+'.'+crypto.randomUUID()+'.tmp';
  const fd=fs.openSync(lock,'wx');
  try{
    const manifest=JSON.parse(fs.readFileSync(target,'utf8'));
    const old=manifest[file];
    if(old && old.key===entry.key && old.size===entry.size && old.sha256===entry.sha256)return;
    manifest[file]=entry;
    fs.writeFileSync(tmp,JSON.stringify(manifest,null,2)+'\n');
    fs.renameSync(tmp,target);
  }finally{fs.closeSync(fd);fs.rmSync(tmp,{force:true});fs.unlinkSync(lock);}
}
async function publish(source,file,{ticket=getTicket,request=fetch,save=register,verifyOnly=false}={}) {
  const descriptor=await describe(source,file),{entry}=descriptor;
  if(!verifyOnly){
    const result=await ticket(descriptor);
    if(!result.exists){
      const url=new URL(result.url);
      if(url.origin!==endpoint || url.pathname!=='/darknet-district-assets/'+entry.key)throw Error('Unexpected R2 upload destination');
      const response=await request(url,{method:'PUT',headers:result.headers,body:fs.createReadStream(source),duplex:'half',redirect:'error',signal:AbortSignal.timeout(15*60*1000)});
      if(!response.ok && response.status!==412)throw Error('R2 upload failed: HTTP '+response.status);
    }
  }
  await verify(file,entry,request);
  save(file,entry);
  return assetOrigin+'/'+entry.key;
}
module.exports={describe,unwrap,register,publish};
if(require.main===module){
  const args=process.argv.slice(2),verifyOnly=args[0]==='--register-existing';
  if(verifyOnly)args.shift();
  if(args.length!==2){console.error('Usage: npm run asset:publish -- [--register-existing] <local public export> <logical game path>');process.exitCode=1;}
  else publish(...args,{verifyOnly}).then(url=>console.log('Verified and registered '+args[1]+'\n'+url)).catch(e=>{console.error(e.message);process.exitCode=1;});
}
