// Firestore veri katmanı: merkez/{uid}/...
import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.3.0/firebase-app.js';
import {
  initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, onAuthStateChanged, signInWithEmailAndPassword, signOut,
} from 'https://www.gstatic.com/firebasejs/13.3.0/firebase-auth.js';
import {
  initializeFirestore, persistentLocalCache, persistentMultipleTabManager, persistentSingleTabManager,
  collection, doc, onSnapshot, setDoc, addDoc, updateDoc, deleteDoc, getDocs, serverTimestamp, arrayUnion, enableNetwork, disableNetwork,
} from 'https://www.gstatic.com/firebasejs/13.3.0/firebase-firestore.js';
import { firebaseConfig } from './firebase-config.js';
import { varsayilanProjeler, DOSYA_SINIR } from './model.js';
import { tazeleyici } from './baglanti.js';

const SURUM = '2.31.1';

const fb = initializeApp(firebaseConfig);
const auth = initializeAuth(fb, { persistence: [indexedDBLocalPersistence, browserLocalPersistence] });
// Telefonda tek pencere vardır: sekmeler arası kilit kapalıdır ki donmuş eski bir pencere bağlantıyı elinde tutamasın.
const telefonda = /iPhone|iPad|Android/.test(navigator.userAgent);
const db = initializeFirestore(fb, {
  localCache: persistentLocalCache({ tabManager: telefonda ? persistentSingleTabManager({ forceOwnership: true }) : persistentMultipleTabManager() }),
});

export const girisDinle = (fn) => onAuthStateChanged(auth, fn);
export const girisYap = (eposta, sifre) => signInWithEmailAndPassword(auth, eposta, sifre);
export const cikisYap = () => signOut(auth);
export const belge = (...p) => doc(db, 'merkez', UID, ...p);
export const koleksiyon = (...p) => collection(db, 'merkez', UID, ...p);

let UID = null, teyitMs = 0;
const gorunur = () => document.visibilityState === 'visible';
const tazele = tazeleyici({ kes: () => disableNetwork(db), bagla: () => enableNetwork(db), teyit: () => teyitMs, gorunur: () => !!UID && gorunur() });
document.addEventListener('visibilitychange', () => { if (gorunur()) tazele(true); });
for (const o of ['online', 'pageshow']) addEventListener(o, () => tazele(true));
setInterval(() => { if (tazele.takildi()) kurtar(); tazele(); }, 15000);

// Son çare: Firestore'dan bağımsız düz bir istekle internet yoklanır ve teknik durum yazılır (mesaj içeriği yok).
// İnternet varsa sayfa yenilenir; gönderilmemiş mesajlar telefonda kayıtlıdır, açılınca gider.
let kurtariliyor = false;
async function kurtar() {
  if (kurtariliyor || !auth.currentUser) return;
  kurtariliyor = true;
  try {
    const son = +(sessionStorage.getItem('kurtarma') || 0), alan = { surum: SURUM, cevrimici: String(navigator.onLine), sessizSn: teyitMs ? String(Math.round((Date.now() - teyitMs) / 1000)) : 'hiç', cihaz: telefonda ? 'telefon' : 'bilgisayar', zaman: new Date().toISOString() };
    const c = await fetch(`https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/(default)/documents/merkez/${UID}/tani/${localStorage.getItem('cihaz') || alan.cihaz}`, {
      method: 'PATCH', signal: AbortSignal.timeout(10000), headers: { authorization: 'Bearer ' + await auth.currentUser.getIdToken(), 'content-type': 'application/json' },
      body: JSON.stringify({ fields: Object.fromEntries(Object.entries(alan).map(([k, v]) => [k, { stringValue: v }])) }) });
    durum.agYok = false;
    const yaziyor = [...document.querySelectorAll('textarea')].some((t) => t.value.trim());
    if (c.ok && !yaziyor && Date.now() - son > 120000) { sessionStorage.setItem('kurtarma', Date.now()); location.reload(); }
  } catch { durum.agYok = true; }
  finally { kurtariliyor = false; yay(); }
}
const durum = { projeler: [], notlar: [], ileride: [], ayar: {}, yuklendi: false };
const aboneler = new Set();
let kapat = [];

const kol = (ad) => collection(db, 'merkez', UID, ad);
const zaman = (v) => (v && typeof v.toMillis === 'function' ? v.toMillis() : 0);

function yay() { if (!durum.yuklendi && !durum.hata) return; for (const fn of aboneler) fn(durum); }

export function abone(fn) {
  aboneler.add(fn);
  if (durum.yuklendi || durum.hata) fn(durum);
  return () => aboneler.delete(fn);
}

