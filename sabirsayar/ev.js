// Ana sayfa: günün özeti, bildirimler, hatırlatmalar ve son notlar.
import { gunAkisi, saat, sureYaz, KURAL, AD } from './plan.js';
import { $, h, kayit, degistir, sakla, yedek, yedekten, kimlik, bugun, simdiDk, gunAdi, kisa, tarih, tarihAd, bilgi, pencere, kapat } from './ortak.js';
import { aralik, sonrakiVardiya } from './vardiya.js';
import { ozet, kalanYaz } from './regl-sayfa.js';
import { duran, satir } from './notlar.js';

const yarin = () => { const d = tarih(bugun()); d.setDate(d.getDate() + 1); return tarihAd(d); };
const gecti = (x) => x.tarih < bugun() || (x.tarih === bugun() && x.saat && x.saat <= saat(simdiDk()));
const neZaman = (x) => `${x.tarih === bugun() ? 'Bugün' : x.tarih === yarin() ? 'Yarın' : `${kisa(x.tarih)}, ${gunAdi(x.tarih)}`}${x.saat ? ` ${x.saat}` : ''}`;
const bekleyen = () => kayit.hatirlatma.filter((x) => !x.bitti).sort((a, b) => (a.tarih + (a.saat || '99')).localeCompare(b.tarih + (b.saat || '99')));

