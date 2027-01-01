// Sekreter: ana sayfadaki kutucuklardan açılan bölümler. Öncelikli işler kendi bölümündedir, Masa'ya karışmaz. Masa'da ekibin soruları ve notlar durur; not oradan Öncelikli'ye ya da Low Prio'ya taşınır; Mailler'de yalnız önemli mailler ve tutayım mı sileyim mi soruları. Mailler, Kariyer, Notlar ve Üyelikler kayıtları tutar.
import { $, h, toast, onay, kopyala } from '../ui.js';
import { govdeIste, kararYolla, notDurumu, notYeri, notEkle, ozetIstegi, gizliYaz } from '../sekreter-veri.js';
import { mesajYolla } from '../sohbet-veri.js';
import { renk, simge, NOTLARIM } from './liste.js';
import { bilgisayar } from './terminal.js';
import { soruCiz, soruCevapla, soruSayisi } from './gelenler.js';
import { ileriDurum, ileriYer, ileriSil, ileriGeriKoy } from '../veri.js';
import { tumNotlar, oncelikliler, hatirlatmalar, gelenler, gelenKimden, gelenNe, igAdresi, masa, yeniden, yenilenme, aylikToplam, paraYaz, neZaman, gunYaz, gunFarki, ASAMA } from '../sekreter-mantik.js';

