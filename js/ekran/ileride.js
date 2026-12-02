import { ileriEkle, ileriDurum, ileriSil } from '../veri.js';
import { $, $$, h, toast, zamanMetni } from '../ui.js';

function satir(i, adlar) {
  return `
    <li class="ileri ileri-${h(i.durum)}" data-id="${h(i.id)}">
      <button type="button" class="ileri-tik" aria-label="${i.durum === 'bitti' ? 'Yeniden aç' : 'Bakıldı olarak işaretle'}"
        aria-pressed="${i.durum === 'bitti'}"></button>
      <div class="ileri-ic">
        <p class="ileri-metin">${i.kaynak === 'gm' ? '<span class="ileri-gm">💡 Genel Müdür</span>' : ''}${h(i.metin)}</p>
        <small>${h(zamanMetni(i.olusturma))}${i.projeId && adlar[i.projeId] ? ` · ${h(adlar[i.projeId])}` : ''}</small>
      </div>
      <button type="button" class="ileri-sil" aria-label="Sil">×</button>
    </li>`;
}

function html(d) {
  const adlar = Object.fromEntries(d.projeler.map((p) => [p.id, p.ad]));
  const acik = d.ileride.filter((i) => i.durum !== 'bitti');
  const bitti = d.ileride.filter((i) => i.durum === 'bitti');
  return `
    <section class="blok">
      <h1 class="proje-ad">İleride bakılacaklar</h1>
      <p class="proje-ceo">Not aldıkların ve Genel Müdür'ün önerileri.</p>
    </section>
    <section class="blok">
      ${acik.length ? `<ul class="ileriler">${acik.map((i) => satir(i, adlar)).join('')}</ul>`
        : '<p class="bos">Bekleyen bir şey yok. Aklına geleni aşağıya yaz.</p>'}
      ${bitti.length ? `<details class="grup grup-bitti"><summary class="grup-baslik">Bakıldı <span>${bitti.length}</span></summary>
        <ul class="ileriler">${bitti.map((i) => satir(i, adlar)).join('')}</ul></details>` : ''}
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
    $('.ileri-tik', el).onclick = () => ileriDurum(i.id, i.durum === 'bitti' ? 'acik' : 'bitti').catch(() => toast('Güncellenemedi'));
    $('.ileri-sil', el).onclick = async () => {
      try { await ileriSil(i.id); toast('Silindi', () => ileriEkle(i.metin, i.kaynak, i.projeId)); } catch { toast('Silinemedi'); }
    };
  });
}

export const ileriEkrani = { html, bagla };
