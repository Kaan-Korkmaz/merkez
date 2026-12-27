// Soldaki sayfa: ekipten gelen sorular ve bütün notlar (Kaan'ın yazdıkları ve maillerden ayırdıkları) tek yerde.
import { bekleyenSorular, soruParcala } from '../model.js';
import { ileriEkle, ileriDurum, notDurum, soruIsaretle } from '../veri.js';
import { mesajYolla } from '../sohbet-veri.js';
import { $, h, toast } from '../ui.js';
import { sekreterNotlari, notKapat } from './sekreter.js';

const tik = '<svg class="ikon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 12.5l4 4 8-9"/></svg>';
let sorular = [], notlar = [], cizilen = '', acHepsi = null;
export const soruSayisi = (d, masa, oncelik) => bekleyenSorular(d.projeler, d.notlar).length + (masa ? 1 : 0) + oncelik;

export function gelenlerCiz(d, masa, oncelik) {
  sorular = bekleyenSorular(d.projeler, d.notlar);
  notlar = [...d.ileride.filter((x) => x.durum !== 'bitti').map((x) => ({ id: x.id, metin: x.metin })), ...sekreterNotlari()];
  const html = `<h3>Sana sorulanlar</h3>${oncelik ? `<button type="button" class="yaklasan ilk" data-masa><span>Öncelikli</span><b>${oncelik} iş seni bekliyor</b></button>` : ''}${masa ? `<button type="button" class="yaklasan" data-masa><span>Sekreter</span><b>${masa} mail kararını bekliyor</b></button>` : ''}
    ${sorular.map((s, i) => { const q = soruParcala(s.soru); return `<div class="soru"><small>${h(s.projeAd)}</small><p>${h(q.soru)}</p>${q.evet ? `<p class="kucuk">Evet: ${h(q.evet)}</p>` : ''}${q.hayir ? `<p class="kucuk">Hayır: ${h(q.hayir)}</p>` : ''}<div class="secim"><button type="button" data-soru="${i}" data-cevap="Evet">Evet</button><button type="button" data-soru="${i}" data-cevap="Hayır">Hayır</button><button type="button" data-yaz="${h(s.projeId)}">Yazarak cevapla</button></div></div>`; }).join('')}
    ${masa || oncelik || sorular.length ? '' : '<p class="bos-not">Şu an sana soru yok.</p>'}
    <h3>Notların</h3>${notlar.length ? `<ul class="notlar">${notlar.map((n, i) => `<li><button type="button" class="tik" data-bitti="${i}" aria-label="Bitti">${tik}</button><div><b>${h(n.metin)}</b>${n.alt ? `<p>${h(n.alt)}</p>` : ''}</div></li>`).join('')}</ul>` : '<p class="bos-not">Notun yok. Yukarıdaki kutuya yaz, burada dursun.</p>'}`;
  if (html !== cizilen) { cizilen = html; $('#gelen-ic').innerHTML = html; }
}
export function gelenlerKur({ masaAc, sohbetAc }) {
  cizilen = ''; acHepsi = null;
  const f = $('#gelen-not'), t = $('textarea', f), boy = () => { t.style.height = 'auto'; t.style.height = `${Math.min(140, t.scrollHeight)}px`; $('.gonder', f).classList.toggle('hazir', !!t.value.trim()); };
  t.oninput = boy;
  t.onkeydown = (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); f.requestSubmit(); } };
  f.onsubmit = (e) => { e.preventDefault(); const m = t.value.trim(); if (!m) return; ileriEkle(m).catch(() => toast('Kaydedilemedi, tekrar dene')); t.value = ''; boy(); if (matchMedia('(pointer: coarse)').matches) t.blur(); };
  $('#gelen-ic').onclick = (e) => {
    const b = e.target.closest('button'), x = b?.dataset;
    if (!b) return;
    if ('masa' in x) masaAc();
    else if (x.yaz) sohbetAc(x.yaz);
    else if (x.soru) {
      const s = sorular[+x.soru];
      mesajYolla(s.projeId, `${s.is ? `İş: ${s.is}\n` : ''}Sorun: ${soruParcala(s.soru).soru}\nCevabım: ${x.cevap}`).catch(() => toast('Gönderilemedi, tekrar dene'));
      if (s.notId) notDurum(s.notId, 'bitti', 'Yapıldı: Sohbette cevaplandı'); else soruIsaretle(s.projeId, s.soru);
      toast('Cevabın gönderildi');
    } else if (x.bitti) {
      const n = notlar[+x.bitti];
      if (n.kart) notKapat(n.id); else { ileriDurum(n.id, 'bitti'); toast('Not kapandı', () => ileriDurum(n.id, 'acik')); }
    }
  };
}
