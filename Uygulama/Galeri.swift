import Photos
import SwiftUI

@MainActor
final class Galeri: NSObject, ObservableObject, PHPhotoLibraryChangeObserver {
    enum Hal { case bekliyor, izinYok, hazir }
    @Published var hal: Hal = .bekliyor
    @Published var sinirli = false
    @Published var sira: [PHAsset] = []      // karar bekleyenler, en yeniden en eskiye
    @Published var toplam = 0
    @Published var defter: Defter { didSet { defter.yaz(Self.yer) } }
    @Published var siliyor = false
    @Published var hata: String?

    private static let yer = URL.documentsDirectory.appendingPathComponent("defter.json")
    private let onbellek = PHCachingImageManager()
    private var hepsi: [PHAsset] = []

    override init() { defter = Defter.oku(Self.yer); super.init() }

    func basla() async {
        let izin = await PHPhotoLibrary.requestAuthorization(for: .readWrite)
        guard izin == .authorized || izin == .limited else { hal = .izinYok; return }
        sinirli = izin == .limited
        if hal != .hazir { PHPhotoLibrary.shared().register(self) }
        yukle()
        hal = .hazir
    }

    private func yukle() {
        let s = PHFetchOptions()
        s.sortDescriptors = [NSSortDescriptor(key: "creationDate", ascending: false)]
        let sonuc = PHAsset.fetchAssets(with: s)
        var l: [PHAsset] = []
        l.reserveCapacity(sonuc.count)
        sonuc.enumerateObjects { a, _, _ in l.append(a) }
        hepsi = l; toplam = l.count
        // Kısmi izinde görünmeyen fotoğrafların kararı unutulmasın.
        if !sinirli { var d = defter; d.temizle(duran: Set(l.map(\.localIdentifier))); if d != defter { defter = d } }
        sirala()
    }
    private func sirala() {
        let gorulen = defter.kalan.union(defter.silinecek)
        sira = hepsi.filter { !gorulen.contains($0.localIdentifier) }
    }

    nonisolated func photoLibraryDidChange(_ changeInstance: PHChange) {
        Task { @MainActor in self.yukle() }
    }

    func karar(_ k: Defter.Karar) {
        guard let ilk = sira.first else { return }
        defter.karar(k, ilk.localIdentifier)
        sira.removeFirst()
    }
    func geriAl() { if defter.geriAl() != nil { sirala() } }
    func vazgec(_ a: PHAsset) { defter.vazgec(a.localIdentifier) }
    func bastanBasla() { defter.bastanBasla(); sirala() }

    var silinecekler: [PHAsset] {
        let s = Set(defter.silinecek)
        return hepsi.filter { s.contains($0.localIdentifier) }
    }

    /// iPhone tek bir onay sorar; onaylanırsa fotoğraflar "Son Silinenler" albümüne gider.
    func sil() async {
        let l = silinecekler
        guard !l.isEmpty, !siliyor else { return }
        siliyor = true; hata = nil
        do {
            try await PHPhotoLibrary.shared().performChanges { PHAssetChangeRequest.deleteAssets(l as NSArray) }
            defter.silindi(l.map(\.localIdentifier))
            yukle()
        } catch {
            if (error as? PHPhotosError)?.code != .userCancelled { hata = "Silinemedi. Tekrar dene." }
        }
        siliyor = false
    }

    func resim(_ a: PHAsset, boyut: CGSize, ver: @escaping (UIImage) -> Void) -> PHImageRequestID {
        let s = PHImageRequestOptions()
        s.isNetworkAccessAllowed = true   // iCloud'daki asıl fotoğraf gerekirse iner
        s.deliveryMode = .opportunistic
        return onbellek.requestImage(for: a, targetSize: boyut, contentMode: .aspectFit, options: s) { r, _ in if let r { ver(r) } }
    }
    func birak(_ id: PHImageRequestID) { onbellek.cancelImageRequest(id) }
}
