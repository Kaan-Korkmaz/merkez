// Kişi listesi. Satırlar bir kez kurulur; veri gelince yalnız değişen yazı ve sıra güncellenir.
import { sohbetSirasi, okunmadi, pcDurumu, PC_YAZI, renkGuvenli, SABIT, calisiyorMu, aktifMi } from '../model.js';
import { $, onay, toast } from '../ui.js';
import { anaSayfadanKaldir } from '../sohbet-veri.js';
import { ikon } from '../ikon.js';

export const NOTLARIM = { id: 'ileride', ad: 'Notlarım', renk: '#96a3b5' };
const satirlar = new Map();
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
  b.style.setProperty('--renk', renkGuvenli(p.renk));
  b.innerHTML = `<span class="simge">${simge(p.id)}</span><span class="orta"><span class="ad"></span><span class="son"></span></span><span class="yan"><span class="saat"></span><i class="rozet"></i></span>`;
  b.onclick = () => ac(p.id);
  kayit.set(p.id, b);
  return b;
}

// Ana sayfadaki aktif proje: solda çalışma noktası, sağda "Bitti".
const aktifSatir = new Map(), aktifKutu = new Map();
let sonVeri = null;
const suruyor = (p) => calisiyorMu(p.id, sonVeri.sohbetler[p.id], sonVeri.d.pc);
export const anaSayfada = (id) => !!sonVeri && !SABIT.includes(id) && aktifMi(sonVeri.sohbetler[id], suruyor({ id }));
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
const RENK = { oncelik: '#ff7a6b', masa: '#e0b45c', mail: '#6fa8ff', kariyer: '#6fce94', not: '#e8d06a', uyelik: '#c79bff' };
const bolumKutu = Object.assign(document.createElement('div'), { className: 'bolumler' });
function bolumCiz(l, acik, sec) {
  if (!bolumKutu.childElementCount) for (const b of l) {
    const e = Object.assign(document.createElement('button'), { type: 'button', className: 'bolum' });
    e.dataset.bolum = b.id; e.style.setProperty('--renk', RENK[b.id]);
    e.innerHTML = `<span class="simge">${b.ikon}</span><i class="sayi"></i><span class="ad"></span><span class="son"></span>`;
    bolumKutu.append(e);
  }
  l.forEach((b, i) => {
    const e = bolumKutu.children[i];
    e.onclick = () => sec(b.id); e.hidden = !!b.gizli;
    yaz(e.querySelector('.ad'), b.ad); yaz(e.querySelector('.son'), b.metin); yaz(e.querySelector('.sayi'), b.sayi ? String(b.sayi) : '');
    e.classList.toggle('secili', acik === b.id);
  });
}

export function listeCiz(d, sohbetler, acikId, ac, { bolumler, acikBolum, bolumAc, soru }) {
  sonVeri = { d, sohbetler };
  const pc = pcDurumu(d.pc), hepsi = sohbetSirasi(d.projeler, sohbetler), projede = (p) => !SABIT.includes(p.id);
  yaz($('#pc span'), PC_YAZI[pc]); $('#pc').classList.toggle('acik', pc === 'acik');
  const okunmamis = (f) => hepsi.some((p) => f(p) && okunmadi(sohbetler[p.id]) && acikId !== p.id);
  $('#liste-sekme [data-sekme=projeler]').classList.toggle('yeni', okunmamis(projede));
  $('#liste-sekme [data-sekme=ana]').classList.toggle('yeni', okunmamis((p) => !projede(p) || anaSayfada(p.id)));
  $('#liste-sekme [data-sekme=gelen]').classList.toggle('yeni', soru > 0);

  const ciz = (p, kayit = satirlar) => {
    const el = satir(p, ac, kayit), s = sohbetler[p.id];
    const calisiyor = suruyor(p), yeni = okunmadi(s) && acikId !== p.id;
    yaz(el.querySelector('.ad'), p.ad);
    yaz(el.querySelector('.son'), calisiyor ? (s?.adim || (s?.calisiyor ? 'Yazıyor…' : 'Arkada çalışıyor…')) : s?.son || (p.ceo && p.ceo !== p.ad ? p.ceo : 'Konuşmaya başla'));
    el.querySelector('.son').classList.toggle('parilti', calisiyor);
    yaz(el.querySelector('.saat'), saat(s?.sonZaman));
    el.classList.toggle('yeni', yeni);
    el.classList.toggle('secili', acikId === p.id);
    el.querySelector('.rozet').title = yeni ? 'Okunmamış mesaj' : '';
    return el;
  };
  bolumCiz(bolumler, acikBolum, bolumAc);
  const aktifler = hepsi.filter((p) => anaSayfada(p.id)).map((p) => {
    const k = aktifEl(p, ac), c = suruyor(p); ciz(p, aktifSatir);
    k.classList.toggle('suruyor', c); k.firstChild.title = c ? 'Çalışıyor' : 'İşi bitti';
    return k;
  });
  const sabit = hepsi.filter((p) => !projede(p)).map((p) => ciz(p));
  yerlestir($('#ana-satirlar'), [...sabit.slice(0, 1), ...aktifler, ...sabit.slice(1), bolumKutu]);
  yerlestir($('#proje-satirlar'), hepsi.filter(projede).map((p) => ciz(p)));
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
