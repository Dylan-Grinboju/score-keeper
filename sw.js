// Caches the app so it opens without a connection.
const CACHE = 'score-keeper-v1';
const APP_SHELL = [
  './',
  'index.html',
  'style.css',
  'app.js',
  'manifest.webmanifest',
  'icons/favicon.svg',
  'icons/apple-touch-icon.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      // Cache Storage is shared by every app on this GitHub Pages origin.
      .then(keys => Promise.all(keys
        .filter(key => /^score-keeper-v\d+$/.test(key) && key !== CACHE)
        .map(key => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

// Network first, so a new version shows up right away; the cache is the
// fallback when offline.
self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(
    fetch(request, { cache: 'no-cache' })
      .then(response => {
        if (response.ok) {
          const copy = response.clone();
          event.waitUntil(caches.open(CACHE).then(cache => cache.put(request, copy)));
        }
        return response;
      })
      .catch(() => caches.match(request, { cacheName: CACHE, ignoreSearch: true })
        .then(cached => cached ?? (request.mode === 'navigate' ? caches.match('./', { cacheName: CACHE }) : Response.error()))),
  );
});
