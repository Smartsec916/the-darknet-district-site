/* Install the pinned phonetic-only Rhubarb WebAssembly distribution into the
 * editor build. Only the model and runtime are extracted, never the upstream UI. */
const fs=require('node:fs/promises'),path=require('node:path'),crypto=require('node:crypto');
const source='https://raw.githubusercontent.com/dougalder/lip-sync-generator/7c80cd05f4d839d4a047e6540d1ed5d9dccc7f66/';
const expected='ac253c0ed9d1a9a34dc0bf4217807f9e02697f28c1020f8f4bb8d33f77fad437';
async function download(name){const response=await fetch(source+name,{signal:AbortSignal.timeout(90000)});if(!response.ok)throw Error('Editor recognizer download '+response.status);return Buffer.from(await response.arrayBuffer());}
async function install(out,input){
 const html=input?await fs.readFile(input):await download('lip-sync-generator.html');
 if(crypto.createHash('sha256').update(html).digest('hex')!==expected)throw Error('Editor recognizer checksum mismatch');
 const payload=JSON.parse(html.toString().match(/window\.RHUBARB_PAYLOAD=(.*?);?<\/script>/)[1]);
 await fs.mkdir(out,{recursive:true});
 for(const [file,data] of [['engine.js',payload.glue],['engine.wasm.gz',Buffer.from(payload.wasmGz,'base64')],['acoustic.gz',Buffer.from(payload.dataGz,'base64')]])await fs.writeFile(path.join(out,file),data);
 for(const name of ['NOTICE','LICENSE','THIRD-PARTY-NOTICES.md'])await fs.writeFile(path.join(out,name),await download(name));
}
module.exports={install};
if(require.main===module)install(process.argv[2],process.argv[3]).catch(e=>{console.error(e);process.exitCode=1;});
