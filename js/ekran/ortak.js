// Sayfalar arası ortak parçalar: klavye takibi, zoom engeli, "Tüm notları işleme al" düğmesi.
import { pcAcikMi, islenecekSayisi, raporSatirlari, sonIslem, projeDurumu, bekleyenSorular, sonucParcala } from '../model.js';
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
