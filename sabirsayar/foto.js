// Fotoğraftaki yazıyı telefonda okur (Tesseract, Apache-2.0). Fotoğraf hiçbir sunucuya gitmez.
const DURUM = { 'loading tesseract core': 'Okuyucu iniyor, yalnız ilk seferde', 'loading language traineddata': 'Türkçe sözlük iniyor, yalnız ilk seferde', 'recognizing text': 'Okunuyor' };
/** Tablo çizgileri okumayı bozar: harften çok daha uzun kesintisiz koyu şeritler beyaza çevrilir. */
function cizgiSil(p, en, boy) {
  const esik = Math.max(60, en * .06) | 0, sil = new Uint8Array(en * boy);
  const tara = (dis, ic, yer) => { for (let a = 0; a < dis; a++) for (let b = 0, bas = 0; b <= ic; b++) if (b === ic || p[yer(a, b) * 4] > 190) { if (b - bas > esik) for (let k = bas; k < b; k++) sil[yer(a, k)] = 1; bas = b + 1; } };
  tara(boy, en, (y, x) => y * en + x); tara(en, boy, (x, y) => y * en + x);
  for (let y = 0; y < boy; y++) for (let x = 0; x < en; x++) if (sil[y * en + x]) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const Y = y + dy, X = x + dx; if (Y >= 0 && Y < boy && X >= 0 && X < en) { const i = (Y * en + X) * 4; p[i] = p[i + 1] = p[i + 2] = 255; } }
}
/** Küçük fotoğrafı büyütür, büyüğü küçültür; gri tona çevirip karşıtlığı açar. */
async function hazirla(dosya) {
  const b = await createImageBitmap(dosya, { imageOrientation: 'from-image' }), o = Math.min(3, 2200 / Math.max(b.width, b.height)), c = document.createElement('canvas');
  c.width = Math.round(b.width * o); c.height = Math.round(b.height * o); const x = c.getContext('2d', { willReadFrequently: true });
  x.imageSmoothingQuality = 'high'; x.drawImage(b, 0, 0, c.width, c.height); b.close();
  const r = x.getImageData(0, 0, c.width, c.height), p = r.data, say = new Uint32Array(256); let koyu = 0;
  for (let i = 0; i < p.length; i += 4) { const g = (p[i] * 77 + p[i + 1] * 150 + p[i + 2] * 29) >> 8; p[i] = g; say[g]++; if (g < 110) koyu++; }
  const n = p.length / 4, ters = koyu > n * .6; let alt = 0, ust = 255; for (let t = 0; (t += say[alt]) < n * .01 && alt < 254;) alt++; for (let t = 0; (t += say[ust]) < n * .01 && ust > alt + 1;) ust--;
  for (let i = 0; i < p.length; i += 4) { let g = Math.max(0, Math.min(255, (p[i] - alt) * 255 / (ust - alt))); if (ters) g = 255 - g; p[i] = p[i + 1] = p[i + 2] = g; }
  cizgiSil(p, c.width, c.height); x.putImageData(r, 0, 0); return c;
}
export async function yaziOku(dosya, durum) {
  const c = await hazirla(dosya), kok = new URL('ocr/', import.meta.url).href;
  const { default: T } = await import('./ocr/tesseract.esm.min.js');
  const w = await T.createWorker('tur', 1, { workerPath: kok + 'worker.min.js', corePath: kok, langPath: kok, gzip: true, workerBlobURL: false,
    logger: (m) => { const d = DURUM[m.status]; if (d) durum(m.status === 'recognizing text' ? `${d}, %${Math.round(m.progress * 100)}` : d); } });
  try { await w.setParameters({ tessedit_pageseg_mode: '6', preserve_interword_spaces: '1' }); return (await w.recognize(c)).data.text.trim(); } finally { await w.terminate(); }
}
