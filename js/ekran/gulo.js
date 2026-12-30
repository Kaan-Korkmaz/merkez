// Gülo sekmesi (Kaan 2026-12-30): proje 2. PC'de durur, dosyaları orada kalır. Terminali yalnız o bilgisayarda açılır.
import { pcListesi } from '../model.js';
import { ikon } from '../ikon.js';
import { $ } from '../ui.js';

export const guloSayfa = (burada) => `<div class="kay" data-sayfa="gulo"><section class="gulo"><span class="simge">${ikon('gulo')}</span><h2>Gülo</h2>
  ${burada ? `<a class="gulo-ac" href="merkez-gulo://ac">${ikon('terminal')}Terminalde aç</a><p>Dosyaları bu bilgisayarın masaüstündeki Gülo klasöründe durur.</p>` : '<p>Bu proje 2. PC\'de duruyor, terminali orada açılır.</p><p id="gulo-pc"></p>'}
  <p>Öbür bilgisayara dosya geçirmek için Ortak klasörüne at.</p></section></div>`;
export function guloCiz(pc) {
  const e = $('#gulo-pc'); if (!e) return;
  const m = `2. PC şu an ${pcListesi(pc)[1].yazi}.`; if (e.textContent !== m) e.textContent = m;
}
