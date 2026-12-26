// Molalar (bugünün planı) ve Vardiya (haftalık plan) sayfaları.
import { gunAkisi, saat, sureYaz, kalanHak, vardiyaOku, KURAL, AD } from './plan.js';
import { $, h, GUNLER, kayit, sakla, bugun, simdiDk, gunAdi, kisa, tarihAd, bilgi, pencere, kapat } from './ortak.js';

let bakilan = null, hafta = 0;
export const sifirla = () => { bakilan = null; hafta = 0; };
const haftaGunleri = (n) => { const d = new Date(); d.setDate(d.getDate() - ((d.getDay() + 6) % 7) + n * 7); return GUNLER.map((_, i) => tarihAd(new Date(d.getFullYear(), d.getMonth(), d.getDate() + i))); };
export const aralik = (g) => `${saat(g.bas)} – ${saat(g.bas + KURAL.vardiya)}`;
function yaz(ad, deger) {
  const once = kayit.gun[ad] ? structuredClone(kayit.gun[ad]) : undefined;
  if (deger) kayit.gun[ad] = deger; else delete kayit.gun[ad];
  sakla(); return () => { if (once) kayit.gun[ad] = once; else delete kayit.gun[ad]; sakla(); };
}
// ---- Bugün
export function gunSayfasi() {
  const ad = bakilan ?? bugun(), g = kayit.gun[ad], buGun = ad === bugun(), su = simdiDk();
  const ust = `<header class="ust"><div>${buGun ? '' : '<button type="button" class="duz geri" data-bugune>Bugüne dön</button>'}<h1>${buGun ? 'Bugün' : gunAdi(ad)}</h1><p>${buGun ? `${gunAdi(ad)}, ` : ''}${kisa(ad)}</p></div>${g ? `<button type="button" class="hap no" data-duzenle="${ad}" aria-label="Vardiyayı değiştir">${g.izin ? 'İzin' : aralik(g)}</button>` : ''}</header>${g && !g.izin && g.yemek != null ? `<button type="button" class="yemek-satir" data-yemek-sec="${ad}"><span>Yemek saati</span><b class="no">${saat(g.yemek)}</b><small>Değiştir</small></button>` : ''}`;
  if (!g) return `${ust}<section class="kutu soru"><h2>Vardiyan kaçta başlıyor?</h2><p>10 saat olarak hesaplarım.</p>${basSec(null)}</section>`;
  if (g.izin) return `${ust}<section class="kutu soru"><h2>${buGun ? 'Bugün izinlisin' : 'İzin günü'}</h2><p style="margin:0">${sonrakiVardiya(ad)}</p></section>`;
  if (g.yemek == null) return `${ust}<section class="kutu soru"><h2>Yemek molan kaçta?</h2><p>Mola ve takiplerini buna göre yerleştireceğim.</p>${yemekSec(g)}</section>`;
  const v = { ...g, simdi: buGun && su >= g.bas ? su : null }, p = gunAkisi(v);
  return ust + (buGun ? siradaki(g, p, su) : '') + cizgi(g, p, buGun ? su : null);
}
export function sonrakiVardiya(ad) {
  const s = Object.keys(kayit.gun).filter((x) => x > ad && !kayit.gun[x].izin).sort()[0];
  return s ? `Sıradaki vardiyan ${gunAdi(s)}, ${h(aralik(kayit.gun[s]))}.` : 'Sıradaki vardiyan henüz girilmemiş.';
}
function siradaki(g, p, su) {
  const son = g.bas + KURAL.vardiya, hak = kalanHak(g.yapilan ?? []);
  if (su >= son) return `<section class="kutu soru"><h2>Vardiyan bitti</h2><p style="margin:0">${hak.mola + hak.takip ? `Kullanılmayan: ${hak.mola} mola, ${hak.takip} takip.` : 'Bütün mola ve takiplerini kullandın.'}</p></section>`;
  const icinde = (g.yapilan ?? []).find((x) => su >= x.saat && su < x.saat + KURAL.sure), yemekte = su >= g.yemek && su < g.yemek + KURAL.yemek;
  const n = p.akis.find((x) => !x.bitti && x.saat >= su);
  const once = su < g.bas; let r;
  if (once) r = ['uc', 'Vardiyan başlıyor', saat(g.bas), `${sureYaz(g.bas - su)} sonra`];
  else if (icinde) r = [icinde.tur, icinde.tur === 'mola' ? 'Moladasın' : 'Takiptesin', saat(icinde.saat + KURAL.sure), `${icinde.saat + KURAL.sure - su} dk sonra dönüyorsun`];
  else if (yemekte) r = ['yemek', 'Yemektesin', saat(g.yemek + KURAL.yemek), `${g.yemek + KURAL.yemek - su} dk sonra dönüyorsun`];
  else if (!n) r = ['uc', 'Hepsini kullandın', saat(son), `Vardiyanın bitmesine ${sureYaz(son - su)} var`];
  else { const f = n.saat - su; r = [n.tur, `Sıradaki: ${AD[n.tur]}`, saat(n.saat), f <= 5 ? (n.tur === 'yemek' ? 'Birazdan yemek molan' : 'Şimdi isteyebilirsin') : `${sureYaz(f)} sonra`]; }
  const takipKapali = su + KURAL.sure > KURAL.takipSon;
  const tus = (t, ad, kapali, alt) => `<button type="button" class="${t}" data-cik="${t}" ${kapali ? 'disabled' : ''}>${ad}<small>${alt}</small></button>`;
  return `<section class="kutu siradaki ${r[0]}"><p class="tur">${r[1]}</p><p class="buyuk no">${r[2]}</p><p class="ne">${r[3]}</p>
    ${icinde || yemekte ? '' : `<div class="cikis">${tus('mola', 'Molaya çıktım', once || !hak.mola, !hak.mola ? 'Hepsi bitti' : once ? 'Vardiya başlayınca' : 'Şimdi, kalanı ayarla')}${tus('takip', 'Takibe çıktım', once || !hak.takip || takipKapali, !hak.takip ? 'Hepsi bitti' : takipKapali ? '18:00’den sonra yok' : once ? 'Vardiya başlayınca' : 'Şimdi, kalanı ayarla')}</div>`}
    ${icinde || once ? '' : `<div class="cikis-alt">${hak.mola + hak.takip ? `<button type="button" data-cikis-sec="${n?.tur === 'takip' ? 'takip' : 'mola'}">Başka saatte çıktım</button>` : ''}${yemekte ? `<button type="button" data-yemek-sec="${bugun()}">Yemek saatini düzelt</button>` : su < g.yemek ? '<button type="button" data-yemege-ciktim>Yemeğe çıktım</button>' : ''}</div>`}
    ${kalanlar(g, p, su, hak, takipKapali)}
    ${p.kayip.takip && !takipKapali ? `<p class="uyari">18:00’e kadar ${p.kayip.takip} takip sığmıyor.</p>` : ''}</section>`;
}
/** Mola, takip ve yemek ayrı ayrı: kaç tane kaldı, en yakını kaçta, ne kadar var. */
function kalanlar(g, p, su, hak, takipKapali) {
  const sira = (t) => p.akis.find((x) => x.tur === t && !x.bitti && x.saat >= su);
  const kutu = (t, kac, x, yok) => `<li class="${t}"><b>${AD[t]}</b><span>${kac}</span><strong class="no">${x ? saat(x.saat) : '–'}</strong><small>${x ? (x.saat - su < 1 ? 'Şimdi' : `${sureYaz(x.saat - su)} sonra`) : yok}</small></li>`;
  const kac = (n) => (n ? `${n} kaldı` : 'Bitti'), y = su < g.yemek ? { saat: g.yemek } : null, yemekte = !y && su < g.yemek + KURAL.yemek;
  return `<ul class="kalan" aria-label="Kalan haklar">${kutu('mola', kac(hak.mola), sira('mola'), hak.mola ? 'Sığmıyor' : 'Hepsi kullanıldı')}${kutu('takip', kac(hak.takip), sira('takip'), !hak.takip ? 'Hepsi kullanıldı' : takipKapali ? '18:00 geçti' : 'Sığmıyor')}${kutu('yemek', y ? '1 kaldı' : yemekte ? 'Sürüyor' : 'Bitti', y, yemekte ? 'Yemektesin' : `${saat(g.yemek)} çıktın`)}</ul>`;
}
function cizgi(g, p, su) {
  const son = p.son, s = []; let bitis = g.bas;
  const ara = (d) => d > 0 ? `<li class="ara" style="height:${Math.round(18 + Math.min(d, 150) * .34)}px"><i style="grid-column:2"></i><span>${sureYaz(d)}</span></li>` : '';
  s.push(`<li class="uc"><time>${saat(g.bas)}</time><i></i><b>Vardiya başlıyor</b></li>`);
  const n = su == null ? null : p.akis.find((x) => !x.bitti && x.saat >= su);
  for (const x of p.akis) {
    s.push(ara(x.saat - bitis)); bitis = x.saat + (x.tur === 'yemek' ? KURAL.yemek : KURAL.sure);
    const durum = x.bitti ? 'Çıktın' : `${x.tur === 'yemek' ? KURAL.yemek : KURAL.sure} dk`;
    s.push(`<li class="olay ${x.tur}${x.bitti ? ' bitti' : ''}${x === n ? ' simdi' : ''}"><time>${saat(x.saat)}</time><i></i>${x.bitti ? `<button type="button" data-yapilan="${x.no}"><b>${AD[x.tur]}</b><span class="durum">${durum}, düzelt</span></button>` : `<button type="button" ${x.tur === 'yemek' ? `data-yemek-sec="${bakilan ?? bugun()}"` : su == null || su < g.bas ? 'disabled' : `data-cikis-sec="${x.tur}"`}><b>${AD[x.tur]}</b><span class="durum">${durum}</span></button>`}</li>`);
  }
  s.push(ara(son - bitis), `<li class="uc"><time>${saat(son)}</time><i></i><b>Vardiya bitiyor</b></li>`);
  return `<ol class="cizgi">${s.join('')}</ol>`;
}

