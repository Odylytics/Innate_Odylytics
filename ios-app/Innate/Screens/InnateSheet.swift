import SwiftUI

/// One visit to Innate: set-up, or a password entry on its way through the door.
struct InnateStep: Identifiable {
    enum Phase: Equatable {
        case consent, face, preparing, sentence(String), learned // set-up; `sentence` also at the door
        case checking, owner, staff, stopped, unreachable
    }
    let id = UUID()
    var entry: Recorder? = nil
    var phase: Phase
}

/// The layer in the middle: Innate, in its own dark look, between the wallet's password screen and its home page.
/// It shows no score, and a closed door does not say what was noticed: a thief holding the phone would read that too.
struct InnateSheet: View {
    enum Exit: Equatable { case enter(String), home, typePassword(String?) }

    @Environment(InnateGuard.self) private var innate
    @Environment(Demo.self) private var demo
    let step: InnateStep
    var onDone: (Exit) -> Void

    @State private var phase: InnateStep.Phase
    @State private var session: String? // from the door; nil during set-up
    @State private var count: String? // "Câu 2/3 …" during set-up. Set with its sentence, so it stays put while the answer is on its way
    @State private var note: String?
    @State private var busy = false
    @State private var retry: () async throws -> Void = {}
    @State private var detent: PresentationDetent

