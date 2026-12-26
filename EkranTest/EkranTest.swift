import XCTest

/// Simülatörde baştan sona kullanır: izin, kaydırma, geri alma, kaldığı yerden sürme, gerçek silme, baştan başlama.
final class EkranTest: XCTestCase {
    let app = XCUIApplication(), sistem = XCUIApplication(bundleIdentifier: "com.apple.springboard")
    override func setUp() { continueAfterFailure = false }

    func cek(_ ad: String) {
        try? FileManager.default.createDirectory(atPath: "/tmp/ekran", withIntermediateDirectories: true)
        try? XCUIScreen.main.screenshot().pngRepresentation.write(to: URL(fileURLWithPath: "/tmp/ekran/\(ad).png"))
    }
    func kaldi(_ n: Int, _ ne: String) {
        let var_ = app.staticTexts["\(n) fotoğraf kaldı"].waitForExistence(timeout: 8)
        if !var_ { cek("hata") }
        XCTAssertTrue(var_, "\(ne): \(n) fotoğraf kalmalıydı")
    }
    func kaydir(_ dx: CGFloat) {
        // Parmak ekranın içinde kalır: ortanın iki yanına eşit uzaklıkta başlar ve biter.
        let orta = app.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.4))
        orta.withOffset(CGVector(dx: -dx / 2, dy: 0)).press(forDuration: 0.05, thenDragTo: orta.withOffset(CGVector(dx: dx / 2, dy: 0)))
    }
    func sistemDugmesi(_ adlar: [String]) {
        for _ in 0..<15 {
            for a in adlar { for y in [sistem, app] where y.buttons[a].exists { y.buttons[a].tap(); return } }
            sleep(1)
        }
        cek("hata"); XCTFail("sistem düğmesi çıkmadı: \(adlar)")
    }

    func testBastanSona() {
        app.launch()
        sistemDugmesi(["Allow Full Access"])
        let baslik = app.staticTexts.matching(NSPredicate(format: "label ENDSWITH 'fotoğraf kaldı'")).firstMatch
        XCTAssertTrue(baslik.waitForExistence(timeout: 20))
        let n = Int(baslik.label.split(separator: " ")[0])!
        XCTAssertGreaterThan(n, 3)
        sleep(2); cek("1-ilk")

        kaydir(-230); kaldi(n - 1, "sola kaydır")
        kaydir(230); kaldi(n - 2, "sağa kaydır")
        kaydir(40); kaldi(n - 2, "az kaydırma karar sayılmaz")
        app.buttons["Son kararı geri al"].tap(); kaldi(n - 1, "geri al")
        app.buttons["Sil"].tap(); kaldi(n - 2, "Sil düğmesi")
        sleep(1); cek("2-iki-silinecek")

        app.terminate(); app.launch()
        kaldi(n - 2, "kapatıp açınca kaldığı yerden")

        yukari(); kaldi(n - 3, "yukarı kaydır: Main")
        app.buttons["Aile dosyasına koy"].tap(); kaldi(n - 4, "Aile tuşu")
        app.buttons["Son kararı geri al"].tap(); kaldi(n - 3, "kategoriyi geri al")
        app.buttons["Aile dosyasına koy"].tap(); kaldi(n - 4, "yeniden Aile")
        app.buttons["İş dosyasına koy"].tap(); kaldi(n - 5, "İş tuşu")

        app.buttons["Silinecek 2 fotoğrafı gör"].tap()
        XCTAssertTrue(app.buttons["2 fotoğrafı sil"].waitForExistence(timeout: 5))
        sleep(2); cek("3-silinecekler")
        app.buttons["2 fotoğrafı sil"].tap()
        sistemDugmesi(["Delete", "Delete 2 Photos"])
        XCTAssertTrue(app.buttons["2 fotoğrafı sil"].waitForNonExistence(timeout: 10), "silme bitmedi")
        kaldi(n - 5, "silindikten sonra")

        for _ in 0..<(n - 5) { app.buttons["Kalsın"].tap(); sleep(1) }
        XCTAssertTrue(app.buttons["Tekrar başla"].waitForExistence(timeout: 5), "bitince sormalı")
        app.buttons["Tekrar başla"].tap(); kaldi(n - 5, "tekrar başlayınca dosyadakiler gelmez")

        app.buttons["Dosyalarım"].tap()
        for k in ["Main, 1 öğe", "Aile, 1 öğe", "İş, 1 öğe", "Önemli, 0 öğe"] { varMi(k) }
        sleep(1); cek("4-dosyalarim")
        app.buttons["Main, 1 öğe"].tap(); varMi("Büyüt"); sleep(1); cek("5-main")
        app.buttons["Büyüt"].firstMatch.tap(); varMi("Taşı"); sleep(2); cek("6-buyuk")
        app.buttons["Taşı"].tap(); varMi("Önemli"); sleep(1); cek("7-tasi")
        app.buttons["Önemli"].tap(); sleep(3)

        // Kayıt tamamen silinse bile kategoriler iPhone albümlerinden geri gelmeli.
        app.terminate(); app.launchArguments = ["-kaydiSil"]; app.launch()
        kaldi(n - 5, "kayıt silinince albümlerden okunur")
        app.buttons["Dosyalarım"].tap()
        for k in ["Main, 0 öğe", "Aile, 1 öğe", "İş, 1 öğe", "Önemli, 1 öğe"] { varMi(k) }
    }
    func varMi(_ ad: String) { let v = app.buttons[ad].firstMatch.waitForExistence(timeout: 8); if !v { cek("hata") }; XCTAssertTrue(v, "yok: \(ad)") }
    func yukari() {
        let b = app.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.6))
        b.press(forDuration: 0.05, thenDragTo: b.withOffset(CGVector(dx: 0, dy: -260)))
    }
}
