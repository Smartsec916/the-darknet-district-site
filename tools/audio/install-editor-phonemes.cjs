/* Install the pinned phonetic-only Rhubarb WebAssembly distribution into the
 * editor build. Only the model and runtime are extracted, never the upstream UI. */
const fs=require('node:fs/promises'),path=require('node:path'),crypto=require('node:crypto');
const source='https://raw.githubusercontent.com/dougalder/lip-sync-generator/7c80cd05f4d839d4a047e6540d1ed5d9dccc7f66/';
const expected='ac253c0ed9d1a9a34dc0bf4217807f9e02697f28c1020f8f4bb8d33f77fad437';
const retryableStatus=new Set([408,429,500,502,503,504]);
async function download(name,{fetcher=fetch,wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))}={}){
 for(let attempt=1;attempt<=3;attempt++){
  let response,failure;
  try{
   response=await fetcher(source+name,{signal:AbortSignal.timeout(90000)});
   if(response.ok)return Buffer.from(await response.arrayBuffer());
  }catch(error){failure=error;}
  if(response&&!response.ok){
   failure=Error('Editor recognizer download '+response.status+' ('+name+')');
   if(response.body)await response.body.cancel().catch(()=>{});
   if(!retryableStatus.has(response.status))throw failure;
  }
  if(attempt===3)throw failure;
  await wait(1000*2**(attempt-1));
 }
}
async function install(out,input){
 const html=input?await fs.readFile(input):await download('lip-sync-generator.html');
 if(crypto.createHash('sha256').update(html).digest('hex')!==expected)throw Error('Editor recognizer checksum mismatch');
 const payload=JSON.parse(html.toString().match(/window\.RHUBARB_PAYLOAD=(.*?);?<\/script>/)[1]);
 await fs.mkdir(out,{recursive:true});
 for(const [file,data] of [['engine.js',payload.glue],['engine.wasm.gz',Buffer.from(payload.wasmGz,'base64')],['acoustic.gz',Buffer.from(payload.dataGz,'base64')]])await fs.writeFile(path.join(out,file),data);
 for(const name of ['NOTICE','LICENSE','THIRD-PARTY-NOTICES.md'])await fs.writeFile(path.join(out,name),await download(name));
}
module.exports={install,download};
if(require.main===module)install(process.argv[2],process.argv[3]).catch(e=>{console.error(e);process.exitCode=1;});
