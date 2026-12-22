import { pcAcikMi, projeOzeti, bitenIsler, renkGuvenli, sonBitenCumle } from '../model.js';
import { dosyaYukle, notEkle, notDurum, notSil, notGeriKoy, baslatIstegi, notEkYaz, raporIste, RAPOR_ISTEGI } from '../veri.js';
import { pcKapaliUyar, terminalKapatHTML, terminalKapatBagla, raporHTML, sonIslemHTML, dokununcaGonder, anlikHTML, anlikBagla, durumBilgisi, rozetHTML, sonucHTML, atacHTML, dosyaSeciliHTML, dosyalarHTML, dosyaBagla } from './ortak.js';
import { $, $$, h, toast, zamanMetni } from '../ui.js';
import { ikon } from '../ikon.js';

// Biten işler ayrı "Son bitenler" bölümünde; rapor istekleri hiç listelenmez.
const GRUP = [
  ['yapiliyor', 'Şu an yapılıyor'],
  ['acik', 'Sırada'],
];

const ekZamani = (e) => zamanMetni({ toDate: () => new Date(e.zamanMs) });

// Açık işin "Başlat" düğmesi: PC açıksa tıklanır, kapalıysa silik ve uyarı verir.
function baslatDugmesi(n, pcAcik) {
  if (n.durum !== 'acik') return '';
  if (n.kuyruk) return '<span class="is-kuyruk">PC sırasında</span>';
  return `<button type="button" class="is-baslat ${pcAcik ? '' : 'pasif'}" data-is="baslat" aria-disabled="${!pcAcik}"
    title="${pcAcik ? "PC'de hemen başlat" : 'PC kapalı'}">${ikon('oynat')}<span>Başlat</span></button>`;
}

// Bir iş = konuşma: sağda senin yazdıkların (iş + ekler), solda CEO'nun cevabı / sorusu.
function isHTML(n, p, pcAcik) {
  const ceo = n.calisan || p.ceo;
  const bekleyenSoru = n.durum === 'acik' && !n.kuyruk && String(n.sonuc ?? '').trim();
  return `
    <article class="is is-${h(n.durum)}" data-id="${h(n.id)}">
      <div class="balon balon-ben">
        <span class="balon-kim">Sen · ${h(zamanMetni(n.olusturma))}</span>
        <p>${h(n.metin)}</p>
        ${dosyalarHTML(n.dosyalar)}
      </div>
      ${(n.ekler ?? []).map((e) => `
      <div class="balon balon-ben balon-ek">
        <span class="balon-kim">Ek · ${h(ekZamani(e))}</span>
        <p>${h(e.metin)}</p>
        ${dosyalarHTML(e.dosyalar)}
      </div>`).join('')}
      ${n.sonuc ? `
      <div class="balon balon-ceo ${bekleyenSoru ? 'balon-soru' : ''}">
        <span class="balon-kim">${h(ceo)}${bekleyenSoru ? ' soruyor' : ''}</span>
        <p>${h(n.sonuc)}</p>
      </div>` : ''}
      ${n.durum === 'yapiliyor' ? `<p class="is-calisan"><span class="durum-nokta durum-yapiliyor"></span>${h(ceo)} bu işin üzerinde</p>` : ''}
      ${bekleyenSoru ? '<p class="is-ipucu">Cevabını ana sayfadaki “Sana sorular”dan ver; iş cevabınla yeniden başlar.</p>' : ''}
      <div class="is-alt">
        ${baslatDugmesi(n, pcAcik)}
        <details class="is-ek" data-id="ek-${h(n.id)}">
          <summary>${n.durum === 'yapiliyor' ? 'Ek yaz / sor' : 'Ek yaz'}</summary>
          <form class="ek-form" id="ekf-${h(n.id)}">
            ${dosyaSeciliHTML()}
            ${atacHTML()}
            <textarea name="ek" rows="1" placeholder="${n.durum === 'yapiliyor' ? 'Ne durumda, neden durdu, şunu da ekle…' : 'Bu işe eklemek istediğin…'}" aria-label="İşe ek" required></textarea>
            <button class="btn-ikincil" type="submit">Ekle</button>
          </form>
        </details>
        <button type="button" class="is-metin-dugme" data-is="bitti">Tamamlandı</button>
        <button type="button" class="is-metin-dugme tehlike" data-is="sil">Sil</button>
      </div>
    </article>`;
}

function bitenHTML(n, p) {
  return `
    <li class="biten">
      <span class="biten-is">${h(String(n.metin ?? '').split('\n')[0])}</span>
      <span class="biten-zaman">${h(zamanMetni(n.guncelleme))}</span>
      ${n.sonuc ? `<p class="biten-sonuc"><strong>${h(n.calisan || p.ceo)}</strong>${sonucHTML(n.sonuc)}</p>` : ''}
    </li>`;
}

