import SwiftUI

/// The wallet's home page. Signed out it greets the customer and offers the sign-in; signed in, the same page shows the balance.
struct HomeView: View {
    @Environment(SignIn.self) private var signIn
    @Environment(InnateGuard.self) private var innate

    var body: some View {
        @Bindable var signIn = signIn
        NavigationStack {
            ScrollView {
                VStack(spacing: 0) {
                    header
                    services
                }
            }
            .scrollIndicators(.hidden)
            .background(alignment: .top) { ChristmasBanner().frame(height: 520) }
            .background(Color.white)
            .ignoresSafeArea(edges: .top)
            .toolbar(.hidden, for: .navigationBar)
            .navigationDestination(isPresented: $signIn.askingPin) { PinView() }
            .navigationDestination(isPresented: $signIn.transferring) { TransferView() }
        }
        .overlay { if signIn.scanning { Splash() } }
        .animation(.easeOut(duration: 0.2), value: signIn.scanning)
        .alert(signIn.notice ?? "", isPresented: Binding(get: { signIn.notice != nil }, set: { if !$0 { signIn.notice = nil } })) { Button("Đóng", role: .cancel) {} }
        .alert("Face Not Recognized", isPresented: $signIn.faceFailed) {
            Button(SignIn.fallback) { signIn.askingPin = true }.keyboardShortcut(.defaultAction)
            Button("Cancel", role: .cancel) {}
        } message: { Text(SignIn.reason) }
    }

    private var header: some View {
        VStack(alignment: .leading, spacing: 0) {
            HStack {
                SimulationTag()
                Spacer()
                Button { notImplemented() } label: {
                    Image(systemName: "bell").font(.system(size: 18)).foregroundStyle(Color.walletText)
                        .frame(width: 45, height: 45).background(.white.opacity(0.8), in: .circle)
                }
                .accessibilityLabel("Thông báo")
            }
            .padding(.top, 55)
            VStack(spacing: 2) {
                Text("Merry Christmas").font(.custom("Noteworthy-Bold", size: 27, relativeTo: .title)).foregroundStyle(Color(rgb: 0xFFF3DC))
                Text("VNPT Money chúc quý khách và gia đình\nGiáng sinh an lành!").font(.system(.footnote, design: .serif)).foregroundStyle(.white).multilineTextAlignment(.center)
            }
            .accessibilityElement(children: .combine)
            .padding(.bottom, 14)
            card
        }
        .padding(.horizontal, 15)
        .padding(.bottom, 23)
    }

    private var card: some View {
        VStack(alignment: .leading, spacing: 16) {
            VStack(alignment: .leading, spacing: 5) {
                Text(signIn.session == nil ? "Chào mừng trở lại," : "Xin chào,").font(.app(16)).foregroundStyle(Color.walletSecondary)
                Text(Customer.name).font(.appBold(16)).foregroundStyle(Color.walletText)
            }
            HStack(alignment: .top, spacing: 0) {
                action("Nạp tiền", "tray.and.arrow.up")
                action("Rút tiền", "tray.and.arrow.down")
                action("Chuyển tiền", "arrow.triangle.2.circlepath") { signIn.transferring = true }
                action("GD quốc tế", "globe")
            }
            if signIn.session == nil {
                HStack(spacing: 11) {
                    Button { notImplemented() } label: {
                        Image(systemName: "person.2.circle").font(.system(size: 22)).foregroundStyle(Color.walletText)
                            .frame(width: 45, height: 45).background(Color.walletSurface, in: .circle)
                    }
                    .accessibilityLabel("Đổi tài khoản")
                    Button("Đăng nhập") { login() }.buttonStyle(PillButton())
                }
            } else { BalanceRow(balance: signIn.balance) }
        }
        .padding(12)
        .padding(.vertical, 3)
        .background(.white, in: .rect(cornerRadius: 16))
    }

    /// Every action needs a sign-in first. Only "Chuyển tiền" goes further in the simulation.
    private func action(_ title: String, _ symbol: String, open: (() -> Void)? = nil) -> some View {
        Button {
            if signIn.session == nil { login() } else { (open ?? notImplemented)() }
        } label: {
            VStack(spacing: 10) {
                Image(systemName: symbol).symbolRenderingMode(.palette).foregroundStyle(Color.walletBlue, Color.walletText)
                    .font(.system(size: 25)).frame(height: 30)
                Text(title).font(.app(14, .subheadline)).foregroundStyle(Color.walletText).lineLimit(1).minimumScaleFactor(0.8)
            }
            .frame(maxWidth: .infinity)
        }
        .buttonStyle(.plain)
    }

