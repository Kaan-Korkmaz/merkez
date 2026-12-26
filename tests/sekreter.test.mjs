import { test } from 'node:test';
import assert from 'node:assert/strict';
import { masa, yenilenme, aylikToplam, neZaman } from '../js/sekreter-mantik.js';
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
