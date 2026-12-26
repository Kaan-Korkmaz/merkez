import AVKit
import Photos
import SwiftUI

@main
struct FotoAyikla: App {
    @StateObject private var galeri = Galeri()
    var body: some Scene {
        WindowGroup { AnaEkran().environmentObject(galeri).preferredColorScheme(.dark).tint(.white) }
    }
}

let kirmizi = Color(red: 0.93, green: 0.36, blue: 0.33), yesil = Color(red: 0.36, green: 0.78, blue: 0.52), sari = Color(red: 0.96, green: 0.76, blue: 0.32)
let simge = ["Main": "star.fill", "Aile": "heart.fill", "İş": "briefcase.fill", "Önemli": "flag.fill"]
enum Yon: Equatable { case sil, kal, dosya(String) }

struct AnaEkran: View {
    @EnvironmentObject var g: Galeri
    @State private var liste = false
    @State private var dosyalar = false

    var body: some View {
        ZStack {
            Color.black.ignoresSafeArea()
            switch g.hal {
            case .bekliyor: ProgressView()
            case .izinYok: IzinYok()
            case .hazir:
                VStack(spacing: 14) {
                    ust
                    if g.sira.isEmpty { Bitti(liste: $liste) } else { Deste() }
                }
                .padding(.horizontal, 14).padding(.bottom, 8)
            }
        }
        .task { await g.basla() }
        .sheet(isPresented: $liste) { SilinecekListe() }
        .sheet(isPresented: $dosyalar) { Dosyalarim() }
    }

    private var ust: some View {
        HStack {
            VStack(alignment: .leading, spacing: 2) {
                Text(g.sira.isEmpty ? "Hepsine baktın" : "\(g.sira.count) fotoğraf kaldı").font(.headline)
                if g.sinirli { Text("Yalnız izin verdiğin fotoğrafları görüyorum").font(.caption).foregroundStyle(.secondary) }
            }
            Spacer()
            Button { dosyalar = true } label: {
                Image(systemName: "folder.fill").font(.headline).foregroundStyle(sari).frame(width: 48, height: 44).background(Color(white: 0.16), in: Capsule())
            }.accessibilityLabel("Dosyalarım")
            if !g.defter.silinecek.isEmpty {
                Button { liste = true } label: {
                    Label("\(g.defter.silinecek.count)", systemImage: "trash.fill").font(.headline.monospacedDigit())
                        .padding(.horizontal, 16).frame(height: 44).background(kirmizi, in: Capsule())
                }.accessibilityLabel("Silinecek \(g.defter.silinecek.count) fotoğrafı gör")
            }
        }.frame(minHeight: 48)
    }
}

/// Üstteki kart parmakla kayar: sola silinir, sağa kalır, yukarı Main'e gider.
struct Deste: View {
    @EnvironmentObject var g: Galeri
    @State private var kay: CGSize = .zero
    @State private var ucuyor = false
    @State private var hedef = "Main"
    @GestureState private var basili = false
    @Environment(\.accessibilityReduceMotion) private var hareketsiz

