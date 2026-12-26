import test from 'node:test'; import assert from 'node:assert/strict'; import { tazeleyici } from '../js/baglanti.js';
test('bağlantı: donunca yeniden kurar, sağlamken ve arka planda dokunmaz', async () => {
  let t = 1e6, teyit = t, gor = true; const l = [], f = tazeleyici({ kes: async () => l.push('kes'), bagla: async () => l.push('bağla'), teyit: () => teyit, gorunur: () => gor, simdi: () => t });
  t += 60000; assert.equal(await f(), false); assert.equal(await f(true), true); assert.deepEqual(l, ['kes', 'bağla']);
  assert.equal(await f(true), false); t += 40000; gor = false; assert.equal(await f(), false); gor = true; assert.equal(await f(), true);
});
test('bağlantı: kesme takılsa da hata verse de yeniden bağlanır', async () => {
  for (const kes of [() => new Promise(() => {}), async () => { throw new Error('x'); }, () => { throw new Error('y'); }]) { let n = 0; const f = tazeleyici({ kes, bagla: () => { n++; }, teyit: () => 0, gorunur: () => true, sinir: 20 }); await f(); assert.equal(n, 1); }
});
