// Sekreter sayfasının saf mantığı: hangi kart sorulur, abonelik ne zaman yenilenir, ayda ne tutar.
export const gunYaz = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const gunOku = (s) => { const [y, a, g] = s.split('-').map(Number); return new Date(y, a - 1, g); };
export const gunFarki = (s, bugun = gunYaz()) => Math.round((gunOku(s) - gunOku(bugun)) / 86400000);

export const sorulur = (k, bugun = gunYaz()) => k.tur === 'mail' && (k.durum === 'acik' || (k.durum === 'sonra' && k.sonraGun <= bugun));
// Önemliler önce, sonra emin olunmayanlar, en sonda reklam gibi duranlar.
export function masa(kartlar, bugun) {
  const puan = (k) => (k.sinif === 'onemli' ? 0 : k.reklam ? 2 : 1);
  return kartlar.filter((k) => sorulur(k, bugun)).sort((a, b) => puan(a) - puan(b) || String(b.tarih).localeCompare(String(a.tarih)));
}
export const yeniden = (l) => [...l].sort((a, b) => String(b.tarih).localeCompare(String(a.tarih)));

function donemEkle(s, donem, n) {
  const d = gunOku(s), ay = d.getMonth() + (donem === 'yil' ? 12 * n : n), son = new Date(d.getFullYear(), ay + 1, 0).getDate();
  return gunYaz(new Date(d.getFullYear(), ay, Math.min(d.getDate(), son)));
}
// Sıradaki ödeme. Tarihi geçtiği hâlde yeni makbuz gelmediyse üyelik bitmiş olabilir: toplama katılmaz.
export function yenilenme(a, bugun = gunYaz()) {
  const tarih = a.sonraki || (a.odendi && a.donem ? donemEkle(a.odendi, a.donem, 1) : '');
  if (!tarih) return { tarih: '', bitmis: false };
  return { tarih, tahmini: !a.sonraki, bitmis: gunFarki(tarih, bugun) < -10 };
}
export function aylikToplam(l, bugun) {
  const t = new Map();
  for (const a of l) if (a.durum !== 'iptal' && a.tutar && a.donem && !yenilenme(a, bugun).bitmis) t.set(a.para, (t.get(a.para) ?? 0) + (a.donem === 'yil' ? a.tutar / 12 : a.tutar));
  return [...t].map(([para, tutar]) => ({ para, tutar }));
}
export const paraYaz = (tutar, para) => { try { return new Intl.NumberFormat('tr-TR', { style: 'currency', currency: para, minimumFractionDigits: tutar % 1 ? 2 : 0, maximumFractionDigits: 2 }).format(tutar); } catch { return `${tutar} ${para}`; } };
export function neZaman(s, bugun = gunYaz()) {
  const f = gunFarki(s, bugun);
  if (f === 0) return 'bugün'; if (f === 1) return 'yarın'; if (f > 1 && f < 8) return `${f} gün sonra`;
  return gunOku(s).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', ...(Math.abs(f) > 300 ? { year: 'numeric' } : {}) });
}
export const ASAMA = { basvuruldu: 'Başvuruldu', incelendi: 'İncelendi', gorusme: 'Görüşme', teklif: 'Teklif', olumsuz: 'Olumsuz', ilan: 'İlan', mesaj: 'Mesaj' };
// Notlar tek listedir: Merkez'e yazılanlar (ileride) ve Sekreter'in kartları. Yeri: oncelikli → Öncelikli, sonra → Low Prio, ikisi de değilse Masa. En yeni üstte.
const yeri = (x) => (x.oncelikli ? 'oncelik' : x.sonra ? 'not' : 'masa');
// Kaan'ın Notlar'a kendi yazdığı kartın kimliği "n-" ile başlamaz (o, Sekreter'in defterinden gelendir).
const kartSahibi = (k) => k.projeId ?? (k.tur === 'mail' || k.id.startsWith('n-') ? 'sekreter' : null);
export function tumNotlar(ileride, kartlar, projeler = []) {
  const ms = (t) => t?.toMillis?.() ?? 0, ad = (id) => (id ? projeler.find((p) => p.id === id)?.ad ?? '' : '');
  const kartMs = (k) => ms(k.zaman) || (k.tur === 'not' && k.id.startsWith('n-') ? parseInt(k.id.slice(2), 36) : Date.parse(k.tarih)) || 0;
  return [...ileride.filter((x) => x.durum !== 'bitti').map((x) => ({ id: x.id, kart: false, metin: x.metin, alt: '', yer: yeri(x), projeId: x.projeId ?? null, proje: ad(x.projeId), ms: ms(x.olusturma) })),
    ...kartlar.filter((k) => k.durum === 'not').map((k) => ({ id: k.id, kart: true, metin: k.tur === 'not' ? k.metin : k.notMetni || k.baslik, alt: k.tur === 'not' ? '' : k.notMetni ? k.baslik : k.ozet, mail: k.tur === 'mail', yer: yeri(k), projeId: kartSahibi(k), proje: ad(kartSahibi(k)), ms: kartMs(k) }))].sort((a, b) => b.ms - a.ms);
}
// ACOMEDIAX müşterisi 3 gündür cevap vermediyse (kartı PC üretir); en uzun bekleyen üstte.
export const hatirlatmalar = (kartlar) => kartlar.filter((k) => k.tur === 'instagram' && k.durum === 'acik').sort((a, b) => a.basvuru.localeCompare(b.basvuru) || String(a.no).localeCompare(String(b.no)));
// Instagram'dan gelen mesaj ve yorumlar; en yeni üstte.
export const gelenler = (kartlar) => kartlar.filter((k) => k.tur === 'instagram-gelen' && k.durum === 'acik').sort((a, b) => b.ms - a.ms);
export const gelenKimden = (k) => k.ad || (k.kim ? '@' + k.kim : 'Adı görünmeyen biri');
export const gelenNe = (k) => (k.ne === 'yorum' ? 'yorum yazdı' : k.ad ? 'cevap verdi' : 'mesaj attı');
// ig.me Instagram'ın web sürümünde çalışmaz (Meta belgesi): bilgisayarda profil açılır.
export const igAdresi = (ad, telefon) => (telefon ? `https://ig.me/m/${encodeURIComponent(ad)}` : `https://www.instagram.com/${encodeURIComponent(ad)}/`);
// Öncelikliler: yapılana ya da silinene kadar durur; en eskiden beri bekleyen en üstte.
export const oncelikliler = (kartlar) => kartlar.filter((k) => k.durum === 'oncelik').sort((a, b) => String(a.tarih).localeCompare(String(b.tarih)));
