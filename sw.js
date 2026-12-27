const CACHE_NAME = "cia-traffic-3d-v2";
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./src/style.css",
  "./src/game.js",
  "./vendor/three.module.js",
  "./manifest.webmanifest",
  "./public/data/city-index.json",
  "./public/icon.svg"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(CORE_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((key) => key.startsWith("cia-traffic-") && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  const isTile = url.pathname.includes("/public/data/tiles/");
  const isCore = CORE_ASSETS.some((asset) => new URL(asset, self.registration.scope).pathname === url.pathname);
  if (!isTile && !isCore) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(request);
    if (cached) return cached;
    try {
      const response = await fetch(request);
      if (response.ok) await cache.put(request, response.clone());
      return response;
    } catch (error) {
      if (cached) return cached;
      throw error;
    }
  })());
});
