import { test } from 'node:test';
import assert from 'node:assert/strict';
import { planla, gunAkisi, saat, dakika, vardiyaOku, KURAL } from '../molam/plan.js';
const say = (l, t) => l.filter((x) => x.tur === t).length;
const bosluklar = (v) => { const p = gunAkisi(v), n = [v.bas]; let b = v.bas; const g = []; for (const x of p.akis) { g.push(x.saat - b); b = x.saat + (x.tur === 'yemek' ? 30 : 10); } g.push(p.son - b); return g; };

test('her vardiya ve yemek saatinde: 4 mola, 3 takip, çakışma yok, takip 18:00’de biter', () => {
  for (let bas = 420; bas <= 840; bas += 60) for (let yemek = bas + 120; yemek <= bas + 440; yemek += 80) {
    const p = gunAkisi({ bas, yemek }), ad = `${saat(bas)} yemek ${saat(yemek)}`;
    assert.deepEqual([say(p.l, 'mola'), say(p.l, 'takip'), p.kayip.mola, p.kayip.takip], [4, 3, 0, 0], ad);
    assert.ok(p.l.filter((x) => x.tur === 'takip').every((x) => x.saat + 10 <= KURAL.takipSon), ad);
    assert.ok(bosluklar({ bas, yemek }).every((g) => g >= 0), ad);
  }
});
test('sabah vardiyası: mola ve takip dönüşümlü, aralar birbirine yakın', () => {
  const p = planla({ bas: 480, yemek: 780 });
  assert.equal(p.l.map((x) => x.tur[0]).join(''), 'mtmtmtm');
  const g = bosluklar({ bas: 480, yemek: 780 }); assert.ok(Math.max(...g) - Math.min(...g) <= 25, g.join());
});
test('14:00 vardiyası: önce üç takip, 18:00’den sonra yalnız mola', () => {
  const p = planla({ bas: 840, yemek: 1140 });
  assert.equal(p.l.map((x) => x.tur[0]).join(''), 'tttmmmm');
});
test('geç çıkılan mola kalanını yeniden dağıtır, geçmişe plan yapılmaz', () => {
  const p = planla({ bas: 480, yemek: 780, yapilan: [{ tur: 'mola', saat: 560 }], simdi: 700 });
  assert.deepEqual([say(p.l, 'mola'), say(p.l, 'takip')], [3, 3]); assert.ok(p.l[0].saat >= 700);
});
test('18:00 geçince kullanılmayan takip kayıp sayılır', () => {
  const p = planla({ bas: 840, yemek: 1140, yapilan: [{ tur: 'takip', saat: 900 }], simdi: 1085 });
  assert.deepEqual([p.kayip.takip, say(p.l, 'mola')], [2, 4]);
});
test('yemek içinde olunca plan yemekten sonra başlar; vardiya bitince boş', () => {
  assert.ok(planla({ bas: 480, yemek: 780, simdi: 790 }).l[0].saat >= 810);
  assert.deepEqual(planla({ bas: 480, yemek: 780, simdi: 1081 }).l, []);
});
test('yazıdan vardiya', () => {
  const l = vardiyaOku('28.12.2026 Pazartesi 08:00 - 18:00\nSalı 9-19\nÇarşamba İZİN\nperşembe: 14.00/00.00\nCum 14:00\nCumartesi 10 20\nPazar off');
  assert.deepEqual(l.map((x) => x.izin ? 'izin' : saat(x.bas)), ['08:00', '09:00', 'izin', '14:00', '14:00', '10:00', 'izin']);
  assert.deepEqual(vardiyaOku('Pazartesi 28.12.2026 09:00-19:00'), [{ gun: 0, bas: 540 }]);
  assert.deepEqual(vardiyaOku('Pzt 05.01 08:00-18:00'), [{ gun: 0, bas: 480 }]);
  assert.deepEqual(vardiyaOku('merhaba'), []);
});
test('saat yazımı', () => { assert.deepEqual([saat(1440), saat(545), dakika('9:05'), dakika('99:00')], ['00:00', '09:05', 545, null]); });
