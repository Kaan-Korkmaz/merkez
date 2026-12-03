import { projeOzeti, notOzet } from '../model.js';
import { h, tarihBasligi } from '../ui.js';
import { ikon } from '../ikon.js';
import { topluDugmeHTML, terminalKapatHTML, anaBagla } from './ortak.js';
import { sorularHTML, sorularBagla } from './sorular.js';

function durumMetni(p) {
  const parca = [];
  if (p.yapiliyor) parca.push(`<span class="kadro-durum calisiyor"><span class="durum-nokta durum-yapiliyor"></span>${p.yapiliyor} yapılıyor</span>`);
  if (p.acik) parca.push(`<span class="kadro-durum">${p.acik} sırada</span>`);
  return parca.join('');
}

// Genel Müdür ayrı tutulur (ana masa kartı); liste diğer projeler, Mailer en altta.
export function projeListesi(d, gmDahil = false) {
  return `<ul class="kadro">${projeOzeti(d.projeler, d.notlar).filter((p) => gmDahil || p.id !== 'gm').map((p) => `
    <li>
      <a class="kadro-satir" href="#/proje/${h(p.id)}">
        <span class="kadro-ikon">${ikon(p.id)}</span>
        <span class="kadro-ad">${h(p.ad)}${p.rapor ? `<small class="kadro-rapor">${h(notOzet(p.rapor, 70))}</small>` : p.ceo !== p.ad ? `<small>${h(p.ceo)}</small>` : ''}</span>
        <span class="kadro-sag">${durumMetni(p)}<span class="ok" aria-hidden="true">›</span></span>
      </a>
    </li>`).join('')}</ul>`;
}

export function gmKarti(d) {
  const gm = projeOzeti(d.projeler, d.notlar).find((p) => p.id === 'gm');
  if (!gm) return '';
  return `
    <a class="gm-kart" href="#/proje/gm">
      <span class="gm-ikon">${ikon('gm')}</span>
      <span class="gm-yazi">
        <small>Ana masa</small>
        <strong>Genel Müdür</strong>
        <span class="gm-durum">${durumMetni(gm) || '<span class="kadro-durum">Bekleyen iş yok</span>'}</span>
      </span>
      <span class="ok" aria-hidden="true">›</span>
    </a>`;
}

export function selamSatiri() {
  const { gun, tarih, selam } = tarihBasligi();
  return `<p class="selam-satiri">${h(selam)} · ${h(gun)}, ${h(tarih)}</p>`;
}

function html(d) {
  return `
    <section class="blok ana-ust">
      ${selamSatiri()}
      ${sorularHTML(d)}
      ${gmKarti(d)}
      ${terminalKapatHTML(d)}
      ${topluDugmeHTML(d)}
    </section>
    <section class="blok"><h2 class="blok-baslik">Projeler</h2>${projeListesi(d)}</section>`;
}

export const projelerEkrani = { html, bagla: (d) => { anaBagla(d); sorularBagla(d); } };
