// Kişi listesi. Satırlar bir kez kurulur; veri gelince yalnız değişen yazı ve sıra güncellenir.
import { sohbetSirasi, okunmadi, pcDurumu, pcListesi, renkGuvenli, SABIT, calisiyorMu, aktifMi } from '../model.js';
import { $, onay, toast } from '../ui.js';
import { anaSayfadanKaldir } from '../sohbet-veri.js';
import { ikon } from '../ikon.js';
import { guloDurum } from './gulo.js';
import { bilgisayar, ikinciPc, GULO } from './terminal.js';

export const NOTLARIM = { id: 'ileride', ad: 'Notlarım', renk: '#96a3b5' };
const satirlar = new Map();
// Genel Müdür altın, Sekreter mor durur.
const SABIT_RENK = { gm: '#e8b64c', sekreter: '#a98af0' };
export const renk = (p) => SABIT_RENK[p.id] ?? renkGuvenli(p.renk);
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

function satir(p, ac, kayit = satirlar) {
  if (kayit.has(p.id)) return kayit.get(p.id);
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'satir'; b.dataset.id = p.id;
  b.style.setProperty('--renk', renk(p));
  b.innerHTML = `<span class="simge">${simge(p.id)}<i class="canli"></i></span><span class="orta"><span class="ad"></span><span class="son"></span></span><span class="yan"><span class="saat"></span><i class="rozet"></i><span class="cal">Çalışıyor</span></span>`;
  b.onclick = () => ac(p.id);
  kayit.set(p.id, b);
  return b;
}

// Ana sayfadaki aktif proje: solda çalışma noktası, sağda "Bitti".
const sonSatir = new Map(), aktifSatir = new Map(), aktifKutu = new Map();
let sonVeri = null;
const suruyor = (p) => calisiyorMu(p.id, sonVeri.sohbetler[p.id], sonVeri.d.pc);
// Telefonda aktif projeler, bilgisayarda terminali açık ya da çalışan projeler (Kaan 2026-12-30).
const terminalAcik = (id) => pcDurumu(sonVeri.d.pc) !== 'kapali' && !!sonVeri.sohbetler[id]?.terminal;
export const anaSayfada = (id) => !!sonVeri && !SABIT.includes(id) && (bilgisayar() ? terminalAcik(id) || suruyor({ id }) : aktifMi(sonVeri.sohbetler[id], suruyor({ id })));
async function bitti(p) {
  if (suruyor(p)) {
    const adim = sonVeri.sohbetler[p.id]?.adim;
    if (!await onay({ baslik: `${p.ad} bitti mi?`, metin: `İş hâlâ devam ediyor${adim ? `: ${adim}` : ''}. Kaldırırsan iş durmaz, yalnız ana sayfadan kalkar. Sonucu Projeler'de görürsün.`, evet: 'Kaldır', hayir: 'Kalsın' })) return;
  }
  anaSayfadanKaldir(p.id).catch(() => toast('Kaldırılamadı, tekrar dene'));
  toast(`${p.ad} ana sayfadan kalktı`, () => anaSayfadanKaldir(p.id, false).catch(() => toast('Geri alınamadı')));
}
function aktifEl(p, ac) {
  if (aktifKutu.has(p.id)) return aktifKutu.get(p.id);
  const k = document.createElement('div'); k.className = 'aktif';
  k.innerHTML = '<i class="is-nokta"></i><button type="button" class="hap">Bitti</button>';
  k.firstChild.after(satir(p, ac, aktifSatir));
  k.lastChild.setAttribute('aria-label', `${p.ad} bitti, ana sayfadan kaldır`);
  k.lastChild.onclick = () => bitti(p);
  aktifKutu.set(p.id, k);
  return k;
}

// Ana sayfada Sekreter'in altındaki kutucuklar: her biri kendi içine girilen bir uygulama.
const RENK = { oncelik: '#ff7a6b', masa: '#f0a04b', mail: '#6ea8fe', kariyer: '#63d08d', not: '#f2c94c', uyelik: '#b57bee' };
const bolumKutu = Object.assign(document.createElement('div'), { className: 'bolumler' }), oncelikKutu = Object.assign(document.createElement('div'), { className: 'bolumler' });
const baslik = (metin) => Object.assign(document.createElement('h2'), { className: 'grup', textContent: metin });
const B_EKIP = baslik('Yapay Zekâ Sorumluları'), B_SON = baslik('Son Çalışılan Projeler'), B_MASA = baslik('Sekreter Masası & Modüller');
const genis = matchMedia('(min-width: 1180px)'), masaustu = matchMedia('(min-width: 820px)'); // üç bölme: öncelikli işler ve kutucuklar sağda durur
function bolumCiz(l, acik, sec) {
  if (!bolumKutu.childElementCount) for (const b of l) {
    const e = Object.assign(document.createElement('button'), { type: 'button', className: 'bolum' });
    e.dataset.bolum = b.id; e.style.setProperty('--renk', RENK[b.id]);
    e.innerHTML = `<span class="simge">${b.ikon}</span><i class="sayi"></i><span class="orta"><span class="ad"></span><span class="son"></span></span>${b.id === 'oncelik' ? '<span class="bekler"><span>Onay </span>Bekliyor</span>' : ''}`;
    (b.id === 'oncelik' ? oncelikKutu : bolumKutu).append(e);
  }
  l.forEach((b) => {
    const e = b.id === 'oncelik' ? oncelikKutu.firstChild : bolumKutu.querySelector(`[data-bolum=${b.id}]`);
    e.onclick = () => sec(b.id); e.hidden = !!b.gizli;
    yaz(e.querySelector('.ad'), b.ad);
    const son = e.querySelector('.son');
    if (b.id !== 'oncelik') yaz(son, b.metin);
    else if (son.dataset.metin !== b.metin) { son.dataset.metin = b.metin; son.replaceChildren(...b.metin.split('\n').slice(0, 4).map((x) => Object.assign(document.createElement('span'), { textContent: x }))); } yaz(e.querySelector('.sayi'), b.sayi ? String(b.sayi) : '');
    e.classList.toggle('secili', acik === b.id);
  });
}

