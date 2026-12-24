import SwiftUI

/// The vault: sending money. No PIN is asked again: the score from the door travels with the session, the app adds the context, and the
/// server names the next step. The customer is never told what was suspected. While Innate is off the wallet asks for its own code only.
struct TransferView: View {
    private enum Step: Equatable { case form, review, check(Transfer) }
    fileprivate struct Line: Equatable { var me = false; var text: String }

    @Environment(SignIn.self) private var signIn
    @Environment(InnateGuard.self) private var innate
    @Environment(Demo.self) private var demo
    @State private var step = Step.form
    @State private var recipient = ""
    @State private var amount = 0
    @State private var reviewed = Date.now
    @State private var talk: [Line] = []
    @State private var busy = false
    @State private var error: String?
    @FocusState private var typing: Bool

    var body: some View {
        VStack(spacing: 0) {
            switch step {
            case .form: form
            case .review: review
            case .check(let t): check(t)
            }
        }
        .padding(.horizontal, 20)
        .padding(.bottom, 12)
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .top)
        .foregroundStyle(Color.walletText)
        .background(Color.white)
        .animation(.smooth(duration: 0.25), value: step)
        .navigationBarTitleDisplayMode(.inline)
        .navigationBarBackButtonHidden(step != .form)
        .toolbar { ToolbarItem(placement: .principal) { SimulationTag() } }
        .onAppear { if recipient.isEmpty { fill() } }
        .onChange(of: demo.scene) { if step == .form { fill() } }
    }
    private func fill() { (recipient, amount) = (demo.recipient, demo.amount) }

    // MARK: the order

    private var form: some View {
        VStack(alignment: .leading, spacing: 12) {
            title("Chuyển tiền")
            Text("Người nhận").font(.appBold(14, .subheadline)).padding(.top, 12)
            TextField("Tên hoặc tài khoản", text: $recipient)
                .focused($typing).font(.app(17)).submitLabel(.done)
                .padding(.horizontal, 14).frame(minHeight: 52).background(Color.walletSurface, in: .rect(cornerRadius: 12))
            Text("Số tiền").font(.appBold(14, .subheadline)).padding(.top, 12)
            HStack(alignment: .firstTextBaseline) {
                TextField("0", text: Binding(get: { amount == 0 ? "" : amount.grouped }, set: { amount = min(Int($0.filter(\.isNumber).prefix(10)) ?? 0, 2_000_000_000) }))
                    .focused($typing).keyboardType(.numberPad).font(.appBold(28, .title))
                Text("₫").font(.appBold(22, .title2)).foregroundStyle(Color.walletSecondary)
            }
            .padding(.horizontal, 14).frame(minHeight: 60).background(Color.walletSurface, in: .rect(cornerRadius: 12))
            HStack(spacing: 8) {
                ForEach([500_000, 2_000_000, 9_000_000], id: \.self) { n in
                    Button(n.grouped) { amount = n }
                        .font(.app(14, .subheadline)).frame(maxWidth: .infinity, minHeight: 44)
                        .overlay { Capsule().strokeBorder(amount == n ? Color.walletBlue : .walletLine) }
                }
            }
            Text(amount > signIn.balance ? "Số dư không đủ." : "Số dư ví: \(signIn.balance.dong)")
                .font(.app(14, .subheadline)).foregroundStyle(amount > signIn.balance ? Color.walletRed : .walletSecondary)
            Spacer(minLength: 12)
            Button("Tiếp tục") { reviewed = .now; error = nil; typing = false; step = .review }
                .buttonStyle(PillButton())
                .disabled(recipient.trimmingCharacters(in: .whitespaces).count < 2 || amount == 0 || amount > signIn.balance)
        }
    }

    private var review: some View {
        VStack(alignment: .leading, spacing: 0) {
            title("Xác nhận chuyển tiền")
            Text(amount.dong).font(.appBold(34, .largeTitle)).foregroundStyle(Color.walletBlue).padding(.top, 28)
            Text("tới \(recipient)").font(.app(17)).padding(.top, 4)
            VStack(spacing: 14) {
                LabeledContent("Từ ví", value: Customer.name)
                LabeledContent("Phí", value: "Miễn phí")
                LabeledContent("Số dư sau khi chuyển", value: (signIn.balance - amount).dong)
            }
            .font(.app(16)).padding(16).background(Color.walletSurface, in: .rect(cornerRadius: 12)).padding(.top, 28)
            problem
            Spacer(minLength: 12)
            main("Chuyển tiền", order)
            second("Sửa lại") { step = .form }
        }
    }

    private func order() {
        switch signIn.session {
        case .innate(let session):
            let order = Order(session: session, amount: amount, recipient: recipient, remoteControl: demo.remoteControl, callActive: demo.callActive,
                              recipientFlagged: demo.recipientFlagged, pauseMs: Date.now.timeIntervalSince(reviewed) * 1000)
            run { try await innate.api.transfer(order) }
        case .wallet: run { Transfer(walletOnly: amount, to: recipient) }
        case nil: break
        }
    }

    // MARK: the check the server asks for

    @ViewBuilder private func check(_ t: Transfer) -> some View {
        switch t.status {
        case .otp:
            heading("Nhập mã OTP", "Mã 6 số để chuyển \(t.amount.dong) tới \(t.recipient).")
            OtpBox(code: t.demoOtp ?? "", triesLeft: t.triesLeft, busy: busy) { code in run { try await alone ? t.entered(code) : innate.api.otp(t.id, code: code) } }
            problem
            Spacer(minLength: 12)
            second("Huỷ lệnh chuyển") { cancel(t) }
            MockNote().padding(.bottom, 8)
        case .face:
            heading("Nhìn thẳng vào camera", "VNPT eKYC so khuôn mặt với ảnh chủ ví đã đăng ký. Bản mô phỏng dùng hình vẽ, không mở camera.")
            FaceFrame(scanning: busy, color: .walletBlue).frame(width: 180, height: 225).padding(.top, 28)
            if let left = t.triesLeft, left < 2, !busy { Text("Chưa khớp. Còn \(left) lần.").font(.appBold(16)).foregroundStyle(Color.walletRed).padding(.top, 16) }
            problem
            Spacer(minLength: 12)
            main("Quét khuôn mặt") {
                run {
                    try await Task.sleep(for: .seconds(1.4)) // the scan line goes down and up once
                    return try await innate.api.face(t.id, photo: FaceFrame.sample, simulate: demo.camera.rawValue)
                }
            }
            second("Huỷ lệnh chuyển") { cancel(t) }
            MockNote().padding(.bottom, 8)
        case .dialogue:
            title("Trợ lý thông minh")
            Chat(talk: talk, options: t.question?.options ?? [], busy: busy) { id, text in
                talk.append(Line(me: true, text: text))
                run { try await innate.api.answer(t.id, option: id) }
            }
            problem
            second("Huỷ lệnh chuyển") { cancel(t) }
            MockNote().padding(.bottom, 8)
        case .done, .waiting, .staff, .held, .cancelled:
            let end = Self.ending(t)
            Image(systemName: end.icon).font(.system(size: 64)).foregroundStyle(end.color).padding(.top, 72).accessibilityHidden(true)
            Text(end.title).font(.appBold(24, .title2)).multilineTextAlignment(.center).padding(.top, 20).accessibilityAddTraits(.isHeader)
            Text(end.text).font(.app(16)).foregroundStyle(Color.walletSecondary).multilineTextAlignment(.center).lineSpacing(3).padding(.top, 8)
                .task(id: t.status) { await wait(for: t) }
            Spacer(minLength: 12)
            Button("Về trang chủ") { signIn.transferring = false }.buttonStyle(PillButton())
        }
    }

    /// How a transfer ends. A held one says where the money is and what happens next: not what was noticed, and no "we will call you",
    /// which is what a scammer says too.
    static func ending(_ t: Transfer) -> (icon: String, color: Color, title: String, text: String) {
        switch t.status {
        case .done: ("checkmark.circle.fill", .innateJade, "Đã chuyển \(t.amount.dong)", "tới \(t.recipient)")
        case .waiting: ("phone.down.circle.fill", .walletYellow, "Tạm giữ để bạn có thêm thời gian", "Nếu đang nghe điện thoại, bạn hãy cúp máy. Tiền vẫn ở trong ví của bạn.")
        case .cancelled: ("xmark.circle.fill", .walletSecondary, "Đã huỷ lệnh chuyển", "Tiền vẫn ở trong ví của bạn.")
        case .staff, .held, .otp, .face, .dialogue: ("clock.fill", .walletYellow, "Khoản này đang được kiểm tra", "Tiền vẫn ở trong ví của bạn. Khi kiểm tra xong, kết quả hiện ngay ở đây.")
        }
    }

    /// Staff decide in their own console: ask until they have. The task ends with the screen, or when the status changes.
    private func wait(for t: Transfer) async {
        while [.waiting, .staff, .held].contains(t.status), !Task.isCancelled {
            try? await Task.sleep(for: .seconds(4))
            if let now = try? await innate.api.transfer(id: t.id), now.status != t.status { show(now) }
        }
    }

    // MARK: talking to the server

    private func run(_ work: @escaping () async throws -> Transfer) {
        guard !busy else { return }
        busy = true
        error = nil
        Task {
            defer { busy = false }
            do { show(try await work()) } catch APIError(status: 401) {
                signIn.signOut()
                signIn.notice = "Phiên đã hết hạn. Bạn đăng nhập lại nhé."
            } catch APIError(status: 409) {
                // an earlier answer got lost on the way: the server is already further
                if case .check(let t) = step, let now = try? await innate.api.transfer(id: t.id) { show(now) } else { error = Self.lost }
            } catch { self.error = Self.lost }
        }
    }
    private static let lost = "Mất kết nối. Bạn thử lại nhé."

    private func show(_ t: Transfer) {
        if t.status == .done { signIn.paid(t.amount) }
        if let q = t.question { talk += [t.opening, q.text].compactMap { $0.map { Line(text: $0) } } }
        step = .check(t)
    }
    private func cancel(_ t: Transfer) { run { try await alone ? t.cancelled() : innate.api.cancel(t.id) } }
    private var alone: Bool { signIn.session == .wallet }

    // MARK: shared pieces

    private func title(_ s: String) -> some View {
        Text(s).font(.appBold(24, .title2)).frame(maxWidth: .infinity, alignment: .leading).padding(.top, 12).accessibilityAddTraits(.isHeader)
    }
    private func heading(_ s: String, _ text: String) -> some View {
        VStack(alignment: .leading, spacing: 8) {
            title(s)
            Text(text).font(.app(16)).foregroundStyle(Color.walletSecondary).lineSpacing(3).fixedSize(horizontal: false, vertical: true)
        }
    }
    @ViewBuilder private var problem: some View {
        if let error { Text(error).font(.app(14, .subheadline)).foregroundStyle(Color.walletRed).padding(.top, 12) }
    }
    private func main(_ s: String, _ act: @escaping () -> Void) -> some View {
        Button(action: act) { if busy { Busy().tint(.white) } else { Text(s) } }.buttonStyle(PillButton()).allowsHitTesting(!busy)
    }
    private func second(_ s: String, _ act: @escaping () -> Void) -> some View {
        Button(s, action: act).font(.appBold(16)).foregroundStyle(Color.walletBlue).frame(maxWidth: .infinity, minHeight: 44).disabled(busy)
    }
}

