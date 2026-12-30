// Sohbet ekranı. Mesajlar kimliğiyle tutulur; gelen veri yalnız değişen mesajı günceller, yazarken de cevap akar.
import { pcAcikMi, pcDurumu, PC_YAZI, mesajHTML, okunmadi, kalanMetni } from '../model.js';
import { mesajlariDinle, mesajYolla, izinCevapla, sohbetIstegi, okunduYaz, gorduYaz } from '../sohbet-veri.js';
import { dosyaYukle, ileriEkle, ileriDurum, ileriSil } from '../veri.js';
import { dosyaBagla, dokununcaGonder, dosyalarHTML } from '../dosya.js';
import { $, h, toast, onay, seciliMi, mesajKopyala } from '../ui.js';
import { sesKur } from '../ses.js';
import { NOTLARIM, simge, renk } from './liste.js';

let acik = null, proje = null, kapat = null, mesajlar = [], veri = null, sohbetler = {}, dosya = null, ilk = true, adet = 60, dahaVar = false;
const ogeler = new Map();
const taslaklar = new Map();
export const acikSohbet = () => acik;
const akis = () => $('#akis'), kay = () => $('#kaydir'), ta = () => $('#yazi textarea');
const dipte = () => !seciliMi() && kay().scrollHeight - kay().scrollTop - kay().clientHeight < 110;
const dibe = (yumusak = true) => kay().scrollTo({ top: kay().scrollHeight, behavior: yumusak ? 'smooth' : 'instant' });
const gorunur = () => document.visibilityState === 'visible';

// ---- Akan yazı: gelen parça bir anda değil, kelime kelime görünür ----
function akit(o) {
  if (o.sayac) return;
  const adim = () => {
    o.sayac = 0;
    const kalan = o.hedef.length - o.gorunen;
    if (kalan <= 0) { o.bitti?.(); return; }
    let son = o.gorunen + Math.max(2, Math.ceil(kalan / 22));
    while (son < o.hedef.length && !/\s/.test(o.hedef[son])) son++;
    o.gorunen = son;
    const asagida = dipte();
    o.yazi.innerHTML = mesajHTML(o.hedef.slice(0, son));
    if (asagida) kay().scrollTop = kay().scrollHeight;
    o.sayac = setTimeout(adim, 34);
  };
  adim();
}

function dugmeler(m, sonuncu) {
  if (!m.secenekler?.length || m.durum === 'yaziyor') return '';
  if (m.tur === 'izin') { if (m.cevap) return `<span class="kucuk">${m.cevap === 'Evet' ? 'İzin verdin' : m.cevap === 'Hayır' ? 'İzin vermedin' : 'Cevaplanmadı'}</span>`; }
  else if (!sonuncu) return '';
  return `<div class="secim gir">${m.secenekler.map((s) => `<button type="button" data-secenek="${h(s)}">${h(s)}</button>`).join('')}</div>`;
}