    init(step: InnateStep, onDone: @escaping (Exit) -> Void) {
        self.step = step
        self.onDone = onDone
        _phase = State(initialValue: step.phase)
        _detent = State(initialValue: Self.detent(step.phase))
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            HStack {
                Image(.logo).resizable().scaledToFit().frame(height: 24).accessibilityLabel("Innate")
                Spacer()
                if let icon { Image(systemName: icon.name).font(.system(size: 34)).foregroundStyle(icon.color).transition(.scale.combined(with: .opacity)).accessibilityHidden(true) }
            }
            .frame(height: 40)
            content
        }
        .foregroundStyle(.white)
        .padding(.horizontal, 24)
        .padding(.top, 26)
        .padding(.bottom, 12)
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
        .environment(\.colorScheme, .dark)
        .presentationBackground {
            Ground(color: .innateInk, lights: [(UnitPoint(x: 0.15, y: 0.95), 0.95, .innateTeal), (UnitPoint(x: 0.95, y: 0.12), 0.75, .innateTeal.opacity(0.9)),
                                  (UnitPoint(x: 0.75, y: 0.45), 0.5, (icon?.color ?? .innateMint).opacity(0.16))])
                // runs on below: this view takes the new height at once, the sheet slides there and would show its own white
                .background(alignment: .top) { Color.innateInk.frame(height: 1200) }
        }
        .presentationDetents([.height(430), .height(520), .large], selection: $detent)
        .presentationDragIndicator(.hidden)
        .interactiveDismissDisabled()
        .animation(.smooth(duration: 0.35), value: phase)
        .onChange(of: phase) { detent = Self.detent(phase) }
        .task {
            if let entry = step.entry, phase == .checking { await attempt { try await check(entry) } }
            if phase == .preparing { await attempt(nextSentence) }
        }
    }

    private static func detent(_ p: InnateStep.Phase) -> PresentationDetent {
        switch p { case .consent, .face: .height(520); case .sentence: .large; default: .height(430) }
    }

    // MARK: what is asked, and what the answer does

    private func attempt(_ work: @escaping () async throws -> Void) async {
        retry = work
        busy = true
        defer { busy = false }
        do { try await work() } catch is CancellationError {} catch APIError(status: 404) {
            innate.forget() // the server no longer knows this customer
            await show(.consent)
        } catch APIError(status: 401), APIError(status: 403) { onDone(.typePassword("Bạn nhập lại mật khẩu nhé.")) // this session is over
        } catch { await show(.unreachable) }
    }

    /// Every change of screen. The keyboard goes before the sheet shrinks: moving together they leave a white gap between them.
    private func show(_ next: InnateStep.Phase) async {
        if case .sentence = phase, Self.detent(next) != .large {
            UIApplication.shared.sendAction(#selector(UIResponder.resignFirstResponder), to: nil, from: nil, for: nil)
            try? await Task.sleep(for: .seconds(0.35))
        }
        if case .sentence = next, case .sentences(let done, let of) = innate.setUp { count = "Câu \(done + 1)/\(of) để Innate học nhịp gõ của bạn." }
        phase = next
    }

    private func nextSentence() async throws {
        let next = try await innate.nextSentence()
        await show(next.map { .sentence($0) } ?? .learned)
    }

    private func check(_ entry: Recorder) async throws {
        // a copy of an entry the server may have seen already would look like a machine replaying it: after an outage, type again
        retry = { onDone(.typePassword("Bạn nhập lại mật khẩu nhé.")) }
        // the answer takes a few ms: wait for one replay of the rhythm, and long enough to read the text
        async let pause: Void = Task.sleep(for: .seconds(max(1.4, RhythmLine.delay + RhythmLine.replayTime(entry.taps) + 0.4)))
        let door = try await innate.check(entry, remoteControl: demo.remoteControl)
        try await pause
        try await follow(door)
    }

    private func send(_ typed: Typed) async throws {
        if let session { try await follow(innate.check(typed, session: session)); return }
        note = nil
        do { try await innate.learn(typed) } catch APIError(status: 422) { note = Self.unreadable }
        try await nextSentence()
    }

    private func follow(_ door: Door) async throws {
        session = door.session ?? session
        note = door.retry == true ? Self.unreadable : nil
        await show(Self.phase(after: door))
        guard phase == .owner, let session else { return }
        try await Task.sleep(for: .seconds(1.1))
        onDone(.enter(session))
    }

    static func phase(after door: Door) -> InnateStep.Phase {
        switch door.access {
        case .open: .owner
        case .copy: door.phrase.map { .sentence($0) } ?? .staff
        case .staff: .staff
        case .stopped: .stopped
        }
    }
    private static let unreadable = "Lần vừa rồi chưa đọc được nhịp gõ. Bạn chép câu mới này nhé."

    // MARK: what is shown

    @ViewBuilder private var content: some View {
        switch phase {
        case .consent:
            heading.padding(.top, 18)
            VStack(alignment: .leading, spacing: 16) {
                Label("Đăng ký một ảnh khuôn mặt", systemImage: "faceid")
                Label("Nhập mật khẩu 3 lần", systemImage: "circle.grid.3x3")
                Label("Chép 3 câu ngắn", systemImage: "keyboard")
            }
            .labelStyle(ListRow()).font(.app(16)).padding(.top, 22)
            Text("Mật khẩu không rời khỏi điện thoại, Innate chỉ gửi đi thời gian bấm và chỗ chạm lệch trên phím. Ảnh khuôn mặt và câu đã chép được gửi lên máy chủ để so.")
                .font(.app(14, .subheadline)).foregroundStyle(.white.opacity(0.78)).lineSpacing(3).padding(.top, 20)
        case .face:
            FaceFrame(scanning: busy).frame(width: 132, height: 165).frame(maxWidth: .infinity).padding(.top, 14)
            heading.padding(.top, 20)
        case .sentence(let phrase):
            heading.padding(.top, 18)
            CopyBox(phrase: phrase, note: note, busy: busy) { typed in Task { await attempt { try await send(typed) } } }
                .id(phrase)
                .padding(.top, 18)
        default:
            RhythmLine(taps: step.entry?.taps ?? [], color: icon?.color ?? .innateMint, playing: phase == .checking)
                .frame(height: 36)
                .padding(.vertical, 36)
            heading
        }
        Spacer(minLength: 16)
        buttons
    }

    private var heading: some View {
        VStack(alignment: .leading, spacing: 8) {
            Text(copy.title).font(.appBold(24, .title2)).accessibilityAddTraits(.isHeader)
            Text(copy.text).font(.app(16)).foregroundStyle(.white.opacity(0.78)).lineSpacing(3)
        }
        .fixedSize(horizontal: false, vertical: true)
    }

    private var icon: (name: String, color: Color)? {
        switch phase {
        case .consent, .face, .preparing, .sentence, .checking: nil
        case .learned, .owner: ("checkmark.circle.fill", .innateMint)
        case .staff: ("person.crop.circle.fill", .innateAmber)
        case .stopped: ("hand.raised.circle.fill", .innateCoral)
        case .unreachable: ("wifi.exclamationmark", .innateAmber)
        }
    }

    private var copy: (title: String, text: String) {
        switch phase {
        case .consent: ("Bật Innate cho ví này", "Innate nhận ra bạn qua nhịp chạm khi nhập mật khẩu. Thiết lập một lần, gồm:")
        case .face: ("Đăng ký khuôn mặt", "Ảnh này để so khi một lệnh chuyển cần quét mặt. Bản mô phỏng dùng hình vẽ, không mở camera.")
        case .preparing: ("Đang lấy câu để chép", "Innate học thêm nhịp gõ chữ của bạn.")
        case .sentence: ("Chép lại câu này", count ?? "Thêm một bước để xác nhận đúng là bạn.")
        case .learned: ("Innate đã nhớ nhịp của bạn", "Từ giờ, khi quét mặt không được và ví hỏi mật khẩu, Innate so nhịp chạm với nhịp này.")
        case .checking: ("Đang kiểm tra nhịp chạm", "Mật khẩu đúng. Innate so cách bạn vừa gõ với nhịp của chủ ví.")
        case .owner: ("Đúng nhịp của bạn", "Đang vào ví.")
        case .staff: ("Cần gặp nhân viên", "Ví chưa mở. Nhân viên sẽ gọi vào số đã đăng ký.")
        case .stopped: ("Đã dừng đăng nhập", "Lần này chưa vào ví được. Nhân viên sẽ liên hệ chủ ví qua kênh khác.")
        case .unreachable: ("Innate chưa kiểm tra được", "Không kết nối được máy chủ Innate, nên ví chưa mở.")
        }
    }

    @ViewBuilder private var buttons: some View {
        VStack(spacing: 4) {
            switch phase {
            case .consent:
                main("Đồng ý và bắt đầu") { phase = .face }
                second("Để sau") { onDone(.home) }
            case .face:
                main("Chụp ảnh") {
                    await attempt {
                        try await Task.sleep(for: .seconds(1.2)) // one pass of the scan line
                        try await innate.start(photo: FaceFrame.sample)
                        onDone(.typePassword(nil))
                    }
                }
            case .learned, .staff, .stopped: main("Về trang chủ") { onDone(.home) }
            case .unreachable:
                main("Thử lại") { await attempt(retry) }
                second("Về trang chủ") { onDone(.home) }
            case .preparing, .sentence, .checking, .owner: EmptyView()
            }
        }
    }
    private func main(_ title: String, _ act: @escaping () async -> Void) -> some View {
        Button { Task { await act() } } label: { if busy { ProgressView().tint(Color.innateInk) } else { Text(title) } }
            .buttonStyle(PillButton(fill: .innateMint, text: .innateInk))
            .allowsHitTesting(!busy)
    }
    private func second(_ title: String, _ act: @escaping () -> Void) -> some View {
        Button(title, action: act).font(.appBold(16)).foregroundStyle(Color.innateMint).frame(maxWidth: .infinity, minHeight: 44).disabled(busy)
    }
}