export const genisDinle = (fn) => [genis, masaustu].forEach((m) => m.addEventListener('change', fn));
export function listeCiz(d, sohbetler, acikId, ac, { bolumler, acikBolum, bolumAc, soru, zil }) {
  sonVeri = { d, sohbetler };
  const hepsi = sohbetSirasi(d.projeler, sohbetler), projede = (p) => !SABIT.includes(p.id);
  pcListesi(d.pc).forEach((x, i) => {
    const e = $('#pc').children[i], acik = x.durum === 'acik' || x.durum === 'calisiyor';
    yaz(e.querySelector('b'), x.ad); yaz(e.querySelector('span'), x.yazi);
    e.classList.toggle('acik', acik); e.classList.toggle('kapali', x.durum === 'kapali');
  });
  const isaret = (id, yeni) => document.querySelectorAll(`.ana-cubuk [data-sekme=${id}]`).forEach((b) => b.classList.toggle('yeni', yeni));
  const okunmamis = (f) => hepsi.some((p) => f(p) && okunmadi(sohbetler[p.id]) && acikId !== p.id);
  isaret('projeler', okunmamis(projede));
  isaret('ana', soru > 0 || okunmamis((p) => p.id !== 'gm' && (!projede(p) || anaSayfada(p.id))));
  // Genel Müdür'ün kutusu yoktur, sekmesi vardır: mavi nokta yeni mesaj, yeşil nokta çalışıyor.
  isaret('gm', okunmamis((p) => p.id === 'gm'));
  document.querySelectorAll('.ana-cubuk [data-sekme=gm]').forEach((b) => { b.classList.toggle('calisan', suruyor({ id: 'gm' })); b.setAttribute('aria-selected', String(acikId === 'gm')); });

  const ciz = (p, kayit = satirlar) => {
    const el = satir(p, ac, kayit), s = sohbetler[p.id];
    const calisiyor = suruyor(p), yeni = okunmadi(s) && acikId !== p.id;
    yaz(el.querySelector('.ad'), p.ad);
    yaz(el.querySelector('.son'), calisiyor ? (s?.adim || (s?.calisiyor ? 'Yazıyor…' : 'Arkada çalışıyor…')) : s?.son || (p.ceo && p.ceo !== p.ad ? p.ceo : 'Konuşmaya başla'));
    el.querySelector('.son').classList.toggle('parilti', calisiyor);
    el.classList.toggle('calisan', calisiyor);
    // Bilgisayarda açık terminalin yanında ne yaptığı yazar: kim çalışıyor, kim boşta (Kaan 2026-12-30).
    const acikT = bilgisayar() && (calisiyor || terminalAcik(p.id));
    el.classList.toggle('durumlu', acikT);
    yaz(el.querySelector('.cal'), !acikT || calisiyor ? 'Çalışıyor' : s?.terminalIs > 0 ? 'Arkada iş var' : 'Boşta');
    yaz(el.querySelector('.saat'), saat(s?.sonZaman));
    el.classList.toggle('yeni', yeni);
    el.classList.toggle('secili', acikId === p.id);
    el.querySelector('.rozet').title = yeni ? 'Okunmamış mesaj' : '';
    return el;
  };
  bolumCiz(bolumler, acikBolum, bolumAc);
  // Bilgisayarda yalnız terminali açık projeler, telefonda aktifler (yanlarında Bitti).
  yaz(B_SON, bilgisayar() ? 'Açık Terminaller' : 'Son Çalışılan Projeler');
  const projeler = hepsi.filter(projede), aktifMi_ = (p) => anaSayfada(p.id);
  const aktifler = masaustu.matches ? projeler.filter(aktifMi_).sort((a, b) => suruyor(b) - suruyor(a)).map((p) => { const e = ciz(p, sonSatir); e.classList.add('sonki'); return e; }) : projeler.filter(aktifMi_).map((p) => {
    const k = aktifEl(p, ac), c = suruyor(p); ciz(p, aktifSatir);
    k.classList.toggle('suruyor', c); k.firstChild.title = c ? 'Çalışıyor' : 'İşi bitti';
    return k;
  });
  const sabit = hepsi.filter((p) => !projede(p) && p.id !== 'gm').map((p) => ciz(p));
  const oncelikVar = !oncelikKutu.firstChild.hidden, son = aktifler.length ? [B_SON, ...aktifler] : [], yan = [...(oncelikVar ? [oncelikKutu] : []), B_MASA, bolumKutu];
  $('#zil i').classList.toggle('var', zil > 0);
  yerlestir($('#yan'), genis.matches ? yan : []);
  yerlestir($('#ana-satirlar'), [B_EKIP, ...sabit, ...(genis.matches ? son : [...(bilgisayar() ? son : []), ...(oncelikVar ? [oncelikKutu] : []), ...(bilgisayar() ? [] : son), B_MASA, bolumKutu])]);
  yerlestir($('#proje-satirlar'), [...hepsi.filter(projede), ...(ikinciPc() ? [] : [{ ...GULO, ceo: `2. PC'de durur, 2. PC ${guloDurum(d.pc)}` }])].map((p) => ciz(p)));
}
function yerlestir(kutu, dizi) {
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
