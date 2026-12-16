const CACHE_NAME = "tsukamusic-v99-reset";

self.addEventListener("install", (event) => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k !== "tsukamusic-audio-cache-v1")
          .map((k) => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  // HTMLやGAS通信はキャッシュせず常にネットワークから最新を取得
  event.respondWith(fetch(event.request));
});
