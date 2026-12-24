import SwiftUI

/// "Nhập mã PIN VNPT Money để đăng nhập", after a failed face scan. A right PIN goes to Innate, not straight to the home page: Innate
/// checks the rhythm, or offers to be turned on. During set-up the same screen takes the entries the owner's rhythm is learned from.
struct PinView: View {
    static let length = 6

    @Environment(SignIn.self) private var signIn
    @Environment(InnateGuard.self) private var innate
    @Environment(Demo.self) private var demo
    @State private var digits = ""
    @State private var recorder = Recorder()
    @State private var shown = false
    @State private var error: String?
    @State private var busy = false
    @State private var innateStep: InnateStep?
    @State private var notInDemo = false

    private var prompt: String {
        if case .pin(let done, let of) = innate.setUp { "Nhập mã PIN để Innate học nhịp của bạn (\(done + 1)/\(of))" } else { "Nhập mã PIN VNPT Money để đăng nhập" }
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
                Button("Quên mã PIN") { notInDemo = true }.padding(.top, 10)
                Button("Đăng nhập bằng tài khoản khác") { notInDemo = true }.padding(.top, 34)
            }
            .font(.appBold(16))
            .foregroundStyle(Color.walletBlue)
            Spacer(minLength: 12)
            Button { confirm() } label: { if busy { Busy().tint(.white) } else { Text("Xác nhận") } }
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
        .onAppear { if signIn.session != nil, innate.setUp == .none { innateStep = InnateStep(phase: .consent) } } // from the home page, to turn it on
        .onDisappear { if !innate.ready { innate.forget() } } // set-up is one sitting: left half-way, it starts again with the face
        .sheet(item: $innateStep) { step in
            InnateSheet(step: step) { exit in
                innateStep = nil
                switch exit {
                case .enter(let session): signIn.enter(session)
                case .home: signIn.signOut()
                case .typePin(let note): error = note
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
                .accessibilityLabel(shown ? "Ẩn mã PIN" : "Hiện mã PIN")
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
        // the wallet's own check, on this phone; a wrong PIN is never scored
        guard typed == Customer.pin else { error = "Mã PIN chưa đúng. Xem nút Mô phỏng."; return }
        error = nil
        switch innate.setUp {
        case .none, .sentences: innateStep = InnateStep(entry: entry, phase: .consent) // Innate is off: the wallet opens, with an offer to turn it on
        case .pin: ask {
            try await innate.learn(entry)
            if case .sentences = innate.setUp { innateStep = InnateStep(entry: entry, phase: .preparing) }
        }
        case .ready where demo.showsCheck: innateStep = InnateStep(entry: entry, phase: .checking)
        case .ready: ask {
            let door = try await innate.check(entry, remoteControl: demo.remoteControl)
            if door.access == .open, let session = door.session { signIn.enter(.innate(session)) } else {
                innateStep = InnateStep(entry: entry, phase: InnateSheet.phase(after: door), session: door.session)
            }
        }
        }
    }

    private func ask(_ work: @escaping () async throws -> Void) {
        busy = true
        Task {
            defer { busy = false }
            do { try await work() } catch APIError(status: 404) {
                innate.forget()
                error = InnateGuard.forgotten
            } catch { self.error = "Không kết nối được máy chủ Innate. Bạn nhập lại nhé." }
        }
    }
}
