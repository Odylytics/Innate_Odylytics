import LocalAuthentication
import SwiftUI
#if targetEnvironment(simulator)
import notify
#endif

/// The fictional customer (Hà in web/src/story.ts). Never put a real person or a real password here: the repo is public.
enum Customer {
    static let name = "TRAN THU HA"
    static let phone = "090****567"
    static let password = "159357"
}

extension Int {
    /// 500.000
    var grouped: String { formatted(.number.locale(Locale(identifier: "vi_VN"))) }
    /// 500.000 ₫
    var dong: String { grouped + " ₫" }
}

/// Who is signed in, and the demo money.
@MainActor @Observable final class SignIn {
    private(set) var session: String? // nil = signed out
    private(set) var balance = 12_480_000
    private(set) var scanning = false
    var askingPassword = false
    var transferring = false
    var notice: String? // an alert on the home page
    /// A phone offers "Enter Password" after a few failed scans. The simulator offers "Try Face ID Again" for ever, so there the app
    /// counts to three and shows the same alert itself.
    var faceFailed = false

    /// true = the face matched. iOS draws the scan and the "Face Not Recognized" alert itself, so they are the same ones the real app shows.
    func scanFace() async -> Bool {
        let context = LAContext()
        // no Face ID on this phone, not allowed, or locked after too many tries: the password is the way in
        guard context.canEvaluatePolicy(.deviceOwnerAuthenticationWithBiometrics, error: nil) else { askingPassword = true; return false }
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
            if failed >= 3 { (askingPassword, faceFailed) = (false, true) }
        }
        #endif
        do { return try await context.evaluatePolicy(.deviceOwnerAuthenticationWithBiometrics, localizedReason: "Đăng nhập ví mô phỏng") } catch {
            askingPassword = Self.passwordFollows(error)
            return false
        }
    }

    /// "Enter Password", a face that fails for good, or Face ID locked: ask for the password. Cancelled: stay on the home page.
    static func passwordFollows(_ error: Error) -> Bool {
        switch error {
        case LAError.userCancel, LAError.systemCancel, LAError.appCancel: false
        default: true
        }
    }

    func enter(_ session: String) {
        self.session = session
        askingPassword = false
    }
    func signOut() {
        session = nil
        transferring = false
    }
    func paid(_ amount: Int) { balance -= amount }
}