// İş yokken: en son biten iş tek cümleyle (her projede aynı), altında nasıl iş verileceği.
function bosHTML(d, p) {
  const son = sonBitenCumle(d.notlar, p.id);
  return `<div class="bos bos-son">
    <p>Bekleyen iş yok.</p>
    ${son ? `<p class="bos-son-is"><span>En son${son.zaman ? ` · ${h(zamanMetni(son.zaman))}` : ''}</span>${h(son.cumle)}</p>` : ''}
    <p>Aşağıya yaz; Başlat'a basınca ${h(p.ceo)} PC'de işe koyulur.</p>
  </div>`;
}

function html(d, id) {
  const p = projeOzeti(d.projeler, d.notlar).find((x) => x.id === id);
  if (!p) return `<p class="bos">Bu proje bulunamadı. <a class="baglanti" href="#/">Ana ekrana dön</a></p>`;
  const hepsi = d.notlar.filter((n) => n.projeId === id && n.durum !== 'bitti');
  const raporBekliyor = hepsi.some((n) => n.metin === RAPOR_ISTEGI);
  const notlar = hepsi.filter((n) => n.metin !== RAPOR_ISTEGI);
  const pcAcik = pcAcikMi(d.pc);
  const gruplar = GRUP.map(([durum, ad]) => {
    const liste = notlar.filter((n) => n.durum === durum);
    if (!liste.length) return '';
    return `<div class="grup"><h3 class="bolum-baslik"><span class="durum-nokta durum-${durum}"></span>${ad}<span class="sayi">${liste.length}</span></h3>${liste.map((n) => isHTML(n, p, pcAcik)).join('')}</div>`;
  }).join('');
  const bitenler = bitenIsler(d.notlar, id);
  const klasorler = (p.klasorler ?? []).map((k, i) => `
    <li><a class="klasor" href="merkez://klasor/${h(p.id)}/${i}" title="${h(k.yol)}">
      ${ikon('klasor')}<span><strong>${h(k.ad)}</strong><small>${h(k.yol)}</small></span><span class="ok" aria-hidden="true">›</span>
    </a></li>`).join('');
  const terminaller = terminalKapatHTML(d, p.id);

  return `
    <div class="proje" style="--renk:${renkGuvenli(p.renk)}">
      <header class="proje-bas">
        <span class="proje-ikon">${ikon(p.id)}</span>
        <div class="proje-kim">
          <h1 class="proje-ad">${h(p.ad)}</h1>
          <p class="proje-ceo">${p.ceo !== p.ad ? `<span>${h(p.ceo)}</span>` : ''}${rozetHTML(durumBilgisi(d, p))}</p>
        </div>
        <a class="btn-ana konus pc-yalniz" href="merkez://ceo/${h(p.id)}" title="Temiz sohbet açılır; günlükten “en son ne yaptık” özetiyle başlar">${ikon('sohbet')}<span>${h(p.ceo)} ile konuş</span></a>
      </header>

      <div class="proje-govde">
        <div class="proje-sol">
          <section class="kart rapor">
            <div class="kart-bas">
              <h2 class="kart-baslik">Durum</h2>
              ${p.raporZaman ? `<span class="kart-zaman">${h(zamanMetni(p.raporZaman))}</span>` : ''}
            </div>
            ${p.rapor ? raporHTML(p.rapor) : `<p class="bos">${h(p.ceo)} henüz durum raporu yazmadı.</p>`}
            ${sonIslemHTML(d, p.id)}
            ${anlikHTML(p, { dugme: false })}
            <div class="kart-eylem" data-proje="${h(p.id)}">
              <button type="button" class="btn-ikincil" data-is="anlik" title="CEO'yu beklemeden, PC birkaç saniyede kısa durum yazar">${ikon('nabiz')}<span>Ne durumda?</span></button>
              ${raporBekliyor
                ? `<span class="is-calisan"><span class="durum-nokta durum-yapiliyor"></span>${h(p.ceo)} raporu hazırlıyor</span>`
                : `<button type="button" class="btn-ikincil ${pcAcik ? '' : 'pasif'}" data-is="rapor-iste" title="CEO projeye bakıp raporu baştan yazar (birkaç dakika)">${ikon('rapor')}<span>${p.rapor ? 'Raporu yenilet' : 'Rapor iste'}</span></button>`}
            </div>
          </section>
          ${terminaller ? `<section class="kart"><h2 class="kart-baslik">PC'de açık terminal</h2>${terminaller}</section>` : ''}
          ${klasorler ? `<section class="kart pc-yalniz"><h2 class="kart-baslik">Klasörler</h2><ul class="klasorler">${klasorler}</ul></section>` : ''}
        </div>

        <section class="proje-sag" aria-label="İşler">
          <h2 class="kart-baslik">İşler</h2>
          ${gruplar || bosHTML(d, p)}
          ${bitenler.length ? `
          <details class="bitenler" data-id="bitenler-${h(p.id)}">
            <summary>Son bitenler<span class="sayi">${bitenler.length}</span></summary>
            <ul>${bitenler.map((n) => bitenHTML(n, p)).join('')}</ul>
          </details>` : ''}
        </section>
      </div>
    </div>
    <form class="yazi-cubugu" id="not-form">
      ${dosyaSeciliHTML()}
      ${atacHTML()}
      <textarea name="metin" rows="1" placeholder="${h(p.ceo)} için iş yaz…" aria-label="Yeni iş" required></textarea>
      <button class="btn-ana" type="submit">Ekle</button>
    </form>`;
}

function bagla(d, id) {
  terminalKapatBagla(d);
  anlikBagla(d);
  const rapor = $('[data-is=rapor-iste]');
  if (rapor) rapor.onclick = async () => {
    if (!pcAcikMi(d.pc)) { pcKapaliUyar(); return; }
    rapor.disabled = true;
    try { await raporIste(id); toast('Rapor istendi; birkaç dakikada burada'); } catch { rapor.disabled = false; toast('Gönderilemedi, tekrar dene'); }
  };
  const form = $('#not-form');
  if (!form) return;
  const ta = $('textarea', form);
  dokununcaGonder(form);
  const dosya = dosyaBagla(form);
  const boyut = () => { ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight, 180) + 'px'; };
  ta.addEventListener('input', boyut);
  ta.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && matchMedia('(pointer: fine)').matches) {
      e.preventDefault(); form.requestSubmit();
    }
  });
  form.onsubmit = async (e) => {
    e.preventDefault();
    const secilen = dosya.al();
    const metin = ta.value.trim() || (secilen.length ? 'Ekteki dosyaya bak.' : '');
    if (!metin) return;
    ta.value = ''; boyut(); ta.blur(); dosya.temizle();
    const btn = $('button[type=submit]', form);
    btn.classList.add('eklendi'); btn.textContent = 'Eklendi ✓';
    navigator.vibrate?.(15);
    setTimeout(() => { btn.classList.remove('eklendi'); btn.textContent = 'Ekle'; }, 1400);
    try {
      if (secilen.length) toast('Dosya yükleniyor…');
      const kunye = [];
      for (const s of secilen) kunye.push(await dosyaYukle(s));
      await notEkle(id, metin, kunye);
      toast(kunye.length ? `İş ${kunye.length} dosyayla eklendi; Başlat ile PC'de başlar` : "İş eklendi; Başlat ile PC'de başlar");
    } catch { const g = $('#not-form textarea'); if (g) g.value = metin; dosya.geriKoy(secilen); toast('Eklenemedi, tekrar dene'); }
  };

  $$('.is').forEach((el) => {
    const n = d.notlar.find((x) => x.id === el.dataset.id);
    if (!n) return;
    const bas = $('[data-is=baslat]', el);
    if (bas) bas.onclick = () => {
      if (!pcAcikMi(d.pc)) { pcKapaliUyar(); return; }
      bas.disabled = true;
      istekGonder(n.id, n.projeId);
    };
    const ekForm = $('.ek-form', el);
    const ekTa = $('textarea', ekForm);
    dokununcaGonder(ekForm);
    const ekDosya = dosyaBagla(ekForm);
    $('.is-ek', el).addEventListener('toggle', (e) => { if (e.target.open && !ekTa.value) ekTa.focus({ preventScroll: true }); });
    ekTa.addEventListener('input', () => { ekTa.style.height = 'auto'; ekTa.style.height = Math.min(ekTa.scrollHeight, 160) + 'px'; });
    ekForm.onsubmit = async (e) => {
      e.preventDefault();
      const secilen = ekDosya.al();
      const metin = ekTa.value.trim() || (secilen.length ? 'Ekteki dosyaya bak.' : '');
      if (!metin) return;
      ekTa.value = ''; ekTa.blur(); ekDosya.temizle();
      try {
        if (secilen.length) toast('Dosya yükleniyor…');
        const kunye = [];
        for (const x of secilen) kunye.push(await dosyaYukle(x));
        const s = await notEkYaz(n, metin, pcAcikMi(d.pc), kunye);
        navigator.vibrate?.(15);
        toast({ eklendi: 'Ek kaydedildi; iş başlayınca CEO görür',
          gonderildi: `Ek ${n.calisan || 'CEO'}'ya gitti; sırası gelince cevaplar`,
          bekliyor: 'Ek kaydedildi; PC açılınca Başlat ile gönder' }[s]);
      } catch { ekTa.value = metin; ekDosya.geriKoy(secilen); toast('Ek kaydedilemedi, tekrar dene'); }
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
        toast('İş silindi', () => notGeriKoy(n));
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
