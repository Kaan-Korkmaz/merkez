import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  varsayilanProjeler, projeOzeti, bugunBekleyen, notOzet, sonrakiDurum, pcAcikMi, raporMaddeleri, sonIslem,
} from '../js/model.js';

const D = 'C:\\Users\\xxx\\Desktop\\';

test('varsayilanProjeler: 9 sabit kimlikli proje, gm en sonda', () => {
  const p = varsayilanProjeler();
  assert.deepEqual(p.map((x) => x.id),
    ['korkmazgider', 'bpt', 'wtiffy', 'awkward', 'eticaret', 'mailer', 'oyun', 'sistem', 'gm']);
  assert.equal(new Set(p.map((x) => x.id)).size, 9);
  assert.equal(p.at(-1).id, 'gm');
  assert.ok(p.every((x, i) => x.sira === i));
});

test('varsayilanProjeler: CEO adları', () => {
  const ceo = Object.fromEntries(varsayilanProjeler().map((x) => [x.id, x.ceo]));
  assert.deepEqual(ceo, {
    korkmazgider: 'Finansçı', bpt: 'Kişisel Trainer', wtiffy: 'Kanal Yöneticisi',
    awkward: 'Kanal Yöneticisi', eticaret: 'E-ticaret Müdürü', mailer: 'Mailer Sorumlusu',
    oyun: 'Oyun Stüdyosu', sistem: 'Sistem Yöneticisi', gm: 'Genel Müdür',
  });
});

test('varsayilanProjeler: klasör yolları', () => {
  const yol = Object.fromEntries(varsayilanProjeler().map((x) => [x.id, x.klasorler.map((k) => k.yol)]));
  assert.ok(yol.korkmazgider.includes(D + 'korkmazgider'));
  assert.ok(yol.bpt.includes(D + 'bpt'));
  assert.ok(yol.wtiffy.includes(D + 'whatif'));
  assert.ok(yol.awkward.includes(D + 'Awkward History'));
  assert.ok(yol.awkward.includes(D + 'openai'));
  assert.ok(yol.mailer.includes(D + 'mailer'));
  assert.ok(yol.eticaret.includes(D + 'reklam'));
  assert.ok(yol.sistem.includes(D + 'ajan-ofisi'));
});

const projeler = [
  { id: 'b', ad: 'B', sira: 1 },
  { id: 'a', ad: 'A', sira: 0 },
];
const notlar = [
  { id: 'n1', projeId: 'a', metin: 'x', durum: 'acik' },
  { id: 'n2', projeId: 'a', metin: 'y', durum: 'acik' },
  { id: 'n3', projeId: 'a', metin: 'z', durum: 'yapiliyor' },
  { id: 'n4', projeId: 'a', metin: 'w', durum: 'bitti' },
];

test('projeOzeti: sıraya göre ve sayılar doğru', () => {
  const o = projeOzeti(projeler, notlar);
  assert.deepEqual(o.map((x) => x.id), ['a', 'b']);
  assert.equal(o[0].acik, 2);
  assert.equal(o[0].yapiliyor, 1);
  assert.equal(o[1].acik, 0);
});

test('bugunBekleyen: önce yapılıyor, sadece gm önerileri', () => {
  const ileride = [
    { id: 'i1', metin: 'benim notum', kaynak: 'ben', durum: 'acik', projeId: null },
    { id: 'i2', metin: 'gm önerisi', kaynak: 'gm', durum: 'acik', projeId: null },
    { id: 'i3', metin: 'bitmiş öneri', kaynak: 'gm', durum: 'bitti', projeId: null },
  ];
  const b = bugunBekleyen(notlar, ileride, projeler);
  assert.equal(b[0].tur, 'yapiliyor');
  assert.ok(b.some((x) => x.tur === 'acik' && x.projeId === 'a' && x.baslik.includes('2')));
  assert.ok(b.some((x) => x.id === 'i2' && x.tur === 'oneri'));
  assert.ok(!b.some((x) => x.id === 'i1'));
  assert.ok(!b.some((x) => x.id === 'i3'));
});

