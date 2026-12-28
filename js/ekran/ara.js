// Merkez'de ara: projeler, notlar ve mailler tek kutudan bulunur.
import { $, h } from '../ui.js';
import { simge } from './liste.js';

const sade = (x) => String(x ?? '').toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i');
export function bulunanlar(kaynak, soz) {
  const kelime = sade(soz).split(/\s+/).filter(Boolean);
  if (!kelime.length) return kaynak.filter((x) => x.tur === 'proje');
  return kaynak.filter((x) => { const m = sade(`${x.ad} ${x.alt ?? ''}`); return kelime.every((k) => m.includes(k)); }).slice(0, 40);
}
const BASLIK = { proje: 'Projeler', not: 'Notlar', mail: 'Mailler' };

// kaynak: [{ tur, id, ad, alt }], sec: seçilen kayıt
export function araAc(kaynak, sec) {
  const d = document.createElement('dialog'); d.className = 'ara-kutu'; d.setAttribute('aria-label', "Merkez'de ara");
  d.innerHTML = `<form class="ara-ust"><input type="search" placeholder="Merkez'de ara…" aria-label="Ara" autocomplete="off" enterkeyhint="go"><button type="button" class="ara-kapat">Kapat</button></form><div class="ara-sonuc"></div>`;
  const giris = $('input', d), alan = $('.ara-sonuc', d);
  let l = [];
  const ciz = () => {
    l = bulunanlar(kaynak, giris.value); let once = '';
    alan.innerHTML = l.map((x, i) => {
      const bas = x.tur === once ? '' : `<h3>${BASLIK[x.tur]}</h3>`; once = x.tur;
      return `${bas}<button type="button" data-i="${i}">${x.tur === 'proje' ? simge(x.id) : simge(x.tur === 'mail' ? 'mailer' : 'rapor')}<span><b>${h(x.ad)}</b>${x.alt ? `<small>${h(x.alt)}</small>` : ''}</span></button>`;
    }).join('') || '<p class="bos-not">Bir şey bulamadım. Başka bir kelime dene.</p>';
  };
  const git = (i) => { const x = l[i]; if (!x) return; d.close(); sec(x); };
  giris.oninput = ciz;
  $('form', d).onsubmit = (e) => { e.preventDefault(); if (giris.value.trim()) git(0); };
  d.addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b) git(+b.dataset.i); else if (e.target === d || e.target.closest('.ara-kapat')) d.close(); });
  d.addEventListener('close', () => d.remove());
  document.body.append(d); ciz(); d.showModal(); giris.focus();
}
