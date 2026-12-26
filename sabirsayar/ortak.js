// Kayıt, tarih ve pencere yardımcıları. Bütün veri yalnız bu telefonda (localStorage) durur.
export const $ = (s) => document.querySelector(s);
export const h = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const GUNLER = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
const ANAHTAR = 'sabirsayar:v1';
const oku = (a) => { try { return JSON.parse(localStorage.getItem(a)); } catch { return null; } };
export const kayit = {};
function yukle(v) { for (const k of Object.keys(kayit)) delete kayit[k]; Object.assign(kayit, { gun: {}, hatirlatma: [], regl: { baslar: [], dongu: 28, sure: 5 }, notlar: [], ad: '', listeAdi: '' }, v); }
yukle(oku(ANAHTAR) ?? oku('molam:v1') ?? {});

let ciz = () => {}; export const cizimiBagla = (f) => { ciz = f; };
export function sakla() { try { localStorage.setItem(ANAHTAR, JSON.stringify(kayit)); } catch { bilgi('Telefon kaydetmeye izin vermedi'); } ciz(); }
/** Kaydın bir bölümünü değiştirir; geri alma işlevi döner. */
export function degistir(bolum, deger) { const once = structuredClone(kayit[bolum]); kayit[bolum] = deger; sakla(); return () => { kayit[bolum] = once; sakla(); }; }
export const yedek = () => JSON.stringify({ sabirsayar: 1, ...kayit });
export function yedekten(metin) { const v = JSON.parse(metin); if (v?.sabirsayar !== 1 || typeof v.gun !== 'object' || !Array.isArray(v.notlar)) throw new Error('yedek değil'); delete v.sabirsayar; const once = structuredClone(kayit); yukle(v); sakla(); return () => { yukle(once); sakla(); }; }
export const kimlik = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

export const tarihAd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const tarih = (ad) => { const [y, a, g] = ad.split('-').map(Number); return new Date(y, a - 1, g); };
export const bugun = () => tarihAd(new Date());
export const simdiDk = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
export const gunAdi = (ad) => GUNLER[(tarih(ad).getDay() + 6) % 7];
export const kisa = (ad) => tarih(ad).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' });

let saatci; const kutu = $('#bilgi');
export function bilgi(metin, geri) {
  ($('#pencere').open ? $('#pencere') : document.body).append(kutu); kutu.innerHTML = `<span>${h(metin)}</span>${geri ? '<button type="button">Geri al</button>' : ''}`; kutu.style.paddingRight = geri ? '' : '18px'; kutu.hidden = false;
  if (geri) kutu.querySelector('button').onclick = (e) => { e.stopPropagation(); geri(); kutu.hidden = true; };
  clearTimeout(saatci); saatci = setTimeout(() => { kutu.hidden = true; }, 6000);
}
export function pencere(ic) { const p = $('#pencere'); if (p.contains(kutu)) { document.body.append(kutu); } p.innerHTML = `<form method="dialog">${ic}</form>`; if (!p.open) p.showModal(); p.scrollTop = 0; }
export const kapat = () => $('#pencere').close();
