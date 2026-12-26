import Foundation

/// What a real phone would report by itself, set by hand here (the "Mô phỏng" panel), and the four scenes of the team's video brief.
@MainActor @Observable final class Demo {
    enum Scene: String, CaseIterable, Identifiable {
        case owner, knowsPin, malware, scamCall
        var id: Self { self }
        var title: String {
            switch self {
            case .owner: "1. Chủ ví"
            case .knowsPin: "2. Người biết mã PIN"
            case .malware: "3. Mã độc"
            case .scamCall: "4. Bị gọi lừa"
            }
        }
        var hint: String {
            switch self {
            case .owner: "Quét mặt trượt, nhập mã PIN như mọi ngày, chuyển 500.000 ₫ cho mẹ."
            case .knowsPin: "Đưa máy cho người khác: quét mặt trượt, nhập đúng mã PIN, trả lời câu hỏi chủ ví đã chọn."
            case .malware: "Quét mặt trượt rồi nhập mã PIN: bị dừng ngay ở cửa. Hoặc vào ví bằng khuôn mặt rồi mở Chuyển tiền: lệnh được giữ ở két."
            case .scamCall: "Chủ ví tự chuyển tiền trong lúc đang nghe điện thoại. Trợ lý hỏi thì chọn “Gửi cho người quen”, như lời kẻ lừa dặn, để thấy đủ các câu hỏi."
            }
        }
    }
    /// The face in front of the camera when VNPT eKYC looks. Raw value = `simulate` of the API's mock mode.
    enum Camera: String, CaseIterable, Identifiable {
        case owner = "match", other = "mismatch", off = "unavailable"
        var id: Self { self }
        var title: String { switch self { case .owner: "Chủ ví"; case .other: "Người khác"; case .off: "eKYC mất kết nối" } }
    }

    var scene = Scene.owner { didSet { play(scene) } }
    var callActive = false
    var remoteControl = false
    var recipientFlagged = false
    var camera = Camera.owner
    /// The Innate layer while a PIN entry is checked. Off: the owner sees only the wallet, as in daily use.
    var showsCheck = true
    private(set) var recipient = "Mẹ"
    private(set) var amount = 500_000

    private func play(_ s: Scene) {
        callActive = s == .scamCall
        remoteControl = s == .malware
        recipientFlagged = false
        camera = s == .knowsPin ? .other : .owner
        // a new made-up account each time: the server knows a recipient after the first finished transfer
        recipient = s == .owner ? "Mẹ" : "Tài khoản mới \(Int.random(in: 1000...9999))"
        amount = switch s { case .owner: 500_000; case .knowsPin: 2_000_000; case .malware, .scamCall: 9_000_000 }
    }
}
