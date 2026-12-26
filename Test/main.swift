import Foundation
func dogru(_ v: Bool, _ ad: String) { print(v ? "tamam" : "HATA", ad); if !v { exit(1) } }
var d = Defter()
d.karar(.kalsin, "a"); d.karar(.silinsin, "b"); d.karar(.silinsin, "b")
dogru(d.silinecek == ["b"] && d.kalan == ["a"], "aynı fotoğraf bir kez sayılır")
let yer = FileManager.default.temporaryDirectory.appendingPathComponent("defter-test.json")
d.yaz(yer); dogru(Defter.oku(yer) == d, "kapanınca kaldığı yerden sürer")
dogru(d.geriAl() == "b" && !d.gorduMu("b"), "geri al")
d.karar(.silinsin, "b"); d.karar(.silinsin, "c"); d.vazgec("c")
dogru(d.silinecek == ["b"] && d.kalan.contains("c"), "listeden vazgeçilen kalır")
d.bastanBasla(); dogru(!d.gorduMu("a") && d.gorduMu("b"), "baştan başlayınca silinecekler durur")
d.silindi(["b"]); dogru(d.silinecek.isEmpty && d.geriAl() == nil, "silinen geri al'a düşmez")
d.karar(.kalsin, "x"); d.temizle(duran: ["y"]); dogru(!d.gorduMu("x"), "galeride olmayan unutulur")
