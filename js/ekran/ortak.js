// Sayfalar arası ortak parçalar: klavye takibi, zoom engeli, "Tüm notları işleme al" düğmesi.
import { pcAcikMi, islenecekSayisi, raporSatirlari, sonIslem, projeDurumu, bekleyenSorular, sonucParcala, DOSYA_SINIR, DOSYA_ADET, boyutMetni } from '../model.js';
import { tumunuIsle, terminalKapatIstegi, anlikSor } from '../veri.js';
import { $, h, toast, zamanMetni, onay } from '../ui.js';
import { ikon } from '../ikon.js';

// Telefonda klavye açılınca yazı çubuğu klavyenin hemen üstünde, üst bar ekranın tepesinde kalsın.
export function klavyeTakibi() {
  const vv = window.visualViewport;
  if (!vv) return;
  const kok = document.documentElement.style;
  const guncelle = () => {
    const alt = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
    kok.setProperty('--klavye', `${Math.round(alt)}px`);
    kok.setProperty('--vv-ust', `${Math.round(vv.offsetTop)}px`);
    document.documentElement.classList.toggle('klavye-acik', alt > 80);
  };
  // Klavye açılış/kapanış animasyonu sürerken ölçü yarım kalıp çubuk kayık durmasın: bitince bir daha ölç.
  const gecikmeli = () => { guncelle(); for (const ms of [120, 320, 650]) setTimeout(guncelle, ms); };
  vv.addEventListener('resize', () => requestAnimationFrame(guncelle));
  vv.addEventListener('scroll', () => requestAnimationFrame(guncelle));
  document.addEventListener('focusin', gecikmeli);
  document.addEventListener('focusout', gecikmeli);
  guncelle();
}