/// A transfer while Innate is off: the wallet's own one-time code and nothing else. It never reaches the server.
extension Transfer {
    init(walletOnly amount: Int, to recipient: String) {
        self.init(id: "", status: .otp, amount: amount, recipient: recipient, triesLeft: 3, demoOtp: String(format: "%06d", Int.random(in: 0..<1_000_000)))
    }
    func entered(_ code: String) -> Transfer {
        guard code != demoOtp else { return with(.done) }
        guard let left = triesLeft, left > 1 else { return cancelled() }
        var t = self
        t.triesLeft = left - 1
        return t
    }
    func cancelled() -> Transfer { with(.cancelled) }
    private func with(_ status: Status) -> Transfer {
        var t = self
        t.status = status
        return t
    }
}

/// Six boxes over the system number pad. Sends itself at the sixth digit.
private struct OtpBox: View {
    var code: String // shown because no SMS is sent here
    var triesLeft: Int?
    var busy: Bool
    var onCode: (String) -> Void
    @State private var typed = ""
    @FocusState private var focused: Bool

    var body: some View {
        VStack(alignment: .leading, spacing: 14) {
            HStack(spacing: 8) {
                ForEach(0..<6, id: \.self) { i in
                    Text(i < typed.count ? String(Array(typed)[i]) : " ").font(.appBold(24, .title2))
                        .frame(maxWidth: .infinity, minHeight: 56)
                        .background(Color.walletSurface, in: .rect(cornerRadius: 12))
                        .overlay { RoundedRectangle(cornerRadius: 12).strokeBorder(i == typed.count ? Color.walletBlue : .clear, lineWidth: 1.5) }
                }
            }
            .accessibilityHidden(true)
            .overlay {
                TextField("", text: $typed).keyboardType(.numberPad).textContentType(.oneTimeCode).focused($focused)
                    .foregroundStyle(.clear).tint(.clear).frame(maxHeight: .infinity).accessibilityLabel("Mã OTP")
            }
            HStack {
                Text("Mã thử: \(code)").monospacedDigit()
                Spacer()
                if let triesLeft, triesLeft < 3 { Text("Mã chưa đúng. Còn \(triesLeft) lần.").foregroundStyle(Color.walletRed) }
            }
            .font(.app(14, .subheadline)).foregroundStyle(Color.walletSecondary)
        }
        .padding(.top, 24)
        .onAppear { focused = true }
        .onChange(of: typed) {
            let digits = String(typed.filter(\.isNumber).prefix(6))
            if digits != typed { typed = digits } else if digits.count == 6, !busy { onCode(digits) }
        }
        .onChange(of: triesLeft) { typed = "" }
    }
}

