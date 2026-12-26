import Photos
import SwiftUI

let kategoriler = ["Main", "Aile", "İş", "Önemli"]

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
    private var sonuc: PHFetchResult<PHAsset>?
    private var esitleniyor = false
    private var bekleyenOkuma: Task<Void, Never>?

    override init() {
        #if DEBUG   // simülatör denemesi: kayıt silinse de albümlerden geri kurulmalı
        if ProcessInfo.processInfo.arguments.contains("-kaydiSil") { try? FileManager.default.removeItem(at: Self.yer) }
        #endif
        defter = Defter.oku(Self.yer); super.init()
    }

    func basla() async {
        let izin = await PHPhotoLibrary.requestAuthorization(for: .readWrite)
        guard izin == .authorized || izin == .limited else { hal = .izinYok; return }
        sinirli = izin == .limited
        if hal != .hazir { PHPhotoLibrary.shared().register(self) }
        yukle()
        hal = .hazir
        await esitle()
    }

    private func yukle() {
        let s = PHFetchOptions()
        s.sortDescriptors = [NSSortDescriptor(key: "creationDate", ascending: false)]
        let sonuc = PHAsset.fetchAssets(with: s)
        self.sonuc = sonuc
        var l: [PHAsset] = []
        l.reserveCapacity(sonuc.count)
        sonuc.enumerateObjects { a, _, _ in l.append(a) }
        hepsi = l; toplam = l.count
        // Kısmi izinde görünmeyen fotoğrafların kararı unutulmasın.
        if !sinirli { var d = defter; d.temizle(duran: Set(l.map(\.localIdentifier))); if d != defter { defter = d } }
        albumOku()
        sirala()
    }
    private func sirala() {
        let gorulen = defter.kalan.union(defter.silinecek).union(defter.dosya.keys)
        sira = hepsi.filter { !gorulen.contains($0.localIdentifier) }
    }

    nonisolated func photoLibraryDidChange(_ changeInstance: PHChange) {
        Task { @MainActor in
            // Yalnız fotoğraf eklenip silindiyse bütün galeri yeniden okunur; albüm değişikliği hafif okunur.
            if let s = self.sonuc, let f = changeInstance.changeDetails(for: s) {
                self.sonuc = f.fetchResultAfterChanges
                if !f.hasIncrementalChanges || f.insertedObjects.count + f.removedObjects.count > 0 { self.yukle(); return }
            }
            self.bekleyenOkuma?.cancel()
            self.bekleyenOkuma = Task {
                try? await Task.sleep(for: .seconds(1))
                if !Task.isCancelled { let once = self.defter.dosya; self.albumOku(); if once != self.defter.dosya { self.sirala() } }
            }
        }
    }

    func karar(_ k: Defter.Karar) {
        guard let ilk = sira.first else { return }
        defter.karar(k, ilk.localIdentifier)
        sira.removeFirst()
    }
    func dosyala(_ kategori: String) {
        guard let ilk = sira.first else { return }
        defter.dosyala(kategori, ilk.localIdentifier)
        sira.removeFirst()
        Task { await esitle() }
    }
    func tasi(_ a: PHAsset, _ kategori: String?) { defter.tasi(a.localIdentifier, kategori); Task { await esitle() } }
    func dosyadakiler(_ kategori: String) -> [PHAsset] { hepsi.filter { defter.dosya[$0.localIdentifier] == kategori } }
    func geriAl() { if defter.geriAl() != nil { sirala(); Task { await esitle() } } }

    // ---- iPhone albümleri: kategoriler Fotoğraflar uygulamasında gerçek albümdür, uygulama silinse de durur.
    private func album(_ kategori: String) -> PHAssetCollection? {
        if let id = defter.albumler[kategori], let a = PHAssetCollection.fetchAssetCollections(withLocalIdentifiers: [id], options: nil).firstObject { return a }
        let s = PHFetchOptions(); s.predicate = NSPredicate(format: "localizedTitle == %@", kategori)
        return PHAssetCollection.fetchAssetCollections(with: .album, subtype: .albumRegular, options: s).firstObject
    }
    private func albumOku() {
        guard !sinirli else { return }
        var d = defter, uyeler: [(kategori: String, idler: Set<String>)] = []
        for k in kategoriler {
            guard let a = album(k) else { continue }   // albüm silinmişse fotoğraflar ortaya dökülmez, kayıt korunur
            d.albumler[k] = a.localIdentifier
            var idler = Set<String>()
            PHAsset.fetchAssets(in: a, options: nil).enumerateObjects { x, _, _ in idler.insert(x.localIdentifier) }
            uyeler.append((k, idler))
        }
        d.albumOku(uyeler)
        if d != defter { defter = d }
    }
    /// Bekleyen kategori değişikliklerini albümlere yazar. Aynı değişiklik iki kez yazılsa da sonuç aynıdır.
    func esitle() async {
        guard !sinirli, !esitleniyor else { return }
        esitleniyor = true; defer { esitleniyor = false }
        while !defter.yazilacak.isEmpty {
            let hedef = defter.yazilacak.map { ($0, defter.dosya[$0]) }
            do {
                for k in kategoriler where album(k) == nil && hedef.contains(where: { $0.1 == k }) {
                    try await PHPhotoLibrary.shared().performChanges { PHAssetCollectionChangeRequest.creationRequestForAssetCollection(withTitle: k) }
                }
                var is_: [(PHAssetCollection, ekle: [PHAsset], cikar: [PHAsset])] = []
                for k in kategoriler {
                    guard let a = album(k) else { continue }
                    let s = PHFetchOptions(); s.predicate = NSPredicate(format: "localIdentifier IN %@", hedef.map(\.0))
                    var icinde = Set<String>()
                    PHAsset.fetchAssets(in: a, options: s).enumerateObjects { x, _, _ in icinde.insert(x.localIdentifier) }
                    var ekle: [PHAsset] = [], cikar: [PHAsset] = []
                    PHAsset.fetchAssets(withLocalIdentifiers: hedef.map(\.0), options: nil).enumerateObjects { x, _, _ in
                        let istenen = hedef.first { $0.0 == x.localIdentifier }?.1 == k, var_ = icinde.contains(x.localIdentifier)
                        if istenen && !var_ { ekle.append(x) }
                        if !istenen && var_ { cikar.append(x) }
                    }
                    if !ekle.isEmpty || !cikar.isEmpty { is_.append((a, ekle, cikar)) }
                }
                let yazilacaklar = is_
                if !yazilacaklar.isEmpty {
                    try await PHPhotoLibrary.shared().performChanges {
                        for (a, ekle, cikar) in yazilacaklar {
                            let r = PHAssetCollectionChangeRequest(for: a)
                            if !ekle.isEmpty { r?.addAssets(ekle as NSArray) }
                            if !cikar.isEmpty { r?.removeAssets(cikar as NSArray) }
                        }
                    }
                }
                var d = defter
                for (id, k) in hedef { d.yazildi(id, k) }
                for k in kategoriler { if let a = album(k) { d.albumler[k] = a.localIdentifier } }
                defter = d
            } catch { return }   // kayıt durur; bir sonraki değişiklikte ya da açılışta yeniden denenir
        }
    }
    func vazgec(_ a: PHAsset) { defter.vazgec(a.localIdentifier) }
    func bastanBasla() { defter.bastanBasla(); sirala() }

    var silinecekler: [PHAsset] {
        let s = Set(defter.silinecek)
        return hepsi.filter { s.contains($0.localIdentifier) && defter.dosya[$0.localIdentifier] == nil }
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
