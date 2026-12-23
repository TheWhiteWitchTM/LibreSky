const CACHE = 'libresky-2026-12-23-communities';

const SHELL = [
  './',
  './index.html',
  './css/app.css',
  './js/app.js',
  './js/emoji.js',
  './js/ai.js',
  './js/call.js',
  './js/games.js',
  './js/signal.js',
  './js/mesh.js',
  './js/arcade.js',
  './js/gif.js',
  './js/gallery.js',
  './js/ice.js',
  './js/share.js',
  './js/api.js',
  './js/community.js',
  './js/icons.js',
  './js/markdown.js',
  './js/render.js',
  './js/session.js',
  './js/util.js',
  './lib/libbluesky/dist/index.js',
  './lib/liblibresky/dist/index.js',
  './js/lang.js',
  './js/words.js',
  './js/dict-en.js',
  './js/prefs.js',
  './js/vendor/auth.js',
  './manifest.webmanifest',
  './assets/icon.png',
  './assets/icon-512.png',
  './assets/icon.svg',
  './assets/banner.png',
  './assets/login-hero.jpg',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(SHELL))
      .catch(() => undefined)
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.search) return;
  if (url.pathname.endsWith('/sw.js')) return;
  if (url.pathname.includes('/download/')) return;

  event.respondWith((async () => {
    const cached = await caches.match(req);
    try {
      const fresh = await fetch(req, { cache: 'no-cache' });
      if (fresh && fresh.ok && fresh.type === 'basic') {
        const cache = await caches.open(CACHE);
        cache.put(req, fresh.clone());
        return fresh;
      }
      if (cached) return cached;
      if (req.mode === 'navigate') {
        const home = await caches.match('./');
        if (home) return home;
      }
      return fresh;
    } catch (err) {
      if (cached) return cached;
      if (req.mode === 'navigate') {
        const home = await caches.match('./');
        if (home) return home;
      }
      throw err;
    }
  })());
});