// ---- Hafta
export function haftaSayfasi() {
  const l = haftaGunleri(hafta);
  return `<div class="gezin"><button type="button" data-hafta="-1" aria-label="Önceki hafta">‹</button><h1>${hafta === 0 ? 'Bu hafta' : hafta === 1 ? 'Gelecek hafta' : `${kisa(l[0])} haftası`}</h1><button type="button" data-hafta="1" aria-label="Sonraki hafta">›</button></div>
    <ol class="gunler">${l.map((ad) => { const g = kayit.gun[ad]; return `<li><button type="button" data-gun="${ad}" class="${g ? '' : 'bos'} ${ad === bugun() ? 'bugun' : ''}"><b>${gunAdi(ad)}</b><span class="no">${!g ? 'Gir' : g.izin ? 'İzin' : aralik(g)}</span><small>${kisa(ad)}</small></button>${g && !g.izin ? `<button type="button" class="yemek-ekle ${g.yemek == null ? '' : 'var'}" data-yemek-sec="${ad}">${g.yemek == null ? 'Yemek ekle' : `Yemek <b class="no">${saat(g.yemek)}</b>`}</button>` : ''}</li>`; }).join('')}</ol>
    <label class="ana dosya">Fotoğraftan doldur<input type="file" accept="image/*" data-foto></label><button type="button" class="duz" data-yazidan>Yazıyı yapıştırarak doldur</button>`;
}

