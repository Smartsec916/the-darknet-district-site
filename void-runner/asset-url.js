import './asset-endpoint.js';

const { localOrigin, assetOrigin, key } = globalThis.DarknetAssetEndpoint;
const repoRoot = new URL('../', import.meta.url);
let manifest;

export async function assetUrl(source, base = document.baseURI) {
  const url = new URL(source, base);
  if (url.origin !== repoRoot.origin || !url.pathname.startsWith(repoRoot.pathname)) return source;
  const file = url.pathname.slice(repoRoot.pathname.length);
  manifest ||= fetch(new URL('./asset-manifest.json', import.meta.url))
    .then(response => response.ok ? response.json() : {})
    .catch(() => ({}));
  const entry = (await manifest)[file];
  if (!entry || !key.test(entry.key)) return source;
  if (location.origin !== localOrigin) return new URL(entry.key, assetOrigin).href;
  const local = await fetch(url, {
    method: 'HEAD', cache: 'no-cache', headers: { 'X-Darknet-Asset-Probe': '1' },
  }).catch(() => null);
  const available = local?.headers.get('X-Darknet-Asset-Local') ?? (local?.ok ? '1' : '0');
  return available === '1' ? source : new URL(entry.key, assetOrigin).href;
}