// İzin sorusunda bilgisayar komutu kapalı "Ayrıntı" satırında durur; Kaan yalnız soruyu görür.
function icerikHTML(m, metin) {
  const i = m.tur === 'izin' ? metin.indexOf('\n\n') : -1;
  return i < 0 ? mesajHTML(metin) : `${mesajHTML(metin.slice(0, i))}<details class="komut"><summary>Ayrıntı</summary><pre>${h(metin.slice(i + 2))}</pre></details>`;
}
// Gönder düğmesi iş sürerken Durdur'a dönüşür; yanlış dokunuş işi kesmesin diye önce sorulur.
async function durdurSor(p) {
  const suruyor = () => $('#sohbet').classList.contains('calisiyor');
  if (!suruyor()) return;
  const ad = proje.ad;
  if (!await onay({ baslik: 'İş durdurulsun mu?', metin: `${ad} şu an çalışıyor. Durdurursan iş yarıda kalır.`, evet: 'Durdur', hayir: 'Devam etsin', tehlikeli: true })) return;
  if (acik !== p || !suruyor()) { toast('İş zaten bitmiş'); return; }
  sohbetIstegi(p, 'durdur').catch(() => toast('Durdurulamadı'));
}
const saatHTML = (m) => { const d = m.zaman?.toDate?.(); return d ? `<time>${d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}</time>` : ''; };
function mesajCiz(m, sonuncu) {
  let o = ogeler.get(m.id);
  if (!o) {
    const el = document.createElement('div');
    o = { el, gorunen: 0, hedef: '' };
    el.className = `m ${m.tur === 'ayrac' ? 'ara' : m.kim === 'ben' ? 'ben' : 'o'}${ilk ? '' : ' gir'}`;
    el.dataset.id = m.id;
    if (m.kim === 'ceo' && m.tur !== 'ayrac') { el.innerHTML = `<span class="simge yuz">${simge(acik)}</span><div class="balon"><div class="yazi-ic"></div><div class="kunye"></div></div><div class="alt"></div>`; o.yazi = $('.yazi-ic', el); o.kunye = $('.kunye', el); o.alt = el.lastChild; }
    ogeler.set(m.id, o);
  }
  if (!o.yazi) {
    const html = m.tur === 'ayrac' ? '<span>Yeni sohbet</span>' : `${h(m.metin)}${dosyalarHTML(m.dosyalar)}${saatHTML(m)}`;
    if (o.html !== html) { o.html = html; o.el.innerHTML = html; }
    return o.el;
  }
  const altHTML = `${m.durum === 'durduruldu' ? '<span class="kucuk">Durduruldu</span>' : ''}${dugmeler(m, sonuncu)}`;
  const kunyeHTML = m.durum === 'yaziyor' || !m.metin ? '' : `${saatHTML(m)}${m.tur === 'izin' ? '' : '<button type="button" class="kopyala" data-kopya>Kopyala</button>'}`;
  const altYaz = () => { if (o.kunyeHTML !== kunyeHTML) { o.kunyeHTML = kunyeHTML; const d = dipte(); o.kunye.innerHTML = kunyeHTML; if (d && !ilk) dibe(); } if (o.altHTML !== altHTML) { o.altHTML = altHTML; const d = dipte(); o.alt.innerHTML = altHTML; if (d && !ilk) dibe(); } };
  o.el.classList.toggle('sorunlu', m.durum === 'hata');
  if (o.hedef !== m.metin) {
    const canli = !ilk && m.tur !== 'izin' && m.metin.startsWith(o.hedef.trimEnd());
    o.hedef = m.metin;
    if (canli) { o.bitti = altYaz; akit(o); return o.el; }
    clearTimeout(o.sayac); o.sayac = 0; o.gorunen = m.metin.length; o.yazi.innerHTML = icerikHTML(m, m.metin);
  }
  o.bitti = altYaz;
  if (!o.sayac) altYaz();
  return o.el;
}

function durumSatiri() {
  const s = sohbetler[acik], pc = pcDurumu(veri?.pc), son = mesajlar.at(-1);
  const bekliyor = son?.kim === 'ben' && son.durum !== 'iletildi';
  if (acik === NOTLARIM.id) return null;
  if (son?.kim === 'ben' && son.gidiyor && (!navigator.onLine || veri?.agYok)) return { metin: 'Telefon internete ulaşamıyor, mesajın kayıtlı', duz: true };
  if (pc === 'baglaniyor' && (bekliyor || s?.calisiyor)) return { metin: bekliyor && son.gidiyor ? 'Bağlanıyor, mesajın kaydedildi' : 'Bağlanıyor', duz: true };
  if (pc === 'kapali' && (bekliyor || s?.calisiyor)) return { metin: 'PC kapalı, açılınca cevaplayacak', duz: true };
  if (son?.kim === 'ben' && son.gidiyor && son.durum === 'bekliyor') return { metin: 'Gönderiliyor', duz: true };
  if (son?.kim === 'ceo' && son.durum === 'yaziyor') return null;
  if (s?.calisiyor && son?.tur === 'izin' && !son.cevap) return null;
  if (s?.calisiyor) return { metin: s.adim || (son?.kim === 'ben' ? 'İletildi, düşünüyor…' : 'Devam ediyor…') };
  if (son?.durum === 'sirada') return { metin: 'Sırada, birazdan başlıyor' };
  if (bekliyor) return { metin: 'Gönderildi', duz: true };
  return null;
}

