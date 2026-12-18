// 圖檔與音效用「網址帶內容指紋」的方式永久快取：第二次開遊戲幾乎不用再下載。
// 網頁、程式和資料表一律先抓網路上最新的，離線時才用上次存的。
const ASSETS = 'farmer-assets-v1', APP = 'farmer-app-v1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin || req.headers.has('range')) return;
  const art = /\/art\/.+\.webp$/.test(url.pathname) && url.searchParams.has('v');
  const sfx = /\/audio\/sfx_.+\.mp3$/.test(url.pathname);
  if (art || sfx) {
    e.respondWith(caches.open(ASSETS).then(async (c) => (await c.match(req)) || fetch(req).then((r) => { if (r.status === 200) c.put(req, r.clone()); return r; })));
  } else {
    e.respondWith(fetch(req).then((r) => { if (r.status === 200) { const copy = r.clone(); caches.open(APP).then((c) => c.put(req, copy)); } return r; }).catch(() => caches.match(req).then((r) => r || Response.error())));
  }
});
// 遊戲開機時會把目前用得到的圖檔網址傳過來：不在清單裡的舊圖從快取清掉
self.addEventListener('message', (e) => {
  if (e.data?.type !== 'prune' || !Array.isArray(e.data.keep)) return;
  const keep = new Set(e.data.keep.map((u) => new URL(u, e.source?.url ?? location.href).href));
  e.waitUntil(caches.open(ASSETS).then(async (c) => { for (const k of await c.keys()) if (k.url.includes('/art/') && !keep.has(k.url)) await c.delete(k); }));
});
