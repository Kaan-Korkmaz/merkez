// Telefon uyuyunca ya da internet kesilip gelince Firestore bağlantısı donabiliyor: ekranda eski bilgi kalır, mesaj kuyrukta bekler.
// PC dakikada bir sinyal yazdığı için sunucudan 90 sn haber gelmemesi donma sayılır; bağlantı kesilip yeniden kurulur.
const sinirli = (is, ms) => Promise.race([Promise.resolve().then(is).catch(() => {}), new Promise((r) => setTimeout(r, ms))]);
export function tazeleyici({ kes, bagla, teyit, gorunur, simdi = Date.now, sinir = 5000 }) {
  let son = -Infinity, suruyor = false;
  const f = async (donus = false) => {   // donus: uygulama öne geldi ya da internet döndü, daha sabırsız davranılır
    const t = simdi();
    if (suruyor || !gorunur() || t - teyit() < (donus ? 65000 : 90000) || t - son < 20000) return false;
    suruyor = true; son = t;
    try { await sinirli(kes, sinir); } finally { await sinirli(bagla, sinir); suruyor = false; }
    return true;
  };
  // Yeniden bağlanıldı ama 25 sn'dir sunucudan ses yok: bağlantıyı yenilemek yetmemiş.
  f.takildi = () => son > 0 && gorunur() && teyit() < son && simdi() - son >= 25000;
  return f;
}
