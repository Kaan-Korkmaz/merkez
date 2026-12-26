// SabırSayar: beş sayfa yan yana, ortada ana sayfa. Kaydırarak ya da alttan geçilir.
import { $, cizimiBagla, bugun } from './ortak.js';
import * as vardiya from './vardiya.js';
import * as regl from './regl-sayfa.js';
import * as notlar from './notlar.js';
import * as ev from './ev.js';

const SAYFA = { mola: vardiya.gunSayfasi, vardiya: vardiya.haftaSayfasi, ev: ev.sayfa, regl: regl.sayfa, notlar: notlar.sayfa }, SIRA = Object.keys(SAYFA), kap = $('#sayfalar'), son = {};
let sekme = 'ev', gun = bugun();
const el = (id) => $(`[data-sayfa=${id}]`);
function ciz() {
  if (gun !== bugun()) { gun = bugun(); vardiya.sifirla(); }
  for (const id of SIRA) {
    const e = el(id); if (e.contains(document.activeElement) && document.activeElement.matches('input')) continue;   // yazarken ve saat seçerken yenilenmesin
    const ic = SAYFA[id](); if (ic !== son[id]) { e.innerHTML = ic; son[id] = ic; }
  }
}
function isaretle() { document.querySelectorAll('nav button').forEach((b) => { if (b.dataset.sekme === sekme) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); }); }
function git(id, ani) {
  if (id === sekme && !ani) el(id).scrollTo({ top: 0, behavior: 'smooth' });
  sekme = id; isaretle(); kap.scrollTo({ left: SIRA.indexOf(id) * kap.clientWidth, behavior: ani || matchMedia('(prefers-reduced-motion:reduce)').matches ? 'instant' : 'smooth' });
}
let kayma; kap.addEventListener('scroll', () => { clearTimeout(kayma); kayma = setTimeout(() => { const y = SIRA[Math.round(kap.scrollLeft / kap.clientWidth)]; if (y && y !== sekme) { sekme = y; isaretle(); document.activeElement?.blur?.(); } }, 90); }, { passive: true });
addEventListener('resize', () => git(sekme, true));

document.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) { if (e.target === $('#pencere')) $('#pencere').close(); return; }
  const d = b.dataset;
  if (d.sekme) { if (d.sekme === 'mola' || d.sekme === 'vardiya') vardiya.sifirla(); regl.sifirla(); ciz(); return git(d.sekme); }
  if (d.git) { vardiya.sifirla(); ciz(); return git(d.git); }
  const y = ev.tikla(d) || notlar.tikla(d) || regl.tikla(d) || vardiya.tikla(d);
  if (typeof y === 'string') { ciz(); el(y).scrollTop = 0; git(y); }
});
document.addEventListener('input', (e) => { notlar.girdi(e.target); vardiya.girdi(e.target); });
document.addEventListener('change', (e) => { vardiya.secildi(e.target); ev.secildi(e.target); });
document.addEventListener('focusout', (e) => { vardiya.birakildi(e.target); ev.birakildi(e.target); });
$('#pencere').addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('input')) { e.preventDefault(); e.target.blur(); } });
// Klavye açılınca not alanı klavyenin üstünde kalır.
const gorunen = () => { const v = visualViewport; if (v) { document.documentElement.style.setProperty('--boy', `${v.height}px`); document.documentElement.style.setProperty('--ust', `${v.offsetTop}px`); } };
visualViewport?.addEventListener('resize', gorunen); visualViewport?.addEventListener('scroll', gorunen); gorunen();

cizimiBagla(ciz); notlar.temizle(); ciz(); git('ev', true);
setInterval(ciz, 15000); document.addEventListener('visibilitychange', () => { if (document.hidden) notlar.kaydet(); else ciz(); }); addEventListener('pagehide', notlar.kaydet);
navigator.storage?.persist?.().catch(() => {});
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
