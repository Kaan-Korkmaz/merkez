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
  ['apptech', 'AppTech', '📱', 'Video Editörü', '#22d3ee', [k('Çalışma', D + 'apptech'), k('Ham videolar', D + 'apptech\\ham'), k('Biten videolar', D + 'apptech\\cikti')]],
  ['sistem', 'Sistem', '🖥', 'Sistem Yöneticisi', '#94a3b8', [k('Ajan ofisi', D + 'ajan-ofisi'), k('Merkez', D + 'merkez')]],
  ['sekreter', 'Sekreter', '📬', 'Sekreter', '#e879f9', []],
  ['molam', 'SabırSayar', '☕', 'SabırSayar Sorumlusu', '#7fd6a4', [k('Uygulama', D + 'merkez\\app\\sabirsayar')]],
  ['fikirbulucu', 'FikirBulucu', '💡', 'Fikir Ortağı', '#8b9dff', []],
  ['videoeditor', 'Video Editörü', '✂️', 'Video Editörü', '#a3e635', [k('Çalışma', D + 'DENEME OLACAK BURASI'), k('Biten videolar', D + 'DENEME OLACAK BURASI\\Cikti')]],
  ['acomediax', 'ACOMEDIAX', '🎞️', 'Müşteri Sorumlusu', '#e60f19', [k('Ana klasör', D + 'ACOMEDIX'), k('Gönderilecek videolar', D + 'ACOMEDIX\\1 Gonderilecek Videolar'), k('Kurgular', D + 'DENEME OLACAK BURASI\\Edit\\musteri-ornekleri')]],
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
// 'acik' | 'kapali' | 'baglaniyor'. Kapalı demek için sunucudan taze haber gerekir (teyitMs); yoksa bağlantı telefonda kopuktur.
export function pcDurumu(pc, simdiMs = Date.now()) {
  if (pcAcikMi(pc, simdiMs)) return 'acik';
  const t = pc?.teyitMs; if (!t || simdiMs - t > 3 * 60 * 1000) return 'baglaniyor';
  return t - (pc.sonGorulmeMs || 0) >= 3 * 60 * 1000 ? 'kapali' : 'baglaniyor';
}
export const PC_YAZI = { acik: 'PC açık', kapali: 'PC kapalı', baglaniyor: 'Bağlanıyor' };

