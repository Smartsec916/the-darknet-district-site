const fs=require('node:fs/promises'),path=require('node:path'),crypto=require('node:crypto');
const name='hardwired-ike.vrpak',file='void-runner/assets/models/crowd/'+name;
const hash=data=>crypto.createHash('sha256').update(data).digest('hex');
async function publish(){
 const manifest=JSON.parse(await fs.readFile('_site/void-runner/asset-manifest.json','utf8')),entry=manifest[file];
 const data=await fs.readFile(path.join(process.env.HARDWIRED_R2_STAGE,name));
 const digest=hash(data);
 if(data.toString('ascii',0,4)!=='VRPE'||entry?.size!==data.length||entry.sha256!==digest||entry.key!=='sha256/'+digest+'/'+name)throw Error('Invalid sealed model or manifest entry');
 const endpoint='https://assets.thedarknetdistrict.com/'+entry.key;
 const api='https://api.cloudflare.com/client/v4/accounts/'+process.env.CLOUDFLARE_ACCOUNT_ID+'/r2/buckets/darknet-district-assets/objects/'+entry.key;
 const auth={Authorization:'Bearer '+process.env.CLOUDFLARE_API_TOKEN};
 const options={redirect:'error',signal:AbortSignal.timeout(120000)};
 if(!process.env.CLOUDFLARE_API_TOKEN)throw Error('Configure CLOUDFLARE_API_TOKEN with object write access to darknet-district-assets');
 const lookup=await fetch(api,{...options,headers:auth});await lookup.body?.cancel();
 if(lookup.status===404){
  const put=await fetch(api,{...options,method:'PUT',headers:{...auth,'Content-Type':'application/octet-stream','Cache-Control':'public, max-age=31536000, immutable'},body:data});
  if(!put.ok||!(await put.json()).success)throw Error('R2 upload failed: HTTP '+put.status);
 }else if(!lookup.ok)throw Error('R2 lookup failed: HTTP '+lookup.status);
 const publicFile=await fetch(endpoint,{...options,headers:{Origin:'https://thedarknetdistrict.com'}});
 const cors=publicFile.headers.get('access-control-allow-origin');
 if(!publicFile.ok||!['*','https://thedarknetdistrict.com'].includes(cors)||hash(Buffer.from(await publicFile.arrayBuffer()))!==digest)throw Error('Public R2 asset or CORS check failed');
 console.log('Verified '+data.length+' sealed bytes on Cloudflare R2');
}
publish().catch(e=>{console.error(e.message);process.exitCode=1});
