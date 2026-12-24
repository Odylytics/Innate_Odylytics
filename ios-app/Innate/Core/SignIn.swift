import LocalAuthentication
import SwiftUI
#if targetEnvironment(simulator)
import notify
#endif

/// The fictional customer (Hà in web/src/story.ts). Never put a real person or a real PIN here: the repo is public.
enum Customer {
    static let name = "TRAN THU HA"
    static let phone = "090****567"
    static let pin = "159357"
}

extension Int {
    /// 500.000
    var grouped: String { formatted(.number.locale(Locale(identifier: "vi_VN"))) }
    /// 500.000 ₫
    var dong: String { grouped + " ₫" }
}

/// Who is signed in, and the demo money.
@MainActor @Observable final class SignIn {
    /// `wallet`: Innate is off, the wallet works as it always did. `innate`: opened by Innate at the door, the server keeps the score with it.
    enum Session: Equatable { case wallet, innate(String) }
    /// The words on iOS's own Face ID alert: why it scans, and the way in when it fails.
    static let reason = "Đăng nhập ví mô phỏng", fallback = "Nhập mã PIN"
    private static let opening = 12_480_000

    private(set) var session: Session? // nil = signed out
    private(set) var balance = opening
    private(set) var scanning = false
    var askingPin = false
    var transferring = false
    var notice: String? // an alert on the home page
    /// A phone offers the PIN after a few failed scans. The simulator offers "Try Face ID Again" for ever, so there the app
    /// counts to three and shows the same alert itself.
    var faceFailed = false

    /// true = the face matched. iOS draws the scan and the "Face Not Recognized" alert itself, so they are the same ones the real app shows.
    func scanFace() async -> Bool {
        let context = LAContext()
        context.localizedFallbackTitle = Self.fallback
        // no Face ID on this phone, not allowed, or locked after too many tries: the PIN is the way in
        guard context.canEvaluatePolicy(.deviceOwnerAuthenticationWithBiometrics, error: nil) else { askingPin = true; return false }
        scanning = true
        defer { scanning = false }
        #if targetEnvironment(simulator)
        var failed = 0, watch: Int32 = 0
        notify_register_dispatch("com.apple.BiometricKit_Sim.pearl.nomatch", &watch, .main) { _ in
            failed += 1
            if failed == 3 { context.invalidate() }
        }
        defer {
            notify_cancel(watch)
            if failed >= 3 { (askingPin, faceFailed) = (false, true) }
        }
        #endif
        do { return try await context.evaluatePolicy(.deviceOwnerAuthenticationWithBiometrics, localizedReason: Self.reason) } catch {
            askingPin = Self.pinFollows(error)
            return false
        }
    }

    /// "Nhập mã PIN", a face that fails for good, or Face ID locked: ask for the PIN. Cancelled: stay on the home page.
    static func pinFollows(_ error: Error) -> Bool {
        switch error {
        case LAError.userCancel, LAError.systemCancel, LAError.appCancel: false
        default: true
        }
    }

    func enter(_ session: Session) {
        self.session = session
        askingPin = false
    }
    func signOut() {
        session = nil
        askingPin = false
        transferring = false
        refill()
    }
    func paid(_ amount: Int) { balance -= amount }
    /// Demo money: every scene and every sign-in starts with the same balance, or the second transfer of 9 million would find too little.
    func refill() { balance = Self.opening }
}
