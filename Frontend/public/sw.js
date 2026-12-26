const CACHE_NAME = 'wealthvault-v1';

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  // Network-first strategy so financial data is always fresh
  event.respondWith(
    fetch(event.request).catch(() => caches.match(event.request))
  );
});