let genel = { ileride: [], projeler: [], notlar: [] }, sohbetAc = null, v = { kartlar: [], ozet: {}, gizli: [] }, sekme = 'masa', acik = null, tekTek = false, digerAcik = false, pcAcik = false, cizilen = '', ucan = false, listeYer = 0;
const cizgi = (d) => `<svg class="ikon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const SEKME = {
  masa: ['Masa', '<path d="M22 12.5h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.61L2 12.5V18a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-5.5l-3.45-6.89A2 2 0 0 0 16.76 4.5H7.24a2 2 0 0 0-1.79 1.11z"/>'],
  mail: ['Mailler', '<rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="M3.5 7l8.5 6 8.5-6"/>'],
  kariyer: ['Kariyer', '<rect x="2.5" y="7" width="19" height="13" rx="2.5"/><path d="M8.5 7V5.5a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2V7M2.5 11.5c2.3 1.5 4.6 2.2 7 2.4M14.5 13.9c2.4-.2 4.7-.9 7-2.4"/><rect x="9.5" y="12.3" width="5" height="3.4" rx="1"/>'],
  not: ['Low Prio', '<path d="M14.5 21H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v10.5z"/><path d="M14.5 21v-3.5a2 2 0 0 1 2-2H20M8 8h8M8 12h5"/>'],
  uyelik: ['Üyelikler', '<path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/>'],
};
const hesapAdi = (x) => String(x ?? '').split('@')[0];
const gonderen = (k) => String(k).replace(/<[^>]*>\s*$/, '').replace(/["']/g, '').trim() || String(k).replace(/[<>]/g, '');
const tarih = (t) => { const d = new Date(t); if (Number.isNaN(+d)) return ''; const f = gunFarki(gunYaz(d)); return f === 0 ? d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }) : f === -1 ? 'dün' : d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' }); };
const mailler = () => v.kartlar.filter((k) => k.tur === 'mail');
export const hepsi = () => tumNotlar(genel.ileride, v.kartlar, genel.projeler);
const yerde = (yer) => hepsi().filter((n) => n.yer === yer), oncelikNot = () => yerde('oncelik');
const uyelikler = () => (v.ozet.abonelikler ?? []).filter((a) => !v.gizli.includes(a.id));

// Not kimden geldiyse onun rengi ve amblemiyle durur; Kaan'ın kendi yazdığı gri kalır.
const kimin = (n) => { const p = genel.projeler.find((x) => x.id === n.projeId) ?? { ...NOTLARIM, ad: 'Kendi notun' }; return { ad: p.ad, renk: h(renk(p)), stil: `style="--renk:${h(renk(p))}"`, simge: `<span class="simge">${simge(p.id)}</span>` }; };
// ---- Masa: cevap vermeyen müşteriye hatırlatma. Mesajı Kaan Instagram'dan kendisi gönderir. ----
function igCiz() {
  const l = hatirlatmalar(v.kartlar), gelen = gelenler(v.kartlar), uyari = v.ozet.takipUyari ?? [], tel = !bilgisayar(), p = { projeId: 'acomediax' };
  const dis = (ad, telefon, metin, sinif) => `<a class="${sinif}" href="${h(igAdresi(ad, telefon))}" target="_blank" rel="noopener noreferrer">${metin}</a>`;
  const gelenKart = (k) => `<article ${kimin(p).stil}><p class="m-kim">${kimin(p).simge}<span>${h(kimin(p).ad)}</span></p><h2>${h(gelenKimden(k))}</h2><p class="son-tarih">${gelenNe(k)}, ${h(tarih(k.ms))}${k.ad && k.kim ? ` · @${h(k.kim)}` : ''}</p>
    <p class="ig-metin">${h(k.metin)}</p>${k.hata ? `<p class="hata" role="alert">${h(k.hata)}</p>` : ''}
    <div class="ig-is"><button type="button" data-ig="yaptim" data-id="${h(k.id)}">Baktım</button>${/^https:\/\/www\.instagram\.com\//.test(k.adres ?? '') ? `<a class="ig-ac" href="${h(k.adres)}" target="_blank" rel="noopener noreferrer">Gönderiyi aç</a>` : k.kim ? dis(k.kim, tel && k.ne === 'mesaj', 'Instagram’da aç', 'ig-ac') : ''}</div></article>`;
  return l.length + gelen.length + uyari.length ? `<section class="masa-notlar ig">${gelen.map(gelenKart).join('')}${l.map((k) => `<article ${kimin(p).stil}><p class="m-kim">${kimin(p).simge}<span>${h(kimin(p).ad)}</span></p><h2>${h(k.ad)}</h2><p class="son-tarih">${-gunFarki(k.basvuru)} gündür cevap yok</p>
    ${k.metin ? `<p class="ig-metin">${h(k.metin)}</p>` : '<p class="hata">Hatırlatma mesajı yazılmamış. ACOMEDIAX’a söyle, yazsın.</p>'}${k.instagram ? '' : '<p class="hata">Instagram adı kayıtlı değil. ACOMEDIAX’a söyle, eklesin.</p>'}${k.hata ? `<p class="hata" role="alert">${h(k.hata)}</p>` : ''}
    <div class="ig-is">${k.metin ? `<button type="button" data-kopya="${h(k.id)}">Mesajı kopyala</button>` : ''}${k.instagram ? dis(k.instagram, tel, 'Instagram’da aç', 'ig-ac') : ''}</div>
    <div class="secim">${[['gonderdim', 'Gönderdim'], ['cevap', 'Cevap geldi'], ['birak', 'Takibi bırak']].map(([is, ad]) => `<button type="button" data-ig="${is}" data-id="${h(k.id)}">${ad}</button>`).join('')}</div>${k.instagram && tel ? dis(k.instagram, false, 'Sohbet açılmazsa profilini aç', 'duz') : ''}</article>`).join('')}${uyari.map((x) => `<p class="kucuk">${h(x)}</p>`).join('')}</section>` : '';
}
const IG_DEDI = { yaptim: 'Tamam, yeni mesaj gelirse haber veririm', gonderdim: 'Yazdım, bir daha hatırlatmam', cevap: 'Güzel, hatırlatma çıkmayacak', birak: 'Takibi bıraktım, müşteri programda duruyor' };
function igKarar(id, is) {
  const olmadi = () => toast('Kaydedilemedi, tekrar dene');
  kararYolla(id, is).catch(olmadi); toast(IG_DEDI[is], () => kararYolla(id, 'ac').catch(olmadi));
}
// ---- Masa: notların özeti ----
function masaCiz() {
  const l = yerde('masa'), soru = soruCiz(genel) + igCiz();
  return l.length ? `${soru}<section class="masa-notlar"><p class="kalan">Masanda ${l.length} not var</p>${l.map((n) => `<article ${kimin(n).stil}><p class="m-kim">${kimin(n).simge}<span>${h(kimin(n).ad)}</span></p><button type="button" class="m-ozet" data-uzat aria-expanded="false">${h(n.metin)}</button>${n.alt ? `<p class="kucuk">${h(n.alt)}</p>` : ''}<div class="secim"><button type="button" data-bitti="${h(n.id)}">Yaptım</button><button type="button" data-tasi="oncelik" data-id="${h(n.id)}">Öncelikli</button><button type="button" data-tasi="not" data-id="${h(n.id)}">Low Prio</button><button type="button" data-notsil="${h(n.id)}">Sil</button></div></article>`).join('')}</section>`
    : soru || '<div class="orta-kutu bos-masa"><h2>Masan temiz</h2><p>Birine “not al” dediğinde not burada durur.</p></div>';
}
// ---- Mail soruları ----
function mektup(k, kalan) {
  return `<article class="mektup" data-id="${h(k.id)}" data-kalan="${Math.min(kalan - 1, 3)}"><div class="kagit-yuz">
    <p class="kimden"><span>${h(gonderen(k.kimden))}</span><time>${h(tarih(k.tarih))}</time></p>
    <h2>${h(k.baslik)}</h2><p>${h(k.ozet)}</p>
    ${k.son ? `<p class="son-tarih">Son tarih: ${h(k.son)}</p>` : ''}
    ${k.neden || k.oneri ? `<div class="pusula">${k.neden ? `<p>${h(k.neden)}</p>` : ''}${k.oneri ? `<p><b>${h(k.oneri)}</b></p>` : ''}</div>` : ''}
    ${k.hata ? `<p class="hata" role="alert">${h(k.hata)}</p>` : ''}</div></article>`;
}
// Mailsiz iş ilanı kartı (Sekreter iki günde bir ekler): ilan sayfası buradan açılır.
const ilanVar = (k) => /^https?:\/\//.test(k.ilan ?? '');
const ilanDugmesi = (k) => `<a class="hap ilan-ac" href="${h(k.ilan)}" target="_blank" rel="noopener noreferrer">İlanı aç</a>`;
const govdeGerek = (k) => k && !ilanVar(k) && !k.govde && !k.govdeIstek;
const secenek = (k) => ilanVar(k) ? `<div class="kararlar">${[['cop', 'Sil'], ['not', 'Masaya al']].map(([is, ad]) => `<button type="button" data-is="${is}" data-id="${h(k.id)}">${ad}</button>`).join('')}</div>` : `<div class="kararlar">${[['cop', 'Sil'], ['kalsin', 'Kalsın'], ['sonra', 'Sonra'], ['not', 'Masaya al']].map(([is, ad]) => `<button type="button" data-is="${is}" data-id="${h(k.id)}">${ad}</button>`).join('')}</div>`;
const oncelikCiz = () => { const l = oncelikliler(v.kartlar), n = oncelikNot(); return l.length + n.length ? `<section class="oncelik"><h3>${l.length + n.length} iş seni bekliyor</h3>${n.map((x) => `<article style="--renk:${kimin(x).renk}"><p class="m-kim">${kimin(x).simge}<span>${h(kimin(x).ad)}</span></p><button type="button" class="m-ozet" data-uzat aria-expanded="false">${h(x.metin)}</button><div class="secim"><button type="button" data-bitti="${h(x.id)}">Yaptım</button><button type="button" data-tasi="masa" data-id="${h(x.id)}">Masaya al</button><button type="button" data-notsil="${h(x.id)}">Sil</button></div></article>`).join('')}${l.map((k) => `<article><p class="kimden"><span>${h(gonderen(k.kimden))}</span><time>${h(tarih(k.tarih))}</time></p><h2>${h(k.baslik)}</h2>${k.son ? `<p class="son-tarih">Son tarih: ${h(k.son)}</p>` : ''}<p>${h(k.oneri || k.ozet)}</p>${k.hata ? `<p class="hata" role="alert">${h(k.hata)}</p>` : ''}<div class="secim"><button type="button" data-is="yaptim" data-id="${h(k.id)}">Yaptım</button><button type="button" data-ac="${h(k.id)}">Oku</button><button type="button" data-is="cop" data-id="${h(k.id)}">Sil</button></div></article>`).join('')}</section>` : '<div class="orta-kutu bos-masa"><h2>Öncelikli iş yok</h2><p>Birine “öncelikli” dediğinde ya da acil bir mail gelince burada durur.</p></div>'; };
function desteCiz() {
  const l = masa(v.kartlar), reklam = l.filter((k) => k.reklam && !k.hata);
  if (!l.length) return '';
  if (l[0].reklam && reklam.length > 3 && !tekTek) return `<div class="orta-kutu"><p class="kalan">${l.length} mail kararını bekliyor</p>
    <article class="mektup" data-kalan="3"><div class="kagit-yuz"><h2>${reklam.length} mail reklam gibi duruyor</h2><ul class="kisa-liste">${reklam.slice(0, 8).map((k) => `<li>${h(k.baslik)}</li>`).join('')}${reklam.length > 8 ? `<li>ve ${reklam.length - 8} mail daha</li>` : ''}</ul></div></article>
    <div class="kararlar"><button type="button" data-toplu="cop">Hepsini sil</button><button type="button" data-toplu="tek">Tek tek bakayım</button></div></div>`;
  const k = l[0];
  return `<div class="orta-kutu"><p class="kalan">${l.length === 1 ? 'Son bir mail kaldı' : `${l.length} mail kararını bekliyor`}</p>${mektup(k, l.length)}${secenek(k)}<button type="button" class="duz" data-ac="${h(k.id)}">Mailin tamamını oku</button>
    <form class="cevap" data-id="${h(k.id)}"><textarea name="metin" rows="1" placeholder="Ya da ne yapayım, yaz" aria-label="Bu mail için ne yapayım" enterkeyhint="send"></textarea><button type="submit" class="yuv gonder" aria-label="Gönder">${cizgi('<path d="M12 19V5M6 11l6-6 6 6"/>')}</button></form>
    ${k.toplu && k.sinif !== 'onemli' ? `<button type="button" class="duz" data-is="hepsil" data-id="${h(k.id)}">Bu gönderenden gelenleri hep sil</button>` : ''}</div>`;
}
const kontrolDugmesi = () => `<button type="button" class="hap" data-ozet="kontrol" ${v.ozet.istek ? 'disabled' : ''}>${v.ozet.istek === 'kontrol' ? (pcAcik ? 'Bakıyorum…' : 'PC açılınca bakacağım') : 'Yeni mail var mı, bak'}</button>${v.ozet.hata ? `<p class="hata" role="alert">${h(v.ozet.hata)}</p>` : ''}`;

