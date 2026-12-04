// Firestore veri katmanı: merkez/{uid}/...
import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.3.0/firebase-app.js';
import {
  initializeAuth, indexedDBLocalPersistence, browserLocalPersistence,
} from 'https://www.gstatic.com/firebasejs/13.3.0/firebase-auth.js';
import {
  initializeFirestore, persistentLocalCache, persistentMultipleTabManager,
  collection, doc, onSnapshot, setDoc, addDoc, updateDoc, deleteDoc, getDocs, serverTimestamp, arrayUnion,
} from 'https://www.gstatic.com/firebasejs/13.3.0/firebase-firestore.js';
import { firebaseConfig } from './firebase-config.js';
import { varsayilanProjeler, cevapNotu, ekNotu, soruEki, DOSYA_SINIR } from './model.js';

export const fb = initializeApp(firebaseConfig);
export const auth = initializeAuth(fb, { persistence: [indexedDBLocalPersistence, browserLocalPersistence] });
const db = initializeFirestore(fb, {
  localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
});

let UID = null;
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
  UID = uid;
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
    onSnapshot(doc(db, 'merkez', uid, 'ayar', 'pc'), (d) => {
      const v = d.data({ serverTimestamps: 'estimate' });
      durum.pc = v ? { sonGorulmeMs: zaman(v.sonGorulme) || null, ad: v.ad, gmTerminal: v.gmTerminal ?? 0, terminaller: v.terminaller ?? [] } : null;
      yay();
    }, () => {}),
  ];
}

// "Terminali kapat": köprü PC'deki o görev penceresini kapatır (diğer terminallere dokunmaz).
export function terminalKapatIstegi(projeId, gorevId) {
  return addDoc(kol('istekler'), { tur: 'kapat', projeId: projeId || null, gorevId, durum: 'bekliyor', olusturma: serverTimestamp() });
}

// İsteği veren cihaz: telefondan gelen işin terminali Remote Control ile açılır, PC'den gelenin açılmaz.
const cihaz = () => (/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '') ? 'telefon' : 'pc');

// "PC'de başlat": köprü bu isteği görünce ilgili CEO'yu PC'de işle başlatır.
export async function baslatIstegi(notId, projeId) {
  const r = await addDoc(kol('istekler'), { tur: 'baslat', notId, projeId, cihaz: cihaz(), durum: 'bekliyor', olusturma: serverTimestamp() });
  updateDoc(doc(db, 'merkez', UID, 'notlar', notId), { kuyruk: true }).catch(() => {});
  return r;
}

// "Tüm notları işleme al": açık notu olan her proje için tek toplu istek (köprü sırayla, GM önce başlatır).
export async function tumunuIsle(notlar) {
  const projeler = [...new Set(notlar.filter((n) => n.durum === 'acik' && !n.kuyruk).map((n) => n.projeId))];
  await Promise.all(projeler.map((projeId) => addDoc(kol('istekler'), {
    tur: 'toplu', projeId, cihaz: cihaz(), durum: 'bekliyor', olusturma: serverTimestamp(),
  })));
  await Promise.all(notlar.filter((n) => n.durum === 'acik' && !n.kuyruk)
    .map((n) => updateDoc(doc(db, 'merkez', UID, 'notlar', n.id), { kuyruk: true }).catch(() => {})));
  return projeler.length;
}

// "Durum sor": CEO'ya rapor işi açar ve PC'de başlatır; CEO raporu projenin kartına yazar.
export const RAPOR_ISTEGI = "Durum raporu: projenin şu anki durumunu çıkar ve Merkez'deki durum kartına yaz (merkez.mjs rapor). Hangi iş ne aşamada, ne zaman biter, ne yarıda kaldı, ne eksik (kapak vb.), sayılar.";
export async function raporIste(projeId) {
  const ref = await notEkle(projeId, RAPOR_ISTEGI);
  await baslatIstegi(ref.id, projeId);
  return ref;
}

// "Ne durumda?": CEO'yu beklemeden köprü anında kısa durum yazar (projeler/<id>.anlik). projeId yoksa hepsi.
export function anlikSor(projeId = null) {
  return addDoc(kol('istekler'), { tur: 'anlik', projeId, durum: 'bekliyor', olusturma: serverTimestamp() });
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

export function ileriSil(id) {
  return deleteDoc(doc(db, 'merkez', UID, 'ileride', id));
}

// Nota ek: ek notun altında görünür. Not yapılıyorsa CEO'ya ayrı takip notu açılır (PC açıksa sıraya girer);
// açık nottaysa ek, iş başlayınca görev metnine eklenir.
export async function notEkYaz(not, metin, pcAcik, dosyalar = []) {
  const ek = { metin: metin.trim(), zamanMs: Date.now(), ...(dosyalar.length ? { dosyalar } : {}) };
  await updateDoc(doc(db, 'merkez', UID, 'notlar', not.id), { ekler: arrayUnion(ek), guncelleme: serverTimestamp() });
  if (not.durum !== 'yapiliyor') return 'eklendi';
  const ref = await addDoc(kol('notlar'), {
    projeId: not.projeId, metin: ekNotu(not, ek.metin), durum: 'acik', sonuc: null, ekNotId: not.id,
    ...(dosyalar.length ? { dosyalar } : {}),
    olusturma: serverTimestamp(), guncelleme: serverTimestamp(),
  });
  if (pcAcik) { await baslatIstegi(ref.id, not.projeId); return 'gonderildi'; }
  return 'bekliyor';
}

// "Sana sorular" cevabı: CEO'ya not + soru listeden kalkar; PC açıksa CEO hemen başlatılır.
export async function soruCevapla(projeId, soru, cevap, pcAcik) {
  const ref = await notEkle(projeId, cevapNotu(soru, cevap));
  await updateDoc(doc(db, 'merkez', UID, 'projeler', projeId), { cevaplanan: arrayUnion(soru) });
  if (pcAcik) await baslatIstegi(ref.id, projeId);
  return ref;
}

// Takılan işin sorusuna cevap: soru + cevap nota ek olur, soru kalkar, AYNI iş cevapla yeniden başlatılır
// (yeni "Kaan'ın cevabı" notu açılmaz). PC kapalıysa istek bekler; PC açılınca köprü "başlasın mı" diye sorar.
export async function notSoruCevapla(notId, projeId, soru, cevap) {
  await updateDoc(doc(db, 'merkez', UID, 'notlar', notId), {
    ekler: arrayUnion({ metin: soruEki(soru, cevap), zamanMs: Date.now() }), sonuc: null, guncelleme: serverTimestamp(),
  });
  return baslatIstegi(notId, projeId);
}

export function gorunumKaydet(g) {
  return setDoc(doc(db, 'merkez', UID, 'ayar', 'genel'), { gorunum: g }, { merge: true });
}
