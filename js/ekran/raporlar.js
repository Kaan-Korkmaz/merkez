import { projeOzeti, pcAcikMi } from '../model.js';
import { raporIste, RAPOR_ISTEGI } from '../veri.js';
import { $, $$, h, toast, zamanMetni } from '../ui.js';
import { ikon } from '../ikon.js';
import { pcKapaliUyar, raporHTML, sonIslemHTML, anlikHTML, anlikBagla } from './ortak.js';

// Tüm CEO durum raporları, proje proje. Rapor yoksa "Durum sor".
function kart(d, p, bekliyor) {
  return `
    <article class="rapor-kart" data-id="${h(p.id)}">
      <a class="rapor-kart-bas" href="#/proje/${h(p.id)}">
        <span class="kadro-ikon">${ikon(p.id)}</span>
        <span class="kadro-ad">${h(p.ad)}${p.ceo !== p.ad ? `<small>${h(p.ceo)}</small>` : ''}</span>
        <span class="not-zaman">${p.raporZaman ? h(zamanMetni(p.raporZaman)) : ''}</span>
      </a>
      ${p.rapor ? `${raporHTML(p.rapor)}` : '<p class="bos">Henüz rapor yok.</p>'}
      ${sonIslemHTML(d, p.id)}
      ${anlikHTML(p)}
      ${bekliyor
        ? `<p class="not-calisan">${h(p.ceo)} raporu hazırlıyor…</p>`
        : `<button type="button" class="btn-ikincil" data-is="rapor-iste">${p.rapor ? 'Raporu güncelle' : 'Durum sor'}</button>`}
    </article>`;
}

function html(d) {
  const bekleyen = new Set(d.notlar.filter((n) => n.durum !== 'bitti' && n.metin === RAPOR_ISTEGI).map((n) => n.projeId));
  const ms = (p) => p.raporZaman?.toMillis?.() ?? 0;
  const liste = projeOzeti(d.projeler, d.notlar).sort((a, b) => ms(b) - ms(a));
  return `
    <section class="proje-bas">
      <div>
        <h1 class="proje-ad">Raporlar</h1>
        <p class="proje-ceo">Her CEO projesinin durumunu buraya yazar. Tek CEO'dan istemek için kartındaki düğmeye bas.</p>
      </div>
    </section>
    <section class="blok">
      <button type="button" class="toplu-dugme ${pcAcikMi(d.pc) ? '' : 'pasif'}" data-is="anlik-hepsi">
        ${ikon('terminal')}<span><strong>Hepsi ne durumda?</strong><small>CEO'ları beklemeden, birkaç saniyede kısa durum</small></span>
      </button>
      <button type="button" class="toplu-dugme ${pcAcikMi(d.pc) ? '' : 'pasif'}" data-is="tum-rapor">
        ${ikon('hepsi')}<span><strong>Tüm raporları iste</strong><small>Her CEO sırayla raporunu yazar</small></span>
      </button>
    </section>
    <section class="blok raporlar">${liste.map((p) => kart(d, p, bekleyen.has(p.id))).join('')}</section>`;
}

function bagla(d) {
  anlikBagla(d);
  const tum = $('[data-is=tum-rapor]');
  if (tum) tum.onclick = async () => {
    if (!pcAcikMi(d.pc)) { pcKapaliUyar(); return; }
    tum.disabled = true;
    const bekleyen = new Set(d.notlar.filter((n) => n.durum !== 'bitti' && n.metin === RAPOR_ISTEGI).map((n) => n.projeId));
    try {
      const l = d.projeler.filter((p) => !bekleyen.has(p.id));
      await Promise.all(l.map((p) => raporIste(p.id)));
      toast(`${l.length} CEO'dan rapor istendi, sırayla gelecek`);
    } catch { tum.disabled = false; toast('Gönderilemedi, tekrar dene'); }
  };
  $$('.rapor-kart [data-is=rapor-iste]').forEach((b) => {
    const id = b.closest('.rapor-kart').dataset.id;
    b.onclick = async () => {
      if (!pcAcikMi(d.pc)) { pcKapaliUyar(); return; }
      b.disabled = true;
      try {
        await raporIste(id);
        toast(pcAcikMi(d.pc) ? "CEO'ya soruldu, rapor birazdan burada" : 'PC açılınca CEO raporu yazacak');
      } catch { b.disabled = false; toast('Gönderilemedi, tekrar dene'); }
    };
  });
}

export const raporlarEkrani = { html, bagla };
