// Ekran geçişleri: sayfa (sohbet ya da Sekreter) sağdan gelir, parmakla sağa çekilince geri gider; ayrıntı alttan açılır. Klavye ölçüsü de burada.
import { $, seciliMi } from '../ui.js';

const EGRI = 'cubic-bezier(.32,.72,0,1)';
export const mobil = () => !matchMedia('(min-width: 820px)').matches;
const KATLAR = ['#liste', '#sek', '#sohbet'];
let liste, sohbet, yer = 1, sira = 0; // liste: alttaki kat, sohbet: onun üstünde hareket eden kat
export function katlar(ust, alt) { sohbet = $(ust); liste = $(alt); }

function koy(x) {
  yer = x;
  sohbet.style.transform = `translate3d(${x * 100}%,0,0)`;
  liste.style.transform = `translate3d(${(x - 1) * 28}%,0,0)`;
  liste.style.opacity = 0.45 + 0.55 * x;
}
const gecis = (v) => { for (const e of [liste, sohbet]) e.style.transition = v; };
export function git(x, aninda = false) {
  if (!mobil()) return;
  const no = ++sira;
  const [a, u] = [liste, sohbet];
  for (const k of KATLAR.map((x) => $(x))) if (k !== a && k !== u) { k.style.visibility = 'hidden'; k.inert = true; }
  a.style.visibility = u.style.visibility = 'visible';
  gecis(aninda ? 'none' : `transform .48s ${EGRI}, opacity .48s ${EGRI}`);
  void sohbet.offsetWidth;
  koy(x);
  a.inert = x === 0; u.inert = x === 1;
  setTimeout(() => { if (no === sira) (x === 1 ? u : a).style.visibility = 'hidden'; }, aninda ? 0 : 500);
}
export function kagitAc() { $('#kok').classList.add('kagit-acik'); $('#kagit').inert = false; $('#kagit').scrollTop = 0; }
export function kagitKapat() { $('#kok').classList.remove('kagit-acik'); $('#kagit').inert = true; }

function tiklamaYut() {
  const yut = (e) => { e.stopPropagation(); e.preventDefault(); };
  addEventListener('click', yut, { capture: true, once: true });
  setTimeout(() => removeEventListener('click', yut, true), 60);
}

export function gecisKur({ geri, acikMi }) {
  katlar('#sohbet', '#liste');
  let s = null;
  for (const k of ['#sohbet', '#sek']) $(k).addEventListener('pointerdown', (e) => {
    if (e.currentTarget === sohbet && mobil() && e.isPrimary && !e.target.closest('textarea')) s = { x: e.clientX, y: e.clientY, son: e.clientX, t: e.timeStamp, hiz: 0 };
  });
  addEventListener('pointermove', (e) => {
    if (!s || !e.isPrimary) return;
    const dx = e.clientX - s.x, dy = e.clientY - s.y;
    if (!s.surer) {
      if (seciliMi()) { s = null; return; } // metin seçiliyor, geri gitme
      if (Math.abs(dy) > 10 && Math.abs(dy) > dx) { s = null; return; }
      if (dx < 10) return;
      s.surer = true; sira++; gecis('none'); sohbet.style.visibility = liste.style.visibility = 'visible';
    }
    s.hiz = 0.7 * (e.clientX - s.son) / Math.max(1, e.timeStamp - s.t) + 0.3 * s.hiz;
    s.son = e.clientX; s.t = e.timeStamp;
    koy(Math.min(1, Math.max(0, (dx - 10) / innerWidth)));
  });
  const birak = (e) => {
    const b = s; s = null;
    if (!b?.surer) return;
    tiklamaYut();
    if (e.type === 'pointerup' && ((yer > 0.38 && b.hiz > -0.2) || b.hiz > 0.45)) geri(); else git(0);
  };
  addEventListener('pointerup', birak); addEventListener('pointercancel', birak);

  // Alttan açılan ayrıntı: en üstteyken aşağı çekince kapanır.
  const kagit = $('#kagit');
  let k = null;
  kagit.addEventListener('touchstart', (e) => { k = mobil() && kagit.scrollTop <= 0 ? { y: e.touches[0].clientY, d: 0 } : null; }, { passive: true });
  kagit.addEventListener('touchmove', (e) => {
    if (!k) return;
    k.d = e.touches[0].clientY - k.y;
    if (k.d <= 0 && !k.surer) { k = null; return; }
    k.surer = true; e.preventDefault();
    kagit.style.transition = 'none'; kagit.style.transform = `translate3d(0,${Math.max(0, k.d)}px,0)`;
  }, { passive: false });
  const kb = () => { if (!k) return; const d = k.d; k = null; kagit.style.transition = ''; kagit.style.transform = ''; if (d > 90) kagitKapat(); };
  kagit.addEventListener('touchend', kb); kagit.addEventListener('touchcancel', kb);
  $('#perde').onclick = kagitKapat;
  addEventListener('keydown', (e) => { if (e.key === 'Escape') kagitKapat(); });

  const duzen = () => {
    if (mobil()) git(acikMi() ? 0 : 1, true);
    else { sira++; for (const e of KATLAR.map((x) => $(x))) { e.style.transition = e.style.transform = e.style.opacity = e.style.visibility = ''; e.inert = false; } }
  };
  matchMedia('(min-width: 820px)').addEventListener('change', duzen);
  duzen(); kagit.inert = true;

  // Klavye açılınca ekran klavyenin üstünde kalan alana sığar; üst çubuk yerinde durur.
  addEventListener('gesturestart', (e) => e.preventDefault(), { passive: false }); // iPhone iki parmakla büyütünce yazılar büyük kalıyordu
  const vv = window.visualViewport;
  if (vv) {
    const kok = $('#kok');
    const olc = () => {
      const boy = vv.height * vv.scale, klavye = innerHeight - boy > 80; // yakınlaştırma klavye sanılmasın
      kok.style.height = klavye ? `${boy}px` : '';
      kok.style.transform = klavye && vv.offsetTop ? `translateY(${vv.offsetTop}px)` : '';
      if (kok.classList.contains('klavye') !== klavye) { kok.classList.toggle('klavye', klavye); kok.dispatchEvent(new Event('klavye')); }
    };
    vv.addEventListener('resize', olc); vv.addEventListener('scroll', olc);
  }
}
