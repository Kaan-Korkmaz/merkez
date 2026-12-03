import { notOzet, pcAcikMi } from '../model.js';
import { notEkle, notDurum, notSil, baslatIstegi, notEkYaz, RAPOR_ISTEGI } from '../veri.js';
import { pcKapaliUyar, terminalKapatHTML, terminalKapatBagla, raporHTML, sonIslemHTML, dokununcaGonder, anlikHTML, anlikBagla } from './ortak.js';
import { $, $$, h, toast, zamanMetni } from '../ui.js';
import { ikon } from '../ikon.js';

// Biten notlar listede görünmez (veride arşiv olarak kalır).
const GRUP = [
  ['yapiliyor', 'Şu an yapılıyor'],
  ['acik', 'Sırada'],
];

// Açık notun yanında küçük "başlat" düğmesi: PC açıksa tıklanır, kapalıysa silik ve uyarı verir.
function baslatDugmesi(n, pcAcik) {
  if (n.durum !== 'acik') return '';
  if (n.kuyruk) return '<span class="not-kuyruk">PC sırasında</span>';
  return `<button type="button" class="not-oynat ${pcAcik ? '' : 'pasif'}" data-is="baslat" aria-disabled="${!pcAcik}"
    aria-label="PC'de hemen başla" title="${pcAcik ? "PC'de hemen başla" : 'PC kapalı'}">${ikon('oynat')}</button>`;
}

