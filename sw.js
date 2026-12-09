// Lưu sẵn toàn bộ app trong máy để chạy không cần mạng.
// Mỗi lần sửa app: tăng VERSION để điện thoại tải bản mới.
const VERSION = 'v12';
const CACHE = 'so-diem-' + VERSION;
const ASSETS = [
  './',
  './index.html',
  './style.css',
  './app.js',
  './manifest.json',
  './icon.svg',
  './icon-180.png',
  './icon-192.png',
  './icon-512.png',
  './meo-nhay.webp',
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      // cache: 'reload' để lấy file mới nhất, không lấy bản cũ trong bộ nhớ đệm HTTP
      .then((c) => c.addAll(ASSETS.map((u) => new Request(u, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// có mạng: lấy bản mới nhất từ mạng (và cập nhật bộ nhớ trong máy);
// mất mạng hoặc mạng chậm quá 3 giây: dùng bản đã lưu trong máy
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const net = fetch(req, { cache: 'no-cache' }).then((res) => {
      if (res.ok) cache.put(req, res.clone());
      return res;
    });
    const timeout = new Promise((resolve) => setTimeout(resolve, 3000));
    try {
      const res = await Promise.race([net, timeout]);
      if (res) return res;
    } catch { /* mất mạng */ }
    const hit = await cache.match(req, { ignoreSearch: true });
    return hit || net;
  })());
});
