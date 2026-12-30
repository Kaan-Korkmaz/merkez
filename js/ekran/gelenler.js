// Masa'nın en üstünde ekipten gelen sorular. Soru yoksa yer kaplamaz. Mail soruları Mailler'dedir.
import { bekleyenSorular, soruParcala } from '../model.js';
import { notDurum, soruIsaretle } from '../veri.js';
import { mesajYolla } from '../sohbet-veri.js';
import { h, toast } from '../ui.js';

let sorular = [];
export const soruSayisi = (d) => bekleyenSorular(d.projeler, d.notlar).length;

export function soruCiz(d) {
  sorular = bekleyenSorular(d.projeler, d.notlar);
  return sorular.length ? `<section class="sorular"><p class="kalan">Sana sorulanlar</p>${sorular.map((s, i) => { const q = soruParcala(s.soru); return `<div class="soru"><small>${h(s.projeAd)}</small><p>${h(q.soru)}</p>${q.evet ? `<p class="kucuk">Evet: ${h(q.evet)}</p>` : ''}${q.hayir ? `<p class="kucuk">Hayır: ${h(q.hayir)}</p>` : ''}<div class="secim"><button type="button" data-soru="${i}" data-cevap="Evet">Evet</button><button type="button" data-soru="${i}" data-cevap="Hayır">Hayır</button><button type="button" data-yaz="${h(s.projeId)}">Yazarak cevapla</button></div></div>`; }).join('')}</section>` : '';
}
export function soruCevapla(i, cevap) {
  const s = sorular[i];
  mesajYolla(s.projeId, `${s.is ? `İş: ${s.is}\n` : ''}Sorun: ${soruParcala(s.soru).soru}\nCevabım: ${cevap}`).catch(() => toast('Gönderilemedi, tekrar dene'));
  if (s.notId) notDurum(s.notId, 'bitti', 'Yapıldı: Sohbette cevaplandı'); else soruIsaretle(s.projeId, s.soru);
  toast('Cevabın gönderildi');
}