function notHTML(n, pcAcik) {
  return `
    <details class="not" data-id="${h(n.id)}">
      <summary>
        <span class="durum-nokta durum-${h(n.durum)}"></span>
        <span class="not-ozet">${h(notOzet(n.metin))}</span>
        <span class="not-zaman">${h(zamanMetni(n.olusturma))}</span>
        ${baslatDugmesi(n, pcAcik)}
      </summary>
      ${n.durum === 'yapiliyor' && n.calisan ? `<p class="not-calisan">${h(n.calisan)} bu işi yapıyor · PC'de terminal açık</p>` : ''}
      <div class="not-detay">
        <p class="not-metin">${h(n.metin)}</p>
        ${(n.ekler ?? []).length ? `<ul class="not-ekler">${n.ekler.map((e) => `<li><strong>Ek · ${h(zamanMetni({ toDate: () => new Date(e.zamanMs) }))}</strong>${h(e.metin)}</li>`).join('')}</ul>` : ''}
        ${n.sonuc ? `<p class="not-sonuc"><strong>${h(n.calisan || 'Genel Müdür')}</strong>${h(n.sonuc)}</p>` : ''}
        <form class="ek-form">
          <textarea name="ek" rows="1" placeholder="${n.durum === 'yapiliyor' ? 'Ek yaz: ne durumda, neden durdu…' : 'Bu nota ek yaz…'}" aria-label="Nota ek" required></textarea>
          <button class="btn-ikincil" type="submit">Ekle</button>
        </form>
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
  const pcAcik = pcAcikMi(d.pc);
  const gruplar = GRUP.map(([durum, ad]) => {
    const liste = notlar.filter((n) => n.durum === durum);
    if (!liste.length) return '';
    return `<div class="grup"><h3 class="bolum-baslik"><span class="durum-nokta durum-${durum}"></span>${ad}<span class="sayi">${liste.length}</span></h3>${liste.map((n) => notHTML(n, pcAcik)).join('')}</div>`;
  }).join('');
  const klasorler = (p.klasorler ?? []).map((k, i) => `
    <li><a class="klasor" href="merkez://klasor/${h(p.id)}/${i}" title="${h(k.yol)}">
      ${ikon('klasor')}<span><strong>${h(k.ad)}</strong><small>${h(k.yol)}</small></span><span class="ok" aria-hidden="true">›</span>
    </a></li>`).join('');

  const raporBekliyor = notlar.some((n) => n.metin === RAPOR_ISTEGI);
  const rapor = `
    <section class="blok rapor">
      <div class="rapor-bas">
        <h2 class="blok-baslik">Durum</h2>
        ${p.raporZaman ? `<span class="not-zaman">${h(zamanMetni(p.raporZaman))}</span>` : ''}
      </div>
      ${p.rapor ? `${raporHTML(p.rapor)}` : `<p class="bos">${h(p.ceo)} henüz durum raporu yazmadı.</p>`}
      ${sonIslemHTML(d, p.id)}
      ${raporBekliyor ? `<p class="not-calisan">${h(p.ceo)} raporu hazırlıyor…</p>` : ''}
      ${anlikHTML(p)}
    </section>`;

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
      ${terminalKapatHTML(d, p.id)}
    </section>
    ${rapor}
    <section class="blok">
      <h2 class="blok-baslik">Notlar</h2>
      ${gruplar || '<p class="bos">Bekleyen not yok. Aşağıya yaz; "notları yap" dediğinde Genel Müdür ele alır.</p>'}
    </section>
    ${klasorler ? `<section class="blok pc-yalniz"><h2 class="blok-baslik">Klasörler</h2><ul class="klasorler">${klasorler}</ul></section>` : ''}
    <form class="yazi-cubugu" id="not-form">
      <textarea name="metin" rows="1" placeholder="${h(p.ad)} için not yaz…" aria-label="Yeni not" required></textarea>
      <button class="btn-ana" type="submit">Ekle</button>
    </form>`;
}

function bagla(d, id) {
  terminalKapatBagla(d);
  anlikBagla(d);
  const form = $('#not-form');
  if (!form) return;
  const ta = $('textarea', form);
  dokununcaGonder(form);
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
    const btn = $('button[type=submit]', form);
    btn.classList.add('eklendi'); btn.textContent = 'Eklendi ✓';
    navigator.vibrate?.(15);
    setTimeout(() => { btn.classList.remove('eklendi'); btn.textContent = 'Ekle'; }, 1400);
    try {
      await notEkle(id, metin);
      toast('Not eklendi');
    } catch { const g = $('#not-form textarea'); if (g) g.value = metin; toast('Not eklenemedi, tekrar dene'); }
  };

  $$('.not').forEach((el) => {
    const n = d.notlar.find((x) => x.id === el.dataset.id);
    if (!n) return;
    const bas = $('[data-is=baslat]', el);
    if (bas) bas.onclick = (e) => {
      e.preventDefault(); e.stopPropagation(); // details açılıp kapanmasın
      if (!pcAcikMi(d.pc)) { pcKapaliUyar(); return; }
      bas.disabled = true;
      istekGonder(n.id, n.projeId);
    };
    const ekForm = $('.ek-form', el);
    const ekTa = $('textarea', ekForm);
    dokununcaGonder(ekForm);
    ekTa.addEventListener('input', () => { ekTa.style.height = 'auto'; ekTa.style.height = Math.min(ekTa.scrollHeight, 160) + 'px'; });
    ekForm.onsubmit = async (e) => {
      e.preventDefault();
      const metin = ekTa.value.trim();
      if (!metin) return;
      ekTa.value = ''; ekTa.blur();
      try {
        const s = await notEkYaz(n, metin, pcAcikMi(d.pc));
        navigator.vibrate?.(15);
        toast({ eklendi: 'Ek kaydedildi; iş başlayınca CEO görür',
          gonderildi: `Ek ${n.calisan || 'CEO'}'ya gitti; sırası gelince cevaplar`,
          bekliyor: "Ek kaydedildi; PC açılınca ▷ ile başlat" }[s]);
      } catch { ekTa.value = metin; toast('Ek kaydedilemedi, tekrar dene'); }
    };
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

async function istekGonder(notId, projeId) {
  try {
    await baslatIstegi(notId, projeId);
    toast("PC'ye gönderildi; sırası gelince CEO başlar");
  } catch { toast('Gönderilemedi, tekrar dene'); }
}

export const projeEkrani = { html, bagla };
