// Döngü hesabı: bir döngü, bir başlangıçtan sonraki başlangıca kadar geçen gündür. Tarihler 'YYYY-AA-GG'.
const GUN = 86400000;
export const no = (t) => { const [y, a, g] = t.split('-').map(Number); return Date.UTC(y, a - 1, g) / GUN; };
export const gunden = (n) => new Date(n * GUN).toISOString().slice(0, 10);
export const fark = (a, b) => no(b) - no(a);

/** Ortalama son 6 döngüden çıkar. 15 günden kısa ya da 60 günden uzun aralık, unutulmuş kayıt sayılır ve katılmaz. */
export function donguOzeti({ baslar = [], dongu = 28 }, bugun) {
  const l = [...new Set(baslar)].sort(), aralik = l.slice(1).map((x, i) => fark(l[i], x));
  const gecerli = aralik.filter((x) => x >= 15 && x <= 60).slice(-6);
  const ort = gecerli.length ? Math.round(gecerli.reduce((a, b) => a + b, 0) / gecerli.length) : dongu, son = l.at(-1);
  if (!son) return { son: null, ort, sayi: 0 };
  const sonraki = gunden(no(son) + ort);
  return { son, ort, sayi: gecerli.length, sonraki, kalan: fark(bugun, sonraki), gun: fark(son, bugun) + 1, aralik };
}
/** Yeni başlangıç. Var olan bir başlangıca 10 günden yakınsa ikinci döngü değil, düzeltmedir. */
export function baslangicEkle(baslar, t) {
  const yakin = baslar.find((x) => Math.abs(fark(x, t)) < 10);
  return { baslar: [...baslar.filter((x) => x !== yakin), t].sort(), duzeltme: !!yakin && yakin !== t };
}