test('bugunBekleyen: yapılan işte çalışanın adı taşınır', () => {
  const b = bugunBekleyen([{ id: 'x', projeId: 'a', metin: 'video', durum: 'yapiliyor', calisan: 'Kanal Yöneticisi' }], [], projeler);
  assert.equal(b[0].calisan, 'Kanal Yöneticisi');
});

test('pcAcikMi: son 3 dakikada sinyal geldiyse açık', () => {
  const simdi = 10_000_000;
  assert.equal(pcAcikMi({ sonGorulmeMs: simdi - 60_000 }, simdi), true);
  assert.equal(pcAcikMi({ sonGorulmeMs: simdi - 4 * 60_000 }, simdi), false);
  assert.equal(pcAcikMi(null, simdi), false);
});

test('notOzet: uzun metin kesilir', () => {
  const s = notOzet('a'.repeat(1000));
  assert.equal(s.length, 141);
  assert.ok(s.endsWith('…'));
});

test('notOzet: ilk satırda keser, emoji bozulmaz', () => {
  assert.equal(notOzet('ilk\nikinci'), 'ilk…');
  assert.equal(notOzet('😀 kısa'), '😀 kısa');
  assert.equal(notOzet('  boşluklu  '), 'boşluklu');
});

test('sonrakiDurum döngüsü', () => {
  assert.equal(sonrakiDurum('acik'), 'yapiliyor');
  assert.equal(sonrakiDurum('yapiliyor'), 'bitti');
  assert.equal(sonrakiDurum('bitti'), 'acik');
});

test('projeOzeti: Genel Müdür en üstte, Mailer en altta', () => {
  const l = projeOzeti(varsayilanProjeler(), []).map((p) => p.id);
  assert.equal(l[0], 'gm');
  assert.equal(l.at(-1), 'mailer');
});

test('raporMaddeleri: satırları maddeye böler, boşları ve imleri atar', () => {
  assert.deepEqual(raporMaddeleri('✅ Bitti: X\n\n- ⏳ Devam: Y\n  • Z  '), ['✅ Bitti: X', '⏳ Devam: Y', 'Z']);
  assert.deepEqual(raporMaddeleri(undefined), []);
});

test('bekleyenSorular: ❓ satırlarını toplar, cevaplananı gizler', async () => {
  const { bekleyenSorular, cevapNotu } = await import('../js/model.js');
  const projeler = [
    { id: 'awkward', ad: 'Awkward History', sira: 3, rapor: '✅ iş bitti\n❓ Yedekteki 3 eski video kullanılsın mı', cevaplanan: [] },
    { id: 'wtiffy', ad: 'WTiffy', sira: 2, rapor: '❓ Kopya silinsin mi\n- ❓ Yeni konu onayı', cevaplanan: ['Kopya silinsin mi'] },
    { id: 'bpt', ad: 'BPT', sira: 1 },
  ];
  const l = bekleyenSorular(projeler);
  assert.deepEqual(l.map((s) => s.soru), ['Yeni konu onayı', 'Yedekteki 3 eski video kullanılsın mı']);
  assert.equal(l[1].projeId, 'awkward');
  assert.match(cevapNotu('S', 'Evet'), /Soru: S\nCevap: Evet/);
});

test('sonIslem: projenin en son biten işi, rapor istekleri hariç', () => {
  const t = (m) => ({ toMillis: () => m });
  const notlar = [
    { projeId: 'a', durum: 'bitti', metin: 'eski', sonuc: 'Eski iş', guncelleme: t(1) },
    { projeId: 'a', durum: 'bitti', metin: 'yeni', sonuc: 'Yeni iş', guncelleme: t(5) },
    { projeId: 'a', durum: 'bitti', metin: 'Durum raporu: x', sonuc: 'rapor', guncelleme: t(9) },
    { projeId: 'a', durum: 'acik', metin: 'açık', guncelleme: t(10) },
    { projeId: 'b', durum: 'bitti', metin: 'b', sonuc: 'B', guncelleme: t(20) },
  ];
  assert.equal(sonIslem(notlar, 'a').metin, 'Yeni iş');
  assert.equal(sonIslem(notlar, 'c'), null);
});
