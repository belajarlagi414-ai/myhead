/* Service worker: hanya aset tampilan. Data bayi dan panggilan ke Apps Script TIDAK pernah disimpan di sini. */
const VERSI = 'myhead-1.0.0';
const ASET = ['./', './index.html', './css/gaya.css', './js/config.js', './js/ikon.js', './js/inti.js', './js/audio.js', './js/ilustrasi.js', './js/halaman.js', './js/halaman2.js', './js/app.js', './manifest.json', './font/nunito.woff2', './font/baloo2.woff2', './img/momo.webp', './img/momo-kecil.webp', './img/ikon-192.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(VERSI).then((c) => c.addAll(ASET.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith('myhead-') && x !== VERSI).map((x) => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (u.pathname.endsWith('/js/config.js')) { e.respondWith(fetch(e.request).then((r) => { const s = r.clone(); caches.open(VERSI).then((c) => c.put(e.request, s)); return r; }).catch(() => caches.match(e.request, { ignoreSearch: true }))); return; }
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((hit) => {
    const baru = fetch(e.request).then((r) => { if (r.ok) { const s = r.clone(); caches.open(VERSI).then((c) => c.put(e.request, s)); } return r; });
    if (hit) { baru.catch(() => { }); return hit; }
    return baru.catch(() => e.request.mode === 'navigate' ? caches.match('./index.html') : Response.error());
  }));
});
self.addEventListener('notificationclick', (e) => { e.notification.close(); e.waitUntil(self.clients.matchAll({ type: 'window' }).then((l) => l.length ? l[0].focus() : self.clients.openWindow('./'))); });
