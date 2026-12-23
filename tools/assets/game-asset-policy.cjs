const path = require('node:path');
const { assetType } = require('./mirror-pages-r2.cjs');

const threshold = 1024 * 1024;
const game = /^(?:void-runner|blackout-protocol|corporate-zombies|hotel-headshots|metashift|underground-overdrive)\//;
const media = /\.(?:glb|gltf|bin|vrpak|vrtex|ktx2|png|jpe?g|webp|gif|avif|svg|mp3|ogg|wav|m4a|flac|mp4|webm|woff2?|ttf|wasm)$/i;
const cherryVoice = /^void-runner\/assets\/audio\/voice\/extra\/cherry\/cherry-[a-z0-9-]+\.mp3$/;
const sableSocialVoice = /^void-runner\/assets\/audio\/voice\/extra\/sable-social-[a-z]+-\d+\.ogg$/;
// Preserve the original 288 URLs for clients running the previous release.
const studioVoice = /^void-runner\/assets\/audio\/voice\/extra\/studio\/(\d+)\.mp3$/;
const futureVoice = /^void-runner\/assets\/audio\/voice\/extra\/future\/[ln]\d{3}\.mp3$/;
const stageVoice = file => futureVoice.test(file) || Number(studioVoice.exec(file)?.[1]) >= 288 || cherryVoice.test(file) || sableSocialVoice.test(file);
function isGameAsset(file) {
  return game.test(file) && media.test(file);
}
function publicType(file) {
  if (!isGameAsset(file) || !file.split('/').every(part => /^[a-z0-9][a-z0-9._-]*$/i.test(part)) ||
      /\.(?:vrpak|vrtex)$/i.test(file)) throw Error('Expected a public game asset path. Licensed packs use the private Pages build.');
  return assetType(file);
}
const site = 'https://thedarknetdistrict.com';
require('../../void-runner/asset-endpoint.js');
const {assetOrigin} = globalThis.DarknetAssetEndpoint;
function validateEntry(file, entry) {
  if (!entry || !/^[a-f0-9]{64}$/.test(entry.sha256) || !Number.isSafeInteger(entry.size) || entry.size < 1 ||
      entry.key !== 'sha256/'+entry.sha256+'/'+path.posix.basename(file) || !globalThis.DarknetAssetEndpoint.key.test(entry.key)) {
    throw Error('Invalid R2 entry for '+file);
  }
}
async function verify(file, entry, request = fetch) {
  validateEntry(file, entry);
  const response = await request(assetOrigin+'/'+entry.key, {
    headers: {Origin:site}, redirect:'error', signal:AbortSignal.timeout(180000)
  });
  if (!response.ok || ![site,'*'].includes(response.headers.get('access-control-allow-origin'))) throw Error('Public R2 download or CORS failed for '+file+' ('+response.status+')');
  const hash = require('node:crypto').createHash('sha256');
  let bytes = 0, prefix=Buffer.alloc(0);
  for await (const chunk of response.body) {
    if(prefix.length<4)prefix=Buffer.concat([prefix,chunk.subarray(0,4-prefix.length)]);
    bytes += chunk.length; hash.update(chunk);
  }
  if(/\.(vrpak|vrtex)$/i.test(file) && prefix.toString('ascii')!=='VRPE')throw Error('Expected sealed release bytes for '+file);
  if (bytes !== entry.size || hash.digest('hex') !== entry.sha256) throw Error('Public R2 bytes differ for '+file);
}
module.exports = {threshold,isGameAsset,publicType,validateEntry,verify,assetOrigin,cherryVoice,stageVoice};