function notMesajlari() {
  return veri.ileride.filter((x) => x.durum !== 'bitti').slice().reverse().map((x) => ({ id: 'n-' + x.id, not: x, kim: x.kaynak === 'gm' ? 'ceo' : 'ben', tur: 'mesaj', metin: x.metin, durum: 'bitti' }));
}

function ciz() {
  if (!acik || !veri) return;
  const liste = acik === NOTLARIM.id ? notMesajlari() : mesajlar;
  const asagida = ilk || dipte();
  const sonuncu = liste.filter((m) => m.tur !== 'ayrac').at(-1);
  const dizi = liste.map((m) => mesajCiz(m, m === sonuncu));
  if (acik === NOTLARIM.id) for (const m of liste) {
    const el = ogeler.get(m.id).el;
    if (!el.querySelector('.not-is')) el.insertAdjacentHTML('beforeend', '<div class="not-is"><button type="button" data-not="bitti">Bakıldı</button><button type="button" data-not="sil">Sil</button></div>');
  }
  if (!liste.length) {
    const bos = ogeler.get('bos')?.el ?? Object.assign(document.createElement('div'), { className: 'bos' });
    bos.textContent = acik === NOTLARIM.id ? 'Aklına geleni yaz, burada dursun.' : `${proje.ad} seni dinliyor. Ne yapalım?`;
    ogeler.set('bos', { el: bos }); dizi.push(bos);
  } else ogeler.delete('bos');
  const d = durumSatiri();
  let ds = ogeler.get('durum')?.el;
  if (d) {
    if (!ds) { ds = document.createElement('div'); ds.innerHTML = '<span></span>'; ogeler.set('durum', { el: ds }); }
    ds.className = 'm adim'; const sp = ds.firstChild; sp.className = d.duz ? '' : 'parilti'; if (sp.textContent !== d.metin) sp.textContent = d.metin;
    dizi.push(ds);
  }
  if (dahaVar && acik !== NOTLARIM.id) {
    const b = ogeler.get('daha')?.el ?? Object.assign(document.createElement('button'), { type: 'button', className: 'daha', textContent: 'Daha eskiler' });
    ogeler.set('daha', { el: b }); b.onclick = () => { adet += 60; const y = kay().scrollHeight - kay().scrollTop; ilk = true; dinle(() => { kay().scrollTop = kay().scrollHeight - y; }); };
    dizi.unshift(b);
  }
  const kutu = akis();
  dizi.forEach((e, i) => { if (kutu.children[i] !== e) kutu.insertBefore(e, kutu.children[i] ?? null); });
  while (kutu.children.length > dizi.length) kutu.lastChild.remove();
  if (asagida) dibe(!ilk);

  const s = sohbetler[acik], calisiyor = !!s?.calisiyor && pcAcikMi(veri.pc);
  const bd = $('#b-durum'), dm = acik === NOTLARIM.id ? 'Yalnız sana görünür' : proje.ceo && proje.ceo !== proje.ad ? proje.ceo : pcAcikMi(veri.pc) ? 'Hazır' : PC_YAZI[pcDurumu(veri.pc)], ek = s?.terminal && acik !== NOTLARIM.id && pcAcikMi(veri.pc) ? ' • terminal açık' : '';
  if (bd.textContent !== dm + ek) bd.textContent = dm + ek;
  $('#sohbet').classList.toggle('calisiyor', calisiyor);
  if (acik !== 'gulo') $('#sohbet').classList.toggle('t-acik', !!ek); // Gülo'da terminal.js söyler
  kalanYaz();
  dugme();
  if (okunmadi(s) && gorunur()) okunduYaz(acik);
  if (gorunur() && sonuncu?.kim === 'ceo' && sonuncu.durum !== 'yaziyor' && acik !== NOTLARIM.id) gorduYaz(sonuncu.id);
}
// Boş duran terminalin kapanmasına kalan süre; köprü kapanma anını yazar.
function kalanYaz() {
  const e = $('#t-kalan'), s = sohbetler[acik]; if (!e) return;
  const m = s?.terminal && !s.calisiyor ? kalanMetni(s) : '';
  if (e.textContent !== m) e.textContent = m;
}
setInterval(kalanYaz, 10000);
function dugme() {
  const dolu = !!ta().value.trim() || !!dosya?.al().length, dur = $('#sohbet').classList.contains('calisiyor') && !dolu;
  const g = $('#yazi .gonder');
  g.classList.toggle('dursun', dur); g.classList.toggle('hazir', dolu || dur);
  g.setAttribute('aria-label', dur ? 'Durdur' : 'Gönder');
}
const boyut = () => { const t = ta(); t.style.height = '44px'; t.style.height = `${Math.min(150, t.scrollHeight)}px`; };

