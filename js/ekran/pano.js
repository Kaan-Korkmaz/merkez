import { bugunBekleyen, bekleyenSorular } from '../model.js';
import { h, tarihBasligi } from '../ui.js';
import { ikon } from '../ikon.js';
import { projeListesi } from './projeler.js';
import { topluDugmeHTML, terminallerBlokHTML, anaBagla } from './ortak.js';
import { sorularHTML, sorularBagla } from './sorular.js';

const BOLUM = [
  ['yapiliyor', 'Şu an yapılıyor', 'Genel Müdür ya da bir CEO bu işin üzerinde.'],
  ['acik', 'Sırada', 'Yazdığın işler; Başlat ya da “Tüm notları işleme al” bekliyor.'],
  ['oneri', 'Öneriler', 'Genel Müdür\'ün sonra bakılsın dediği şeyler.'],
];

function html(d) {
  const liste = bugunBekleyen(d.notlar, d.ileride, d.projeler);
  const ad = Object.fromEntries(d.projeler.map((p) => [p.id, p.ad]));
  const bolumler = BOLUM.map(([tur, baslik, aciklama]) => {
    const l = liste.filter((x) => x.tur === tur);
    if (!l.length) return '';
    return `
      <div class="bolum bolum-${tur}">
        <h3 class="bolum-baslik"><span class="durum-nokta durum-${tur}"></span>${baslik}<span class="sayi">${l.length}</span></h3>
        <p class="bolum-aciklama">${aciklama}</p>
        <ul class="satirlar">${l.map((x) => `
          <li><a class="satir" href="${x.projeId ? `#/proje/${h(x.projeId)}` : '#/ileride'}">
            <span class="satir-metin">${h(x.baslik)}</span>
            ${x.projeId && tur !== 'acik' ? `<span class="satir-etiket">${h(ad[x.projeId] ?? '')}${x.calisan ? ` · ${h(x.calisan)}` : ''}</span>` : ''}
            ${tur === 'oneri' ? ikon('oneri', 'satir-ikon') : ''}
          </a></li>`).join('')}
        </ul>
      </div>`;
  }).join('');

  const { gun, tarih, selam } = tarihBasligi();
  return `
    <div class="pano">
    <div class="pano-tarih"><span class="selam">${h(selam)}, ${h(gun)}</span><span class="gun">${h(tarih)}</span></div>
    ${terminallerBlokHTML(d)}
    ${bekleyenSorular(d.projeler, d.notlar).length ? `<section class="blok">${sorularHTML(d)}</section>` : ''}
    <section class="blok" aria-labelledby="b-bugun">
      <h2 id="b-bugun" class="blok-baslik">Bugün ne bekliyor</h2>
      ${bolumler || '<p class="bos">Bekleyen bir şey yok. Bir projeye not yazarak başlayabilirsin.</p>'}
    </section>
    <section class="blok" aria-labelledby="b-proje">
      <h2 id="b-proje" class="blok-baslik">Projeler</h2>
      ${projeListesi(d, true)}
      ${topluDugmeHTML(d)}
    </section>
    </div>`;
}

export const panoEkrani = { html, bagla: (d) => { anaBagla(d); sorularBagla(d); } };
