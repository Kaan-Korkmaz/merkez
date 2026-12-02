import { ileriEkle, ileriDurum, ileriSil } from '../veri.js';
import { $, $$, h, toast, zamanMetni } from '../ui.js';
import { ikon } from '../ikon.js';

function satir(i, adlar) {
  return `
    <li class="ileri" data-id="${h(i.id)}">
      <button type="button" class="ileri-tik" aria-label="Bakıldı, listeden kaldır"></button>
      <div class="ileri-ic">
        <p class="ileri-metin">${h(i.metin)}</p>
        <small>${i.kaynak === 'gm' ? `${ikon('oneri', 'mini')}Genel Müdür önerisi · ` : ''}${h(zamanMetni(i.olusturma))}${i.projeId && adlar[i.projeId] ? ` · ${h(adlar[i.projeId])}` : ''}</small>
      </div>
      <button type="button" class="ileri-sil" aria-label="Sil">×</button>
    </li>`;
}

// Bakılanlar listede görünmez.
function html(d) {
  const adlar = Object.fromEntries(d.projeler.map((p) => [p.id, p.ad]));
  const acik = d.ileride.filter((i) => i.durum !== 'bitti');
  return `
    <section class="proje-bas">
      <div>
        <h1 class="proje-ad">İleride bakılacaklar</h1>
        <p class="proje-ceo">Not aldıkların ve Genel Müdür'ün önerileri. Yuvarlağa dokun: bakıldı, listeden kalkar.</p>
      </div>
    </section>
    <section class="blok">
      ${acik.length ? `<ul class="ileriler">${acik.map((i) => satir(i, adlar)).join('')}</ul>`
        : '<p class="bos">Bekleyen bir şey yok. Aklına geleni aşağıya yaz.</p>'}
    </section>
    <form class="yazi-cubugu" id="ileri-form">
      <textarea name="metin" rows="1" placeholder="Not al…" aria-label="Yeni not" required></textarea>
      <button class="btn-ana" type="submit">Ekle</button>
    </form>`;
}

function bagla(d) {
  const form = $('#ileri-form');
  const ta = $('textarea', form);
  ta.addEventListener('input', () => { ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight, 180) + 'px'; });
  ta.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && matchMedia('(pointer: fine)').matches) { e.preventDefault(); form.requestSubmit(); }
  });
  form.onsubmit = async (e) => {
    e.preventDefault();
    const metin = ta.value.trim();
    if (!metin) return;
    ta.value = ''; ta.blur();
    try { await ileriEkle(metin, 'ben'); toast('Not alındı'); } catch { const g = $('#ileri-form textarea'); if (g) g.value = metin; toast('Kaydedilemedi'); }
  };
  $$('.ileri').forEach((el) => {
    const i = d.ileride.find((x) => x.id === el.dataset.id);
    if (!i) return;
    $('.ileri-tik', el).onclick = async () => {
      try { await ileriDurum(i.id, 'bitti'); toast('Bakıldı', () => ileriDurum(i.id, 'acik')); } catch { toast('Güncellenemedi'); }
    };
    $('.ileri-sil', el).onclick = async () => {
      try { await ileriSil(i.id); toast('Silindi', () => ileriEkle(i.metin, i.kaynak, i.projeId)); } catch { toast('Silinemedi'); }
    };
  });
}

export const ileriEkrani = { html, bagla };