    var body: some View {
        VStack(spacing: 16) {
            GeometryReader { ekran in
                ZStack {
                    ForEach(Array(g.sira.prefix(3).enumerated()).reversed(), id: \.element.localIdentifier) { i, a in
                        Kart(asset: a, ustte: i == 0)
                            .overlay { if i == 0 { damga } }
                            .scaleEffect(i == 0 ? 1 : 0.96)
                            .opacity(i < 2 ? 1 : 0)
                            .offset(i == 0 ? kay : .zero)
                            .rotationEffect(.degrees(i == 0 ? Double(kay.width / 24) : 0), anchor: .bottom)
                            .allowsHitTesting(i == 0)
                    }
                }
                .contentShape(Rectangle())
                .gesture(
                    DragGesture(minimumDistance: 8)
                        .updating($basili) { _, b, _ in b = true }
                        .onChanged { if !ucuyor { let t = $0.translation; kay = -t.height > abs(t.width) ? CGSize(width: t.width * 0.4, height: t.height) : CGSize(width: t.width, height: t.height * 0.25) } }
                        .onEnded { d in
                            guard !ucuyor else { return }
                            let yer = d.translation.width, hiz = d.predictedEndTranslation.width, yukari = -d.translation.height
                            if yukari > abs(yer) {
                                if yukari > 110 || (yukari > 30 && -d.predictedEndTranslation.height > 380) { ucur(.dosya("Main"), ekran.size) }
                                else { withAnimation(.spring(duration: 0.35)) { kay = .zero } }
                            } else if abs(yer) > ekran.size.width * 0.28 || abs(hiz) > ekran.size.width * 0.8, yer * hiz > 0 {
                                ucur(yer < 0 ? .sil : .kal, ekran.size)
                            } else { withAnimation(.spring(duration: 0.35)) { kay = .zero } }
                        })
                // Kaydırma yarıda kesilirse (arama, bildirim) kart asılı kalmasın.
                .onChange(of: basili) { _, b in if !b, !ucuyor, kay != .zero { withAnimation(.spring(duration: 0.35)) { kay = .zero } } }
                .overlay(alignment: .bottom) { dugmeler(ekran.size).padding(.bottom, 18) }
            }
            HStack(spacing: 8) {
                ForEach(kategoriler, id: \.self) { k in
                    Button { ucur(.dosya(k), CGSize(width: 400, height: 900)) } label: {
                        VStack(spacing: 4) { Image(systemName: simge[k]!).font(.system(size: 17, weight: .semibold)).foregroundStyle(sari); Text(k).font(.footnote.weight(.semibold)).foregroundStyle(.white) }
                            .frame(maxWidth: .infinity).frame(height: 56).background(Color(white: 0.14), in: RoundedRectangle(cornerRadius: 16))
                    }.accessibilityLabel("\(k) dosyasına koy")
                }
            }
        }
    }

    private var damga: some View {
        let yukari = -kay.height > abs(kay.width), guc = min(1, (yukari ? -kay.height : abs(kay.width)) / 110)
        let renk = yukari ? sari : kay.width < 0 ? kirmizi : yesil
        return ZStack {
            RoundedRectangle(cornerRadius: 26).fill(renk.opacity(0.35 * guc))
            Text(yukari ? hedef : kay.width < 0 ? "Sil" : "Kalsın").font(.system(size: 44, weight: .bold)).opacity(guc)
        }.allowsHitTesting(false)
    }

    private func dugmeler(_ en: CGSize) -> some View {
        HStack(spacing: 22) {
            yuvarlak("xmark", kirmizi, "Sil") { ucur(.sil, en) }
            yuvarlak("arrow.uturn.backward", .white.opacity(0.22), "Son kararı geri al", kucuk: true) { withAnimation(.spring(duration: 0.35)) { g.geriAl() } }
                .disabled(g.defter.gecmis.isEmpty).opacity(g.defter.gecmis.isEmpty ? 0.4 : 1)
            yuvarlak("checkmark", yesil, "Kalsın") { ucur(.kal, en) }
        }
    }
    private func yuvarlak(_ simge: String, _ renk: Color, _ ad: String, kucuk: Bool = false, _ yap: @escaping () -> Void) -> some View {
        Button(action: yap) {
            Image(systemName: simge).font(.system(size: kucuk ? 18 : 24, weight: .bold)).foregroundStyle(.white)
                .frame(width: kucuk ? 50 : 66, height: kucuk ? 50 : 66)
                .background(renk, in: Circle()).background(.ultraThinMaterial, in: Circle())
        }.accessibilityLabel(ad)
    }

