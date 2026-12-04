import { projeOzeti, raporSatirlari, pcAcikMi, bekleyenSorular, renkGuvenli } from '../model.js';
import { h, tarihBasligi, zamanMetni } from '../ui.js';
import { ikon } from '../ikon.js';
import { topluDugmeHTML, terminalKapatHTML, kapatilabilirTerminaller, anaBagla, durumBilgisi, rozetHTML } from './ortak.js';
import { sorularHTML, sorularBagla } from './sorular.js';

function durumMetni(p) {
  const parca = [];
  if (p.yapiliyor) parca.push(`<span class="kadro-durum calisiyor"><span class="durum-nokta durum-yapiliyor"></span>${p.yapiliyor} yapılıyor</span>`);
  if (p.acik) parca.push(`<span class="kadro-durum">${p.acik} sırada</span>`);
  return parca.join('');
}

// Sade liste (Pano'da kullanılır).
export function projeListesi(d, gmDahil = false) {
  return `<ul class="kadro">${projeOzeti(d.projeler, d.notlar).filter((p) => gmDahil || p.id !== 'gm').map((p) => `
    <li>
      <a class="kadro-satir" href="#/proje/${h(p.id)}">
        <span class="kadro-ikon">${ikon(p.id)}</span>
        <span class="kadro-ad">${h(p.ad)}${p.ceo !== p.ad ? `<small>${h(p.ceo)}</small>` : ''}</span>
        <span class="kadro-sag">${durumMetni(p)}<span class="ok" aria-hidden="true">›</span></span>
      </a>
    </li>`).join('')}</ul>`;
}

// Kanal kartı: solda projenin renginde sinyal şeridi (çalışırken yanar), üstte durum, altında raporun ilk satırları.
// Kartın tamamı proje sayfasına gider; PC'de "Konuş" doğrudan o CEO'nun terminalini açar.
function kanalHTML(d, p) {
  const durum = durumBilgisi(d, p);
  const satirlar = raporSatirlari(p.rapor).filter((s) => s.tur !== 'soru').slice(0, p.id === 'gm' ? 2 : 3);
  const alt = [];
  if (p.yapiliyor) alt.push(`${p.yapiliyor} yapılıyor`);
  if (p.acik) alt.push(`${p.acik} sırada`);
  if (p.raporZaman) alt.push(`rapor ${zamanMetni(p.raporZaman)}`);
  return `
    <li class="kanal kanal-${durum.tur} ${p.id === 'gm' ? 'kanal-gm' : ''}" style="--renk:${renkGuvenli(p.renk)}">
      <a class="kanal-ana" href="#/proje/${h(p.id)}">
        <span class="kanal-ust">
          <span class="kanal-ikon">${ikon(p.id)}</span>
          <span class="kanal-ad"><strong>${h(p.ad)}</strong>${p.ceo !== p.ad ? `<small>${h(p.ceo)}</small>` : ''}</span>
          ${rozetHTML(durum)}
        </span>
        ${satirlar.length
          ? `<ul class="kanal-rapor">${satirlar.map((s) => `<li class="rm rm-${s.tur}"><i aria-hidden="true"></i><span>${h(s.metin)}</span></li>`).join('')}</ul>`
          : '<p class="kanal-bos">Henüz rapor yok.</p>'}
        <span class="kanal-alt">${h(alt.join(' · '))}</span>
      </a>
      <a class="kanal-konus pc-yalniz" href="merkez://ceo/${h(p.id)}" title="${h(p.ceo)} ile yeni terminalde konuş">${ikon('sohbet')}<span>Konuş</span></a>
    </li>`;
}

// Üstteki özet: şu an kaç iş dönüyor, kaç soru ve not bekliyor.
function ozetHTML(d) {
  const pc = pcAcikMi(d.pc);
  const calisan = kapatilabilirTerminaller(d).filter((t) => !t.bitti).length;
  const soru = bekleyenSorular(d.projeler, d.notlar).length;
  const sirada = d.notlar.filter((n) => n.durum === 'acik').length;
  const hucre = (n, ad, sinif = '') => `<div class="ozet-hucre ${n ? sinif : ''}"><strong>${n}</strong><span>${ad}</span></div>`;
  return `
    <div class="ozet" role="group" aria-label="Genel durum">
      ${hucre(pc ? calisan : '–', 'çalışan terminal', 'yanar')}
      ${hucre(soru, 'sana soru', 'uyari')}
      ${hucre(sirada, 'not sırada')}
    </div>`;
}

export function selamSatiri() {
  const { gun, tarih, selam } = tarihBasligi();
  return `<p class="selam-satiri">${h(selam)}. ${h(gun)}, ${h(tarih)}</p>`;
}

function html(d) {
  const projeler = projeOzeti(d.projeler, d.notlar);
  const terminaller = terminalKapatHTML(d);
  const yan = `${sorularHTML(d)}${terminaller ? `<section class="yan-blok"><h2 class="yan-baslik">PC'de açık terminaller</h2>${terminaller}</section>` : ''}${topluDugmeHTML(d)}`;
  return `
    <div class="ana ${yan.trim() ? '' : 'ana-tek'}">
      <section class="ana-sol">
        <div class="ana-bas">${selamSatiri()}${ozetHTML(d)}</div>
        <ul class="kanallar">${projeler.map((p) => kanalHTML(d, p)).join('')}</ul>
      </section>
      ${yan.trim() ? `<aside class="ana-sag">${yan}</aside>` : ''}
    </div>`;
}

export const projelerEkrani = { html, bagla: (d) => { anaBagla(d); sorularBagla(d); } };