private struct ListRow: LabelStyle {
    func makeBody(configuration: Configuration) -> some View {
        HStack(spacing: 14) {
            configuration.icon.font(.system(size: 20)).foregroundStyle(Color.innateMint).frame(width: 28)
            configuration.title
        }
    }
}

/// The key presses just typed, on a time line: bar length = how long the key was held, space = time to the next key. While Innate
/// checks, the bars light up in the typed rhythm. Core Animation plays it, off the main thread. The light starts at the bars, never at the
/// places of the keys: those would show the password to anyone looking on.
struct RhythmLine: UIViewRepresentable {
    static let delay: TimeInterval = 0.45 // the sheet is still sliding in

    var taps: [Tap]
    var color: Color
    var playing: Bool

    /// seconds one replay takes: as fast as it was typed, but a slow entry is sped up to 2.2 s
    static func replayTime(_ taps: [Tap]) -> TimeInterval {
        guard let first = taps.first?.tDown, let last = taps.map(\.tUp).max() else { return 0 }
        return min(2.2, (last - first) / 1000)
    }

    func makeUIView(context: Context) -> Line { Line() }
    func updateUIView(_ v: Line, context: Context) {
        v.shown = (taps, UIColor(color), playing && !context.environment.accessibilityReduceMotion)
    }

