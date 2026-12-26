// Regl takibi: başlangıç girilir, ortalamaya göre kalan gün yazar.
import { donguOzeti, baslangicEkle, no, gunden } from './regl.js';
import { $, kayit, degistir, bugun, kisa, gunAdi, tarih, tarihAd, bilgi, pencere, kapat } from './ortak.js';

let ay = 0;
export const sifirla = () => { ay = 0; };
export const ozet = () => donguOzeti(kayit.regl, bugun());
export const kalanYaz = (o) => (o.kalan > 0 ? `${o.kalan} gün kaldı` : o.kalan === 0 ? 'Bugün bekleniyor' : `${-o.kalan} gün gecikti`);
export function sayfa() {
  const o = ozet(), r = kayit.regl, surer = o.son && o.gun >= 1 && o.gun <= r.sure;
  const ust = !o.son ? `<section class="kutu soru regl"><h2>Son reglin ne zaman başladı?</h2><p>İlk günü girince bir sonrakine ortalama kaç gün kaldığını yazarım.</p>${tuslar()}</section>`
    : `<section class="kutu regl"><p class="tur">${surer ? `Reglin ${o.gun}. günü` : `Döngünün ${o.gun}. günü`}</p><p class="buyuk no">${o.kalan > 0 ? `${o.kalan} <span>gün kaldı</span>` : o.kalan === 0 ? '<span>Bugün bekleniyor</span>' : `${-o.kalan} <span>gün gecikti</span>`}</p>
      <div class="yol" aria-hidden="true"><i style="width:${Math.max(0, Math.min(100, (o.gun - 1) / o.ort * 100))}%"></i></div><p class="ne">Tahmini başlangıç ${kisa(o.sonraki)}, ${gunAdi(o.sonraki)}</p>${tuslar()}</section>`;
  return `<header class="ust"><div><h1>Regl takibi</h1><p>${o.sayi ? `Son ${o.sayi} döngünün ortalaması ${o.ort} gün` : `Şimdilik ${o.ort} günlük döngüye göre`}</p></div></header>${ust}${takvim(o)}
    <section class="ayar">${o.sayi ? '' : sayac('dongu', 'Döngün kaç gün?', r.dongu)}${sayac('sure', 'Regl kaç gün sürüyor?', r.sure)}</section>
    ${o.son ? `<h2 class="baslik">Geçmiş</h2><ol class="gunler">${[...r.baslar].sort().reverse().map((t, i, l) => `<li><button type="button" data-regl-gun="${t}"><b>${kisa(t)} ${tarih(t).getFullYear()}</b><span class="no">${i ? `${no(l[i - 1]) - no(t)} gün` : 'Sürüyor'}</span><small>${gunAdi(t)}</small></button></li>`).join('')}</ol>` : ''}
    <p class="dip">Bu bir tahmindir, kesin gün ya da korunma yöntemi değildir. Döngü 21 günden kısa ya da 35 günden uzun sürüyorsa bir doktora danışmak iyi olur.</p>`;
}
const tuslar = () => '<div class="cikis"><button type="button" class="regl" data-regl-bugun>Bugün başladı</button><button type="button" class="uc" data-regl-sec>Başka gün</button></div>';
const sayac = (ad, soru, d) => `<div class="sayac"><span>${soru}</span><button type="button" data-sayac="${ad}" data-adim="-1" aria-label="Azalt">−</button><b class="no">${d}</b><button type="button" data-sayac="${ad}" data-adim="1" aria-label="Artır">+</button></div>`;
function takvim(o) {
  const b = new Date(), ilk = new Date(b.getFullYear(), b.getMonth() + ay, 1), gunSayisi = new Date(ilk.getFullYear(), ilk.getMonth() + 1, 0).getDate(), sure = kayit.regl.sure, su = bugun();
  const dolu = new Set(kayit.regl.baslar.flatMap((t) => Array.from({ length: sure }, (_, i) => gunden(no(t) + i)))), tahmin = new Set();
  if (o.son) for (let d = 1; d <= 6; d++) for (let i = 0; i < sure; i++) tahmin.add(gunden(no(o.son) + o.ort * d + i));
  const g = Array.from({ length: gunSayisi }, (_, i) => { const t = tarihAd(new Date(ilk.getFullYear(), ilk.getMonth(), i + 1)), s = dolu.has(t) && t <= su ? 'dolu' : (dolu.has(t) || tahmin.has(t)) && t >= su ? 'tahmin' : ''; return `<button type="button" class="no ${s} ${t === su ? 'su' : ''}" data-regl-gun="${t}" ${t > su ? 'disabled' : ''} aria-label="${kisa(t)}${s ? s === 'dolu' ? ', regl' : ', tahmin' : ''}">${i + 1}</button>`; });
  return `<section class="takvim"><div class="gezin"><button type="button" data-regl-ay="-1" aria-label="Önceki ay">‹</button><h2>${ilk.toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' })}</h2><button type="button" data-regl-ay="1" aria-label="Sonraki ay">›</button></div>
    <div class="ay">${['Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct', 'Pz'].map((x) => `<span>${x}</span>`).join('')}${'<i></i>'.repeat((ilk.getDay() + 6) % 7)}${g.join('')}</div><p class="anahtar"><i class="dolu"></i>Regl <i class="tahmin"></i>Tahmin</p></section>`;
}
function ekle(t) {
  if (!t || t > bugun()) return bilgi('İleri bir tarih girilemez');
  const y = baslangicEkle(kayit.regl.baslar, t), geri = degistir('regl', { ...kayit.regl, baslar: y.baslar });
  kapat(); bilgi(y.duzeltme ? 'Başlangıç günü düzeltildi' : 'Başlangıç kaydedildi', geri);
}
export function tikla(d) {
  if ('reglBugun' in d) ekle(bugun());
  else if ('reglSec' in d) pencere(`<h2>Regl ne zaman başladı?</h2><p>İlk günü seç.</p><label class="elle">Gün <input type="date" data-regl-tarih max="${bugun()}" value="${bugun()}"></label><button type="button" class="ana" data-regl-kaydet>Kaydet</button><button class="duz">Vazgeç</button>`);
  else if ('reglKaydet' in d) ekle($('[data-regl-tarih]').value);
  else if (d.reglAy) { ay += +d.reglAy; degistir('regl', kayit.regl); }
  else if (d.reglGun) { const var_ = kayit.regl.baslar.includes(d.reglGun); pencere(`<h2>${kisa(d.reglGun)}</h2><p>${gunAdi(d.reglGun)}</p>${var_ ? `<button class="ana">Tamam</button><button type="button" class="duz sil" data-regl-sil="${d.reglGun}">Bu başlangıcı sil</button>` : `<button type="button" class="ana" data-regl-basla="${d.reglGun}">Regl bu gün başladı</button><button class="duz">Vazgeç</button>`}`); }
  else if (d.reglBasla) ekle(d.reglBasla);
  else if (d.reglSil) { const geri = degistir('regl', { ...kayit.regl, baslar: kayit.regl.baslar.filter((x) => x !== d.reglSil) }); kapat(); bilgi('Başlangıç silindi', geri); }
  else if (d.sayac) { const [az, cok] = d.sayac === 'dongu' ? [20, 45] : [2, 10]; degistir('regl', { ...kayit.regl, [d.sayac]: Math.max(az, Math.min(cok, kayit.regl[d.sayac] + +d.adim)) }); }
  else return false;
  return true;
}
