// Notlar: ilk satır başlıktır, yazdıkça kaydeder. Silinen not 30 gün Son Silinenler'de durur.
import { $, h, kayit, sakla, kimlik, bugun, kisa, tarihAd, gunAdi, bilgi, pencere, kapat } from './ortak.js';

let ara = '', acik = null, saatci;
const satirlar = (n) => n.metin.split('\n').map((x) => x.trim()).filter(Boolean);
export const baslik = (n) => satirlar(n)[0] ?? 'Yeni not';
export const duran = () => kayit.notlar.filter((n) => !n.silindi && n.metin.trim()).sort((a, b) => !!b.sabit - !!a.sabit || b.degisti - a.degisti);
const silinen = () => kayit.notlar.filter((n) => n.silindi).sort((a, b) => b.silindi - a.silindi);
const zaman = (ms) => { const d = new Date(ms), ad = tarihAd(d); return ad === bugun() ? d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }) : Date.now() - ms < 6 * 864e5 ? gunAdi(ad) : kisa(ad); };
export const satir = (n, silinir = true) => `<li><div class="${silinir ? 'kay' : ''}"><button type="button" class="not" data-not="${n.id}"><b>${h(baslik(n))}</b><small><time>${zaman(n.degisti)}</time> ${h(satirlar(n).slice(1).join(' ').slice(0, 90) || 'Başka yazı yok')}</small></button>${silinir ? `<button type="button" class="kay-sil" data-not-sil="${n.id}">Sil</button>` : ''}</div></li>`;
export function temizle() { const s = Date.now() - 30 * 864e5; kayit.notlar = kayit.notlar.filter((n) => !(n.silindi < s) && (n.metin.trim() || n.id === acik)); }

export function sayfa() { return `<header class="ust"><div><h1>Notlar</h1></div><button type="button" class="hap" data-not-yeni>Yeni not</button></header><input type="search" class="ara" data-ara placeholder="Notlarda ara" aria-label="Notlarda ara" value="${h(ara)}"><div id="not-liste">${liste()}</div>`; }
function liste() {
  const q = ara.toLocaleLowerCase('tr'), l = duran().filter((n) => n.metin.toLocaleLowerCase('tr').includes(q)), s = l.filter((n) => n.sabit), d = l.filter((n) => !n.sabit), c = silinen().length;
  const grup = (ad, x) => (x.length ? `${ad ? `<h2 class="baslik">${ad}</h2>` : ''}<ol class="notlar">${x.map((n) => satir(n)).join('')}</ol>` : '');
  return (l.length ? grup('Sabitlenenler', s) + grup(s.length ? 'Diğerleri' : '', d) : `<p class="bos-yazi">${q ? 'Bu yazıyla not bulamadım.' : 'Henüz not yok. Yeni not’a basıp yazmaya başla, kendiliğinden kaydedilir.'}</p>`) + (c && !q ? `<button type="button" class="duz" data-silinenler>Son silinenler, ${c} not</button>` : '');
}
export function ac(id) {
  let n = kayit.notlar.find((x) => x.id === id);
  if (!n) { n = { id: kimlik(), metin: '', degisti: Date.now() }; kayit.notlar.push(n); }
  acik = n.id; const e = $('#not'); e.innerHTML = `<div class="not-ust"><button type="button" data-not-kapat>‹ Bitti</button><button type="button" data-not-sabit>${n.sabit ? 'Sabiti kaldır' : 'Sabitle'}</button><button type="button" class="sil" data-not-sil="${n.id}">Sil</button></div><textarea aria-label="Not" placeholder="Başlık&#10;Notunu yaz"></textarea>`;
  e.hidden = false; const t = e.querySelector('textarea'); t.value = n.metin; if (!n.metin) t.focus();
}
const yazilan = () => { const n = kayit.notlar.find((x) => x.id === acik), t = $('#not textarea'); if (n && t && n.metin !== t.value) { n.metin = t.value; n.degisti = Date.now(); return true; } return false; };
export function kaydet() { clearTimeout(saatci); if (acik && yazilan()) sakla(); }
export function notKapat() { kaydet(); acik = null; $('#not').hidden = true; $('#not').innerHTML = ''; temizle(); sakla(); }
export const acikMi = () => !!acik;
export function girdi(t) {
  if (t.matches('#not textarea')) { clearTimeout(saatci); saatci = setTimeout(kaydet, 250); }
  else if (t.matches('[data-ara]')) { ara = t.value; $('#not-liste').innerHTML = liste(); }
}
export function tikla(d) {
  const bul = (id) => kayit.notlar.find((x) => x.id === id);
  if ('notYeni' in d) ac(); else if (d.not) ac(d.not); else if ('notKapat' in d) notKapat();
  else if ('notSabit' in d) { kaydet(); const n = bul(acik); n.sabit = !n.sabit; sakla(); $('[data-not-sabit]').textContent = n.sabit ? 'Sabiti kaldır' : 'Sabitle'; }
  else if (d.notSil) { if (acik) notKapat(); const n = bul(d.notSil); if (n) { n.silindi = Date.now(); sakla(); bilgi('Not silindi', () => { delete n.silindi; sakla(); }); } }
  else if ('silinenler' in d) pencere(`<h2>Son silinenler</h2><p>30 gün sonra tamamen silinir. Geri getirmek istediğine dokun.</p><ol class="gunler">${silinen().map((n) => `<li><button type="button" data-not-geri="${n.id}"><b>${h(baslik(n))}</b><span class="no">Geri getir</span><small>${zaman(n.silindi)} silindi</small></button></li>`).join('')}</ol><button class="ana">Tamam</button>`);
  else if (d.notGeri) { delete bul(d.notGeri).silindi; sakla(); kapat(); bilgi('Not geri geldi'); }
  else return false;
  return true;
}