export function baslat(uid) {
  durdur();
  UID = uid; teyitMs = 0;
  const gelen = new Set();
  const dinle = (ad, isle) => onSnapshot(kol(ad), (snap) => {
    isle(snap.docs.map((d) => ({ id: d.id, ...d.data({ serverTimestamps: 'estimate' }) })));
    gelen.add(ad);
    durum.yuklendi = gelen.size >= 3;
    yay();
  }, (e) => {
    console.error('[merkez]', ad, e);
    durum.hata = e.code === 'permission-denied'
      ? 'Erişim izni yok. Firestore kuralı henüz yayınlanmamış olabilir.'
      : 'Bağlantı hatası: ' + (e.code || e.message);
    yay();
  });
  kapat = [
    dinle('projeler', (l) => { durum.projeler = l; }),
    dinle('notlar', (l) => { durum.notlar = l.sort((a, b) => zaman(b.olusturma) - zaman(a.olusturma)); }),
    dinle('ileride', (l) => { durum.ileride = l.sort((a, b) => zaman(b.olusturma) - zaman(a.olusturma)); }),
    onSnapshot(doc(db, 'merkez', uid, 'ayar', 'genel'), (d) => { durum.ayar = d.data() ?? {}; yay(); }),
    onSnapshot(doc(db, 'merkez', uid, 'ayar', 'pc'), { includeMetadataChanges: true }, (d) => {
      if (!d.metadata.fromCache) { teyitMs = Date.now(); durum.agYok = false; }
      const v = d.data({ serverTimestamps: 'estimate' });
      durum.pc = v ? { teyitMs, sonGorulmeMs: zaman(v.sonGorulme) || null, ad: v.ad, gmTerminal: v.gmTerminal ?? 0, terminaller: v.terminaller ?? [], pc2: v.pc2 ?? null } : null;
      yay();
    }, () => {}),
  ];
}

export function durdur() {
  kapat.forEach((f) => f());
  kapat = [];
  Object.assign(durum, { projeler: [], notlar: [], ileride: [], ayar: {}, pc: null, yuklendi: false, hata: null });
}

// Proje listesi boşsa varsayılanları sabit kimlikle yazar (iki cihaz aynı anda açsa da çift olmaz).
export async function tohumla() {
  const mevcut = await getDocs(kol('projeler'));
  if (!mevcut.empty) return;
  await Promise.all(varsayilanProjeler().map((p) => {
    const { id, ...veri } = p;
    return setDoc(doc(db, 'merkez', UID, 'projeler', id), veri, { merge: true });
  }));
}

// Dosya / görsel eki: içerik ayrı belgede (base64), dönen künye nota ya da eke yazılır.
// Yazma sunucu onayını en çok 6 sn bekler; internet yoksa kuyruğa girer, not ondan sonra gider.
export async function dosyaYukle(d) {
  if (!d?.veri || d.boyut > DOSYA_SINIR) throw new Error('Dosya çok büyük');
  const ref = doc(kol('dosyalar'));
  const yazma = setDoc(ref, { ad: d.ad, tur: d.tur, boyut: d.boyut, veri: d.veri, olusturma: serverTimestamp() });
  yazma.catch((e) => console.error('[merkez] dosya', e));
  await Promise.race([yazma, new Promise((r) => setTimeout(r, 6000))]);
  return { id: ref.id, ad: d.ad, tur: d.tur, boyut: d.boyut };
}

export function notEkle(projeId, metin, dosyalar = []) {
  return addDoc(kol('notlar'), {
    projeId, metin: metin.trim(), durum: 'acik', sonuc: null,
    ...(dosyalar.length ? { dosyalar } : {}),
    olusturma: serverTimestamp(), guncelleme: serverTimestamp(),
  });
}

export function notDurum(notId, yeni, sonuc) {
  const veri = { durum: yeni, guncelleme: serverTimestamp() };
  if (sonuc !== undefined) veri.sonuc = sonuc;
  return updateDoc(doc(db, 'merkez', UID, 'notlar', notId), veri);
}

// Silinen notu aynen geri koyar (aynı kimlik, ekler, durum, sonuç): "Geri al" hiçbir şey kaybettirmez.
export function notGeriKoy(n) {
  const { id, ...veri } = n;
  return setDoc(doc(db, 'merkez', UID, 'notlar', id), veri);
}

export function notSil(notId) {
  return deleteDoc(doc(db, 'merkez', UID, 'notlar', notId));
}

export function ileriEkle(metin, kaynak = 'ben', projeId = null) {
  return addDoc(kol('ileride'), {
    metin: metin.trim(), kaynak, projeId, durum: 'acik', olusturma: serverTimestamp(),
  });
}

export function ileriDurum(id, yeni) {
  return updateDoc(doc(db, 'merkez', UID, 'ileride', id), { durum: yeni });
}

export function ileriYer(id, yer) {
  return updateDoc(doc(db, 'merkez', UID, 'ileride', id), { oncelikli: yer === 'oncelik', sonra: yer === 'not' });
}

// Silinen not geri alınınca aynı kimlik ve tarihle döner.
export function ileriGeriKoy({ id, ...n }) {
  return setDoc(doc(db, 'merkez', UID, 'ileride', id), n);
}

export function ileriSil(id) {
  return deleteDoc(doc(db, 'merkez', UID, 'ileride', id));
}

// CEO raporundaki ❓ satırı cevaplandı: bir daha gösterilmez.
export function soruIsaretle(projeId, soru) {
  return updateDoc(doc(db, 'merkez', UID, 'projeler', projeId), { cevaplanan: arrayUnion(soru) });
}

export function gorunumKaydet(g) {
  return setDoc(doc(db, 'merkez', UID, 'ayar', 'genel'), { gorunum: g }, { merge: true });
}
