import Foundation

/// Hangi fotoğrafa ne karar verildi. Her kaydırmada dosyaya yazılır; uygulama kapansa da kaldığı yerden sürer.
struct Defter: Codable, Equatable {
    enum Karar: String, Codable { case kalsin, silinsin, dosyalansin }
    struct Adim: Codable, Equatable { var id: String; var karar: Karar }

    private(set) var kalan: Set<String> = []
    private(set) var silinecek: [String] = []
    private(set) var gecmis: [Adim] = []

    /// Fotoğraf -> kategori. Dosyadakiler desteye ve silme listesine hiç girmez.
    private(set) var dosya: [String: String] = [:]
    /// iPhone albümüne henüz işlenmemiş değişiklikler; uygulama kapanırsa açılışta tamamlanır.
    private(set) var yazilacak: Set<String> = []
    /// Kategori -> iPhone albümünün kimliği (albümün adı değişse de bulunur).
    var albumler: [String: String] = [:]

    init() {}
    /// Eski sürümün kaydı da okunur: eksik alan hata değildir, yoksa kaldığı yer kaybolurdu.
    init(from d: Decoder) throws {
        let k = try d.container(keyedBy: CodingKeys.self)
        kalan = try k.decodeIfPresent(Set<String>.self, forKey: .kalan) ?? []
        silinecek = try k.decodeIfPresent([String].self, forKey: .silinecek) ?? []
        gecmis = try k.decodeIfPresent([Adim].self, forKey: .gecmis) ?? []
        dosya = try k.decodeIfPresent([String: String].self, forKey: .dosya) ?? [:]
        yazilacak = try k.decodeIfPresent(Set<String>.self, forKey: .yazilacak) ?? []
        albumler = try k.decodeIfPresent([String: String].self, forKey: .albumler) ?? [:]
    }

    func gorduMu(_ id: String) -> Bool { kalan.contains(id) || dosya[id] != nil || silinecek.contains(id) }

    /// Desteden kategoriye koyar.
    mutating func dosyala(_ kategori: String, _ id: String) {
        guard !gorduMu(id) else { return }
        dosya[id] = kategori; yazilacak.insert(id); adim(id, .dosyalansin)
    }
    /// Dosyadaki fotoğrafı başka kategoriye taşır; nil ise dosyadan çıkar ve normal kalır.
    mutating func tasi(_ id: String, _ kategori: String?) {
        dosya[id] = kategori; yazilacak.insert(id); gecmis.removeAll { $0.id == id }
        if kategori == nil { kalan.insert(id) }
    }
    mutating func yazildi(_ id: String, _ kategori: String?) { if dosya[id] == kategori { yazilacak.remove(id) } }
    /// iPhone albümü esastır: Fotoğraflar'da albüme eklenen dosyaya girer, albümden çıkarılan dosyadan çıkar.
    mutating func albumOku(_ uyeler: [(kategori: String, idler: Set<String>)]) {
        for (k, idler) in uyeler { for (id, v) in dosya where v == k && !idler.contains(id) && !yazilacak.contains(id) { dosya[id] = nil; kalan.insert(id) } }
        for (k, idler) in uyeler { for id in idler where dosya[id] == nil && !yazilacak.contains(id) { dosya[id] = k; kalan.remove(id); silinecek.removeAll { $0 == id }; gecmis.removeAll { $0.id == id } } }
    }
    private mutating func adim(_ id: String, _ k: Karar) {
        gecmis.append(Adim(id: id, karar: k))
        if gecmis.count > 200 { gecmis.removeFirst(gecmis.count - 200) }
    }

    mutating func karar(_ k: Karar, _ id: String) {
        guard !gorduMu(id) else { return }
        if k == .kalsin { kalan.insert(id) } else { silinecek.append(id) }
        adim(id, k)
    }
    /// Son kararı geri alır; geri gelen fotoğrafın kimliğini döndürür.
    mutating func geriAl() -> String? {
        guard let son = gecmis.popLast() else { return nil }
        kalan.remove(son.id); silinecek.removeAll { $0 == son.id }
        if dosya.removeValue(forKey: son.id) != nil { yazilacak.insert(son.id) }
        return son.id
    }
    /// Silme listesinden vazgeçilen fotoğraf kalır.
    mutating func vazgec(_ id: String) {
        silinecek.removeAll { $0 == id }; kalan.insert(id); gecmis.removeAll { $0.id == id }
    }
    /// iPhone sildikten sonra liste boşalır.
    mutating func silindi(_ idler: [String]) {
        let s = Set(idler)
        silinecek.removeAll { s.contains($0) }; gecmis.removeAll { s.contains($0.id) }
    }
    /// Galeride artık olmayan fotoğrafların kaydı tutulmaz.
    mutating func temizle(duran: Set<String>) {
        dosya = dosya.filter { duran.contains($0.key) }; yazilacak.formIntersection(duran)
        kalan.formIntersection(duran); silinecek.removeAll { !duran.contains($0) }; gecmis.removeAll { !duran.contains($0.id) }
    }
    /// Hepsi bittiğinde yeniden başlar; silinmeyi bekleyenler ve dosyadakiler yerinde durur.
    mutating func bastanBasla() { kalan = []; gecmis = [] }

    static func oku(_ yer: URL) -> Defter {
        (try? JSONDecoder().decode(Defter.self, from: Data(contentsOf: yer))) ?? Defter()
    }
    func yaz(_ yer: URL) { try? JSONEncoder().encode(self).write(to: yer, options: .atomic) }
}
