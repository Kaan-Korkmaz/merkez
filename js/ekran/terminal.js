// Bilgisayarda sohbetin yerinde duran gerçek terminal. Ekran bu PC'deki terminal-sunucu.mjs'ten gelir; Merkez kapansa da terminal sürer.
import { getDoc } from 'https://www.gstatic.com/firebasejs/13.3.0/firebase-firestore.js';
import { belge } from '../veri.js';
import { SABIT } from '../model.js';
import { $, onay, toast } from '../ui.js';
import { sohbetIstegi } from '../sohbet-veri.js';
import { oklarKur, kutuKur } from './terminal-yan.js';
import { birakKur, dosyaVer } from './terminal-dosya.js';

// 2. PC de bilgisayardır: sohbet değil terminal açılır (Kaan 2026-12-30). Kurulum Merkez'i bir kez ?pc=2 ile açar, tarayıcı bunu hatırlar.
const pcNo = new URLSearchParams(location.search).get('pc');
try { if (pcNo === '2') localStorage.setItem('ikinci-pc', '1'); else if (pcNo === '1') localStorage.removeItem('ikinci-pc'); } catch {}
export const ikinciPc = () => { try { return localStorage.getItem('ikinci-pc') === '1'; } catch { return pcNo === '2'; } };
export const bilgisayar = () => /Windows/.test(navigator.userAgent) && (ikinciPc() || matchMedia('(pointer: fine)').matches);
// Gülo'nun terminali 2. PC'nin kendisindedir (köprüsü yok); ötekiler Main PC'de çalışır, 2. PC onlara ev ağından bağlanır (47478, araclar/pc2): iki PC aynı terminali görür.
export const GULO = { id: 'gulo', ad: 'Gülo', ceo: 'Bu bilgisayarda', renk: '#f08aa8' };
// 2. PC'den Main PC'deki terminale yazarken harfler ağdan gidip gelmesin: kutuda yazılır, Enter'la bütün hâlde gider.
const kutulu = (id) => ikinciPc() && id !== GULO.id;
const odak = (s) => (kutulu(s.kisi) ? $('#t-yaz textarea') : s.term)?.focus();
function etkinYaz(s) { if (s.kisi !== GULO.id && !(Date.now() - s.etkin < 60000)) { s.etkin = Date.now(); sohbetIstegi(s.kisi, 'etkin').catch(() => {}); } }
export const terminalVar = (id) => bilgisayar() && (id !== GULO.id || ikinciPc());
const NEDEN = {
  kapali: 'Terminal kapalı. Açınca konuşma kaldığı yerden sürer.',
  mesgul: 'Telefondan başlayan bir iş sürüyor. Bitince terminal burada kendiliğinden açılacak. İzin ya da soru beklerse telefondan cevapla.',
  eski: 'Süren işi kesip açmak için bilgisayarın bir kez yeniden başlaması gerekiyor.',
  kopru: 'Bilgisayardaki Merkez programı cevap vermiyor, terminal açılamadı.',
  baglanti: 'Terminale bağlanılamadı. Chrome yerel ağ izni sorarsa İzin ver de.',
  bekle: 'Bu terminal ayrı bir pencerede açık. O pencereyi kapatırsan burada açılır.',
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
  if (s.kisi === GULO.id) $('#sohbet').classList.toggle('t-acik', neden === null);
  const n = $('#t-not'); n.hidden = !NEDEN[neden]; n.dataset.neden = neden ?? '';
  if (!NEDEN[neden]) return;
  n.firstChild.textContent = neden === 'baglanti' && ikinciPc() && s.kisi !== GULO.id ? 'Main PC\'ye bağlanılamadı. Main PC açık mı? Chrome izin sorarsa İzin ver de.' : NEDEN[neden];
  const d = n.lastChild; d.hidden = neden === 'eski';
  d.textContent = neden === 'mesgul' ? 'Şimdi aç' : neden === 'bitti' ? 'Yeniden aç' : neden === 'kapali' ? 'Terminali aç' : 'Tekrar dene';
}
export function terminalBirak() {
  const s = su; su = null;
  if (s) { s.ws?.close(); s.term?.dispose(); s.olcer?.disconnect(); }
  $('#terminal')?.replaceChildren(); $('#sohbet')?.classList.remove('gomulu', 't-acik');
  if ($('#t-not')) $('#t-not').hidden = true;
}
const mesgulMu = (k) => !k?.terminal && (!!k?.calisiyor || k?.arkada > 0);