// ---- Kayıt satırı: dokununca açılır ----
const ETIKET = { cop: 'Çöpte', sonra: 'Sonra', not: 'Masanda', acik: 'Kararını bekliyor', oncelik: 'Öncelikli', yaptim: 'Yapıldı' };
function kayit(k, { ust = k.baslik, alt = k.ozet, yan = tarih(k.tarih), etiket = ETIKET[k.durum] ?? '' } = {}) {
  return `<li class="kayit${k.durum === 'cop' ? ' copte' : ''}"><button type="button" data-ac="${h(k.id)}"><span class="k-ust"><b>${h(ust)}</b><time>${h(yan)}</time></span><span class="k-alt">${h(alt)}</span>${etiket ? `<span class="etiket">${h(etiket)}${k.istek ? (pcAcik ? ', yapılıyor' : ', PC açılınca yapılacak') : ''}</span>` : ''}</button>${ilanVar(k) ? ilanDugmesi(k) : ''}</li>`;
}
// ---- Mailin içi ----
function detay(k) {
  const g = k.govde ? `<div class="govde">${h(k.govde)}</div>${k.ekler?.length ? `<p class="kucuk">Ekler: ${k.ekler.map(h).join(', ')}. Eki görmek için Gmail'i aç.</p>` : ''}`
    : k.govdeHata ? '<p class="hata" role="alert">Mailin tamamını alamadım.</p><button type="button" class="hap" data-govde>Yeniden dene</button>' : `<p class="bekle">${pcAcik ? 'Mailin tamamı geliyor…' : 'PC açılınca mailin tamamı burada olacak.'}</p>`;
  return `<article class="detay"><p class="kimden"><span>${h(gonderen(k.kimden))}</span><time>${h(tarih(k.tarih))}</time></p><h2>${h(k.baslik)}</h2>
    ${k.son ? `<p class="son-tarih">Son tarih: ${h(k.son)}</p>` : ''}
    <div class="pusula"><p>${h(k.ozet)}</p>${k.neden ? `<p>${h(k.neden)}</p>` : ''}${k.oneri && k.durum !== 'cop' ? `<p><b>${h(k.oneri)}</b></p>` : ''}</div>${k.hata ? `<p class="hata" role="alert">${h(k.hata)}</p>` : ''}
    ${ilanVar(k) ? ilanDugmesi(k) : `<h3>${h(k.konu || 'Mail')}</h3>${g}<p class="kucuk">${h(hesapAdi(k.hesap))} hesabına geldi</p>`}</article>
    <div class="detay-alt">${k.durum === 'cop' ? `<div class="kararlar"><button type="button" data-is="geri" data-id="${h(k.id)}">Çöpten geri getir</button></div>` : k.durum === 'oncelik' ? `<div class="kararlar"><button type="button" data-is="yaptim" data-id="${h(k.id)}">Yaptım</button><button type="button" data-is="cop" data-id="${h(k.id)}">Sil</button></div>` : `${secenek(k)}${k.tarama ? '' : `<button type="button" class="duz" data-is="oncelikli" data-id="${h(k.id)}">Öncelikli yap, en üstte dursun</button>`}`}</div>`;
}
const bolum = (ad, l, f) => (l.length ? `<h3>${h(ad)}</h3><ul class="kayitlar">${l.map(f).join('')}</ul>` : '');
const bos = (metin) => `<p class="bos-not">${metin}</p>`;

