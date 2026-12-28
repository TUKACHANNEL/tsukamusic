/**
 * TSUKAmusic Service Worker（最新版）
 * index.html 側の登録: navigator.serviceWorker.register("./sw.js?v=112")
 */

const CACHE_NAME = "tsukamusic-shell-v112";
const SHELL_ASSETS = [
  "./",
  "./index.html",
  "./manifest.json"
];

// インストール時：基本のアプリ画面をキャッシュして即待機解除
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL_ASSETS))
  );
  self.skipWaiting();
});

// 有効化時：古いバージョンのキャッシュを削除して即制御開始
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key.startsWith("tsukamusic-shell-") && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

// 通信ハンドリング
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);

  // 1. GAS API・Google Drive 音源・YouTube・外部 API は素通し（キャッシュしない）
  if (
    url.hostname.includes("script.google.com") ||
    url.hostname.includes("script.googleusercontent.com") ||
    url.hostname.includes("drive.google.com") ||
    url.hostname.includes("youtube.com") ||
    url.hostname.includes("youtu.be") ||
    url.hostname.includes("googleapis.com") ||
    url.hostname.includes("googleusercontent.com")
  ) {
    return;
  }

  // 2. 音源ファイル（.mp3 / .m4a / .wav 等）や Range リクエストは素通し
  // ※ 音源のオフライン保存は index.html 側の Cache Storage（virtual-audio://）が担当
  if (
    req.headers.has("range") ||
    /\.(mp3|m4a|aac|wav|ogg|flac|webm)(\?|$)/i.test(url.pathname)
  ) {
    return;
  }

  // 3. 同一オリジンの HTML / CSS / JS / manifest はネットワーク優先（失敗時のみキャッシュ）
  if (url.origin === self.location.origin) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.status === 200 && res.type === "basic") {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
          }
          return res;
        })
        .catch(() => caches.match(req).then((cached) => cached || caches.match("./index.html")))
    );
  }
});
