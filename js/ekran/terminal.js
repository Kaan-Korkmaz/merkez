// Bilgisayarda sohbetin yerinde duran gerçek terminal. Ekran bu PC'deki terminal-sunucu.mjs'ten gelir; Merkez kapansa da terminal sürer.
import { getDoc } from 'https://www.gstatic.com/firebasejs/13.3.0/firebase-firestore.js';
import { belge } from '../veri.js';
import { $, onay } from '../ui.js';

export const bilgisayar = () => /Windows/.test(navigator.userAgent) && matchMedia('(pointer: fine)').matches;
const NEDEN = {
  mesgul: 'Arkada bir işi sürüyor. Bitince terminal burada açılacak, beklerken buradan yazabilirsin.',
  eski: 'Süren işi kesip açmak için bilgisayarın bir kez yeniden başlaması gerekiyor.',
  kopru: 'Bilgisayardaki Merkez programı cevap vermiyor, terminal açılamadı.',
  baglanti: 'Terminale bağlanılamadı. Chrome yerel ağ izni sorarsa İzin ver de.',
  hata: 'Terminal açılamadı.', bitti: 'Terminal kapandı. Konuşma duruyor.',
};
let su = null, parca = null; // su: { kisi, ws, term, fit, neden }

const parcalar = () => (parca ??= (async () => {
  if (!$('#xterm-css')) document.head.append(Object.assign(document.createElement('link'), { id: 'xterm-css', rel: 'stylesheet', href: 'css/xterm.css' }));
  const [a, b, c] = await Promise.all([import('../dis/xterm.js'), import('../dis/xterm-fit.js'), import('../dis/xterm-link.js')]);
  return { Terminal: a.Terminal, FitAddon: b.FitAddon, WebLinksAddon: c.WebLinksAddon };
})().catch((e) => { parca = null; throw e; }));

function goster(s, neden) {
  if (su !== s) return;
  s.neden = neden;
  $('#sohbet').classList.toggle('gomulu', neden === null);
  const n = $('#t-not'); n.hidden = !NEDEN[neden];
  if (!NEDEN[neden]) return;
  n.firstChild.textContent = NEDEN[neden];
  const d = n.lastChild; d.hidden = neden === 'eski';
  d.textContent = neden === 'mesgul' ? 'Şimdi aç' : neden === 'bitti' ? 'Yeniden aç' : 'Tekrar dene';
}
export function terminalBirak() {
  const s = su; su = null;
  if (s) { s.ws?.close(); s.term?.dispose(); s.olcer?.disconnect(); }
  $('#terminal')?.replaceChildren(); $('#sohbet')?.classList.remove('gomulu');
  if ($('#t-not')) $('#t-not').hidden = true;
}
const mesgulMu = (k) => !k?.terminal && (!!k?.calisiyor || k?.arkada > 0);

// varsa: yalnız zaten açık terminale bağlan (Merkez açılışında kendiliğinden yeni terminal başlatma).
export async function terminalAc(kisi, sohbet, { varsa = false, zorla = false } = {}) {
  if (!bilgisayar()) return;
  if (su?.kisi === kisi && su.neden === null) { su.term?.focus(); return; }
  terminalBirak();
  const s = su = { kisi, ws: null, term: null, neden: undefined };
  if (!varsa && !zorla && mesgulMu(sohbet)) { goster(s, 'mesgul'); return; }
  try {
    const [P, ayar] = await Promise.all([parcalar(), getDoc(belge('ayar', 'terminal'))]);
    if (su !== s) return;
    const a = ayar.data();
    if (!a?.anahtar) { if (!varsa) goster(s, 'kopru'); return; }
    baglan(s, P, a, { varsa, zorla });
  } catch (e) { console.error('[merkez] terminal', e); if (!varsa) goster(s, 'baglanti'); }
}

