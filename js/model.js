// Saf fonksiyonlar — Firestore'a ve DOM'a dokunmaz (testlenebilir).

const D = 'C:\\Users\\xxx\\Desktop\\';
const k = (ad, yol) => ({ ad, yol });

const PROJELER = [
  ['korkmazgider', 'Korkmazgider', '💰', 'Finansçı', '#34d399', [k('Uygulama', D + 'korkmazgider')]],
  ['bpt', 'BPT', '💪', 'Kişisel Trainer', '#f97316', [k('Uygulama', D + 'bpt')]],
  ['wtiffy', 'WTiffy', '🎬', 'Kanal Yöneticisi', '#facc15', [k('Videolar', D + 'whatif'), k('Paylaşılacak', D + 'whatif\\paylaşılacakwhatif')]],
  ['awkward', 'Awkward History', '😬', 'Kanal Yöneticisi', '#a78bfa', [k('Videolar', D + 'Awkward History'), k('Üretim (OpenCode)', D + 'openai')]],
  ['eticaret', 'E-ticaret', '🛒', 'E-ticaret Müdürü', '#38bdf8', [k('Reklam / mağaza', D + 'reklam')]],
  ['mailer', 'Mailer', '📧', 'Mailer Sorumlusu', '#f472b6', [k('Uygulama', D + 'mailer')]],
  ['oyun', 'Oyun Stüdyosu', '🎮', 'Oyun Stüdyosu', '#fb7185', []],
  ['sistem', 'Sistem', '🖥', 'Sistem Yöneticisi', '#94a3b8', [k('Ajan ofisi', D + 'ajan-ofisi'), k('Merkez', D + 'merkez')]],
  ['gm', 'Genel Müdür', '👔', 'Genel Müdür', '#e5c07b', []],
];

export function varsayilanProjeler() {
  return PROJELER.map(([id, ad, ikon, ceo, renk, klasorler], sira) => ({
    id, ad, ikon, ceo, renk, sira, klasorler,
  }));
}

// Genel Müdür her zaman en üstte, Mailer en altta (kullanıcı isteği).
const ONCELIK = { gm: -100, mailer: 100 };
export function projeOzeti(projeler, notlar) {
  const sira = (p) => ONCELIK[p.id] ?? p.sira ?? 99;
  return [...projeler]
    .sort((a, b) => sira(a) - sira(b) || a.ad.localeCompare(b.ad, 'tr'))
    .map((p) => {
      const pn = notlar.filter((n) => n.projeId === p.id);
      return {
        ...p,
        acik: pn.filter((n) => n.durum === 'acik').length,
        kuyrukta: pn.filter((n) => n.durum === 'acik' && n.kuyruk).length,
        yapiliyor: pn.filter((n) => n.durum === 'yapiliyor').length,
      };
    });
}

export function bugunBekleyen(notlar, ileride, projeler) {
  const sonuc = [];
  for (const n of notlar.filter((x) => x.durum === 'yapiliyor')) {
    sonuc.push({ tur: 'yapiliyor', baslik: notOzet(n.metin, 80), projeId: n.projeId, id: n.id, calisan: n.calisan ?? null });
  }
  for (const p of projeOzeti(projeler, notlar)) {
    if (p.acik > 0) {
      sonuc.push({ tur: 'acik', baslik: `${p.ad} — ${p.acik} not`, projeId: p.id, id: 'acik-' + p.id });
    }
  }
  for (const i of ileride.filter((x) => x.kaynak === 'gm' && x.durum === 'acik')) {
    sonuc.push({ tur: 'oneri', baslik: notOzet(i.metin, 100), projeId: i.projeId ?? null, id: i.id });
  }
  return sonuc;
}

// PC köprüsü dakikada bir sinyal yazar; 3 dakikadır gelmediyse PC kapalı/uykuda sayılır.
export function pcAcikMi(pc, simdiMs = Date.now()) {
  return !!pc && typeof pc.sonGorulmeMs === 'number' && simdiMs - pc.sonGorulmeMs < 3 * 60 * 1000;
}

