// Sohbet verisi: merkez/{uid}/sohbetler/{proje} ve altındaki mesajlar; ayrıca telefon bildirimi aboneliği.
import {
  onSnapshot, query, orderBy, limit, addDoc, setDoc, updateDoc, deleteDoc, doc, getDoc, serverTimestamp,
} from 'https://www.gstatic.com/firebasejs/13.3.0/firebase-firestore.js';
import { belge, koleksiyon } from './veri.js';

const oku = (d) => ({ id: d.id, gidiyor: d.metadata.hasPendingWrites, ...d.data({ serverTimestamps: 'estimate' }) });

export function sohbetleriDinle(fn) {
  return onSnapshot(koleksiyon('sohbetler'), (s) => fn(Object.fromEntries(s.docs.map((d) => [d.id, oku(d)]))), (e) => console.error('[merkez] sohbetler', e));
}
export function mesajlariDinle(p, fn, adet = 60) {
  return onSnapshot(query(koleksiyon('sohbetler', p, 'mesajlar'), orderBy('zaman', 'desc'), limit(adet)), { includeMetadataChanges: true },
    (s) => fn(s.docs.map(oku).reverse(), s.docs.length >= adet), (e) => console.error('[merkez] mesajlar', e));
}
export function mesajYolla(p, metin, dosyalar = []) {
  setDoc(belge('sohbetler', p), { son: 'Sen: ' + metin.replace(/\s+/g, ' ').slice(0, 150), sonKim: 'ben', sonZaman: serverTimestamp(), benZaman: serverTimestamp() }, { merge: true }).catch(() => {});
  return addDoc(koleksiyon('sohbetler', p, 'mesajlar'), { kim: 'ben', tur: 'mesaj', metin, durum: 'bekliyor', zaman: serverTimestamp(), ...(dosyalar.length ? { dosyalar } : {}) });
}
export const izinCevapla = (p, id, cevap) => setDoc(belge('sohbetler', p, 'mesajlar', id), { cevap }, { merge: true });
export const sohbetIstegi = (p, istek) => setDoc(belge('sohbetler', p), { istek }, { merge: true });
export const okunduYaz = (p) => setDoc(belge('sohbetler', p), { okundu: serverTimestamp() }, { merge: true }).catch(() => {});
export const anaSayfadanKaldir = (p, kaldir = true) => setDoc(belge('sohbetler', p), { anaKapat: kaldir ? serverTimestamp() : null }, { merge: true });
// Bu cihaz mesajı ekranda gördü: köprü aynı mesaj için bu cihaza bildirim göndermez.
let gorulen = null;
export function gorduYaz(mesajId) {
  const cihaz = localStorage.getItem('cihaz');
  if (!cihaz || gorulen === mesajId) return;
  gorulen = mesajId;
  updateDoc(belge('cihazlar', cihaz), { gordu: mesajId }).catch(() => { gorulen = null; });
}

// ---- Mikrofon: ses belgesi açılınca PC modeli ısıtır; yazı gelince belge silinir ----
export function sesAc() {
  const r = doc(koleksiyon('sesler'));
  setDoc(r, { durum: 'kaydediyor', ms: Date.now() }).catch(() => {});
  return r.id;
}
export const sesSil = (id) => deleteDoc(belge('sesler', id)).catch(() => {});
export async function sesYolla(id, blob) {
  const u8 = new Uint8Array(await blob.arrayBuffer());
  if (u8.length > 700 * 1024) throw new Error('uzun');
  let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
  let birak, saat;
  try {
    return await new Promise((coz, at) => {
      saat = setTimeout(() => at(new Error('zaman aşımı')), 60000);
      birak = onSnapshot(belge('sesler', id), (d) => { const v = d.data(); if (v?.durum === 'tamam') coz(v.metin); else if (v?.durum === 'hata') at(new Error('hata')); }, at);
      setDoc(belge('sesler', id), { durum: 'bekliyor', ms: Date.now(), veri: btoa(s) }).catch(at);
    });
  } finally { clearTimeout(saat); birak?.(); sesSil(id); }
}

// ---- Telefon bildirimi ----
export const bildirimDestegi = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const cihazNo = async (uc) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(uc)))].slice(0, 12).map((b) => b.toString(16).padStart(2, '0')).join('');
const bayt = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

async function aboneOl(dene) {
  const reg = await navigator.serviceWorker.ready;
  const acik = (await getDoc(belge('ayar', 'bildirim'))).data()?.acikAnahtar;
  if (!acik) throw new Error('Bilgisayar bir kez açılmalı, sonra tekrar dene.');
  let a = await reg.pushManager.getSubscription();
  const eski = a?.options?.applicationServerKey;
  if (eski && new Uint8Array(eski).join() !== bayt(acik).join()) { await a.unsubscribe(); a = null; }
  a = a ?? await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bayt(acik) });
  const abonelik = a.toJSON();
  const no = await cihazNo(abonelik.endpoint);
  await setDoc(belge('cihazlar', no), { abonelik, ad: /iPhone|iPad/.test(navigator.userAgent) ? 'iPhone' : /Android/.test(navigator.userAgent) ? 'Android' : 'Bilgisayar', zaman: serverTimestamp(), ...(dene ? { dene: true } : {}) }, { merge: true });
  localStorage.setItem('cihaz', no);
}
// İzin penceresi yalnız dokunuşla açılabilir (iPhone kuralı): ilk iş izin istenir.
export async function bildirimAc() {
  if (await Notification.requestPermission() !== 'granted') throw new Error('Bildirim izni verilmedi. Telefon ayarlarından Merkez için açabilirsin.');
  await aboneOl(true);
}
// Abonelik telefonda yenilenebilir; her açılışta sessizce tazelenir.
export function bildirimTazele() {
  if (bildirimDestegi() && Notification.permission === 'granted') aboneOl(false).catch(() => {});
}