function mailCiz() {
  const onemli = (k) => k.durum === 'oncelik' || (k.sinif === 'onemli' && !['sonra', 'cop'].includes(k.durum));
  const l = yeniden(mailler().filter((k) => k.bolum === 'mail')), diger = l.filter((k) => !onemli(k) && !['sonra', 'cop', 'acik'].includes(k.durum)), gunler = new Map(), sonra = l.filter((k) => k.durum === 'sonra');
  for (const k of l) if (onemli(k)) gunler.set(k.gun, [...(gunler.get(k.gun) ?? []), k]);
  const ad = (g) => { const f = gunFarki(g); return f === 0 ? 'Bugün' : f === -1 ? 'Dün' : neZaman(g); };
  const kapali = (v.ozet.hesaplar ?? []).filter((x) => !x.bagli), hep = v.ozet.hepSil ?? [], cop = l.filter((k) => k.durum === 'cop');
  return `${desteCiz()}${bolum('Sonra bakacaklarım', sonra, (k) => kayit(k, { etiket: '' }))}${[...gunler].map(([g, x]) => bolum(ad(g), x, (k) => kayit(k))).join('')}
    ${gunler.size || sonra.length || masa(v.kartlar).length ? '' : bos('Önemli bir mail yok. Her sabah 6’da bakıyorum.')}
    ${diger.length + cop.length ? `<button type="button" class="duz" data-diger aria-expanded="${digerAcik}">${digerAcik ? 'Gerisini gizle' : `Önemsiz bulduğum ${diger.length + cop.length} maili göster`}</button>` : ''}${digerAcik ? bolum('Önemsizler', diger, (k) => kayit(k)) + bolum('Çöp kutusunda', cop, (k) => kayit(k, { etiket: k.istek ? 'Çöpe gidiyor' : '' })) : ''}
    <div class="alt-bilgi">${kontrolDugmesi()}${kapali.length ? `<p>Henüz bakamadığım hesaplar: ${kapali.map((x) => h(hesapAdi(x.hesap))).join(', ')}. Bilgisayarda Sekreter kurulumunu açıp şifresini girince onlara da bakarım.</p>` : ''}
    ${hep.length ? `<p>Hep sildiklerim. Vazgeçmek için dokun.</p><div class="secim">${hep.map((x) => `<button type="button" data-hep="${h(x)}">${h(x)}</button>`).join('')}</div>` : ''}</div>`;
}
function kariyerCiz() {
  const l = yeniden(mailler().filter((k) => k.bolum === 'kariyer' && k.durum !== 'cop')), a = (k) => k.kariyer?.asama ?? 'mesaj';
  const f = (k) => kayit(k, { ust: k.kariyer?.sirket || k.baslik, alt: k.kariyer?.pozisyon || k.ozet, etiket: ASAMA[a(k)] });
  if (!l.length) return bos(`Bağlı hesabında iş başvurusu ya da LinkedIn maili bulamadım.${(v.ozet.hesaplar ?? []).some((x) => !x.bagli) ? ' Başvuruların öbür hesaplardaysa onları bağlayınca burada görünür.' : ''} Yenisi gelince buraya koyarım.`);
  return bolum('Senden cevap bekleyen', l.filter((k) => ['gorusme', 'teklif'].includes(a(k))), f) + bolum('Başvuruların', l.filter((k) => ['basvuruldu', 'incelendi', 'olumsuz'].includes(a(k))), f) + bolum('Mesajlar', l.filter((k) => a(k) === 'mesaj'), f) + bolum('Önerilen ilanlar', l.filter((k) => a(k) === 'ilan'), f);
}
function notCiz() {
  const l = yerde('not');
  return `<form class="cevap" data-not><textarea name="metin" rows="1" placeholder="Yeni not" aria-label="Yeni not" enterkeyhint="done"></textarea><button type="submit" class="yuv gonder" aria-label="Notu ekle">${cizgi('<path d="M12 5v14M5 12h14"/>')}</button></form>
    ${l.length ? `<section class="masa-notlar">${l.map((k) => `<article ${kimin(k).stil}><p class="m-kim">${kimin(k).simge}<span>${h(kimin(k).ad)}</span></p><button type="button" class="m-ozet" data-uzat aria-expanded="false">${h(k.metin)}</button>${k.alt ? `<p class="kucuk">${h(k.alt)}</p>` : ''}<div class="secim"><button type="button" data-tasi="masa" data-id="${h(k.id)}">Masaya al</button><button type="button" data-bitti="${h(k.id)}">Yaptım</button><button type="button" data-notsil="${h(k.id)}">Sil</button></div></article>`).join('')}</section>` : bos('Sonraya bıraktığın not yok. Masa’daki bir nota “Low Prio” dersen burada durur.')}`;
}
function uyelikCiz() {
  const tum = uyelikler().map((a) => ({ a, y: yenilenme(a) })), iptal = tum.filter((x) => x.a.durum === 'iptal'), l = tum.filter((x) => x.a.durum !== 'iptal'), canli = l.filter((x) => !x.y.bitmis).sort((x, y) => (x.y.tarih || '9').localeCompare(y.y.tarih || '9')), biten = l.filter((x) => x.y.bitmis), t = aylikToplam(l.map((x) => x.a));
  const satir = ({ a, y }) => `<li class="uyelik"><div><b>${h(a.ad)}</b><p>${a.durum === 'iptal' ? (y.tarih && gunFarki(y.tarih) >= 0 ? `${h(neZaman(y.tarih))} biter` : 'Artık yenilenmeyecek') : y.bitmis ? `${h(neZaman(y.tarih))} yenilenmeliydi, makbuz gelmedi` : y.tarih ? `${h(neZaman(y.tarih))} yenilenir${y.tahmini ? ', tahmini' : ''}` : 'Yenilenme tarihini mailde bulamadım'}</p>${a.durum === 'zam' ? '<p class="son-tarih">Fiyatı değişti</p>' : a.durum === 'deneme' ? '<p class="son-tarih">Deneme sürümü</p>' : a.durum === 'iptal' ? '<p class="son-tarih">İptal edildi</p>' : ''}</div>
    <div class="tutar"><b>${a.tutar ? h(paraYaz(a.tutar, a.para)) : 'Tutar yok'}</b>${a.donem ? `<span>${a.donem === 'yil' ? 'yılda' : 'ayda'}</span>` : ''}</div><button type="button" class="duz" data-gizle="${h(a.id)}">Listeden kaldır</button></li>`;
  return `${t.length ? `<div class="toplam"><span>Üyeliklere ayda giden</span>${t.map((x) => `<b>${h(paraYaz(Math.round(x.tutar * 100) / 100, x.para))}</b>`).join('')}</div>` : ''}
    ${canli.length ? `<ul class="uyelikler">${canli.map(satir).join('')}</ul>` : ''}${iptal.length ? `<ul class="uyelikler">${iptal.map(satir).join('')}</ul>` : ''}${biten.length ? `<h3>Bitmiş olabilir</h3><ul class="uyelikler">${biten.map(satir).join('')}</ul>` : ''}
    ${tum.length ? '' : bos('Maillerinde ücretli üyelik bulamadım. Makbuzu gelince buraya eklerim.')}
    <div class="alt-bilgi"><p>Yalnız mailine makbuzu gelen üyelikleri görebilirim.</p><button type="button" class="hap" data-ozet="tara" ${v.ozet.istek ? 'disabled' : ''}>${v.ozet.istek === 'tara' ? (pcAcik ? 'Eski mailleri tarıyorum…' : 'PC açılınca tarayacağım') : 'Eski mailleri yeniden tara'}</button></div>`;
}

