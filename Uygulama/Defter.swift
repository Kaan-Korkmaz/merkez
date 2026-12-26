import Foundation

/// Hangi fotoğrafa ne karar verildi. Her kaydırmada dosyaya yazılır; uygulama kapansa da kaldığı yerden sürer.
struct Defter: Codable, Equatable {
    enum Karar: String, Codable { case kalsin, silinsin }
    struct Adim: Codable, Equatable { var id: String; var karar: Karar }

    private(set) var kalan: Set<String> = []
    private(set) var silinecek: [String] = []
    private(set) var gecmis: [Adim] = []

    func gorduMu(_ id: String) -> Bool { kalan.contains(id) || silinecek.contains(id) }

    mutating func karar(_ k: Karar, _ id: String) {
        guard !gorduMu(id) else { return }
        if k == .kalsin { kalan.insert(id) } else { silinecek.append(id) }
        gecmis.append(Adim(id: id, karar: k))
        if gecmis.count > 200 { gecmis.removeFirst(gecmis.count - 200) }
    }
    /// Son kararı geri alır; geri gelen fotoğrafın kimliğini döndürür.
    mutating func geriAl() -> String? {
        guard let son = gecmis.popLast() else { return nil }
        kalan.remove(son.id); silinecek.removeAll { $0 == son.id }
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
        kalan.formIntersection(duran); silinecek.removeAll { !duran.contains($0) }; gecmis.removeAll { !duran.contains($0.id) }
    }
    /// Hepsi bittiğinde yeniden başlar; silinmeyi bekleyenler listede durur.
    mutating func bastanBasla() { kalan = []; gecmis = [] }

    static func oku(_ yer: URL) -> Defter {
        (try? JSONDecoder().decode(Defter.self, from: Data(contentsOf: yer))) ?? Defter()
    }
    func yaz(_ yer: URL) { try? JSONEncoder().encode(self).write(to: yer, options: .atomic) }
}