function baglan(s, P, a, { varsa, zorla }) {
  const kutu = $('#terminal'), stil = getComputedStyle(document.documentElement);
  const term = s.term = new P.Terminal({ fontFamily: '"Cascadia Mono", Consolas, monospace', fontSize: 14, lineHeight: 1.15, scrollback: 3000, cursorBlink: true,
    theme: { background: stil.getPropertyValue('--zemin').trim() || '#12161c', foreground: '#e6e9ef', selectionBackground: '#8ab4ff55' },
    linkHandler: { activate: (e, u) => /^https?:/.test(u) && window.open(u, '_blank', 'noopener') } });
  const fit = new P.FitAddon();
  term.loadAddon(fit); term.loadAddon(new P.WebLinksAddon((e, u) => window.open(u, '_blank', 'noopener')));
  // Kutu gizliyken ölçülemez: yazılar gelene kadar görünmez ama yerinde durur.
  $('#sohbet').classList.add('gomulu'); term.open(kutu); fit.fit();
  if (varsa) $('#sohbet').classList.remove('gomulu');
  const yolla = (o) => { if (s.ws?.readyState === 1) s.ws.send(JSON.stringify(o)); };
  term.attachCustomKeyEventHandler((e) => {
    if (e.type !== 'keydown') return true;
    const k = e.key.toLowerCase();
    if (e.ctrlKey && !e.altKey && k === 'v') return false; // tarayıcının yapıştırması çalışır
    if (e.ctrlKey && !e.altKey && k === 'c' && term.hasSelection()) { e.preventDefault(); navigator.clipboard.writeText(term.getSelection()).catch(() => {}); term.clearSelection(); return false; }
    if (e.shiftKey && e.key === 'Enter') { e.preventDefault(); yolla({ t: 'yaz', v: '\x1b\r' }); return false; }
    return true;
  });
  // Panoda yalnız görsel varsa Claude'un kendi görsel yapıştırması (Alt+V) çağrılır.
  const yapistir = (e) => { const d = e.clipboardData; if (!d.getData('text') && [...d.items].some((x) => x.type.startsWith('image/'))) { e.preventDefault(); e.stopPropagation(); yolla({ t: 'yaz', v: '\x1bv' }); } };
  term.element.addEventListener('paste', yapistir, true);
  term.onData((v) => yolla({ t: 'yaz', v }));
  term.onResize(({ cols, rows }) => yolla({ t: 'boyut', en: cols, boy: rows }));
  let saat = 0;
  s.olcer = new ResizeObserver(() => { clearTimeout(saat); saat = setTimeout(() => { if (su === s && kutu.clientWidth > 50 && kutu.clientHeight > 50) fit.fit(); }, 80); });

  const ws = s.ws = new WebSocket(`ws://127.0.0.1:${Number(a.kapi) || 47476}`);
  ws.onopen = () => yolla({ t: 'gir', anahtar: a.anahtar, kisi: s.kisi, en: term.cols, boy: term.rows, varsa, zorla });
  ws.onmessage = (e) => {
    if (su !== s) return;
    const o = JSON.parse(e.data);
    if (o.t === 'veri') term.write(o.v);
    else if (o.t === 'acik') { goster(s, null); s.olcer.observe(kutu); fit.fit(); term.write(o.v); if (document.activeElement?.matches('#yazi textarea, body') || !varsa) term.focus(); }
    else if (o.t === 'bitti') goster(s, 'bitti');
    else if (o.t === 'yok') {
      // "bekle": bu kişinin terminali ayrı pencerede zaten açık; o pencere öne getirilir.
      if (o.neden === 'bekle') { const l = document.createElement('a'); l.href = `merkez://ceo/${s.kisi}`; document.body.append(l); l.click(); l.remove(); }
      goster(s, o.neden);
    }
  };
  ws.onclose = () => { if (su === s && (s.neden === null || (s.neden === undefined && !varsa))) goster(s, 'baglanti'); };
}

// Süren iş bitince terminal kendiliğinden açılır; Kaan o sırada sohbete yazıyorsa bölünmez.
export function terminalVeri(sohbetler) {
  if (su?.neden === 'mesgul' && !mesgulMu(sohbetler[su.kisi]) && !$('#yazi textarea').value) { const k = su.kisi; terminalAc(k, sohbetler[k]); }
}
export function terminalKur(sohbetAl) {
  $('#t-not').lastChild.onclick = async () => {
    const s = su; if (!s) return;
    const zorla = s.neden === 'mesgul';
    if (zorla && !await onay({ baslik: 'Süren iş kesilsin mi?', metin: 'Terminali şimdi açarsam arkada süren iş yarıda kalır. Konuşma silinmez.', evet: 'Kes ve aç', hayir: 'Beklesin', tehlikeli: true })) return;
    if (su === s) terminalAc(s.kisi, sohbetAl(s.kisi), { zorla });
  };
}