// Projede terminal kendiliğinden açılmaz, ortadaki düğme açar (Kaan 2026-12-30); açık olana ise doğrudan bağlanılır. Ekip (SABIT) hep açılır.
export async function terminalAc(kisi, sohbet, { zorla = false, tikla = false } = {}) {
  if (!terminalVar(kisi)) return;
  if (su?.kisi === kisi && !su.neden) { if (su.term) odak(su); return; } // açık ya da açılıyor
  terminalBirak();
  const s = su = { kisi, ws: null, term: null, neden: undefined, varsa: !tikla && !zorla && !SABIT.includes(kisi) };
  if (s.varsa && kisi !== GULO.id && !sohbet?.terminal) { goster(s, 'kapali'); return; }
  if (!zorla && mesgulMu(sohbet)) { goster(s, 'mesgul'); return; }
  try {
    const [P, ayar] = await Promise.all([parcalar(), getDoc(belge('ayar', kisi === GULO.id ? 'terminal2' : 'terminal'))]);
    if (su !== s) return;
    const a = ayar.data();
    if (!a?.anahtar) { goster(s, 'kopru'); return; }
    baglan(s, P, a, zorla);
  } catch (e) { console.error('[merkez] terminal', e); goster(s, 'baglanti'); }
}

function baglan(s, P, a, zorla) {
  const kutu = $('#terminal'), stil = getComputedStyle(document.documentElement);
  const term = s.term = new P.Terminal({ fontFamily: '"Cascadia Mono", Consolas, monospace', fontSize: 14, lineHeight: 1.15, scrollback: 3000, cursorBlink: true, minimumContrastRatio: 4.5, // açık renkli satırda yazı kaybolmasın
    theme: { background: stil.getPropertyValue('--zemin').trim() || '#12161c', foreground: '#e6e9ef', selectionBackground: '#8ab4ff55' },
    linkHandler: { activate: (e, u) => /^https?:/.test(u) && window.open(u, '_blank', 'noopener') } });
  const fit = new P.FitAddon();
  term.loadAddon(fit); term.loadAddon(new P.WebLinksAddon((e, u) => window.open(u, '_blank', 'noopener')));
  // Kutu gizliyken ölçülemez: yazılar gelene kadar görünmez ama yerinde durur.
  $('#sohbet').classList.toggle('t-kutulu', kutulu(s.kisi)); $('#sohbet').classList.add('gomulu'); term.open(kutu); fit.fit();
  const yolla = s.yolla = (o) => { if (s.ws?.readyState === 1) s.ws.send(JSON.stringify(o)); };
  term.attachCustomKeyEventHandler((e) => {
    if (e.type !== 'keydown') return true;
    // Yazarken süre baştan başlar: yarım yazılmış mesajın üstüne terminal kapanmasın.
    etkinYaz(s);
    const k = e.key.toLowerCase();
    if (e.ctrlKey && !e.altKey && k === 'v') return false; // tarayıcının yapıştırması çalışır
    if (e.ctrlKey && !e.altKey && k === 'c' && term.hasSelection()) { e.preventDefault(); navigator.clipboard.writeText(term.getSelection()).catch(() => {}); term.clearSelection(); return false; }
    if (e.shiftKey && e.key === 'Enter') { e.preventDefault(); yolla({ t: 'yaz', v: '\x1b\r' }); return false; }
    return true;
  });
  // Panoda yalnız görsel varsa Claude'un kendi görsel yapıştırması (Alt+V) çağrılır.
  s.dosya = a.dosya === true; s.yerel = s.kisi === GULO.id || !ikinciPc(); s.kutu = kutulu(s.kisi);
  if (!ikinciPc()) s.yolAyar = () => getDoc(belge('ayar', 'dosyaYolu')).then((d) => d.data());
  const yapistir = (e) => { const d = e.clipboardData; if (s.dosya && d.files.length && !d.getData('text')) { e.preventDefault(); e.stopPropagation(); etkinYaz(s); dosyaVer(s, [...d.files]); return; } if (!d.getData('text') && [...d.items].some((x) => x.type.startsWith('image/'))) { e.preventDefault(); e.stopPropagation(); yolla({ t: 'yaz', v: '\x1bv' }); } };
  term.element.addEventListener('paste', yapistir, true);
  term.onData((v) => yolla({ t: 'yaz', v }));
  term.onResize(({ cols, rows }) => yolla({ t: 'boyut', en: cols, boy: rows }));
  let saat = 0;
  s.olcer = new ResizeObserver(() => { clearTimeout(saat); saat = setTimeout(() => { if (su === s && kutu.clientWidth > 50 && kutu.clientHeight > 50) fit.fit(); }, 80); });

  // Bağlantı kopunca (Wi-Fi, bağlantı programının yenilenmesi) kendiliğinden yeniden bağlanılır; 15 saniye olmazsa yazı çıkar ama denemek sürer.
  let deneme = 0;
  const bagla = () => {
  const ws = s.ws = new WebSocket(`ws://127.0.0.1:${s.kisi !== GULO.id && ikinciPc() ? 47478 : Number(a.kapi) || 47476}`);
  ws.onopen = () => yolla({ t: 'gir', anahtar: a.anahtar, kisi: s.kisi, en: term.cols, boy: term.rows, zorla: zorla && !s.acildi, varsa: s.varsa || !!s.acildi });
  ws.onmessage = (e) => {
    if (su !== s || s.ws !== ws) return;
    const o = JSON.parse(e.data);
    if (o.t === 'veri') term.write(o.v);
    else if (o.t === 'acik') { goster(s, null); s.olcer.observe(kutu); fit.fit(); yolla({ t: 'boyut', en: term.cols, boy: term.rows }); /* işin açtığı yeni terminal bu pencerenin boyutunu bilmez */ const ilk = !s.acildi; if (!ilk) term.reset(); s.acildi = true; deneme = 0; term.write(o.v); if (ilk && !document.querySelector('dialog[open]')) odak(s); }
    else if (o.t === 'dosya') s.dosyaCevap?.(o);
    else if (o.t === 'bitti') goster(s, 'bitti');
    else if (o.t === 'yok') {
      // "bekle": bu kişinin terminali ayrı pencerede zaten açık; o pencere öne getirilir.
      if (o.neden === 'bekle' && !ikinciPc()) { const l = document.createElement('a'); l.href = `merkez://ceo/${s.kisi}`; document.body.append(l); l.click(); l.remove(); }
      goster(s, o.neden);
    }
  };
  ws.onclose = () => {
    if (su !== s || s.ws !== ws || (s.neden && s.neden !== 'baglanti')) return;
    if (++deneme > 7) goster(s, 'baglanti');
    setTimeout(() => { if (su === s && s.ws === ws) bagla(); }, deneme < 3 ? 500 : deneme < 8 ? 2500 : 8000);
  };
  };
  bagla();
}