    final class Line: UIView {
        var shown: (taps: [Tap], color: UIColor, playing: Bool) = ([], .white, false) {
            didSet { if shown.taps != oldValue.taps || shown.color != oldValue.color || shown.playing != oldValue.playing { draw() } }
        }
        private var drawnWidth: CGFloat = 0

        override init(frame: CGRect) {
            super.init(frame: frame)
            isUserInteractionEnabled = false
            accessibilityElementsHidden = true
        }
        required init?(coder: NSCoder) { fatalError("not used from a storyboard") }

        override func layoutSubviews() {
            super.layoutSubviews()
            if bounds.width != drawnWidth { draw() }
        }

        private func draw() {
            drawnWidth = bounds.width
            layer.sublayers?.forEach { $0.removeFromSuperlayer() }
            guard let first = shown.taps.first?.tDown, let last = shown.taps.map(\.tUp).max(), last > first, bounds.width > 0 else { return }
            let length = RhythmLine.replayTime(shown.taps), scale = bounds.width / (last - first), mid = bounds.midY
            let line = CALayer()
            line.frame = CGRect(x: 0, y: mid - 0.5, width: bounds.width, height: 1)
            line.backgroundColor = UIColor.white.withAlphaComponent(0.22).cgColor
            layer.addSublayer(line)
            for tap in shown.taps {
                let bar = CALayer(), at = (tap.tDown - first) / (last - first) * length
                bar.frame = CGRect(x: (tap.tDown - first) * scale, y: mid - 18, width: max(4, (tap.tUp - tap.tDown) * scale), height: 36)
                bar.cornerRadius = 4
                bar.backgroundColor = shown.color.cgColor
                if shown.playing {
                    let glow = CAGradientLayer()
                    glow.type = .radial
                    glow.colors = [UIColor(rgb: 0x11B88F).withAlphaComponent(0.6).cgColor, UIColor(rgb: 0x11B88F).withAlphaComponent(0).cgColor]
                    glow.startPoint = CGPoint(x: 0.5, y: 0.5)
                    glow.endPoint = CGPoint(x: 1, y: 1)
                    glow.frame = CGRect(x: bar.frame.midX - 75, y: mid - 75, width: 150, height: 150)
                    glow.opacity = 0
                    layer.insertSublayer(glow, above: line)
                    play(glow, [0, 1, 0], [0, 0.15, 1], over: 0.7, at: at, of: length)
                    play(bar, [0.28, 1], [0, 1], over: 0.15, at: at, of: length)
                }
                layer.addSublayer(bar)
            }
        }

        /// Opacity over one replay; starts again while the server has not answered.
        private func play(_ l: CALayer, _ values: [Double], _ times: [Double], over: Double, at: Double, of length: Double) {
            let a = CAKeyframeAnimation(keyPath: "opacity"), cycle = length + 0.9
            a.values = [values[0]] + values + [values.last!]
            a.keyTimes = ([0] + times.map { (at + $0 * over) / cycle } + [1]).map { NSNumber(value: $0) }
            a.duration = cycle
            a.beginTime = CACurrentMediaTime() + RhythmLine.delay
            a.fillMode = .backwards
            a.repeatCount = .infinity
            l.add(a, forKey: nil)
        }
    }
}

/// One colour with soft lights on it. Radius is a share of the width.
private struct Ground: View {
    var color: Color
    var lights: [(at: UnitPoint, radius: CGFloat, color: Color)]

    var body: some View {
        GeometryReader { g in
            color
            ForEach(lights.indices, id: \.self) { i in
                RadialGradient(colors: [lights[i].color, lights[i].color.opacity(0)], center: lights[i].at, startRadius: 0, endRadius: g.size.width * lights[i].radius)
            }
        }
        .accessibilityHidden(true)
    }
}