// Ana ekrandaki iki bilgisayar. 2. PC'nin haberi Main PC'den gelir: Main PC kapalıysa 2. PC bilinemez.
export function pcListesi(pc, simdiMs = Date.now()) {
  const d = pcDurumu(pc, simdiMs), i = pc?.pc2;
  const iki = !i ? 'yok' : d !== 'acik' ? 'bilinmiyor' : !i.acik ? 'kapali' : i.calisiyor ? 'calisiyor' : 'acik';
  return [{ ad: 'Main PC', durum: d, yazi: { acik: 'açık', kapali: 'kapalı', baglaniyor: 'bağlanıyor' }[d] },
    { ad: '2. PC', durum: iki, yazi: { yok: 'kurulmadı', bilinmiyor: 'bilinmiyor', kapali: 'kapalı', acik: 'açık', calisiyor: 'edit yapıyor' }[iki] }];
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
// Ayrıca: CEO'nun bir işte takılıp "acik" bıraktığı not (merkez.mjs durum <id> acik "<soru>") da sorudur;
// o soru notun içinde gömülü kalmaz, burada çıkar (notId dolu) ve cevap aynı işi yeniden başlatır.
export function bekleyenSorular(projeler, notlar = []) {
  const sonuc = [];
  for (const p of projeOzeti(projeler, [])) {
    for (const n of notlar) {
      if (n.projeId !== p.id || n.durum !== 'acik' || n.kuyruk || !String(n.sonuc ?? '').trim()) continue;
      sonuc.push({ projeId: p.id, projeAd: p.ad, kim: kimMetni(p, n.calisan), soru: String(n.sonuc).trim(), notId: n.id, is: notOzet(n.metin, 60) });
    }
    const cevaplanan = new Set(p.cevaplanan ?? []);
    for (const m of raporMaddeleri(p.rapor)) {
      if (!m.startsWith('❓')) continue;
      const soru = m.replace(/^❓\s*/, '').trim();
      if (soru && !cevaplanan.has(soru)) sonuc.push({ projeId: p.id, projeAd: p.ad, kim: kimMetni(p), soru });
    }
  }
  return sonuc;
}

// Mesajın sahibi, her kartın başında aynı kalıpta: "CEO · proje" (Genel Müdür'de tek ad).
export function kimMetni(p, calisan) {
  if (!p) return 'Bilinmeyen proje';
  const ceo = calisan || p.ceo;
  return !ceo || ceo === p.ad ? p.ad : `${ceo} · ${p.ad}`;
}

// Biten işin sonucu tek kalıpta yazılır: "Yapıldı: … · Kaldı: … · Çıktı: …" (Kaldı ve Çıktı yoksa yazılmaz).
// Ekranda her parça ayrı etiketli satır olur. Etiketsiz eski sonuçlar tek "Yapıldı" satırı sayılır.
const SONUC_ETIKET = { 'yapıldı': 'yapildi', 'kaldı': 'kaldi', 'çıktı': 'cikti' };
const BOS_PARCA = /^(yok|-|—|hiç|hiçbir şey)\.?$/i;
export function sonucParcala(sonuc) {
  const s = String(sonuc ?? '').trim();
  if (!s) return [];
  const re = /(?:^|\s*[·•|\n]\s*)(Yapıldı|Kaldı|Çıktı)\s*:\s*/giu;
  const isaret = [...s.matchAll(re)];
  if (!isaret.length) return [{ tur: 'yapildi', metin: s }];
  const parcalar = [];
  const bas = s.slice(0, isaret[0].index).trim();
  if (bas) parcalar.push({ tur: 'yapildi', metin: bas });
  isaret.forEach((m, i) => {
    const metin = s.slice(m.index + m[0].length, isaret[i + 1]?.index ?? s.length).trim();
    if (metin && !BOS_PARCA.test(metin)) parcalar.push({ tur: SONUC_ETIKET[m[1].toLocaleLowerCase('tr')], metin });
  });
  return parcalar;
}

// Soru tek kalıpta: "<soru>? Evet: <ne olur> · Hayır: <ne olur>". Ekranda soru üstte, iki sonuç altında ayrı satır.
export function soruParcala(soru) {
  const s = String(soru ?? '').trim();
  const m = s.match(/^([\s\S]*?)\s*[·•|\n-]?\s*Evet\s*:\s*([\s\S]*?)\s*[·•|\n]\s*Hayır\s*:\s*([\s\S]*)$/u);
  if (!m || !m[1].trim()) return { soru: s, evet: null, hayir: null };
  return { soru: m[1].trim(), evet: m[2].trim() || null, hayir: m[3].trim().replace(/\s*Cevap\s*:.*$/u, '') || null };
}

// Not sorusuna cevap: nota ek olarak yazılır; iş yeniden başlayınca görev metnine girer.
export function soruEki(soru, cevap) {
  return `CEO'nun sorusu: ${soru}\nKaan'ın cevabı: ${cevap}`;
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

// "Bekleyen iş yok" altında: en son biten işin tek cümlelik özeti (sonucun "Yapıldı" kısmı; sonuç yoksa işin kendisi).
export function sonBitenCumle(notlar, projeId) {
  const s = sonIslem(notlar, projeId);
  if (!s) return null;
  const yapildi = sonucParcala(s.metin).find((x) => x.tur === 'yapildi')?.metin || s.metin;
  let cumle = notOzet(String(yapildi).replace(/\s+/g, ' ').trim(), 140);
  if (cumle && !/[.!?…]$/.test(cumle)) cumle += '.';
  return { cumle: cumle.charAt(0).toLocaleUpperCase('tr') + cumle.slice(1), zaman: s.zaman };
}

// Rapor / anlık durum satırlarını türüne ayırır: baştaki işaret (✅ ⏳ ⚠️ ➡️ ❓ …) ekranda emoji yerine renkli im olur.
const IMLER = [['✅', 'bitti'], ['⏳', 'suruyor'], ['⚠️', 'eksik'], ['⚠', 'eksik'], ['➡️', 'sirada'], ['➡', 'sirada'], ['❓', 'soru'],
  ['💤', 'bosta'], ['🔧', 'adim'], ['💬', 'mesaj'], ['📋', 'sayi'], ['📝', 'gunluk']];
export function raporSatirlari(metin) {
  return raporMaddeleri(metin).map((m) => {
    for (const [im, tur] of IMLER) {
      if (m.startsWith(im)) return { tur, metin: m.slice(im.length).replace(/^️?\s*/, '').trim() };
    }
    return { tur: 'duz', metin: m };
  });
}

// Projenin tek bakışlık durumu (kart üstündeki lamba ve etiket).
// p: projeOzeti satırı; terminaller: köprünün bildirdiği açık görev terminalleri; soru: bu projede bekleyen soru sayısı.
export function projeDurumu(p, terminaller = [], soru = 0) {
  if (terminaller.some((t) => t.projeId === p.id && !t.bitti)) return { tur: 'calisiyor', etiket: 'Çalışıyor' };
  if (soru > 0) return { tur: 'soru', etiket: soru > 1 ? `${soru} soru bekliyor` : 'Cevabını bekliyor' };
  if (p.yapiliyor > 0) return { tur: 'suruyor', etiket: `${p.yapiliyor} iş yapılıyor` };
  if (p.kuyrukta > 0) return { tur: 'sirada', etiket: 'PC sırasında' };
  if (p.acik > 0) return { tur: 'sirada', etiket: `${p.acik} not bekliyor` };
  return { tur: 'bosta', etiket: 'Boşta' };
}

// Projede son biten işler (en yeni önce; rapor istekleri hariç): proje sayfasındaki "Bitenler".
export function bitenIsler(notlar, projeId, adet = 6) {
  const ms = (t) => t?.toMillis?.() ?? (typeof t === 'number' ? t : 0);
  return (notlar ?? []).filter((n) => n.projeId === projeId && n.durum === 'bitti' && !String(n.metin ?? '').startsWith('Durum raporu:'))
    .sort((a, b) => ms(b.guncelleme) - ms(a.guncelleme)).slice(0, adet);
}

export const renkGuvenli = (r) => (/^#[0-9a-f]{3,8}$/i.test(String(r ?? '')) ? r : '#d2b77f');

// ---- Dosya / görsel ekleri ----
// İçerik Firestore'da merkez/{uid}/dosyalar/{id} belgesinde base64 durur (belge sınırı 1 MiB → ham en çok 700 KB);
// notta ve ekte yalnız künye ({ id, ad, tur, boyut }) bulunur. Köprü işi başlatırken dosyayı PC'ye indirir.
export const DOSYA_SINIR = 700 * 1024;
export const DOSYA_ADET = 6;

// Windows'ta dosya adı olabilecek hale getirir (yol ayırıcı, yasak karakter ve baştaki nokta gider).
export function dosyaAdiGuvenli(ad) {
  const t = String(ad ?? '').replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').replace(/^[.\s]+/, '').replace(/[.\s]+$/, '').slice(-80);
  return t || 'dosya';
}

// Notun bütün dosyaları: işle birlikte eklenenler + sonradan yazılan eklerdekiler (aynı dosya bir kez).
export function notDosyalari(not) {
  const gorulen = new Set();
  return [...(not?.dosyalar ?? []), ...(not?.ekler ?? []).flatMap((e) => e.dosyalar ?? [])]
    .filter((d) => d && d.id && !gorulen.has(d.id) && gorulen.add(d.id));
}

export function boyutMetni(b) {
  const n = Number(b) || 0;
  return n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1).replace('.', ',')} MB` : `${Math.max(1, Math.round(n / 1024))} KB`;
}

// Kişi listesi: Genel Müdür ve Sekreter hep üstte; diğerleri en son konuşulan önce, hiç konuşulmayanlar proje sırasıyla.
// "Terminalin kapanmasına 54 dk kaldı". Bekleyen işi varsa kapanmaz; bilgi yoksa boş.
export function kalanMetni({ kapanacak, terminalIs }, simdi = Date.now()) {
  if (terminalIs > 0) return 'Bekleyen işi var, kapanmaz';
  if (!kapanacak) return '';
  const dk = Math.ceil((kapanacak - simdi) / 60000);
  return dk > 0 ? `Terminalin kapanmasına ${dk} dk kaldı` : 'Terminal kapanıyor';
}
export const SABIT = ['gm', 'sekreter', 'fikirbulucu'];
const zamanMs = (t) => t?.toMillis?.() ?? (typeof t === 'number' ? t : 0);
export function sohbetSirasi(projeler, sohbetler = {}) {
  const yer = (p) => { const i = SABIT.indexOf(p.id); return i === -1 ? SABIT.length : i; };
  return [...projeler].sort((a, b) => yer(a) - yer(b)
    || (yer(a) < SABIT.length ? 0 : zamanMs(sohbetler[b.id]?.sonZaman) - zamanMs(sohbetler[a.id]?.sonZaman))
    || (a.sira ?? 99) - (b.sira ?? 99));
}
// Ana sayfadaki aktif projeler: çalışan ya da son 1 saatte konuşulan. "Bitti" denince Kaan yeniden yazana kadar gelmez.
export const AKTIF_MS = 3600 * 1000;
export function calisiyorMu(id, s, pc, simdiMs = Date.now()) {
  if (!pc || pcDurumu(pc, simdiMs) === 'kapali') return false;
  return !!s?.calisiyor || s?.arkada > 0 || (pc.terminaller ?? []).some((t) => t.projeId === id && !t.gm && !t.bitti);
}
export function aktifMi(s, calisiyor, simdiMs = Date.now()) {
  const kapat = zamanMs(s?.anaKapat);
  if (kapat && kapat >= zamanMs(s.benZaman)) return false;
  return calisiyor || simdiMs - zamanMs(s?.sonZaman) < AKTIF_MS;
}
export function okunmadi(s) {
  return !!s && s.sonKim === 'ceo' && zamanMs(s.sonZaman) > zamanMs(s.okundu);
}

// CEO mesajı: kaçışlanır; yalnız kalın, kod, madde imi ve http(s) bağlantısı biçimlenir.
const KAC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export function mesajHTML(metin) {
  return String(metin ?? '').replace(/[&<>"']/g, (c) => KAC[c])
    .replace(/^#{1,4} +(.+)$/gm, '<b>$1</b>')
    .replace(/^[-*] +/gm, '• ')
    .replace(/`([^`\n]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*\n]+)\*\*/g, '<b>$1</b>')
    .replace(/https?:\/\/[^\s<]+?(?=[.,;:!?)]*(?:\s|<|$))/g, (u) => `<a href="${u}" target="_blank" rel="noopener">${u}</a>`);
}
