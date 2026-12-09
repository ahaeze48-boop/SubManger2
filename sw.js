const CACHE_NAME = 'submanager2-v1';

const urlsToCache = [
  '/SubManager2/',
  '/SubManager2/index.html',
  '/SubManager2/manifest.json',
  '/SubManager2/icoon-192.png',
  '/SubManager2/icoon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(urlsToCache);
    })
  );
});

self.addEventListener('fetch', (event) => {
  event.respondWith(
    caches.match(event.request).then((response) => {
      return response || fetch(event.request);
    })
  );
});
