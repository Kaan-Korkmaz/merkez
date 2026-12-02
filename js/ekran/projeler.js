import { projeOzeti } from '../model.js';
import { h } from '../ui.js';

function rozet(p) {
  const parca = [];
  if (p.yapiliyor) parca.push(`<span class="rozet rozet-calisiyor">${p.yapiliyor} yapılıyor</span>`);
  if (p.acik) parca.push(`<span class="rozet">${p.acik} not</span>`);
  return parca.join('');
}

export function projeListesi(d) {
  return `<ul class="kadro">${projeOzeti(d.projeler, d.notlar).map((p) => `
    <li>
      <a class="kadro-satir" href="#/proje/${h(p.id)}" style="--p:${h(p.renk)}">
        <span class="kadro-ikon" aria-hidden="true">${h(p.ikon)}</span>
        <span class="kadro-ad">${h(p.ad)}${p.ceo !== p.ad ? `<small>${h(p.ceo)}</small>` : ""}</span>
        <span class="kadro-rozet">${rozet(p)}</span>
      </a>
    </li>`).join('')}</ul>`;
}

export function projelerHTML(d) {
  return `<section class="blok"><h2 class="blok-baslik">Tüm projeler</h2>${projeListesi(d)}</section>`;
}
