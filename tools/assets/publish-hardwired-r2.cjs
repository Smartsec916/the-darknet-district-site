const execFile = require('node:util').promisify(require('node:child_process').execFile);
const crypto = require('node:crypto');
const fs = require('node:fs/promises');
const path = require('node:path');


const {stageVoice,publicType,verify} = require('./game-asset-policy.cjs');
const hash = data => crypto.createHash('sha256').update(data).digest('hex');

async function publish() {
  const { CLOUDFLARE_ACCOUNT_ID: account, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, HARDWIRED_R2_STAGE } = process.env;
  if (!/^[a-f0-9]{32}$/.test(account || '') || !AWS_ACCESS_KEY_ID || !AWS_SECRET_ACCESS_KEY) {
    throw Error('Configure the R2 account and both bucket-scoped Actions secrets');
  }
  const manifest = JSON.parse(await fs.readFile('_site/void-runner/asset-manifest.json', 'utf8'));
  const mapped=require('../../void-runner/asset-manifest.json');
  const pending=Object.entries(manifest).filter(([file])=>!Object.hasOwn(mapped,file));
  async function worker(){for(const [file,entry] of queue){
    if(!stageVoice(file) && !/^void-runner\/(?:[a-z0-9_-]+\/)*[a-z0-9_.-]+\.(?:vrpak|vrtex)$/i.test(file))throw Error('Unexpected staged pack path: '+file);
    await publishFile(file,entry);
  }}
  const queue=pending.values();
  await Promise.all(Array.from({length:4},worker));
  for(const entry of require('./district-depth-r2.cjs').entries()){
    await publishFile(entry.file,entry,entry.mime);
  }
  async function publishFile(file,entry,publicMime){
  const name=path.posix.basename(file),staged = path.join(HARDWIRED_R2_STAGE, file);
  const data = await fs.readFile(staged);
  const digest = hash(data);
  const voice=stageVoice(file);
  if ((!publicMime && !voice && data.toString('ascii', 0, 4) !== 'VRPE') || entry?.size !== data.length ||
      entry.sha256 !== digest || entry.key !== 'sha256/' + digest + '/' + name) {
    throw Error('Invalid sealed model or manifest entry');
  }

  const args = ['--endpoint-url', 'https://' + account + '.r2.cloudflarestorage.com',
    '--region', 'auto', '--no-cli-pager', 's3api'];
  const object = ['--bucket', 'darknet-district-assets', '--key', entry.key];
  const options = { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] };
  try {
    await execFile('aws', [...args, 'head-object', ...object], options);
  } catch (error) {
    if (!/\(404\)|\(NoSuchKey\)|\(NotFound\)/.test(error.stderr || '')) throw error;
    await execFile('aws', [...args, 'put-object', ...object, '--body', staged,
      '--content-type', publicMime || (voice ? publicType(file) : 'application/octet-stream'), '--cache-control', 'public, max-age=31536000, immutable'], options);
  }

  await verify(file,entry);
  console.log('Verified '+file+' on Cloudflare R2');
  }
}

publish().catch(error => { console.error(error.message); process.exitCode = 1; });
