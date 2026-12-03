// Sayfalar arası ortak parçalar: klavye takibi, zoom engeli, "Tüm notları işleme al" düğmesi.
import { pcAcikMi, islenecekSayisi, raporMaddeleri } from '../model.js';
import { tumunuIsle, terminalKapatIstegi } from '../veri.js';
import { $, h, toast } from '../ui.js';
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
  vv.addEventListener('resize', guncelle);
  vv.addEventListener('scroll', guncelle);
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

// PC'de açık görev terminalleri: işi biten CEO terminalleri ve Genel Müdür pencereleri burada "Terminali kapat" tuşu olur.
// Telefondan verilen CEO işi bitince 25 dk açık kalır (ek isteyebilesin diye), sonra köprü kendisi kapatır.
// projeId verilirse yalnız o projenin terminalleri.
export function kapatilabilirTerminaller(d, projeId = null) {
  if (!pcAcikMi(d.pc)) return [];
  return (d.pc?.terminaller ?? [])
    .filter((t) => (t.gm || t.bitti) && (!projeId || t.projeId === projeId));
}

export function terminalKapatHTML(d, projeId = null) {
  return kapatilabilirTerminaller(d, projeId).map((t) => {
    const p = (d.projeler ?? []).find((x) => x.id === t.projeId);
    const kim = t.gm ? 'Genel Müdür' : p ? (p.ceo === p.ad ? p.ad : `${p.ceo} · ${p.ad}`) : 'Görev terminali';
    const kalan = t.otoKapanisMs ? Math.max(1, Math.round((t.otoKapanisMs - Date.now()) / 60000)) : null;
    const alt = t.gm ? (t.bitti ? 'iş bitti · sen kapatana kadar açık' : 'çalışıyor · sen kapatana kadar açık')
      : kalan ? `iş bitti · ${kalan} dk sonra kendiliğinden kapanır` : 'iş bitti · sen kapatana kadar açık';
    return `
    <button type="button" class="toplu-dugme gm-kapat" data-is="terminal-kapat" data-gorev="${h(t.gorevId)}" data-proje="${h(t.projeId ?? '')}">
      ${ikon('terminal')}<span><strong>Terminali kapat — ${h(kim)}</strong><small>${h(alt)}</small></span>
    </button>`;
  }).join('');
}

export function terminalKapatBagla(d) {
  document.querySelectorAll('[data-is=terminal-kapat]').forEach((b) => {
    b.onclick = async () => {
      if (!pcAcikMi(d.pc)) { pcKapaliUyar(); return; }
      b.disabled = true;
      try {
        await terminalKapatIstegi(b.dataset.proje || null, b.dataset.gorev);
        toast('Terminal kapatılıyor');
      } catch { b.disabled = false; toast('Gönderilemedi, tekrar dene'); }
    };
  });
}

export function anaBagla(d) { topluBagla(d); terminalKapatBagla(d); }

export { h };

// Durum raporu: satır satır madde listesi.
export function raporHTML(metin) {
  return `<ul class="rapor-metin">${raporMaddeleri(metin).map((m) => `<li>${h(m)}</li>`).join('')}</ul>`;
}
