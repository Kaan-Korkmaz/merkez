// Terminalin sağındaki kaydırma okları ve 2. PC'deki yazı kutusu (Kaan 2026-12-30).
import { $ } from '../ui.js';

// Claude tam ekran kipinde kendi kaydırır: ona fare tekerleği gönderilir. Art arda aynı yön gelirse Claude hızlanıp zıplar;
// önce ters, sonra iki düz tekerlek tek satır kaydırır ve hızlanmayı sıfırlar (ölçüldü). Düz kipte xterm'in kendi geçmişi kayar.
export function kaydir(term, yolla, yon, adet = 1) {
  if (term.buffer.active.type !== 'alternate') { term.scrollLines(yon * adet); return; }
  const x = Math.max(1, term.cols >> 1), y = Math.max(1, term.rows >> 1);
  const t = (k) => `\x1b[<${k < 0 ? 64 : 65};${x};${y}M`;
  yolla({ t: 'yaz', v: (t(-yon) + t(yon) + t(yon)).repeat(adet) });
}
export function enAlta(term, yolla) { if (term.buffer.active.type === 'alternate') yolla({ t: 'yaz', v: '\x1b[1;5F' }); else term.scrollToBottom(); } // Ctrl+End

// Basılı tutunca sürer ve giderek hızlanır.
export function oklarKur(al) {
  let saat = 0;
  let basili = false;
  const birak = () => { basili = false; }, dur = () => { clearTimeout(saat); saat = 0; basili = false; };
  for (const b of document.querySelectorAll('#t-yan button')) {
    b.addEventListener('mousedown', (e) => e.preventDefault()); // yazı yerindeki imleç kaybolmasın
    const yon = b.dataset.yon === 'ust' ? -1 : 1, git = (adet) => { const s = al(); if (s) kaydir(s.term, s.yolla, yon, adet); };
    if (b.dataset.yon === 'son') { b.onclick = () => { const s = al(); if (s) enAlta(s.term, s.yolla); }; continue; }
    b.addEventListener('pointerdown', (e) => {
      if (e.button) return;
      dur(); b.setPointerCapture(e.pointerId); basili = true; git(1);
      // Tık: 3 satır yumuşakça. Basılı tutunca satır satır sürer, 1 saniye sonra iki katına çıkar.
      let n = 1; const don = () => { if (!basili && n >= 3) { saat = 0; return; } git(n > 30 ? 2 : 1); n++; saat = setTimeout(don, 35); };
      saat = setTimeout(don, 35);
    });
    for (const o of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(o, birak);
    b.addEventListener('click', (e) => { if (!e.detail) git(3); }); // klavyeyle basılınca
  }
  addEventListener('blur', dur);
}

// Kutu boşken bu tuşlar doğrudan terminale gider: seçim pencereleri ve Durdur çalışsın.
const TUS = { ArrowUp: '\x1b[A', ArrowDown: '\x1b[B', ArrowLeft: '\x1b[D', ArrowRight: '\x1b[C', Escape: '\x1b', Tab: '\t', Enter: '\r' };
export function kutuKur(al, etkin) {
  const f = $('#t-yaz'), a = f.querySelector('textarea');
  const boy = () => { a.style.height = 'auto'; a.style.height = Math.min(a.scrollHeight, 220) + 'px'; };
  const yolla = () => {
    const s = al(), m = a.value.replace(/\r\n?/g, '\n').replace(/\s+$/, '').replace(/\x1b/g, '');
    if (!s || !s.acik()) return;
    a.value = ''; boy(); etkin(s.kisi);
    if (!m) { s.yolla({ t: 'yaz', v: '\r' }); return; }
    s.yolla({ t: 'yaz', v: m.includes('\n') ? `\x1b[200~${m.replace(/\n/g, '\r')}\x1b[201~` : m });
    // Yazı yerine otursun, sonra ayrı bir Enter: aynı pakette giderse satır sonu sanılır.
    setTimeout(() => s.yolla({ t: 'yaz', v: '\r' }), 180);
  };
  a.addEventListener('input', () => { boy(); const s = al(); if (s) etkin(s.kisi); });
  a.addEventListener('keydown', (e) => {
    if (e.isComposing) return;
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); yolla(); return; }
    const s = al(); if (!s) return;
    const bos = !a.value, k = e.key.toLowerCase();
    if (e.key === 'PageUp' || e.key === 'PageDown') { e.preventDefault(); kaydir(s.term, s.yolla, e.key === 'PageUp' ? -1 : 1, 12); }
    else if (e.key === 'Escape') { e.preventDefault(); s.yolla({ t: 'yaz', v: TUS.Escape }); }
    else if (bos && e.ctrlKey && k === 'c' ) { e.preventDefault(); s.yolla({ t: 'yaz', v: '\x03' }); }
    else if (bos && e.key === 'Tab') { e.preventDefault(); s.yolla({ t: 'yaz', v: e.shiftKey ? '\x1b[Z' : TUS.Tab }); }
    else if (bos && !e.ctrlKey && !e.altKey && TUS[e.key]) { e.preventDefault(); s.yolla({ t: 'yaz', v: TUS[e.key] }); }
  });
  f.addEventListener('submit', (e) => { e.preventDefault(); yolla(); a.focus(); });
}