// ---- Çizim ----
function ciz() {
  const kok = $('#sek');
  if (!kok || ucan) return;
  if (acik && !bul(acik)) acik = null;
  const k = acik && bul(acik);
  kok.classList.toggle('icinde', !!k); $('#sek-ad').textContent = k ? '' : sekme === 'oncelik' ? 'Öncelikli' : SEKME[sekme][0];
  const html = k ? detay(k) : { oncelik: oncelikCiz, masa: masaCiz, mail: mailCiz, kariyer: kariyerCiz, not: notCiz, uyelik: uyelikCiz }[sekme]();
  if (html === cizilen) return;
  // Yazılmakta olan metin ve imleç, veri gelince kaybolmasın.
  const yer = $('#sek-ic'), t = $('textarea', yer), id = t?.form.dataset.id, taslak = t?.value, odak = t && document.activeElement === t;
  cizilen = html; yer.innerHTML = html;
  const y = $('textarea', yer);
  if (y && taslak && y.form.dataset.id === id) { y.value = taslak; boyla(y); if (odak) y.focus(); }
}
const boyla = (t) => { t.style.height = 'auto'; t.style.height = `${Math.min(140, t.scrollHeight)}px`; t.form.querySelector('.gonder').classList.toggle('hazir', !!t.value.trim()); };
const hareketsiz = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
async function ucur(is) {
  const m = $('#sek .mektup');
  if (!m || hareketsiz()) return;
  ucan = true;
  const yon = { cop: 'translate3d(0,60vh,0) rotate(-9deg)', hepsil: 'translate3d(0,60vh,0) rotate(-9deg)', sonra: 'translate3d(110%,0,0) rotate(4deg)', not: 'translate3d(0,-70vh,0)', kalsin: 'translate3d(-110%,0,0) rotate(-3deg)', yaz: 'translate3d(0,-70vh,0)' }[is];
  try { await m.querySelector('.kagit-yuz').animate([{ transform: 'none', opacity: 1 }, { transform: yon, opacity: 0 }], { duration: 300, easing: 'cubic-bezier(.4,0,.8,.4)', fill: 'forwards' }).finished; } catch { /* kapatıldı */ }
  ucan = false;
}
const DEDI = { cop: 'Çöpe atıldı', kalsin: 'Kalıyor', sonra: 'Yarın yine sorarım', not: 'Masaya alındı', yaptim: 'Yapıldı, listeden çıktı', oncelikli: 'Öncelikli oldu, en üstte duracak', hepsil: 'Silindi, bundan sonra hep silerim', geri: 'Gelen kutusuna dönüyor' };
const bul = (id) => v.kartlar.find((k) => k.id === id);
async function karar(id, is) {
  const k = bul(id), once = k?.durum;
  if (!k || ucan) return;
  // Önemsiz mailde Sil hızlı kalır (geri alınır); önemli, öncelikli ve kariyer kayıtlarında sorulur.
  const ciddi = once === 'oncelik' || k.sinif === 'onemli' || k.bolum === 'kariyer';
  if (((is === 'cop' && ciddi) || (is === 'yaptim' && once === 'oncelik')) && !await eminMi(is === 'cop', k.baslik, ilanVar(k) ? 'İlan listeden kalkar.' : k.tarama ? 'Listeden kalkar, mail Gmail’de durur.' : 'Mail çöp kutusuna gider.')) return;
  if (is === 'hepsil' && !await onay({ baslik: 'Hep silinsin mi?', metin: `${gonderen(k.kimden)} adresinden gelen toplu mailler bundan sonra sana sorulmadan silinir.`, evet: 'Hep sil' })) return;
  const yarin = new Date(); yarin.setDate(yarin.getDate() + 1);
  const yaz = kararYolla(id, is, gunYaz(yarin));
  yaz.catch(() => toast('Kaydedilemedi, tekrar dene'));
  if (acik) acik = null; else if (sekme === 'mail' && once !== 'oncelik') await ucur(is);
  cizilen = ''; ciz();
  if (is === 'geri') return toast(DEDI.geri);
  // Geri al: silinen mail geri gelir, diğer kararlarda kart masaya döner.
  toast(is === 'cop' && ilanVar(k) ? 'İlan listeden kalktı' : is === 'cop' && k.tarama ? 'Listeden kalktı' : DEDI[is], is === 'hepsil' ? null : () => kararYolla(id, 'ac', '', once));
}
async function gonder(f) {
  const t = $('textarea', f), metin = t.value.trim();
  if (!metin || ucan) return;
  t.value = '';
  if (matchMedia('(pointer: coarse)').matches) t.blur(); // telefonda gönderince klavye kapanır
  if ('not' in f.dataset) { notEkle(metin).catch(() => toast('Kaydedilemedi, tekrar dene')); boyla(t); return; }
  const k = bul(f.dataset.id);
  mesajYolla('sekreter', `"${k.baslik}" maili için (kart ${k.id}): ${metin}`);
  if (k.durum !== 'oncelik') kararYolla(k.id, 'kalsin').catch(() => {});
  await ucur('yaz'); cizilen = ''; ciz();
  toast('Sekreter’e yazdım, cevabı sohbete gelir');
}