    private var services: some View {
        VStack(alignment: .leading, spacing: 18) {
            if signIn.session == .wallet { offer.padding(.bottom, 6) }
            HStack {
                Text("Dành cho bạn").font(.appBold(18, .headline)).foregroundStyle(Color.walletText).accessibilityAddTraits(.isHeader)
                Spacer()
                if signIn.session != nil {
                    Button("Đăng xuất") { signIn.signOut() }.font(.appBold(14, .subheadline)).foregroundStyle(Color.walletBlue)
                }
            }
            LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 4, alignment: .top), count: 4), spacing: 24) {
                service("Nạp điện\nthoại", "iphone.gen3", .walletBlue, badge: "-2.4%")
                service("Hoá đơn\nviễn thông", "doc.text.fill", Color(rgb: 0x8FA6CF))
                service("Tiền điện", "lightbulb.fill", .walletYellow)
                service("Tiền nước", "drop.fill", .walletBlue)
                service("Vietlott\nVinaPhone", "ticket.fill", Color(rgb: 0xD8232F), badge: "HOT")
                service("Data\n4G/5G", "chart.bar.fill", .walletYellow)
                service("Siêu Tích\nLũy", "leaf.fill", .walletBlue, badge: "9%")
                service("Dịch vụ\nkhác", "circle.grid.2x2.fill", .walletYellow)
            }
            assistant.padding(.top, 12)
        }
        .padding(.horizontal, 16)
        .padding(.top, 20)
        .padding(.bottom, 40)
        .background(.white, in: UnevenRoundedRectangle(topLeadingRadius: 20, topTrailingRadius: 20, style: .continuous))
    }

    /// While Innate is off the wallet works as it always did, and this stays here.
    private var offer: some View {
        Button { signIn.askingPin = true } label: {
            HStack(spacing: 12) {
                VStack(alignment: .leading, spacing: 8) {
                    Image(.logo).resizable().scaledToFit().frame(height: 20).accessibilityLabel("Innate")
                    Text("Bảo vệ ví bằng cách bạn chạm").font(.app(15)).foregroundStyle(.white.opacity(0.85)).multilineTextAlignment(.leading)
                }
                Spacer(minLength: 0)
                Text("Bật").font(.appBold(15)).foregroundStyle(Color.innateInk).padding(.horizontal, 22).frame(height: 45).background(Color.innateMint, in: .capsule)
            }
            .padding(15)
            .background(LinearGradient(colors: [.innateInk, .innateTeal], startPoint: .topLeading, endPoint: .bottomTrailing), in: .rect(cornerRadius: 16))
        }
        .buttonStyle(.plain)
        .environment(\.colorScheme, .dark) // the white logo
    }

    private func service(_ title: String, _ symbol: String, _ tint: Color, badge: String? = nil) -> some View {
        Button { notImplemented() } label: {
            VStack(spacing: 10) {
                Image(systemName: symbol).font(.system(size: 30)).foregroundStyle(tint.gradient).frame(width: 48, height: 38)
                    .overlay(alignment: .topTrailing) {
                        if let badge {
                            Text(badge).font(.appBold(11, .caption2)).foregroundStyle(.white).fixedSize()
                                .padding(.horizontal, 6).padding(.vertical, 1)
                                .background(badge == "HOT" ? Color(rgb: 0xD8232F) : Color(rgb: 0xC9470F), in: .capsule)
                                .offset(x: 16, y: -8)
                        }
                    }
                Text(title).font(.app(14, .subheadline)).foregroundStyle(Color.walletText).multilineTextAlignment(.center).lineSpacing(2)
            }
            .frame(maxWidth: .infinity)
        }
        .buttonStyle(.plain)
    }

    private var assistant: some View {
        VStack(alignment: .leading, spacing: 4) {
            Text("Trợ lý thông minh").font(.appBold(16))
            Text("Luôn sẵn sàng hỗ trợ 24/7").font(.app(14, .subheadline))
            Button { notImplemented() } label: {
                HStack {
                    Text("Hỏi chúng tôi bất cứ điều gì").font(.app(15)).foregroundStyle(Color(rgb: 0x606E84)).lineLimit(1).minimumScaleFactor(0.8)
                    Spacer()
                    Label("Chat", systemImage: "bubble.left.and.bubble.right").font(.appBold(15)).foregroundStyle(.white)
                        .padding(.horizontal, 14).frame(height: 45)
                        .background(Color(rgb: 0x1F66E5), in: .capsule)
                }
                .padding(.leading, 12).padding(.trailing, 7)
                .frame(minHeight: 59)
                .background(.white, in: .capsule)
            }
            .buttonStyle(.plain)
            .padding(.top, 10)
        }
        .foregroundStyle(.white)
        .padding(15)
        .background(LinearGradient(colors: [Color(rgb: 0x2F7BEA), Color(rgb: 0x0F52D0)], startPoint: .topLeading, endPoint: .bottomTrailing), in: .rect(cornerRadius: 16))
    }

    /// The door. A matching face lets the customer in with no rhythm score; after a failed one the PIN screen takes over.
    private func login() {
        Task {
            guard await signIn.scanFace() else { return }
            guard innate.ready else { signIn.enter(.wallet); return }
            do {
                let door = try await innate.faceMatched()
                if door.access == .open, let session = door.session { signIn.enter(.innate(session)) }
            } catch APIError(status: 404) { // the server no longer knows this customer: Innate is off again
                innate.forget()
                signIn.enter(.wallet)
            } catch { signIn.notice = "Không kết nối được máy chủ. Bạn thử lại nhé." }
        }
    }
    private func notImplemented() { signIn.notice = "Phần này không có trong bản mô phỏng." }
}

