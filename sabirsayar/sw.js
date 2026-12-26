// SabırSayar: çevrimdışı kabuk. Veri yalnız telefonda (localStorage). Güncellemede SURUM artar.
const SURUM = 'sabirsayar-2.2.0';
const KABUK = ['./', 'index.html', 'app.css', 'app.js', 'ortak.js', 'plan.js', 'regl.js', 'vardiya.js', 'regl-sayfa.js', 'notlar.js', 'ev.js', 'foto.js', 'manifest.json', 'icons/icon-192.png', 'icons/apple-touch-icon.png'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(SURUM).then((c) => c.addAll(KABUK.map((u) => new Request(u, { cache: 'no-cache' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith('sabirsayar-') && x !== SURUM).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(SURUM).then((c) => fetch(e.request, { cache: 'no-cache' }).then((r) => { if (r.ok) c.put(e.request, r.clone()); return r; }).catch(() => c.match(e.request, { ignoreSearch: true }))));
});
