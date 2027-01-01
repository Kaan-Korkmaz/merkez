// Sekreter verisi: merkez/{uid}/sekreter/{kart}. Kararı PC'deki köprü uygular; ekranda hemen görünür.
import { onSnapshot, setDoc, addDoc, serverTimestamp } from 'https://www.gstatic.com/firebasejs/13.3.0/firebase-firestore.js';
import { belge, koleksiyon } from './veri.js';

export function sekreterDinle(fn) {
  return onSnapshot(koleksiyon('sekreter'), (s) => {
    const l = s.docs.map((d) => ({ id: d.id, ...d.data({ serverTimestamps: 'estimate' }) }));
    fn({ kartlar: l.filter((x) => x.tur), ozet: l.find((x) => x.id === 'ozet') ?? {}, gizli: l.find((x) => x.id === 'ayar')?.gizli ?? [] });
  }, (e) => console.error('[merkez] sekreter', e));
}
const DURUM = { cop: 'cop', hepsil: 'cop', geri: 'kalsin', kalsin: 'kalsin', sonra: 'sonra', not: 'not', ac: 'acik', yaptim: 'yaptim', oncelikli: 'oncelik', gonderdim: 'gonderdim', cevap: 'cevap', birak: 'birak' };
export const kararYolla = (id, is, sonraGun = '', durum = DURUM[is]) => setDoc(belge('sekreter', id), { istek: is, istekMs: Date.now(), hata: '', durum, ...(is === 'sonra' ? { sonraGun } : {}) }, { merge: true });
export const notDurumu = (id, durum) => setDoc(belge('sekreter', id), { durum }, { merge: true });
export const notYeri = (id, yer) => setDoc(belge('sekreter', id), { oncelikli: yer === 'oncelik', sonra: yer === 'not' }, { merge: true });
export const notEkle = (metin) => addDoc(koleksiyon('sekreter'), { tur: 'not', metin, durum: 'not', sonra: true, zaman: serverTimestamp() });
export const ozetIstegi = (istek, ek = {}) => setDoc(belge('sekreter', 'ozet'), { istek, istekMs: Date.now(), hata: '', ...ek }, { merge: true });
export const gizliYaz = (gizli) => setDoc(belge('sekreter', 'ayar'), { gizli }, { merge: true });
export const govdeIste = (id) => setDoc(belge('sekreter', id), { govdeIstek: true, govdeHata: false }, { merge: true });