private struct BalanceRow: View {
    var balance: Int
    @State private var shown = false

    var body: some View {
        HStack {
            Text("Số dư ví").font(.app(15)).foregroundStyle(Color.walletSecondary)
            Spacer()
            Text(shown ? balance.dong : "••••••").font(.appBold(17)).foregroundStyle(Color.walletText)
            Button { shown.toggle() } label: { Image(systemName: shown ? "eye" : "eye.slash").frame(width: 44, height: 45) }
                .foregroundStyle(Color.walletSecondary)
                .accessibilityLabel(shown ? "Ẩn số dư" : "Hiện số dư")
        }
        .padding(.leading, 14)
        .background(Color.walletSurface, in: .rect(cornerRadius: 12))
    }
}

/// While the face is scanned the real app dims the page and shows its logo; the name alone stands in for the logo here.
private struct Splash: View {
    var body: some View {
        ZStack {
            Color.black.opacity(0.45).ignoresSafeArea()
            (Text("VNPT ").foregroundStyle(.white) + Text("MONEY").foregroundStyle(Color.walletYellow)).font(.appBold(22, .title2))
        }
        .accessibilityLabel("Đang quét khuôn mặt")
    }
}

/// Red and green ribbons with a little snow, drawn here instead of copying the real app's picture.
private struct ChristmasBanner: View {
    var body: some View {
        Canvas { c, size in
            let w = size.width, h = size.height
            c.fill(Path(CGRect(origin: .zero, size: size)), with: .linearGradient(Gradient(colors: [Color(rgb: 0xE0282F), Color(rgb: 0xA80F1A)]), startPoint: .zero, endPoint: CGPoint(x: w * 0.4, y: h)))
            func ribbon(_ y0: CGFloat, _ y1: CGFloat, _ thick: CGFloat, _ colors: [Color]) {
                var p = Path()
                p.move(to: CGPoint(x: -20, y: y0))
                p.addCurve(to: CGPoint(x: w + 20, y: y1), control1: CGPoint(x: w * 0.35, y: y0 + 60), control2: CGPoint(x: w * 0.55, y: y1 - 70))
                p.addLine(to: CGPoint(x: w + 20, y: y1 + thick * 0.6))
                p.addCurve(to: CGPoint(x: -20, y: y0 + thick), control1: CGPoint(x: w * 0.6, y: y1 + thick * 0.5), control2: CGPoint(x: w * 0.3, y: y0 + thick + 70))
                p.closeSubpath()
                c.fill(p, with: .linearGradient(Gradient(colors: colors), startPoint: CGPoint(x: 0, y: y0), endPoint: CGPoint(x: w, y: y1 + thick)))
            }
            ribbon(70, -40, 90, [Color(rgb: 0x0B5A34), Color(rgb: 0x2FA45F), Color(rgb: 0x0B5A34)])
            ribbon(190, 60, 26, [Color(rgb: 0xF0474C), Color(rgb: 0xC4161F)])
            ribbon(360, 330, 110, [Color(rgb: 0x0B5A34), Color(rgb: 0x1F8A4C), Color(rgb: 0x0B5A34)])
            for i in 0..<36 { // fixed pattern: the snow must not jump on every redraw
                let x = CGFloat((i * 73) % 101) / 101 * w, y = CGFloat((i * 47) % 89) / 89 * 230, r = CGFloat(i % 3) + 1
                c.fill(Path(ellipseIn: CGRect(x: x, y: y, width: r, height: r)), with: .color(.white.opacity(0.7)))
            }
        }
        .accessibilityHidden(true)
    }
}
