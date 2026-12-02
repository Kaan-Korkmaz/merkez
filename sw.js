// Merkez service worker — kabuk önbelleği (veri Firestore'un kendi çevrimdışı önbelleğinde)
const SURUM = '1.5.3';
const ONBELLEK = 'merkez-' + SURUM;
const KABUK = [
  './', 'index.html', 'manifest.json', 'css/app.css',
  'js/app.js', 'js/veri.js', 'js/model.js', 'js/ui.js', 'js/sahip.js', 'js/firebase-config.js',
  'js/ikon.js', 'js/ekran/pano.js', 'js/ekran/projeler.js', 'js/ekran/proje.js', 'js/ekran/ileride.js', 'js/ekran/raporlar.js', 'js/ekran/ortak.js',
  'icons/icon-192.png', 'icons/apple-touch-icon.png',
];

const FB = 'https://www.gstatic.com/firebasejs/13.3.0/';
const DIS = [
  FB + 'firebase-app.js', FB + 'firebase-auth.js', FB + 'firebase-firestore.js',
  'https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500;12..96,700&family=Figtree:wght@400;500;600&display=swap',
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

// Uygulama dosyaları: önce ağ, olmazsa önbellek. Fontlar ve Firebase SDK: önbellek, yoksa ağ.
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (u.hostname.endsWith('googleapis.com') && u.pathname.includes('/google.firestore')) return;
  const disKaynak = u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com'
    || u.hostname === 'www.gstatic.com';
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