function dinle(sonra) {
  kapat?.();
  const p = acik;
  kapat = mesajlariDinle(p, (l, daha) => {
    if (acik !== p) return;
    mesajlar = l; dahaVar = daha; ciz(); sonra?.(); sonra = null; ilk = false;
  }, adet);
}

function taslakSakla() {
  if (!acik) return;
  taslaklar.set(acik, { metin: ta().value, dosyalar: dosya.al() });
}
export function sohbetAc(p) {
  taslakSakla();
  for (const o of ogeler.values()) clearTimeout(o.sayac);
  ogeler.clear(); akis().replaceChildren();
  acik = p.id; proje = p; mesajlar = []; ilk = true; adet = 60; dahaVar = false;
  $('#sohbet').style.setProperty('--renk', renk(p)); $('#sohbet').dataset.kisi = p.id;
  $('#b-simge').innerHTML = simge(p.id); $('#b-ad').textContent = p.ad;
  const not = p.id === NOTLARIM.id || p.id === 'gulo'; // Merkez sohbeti olmayanlar
  $('#ayrinti').style.visibility = not ? 'hidden' : ''; $('#yazi .atac').style.visibility = not ? 'hidden' : '';
  const t = taslaklar.get(p.id);
  dosya.temizle(); if (t?.dosyalar.length) dosya.geriKoy(t.dosyalar);
  ta().value = t?.metin ?? ''; ta().placeholder = not ? 'Not al…' : 'Mesaj yaz…'; boyut();
  if (not) { kapat?.(); kapat = null; ciz(); ilk = false; } else dinle();
}
export function sohbetKapat() {
  taslakSakla(); ta().blur();
  kapat?.(); kapat = null; acik = null; proje = null;
}
export function sohbetVeri(d, s) { veri = d; sohbetler = s; if (acik && (mesajlar.length || !ilk)) ciz(); }

export async function gonder(metin, dosyalar = [], yuklu = []) {
  const p = acik, m = metin.trim() || (dosyalar.length ? 'Ekteki dosyaya bak.' : '');
  if (!m || !p) return true;
  try {
    if (p === NOTLARIM.id) { ileriEkle(m, 'ben'); requestAnimationFrame(() => dibe()); return true; }
    const kunye = [...yuklu];
    if (dosyalar.length) toast('Dosya yükleniyor…');
    for (const d of dosyalar) kunye.push(await dosyaYukle(d));
    mesajYolla(p, m, kunye).catch(() => toast('Mesaj gönderilemedi, tekrar dene'));
    requestAnimationFrame(() => dibe());
    return true;
  } catch { toast('Dosya yüklenemedi, tekrar dene'); return false; }
}