// Kapatmadan önce sorar: arkada ya da zamanlanmış işi varsa söyler. Kapatma isteği gittiyse true.
export async function terminalKapatSor(kisi, sohbet) {
  const uyari = sohbet?.calisiyor ? 'Şu an süren işi yarıda kalır. ' : sohbet?.terminalIs > 0 ? 'Bekleyen ya da zamanlanmış bir işi var, kapatırsan o iş durur. ' : '';
  if (!await onay({ baslik: 'Terminal kapansın mı?', metin: `${uyari}Konuşma silinmez, tıklayınca kaldığı yerden açılır.`, evet: 'Kapat', tehlikeli: !!uyari })) return false;
  if (kisi === GULO.id) { if (su?.kisi === kisi && su.ws?.readyState === 1) su.ws.send(JSON.stringify({ t: 'kapat' })); return true; }
  sohbetIstegi(kisi, 'terminalKapat').catch(() => toast('Gönderilemedi, tekrar dene'));
  return true;
}
// Süren iş bitince terminal kendiliğinden açılır.
export function terminalVeri(sohbetler) {
  if (su?.neden === 'mesgul' && !mesgulMu(sohbetler[su.kisi])) { const k = su.kisi; terminalAc(k, sohbetler[k], { tikla: true }); }
  else if (su?.neden === 'kapali' && !su.denendi && sohbetler[su.kisi]?.terminal) { const k = su.kisi; terminalAc(k, sohbetler[k]); if (su) su.denendi = true; } // liste sonradan geldi: zaten açıkmış
}
export function terminalKur(sohbetAl) {
  const al = () => (su?.term && su.neden === null ? { kisi: su.kisi, term: su.term, yolla: su.yolla, acik: () => su?.ws?.readyState === 1 } : null);
  oklarKur(al); kutuKur(al, () => su && etkinYaz(su));
  birakKur(() => { if (!al() || !al().acik()) return null; etkinYaz(su); return su; });
  $('#t-not').lastChild.onclick = async () => {
    const s = su; if (!s) return;
    const zorla = s.neden === 'mesgul';
    if (zorla && !await onay({ baslik: 'Süren iş kesilsin mi?', metin: 'Terminali şimdi açarsam arkada süren iş yarıda kalır. Konuşma silinmez.', evet: 'Kes ve aç', hayir: 'Beklesin', tehlikeli: true })) return;
    if (su === s) terminalAc(s.kisi, sohbetAl(s.kisi), { zorla, tikla: true });
  };
}
