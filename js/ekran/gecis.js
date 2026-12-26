// Ekran geçişleri: sohbet sağdan gelir, parmakla sağa çekilince geri gider; ayrıntı alttan açılır. Klavye ölçüsü de burada.
import { $ } from '../ui.js';

const EGRI = 'cubic-bezier(.32,.72,0,1)';
export const mobil = () => !matchMedia('(min-width: 820px)').matches;
let liste, sohbet, yer = 1, sira = 0;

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
  sohbet.style.visibility = 'visible';
  gecis(aninda ? 'none' : `transform .48s ${EGRI}, opacity .48s ${EGRI}`);
  void sohbet.offsetWidth;
  koy(x);
  liste.inert = x === 0; sohbet.inert = x === 1;
  setTimeout(() => { if (no === sira && x === 1) sohbet.style.visibility = 'hidden'; }, aninda ? 0 : 500);
}
export function kagitAc() { $('#kok').classList.add('kagit-acik'); $('#kagit').inert = false; $('#kagit').scrollTop = 0; }
export function kagitKapat() { $('#kok').classList.remove('kagit-acik'); $('#kagit').inert = true; }

function tiklamaYut() {
  const yut = (e) => { e.stopPropagation(); e.preventDefault(); };
  addEventListener('click', yut, { capture: true, once: true });
  setTimeout(() => removeEventListener('click', yut, true), 60);
}

export function gecisKur({ geri, acikMi }) {
  liste = $('#liste'); sohbet = $('#sohbet');
  let s = null;
  sohbet.addEventListener('pointerdown', (e) => {
    if (mobil() && e.isPrimary && !e.target.closest('textarea')) s = { x: e.clientX, y: e.clientY, son: e.clientX, t: e.timeStamp, hiz: 0 };
  });
  addEventListener('pointermove', (e) => {
    if (!s || !e.isPrimary) return;
    const dx = e.clientX - s.x, dy = e.clientY - s.y;
    if (!s.surer) {
      if (Math.abs(dy) > 10 && Math.abs(dy) > dx) { s = null; return; }
      if (dx < 10) return;
      s.surer = true; sira++; gecis('none'); sohbet.style.visibility = 'visible';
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
    else { sira++; for (const e of [liste, sohbet]) { e.style.transition = e.style.transform = e.style.opacity = e.style.visibility = ''; e.inert = false; } }
  };
  matchMedia('(min-width: 820px)').addEventListener('change', duzen);
  duzen(); kagit.inert = true;

  // Klavye açılınca ekran klavyenin üstünde kalan alana sığar; üst çubuk yerinde durur.
  const vv = window.visualViewport;
  if (vv) {
    const kok = $('#kok');
    const olc = () => {
      const klavye = innerHeight - vv.height > 80;
      kok.style.height = klavye ? `${vv.height}px` : '';
      kok.style.transform = klavye && vv.offsetTop ? `translateY(${vv.offsetTop}px)` : '';
      if (kok.classList.contains('klavye') !== klavye) { kok.classList.toggle('klavye', klavye); kok.dispatchEvent(new Event('klavye')); }
    };
    vv.addEventListener('resize', olc); vv.addEventListener('scroll', olc);
  }
}
