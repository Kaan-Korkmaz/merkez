import { projeOzeti, notOzet } from '../model.js';
import { h } from '../ui.js';
import { ikon } from '../ikon.js';

function durumMetni(p) {
  const parca = [];
  if (p.yapiliyor) parca.push(`<span class="kadro-durum calisiyor"><span class="durum-nokta durum-yapiliyor"></span>${p.yapiliyor} yapılıyor</span>`);
  if (p.acik) parca.push(`<span class="kadro-durum">${p.acik} sırada</span>`);
  return parca.join('');
}

export function projeListesi(d) {
  return `<ul class="kadro">${projeOzeti(d.projeler, d.notlar).map((p) => `
    <li>
      <a class="kadro-satir" href="#/proje/${h(p.id)}">
        <span class="kadro-ikon">${ikon(p.id)}</span>
        <span class="kadro-ad">${h(p.ad)}${p.rapor ? `<small class="kadro-rapor">${h(notOzet(p.rapor, 70))}</small>` : p.ceo !== p.ad ? `<small>${h(p.ceo)}</small>` : ''}</span>
        <span class="kadro-sag">${durumMetni(p)}<span class="ok" aria-hidden="true">›</span></span>
      </a>
    </li>`).join('')}</ul>`;
}

export function projelerHTML(d) {
  return `<section class="blok"><h2 class="blok-baslik">Tüm projeler</h2>${projeListesi(d)}</section>`;
}