export const sekreterSayfasi = (geri, cubuk) => `<section class="kat" id="sek" aria-label="Sekreter"><header class="bas"><button type="button" class="yuv geri" id="sek-geri" aria-label="Geri">${geri}</button>
  <h1 id="sek-ad">Sekreter</h1><button type="button" class="hap sohbet-ac" id="sek-sohbet">${bilgisayar() ? 'Terminal' : 'Sohbet'}<i></i></button></header>
  <div class="kay"><div id="sek-ic"></div></div>
  ${cubuk}</section>`;

export function sekreterKur({ geri, sohbet, degisti, projeAc }) {
  sohbetAc = projeAc;
  cizilen = '';
  const kok = $('#sek');
  $('#sek-geri').onclick = geri; $('#sek-sohbet').onclick = sohbet;
  kok.addEventListener('click', (e) => {
    const b = e.target.closest('button'), d = b?.dataset;
    if (!b || b.disabled) return;
    if (d.soru) soruCevapla(+d.soru, d.cevap);
    else if (d.yaz) sohbetAc(d.yaz);
    else if (d.git) { bolumAc(d.git); degisti(); }
    else if (d.ac || 'govde' in d) { if (d.ac) { acik = d.ac; listeYer = $('.kay', kok).scrollTop; } const k = bul(acik); if (govdeGerek(k)) govdeIste(k.id).catch(() => {}); ciz(); if (d.ac) $('.kay', kok).scrollTop = 0; }
    else if (d.kopya) kopyala(bul(d.kopya)?.metin ?? '').then((oldu) => toast(oldu ? 'Mesaj kopyalandı' : 'Kopyalanamadı'));
    else if (d.ig) igKarar(d.id, d.ig);
    else if (d.is) karar(d.id, d.is);
    else if (d.toplu === 'tek') { tekTek = true; ciz(); }
    else if (d.toplu === 'cop') topluSil();
    else if (d.bitti) kapatSor(d.bitti);
    else if ('diger' in d) { digerAcik = !digerAcik; ciz(); }
    else if (d.tasi) notTasi(d.id, d.tasi);
    else if (d.notsil) kapatSor(d.notsil, true);
    else if ('uzat' in d) b.setAttribute('aria-expanded', String(b.classList.toggle('acik')));
    else if (d.ozet) ozetIstegi(d.ozet).catch(() => toast('Gönderilemedi, tekrar dene'));
    else if (d.hep) { ozetIstegi('hepKaldir', { adres: d.hep }); toast('Bundan sonra yine soracağım'); }
    else if (d.gizle) uyelikKaldir(d.gizle);
  });
  kok.addEventListener('submit', (e) => { e.preventDefault(); gonder(e.target); });
  kok.addEventListener('input', (e) => { if (e.target.matches('textarea')) boyla(e.target); });
  kok.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && e.target.matches('textarea')) { e.preventDefault(); gonder(e.target.form); } });
}
export function sekreterVeri(yeni, { pc, okunmadi, ileride, projeler, isler }) { if (yeni) v = yeni; genel = { ileride, projeler, notlar: isler }; pcAcik = pc; $('#sek-sohbet')?.classList.toggle('yeni', okunmadi); ciz(); }
export const sekreterKisa = () => v.ozet.kisa ?? '';
// Ana sayfadaki satırlar: her bölümde şu an ne var, tek cümle.
export function sekreterBolumleri(hazir) {
  const sor = soruSayisi(genel), m = masa(v.kartlar), mail = yeniden(mailler().filter((k) => k.bolum === 'mail' && k.sinif === 'onemli' && k.durum !== 'cop')), kar = yeniden(mailler().filter((k) => k.bolum === 'kariyer' && k.durum !== 'cop')), n = yerde('masa'), ig = hatirlatmalar(v.kartlar), gelen = gelenler(v.kartlar), sonraki = yerde('not');
  const u = uyelikler().map((a) => ({ a, y: yenilenme(a) })).filter((x) => !x.y.bitmis && x.a.durum !== 'iptal'), sira = u.filter((x) => x.y.tarih).sort((a, b) => a.y.tarih.localeCompare(b.y.tarih))[0];
  const o = [...oncelikNot().map((x) => ({ baslik: x.metin })), ...oncelikliler(v.kartlar)];
  const metin = { masa: sor ? `Sana ${sor} soru var` : gelen.length ? `${gelenKimden(gelen[0])} ${gelenNe(gelen[0])}` : ig.length ? `${ig[0].ad}, ${-gunFarki(ig[0].basvuru)} gündür cevap yok` : n[0]?.metin ?? 'Masan temiz', mail: m[0]?.baslik ?? mail[0]?.baslik ?? 'Önemli mail yok', kariyer: kar.length ? `${kar[0].kariyer?.sirket || kar[0].baslik}${kar[0].kariyer ? `, ${ASAMA[kar[0].kariyer.asama].toLocaleLowerCase('tr')}` : ''}` : 'Henüz başvuru maili yok',
    not: sonraki[0]?.metin ?? 'Sonraya kalan yok', uyelik: sira ? `${sira.a.ad}, ${neZaman(sira.y.tarih)} yenilenir` : u.length ? `${u.length} üyelik` : 'Üyelik bulunmadı' };
  return [{ id: 'oncelik', ad: o.length > 1 ? `Öncelikli, ${o.length} iş` : 'Öncelikli', ikon: cizgi('<path d="M4.5 21.5V4c2.5-1.5 5-1.5 7.5 0s5 1.5 7.5 0v10.5c-2.5 1.5-5 1.5-7.5 0s-5-1.5-7.5 0"/>'), metin: o.map((k) => k.baslik + (k.son ? `, son tarih ${k.son}` : '')).join('\n'), sayi: 0, gizli: !hazir || !o.length }, ...Object.entries(SEKME).map(([id, [ad, d]]) => ({ id, ad, ikon: cizgi(d), metin: hazir ? metin[id] : '', sayi: hazir ? ({ masa: n.length + sor + ig.length + gelen.length, mail: m.length }[id] ?? 0) : 0 }))];
}
export const acikBolum = () => sekme;
export const bolumAc = (id = 'masa') => { sekme = id; acik = null; tekTek = digerAcik = false; cizilen = ''; ciz(); $('#sek .kay').scrollTop = 0; };
export const sekreterMailleri = () => yeniden(mailler().filter((k) => k.durum !== 'cop')).map((k) => ({ id: k.id, ad: k.baslik, alt: `${gonderen(k.kimden)}${k.ozet ? `, ${k.ozet}` : ''}` }));
export function mailAc(id) { acik = id; listeYer = 0; const k = bul(id); if (govdeGerek(k)) govdeIste(id).catch(() => {}); cizilen = ''; ciz(); }
// Notu Öncelikli, Masa ve Low Prio arasında taşır.
function notTasi(id, yer) {
  const eski = hepsi().find((n) => n.id === id)?.yer;
  if (!eski) return;
  const tasi = (y) => (genel.ileride.some((x) => x.id === id) ? ileriYer : notYeri)(id, y).catch(() => toast('Kaydedilemedi, tekrar dene'));
  tasi(yer); toast({ oncelik: 'Öncelikli’ye geçti', masa: 'Masaya alındı', not: 'Low Prio’ya geçti' }[yer], () => tasi(eski));
}
async function uyelikKaldir(id) {
  const a = uyelikler().find((x) => x.id === id);
  if (!a || !await onay({ baslik: 'Üyelik listeden kalksın mı?', metin: `${a.ad}\n\nYalnız bu listeden kalkar, üyeliğin iptal olmaz.`, evet: 'Kaldır' })) return;
  const once = v.gizli;
  gizliYaz([...once, id]).catch(() => toast('Kaydedilemedi, tekrar dene')); toast('Listeden kaldırıldı', () => gizliYaz(once));
}
async function topluSil() {
  const l = masa(v.kartlar).filter((k) => k.reklam && !k.hata);
  if (!await onay({ baslik: `${l.length} mail silinsin mi?`, metin: 'Hepsi çöp kutusuna gider.', evet: 'Hepsini sil' })) return;
  ucur('cop').then(() => { cizilen = ''; ciz(); });
  Promise.all(l.map((k) => kararYolla(k.id, 'cop'))).catch(() => toast('Kaydedilemedi, tekrar dene'));
  toast(`${l.length} mail çöpe gidiyor`, () => l.forEach((k) => kararYolla(k.id, 'ac')));
}
// Silmek her yerde, bitirmek Öncelikli'de ve Low Prio'da sorulur: yanlış dokunuşla iş kaybolmasın.
const eminMi = (sil, metin, ek = '') => onay({ baslik: sil ? 'Silmek istiyor musun?' : 'Bu iş kesin bitti mi?', metin: `${metin.length > 140 ? metin.slice(0, 139).trimEnd() + '…' : metin}${sil && ek ? `\n\n${ek}` : ''}`, evet: sil ? 'Sil' : 'Evet, bitti', hayir: 'Vazgeç' });
async function kapatSor(id, sil = false) {
  const n = hepsi().find((x) => x.id === id);
  if (n && (!(sil || n.yer !== 'masa') || await eminMi(sil, n.metin))) notKapat(id, sil);
}
// Yaptım ya da Sil: not nerede duruyorsa oradan kalkar. Mailden gelen notta mailin kendisi silinmez.
function notKapat(id, sil = false) {
  const k = bul(id), n = genel.ileride.find((x) => x.id === id), olmadi = () => toast('Kaydedilemedi, tekrar dene');
  if (!k && !n) return;
  const koy = k ? (dur) => (k.tur === 'not' ? notDurumu(id, dur ? 'not' : 'bitti') : kararYolla(id, dur ? 'not' : 'kalsin'))
    : (dur) => (sil ? (dur ? ileriGeriKoy(n) : ileriSil(id)) : ileriDurum(id, dur ? 'acik' : 'bitti'));
  koy(false).catch(olmadi); toast(sil ? 'Not silindi' : 'Yapıldı, not kalktı', () => koy(true).catch(olmadi));
}
export const oncelikSayisi = () => oncelikliler(v.kartlar).length + oncelikNot().length;
export const masaSayisi = () => masa(v.kartlar).length;
// Geri: önce açık mail kapanır, sonra sayfa.
export function detayKapat() { if (!acik) return false; acik = null; cizilen = ''; ciz(); $('#sek .kay').scrollTop = listeYer; return true; }