// ---- Seçiciler ve pencere
const tuslar = (l, secili, ad) => `<div class="saatler">${l.map((d) => `<button type="button" class="no" data-${ad}="${d}" aria-pressed="${d === secili}">${saat(d)}</button>`).join('')}`;
/** Saat ve dakika tekerleği. iPhone'un boş saat kutusu fark edilmediği için iki ayrı seçim kutusu kullanılır. */
const saatSec = (ad, d, [ilk, son], adim = 5) => {
  const ops = (l, sec) => l.map((x) => `<option value="${x}" ${x === sec ? 'selected' : ''}>${String(x % 24).padStart(2, '0')}</option>`).join(''), dk = Array.from({ length: 60 / adim }, (_, i) => i * adim);
  if (!dk.includes(d % 60)) dk.push(d % 60);
  return `<div class="saat-sec" data-sec="${ad}"><span>Saat</span><select aria-label="Saat">${ops(Array.from({ length: son - ilk + 1 }, (_, i) => ilk + i), Math.floor(d / 60))}</select><b>:</b><select aria-label="Dakika">${dk.sort((x, y) => x - y).map((x) => `<option value="${x}" ${x === d % 60 ? 'selected' : ''}>${String(x).padStart(2, '0')}</option>`).join('')}</select></div>`;
};
const secilen = (ad) => { const [s, d] = document.querySelectorAll(`#pencere [data-sec=${ad}] select`); return +s.value * 60 + +d.value; };
const vardiyaSaatleri = (g) => [Math.floor(g.bas / 60), Math.floor((g.bas + KURAL.vardiya - 1) / 60)];
const basTus = (secili, izin) => `${tuslar([480, 540, 600, 660, 720, 780, 840], secili, 'bas')}<button type="button" data-izin aria-pressed="${!!izin}">İzin</button></div>`;
const basSec = () => `${basTus(null)}<button type="button" class="duz" data-duzenle="${bakilan ?? bugun()}">Başka saat seç</button>`;
const yemekTus = (g) => `${tuslar(Array.from({ length: 12 }, (_, i) => g.bas + 120 + i * 30), g.yemek, 'yemek')}</div>`;
const yemekSec = (g) => `${yemekTus(g)}<button type="button" class="duz" data-yemek-sec="${bakilan ?? bugun()}">Başka saat seç</button>`;
function duzenle(ad) {
  const g = kayit.gun[ad]; $('#pencere').dataset.gun = ad;
  pencere(`<h2>${gunAdi(ad)}</h2><p>${kisa(ad)}</p><h3>Vardiya başlangıcı</h3>${basTus(g?.izin ? null : g?.bas ?? null, g?.izin)}${saatSec('bas', g?.bas ?? 480, [0, 14])}<button type="button" class="ana" data-bas-kaydet>Kaydet</button>
    ${g && !g.izin ? `<button type="button" class="duz" data-yemek-sec="${ad}">${g.yemek == null ? 'Yemek saati ekle' : `Yemek ${saat(g.yemek)}, değiştir`}</button>` : ''}${g ? '<button type="button" class="duz sil" data-bosalt>Bu günü boşalt</button>' : ''}<button class="duz">Kapat</button>`);
}
function yemekPencere(ad) {
  const g = kayit.gun[ad]; $('#pencere').dataset.gun = ad;
  pencere(`<h2>Yemek saati</h2><p>${gunAdi(ad)}, ${kisa(ad)}. Molalar buna göre yeniden dağılır.</p>${yemekTus(g)}<h3>Ya da tam saati seç</h3>${saatSec('yemek', g.yemek ?? g.bas + 300, vardiyaSaatleri(g))}<button type="button" class="ana" data-yemek-kaydet>Kaydet</button><button class="duz">Vazgeç</button>`);
}
/** Gerçekte kaçta çıktı: planlanandan erken ya da geç olabilir, kalanlar buna göre yeniden dağılır. */
function cikisPencere(tur) {
  const ad = bugun(), g = kayit.gun[ad], hak = kalanHak(g.yapilan ?? []), l = ['mola', 'takip'].filter((t) => hak[t]); if (!l.includes(tur)) tur = l[0];
  $('#pencere').dataset.gun = ad;
  pencere(`<h2>Kaçta çıktın?</h2><p>Kalan molaların buna göre yeniden dağılır.</p><div class="turler" role="radiogroup" aria-label="Neye çıktın">${l.map((t) => `<label><input type="radio" name="tur" value="${t}" ${t === tur ? 'checked' : ''}><span>${AD[t]}</span></label>`).join('')}</div>${saatSec('cikis', Math.min(simdiDk(), g.bas + KURAL.vardiya - 1), vardiyaSaatleri(g), 1)}<button type="button" class="ana" data-cikis-kaydet>Kaydet</button><button class="duz">Vazgeç</button>`);
}
/** Bir çıkışın olamayacağı durumun nedeni; sorun yoksa boş. */
function cikisHatasi(ad, g, tur, d, haric = -1) {
  if (d < g.bas || d >= g.bas + KURAL.vardiya) return 'Bu saat vardiyanın dışında';
  if (ad === bugun() && d > simdiDk()) return 'Bu saat henüz gelmedi';
  if (tur === 'takip' && d + KURAL.sure > KURAL.takipSon) return 'Takip 18:00’de bitmiş olmalı';
  return (g.yapilan ?? []).some((x, i) => i !== haric && Math.abs(x.saat - d) < KURAL.sure) ? 'Bu saatte zaten bir çıkışın var' : '';
}
function yazidan(resim) {
  pencere(`<h2>${resim ? 'Fotoğraftan doldur' : 'Yazıdan doldur'}</h2><p>${resim ? 'Yazıyı telefonunda okuyorum, fotoğraf hiçbir yere gönderilmiyor.' : 'Vardiya yazısını yapıştır.'}</p>
    ${resim ? `<img class="onizleme" src="${resim}" alt="Seçtiğin vardiya fotoğrafı"><p class="okuma" role="status">Hazırlanıyor</p>` : ''}
    <div class="sonuc" ${resim ? 'hidden' : ''}><label class="alan">Listede birden çok kişi varsa adın<input type="text" data-listeadi autocomplete="off" value="${h(kayit.listeAdi)}" placeholder="Listede yazdığı gibi"></label>
    <h3>Bulduğum vardiyalar</h3><p class="bulunan" aria-live="polite">Henüz yok</p>
    <button type="button" class="ana" data-doldur disabled>${hafta === 0 ? 'Bu haftaya' : hafta === 1 ? 'Gelecek haftaya' : 'Seçili haftaya'} yaz</button>
    <label class="alan">${resim ? 'Okuduğum yazı, yanlışsa düzelt' : 'Vardiya yazısı'}<textarea data-metin placeholder="Pazartesi 08:00-18:00&#10;Salı izin&#10;Çarşamba 14:00-00:00"></textarea></label></div><button class="duz">Vazgeç</button>`);
}
function bulunanlar() {
  const m = $('[data-metin]').value, { l, hata } = vardiyaOku(m, $('[data-listeadi]').value.trim());
  $('.bulunan').textContent = l.length ? l.map((x) => `${GUNLER[x.gun]}: ${x.izin ? 'izin' : aralik(x)}`).join('\n') : !m.trim() ? 'Henüz yok' : hata === 'kisi' ? 'Listede birden çok kişi var. Yukarıya adını listede yazdığı gibi yaz.' : hata === 'satir' ? 'Satırdaki bütün günleri okuyamadım. Aşağıdaki yazıyı düzelt ya da daha net bir fotoğraf dene.' : 'Gün ve saat bulamadım. Aşağıya örnekteki gibi yazabilirsin.';
  $('[data-doldur]').disabled = !l.length; return l;
}
async function fotografOku(dosya) {
  const resim = URL.createObjectURL(dosya); yazidan(resim);
  const p = $('#pencere form'), dur = p.querySelector('.okuma'), burada = () => p.isConnected && $('#pencere').open;
  try {
    const { yaziOku } = await import('./foto.js');
    const m = await yaziOku(dosya, (x) => { dur.textContent = x; });
    if (!burada()) return;
    p.querySelector('[data-metin]').value = m; dur.textContent = 'Okudum. Yazmadan önce fotoğrafla karşılaştır.';
  } catch (e) { console.error(e); if (!burada()) return; dur.textContent = 'Fotoğrafı okuyamadım. İnternetini kontrol edip yeniden dene ya da aşağıya elle yaz.'; }
  finally { setTimeout(() => URL.revokeObjectURL(resim), 60000); }
  p.querySelector('.sonuc').hidden = false; bulunanlar();
}
// Başlangıç değişince yeni vardiyaya uyan yemek saati ve çıkışlar korunur.
const gunBas = (ad, bas) => { const g = kayit.gun[ad], son = bas + KURAL.vardiya; return !g || g.izin ? { bas, yemek: null, yapilan: [] } : { ...g, bas, yemek: g.yemek != null && g.yemek >= bas && g.yemek + KURAL.yemek <= son ? g.yemek : null, yapilan: (g.yapilan ?? []).filter((x) => x.saat >= bas && x.saat < son) }; };
const yemekYaz = (ad, d) => { const g = kayit.gun[ad]; if (d < g.bas || d + KURAL.yemek > g.bas + KURAL.vardiya) return bilgi('Bu saat vardiyanın dışında'); const geri = yaz(ad, { ...g, yemek: d }); if ($('#pencere').open) kapat(); bilgi(`Yemek ${saat(d)}, molalar güncellendi`, geri); };


