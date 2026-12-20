// Lightweight network-first service worker for Chaea games.
// Online: always fetch fresh files from GitHub Pages (so updates show right away).
// HTML pages (index.html, piano/index.html, ...) bypass the browser HTTP cache with
// `cache: 'no-store'`, so a newly deployed version is never hidden behind a stale copy.
// Offline: fall back to the last saved copy.
const CACHE = 'chaea-games-v5';
const CORE = [
  './',
  './index.html',
  './wallet.js',
  './quiz/',
  './play/',
  './piano/',
  './piano/index.html',
  './play/room_bg.jpg',
  './play/doll_pink.png',
  './play/doll_sky.png',
  './play/doll_lav.png',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png'
];

function isHtmlRequest(req, url) {
  if (req.mode === 'navigate') return true;
  return url.pathname.endsWith('/') || /\.html?$/i.test(url.pathname);
}

function saveCopy(req, res) {
  if (res && res.ok) {
    const copy = res.clone();
    caches.open(CACHE).then((cache) => cache.put(req, copy)).catch(() => {});
  }
  return res;
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => Promise.all(CORE.map((url) => cache.add(url).catch(() => null))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // HTML: network-first with no-store (never serve a stale page while online).
  if (isHtmlRequest(req, url)) {
    event.respondWith(
      fetch(req, { cache: 'no-store' })
        .then((res) => saveCopy(req, res))
        .catch(() =>
          caches.match(req).then((cached) => {
            if (cached) return cached;
            return caches.match('./index.html').then((root) => root || Response.error());
          })
        )
    );
    return;
  }

  // Everything else: network-first, cache fallback when offline.
  event.respondWith(
    fetch(req)
      .then((res) => saveCopy(req, res))
      .catch(() => caches.match(req).then((cached) => cached || Response.error()))
  );
});
