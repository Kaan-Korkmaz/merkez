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
