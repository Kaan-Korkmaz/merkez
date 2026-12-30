// Gülo (Kaan 2026-12-30): proje 2. PC'de durur, dosyaları orada kalır. 2. PC'de üstte sekmesi vardır; telefonda ve Main PC'de Projeler'de bir satırdır.
import { pcListesi } from '../model.js';
import { ikon } from '../ikon.js';

// 2. PC'de süren edit Gülo'nun değil Video Editörü'nündür: burada yalnız bilgisayarın açık olup olmadığı yazılır.
export const guloDurum = (pc) => { const x = pcListesi(pc)[1]; return x.durum === 'calisiyor' ? 'açık' : x.yazi; };
export const guloSayfa = () => `<div class="kay" data-sayfa="gulo"><section class="gulo"><span class="simge">${ikon('gulo')}</span><h2>Gülo</h2>
  <p>Dosyaları bu bilgisayarın masaüstündeki Gülo klasöründe durur.</p><p>Öbür bilgisayara dosya geçirmek için Ortak klasörüne at.</p></section></div>`;
export function guloBilgi(pc) {
  const d = document.createElement('dialog');
  d.className = 'onay bag';
  d.innerHTML = `<h2>Gülo</h2><p>Bu proje 2. PC'de duruyor, terminali orada açılır. 2. PC şu an ${guloDurum(pc)}.</p><div class="bag-dugmeler"><button type="button" class="onay-evet">Tamam</button></div>`;
  document.body.append(d); d.addEventListener('close', () => d.remove());
  d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('button')) d.close(); });
  d.showModal();
}
