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

let kirmizi = Color(red: 0.93, green: 0.36, blue: 0.33), yesil = Color(red: 0.36, green: 0.78, blue: 0.52)

struct AnaEkran: View {
    @EnvironmentObject var g: Galeri
    @State private var liste = false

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
    }

    private var ust: some View {
        HStack {
            VStack(alignment: .leading, spacing: 2) {
                Text(g.sira.isEmpty ? "Hepsine baktın" : "\(g.sira.count) fotoğraf kaldı").font(.headline)
                if g.sinirli { Text("Yalnız izin verdiğin fotoğrafları görüyorum").font(.caption).foregroundStyle(.secondary) }
            }
            Spacer()
            if !g.defter.silinecek.isEmpty {
                Button { liste = true } label: {
                    Label("\(g.defter.silinecek.count)", systemImage: "trash.fill").font(.headline.monospacedDigit())
                        .padding(.horizontal, 16).frame(height: 44).background(kirmizi, in: Capsule())
                }.accessibilityLabel("Silinecek \(g.defter.silinecek.count) fotoğrafı gör")
            }
        }.frame(minHeight: 48)
    }
}

/// Üstteki kart parmakla kayar: sola silinir, sağa kalır.
struct Deste: View {
    @EnvironmentObject var g: Galeri
    @State private var kay: CGSize = .zero
    @State private var ucuyor = false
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
                        .onChanged { if !ucuyor { kay = CGSize(width: $0.translation.width, height: $0.translation.height * 0.25) } }
                        .onEnded { d in
                            guard !ucuyor else { return }
                            let yer = d.translation.width, hiz = d.predictedEndTranslation.width
                            if abs(yer) > ekran.size.width * 0.28 || abs(hiz) > ekran.size.width * 0.8, yer * hiz > 0 {
                                ucur(yer < 0 ? .silinsin : .kalsin, ekran.size.width)
                            } else { withAnimation(.spring(duration: 0.35)) { kay = .zero } }
                        })
                // Kaydırma yarıda kesilirse (arama, bildirim) kart asılı kalmasın.
                .onChange(of: basili) { _, b in if !b, !ucuyor, kay != .zero { withAnimation(.spring(duration: 0.35)) { kay = .zero } } }
                .overlay(alignment: .bottom) { dugmeler(ekran.size.width).padding(.bottom, 18) }
            }
        }
    }

    private var damga: some View {
        let guc = min(1, abs(kay.width) / 110)
        return ZStack {
            RoundedRectangle(cornerRadius: 26).fill((kay.width < 0 ? kirmizi : yesil).opacity(0.35 * guc))
            Text(kay.width < 0 ? "Sil" : "Kalsın").font(.system(size: 44, weight: .bold)).opacity(guc)
        }.allowsHitTesting(false)
    }

    private func dugmeler(_ en: CGFloat) -> some View {
        HStack(spacing: 22) {
            yuvarlak("xmark", kirmizi, "Sil") { ucur(.silinsin, en) }
            yuvarlak("arrow.uturn.backward", .white.opacity(0.22), "Son kararı geri al", kucuk: true) { withAnimation(.spring(duration: 0.35)) { g.geriAl() } }
                .disabled(g.defter.gecmis.isEmpty).opacity(g.defter.gecmis.isEmpty ? 0.4 : 1)
            yuvarlak("checkmark", yesil, "Kalsın") { ucur(.kalsin, en) }
        }
    }
    private func yuvarlak(_ simge: String, _ renk: Color, _ ad: String, kucuk: Bool = false, _ yap: @escaping () -> Void) -> some View {
        Button(action: yap) {
            Image(systemName: simge).font(.system(size: kucuk ? 18 : 24, weight: .bold)).foregroundStyle(.white)
                .frame(width: kucuk ? 50 : 66, height: kucuk ? 50 : 66)
                .background(renk, in: Circle()).background(.ultraThinMaterial, in: Circle())
        }.accessibilityLabel(ad)
    }

    private func ucur(_ k: Defter.Karar, _ en: CGFloat) {
        guard !ucuyor else { return }
        ucuyor = true
        UIImpactFeedbackGenerator(style: k == .silinsin ? .medium : .light).impactOccurred()
        withAnimation(.easeIn(duration: hareketsiz ? 0.01 : 0.2)) { kay = CGSize(width: k == .silinsin ? -en * 1.5 : en * 1.5, height: kay.height) }
        Task { @MainActor in
            try? await Task.sleep(for: .milliseconds(hareketsiz ? 20 : 200))
            var t = Transaction(); t.disablesAnimations = true
            withTransaction(t) { g.karar(k); kay = .zero }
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
struct IzinYok: View {
    var body: some View {
        VStack(spacing: 16) {
            Text("Fotoğraflarına izin gerekli").font(.title2.bold())
            Text("Ayarlar'da Fotoğraflar'ı aç ve Tam Erişim'i seç. Fotoğrafların telefondan çıkmaz.").multilineTextAlignment(.center).foregroundStyle(.secondary)
            buyuk("Ayarları aç", Color(white: 0.2)) { if let u = URL(string: UIApplication.openSettingsURLString) { UIApplication.shared.open(u) } }
        }.padding(28)
    }
}
