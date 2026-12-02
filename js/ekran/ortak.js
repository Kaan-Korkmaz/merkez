// Sayfalar arası ortak parçalar: klavye takibi, zoom engeli, "Tüm notları işleme al" düğmesi.
import { pcAcikMi, islenecekSayisi, raporMaddeleri } from '../model.js';
import { tumunuIsle, gmKapatIstegi } from '../veri.js';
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

// Genel Müdür görev penceresi iş bitince açık kalır; bu tuş PC'de onu kapatır.
export function gmKapatDugmeHTML(d) {
  const n = d.pc?.gmTerminal ?? 0;
  if (!n || !pcAcikMi(d.pc)) return '';
  return `
    <button type="button" class="toplu-dugme gm-kapat" data-is="gm-kapat">
      ${ikon('terminal')}<span><strong>Terminali kapat</strong><small>PC'deki Genel Müdür penceresi${n > 1 ? `leri (${n})` : ''} · diğerleri devam eder</small></span>
    </button>`;
}

export function gmKapatBagla(d) {
  const b = $('[data-is=gm-kapat]');
  if (!b) return;
  b.onclick = async () => {
    if (!pcAcikMi(d.pc)) { pcKapaliUyar(); return; }
    b.disabled = true;
    try {
      await gmKapatIstegi();
      toast('Genel Müdür terminali kapatılıyor');
    } catch { b.disabled = false; toast('Gönderilemedi, tekrar dene'); }
  };
}

export function anaBagla(d) { topluBagla(d); gmKapatBagla(d); }

export { h };

// Durum raporu: satır satır madde listesi.
export function raporHTML(metin) {
  return `<ul class="rapor-metin">${raporMaddeleri(metin).map((m) => `<li>${h(m)}</li>`).join('')}</ul>`;
}
