const testOrigin = 'https://pub-46c9dda9d03441d394fbd73e9140f14d.r2.dev';
const repoRoot = new URL('../', import.meta.url);
let manifest;

export async function assetUrl(source, base = document.baseURI) {
  if (location.origin !== 'http://127.0.0.1:5187') return source;
  const url = new URL(source, base);
  if (url.origin !== repoRoot.origin || !url.pathname.startsWith(repoRoot.pathname)) return source;
  const file = url.pathname.slice(repoRoot.pathname.length);
  manifest ||= fetch(new URL('./asset-manifest.json', import.meta.url))
    .then(response => response.ok ? response.json() : {})
    .catch(() => ({}));
  const entry = (await manifest)[file];
  if (!entry || !/^sha256\/[a-f0-9]{64}\/[a-z0-9_.-]+$/i.test(entry.key)) return source;
  const local = await fetch(url, { method: 'HEAD', cache: 'no-cache' }).catch(() => null);
  return local?.ok ? source : new URL(entry.key, testOrigin).href;
}
