import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  varsayilanProjeler, projeOzeti, bugunBekleyen, notOzet, sonrakiDurum, pcAcikMi, pcDurumu, pcListesi, raporMaddeleri, sonIslem,
} from '../js/model.js';

const D = 'C:\\Users\\xxx\\Desktop\\';

test('varsayilanProjeler: 15 sabit kimlikli proje, gm en sonda', () => {
  const p = varsayilanProjeler();
  assert.deepEqual(p.map((x) => x.id),
    ['korkmazgider', 'bpt', 'wtiffy', 'awkward', 'eticaret', 'mailer', 'oyun', 'apptech', 'sistem', 'sekreter', 'molam', 'fikirbulucu', 'videoeditor', 'acomediax', 'gm']);
  assert.equal(new Set(p.map((x) => x.id)).size, 15);
  assert.equal(p.at(-1).id, 'gm');
  assert.ok(p.every((x, i) => x.sira === i));
});

test('varsayilanProjeler: CEO adları', () => {
  const ceo = Object.fromEntries(varsayilanProjeler().map((x) => [x.id, x.ceo]));
  assert.deepEqual(ceo, {
    korkmazgider: 'Finansçı', bpt: 'Kişisel Trainer', wtiffy: 'Kanal Yöneticisi',
    awkward: 'Kanal Yöneticisi', eticaret: 'E-ticaret Müdürü', mailer: 'Mailer Sorumlusu',
    oyun: 'Oyun Stüdyosu', apptech: 'Video Editörü', sistem:'Sistem Yöneticisi', sekreter: 'Sekreter', molam: 'SabırSayar Sorumlusu', fikirbulucu: 'Fikir Ortağı', videoeditor: 'Video Editörü', acomediax: 'Müşteri Sorumlusu', gm: 'Genel Müdür',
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
  assert.ok(yol.apptech.includes(D + 'apptech'));
  assert.ok(yol.apptech.includes(D + 'apptech\\ham'));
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

test('bekleyenSorular: takılıp açık bırakılan işin sorusu da çıkar (sıradaki ve sorusuz notlar çıkmaz)', async () => {
  const { bekleyenSorular, soruEki } = await import('../js/model.js');
  const projeler = [{ id: 'bpt', ad: 'BPT', sira: 1 }];
  const notlar = [
    { id: 'a', projeId: 'bpt', durum: 'acik', metin: 'Kalori hedefini düzelt', sonuc: 'Hedef 1500 mü olsun? Evet: 1500 yaparım · Hayır: 1800 kalır' },
    { id: 'b', projeId: 'bpt', durum: 'acik', metin: 'Sorusuz not', sonuc: null },
    { id: 'c', projeId: 'bpt', durum: 'acik', kuyruk: true, metin: 'Cevaplandı, sırada', sonuc: 'eski soru' },
    { id: 'd', projeId: 'bpt', durum: 'bitti', metin: 'Bitti', sonuc: 'yapıldı' },
  ];
  const l = bekleyenSorular(projeler, notlar);
  assert.equal(l.length, 1);
  assert.deepEqual({ notId: l[0].notId, projeId: l[0].projeId, is: l[0].is }, { notId: 'a', projeId: 'bpt', is: 'Kalori hedefini düzelt' });
  assert.ok(soruEki('S?', 'Evet').includes('S?') && soruEki('S?', 'Evet').includes('Evet'));
});

test('raporSatirlari: işaret türe çevrilir, işaretsiz satır düz kalır', async () => {
  const { raporSatirlari } = await import('../js/model.js');
  assert.deepEqual(raporSatirlari('✅ 14 video yüklendi\n⚠️ 5 kapak eksik\n- ➡️ Sıradaki konu\nDüz satır'), [
    { tur: 'bitti', metin: '14 video yüklendi' }, { tur: 'eksik', metin: '5 kapak eksik' },
    { tur: 'sirada', metin: 'Sıradaki konu' }, { tur: 'duz', metin: 'Düz satır' },
  ]);
});

test('projeDurumu: çalışan terminal > soru > yapılıyor > sırada > boşta', async () => {
  const { projeDurumu } = await import('../js/model.js');
  const p = { id: 'bpt', acik: 2, kuyrukta: 0, yapiliyor: 1 };
  assert.equal(projeDurumu(p, [{ projeId: 'bpt', bitti: false }], 1).tur, 'calisiyor');
  assert.equal(projeDurumu(p, [{ projeId: 'bpt', bitti: true }], 1).tur, 'soru');
  assert.equal(projeDurumu(p, [], 0).tur, 'suruyor');
  assert.equal(projeDurumu({ ...p, yapiliyor: 0 }, [], 0).etiket, '2 not bekliyor');
  assert.equal(projeDurumu({ id: 'x', acik: 0, kuyrukta: 0, yapiliyor: 0 }).tur, 'bosta');
});

test('bitenIsler: en yeni önce, rapor istekleri hariç', async () => {
  const { bitenIsler } = await import('../js/model.js');
  const l = bitenIsler([
    { id: 'a', projeId: 'p', durum: 'bitti', metin: 'A', guncelleme: 10 },
    { id: 'b', projeId: 'p', durum: 'bitti', metin: 'B', guncelleme: 30 },
    { id: 'c', projeId: 'p', durum: 'bitti', metin: 'Durum raporu: x', guncelleme: 40 },
    { id: 'd', projeId: 'p', durum: 'acik', metin: 'D', guncelleme: 50 },
  ], 'p');
  assert.deepEqual(l.map((n) => n.id), ['b', 'a']);
});

test('sonucParcala: tek kalıp Yapıldı / Kaldı / Çıktı satırlarına ayrılır; etiketsiz eski sonuç tek Yapıldı olur', async () => {
  const { sonucParcala } = await import('../js/model.js');
  assert.deepEqual(sonucParcala('Yapıldı: 3 video yüklendi · Kaldı: Moon kapağı kota bekliyor · Çıktı: Desktop\whatif'), [
    { tur: 'yapildi', metin: '3 video yüklendi' }, { tur: 'kaldi', metin: 'Moon kapağı kota bekliyor' }, { tur: 'cikti', metin: 'Desktop\whatif' }]);
  assert.deepEqual(sonucParcala('Yapıldı: kapak eklendi · Kaldı: yok'), [{ tur: 'yapildi', metin: 'kapak eklendi' }]);
  assert.deepEqual(sonucParcala('yapıldı: a\nçıktı: b'), [{ tur: 'yapildi', metin: 'a' }, { tur: 'cikti', metin: 'b' }]);
  assert.deepEqual(sonucParcala('Kalori hedefi düzeltildi. Geriye iş kaldı: yok'), [{ tur: 'yapildi', metin: 'Kalori hedefi düzeltildi. Geriye iş kaldı: yok' }]);
  assert.deepEqual(sonucParcala(null), []);
});

test('soruParcala ve kimMetni: soru ile Evet/Hayır sonucu ayrılır; kartın başı "CEO · proje"', async () => {
  const { soruParcala, kimMetni, bekleyenSorular } = await import('../js/model.js');
  assert.deepEqual(soruParcala('Hedef 1500 mü olsun? Evet: 1500 yaparım · Hayır: 1800 kalır'),
    { soru: 'Hedef 1500 mü olsun?', evet: '1500 yaparım', hayir: '1800 kalır' });
  assert.deepEqual(soruParcala('Sıradaki konu onayı'), { soru: 'Sıradaki konu onayı', evet: null, hayir: null });
  assert.equal(kimMetni({ ad: 'BPT', ceo: 'Kişisel Trainer' }), 'Kişisel Trainer · BPT');
  assert.equal(kimMetni({ ad: 'Genel Müdür', ceo: 'Genel Müdür' }), 'Genel Müdür');
  assert.equal(kimMetni(null), 'Bilinmeyen proje');
  const l = bekleyenSorular([{ id: 'bpt', ad: 'BPT', ceo: 'Kişisel Trainer', sira: 1, rapor: '❓ Konu onayı' }]);
  assert.equal(l[0].kim, 'Kişisel Trainer · BPT');
});

test('sonBitenCumle: son biten işin Yapıldı kısmı tek cümle', async () => {
  const { sonBitenCumle } = await import('../js/model.js');
  const t = (m) => ({ toMillis: () => m });
  const notlar = [
    { projeId: 'a', durum: 'bitti', metin: 'eski', sonuc: 'Yapıldı: eski iş', guncelleme: t(1) },
    { projeId: 'a', durum: 'bitti', metin: 'yeni', sonuc: 'Yapıldı: 3 video yüklendi · Kaldı: kapak · Çıktı: Desktop\\x', guncelleme: t(5) },
    { projeId: 'b', durum: 'bitti', metin: 'logoyu düzelt', sonuc: null, guncelleme: t(2) },
  ];
  assert.equal(sonBitenCumle(notlar, 'a').cumle, '3 video yüklendi.');
  assert.equal(sonBitenCumle(notlar, 'b').cumle, 'Logoyu düzelt.');
  assert.equal(sonBitenCumle(notlar, 'c'), null);
});

test('sohbet sırası: GM ve Sekreter üstte, sonra son konuşulan, sonra proje sırası', async () => {
  const { sohbetSirasi } = await import('../js/model.js');
  const p = [{ id: 'a', sira: 0 }, { id: 'b', sira: 1 }, { id: 'c', sira: 2 }, { id: 'sekreter', sira: 9 }, { id: 'gm', sira: 10 }];
  assert.deepEqual(sohbetSirasi(p, { c: { sonZaman: 5 }, b: { sonZaman: 9 }, sekreter: { sonZaman: 99 } }).map((x) => x.id), ['gm', 'sekreter', 'b', 'c', 'a']);
});
test('okunmadı: yalnız CEO sonradan yazdıysa', async () => {
  const { okunmadi } = await import('../js/model.js');
  assert.equal(okunmadi({ sonKim: 'ceo', sonZaman: 5, okundu: 4 }), true);
  assert.equal(okunmadi({ sonKim: 'ceo', sonZaman: 5, okundu: 5 }), false);
  assert.equal(okunmadi({ sonKim: 'ben', sonZaman: 5 }), false);
  assert.equal(okunmadi(undefined), false);
});
test('mesaj biçimi güvenli', async () => {
  const { mesajHTML } = await import('../js/model.js');
  assert.equal(mesajHTML('<img onerror=x> **kalın**'), '&lt;img onerror=x&gt; <b>kalın</b>');
  assert.equal(mesajHTML('- bir'), '• bir');
  assert.match(mesajHTML('bak https://a.com/x.'), /href="https:\/\/a\.com\/x"/);
  assert.ok(!mesajHTML('https://a.com/"onmouseover=x').includes('"onmouseover'));
});

test('pcDurumu: sunucudan taze haber yoksa kapalı denmez', () => {
  const s = 100_000_000, dk = 60_000, d = (g, t) => pcDurumu({ sonGorulmeMs: s - g * dk, teyitMs: t == null ? 0 : s - t * dk }, s);
  assert.deepEqual([d(1, 1), d(10, 0), d(10, null), d(10, 10), d(10, 8), pcDurumu(null, s)], ['acik', 'kapali', 'baglaniyor', 'baglaniyor', 'baglaniyor', 'baglaniyor']);
});

test('terminalin kapanmasına kalan süre', async () => {
  const { kalanMetni } = await import('../js/model.js'), n = 1e12;
  assert.equal(kalanMetni({ kapanacak: n + 53.2 * 60000 }, n), 'Terminalin kapanmasına 54 dk kaldı');
  assert.equal(kalanMetni({ kapanacak: n - 1 }, n), 'Terminal kapanıyor');
  assert.equal(kalanMetni({ kapanacak: null }, n), '');
  assert.match(kalanMetni({ kapanacak: null, terminalIs: 1 }, n), /kapanmaz/);
});
test('ana sayfada aktif proje: çalışan ya da son 1 saatte konuşulan; Bitti denince yeniden yazılana kadar gelmez', async () => {
  const { aktifMi, calisiyorMu, AKTIF_MS } = await import('../js/model.js');
  const n = 1e12, pc = { sonGorulmeMs: n, teyitMs: n, terminaller: [{ projeId: 'b', bitti: false }, { projeId: 'c', bitti: true }] };
  assert.equal(aktifMi({ sonZaman: n - 1000 }, false, n), true);
  assert.equal(aktifMi({ sonZaman: n - AKTIF_MS - 1 }, false, n), false);
  assert.equal(aktifMi({ sonZaman: n - AKTIF_MS - 1 }, true, n), true);
  assert.equal(aktifMi(undefined, false, n), false);
  assert.equal(aktifMi({ sonZaman: n, benZaman: n - 50, anaKapat: n - 20 }, true, n), false);
  assert.equal(aktifMi({ sonZaman: n, benZaman: n - 10, anaKapat: n - 20 }, false, n), true);
  assert.equal(calisiyorMu('a', { calisiyor: true }, pc, n), true);
  assert.equal(calisiyorMu('a', { calisiyor: false, arkada: 1 }, pc, n), true);
  assert.equal(calisiyorMu('b', undefined, pc, n), true);
  assert.equal(calisiyorMu('c', {}, pc, n), false);
  assert.equal(calisiyorMu('a', { calisiyor: true }, { sonGorulmeMs: n - 1e6, teyitMs: n }, n), false);
});

test('pcListesi: Main PC ve 2. PC', () => {
  const t = 1e9, pc = (pc2, yas = 0) => ({ sonGorulmeMs: t - yas, teyitMs: t, pc2 });
  const iki = (p) => pcListesi(p, t).map((x) => x.yazi);
  assert.deepEqual(iki(pc(null)), ['açık', 'kurulmadı']);
  assert.deepEqual(iki(pc({ acik: true })), ['açık', 'açık']);
  assert.deepEqual(iki(pc({ acik: true, calisiyor: true })), ['açık', 'edit yapıyor']);
  assert.deepEqual(iki(pc({ acik: false, calisiyor: true })), ['açık', 'kapalı']);
  assert.deepEqual(iki(pc({ acik: true }, 10 * 60000)), ['kapalı', 'bilinmiyor']);
  assert.deepEqual(iki(null), ['bağlanıyor', 'kurulmadı']);
});