export function tikla(d) {
  const pen = $('#pencere').open, ad = pen ? $('#pencere').dataset.gun : bakilan ?? bugun(), g = kayit.gun[ad], tazele = () => { if (pen) duzenle(ad); };
  if (d.hafta) { hafta += +d.hafta; sakla(); }
  else if (d.gun) { const x = kayit.gun[d.gun]; if (x && !x.izin) { bakilan = d.gun; return 'mola'; } duzenle(d.gun); }
  else if ('bugune' in d) { bakilan = null; sakla(); }
  else if (d.duzenle) duzenle(d.duzenle);
  else if (d.bas) { yaz(ad, gunBas(ad, +d.bas)); tazele(); }
  else if ('izin' in d) { yaz(ad, { izin: true }); tazele(); }
  else if ('basKaydet' in d) { const b = secilen('bas'); if (b + KURAL.vardiya > 1440) { bilgi('Vardiya gece 12’yi geçiyor, en geç 14:00'); return true; } const geri = yaz(ad, gunBas(ad, b)); kapat(); bilgi('Vardiya kaydedildi', geri); }
  else if (d.yemek) yemekYaz(ad, +d.yemek);
  else if (d.yemekSec) yemekPencere(d.yemekSec);
  else if ('yemekKaydet' in d) yemekYaz(ad, secilen('yemek'));
  else if ('yemegeCiktim' in d) yemekYaz(ad, simdiDk());
  else if (d.cikisSec) cikisPencere(d.cikisSec);
  else if ('cikisKaydet' in d) { const tur = $('#pencere [name=tur]:checked').value, s = secilen('cikis'), hata = cikisHatasi(ad, g, tur, s); if (hata) { bilgi(hata); return true; } const geri = yaz(ad, { ...g, yapilan: [...(g.yapilan ?? []), { tur, saat: s }] }); kapat(); bilgi(`${AD[tur]} ${saat(s)} yazıldı, plan güncellendi`, geri); }
  else if (d.yapilanKaydet) { const i = +d.yapilanKaydet, s = secilen('yapilan'), hata = cikisHatasi(ad, g, g.yapilan[i].tur, s, i); if (hata) { bilgi(hata); return true; } const geri = yaz(ad, { ...g, yapilan: g.yapilan.map((x, n) => (n === i ? { ...x, saat: s } : x)) }); kapat(); bilgi('Saat düzeltildi', geri); }
  else if ('bosalt' in d) { const geri = yaz(ad, null); kapat(); bilgi('Gün boşaltıldı', geri); }
  else if (d.cik) { const geri = yaz(ad, { ...g, yapilan: [...(g.yapilan ?? []), { tur: d.cik, saat: simdiDk() }] }); $('[data-sayfa=mola]').scrollTop = 0; bilgi(`${d.cik === 'mola' ? 'Molan' : 'Takibin'} başladı, plan güncellendi`, geri); }
  else if (d.yapilan) { const x = g.yapilan[+d.yapilan]; $('#pencere').dataset.gun = ad; pencere(`<h2>${AD[x.tur]}</h2><p>Kaçta çıktığını düzeltebilirsin.</p>${saatSec('yapilan', x.saat, vardiyaSaatleri(g), 1)}<button type="button" class="ana" data-yapilan-kaydet="${d.yapilan}">Kaydet</button><button type="button" class="duz sil" data-kaldir="${d.yapilan}">Bunu kullanmadım, kaldır</button><button class="duz">Vazgeç</button>`); }
  else if (d.kaldir) { const geri = yaz(ad, { ...g, yapilan: g.yapilan.filter((_, i) => i !== +d.kaldir) }); kapat(); bilgi('Kaldırıldı', geri); }
  else if ('yazidan' in d) yazidan();
  else if ('doldur' in d) {
    const l = haftaGunleri(hafta), once = structuredClone(kayit.gun), b = bulunanlar(); kayit.listeAdi = $('[data-listeadi]').value.trim();
    for (const x of b) kayit.gun[l[x.gun]] = x.izin ? { izin: true } : gunBas(l[x.gun], x.bas);
    sakla(); kapat(); bilgi(`${b.length} gün yazıldı`, () => { kayit.gun = once; sakla(); });
  } else return false;
  return true;
}
export function girdi(t) { if (t.matches('[data-metin],[data-listeadi]')) bulunanlar(); }
export function secildi(t) { if (t.matches('[data-foto]') && t.files[0]) { fotografOku(t.files[0]); t.value = ''; } }
