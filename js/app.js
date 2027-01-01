// Merkez 2: açılış, giriş ve parçaların birleştiği yer. Ekran bir kez kurulur; veri gelince yalnız ilgili parça güncellenir.
import { girisDinle, girisYap, cikisYap, abone, baslat, durdur, tohumla } from './veri.js';
import { sohbetleriDinle, bildirimDestegi, bildirimAc, bildirimTazele, okunduYaz } from './sohbet-veri.js';
import { sahipMi } from './sahip.js';
import { sekreterDinle } from './sekreter-veri.js';
import { okunmadi, pcDurumu, SABIT } from './model.js';
import { zoomEngeli } from './dosya.js';
import { LOGO, ikon } from './ikon.js';
import { $, h, toast, onay, baglantiMenusu } from './ui.js';
import { listeCiz, genisDinle, NOTLARIM, anaSayfada } from './ekran/liste.js';
import { sohbetKur, sohbetAc, sohbetKapat, sohbetVeri, acikSohbet } from './ekran/sohbet.js';
import { terminalAc, terminalBirak, terminalVeri, terminalKur, terminalKapatSor, bilgisayar, ikinciPc, terminalVar, GULO } from './ekran/terminal.js';
import { guloSayfa, guloBilgi } from './ekran/gulo.js';
import { ayrintiAc } from './ekran/ayrinti.js';
import { sekreterSayfasi, sekreterKur, sekreterVeri, sekreterKisa, sekreterBolumleri, acikBolum, bolumAc, detayKapat, masaSayisi, oncelikSayisi, sekreterMailleri, hepsi, mailAc } from './ekran/sekreter.js';
import { araAc } from './ekran/ara.js';
import { sesDestegi } from './ses.js';
import { soruSayisi } from './ekran/gelenler.js';
import { gecisKur, git, katlar, mobil, kagitKapat } from './ekran/gecis.js';

export const SURUM = '2.35.1';
const app = () => $('#app');
let veri = null, sohbetler = {}, sohbetGeldi = false, hazir = false, birak = [], istenen = null, sayfa = false, sekVeri = null, sekme = 'ana'; // sayfa: Sekreter sayfası açık (sohbeti onun üstüne açılır)

