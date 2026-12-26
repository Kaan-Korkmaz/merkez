// Mola planı hesabı. Saatler gün başından dakikadır (14:00 = 840, gece 12 = 1440). DOM'a ve kayda dokunmaz.
export const KURAL = { vardiya: 600, yemek: 30, sure: 10, mola: 4, takip: 3, takipSon: 1080, adim: 5 };
export const AD = { mola: 'Mola', takip: 'Takip', yemek: 'Yemek' };

export const saat = (d) => { const x = ((Math.round(d) % 1440) + 1440) % 1440; return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`; };
export const dakika = (s) => { const m = /^(\d{1,2})[:.](\d{2})$/.exec(String(s ?? '').trim()); return m && +m[1] < 25 && +m[2] < 60 ? +m[1] * 60 + +m[2] : null; };
export const sureYaz = (d) => { const s = Math.floor(d / 60), k = d % 60; return [s && `${s} sa`, (k || !s) && `${k} dk`].filter(Boolean).join(' '); };
export const kalanHak = (yapilan) => ({ mola: Math.max(0, KURAL.mola - yapilan.filter((x) => x.tur === 'mola').length), takip: Math.max(0, KURAL.takip - yapilan.filter((x) => x.tur === 'takip').length) });

/**
 * Kalan mola ve takipleri çalışma sürelerini olabildiğince eşit bölecek şekilde yerleştirir.
 * Öğlen 12 ve sonrası başlayan vardiyada önce takipler kullanılır, çünkü 18:00'e az süre vardır.
 * Takip saat 18:00'de bitmiş olmak zorunda; sığmayan hak listeye girmez. Boşluklar eşitken mola ve takip dönüşümlüdür.
 * simdi verilirse geçmişe plan yapılmaz.
 */
export function planla({ bas, yemek = null, yapilan = [], simdi = null }) {
  const { sure, takipSon, adim } = KURAL, son = bas + KURAL.vardiya;
  const yBas = yemek, yBit = yemek == null ? null : yemek + KURAL.yemek;
  const hak = kalanHak(yapilan), sirali = [...yapilan].sort((a, b) => a.saat - b.saat), sonIs = sirali.at(-1);
  const ilk = Math.max(bas, sonIs ? sonIs.saat + sure : bas), enErken = Math.ceil(Math.max(ilk, simdi ?? 0) / adim) * adim;
  const kare = (a, b) => (b - a) ** 2;
  // a'da biten işten b'de başlayan işe kadar kesintisiz çalışma; arada yemek varsa ikiye bölünür.
  const bosluk = (a, b) => (yBas != null && a <= yBas && b >= yBit ? kare(a, yBas) + kare(yBit, b) : yBas != null && a > yBas && a < yBit ? kare(yBit, Math.max(b, yBit)) : kare(a, b));
  const cakisir = (s) => yBas != null && s + sure > yBas && s < yBit;
  const onceTakip = takipSon - bas <= 360, AYNI = 150, KAYIP = 1e8, bellek = new Map();
  const ara = (m, t, onceki, bitis) => {
    const ad = `${m},${t},${onceki},${bitis}`;
    if (bellek.has(ad)) return bellek.get(ad);
    let iyi = { d: bosluk(bitis, son) + (m + t) * KAYIP, l: null };
    if (m + t) for (let s = Math.max(enErken, Math.ceil(bitis / adim) * adim); s + sure <= son; s += adim) {
      if (cakisir(s)) continue;
      for (const tur of ['takip', 'mola']) {
        if (tur === 'mola' ? !m : !t || s + sure > takipSon) continue;
        const k = ara(m - (tur === 'mola'), t - (tur === 'takip'), tur, s + sure), d = bosluk(bitis, s) + (onceTakip ? (tur === 'mola' && t ? 600 : 0) : tur === onceki ? AYNI : 0) + k.d;
        if (d < iyi.d) iyi = { d, l: { tur, saat: s, k } };
      }
    }
    bellek.set(ad, iyi); return iyi;
  };
  const l = []; for (let x = ara(hak.mola, hak.takip, sonIs?.tur ?? '', ilk).l; x; x = x.k.l) l.push({ tur: x.tur, saat: x.saat });
  return { l, son, kayip: { mola: hak.mola - l.filter((x) => x.tur === 'mola').length, takip: hak.takip - l.filter((x) => x.tur === 'takip').length } };
}

/** Günün tamamı saat sırasıyla: yapılanlar, yemek ve kalan plan. */
export function gunAkisi(v) {
  const p = planla(v);
  const l = [...(v.yapilan ?? []).map((x, i) => ({ ...x, bitti: true, no: i })), ...(v.yemek == null ? [] : [{ tur: 'yemek', saat: v.yemek }]), ...p.l].sort((a, b) => a.saat - b.saat);
  return { ...p, akis: l };
}

const GUN = [['pazartesi', 'pzt', 'pts'], ['salı', 'sali', 'sal'], ['çarşamba', 'carsamba', 'çar', 'çrş', 'car'], ['perşembe', 'persembe', 'per', 'prş'], ['cuma', 'cum'], ['cumartesi', 'cmt', 'cts'], ['pazar', 'paz', 'pzr']];
const IZIN = /izin|off|tatil|boş|bos|\bhtt?\b/i;
const saatler = (p) => [...p.matchAll(/(?<!\d)(\d{1,2})(?:([:.,;])?(\d{2}))?(?!\d)/g)].map((m) => ({ i: m.index, son: m.index + m[0].length, d: +m[1] * 60 + +(m[3] ?? 0), tam: m[2] === ':', ok: +m[1] <= 24 && +(m[3] ?? 0) < 60 })).filter((x) => x.ok);
const ciftMi = (a, b) => a && b && (b.d - a.d + 1440) % 1440 === KURAL.vardiya;
const tarihsiz = (p) => p.replace(/(?<!\d)\d{1,2}([./])(0?[1-9]|1[0-2])\1(20)?\d{2}(?!\d)/g, (m) => ' '.repeat(m.length));
const duz = (s) => s.toLocaleLowerCase('tr').replace(/ı/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '');

/** Çizelge: günler bir satırda, saatler altındaki satırlarda. Kişi adı verilirse o satır okunur. */
function cizelgeOku(satirlar, gunler, ad) {
  const bas = satirlar.findIndex((s) => gunler(s).length >= 5); if (bas < 0) return null;
  const sira = gunler(satirlar[bas]).map((x) => x[2]);
  const hucre = (s) => {
    const p = tarihsiz(s), l = saatler(p), c = [];
    for (let i = 0; i < l.length - 1; i++) if (ciftMi(l[i], l[i + 1])) { c.push([l[i].i, { bas: l[i].d }]); i++; }
    for (const m of p.matchAll(/izinli|izin|off|tatil/gi)) c.push([m.index, { izin: true }]);
    return c.sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  };
  const dolu = satirlar.slice(bas + 1).map((s) => [s, hucre(s)]).filter((x) => x[1].length);
  const benim = ad ? dolu.filter((x) => duz(x[0]).includes(duz(ad))) : [];
  const sec = benim.length === 1 ? benim[0] : dolu.length === 1 ? dolu[0] : null;
  if (!sec) return { hata: dolu.length > 1 ? 'kisi' : 'satir' };
  if (sec[1].length !== sira.length) return { hata: 'satir' };   // hücre eksikse günler kayar; yanlış yazmaktansa sorulur
  return { l: sira.map((gun, i) => ({ gun, ...sec[1][i] })) };
}

/** Yazıdan vardiya: { l: [{ gun: 0-6, bas } | { gun, izin: true }], hata }. hata 'kisi': listede birden çok kişi var. */
export function vardiyaOku(metin, ad = '') {
  const t = String(metin ?? '').toLocaleLowerCase('tr');
  const adlar = GUN.flatMap((l, i) => l.map((a) => [a, i])).sort((a, b) => b[0].length - a[0].length);
  const re = new RegExp(`(?<!\\p{L})(${adlar.map((x) => x[0]).join('|')})(?!\\p{L})`, 'gu');
  const gunler = (s) => [...s.matchAll(re)].map((m) => [m.index, m.index + m[0].length, adlar.find((x) => x[0] === m[1])[1]]);
  const c = cizelgeOku(t.split('\n'), gunler, ad); if (c) return { l: (c.l ?? []).sort((a, b) => a.gun - b.gun), hata: c.hata ?? null };
  const yer = gunler(t), sonuc = new Map();
  yer.forEach(([, bit, gun], i) => {
    if (sonuc.has(gun)) return;
    const p = tarihsiz(t.slice(bit, yer[i + 1]?.[0])), l = saatler(p);
    const cift = l.findIndex((x, n) => ciftMi(x, l[n + 1])), s = cift >= 0 ? l[cift] : l.find((x) => x.tam) ?? (l.length === 1 ? l[0] : null);
    if (s && s.d < 1440) sonuc.set(gun, { gun, bas: s.d });
    else if (IZIN.test(p)) sonuc.set(gun, { gun, izin: true });
  });
  return { l: [...sonuc.values()].sort((a, b) => a.gun - b.gun), hata: null };
}
