// Dosya / görsel ekleme, telefonda klavyeyi kapatmadan gönderme ve zoom engeli.
import { DOSYA_SINIR, DOSYA_ADET, boyutMetni } from './model.js';
import { h, toast } from './ui.js';
import { ikon } from './ikon.js';

// İki parmakla büyütme / çift dokunma zoom'u kapalı (uygulama gibi dursun).
export function zoomEngeli() {
  for (const ad of ['gesturestart', 'gesturechange', 'gestureend']) {
    document.addEventListener(ad, (e) => e.preventDefault(), { passive: false });
  }
  document.addEventListener('touchmove', (e) => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
}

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

// ---- Dosya / görsel eki (iş ve ek formlarındaki ataç) ----
// Seçilen dosyalar yeniden çizimde kaybolmasın diye form kimliğiyle burada tutulur.
const secili = new Map(); // form kimliği → [{ ad, tur, boyut, veri (base64) }]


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
