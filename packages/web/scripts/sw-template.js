// Offline service worker (hand-written, no workbox). scripts/postbuild-sw.mjs fills in the
// placeholders and writes the result to out/sw.js after every production build:
//   __VERSION__   the Next build id; caches are named per build and old ones are deleted
//   __BASE__      the base path ('/horoscope' on GitHub Pages, '' for a root deploy)
//   __PRECACHE__  the app shell: every exported page, its JS/CSS/fonts and RSC payloads,
//                 swe.wasm, the tzdata index and the places manifest
// Zone files (tzdata/<zone>.json) and place shards (places/s|g/*.json) are cached on first
// use in a runtime cache, so only what this visitor needed is stored.
/* global self, caches, fetch, URL */
const VERSION = '__VERSION__';
const BASE = '__BASE__';
const PRECACHE = /** @type {string[]} */ (JSON.parse('__PRECACHE__'));
const PRE = `jyotir-pre-${VERSION}`;
const RUNTIME = `jyotir-rt-${VERSION}`;
const RUNTIME_RE = new RegExp(`^${BASE}/(tzdata/.+\\.json|places/.+\\.json)$`);

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(PRE)
      .then((c) => c.addAll(PRECACHE))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith('jyotir-') && k !== PRE && k !== RUNTIME)
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

/** Network first (fresh pages after a deploy), the cached page when offline. */
async function page(request) {
  try {
    return await fetch(request);
  } catch (err) {
    const url = new URL(request.url);
    const cache = await caches.open(PRE);
    const hit =
      (await cache.match(url.pathname)) ??
      (await cache.match(url.pathname.endsWith('/') ? url.pathname : `${url.pathname}/`));
    if (hit) return hit;
    const notFound = await cache.match(`${BASE}/404.html`);
    if (notFound) return notFound;
    throw err;
  }
}

/** Cache first; on a miss fetch, and keep a copy when `keep` names a cache. */
async function asset(request, keep) {
  const hit = await caches.match(request, { ignoreSearch: true });
  if (hit) return hit;
  const res = await fetch(request);
  if (keep && res.ok) {
    const cache = await caches.open(keep);
    await cache.put(request, res.clone());
  }
  return res;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith(`${BASE}/`)) return;
  if (url.pathname === `${BASE}/sw.js`) return;
  if (request.mode === 'navigate') {
    event.respondWith(page(request));
    return;
  }
  event.respondWith(asset(request, RUNTIME_RE.test(url.pathname) ? RUNTIME : undefined));
});

// Exposed for tests: which build this worker serves.
self.addEventListener('message', (event) => {
  if (event.data === 'version' && event.source) event.source.postMessage({ version: VERSION });
});
