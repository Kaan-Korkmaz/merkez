// Pano: "kim ne yapıyor, ne bitti" akışı. Her kartın başında kim (CEO · proje), altında hangi iş ve sonucu.
// Sağda senden beklenenler: sorular, açık terminaller, sıradaki işler, Genel Müdür önerileri.
import { projeOzeti, notOzet, renkGuvenli } from '../model.js';
import { h, tarihBasligi, zamanMetni } from '../ui.js';
import { ikon } from '../ikon.js';
import { RAPOR_ISTEGI } from '../veri.js';
import { topluDugmeHTML, terminalKapatHTML, anaBagla } from './ortak.js';
import { sorularHTML, sorularBagla } from './sorular.js';

const GUN = 24 * 3600000;
const ms = (t) => t?.toMillis?.() ?? (typeof t === 'number' ? t : 0);

// Son 24 saatte bitenler; hiç yoksa en son 3 iş (pano boş kalmasın). Rapor istekleri hariç.
export function panoBitenler(notlar, simdiMs = Date.now()) {
  const biten = notlar.filter((n) => n.durum === 'bitti' && !String(n.metin ?? '').startsWith('Durum raporu:'))
    .sort((a, b) => ms(b.guncelleme) - ms(a.guncelleme));
  const bugun = biten.filter((n) => simdiMs - ms(n.guncelleme) < GUN).slice(0, 10);
  return bugun.length ? { baslik: 'Son 24 saatte bitenler', liste: bugun } : { baslik: 'En son bitenler', liste: biten.slice(0, 3) };
}

function kartHTML(n, p, tur) {
  const kim = !p ? 'Bilinmeyen proje' : p.ceo === p.ad ? p.ad : `${n.calisan || p.ceo} · ${p.ad}`;
  return `
    <li class="akis akis-${tur}" style="--renk:${renkGuvenli(p?.renk)}">
      <a href="#/proje/${h(n.projeId)}">
        <span class="akis-bas">
          <span class="akis-ikon">${ikon(n.projeId)}</span>
          <strong>${h(kim)}</strong>
          <span class="akis-zaman">${tur === 'yapiliyor' ? '<span class="durum-nokta durum-yapiliyor"></span>çalışıyor' : h(zamanMetni(n.guncelleme))}</span>
        </span>
        <span class="akis-is">${h(notOzet(n.metin, 150))}</span>
        ${tur === 'bitti' && n.sonuc ? `<span class="akis-sonuc">${h(n.sonuc)}</span>` : ''}
      </a>
    </li>`;
}

function html(d) {
  const proje = Object.fromEntries(d.projeler.map((p) => [p.id, p]));
  const isler = d.notlar.filter((n) => n.metin !== RAPOR_ISTEGI);
  const yapilan = isler.filter((n) => n.durum === 'yapiliyor');
  const biten = panoBitenler(d.notlar);
  const sirada = projeOzeti(d.projeler, isler).filter((p) => p.acik > 0);
  const oneriler = d.ileride.filter((x) => x.kaynak === 'gm' && x.durum === 'acik');
  const terminaller = terminalKapatHTML(d);
  const { gun, tarih, selam } = tarihBasligi();

  const yan = `
    ${sorularHTML(d)}
    ${terminaller ? `<section class="yan-blok"><h2 class="yan-baslik">PC'de açık terminaller</h2>${terminaller}</section>` : ''}
    ${sirada.length ? `
    <section class="yan-blok">
      <h2 class="yan-baslik">Sırada bekleyen işler</h2>
      <ul class="sira">${sirada.map((p) => `
        <li><a href="#/proje/${h(p.id)}" style="--renk:${renkGuvenli(p.renk)}">
          <i aria-hidden="true"></i><span>${h(p.ad)}</span><strong>${p.acik}</strong><span class="ok" aria-hidden="true">›</span>
        </a></li>`).join('')}
      </ul>
      ${topluDugmeHTML(d)}
    </section>` : ''}
    ${oneriler.length ? `
    <section class="yan-blok">
      <h2 class="yan-baslik">Genel Müdür'ün önerileri</h2>
      <ul class="sira">${oneriler.slice(0, 5).map((x) => `
        <li><a href="#/ileride" style="--renk:var(--soluk)"><i aria-hidden="true"></i><span>${h(notOzet(x.metin, 90))}</span><span class="ok" aria-hidden="true">›</span></a></li>`).join('')}
      </ul>
    </section>` : ''}`;

  return `
    <div class="ana ${yan.trim() ? '' : 'ana-tek'}">
      <section class="ana-sol">
        <div class="ana-bas pano-tarih"><span class="selam">${h(selam)}, ${h(gun)}</span><span class="gun">${h(tarih)}</span></div>
        <div class="kanallar pano-akis">
          <section>
            <h2 class="akis-baslik"><span class="durum-nokta durum-yapiliyor"></span>Şu an yapılıyor<span class="sayi">${yapilan.length}</span></h2>
            ${yapilan.length ? `<ul class="akislar">${yapilan.map((n) => kartHTML(n, proje[n.projeId], 'yapiliyor')).join('')}</ul>`
              : '<p class="bos">Şu an çalışan iş yok.</p>'}
          </section>
          <section>
            <h2 class="akis-baslik">${biten.baslik}<span class="sayi">${biten.liste.length}</span></h2>
            ${biten.liste.length ? `<ul class="akislar">${biten.liste.map((n) => kartHTML(n, proje[n.projeId], 'bitti')).join('')}</ul>`
              : '<p class="bos">Henüz biten iş yok. Bir projeye iş yazıp Başlat\'a bas.</p>'}
          </section>
        </div>
      </section>
      ${yan.trim() ? `<aside class="ana-sag">${yan}</aside>` : ''}
    </div>`;
}

export const panoEkrani = { html, bagla: (d) => { anaBagla(d); sorularBagla(d); } };