export function sohbetKur() {
  const form = $('#yazi');
  dosya = dosyaBagla(form); dokununcaGonder(form);
  sesKur({ form, pcAcik: () => pcDurumu(veri?.pc) !== 'kapali', yazildi: (m) => { const t = ta(); t.value = t.value.trim() ? `${t.value.trimEnd()} ${m}` : m; boyut(); dugme(); if (matchMedia('(pointer: fine)').matches) t.focus(); } });
  new MutationObserver(dugme).observe($('.dosya-secili', form), { childList: true });
  ta().addEventListener('input', () => { boyut(); dugme(); });
  ta().addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && matchMedia('(pointer: fine)').matches) { e.preventDefault(); form.requestSubmit(); } });
  form.onsubmit = async (e) => {
    e.preventDefault();
    if (ta().value.trim() && matchMedia('(pointer: coarse)').matches) ta().blur(); // telefonda gönderince klavye kapanır
    const metin = ta().value, dosyalar = dosya.al(), p = acik;
    if (!metin.trim() && !dosyalar.length) { durdurSor(p); return; }
    ta().value = ''; boyut(); dosya.temizle(); dugme();
    if (!await gonder(metin, dosyalar) && acik === p && !ta().value) { ta().value = metin; dosya.geriKoy(dosyalar); boyut(); dugme(); }
  };
  akis().addEventListener('click', (e) => {
    const b = e.target.closest('button'), id = e.target.closest('.m')?.dataset.id;
    if (!b || !id) return;
    if ('kopya' in b.dataset) mesajKopyala(ogeler.get(id).hedef);
    else if (b.dataset.secenek) {
      const m = mesajlar.find((x) => x.id === id);
      b.parentElement.querySelectorAll('button').forEach((x) => { x.disabled = true; });
      if (m?.tur === 'izin') izinCevapla(acik, id, b.dataset.secenek).catch(() => toast('Gönderilemedi, tekrar dene'));
      else gonder(b.dataset.secenek);
    } else if (b.dataset.not) {
      const n = veri.ileride.find((x) => 'n-' + x.id === id);
      if (!n) return;
      if (b.dataset.not === 'bitti') { ileriDurum(n.id, 'bitti'); toast('Bakıldı', () => ileriDurum(n.id, 'acik')); }
      else onay({ baslik: 'Silmek istiyor musun?', metin: n.metin.slice(0, 140), evet: 'Sil' }).then((evet) => { if (!evet) return; ileriSil(n.id); toast('Silindi', () => ileriEkle(n.metin, n.kaynak, n.projeId ?? null)); });
    }
  });
  // En alta in: dipten uzaklaşınca görünür. Mesaj uzadıkça ve ekran dönünce de yeniden bakılır.
  const enAlt = $('#b-enalt'), enAltBak = () => { const k = kay(), gor = k.scrollHeight - k.scrollTop - k.clientHeight > 160; enAlt.classList.toggle('gor', gor); enAlt.tabIndex = gor ? 0 : -1; };
  kay().addEventListener('scroll', enAltBak, { passive: true });
  const ro = new ResizeObserver(enAltBak); ro.observe(akis()); ro.observe(kay());
  enAlt.onclick = () => dibe();
  $('#b-durdur').onclick = () => durdurSor(acik);
  $('#b-kopya').onclick = () => { const m = mesajlar.filter((x) => x.kim === 'ceo' && x.tur === 'mesaj' && x.metin).at(-1); if (m) mesajKopyala(m.metin); else toast('Kopyalanacak cevap yok'); };
  $('#kok').addEventListener('klavye', () => dibe(false));
  document.addEventListener('visibilitychange', () => { if (gorunur()) ciz(); });
}
