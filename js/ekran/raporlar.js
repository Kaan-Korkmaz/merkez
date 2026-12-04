import { projeOzeti, pcAcikMi, renkGuvenli } from '../model.js';
import { raporIste, RAPOR_ISTEGI } from '../veri.js';
import { $, $$, h, toast, zamanMetni } from '../ui.js';
import { ikon } from '../ikon.js';
import { pcKapaliUyar, raporHTML, sonIslemHTML, anlikHTML, anlikBagla, durumBilgisi, rozetHTML } from './ortak.js';

// Tüm CEO durum raporları, proje proje. Rapor yoksa "Durum sor".
function kart(d, p, bekliyor) {
  return `
    <article class="rapor-kart" data-id="${h(p.id)}" data-proje="${h(p.id)}" style="--renk:${renkGuvenli(p.renk)}">
      <a class="rapor-kart-bas" href="#/proje/${h(p.id)}">
        <span class="kanal-ikon">${ikon(p.id)}</span>
        <span class="kanal-ad"><strong>${h(p.ad)}</strong>${p.ceo !== p.ad ? `<small>${h(p.ceo)}</small>` : ''}</span>
        ${rozetHTML(durumBilgisi(d, p))}
      </a>
      ${p.rapor ? raporHTML(p.rapor) : '<p class="bos">Henüz rapor yok.</p>'}
      ${sonIslemHTML(d, p.id)}
      ${anlikHTML(p, { dugme: false })}
      <div class="kart-eylem">
        <button type="button" class="btn-ikincil" data-is="anlik" title="CEO'yu beklemeden, PC birkaç saniyede kısa durum yazar">${ikon('nabiz')}<span>Ne durumda?</span></button>
        ${bekliyor
          ? `<span class="is-calisan"><span class="durum-nokta durum-yapiliyor"></span>${h(p.ceo)} raporu hazırlıyor</span>`
          : `<button type="button" class="btn-ikincil" data-is="rapor-iste" title="CEO projeye bakıp raporu baştan yazar (birkaç dakika)">${ikon('rapor')}<span>${p.rapor ? 'Raporu yenilet' : 'Rapor iste'}</span></button>`}
        ${p.raporZaman ? `<span class="kart-zaman">rapor ${h(zamanMetni(p.raporZaman))}</span>` : ''}
      </div>
    </article>`;
}

function html(d) {
  const bekleyen = new Set(d.notlar.filter((n) => n.durum !== 'bitti' && n.metin === RAPOR_ISTEGI).map((n) => n.projeId));
  const ms = (p) => p.raporZaman?.toMillis?.() ?? 0;
  const liste = projeOzeti(d.projeler, d.notlar).sort((a, b) => ms(b) - ms(a));
  const pc = pcAcikMi(d.pc);
  return `
    <header class="sayfa-bas">
      <h1 class="sayfa-ad">Raporlar</h1>
      <p class="sayfa-aciklama">Her CEO'nun kendi yazdığı durum. “Ne durumda?” saniyeler içinde PC'den okur; “Raporu yenilet” CEO'ya baştan yazdırır.</p>
      <div class="sayfa-eylem">
        <button type="button" class="btn-ana ${pc ? '' : 'pasif'}" data-is="anlik-hepsi">${ikon('nabiz')}<span>Hepsi ne durumda?</span></button>
        <button type="button" class="btn-ikincil ${pc ? '' : 'pasif'}" data-is="tum-rapor" title="Her CEO sırayla terminal açıp raporunu baştan yazar; uzun sürer">${ikon('rapor')}<span>Tüm raporları yenilet</span></button>
      </div>
    </header>
    <section class="raporlar">${liste.map((p) => kart(d, p, bekleyen.has(p.id))).join('')}</section>`;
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
