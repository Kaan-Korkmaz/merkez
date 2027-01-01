// Küçük arayüz yardımcıları
export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];

const KACIS = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const h = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => KACIS[c]);

let toastZaman;
export function toast(metin, eylem, etiket = 'Geri al') {
  const el = $('#toast');
  el.innerHTML = `<span>${h(metin)}</span>${eylem ? `<button type="button" class="toast-btn">${h(etiket)}</button>` : ''}`;
  el.hidden = false;
  if (eylem) $('.toast-btn', el).onclick = () => { el.hidden = true; eylem(); };
  clearTimeout(toastZaman);
  toastZaman = setTimeout(() => { el.hidden = true; }, eylem ? (etiket === 'Geri al' ? 5000 : 9000) : 2600);
}

export function tarihBasligi(d = new Date()) {
  const gun = d.toLocaleDateString('tr-TR', { weekday: 'long' });
  const tarih = d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' });
  const saat = d.getHours();
  const selam = saat < 6 ? 'İyi geceler' : saat < 12 ? 'Günaydın' : saat < 18 ? 'İyi günler' : 'İyi akşamlar';
  return { gun, tarih, selam };
}

export function zamanMetni(ts) {
  if (!ts || typeof ts.toDate !== 'function') return 'şimdi';
  const d = ts.toDate();
  const fark = (Date.now() - d.getTime()) / 60000;
  if (fark < 1) return 'şimdi';
  if (fark < 60) return `${Math.floor(fark)} dk önce`;
  if (fark < 1440) return `${Math.floor(fark / 60)} sa önce`;
  return d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
}

// Onay penceresi: Promise<boolean>. Sayfa yeniden çizilse de kapanmasın diye body'ye eklenir.
export function onay({ baslik, metin, evet = 'Evet', hayir = 'Vazgeç', tehlikeli = false }) {
  return new Promise((coz) => {
    const d = document.createElement('dialog');
    d.className = 'onay';
    d.innerHTML = `<form method="dialog">
      <h2>${h(baslik)}</h2>
      ${metin ? `<p>${h(metin)}</p>` : ''}
      <div class="onay-dugmeler">
        <button value="hayir" class="onay-hayir">${h(hayir)}</button>
        <button value="evet" class="onay-evet${tehlikeli ? ' tehlikeli' : ''}">${h(evet)}</button>
      </div>
    </form>`;
    document.body.appendChild(d);
    d.addEventListener('close', () => { coz(d.returnValue === 'evet'); d.remove(); });
    d.addEventListener('click', (e) => { if (e.target === d) d.close('hayir'); });
    d.showModal();
  });
}

// Telefonda bağlantıya dokununca doğrudan açılmaz: aç ya da kopyala seçilir. Bilgisayarda her zamanki gibi açılır.
export async function kopyala(metin) {
  try { await navigator.clipboard.writeText(metin); return true; } catch { /* eski yol denenir */ }
  const t = Object.assign(document.createElement('textarea'), { value: metin, readOnly: true });
  t.style.cssText = 'position:fixed;top:0;opacity:0;font-size:16px'; ($('dialog[open]') ?? document.body).append(t); t.select(); t.setSelectionRange(0, metin.length);
  const oldu = document.execCommand('copy'); t.remove(); return oldu;
}
// Metin seçiliyken ekran kaydırılmaz ve geri hareketi başlamaz.
export const seciliMi = () => { const s = getSelection(); return !!s && !s.isCollapsed; };

// Mesajı kopyala: tek paragrafsa hemen, çoksa tamamı ya da dokunulan paragraf.
const duz = (m) => String(m).replace(/^#{1,4} +/gm, '').replace(/^[-*] +/gm, '• ').replace(/`([^`\n]+)`/g, '$1').replace(/\*\*([^*\n]+)\*\*/g, '$1').trim();
export async function mesajKopyala(ham) {
  const metin = duz(ham), parca = metin.split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean);
  const bildir = (oldu) => toast(oldu ? 'Kopyalandı' : 'Kopyalanamadı');
  if (parca.length < 2) return bildir(await kopyala(metin));
  const d = document.createElement('dialog'); d.className = 'onay bag kopya';
  d.innerHTML = `<h2>Kopyala</h2><p>Yalnız bir paragraf için ona dokun.</p><div class="parcalar">${parca.map((x, i) => `<button type="button" data-i="${i}">${h(x)}</button>`).join('')}</div><div class="bag-dugmeler"><button type="button" class="onay-evet" data-i="hepsi">Tamamını kopyala</button><button type="button" class="bag-vazgec">Vazgeç</button></div>`;
  document.body.append(d); d.addEventListener('close', () => d.remove());
  d.addEventListener('click', async (x) => {
    const i = x.target.closest('[data-i]')?.dataset.i;
    if (i !== undefined) { const oldu = await kopyala(i === 'hepsi' ? metin : parca[+i]); d.close(); bildir(oldu); } else if (x.target === d || x.target.closest('.bag-vazgec')) d.close();
  });
  d.showModal();
}
export function baglantiMenusu() {
  document.addEventListener('click', (e) => {
    const a = e.target.closest?.('a[href^="http"]');
    if (!a || a.closest('.bag,.ig') || !matchMedia('(pointer: coarse)').matches) return;
    e.preventDefault();
    const d = document.createElement('dialog'); d.className = 'onay bag';
    d.innerHTML = `<h2>Bağlantı</h2><p>${h(a.href)}</p><div class="bag-dugmeler"><button type="button" class="onay-evet">Bağlantıyı kopyala</button><a class="onay-hayir" href="${h(a.href)}" target="_blank" rel="noopener">Aç</a><button type="button" class="bag-vazgec">Vazgeç</button></div>`;
    document.body.append(d); d.addEventListener('close', () => d.remove());
    d.addEventListener('click', async (x) => {
      if (x.target.closest('.onay-evet')) { const oldu = await kopyala(a.href); d.close(); toast(oldu ? 'Bağlantı kopyalandı' : 'Kopyalanamadı'); } else if (x.target === d || x.target.closest('a,.bag-vazgec')) setTimeout(() => d.close());
    });
    d.showModal();
  });
}
