import { notOzet, sonrakiDurum } from '../model.js';
import { notEkle, notDurum, notSil } from '../veri.js';
import { $, $$, h, toast, zamanMetni } from '../ui.js';

const GRUP = [
  ['yapiliyor', 'Yapılıyor'],
  ['acik', 'Açık'],
  ['bitti', 'Bitti'],
];
const SONRAKI_ETIKET = { acik: 'Yapılıyor yap', yapiliyor: 'Bitti yap', bitti: 'Yeniden aç' };

function notHTML(n) {
  return `
    <details class="not not-${h(n.durum)}" data-id="${h(n.id)}">
      <summary>
        <span class="not-ozet">${h(notOzet(n.metin))}</span>
        <span class="not-zaman">${h(zamanMetni(n.olusturma))}</span>
      </summary>
      <div class="not-detay">
        <p class="not-metin">${h(n.metin)}</p>
        ${n.sonuc ? `<p class="not-sonuc"><strong>Genel Müdür:</strong> ${h(n.sonuc)}</p>` : ''}
        <div class="not-dugmeler">
          <button type="button" class="btn-ikincil" data-is="durum">${SONRAKI_ETIKET[n.durum] ?? 'Yeniden aç'}</button>
          <button type="button" class="btn-sil" data-is="sil">Sil</button>
        </div>
      </div>
    </details>`;
}

function html(d, id) {
  const p = d.projeler.find((x) => x.id === id);
  if (!p) return `<p class="bos">Bu proje bulunamadı. <a class="ileride-link" href="#/">Ana ekrana dön</a></p>`;
  const notlar = d.notlar.filter((n) => n.projeId === id);
  const gruplar = GRUP.map(([durum, ad]) => {
    const liste = notlar.filter((n) => n.durum === durum);
    if (!liste.length) return '';
    const ic = liste.map(notHTML).join('');
    return durum === 'bitti'
      ? `<details class="grup grup-bitti"><summary class="grup-baslik">${ad} <span>${liste.length}</span></summary>${ic}</details>`
      : `<div class="grup"><h3 class="grup-baslik">${ad} <span>${liste.length}</span></h3>${ic}</div>`;
  }).join('');
  const klasorler = (p.klasorler ?? []).map((k) => `
    <li class="klasor">
      <span><strong>${h(k.ad)}</strong><small>${h(k.yol)}</small></span>
      <button type="button" class="btn-ikincil" data-yol="${h(k.yol)}">Yolu kopyala</button>
    </li>`).join('');

  return `
    <section class="proje-bas" style="--p:${h(p.renk)}">
      <span class="kadro-ikon proje-ikon" aria-hidden="true">${h(p.ikon)}</span>
      <div>
        <h1 class="proje-ad">${h(p.ad)}</h1>
        ${p.ceo !== p.ad ? `<p class="proje-ceo">${h(p.ceo)}</p>` : ""}
      </div>
    </section>
    <section class="blok">
      <h2 class="blok-baslik">Notlar</h2>
      ${gruplar || '<p class="bos">Henüz not yok. Aşağıya yaz, Genel Müdür görsün.</p>'}
    </section>
    ${klasorler ? `<section class="blok"><h2 class="blok-baslik">Klasörler</h2><ul class="klasorler">${klasorler}</ul></section>` : ''}
    <form class="yazi-cubugu" id="not-form">
      <textarea name="metin" rows="1" placeholder="${h(p.ad)} için not yaz…" aria-label="Yeni not" required></textarea>
      <button class="btn-ana" type="submit">Ekle</button>
    </form>`;
}

function bagla(d, id) {
  const form = $('#not-form');
  if (!form) return;
  const ta = $('textarea', form);
  const boyut = () => { ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight, 180) + 'px'; };
  ta.addEventListener('input', boyut);
  ta.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && matchMedia('(pointer: fine)').matches) {
      e.preventDefault(); form.requestSubmit();
    }
  });
  form.onsubmit = async (e) => {
    e.preventDefault();
    const metin = ta.value.trim();
    if (!metin) return;
    ta.value = ''; boyut(); ta.blur();
    try { await notEkle(id, metin); toast('Not eklendi'); } catch { const g = $('#not-form textarea'); if (g) g.value = metin; toast('Not eklenemedi, tekrar dene'); }
  };

  $$('.not').forEach((el) => {
    const n = d.notlar.find((x) => x.id === el.dataset.id);
    if (!n) return;
    $('[data-is=durum]', el).onclick = () => notDurum(n.id, sonrakiDurum(n.durum)).catch(() => toast('Güncellenemedi'));
    $('[data-is=sil]', el).onclick = async () => {
      try {
        await notSil(n.id);
        toast('Not silindi', () => notEkle(n.projeId, n.metin));
      } catch { toast('Silinemedi'); }
    };
  });

  $$('[data-yol]').forEach((b) => {
    b.onclick = async () => {
      try { await navigator.clipboard.writeText(b.dataset.yol); toast('Yol kopyalandı'); } catch { toast('Kopyalanamadı'); }
    };
  });
}

export const projeEkrani = { html, bagla };
