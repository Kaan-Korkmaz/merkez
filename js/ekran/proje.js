import { notOzet } from '../model.js';
import { notEkle, notDurum, notSil } from '../veri.js';
import { $, $$, h, toast, zamanMetni } from '../ui.js';
import { ikon } from '../ikon.js';

// Biten notlar listede görünmez (veride arşiv olarak kalır).
const GRUP = [
  ['yapiliyor', 'Şu an yapılıyor'],
  ['acik', 'Sırada'],
];

function notHTML(n) {
  return `
    <details class="not" data-id="${h(n.id)}">
      <summary>
        <span class="durum-nokta durum-${h(n.durum)}"></span>
        <span class="not-ozet">${h(notOzet(n.metin))}</span>
        <span class="not-zaman">${h(zamanMetni(n.olusturma))}</span>
      </summary>
      <div class="not-detay">
        <p class="not-metin">${h(n.metin)}</p>
        ${n.sonuc ? `<p class="not-sonuc"><strong>Genel Müdür</strong>${h(n.sonuc)}</p>` : ''}
        <div class="not-dugmeler">
          <button type="button" class="btn-ikincil" data-is="bitti">Tamamlandı</button>
          <button type="button" class="btn-sil" data-is="sil">Sil</button>
        </div>
      </div>
    </details>`;
}

function html(d, id) {
  const p = d.projeler.find((x) => x.id === id);
  if (!p) return `<p class="bos">Bu proje bulunamadı. <a class="baglanti" href="#/">Ana ekrana dön</a></p>`;
  const notlar = d.notlar.filter((n) => n.projeId === id && n.durum !== 'bitti');
  const gruplar = GRUP.map(([durum, ad]) => {
    const liste = notlar.filter((n) => n.durum === durum);
    if (!liste.length) return '';
    return `<div class="grup"><h3 class="bolum-baslik"><span class="durum-nokta durum-${durum}"></span>${ad}<span class="sayi">${liste.length}</span></h3>${liste.map(notHTML).join('')}</div>`;
  }).join('');
  const klasorler = (p.klasorler ?? []).map((k, i) => `
    <li><a class="klasor" href="merkez://klasor/${h(p.id)}/${i}" title="${h(k.yol)}">
      ${ikon('klasor')}<span><strong>${h(k.ad)}</strong><small>${h(k.yol)}</small></span><span class="ok" aria-hidden="true">›</span>
    </a></li>`).join('');

  return `
    <section class="proje-bas">
      <span class="proje-ikon">${ikon(p.id)}</span>
      <div>
        <h1 class="proje-ad">${h(p.ad)}</h1>
        ${p.ceo !== p.ad ? `<p class="proje-ceo">${h(p.ceo)}</p>` : ''}
      </div>
    </section>
    <section class="blok">
      <a class="ceo-kart pc-yalniz" href="merkez://ceo/${h(p.id)}">
        ${ikon('terminal')}
        <span><strong>${h(p.ceo)} ile konuş</strong><small>Yeni bir terminalde açılır, önceki konuşmadan devam eder.</small></span>
        <span class="ok" aria-hidden="true">›</span>
      </a>
    </section>
    <section class="blok">
      <h2 class="blok-baslik">Notlar</h2>
      ${gruplar || '<p class="bos">Bekleyen not yok. Aşağıya yaz; "notları yap" dediğinde Genel Müdür ele alır.</p>'}
    </section>
    ${klasorler ? `<section class="blok"><h2 class="blok-baslik">Klasörler</h2><ul class="klasorler">${klasorler}</ul></section>` : ''}
    <p class="tel-notu">Klasörler ve CEO terminali PC'de tek tıkla açılır.</p>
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
    $('[data-is=bitti]', el).onclick = async () => {
      try {
        await notDurum(n.id, 'bitti');
        toast('Tamamlandı', () => notDurum(n.id, n.durum));
      } catch { toast('Güncellenemedi'); }
    };
    $('[data-is=sil]', el).onclick = async () => {
      try {
        await notSil(n.id);
        toast('Not silindi', () => notEkle(n.projeId, n.metin));
      } catch { toast('Silinemedi'); }
    };
  });
}

export const projeEkrani = { html, bagla };
