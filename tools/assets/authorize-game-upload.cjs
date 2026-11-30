const crypto = require('node:crypto');
const {publicType,validateEntry} = require('./game-asset-policy.cjs');
const cache = 'public, max-age=31536000, immutable';
const endpoint = 'https://f6b962732d2379b5b834f178f583b9d2.r2.cloudflarestorage.com';
async function authorize({file,entry,md5,publicKey}) {
  const type = publicType(file);
  validateEntry(file,entry);
  if (!/^[A-Za-z0-9+/]{22}==$/.test(md5)) throw Error('Invalid content digest');
  const recipient = crypto.createPublicKey(publicKey);
  if (recipient.asymmetricKeyType !== 'rsa' || recipient.asymmetricKeyDetails.modulusLength !== 2048) throw Error('Invalid recipient');
  const {S3Client,HeadObjectCommand,PutObjectCommand} = require('@aws-sdk/client-s3');
  const {getSignedUrl} = require('@aws-sdk/s3-request-presigner');
  const s3 = new S3Client({endpoint,region:'auto',forcePathStyle:true,requestChecksumCalculation:'WHEN_REQUIRED'});
  const object = {Bucket:'darknet-district-assets',Key:entry.key};
  try {
    await s3.send(new HeadObjectCommand(object));
    return {exists:true};
  } catch (error) { if (error.$metadata?.httpStatusCode !== 404) throw error; }
  const headers = {'content-type':type,'cache-control':cache,'content-md5':md5,'if-none-match':'*','content-length':String(entry.size)};
  const command = new PutObjectCommand({...object,ContentType:type,CacheControl:cache,ContentMD5:md5,IfNoneMatch:'*',ContentLength:entry.size});
  const url = new URL(await getSignedUrl(s3,command,{expiresIn:900,signableHeaders:new Set(Object.keys(headers))}));
  return wrap({url:url.href,headers},recipient);
}
function wrap(ticket,recipient) {
  const key=crypto.randomBytes(32), iv=crypto.randomBytes(12);
  const cipher=crypto.createCipheriv('aes-256-gcm',key,iv);
  const encrypted=Buffer.concat([iv,cipher.update(JSON.stringify(ticket),'utf8'),cipher.final(),cipher.getAuthTag()]);
  return {key:crypto.publicEncrypt({key:recipient,oaepHash:'sha256'},key).toString('base64'),data:encrypted.toString('base64')};
}
module.exports = {authorize,endpoint,wrap};
if (require.main === module) authorize(JSON.parse(process.env.DESCRIPTOR)).then(result=>{
  console.log('R2_UPLOAD_TICKET '+Buffer.from(JSON.stringify(result)).toString('base64'));
}).catch(error=>{console.error(error.name+': upload authorization failed');process.exitCode=1;});