const cizgi = (d, kalin = 2) => `<svg class="ikon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${kalin}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
// Alt çubuk Sekreter'in bölümlerinde de aynıdır: her yerden Genel Müdür, Ana sayfa ve Projeler'e dönülür.
const altCubuk = (kimlik) => `<nav class="sekmeler ana-cubuk" id="${kimlik}" role="tablist" aria-label="Merkez">${[['gm', 'gm', 'Genel Müdür'], ['ana', 'ev', 'Ana sayfa'], ['projeler', 'klasor', 'Projeler'], ...(ikinciPc() ? [['gulo', 'gulo', 'Gülo']] : [])].map(([id, i, ad]) => `<button type="button" role="tab" data-sekme="${id}">${ikon(i)}<i></i><span>${ad}</span></button>`).join('')}</nav>`;
const kabuk = () => `
  <div id="kok">
    <section class="kat" id="liste"><header class="ust"><h1>${LOGO}<span>Merkez</span></h1><div class="pcler" id="pc" role="status" aria-label="Bilgisayarlar"><span class="pc"><i></i><b></b> <span></span></span><span class="pc"><i></i><b></b> <span></span></span></div>
        <div class="ust-sag"><button type="button" class="yuv ara-ac" id="ara" aria-label="Merkez'de ara">${ikon('ara')}<span>Merkez'de ara…</span></button>${sesDestegi() && !bilgisayar() ? `<button type="button" class="yuv" id="konus" aria-label="Genel Müdür'e konuşarak yaz">${ikon('mik')}</button>` : ''}<button type="button" class="yuv" id="zil" aria-label="Sana sorulanlar">${ikon('zil')}<i></i></button></div></header>
      <div class="sayfalar">
        <div class="kay" data-sayfa="ana"><div id="kur-davet"></div><div id="davet"></div><nav id="ana-satirlar" aria-label="Sekreter ve FikirBulucu"></nav></div>
        <div class="kay" data-sayfa="projeler"><nav id="proje-satirlar" aria-label="Projeler"></nav></div>
        ${ikinciPc() ? guloSayfa() : ''}
      </div>
      <aside class="kay" id="yan" aria-label="Öncelikli işler ve Sekreter"></aside>
      <button type="button" id="ayar">${ikon('ayar')}Ayarlar</button>
      ${altCubuk('liste-sekme')}</section>
    <div class="kat" id="bosluk"><p>Konuşmak için soldan birini seç.</p></div>
    ${sekreterSayfasi(cizgi('M15 5l-7 7 7 7'), altCubuk('sek-sekme'))}
    <section class="kat" id="sohbet">
      <header class="bas"><button type="button" class="yuv geri" id="geri" aria-label="Geri">${cizgi('M15 5l-7 7 7 7')}</button>
        <span class="simge" id="b-simge"></span><div class="kim"><b id="b-ad"></b><span id="b-durum"></span></div><span class="cal">Çalışıyor</span>
        <button type="button" class="bas-is" id="b-durdur">${ikon('durdur')}Durdur</button><button type="button" class="bas-is" id="b-kopya">${ikon('kopya')}Cevabı Kopyala</button>
        <button type="button" class="yuv" id="ayrinti" aria-label="Durum ve işler"><svg class="ikon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="19" cy="12" r="1.7"/></svg></button><span id="t-kalan"></span><button type="button" class="bas-is" id="b-tkapat">${cizgi('M6 6l12 12M18 6L6 18')}Terminali kapat</button></header>
      <div id="t-not" hidden><span></span><button type="button"></button></div><div id="t-satir"><div id="terminal"></div><div id="t-yan"><button type="button" data-yon="ust" aria-label="Yukarı kaydır" title="Yukarı (basılı tut)">${cizgi('M6 15l6-6 6 6')}</button><button type="button" data-yon="alt" aria-label="Aşağı kaydır" title="Aşağı (basılı tut)">${cizgi('M6 9l6 6 6-6')}</button><button type="button" data-yon="son" aria-label="En alta in" title="En alta in">${cizgi('M12 4v11M6 10l6 6 6-6M6 20h12')}</button></div></div>
      <form id="t-yaz"><textarea rows="1" aria-label="Terminale mesaj" placeholder="Buraya yaz, Enter ile gönder (Shift+Enter alt satır)"></textarea><button type="submit">Gönder</button></form>
      <div class="kay" id="kaydir"><div class="akis" id="akis" role="log" aria-label="Mesajlar"></div></div>
      <div class="en-alt"><button type="button" id="b-enalt" aria-label="En alta in" tabindex="-1"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M6 13l6 6 6-6"/></svg></button></div>
      <form class="yazi" id="yazi" novalidate><div class="dosya-secili" hidden></div><div class="kutu">
        <label class="yuv atac" title="Dosya ya da görsel ekle">${cizgi('M12 5v14M5 12h14', 1.8)}<input type="file" id="dosya-sec" multiple hidden aria-label="Dosya ya da görsel ekle"></label>
        <textarea name="metin" rows="1" aria-label="Mesaj" enterkeyhint="enter"></textarea>
        <label class="yuv atac ikinci" for="dosya-sec" title="Dosya ya da görsel ekle">${ikon('atac')}</label>
        <button type="button" class="yuv mik" aria-label="Konuşarak yaz">${cizgi('M12 3.5a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0v-5a3 3 0 0 0-3-3zM5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v2.8', 1.7)}</button>
        <div class="ses-cubuk" hidden><button type="button" class="yuv ses-iptal" aria-label="Vazgeç">${cizgi('M6 6l12 12M18 6L6 18', 1.8)}</button><div class="ses-dalga" aria-hidden="true"></div><span class="ses-sure" role="status"></span><button type="button" class="yuv ses-tamam" aria-label="Yazıya çevir">${cizgi('M5 12.5l4.5 4.5L19 7.5', 2.2)}</button></div>
        <button type="submit" class="yuv gonder" aria-label="Gönder"><svg class="ikon yolla" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M2.5 3.5L22.5 12 2.5 20.5 6 13l9-1-9-1z"/></svg><svg class="ikon dur" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="7" y="7" width="10" height="10" rx="2"/></svg></button></div></form>
    </section>
    <div id="perde"></div><aside id="kagit" aria-label="Durum ve işler"></aside>
  </div>`;

const bul = (id) => (id === NOTLARIM.id ? NOTLARIM : id === GULO.id ? (terminalVar(GULO.id) ? GULO : null) : veri?.projeler.find((p) => p.id === id));
// Adres geçmişe eklenmez: iPhone'un kendi kenar kaydırması bizim geçişle çakışmasın.
const adres = (id) => history.replaceState(null, '', id ? `#/s/${id}` : sayfa ? '#/sekreter' : '#/');
const sayfaKoy = (acik) => { sayfa = acik; $('#kok').classList.toggle('sek-acik', acik); };

