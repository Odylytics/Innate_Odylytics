import SwiftUI

/// "Nhập mật khẩu VNPT Money để đăng nhập", after a failed face scan. A right password goes to Innate, not straight to the home page.
/// During set-up the same screen takes the entries Innate learns the owner's rhythm from.
struct PasswordView: View {
    static let length = 6

    @Environment(SignIn.self) private var signIn
    @Environment(InnateGuard.self) private var innate
    @State private var digits = ""
    @State private var recorder = Recorder()
    @State private var shown = false
    @State private var error: String?
    @State private var busy = false
    @State private var innateStep: InnateStep?
    @State private var notInDemo = false

    private var prompt: String {
        if case .password(let done, let of) = innate.setUp { "Nhập mật khẩu để Innate học nhịp của bạn (\(done + 1)/\(of))" } else { "Nhập mật khẩu VNPT Money để đăng nhập" }
    }

    var body: some View {
        VStack(spacing: 0) {
            VStack(spacing: 0) {
                Text(Customer.name).font(.appBold(16)).foregroundStyle(Color.walletText).padding(.top, 10)
                Text(Customer.phone).font(.app(16)).foregroundStyle(Color.walletSecondary).padding(.top, 9)
                Text(prompt)
                    .font(.app(16)).foregroundStyle(Color.walletText)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .padding(.top, 34)
                slots.padding(.top, 20)
                Text(error ?? " ").font(.app(14, .subheadline)).lineLimit(1).minimumScaleFactor(0.7).foregroundStyle(Color.walletRed).frame(maxWidth: .infinity, alignment: .leading).padding(.top, 6)
                Button("Quên mật khẩu") { notInDemo = true }.padding(.top, 10)
                Button("Đăng nhập bằng tài khoản khác") { notInDemo = true }.padding(.top, 34)
            }
            .font(.appBold(16))
            .foregroundStyle(Color.walletBlue)
            Spacer(minLength: 12)
            Button { confirm() } label: { if busy { ProgressView().tint(.white) } else { Text("Xác nhận") } }
                .buttonStyle(PillButton())
                .disabled(digits.count < Self.length || busy)
                .padding(.bottom, 12)
            Keypad(onPress: press)
                .disabled(busy)
                .padding(.horizontal, -15)
        }
        .padding(.horizontal, 15)
        .background(Color.white)
        .dynamicTypeSize(...DynamicTypeSize.xxLarge) // the pad must stay on screen without scrolling
        .navigationBarTitleDisplayMode(.inline)
        .toolbar { ToolbarItem(placement: .principal) { SimulationTag() } }
        .alert("Phần này không có trong bản mô phỏng.", isPresented: $notInDemo) { Button("Đóng", role: .cancel) {} }
        .onAppear {
            switch innate.setUp {
            case .none: innateStep = InnateStep(phase: .consent)
            case .sentences: innateStep = InnateStep(phase: .preparing) // left half-way
            case .password, .ready: break
            }
        }
        .sheet(item: $innateStep) { step in
            InnateSheet(step: step) { exit in
                innateStep = nil
                switch exit {
                case .enter(let session): signIn.enter(session)
                case .home: signIn.askingPassword = false
                case .typePassword(let note): error = note
                }
            }
        }
    }

    private var slots: some View {
        HStack(spacing: 0) {
            HStack(spacing: 20) {
                ForEach(0..<Self.length, id: \.self) { i in
                    let active = i == min(digits.count, Self.length - 1)
                    VStack(spacing: 8) {
                        Text(i < digits.count ? (shown ? String(Array(digits)[i]) : "•") : " ").font(.appBold(22, .title2)).foregroundStyle(Color.walletText)
                        Capsule().fill(active ? Color.walletBlue : .walletLine).frame(height: 2)
                    }
                    .frame(maxWidth: 40)
                }
            }
            .accessibilityElement()
            .accessibilityLabel("Đã nhập \(digits.count)/\(Self.length) số")
            Spacer(minLength: 4)
            Button { shown.toggle() } label: { Image(systemName: shown ? "eye" : "eye.slash").font(.system(size: 15)).frame(width: 44, height: 44, alignment: .trailing) }
                .foregroundStyle(Color.walletSecondary)
                .accessibilityLabel(shown ? "Ẩn mật khẩu" : "Hiện mật khẩu")
        }
    }

    private func press(_ p: KeyPress) {
        if p.key == KeypadView.delete {
            digits = String(digits.dropLast())
            recorder.removeLast()
        } else if digits.count < Self.length {
            if digits.isEmpty { error = nil }
            digits += p.key
            recorder.add(p)
        }
    }

    private func confirm() {
        let typed = digits, entry = recorder
        digits = ""
        recorder = Recorder()
        // the wallet's own check, on this phone; a wrong password is never scored
        guard typed == Customer.password else { error = "Mật khẩu chưa đúng. Xem nút Mô phỏng."; return }
        error = nil
        if innate.ready { innateStep = InnateStep(entry: entry, phase: .checking); return }
        busy = true
        Task {
            defer { busy = false }
            do {
                try await innate.learn(entry)
                if case .sentences = innate.setUp { innateStep = InnateStep(entry: entry, phase: .preparing) }
            } catch APIError(status: 404) {
                innate.forget() // the server no longer knows this customer
                innateStep = InnateStep(phase: .consent)
            } catch { self.error = "Không kết nối được máy chủ Innate. Bạn nhập lại nhé." }
        }
    }
}
