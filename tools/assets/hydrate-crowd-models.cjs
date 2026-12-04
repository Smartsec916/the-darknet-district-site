'use strict';
const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');
const manifest = require('../../void-runner/asset-manifest.json');
const {assetOrigin, validateEntry} = require('./game-asset-policy.cjs');

function matches(bytes, entry) {
  return bytes.length === entry.size && crypto.createHash('sha256').update(bytes).digest('hex') === entry.sha256;
}

// Asset-level tests and the clip index inspect the same GLBs the game downloads.
async function hydrate() {
  for (const [file, entry] of Object.entries(manifest)) {
    if (!/^void-runner\/assets\/models\/crowd\/[a-z0-9-]+\.glb$/.test(file)) continue;
    validateEntry(file, entry);
    const target = path.resolve(__dirname, '../..', file);
    try {
      if (matches(await fs.readFile(target), entry)) continue;
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
    const response = await fetch(assetOrigin + '/' + entry.key, {redirect: 'error', signal: AbortSignal.timeout(180000)});
    if (!response.ok) throw Error(file + ' returned HTTP ' + response.status);
    const bytes = Buffer.from(await response.arrayBuffer());
    if (!matches(bytes, entry)) throw Error('Incorrect asset bytes for ' + file);
    await fs.mkdir(path.dirname(target), {recursive: true});
    const temporary = target + '.' + crypto.randomUUID() + '.tmp';
    try {
      await fs.writeFile(temporary, bytes);
      await fs.rename(temporary, target);
    } finally {
      await fs.rm(temporary, {force: true});
    }
  }
}
hydrate().catch(error => {console.error(error.message);process.exitCode = 1;});
