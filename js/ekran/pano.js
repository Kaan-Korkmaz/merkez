import { bugunBekleyen } from '../model.js';
import { h } from '../ui.js';
import { projeListesi } from './projeler.js';

const ISARET = { yapiliyor: 'Yapılıyor', acik: 'Bekliyor', oneri: 'Öneri' };

export function panoHTML(d) {
  const liste = bugunBekleyen(d.notlar, d.ileride, d.projeler);
  const renk = Object.fromEntries(d.projeler.map((p) => [p.id, p.renk]));
  const satirlar = liste.length
    ? liste.map((x) => `
      <a class="bekleyen bekleyen-${x.tur}" href="${x.projeId ? `#/proje/${h(x.projeId)}` : '#/ileride'}"
         style="--p:${h(renk[x.projeId] ?? 'var(--pirinc)')}">
        <span class="bekleyen-tur">${ISARET[x.tur]}</span>
        <span class="bekleyen-baslik">${h(x.baslik)}</span>
      </a>`).join('')
    : `<p class="bos">Her şey yolunda. Bir projeye not ekleyerek başlayabilirsin.</p>`;

  return `
    <section class="blok" aria-labelledby="b-bugun">
      <h2 id="b-bugun" class="blok-baslik">Bugün ne bekliyor</h2>
      <div class="bekleyenler">${satirlar}</div>
    </section>
    <section class="blok" aria-labelledby="b-proje">
      <h2 id="b-proje" class="blok-baslik">Projeler</h2>
      ${projeListesi(d)}
    </section>`;
}