// İki parmakla büyütme / çift dokunma zoom'u kapalı (uygulama gibi dursun).
export function zoomEngeli() {
  for (const ad of ['gesturestart', 'gesturechange', 'gestureend']) {
    document.addEventListener(ad, (e) => e.preventDefault(), { passive: false });
  }
  document.addEventListener('touchmove', (e) => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
}

export function pcKapaliUyar() {
  toast('PC kapalı. PC açılınca tekrar dene.');
}

export function topluDugmeHTML(d) {
  const n = islenecekSayisi(d.notlar);
  if (!n) return '';
  const pc = pcAcikMi(d.pc);
  return `
    <button type="button" class="toplu-dugme ${pc ? '' : 'pasif'}" data-is="toplu" aria-disabled="${!pc}">
      ${ikon('hepsi')}<span><strong>Tüm notları işleme al</strong><small>${n} not · sırayla, önce Genel Müdür</small></span>
    </button>`;
}

export function topluBagla(d) {
  const b = $('[data-is=toplu]');
  if (!b) return;
  b.onclick = async () => {
    if (!pcAcikMi(d.pc)) { pcKapaliUyar(); return; }
    b.disabled = true;
    try {
      const k = await tumunuIsle(d.notlar);
      toast(`${k} proje sıraya alındı, PC tek tek başlatıyor`);
    } catch { b.disabled = false; toast('Gönderilemedi, tekrar dene'); }
  };
}

// PC'de açık görev terminallerinin HEPSİ burada listelenir; altında çalışıyor mu / işi bitti mi yazar.
// Dokununca hemen kapanmaz: önce onay penceresi (çalışıyorsa "işleme devam ediyor, emin misin?", bittiyse "işi bitti, kapatılsın mı?").
// Telefondan verilen CEO işi bitince 25 dk açık kalır (ek isteyebilesin diye), sonra köprü kendisi kapatır.
// projeId verilirse yalnız o projenin terminalleri.
export function kapatilabilirTerminaller(d, projeId = null) {
  if (!pcAcikMi(d.pc)) return [];
  return (d.pc?.terminaller ?? [])
    .filter((t) => !projeId || t.projeId === projeId);
}

const terminalAdi = (d, t) => {
  const p = (d.projeler ?? []).find((x) => x.id === t.projeId);
  return t.gm ? 'Genel Müdür' : p ? (p.ceo === p.ad ? p.ad : `${p.ceo} · ${p.ad}`) : 'Görev terminali';
};

export function terminalKapatHTML(d, projeId = null) {
  return kapatilabilirTerminaller(d, projeId).map((t) => {
    const kalan = t.otoKapanisMs ? Math.max(1, Math.round((t.otoKapanisMs - Date.now()) / 60000)) : null;
    const durum = !t.bitti
      ? '<span class="t-durum calisiyor">Çalışıyor · iş devam ediyor</span>'
      : `<span class="t-durum">İşi bitti · ${kalan ? `${kalan} dk sonra kendiliğinden kapanır` : 'sen kapatana kadar açık'}</span>`;
    return `
    <button type="button" class="toplu-dugme gm-kapat" data-is="terminal-kapat" data-gorev="${h(t.gorevId)}" data-proje="${h(t.projeId ?? '')}" data-ad="${h(terminalAdi(d, t))}" data-calisiyor="${t.bitti ? '' : '1'}">
      ${ikon('terminal')}<span><strong>${h(terminalAdi(d, t))}</strong><small>${durum}</small></span><span class="t-kapat">Kapat</span>
    </button>`;
  }).join('');
}

export function terminalKapatBagla(d) {
  document.querySelectorAll('[data-is=terminal-kapat]').forEach((b) => {
    b.onclick = async () => {
      if (!pcAcikMi(d.pc)) { pcKapaliUyar(); return; }
      const ad = b.dataset.ad;
      const { gorev, proje, calisiyor } = b.dataset;
      const tamam = await onay(calisiyor
        ? { baslik: `${ad} hâlâ çalışıyor`, metin: 'Bu terminal işleme devam ediyor. Kapatırsan iş yarıda kalır. Kapatmak istediğine emin misin?', evet: 'Yine de kapat', tehlikeli: true }
        : { baslik: `${ad}: işi bitti`, metin: 'Bu terminalin işi bitti. Kapatılsın mı?', evet: 'Kapat' });
      if (!tamam) return;
      b.disabled = true;
      try {
        await terminalKapatIstegi(proje || null, gorev);
        toast(`${ad} terminali kapatılıyor`);
      } catch { b.disabled = false; toast('Gönderilemedi, tekrar dene'); }
    };
  });
}

export function anaBagla(d) { topluBagla(d); terminalKapatBagla(d); }

export { h };

// Durum raporu: satır satır madde listesi.
export function raporHTML(metin) {
  return `<ul class="rapor-metin">${raporSatirlari(metin).map((m) => `<li class="rm rm-${m.tur}"><i aria-hidden="true"></i><span>${h(m.metin)}</span></li>`).join('')}</ul>`;
}

// Projenin durum lambası + etiketi (Çalışıyor / Cevabını bekliyor / n not bekliyor / Boşta).
export function durumBilgisi(d, p) {
  const soru = bekleyenSorular(d.projeler, d.notlar).filter((s) => s.projeId === p.id).length;
  return projeDurumu(p, pcAcikMi(d.pc) ? (d.pc?.terminaller ?? []) : [], soru);
}
export function rozetHTML(durum) {
  return `<span class="rozet rozet-${durum.tur}"><i aria-hidden="true"></i>${h(durum.etiket)}</span>`;
}

// Biten işin sonucu, her yerde aynı kalıp: Yapıldı / Kaldı / Çıktı satırları.
const SONUC_AD = { yapildi: 'Yapıldı', kaldi: 'Kaldı', cikti: 'Çıktı' };
export function sonucHTML(sonuc) {
  return sonucParcala(sonuc).map((x) => `<span class="sonuc-satir sonuc-${x.tur}"><b>${SONUC_AD[x.tur]}</b><span>${h(x.metin)}</span></span>`).join('');
}

// "Son işlem": projede en son biten iş (CEO'nun bitir sonucu), raporun altında hep güncel.
export function sonIslemHTML(d, projeId) {
  const s = sonIslem(d.notlar, projeId);
  if (!s) return '';
  return `<p class="son-islem"><span>Son işlem${s.zaman ? ` · ${h(zamanMetni(s.zaman))}` : ''}</span>${h(s.metin)}</p>`;
}

// Telefonda klavye açıkken "Ekle"ye dokununca: alan odağını kaybetmesin (klavye kapanıp çubuk kaymasın),
// gönderim parmak kalkınca hemen olsun. Böylece önce "Bitti" demeye gerek kalmaz.
export function dokununcaGonder(form) {
  const b = form?.querySelector('button[type=submit]');
  if (!b) return;
  b.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') e.preventDefault(); });
  b.addEventListener('mousedown', (e) => e.preventDefault());
  b.addEventListener('touchend', (e) => {
    const t = e.changedTouches[0];
    const r = b.getBoundingClientRect();
    if (t && (t.clientX < r.left - 10 || t.clientX > r.right + 10 || t.clientY < r.top - 10 || t.clientY > r.bottom + 10)) return;
    e.preventDefault();
    form.requestSubmit();
  }, { passive: false });
}

// Ana sayfanın üstünde: PC'de açık terminaller (yoksa hiç görünmez).
export function terminallerBlokHTML(d) {
  const html = terminalKapatHTML(d);
  if (!html) return '';
  const n = kapatilabilirTerminaller(d).length;
  return `<section class="blok" aria-labelledby="b-terminal">
      <h2 id="b-terminal" class="blok-baslik">PC'de açık terminaller <span class="sayi">${n}</span></h2>
      ${html}
    </section>`;
}

// "Ne durumda?": CEO işini bitirmeyi beklemeden PC anında kısa durum yazar (birkaç saniye).
const soruluyor = new Map(); // projeId ('*' = hepsi) → soruluş ms
const ms = (t) => t?.toMillis?.() ?? 0;
export function anlikBekliyor(p) {
  const t = Math.max(soruluyor.get(p.id) ?? 0, soruluyor.get('*') ?? 0);
  return t > 0 && ms(p.anlikZaman) < t - 5000 && Date.now() - t < 60000;
}
export function anlikHTML(p, { dugme = true } = {}) {
  const bekliyor = anlikBekliyor(p);
  const taze = p.anlik && Date.now() - ms(p.anlikZaman) < 6 * 3600000;
  return `
    <div class="anlik" data-proje="${h(p.id)}">
      ${taze ? `<div class="anlik-kutu"><span class="anlik-bas">Ne durumda · ${h(zamanMetni(p.anlikZaman))}</span>${raporHTML(p.anlik)}</div>` : ''}
      ${bekliyor ? '<p class="not-calisan">PC\'ye soruluyor…</p>'
        : dugme ? `<button type="button" class="btn-ikincil" data-is="anlik" title="CEO'yu beklemeden, PC birkaç saniyede kısa durum yazar">${ikon('nabiz')}<span>Ne durumda?</span></button>` : ''}
    </div>`;
}
export function anlikBagla(d) {
  document.querySelectorAll('[data-is=anlik], [data-is=anlik-hepsi]').forEach((b) => {
    b.onclick = async () => {
      if (!pcAcikMi(d.pc)) { pcKapaliUyar(); return; }
      const id = b.dataset.is === 'anlik-hepsi' ? null : b.closest('[data-proje]')?.dataset.proje;
      b.disabled = true;
      soruluyor.set(id ?? '*', Date.now());
      try {
        await anlikSor(id);
        toast('Soruldu, birkaç saniyede gelir');
      } catch { soruluyor.delete(id ?? '*'); b.disabled = false; toast('Gönderilemedi, tekrar dene'); }
    };
  });
}

// ---- Dosya / görsel eki (iş ve ek formlarındaki ataç) ----
// Seçilen dosyalar yeniden çizimde kaybolmasın diye form kimliğiyle burada tutulur.
const secili = new Map(); // form kimliği → [{ ad, tur, boyut, veri (base64) }]

export const atacHTML = () => `<label class="atac" title="Dosya ya da görsel ekle">${ikon('atac')}<input type="file" multiple hidden aria-label="Dosya ya da görsel ekle"></label>`;
export const dosyaSeciliHTML = () => '<div class="dosya-secili" hidden></div>';

// Nottaki / ekteki dosyaların künyesi (balonun içinde).
export function dosyalarHTML(dosyalar) {
  if (!dosyalar?.length) return '';
  return `<ul class="dosyalar">${dosyalar.map((d) => `<li>${ikon('atac')}<span>${h(d.ad)}</span><small>${h(boyutMetni(d.boyut))}</small></li>`).join('')}</ul>`;
}

const base64 = (blob) => new Promise((coz, ret) => {
  const o = new FileReader();
  o.onload = () => coz(String(o.result).split(',')[1] ?? '');
  o.onerror = () => ret(new Error('Dosya okunamadı'));
  o.readAsDataURL(blob);
});

// Büyük görseli sınırın altına inene kadar küçültür (JPEG); olmazsa null.
async function gorselKucult(f) {
  const bmp = await createImageBitmap(f);
  let kenar = 1800, kalite = 0.85;
  for (let i = 0; i < 6; i++) {
    const o = Math.min(1, kenar / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(bmp.width * o)); c.height = Math.max(1, Math.round(bmp.height * o));
    const x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
    x.drawImage(bmp, 0, 0, c.width, c.height);
    const b = await new Promise((r) => c.toBlob(r, 'image/jpeg', kalite));
    if (b && b.size <= DOSYA_SINIR) return b;
    kenar = Math.round(kenar * 0.8); kalite = Math.max(0.6, kalite - 0.07);
  }
  return null;
}

async function dosyaHazirla(f) {
  let blob = f;
  let ad = f.name || `gorsel-${Date.now()}.png`;
  let tur = f.type || 'application/octet-stream';
  const gorsel = /^image\//.test(tur) && !/gif|svg/.test(tur);
  if (gorsel && f.size > DOSYA_SINIR) {
    const k = await gorselKucult(f).catch(() => null);
    if (k) { blob = k; tur = 'image/jpeg'; ad = ad.replace(/\.[^.]+$/, '') + '.jpg'; }
  }
  if (blob.size > DOSYA_SINIR) throw new Error(`${ad} çok büyük (görsel dışı dosyada en fazla ${boyutMetni(DOSYA_SINIR)})`);
  if (!blob.size) throw new Error(`${ad} boş`);
  return { ad, tur, boyut: blob.size, veri: await base64(blob) };
}

// Formdaki ataç + seçili dosya şeridi + panodan görsel yapıştırma. Dönen: { al, temizle, geriKoy }.
export function dosyaBagla(form) {
  const kimlik = form.id;
  const liste = () => secili.get(kimlik) ?? [];
  const ciz = () => {
    const f = document.getElementById(kimlik);
    const kutu = f?.querySelector('.dosya-secili');
    if (!kutu) return;
    const l = liste();
    kutu.hidden = !l.length;
    kutu.innerHTML = l.map((d, i) => `<button type="button" class="dosya-cip" data-i="${i}" title="Kaldır">${
      /^image\//.test(d.tur) ? `<img src="data:${h(d.tur)};base64,${d.veri}" alt="">` : ikon('atac')}<span>${h(d.ad)}</span><b aria-hidden="true">×</b></button>`).join('');
    const ta = f.querySelector('textarea');
    if (ta) ta.required = !l.length;
  };
  const ekle = async (dosyalar) => {
    for (const d of dosyalar) {
      if (liste().length >= DOSYA_ADET) { toast(`Bir işe en fazla ${DOSYA_ADET} dosya`); break; }
      try { const hazir = await dosyaHazirla(d); secili.set(kimlik, [...liste(), hazir]); ciz(); }
      catch (e) { toast(e.message || 'Dosya eklenemedi'); }
    }
  };
  const giris = form.querySelector('input[type=file]');
  if (giris) giris.onchange = () => { const l = [...giris.files]; giris.value = ''; ekle(l); };
  const kutu = form.querySelector('.dosya-secili');
  if (kutu) kutu.onclick = (e) => {
    const b = e.target.closest('.dosya-cip');
    if (!b) return;
    secili.set(kimlik, liste().filter((_, i) => i !== Number(b.dataset.i)));
    ciz();
  };
  form.querySelector('textarea')?.addEventListener('paste', (e) => {
    const l = [...(e.clipboardData?.files ?? [])];
    if (l.length) { e.preventDefault(); ekle(l); }
  });
  ciz();
  return {
    al: liste,
    temizle: () => { secili.delete(kimlik); ciz(); },
    geriKoy: (l) => { if (l.length) { secili.set(kimlik, l); ciz(); } },
  };
}