function vardiyaKutusu() {
  const g = kayit.gun[bugun()], su = simdiDk(); let ust, buyuk, alt, sinif = 'uc';
  if (!g) [ust, buyuk, alt] = ['Vardiya', 'Bugün girilmemiş', 'Dokun, başlangıç saatini seç'];
  else if (g.izin) [ust, buyuk, alt] = ['Bugün', 'İzinlisin', sonrakiVardiya(bugun())];
  else if (g.yemek == null) [ust, buyuk, alt] = [`Vardiya ${aralik(g)}`, 'Yemek saatini gir', 'Molalarını ona göre dağıtayım'];
  else if (su >= g.bas + KURAL.vardiya) [ust, buyuk, alt] = ['Bugün', 'Vardiyan bitti', sonrakiVardiya(bugun())];
  else { const n = gunAkisi({ ...g, simdi: su >= g.bas ? su : null }).akis.find((x) => !x.bitti && x.saat >= su); [ust, buyuk, alt, sinif] = n ? [`Sıradaki: ${AD[n.tur]}`, saat(n.saat), n.saat - su <= 5 ? 'Şimdi isteyebilirsin' : `${sureYaz(n.saat - su)} sonra`, n.tur] : ['Molalar', 'Hepsini kullandın', `Vardiyan ${saat(g.bas + KURAL.vardiya)} saatinde bitiyor`, 'uc']; }
  return `<button type="button" class="kutu ozet ${sinif}" data-git="mola"><span class="tur">${ust}</span><strong class="no">${buyuk}</strong><span class="ne">${alt}</span></button>`;
}
export function bildirimler() {
  const l = [], g = kayit.gun[yarin()], o = ozet();
  for (const x of bekleyen().filter(gecti)) l.push(['Hatırlatma', x.metin, 'hatirlat', x.id]);
  if (!g) l.push(['Yarın', 'Vardiyan henüz girilmemiş', 'vardiya']); else l.push(['Yarın', g.izin ? 'İzinlisin' : `Vardiyan ${aralik(g)}`, 'vardiya']);
  if (o.son && o.kalan <= 3) l.push(['Regl', kalanYaz(o), 'regl']);
  return l;
}
export function sayfa() {
  const s = new Date().getHours(), selam = s < 5 ? 'İyi geceler' : s < 12 ? 'Günaydın' : s < 18 ? 'İyi günler' : 'İyi akşamlar', b = bekleyen(), n = duran().slice(0, 3);
  return `<header class="ust"><div><h1>${selam}${kayit.ad ? `, ${h(kayit.ad)}` : ''}</h1><p>${gunAdi(bugun())}, ${kisa(bugun())}</p></div><button type="button" class="hap" data-ayar>Ayarlar</button></header>
    ${vardiyaKutusu()}
    <h2 class="baslik">Bildirimler</h2><ol class="gunler">${bildirimler().map(([t, m, git, id]) => `<li><button type="button" class="bildirim" ${id ? `data-hatirlat="${id}"` : `data-git="${git}"`}><small>${t}</small><b>${h(m)}</b></button></li>`).join('')}</ol>
    <div class="baslik-sira"><h2 class="baslik">Hatırlatmalar</h2><button type="button" class="hap" data-hatirlat-yeni>Ekle</button></div>
    ${b.length ? `<ol class="gunler hatirlat">${b.map((x) => `<li><button type="button" class="tik" data-hatirlat-bitti="${x.id}" aria-label="Yapıldı: ${h(x.metin)}"></button><button type="button" data-hatirlat="${x.id}"><b>${h(x.metin)}</b><small class="${gecti(x) ? 'gecti' : ''}">${neZaman(x)}</small></button></li>`).join('')}</ol>` : '<p class="bos-yazi">Unutmak istemediğin şeyi gününe ekle, zamanı gelince burada en üste çıkar.</p>'}
    <div class="baslik-sira"><h2 class="baslik">Notlarım</h2><button type="button" class="hap" data-not-yeni>Yeni not</button></div>
    ${n.length ? `<ol class="notlar">${n.map((x) => satir(x, false)).join('')}</ol>` : '<p class="bos-yazi">Son yazdığın notlar burada görünür.</p>'}`;
}
function hatirlatPencere(id) {
  const x = kayit.hatirlatma.find((y) => y.id === id) ?? { metin: '', tarih: bugun(), saat: '' };
  pencere(`<h2>${id ? 'Hatırlatma' : 'Yeni hatırlatma'}</h2><label class="alan">Neyi hatırlatayım?<input type="text" data-h-metin autocomplete="off" value="${h(x.metin)}"></label><label class="elle">Gün <input type="date" data-h-tarih value="${x.tarih}"></label><label class="elle">Saat, istersen <input type="time" data-h-saat value="${x.saat}"></label>
    <button type="button" class="ana" data-hatirlat-kaydet="${id ?? ''}">Kaydet</button>${id ? `<button type="button" class="duz sil" data-hatirlat-sil="${id}">Sil</button>` : '<button class="duz">Vazgeç</button>'}`);
}
export function tikla(d) {
  if ('hatirlatYeni' in d) hatirlatPencere(); else if (d.hatirlat) hatirlatPencere(d.hatirlat);
  else if ('hatirlatKaydet' in d) {
    const metin = $('[data-h-metin]').value.trim(), t = $('[data-h-tarih]').value; if (!metin) { $('[data-h-metin]').focus(); bilgi('Önce ne olduğunu yaz'); return true; } if (!t) { bilgi('Bir gün seç'); return true; }
    const y = { metin, tarih: t, saat: $('[data-h-saat]').value }, id = d.hatirlatKaydet;
    degistir('hatirlatma', id ? kayit.hatirlatma.map((x) => (x.id === id ? { ...x, ...y } : x)) : [...kayit.hatirlatma, { id: kimlik(), ...y }]); kapat(); bilgi('Kaydedildi');
  } else if (d.hatirlatBitti) { const geri = degistir('hatirlatma', kayit.hatirlatma.filter((x) => x.id !== d.hatirlatBitti)); bilgi('Yapıldı', geri); }
  else if (d.hatirlatSil) { const geri = degistir('hatirlatma', kayit.hatirlatma.filter((x) => x.id !== d.hatirlatSil)); kapat(); bilgi('Silindi', geri); }
  else if ('ayar' in d) pencere(`<h2>Ayarlar</h2><label class="alan">Sana nasıl sesleneyim?<input type="text" data-ad autocomplete="off" maxlength="24" value="${h(kayit.ad)}"></label><h3>Yedek</h3><p>Yazdığın her şey yalnız bu telefonda durur. Telefon değişirse diye ara sıra yedek al.</p><button type="button" class="ana" data-yedek>Yedek al</button><label class="duz dosya">Yedekten geri yükle<input type="file" accept="application/json,.json" data-yedekten></label><button class="duz">Kapat</button>`);
  else if ('yedek' in d) yedekAl();
  else return false;
  return true;
}
async function yedekAl() {
  const f = new File([yedek()], `sabirsayar-${bugun()}.json`, { type: 'application/json' });
  try { if (navigator.canShare?.({ files: [f] })) return await navigator.share({ files: [f] }); } catch (e) { if (e.name === 'AbortError') return; }
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(f), download: f.name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
export async function secildi(t) { if (!t.matches('[data-yedekten]') || !t.files[0]) return; try { const geri = yedekten(await t.files[0].text()); kapat(); bilgi('Yedek yüklendi', geri); } catch { bilgi('Bu dosya SabırSayar yedeği değil'); } }
export function birakildi(t) { if (t.matches?.('[data-ad]') && t.value.trim() !== kayit.ad) { kayit.ad = t.value.trim(); sakla(); } }
