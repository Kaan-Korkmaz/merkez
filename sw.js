// Merkez service worker — kabuk önbelleği (veri Firestore'un kendi çevrimdışı önbelleğinde)
const SURUM = '2.34.0';
const ONBELLEK = 'merkez-' + SURUM;
const KABUK = [
  './', 'index.html', 'manifest.json', 'css/app.css', 'fonts/roboto-latin.woff2', 'fonts/roboto-latin-ext.woff2',
  'js/app.js', 'js/veri.js', 'js/baglanti.js', 'js/sohbet-veri.js', 'js/sekreter-veri.js', 'js/sekreter-mantik.js', 'js/model.js', 'js/ui.js', 'js/sahip.js', 'js/firebase-config.js', 'js/ikon.js', 'js/dosya.js', 'js/ses.js',
  'js/ekran/liste.js', 'js/ekran/sohbet.js', 'js/ekran/ayrinti.js', 'js/ekran/gecis.js', 'js/ekran/sekreter.js', 'js/ekran/gelenler.js', 'js/ekran/ara.js', 'js/ekran/terminal.js', 'js/ekran/terminal-yan.js', 'js/ekran/terminal-dosya.js', 'js/ekran/gulo.js',
  'icons/icon-192.png', 'icons/apple-touch-icon.png',
];

const FB = 'https://www.gstatic.com/firebasejs/13.3.0/';
const DIS = [
  FB + 'firebase-app.js', FB + 'firebase-auth.js', FB + 'firebase-firestore.js',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(ONBELLEK).then(async (c) => {
    await c.addAll(KABUK.map((u) => new Request(u, { cache: 'no-cache' })));
    await Promise.all(DIS.map((u) => c.add(u).catch(() => {})));
  }).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((k) => Promise.all(k.filter((x) => x.startsWith('merkez-') && x !== ONBELLEK).map((x) => caches.delete(x))))
    .then(() => self.clients.claim()));
});

// Uygulama dosyaları: önce ağ, olmazsa önbellek. Firebase SDK: önbellek, yoksa ağ.
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (u.hostname.endsWith('googleapis.com') && u.pathname.includes('/google.firestore')) return;
  const disKaynak = u.hostname === 'www.gstatic.com';
  if (disKaynak) {
    e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request).then((cevap) => {
      if (cevap.ok) { const kopya = cevap.clone(); caches.open(ONBELLEK).then((c) => c.put(e.request, kopya)); }
      return cevap;
    })));
    return;
  }
  if (u.origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then((cevap) => {
    if (cevap.ok) { const kopya = cevap.clone(); caches.open(ONBELLEK).then((c) => c.put(e.request, kopya)); }
    return cevap;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});

// Merkez'in kendi bildirimi: köprü gönderir, dokununca ilgili sohbet açılır.
self.addEventListener('push', (e) => {
  let v = {};
  try { v = e.data.json(); } catch { /* boş bildirim */ }
  e.waitUntil(Promise.all([
    self.registration.showNotification(v.baslik || 'Merkez', { body: v.govde || 'Yeni mesajın var', icon: 'icons/icon-192.png', tag: v.url || 'merkez', renotify: true, data: { url: v.url || '#/' } }),
    self.navigator.setAppBadge?.().catch(() => {}),
  ]));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = e.notification.data?.url || '#/';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((l) => {
    const c = l.find((x) => x.url.startsWith(self.registration.scope));
    if (c) { c.postMessage({ tur: 'ac', url }); return c.focus(); }
    return self.clients.openWindow('./' + url);
  }));
});