function ac(id) {
  const p = bul(id);
  if (!p) return;
  kagitKapat();
  if (acikSohbet() !== id) { terminalBirak(); sohbetAc(p); }
  sayfaKoy(id === 'sekreter' && sayfa); // sayfasından açılan sohbet kapanınca o sayfaya dönülür
  $('#kok').classList.toggle('pc-terminal', terminalli(id) || bilgisayar());
  sekmeGit(id === GULO.id ? 'gulo' : SABIT.includes(id) || (sekme === 'ana' && anaSayfada(id)) ? 'ana' : 'projeler');
  $('#kok').classList.add('sohbet-acik');
  katlar('#sohbet', sayfa ? '#sek' : '#liste');
  adres(id); git(0); guncelle();
  if (terminalli(id)) terminalAc(id, sohbetler[id]);
  else if (!mobil()) $('#yazi textarea').focus();
}
function sekreterAc(bolum = 'mail') {
  sekmeGit('ana');
  kagitKapat();
  if (acikSohbet()) { terminalBirak(); sohbetKapat(); $('#kok').classList.remove('sohbet-acik'); }
  sayfaKoy(true); bolumAc(bolum);
  katlar('#sek', '#liste'); adres(null); git(0); guncelle();
}
// Bilgisayarda herkes (Sekreter dahil) gerçek terminaldir, sohbet hiç görünmez; telefonda yalnız sohbet açılır (Kaan 2026-12-30).
const terminalli = (id) => terminalVar(id) && id !== NOTLARIM.id;
const sec = (id) => (id === GULO.id && !bul(id) ? guloBilgi(veri.pc) : ac(id));
function geri() {
  if (acikSohbet()) {
    terminalBirak(); sohbetKapat(); $('#kok').classList.remove('sohbet-acik');
    git(1); if (sayfa) katlar('#sek', '#liste'); // sohbet çekildi, sıradaki geri Sekreter'i kapatır
  } else if (detayKapat()) { git(0); return; } else { git(1); sayfaKoy(false); }
  adres(null); guncelle();
}