    private func ucur(_ k: Yon, _ en: CGSize) {
        guard !ucuyor else { return }
        ucuyor = true
        UIImpactFeedbackGenerator(style: k == .sil ? .medium : .light).impactOccurred()
        let son: CGSize
        switch k {
        case .sil: son = CGSize(width: -en.width * 1.5, height: kay.height)
        case .kal: son = CGSize(width: en.width * 1.5, height: kay.height)
        case .dosya(let ad): hedef = ad; son = CGSize(width: 0, height: -en.height * 1.3)
        }
        withAnimation(.easeIn(duration: hareketsiz ? 0.01 : 0.2)) { kay = son }
        Task { @MainActor in
            try? await Task.sleep(for: .milliseconds(hareketsiz ? 20 : 200))
            var t = Transaction(); t.disablesAnimations = true
            withTransaction(t) {
                switch k {
                case .sil: g.karar(.silinsin)
                case .kal: g.karar(.kalsin)
                case .dosya(let ad): g.dosyala(ad)
                }
                kay = .zero; hedef = "Main"
            }
            ucuyor = false
        }
    }
}

struct Kart: View {
    @EnvironmentObject var g: Galeri
    let asset: PHAsset
    var ustte = false
    @State private var resim: UIImage?
    @State private var istek: PHImageRequestID?
    @State private var oynatici: AVPlayer?

    var body: some View {
        GeometryReader { o in
            ZStack {
                RoundedRectangle(cornerRadius: 26).fill(Color(white: 0.09))
                if let oynatici { VideoPlayer(player: oynatici) }
                else if let resim { Image(uiImage: resim).resizable().scaledToFit() }
                else { ProgressView() }
                if asset.mediaType == .video, oynatici == nil {
                    Button { oynat() } label: {
                        Label(sure, systemImage: "play.fill").font(.headline.monospacedDigit()).padding(.horizontal, 18).frame(height: 48).background(.ultraThinMaterial, in: Capsule())
                    }
                }
            }
            .frame(width: o.size.width, height: o.size.height)
            .overlay(alignment: .topLeading) {
                Text(tarih).font(.subheadline.weight(.semibold)).padding(.horizontal, 12).padding(.vertical, 7)
                    .background(.ultraThinMaterial, in: Capsule()).padding(14)
            }
            .clipShape(RoundedRectangle(cornerRadius: 26))
            .onAppear {
                let olcek = UITraitCollection.current.displayScale
                istek = g.resim(asset, boyut: CGSize(width: o.size.width * olcek, height: o.size.height * olcek)) { resim = $0 }
            }
            .onDisappear { if let istek { g.birak(istek) }; oynatici?.pause() }
            .onChange(of: ustte) { _, u in if !u { oynatici?.pause() } }
        }
        .accessibilityLabel("\(asset.mediaType == .video ? "Video" : "Fotoğraf"), \(tarih)")
    }

    private var tarih: String { asset.creationDate?.formatted(.dateTime.day().month(.wide).year().locale(Locale(identifier: "tr_TR"))) ?? "Tarihi yok" }
    private var sure: String { let s = Int(asset.duration.rounded()); return String(format: "%d:%02d", s / 60, s % 60) }
    private func oynat() {
        let s = PHVideoRequestOptions(); s.isNetworkAccessAllowed = true
        PHImageManager.default().requestPlayerItem(forVideo: asset, options: s) { oge, _ in
            guard let oge else { return }
            Task { @MainActor in let p = AVPlayer(playerItem: oge); oynatici = p; p.play() }
        }
    }
}

struct Bitti: View {
    @EnvironmentObject var g: Galeri
    @Binding var liste: Bool
    var body: some View {
        VStack(spacing: 14) {
            Spacer()
            Text(g.toplam == 0 ? "Galerinde fotoğraf yok" : "Hepsine baktın").font(.largeTitle.bold())
            if g.toplam > 0 {
                Text(g.defter.silinecek.isEmpty ? "Sondan başa bütün fotoğrafları gözden geçirdin. Tekrar başlayalım mı?" : "Önce ayırdığın \(g.defter.silinecek.count) fotoğrafı silebilirsin. Sonra istersen tekrar başlarız.")
                    .multilineTextAlignment(.center).foregroundStyle(.secondary).padding(.horizontal, 20)
                if !g.defter.silinecek.isEmpty { buyuk("Silineceklere bak", kirmizi) { liste = true } }
                buyuk("Tekrar başla", Color(white: 0.2)) { withAnimation { g.bastanBasla() } }
            }
            Spacer()
        }.frame(maxWidth: .infinity)
    }
}
func buyuk(_ ad: String, _ renk: Color, _ yap: @escaping () -> Void) -> some View {
    Button(action: yap) { Text(ad).font(.headline).foregroundStyle(.white).frame(maxWidth: 320).frame(height: 54).background(renk, in: Capsule()) }
}

