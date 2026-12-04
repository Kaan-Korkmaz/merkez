// "Sana sorular": CEO raporlarındaki ❓ kararlar ana sayfanın en üstünde, tek dokunuşla cevaplanır.
import { bekleyenSorular, pcAcikMi, soruParcala } from '../model.js';
import { soruCevapla, notSoruCevapla } from '../veri.js';
import { $$, h, toast } from '../ui.js';

export function sorularHTML(d) {
  const l = bekleyenSorular(d.projeler, d.notlar);
  if (!l.length) return '';
  return `
    <div class="sorular" role="region" aria-label="Sana sorular">
      <h3 class="sorular-baslik">Sana sorular<span class="sayi">${l.length}</span></h3>
      <ul>${l.map((s, i) => { const q = soruParcala(s.soru); return `
        <li class="soru" data-i="${i}">
          <small>${h(s.kim || s.projeAd)}</small>
          ${s.is ? `<span class="soru-is"><b>İş</b>${h(s.is)}</span>` : ''}
          <p>${h(q.soru)}</p>
          ${q.evet || q.hayir ? `<span class="soru-sonuc">${q.evet ? `<span><b>Evet</b>${h(q.evet)}</span>` : ''}${q.hayir ? `<span><b>Hayır</b>${h(q.hayir)}</span>` : ''}</span>` : ''}
          <div class="soru-dugmeler">
            <button type="button" class="btn-ikincil" data-cevap="Evet">Evet</button>
            <button type="button" class="btn-ikincil" data-cevap="Hayır">Hayır</button>
            <button type="button" class="btn-ikincil" data-yaz>Yaz…</button>
          </div>
          <form class="soru-form" id="soru-${i}" hidden>
            <input name="cevap" autocomplete="off" placeholder="Cevabın">
            <button type="submit" class="btn-ana">Gönder</button>
          </form>
        </li>`; }).join('')}
      </ul>
    </div>`;
}

export function sorularBagla(d) {
  const l = bekleyenSorular(d.projeler, d.notlar);
  for (const li of $$('.soru[data-i]')) {
    const s = l[+li.dataset.i];
    if (!s) continue;
    const dugmeler = () => li.querySelectorAll('button');
    const gonder = async (cevap) => {
      if (!cevap.trim()) return;
      dugmeler().forEach((b) => { b.disabled = true; });
      try {
        const pc = pcAcikMi(d.pc);
        if (s.notId) await notSoruCevapla(s.notId, s.projeId, s.soru, cevap.trim());
        else await soruCevapla(s.projeId, s.soru, cevap.trim(), pc);
        toast(s.notId ? (pc ? `Cevap gitti; ${s.projeAd} işi cevabınla yeniden başlıyor` : `Cevap kaydedildi; PC açılınca iş yeniden başlar`) : pc ? `${s.projeAd} CEO'suna gönderildi, PC başlatıyor` : `${s.projeAd} için not olarak kaydedildi (PC kapalı)`);
      } catch {
        dugmeler().forEach((b) => { b.disabled = false; });
        toast('Gönderilemedi, tekrar dene');
      }
    };
    li.querySelectorAll('[data-cevap]').forEach((b) => { b.onclick = () => gonder(b.dataset.cevap); });
    const form = li.querySelector('form');
    li.querySelector('[data-yaz]').onclick = () => { form.hidden = false; form.cevap.focus(); };
    form.onsubmit = (e) => { e.preventDefault(); gonder(form.cevap.value); };
  }
}
