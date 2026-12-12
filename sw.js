const CACHE = 'todofukendo-shell-v2';
const OFFLINE_CACHE = 'todofukendo-offline-v2';
const LEGACY_OFFLINE_CACHE = 'todofukendo-offline-v1';
self.addEventListener('install', (event) => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', (event) => event.waitUntil((async () => {
  for (const key of await caches.keys()) {
    if (key === 'todofukendo-static-v1') await caches.delete(key);
  }
  await self.clients.claim();
})()));
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return;
  event.respondWith((async () => {
    const url = new URL(event.request.url);
    const terrainPage = /\/public\/todofuken-zukan\//.test(url.pathname);
    const isMainPage = !terrainPage && (event.request.mode === 'navigate' || /\/(?:index\.html)?$/.test(url.pathname));
    const isTerrainAsset = /\/public\/(?:terrain-roster\.json\.gz|todofuken-zukan\/)/.test(url.pathname);
    const shell = await caches.open(CACHE);
    const cached = await shell.match(event.request);
    if (cached) return cached;
    const offline = await caches.open(OFFLINE_CACHE);
    const saved = await offline.match(event.request);
    if (saved) return saved;
    // Reuse previously downloaded terrain assets, but never a stale game page.
    if (!isMainPage && isTerrainAsset) {
      const legacy = await caches.open(LEGACY_OFFLINE_CACHE);
      const oldAsset = await legacy.match(event.request);
      if (oldAsset) return oldAsset;
    }
    try {
      const response = await fetch(event.request);
      if (response.ok && (isMainPage || isTerrainAsset)) await shell.put(event.request, response.clone());
      return response;
    } catch (error) {
      const fallback = await shell.match(event.request, { ignoreSearch: true }) || await offline.match(event.request, { ignoreSearch: true });
      if (fallback) return fallback;
      if (!isMainPage && isTerrainAsset) {
        const legacy = await caches.open(LEGACY_OFFLINE_CACHE);
        const oldAsset = await legacy.match(event.request, { ignoreSearch: true });
        if (oldAsset) return oldAsset;
      }
      throw error;
    }
  })());
});