// Arama: projeler, notlar ve mailler. Seçilen kayıt kendi ekranında açılır.
function ara() {
  araAc([...veri.projeler.map((p) => ({ tur: 'proje', id: p.id, ad: p.ad, alt: p.ceo !== p.ad ? p.ceo : '' })), ...hepsi().map((n) => ({ tur: 'not', yer: n.yer, ad: n.metin, alt: n.alt || n.proje })), ...sekreterMailleri().map((m) => ({ tur: 'mail', ...m }))], (x) => {
    if (x.tur === 'proje') sec(x.id);
    else if (x.tur === 'mail') { sekreterAc('mail'); mailAc(x.id); }
    else sekreterAc(x.yer);
  });
}
// Ayarlar: bildirim, yenileme ve çıkış.
function ayarlar() {
  const d = document.createElement('dialog'), destek = bildirimDestegi(), izin = destek ? Notification.permission : '';
  const durum = !destek ? 'Bu tarayıcıda bildirim yok' : izin === 'granted' ? 'Bildirimler açık' : izin === 'denied' ? 'Bildirimler tarayıcı ayarından kapatılmış' : 'Bildirimler kapalı';
  d.className = 'onay bag';
  d.innerHTML = `<h2>Ayarlar</h2><p>${durum}. Sürüm ${SURUM}</p><div class="bag-dugmeler">${izin === 'default' ? '<button type="button" class="onay-evet" data-a="bildirim">Bildirimleri aç</button>' : ''}<button type="button" class="onay-hayir" data-a="yenile">Merkez\'i yenile</button><button type="button" class="onay-hayir" data-a="cikis">Çıkış yap</button><button type="button" data-a="">Kapat</button></div>`;
  document.body.append(d); d.addEventListener('close', () => d.remove());
  d.addEventListener('click', async (e) => {
    const a = e.target === d ? '' : e.target.closest('[data-a]')?.dataset.a;
    if (a === undefined) return;
    d.close();
    if (a === 'yenile') location.reload();
    else if (a === 'bildirim') bildirimAc().then(() => { toast('Bildirimler açık'); $('#davet').replaceChildren(); }).catch((x) => toast(x.message || 'Bildirim açılamadı'));
    else if (a === 'cikis' && await onay({ baslik: 'Çıkış yapılsın mı?', metin: 'Yeniden girmek için e-postan ve şifren gerekir.', evet: 'Çıkış yap' })) cikisYap();
  });
  d.showModal();
}
// Ana sayfa ve Projeler yan yana durur: parmakla kaydırılır ya da alttan seçilir. Genel Müdür sekmesi sayfa değil, sohbetidir.
const SAYFALAR = ['ana', 'projeler', ...(ikinciPc() ? ['gulo'] : [])];
const sekmeIsaretle = () => document.querySelectorAll('.ana-cubuk button:not([data-sekme=gm])').forEach((b) => b.setAttribute('aria-selected', b.dataset.sekme === sekme));
function sekmeGit(yeni, yumusak = false) {
  sekme = yeni; sekmeIsaretle();
  const k = $('.sayfalar');
  k.scrollTo({ left: SAYFALAR.indexOf(sekme) * k.clientWidth, behavior: yumusak && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'instant' });
}
function sayfalarKur() {
  const k = $('.sayfalar');
  let hedefte = 0;
  $('#liste-sekme').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.sekme === 'gm' || (b.dataset.sekme === 'gulo' && bul('gulo'))) { sec(b.dataset.sekme); return; } hedefte = Date.now(); if (b.dataset.sekme === sekme) $(`[data-sayfa=${sekme}]`).scrollTo({ top: 0, behavior: 'smooth' }); sekmeGit(b.dataset.sekme, true); };
  $('#sek-sekme').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.sekme === 'gm' || (b.dataset.sekme === 'gulo' && bul('gulo'))) { sec(b.dataset.sekme); return; } hedefte = Date.now(); sekmeGit(b.dataset.sekme); git(1); sayfaKoy(false); adres(null); guncelle(); };
  k.addEventListener('scroll', () => {
    if (Date.now() - hedefte < 600 || !k.clientWidth) return;
    const y = SAYFALAR[Math.round(k.scrollLeft / k.clientWidth)];
    if (y && y !== sekme) { sekme = y; sekmeIsaretle(); }
  }, { passive: true });
  new ResizeObserver(() => sekmeGit(sekme)).observe(k);
  sekmeGit(sekme);
}

function guncelle() {
  if (!hazir) return;
  const sk = sohbetler.sekreter, kisa = sekreterKisa().replace(/[*]/g, '').replace(/\s+/g, ' ').slice(0, 160);
  // Sabah özeti sayfanın kendisinde görünüyor: sayfa açılınca o mesaj okunmuş sayılır.
  if (sayfa && !acikSohbet() && document.visibilityState === 'visible' && sk && okunmadi(sk) && kisa && sk.son === kisa) okunduYaz('sekreter');
  sekreterVeri(sekVeri, { pc: pcDurumu(veri.pc) !== 'kapali', okunmadi: okunmadi(sk ?? {}), ileride: veri.ileride, projeler: veri.projeler, isler: veri.notlar });
  const bolumde = sayfa && !acikSohbet();
  listeCiz(veri, sohbetler, acikSohbet(), sec, { soru: soruSayisi(veri), zil: soruSayisi(veri) + masaSayisi() + oncelikSayisi(), bolumler: sekreterBolumleri(!!sekVeri), acikBolum: bolumde ? acikBolum() : null, bolumAc: sekreterAc });
  sohbetVeri(veri, sohbetler); terminalVeri(sohbetler);
  const n = Object.values(sohbetler).filter(okunmadi).length;
  if (n) navigator.setAppBadge?.(n).catch(() => {}); else navigator.clearAppBadge?.().catch(() => {});
}