struct SilinecekListe: View {
    @EnvironmentObject var g: Galeri
    @Environment(\.dismiss) private var kapat
    var body: some View {
        let l = g.silinecekler
        NavigationStack {
            ScrollView {
                Text("Kalmasını istediğine dokun.").foregroundStyle(.secondary).frame(maxWidth: .infinity, alignment: .leading).padding(.horizontal, 16)
                LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 3), count: 3), spacing: 3) {
                    ForEach(l, id: \.localIdentifier) { a in
                        Button { withAnimation { g.vazgec(a) } } label: { Kucuk(asset: a) }.accessibilityLabel("Bu kalsın")
                    }
                }
            }
            .safeAreaInset(edge: .bottom) {
                VStack(spacing: 8) {
                    if let h = g.hata { Text(h).foregroundStyle(kirmizi) }
                    buyuk(g.siliyor ? "Siliniyor…" : "\(l.count) fotoğrafı sil", kirmizi) { Task { await g.sil(); if g.defter.silinecek.isEmpty { kapat() } } }.disabled(g.siliyor || l.isEmpty)
                    Text("iPhone bir kez onay soracak. Silinenler 30 gün “Son Silinenler”de durur.").font(.caption).foregroundStyle(.secondary).multilineTextAlignment(.center)
                }.padding().frame(maxWidth: .infinity).background(.ultraThinMaterial)
            }
            .navigationTitle("Silinecekler").navigationBarTitleDisplayMode(.inline)
            .toolbar { ToolbarItem(placement: .topBarTrailing) { Button("Kapat") { kapat() } } }
        }.preferredColorScheme(.dark)
    }
}
struct Kucuk: View {
    @EnvironmentObject var g: Galeri
    let asset: PHAsset
    @State private var resim: UIImage?
    var body: some View {
        Color(white: 0.12).aspectRatio(1, contentMode: .fit)
            .overlay { if let resim { Image(uiImage: resim).resizable().scaledToFill() } }.clipped().contentShape(Rectangle())
            .onAppear { _ = g.resim(asset, boyut: CGSize(width: 400, height: 400)) { resim = $0 } }
    }
}
/// Kategoriler: yalnız buraya girince görünür.
struct Dosyalarim: View {
    @EnvironmentObject var g: Galeri
    @Environment(\.dismiss) private var kapat
    var body: some View {
        NavigationStack {
            ScrollView {
                LazyVGrid(columns: [GridItem(.flexible(), spacing: 12), GridItem(.flexible())], spacing: 18) {
                    ForEach(kategoriler, id: \.self) { k in
                        let l = g.dosyadakiler(k)
                        NavigationLink { Dosya(kategori: k) } label: {
                            VStack(alignment: .leading, spacing: 8) {
                                Group {
                                    if let ilk = l.first { Kucuk(asset: ilk) }
                                    else { Color(white: 0.14).aspectRatio(1, contentMode: .fit).overlay { Image(systemName: simge[k]!).font(.largeTitle).foregroundStyle(sari.opacity(0.7)) } }
                                }.clipShape(RoundedRectangle(cornerRadius: 18))
                                Text(k).font(.headline).foregroundStyle(.white)
                                Text(l.isEmpty ? "Boş" : "\(l.count) öğe").font(.subheadline).foregroundStyle(.secondary)
                            }
                        }.accessibilityLabel("\(k), \(l.count) öğe")
                    }
                }.padding(16)
                Text(g.sinirli ? "Dosyaların iPhone albümü olması için Ayarlar'dan Tam Erişim ver." : "Buradakiler bir daha sorulmaz ve silinecekler listesine girmez. Fotoğraflar uygulamasında da aynı adlı albümlerde durur.")
                    .font(.footnote).foregroundStyle(.secondary).multilineTextAlignment(.center).padding(.horizontal, 24)
            }
            .navigationTitle("Dosyalarım").navigationBarTitleDisplayMode(.inline)
            .toolbar { ToolbarItem(placement: .topBarTrailing) { Button("Kapat") { kapat() } } }
        }.preferredColorScheme(.dark)
    }
}
struct Dosya: View {
    @EnvironmentObject var g: Galeri
    let kategori: String
    var body: some View {
        let l = g.dosyadakiler(kategori)
        ScrollView {
            LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 3), count: 3), spacing: 3) {
                ForEach(l, id: \.localIdentifier) { a in
                    NavigationLink { Buyuk(kategori: kategori, secili: a.localIdentifier) } label: {
                        Kucuk(asset: a).overlay(alignment: .bottomTrailing) { if a.mediaType == .video { Image(systemName: "play.fill").font(.caption).padding(6).shadow(radius: 3) } }
                    }.accessibilityLabel("Büyüt")
                }
            }
        }
        .overlay { if l.isEmpty { Text("Burası boş. Ayıklarken alttaki \(kategori) tuşuna bas.").foregroundStyle(.secondary).multilineTextAlignment(.center).padding(40) } }
        .navigationTitle(kategori).navigationBarTitleDisplayMode(.inline)
    }
}
/// Dosyadaki fotoğraflar arasında kaydırarak gezilir; menüden taşınır ya da dosyadan çıkarılır.
struct Buyuk: View {
    @EnvironmentObject var g: Galeri
    @Environment(\.dismiss) private var kapat
    let kategori: String
    @State var secili: String?
    var body: some View {
        let l = g.dosyadakiler(kategori)
        ScrollView(.horizontal) {
            LazyHStack(spacing: 0) {
                ForEach(l, id: \.localIdentifier) { a in
                    Kart(asset: a, ustte: a.localIdentifier == secili).padding(.horizontal, 10).containerRelativeFrame(.horizontal)
                }
            }.scrollTargetLayout()
        }
        .scrollTargetBehavior(.paging).scrollPosition(id: $secili).scrollIndicators(.hidden).padding(.bottom, 10)
        .toolbar {
            ToolbarItem(placement: .topBarTrailing) {
                Menu("Taşı") {
                    ForEach(kategoriler.filter { $0 != kategori }, id: \.self) { k in Button { yap(l, k) } label: { Label(k, systemImage: simge[k]!) } }
                    Button { yap(l, nil) } label: { Label("Dosyadan çıkar", systemImage: "folder.badge.minus") }
                }
            }
        }
    }
    private func yap(_ l: [PHAsset], _ k: String?) {
        guard let i = l.firstIndex(where: { $0.localIdentifier == secili }) else { return }
        let sonraki = i + 1 < l.count ? l[i + 1] : i > 0 ? l[i - 1] : nil
        g.tasi(l[i], k)
        if let sonraki { secili = sonraki.localIdentifier } else { kapat() }
    }
}
struct IzinYok: View {
    var body: some View {
        VStack(spacing: 16) {
            Text("Fotoğraflarına izin gerekli").font(.title2.bold())
            Text("Ayarlar'da Fotoğraflar'ı aç ve Tam Erişim'i seç. Fotoğrafların telefondan çıkmaz.").multilineTextAlignment(.center).foregroundStyle(.secondary)
            buyuk("Ayarları aç", Color(white: 0.2)) { if let u = URL(string: UIApplication.openSettingsURLString) { UIApplication.shared.open(u) } }
        }.padding(28)
    }
}