/// VNPT SmartBot's place in the flow: fixed questions, fixed answers, and a person at any time.
private struct Chat: View {
    var talk: [TransferView.Line]
    var options: [Transfer.Question.Option]
    var busy: Bool
    var onAnswer: (String, String) -> Void

    var body: some View {
        ScrollView {
            VStack(spacing: 10) {
                ForEach(talk.indices, id: \.self) { i in
                    let me = talk[i].me
                    Text(talk[i].text).font(.app(16)).lineSpacing(2).foregroundStyle(me ? .white : Color.walletText)
                        .padding(.horizontal, 14).padding(.vertical, 10)
                        .background(me ? Color.walletBlue : .walletSurface, in: .rect(cornerRadius: 16))
                        .padding(me ? .leading : .trailing, 40)
                        .frame(maxWidth: .infinity, alignment: me ? .trailing : .leading)
                }
            }
            .padding(.vertical, 16)
        }
        .defaultScrollAnchor(.bottom)
        .scrollBounceBehavior(.basedOnSize)
        VStack(spacing: 8) {
            ForEach(options + [.init(id: "staff", text: "Gặp nhân viên")]) { o in
                Button { onAnswer(o.id, o.text) } label: {
                    Text(o.text).font(.app(16)).frame(maxWidth: .infinity, minHeight: 46).padding(.horizontal, 12)
                        .overlay { RoundedRectangle(cornerRadius: 14).strokeBorder(o.id == "staff" ? Color.walletLine : .walletBlue) }
                        .contentShape(.rect)
                }
                .foregroundStyle(o.id == "staff" ? Color.walletSecondary : .walletBlue)
            }
        }
        .disabled(busy)
        .opacity(busy ? 0.5 : 1)
    }
}
