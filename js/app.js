import {
  onAuthStateChanged, signInWithEmailAndPassword, signOut,
} from 'https://www.gstatic.com/firebasejs/13.3.0/firebase-auth.js';
import { auth, abone, baslat, durdur, tohumla, gorunumKaydet } from './veri.js';
import { sahipMi } from './sahip.js';
import { $, $$, h, tarihBasligi, toast } from './ui.js';
import { panoHTML } from './ekran/pano.js';
import { projelerHTML } from './ekran/projeler.js';
import { projeEkrani } from './ekran/proje.js';
import { ileriEkrani } from './ekran/ileride.js';

export const SURUM = '1.0.0';
const app = () => $('#app');
let son = null; // son veri anlık görüntüsü
const ekranlar = { proje: projeEkrani, ileride: ileriEkrani };

function rota() {
  const [, ad, id] = (location.hash || '#/').split('/');
  return { ad: ad || '', id: id ? decodeURIComponent(id) : null };
}

function gorunum() {
  try { return son?.ayar?.gorunum || localStorage.getItem('merkez-gorunum') || 'pano'; } catch { return 'pano'; }
}

function girisHTML(hata = '') {
  return `
    <main class="giris">
      <div class="giris-kutu">
        <p class="marka">Merkez</p>
        <h1 class="giris-baslik">Her şey tek yerde.</h1>
        <form id="giris-form" class="form" autocomplete="on">
          <label>E-posta<input name="eposta" type="email" required autocomplete="username"></label>
          <label>Şifre<input name="sifre" type="password" required autocomplete="current-password"></label>
          ${hata ? `<p class="hata" role="alert">${h(hata)}</p>` : ''}
          <button class="btn-ana" type="submit">Giriş yap</button>
        </form>
        <p class="ipucu">Korkmazgider hesabınla giriş yap.</p>
      </div>
    </main>`;
}

function ozelHTML(uid) {
  return `
    <main class="giris">
      <div class="giris-kutu">
        <p class="marka">Merkez</p>
        <h1 class="giris-baslik">Bu uygulama özeldir.</h1>
        <p class="ipucu">Bu hesapla Merkez'e erişilemez.</p>
        <p class="kimlik">Hesap kimliği: <code>${h(uid)}</code></p>
        <button class="btn-ikincil" id="cikis" type="button">Çıkış yap</button>
      </div>
    </main>`;
}

function kabukHTML(icerik, altSayfa) {
  const { gun, tarih, selam } = tarihBasligi();
  const g = gorunum();
  return `
    <header class="ust">
      ${altSayfa
        ? `<a class="geri" href="#/" aria-label="Ana ekrana dön">‹ Merkez</a>`
        : `<div class="tarih"><span class="selam">${h(selam)}, ${h(gun)}</span><span class="gun">${h(tarih)}</span></div>
           <div class="ust-sag">
             <a class="ileride-link" href="#/ileride">İleride bakılacaklar</a>
             <div class="segment" role="tablist" aria-label="Görünüm">
               <button role="tab" data-g="pano" aria-selected="${g === 'pano'}">Pano</button>
               <button role="tab" data-g="projeler" aria-selected="${g === 'projeler'}">Projeler</button>
             </div>
           </div>`}
    </header>
    <main class="icerik">${icerik}</main>`;
}

// Yeniden çizimde yazılan taslak, imleç ve odak korunur.
function taslakAl() {
  const a = document.activeElement;
  return $$('form[id] textarea, form[id] input').map((el) => ({
    sec: `#${el.form.id} [name="${el.name}"]`, deger: el.value,
    odak: el === a, bas: el.selectionStart, son: el.selectionEnd,
  }));
}
function taslakKoy(liste) {
  for (const t of liste) {
    const el = $(t.sec);
    if (!el) continue;
    if (t.deger) { el.value = t.deger; el.dispatchEvent(new Event('input')); }
    if (t.odak) { el.focus({ preventScroll: true }); try { el.setSelectionRange(t.bas, t.son); } catch {} }
  }
}

function ciz() {
  if (!son) return;
  if (son.hata) { app().innerHTML = `<main class="giris"><div class="giris-kutu"><p class="marka">Merkez</p><h1 class="giris-baslik">Veriye ulaşılamadı.</h1><p class="ipucu">${h(son.hata)}</p><button class="btn-ikincil" type="button" onclick="location.reload()">Yeniden dene</button></div></main>`; return; }
  const taslak = taslakAl();
  const acik = new Set($$('details[open][data-id]').map((x) => x.dataset.id));
  const bittiAcik = !!$('.grup-bitti[open]');
  const r = rota();
  if (r.ad && ekranlar[r.ad]) {
    app().innerHTML = kabukHTML(ekranlar[r.ad].html(son, r.id), true);
    ekranlar[r.ad].bagla?.(son, r.id);
    $$('details[data-id]').forEach((x) => { if (acik.has(x.dataset.id)) x.open = true; });
    if (bittiAcik) $$('.grup-bitti').forEach((x) => { x.open = true; });
    taslakKoy(taslak);
  } else {
    app().innerHTML = kabukHTML(gorunum() === 'projeler' ? projelerHTML(son) : panoHTML(son), false);
    $$('.segment button').forEach((b) => {
      b.onclick = () => {
        try { localStorage.setItem('merkez-gorunum', b.dataset.g); } catch {}
        son.ayar = { ...son.ayar, gorunum: b.dataset.g };
        ciz();
        gorunumKaydet(b.dataset.g).catch(() => toast('Görünüm kaydedilemedi'));
      };
    });
  }
}

// Odak/yazı kaybolmasın: kullanıcı bir alana yazarken gelen veri yeniden çizimi erteler.
function yazarken() {
  const a = document.activeElement;
  return !!a && (a.tagName === 'TEXTAREA' || a.tagName === 'INPUT');
}

let bekleyenCizim = false;
function veriGeldi(d) {
  son = d;
  if (yazarken()) { bekleyenCizim = true; return; }
  ciz();
}
document.addEventListener('focusout', () => {
  // Tıklama tamamlansın diye kısa bekle (mousedown→click arasında DOM değişmesin).
  if (bekleyenCizim) setTimeout(() => { if (!yazarken()) { bekleyenCizim = false; ciz(); } }, 350);
});

function girisGoster(hata) {
  app().innerHTML = girisHTML(hata);
  $('#giris-form').onsubmit = async (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    const btn = $('button[type=submit]', e.target);
    btn.disabled = true;
    try {
      await signInWithEmailAndPassword(auth, String(f.get('eposta')).trim(), String(f.get('sifre')));
    } catch {
      girisGoster('E-posta ya da şifre yanlış. Tekrar dene.');
    }
  };
}

function basla() {
  window.addEventListener('hashchange', () => { ciz(); window.scrollTo(0, 0); });
  let cozme = null;
  onAuthStateChanged(auth, async (u) => {
    cozme?.(); cozme = null;
    durdur(); son = null;
    if (!u) return girisGoster();
    if (!sahipMi(u.uid)) {
      app().innerHTML = ozelHTML(u.uid);
      $('#cikis').onclick = () => signOut(auth);
      return;
    }
    app().innerHTML = '<div class="yukleniyor">Merkez açılıyor…</div>';
    baslat(u.uid);
    cozme = abone(veriGeldi);
    tohumla().catch((e) => console.error('[merkez] tohum', e));
  });
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', basla);
  else basla();
}
