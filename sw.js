// Lightweight network-first service worker for Chaea games.
// Online: always fetch fresh files from GitHub Pages (so updates show right away).
// HTML pages (index.html, piano/index.html, ...) bypass the browser HTTP cache with
// `cache: 'no-store'`, so a newly deployed version is never hidden behind a stale copy.
// Offline: fall back to the last saved copy.
const CACHE = 'chaea-games-v14';
const CORE = [
  './',
  './index.html',
  './wallet.js',
  './quiz/',
  './play/',
  './piano/',
  './piano/index.html',
  './piano/samples/C4.mp3',
  './piano/samples/Ds4.mp3',
  './piano/samples/Fs4.mp3',
  './piano/samples/A4.mp3',
  './piano/samples/C5.mp3',
  './piano/samples/Ds5.mp3',
  './piano/samples/Fs5.mp3',
  './piano/samples/A5.mp3',
  './piano/samples/C6.mp3',
  './play/doll_pink.png',
  './play/doll_sky.png',
  './play/doll_lav.png',
  './play/doll_mint.png',
  './play/doll_peach.png',
  './play/doll_rainbow.png',
  './play/doll_star.png',
  './play/assets/acc_bag.png',
  './play/assets/acc_earring.png',
  './play/assets/acc_glasses.png',
  './play/assets/acc_handbag.png',
  './play/assets/acc_necklace.png',
  './play/assets/acc_ring.png',
  './play/assets/acc_shoes.png',
  './play/assets/acc_wand.png',
  './play/assets/acc_wing.png',
  './play/assets/bath_brush.png',
  './play/assets/bath_bubbles.png',
  './play/assets/bath_duck.png',
  './play/assets/bath_mirror.png',
  './play/assets/bath_robe.png',
  './play/assets/bath_shower.png',
  './play/assets/bath_sink.png',
  './play/assets/bath_toilet.png',
  './play/assets/bath_tub.png',
  './play/assets/bg_bath.webp',
  './play/assets/bg_bedroom.webp',
  './play/assets/bg_kitchen.webp',
  './play/assets/bg_living.webp',
  './play/assets/char_friend_girl.png',
  './play/assets/char_prince.png',
  './play/assets/char_puppy.png',
  './play/assets/crown_gem.png',
  './play/assets/dress_lav.png',
  './play/assets/dress_mint.png',
  './play/assets/dress_peach.png',
  './play/assets/dress_pink.png',
  './play/assets/dress_rainbow.png',
  './play/assets/dress_sky.png',
  './play/assets/dress_star.png',
  './play/assets/furn_balloon.png',
  './play/assets/furn_bear.png',
  './play/assets/furn_bed.png',
  './play/assets/furn_bookshelf.png',
  './play/assets/furn_bunny.png',
  './play/assets/furn_cake.png',
  './play/assets/furn_drawer.png',
  './play/assets/furn_jewelbox.png',
  './play/assets/furn_lamp.png',
  './play/assets/furn_mirror.png',
  './play/assets/furn_piano.png',
  './play/assets/furn_plant.png',
  './play/assets/furn_rainbow.png',
  './play/assets/furn_vanity.png',
  './play/assets/furn_wardrobe.png',
  './play/assets/gold_heart.png',
  './play/assets/head_bunny.png',
  './play/assets/head_cat.png',
  './play/assets/head_crown.png',
  './play/assets/head_flower.png',
  './play/assets/head_ribbon.png',
  './play/assets/head_star.png',
  './play/assets/head_tiara.png',
  './play/assets/kit_cake.png',
  './play/assets/kit_chair.png',
  './play/assets/kit_cupcake.png',
  './play/assets/kit_fridge.png',
  './play/assets/kit_kettle.png',
  './play/assets/kit_pan.png',
  './play/assets/kit_sink.png',
  './play/assets/kit_table.png',
  './play/assets/kit_teacup.png',
  './play/assets/liv_carousel.png',
  './play/assets/liv_cat.png',
  './play/assets/liv_cushion.png',
  './play/assets/liv_frame.png',
  './play/assets/liv_moon.png',
  './play/assets/liv_plant.png',
  './play/assets/liv_sofa.png',
  './play/assets/liv_table.png',
  './play/assets/liv_tv.png',
  './play/assets/mint_heart.png',
  './play/assets/diamond_white.png',
  './play/assets/flower_gem.png',
  './play/assets/moon_gem.png',
  './play/assets/pearl.png',
  './play/assets/pink_heart.png',
  './play/assets/rainbow_gem.png',
  './play/assets/star_gem.png',
  './play/assets/purple_gem.png',
  './play/assets/ribbon_heart.png',
  './play/assets/sky_dia.png',
  './play/assets/sparkle_heart.png',
  './play/assets/unicorn.png',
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
