// Mikrofon: konuşmayı kaydeder, PC yazıya çevirir, yazı mesaj kutusuna düşer (kendiliğinden gönderilmez).
import { sesAc, sesYolla, sesSil } from './sohbet-veri.js';
import { $, toast } from './ui.js';

const EN_UZUN = 120, TUR = ['audio/webm;codecs=opus', 'audio/mp4'];
export const sesDestegi = () => !!navigator.mediaDevices?.getUserMedia && 'MediaRecorder' in window;
let akis = null, kayit = null;
// iPhone her mikrofon açılışında yeniden izin sorar; akış uygulama ekrandayken elde tutulur, arka plana geçince bırakılır.
const birak = () => { akis?.getTracks().forEach((t) => t.stop()); akis = null; };
const canli = () => akis?.getAudioTracks().some((t) => t.readyState === 'live');

export function sesKur({ form, yazildi, pcAcik }) {
  const dugme = $('.mik', form), cubuk = $('.ses-cubuk', form), sure = $('.ses-sure', form), dalga = $('.ses-dalga', form), kutu = $('.kutu', form);
  if (!sesDestegi()) { dugme.remove(); return; }
  dalga.innerHTML = '<i></i>'.repeat(28);
  const hal = (h) => { kutu.dataset.ses = h; cubuk.hidden = !h; if (h === 'yaziyor') sure.textContent = 'Yazıya çeviriyorum…'; };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && !kayit) birak(); });

  async function basla() {
    if (kayit) return;
    if (!pcAcik()) { toast('Yazıya çevirmek için bilgisayar açık olmalı'); return; }
    kayit = { iptal: false };
    const k = kayit;
    try {
      if (!canli()) akis = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true } });
    } catch { kayit = null; toast('Mikrofona izin verilmedi. Telefon ayarlarından açabilirsin.'); return; }
    k.id = sesAc();
    const mime = TUR.find((t) => MediaRecorder.isTypeSupported(t)), parca = [];
    const r = k.r = new MediaRecorder(akis, { ...(mime ? { mimeType: mime } : {}), audioBitsPerSecond: 32000 });
    r.ondataavailable = (e) => { if (e.data.size) parca.push(e.data); };
    r.onstop = () => bitti(k, new Blob(parca, { type: r.mimeType }));
    const ctx = new (window.AudioContext || window.webkitAudioContext)(), an = ctx.createAnalyser(), kaynak = ctx.createMediaStreamSource(akis);
    an.fftSize = 256; kaynak.connect(an); ctx.resume?.().catch(() => {});
    const v = new Uint8Array(an.fftSize), cizgi = [...dalga.children], gecmis = cizgi.map(() => 0), t0 = performance.now();
    k.saat = setInterval(() => {
      an.getByteTimeDomainData(v);
      let t = 0; for (const x of v) t += ((x - 128) / 128) ** 2;
      gecmis.shift(); gecmis.push(Math.min(1, Math.sqrt(t / v.length) * 5));
      cizgi.forEach((e, i) => { e.style.transform = `scaleY(${0.12 + gecmis[i] * 0.88})`; });
      const s = Math.floor((performance.now() - t0) / 1000);
      sure.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
      if (s >= EN_UZUN) dur();
    }, 80);
    k.temizle = () => { clearInterval(k.saat); kaynak.disconnect(); ctx.close().catch(() => {}); };
    k.t0 = t0; r.start(); hal('kayit'); navigator.vibrate?.(12);
  }
  function dur(iptal = false) { if (!kayit?.r || kayit.r.state === 'inactive') return; kayit.iptal = iptal; kayit.r.stop(); }
  async function bitti(k, blob) {
    k.temizle();
    if (document.visibilityState === 'hidden') birak();
    if (k.iptal || performance.now() - k.t0 < 500) { kayit = null; hal(''); sesSil(k.id); if (!k.iptal) toast('Çok kısa oldu, konuşup bitince ✓ yap'); return; }
    hal('yaziyor');
    try {
      const metin = await sesYolla(k.id, blob);
      if (metin) yazildi(metin); else toast('Ses anlaşılmadı, tekrar dene');
    } catch { toast('Yazıya çeviremedim, tekrar dene'); }
    kayit = null; hal('');
  }
  dugme.onclick = basla;
  $('.ses-iptal', form).onclick = () => dur(true);
  $('.ses-tamam', form).onclick = () => dur();
  return { iptal: () => dur(true) };
}
