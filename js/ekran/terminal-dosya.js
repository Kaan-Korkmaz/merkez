// Terminale sürükle-bırak (Kaan 2027-01-01). Main PC'de dosyanın gerçek yolu yazılır, kopya çıkmaz (araclar/dosya-yolu.mjs bulur).
// Yol bulunamazsa: terminal programı dosya alabiliyorsa (ayar.dosya) dosya o PC'ye kopyalanır, yolu terminale yazılır.
// Almıyorsa resimler panodan geçer: Claude'un kendi görsel yapıştırması (Alt+V) çağrılır; bu yalnız terminal bu bilgisayardaysa olur.
import { $, toast } from '../ui.js';

export const PARCA = 1200000, SINIR = 500e6;
const bekle = (ms) => new Promise((r) => { setTimeout(r, ms); });
export const yolYazisi = (yollar) => yollar.map((y) => `"${y}"`).join(' ') + ' ';
const b64 = (blob) => new Promise((coz, at) => { const r = new FileReader(); r.onload = () => coz(String(r.result).split(',')[1] ?? ''); r.onerror = () => at(r.error); r.readAsDataURL(blob); });

async function pngYap(dosya) {
  const r = await createImageBitmap(dosya), t = document.createElement('canvas');
  t.width = r.width; t.height = r.height; t.getContext('2d').drawImage(r, 0, 0); r.close();
  return new Promise((coz, at) => { t.toBlob((b) => (b ? coz(b) : at(new Error('resim çevrilemedi'))), 'image/png'); });
}
// Sürükleyince pencere odakta olmayabilir; pano yalnız odaktayken yazılır.
async function odakBekle() {
  window.focus();
  for (let i = 0; i < 100 && !document.hasFocus(); i++) { if (i === 5) toast('Resmi eklemek için Merkez\'e bir kez tıkla'); await bekle(100); }
}
async function panodan(s, resimler) {
  for (const [i, d] of resimler.entries()) {
    const png = await pngYap(d);
    await odakBekle();
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': png })]);
    s.yolla({ t: 'yaz', v: '\x1bv' });
    if (i < resimler.length - 1) await bekle(2000); // Claude panoyu okumadan sıradaki resim üstüne yazılmasın
  }
}
// Parça parça gider, her parça onaylanınca sıradaki yollanır.
async function yukle(s, d) {
  const no = crypto.randomUUID();
  for (let bas = 0; ; bas += PARCA) {
    const son = bas + PARCA >= d.size, v = await b64(d.slice(bas, bas + PARCA));
    const c = await new Promise((coz) => {
      const saat = setTimeout(() => coz(null), 20000); s.dosyaCevap = (o) => { if (o.no === no) { clearTimeout(saat); coz(o); } };
      s.yolla({ t: 'dosya', no, ad: d.name || 'resim.png', v, bas: bas === 0, son });
    });
    if (!c || c.hata) throw new Error(c?.hata ?? 'cevap gelmedi');
    if (son) return c.yol;
  }
}
function yapistir(s, yollar) {
  const m = yolYazisi(yollar);
  if (s.kutu) { const a = $('#t-yaz textarea'); a.setRangeText(m, a.selectionStart, a.selectionEnd, 'end'); a.dispatchEvent(new Event('input')); a.focus(); }
  else { s.yolla({ t: 'yaz', v: `\x1b[200~${m}\x1b[201~` }); s.term?.focus(); }
}
// Dosyaların bu PC'deki gerçek yolları; bulunamayan null.
async function yolSor(s, dosyalar) {
  const a = s.yolAyar && await s.yolAyar().catch(() => null);
  if (!a?.anahtar) return [];
  return new Promise((coz) => {
    const ws = new WebSocket(`ws://127.0.0.1:${Number(a.kapi)}`), saat = setTimeout(() => { coz([]); ws.close(); }, 14000), bitir = (v) => { clearTimeout(saat); coz(v); };
    ws.onopen = () => ws.send(JSON.stringify({ anahtar: a.anahtar, dosyalar: dosyalar.map((d) => ({ ad: d.name, boy: d.size, ms: d.lastModified, klasor: !!d.klasor })) }));
    ws.onmessage = (e) => bitir(JSON.parse(e.data).yollar ?? []); ws.onclose = ws.onerror = () => bitir([]);
  });
}
// s: { yolla, dosya (program dosya alıyor mu), yerel (terminal bu bilgisayarda mı), kutu (yazı kutusu kullanılıyor mu) }
export async function dosyaVer(s, dosyalar) {
  if (!dosyalar.length) return;
  if (s.yukluyor) { toast('Önceki dosya hâlâ ekleniyor'); return; }
  s.yukluyor = true;
  try {
    const bulunan = await yolSor(s, dosyalar);
    if (bulunan.some(Boolean)) yapistir(s, bulunan.filter(Boolean));
    dosyalar = dosyalar.filter((_, i) => !bulunan[i]);
    if (!dosyalar.length) return;
    if (dosyalar.some((d) => d.klasor)) { toast('Klasörün yolu bulunamadı. Klasörü Explorer penceresinden sürükle.'); return; }
    if (s.dosya) {
      if (dosyalar.some((d) => d.size > SINIR)) { toast('Dosya çok büyük (en fazla 500 MB)'); return; }
      if (dosyalar.reduce((t, d) => t + d.size, 0) > 5e6) toast('Ekleniyor…');
      const yollar = []; for (const d of dosyalar) yollar.push(await yukle(s, d));
      yapistir(s, yollar);
      return;
    }
    const resimler = s.yerel ? dosyalar.filter((d) => d.type.startsWith('image/')) : [];
    if (resimler.length < dosyalar.length) toast(s.yerel ? 'Dosyanın yolu bulunamadı. Bulunduğu klasörü Explorer\'da açıp oradan sürükle.' : 'Dosya ekleme Main PC yeniden açılınca çalışacak.');
    await panodan(s, resimler);
  } catch (e) { console.error('[merkez] dosya', e); toast('Dosya eklenemedi, tekrar dene'); } finally { s.yukluyor = false; }
}

// Dosya uygulamanın üstüne gelince terminal parlar; boşluğa bırakılırsa tarayıcı resmi açıp Merkez'den çıkmaz.
export function birakKur(al) {
  const dosyaMi = (e) => [...(e.dataTransfer?.types ?? [])].includes('Files'), kutu = $('#sohbet'), isik = (v) => kutu.classList.toggle('birak', v);
  addEventListener('dragover', (e) => { if (!dosyaMi(e)) return; e.preventDefault(); const s = al(), ust = !!s && kutu.contains(e.target); e.dataTransfer.dropEffect = ust ? 'copy' : 'none'; isik(ust); });
  addEventListener('dragleave', (e) => { if (!e.relatedTarget) isik(false); });
  addEventListener('drop', (e) => {
    if (!dosyaMi(e)) return;
    e.preventDefault(); isik(false);
    const s = al(); if (!s || !kutu.contains(e.target)) return;
    const klasor = new Set([...e.dataTransfer.items].map((x) => x.webkitGetAsEntry?.()).filter((x) => x?.isDirectory).map((x) => x.name));
    dosyaVer(s, [...e.dataTransfer.files].map((d) => (klasor.has(d.name) ? { name: d.name, size: 0, lastModified: 0, type: '', klasor: true } : d)));
  });
}