// Bilgisayarda tek tıkla masaüstü uygulaması olarak kurulum (tarayıcı izin verdiğinde görünür).
let kurulum = null;
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); kurulum = e; if (hazir) { kurDaveti(); davet(); } });
addEventListener('appinstalled', () => { kurulum = null; $('#kur-davet')?.replaceChildren(); toast('Merkez bilgisayarına kuruldu'); });
function kurDaveti() {
  const k = $('#kur-davet');
  if (!kurulum || mobil() || localStorage.getItem('kurma-sonra')) { k.replaceChildren(); return; }
  k.innerHTML = '<div class="davet">Merkez\'i bilgisayarına uygulama olarak kur. Kendi penceresinde ve simgesiyle açılır.<div class="secim"><button type="button">Kur</button><button type="button">Şimdi değil</button></div></div>';
  const [evet, sonra] = k.querySelectorAll('button');
  evet.onclick = async () => { const o = kurulum; kurulum = null; k.replaceChildren(); await o.prompt(); davet(); };
  sonra.onclick = () => { localStorage.setItem('kurma-sonra', '1'); k.replaceChildren(); davet(); };
}

// Bildirim daveti: yalnız henüz sorulmadıysa ve cihaz destekliyorsa (iPhone'da ana ekrandaki uygulamada).
function davet() {
  const k = $('#davet');
  if ($('#kur-davet').childElementCount || !bildirimDestegi() || Notification.permission !== 'default' || localStorage.getItem('bildirim-sonra')) { k.replaceChildren(); return; }
  k.innerHTML = '<div class="davet">Yeni mesaj gelince sana bildirim göndereyim mi?<div class="secim"><button type="button">Bildirimleri aç</button><button type="button">Şimdi değil</button></div></div>';
  const [evet, sonra] = k.querySelectorAll('button');
  evet.onclick = async () => {
    evet.disabled = true;
    try { await bildirimAc(); toast('Bildirimler açık. Birazdan deneme bildirimi gelecek.'); k.replaceChildren(); } catch (e) { toast(e.message || 'Bildirim açılamadı'); evet.disabled = false; if (Notification.permission !== 'default') k.replaceChildren(); }
  };
  sonra.onclick = () => { localStorage.setItem('bildirim-sonra', '1'); k.replaceChildren(); };
}

function kur() {
  app().innerHTML = kabuk();
  $('#kok').classList.toggle('pc-terminal', bilgisayar());
  $('#b-tkapat').onclick = () => terminalKapatSor(acikSohbet(), sohbetler[acikSohbet()]);
  sekreterKur({ geri, sohbet: () => sec('sekreter'), degisti: guncelle, projeAc: sec });
  gecisKur({ geri, acikMi: () => !!acikSohbet() || sayfa });
  sohbetKur(); terminalKur((id) => sohbetler[id]);
  $('#geri').onclick = geri;
  $('#ayrinti').onclick = () => { const p = bul(acikSohbet()); if (p) ayrintiAc(veri, p, sohbetler[p.id]); };
  $('#ara').onclick = ara; $('#ayar').onclick = ayarlar;
  $('#zil').onclick = () => { if (oncelikSayisi()) sekreterAc('oncelik'); else if (soruSayisi(veri)) sekreterAc('masa'); else if (masaSayisi()) sekreterAc('mail'); else toast('Şu an sana soru yok'); };
  if ($('#konus')) $('#konus').onclick = () => { ac('gm'); $('#yazi .mik').click(); };
  hazir = true;
  sayfalarKur();
  kurDaveti(); davet(); bildirimTazele();
}

