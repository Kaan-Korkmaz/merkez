// Molalar (bugünün planı) ve Vardiya (haftalık plan) sayfaları.
import { gunAkisi, saat, dakika, sureYaz, kalanHak, vardiyaOku, KURAL, AD } from './plan.js';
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
  const ust = `<header class="ust"><div>${buGun ? '' : '<button type="button" class="duz geri" data-bugune>Bugüne dön</button>'}<h1>${buGun ? 'Bugün' : gunAdi(ad)}</h1><p>${buGun ? `${gunAdi(ad)}, ` : ''}${kisa(ad)}</p></div>${g ? `<button type="button" class="hap no" data-duzenle="${ad}" aria-label="Vardiyayı değiştir">${g.izin ? 'İzin' : aralik(g)}</button>` : ''}</header>`;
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
  if (su < g.bas) return '';
  const icinde = (g.yapilan ?? []).find((x) => su >= x.saat && su < x.saat + KURAL.sure), yemekte = su >= g.yemek && su < g.yemek + KURAL.yemek;
  const n = p.akis.find((x) => !x.bitti && x.saat >= su);
  let r;
  if (icinde) r = [icinde.tur, icinde.tur === 'mola' ? 'Moladasın' : 'Takiptesin', saat(icinde.saat + KURAL.sure), `${icinde.saat + KURAL.sure - su} dk sonra dönüyorsun`];
  else if (yemekte) r = ['yemek', 'Yemektesin', saat(g.yemek + KURAL.yemek), `${g.yemek + KURAL.yemek - su} dk sonra dönüyorsun`];
  else if (!n) r = ['uc', 'Hepsini kullandın', saat(son), `Vardiyanın bitmesine ${sureYaz(son - su)} var`];
  else { const f = n.saat - su; r = [n.tur, `Sıradaki: ${AD[n.tur]}`, saat(n.saat), f <= 5 ? (n.tur === 'yemek' ? 'Birazdan yemek molan' : 'Şimdi isteyebilirsin') : `${sureYaz(f)} sonra`]; }
  const takipKapali = su + KURAL.sure > KURAL.takipSon;
  const tus = (t, ad, kapali, alt) => `<button type="button" class="${t}" data-cik="${t}" ${kapali ? 'disabled' : ''}>${ad}<small>${alt}</small></button>`;
  return `<section class="kutu siradaki ${r[0]}"><p class="tur">${r[1]}</p><p class="buyuk no">${r[2]}</p><p class="ne">${r[3]}</p>
    ${icinde || yemekte ? '' : `<div class="cikis">${tus('mola', 'Molaya çıktım', !hak.mola, hak.mola ? `${hak.mola} hakkın var` : 'Hepsi bitti')}${tus('takip', 'Takibe çıktım', !hak.takip || takipKapali, !hak.takip ? 'Hepsi bitti' : takipKapali ? '18:00’den sonra yok' : `${hak.takip} hakkın var`)}</div>`}
    ${p.kayip.takip && !takipKapali ? `<p class="uyari">18:00’e kadar ${p.kayip.takip} takip sığmıyor.</p>` : ''}</section>`;
}
function cizgi(g, p, su) {
  const son = p.son, s = []; let bitis = g.bas;
  const ara = (d) => d > 0 ? `<li class="ara" style="height:${Math.round(18 + Math.min(d, 150) * .34)}px"><i style="grid-column:2"></i><span>${sureYaz(d)}</span></li>` : '';
  s.push(`<li class="uc"><time>${saat(g.bas)}</time><i></i><b>Vardiya başlıyor</b></li>`);
  const n = su == null ? null : p.akis.find((x) => !x.bitti && x.saat >= su);
  for (const x of p.akis) {
    s.push(ara(x.saat - bitis)); bitis = x.saat + (x.tur === 'yemek' ? KURAL.yemek : KURAL.sure);
    const durum = x.bitti ? 'Çıktın' : `${x.tur === 'yemek' ? KURAL.yemek : KURAL.sure} dk`;
    s.push(`<li class="olay ${x.tur}${x.bitti ? ' bitti' : ''}${x === n ? ' simdi' : ''}"><time>${saat(x.saat)}</time><i></i>${x.bitti ? `<button type="button" data-yapilan="${x.no}"><b>${AD[x.tur]}</b><span class="durum">${durum}, düzelt</span></button>` : `<button type="button" ${x.tur === 'yemek' ? `data-duzenle="${bakilan ?? bugun()}"` : 'disabled'}><b>${AD[x.tur]}</b><span class="durum">${durum}</span></button>`}</li>`);
  }
  s.push(ara(son - bitis), `<li class="uc"><time>${saat(son)}</time><i></i><b>Vardiya bitiyor</b></li>`);
  return `<ol class="cizgi">${s.join('')}</ol>`;
}

