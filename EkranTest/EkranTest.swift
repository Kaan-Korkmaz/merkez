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

        app.buttons["Silinecek 2 fotoğrafı gör"].tap()
        XCTAssertTrue(app.buttons["2 fotoğrafı sil"].waitForExistence(timeout: 5))
        sleep(2); cek("3-silinecekler")
        app.buttons["2 fotoğrafı sil"].tap()
        sleep(2); cek("4-iphone-onayi")
        sistemDugmesi(["Delete", "Delete 2 Photos"])
        XCTAssertTrue(app.buttons["2 fotoğrafı sil"].waitForNonExistence(timeout: 10), "silme bitmedi")
        kaldi(n - 2, "silindikten sonra")

        for i in 1..<(n - 2) { app.buttons["Kalsın"].tap(); kaldi(n - 2 - i, "Kalsın düğmesi") }
        app.buttons["Kalsın"].tap()
        XCTAssertTrue(app.buttons["Tekrar başla"].waitForExistence(timeout: 5), "bitince sormalı")
        sleep(1); cek("5-bitti")
        app.buttons["Tekrar başla"].tap(); kaldi(n - 2, "tekrar başla")
    }
}
