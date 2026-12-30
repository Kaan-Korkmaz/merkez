// Üç nokta: durum raporu, senden beklenenler, bekleyen ve biten işler, klasörler. Eski Merkez'in bilgileri burada durur.
import { raporSatirlari, bekleyenSorular, bitenIsler, soruParcala, sonucParcala, notOzet } from '../model.js';
import { notDurum, notSil, notGeriKoy, soruIsaretle } from '../veri.js';
import { sohbetIstegi } from '../sohbet-veri.js';
import { $, h, toast, zamanMetni, onay } from '../ui.js';
import { gonder } from './sohbet.js';
import { kagitAc, kagitKapat } from './gecis.js';

const RAPOR_NOTU = 'Durum raporu:';
const isler = (d, id) => d.notlar.filter((n) => n.projeId === id && n.durum !== 'bitti' && !String(n.metin ?? '').startsWith(RAPOR_NOTU));
export const beklenen = (d, id) => bekleyenSorular(d.projeler.filter((p) => p.id === id), d.notlar);

export function ayrintiAc(d, p, sohbet) {
  const sorular = beklenen(d, p.id), acikIs = isler(d, p.id).filter((n) => !sorular.some((s) => s.notId === n.id)), biten = bitenIsler(d.notlar, p.id);
  const rapor = raporSatirlari(p.rapor).filter((s) => s.tur !== 'soru');
  const bolum = (ad, ic) => (ic ? `<section><h3>${ad}</h3>${ic}</section>` : '');
  $('#kagit').innerHTML = `
    <div class="tut"></div>
    <header><h2>${h(p.ad)}</h2><button type="button" class="hap" data-is="sor">Son durumu sor</button><button type="button" class="hap" data-is="yeni">Yeni sohbet</button>${sohbet?.terminal ? '<button type="button" class="hap" data-is="terminal">Terminali kapat</button>' : ''}</header>
    ${bolum('Senden beklenen', sorular.map((s, i) => { const q = soruParcala(s.soru); return `<div class="is"><p>${h(q.soru)}</p><div class="secim"><button type="button" data-soru="${i}" data-cevap="Evet">Evet</button><button type="button" data-soru="${i}" data-cevap="Hayır">Hayır</button></div></div>`; }).join(''))}
    ${bolum(`Durum${p.raporZaman ? ` · ${h(zamanMetni(p.raporZaman))}` : ''}`, rapor.length ? `<ul>${rapor.map((s) => `<li class="r r-${s.tur}">${h(s.metin)}</li>`).join('')}</ul>` : '')}
    ${bolum('Bekleyen işler', acikIs.map((n) => `<div class="is" data-id="${h(n.id)}"><p>${h(notOzet(n.metin, 240))}</p><div class="is-alt"><button type="button" data-is="konus">Sohbette başlat</button><button type="button" data-is="bitti">Tamamlandı</button><button type="button" data-is="sil">Sil</button></div></div>`).join(''))}
    ${bolum('Son bitenler', biten.map((n) => `<div class="is"><p>${h(notOzet(n.metin, 100))}</p>${sonucParcala(n.sonuc).slice(0, 1).map((x) => `<small>${h(x.metin)}</small>`).join('')}</div>`).join(''))}
    <section class="pc-yalniz"><h3>Bilgisayarda</h3><ul>${(p.klasorler ?? []).map((k, i) => `<li><a href="merkez://klasor/${h(p.id)}/${i}">${h(k.ad)} klasörünü aç</a></li>`).join('')}${sohbet?.terminal ? '' : `<li><a href="merkez://ceo/${h(p.id)}">Terminali ayrı pencerede aç</a></li>`}</ul></section>`;
  kagitAc();

  $('#kagit').onclick = async (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.soru) {
      const s = sorular[+b.dataset.soru];
      kagitKapat();
      if (!await gonder(`${s.is ? `İş: ${s.is}\n` : ''}Sorun: ${soruParcala(s.soru).soru}\nCevabım: ${b.dataset.cevap}`)) return;
      if (s.notId) notDurum(s.notId, 'bitti', 'Yapıldı: Sohbette cevaplandı'); else soruIsaretle(p.id, s.soru);
      return;
    }
    const is = b.dataset.is, n = d.notlar.find((x) => x.id === b.closest('[data-id]')?.dataset.id);
    if (is === 'sor') { kagitKapat(); gonder('Son durum ne? Kısaca anlat.'); }
    else if (is === 'yeni') {
      if (!await onay({ baslik: 'Yeni sohbet açılsın mı?', metin: `${p.ad} bu konuşmayı bırakıp temiz başlar${sohbet?.terminal ? ', bilgisayardaki terminali de kapanır' : ''}. Eski mesajların ekranda kalır.${sohbet?.calisiyor ? ' Şu an süren işi yarıda kalır.' : ''}`, evet: 'Yeni sohbet' })) return;
      kagitKapat(); sohbetIstegi(p.id, 'sifirla').catch(() => toast('Gönderilemedi, tekrar dene'));
    } else if (is === 'terminal') {
      if (!await onay({ baslik: 'Terminal kapansın mı?', metin: `${sohbet.calisiyor ? 'Şu an süren işi yarıda kalır. ' : 'Arkada süren işi varsa durur. '}Konuşma silinmez, buradan devam edebilirsin.`, evet: 'Kapat' })) return;
      kagitKapat(); sohbetIstegi(p.id, 'terminalKapat').catch(() => toast('Gönderilemedi, tekrar dene'));
    } else if (!n) return;
    else if (is === 'konus') { kagitKapat(); if (await gonder([n.metin, ...(n.ekler ?? []).map((x) => 'Ek: ' + x.metin)].join('\n\n'), [], [...(n.dosyalar ?? []), ...(n.ekler ?? []).flatMap((x) => x.dosyalar ?? [])])) notDurum(n.id, 'bitti', 'Yapıldı: Sohbete taşındı'); }
    else if (is === 'bitti') { b.closest('.is').remove(); notDurum(n.id, 'bitti'); toast('Tamamlandı', () => notDurum(n.id, n.durum)); }
    else if (is === 'sil') { if (!await onay({ baslik: 'Bu iş silinsin mi?', metin: notOzet(n.metin, 140), evet: 'Sil' })) return; b.closest('.is').remove(); notSil(n.id); toast('İş silindi', () => notGeriKoy(n)); }
  };
}
