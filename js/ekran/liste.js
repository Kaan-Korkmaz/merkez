// Kişi listesi. Satırlar bir kez kurulur; veri gelince yalnız değişen yazı ve sıra güncellenir.
import { sohbetSirasi, okunmadi, pcAcikMi, renkGuvenli, SABIT } from '../model.js';
import { $ } from '../ui.js';
import { ikon } from '../ikon.js';

export const NOTLARIM = { id: 'ileride', ad: 'Notlarım', renk: '#96a3b5' };
const satirlar = new Map();
const cizgi = () => Object.assign(document.createElement('div'), { className: 'ayrac' });
const ayrac = cizgi(), notAyraci = cizgi();
export const simge = (id) => ikon(id === NOTLARIM.id ? 'rapor' : id);

function saat(t) {
  const d = t?.toDate?.();
  if (!d) return '';
  const gun = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const fark = Math.round((gun(new Date()) - gun(d)) / 86400000);
  if (fark <= 0) return d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  if (fark === 1) return 'Dün';
  return d.toLocaleDateString('tr-TR', fark < 7 ? { weekday: 'short' } : { day: 'numeric', month: 'short' });
}
const yaz = (el, metin) => { if (el.textContent !== metin) el.textContent = metin; };

function satir(p, ac) {
  if (satirlar.has(p.id)) return satirlar.get(p.id);
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'satir'; b.dataset.id = p.id;
  b.style.setProperty('--renk', renkGuvenli(p.renk));
  b.innerHTML = `<span class="simge">${simge(p.id)}</span><span class="orta"><span class="ad"></span><span class="son"></span></span><span class="yan"><span class="saat"></span><i class="rozet"></i></span>`;
  b.onclick = () => ac(p.id);
  satirlar.set(p.id, b);
  return b;
}

// Ana sayfada Sekreter'in altında duran bölümler (Masa, Mailler, Kariyer, Notlar, Üyelikler).
const bolumKutu = Object.assign(document.createElement('div'), { className: 'bolumler' });
function bolumCiz(l, acik, sec) {
  if (!bolumKutu.childElementCount) for (const b of l) {
    const e = Object.assign(document.createElement('button'), { type: 'button', className: 'bolum' });
    e.dataset.bolum = b.id; e.innerHTML = `${b.ikon}<span class="orta"><span class="ad"></span><span class="son"></span></span><i class="sayi"></i>`;
    e.onclick = () => sec(b.id); bolumKutu.append(e);
  }
  l.forEach((b, i) => {
    const e = bolumKutu.children[i];
    yaz(e.querySelector('.ad'), b.ad); yaz(e.querySelector('.son'), b.metin); yaz(e.querySelector('.sayi'), b.sayi ? String(b.sayi) : '');
    e.classList.toggle('secili', acik === b.id);
  });
}

export function listeCiz(d, sohbetler, acikId, ac, { sekme, bolumler, acikBolum, bolumAc }) {
  const kutu = $('#satirlar');
  const pc = pcAcikMi(d.pc);
  yaz($('#pc span'), pc ? 'PC açık' : 'PC kapalı'); $('#pc').classList.toggle('acik', pc);

  const dizi = [];
  const ana = sekme === 'ana', hepsi = sohbetSirasi(d.projeler, sohbetler), projede = (p) => !SABIT.includes(p.id);
  for (const b of document.querySelectorAll('#liste-sekme button')) b.setAttribute('aria-selected', b.dataset.sekme === sekme);
  $('#liste-sekme [data-sekme=projeler]').classList.toggle('yeni', hepsi.some((p) => projede(p) && okunmadi(sohbetler[p.id]) && acikId !== p.id));
  $('#liste-sekme [data-sekme=ana]').classList.toggle('yeni', hepsi.some((p) => !projede(p) && okunmadi(sohbetler[p.id]) && acikId !== p.id));
  for (const p of hepsi.filter((x) => projede(x) !== ana)) {
    if (p.id === 'sekreter') dizi.push(ayrac);
    const el = satir(p, ac), s = sohbetler[p.id];
    const calisiyor = !!s?.calisiyor && pc, yeni = okunmadi(s) && acikId !== p.id;
    yaz(el.querySelector('.ad'), p.ad);
    yaz(el.querySelector('.son'), calisiyor ? (s.adim || 'Yazıyor…') : s?.son || (p.ceo && p.ceo !== p.ad ? p.ceo : 'Konuşmaya başla'));
    el.querySelector('.son').classList.toggle('parilti', calisiyor);
    yaz(el.querySelector('.saat'), saat(s?.sonZaman));
    el.classList.toggle('yeni', yeni);
    el.classList.toggle('secili', acikId === p.id);
    el.querySelector('.rozet').title = yeni ? 'Okunmamış mesaj' : '';
    dizi.push(el);
  }
  if (ana) { bolumCiz(bolumler, acikBolum, bolumAc); dizi.push(bolumKutu); }
  const n = satir(NOTLARIM, ac);
  yaz(n.querySelector('.ad'), NOTLARIM.ad);
  yaz(n.querySelector('.son'), d.ileride.find((x) => x.durum !== 'bitti')?.metin.split('\n')[0] || 'Aklına geleni buraya bırak');
  n.classList.toggle('secili', acikId === NOTLARIM.id);
  if (!ana) dizi.push(notAyraci, n);

  const eski = [...kutu.children];
  if (eski.length === dizi.length && eski.every((e, i) => e === dizi[i])) return;
  // Sıra değişti: satırlar yeni yerlerine kayarak gider.
  const once = new Map(eski.map((e) => [e, e.offsetTop]));
  kutu.replaceChildren(...dizi);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  for (const e of dizi) {
    const fark = once.has(e) ? once.get(e) - e.offsetTop : 0;
    if (fark) e.animate([{ transform: `translate3d(0,${fark}px,0)` }, { transform: 'none' }], { duration: 420, easing: EGRI });
  }
}
const EGRI = 'cubic-bezier(.32,.72,0,1)';
