// The previous site cached itself in a service worker, so returning visitors
// would keep seeing it. This replacement clears that cache, removes itself and
// reloads the page. It has to stay at this path for as long as anyone who
// visited the old site might come back.
self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      await caches.delete('portfolio-cache-v1');
      await self.registration.unregister();
      const pages = await self.clients.matchAll({ type: 'window' });
      await Promise.all(pages.map((page) => page.navigate(page.url)));
    })(),
  );
});