// ---- Hafta
export function haftaSayfasi() {
  const l = haftaGunleri(hafta);
  return `<div class="gezin"><button type="button" data-hafta="-1" aria-label="Önceki hafta">‹</button><h1>${hafta === 0 ? 'Bu hafta' : hafta === 1 ? 'Gelecek hafta' : `${kisa(l[0])} haftası`}</h1><button type="button" data-hafta="1" aria-label="Sonraki hafta">›</button></div>
    <ol class="gunler">${l.map((ad) => { const g = kayit.gun[ad]; return `<li><button type="button" data-gun="${ad}" class="${g ? '' : 'bos'} ${ad === bugun() ? 'bugun' : ''}"><b>${gunAdi(ad)}</b><span class="no">${!g ? 'Gir' : g.izin ? 'İzin' : aralik(g)}</span><small>${kisa(ad)}${g && !g.izin ? `, ${g.yemek == null ? 'yemek girilmedi' : `yemek ${saat(g.yemek)}`}` : ''}</small></button></li>`; }).join('')}</ol>
    <label class="ana dosya">Fotoğraftan doldur<input type="file" accept="image/*" data-foto></label><button type="button" class="duz" data-yazidan>Yazıyı yapıştırarak doldur</button>`;
}

// ---- Seçiciler ve pencere
const tuslar = (l, secili, ad) => `<div class="saatler">${l.map((d) => `<button type="button" class="no" data-${ad}="${d}" aria-pressed="${d === secili}">${saat(d)}</button>`).join('')}`;
const basSec = (secili, izin) => `${tuslar([480, 540, 600, 660, 720, 780, 840], secili, 'bas')}<button type="button" data-izin aria-pressed="${!!izin}">İzin</button></div><label class="elle">Başka saat <input type="time" data-elle="bas" value="${secili == null ? '' : saat(secili)}"></label>`;
const yemekSec = (g) => `${tuslar(Array.from({ length: 12 }, (_, i) => g.bas + 120 + i * 30), g.yemek, 'yemek')}</div><label class="elle">Başka saat <input type="time" data-elle="yemek" value="${g.yemek == null ? '' : saat(g.yemek)}"></label>`;
function duzenle(ad) {
  const g = kayit.gun[ad]; $('#pencere').dataset.gun = ad;
  pencere(`<h2>${gunAdi(ad)}</h2><p>${kisa(ad)}</p><h3>Vardiya başlangıcı</h3>${basSec(g?.izin ? null : g?.bas ?? null, g?.izin)}${g && !g.izin ? `<h3>Yemek molası</h3>${yemekSec(g)}` : ''}
    <button class="ana">Tamam</button>${g ? '<button type="button" class="duz sil" data-bosalt>Bu günü boşalt</button>' : ''}`);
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
const gunBas = (ad, bas) => { const g = kayit.gun[ad]; return g && !g.izin && g.bas === bas ? g : { bas, yemek: null, yapilan: [] }; };


export function tikla(d) {
  const pen = $('#pencere').open, ad = pen ? $('#pencere').dataset.gun : bakilan ?? bugun(), g = kayit.gun[ad], tazele = () => { if (pen) duzenle(ad); };
  if (d.hafta) { hafta += +d.hafta; sakla(); }
  else if (d.gun) { const x = kayit.gun[d.gun]; if (x && !x.izin) { bakilan = d.gun; return 'mola'; } duzenle(d.gun); }
  else if ('bugune' in d) { bakilan = null; sakla(); }
  else if (d.duzenle) duzenle(d.duzenle);
  else if (d.bas) { yaz(ad, gunBas(ad, +d.bas)); tazele(); }
  else if ('izin' in d) { yaz(ad, { izin: true }); tazele(); }
  else if (d.yemek) { yaz(ad, { ...g, yemek: +d.yemek }); tazele(); }
  else if ('bosalt' in d) { const geri = yaz(ad, null); kapat(); bilgi('Gün boşaltıldı', geri); }
  else if (d.cik) { const geri = yaz(ad, { ...g, yapilan: [...(g.yapilan ?? []), { tur: d.cik, saat: simdiDk() }] }); $('[data-sayfa=mola]').scrollTop = 0; bilgi(d.cik === 'mola' ? 'Molan başladı' : 'Takibin başladı', geri); }
  else if (d.yapilan) { const x = g.yapilan[+d.yapilan]; $('#pencere').dataset.gun = ad; pencere(`<h2>${AD[x.tur]}</h2><p>Kaçta çıktığını düzeltebilirsin.</p><label class="elle">Çıkış saati <input type="time" data-elle="yapilan" data-no="${d.yapilan}" value="${saat(x.saat)}"></label><button class="ana">Tamam</button><button type="button" class="duz sil" data-kaldir="${d.yapilan}">Bunu kullanmadım, kaldır</button>`); }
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
/** Saat kutusu: tekerlek dönerken değil, seçim bitince işlenir. */
export function birakildi(t) {
  if (!t.matches?.('[data-elle]')) return;
  const d = dakika(t.value), ad = $('#pencere').open ? $('#pencere').dataset.gun : bakilan ?? bugun(), g = kayit.gun[ad]; if (d == null) return;
  if (t.dataset.elle === 'bas') { if (d + KURAL.vardiya > 1440) return bilgi('Vardiya gece 12’yi geçiyor, en geç 14:00'); if (g?.bas !== d) yaz(ad, gunBas(ad, d)); }
  else if (t.dataset.elle === 'yemek') { if (d < g.bas || d + KURAL.yemek > g.bas + KURAL.vardiya) return bilgi('Bu saat vardiyanın dışında'); if (g.yemek !== d) yaz(ad, { ...g, yemek: d }); }
  else { if (d < g.bas || d >= g.bas + KURAL.vardiya) return bilgi('Bu saat vardiyanın dışında'); yaz(ad, { ...g, yapilan: g.yapilan.map((x, i) => (i === +t.dataset.no ? { ...x, saat: d } : x)) }); }
}
