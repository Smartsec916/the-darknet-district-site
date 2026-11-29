const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { publishable } = require('./build-pages.cjs');

const root = path.resolve(__dirname, '../..');
const manifestPath = path.join(root, 'void-runner/asset-manifest.json');
const bucket = 'darknet-district-assets';
const threshold = 256 * 1024;
const cacheControl = 'public, max-age=31536000, immutable';
const contentTypes = {
  '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg', '.glb': 'model/gltf-binary', '.ktx2': 'image/ktx2',
  '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.mp3': 'audio/mpeg',
};

function sha256(bytes) {
  return createHash('sha256').update(bytes).digest('hex');
}

async function main(args) {
  const paths = [...new Set(args.filter(arg => arg !== '--dry-run'))].sort();
  const dryRun = args.includes('--dry-run');
  if (!paths.length) throw Error('Usage: node tools/assets/r2-sync.cjs [--dry-run] <reviewed asset paths...>');

  const account = process.env.CLOUDFLARE_ACCOUNT_ID;
  const token = process.env.CLOUDFLARE_API_TOKEN;
  if (!dryRun) {
    for (const [name, value] of Object.entries({ CLOUDFLARE_ACCOUNT_ID: account, CLOUDFLARE_API_TOKEN: token })) {
      if (!value?.trim()) throw Error(name);
    }
    if (!/^[0-9a-f]{32}$/i.test(account)) throw Error('Invalid Cloudflare account ID');
  }

  const manifest = fs.existsSync(manifestPath) ? JSON.parse(fs.readFileSync(manifestPath, 'utf8')) : {};
  const candidates = paths.map(file => {
    const contentType = contentTypes[path.extname(file).toLowerCase()];
    if (!/^(?:void-runner\/(?:assets|art)|blackout-protocol\/assets|attached_assets)\/[a-z0-9_./-]+$/i.test(file) ||
        path.posix.normalize(file) !== file || !publishable(file) || !contentType ||
        /(?:^|\/)(?:crowd|apartment-library|[^/]*(?:sleeping.?pod|music|riffusion)[^/]*)(?:\/|$)/i.test(file)) {
      throw Error('Asset outside migration scope: ' + file);
    }
    const local = path.join(root, file);
    const stat = fs.lstatSync(local);
    if (!stat.isFile() || fs.realpathSync(local) !== local) throw Error('Expected a regular repo file: ' + file);
    if (stat.size <= threshold) throw Error('Asset must exceed 256 KiB: ' + file);
    return { file, local, contentType };
  });

  for (const { file, local, contentType } of candidates) {
    const bytes = fs.readFileSync(local);
    const hash = sha256(bytes);
    const key = 'sha256/' + hash + '/' + path.posix.basename(file);
    if (!dryRun) {
      const url = 'https://api.cloudflare.com/client/v4/accounts/' + account + '/r2/buckets/' + bucket + '/objects/' + key;
      const headers = { Authorization: 'Bearer ' + token };
      const existing = await fetch(url, { headers, signal: AbortSignal.timeout(120_000) });
      if (existing.ok) {
        if (sha256(Buffer.from(await existing.arrayBuffer())) !== hash) {
          throw Error('Existing content does not match its key: ' + file);
        }
      } else {
        await existing.body?.cancel();
        if (existing.status !== 404) throw Error('R2 lookup returned HTTP ' + existing.status + ' for ' + file);
        const upload = await fetch(url, {
          method: 'PUT', body: bytes, signal: AbortSignal.timeout(120_000),
          headers: { ...headers, 'Content-Type': contentType, 'Cache-Control': cacheControl },
        });
        if (!upload.ok || !(await upload.json()).success) {
          throw Error('R2 upload failed (HTTP ' + upload.status + ') for ' + file);
        }
      }
    }
    manifest[file] = { key, size: bytes.length, sha256: hash };
    console.log(file + ' (' + bytes.length + ' bytes) → ' + key);
  }

  if (!dryRun) {
    const sorted = Object.fromEntries(Object.entries(manifest).sort(([a], [b]) => a.localeCompare(b, 'en')));
    const next = manifestPath + '.tmp';
    fs.writeFileSync(next, JSON.stringify(sorted, null, 2) + '\n');
    fs.renameSync(next, manifestPath);
  }
}

main(process.argv.slice(2)).catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
