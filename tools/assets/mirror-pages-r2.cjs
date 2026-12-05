// Mirror a deployed Pages artifact, including the exact sealed bytes used by its loader.
const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');

const bucket = 'darknet-district-assets';
const origin = 'https://assets.thedarknetdistrict.com';
const mime = {
  html:'text/html', css:'text/css', js:'text/javascript', mjs:'text/javascript', json:'application/json',
  webmanifest:'application/manifest+json', wasm:'application/wasm', png:'image/png', webp:'image/webp',
  gif:'image/gif', avif:'image/avif', m4a:'audio/mp4', flac:'audio/flac',
  jpg:'image/jpeg', jpeg:'image/jpeg', svg:'image/svg+xml', ico:'image/x-icon', ogg:'audio/ogg',
  mp3:'audio/mpeg', wav:'audio/wav', mp4:'video/mp4', webm:'video/webm', glb:'model/gltf-binary',
  gltf:'model/gltf+json', vrpak:'application/octet-stream', vrtex:'application/octet-stream',
  bin:'application/octet-stream', ktx2:'image/ktx2', woff:'font/woff', woff2:'font/woff2',
  ttf:'font/ttf', pdf:'application/pdf', xml:'application/xml'
};
const digest = data => crypto.createHash('sha256').update(data).digest('hex');
const encode = key => key.split('/').map(encodeURIComponent).join('/');
function assetType(name) {
  if (name === 'robots.txt') return 'text/plain';
  if (/^(?:package(?:-lock)?|firebase|tsconfig|firestore\.indexes)\.json$/.test(path.posix.basename(name))) return;
  return mime[path.posix.extname(name).slice(1).toLowerCase()];
}
async function list(dir,prefix='') {
  const entries = [];
  for(const e of await fs.readdir(path.join(dir,prefix),{withFileTypes:true})) {
    if(e.name.startsWith('.') || e.name.startsWith('_')) continue;
    const name = path.posix.join(prefix,e.name);
    if(e.isDirectory()) entries.push(...await list(dir,name));
    else if(e.isFile() && assetType(name)) entries.push(name);
    else if(e.isSymbolicLink()) throw Error('Unexpected link in Pages artifact: '+name);
  }
  return entries.sort();
}
async function request(url, options={}) {
  for(let attempt=0; ; attempt++) {
    try {
      const r=await fetch(url,{...options,redirect:'error',signal:AbortSignal.timeout(120000)});
      if((r.status!==429 && r.status<500) || attempt===4) return r;
      const delay = Math.min(30, Number(r.headers.get('retry-after')) || 2**attempt);
      await r.body?.cancel();
      await new Promise(resolve=>setTimeout(resolve,delay*1000));
    } catch(e) {
      if(attempt===4) throw e;
      await new Promise(resolve=>setTimeout(resolve,1000*2**attempt));
    }
  }
}
async function main(dir,release) {
  const {CLOUDFLARE_ACCOUNT_ID: account, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY} = process.env;
  if(!/^[a-f0-9]{32}$/i.test(account||'') || !AWS_ACCESS_KEY_ID || !AWS_SECRET_ACCESS_KEY) throw Error('Missing R2 account or bucket credentials.');
  if(!/^\d+-\d+$/.test(release)) throw Error('Expected Pages run and attempt.');
  const {S3Client, HeadObjectCommand, PutObjectCommand} = require('@aws-sdk/client-s3');
  const client = new S3Client({
    endpoint: 'https://' + account + '.r2.cloudflarestorage.com',
    region: 'auto', forcePathStyle: true, requestChecksumCalculation: 'WHEN_REQUIRED',
    maxAttempts: 5, credentials: {accessKeyId: AWS_ACCESS_KEY_ID, secretAccessKey: AWS_SECRET_ACCESS_KEY}
  });
  async function ready(key, type) {
    try {
      const metadata = await client.send(new HeadObjectCommand({Bucket: bucket, Key: key}));
      // HTML must retain its bytes even when it contains a mailto link.
      return type !== 'text/html' || (metadata.CacheControl || '').split(',').some(value => value.trim().toLowerCase() === 'no-transform');
    } catch (error) {
      if (error.$metadata?.httpStatusCode === 404) return false;
      throw error;
    }
  }
  async function put(key,bytes,type) {
    const policy = 'public, max-age=31536000, immutable' + (type === 'text/html' ? ', no-transform' : '');
    await client.send(new PutObjectCommand({Bucket: bucket, Key: key, Body: bytes,
      ContentType: type, CacheControl: policy}));
  }
  async function verify(key,hash,size) {
    const r=await request(origin+'/'+encode(key));
    if(!r.ok) throw Error('Public verification HTTP '+r.status+' '+key);
    const bytes=Buffer.from(await r.arrayBuffer());
    if(bytes.length!==size||digest(bytes)!==hash) throw Error('Integrity mismatch '+key);
  }
  const files=await list(dir), entries={}, uploads=new Map();
  // Files already offloaded from Pages must still be present in this release inventory.
  const existingFile=path.join(dir,'void-runner/asset-manifest.json');
  let remote={};
  try {remote=JSON.parse(await fs.readFile(existingFile,'utf8'));} catch(e){if(e.code!=='ENOENT')throw e;}
  for(const [file,v] of Object.entries(remote)) {
    if(!/^[a-f0-9]{64}$/.test(v.sha256)||!v.key.startsWith('sha256/'+v.sha256+'/')||!Number.isSafeInteger(v.size))throw Error('Invalid remote entry '+file);
    await verify(v.key,v.sha256,v.size);entries[file]=v;
  }
  let cursor=0,uploaded=0;
  async function copy() {
    while(cursor<files.length) {
      const name=files[cursor++], bytes=await fs.readFile(path.join(dir,name));
      if(/\.(?:vrpak|vrtex)$/i.test(name) && (bytes.length<32||bytes.toString('ascii',0,4)!=='VRPE'))throw Error('Refusing unsealed pack '+name);
      const sha256=digest(bytes), key='sha256/'+sha256+'/'+path.posix.basename(name), size=bytes.length;
      if(!uploads.has(key))uploads.set(key,(async()=>{
        // Authenticated lookup avoids caching a public 404 before a new object is written.
        const type = assetType(name);
        if(!await ready(key,type)){await put(key,bytes,type);uploaded++;}
        await verify(key,sha256,size);
      })());
      await uploads.get(key);entries[name]={key,size,sha256};
    }
  }
  await Promise.all(Array.from({length:5},copy));
  const ordered=Object.fromEntries(Object.keys(entries).sort().map(name=>[name,entries[name]]));
  const data=Buffer.from(JSON.stringify({release,assets:ordered})+'\n'), key='releases/'+release+'/browser-assets.json';
  await put(key,data,'application/json');await verify(key,digest(data),data.length);
  console.log(Object.keys(ordered).length+' paths verified, '+uploaded+' objects written. '+origin+'/'+key);
}
if(require.main===module)main(process.argv[2],process.argv[3]).catch(e=>{console.error(e.message);process.exitCode=1;});
module.exports={list,assetType};
