import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tumNotlar, masa, yenilenme, aylikToplam, neZaman, hatirlatmalar, gelenler, gelenKimden, gelenNe, igAdresi } from '../js/sekreter-mantik.js';
const B = '2026-12-26';
test('masa: önemli önce, reklam sonda; ertelenen yalnız günü gelince', () => {
  const k = (id, ek) => ({ id, tur: 'mail', durum: 'acik', sinif: 'sor', tarih: '1', ...ek });
  assert.deepEqual(masa([k('r', { reklam: true }), k('s'), k('o', { sinif: 'onemli' }), k('e', { durum: 'sonra', sonraGun: '2026-12-27' }), k('c', { durum: 'cop' }), { id: 'n', tur: 'not', durum: 'acik' }], B).map((x) => x.id), ['o', 's', 'r']);
  assert.equal(masa([k('e', { durum: 'sonra', sonraGun: B })], B).length, 1);
});
test('üyelik: tahmini tarih ay sonunu taşırmaz, makbuzu gelmeyen toplama girmez', () => {
  assert.deepEqual(yenilenme({ odendi: '2027-01-31', donem: 'ay' }, '2027-02-01'), { tarih: '2027-02-28', tahmini: true, bitmis: false });
  assert.equal(yenilenme({ sonraki: '2026-11-04' }, B).bitmis, true); assert.equal(yenilenme({ sonraki: '2026-12-20' }, B).bitmis, false);
  assert.deepEqual(aylikToplam([{ tutar: 120, para: 'TRY', donem: 'yil', sonraki: '2027-03-01' }, { tutar: 5, para: 'TRY', donem: 'ay', sonraki: '2027-01-01' }, { tutar: 9, para: 'TRY', donem: 'ay', sonraki: '2026-10-01' }], B), [{ para: 'TRY', tutar: 15 }]);
  assert.deepEqual([neZaman(B, B), neZaman('2026-12-27', B), neZaman('2026-12-30', B)], ['bugün', 'yarın', '4 gün sonra']);
});
test('notlar: Merkez ve Sekreter notları tek listede, en yeni üstte, biten yok', () => {
  const t = (ms) => ({ toMillis: () => ms });
  const l = tumNotlar([{ id: 'a', metin: 'A', projeId: 'bpt', durum: 'acik', olusturma: t(5) }, { id: 'b', metin: 'B', durum: 'bitti', olusturma: t(9) }],
    [{ id: 'n-' + (20).toString(36), tur: 'not', metin: 'S', durum: 'not' }, { id: 'm', tur: 'mail', baslik: 'M', ozet: 'O', durum: 'not', tarih: '1970-01-01T00:00:00.010Z' }, { id: 'x', tur: 'mail', baslik: 'X', durum: 'acik' }], [{ id: 'bpt', ad: 'BPT' }, { id: 'sekreter', ad: 'Sekreter' }]);
  assert.equal(tumNotlar([{ id: 'o', metin: 'O', durum: 'acik', oncelikli: true }], [])[0].yer, 'oncelik');
  assert.deepEqual(tumNotlar([{ id: 's', metin: 'S', durum: 'acik', sonra: true }, { id: 'm', metin: 'M', durum: 'acik' }], [{ id: 'k1', tur: 'not', metin: 'K', durum: 'not', sonra: true }]).map((n) => [n.metin, n.yer, n.projeId]), [['S', 'not', null], ['M', 'masa', null], ['K', 'not', null]]);
  assert.deepEqual(l.map((n) => [n.metin, n.proje, n.alt]), [['S', 'Sekreter', ''], ['M', 'Sekreter', 'O'], ['A', 'BPT', '']]);
});
test('iptal edilen üyelik aylık toplama katılmaz', () => {
  assert.deepEqual(aylikToplam([{ tutar: 5, para: 'USD', donem: 'ay', sonraki: '2027-01-01', durum: 'iptal' }, { tutar: 7, para: 'USD', donem: 'ay', sonraki: '2027-01-01', durum: 'aktif' }], B), [{ para: 'USD', tutar: 7 }]);
});
test('hatırlatma kartı: yalnız açık olan, en uzun bekleyen üstte; PC\'de profil, telefonda sohbet açılır', () => {
  const k = (id, durum, basvuru) => ({ id, no: id.slice(3), tur: 'instagram', durum, basvuru }), l = [k('ig-09', 'acik', '2027-01-05'), k('ig-08', 'acik', '2027-01-02'), k('ig-10', 'gonderdim', '2027-01-01')];
  assert.deepEqual(hatirlatmalar(l).map((x) => x.id), ['ig-08', 'ig-09']);
  assert.deepEqual([igAdresi('a.b_c', true), igAdresi('a.b_c', false)], ['https://ig.me/m/a.b_c', 'https://www.instagram.com/a.b_c/']);
  assert.deepEqual([masa(l, B), tumNotlar([], l)], [[], []]); // mail sorusu ya da not sayılmaz
});
test('Instagram\'dan gelen: yalnız açık kart, en yeni üstte; müşteri adı yoksa kullanıcı adı', () => {
  const l = [{ id: 'a', tur: 'instagram-gelen', durum: 'acik', ne: 'yorum', kim: 'ali', ad: '', ms: 1 }, { id: 'b', tur: 'instagram-gelen', durum: 'acik', ne: 'mesaj', kim: 'x', ad: 'Deneme', ms: 2 }, { id: 'c', tur: 'instagram-gelen', durum: 'yaptim', ms: 3 }];
  assert.deepEqual(gelenler(l).map((k) => `${gelenKimden(k)} ${gelenNe(k)}`), ['Deneme cevap verdi', '@ali yorum yazdı']); assert.deepEqual([hatirlatmalar(l), masa(l, B), tumNotlar([], l)], [[], [], []]);
});
