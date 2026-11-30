const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
require('../void-runner/asset-endpoint.js');

const root = path.resolve(__dirname, '..');
const manifest = require('../void-runner/asset-manifest.json');

function assetSize(file) {
  return fs.statSync(file, { throwIfNoEntry: false })?.size ?? manifest[path.relative(root, file).split(path.sep).join('/')]?.size;
}

async function readAsset(file) {
  if (fs.existsSync(file)) return fs.readFileSync(file);
  const relative = path.relative(root, file).split(path.sep).join('/');
  const entry = manifest[relative];
  const { assetOrigin, key } = globalThis.DarknetAssetEndpoint;
  assert.ok(entry && key.test(entry.key), 'Missing asset fixture: ' + relative);
  const response = await fetch(new URL(entry.key, assetOrigin), { signal: AbortSignal.timeout(30000) });
  assert.ok(response.ok, relative + ' HTTP ' + response.status);
  const bytes = Buffer.from(await response.arrayBuffer());
  assert.equal(bytes.length, entry.size, relative);
  assert.equal(createHash('sha256').update(bytes).digest('hex'), entry.sha256, relative);
  return bytes;
}

module.exports = { assetSize, readAsset };