// "Tüm notları işleme al" için: henüz sıraya alınmamış açık notlar.
export function islenecekSayisi(notlar) {
  return notlar.filter((n) => n.durum === 'acik' && !n.kuyruk).length;
}

export function notOzet(metin, max = 140) {
  const s = String(metin ?? '').trim();
  const satir = s.indexOf('\n');
  if (satir !== -1 && satir <= max) return s.slice(0, satir).trimEnd() + '…';
  const harf = [...s];
  if (harf.length <= max) return s;
  return harf.slice(0, max).join('') + '…';
}

const DONGU = { acik: 'yapiliyor', yapiliyor: 'bitti', bitti: 'acik' };
export function sonrakiDurum(d) {
  return DONGU[d] ?? 'acik';
}

// Rapor metnini maddelere böler: her dolu satır bir madde, baştaki "-", "•", "*" atılır.
export function raporMaddeleri(metin) {
  return String(metin ?? '').split(/\r?\n/).map((s) => s.trim().replace(/^[-•*]\s*/, '')).filter(Boolean);
}

// CEO raporlarındaki "❓" satırları = Kaan'dan beklenen kararlar. Cevaplananlar (proje.cevaplanan) gizlenir.
export function bekleyenSorular(projeler) {
  const sonuc = [];
  for (const p of projeOzeti(projeler, [])) {
    const cevaplanan = new Set(p.cevaplanan ?? []);
    for (const m of raporMaddeleri(p.rapor)) {
      if (!m.startsWith('❓')) continue;
      const soru = m.replace(/^❓\s*/, '').trim();
      if (soru && !cevaplanan.has(soru)) sonuc.push({ projeId: p.id, projeAd: p.ad, soru });
    }
  }
  return sonuc;
}

// Yapılıyor olan bir işe Kaan'ın eki (soru, ek istek, "neden durdu" vb.): CEO'ya ayrı takip notu.
export function ekNotu(asil, ek) {
  return `Kaan'ın eki — şu an yapılıyor görünen işe (not ${asil.id}): "${notOzet(asil.metin, 100)}"\nEk: ${ek}\n\n`
    + `Önce asıl işin gerçek durumuna bak (gorevler/${asil.id}.md, gunluk.md, açık terminal/süreç, çıktı klasörü). `
    + `Ek bir soruysa (ne durumda, neden durdu…) kısa ve net cevapla; ek bir istekse asıl işe uygula. `
    + `Asıl iş yarıda kaldıysa devam ettir ya da neden takıldığını yaz (asıl notu \`merkez.mjs durum ${asil.id} acik "<neden>"\` ile güncelle).`;
}

// Cevap, CEO'ya iş notu olarak gider.
export function cevapNotu(soru, cevap) {
  return `Kaan'ın cevabı (Merkez sorusu)\nSoru: ${soru}\nCevap: ${cevap}\n\nBuna göre işi yap; sonra raporu güncelle (bu ❓ satırını kaldır).`;
}

// En son biten iş (rapor isteği notları hariç): Raporlar ve Durum kartında "Son işlem" satırı.
export function sonIslem(notlar, projeId) {
  const ms = (t) => t?.toMillis?.() ?? (typeof t === 'number' ? t : 0);
  const liste = (notlar ?? []).filter((n) => n.projeId === projeId && n.durum === 'bitti'
    && !String(n.metin ?? '').startsWith('Durum raporu:'));
  if (!liste.length) return null;
  const n = liste.reduce((a, b) => (ms(b.guncelleme) > ms(a.guncelleme) ? b : a));
  return { metin: n.sonuc || notOzet(n.metin, 120), zaman: n.guncelleme ?? null, calisan: n.calisan ?? null };
}
