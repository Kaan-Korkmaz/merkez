// Merkez service worker — kabuk önbelleği (veri Firestore'un kendi çevrimdışı önbelleğinde)
const SURUM = '1.0.0';
const ONBELLEK = 'merkez-' + SURUM;
const KABUK = [
  './', 'index.html', 'manifest.json', 'css/app.css',
  'js/app.js', 'js/veri.js', 'js/model.js', 'js/ui.js', 'js/sahip.js', 'js/firebase-config.js',
  'js/ekran/pano.js', 'js/ekran/projeler.js', 'js/ekran/proje.js', 'js/ekran/ileride.js',
  'icons/icon-192.png', 'icons/apple-touch-icon.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(ONBELLEK).then((c) => c.addAll(KABUK)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((k) => Promise.all(k.filter((x) => x.startsWith('merkez-') && x !== ONBELLEK).map((x) => caches.delete(x))))
    .then(() => self.clients.claim()));
});

// Uygulama dosyaları: önce ağ, olmazsa önbellek. Fontlar ve Firebase SDK: önbellek, yoksa ağ.
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (u.hostname.endsWith('googleapis.com') && u.pathname.includes('/google.firestore')) return;
  const disKaynak = u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com'
    || u.hostname === 'www.gstatic.com';
  if (disKaynak) {
    e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request).then((cevap) => {
      const kopya = cevap.clone();
      caches.open(ONBELLEK).then((c) => c.put(e.request, kopya));
      return cevap;
    })));
    return;
  }
  if (u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then((cevap) => {
    const kopya = cevap.clone();
    caches.open(ONBELLEK).then((c) => c.put(e.request, kopya));
    return cevap;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