const hedef = (u) => (u === '#/sekreter' ? '/sekreter' : String(u).match(/^#\/s\/([\w-]+)$/)?.[1] ?? null);
function adrestenAc() {
  const id = istenen ?? (hedef(location.hash));
  istenen = null;
  if (id === '/sekreter') sekreterAc(); else if (id && bul(id)) ac(id); else if (!mobil() && !acikSohbet()) ac('gm'); // Kaan 2026-12-30: PC'de Merkez doğrudan terminalle açılır
}

const bilgi = (baslik, metin, dugme) => { app().innerHTML = `<main class="giris"><div class="giris-kutu"><h1>${h(baslik)}</h1><p class="ipucu">${metin}</p><br><button class="btn-ana" type="button">${h(dugme)}</button></div></main>`; return $('.btn-ana'); };

function girisGoster(hata = '') {
  app().innerHTML = `<main class="giris"><div class="giris-kutu"><h1>Merkez'e hoş geldin</h1>
    <form id="giris-form" class="form"><label>E-posta<input name="eposta" type="email" required autocomplete="username"></label>
    <label>Şifre<input name="sifre" type="password" required autocomplete="current-password"></label>
    ${hata ? `<p class="hata" role="alert">${h(hata)}</p>` : ''}<button class="btn-ana" type="submit">Giriş yap</button></form>
    <p class="ipucu">Korkmazgider hesabınla giriş yap.</p></div></main>`;
  $('#giris-form').onsubmit = async (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    $('.btn-ana').disabled = true;
    try { await girisYap(String(f.get('eposta')).trim(), String(f.get('sifre'))); } catch { girisGoster('Giriş yapılamadı. E-postanı, şifreni ve internetini kontrol et.'); }
  };
}

function veriGeldi(d) {
  veri = d;
  if (d.hata && !d.yuklendi) { hazir = false; bilgi('Veriye ulaşılamadı', h(d.hata), 'Yeniden dene').onclick = () => location.reload(); return; }
  if (!sohbetGeldi) return; // sıra baştan doğru olsun, satırlar açılışta yer değiştirmesin
  if (!hazir) { kur(); guncelle(); adrestenAc(); return; }
  guncelle();
}

function basla() {
  zoomEngeli();
  baglantiMenusu();
  girisDinle((u) => {
    birak.forEach((f) => f()); birak = [];
    durdur(); veri = null; sekVeri = null; sayfa = false; hazir = false; sohbetler = {}; sohbetGeldi = false;
    if (!u) return girisGoster();
    if (!sahipMi(u.uid)) { bilgi('Bu uygulama özeldir', `Bu hesapla Merkez'e erişilemez.<br>Hesap kimliği: <code>${h(u.uid)}</code>`, 'Çıkış yap').onclick = () => cikisYap(); return; }
    app().innerHTML = '<div class="yukleniyor">Merkez açılıyor…</div>';
    baslat(u.uid);
    birak = [abone(veriGeldi), sekreterDinle((s) => { sekVeri = s; guncelle(); }), sohbetleriDinle((s) => { sohbetler = s; if (sohbetGeldi) guncelle(); else { sohbetGeldi = true; if (veri) veriGeldi(veri); } })];
    tohumla().catch((e) => console.error('[merkez] tohum', e));
  });
  // PC sinyali kesilince ve gün değişince liste kendiliğinden tazelensin.
  setInterval(guncelle, 30000);
  genisDinle(guncelle);
  if ('serviceWorker' in navigator) swKur();
}

// Yeni sürüm gelince sayfa bir kez yenilenir; yazı yazılıyorsa uygulama arka plana gidene kadar beklenir.
function swKur() {
  const eskiVardi = !!navigator.serviceWorker.controller;
  let yenilendi = false;
  const yenile = () => {
    if (yenilendi) return;
    if (($('#yazi textarea')?.value || $('#sek textarea')?.value) && document.visibilityState === 'visible') { document.addEventListener('visibilitychange', yenile, { once: true }); return; }
    yenilendi = true; location.reload();
  };
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (eskiVardi) yenile(); });
  navigator.serviceWorker.addEventListener('message', (e) => {
    const id = e.data?.tur === 'ac' && hedef(e.data.url);
    if (id) { istenen = id; if (hazir) adrestenAc(); }
  });
  navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then((reg) => {
    const bak = () => reg.update().catch(() => {});
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') bak(); });
    setInterval(bak, 5 * 60 * 1000);
  }).catch(() => {});
}

basla();
